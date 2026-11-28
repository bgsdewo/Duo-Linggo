import { ChevronDown, ChevronUp, CircleCheck, CircleX, Headphones, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { TopBar } from '../../components/TopBar';
import type { ExamSet } from '../../content/schema';
import { correctAnswerText } from '../../lib/answer';
import { getExamItem } from '../../lib/content';
import { estimateScore, formatScore } from '../../lib/examScore';
import { SpeakingTaskPage } from './SpeakingTaskPage';
import { WritingTaskPage } from './WritingTaskPage';
import { speakScript, stopSpeaking, ttsSupported } from '../../lib/speech';
import { Confetti } from '../../components/Confetti';
import { sfx } from '../../lib/sound';
import { QuizRunner, type QuizResult } from '../lesson/QuizRunner';

function Passage({ text }: { text: string }) {
  const [open, setOpen] = useState(true);
  const [title, ...body] = text.split('\n\n');
  return (
    <div className="rounded-2xl border-2 border-line bg-white">
      <button onClick={() => setOpen(!open)} className="flex min-h-[48px] w-full items-center justify-between px-4 text-sm font-black uppercase text-muted">
        {t.examPrep.passage}
        <span className="flex items-center gap-1 normal-case">{open ? t.examPrep.hidePassage : t.examPrep.showPassage} {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
      </button>
      {open && (
        <div className="max-h-[42vh] overflow-y-auto border-t-2 border-line px-4 pb-4 pt-3 text-[15px] leading-relaxed">
          <h3 className="mb-2 font-black">{title}</h3>
          {body.map((p, i) => <p key={i} className="mb-3 font-semibold">{p}</p>)}
        </div>
      )}
    </div>
  );
}

function AudioPlayer({ script }: { script: string }) {
  const accent = useProgress((s) => s.accent);
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  useEffect(() => () => stopSpeaking(), []);
  if (!ttsSupported()) return <p className="rounded-2xl bg-white p-4 text-sm font-semibold text-muted">{t.examPrep.noTts}</p>;
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-white p-3">
      <button
        aria-label={playing ? t.examPrep.stop : t.examPrep.play}
        onClick={() => {
          if (playing) { stopSpeaking(); setPlaying(false); return; }
          setPlaying(true);
          setPlays((n) => n + 1);
          speakScript(script, { lang: accent, onEnd: () => setPlaying(false) });
        }}
        style={{ '--shadow': '#1561A8' } as React.CSSProperties}
        className="btn3d flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-audio text-white"
      >
        {playing ? <Square size={24} strokeWidth={2.6} /> : <Volume2 size={28} strokeWidth={2.4} />}
      </button>
      <div>
        <div className="font-black">{playing ? t.examPrep.playing : t.examPrep.play}</div>
        <div className="text-sm font-bold text-muted">{t.examPrep.plays(plays)}</div>
      </div>
    </div>
  );
}

function ResultView({ set, result, onAgain }: { set: ExamSet; result: QuizResult; onAgain: () => void }) {
  const nav = useNavigate();
  const band = estimateScore(set.exam, set.skill, result.firstTryCorrect, result.total);
  const [showText, setShowText] = useState(false);
  const ok = new Map(result.outcomes.map((o) => [o.id, o.correct]));
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.examPrep.resultTitle} />
      <main className="px-4 pb-10 pt-6">
        {(set.exam === 'ielts' ? band >= 6.5 : band >= 4.5) && <Confetti />}
        <div className="animate-bounce-in mb-5 rounded-2xl border-2 border-audio/40 bg-[#E7F5FF] p-5 text-center">
          <div className="text-sm font-black uppercase text-audio">{t.examPrep.scoreLabel[set.exam]}</div>
          <div className="text-5xl font-black text-[#1561A8]">{formatScore(set.exam, band)}</div>
          <div className="mt-1 font-bold text-muted">{t.examPrep.correct(result.firstTryCorrect, result.total)}</div>
        </div>
        <h2 className="mb-2 font-black">{t.examPrep.review}</h2>
        <ol className="mb-5 flex flex-col gap-2">
          {set.questions.map((q, i) => (
            <li key={q.id} className={`rounded-2xl border-2 p-3 ${ok.get(q.id) ? 'border-brand/40 bg-brand-light' : 'border-wrong/40 bg-wrong-light'}`}>
              <div className="flex gap-2 font-bold">
                {ok.get(q.id) ? <CircleCheck className="mt-0.5 text-brand" size={20} /> : <CircleX className="mt-0.5 text-wrong" size={20} />}
                <span>{i + 1}. {q.prompt}</span>
              </div>
              <div className="ml-7 mt-1 text-sm font-black">{correctAnswerText(q)}</div>
              {q.explanation && <div className="ml-7 text-sm font-semibold text-muted">{q.explanation}</div>}
            </li>
          ))}
        </ol>
        {set.text && (
          <Button variant="outline" block className="mb-3 flex items-center justify-center gap-2" onClick={() => setShowText(!showText)}>
            {set.skill === 'listening' ? <Headphones size={20} /> : null}
            {set.skill === 'listening' ? t.examPrep.transcript : t.examPrep.passage}
          </Button>
        )}
        {showText && <div className="mb-5 whitespace-pre-line rounded-2xl border-2 border-line bg-white p-4 text-[15px] font-semibold leading-relaxed">{set.text}</div>}
        <div className="flex flex-col gap-3">
          <Button block onClick={() => nav('/exam-prep', { replace: true })}>{t.examPrep.back}</Button>
          <Button block variant="ghost" onClick={onAgain}>{t.examPrep.again}</Button>
        </div>
      </main>
    </div>
  );
}

