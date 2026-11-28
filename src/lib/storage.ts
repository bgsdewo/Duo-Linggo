import { createStore, del, get, set } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

const db = createStore('duo-linggo', 'kv');

/** zustand-compatible async storage backed by IndexedDB */
export const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name, db)) ?? null,
  setItem: (name, value) => set(name, value, db),
  removeItem: (name) => del(name, db),
};

export const kv = {
  get: <T>(key: string) => get<T>(key, db),
  set: <T>(key: string, value: T) => set(key, value, db),
  del: (key: string) => del(key, db),
};
