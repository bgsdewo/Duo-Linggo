/**
 * Sound effects synthesized with the Web Audio API: free, no audio files, works offline.
 */
type Tone = { freq: number; start: number; dur: number; type?: OscillatorType; gain?: number; slideTo?: number };

let ctx: AudioContext | null = null;
let enabled = true;

export function setSfxEnabled(on: boolean) {
  enabled = on;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  // iOS puts the context into "interrupted" (or closes it) after the microphone was used: start fresh
  const state = ctx?.state as string | undefined;
  if (state === 'interrupted' || state === 'closed') ctx = null;
  ctx ??= new Ctor();
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  return ctx;
}

type AudioSessionNav = Navigator & { audioSession?: { type: string } };

/** Call before using the microphone (iOS Safari 17+ audio session API, ignored elsewhere). */
export function prepareForMic(): void {
  const s = (navigator as AudioSessionNav).audioSession;
  if (s) s.type = 'play-and-record';
}

/**
 * Call after the microphone is released. On iPhone the audio session stays in "record" mode
 * (sound muted or routed to the earpiece) — switch back to playback and rebuild the context.
 */
export function restoreAfterMic(): void {
  const s = (navigator as AudioSessionNav).audioSession;
  if (s) s.type = 'playback';
  if (ctx) {
    const old = ctx;
    ctx = null;
    void old.close().catch(() => {});
  }
  audio();
}

function play(tones: Tone[]) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + 0.01;
  const master = ac.createGain();
  master.gain.value = 0.6;
  master.connect(ac.destination);
  for (const tn of tones) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = tn.type ?? 'sine';
    const s = t0 + tn.start;
    osc.frequency.setValueAtTime(tn.freq, s);
    if (tn.slideTo) osc.frequency.exponentialRampToValueAtTime(tn.slideTo, s + tn.dur);
    const peak = tn.gain ?? 1;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(peak, s + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, s + tn.dur);
    osc.connect(g).connect(master);
    osc.start(s);
    osc.stop(s + tn.dur + 0.02);
  }
}

function vibrate(pattern: number | number[]) {
  if (enabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
}

/**
 * Mobile browsers only allow audio after a user gesture. Create/resume the context on the
 * first touch anywhere and play a silent buffer (needed on iOS Safari).
 */
export function unlockAudioOnFirstGesture() {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    const ac = audio();
    if (ac) {
      const buf = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start(0);
    }
    if (ac?.state === 'running') {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

export function audioState(): string {
  return ctx?.state ?? 'belum aktif';
}

export const sfx = {
  /** soft tap when choosing an option */
  tap: () => play([{ freq: 660, start: 0, dur: 0.06, type: 'triangle', gain: 0.5 }]),
  /** bright two-note chime */
  correct: () =>
    play([
      { freq: 784, start: 0, dur: 0.14, type: 'triangle' },
      { freq: 1175, start: 0.09, dur: 0.28, type: 'triangle' },
      { freq: 2350, start: 0.09, dur: 0.2, type: 'sine', gain: 0.15 },
    ]),
  /** low, short "bonk" + small vibration */
  wrong: () => {
    play([
      { freq: 330, start: 0, dur: 0.16, type: 'square', gain: 0.35, slideTo: 260 },
      { freq: 250, start: 0.14, dur: 0.28, type: 'square', gain: 0.35, slideTo: 180 },
    ]);
    vibrate(120);
  },
  /** victory fanfare (C major arpeggio) */
  complete: () => {
    const notes = [523, 659, 784, 1047];
    play([
      ...notes.map((f, i) => ({ freq: f, start: i * 0.11, dur: 0.22, type: 'triangle' as const })),
      { freq: 1047, start: 0.44, dur: 0.6, type: 'triangle' },
      { freq: 1319, start: 0.44, dur: 0.6, type: 'sine', gain: 0.5 },
      { freq: 1568, start: 0.44, dur: 0.6, type: 'sine', gain: 0.4 },
    ]);
    vibrate([40, 60, 40]);
  },
  /** sparkle when a new lesson unlocks */
  unlock: () =>
    play([1319, 1568, 2093, 2637].map((f, i) => ({ freq: f, start: i * 0.07, dur: 0.25, type: 'sine' as const, gain: 0.6 }))),
  /** short pop when a node turns gold */
  pop: () => play([{ freq: 400, start: 0, dur: 0.12, type: 'sine', slideTo: 900 }]),
};
