import { BookOpen, ChevronRight, Headphones, Mic, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { TopBar } from '../../components/TopBar';
import { examSets } from '../../lib/content';
import { estimateBand, formatBand } from '../../lib/ielts';

const ICON = { listening: Headphones, reading: BookOpen, writing: PenLine, speaking: Mic } as const;

function ComingSoon({ skill }: { skill: keyof typeof ICON }) {
  const Icon = ICON[skill];
  return (
    <div className="flex min-h-[64px] items-center gap-3 rounded-2xl border-2 border-dashed border-line p-3 opacity-70">
      <Icon className="text-muted" />
      <div>
        <div className="font-black">{t.examPrep.skill[skill]}</div>
        <div className="text-xs font-bold text-muted">{t.common.comingSoon}</div>
      </div>
    </div>
  );
}

export function ExamPrepPage() {
  const scores = useProgress((s) => s.examPrep);
  const ielts = examSets.filter((s) => s.exam === 'ielts');
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.examPrep.title} />
      <main className="px-4 pb-28 pt-4">
        <p className="mb-5 text-sm font-semibold text-muted">{t.examPrep.desc}</p>
        <h2 className="mb-3 text-xl font-black">IELTS Academic</h2>
        {(['listening', 'reading'] as const).map((skill) => {
          const Icon = ICON[skill];
          return (
            <section key={skill} className="mb-5">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-black uppercase text-muted">
                <Icon size={18} /> {t.examPrep.skill[skill]}
              </h3>
              <ul className="flex flex-col gap-3">
                {ielts.filter((s) => s.skill === skill).map((set) => {
                  const sc = scores[set.id];
                  const band = sc ? formatBand(estimateBand(skill, Math.round(sc.best * set.questions.length), set.questions.length)) : null;
                  return (
                    <li key={set.id}>
                      <Link to={`/exam-prep/${set.id}`} className="flex min-h-[72px] items-center gap-3 rounded-2xl border-2 border-line bg-white p-4" style={{ boxShadow: '0 4px 0 #E3E7DF' }}>
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-audio/10 text-sm font-black text-audio">{set.level}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-black leading-tight">{set.title}</div>
                          <div className="text-sm font-semibold text-muted">
                            {t.examPrep.questions(set.questions.length)} · {sc ? t.examPrep.best(band!, Math.round(sc.best * 100)) : t.examPrep.notTried}
                          </div>
                        </div>
                        <ChevronRight className="text-muted" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        <div className="mb-6 grid grid-cols-2 gap-3">
          <ComingSoon skill="writing" />
          <ComingSoon skill="speaking" />
        </div>
        <h2 className="mb-3 text-xl font-black">{t.examPrep.toefl}</h2>
        <div className="grid grid-cols-2 gap-3">
          {(['reading', 'listening', 'writing', 'speaking'] as const).map((s) => <ComingSoon key={s} skill={s} />)}
        </div>
      </main>
    </div>
  );
}
