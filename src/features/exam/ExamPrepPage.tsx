import { Headphones, BookOpen, PenLine, Mic } from 'lucide-react';
import { t } from '../../app/strings';
import { TopBar } from '../../components/TopBar';

const SKILLS = [
  { Icon: Headphones, name: 'Listening' },
  { Icon: BookOpen, name: 'Reading' },
  { Icon: PenLine, name: 'Writing' },
  { Icon: Mic, name: 'Speaking' },
];

export function ExamPrepPage() {
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.examPrep.title} />
      <main className="px-5 pb-28 pt-5">
        <p className="mb-5 font-semibold text-muted">{t.examPrep.desc}</p>
        {['IELTS', 'TOEFL iBT'].map((exam) => (
          <section key={exam} className="mb-5">
            <h2 className="mb-2 text-lg font-black">{exam}</h2>
            <div className="grid grid-cols-2 gap-3">
              {SKILLS.map(({ Icon, name }) => (
                <div key={name} className="flex min-h-[72px] items-center gap-2 rounded-2xl border-2 border-line bg-white p-3 opacity-70">
                  <Icon className="text-audio" /> <div><div className="font-black">{name}</div><div className="text-xs font-bold text-muted">{t.common.comingSoon}</div></div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
