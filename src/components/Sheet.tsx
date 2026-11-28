import type { ReactNode } from 'react';

/** Bottom sheet dialog */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div role="dialog" className="pb-safe animate-slideup mx-auto w-full max-w-md rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
