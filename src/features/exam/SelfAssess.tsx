import { ChevronDown, ChevronUp, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import type { Rubric, WritingTask, SpeakingTask } from '../../content/schema';
import { formatScore, overallFromRubric } from '../../lib/examScore';
import { sfx } from '../../lib/sound';
import { speak } from '../../lib/speech';

/** Rubric-based self-assessment: pick a level per criterion, see the overall score, save it. */
export function SelfAssess({ rubric, taskId, onSaved }: { rubric: Rubric; taskId: string; onSaved?: (overall: number) => void }) {
  const record = useProgress((s) => s.recordSelfAssess);
  const prev = useProgress((s) => s.selfAssess[taskId]);
  const [scores, setScores] = useState<Record<string, number>>(prev?.scores ?? {});
  const [open, setOpen] = useState<string | null>(rubric.criteria[0].key);
  const [saved, setSaved] = useState(false);
  const overall = overallFromRubric(rubric, scores);

  return (
    <section className="mb-6">
      <h2 className="mb-1 text-lg font-black">{t.examPrep.selfTitle}</h2>
      <p className="mb-3 text-sm font-semibold text-muted">{t.examPrep.selfDesc}</p>
      <div className="flex flex-col gap-3">
        {rubric.criteria.map((c, ci) => {
          const isOpen = open === c.key;
          const chosen = scores[c.key];
          return (
            <div key={c.key} className="overflow-hidden rounded-2xl border-2 border-line bg-white">
              <button onClick={() => setOpen(isOpen ? null : c.key)} className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left">
                <div className="flex-1">
                  <div className="font-black leading-tight">{c.nameId}</div>
                  <div className="text-xs font-bold text-muted">{c.name}</div>
                </div>
                <span className={`rounded-lg px-2 py-1 text-sm font-black ${chosen !== undefined ? 'bg-audio text-white' : 'bg-line text-muted'}`}>
                  {chosen ?? t.examPrep.pickLevel}
                </span>
                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
              {isOpen && (
                <div className="flex flex-col gap-2 border-t-2 border-line p-3">
                  {[...c.levels].reverse().map((lv) => (
                    <button
                      key={lv.score}
                      onClick={() => {
                        sfx.tap();
                        setSaved(false);
                        setScores({ ...scores, [c.key]: lv.score });
                        setOpen(rubric.criteria[ci + 1]?.key ?? null);
                      }}
                      className={`flex gap-3 rounded-xl border-2 p-3 text-left text-sm font-semibold ${chosen === lv.score ? 'border-audio bg-[#E7F5FF]' : 'border-line'}`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-sm font-black text-white">{lv.score}</span>
                      <span>{lv.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-2xl border-2 border-audio/40 bg-[#E7F5FF] p-4">
        <span className="font-black text-[#1561A8]">{t.examPrep.overall}</span>
        <span className="text-3xl font-black text-[#1561A8]">{overall === null ? '–' : formatScore(rubric.exam, overall)}</span>
      </div>
      <Button
        block
        className="mt-3"
        disabled={overall === null}
        onClick={() => {
          if (overall === null) return;
          record(taskId, overall, scores);
          setSaved(true);
          sfx.complete();
          onSaved?.(overall);
        }}
      >
        {saved ? t.examPrep.saved : t.examPrep.saveScore}
      </Button>
    </section>
  );
}

/** Sample answers per score with an explanation; speaking samples can be heard via TTS. */
export function Samples({ task }: { task: WritingTask | SpeakingTask }) {
  const accent = useProgress((s) => s.accent);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-lg font-black">{t.examPrep.samples}</h2>
      <div className="flex flex-col gap-3">
        {task.samples.map((s, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border-2 border-line bg-white">
            <button onClick={() => setOpen(open === i ? null : i)} className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left">
              <span className="rounded-lg bg-streak px-2 py-1 text-sm font-black text-white">{t.examPrep.sampleScore(task.exam, s.score)}</span>
              <span className="flex-1 truncate text-sm font-bold text-muted">{s.question ?? task.title}</span>
              {open === i ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            {open === i && (
              <div className="border-t-2 border-line p-4">
                {s.question && <p className="mb-2 text-sm font-black italic">{s.question}</p>}
                <p className="mb-3 whitespace-pre-line text-[15px] font-semibold leading-relaxed">{s.text}</p>
                {task.kind === 'speaking' && (
                  <Button variant="blue" block className="mb-3 flex items-center justify-center gap-2" onClick={() => speak(s.text, { lang: accent })}>
                    <Volume2 size={20} /> {t.examPrep.listenSample}
                  </Button>
                )}
                <div className="rounded-xl bg-bg p-3 text-sm font-semibold">
                  <span className="font-black">{t.examPrep.whyScore}: </span>
                  {s.comment}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function Tips({ tips }: { tips: string[] }) {
  if (!tips.length) return null;
  return (
    <div className="rounded-2xl border-2 border-line bg-white p-4">
      <h3 className="mb-2 text-sm font-black uppercase text-muted">{t.examPrep.tips}</h3>
      <ul className="ml-5 list-disc space-y-1 text-sm font-semibold">
        {tips.map((tip) => <li key={tip}>{tip}</li>)}
      </ul>
    </div>
  );
}
