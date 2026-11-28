import dictionaryRaw from '../content/reference/dictionary.json';
import formulasRaw from '../content/reference/grammar-formulas.json';
import verbsRaw from '../content/reference/irregular-verbs.json';
import { dictionarySchema, grammarFormulasSchema, irregularVerbsSchema, type Level, type Unit } from '../content/schema';

export const irregularVerbs = irregularVerbsSchema.parse(verbsRaw);
export const grammarFormulas = grammarFormulasSchema.parse(formulasRaw).items;
const dictionary = dictionarySchema.parse(dictionaryRaw).words;

export interface Entry {
  word: string;
  meaning: string;
  pos?: string;
  example?: string;
  level?: Level;
  /** irregular verb forms */
  v2?: string;
  v3?: string;
}

/** Merge unit vocabulary, the general word list and irregular verbs into one A–Z list (deduplicated by word). */
export function buildEntries(units: Unit[]): Entry[] {
  const map = new Map<string, Entry>();
  const key = (w: string) => w.trim().toLowerCase();
  for (const u of units)
    for (const v of u.vocab) {
      const k = key(v.word);
      if (!map.has(k)) map.set(k, { word: v.word, meaning: v.meaning, example: v.example, level: u.level });
    }
  for (const d of dictionary) {
    const k = key(d.word);
    const e = map.get(k);
    if (e) e.pos ??= d.pos;
    else map.set(k, { word: d.word, meaning: d.meaning, pos: d.pos });
  }
  for (const v of irregularVerbs.verbs) {
    const k = key(v.v1);
    const e = map.get(k);
    if (e) Object.assign(e, { v2: v.v2, v3: v.v3, pos: e.pos ?? 'v' });
    else map.set(k, { word: v.v1, meaning: v.meaning, pos: 'v', v2: v.v2, v3: v.v3 });
  }
  return [...map.values()].sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));
}

/** First letter used for the A–Z index */
export function letterOf(word: string): string {
  const c = word.trim()[0]?.toUpperCase() ?? '#';
  return /[A-Z]/.test(c) ? c : '#';
}

/** Search English word, Indonesian meaning, or verb forms */
export function filterEntries(entries: Entry[], q: string): Entry[] {
  const s = q.trim().toLowerCase();
  if (!s) return entries;
  return entries.filter(
    (e) => e.word.toLowerCase().includes(s) || e.meaning.toLowerCase().includes(s) || e.v2?.toLowerCase().includes(s) || e.v3?.toLowerCase().includes(s),
  );
}

export const POS_LABEL: Record<string, string> = { n: 'kata benda', v: 'kata kerja', adj: 'kata sifat', adv: 'kata keterangan', prep: 'preposisi', conj: 'kata sambung' };
