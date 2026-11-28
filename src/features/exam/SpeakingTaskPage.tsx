import { Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { TopBar } from '../../components/TopBar';
import type { SpeakingTask } from '../../content/schema';
import { getRubric } from '../../lib/content';
import { recorderSupported, recordings, startRecording, type Recording } from '../../lib/recorder';
import { sfx } from '../../lib/sound';
import { speak, stopSpeaking } from '../../lib/speech';
import { Samples, SelfAssess, Tips } from './SelfAssess';

function useCountdown(seconds: number, running: boolean, onDone: () => void) {
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => setLeft(seconds), [seconds]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((s) => {
      if (s <= 1) { clearInterval(id); setTimeout(() => done.current(), 0); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [running]);
  return [left, setLeft] as const;
}

function PlayBlob({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <audio controls src={url} className="w-full" /> : null;
}

/** Record one answer with a time limit; stored on-device. */
function RecordAnswer({ taskId, index, seconds }: { taskId: string; index: number; seconds: number }) {
  const [state, setState] = useState<'idle' | 'recording' | 'done' | 'error'>('idle');
  const [blob, setBlob] = useState<Blob | null>(null);
  const rec = useRef<Recording | null>(null);

  const stop = async () => {
    if (!rec.current) return;
    const b = await rec.current.stop();
    rec.current = null;
    setBlob(b);
    setState('done');
    void recordings.save(taskId, index, b);
  };
  const [left, setLeft] = useCountdown(seconds, state === 'recording', () => void stop());

  useEffect(() => {
    let alive = true;
    recordings.load(taskId, index).then((b) => {
      if (alive && b) { setBlob(b); setState('done'); }
    });
    return () => { alive = false; rec.current?.cancel(); };
  }, [taskId, index]);

  if (!recorderSupported()) return <p className="rounded-2xl bg-white p-4 text-sm font-semibold text-muted">{t.examPrep.noRecorder}</p>;

  const start = async () => {
    stopSpeaking();
    try {
      rec.current = await startRecording();
      setLeft(seconds);
      setState('recording');
      sfx.tap();
    } catch {
      setState('error');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {state === 'recording' ? (
        <>
          <button
            onClick={() => void stop()}
            style={{ '--shadow': '#B02525' } as React.CSSProperties}
            className="btn3d flex min-h-[64px] w-full items-center justify-center gap-3 rounded-btn bg-wrong text-lg font-extrabold text-white"
          >
            <Square size={24} strokeWidth={2.6} /> {t.examPrep.recording}
          </button>
          <div className="flex items-center gap-3">
            <ProgressBar value={left / seconds} color="#E03131" />
            <span className="w-12 text-right font-black">{t.examPrep.timeLeft(left)}</span>
          </div>
        </>
      ) : state === 'done' && blob ? (
        <>
          <PlayBlob blob={blob} />
          <Button variant="outline" block className="flex items-center justify-center gap-2" onClick={start}>
            <RotateCcw size={18} /> {t.examPrep.rerecord}
          </Button>
        </>
      ) : (
        <button
          onClick={start}
          style={{ '--shadow': '#C46F00' } as React.CSSProperties}
          className="btn3d flex min-h-[64px] w-full items-center justify-center gap-3 rounded-btn bg-streak text-lg font-extrabold text-white"
        >
          <Mic size={26} strokeWidth={2.4} /> {t.examPrep.record} ({t.examPrep.timeLeft(seconds)})
        </button>
      )}
      {state === 'error' && <p className="text-sm font-bold text-wrong">{t.examPrep.micDenied}</p>}
      <p className="text-xs font-bold text-muted">{t.examPrep.recordingsNote}</p>
    </div>
  );
}

function SavedRecording({ taskId, index }: { taskId: string; index: number }) {
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined);
  useEffect(() => { recordings.load(taskId, index).then((b) => setBlob(b ?? null)); }, [taskId, index]);
  if (blob === undefined) return null;
  return blob ? <PlayBlob blob={blob} /> : <p className="text-sm font-bold text-muted">{t.examPrep.noRecording}</p>;
}

function CueCard({ task }: { task: SpeakingTask }) {
  if (!task.cueCard) return null;
  return (
    <div className="rounded-2xl border-2 border-streak/50 bg-[#FFF4E6] p-4">
      <div className="mb-1 text-xs font-black uppercase text-streak">{t.examPrep.cueCard}</div>
      <p className="mb-2 text-lg font-black">{task.cueCard.topic}</p>
      <p className="text-sm font-bold">You should say:</p>
      <ul className="ml-5 list-disc text-[15px] font-semibold">
        {task.cueCard.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
    </div>
  );
}

export function SpeakingTaskPage({ task }: { task: SpeakingTask }) {
  const accent = useProgress((s) => s.accent);
  const rubric = getRubric(task.rubric);
  const [phase, setPhase] = useState<'intro' | 'prep' | 'answer' | 'assess'>('intro');
  const [qi, setQi] = useState(0);
  const [notes, setNotes] = useState('');
  const [prepLeft] = useCountdown(task.prepSeconds, phase === 'prep', () => setPhase('answer'));

  // read each question aloud when it appears
  useEffect(() => {
    if (phase !== 'answer') return;
    const id = setTimeout(() => speak(task.questions[qi], { lang: accent }), 300);
    return () => { clearTimeout(id); stopSpeaking(); };
  }, [phase, qi, task.questions, accent]);

  if (phase === 'intro')
    return (
      <div className="mx-auto max-w-md">
        <TopBar title={`${task.exam.toUpperCase()} Speaking`} />
        <main className="flex flex-col gap-4 px-4 pb-10 pt-5">
          <div className="text-sm font-black uppercase text-audio">{task.task} · {task.questions.length} pertanyaan</div>
          <h2 className="text-2xl font-black leading-tight">{task.title}</h2>
          <p className="rounded-2xl bg-white p-4 font-semibold">{task.intro}</p>
          <CueCard task={task} />
          <Tips tips={task.tips} />
          <Button block variant="blue" onClick={() => setPhase(task.prepSeconds > 0 ? 'prep' : 'answer')}>{t.common.start}</Button>
        </main>
      </div>
    );

  if (phase === 'prep')
    return (
      <div className="mx-auto max-w-md">
        <TopBar title={t.examPrep.prep} />
        <main className="flex flex-col gap-4 px-4 pb-10 pt-5">
          <div className="flex items-center gap-3">
            <ProgressBar value={prepLeft / task.prepSeconds} color="#F08C00" />
            <span className="w-12 text-right text-lg font-black">{t.examPrep.timeLeft(prepLeft)}</span>
          </div>
          <CueCard task={task} />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.examPrep.prepNotes}
            className="min-h-[140px] rounded-2xl border-2 border-line bg-white p-4 font-semibold outline-none focus:border-audio"
          />
          <Button block variant="orange" onClick={() => setPhase('answer')}>{t.examPrep.skipPrep}</Button>
        </main>
      </div>
    );

  if (phase === 'answer') {
    const last = qi === task.questions.length - 1;
    return (
      <div className="mx-auto max-w-md">
        <TopBar title={task.task} />
        <main className="flex flex-col gap-4 px-4 pb-10 pt-5">
          <div className="flex items-center gap-3">
            <ProgressBar value={qi / task.questions.length} color="#1C7ED6" />
            <span className="shrink-0 text-sm font-black text-muted">{t.examPrep.questionOf(qi + 1, task.questions.length)}</span>
          </div>
          {task.cueCard ? <CueCard task={task} /> : <p className="text-[21px] font-extrabold leading-snug">{task.questions[qi]}</p>}
          {notes && <p className="whitespace-pre-line rounded-2xl bg-white p-3 text-sm font-semibold text-muted">{notes}</p>}
          <Button variant="blue" className="flex items-center justify-center gap-2" onClick={() => speak(task.questions[qi], { lang: accent })}>
            <Volume2 size={20} /> {t.examPrep.hearQuestion}
          </Button>
          <RecordAnswer key={qi} taskId={task.id} index={qi} seconds={task.answerSeconds} />
          <Button
            block
            className="mt-2"
            onClick={() => {
              stopSpeaking();
              if (last) { setPhase('assess'); sfx.complete(); } else setQi(qi + 1);
            }}
          >
            {last ? t.examPrep.finishSpeaking : t.examPrep.nextQuestion}
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.examPrep.selfTitle} />
      <main className="px-4 pb-10 pt-5">
        <h2 className="mb-3 text-lg font-black">{t.examPrep.yourRecordings}</h2>
        <ol className="mb-6 flex flex-col gap-3">
          {task.questions.map((q, i) => (
            <li key={i} className="rounded-2xl border-2 border-line bg-white p-3">
              <p className="mb-2 text-sm font-bold">{i + 1}. {task.cueCard ? task.cueCard.topic : q}</p>
              <SavedRecording taskId={task.id} index={i} />
            </li>
          ))}
        </ol>
        {rubric && <SelfAssess rubric={rubric} taskId={task.id} />}
        <Samples task={task} />
        <Button block variant="ghost" className="flex items-center justify-center gap-2" onClick={() => { setQi(0); setPhase('intro'); }}>
          <Play size={18} /> {t.examPrep.again}
        </Button>
      </main>
    </div>
  );
}
