import { describe, expect, it } from 'vitest';
import { updateStep } from './version';

describe('wykrywanie nowej wersji aplikacji', () => {
  const old = { own: '0.8.0+c9d67b2', server: '0.11.1+a3072be', untouched: true, triedFor: null };
  it('ta sama wersja albo brak odpowiedzi serwera niczego nie zmienia', () => {
    expect(updateStep({ ...old, own: old.server })).toBe('none');
    expect(updateStep({ ...old, server: null })).toBe('none');
  });
  it('zaraz po otwarciu stara wersja odświeża się sama', () => {
    expect(updateStep(old)).toBe('reload');
    expect(updateStep({ ...old, triedFor: '0.11.0+fe19ee3' })).toBe('reload');
  });
  it('po dotknięciu ekranu pyta, a nieudane odświeżenie nie zapętla się', () => {
    expect(updateStep({ ...old, untouched: false })).toBe('ask');
    expect(updateStep({ ...old, triedFor: old.server })).toBe('ask');
  });
});
