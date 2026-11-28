import { describe, expect, it } from 'vitest';
import type { Unit } from '../content/schema';
import { buildEntries, filterEntries, letterOf } from './reference';

const unit = {
  id: 'a1-u01', level: 'A1', order: 1, title: 't', titleId: 't',
  vocab: [{ word: 'go', meaning: 'pergi', example: 'I go home.' }, { word: 'hello', meaning: 'halo', example: 'Hello!' }],
  grammar: { topic: 'x', title: 'x', explanation: 'x', examples: ['x'] },
  questions: [],
} as unknown as Unit;

describe('reference A–Z', () => {
  const entries = buildEntries([unit]);
  it('merges unit vocab with verb forms and dedupes', () => {
    const go = entries.filter((e) => e.word === 'go');
    expect(go).toHaveLength(1);
    expect(go[0]).toMatchObject({ meaning: 'pergi', level: 'A1', v2: 'went', v3: 'gone' });
  });
  it('is sorted A–Z', () => {
    const words = entries.map((e) => e.word.toLowerCase());
    expect([...words].sort((a, b) => a.localeCompare(b))).toEqual(words);
  });
  it('searches English, Indonesian and verb forms', () => {
    expect(filterEntries(entries, 'went').some((e) => e.word === 'go')).toBe(true);
    expect(filterEntries(entries, 'halo').map((e) => e.word)).toContain('hello');
  });
  it('letterOf', () => {
    expect(letterOf('apple')).toBe('A');
    expect(letterOf('4-day')).toBe('#');
  });
});
