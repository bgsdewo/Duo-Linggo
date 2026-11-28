export const XP_PER_CORRECT = 10;
export const XP_LESSON_BONUS = 5;
export const DEFAULT_DAILY_GOAL = 30;
export const LEVEL_EXAM_PASS = 0.8;

/** Local date key YYYY-MM-DD (device timezone) */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export function lessonXp(correctCount: number): number {
  return correctCount * XP_PER_CORRECT + XP_LESSON_BONUS;
}

export function accuracy(firstTryCorrect: number, total: number): number {
  return total === 0 ? 0 : firstTryCorrect / total;
}

export interface StreakState {
  streak: number;
  /** last day on which the daily goal was reached */
  lastGoalDay: string | null;
}

/** Call after XP is added. Streak grows once per day when the goal is reached. */
export function updateStreak(s: StreakState, todayXp: number, goal: number, today: string): StreakState {
  if (todayXp < goal || s.lastGoalDay === today) return s;
  const continues = s.lastGoalDay !== null && addDays(s.lastGoalDay, 1) === today;
  return { streak: continues ? s.streak + 1 : 1, lastGoalDay: today };
}

/** Streak shown to the user: broken if neither today nor yesterday reached the goal. */
export function currentStreak(s: StreakState, today: string): number {
  if (!s.lastGoalDay) return 0;
  if (s.lastGoalDay === today || addDays(s.lastGoalDay, 1) === today) return s.streak;
  return 0;
}
