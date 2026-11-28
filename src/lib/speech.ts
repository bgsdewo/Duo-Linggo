/** Text-to-speech and speech-to-text via the free Web Speech API. */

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
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

function getRecognitionCtor(): (new () => RecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => RecognitionLike) | null;
}

export function sttSupported(): boolean {
  return getRecognitionCtor() !== null;
}

/** Listen once. Resolves with the best transcripts (may be several alternatives). */
export function listenOnce(lang: Accent = 'en-US'): { promise: Promise<string[]>; stop: () => void } {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return { promise: Promise.reject(new Error('unsupported')), stop: () => {} };
  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 3;
  const promise = new Promise<string[]>((resolve, reject) => {
    let done = false;
    rec.onresult = (e) => {
      done = true;
      const first = e.results[0];
      const alts: string[] = [];
      for (let i = 0; i < first.length; i++) alts.push(first[i].transcript);
      resolve(alts);
    };
    rec.onerror = (e) => {
      done = true;
      reject(new Error(e.error));
    };
    rec.onend = () => {
      if (!done) resolve([]);
    };
  });
  rec.start();
  return { promise, stop: () => rec.stop() };
}
