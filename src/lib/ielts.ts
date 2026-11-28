/**
 * Rough IELTS band estimate: scale the practice score to the 40-question test
 * and use the commonly published raw-score → band tables. Short practice sets
 * are only an indication, not an official score.
 */
const LISTENING: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];
const READING_ACADEMIC: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];

export function estimateBand(skill: 'listening' | 'reading', correct: number, total: number): number {
  if (total <= 0) return 0;
  const raw40 = Math.round((correct / total) * 40);
  const table = skill === 'listening' ? LISTENING : READING_ACADEMIC;
  for (const [min, band] of table) if (raw40 >= min) return band;
  return raw40 > 0 ? 2 : 0;
}

export function formatBand(b: number): string {
  return Number.isInteger(b) ? `${b}.0` : String(b);
}
