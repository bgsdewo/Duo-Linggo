import { Volume2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { TopBar } from '../../components/TopBar';
import { getUnit } from '../../lib/content';
import { speak } from '../../lib/speech';

export function GrammarPage() {
  const { unitId = '' } = useParams();
  const unit = getUnit(unitId);
  const accent = useProgress((s) => s.accent);
  if (!unit) return <p className="p-6 font-bold">{t.lesson.notFound}</p>;
  const g = unit.grammar;
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.grammar.title} />
      <main className="px-5 pb-28 pt-5">
        <div className="text-sm font-black uppercase text-muted">{unit.level} · {unit.title}</div>
        <h2 className="mb-4 text-2xl font-black">{g.title}</h2>
        <div className="mb-5 whitespace-pre-line rounded-2xl border-2 border-line bg-white p-4 text-[16px] font-semibold leading-relaxed">{g.explanation}</div>
        <h3 className="mb-2 text-sm font-black uppercase text-muted">{t.grammar.examples}</h3>
        <ul className="mb-6 flex flex-col gap-2">
          {g.examples.map((ex) => (
            <li key={ex}>
              <button onClick={() => speak(ex, { lang: accent })} className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl border-2 border-line bg-white p-3 text-left font-bold">
                <Volume2 size={20} className="shrink-0 text-audio" /> {ex}
              </button>
            </li>
          ))}
        </ul>
        <Link to={`/practice/${unit.id}`}><Button block>{t.grammar.practice}</Button></Link>
      </main>
    </div>
  );
}
