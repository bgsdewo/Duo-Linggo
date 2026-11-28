import { useMemo, useState } from 'react';
import { t } from '../../../app/strings';
import { Chip } from '../../../components/Chip';
import { shuffle } from '../../../lib/lessons';
import type { QProps } from './common';

const EMPTY: string[] = [];

export function ArrangeQuestion({ question, locked, onResponse }: QProps) {
  const words = question.type === 'arrange' ? question.words : EMPTY;
  const bank = useMemo(() => shuffle(words.map((w, i) => ({ w, i }))), [words]);
  const [picked, setPicked] = useState<number[]>([]);

  const update = (next: number[]) => {
    setPicked(next);
    onResponse(next.length ? { kind: 'words', value: next.map((i) => words[i]) } : null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-h-[112px] flex-wrap content-start gap-2 border-b-2 border-t-2 border-line py-3" aria-label="Kalimat yang disusun">
        {picked.map((i) => (
          <Chip key={i} disabled={locked} onClick={() => update(picked.filter((p) => p !== i))}>
            {words[i]}
          </Chip>
        ))}
        {picked.length === 0 && <span className="self-center text-sm font-bold text-muted">{t.lesson.tapWords}</span>}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {bank.map(({ w, i }) => {
          const used = picked.includes(i);
          return (
            <Chip key={i} disabled={locked || used} state={used ? 'used' : null} onClick={() => update([...picked, i])}>
              {w}
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
