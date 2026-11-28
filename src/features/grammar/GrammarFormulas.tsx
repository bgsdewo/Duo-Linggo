import { ChevronDown, ChevronUp, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { getUnit } from '../../lib/content';
import { grammarFormulas } from '../../lib/reference';
import { speak } from '../../lib/speech';

const LABEL_COLOR: Record<string, string> = { '(+)': 'bg-brand', '(−)': 'bg-wrong', '(?)': 'bg-audio' };

/** Cheat sheet of tense formulas and key structures. */
export function GrammarFormulas() {
  const accent = useProgress((s) => s.accent);
  const [open, setOpen] = useState<string | null>(grammarFormulas[0]?.id ?? null);
  const groups = [...new Set(grammarFormulas.map((f) => f.group))];
  return (
    <div>
      <p className="mb-4 text-sm font-semibold text-muted">{t.reference.formulasDesc}</p>
      {groups.map((g) => (
        <section key={g} className="mb-6">
          <h3 className="mb-2 text-sm font-black uppercase text-muted">{g}</h3>
          <div className="flex flex-col gap-3">
            {grammarFormulas.filter((f) => f.group === g).map((f) => {
              const isOpen = open === f.id;
              return (
                <article key={f.id} className="overflow-hidden rounded-2xl border-2 border-line bg-white">
                  <button onClick={() => setOpen(isOpen ? null : f.id)} className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left" aria-expanded={isOpen}>
                    <div className="flex-1">
                      <div className="font-black leading-tight">{f.name}</div>
                      <div className="text-sm font-bold text-muted">{f.nameId}</div>
                    </div>
                    {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                  <div className="flex flex-col gap-1.5 px-4 pb-3">
                    {f.formulas.map((fm) => (
                      <div key={fm.label} className="flex items-start gap-2">
                        <span className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-xs font-black text-white ${LABEL_COLOR[fm.label] ?? 'bg-ink'}`}>{fm.label}</span>
                        <code className="font-mono text-[14px] font-bold leading-snug text-ink">{fm.pattern}</code>
                      </div>
                    ))}
                  </div>
                  {isOpen && (
                    <div className="border-t-2 border-line px-4 py-3">
                      <h4 className="text-xs font-black uppercase text-muted">{t.reference.usage}</h4>
                      <p className="mb-3 font-semibold">{f.usage}</p>
                      <ul className="mb-3 flex flex-col gap-2">
                        {f.examples.map((ex) => (
                          <li key={ex}>
                            <button onClick={() => speak(ex, { lang: accent })} className="flex min-h-[44px] w-full items-center gap-2 rounded-xl bg-bg px-3 text-left font-bold">
                              <Volume2 size={18} className="shrink-0 text-audio" /> {ex}
                            </button>
                          </li>
                        ))}
                      </ul>
                      {f.signals.length > 0 && (
                        <>
                          <h4 className="mb-1 text-xs font-black uppercase text-muted">{t.reference.signals}</h4>
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            {f.signals.map((s) => <span key={s} className="rounded-lg bg-streak/15 px-2 py-1 text-sm font-bold text-[#A35F00]">{s}</span>)}
                          </div>
                        </>
                      )}
                      {f.related.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                          <span className="text-muted">{t.reference.learnIn}:</span>
                          {f.related.map((id) => (
                            <Link key={id} to={`/grammar/${id}`} className="flex min-h-[36px] items-center rounded-lg border-2 border-brand/40 px-2 text-brand-dark">
                              {getUnit(id)?.level} · {getUnit(id)?.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
