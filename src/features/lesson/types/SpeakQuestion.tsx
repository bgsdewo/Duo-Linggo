import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { t } from '../../../app/strings';
import { useProgress } from '../../../app/store';
import { Button } from '../../../components/Button';
import { similarity } from '../../../lib/answer';
import { isIOS, listenOnce, speak, SpeechError, sttSupported, type SttError } from '../../../lib/speech';
import { SpeakerButtons } from './ListenQuestion';
import type { QProps } from './common';

export function SpeakQuestion({ question, locked, onResponse }: QProps) {
  const accent = useProgress((s) => s.accent);
  const [state, setState] = useState<'idle' | 'listening' | 'heard' | 'error'>('idle');
  const [heard, setHeard] = useState('');
  const [live, setLive] = useState('');
  const [errCode, setErrCode] = useState<SttError>('other');
  const stopRef = useRef<() => void>(() => {});
  const target = question.type === 'speak' ? question.target : '';
  const hidden = question.type === 'speak' && !!question.hideTarget;
  useEffect(() => {
    if (!hidden) return;
    const id = setTimeout(() => speak(target, { lang: accent }), 300);
    return () => clearTimeout(id);
  }, [hidden, target, accent]);
  if (question.type !== 'speak') return null;
  const supported = sttSupported();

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
      {supported ? (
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
          {state === 'error' && <p className="text-center font-bold text-wrong">{t.lesson.speakErrors[errCode]}</p>}
          {state === 'idle' && isIOS() && <p className="text-center text-xs font-semibold text-muted">{t.lesson.speakIosTip}</p>}
        </>
      ) : (
        <p className="rounded-2xl bg-white p-4 text-center font-semibold text-muted">{t.lesson.speakUnsupported}</p>
      )}
      {!locked && state !== 'listening' && (
        <Button variant="outline" block onClick={() => onResponse({ kind: 'speech', value: heard, selfConfirmed: true })}>
          {t.lesson.speakSelfOk}
        </Button>
      )}
    </div>
  );
}
