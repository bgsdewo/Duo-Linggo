import { Mic, RotateCcw, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { t } from '../../../app/strings';
import { useProgress } from '../../../app/store';
import { Button } from '../../../components/Button';
import { similarity } from '../../../lib/answer';
import { recorderSupported, startRecording, type Recording } from '../../../lib/recorder';
import { isIOS, listenOnce, speak, SpeechError, sttUsable, type SttError } from '../../../lib/speech';
import { SpeakerButtons } from './ListenQuestion';
import type { QProps } from './common';

/** Record-and-compare: works everywhere MediaRecorder does (incl. iPhone home-screen apps). */
function RecordCompare({ locked }: { locked: boolean }) {
  const [state, setState] = useState<'idle' | 'recording' | 'done' | 'error'>('idle');
  const [url, setUrl] = useState<string>();
  const rec = useRef<Recording | null>(null);
  useEffect(() => () => { rec.current?.cancel(); }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const start = async () => {
    try {
      rec.current = await startRecording();
      setState('recording');
    } catch {
      setState('error');
    }
  };
  const stop = async () => {
    const blob = await rec.current?.stop();
    rec.current = null;
    if (blob) setUrl(URL.createObjectURL(blob));
    setState(blob ? 'done' : 'error');
  };

  if (!recorderSupported()) return null;
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-sm font-bold text-muted">{t.lesson.recordMode}</p>
      {state === 'recording' ? (
        <button
          onClick={() => void stop()}
          style={{ '--shadow': '#B02525' } as React.CSSProperties}
          className="btn3d flex min-h-[64px] w-full items-center justify-center gap-3 rounded-btn bg-wrong text-lg font-extrabold text-white"
        >
          <Square size={24} strokeWidth={2.6} /> {t.lesson.recordStop}
        </button>
      ) : (
        <button
          disabled={locked}
          onClick={() => void start()}
          style={{ '--shadow': '#E3E7DF' } as React.CSSProperties}
          className="btn3d flex min-h-[64px] w-full items-center justify-center gap-3 rounded-btn border-2 border-line bg-white text-lg font-extrabold text-audio"
        >
          {state === 'done' ? <RotateCcw size={24} strokeWidth={2.4} /> : <Mic size={28} strokeWidth={2.4} />}
          {state === 'done' ? t.lesson.recordAgain : t.lesson.recordStart}
        </button>
      )}
      {state === 'done' && url && (
        <div>
          <p className="mb-1 text-sm font-bold text-muted">{t.lesson.recordYours}</p>
          <audio controls src={url} className="w-full" />
        </div>
      )}
      {state === 'error' && <p className="text-center font-bold text-wrong">{t.lesson.micBlocked}</p>}
    </div>
  );
}

export function SpeakQuestion({ question, locked, onResponse }: QProps) {
  const accent = useProgress((s) => s.accent);
  const [state, setState] = useState<'idle' | 'listening' | 'heard' | 'error'>('idle');
  const [heard, setHeard] = useState('');
  const [live, setLive] = useState('');
  const [errCode, setErrCode] = useState<SttError>('other');
  // speech recognition unavailable (iPhone home-screen app) or failed → record & compare
  const [recordMode, setRecordMode] = useState(() => !sttUsable());
  const stopRef = useRef<() => void>(() => {});
  const target = question.type === 'speak' ? question.target : '';
  const hidden = question.type === 'speak' && !!question.hideTarget;
  useEffect(() => {
    if (!hidden) return;
    const id = setTimeout(() => speak(target, { lang: accent }), 300);
    return () => clearTimeout(id);
  }, [hidden, target, accent]);
  if (question.type !== 'speak') return null;

  const start = async () => {
    setState('listening');
    setLive('');
    // listenOnce must start inside the tap handler (no await before it) — required on iOS
    const { promise, stop } = listenOnce(accent, setLive);
    stopRef.current = stop;
    try {
      const alts = await promise;
      if (!alts.length) throw new SpeechError('no-speech');
      // pick the alternative closest to the target
      const best = alts.reduce((a, b) => (similarity(b, question.target) > similarity(a, question.target) ? b : a));
      setHeard(best);
      setState('heard');
      onResponse({ kind: 'speech', value: best });
    } catch (e) {
      setErrCode(e instanceof SpeechError ? e.code : 'other');
      setState('error');
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <SpeakerButtons text={question.target} />
      {hidden && locked && <p className="rounded-2xl bg-white p-3 text-center text-lg font-black">{question.target}</p>}
      {recordMode ? (
        <>
          {isIOS() && !sttUsable() && <p className="text-center text-xs font-semibold text-muted">{t.lesson.recordModeWhy}</p>}
          <RecordCompare locked={locked} />
        </>
      ) : (
        <>
          <button
            disabled={locked}
            onClick={() => (state === 'listening' ? stopRef.current() : start())}
            style={{ '--shadow': state === 'listening' ? '#C46F00' : '#E3E7DF' } as React.CSSProperties}
            className={`btn3d flex min-h-[64px] w-full items-center justify-center gap-3 rounded-btn border-2 text-lg font-extrabold ${state === 'listening' ? 'border-streak bg-streak text-white' : 'border-line bg-white text-audio'}`}
          >
            <Mic size={28} strokeWidth={2.4} />
            {state === 'listening' ? t.lesson.speakStop : t.lesson.speakTap}
          </button>
          {state === 'listening' && (
            <p className="min-h-[24px] text-center font-bold text-muted">{live ? `“${live}”` : t.lesson.speakListeningHint}</p>
          )}
          {state === 'heard' && (
            <p className="text-center font-bold text-muted">
              {t.lesson.speakHeard} <span className="text-ink">“{heard}”</span>
            </p>
          )}
          {state === 'error' && (
            <>
              <p className="text-center font-bold text-wrong">{t.lesson.speakErrors[errCode]}</p>
              {recorderSupported() && errCode !== 'no-speech' && (
                <Button variant="outline" block onClick={() => setRecordMode(true)}>{t.lesson.recordFallback}</Button>
              )}
            </>
          )}
          {state === 'idle' && isIOS() && <p className="text-center text-xs font-semibold text-muted">{t.lesson.speakIosTip}</p>}
        </>
      )}
      {!locked && state !== 'listening' && (
        <Button variant="outline" block onClick={() => onResponse({ kind: 'speech', value: heard, selfConfirmed: true })}>
          {t.lesson.speakSelfOk}
        </Button>
      )}
    </div>
  );
}
