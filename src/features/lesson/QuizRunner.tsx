import { CircleCheck, CircleX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { t } from '../../app/strings';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { Sheet } from '../../components/Sheet';
import type { Question } from '../../content/schema';
import { asDictation, checkAnswer, correctAnswerText, type Response } from '../../lib/answer';
import { useProgress } from '../../app/store';
import { sfx } from '../../lib/sound';
import { QuestionView } from './QuestionView';

export interface QuizResult {
  total: number;
  firstTryCorrect: number;
  /** ids answered wrong at least once */
  missed: string[];
  /** per-question first-try outcome, in original order */
  outcomes: { id: string; correct: boolean }[];
}

interface Props {
  questions: Question[];
  /** requeue: wrong answers go back to the end of the queue (lessons, review). Exams: false. */
  requeue: boolean;
  onAnswer?: (q: Question, correct: boolean) => void;
  onFinish: (r: QuizResult) => void;
  onQuit: () => void;
  header?: (done: number, total: number) => string;
  /** shown above every question (reading passage, listening player) */
  context?: ReactNode;
}

export function QuizRunner({ questions, requeue, onAnswer, onFinish, onQuit, header, context }: Props) {
  const speakOn = useProgress((s) => s.speakQuestions);
  const [queue, setQueue] = useState<Question[]>(() => (speakOn ? questions : questions.map(asDictation)));
  const [step, setStep] = useState(0);
  const [response, setResponse] = useState<Response | null>(null);
  const [feedback, setFeedback] = useState<null | { correct: boolean }>(null);
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [outcomes, setOutcomes] = useState<Map<string, boolean>>(new Map());
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [combo, setCombo] = useState(0);

  const q = queue[0];
  const total = questions.length;
  const praise = useMemo(() => t.lesson.correctAlt[step % t.lesson.correctAlt.length], [step]);

  const check = useCallback(() => {
    if (!q || !response || feedback) return;
    const correct = checkAnswer(q, response);
    setFeedback({ correct });
    setCombo((c) => (correct ? c + 1 : 0));
    if (correct) sfx.correct();
    else sfx.wrong();
    if (!outcomes.has(q.id)) setOutcomes(new Map(outcomes).set(q.id, correct));
    onAnswer?.(q, correct);
  }, [q, response, feedback, outcomes, onAnswer]);

  const next = useCallback(() => {
    if (!q || !feedback) return;
    const [, ...rest] = queue;
    const newCleared = new Set(cleared);
    let newQueue = rest;
    if (feedback.correct || !requeue) newCleared.add(q.id);
    else newQueue = [...rest, q];
    setCleared(newCleared);
    setFeedback(null);
    setResponse(null);
    setStep((s) => s + 1);
    if (newQueue.length === 0) {
      const oc = questions.map((x) => ({ id: x.id, correct: outcomes.get(x.id) ?? false }));
      onFinish({
        total,
        firstTryCorrect: oc.filter((o) => o.correct).length,
        missed: oc.filter((o) => !o.correct).map((o) => o.id),
        outcomes: oc,
      });
    }
    setQueue(newQueue);
  }, [q, feedback, queue, cleared, requeue, questions, outcomes, onFinish, total]);

  // Enter key: check / continue (handy on desktop & hardware keyboards)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey) return;
      e.preventDefault();
      if (feedback) next();
      else check();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [feedback, next, check]);

  // match questions are self-checking: check as soon as they're complete
  useEffect(() => {
    if (q?.type === 'match' && response?.kind === 'matched' && !feedback) check();
  }, [q, response, feedback, check]);

  if (!q) return null;

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <div className="pt-safe flex items-center gap-3 px-4 pt-4">
        <button aria-label={t.common.close} onClick={() => setConfirmQuit(true)} className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-line">
          <X size={28} strokeWidth={2.6} />
        </button>
        <ProgressBar value={cleared.size / total} />
        {header && <span className="shrink-0 text-sm font-extrabold text-muted">{header(cleared.size, total)}</span>}
      </div>

      <main className="flex-1 px-5 pb-48 pt-6">
        {context && <div className="mb-5">{context}</div>}
        <div className={feedback && !feedback.correct ? 'animate-shake' : ''}>
        <QuestionView key={`${q.id}-${step}`} question={q} locked={!!feedback} onResponse={setResponse} />
        </div>
      </main>

      <footer
        className={`pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 ${
          feedback ? (feedback.correct ? 'border-transparent bg-brand-light' : 'border-transparent bg-wrong-light') : 'border-line bg-bg'
        }`}
      >
        <div className="mx-auto max-w-md px-5 py-4">
          {feedback && (
            <div className="animate-pop mb-3" role="status" aria-live="polite">
              <div className={`flex items-center gap-2 text-xl font-black ${feedback.correct ? 'text-brand-dark' : 'text-wrong'}`}>
                {feedback.correct ? <CircleCheck size={28} strokeWidth={2.6} className="animate-bounce-in" /> : <CircleX size={28} strokeWidth={2.6} />}
                {feedback.correct ? praise : t.lesson.wrong}
                {feedback.correct && combo >= 3 && (
                  <span className="animate-bounce-in ml-auto rounded-full bg-streak px-3 py-1 text-sm text-white">{t.lesson.combo(combo)}</span>
                )}
              </div>
              {!feedback.correct && (
                <p className="mt-1 font-bold text-wrong">
                  {t.lesson.answerIs} <span className="font-black">{correctAnswerText(q)}</span>
                </p>
              )}
              {q.explanation && <p className={`mt-1 text-[15px] font-semibold ${feedback.correct ? 'text-brand-dark' : 'text-[#A02323]'}`}>{q.explanation}</p>}
              {!feedback.correct && requeue && <p className="mt-1 text-sm font-semibold text-muted">{t.lesson.requeue}</p>}
            </div>
          )}
          {feedback ? (
            <Button block variant={feedback.correct ? 'primary' : 'danger'} onClick={next}>
              {t.common.continue}
            </Button>
          ) : (
            <Button block disabled={!response} onClick={check}>
              {t.common.check}
            </Button>
          )}
        </div>
      </footer>

      <Sheet open={confirmQuit} onClose={() => setConfirmQuit(false)}>
        <h2 className="text-xl font-black">{t.lesson.quit}</h2>
        <p className="mb-5 mt-1 font-semibold text-muted">{t.lesson.quitDesc}</p>
        <div className="flex flex-col gap-3">
          <Button block onClick={() => setConfirmQuit(false)}>{t.common.continue}</Button>
          <Button block variant="ghost" className="!text-wrong" onClick={onQuit}>{t.lesson.quitYes}</Button>
        </div>
      </Sheet>
    </div>
  );
}
