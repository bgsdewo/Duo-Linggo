import { BookCheck, Flame, GraduationCap, RotateCcw, Zap } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress, type ProgressData } from '../../app/store';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { Stat } from '../../components/Stat';
import { TopBar } from '../../components/TopBar';
import { LEVELS } from '../../content/schema';
import { isLevelUnlocked } from '../../lib/progress';
import { addDays, currentStreak, dayKey } from '../../lib/scoring';
import { sfx, setSfxEnabled } from '../../lib/sound';
import { speak } from '../../lib/speech';

const GOALS = [10, 20, 30, 50, 80];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function ProfilePage() {
  const p = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const today = dayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const maxXp = Math.max(p.dailyGoal, ...days.map((d) => p.xpByDay[d] ?? 0));
  const level = [...LEVELS].reverse().find((l) => isLevelUnlocked(p, l)) ?? 'A1';

  const exportData = () => {
    const { hydrated: _h, ...rest } = useProgress.getState();
    void _h;
    const data = Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function'));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `duo-linggo-${today}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (f: File) => {
    try {
      const d = JSON.parse(await f.text()) as ProgressData;
      if (typeof d.xp !== 'number' || typeof d.srs !== 'object') throw new Error('bad');
      p.importData(d);
      setMsg(t.profile.importOk);
    } catch {
      setMsg(t.profile.importFail);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.profile.title} back={false} />
      <main className="px-4 pb-28 pt-4">
        <div className="mb-6 grid grid-cols-2 gap-3">
          <Stat icon={<Flame size={28} />} value={`${currentStreak(p.streak, today)} ${t.profile.days}`} label={t.profile.streak} color="#F08C00" />
          <Stat icon={<Zap size={28} />} value={p.xp} label={t.profile.totalXp} color="#1C7ED6" />
          <Stat icon={<BookCheck size={28} />} value={Object.keys(p.completedLessons).length} label={t.profile.lessonsDone} color="#2F9E44" />
          <Stat icon={<RotateCcw size={28} />} value={Object.keys(p.srs).length} label={t.profile.reviewItems} color="#AE3EC9" />
          <Stat icon={<GraduationCap size={28} />} value={level} label={t.profile.level} color="#1F7A35" />
        </div>

        <section className="mb-6 rounded-2xl border-2 border-line bg-white p-4">
          <h2 className="mb-3 font-black">{t.profile.last7}</h2>
          <div className="flex h-32 items-end gap-2">
            {days.map((d) => {
              const xp = p.xpByDay[d] ?? 0;
              const [y, m, dd] = d.split('-').map(Number);
              return (
                <div key={d} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] font-bold text-muted">{xp || ''}</span>
                  <div className="w-full rounded-t-md" style={{ height: `${(xp / maxXp) * 80}px`, minHeight: 4, background: xp >= p.dailyGoal ? '#F08C00' : '#E3E7DF' }} />
                  <span className={`text-xs font-extrabold ${d === today ? 'text-ink' : 'text-muted'}`}>{DAY_NAMES[new Date(y, m - 1, dd).getDay()]}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mb-6">
          <h2 className="mb-3 font-black">{t.profile.settings}</h2>
          <div className="mb-4 rounded-2xl border-2 border-line bg-white p-4">
            <div className="mb-2 font-bold">{t.profile.dailyGoal}</div>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button key={g} onClick={() => p.setDailyGoal(g)} className={`min-h-[44px] min-w-[56px] rounded-xl border-2 font-black ${p.dailyGoal === g ? 'border-streak bg-streak text-white' : 'border-line'}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-line bg-white p-4">
            <div className="flex-1">
              <div className="font-bold">{t.profile.speakQ}</div>
              <div className="text-sm font-semibold text-muted">{t.profile.speakQDesc}</div>
            </div>
            <button
              role="switch"
              aria-checked={p.speakQuestions}
              aria-label={t.profile.speakQ}
              onClick={() => p.setSpeakQuestions(!p.speakQuestions)}
              className={`relative h-9 w-16 shrink-0 rounded-full transition-colors ${p.speakQuestions ? 'bg-brand' : 'bg-line'}`}
            >
              <span className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all ${p.speakQuestions ? 'left-8' : 'left-1'}`} />
            </button>
          </div>
          <div className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-line bg-white p-4">
            <div className="flex-1">
              <div className="font-bold">{t.profile.sfx}</div>
              <div className="text-sm font-semibold text-muted">{t.profile.sfxDesc}</div>
            </div>
            <button
              role="switch"
              aria-checked={p.sfx}
              aria-label={t.profile.sfx}
              onClick={() => {
                p.setSfx(!p.sfx);
                setSfxEnabled(!p.sfx);
                if (!p.sfx) sfx.correct();
              }}
              className={`relative h-9 w-16 shrink-0 rounded-full transition-colors ${p.sfx ? 'bg-brand' : 'bg-line'}`}
            >
              <span className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all ${p.sfx ? 'left-8' : 'left-1'}`} />
            </button>
          </div>
          <div className="mb-4 rounded-2xl border-2 border-line bg-white p-4">
            <Button
              variant="outline"
              block
              onClick={() => {
                setSfxEnabled(true);
                sfx.correct();
                setTimeout(() => sfx.wrong(), 700);
                setTimeout(() => { sfx.complete(); setSfxEnabled(p.sfx); }, 1500);
              }}
            >
              {t.profile.testSfx}
            </Button>
            <p className="mt-2 text-sm font-semibold text-muted">{t.profile.sfxHint}</p>
          </div>
          <div className="mb-4 rounded-2xl border-2 border-line bg-white p-4">
            <div className="mb-2 font-bold">{t.profile.accent}</div>
            <div className="mb-3 flex gap-2">
              {(['en-US', 'en-GB'] as const).map((a) => (
                <button key={a} onClick={() => p.setAccent(a)} className={`min-h-[44px] flex-1 rounded-xl border-2 text-sm font-black ${p.accent === a ? 'border-audio bg-audio text-white' : 'border-line'}`}>
                  {a === 'en-US' ? t.profile.accentUS : t.profile.accentGB}
                </button>
              ))}
            </div>
            <Button variant="outline" block onClick={() => speak('Hello! Nice to meet you.', { lang: p.accent })}>{t.profile.testVoice}</Button>
          </div>
          <div className="rounded-2xl border-2 border-line bg-white p-4">
            <div className="mb-1 font-bold">{t.profile.backup}</div>
            <p className="mb-3 text-sm font-semibold text-muted">{t.profile.storageNote}</p>
            <div className="flex gap-2">
              <Button variant="outline" block onClick={exportData}>{t.profile.export}</Button>
              <Button variant="outline" block onClick={() => fileRef.current?.click()}>{t.profile.import}</Button>
            </div>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
            {msg && <p className="mt-2 text-sm font-bold text-muted">{msg}</p>}
          </div>
        </section>

        <div className="flex flex-col gap-3">
          <Link to="/placement"><Button variant="outline" block>{t.profile.retakePlacement}</Button></Link>
          <Button variant="ghost" block className="!text-wrong" onClick={() => setConfirmReset(true)}>{t.profile.reset}</Button>
        </div>
        <p className="mt-6 text-center text-xs font-bold text-muted">{t.profile.version(__APP_VERSION__)}</p>
      </main>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)}>
        <p className="mb-5 text-lg font-black">{t.profile.resetConfirm}</p>
        <div className="flex flex-col gap-3">
          <Button block variant="danger" onClick={() => { p.resetAll(); setConfirmReset(false); }}>{t.profile.reset}</Button>
          <Button block variant="ghost" onClick={() => setConfirmReset(false)}>{t.common.cancel}</Button>
        </div>
      </Sheet>
    </div>
  );
}
