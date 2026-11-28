import { t } from '../../app/strings';
import { ArrangeQuestion } from './types/ArrangeQuestion';
import { ChoiceQuestion } from './types/ChoiceQuestion';
import { ListenQuestion, SpeakerButtons } from './types/ListenQuestion';
import { MatchQuestion } from './types/MatchQuestion';
import { SpeakQuestion } from './types/SpeakQuestion';
import { TextAnswer } from './types/TextAnswer';
import type { QProps } from './types/common';

/** Render a prompt; `___` gaps are highlighted. */
function Prompt({ text }: { text: string }) {
  const parts = text.split(/(_{3,})/);
  return (
    <p className="text-[22px] font-extrabold leading-snug">
      {parts.map((p, i) =>
        /^_{3,}$/.test(p) ? (
          <span key={i} className="mx-1 inline-block min-w-[64px] border-b-[3px] border-audio align-baseline">&nbsp;</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </p>
  );
}

export function QuestionView(props: QProps) {
  const q = props.question;
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2 text-sm font-extrabold uppercase tracking-wide text-audio">{t.lesson.typeLabel[q.type]}</div>
        <Prompt text={q.prompt} />
      </div>
      {q.type === 'choice' && <ChoiceQuestion {...props} />}
      {q.type === 'fill' && <TextAnswer {...props} />}
      {q.type === 'translate' && (
        <>
          {/^[\x20-\x7E’]+$/.test(q.prompt) && <SpeakerButtons text={q.prompt} />}
          <TextAnswer {...props} />
        </>
      )}
      {q.type === 'arrange' && <ArrangeQuestion {...props} />}
      {q.type === 'listen' && <ListenQuestion {...props} />}
      {q.type === 'speak' && <SpeakQuestion {...props} />}
      {q.type === 'match' && <MatchQuestion {...props} />}
    </div>
  );
}
