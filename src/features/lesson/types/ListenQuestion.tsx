import { Snail, Volume2 } from 'lucide-react';
import { useEffect } from 'react';
import { t } from '../../../app/strings';
import { useProgress } from '../../../app/store';
import { speak } from '../../../lib/speech';
import { ChoiceOptions } from './ChoiceQuestion';
import { TextAnswer } from './TextAnswer';
import type { QProps } from './common';

export function SpeakerButtons({ text }: { text: string }) {
  const accent = useProgress((s) => s.accent);
  return (
    <div className="flex items-end justify-center gap-4">
      <button
        aria-label={t.lesson.tapToHear}
        onClick={() => speak(text, { lang: accent })}
        style={{ '--shadow': '#1561A8' } as React.CSSProperties}
        className="btn3d flex h-24 w-24 items-center justify-center rounded-3xl bg-audio text-white"
      >
        <Volume2 size={44} strokeWidth={2.4} />
      </button>
      <button
        aria-label={t.lesson.slow}
        onClick={() => speak(text, { lang: accent, rate: 0.6 })}
        style={{ '--shadow': '#1561A8' } as React.CSSProperties}
        className="btn3d flex h-16 w-16 items-center justify-center rounded-2xl bg-audio text-white"
      >
        <Snail size={28} strokeWidth={2.4} />
      </button>
    </div>
  );
}

export function ListenQuestion({ question, locked, onResponse }: QProps) {
  const accent = useProgress((s) => s.accent);
  const audio = question.type === 'listen' ? question.audio : '';
  useEffect(() => {
    const id = setTimeout(() => speak(audio, { lang: accent }), 250);
    return () => clearTimeout(id);
  }, [audio, accent]);
  if (question.type !== 'listen') return null;
  return (
    <div className="flex flex-col gap-6">
      <SpeakerButtons text={audio} />
      {question.options && typeof question.answer === 'number' ? (
        <ChoiceOptions options={question.options} answer={question.answer} locked={locked} onResponse={onResponse} />
      ) : (
        <TextAnswer locked={locked} onResponse={onResponse} placeholder={t.lesson.typeInEnglish} />
      )}
    </div>
  );
}
