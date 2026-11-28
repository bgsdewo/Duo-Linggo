import { Search, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { irregularVerbs } from '../../lib/reference';
import { speak } from '../../lib/speech';

/** Irregular verbs table: V1 / V2 / V3 + meaning. */
export function IrregularVerbs() {
  const accent = useProgress((s) => s.accent);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? irregularVerbs.verbs.filter((v) => [v.v1, v.v2, v.v3, v.meaning].some((x) => x.toLowerCase().includes(s))) : irregularVerbs.verbs;
  }, [q]);
  return (
    <div>
      <p className="mb-3 rounded-2xl border-2 border-line bg-white p-3 text-sm font-semibold">{irregularVerbs.note}</p>
      <label className="mb-3 flex min-h-[48px] items-center gap-2 rounded-btn border-2 border-line bg-white px-4 focus-within:border-audio">
        <Search size={20} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.reference.verbsPlaceholder} autoCapitalize="off" className="min-w-0 flex-1 bg-transparent font-semibold outline-none" />
      </label>
      <p className="mb-2 text-sm font-bold text-muted">{t.reference.verbsCount(list.length)}</p>
      <div className="overflow-hidden rounded-2xl border-2 border-line bg-white">
        <div className="grid grid-cols-[44px_1fr_1fr_1fr] gap-2 bg-brand px-3 py-2 text-xs font-black uppercase text-white">
          <span />
          <span>V1</span>
          <span>V2</span>
          <span>V3</span>
        </div>
        <ul className="divide-y-2 divide-line">
          {list.map((v) => (
            <li key={v.v1} className="grid grid-cols-[44px_1fr_1fr_1fr] items-center gap-x-2 px-3 py-2">
              <button
                aria-label={`${t.reference.hearForms}: ${v.v1}`}
                onClick={() => speak(`${v.v1}, ${v.v2.replace('/', ', ')}, ${v.v3.replace('/', ', ')}`, { lang: accent, rate: 0.85 })}
                className="row-span-2 flex h-11 w-11 items-center justify-center rounded-full bg-audio/10 text-audio"
              >
                <Volume2 size={18} />
              </button>
              <span className="break-words font-black">{v.v1}</span>
              <span className="break-words font-bold text-audio">{v.v2}</span>
              <span className="break-words font-bold text-streak">{v.v3}</span>
              <span className="col-span-3 text-sm font-semibold text-muted">{v.meaning}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
