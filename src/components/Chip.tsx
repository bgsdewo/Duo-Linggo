import type { ButtonHTMLAttributes } from 'react';
import { sfx } from '../lib/sound';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  state?: 'correct' | 'wrong' | 'used' | null;
}

/** Tappable answer chip / option card */
export function Chip({ selected, state, className = '', onClick, ...rest }: Props) {
  let cls = 'bg-white border-line text-ink';
  let shadow = '#E3E7DF';
  if (selected) { cls = 'bg-[#E7F5FF] border-audio text-audio'; shadow = '#A5D0F5'; }
  if (state === 'correct') { cls = 'bg-brand-light border-brand text-brand-dark'; shadow = '#8CE99A'; }
  if (state === 'wrong') { cls = 'bg-wrong-light border-wrong text-wrong'; shadow = '#FFA8A8'; }
  if (state === 'used') { cls = 'bg-line border-line text-transparent'; shadow = 'transparent'; }
  return (
    <button
      {...rest}
      onClick={(e) => {
        sfx.tap();
        onClick?.(e);
      }}
      style={{ '--shadow': shadow } as React.CSSProperties}
      className={`btn3d min-h-[44px] rounded-btn border-2 px-4 py-2 font-bold text-[16px] ${cls} ${className}`}
    />
  );
}
