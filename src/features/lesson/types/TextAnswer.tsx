import { useState } from 'react';
import { t } from '../../../app/strings';
import type { QProps } from './common';

export function TextAnswer({ locked, onResponse, placeholder }: Omit<QProps, 'question'> & { placeholder?: string }) {
  const [v, setV] = useState('');
  return (
    <textarea
      value={v}
      disabled={locked}
      rows={3}
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      placeholder={placeholder ?? t.lesson.typeHere}
      onChange={(e) => {
        setV(e.target.value);
        onResponse(e.target.value.trim() ? { kind: 'text', value: e.target.value } : null);
      }}
      className="w-full resize-none rounded-2xl border-2 border-line bg-white p-4 text-[17px] font-semibold outline-none focus:border-audio disabled:opacity-80"
    />
  );
}
