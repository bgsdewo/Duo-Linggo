import { Compass } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { TopBar } from '../../components/TopBar';
import type { Level } from '../../content/schema';
import { placement } from '../../lib/content';
import { placementLevel } from '../../lib/placement';
import { sfx } from '../../lib/sound';
import { QuizRunner } from '../lesson/QuizRunner';

export function PlacementPage() {
  const nav = useNavigate();
  const setPlacement = useProgress((s) => s.setPlacement);
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [result, setResult] = useState<ReturnType<typeof placementLevel> | null>(null);

  if (phase === 'quiz')
    return (
      <QuizRunner
        questions={placement.questions}
        requeue={false}
        header={(d, n) => `${d}/${n}`}
        onQuit={() => setPhase('intro')}
        onFinish={(r) => {
          const res = placementLevel(placement.questions, r.outcomes);
          setPlacement(res.level);
          setResult(res);
          sfx.complete();
          setPhase('result');
        }}
      />
    );

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <TopBar title={t.placement.title} />
      <main className="flex flex-1 flex-col gap-5 px-5 pb-10 pt-8">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-audio/10 text-audio">
          <Compass size={52} strokeWidth={2.2} />
        </div>
        {phase === 'intro' && (
          <>
            <p className="text-center text-lg font-bold">{t.placement.intro}</p>
            <div className="mt-auto flex flex-col gap-3">
              <Button block variant="blue" onClick={() => setPhase('quiz')}>{t.common.start}</Button>
              <Button block variant="ghost" onClick={() => { setPlacement('A1'); nav('/', { replace: true }); }}>{t.placement.skipTest}</Button>
            </div>
          </>
        )}
        {phase === 'result' && result && (
          <>
            <h2 className="animate-bounce-in text-center text-3xl font-black text-audio">{t.placement.resultLevel(result.level)}</h2>
            <p className="text-center font-semibold text-muted">{t.placement.resultDesc}</p>
            <div className="rounded-2xl border-2 border-line bg-white p-4">
              <h3 className="mb-3 text-sm font-black uppercase text-muted">{t.placement.perLevel}</h3>
              {result.perLevel.map((pl) => (
                <div key={pl.level} className="mb-2 flex items-center gap-3">
                  <span className="w-8 font-black">{pl.level}</span>
                  <ProgressBar value={pl.correct / pl.total} color="#1C7ED6" />
                  <span className="w-10 text-right font-bold text-muted">{pl.correct}/{pl.total}</span>
                </div>
              ))}
            </div>
            <Button block className="mt-auto" onClick={() => nav(`/?level=${result.level as Level}`, { replace: true })}>{t.common.continue}</Button>
          </>
        )}
      </main>
    </div>
  );
}
