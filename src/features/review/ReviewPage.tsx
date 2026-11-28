import { RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { t } from '../../app/strings';
import { useProgress } from '../../app/store';
import { Button } from '../../components/Button';
import { TopBar } from '../../components/TopBar';
import { dueItemIds } from '../../lib/progress';

export function ReviewPage() {
  const srs = useProgress((s) => s.srs);
  const due = dueItemIds(srs);
  const upcoming = Object.keys(srs).length - due.length;
  return (
    <div className="mx-auto max-w-md">
      <TopBar title={t.review.title} back={false} />
      <main className="flex flex-col items-center gap-5 px-5 pb-28 pt-10 text-center">
        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-audio/10 text-audio">
          <RotateCcw size={56} strokeWidth={2.4} />
        </div>
        <p className="font-semibold text-muted">{t.review.desc}</p>
        <p className="text-2xl font-black">{due.length > 0 ? t.review.due(due.length) : t.review.none}</p>
        {upcoming > 0 && <p className="font-bold text-muted">{t.review.upcoming(upcoming)}</p>}
        {due.length > 0 && (
          <Link to="/review/session" className="w-full">
            <Button block variant="blue">{t.review.start}</Button>
          </Link>
        )}
      </main>
    </div>
  );
}
