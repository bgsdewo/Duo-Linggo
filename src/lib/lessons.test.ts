import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { questionSchema, unitSchema, type Unit } from '../content/schema';
import { allQuestions } from './generate';
import { lessonsOf } from './lessons';

const root = join(__dirname, '..', 'content');
const units: Unit[] = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].flatMap((lvl) =>
  readdirSync(join(root, lvl)).map((f) => unitSchema.parse(JSON.parse(readFileSync(join(root, lvl, f), 'utf8')))),
);

describe('lessons per unit', () => {
  it('keeps the original lesson ids and order (old progress stays valid)', () => {
    const ids = lessonsOf(units[0]).map((l) => l.id);
    expect(ids).toEqual(['a1-u01-l1', 'a1-u01-v2', 'a1-u01-v3', 'a1-u01-v4', 'a1-u01-l2', 'a1-u01-g2', 'a1-u01-gp2', 'a1-u01-l3', 'a1-u01-pp2', 'a1-u01-rev']);
  });
  it('every unit has at least 10 stages of 4–10 questions', () => {
    for (const u of units) {
      const ls = lessonsOf(u);
      expect(ls.length, u.id).toBeGreaterThanOrEqual(10);
      for (const l of ls.filter((x) => !x.sample)) {
        expect(l.questions.length, l.id).toBeGreaterThanOrEqual(4);
        expect(l.questions.length, l.id).toBeLessThanOrEqual(10);
      }
    }
  });
  it('generated questions are valid and ids are unique across all content', () => {
    const seen = new Set<string>();
    for (const u of units)
      for (const q of allQuestions(u)) {
        const r = questionSchema.safeParse(q);
        expect(r.success, `${q.id}: ${r.success ? '' : r.error.issues[0].message}`).toBe(true);
        expect(seen.has(q.id), `duplicate ${q.id}`).toBe(false);
        seen.add(q.id);
      }
    expect(seen.size).toBeGreaterThan(1500);
  });
  it('cloze answers are the word removed from the example', () => {
    const q = allQuestions(units[0]).find((x) => x.id === 'a1-u01-gv-cloze-hello');
    expect(q).toMatchObject({ type: 'fill', prompt: '___, I am Rina. (halo)', answer: ['Hello', 'hello'] });
  });
});
