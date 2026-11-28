import { BookOpenText, ChevronRight, Layers, Search, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { TopBar } from '../../components/TopBar';
import { units } from '../../lib/content';
import { lookup, type DictEntry } from '../../lib/dictionary';
import { speak } from '../../lib/speech';
import { GrammarFormulas } from '../grammar/GrammarFormulas';
import { AzDictionary } from './AzDictionary';
import { IrregularVerbs } from './IrregularVerbs';
import { useUnlockedUnits } from './useUnlockedUnits';

type Tab = 'az' | 'verbs' | 'formulas' | 'search' | 'vocab' | 'grammar';
const TABS: Tab[] = ['az', 'verbs', 'formulas', 'search', 'vocab', 'grammar'];

function SearchTab() {
  const accent = useProgress((s) => s.accent);
  const [q, setQ] = useState('');
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'done' | 'notfound' | 'error'; entries?: DictEntry[] }>({ status: 'idle' });
  const bank = units.flatMap((u) => u.vocab).find((v) => v.word.toLowerCase() === q.trim().toLowerCase());

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setState({ status: 'loading' });
    try {
      const entries = await lookup(q);
      setState(entries ? { status: 'done', entries } : { status: 'notfound' });
    } catch {
      setState({ status: 'error' });
    }
  };

  return (
    <div>
      <form onSubmit={run} className="mb-4 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.dict.placeholder}
          autoCapitalize="off"
          className="min-h-[48px] flex-1 rounded-btn border-2 border-line bg-white px-4 font-semibold outline-none focus:border-audio"
        />
        <Button variant="blue" type="submit" aria-label={t.dict.search} className="!px-4"><Search size={22} /></Button>
      </form>
      {bank && state.status !== 'idle' && (
        <div className="mb-4 rounded-2xl border-2 border-brand/40 bg-brand-light p-3 font-bold text-brand-dark">
          {t.dict.fromBank}: {bank.word} = {bank.meaning}
        </div>
      )}
      {state.status === 'loading' && <p className="font-bold text-muted">{t.common.loading}</p>}
      {state.status === 'notfound' && <p className="font-bold text-muted">{t.dict.notFound}</p>}
      {state.status === 'error' && <p className="font-bold text-wrong">{t.dict.offline}</p>}
      {state.entries?.map((e, i) => (
        <article key={i} className="mb-4 rounded-2xl border-2 border-line bg-white p-4">
          <div className="mb-2 flex items-center gap-3">
            <h2 className="text-2xl font-black">{e.word}</h2>
            {e.phonetic && <span className="font-semibold text-muted">{e.phonetic}</span>}
            <button aria-label="Dengarkan" onClick={() => speak(e.word, { lang: accent })} className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-audio/10 text-audio">
              <Volume2 size={22} />
            </button>
          </div>
          {e.meanings.map((m, j) => (
            <div key={j} className="mb-3">
              <div className="text-sm font-black italic text-audio">{m.partOfSpeech}</div>
              <ol className="ml-5 list-decimal space-y-1">
                {m.definitions.map((d, k) => (
                  <li key={k} className="font-semibold">
                    {d.definition}
                    {d.example && <div className="text-sm italic text-muted">“{d.example}”</div>}
                  </li>
                ))}
              </ol>
              {m.synonyms.length > 0 && <div className="mt-1 text-sm text-muted">≈ {m.synonyms.join(', ')}</div>}
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}

function VocabTab() {
  const accent = useProgress((s) => s.accent);
  const list = useUnlockedUnits();
  if (list.length === 0) return <p className="font-bold text-muted">{t.vocab.empty}</p>;
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-muted">{t.vocab.desc}</p>
      <Link to="/flashcards"><Button block variant="orange" className="mb-5 flex items-center justify-center gap-2"><Layers size={20} /> {t.vocab.flashcard}</Button></Link>
      {list.map((u) => (
        <section key={u.id} className="mb-5">
          <h3 className="mb-2 text-sm font-black uppercase text-muted">{u.level} · {u.title}</h3>
          <ul className="divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line bg-white">
            {u.vocab.map((v) => (
              <li key={v.word} className="flex items-center gap-3 p-3">
                <button aria-label={`Dengarkan ${v.word}`} onClick={() => speak(v.word, { lang: accent })} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-audio/10 text-audio">
                  <Volume2 size={20} />
                </button>
                <div className="min-w-0">
                  <div className="font-black">{v.word} <span className="font-semibold text-muted">— {v.meaning}</span></div>
                  <div className="text-sm italic text-muted">{v.example}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function GrammarTab() {
  const list = useUnlockedUnits();
  return (
    <ul className="flex flex-col gap-3">
      {list.map((u) => (
        <li key={u.id}>
          <Link to={`/grammar/${u.id}`} className="flex min-h-[64px] items-center gap-3 rounded-2xl border-2 border-line bg-white p-4">
            <BookOpenText className="shrink-0 text-brand" />
            <div className="min-w-0 flex-1">
              <div className="font-black">{u.grammar.title}</div>
              <div className="text-sm font-semibold text-muted">{u.level} · {u.titleId}</div>
            </div>
            <ChevronRight className="text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DictPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'az') as Tab;
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.dict.title} back={false} />
      <div className="flex gap-2 overflow-x-auto px-4 pb-1 pt-4" role="tablist">
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setParams({ tab: k }, { replace: true })}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border-2 px-3 text-sm font-black ${tab === k ? 'border-audio bg-[#E7F5FF] text-audio' : 'border-line bg-white text-muted'}`}
          >
            {t.dict.tabs[k]}
          </button>
        ))}
      </div>
      <main className="px-4 pb-28 pt-4">
        {tab === 'az' && <AzDictionary />}
        {tab === 'verbs' && <IrregularVerbs />}
        {tab === 'formulas' && <GrammarFormulas />}
        {tab === 'search' && <SearchTab />}
        {tab === 'vocab' && <VocabTab />}
        {tab === 'grammar' && <GrammarTab />}
      </main>
    </div>
  );
}
