import { LEVELS, type Level, type Question } from '../content/schema';

export const PLACEMENT_LEVEL_PASS = 0.6;

/** Walk levels upward; stop at the first level scored below 60%. That level is where learning starts. */
export function placementLevel(questions: Question[], outcomes: { id: string; correct: boolean }[]): { level: Level; perLevel: { level: Level; correct: number; total: number }[] } {
  const ok = new Map(outcomes.map((o) => [o.id, o.correct]));
  const perLevel = LEVELS.map((level) => {
    const qs = questions.filter((q) => q.level === level);
    return { level, correct: qs.filter((q) => ok.get(q.id)).length, total: qs.length };
  }).filter((x) => x.total > 0);
  let idx = 0;
  for (const pl of perLevel) {
    if (pl.correct / pl.total >= PLACEMENT_LEVEL_PASS) idx = LEVELS.indexOf(pl.level) + 1;
    else break;
  }
  return { level: LEVELS[Math.min(idx, LEVELS.length - 1)], perLevel };
}
