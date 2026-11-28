import type { Question } from '../../../content/schema';
import type { Response } from '../../../lib/answer';

export interface QProps {
  question: Question;
  locked: boolean;
  onResponse: (r: Response | null) => void;
}
