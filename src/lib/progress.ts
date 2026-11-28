import { LEVELS, type Level, type Unit } from '../content/schema';
import type { ProgressData } from '../app/store';
import { lessonsOf } from './lessons';
import { LEVEL_EXAM_PASS } from './scoring';
import { isDue } from './srs';

type P = Pick<ProgressData, 'startLevel' | 'examScores' | 'completedLessons'>;

export function examPassed(p: P, level: Level): boolean {
  return (p.examScores[level] ?? 0) >= LEVEL_EXAM_PASS;
}

/** Level is open if it is at/below the placement level, or the previous level's exam was passed. */
export function isLevelUnlocked(p: P, level: Level): boolean {
  const i = LEVELS.indexOf(level);
  if (i <= LEVELS.indexOf(p.startLevel)) return true;
  return examPassed(p, LEVELS[i - 1]);
}

/** Levels below the placement level, or with a passed exam, have every unit/lesson open. */
function levelFullyOpen(p: P, level: Level): boolean {
  return LEVELS.indexOf(level) < LEVELS.indexOf(p.startLevel) || examPassed(p, level);
}

export function isUnitComplete(p: P, unit: Unit): boolean {
  return lessonsOf(unit).every((l) => p.completedLessons[l.id]);
}

/** Any lesson of this unit already completed (also covers progress made before new stages were added). */
function hasProgress(p: P, unit: Unit): boolean {
  return lessonsOf(unit).some((l) => p.completedLessons[l.id]);
}

export function isUnitUnlocked(p: P, unit: Unit, levelUnits: Unit[]): boolean {
  if (!isLevelUnlocked(p, unit.level)) return false;
  if (levelFullyOpen(p, unit.level)) return true;
  const i = levelUnits.findIndex((u) => u.id === unit.id);
  if (i <= 0) return true;
  // a unit stays open once started, or when any later unit was started (old progress before new stages existed)
  return isUnitComplete(p, levelUnits[i - 1]) || levelUnits.slice(i).some((u) => hasProgress(p, u));
}

export function isLessonUnlocked(p: P, unit: Unit, lessonIndex: number, levelUnits: Unit[]): boolean {
  if (!isUnitUnlocked(p, unit, levelUnits)) return false;
  if (levelFullyOpen(p, unit.level) || lessonIndex === 0) return true;
  const ls = lessonsOf(unit);
  // open if the previous stage is done, or if a later stage was already completed (stages added after that progress)
  return !!p.completedLessons[ls[lessonIndex - 1].id] || ls.slice(lessonIndex).some((l) => p.completedLessons[l.id]);
}

/** The next lesson to do on a level (first unlocked, not completed). */
export function nextLessonId(p: P, levelUnits: Unit[]): string | null {
  for (const u of levelUnits) {
    const ls = lessonsOf(u);
    for (const l of ls) if (!p.completedLessons[l.id] && isLessonUnlocked(p, u, l.index, levelUnits)) return l.id;
  }
  return null;
}

export function dueItemIds(srs: ProgressData['srs'], now = Date.now()): string[] {
  return Object.values(srs)
    .filter((it) => isDue(it, now))
    .sort((a, b) => a.due - b.due)
    .map((it) => it.id);
}
