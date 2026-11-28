import type { Question, Unit } from '../content/schema';

/**
 * Extra practice generated from a unit's own data (vocab list + grammar examples).
 * Ids are stable so spaced-repetition progress survives content edits that don't change the source word/example.
 */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** n distinct items from `pool` other than index `skip`, picked deterministically (cyclic). */
function others<T>(pool: T[], skip: number, n: number): T[] {
  const out: T[] = [];
  for (let k = 1; out.length < n && k < pool.length; k++) out.push(pool[(skip + k * 3) % pool.length]);
  return [...new Set(out)].slice(0, n);
}

function base(unit: Unit, id: string, module: 'vocab' | 'grammar') {
  return {
    id: `${unit.id}-${id}`,
    level: unit.level,
    module,
    topic: module === 'vocab' ? `${unit.id}-vocab` : unit.grammar.topic,
    exam: null,
    skill: null,
  } as const;
}

const wordRe = (w: string) => new RegExp(`(?<![A-Za-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'i');

/** Kosakata 2: meaning multiple choice for every word + one matching exercise. */
export function vocabMeaning(unit: Unit): Question[] {
  const v = unit.vocab;
  const meanings = v.map((x) => x.meaning);
  const qs: Question[] = v.map((x, i) => {
    const options = [x.meaning, ...others(meanings, i, 3)];
    return { ...base(unit, `gv-mean-${slug(x.word)}`, 'vocab'), type: 'choice', prompt: `Apa arti "${x.word}"?`, options, answer: 0, explanation: x.example };
  });
  const tail = v.slice(-4);
  if (tail.length >= 2)
    qs.push({ ...base(unit, 'gv-match-2', 'vocab'), type: 'match', prompt: 'Pasangkan kata bahasa Inggris dengan artinya', pairs: tail.map((x) => [x.word, x.meaning] as [string, string]) });
  return qs;
}

/** Kosakata 3: Indonesian → English choice (first half) and listen-and-pick-the-word (second half). */
export function vocabRecall(unit: Unit): Question[] {
  const v = unit.vocab;
  const words = v.map((x) => x.word);
  const half = Math.ceil(v.length / 2);
  return v.map((x, i): Question => {
    const options = [x.word, ...others(words, i, 3)];
    return i < half
      ? { ...base(unit, `gv-word-${slug(x.word)}`, 'vocab'), type: 'choice', prompt: `Bahasa Inggris dari "${x.meaning}" adalah…`, options, answer: 0, explanation: x.example }
      : { ...base(unit, `gv-hear-${slug(x.word)}`, 'vocab'), type: 'listen', prompt: 'Pilih kata yang kamu dengar', audio: x.word, options, answer: 0, explanation: `${x.word} = ${x.meaning}` };
  });
}

/** Kosakata 4: complete the example sentence (cloze) + say two example sentences. */
export function vocabInContext(unit: Unit): Question[] {
  const qs: Question[] = [];
  for (const x of unit.vocab) {
    const m = x.example.match(wordRe(x.word));
    if (!m) continue;
    qs.push({
      ...base(unit, `gv-cloze-${slug(x.word)}`, 'vocab'),
      type: 'fill',
      prompt: `${x.example.replace(wordRe(x.word), '___')} (${x.meaning})`,
      answer: [...new Set([m[0], x.word])],
      explanation: x.example,
    });
  }
  for (const x of unit.vocab.slice(0, 2))
    qs.push({ ...base(unit, `gv-say-${slug(x.word)}`, 'vocab'), type: 'speak', prompt: x.example, target: x.example });
  return qs;
}

/** Tata bahasa 2: build each grammar example from shuffled words, then write it from dictation. */
export function grammarDrills(unit: Unit): Question[] {
  const ex = unit.grammar.examples;
  const lower = (s: string) => s.toLowerCase();
  const distractors = unit.vocab.map((x) => x.word).filter((w) => !w.includes(' '));
  const arrange: Question[] = ex.map((sentence, i) => {
    const tokens = sentence.replace(/[.,!?;:"“”()—]/g, ' ').split(/\s+/).filter(Boolean);
    const extra = distractors.find((w) => !tokens.map(lower).includes(lower(w)));
    return {
      ...base(unit, `gg-arr-${i + 1}`, 'grammar'),
      type: 'arrange',
      prompt: `Susun kalimat (${unit.grammar.title})`,
      words: extra ? [...tokens, extra] : tokens,
      answer: sentence,
      explanation: unit.grammar.title,
    };
  });
  const dictation: Question[] = ex.map((sentence, i) => ({
    ...base(unit, `gg-dict-${i + 1}`, 'grammar'),
    type: 'listen',
    prompt: 'Dengarkan lalu tulis kalimatnya',
    audio: sentence,
    answer: [sentence],
    explanation: unit.grammar.title,
  }));
  return [...arrange, ...dictation];
}

/** Every question of a unit: hand-written + generated (used by lessons and the review menu). */
export function allQuestions(unit: Unit): Question[] {
  return [...unit.questions, ...vocabMeaning(unit), ...vocabRecall(unit), ...vocabInContext(unit), ...grammarDrills(unit)];
}
