import { useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { useCelebrate } from '../../app/celebrate';
import { findLesson, units } from '../../lib/content';
import { shuffle } from '../../lib/lessons';
import { accuracy, dayKey, lessonXp } from '../../lib/scoring';
import type { ResultState } from '../result/ResultPage';
import { QuizRunner, type QuizResult } from './QuizRunner';

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const nav = useNavigate();
  const found = useMemo(() => findLesson(units, lessonId), [lessonId]);
  const questions = useMemo(() => (found ? shuffle(found.lesson.questions).slice(0, found.lesson.sample ?? Infinity) : []), [found]);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const correctIds = useRef(new Set<string>());
  const attempted = useRef(new Set<string>());

  const onAnswer = useCallback(
    (q: { id: string }, correct: boolean) => {
      // SRS: only the first attempt counts, so a missed question stays due in "Ulang"
      if (!attempted.current.has(q.id)) {
        attempted.current.add(q.id);
        recordAnswer(q.id, correct);
      }
      if (correct) correctIds.current.add(q.id);
    },
    [recordAnswer],
  );

  const onFinish = useCallback(
    (r: QuizResult) => {
      const st = useProgress.getState();
      // every question ends up answered correctly (requeue), XP: +10 per question, +5 bonus
      const xp = lessonXp(correctIds.current.size);
      const acc = accuracy(r.firstTryCorrect, r.total);
      st.addXp(xp);
      st.completeLesson(lessonId, acc);
      useCelebrate.getState().set(lessonId);
      const s = useProgress.getState();
      const state: ResultState = {
        kind: 'lesson',
        xp,
        accuracy: acc,
        missed: r.missed.length,
        todayXp: s.xpByDay[dayKey()] ?? 0,
        goal: s.dailyGoal,
        streak: s.streak.streak,
        againPath: `/lesson/${lessonId}`,
      };
      nav('/result', { replace: true, state });
    },
    [lessonId, nav],
  );

  if (!found) return <p className="p-6 font-bold">{t.lesson.notFound}</p>;
  return <QuizRunner questions={questions} requeue onAnswer={onAnswer} onFinish={onFinish} onQuit={() => nav('/', { replace: true })} />;
}
