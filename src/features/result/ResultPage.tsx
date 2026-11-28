import { Flame, Target, Trophy, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { t } from '../../app/strings';
import { Button } from '../../components/Button';
import { Confetti } from '../../components/Confetti';
import { ProgressBar } from '../../components/ProgressBar';
import { sfx } from '../../lib/sound';

export interface ResultState {
  kind: 'lesson' | 'review';
  xp: number;
  accuracy: number;
  missed: number;
  todayXp: number;
  goal: number;
  streak: number;
  againPath?: string;
}

/** counts from 0 to `to` for a lively result screen */
function useCountUp(to: number, ms = 900, delay = 400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / ms));
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return v;
}

function Tile({ label, value, color, Icon, delay }: { label: string; value: string; color: string; Icon: typeof Zap; delay: number }) {
  return (
    <div className="animate-rise flex-1 overflow-hidden rounded-2xl border-2" style={{ borderColor: color, animationDelay: `${delay}ms` }}>
      <div className="py-1 text-center text-xs font-black uppercase text-white" style={{ background: color }}>{label}</div>
      <div className="flex items-center justify-center gap-1.5 bg-white py-3 text-xl font-black" style={{ color }}>
        <Icon size={22} strokeWidth={2.6} /> {value}
      </div>
    </div>
  );
}

export function ResultPage() {
  const { state } = useLocation() as { state: ResultState | null };
  const nav = useNavigate();
  const xp = useCountUp(state?.xp ?? 0);
  const acc = useCountUp(Math.round((state?.accuracy ?? 0) * 100));
  useEffect(() => {
    if (state) sfx.complete();
  }, [state]);
  if (!state) return <Navigate to="/" replace />;
  const goalReached = state.todayXp >= state.goal;
  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-5 py-8">
      <Confetti />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="animate-bounce-in relative flex h-32 w-32 items-center justify-center rounded-full bg-streak/15 text-streak">
          <Trophy size={72} strokeWidth={2.2} />
          <span className="animate-sparkle absolute -right-1 top-2 h-5 w-5 rotate-45 rounded-sm bg-[#FCC419]" />
          <span className="animate-sparkle absolute -left-2 bottom-6 h-3 w-3 rotate-45 rounded-sm bg-brand" style={{ animationDelay: '.7s' }} />
        </div>
        <h1 className="animate-rise text-3xl font-black text-streak" style={{ animationDelay: '150ms' }}>
          {state.kind === 'review' ? t.review.doneTitle : t.result.title}
        </h1>
        <div className="flex w-full gap-3">
          <Tile label={t.result.xp} value={`+${xp}`} color="#F08C00" Icon={Zap} delay={300} />
          <Tile label={t.result.accuracy} value={`${acc}%`} color="#2F9E44" Icon={Target} delay={420} />
          <Tile label={t.result.streak} value={String(state.streak)} color="#E8590C" Icon={Flame} delay={540} />
        </div>
        <div className="animate-rise w-full rounded-2xl border-2 border-line bg-white p-4 text-left" style={{ animationDelay: '660ms' }}>
          <div className="mb-2 flex justify-between text-sm font-extrabold">
            <span>{goalReached ? t.result.goalReached : t.home.dailyGoal}</span>
            <span className="text-muted">{t.result.goalProgress(state.todayXp, state.goal)}</span>
          </div>
          <ProgressBar value={state.todayXp / state.goal} color="#F08C00" />
        </div>
        {state.missed > 0 && <p className="font-bold text-muted">{t.result.toReview(state.missed)}</p>}
      </div>
      <div className="flex flex-col gap-3">
        <Button block onClick={() => nav('/', { replace: true })}>{t.common.continue}</Button>
        {state.againPath && (
          <Button block variant="ghost" onClick={() => nav(state.againPath!, { replace: true })}>{t.result.again}</Button>
        )}
      </div>
    </div>
  );
}
