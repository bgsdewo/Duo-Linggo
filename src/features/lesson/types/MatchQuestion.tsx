import { useMemo, useState } from 'react';
import { Chip } from '../../../components/Chip';
import { shuffle } from '../../../lib/lessons';
import type { QProps } from './common';

const EMPTY: [string, string][] = [];

/** Self-checking: wrong taps flash red, complete when all pairs are matched. */
export function MatchQuestion({ question, locked, onResponse }: QProps) {
  const pairs = question.type === 'match' ? question.pairs : EMPTY;
  const left = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const right = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrong, setWrong] = useState<[number, number] | null>(null);

  const attempt = (l: number | null, r: number | null) => {
    if (l === null || r === null) return;
    if (l === r) {
      const next = [...done, l];
      setDone(next);
      if (next.length === pairs.length) onResponse({ kind: 'matched' });
    } else {
      setWrong([l, r]);
      setTimeout(() => setWrong(null), 500);
    }
    setSelL(null);
    setSelR(null);
  };

  const col = (order: number[], side: 0 | 1) =>
    order.map((i) => {
      const isDone = done.includes(i);
      const sel = side === 0 ? selL === i : selR === i;
      const isWrong = wrong !== null && wrong[side] === i;
      return (
        <Chip
          key={i}
          disabled={locked || isDone}
          selected={sel}
          state={isWrong ? 'wrong' : isDone ? 'correct' : null}
          className={isDone ? 'opacity-50' : ''}
          onClick={() => {
            if (side === 0) { setSelL(i); attempt(i, selR); } else { setSelR(i); attempt(selL, i); }
          }}
        >
          {pairs[i][side]}
        </Chip>
      );
    });

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-3">{col(left, 0)}</div>
      <div className="flex flex-col gap-3">{col(right, 1)}</div>
    </div>
  );
}
