import { Flame, Target, Trophy, Zap } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { t } from '../../app/strings';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';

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

function Tile({ label, value, color, Icon }: { label: string; value: string; color: string; Icon: typeof Zap }) {
  return (
    <div className="flex-1 overflow-hidden rounded-2xl border-2" style={{ borderColor: color }}>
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
  if (!state) return <Navigate to="/" replace />;
  const goalReached = state.todayXp >= state.goal;
  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-5 py-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="animate-pop flex h-28 w-28 items-center justify-center rounded-full bg-streak/15 text-streak">
          <Trophy size={64} strokeWidth={2.2} />
        </div>
        <h1 className="text-3xl font-black text-streak">{state.kind === 'review' ? t.review.doneTitle : t.result.title}</h1>
        <div className="flex w-full gap-3">
          <Tile label={t.result.xp} value={`+${state.xp}`} color="#F08C00" Icon={Zap} />
          <Tile label={t.result.accuracy} value={`${Math.round(state.accuracy * 100)}%`} color="#2F9E44" Icon={Target} />
          <Tile label={t.result.streak} value={String(state.streak)} color="#E8590C" Icon={Flame} />
        </div>
        <div className="w-full rounded-2xl border-2 border-line bg-white p-4 text-left">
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
