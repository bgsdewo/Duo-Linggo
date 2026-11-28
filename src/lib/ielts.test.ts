import { describe, expect, it } from 'vitest';
import { chunkText } from './speech';
import { estimateBand, formatBand } from './ielts';

describe('estimateBand', () => {
  it('full marks = 9', () => {
    expect(estimateBand('reading', 8, 8)).toBe(9);
  });
  it('scales to 40 questions', () => {
    expect(estimateBand('listening', 6, 8)).toBe(7); // 30/40
    expect(estimateBand('reading', 6, 8)).toBe(7); // 30/40
    expect(estimateBand('listening', 4, 8)).toBe(5.5); // 20/40
    expect(estimateBand('reading', 0, 8)).toBe(0);
  });
  it('formats', () => {
    expect(formatBand(7)).toBe('7.0');
    expect(formatBand(6.5)).toBe('6.5');
  });
});

describe('chunkText', () => {
  it('groups sentences under max length', () => {
    const parts = chunkText('One. Two. Three is longer.', 10);
    expect(parts).toEqual(['One. Two.', 'Three is longer.']);
  });
});
