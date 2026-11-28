import { Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { ChartView } from '../../components/ChartView';
import { TopBar } from '../../components/TopBar';
import type { WritingTask } from '../../content/schema';
import { getRubric } from '../../lib/content';
import { wordCount } from '../../lib/examScore';
import { Samples, SelfAssess, Tips } from './SelfAssess';

function TaskBox({ task }: { task: WritingTask }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="whitespace-pre-line rounded-2xl border-2 border-line bg-white p-4 text-[15px] font-semibold leading-relaxed">{task.prompt}</div>
      {task.context && (
        <div className="whitespace-pre-line rounded-2xl border-2 border-audio/30 bg-[#E7F5FF] p-4 text-[15px] font-semibold leading-relaxed">{task.context}</div>
      )}
      {task.chart && <ChartView chart={task.chart} />}
    </div>
  );
}

export function WritingTaskPage({ task }: { task: WritingTask }) {
  const rubric = getRubric(task.rubric);
  const draft = useProgress((s) => s.drafts[task.id] ?? '');
  const saveDraft = useProgress((s) => s.saveDraft);
  const [phase, setPhase] = useState<'intro' | 'write' | 'assess'>(draft ? 'write' : 'intro');
  const [text, setText] = useState(draft);
  const [secondsLeft, setSecondsLeft] = useState(task.minutes * 60);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const words = wordCount(text);

  useEffect(() => {
    if (phase !== 'write') return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // autosave the draft (debounced) so nothing is lost if the app closes
  useEffect(() => {
    if (phase !== 'write') return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDraft(task.id, text), 600);
    return () => clearTimeout(saveTimer.current);
  }, [text, phase, task.id, saveDraft]);

  if (phase === 'intro')
    return (
      <div className="mx-auto max-w-md">
        <TopBar title={`${task.exam.toUpperCase()} Writing`} />
        <main className="flex flex-col gap-4 px-4 pb-10 pt-5">
          <div className="text-sm font-black uppercase text-audio">{task.task} · {t.examPrep.minutes(task.minutes)} · {t.examPrep.minWords(task.minWords)}</div>
          <h2 className="text-2xl font-black leading-tight">{task.title}</h2>
          <p className="rounded-2xl bg-white p-4 font-semibold">{task.intro}</p>
          <TaskBox task={task} />
          <Tips tips={task.tips} />
          <Button block variant="blue" onClick={() => setPhase('write')}>{t.examPrep.startWriting}</Button>
        </main>
      </div>
    );

  if (phase === 'assess' && rubric)
    return (
      <div className="mx-auto max-w-md">
        <TopBar title={t.examPrep.selfTitle} />
        <main className="px-4 pb-10 pt-5">
          <h2 className="mb-2 text-lg font-black">{t.examPrep.yourAnswer} <span className="text-sm text-muted">({words} kata)</span></h2>
          <div className="mb-6 max-h-[40vh] overflow-y-auto whitespace-pre-line rounded-2xl border-2 border-line bg-white p-4 text-[15px] font-semibold leading-relaxed">{text}</div>
          <SelfAssess rubric={rubric} taskId={task.id} />
          <Samples task={task} />
          <Button
            block
            variant="ghost"
            onClick={() => {
              saveDraft(task.id, '');
              setText('');
              setSecondsLeft(task.minutes * 60);
              setPhase('intro');
            }}
          >
            {t.examPrep.writeAgain}
          </Button>
        </main>
      </div>
    );

  const short = task.minWords - words;
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <TopBar
        title={task.task}
        right={
          <span className={`mr-2 flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-black ${secondsLeft === 0 ? 'bg-wrong text-white' : 'bg-white text-ink'}`}>
            <Clock size={16} /> {t.examPrep.timeLeft(secondsLeft)}
          </span>
        }
      />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-32 pt-4">
        <details className="rounded-2xl border-2 border-line bg-white">
          <summary className="flex min-h-[48px] cursor-pointer items-center px-4 text-sm font-black uppercase text-muted">{t.examPrep.task}</summary>
          <div className="p-3 pt-0"><TaskBox task={task} /></div>
        </details>
        {secondsLeft === 0 && <p className="text-sm font-bold text-wrong">{t.examPrep.timeUp}</p>}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.examPrep.writePlaceholder}
          spellCheck={false}
          autoCorrect="off"
          className="min-h-[45vh] flex-1 resize-none rounded-2xl border-2 border-line bg-white p-4 text-[16px] font-semibold leading-relaxed outline-none focus:border-audio"
        />
        <div className="flex justify-between text-sm font-bold text-muted">
          <span className={words >= task.minWords ? 'text-brand' : ''}>{t.examPrep.words(words, task.minWords)}</span>
          <span>{t.examPrep.draftSaved}</span>
        </div>
      </main>
      <footer className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-bg">
        <div className="mx-auto max-w-md px-4 py-3">
          {short > 0 && words > 0 && <p className="mb-2 text-xs font-bold text-streak">{t.examPrep.tooShort(short)}</p>}
          <Button
            block
            disabled={words < 10}
            onClick={() => {
              saveDraft(task.id, text);
              setPhase('assess');
            }}
          >
            {t.examPrep.finishWriting}
          </Button>
        </div>
      </footer>
    </div>
  );
}
