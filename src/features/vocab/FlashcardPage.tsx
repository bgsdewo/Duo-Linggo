import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { TopBar } from '../../components/TopBar';
import { shuffle } from '../../lib/lessons';
import { speak } from '../../lib/speech';
import { vocabItemId } from '../../lib/vocabQuestion';
import { useUnlockedUnits } from './useUnlockedUnits';

export function FlashcardPage() {
  const nav = useNavigate();
  const list = useUnlockedUnits();
  const accent = useProgress((s) => s.accent);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [cards] = useState(() => shuffle(list.flatMap((u) => u.vocab.map((v) => ({ ...v, id: vocabItemId(u.id, v.word) })))).slice(0, 20));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[i];

  useEffect(() => {
    if (card) speak(card.word, { lang: accent });
  }, [card, accent]);

  const answer = (known: boolean) => {
    recordAnswer(card.id, known);
    setFlipped(false);
    setI(i + 1);
  };

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <TopBar title={t.vocab.flashcard} />
      <div className="px-5 pt-4"><ProgressBar value={i / Math.max(1, cards.length)} /></div>
      {!card ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-5 p-6">
          <p className="text-2xl font-black">{cards.length ? t.vocab.done : t.vocab.empty}</p>
          <Button block onClick={() => nav(-1)}>{t.common.back}</Button>
        </main>
      ) : (
        <main className="flex flex-1 flex-col gap-5 p-5">
          <button
            onClick={() => setFlipped(true)}
            className="flex min-h-[300px] flex-1 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-line bg-white p-6 text-center"
            style={{ boxShadow: '0 4px 0 #E3E7DF' }}
          >
            <span className="text-4xl font-black">{card.word}</span>
            {flipped ? (
              <>
                <span className="text-2xl font-extrabold text-brand">{card.meaning}</span>
                <span className="font-semibold italic text-muted">{card.example}</span>
              </>
            ) : (
              <span className="font-bold text-muted">{t.vocab.reveal}</span>
            )}
          </button>
          <Button variant="blue" onClick={() => speak(card.word, { lang: accent })} className="flex items-center justify-center gap-2">
            <Volume2 size={20} /> {t.lesson.tapToHear}
          </Button>
          <div className="flex gap-3">
            <Button block variant="danger" onClick={() => answer(false)}>{t.vocab.unknown}</Button>
            <Button block onClick={() => answer(true)}>{t.vocab.known}</Button>
          </div>
        </main>
      )}
    </div>
  );
}
