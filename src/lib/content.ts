import {
  examSetSchema,
  LEVELS,
  placementSchema,
  rubricSchema,
  speakingTaskSchema,
  unitSchema,
  writingTaskSchema,
  type ExamItem,
  type ExamSet,
  type Level,
  type Question,
  type Rubric,
  type Unit,
} from '../content/schema';
import { allQuestions } from './generate';

const unitFiles = import.meta.glob('../content/{a1,a2,b1,b2,c1,c2}/*.json', { eager: true, import: 'default' });
const placementFile = import.meta.glob('../content/placement/placement.json', { eager: true, import: 'default' });

export const units: Unit[] = Object.values(unitFiles)
  .map((raw) => unitSchema.parse(raw))
  .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.order - b.order);

const examFiles = import.meta.glob('../content/exam/{ielts,toefl}/*.json', { eager: true, import: 'default' });
const SKILL_ORDER = ['reading', 'listening', 'writing', 'speaking'];

/** All Exam Prep items: auto-scored practice sets, writing tasks and speaking tasks. */
export const examItems: ExamItem[] = Object.values(examFiles)
  .map((raw) => {
    const kind = (raw as { kind?: string }).kind;
    return kind === 'writing' ? writingTaskSchema.parse(raw) : kind === 'speaking' ? speakingTaskSchema.parse(raw) : examSetSchema.parse(raw);
  })
  .sort((a, b) => a.exam.localeCompare(b.exam) || SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill) || a.order - b.order);

export const examSets: ExamSet[] = examItems.filter((x): x is ExamSet => x.kind === 'practice');

export function getExamItem(id: string): ExamItem | undefined {
  return examItems.find((s) => s.id === id);
}

const rubricFiles = import.meta.glob('../content/exam/rubrics/*.json', { eager: true, import: 'default' });
const rubrics: Rubric[] = Object.values(rubricFiles).map((raw) => rubricSchema.parse(raw));
export function getRubric(id: string): Rubric | undefined {
  return rubrics.find((r) => r.id === id);
}

export const placement = placementSchema.parse(Object.values(placementFile)[0]);

export function unitsOf(level: Level): Unit[] {
  return units.filter((u) => u.level === level);
}

export function levelHasContent(level: Level): boolean {
  return units.some((u) => u.level === level);
}

export function getUnit(id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}

const questionIndex = new Map<string, Question>();
for (const u of units) for (const q of allQuestions(u)) questionIndex.set(q.id, q);
export function getQuestion(id: string): Question | undefined {
  return questionIndex.get(id);
}

export { lessonsOf, findLesson, type Lesson } from './lessons';
