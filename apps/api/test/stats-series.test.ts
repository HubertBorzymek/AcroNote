import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { openDatabase, type Db } from '../src/db.js';
import { sessionCookie } from './helpers.js';

type App = Awaited<ReturnType<typeof buildApp>>;

describe('statystyki na trening, oceny i brak ukrywania elementów (0.11.0)', () => {
  let db: Db; let app: App; let athlete: string; let athleteId: number; let coach: string; let coachId: number;
  const get = (url: string, cookie = athlete) => app.inject({ method: 'GET', url, headers: { cookie } });
  const send = (method: 'POST' | 'PUT', url: string, payload: object, cookie = athlete) => app.inject({ method, url, headers: { cookie }, payload });
  beforeEach(async () => {
    db = openDatabase(':memory:');
    app = await buildApp({ db });
    const first = await app.inject({ method: 'POST', url: '/api/auth/register', payload: { username: 'zawodniczka', password: 'bezpieczne-haslo' } });
    athlete = sessionCookie(first); athleteId = first.json().id;
    const second = await app.inject({ method: 'POST', url: '/api/auth/register', payload: { username: 'trenerka', password: 'bezpieczne-haslo' } });
    coach = sessionCookie(second); coachId = second.json().id;
    db.prepare('UPDATE users SET coach_enabled=1 WHERE id=?').run(coachId);
    db.prepare('INSERT INTO coach_links(athlete_id,coach_id) VALUES(?,?)').run(athleteId, coachId);
  });
  afterEach(async () => { await app.close(); db.close(); });

  async function seed() {
    const [trampoline, dmt] = (await get('/api/apparatus')).json();
    const barani = (await send('POST', '/api/elements', { code: '41o' })).json();
    const back = (await send('POST', '/api/elements', { code: '40o' })).json();
    const element = (item: any, repetitions: number, unfinished = false) => ({ kind: 'element', sourceElementId: item.id, code: item.code, repetitions, executionTypeName: 'Siatka', unfinished });
    const first = await send('POST', '/api/trainings', { date: '2026-12-07', rating: 7, entries: [
      { apparatusId: trampoline.id, activities: [element(barani, 3), element(barani, 2, true), element(back, 1)] },
      { apparatusId: trampoline.id, activities: [{ kind: 'combo', repetitions: 2, elements: [
        { sourceElementId: back.id, code: '40o', executionTypeName: 'Siatka' },
        { sourceElementId: barani.id, code: '41o', executionTypeName: 'Siatka', unfinished: true },
      ] }] },
    ] });
    expect(first.statusCode, first.body).toBe(201);
    const second = await send('POST', '/api/trainings', { date: '2026-12-07', rating: 9, entries: [{ apparatusId: dmt.id, activities: [element(back, 4)] }] });
    expect(second.statusCode, second.body).toBe(201);
    expect((await send('POST', '/api/trainings', { date: '2026-12-12', entries: [{ apparatusId: trampoline.id, activities: [element(barani, 1)] }] })).statusCode).toBe(201);
    return { trampoline, dmt, barani, back };
  }

  it('zwraca próby i nieudane próby osobno dla każdego treningu, także dwóch z jednego dnia', async () => {
    const { barani, dmt } = await seed();
    const all = (await get('/api/stats/summary')).json();
    expect(all.series.map((item: any) => [item.date, item.entries, item.totalElements, item.failed])).toEqual([['2026-12-07', 2, 10, 4], ['2026-12-07', 1, 4, 0], ['2026-12-12', 1, 1, 0]]);
    expect(all.totalElements).toBe(15);
    expect(all.timeline).toEqual([{ date: '2026-12-07', entries: 3, totalElements: 14 }, { date: '2026-12-12', entries: 1, totalElements: 1 }]);
    // One element: 3 done + 2 failed + 2 failed inside the combo.
    const one = (await get(`/api/stats/summary?elementId=${barani.id}`)).json();
    expect(one.series.map((item: any) => [item.totalElements, item.failed])).toEqual([[7, 4], [0, 0], [1, 0]]);
    expect(one.byElement).toMatchObject([{ count: 8, failed: 4 }]);
    // The entry filters apply to the series as well.
    expect((await get(`/api/stats/summary?apparatusId=${dmt.id}`)).json().series).toMatchObject([{ entries: 1, totalElements: 4, failed: 0 }]);
    expect((await get('/api/stats/summary?finished=1')).json().series.map((item: any) => [item.totalElements, item.failed])).toEqual([[4, 0], [1, 0]]);
    expect((await get('/api/stats/summary?from=2026-12-10')).json().series).toHaveLength(1);
  });

  it('oceny są w statystykach zawodnika, a trener ich nie dostaje', async () => {
    const { dmt } = await seed();
    expect((await get('/api/stats/summary')).json().ratings).toEqual([{ date: '2026-12-07', rating: 7 }, { date: '2026-12-07', rating: 9 }]);
    expect((await get(`/api/stats/summary?apparatusId=${dmt.id}`)).json().ratings).toEqual([{ date: '2026-12-07', rating: 9 }]);
    expect((await get('/api/stats/summary?from=2026-12-08')).json().ratings).toEqual([]);
    const seen = await get(`/api/coach/athletes/${athleteId}/stats`, coach);
    expect(seen.statusCode).toBe(200);
    expect(seen.json().series).toHaveLength(3);
    expect(seen.body).not.toContain('rating');
    // The coach's own statistics hold only the coach's own data.
    expect((await get('/api/stats/summary', coach)).json()).toMatchObject({ ratings: [], series: [] });
  });

  it('element ukryty przed 0.11.0 znów jest na liście i nie da się go ukryć', async () => {
    const { barani } = await seed();
    db.prepare('UPDATE elements SET hidden=1 WHERE id=?').run(barani.id);
    const own = (await get('/api/elements')).json();
    expect(own.map((item: any) => item.code).sort()).toEqual(['40o', '41o']);
    expect(own[0]).not.toHaveProperty('hidden');
    expect((await get(`/api/coach/athletes/${athleteId}/elements`, coach)).json()).toHaveLength(2);
    // An older version of the page may still send `hidden`; it changes nothing.
    expect((await send('PUT', `/api/elements/${barani.id}`, { code: '41o', hidden: true })).statusCode).toBe(200);
    expect((await send('POST', '/api/elements', { code: '42/', hidden: true })).statusCode).toBe(201);
    expect((await get('/api/elements')).json()).toHaveLength(3);
  });
});
