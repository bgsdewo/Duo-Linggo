import type { Question, Unit } from '../content/schema';

export interface Lesson {
  id: string; // `${unitId}-l${n}`
  unitId: string;
  index: number;
  module: 'vocab' | 'grammar' | 'practice';
  questions: Question[];
}

const MAX = 10;
const MODULES = ['vocab', 'grammar', 'practice'] as const;

/** Lessons are derived from a unit: one or more per module, max 10 questions each. Deterministic. */
export function lessonsOf(unit: Unit): Lesson[] {
  const out: Lesson[] = [];
  for (const m of MODULES) {
    const qs = unit.questions.filter((q) => q.module === m);
    const chunks = Math.ceil(qs.length / MAX);
    const size = Math.ceil(qs.length / Math.max(1, chunks));
    for (let i = 0; i < qs.length; i += size) {
      out.push({ id: `${unit.id}-l${out.length + 1}`, unitId: unit.id, index: out.length, module: m, questions: qs.slice(i, i + size) });
    }
  }
  return out;
}

export function findLesson(units: Unit[], lessonId: string): { unit: Unit; lesson: Lesson } | undefined {
  for (const unit of units) {
    if (!lessonId.startsWith(unit.id + '-')) continue;
    const lesson = lessonsOf(unit).find((l) => l.id === lessonId);
    if (lesson) return { unit, lesson };
  }
  return undefined;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
