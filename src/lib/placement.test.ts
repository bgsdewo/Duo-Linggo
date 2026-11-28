import { describe, expect, it } from 'vitest';
import type { Question } from '../content/schema';
import { placementLevel } from './placement';

const mk = (id: string, level: Question['level']): Question => ({
  id, level, module: 'exam', topic: 'x', exam: null, skill: null, type: 'choice', prompt: 'p', options: ['a', 'b'], answer: 0,
});

describe('placementLevel', () => {
  const qs = [mk('a', 'A1'), mk('b', 'A1'), mk('c', 'A2'), mk('d', 'A2'), mk('e', 'B1'), mk('f', 'B1')];
  it('all wrong → A1', () => {
    expect(placementLevel(qs, qs.map((q) => ({ id: q.id, correct: false }))).level).toBe('A1');
  });
  it('passes A1 and A2 → B1', () => {
    const oc = qs.map((q) => ({ id: q.id, correct: q.level !== 'B1' }));
    expect(placementLevel(qs, oc).level).toBe('B1');
  });
  it('stops at first failed level even if later levels pass', () => {
    const oc = qs.map((q) => ({ id: q.id, correct: q.level !== 'A2' }));
    expect(placementLevel(qs, oc).level).toBe('A2');
  });
});
