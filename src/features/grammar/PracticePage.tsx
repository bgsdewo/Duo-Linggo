import { useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import type { Question } from '../../content/schema';
import { getUnit } from '../../lib/content';
import { shuffle } from '../../lib/lessons';
import { accuracy, dayKey, XP_PER_CORRECT } from '../../lib/scoring';
import { QuizRunner, type QuizResult } from '../lesson/QuizRunner';
import type { ResultState } from '../result/ResultPage';

/** Practice all questions of a unit's grammar topic (from Grammar Book). */
export function PracticePage() {
  const { unitId = '' } = useParams();
  const nav = useNavigate();
  const unit = getUnit(unitId);
  const questions = useMemo(
    () => (unit ? shuffle(unit.questions.filter((q) => q.topic === unit.grammar.topic && q.type !== 'speak')).slice(0, 10) : []),
    [unit],
  );
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const attempted = useRef(new Set<string>());

  const onAnswer = useCallback((q: Question, correct: boolean) => {
    if (attempted.current.has(q.id)) return;
    attempted.current.add(q.id);
    recordAnswer(q.id, correct);
  }, [recordAnswer]);

  const onFinish = useCallback((r: QuizResult) => {
    const xp = r.total * XP_PER_CORRECT;
    useProgress.getState().addXp(xp);
    const s = useProgress.getState();
    const state: ResultState = {
      kind: 'lesson', xp, accuracy: accuracy(r.firstTryCorrect, r.total), missed: r.missed.length,
      todayXp: s.xpByDay[dayKey()] ?? 0, goal: s.dailyGoal, streak: s.streak.streak, againPath: `/practice/${unitId}`,
    };
    nav('/result', { replace: true, state });
  }, [nav, unitId]);

  if (!unit || questions.length === 0) return <p className="p-6 font-bold">{t.lesson.notFound}</p>;
  return <QuizRunner questions={questions} requeue onAnswer={onAnswer} onFinish={onFinish} onQuit={() => nav(-1)} />;
}
