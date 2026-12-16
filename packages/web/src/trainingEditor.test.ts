import { describe, expect, it } from 'vitest';
import { applyLandingRule, combineActivities, comboSlots, entryHasUnfinished, intermediateLanding, isSingleExecution, splitCombo, splitOffUnfinished, unfinishedInMiddle, duplicateActivities, duplicateEntries, replaceElement, moveActivity, removeActivities, setLanding, setRepetitions, entrySummary, hasTimes, isWaitingForTime, nextEntryApparatus, nextTimedCopy, routinesForApparatus, splitRepetitions } from './pages/TrainingEditor';
import { statsApparatusChoice } from './pages/StatsPage';
import type { Activity, Apparatus, Routine } from './types';

const element: Activity = { id: '7', type: 'element', repetitions: 5, elementId: '1', elementCode: '40o', executionTypeName: 'Siatka' };
const routine: Activity = { type: 'routine', repetitions: 1, routineId: '2', routineName: 'Układ A', rangeStart: 2, rangeEnd: 3, isFullRoutine: false, executionTypeName: 'Siatka', timeMs: 4200,
  elements: [{ code: '41o', executionTypeName: 'Siatka', timeMs: 1300 }, { code: '800o', executionTypeName: 'Materac' }] };

describe('edytor treningu: czas i zwinięte wejście', () => {
  it('rozdziela powtórzenia na osobne pozycje ×1 bez kopiowania czasu ani id', () => {
    const parts = splitRepetitions({ ...element, timeMs: 1234 });
    expect(parts).toHaveLength(5);
    expect(parts.every((part) => part.repetitions === 1)).toBe(true);
    expect(parts[0]).toMatchObject({ id: '7', timeMs: 1234 });
    expect(parts.slice(1).every((part) => part.id === undefined && part.timeMs === null && part.elementCode === '40o')).toBe(true);
  });
  it('kolejne wykonanie na czas jest puste i ×1, także dla elementów układu', () => {
    const copy = nextTimedCopy(routine);
    expect(copy).toMatchObject({ repetitions: 1, timeMs: null, rangeStart: 2, rangeEnd: 3 });
    expect(copy.elements?.map((item) => item.timeMs)).toEqual([null, null]);
    expect(hasTimes(routine)).toBe(true); expect(hasTimes(copy)).toBe(false);
  });
  it('po rozdzieleniu przechodzi do następnej pustej pozycji zamiast dodawać nową', () => {
    const [first, second] = splitRepetitions({ ...element, timeMs: 1234 });
    expect(isWaitingForTime(second, first!)).toBe(true);
    expect(isWaitingForTime({ ...second!, timeMs: 1100 }, first!)).toBe(false);
    expect(isWaitingForTime({ ...second!, elementCode: '41o' }, first!)).toBe(false);
    expect(isWaitingForTime({ ...second!, repetitions: 2 }, first!)).toBe(false);
    expect(isWaitingForTime(undefined, first!)).toBe(false);
  });
  it('streszcza zwinięte wejście w jednej linii', () => {
    expect(entrySummary({ defaultExecutionTypeName: 'Siatka', activities: [element, { ...element, repetitions: 1, timeMs: 1234 }, routine] }))
      .toBe('40o ×5 · 40o 1,234 s · Układ A 2–3 4,2 s');
    expect(entrySummary({ defaultExecutionTypeName: 'Siatka', activities: [] })).toBe('Brak czynności');
  });
});

const apparatus: Apparatus[] = [
  { id: '1', name: 'Trampolina', catalog: 'trampoline', tracksTime: true },
  { id: '2', name: 'DMT', catalog: 'trampoline', tracksTime: false },
  { id: '3', name: 'Stara', catalog: 'trampoline', tracksTime: false, hidden: true },
];

