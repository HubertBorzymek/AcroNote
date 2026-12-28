import { describe, expect, it } from 'vitest';
import { completedText, percent, successText } from './completion';

describe('ukończone wejścia i skuteczność', () => {
  it('opisuje ukończone wejścia tylko wtedy, gdy jakieś były nieukończone', () => {
    expect(completedText(9, 1)).toBe('ukończone 8 z 9');
    expect(completedText(9, 0)).toBeNull();
    expect(completedText(0, 0)).toBeNull();
    expect(percent(8, 9)).toBe(89);
  });

  it('podaje udane próby elementu', () => {
    expect(successText(13, 1)).toBe('udane 12 z 13 (92%)');
    expect(successText(0, 0)).toBeNull();
  });
});
