import { useMemo, useState } from 'react';
import { Chip } from '../../../components/Chip';
import { shuffle } from '../../../lib/lessons';
import type { QProps } from './common';

export function ChoiceOptions({ options, answer, locked, onResponse }: { options: string[]; answer: number } & Omit<QProps, 'question'>) {
  const order = useMemo(() => shuffle(options.map((_, i) => i)), [options]);
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-3">
      {order.map((i, n) => {
        let state: 'correct' | 'wrong' | null = null;
        if (locked && i === answer) state = 'correct';
        else if (locked && i === sel) state = 'wrong';
        return (
          <Chip
            key={i}
            disabled={locked}
            selected={sel === i}
            state={state}
            className="flex items-center gap-3 text-left"
            onClick={() => {
              setSel(i);
              onResponse({ kind: 'index', value: i });
            }}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-current text-sm opacity-60">{n + 1}</span>
            <span>{options[i]}</span>
          </Chip>
        );
      })}
    </div>
  );
}

export function ChoiceQuestion({ question, ...rest }: QProps) {
  if (question.type !== 'choice') return null;
  return <ChoiceOptions options={question.options} answer={question.answer} {...rest} />;
}
