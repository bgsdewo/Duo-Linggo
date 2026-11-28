import { kv } from './storage';

export interface DictEntry {
  word: string;
  phonetic?: string;
  audio?: string;
  meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[]; synonyms: string[] }[];
}

interface ApiEntry {
  word: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: { partOfSpeech: string; synonyms?: string[]; definitions: { definition: string; example?: string }[] }[];
}

/** Free Dictionary API (no key). Results are cached in IndexedDB for offline use. */
export async function lookup(word: string): Promise<DictEntry[] | null> {
  const w = word.trim().toLowerCase();
  if (!w) return null;
  const key = `dict:${w}`;
  const cached = await kv.get<DictEntry[] | 'notfound'>(key);
  if (cached) return cached === 'notfound' ? null : cached;
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`);
  if (res.status === 404) {
    await kv.set(key, 'notfound');
    return null;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as ApiEntry[];
  const entries: DictEntry[] = data.map((e) => ({
    word: e.word,
    phonetic: e.phonetic ?? e.phonetics?.find((p) => p.text)?.text,
    audio: e.phonetics?.find((p) => p.audio)?.audio || undefined,
    meanings: (e.meanings ?? []).map((m) => ({
      partOfSpeech: m.partOfSpeech,
      synonyms: (m.synonyms ?? []).slice(0, 6),
      definitions: m.definitions.slice(0, 3).map((d) => ({ definition: d.definition, example: d.example })),
    })),
  }));
  await kv.set(key, entries);
  return entries;
}
