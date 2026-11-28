import { afterEach, describe, expect, it } from 'vitest';
import { listenOnce, SpeechError } from './speech';

type Handler = ((e: never) => void) | null;
/** Fake SpeechRecognition driven by the test: `script` runs when start() is called. */
function install(script: (r: FakeRec) => void) {
  class FakeRec {
    lang = ''; continuous = false; interimResults = false; maxAlternatives = 1;
    onresult: Handler = null; onerror: Handler = null; onend: (() => void) | null = null;
    start() { queueMicrotask(() => script(this)); }
    stop() { this.onend?.(); }
    abort() { this.onend?.(); }
  }
  (globalThis as Record<string, unknown>).window = { webkitSpeechRecognition: FakeRec };
  return FakeRec;
}
type FakeRec = InstanceType<ReturnType<typeof install>>;
const result = (texts: string[], isFinal: boolean) => Object.assign(texts.map((transcript) => ({ transcript })), { isFinal });
const emit = (r: FakeRec, results: ReturnType<typeof result>[], resultIndex = 0) => (r.onresult as (e: unknown) => void)({ resultIndex, results });

afterEach(() => { delete (globalThis as Record<string, unknown>).window; });

describe('listenOnce', () => {
  it('iOS-style: only interim results, then end → uses the last interim transcript', async () => {
    install((r) => { emit(r, [result(['nice to'], false)]); emit(r, [result(['nice to meet you'], false)]); r.onend?.(); });
    const partials: string[] = [];
    await expect(listenOnce('en-US', (p) => partials.push(p)).promise).resolves.toEqual(['nice to meet you']);
    expect(partials.at(-1)).toBe('nice to meet you');
  });
  it('final result returns its alternatives', async () => {
    install((r) => { emit(r, [result(['hello there', 'hello their'], true)]); r.onend?.(); });
    await expect(listenOnce().promise).resolves.toEqual(['hello there', 'hello their']);
  });
  it('dictation disabled (service-not-allowed) → service error', async () => {
    install((r) => { (r.onerror as (e: unknown) => void)({ error: 'service-not-allowed' }); r.onend?.(); });
    await expect(listenOnce().promise).rejects.toMatchObject({ code: 'service' });
  });
  it('no-speech after something was heard keeps the transcript', async () => {
    install((r) => { emit(r, [result(['good morning'], false)]); (r.onerror as (e: unknown) => void)({ error: 'no-speech' }); r.onend?.(); });
    await expect(listenOnce().promise).resolves.toEqual(['good morning']);
  });
  it('nothing heard → no-speech error', async () => {
    install((r) => r.onend?.());
    const err = await listenOnce().promise.catch((e) => e);
    expect(err).toBeInstanceOf(SpeechError);
    expect(err.code).toBe('no-speech');
  });
});
