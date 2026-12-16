import { describe, expect, it } from 'vitest';
import { renameBlocked, trainingName } from './pages/TrainingsPage';

describe('nazwa treningu na liście', () => {
  it('bez własnej nazwy to „Trening”, bez numeru', () => {
    expect(trainingName({})).toBe('Trening'); expect(trainingName({ name: null })).toBe('Trening'); expect(trainingName({ name: ' ' })).toBe('Trening');
    expect(trainingName({ name: 'Zawody w Łodzi' })).toBe('Zawody w Łodzi');
  });
  it('zmiana nazwy działa tylko dla jednego zaznaczonego', () => {
    expect(renameBlocked(1)).toBeNull(); expect(renameBlocked(2)).toMatch(/Zaznaczono kilka treningów/);
  });
});
