import { kv } from './storage';

/** Microphone recording via MediaRecorder (free, on-device). Recordings stay in IndexedDB on this device. */
export function recorderSupported(): boolean {
  return typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

export interface Recording {
  stop: () => Promise<Blob>;
  cancel: () => void;
}

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start();
  const release = () => stream.getTracks().forEach((t) => t.stop());
  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        rec.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        };
        if (rec.state !== 'inactive') rec.stop();
      }),
    cancel: () => {
      if (rec.state !== 'inactive') rec.stop();
      release();
    },
  };
}

const key = (taskId: string, i: number) => `rec:${taskId}:${i}`;
export const recordings = {
  save: (taskId: string, i: number, blob: Blob) => kv.set(key(taskId, i), blob),
  load: (taskId: string, i: number) => kv.get<Blob>(key(taskId, i)),
  remove: (taskId: string, i: number) => kv.del(key(taskId, i)),
};
