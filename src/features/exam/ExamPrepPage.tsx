import { BookOpen, ChevronRight, Headphones, Mic, PenLine } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { TopBar } from '../../components/TopBar';
import type { ExamItem } from '../../content/schema';
import { examItems } from '../../lib/content';
import { estimateScore, formatScore, type ExamName } from '../../lib/examScore';

const ICON = { listening: Headphones, reading: BookOpen, writing: PenLine, speaking: Mic } as const;
const SKILLS = ['reading', 'listening', 'writing', 'speaking'] as const;

function useBest(item: ExamItem): string | null {
  const prep = useProgress((s) => s.examPrep[item.id]);
  const self = useProgress((s) => s.selfAssess[item.id]);
  if (item.kind === 'practice') {
    if (!prep) return null;
    const n = item.questions.length;
    return formatScore(item.exam, estimateScore(item.exam, item.skill, Math.round(prep.best * n), n));
  }
  return self ? formatScore(item.exam, self.best) : null;
}

function ItemRow({ item }: { item: ExamItem }) {
  const best = useBest(item);
  const meta =
    item.kind === 'practice'
      ? t.examPrep.questions(item.questions.length)
      : item.kind === 'writing'
        ? `${item.task} · ${t.examPrep.minWords(item.minWords)}`
        : `${item.task} · ${item.questions.length} pertanyaan`;
  return (
    <li>
      <Link to={`/exam-prep/${item.id}`} className="flex min-h-[72px] items-center gap-3 rounded-2xl border-2 border-line bg-white p-4" style={{ boxShadow: '0 4px 0 #E3E7DF' }}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-audio/10 text-sm font-black text-audio">{item.level}</div>
        <div className="min-w-0 flex-1">
          <div className="font-black leading-tight">{item.title}</div>
          <div className="text-sm font-semibold text-muted">
            {meta} · {best ? t.examPrep.bestScore(item.exam, best) : t.examPrep.notTried}
            {best && item.kind !== 'practice' ? ` (${t.examPrep.selfAssessed.toLowerCase()})` : ''}
          </div>
        </div>
        <ChevronRight className="shrink-0 text-muted" />
      </Link>
    </li>
  );
}

export function ExamPrepPage() {
  const [params, setParams] = useSearchParams();
  const exam: ExamName = params.get('exam') === 'toefl' ? 'toefl' : 'ielts';
  const speakOn = useProgress((s) => s.speakQuestions);
  // speaking needs the microphone; hidden unless 'Soal bicara (mic)' is on in Profile
  const items = examItems.filter((x) => x.exam === exam && (speakOn || x.skill !== 'speaking'));
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.examPrep.title} />
      <div className="flex gap-2 px-4 pt-4" role="tablist">
        {(['ielts', 'toefl'] as const).map((e) => (
          <button
            key={e}
            role="tab"
            aria-selected={exam === e}
            onClick={() => setParams({ exam: e }, { replace: true })}
            className={`min-h-[48px] flex-1 rounded-xl border-2 font-black ${exam === e ? 'border-audio bg-[#E7F5FF] text-audio' : 'border-line bg-white text-muted'}`}
          >
            {e === 'ielts' ? 'IELTS Academic' : 'TOEFL iBT'}
          </button>
        ))}
      </div>
      <main className="px-4 pb-28 pt-4">
        <p className="mb-5 text-sm font-semibold text-muted">{exam === 'ielts' ? t.examPrep.descAll : t.examPrep.toeflNote}</p>
        {SKILLS.map((skill) => {
          const list = items.filter((x) => x.skill === skill);
          if (!list.length) return null;
          const Icon = ICON[skill];
          return (
            <section key={skill} className="mb-6">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-black uppercase text-muted">
                <Icon size={18} /> {t.examPrep.skill[skill]}
              </h3>
              <ul className="flex flex-col gap-3">
                {list.map((item) => <ItemRow key={item.id} item={item} />)}
              </ul>
            </section>
          );
        })}
      </main>
    </div>
  );
}
