import type { ReactNode } from 'react';

export function Stat({ icon, value, label, color }: { icon: ReactNode; value: ReactNode; label: string; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-white p-3">
      <span style={{ color }}>{icon}</span>
      <div>
        <div className="text-xl font-black leading-tight">{value}</div>
        <div className="text-xs font-bold text-muted">{label}</div>
      </div>
    </div>
  );
}
