import { BookOpen, House, RotateCcw, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { t } from '../app/strings';
import { useProgress } from '../app/store';
import { dueItemIds } from '../lib/progress';

const items = [
  { to: '/', label: t.nav.learn, Icon: House },
  { to: '/review', label: t.nav.review, Icon: RotateCcw },
  { to: '/dict', label: t.nav.dict, Icon: BookOpen },
  { to: '/profile', label: t.nav.profile, Icon: User },
];

export function BottomNav() {
  const srs = useProgress((s) => s.srs);
  const due = dueItemIds(srs).length;
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-white">
      <ul className="mx-auto flex max-w-md">
        {items.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs font-extrabold ${isActive ? 'text-brand' : 'text-muted'}`
              }
            >
              <Icon size={26} strokeWidth={2.4} />
              {label}
              {to === '/review' && due > 0 && (
                <span className="absolute right-[calc(50%-24px)] top-1.5 min-w-[20px] rounded-full bg-streak px-1.5 text-[11px] leading-5 text-white">
                  {due > 99 ? '99+' : due}
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
