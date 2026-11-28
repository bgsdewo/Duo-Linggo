import { useCallback, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import type { Question } from '../../content/schema';
import { getQuestion, units } from '../../lib/content';
import { dueItemIds } from '../../lib/progress';
import { accuracy, dayKey, XP_PER_CORRECT } from '../../lib/scoring';
import { vocabQuestion } from '../../lib/vocabQuestion';
import { QuizRunner, type QuizResult } from '../lesson/QuizRunner';
import type { ResultState } from '../result/ResultPage';

const SESSION_SIZE = 15;

export function ReviewSession() {
  const nav = useNavigate();
  const [questions] = useState<Question[]>(() =>
    dueItemIds(useProgress.getState().srs)
      .map((id) => (id.startsWith('vocab:') ? vocabQuestion(id, units, t.review.vocabPrompt) : getQuestion(id)))
      .filter((q): q is Question => !!q)
      .slice(0, SESSION_SIZE),
  );
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [answered] = useState(() => new Set<string>());

  const onAnswer = useCallback(
    (q: Question, correct: boolean) => {
      // SRS update once per item per session: first attempt decides the grade
      if (answered.has(q.id)) return;
      answered.add(q.id);
      recordAnswer(q.id, correct);
    },
    [recordAnswer, answered],
  );

  const onFinish = useCallback(
    (r: QuizResult) => {
      const st = useProgress.getState();
      const xp = r.total * XP_PER_CORRECT;
      st.addXp(xp);
      const s = useProgress.getState();
      const state: ResultState = {
        kind: 'review',
        xp,
        accuracy: accuracy(r.firstTryCorrect, r.total),
        missed: r.missed.length,
        todayXp: s.xpByDay[dayKey()] ?? 0,
        goal: s.dailyGoal,
        streak: s.streak.streak,
      };
      nav('/result', { replace: true, state });
    },
    [nav],
  );

  if (questions.length === 0) return <Navigate to="/review" replace />;
  return <QuizRunner questions={questions} requeue onAnswer={onAnswer} onFinish={onFinish} onQuit={() => nav('/review', { replace: true })} />;
}
