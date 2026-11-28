import { describe, expect, it } from 'vitest';
import { checkAnswer, normalize, similarity } from './answer';
import type { Question } from '../content/schema';

const base = { level: 'A1', module: 'grammar', topic: 't', exam: null, skill: null, prompt: 'p' } as const;

describe('normalize', () => {
  it('lowercases, trims, removes trailing punctuation', () => {
    expect(normalize('  Hello, World!  ')).toBe('hello world');
  });
  it("treats I'm as I am and curly quotes", () => {
    expect(normalize('I’m fine.')).toBe(normalize('I am fine'));
    expect(normalize("She doesn't")).toBe('she does not');
  });
});

describe('checkAnswer', () => {
  it('choice', () => {
    const q: Question = { ...base, id: 'x', type: 'choice', options: ['am', 'is'], answer: 0 };
    expect(checkAnswer(q, { kind: 'index', value: 0 })).toBe(true);
    expect(checkAnswer(q, { kind: 'index', value: 1 })).toBe(false);
  });
  it('translate accepts any listed answer', () => {
    const q: Question = { ...base, id: 'x', type: 'translate', answer: ['I am a student', 'I am a pupil'] };
    expect(checkAnswer(q, { kind: 'text', value: "i'm a pupil." })).toBe(true);
    expect(checkAnswer(q, { kind: 'text', value: 'I is a student' })).toBe(false);
    expect(checkAnswer(q, { kind: 'text', value: '' })).toBe(false);
  });
  it('arrange', () => {
    const q: Question = { ...base, id: 'x', type: 'arrange', words: ['am', 'I', 'happy', 'is'], answer: 'I am happy.' };
    expect(checkAnswer(q, { kind: 'words', value: ['I', 'am', 'happy'] })).toBe(true);
    expect(checkAnswer(q, { kind: 'words', value: ['am', 'I', 'happy'] })).toBe(false);
  });
  it('speak tolerates small mistakes', () => {
    expect(similarity('nice to meet you', 'Nice to meet you!')).toBe(1);
    expect(similarity('nice to meet', 'Nice to meet you')).toBeGreaterThanOrEqual(0.75);
    expect(similarity('good morning', 'Nice to meet you')).toBeLessThan(0.5);
  });
});
