import type { ButtonHTMLAttributes, CSSProperties } from 'react';

type Variant = 'primary' | 'orange' | 'blue' | 'danger' | 'ghost' | 'outline';

const styles: Record<Variant, { cls: string; shadow: string }> = {
  primary: { cls: 'bg-brand text-white', shadow: '#1F7A35' },
  orange: { cls: 'bg-streak text-white', shadow: '#C46F00' },
  blue: { cls: 'bg-audio text-white', shadow: '#1561A8' },
  danger: { cls: 'bg-wrong text-white', shadow: '#B02525' },
  outline: { cls: 'bg-white text-ink border-2 border-line', shadow: '#E3E7DF' },
  ghost: { cls: 'bg-transparent text-muted', shadow: 'transparent' },
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  block?: boolean;
}

export function Button({ variant = 'primary', block, className = '', style, disabled, ...rest }: Props) {
  const s = styles[variant];
  const disabledCls = disabled ? '!bg-line !text-muted !border-line' : '';
  return (
    <button
      {...rest}
      disabled={disabled}
      style={{ ...style, '--shadow': disabled ? '#D0D5CB' : s.shadow } as CSSProperties}
      className={`btn3d min-h-[48px] rounded-btn px-5 py-3 font-extrabold uppercase tracking-wide text-[15px] ${s.cls} ${disabledCls} ${block ? 'w-full' : ''} ${className}`}
    />
  );
}
