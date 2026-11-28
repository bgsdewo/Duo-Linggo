import { create } from 'zustand';

/** Transient (not persisted) info so the map can animate the lesson that was just finished. */
export const useCelebrate = create<{ justCompleted: string | null; set: (id: string | null) => void }>((set) => ({
  justCompleted: null,
  set: (id) => set({ justCompleted: id }),
}));
