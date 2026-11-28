import { BookA, BookOpenText, Check, Dumbbell, Flame, GraduationCap, Lock, Star, Zap } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { LEVELS, type Level, type Unit } from '../../content/schema';
import { levelHasContent, lessonsOf, unitsOf } from '../../lib/content';
import { examPassed, isLessonUnlocked, isLevelUnlocked, isUnitComplete, nextLessonId } from '../../lib/progress';
import { currentStreak, dayKey, LEVEL_EXAM_PASS } from '../../lib/scoring';

const UNIT_COLORS = ['#2F9E44', '#1C7ED6', '#F08C00', '#AE3EC9', '#0C8599', '#E8590C'];
const MODULE_ICON = { vocab: BookA, grammar: BookOpenText, practice: Dumbbell } as const;
const OFFSETS = [0, 44, 64, 44, 0, -44, -64, -44];

function UnitSection({ unit, color, units, nextId }: { unit: Unit; color: string; units: Unit[]; nextId: string | null }) {
  const p = useProgress();
  const nav = useNavigate();
  const lessons = lessonsOf(unit);
  return (
    <section className="mb-8">
      <div className="mb-6 flex items-center justify-between rounded-2xl p-4 text-white" style={{ background: color, boxShadow: `0 4px 0 ${color}AA` }}>
        <div className="min-w-0">
          <div className="text-xs font-black uppercase opacity-80">{t.home.unit} {unit.order}</div>
          <div className="truncate text-lg font-black">{unit.title}</div>
          <div className="truncate text-sm font-bold opacity-90">{unit.titleId}</div>
        </div>
        <Link to={`/grammar/${unit.id}`} aria-label={t.home.unitGrammar} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-white/40">
          <BookOpenText size={24} strokeWidth={2.4} />
        </Link>
      </div>
      <div className="flex flex-col items-center gap-5 pt-6">
        {lessons.map((l, i) => {
          const done = !!p.completedLessons[l.id];
          const open = isLessonUnlocked(p, unit, l.index, units);
          const isNext = l.id === nextId;
          const Icon = done ? Check : open ? MODULE_ICON[l.module] : Lock;
          const bg = done ? '#F08C00' : open ? color : '#E3E7DF';
          const shadow = done ? '#C46F00' : open ? `${color}AA` : '#C9CEC4';
          return (
            <div key={l.id} className="relative" style={{ transform: `translateX(${OFFSETS[i % OFFSETS.length]}px)` }}>
              {isNext && (
                <div className="animate-pop absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-line bg-white px-3 py-1 text-sm font-black" style={{ color }}>
                  {t.common.start}
                </div>
              )}
              <button
                disabled={!open}
                aria-label={`${t.home.lessonModule[l.module]} ${i + 1}${open ? '' : ` (${t.common.locked})`}`}
                onClick={() => nav(`/lesson/${l.id}`)}
                style={{ background: bg, '--shadow': shadow } as React.CSSProperties}
                className={`btn3d flex h-[72px] w-[72px] items-center justify-center rounded-full text-white ${isNext ? 'ring-4 ring-offset-4 ring-offset-bg' : ''}`}
              >
                <Icon size={32} strokeWidth={2.6} className={open ? '' : 'text-[#A3AB9F]'} />
              </button>
              <div className="mt-1 text-center text-xs font-extrabold text-muted">{t.home.lessonModule[l.module]}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomePage() {
  const p = useProgress();
  const [params, setParams] = useSearchParams();
  const defaultLevel = useMemo<Level>(() => {
    const open = LEVELS.filter((l) => isLevelUnlocked(p, l) && levelHasContent(l));
    return open[open.length - 1] ?? 'A1';
  }, [p]);
  const level = (LEVELS as readonly string[]).includes(params.get('level') ?? '') ? (params.get('level') as Level) : defaultLevel;
  const levelUnits = unitsOf(level);
  const unlocked = isLevelUnlocked(p, level);
  const nextId = nextLessonId(p, levelUnits);
  const today = dayKey();
  const todayXp = p.xpByDay[today] ?? 0;
  const streak = currentStreak(p.streak, today);
  const passed = examPassed(p, level);
  const best = p.examScores[level];
  const allDone = levelUnits.length > 0 && levelUnits.every((u) => isUnitComplete(p, u));
  const b1Open = isLevelUnlocked(p, 'B1');

  return (
    <div className="mx-auto max-w-md">
      <header className="pt-safe sticky top-0 z-10 border-b-2 border-line bg-bg/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-2">
          <div className="text-xl font-black text-brand">{t.appName}</div>
          <div className="flex items-center gap-4 text-[17px] font-black">
            <span className="flex items-center gap-1 text-streak" aria-label={`${t.result.streak} ${streak}`}>
              <Flame size={22} strokeWidth={2.6} /> {streak}
            </span>
            <span className="flex items-center gap-1 text-audio" aria-label={`XP ${p.xp}`}>
              <Zap size={22} strokeWidth={2.6} /> {p.xp}
            </span>
          </div>
        </div>
        <div className="px-4 pb-2">
          <div className="mb-1 flex justify-between text-xs font-extrabold text-muted">
            <span>{t.home.dailyGoal}</span>
            <span>{Math.min(todayXp, p.dailyGoal)}/{p.dailyGoal} XP</span>
          </div>
          <ProgressBar value={todayXp / p.dailyGoal} color="#F08C00" className="!h-2.5" />
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-3" role="tablist">
          {LEVELS.map((l) => {
            const open = isLevelUnlocked(p, l);
            const active = l === level;
            return (
              <button
                key={l}
                role="tab"
                aria-selected={active}
                onClick={() => setParams({ level: l }, { replace: true })}
                className={`flex min-h-[44px] min-w-[56px] shrink-0 items-center justify-center gap-1 rounded-xl border-2 px-3 font-black ${
                  active ? 'border-brand bg-brand text-white' : open ? 'border-line bg-white text-ink' : 'border-line bg-bg text-muted'
                }`}
              >
                {!open && <Lock size={14} strokeWidth={3} />}
                {l}
                {examPassed(p, l) && <Star size={14} strokeWidth={3} className={active ? 'text-white' : 'text-streak'} />}
              </button>
            );
          })}
        </div>
      </header>

      <main className="px-4 pb-28 pt-5">
        {!p.placementDone && (
          <div className="mb-6 rounded-2xl border-2 border-audio/40 bg-[#E7F5FF] p-4">
            <p className="mb-3 font-bold text-[#1561A8]">{t.home.placementCta}</p>
            <Link to="/placement"><Button variant="blue" block>{t.home.placementStart}</Button></Link>
          </div>
        )}

        {!unlocked && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border-2 border-line bg-white p-4 font-bold text-muted">
            <Lock size={22} /> {t.home.levelLocked(LEVELS[LEVELS.indexOf(level) - 1])}
          </div>
        )}

        {levelUnits.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center font-bold text-muted">{t.common.comingSoon}</div>
        ) : (
          levelUnits.map((u, i) => <UnitSection key={u.id} unit={u} color={UNIT_COLORS[i % UNIT_COLORS.length]} units={levelUnits} nextId={nextId} />)
        )}

        {levelUnits.length > 0 && unlocked && (
          <div className={`mb-6 rounded-2xl border-2 p-4 ${allDone && !passed ? 'border-streak bg-streak/10' : 'border-line bg-white'}`}>
            <div className="mb-1 flex items-center gap-2 text-lg font-black">
              <GraduationCap size={24} className="text-streak" /> {t.home.levelExam} {level}
            </div>
            <p className="mb-3 text-sm font-semibold text-muted">
              {passed ? t.home.examPassed(Math.round((best ?? 0) * 100)) : t.home.levelExamDesc(LEVEL_EXAM_PASS * 100)}
            </p>
            <Link to={`/exam/${level}`}><Button variant="orange" block>{t.common.start}</Button></Link>
          </div>
        )}

        <Link
          to={b1Open ? '/exam-prep' : '#'}
          aria-disabled={!b1Open}
          className={`flex items-center gap-3 rounded-2xl border-2 border-line p-4 ${b1Open ? 'bg-white' : 'pointer-events-none bg-bg opacity-70'}`}
        >
          <GraduationCap size={28} className="text-audio" />
          <div>
            <div className="font-black">{t.home.examPrep}</div>
            {!b1Open && <div className="text-sm font-semibold text-muted">{t.home.examPrepLocked}</div>}
          </div>
        </Link>
      </main>
    </div>
  );
}
