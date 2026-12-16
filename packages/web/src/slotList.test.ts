import { describe, expect, it } from 'vitest';
import { duplicateSlots, moveSlot, removeSlots } from './components/SlotList';
import type { RoutineSlot } from './types';

const slots: RoutineSlot[] = ['40o', '41o', '800o', '831o'].map((code, index) => ({ id: `s${index}`, elementId: `e${index}`, code, position: index + 1 }));

describe('szablon układu: elementy jak pozycje w wejściu', () => {
  it('duplikuje zaznaczone na koniec układu, bez id pozycji, i numeruje od nowa', () => {
    const result = duplicateSlots(slots, new Set([2, 0]));
    expect(result.map((slot) => [slot.code, slot.position])).toEqual([['40o', 1], ['41o', 2], ['800o', 3], ['831o', 4], ['40o', 5], ['800o', 6]]);
    expect(result.slice(4).every((slot) => slot.id === undefined)).toBe(true);
    expect(result[4]!.elementId).toBe('e0');
  });
  it('usuwa zaznaczone i przestawia przeciąganiem', () => {
    expect(removeSlots(slots, new Set([1, 3])).map((slot) => [slot.code, slot.position])).toEqual([['40o', 1], ['800o', 2]]);
    expect(moveSlot(slots, 3, 0).map((slot) => [slot.code, slot.position])).toEqual([['831o', 1], ['40o', 2], ['41o', 3], ['800o', 4]]);
    expect(moveSlot(slots, 1, 1)).toBe(slots);
  });
});
