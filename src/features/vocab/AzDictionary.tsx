import { Search, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { units } from '../../lib/content';
import { buildEntries, filterEntries, letterOf, POS_LABEL } from '../../lib/reference';
import { speak } from '../../lib/speech';

const ALL = buildEntries(units);
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Offline A–Z word list with meanings, verb forms and pronunciation. */
export function AzDictionary() {
  const accent = useProgress((s) => s.accent);
  const [q, setQ] = useState('');
  const list = useMemo(() => filterEntries(ALL, q), [q]);
  const groups = useMemo(() => {
    const g = new Map<string, typeof list>();
    for (const e of list) {
      const l = letterOf(e.word);
      g.set(l, [...(g.get(l) ?? []), e]);
    }
    return g;
  }, [list]);

  return (
    <div>
      <label className="mb-3 flex min-h-[48px] items-center gap-2 rounded-btn border-2 border-line bg-white px-4 focus-within:border-audio">
        <Search size={20} className="text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.reference.azPlaceholder}
          autoCapitalize="off"
          className="min-w-0 flex-1 bg-transparent font-semibold outline-none"
        />
      </label>
      <div className="sticky top-[57px] z-10 -mx-4 mb-3 bg-bg/95 px-4 py-2 backdrop-blur" aria-label={t.reference.jumpTo}>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {LETTERS.map((l) => (
            <button
              key={l}
              disabled={!groups.has(l)}
              onClick={() => document.getElementById(`az-${l}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
              className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl border-2 border-line bg-white text-sm font-black text-ink disabled:opacity-30"
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <p className="mb-3 text-sm font-bold text-muted">{t.reference.count(list.length)}</p>
      {list.length === 0 && <p className="font-bold text-muted">{t.reference.noResult}</p>}
      {[...groups.entries()].map(([letter, entries]) => (
        <section key={letter} id={`az-${letter}`} className="mb-5 scroll-mt-[130px]">
          <h3 className="mb-2 text-2xl font-black text-brand">{letter}</h3>
          <ul className="divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line bg-white">
            {entries.map((e) => (
              <li key={e.word} className="flex gap-3 p-3">
                <button
                  aria-label={`Dengarkan ${e.word}`}
                  onClick={() => speak(e.v2 ? `${e.word}, ${e.v2.replace('/', ', ')}, ${e.v3!.replace('/', ', ')}` : e.word, { lang: accent })}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-audio/10 text-audio"
                >
                  <Volume2 size={20} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[17px] font-black">{e.word}</span>
                    {e.pos && <span className="text-xs font-bold italic text-muted">{POS_LABEL[e.pos] ?? e.pos}</span>}
                    {e.level && <span className="rounded bg-brand-light px-1.5 text-[11px] font-black text-brand-dark">{e.level}</span>}
                  </div>
                  <div className="font-semibold">{e.meaning}</div>
                  {e.v2 && (
                    <div className="mt-1 text-sm font-bold text-audio">
                      V2 {e.v2} · V3 {e.v3}
                    </div>
                  )}
                  {e.example && <div className="text-sm italic text-muted">{e.example}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
