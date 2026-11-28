import { describe, expect, it } from 'vitest';
import { isDue, newItem, review } from './srs';

const DAY = 86400000;

describe('SM-2', () => {
  it('new item is due now', () => {
    expect(isDue(newItem('a', 1000), 1000)).toBe(true);
  });
  it('correct answers grow the interval 1 → 6 → ×ease', () => {
    let it1 = review(newItem('a', 0), 4, 0);
    expect(it1.interval).toBe(1);
    expect(it1.due).toBe(DAY);
    it1 = review(it1, 4, DAY);
    expect(it1.interval).toBe(6);
    it1 = review(it1, 4, 7 * DAY);
    expect(it1.interval).toBe(Math.round(6 * it1.ease));
  });
  it('wrong answer resets and lowers ease but not below 1.3', () => {
    let item = newItem('a', 0);
    for (let i = 0; i < 20; i++) item = review(item, 1, 0);
    expect(item.ease).toBe(1.3);
    expect(item.reps).toBe(0);
    expect(item.lapses).toBe(20);
    expect(isDue(item, 0)).toBe(true);
  });
});
