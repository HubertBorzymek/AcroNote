import { describe, expect, it } from 'vitest';
import { averages, elementsWord, entriesText, performedText, formatAverage, mean, median, periodStart, plural, ratingSummary, trend, weekday } from './statistics';
import { attemptsText } from './pages/StatsPage';

const point = (date: string, entries: number, elements: number, failed = 0) => ({ trainingId: `${date}-${entries}`, date, entries, elements, failed });

describe('średnie w statystykach', () => {
  it('średnia, mediana i zapis po polsku', () => {
    expect(mean([7, 8])).toBe(7.5); expect(mean([])).toBeNull();
    expect(median([9, 1, 8])).toBe(8); expect(median([10, 1, 6, 7])).toBe(6.5); expect(median([])).toBeNull();
    expect(formatAverage(7.25)).toBe('7,3'); expect(formatAverage(8)).toBe('8'); expect(formatAverage(null)).toBe('—');
    expect([1, 3, 5, 12, 22].map((count) => plural(count, 'ocena', 'oceny', 'ocen'))).toEqual(['1 ocena', '3 oceny', '5 ocen', '12 ocen', '22 oceny']);
  });

  it('odmiana wejść, wykonań i elementów', () => {
    expect([0, 1, 2, 4, 5, 12, 21, 22].map(entriesText)).toEqual(['0 wejść', '1 wejście', '2 wejścia', '4 wejścia', '5 wejść', '12 wejść', '21 wejść', '22 wejścia']);
    expect([1, 3, 75].map((count) => performedText(count))).toEqual(['1 wykonanie elementów', '3 wykonania elementów', '75 wykonań elementów']);
    expect([1, 2, 13].map(elementsWord)).toEqual(['element', 'elementy', 'elementów']);
  });

  it('elementy na trening i na wejście; pusty trening nie zaniża średniej', () => {
    expect(averages([point('2026-12-01', 4, 40), point('2026-12-03', 2, 5), point('2026-12-04', 0, 0)])).toEqual({ trainings: 2, entries: 6, elements: 45, perTraining: 22.5, perEntry: 7.5 });
    expect(averages([])).toMatchObject({ perTraining: null, perEntry: null });
  });

  it('tydzień zaczyna się w poniedziałek, także na przełomie roku', () => {
    expect([weekday('2026-12-28'), weekday('2027-01-03')]).toEqual([0, 6]);
    expect(periodStart('2027-01-03', 'week')).toBe('2026-12-28');
    expect(periodStart('2027-01-03', 'week', -1)).toBe('2026-12-21');
    expect(periodStart('2027-01-31', 'month', -1)).toBe('2026-12-01');
  });

  it('średnie tygodniami i miesiącami, od pierwszego okresu z treningiem; przerwa zostaje widoczna', () => {
    const points = [point('2026-11-15', 1, 3), point('2026-12-13', 2, 10), point('2026-12-14', 1, 8), point('2026-12-28', 4, 40)];
    expect(trend(points, 'week', '2026-12-28').map((item) => [item.start, item.end, item.perEntry])).toEqual([
      ['2026-11-09', '2026-11-15', 3], ['2026-11-16', '2026-11-22', null], ['2026-11-23', '2026-11-29', null], ['2026-11-30', '2026-12-06', null],
      ['2026-12-07', '2026-12-13', 5], ['2026-12-14', '2026-12-20', 8], ['2026-12-21', '2026-12-27', null], ['2026-12-28', '2027-01-03', 10]]);
    // The average weighs entries, not trainings: (10 + 8 + 40) / 7.
    expect(trend(points, 'month', '2026-12-28').map((item) => [item.start, item.trainings, formatAverage(item.perEntry)])).toEqual([['2026-11-01', 1, '3'], ['2026-12-01', 3, '8,3']]);
    expect(trend([], 'week', '2026-12-28')).toEqual([]);
  });

  it('oceny ogółem i w dni tygodnia', () => {
    const summary = ratingSummary([{ date: '2026-12-07', rating: 6 }, { date: '2026-12-14', rating: 9 }, { date: '2026-12-21', rating: 9 }, { date: '2026-12-26', rating: 4 }]);
    expect(summary).toMatchObject({ count: 4, average: 7, median: 7.5 });
    expect(summary.byWeekday).toHaveLength(7);
    expect(summary.byWeekday[0]).toMatchObject({ name: 'poniedziałek', count: 3, average: 8, median: 9 });
    expect(summary.byWeekday[5]).toMatchObject({ name: 'sobota', count: 1, average: 4 });
    expect(summary.byWeekday[1]).toMatchObject({ count: 0, average: null });
  });

  it('opis słupka treningu', () => {
    expect(attemptsText({ date: '2026-12-12', elements: 7, failed: 2 })).toBe('12 grudnia 2026: udane 5 z 7 (71%), nieudane 2');
    expect(attemptsText({ date: '2026-12-12', name: 'Zawody', elements: 7, failed: 0 })).toBe('12 grudnia 2026 · Zawody: udane 7 z 7 (100%)');
  });
});
