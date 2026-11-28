import { GraduationCap } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { TopBar } from '../../components/TopBar';
import { LEVELS, type Level, type Question } from '../../content/schema';
import { unitsOf } from '../../lib/content';
import { shuffle } from '../../lib/lessons';
import { isLevelUnlocked } from '../../lib/progress';
import { LEVEL_EXAM_PASS, XP_PER_CORRECT } from '../../lib/scoring';
import { Confetti } from '../../components/Confetti';
import { sfx } from '../../lib/sound';
import { QuizRunner, type QuizResult } from '../lesson/QuizRunner';

const EXAM_SIZE = 20;

/** Pick questions spread across units; skip speak (needs mic) and match (self-checking). */
function buildExam(level: Level): Question[] {
  const pools = unitsOf(level).map((u) => shuffle(u.questions.filter((q) => q.type !== 'speak' && q.type !== 'match')));
  const out: Question[] = [];
  while (out.length < EXAM_SIZE && pools.some((p) => p.length)) for (const p of pools) if (p.length && out.length < EXAM_SIZE) out.push(p.pop()!);
  return shuffle(out);
}

export function LevelExamPage() {
  const { level = '' } = useParams();
  const nav = useNavigate();
  const p = useProgress();
  const lvl = level as Level;
  const valid = (LEVELS as readonly string[]).includes(level);
  const questions = useMemo(() => (valid ? buildExam(lvl) : []), [valid, lvl]);
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [score, setScore] = useState(0);

  const onFinish = useCallback((r: QuizResult) => {
    const st = useProgress.getState();
    const s = r.firstTryCorrect / r.total;
    r.missed.forEach((id) => st.recordAnswer(id, false));
    st.recordExam(lvl, s);
    st.addXp(r.firstTryCorrect * XP_PER_CORRECT);
    setScore(s);
    if (s >= LEVEL_EXAM_PASS) sfx.complete();
    else sfx.wrong();
    setPhase('result');
  }, [lvl]);

  if (!valid || questions.length === 0 || !isLevelUnlocked(p, lvl)) return <Navigate to="/" replace />;
  if (phase === 'quiz')
    return <QuizRunner questions={questions} requeue={false} header={(d, n) => t.exam.question(Math.min(d + 1, n), n)} onFinish={onFinish} onQuit={() => setPhase('intro')} />;

  const passed = score >= LEVEL_EXAM_PASS;
  const next = LEVELS[LEVELS.indexOf(lvl) + 1];
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <TopBar title={t.exam.title(lvl)} />
      <main className="flex flex-1 flex-col gap-5 px-5 pb-10 pt-8 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-streak/15 text-streak">
          <GraduationCap size={52} strokeWidth={2.2} />
        </div>
        {phase === 'intro' ? (
          <>
            <p className="text-lg font-bold">{t.exam.intro(questions.length, LEVEL_EXAM_PASS * 100)}</p>
            <Button block variant="orange" className="mt-auto" onClick={() => setPhase('quiz')}>{t.common.start}</Button>
          </>
        ) : (
          <>
            {passed && <Confetti />}
            <h2 className={`animate-bounce-in text-3xl font-black ${passed ? 'text-brand' : 'text-wrong'}`}>{passed ? t.exam.passed : t.exam.failed}</h2>
            <p className="text-5xl font-black">{Math.round(score * 100)}%</p>
            <p className="font-semibold text-muted">{passed ? (next ? t.exam.passedDesc(next) : '') : t.exam.failedDesc}</p>
            <div className="mt-auto flex flex-col gap-3">
              <Button block onClick={() => nav(passed && next ? `/?level=${next}` : '/', { replace: true })}>{t.common.continue}</Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
