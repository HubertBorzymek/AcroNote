import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../src/app.js';
import { buildUserSnapshot } from '../src/bug-reports.js';
import { openDatabase, type Db } from '../src/db.js';
import { importSnapshot } from '../src/import-report.js';
import { sessionCookie } from './helpers.js';

type App = Awaited<ReturnType<typeof buildApp>>;

describe('nazwa treningu', () => {
  let db: Db; let app: App; let athlete: string; let athleteId: number; let other: string;
  const register = (username: string) => app.inject({ method: 'POST', url: '/api/auth/register', payload: { username, password: 'bezpieczne-haslo' } });
  const call = (cookie: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) => app.inject({ method, url, headers: { cookie }, ...(payload && { payload }) });
  const training = (date = '2026-12-10') => ({ date, entries: [{ activities: [{ kind: 'element', code: '40o', repetitions: 2, executionTypeName: 'Siatka' }] }] });
  beforeEach(async () => {
    db = openDatabase(':memory:'); app = await buildApp({ db });
    const registered = await register('ola'); athlete = sessionCookie(registered); athleteId = registered.json().id;
    other = sessionCookie(await register('ala'));
  });
  afterEach(async () => { await app.close(); db.close(); });

  it('domyślnie pusta; zmiana, normalizacja spacji, powrót do domyślnej i limit długości', async () => {
    const id = (await call(athlete, 'POST', '/api/trainings', training())).json().id;
    expect((await call(athlete, 'GET', '/api/trainings')).json()[0].name).toBeNull();
    const renamed = await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: '  Zawody   w Łodzi ' });
    expect(renamed.statusCode, renamed.body).toBe(200); expect(renamed.json()).toEqual({ name: 'Zawody w Łodzi' });
    expect((await call(athlete, 'GET', '/api/trainings')).json()[0].name).toBe('Zawody w Łodzi');
    expect((await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: 'x'.repeat(61) })).statusCode).toBe(400);
    expect((await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: 5 })).statusCode).toBe(400);
    expect((await call(athlete, 'GET', `/api/trainings/${id}`)).json().name).toBe('Zawody w Łodzi');
    expect((await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: '  ' })).json()).toEqual({ name: null });
  });

  it('zapis treningu nie zmienia nazwy, a zmiana nazwy nie rusza wejść ani oceny', async () => {
    const id = (await call(athlete, 'POST', '/api/trainings', { ...training(), rating: 7, comment: 'ok' })).json().id;
    const before = (await call(athlete, 'GET', `/api/trainings/${id}`)).json();
    await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: 'Kadra' });
    expect((await call(athlete, 'GET', `/api/trainings/${id}`)).json()).toEqual({ ...before, name: 'Kadra', updatedAt: expect.any(String) });
    expect((await call(athlete, 'PUT', `/api/trainings/${id}`, training('2026-12-11'))).json()).toMatchObject({ name: 'Kadra', date: '2026-12-11' });
  });

  it('zgłoszenie błędu i jego import zachowują nazwę', async () => {
    const id = (await call(athlete, 'POST', '/api/trainings', training())).json().id;
    await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: 'Kadra' });
    const snapshot = buildUserSnapshot(db, athleteId);
    const target = openDatabase(':memory:');
    try {
      await importSnapshot(target, JSON.parse(JSON.stringify(snapshot)), 'zgloszenie');
      expect(target.prepare('SELECT name FROM trainings').all()).toEqual([{ name: 'Kadra' }]);
    } finally { target.close(); }
  });

  it('nikt poza właścicielem nie zmieni nazwy; połączony trener ją widzi, ale nie zmienia', async () => {
    const id = (await call(athlete, 'POST', '/api/trainings', training())).json().id;
    await call(athlete, 'PUT', `/api/trainings/${id}/name`, { name: 'Kadra' });
    await call(other, 'PUT', '/api/profile', { athleteEnabled: true, coachEnabled: true });
    const invitation = (await call(athlete, 'POST', '/api/coach/invitations', { role: 'athlete' })).json();
    expect((await call(other, 'GET', `/api/coach/athletes/${athleteId}/trainings`)).statusCode).toBe(403);
    expect((await call(other, 'PUT', `/api/trainings/${id}/name`, { name: 'Przejęty' })).statusCode).toBe(404);
    await call(other, 'POST', '/api/coach/invitations/accept', { token: invitation.token });
    expect((await call(other, 'GET', `/api/coach/athletes/${athleteId}/trainings`)).json()[0].name).toBe('Kadra');
    expect((await call(other, 'GET', `/api/coach/athletes/${athleteId}/trainings/${id}`)).json().name).toBe('Kadra');
    expect((await call(other, 'PUT', `/api/trainings/${id}/name`, { name: 'Przejęty' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'PUT', url: `/api/trainings/${id}/name`, payload: { name: 'x' } })).statusCode).toBe(401);
    expect((await call(athlete, 'GET', `/api/trainings/${id}`)).json().name).toBe('Kadra');
  });
});

describe('migracja v11: nazwa treningu', () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'acronote-v11-')); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('dodaje pustą kolumnę, nie zmienia treningów i przy ponownym otwarciu zachowuje nazwy', () => {
    const path = join(dir, 'v10.db');
    let db = openDatabase(path);
    db.exec('ALTER TABLE trainings DROP COLUMN name; DELETE FROM migrations WHERE version=11;');
    const userId = Number(db.prepare("INSERT INTO users(username,password_hash) VALUES('stary','h')").run().lastInsertRowid);
    db.prepare("INSERT INTO trainings(id,user_id,training_date,rating,comment) VALUES(5,?,'2026-11-01',8,'dobrze')").run(userId);
    const before = db.prepare('SELECT * FROM trainings').all() as object[];
    db.close();
    db = openDatabase(path);
    expect((db.prepare('SELECT MAX(version) v FROM migrations').get() as any).v).toBe(11);
    expect(db.prepare('SELECT * FROM trainings').all()).toEqual(before.map(row => ({ ...row, name: null })));
    db.prepare("UPDATE trainings SET name='Kadra'").run(); db.close();
    db = openDatabase(path);
    try {
      expect(db.prepare('SELECT name FROM trainings').get()).toEqual({ name: 'Kadra' });
      expect((db.prepare('PRAGMA integrity_check').get() as any).integrity_check).toBe('ok');
    } finally { db.close(); }
  });
});
