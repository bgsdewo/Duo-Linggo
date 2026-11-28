import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export function TopBar({ title, right, back = true }: { title: string; right?: ReactNode; back?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="pt-safe sticky top-0 z-10 border-b-2 border-line bg-bg/95 backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-2">
        {back ? (
          <button aria-label="Kembali" onClick={() => nav(-1)} className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-line">
            <ArrowLeft size={24} strokeWidth={2.5} />
          </button>
        ) : (
          <span className="w-3" />
        )}
        <h1 className="flex-1 truncate text-lg font-black">{title}</h1>
        {right}
      </div>
    </header>
  );
}
