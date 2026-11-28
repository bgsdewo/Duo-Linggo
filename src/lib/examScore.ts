import type { Rubric } from '../content/schema';
import { estimateBand, formatBand } from './ielts';

export type ExamName = 'ielts' | 'toefl';

/**
 * TOEFL iBT (2026) reports 1–6 in half steps. Rough estimate from a practice score:
 * linear 1 → 6, rounded to the nearest 0.5. Indicative only.
 */
export function estimateToefl(correct: number, total: number): number {
  if (total <= 0) return 1;
  return Math.min(6, Math.max(1, Math.round((1 + 5 * (correct / total)) * 2) / 2));
}

export function estimateScore(exam: ExamName, skill: string, correct: number, total: number): number {
  if (exam === 'toefl') return estimateToefl(correct, total);
  return estimateBand(skill === 'listening' ? 'listening' : 'reading', correct, total);
}

export function formatScore(exam: ExamName, n: number): string {
  return exam === 'toefl' ? n.toFixed(1) : formatBand(n);
}

/** IELTS: mean of criteria rounded to nearest 0.5 (.25 → up, .75 → up). TOEFL: holistic 0–5 → 1–6. */
export function overallFromRubric(rubric: Rubric, scores: Record<string, number>): number | null {
  const vals = rubric.criteria.map((c) => scores[c.key]);
  if (vals.some((v) => v === undefined)) return null;
  if (rubric.overall === 'toefl-holistic') return Math.min(6, Math.max(1, vals[0] + 1));
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.floor(mean * 2 + 0.5) / 2;
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}