/** Route /exam-prep/:setId → practice set, writing task or speaking task. */
export function ExamItemPage() {
  const { setId = '' } = useParams();
  const item = getExamItem(setId);
  if (!item) return <Navigate to="/exam-prep" replace />;
  if (item.kind === 'writing') return <WritingTaskPage key={item.id} task={item} />;
  if (item.kind === 'speaking') return <SpeakingTaskPage key={item.id} task={item} />;
  return <ExamSetPage key={item.id} set={item} />;
}

function ExamSetPage({ set }: { set: ExamSet }) {
  const nav = useNavigate();
  const recordExamPrep = useProgress((s) => s.recordExamPrep);
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [result, setResult] = useState<QuizResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  if (phase === 'quiz')
    return (
      <QuizRunner
        key={attempt}
        questions={set.questions}
        requeue={false}
        header={(d, n) => `${d}/${n}`}
        context={!set.text ? undefined : set.skill === 'listening' ? <AudioPlayer script={set.text} /> : <Passage text={set.text} />}
        onQuit={() => { stopSpeaking(); setPhase('intro'); }}
        onFinish={(r) => {
          stopSpeaking();
          recordExamPrep(set.id, r.firstTryCorrect / r.total);
          setResult(r);
          sfx.complete();
          setPhase('result');
        }}
      />
    );

  if (phase === 'result' && result)
    return <ResultView set={set} result={result} onAgain={() => { setAttempt((a) => a + 1); setPhase('quiz'); }} />;

  const Icon = set.skill === 'listening' ? Headphones : null;
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <TopBar title={`${set.exam.toUpperCase()} ${t.examPrep.skill[set.skill]}`} />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-10 pt-6">
        <div className="text-sm font-black uppercase text-audio">{set.level} · {t.examPrep.questions(set.questions.length)}</div>
        <h2 className="text-2xl font-black leading-tight">{set.title}</h2>
        <p className="font-bold text-muted">{set.titleId}</p>
        <p className="rounded-2xl border-2 border-line bg-white p-4 font-semibold">{set.intro}</p>
        <Button block variant="blue" className="mt-auto flex items-center justify-center gap-2" onClick={() => setPhase('quiz')}>
          {Icon && <Icon size={20} />} {t.common.start}
        </Button>
        <Button block variant="ghost" onClick={() => nav(-1)}>{t.common.back}</Button>
      </main>
    </div>
  );
}
