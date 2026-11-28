/** Text-to-speech and speech-to-text via the free Web Speech API. */
import { prepareForMic, restoreAfterMic } from './sound';

export type Accent = 'en-US' | 'en-GB';

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickVoice(lang: Accent): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.replace('_', '-').startsWith(lang)) ?? voices.find((v) => v.lang.startsWith('en'));
}

export function speak(text: string, opts: { lang?: Accent; rate?: number } = {}): void {
  if (!ttsSupported()) return;
  const lang = opts.lang ?? 'en-US';
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = opts.rate ?? 0.95;
  const v = pickVoice(lang);
  if (v) u.voice = v;
  synth.speak(u);
}

export function stopSpeaking(): void {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

/** Split long text into sentence chunks: some TTS engines cut off very long utterances. */
export function chunkText(text: string, max = 180): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  for (const s of sentences) {
    const last = out[out.length - 1];
    if (last && last.length + s.length + 1 <= max) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/**
 * Read a script aloud. Lines shaped "Speaker: text" are voiced per speaker
 * (different voice if available, otherwise different pitch). Calls onEnd when finished.
 */
export function speakScript(script: string, opts: { lang?: Accent; rate?: number; onEnd?: () => void } = {}): void {
  if (!ttsSupported()) return;
  const lang = opts.lang ?? 'en-US';
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang));
  const speakers: string[] = [];
  const parts: SpeechSynthesisUtterance[] = [];
  for (const line of script.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^([A-Z][\w ]{0,20}):\s*(.*)$/);
    const who = m ? m[1] : '';
    const text = m ? m[2] : line;
    if (!speakers.includes(who)) speakers.push(who);
    const idx = speakers.indexOf(who);
    for (const chunk of chunkText(text)) {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = lang;
      u.rate = opts.rate ?? 0.95;
      if (voices.length > 1) u.voice = voices[idx % voices.length];
      else if (voices[0]) u.voice = voices[0];
      if (voices.length <= 1) u.pitch = idx % 2 === 0 ? 1 : 0.75;
      parts.push(u);
    }
  }
  if (parts.length === 0) return opts.onEnd?.();
  parts[parts.length - 1].onend = () => opts.onEnd?.();
  parts.forEach((u) => synth.speak(u));
}

// Minimal typing for SpeechRecognition (not in TS DOM lib everywhere)
interface RecognitionResultLike {
  isFinal: boolean;
  length: number;
  [i: number]: { transcript: string };
}
interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<RecognitionResultLike> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function getRecognitionCtor(): (new () => RecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => RecognitionLike) | null;
}

export function sttSupported(): boolean {
  return getRecognitionCtor() !== null;
}

/** Opened from the home screen (installed PWA). */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/**
 * Speech recognition we can rely on. iPhone home-screen apps expose the API but it usually
 * fails there, so we use record-and-compare instead.
 */
export function sttUsable(): boolean {
  return sttSupported() && !(isIOS() && isStandalone());
}

export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export type SttError = 'no-speech' | 'not-allowed' | 'service' | 'audio' | 'network' | 'unsupported' | 'other';

export class SpeechError extends Error {
  constructor(public code: SttError) {
    super(code);
  }
}

const ERROR_MAP: Record<string, SttError> = {
  'no-speech': 'no-speech',
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'service',
  'audio-capture': 'audio',
  network: 'network',
  'language-not-supported': 'service',
};

/**
 * Listen once (tap to start, tap again or pause to finish). Resolves with transcript alternatives.
 * Uses interim results too: iOS Safari often never marks a result as final, so the last interim
 * transcript is used when recognition ends. `onPartial` receives the live transcript.
 */
export function listenOnce(lang: Accent = 'en-US', onPartial?: (text: string) => void): { promise: Promise<string[]>; stop: () => void } {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return { promise: Promise.reject(new SpeechError('unsupported')), stop: () => {} };
  stopSpeaking(); // TTS and recognition fight over the audio session on iOS
  prepareForMic();
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  let finalAlts: string[] = [];
  let finalText = '';
  let interim = '';
  let settled = false;
  const timer: { id?: ReturnType<typeof setTimeout> } = {};

  const promise = new Promise<string[]>((resolve, reject) => {
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer.id);
      restoreAfterMic();
      fn();
    };
    rec.onresult = (e) => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalText = `${finalText} ${r[0].transcript}`.trim();
          finalAlts = [];
          for (let a = 0; a < r.length; a++) finalAlts.push(r[a].transcript.trim());
        } else interim += r[0].transcript;
      }
      onPartial?.(`${finalText} ${interim}`.trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'aborted') return; // handled by onend
      // keep what was already heard instead of failing (e.g. "no-speech" after a pause)
      if ((finalText || interim) && e.error === 'no-speech') return;
      finish(() => reject(new SpeechError(ERROR_MAP[e.error] ?? 'other')));
    };
    rec.onend = () => {
      const heard = `${finalText} ${interim}`.trim();
      finish(() => {
        if (!heard) return reject(new SpeechError('no-speech'));
        // several alternatives only make sense for a single final result
        resolve(finalAlts.length && finalText === finalAlts[0] ? [...new Set([...finalAlts, heard])] : [heard]);
      });
    };
  });
  try {
    rec.start();
  } catch {
    return { promise: Promise.reject(new SpeechError('other')), stop: () => {} };
  }
  // never listen forever (some browsers don't end on silence)
  timer.id = setTimeout(() => rec.stop(), 15000);
  return { promise, stop: () => rec.stop() };
}
