import type { Question, Unit } from '../content/schema';
import { grammarDrills, vocabInContext, vocabMeaning, vocabRecall, allQuestions } from './generate';

export type LessonModule = 'vocab' | 'grammar' | 'practice' | 'review';

export interface Lesson {
  /** hand-written: `${unitId}-l${n}` (unchanged ids keep old progress); generated: `-v2`, `-v3`, `-v4`, `-g2`, `-rev` */
  id: string;
  unitId: string;
  index: number;
  module: LessonModule;
  /** 1-based number within its module, for labels like "Kosakata 2" */
  num: number;
  questions: Question[];
  /** review stage: pick this many random questions from `questions` each time */
  sample?: number;
}

const MAX = 10;
const MODULES = ['vocab', 'grammar', 'practice'] as const;
const REVIEW_SIZE = 10;

const cache = new WeakMap<Unit, Lesson[]>();

/** Stages of a unit. Deterministic order; review questions are sampled at lesson start. Cached per unit object. */
export function lessonsOf(unit: Unit): Lesson[] {
  const hit = cache.get(unit);
  if (hit) return hit;
  const out: Lesson[] = [];
  let hand = 0;
  const push = (id: string, module: LessonModule, questions: Question[], sample?: number) => {
    if (!questions.length) return;
    const num = out.filter((l) => l.module === module).length + 1;
    out.push({ id, unitId: unit.id, index: out.length, module, num, questions, sample });
  };
  const extra: Record<(typeof MODULES)[number], [string, Question[]][]> = {
    vocab: [['v2', vocabMeaning(unit)], ['v3', vocabRecall(unit)], ['v4', vocabInContext(unit)]],
    grammar: [['g2', grammarDrills(unit)]],
    practice: [],
  };
  for (const m of MODULES) {
    const qs = unit.questions.filter((q) => q.module === m && !q.part);
    const chunks = Math.ceil(qs.length / MAX);
    const size = Math.ceil(qs.length / Math.max(1, chunks));
    for (let i = 0; i < qs.length; i += size) push(`${unit.id}-l${++hand}`, m, qs.slice(i, i + size));
    // questions added later (part 2) get their own stage after the generated ones
    extra[m].push([`${m[0]}p2`, unit.questions.filter((q) => q.module === m && q.part === 2)]);
    for (const [suffix, qs2] of extra[m]) {
      for (let i = 0, part = 0; i < qs2.length; i += MAX, part++) push(`${unit.id}-${suffix}${part ? `-${part + 1}` : ''}`, m, qs2.slice(i, i + MAX));
    }
  }
  push(`${unit.id}-rev`, 'review', allQuestions(unit), REVIEW_SIZE);
  cache.set(unit, out);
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
