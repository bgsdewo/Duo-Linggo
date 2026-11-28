import type { Question } from '../content/schema';

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'],
  [/\b(you|we|they)'re\b/g, '$1 are'],
  [/\b(he|she|it|that|what|there|who)'s\b/g, '$1 is'],
  [/\b(i|you|we|they)'ve\b/g, '$1 have'],
  [/\b(i|you|he|she|it|we|they)'ll\b/g, '$1 will'],
  [/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\b(do|does|did|is|are|was|were|have|has|had|should|would|could|must)n't\b/g, '$1 not'],
];

/** lowercase, trim, unify quotes, expand contractions, drop punctuation, collapse spaces */
export function normalize(text: string): string {
  let s = text.toLowerCase().trim().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"');
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep);
  s = s.replace(/[.,!?;:"()]/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}

export function matchesAny(input: string, accepted: string[]): boolean {
  const n = normalize(input);
  return n.length > 0 && accepted.some((a) => normalize(a) === n);
}

/** Levenshtein distance on words, used for speaking similarity */
function editDistance<T>(a: T[], b: T[]): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** 0..1 similarity between spoken transcript and target sentence (word level) */
export function similarity(spoken: string, target: string): number {
  const a = normalize(spoken).split(' ').filter(Boolean);
  const b = normalize(target).split(' ').filter(Boolean);
  if (b.length === 0) return 0;
  return Math.max(0, 1 - editDistance(a, b) / Math.max(a.length, b.length));
}

export const SPEAK_PASS = 0.75;

/** Dictation of longer sentences (6+ words): one small slip is accepted — the skill is listening, not typing. */
const DICTATION_PASS = 0.85;
function dictationClose(input: string, accepted: string[]): boolean {
  return accepted.some((a) => normalize(a).split(' ').length >= 6 && similarity(input, a) >= DICTATION_PASS);
}

/**
 * When speaking questions are turned off (default: browsers like iPhone home-screen apps can't
 * recognise speech), a speak question becomes a dictation of the same sentence. Same id → SRS intact.
 */
export function asDictation(q: Question): Question {
  if (q.type !== 'speak') return q;
  return {
    id: q.id, level: q.level, module: q.module, topic: q.topic, exam: q.exam, skill: q.skill, part: q.part,
    type: 'listen',
    prompt: 'Dengarkan lalu tulis kalimatnya',
    audio: q.target,
    answer: [q.target],
    explanation: q.explanation,
  };
}

/** The user's response for a question. Shape depends on question type. */
export type Response =
  | { kind: 'index'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'words'; value: string[] }
  | { kind: 'speech'; value: string; selfConfirmed?: boolean }
  | { kind: 'matched' };

export function checkAnswer(q: Question, r: Response): boolean {
  switch (q.type) {
    case 'choice':
      return r.kind === 'index' && r.value === q.answer;
    case 'translate':
    case 'fill':
      return r.kind === 'text' && matchesAny(r.value, q.answer);
    case 'arrange':
      return r.kind === 'words' && normalize(r.value.join(' ')) === normalize(q.answer);
    case 'listen':
      if (typeof q.answer === 'number') return r.kind === 'index' && r.value === q.answer;
      return r.kind === 'text' && (matchesAny(r.value, q.answer) || dictationClose(r.value, q.answer));
    case 'speak':
      return r.kind === 'speech' && (r.selfConfirmed === true || similarity(r.value, q.target) >= SPEAK_PASS);
    case 'match':
      return r.kind === 'matched';
  }
}

/** Human readable correct answer for feedback */
export function correctAnswerText(q: Question): string {
  switch (q.type) {
    case 'choice':
      return q.options[q.answer];
    case 'translate':
    case 'fill':
      return q.answer[0];
    case 'arrange':
      return q.answer;
    case 'listen':
      return typeof q.answer === 'number' ? q.options![q.answer] : q.answer[0];
    case 'speak':
      return q.target;
    case 'match':
      return q.pairs.map(([en, id]) => `${en} = ${id}`).join(', ');
  }
}
