import type { Question, Unit } from '../content/schema';
import { shuffle } from './lessons';

export const vocabItemId = (unitId: string, word: string) => `vocab:${unitId}:${word}`;

/** Build a multiple-choice "what does X mean?" question for a vocab SRS item. */
export function vocabQuestion(itemId: string, units: Unit[], prompt: string): Question | undefined {
  const [, unitId, ...rest] = itemId.split(':');
  const word = rest.join(':');
  const unit = units.find((u) => u.id === unitId);
  const v = unit?.vocab.find((x) => x.word === word);
  if (!unit || !v) return undefined;
  const pool = units.filter((u) => u.level === unit.level).flatMap((u) => u.vocab).filter((x) => x.meaning !== v.meaning);
  const distractors = shuffle([...new Set(pool.map((x) => x.meaning))]).slice(0, 3);
  const options = shuffle([v.meaning, ...distractors]);
  return {
    id: itemId,
    level: unit.level,
    module: 'vocab',
    topic: unit.grammar.topic,
    exam: null,
    skill: null,
    type: 'choice',
    prompt: `${prompt} “${v.word}”`,
    options,
    answer: options.indexOf(v.meaning),
    explanation: v.example,
  };
}
