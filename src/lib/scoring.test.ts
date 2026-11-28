import { describe, expect, it } from 'vitest';
import { addDays, currentStreak, lessonXp, updateStreak } from './scoring';

describe('scoring', () => {
  it('lesson xp', () => {
    expect(lessonXp(8)).toBe(85);
  });
  it('addDays crosses months', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });
  it('streak grows on consecutive goal days and resets after gap', () => {
    let s = { streak: 0, lastGoalDay: null as string | null };
    s = updateStreak(s, 10, 30, '2026-03-01');
    expect(s.streak).toBe(0);
    s = updateStreak(s, 30, 30, '2026-03-01');
    expect(s.streak).toBe(1);
    s = updateStreak(s, 60, 30, '2026-03-01');
    expect(s.streak).toBe(1);
    s = updateStreak(s, 40, 30, '2026-03-02');
    expect(s.streak).toBe(2);
    expect(currentStreak(s, '2026-03-03')).toBe(2);
    expect(currentStreak(s, '2026-03-04')).toBe(0);
    s = updateStreak(s, 40, 30, '2026-03-05');
    expect(s.streak).toBe(1);
  });
});
