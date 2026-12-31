import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';

describe('pliki strony', () => {
  let root: string; let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'acronote-web-')); mkdirSync(join(root, 'assets'));
    writeFileSync(join(root, 'index.html'), '<!doctype html><title>AcroNote</title>'); writeFileSync(join(root, 'assets', 'index-abc.js'), '1');
    app = await buildApp({ db: openDatabase(':memory:'), logger: false, webRoot: root });
  });
  afterAll(async () => { await app.close(); rmSync(root, { recursive: true, force: true }); });

  it('przeglądarka nie może zapamiętać strony startowej, żeby nie otwierała starej wersji', async () => {
    for (const url of ['/', '/index.html', '/trainings', '/profile']) {
      const response = await app.inject({ url });
      expect(response.statusCode).toBe(200); expect(response.body).toContain('AcroNote');
      expect(response.headers['cache-control']).toBe('no-store');
    }
  });
  it('pliki z unikalną nazwą nadal można zapamiętać', async () => {
    const response = await app.inject({ url: '/assets/index-abc.js' });
    expect(response.statusCode).toBe(200); expect(response.headers['cache-control']).not.toContain('no-store');
  });
});
