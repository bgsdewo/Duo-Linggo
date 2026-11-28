import { examSetSchema, LEVELS, placementSchema, unitSchema, type ExamSet, type Level, type Question, type Unit } from '../content/schema';

const unitFiles = import.meta.glob('../content/{a1,a2,b1,b2,c1,c2}/*.json', { eager: true, import: 'default' });
const placementFile = import.meta.glob('../content/placement/placement.json', { eager: true, import: 'default' });

export const units: Unit[] = Object.values(unitFiles)
  .map((raw) => unitSchema.parse(raw))
  .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.order - b.order);

const examFiles = import.meta.glob('../content/exam/*/*.json', { eager: true, import: 'default' });
export const examSets: ExamSet[] = Object.values(examFiles)
  .map((raw) => examSetSchema.parse(raw))
  .sort((a, b) => a.exam.localeCompare(b.exam) || a.skill.localeCompare(b.skill) || a.order - b.order);

export function getExamSet(id: string): ExamSet | undefined {
  return examSets.find((s) => s.id === id);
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
for (const u of units) for (const q of u.questions) questionIndex.set(q.id, q);
export function getQuestion(id: string): Question | undefined {
  return questionIndex.get(id);
}

export { lessonsOf, findLesson, type Lesson } from './lessons';
