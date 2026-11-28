/** SM-2 spaced repetition. Items are keyed by question id (or `vocab:<unit>:<word>`). */
export interface SrsItem {
  id: string;
  ease: number; // easiness factor, min 1.3
  interval: number; // days
  reps: number; // consecutive correct reviews
  due: number; // epoch ms
  lapses: number;
}

const DAY = 24 * 60 * 60 * 1000;

export function newItem(id: string, now = Date.now()): SrsItem {
  return { id, ease: 2.5, interval: 0, reps: 0, due: now, lapses: 0 };
}

/**
 * quality 0..5 (SM-2). We use: wrong = 1, correct = 4, easy = 5.
 * Wrong answers reset repetition and make the item due right away.
 */
export function review(item: SrsItem, quality: number, now = Date.now()): SrsItem {
  const q = Math.max(0, Math.min(5, quality));
  const ease = Math.max(1.3, item.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  if (q < 3) {
    return { ...item, ease, reps: 0, interval: 0, due: now, lapses: item.lapses + 1 };
  }
  const reps = item.reps + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(item.interval * ease);
  return { ...item, ease, reps, interval, due: now + interval * DAY };
}

export function isDue(item: SrsItem, now = Date.now()): boolean {
  return item.due <= now;
}

/** Items that are "learned" enough to leave the review queue view (interval ≥ 21 days). */
export function isMature(item: SrsItem): boolean {
  return item.interval >= 21;
}
