import { describe, expect, it } from 'vitest';
import type { Rubric } from '../content/schema';
import { estimateToefl, overallFromRubric, wordCount } from './examScore';

const ielts: Rubric = {
  id: 'ielts-writing', exam: 'ielts', skill: 'writing', overall: 'ielts-mean',
  criteria: ['a', 'b', 'c', 'd'].map((key) => ({ key, name: key, nameId: key, levels: [{ score: 5, desc: 'x' }, { score: 6, desc: 'y' }] })),
};
const toefl: Rubric = { ...ielts, id: 'toefl-writing', exam: 'toefl', overall: 'toefl-holistic', criteria: [ielts.criteria[0]] };

describe('overallFromRubric', () => {
  it('IELTS rounds the mean to .5 with .25 and .75 rounding up', () => {
    expect(overallFromRubric(ielts, { a: 6, b: 6, c: 6, d: 7 })).toBe(6.5); // 6.25
    expect(overallFromRubric(ielts, { a: 6, b: 7, c: 7, d: 7 })).toBe(7); // 6.75
    expect(overallFromRubric(ielts, { a: 6, b: 6, c: 7, d: 7 })).toBe(6.5);
    expect(overallFromRubric(ielts, { a: 6, b: 6, c: 6 })).toBeNull();
  });
  it('TOEFL holistic 0–5 → 1–6', () => {
    expect(overallFromRubric(toefl, { a: 4 })).toBe(5);
    expect(overallFromRubric(toefl, { a: 0 })).toBe(1);
  });
});

describe('estimateToefl & wordCount', () => {
  it('maps practice score to 1–6 in half steps', () => {
    expect(estimateToefl(0, 6)).toBe(1);
    expect(estimateToefl(6, 6)).toBe(6);
    expect(estimateToefl(3, 6)).toBe(3.5);
  });
  it('counts words, ignoring stray punctuation', () => {
    expect(wordCount('  Hello, world — it\'s 2026! ')).toBe(4);
    expect(wordCount('')).toBe(0);
  });
});