describe('sprzęt w wejściach i statystykach', () => {
  it('pierwsze wejście dostaje domyślny sprzęt, kolejne sprzęt poprzedniego', () => {
    expect(nextEntryApparatus([], apparatus)?.name).toBe('Trampolina');
    expect(nextEntryApparatus([{ defaultExecutionTypeName: 'Siatka', apparatusId: '2', activities: [] }], apparatus)?.name).toBe('DMT');
    // A hidden (or removed) apparatus is not continued: back to the default.
    expect(nextEntryApparatus([{ defaultExecutionTypeName: 'Siatka', apparatusId: '3', activities: [] }], apparatus)?.name).toBe('Trampolina');
    expect(nextEntryApparatus([], [])).toBeUndefined();
  });

  it('w wejściu są tylko układy jego sprzętu', () => {
    const routines: Routine[] = [{ id: 'a', name: 'Układ', slots: [], apparatusId: '1' }, { id: 'b', name: 'Podejście', slots: [], apparatusId: '2' }, { id: 'c', name: 'Bez sprzętu', slots: [] }];
    expect(routinesForApparatus(routines, '2').map((item) => item.id)).toEqual(['b', 'c']);
    expect(routinesForApparatus(routines, undefined).map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('statystyki pamiętają wybór, a bez niego pokazują domyślny sprzęt', () => {
    expect(statsApparatusChoice(apparatus, null)).toBe('1');
    expect(statsApparatusChoice(apparatus, '2')).toBe('2');
    expect(statsApparatusChoice(apparatus, 'all')).toBe('all');
    expect(statsApparatusChoice(apparatus, '3')).toBe('1');
    expect(statsApparatusChoice([apparatus[0]], '2')).toBe('all');
  });
});

describe('duplikowanie zaznaczonych wejść', () => {
  it('kopiuje zaznaczone wejścia na koniec (na górę listy), bez id i bez czasów', () => {
    const entries = [
      { id: '1', clientKey: 'a', defaultExecutionTypeName: 'Siatka', apparatusId: '2', apparatusName: 'DMT', unfinished: true, activities: [{ ...element, id: '9', repetitions: 1, timeMs: 1234, unfinished: true }] },
      { id: '2', clientKey: 'b', defaultExecutionTypeName: 'Materac', activities: [{ id: '10', type: 'routine' as const, repetitions: 1, routineName: 'U', executionTypeName: 'Siatka', timeMs: 5000, elements: [{ code: '40o', executionTypeName: 'Siatka', timeMs: 900, unfinished: true }] }] },
      { id: '3', clientKey: 'c', defaultExecutionTypeName: 'Siatka', activities: [] },
    ];
    let n = 0;
    const result = duplicateEntries(entries, new Set(['a', 'b']), () => `nowy-${++n}`);
    expect(result).toHaveLength(5);
    expect(result.slice(0, 3)).toEqual(entries);
    const [copyA, copyB] = result.slice(3);
    // A copy is the same as the original, also its unfinished marks; only times are left out.
    expect(copyA).toMatchObject({ id: undefined, clientKey: 'nowy-1', apparatusId: '2', apparatusName: 'DMT', unfinished: true, defaultExecutionTypeName: 'Siatka' });
    expect(copyA.activities[0]).toEqual({ ...entries[0].activities[0], id: undefined, timeMs: null });
    expect(entryHasUnfinished(copyA)).toBe(true);
    expect(copyB.activities[0]).toMatchObject({ timeMs: null, elements: [{ code: '40o', timeMs: null, unfinished: true }] });
    // The originals keep their times.
    expect(entries[0].activities[0].timeMs).toBe(1234);
  });
});

describe('zaznaczone pozycje w jednym wejściu', () => {
  const activities: Activity[] = [
    { ...element, id: 'a', repetitions: 2 },
    { ...element, id: 'b', repetitions: 1, elementCode: '41o', timeMs: 1234 },
    { ...routine, id: 'c', timeMs: null, elements: [{ code: '41o', executionTypeName: 'Siatka' }, { code: '800o', executionTypeName: 'Materac' }] },
    { ...element, id: 'd', repetitions: 3, elementCode: '800<' },
  ];

  it('ustawia liczbę wykonań i pomija pozycje z czasem', () => {
    const result = setRepetitions(activities, new Set([0, 1, 2]), 4);
    expect(result.skipped).toBe(1);
    expect(result.activities.map((item) => item.repetitions)).toEqual([4, 1, 4, 3]);
    expect(result.activities[1]).toBe(activities[1]);
    expect(result.activities[3]).toBe(activities[3]);
    // A time in one routine element is also a single execution.
    expect(setRepetitions([routine], new Set([0]), 3).skipped).toBe(1);
  });

  it('ustawia lądowanie pozycji, a w układzie — ostatniego elementu', () => {
    const result = setLanding(activities, new Set([2, 3]), { id: 'mat', name: 'Materac' });
    expect(result[2]).toMatchObject({ executionTypeId: 'mat', executionTypeName: 'Materac' });
    expect(result[2].elements?.map((item) => item.executionTypeName)).toEqual(['Siatka', 'Materac']);
    expect(result[3]).toMatchObject({ executionTypeId: 'mat', executionTypeName: 'Materac' });
    expect(result[0]).toBe(activities[0]);
    // The original snapshot objects are untouched.
    expect(activities[2].elements?.[0].executionTypeName).toBe('Siatka');
  });

  it('duplikuje zaznaczone na koniec wejścia, bez id i czasów', () => {
    const result = duplicateActivities(activities, new Set([1, 0]));
    expect(result.map((item) => item.elementCode ?? item.routineName)).toEqual(['40o', '41o', 'Układ A', '800<', '40o', '41o']);
    expect(result.slice(4).every((item) => item.id === undefined && item.timeMs === null)).toBe(true);
    expect(result[4].repetitions).toBe(2);
    expect(activities[1].timeMs).toBe(1234);
  });

  it('usuwa zaznaczone i przestawia kolejność', () => {
    expect(removeActivities(activities, new Set([0, 2])).map((item) => item.id)).toEqual(['b', 'd']);
    expect(moveActivity(activities, 3, 0).map((item) => item.id)).toEqual(['d', 'a', 'b', 'c']);
    expect(moveActivity(activities, 0, 2).map((item) => item.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveActivity(activities, 1, 1)).toBe(activities);
    expect(moveActivity(activities, -1, 2)).toBe(activities);
    expect(moveActivity(activities, 0, 9)).toBe(activities);
  });
});

describe('połączenia i nieukończone elementy', () => {
  const net = { id: 'net', name: 'Siatka' }; const track = { id: 'track', name: 'Ścieżka' }; const off = { id: 'off', name: 'Zeskok' };
  const single = (code: string, extra: Partial<Activity> = {}): Activity => ({ type: 'element', repetitions: 1, elementId: code, elementCode: code, executionTypeId: off.id, executionTypeName: off.name, ...extra });

  it('elementy przed ostatnim lądują na Siatce (trampolina, DMT) albo Ścieżce; ostatni na wybranym miejscu', () => {
    expect(intermediateLanding([net, off, track], 'tumbling')).toBe(track);
    expect(intermediateLanding([net, off, track], 'trampoline')).toBe(net);
    expect(intermediateLanding([off], 'trampoline')).toBeUndefined();
    const elements = [{ code: '(', executionTypeName: 'Zeskok' }, { code: 'F', executionTypeName: 'Zeskok' }, { code: '00/', executionTypeName: 'Siatka' }];
    expect(applyLandingRule(elements, off, track).map((item) => item.executionTypeName)).toEqual(['Ścieżka', 'Ścieżka', 'Zeskok']);
    // Without the intermediate place nothing but the last one changes.
    expect(applyLandingRule(elements, off, undefined).map((item) => item.executionTypeName)).toEqual(['Zeskok', 'Zeskok', 'Zeskok']);
  });

  it('łączy zaznaczone pozycje w połączenie w miejscu pierwszej; ostatni element zachowuje swoje lądowanie', () => {
    const activities = [single('('), single('X'), single('F', { unfinished: true }), single('00/', { timeMs: 1200 })];
    const result = combineActivities(activities, new Set([3, 0, 2]), track)!;
    expect(result.repetitionsReset).toBe(false);
    expect(result.activities.map((item) => item.type)).toEqual(['combo', 'element']);
    const combo = result.activities[0]!;
    expect(combo).toMatchObject({ type: 'combo', repetitions: 1, executionTypeName: 'Zeskok', timeMs: null });
    expect(combo.elements?.map((item) => [item.code, item.executionTypeName, !!item.unfinished, item.timeMs ?? null])).toEqual([['(', 'Ścieżka', false, null], ['F', 'Ścieżka', true, null], ['00/', 'Zeskok', false, 1200]]);
    expect(result.activities[1]!.elementCode).toBe('X');
    // A combo joins further positions element by element; routines cannot be joined.
    const bigger = combineActivities([combo, single('2.', { repetitions: 3 })], new Set([0, 1]), track)!;
    expect(bigger.repetitionsReset).toBe(true);
    expect(bigger.activities[0]!.elements?.map((item) => item.code)).toEqual(['(', 'F', '00/', '2.']);
    expect(combineActivities([single('('), routine], new Set([0, 1]), track)).toBeNull();
    expect(combineActivities([single('(')], new Set([0]), track)).toBeNull();
    // The same number of executions is kept.
    expect(combineActivities([single('(', { repetitions: 3 }), single('F', { repetitions: 3 })], new Set([0, 1]), track)!.activities[0]!.repetitions).toBe(3);
  });

  it('rozłącza połączenie na pojedyncze pozycje i tworzy z niego sloty układu', () => {
    const combo = combineActivities([single('('), single('F'), single('00/', { timeMs: 900 })], new Set([0, 1, 2]), track)!.activities[0]!;
    const parts = splitCombo(combo);
    expect(parts.map((item) => [item.type, item.elementCode, item.executionTypeName, item.timeMs])).toEqual([['element', '(', 'Ścieżka', null], ['element', 'F', 'Ścieżka', null], ['element', '00/', 'Zeskok', 900]]);
    expect(splitCombo({ ...combo, repetitions: 2 }).every((item) => item.repetitions === 2 && item.timeMs === null)).toBe(true);
    const failedTwice = { ...combo, repetitions: 2, elements: combo.elements!.map((item, index) => ({ ...item, timeMs: null, unfinished: index === 2 })) };
    expect(splitCombo(failedTwice).map((item) => item.unfinished)).toEqual([false, false, true]);
    expect(comboSlots(combo)).toEqual([{ elementId: '(', code: '(', name: undefined, position: 1 }, { elementId: 'F', code: 'F', name: undefined, position: 2 }, { elementId: '00/', code: '00/', name: undefined, position: 3 }].map((slot) => ({ ...slot, name: null })));
  });

  it('nieukończone przy ×N oddziela jedno wykonanie; wejście jest nieukończone przez swój element', () => {
    const [rest, failed] = splitOffUnfinished(single('40o', { repetitions: 5, id: '9' }));
    expect(rest).toMatchObject({ id: '9', repetitions: 4 }); expect(failed).toMatchObject({ id: undefined, repetitions: 1, unfinished: true });
    const [routineRest, routineFailed] = splitOffUnfinished({ ...routine, repetitions: 2, timeMs: null, elements: [{ code: '41o', executionTypeName: 'Siatka' }, { code: '800o', executionTypeName: 'Materac' }] });
    expect(routineRest!.repetitions).toBe(1); expect(routineFailed).toMatchObject({ repetitions: 1, unfinished: false });
    expect(splitOffUnfinished(single('40o'))).toHaveLength(1);
    // An unfinished element can be ×N (it failed every time); only a time keeps a position ×1.
    expect(isSingleExecution(single('40o', { unfinished: true }))).toBe(false);
    expect(isSingleExecution(single('40o', { timeMs: 1000 }))).toBe(true);
    expect(entryHasUnfinished({ defaultExecutionTypeName: 'Siatka', activities: [single('40o'), single('41o', { unfinished: true })] })).toBe(true);
    expect(entryHasUnfinished({ defaultExecutionTypeName: 'Siatka', unfinished: true, activities: [single('40o')] })).toBe(false);
    const middle = { ...routine, elements: [{ code: '41o', executionTypeName: 'Siatka', unfinished: true }, { code: '800o', executionTypeName: 'Materac' }] };
    expect(unfinishedInMiddle(middle)).toBe(true);
    expect(unfinishedInMiddle({ ...middle, elements: [{ code: '41o', executionTypeName: 'Siatka' }, { code: '800o', executionTypeName: 'Materac', unfinished: true }] })).toBe(false);
    // Duplicates and bulk changes keep the mark; another timed attempt starts clean.
    expect(duplicateActivities([single('40o', { unfinished: true })], new Set([0]))[1]!.unfinished).toBe(true);
    expect(nextTimedCopy(single('40o', { unfinished: true })).unfinished).toBe(false);
    // ×3 that failed every time, split for times: still three failed attempts.
    expect(splitRepetitions(single('40o', { repetitions: 3, unfinished: true })).map((item) => item.unfinished)).toEqual([true, true, true]);
    expect(setRepetitions([single('40o', { unfinished: true })], new Set([0]), 3)).toMatchObject({ skipped: 0, activities: [{ repetitions: 3, unfinished: true }] });
  });
});

describe('zmiana elementu w dodanej pozycji', () => {
  const next = { id: '22', code: '800<', name: null };
  it('pojedynczy element: zostają wykonania, lądowanie, czas i oznaczenie', () => {
    const before: Activity = { ...element, elementName: 'salto', executionTypeId: '4', unfinished: true };
    expect(replaceElement(before, next)).toEqual({ ...before, elementId: '22', elementCode: '800<', elementName: null });
    expect(replaceElement({ ...element, repetitions: 1, timeMs: 1234 }, next).timeMs).toBe(1234);
    expect(before.elementCode).toBe('40o');
  });
  it('połączenie: zmienia się tylko wskazane miejsce, także gdy element się powtarza', () => {
    const item = (code: string, executionTypeName = 'Siatka') => ({ elementId: code, code, executionTypeName, timeMs: 900, unfinished: true });
    const combo: Activity = { type: 'combo', repetitions: 3, executionTypeName: 'Materac', elements: [item('40o'), item('41o'), item('40o', 'Materac')] };
    const changed = replaceElement(combo, next, 2);
    expect(changed).toEqual({ ...combo, elements: [combo.elements![0], combo.elements![1], { ...combo.elements![2], elementId: '22', code: '800<', name: null }] });
    expect(replaceElement(combo, next)).toBe(combo);
  });
  it('wykonanie układu zostaje bez zmian', () => { expect(replaceElement(routine, next, 0)).toBe(routine); });
});
