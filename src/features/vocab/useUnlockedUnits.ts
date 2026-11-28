import { useProgress } from '../../app/store';
import { units, unitsOf } from '../../lib/content';
import { isUnitUnlocked } from '../../lib/progress';

export function useUnlockedUnits() {
  const p = useProgress();
  return units.filter((u) => isUnitUnlocked(p, u, unitsOf(u.level)));
}
