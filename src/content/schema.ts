import { z } from 'zod';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const levelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof levelSchema>;

const base = {
  id: z.string().regex(/^[a-z0-9-]+$/, 'id hanya huruf kecil, angka, dan tanda -'),
  level: levelSchema,
  module: z.enum(['vocab', 'grammar', 'practice', 'exam']),
  topic: z.string().min(1),
  exam: z.enum(['ielts', 'toefl']).nullable().default(null),
  skill: z.enum(['listening', 'reading', 'writing', 'speaking']).nullable().default(null),
  prompt: z.string().min(1),
  explanation: z.string().optional(),
};

const acceptedAnswers = z.array(z.string().min(1)).min(1);

const choiceQ = z.object({
  ...base,
  type: z.literal('choice'),
  options: z.array(z.string().min(1)).min(2),
  answer: z.number().int().nonnegative(),
});

const translateQ = z.object({ ...base, type: z.literal('translate'), answer: acceptedAnswers });
const fillQ = z.object({ ...base, type: z.literal('fill'), answer: acceptedAnswers });

const arrangeQ = z.object({
  ...base,
  type: z.literal('arrange'),
  words: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
});

/** listen: with `options` → answer is an index; without → answer is accepted typed answers. */
const listenQ = z.object({
  ...base,
  type: z.literal('listen'),
  audio: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).optional(),
  answer: z.union([z.number().int().nonnegative(), acceptedAnswers]),
});

const speakQ = z.object({ ...base, type: z.literal('speak'), target: z.string().min(1) });

const matchQ = z.object({
  ...base,
  type: z.literal('match'),
  pairs: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(2),
});

export const questionSchema = z
  .discriminatedUnion('type', [choiceQ, translateQ, fillQ, arrangeQ, listenQ, speakQ, matchQ])
  .superRefine((q, ctx) => {
    if (q.type === 'choice' && q.answer >= q.options.length) {
      ctx.addIssue({ code: 'custom', message: `answer index ${q.answer} di luar options` });
    }
    if (q.type === 'listen') {
      if (typeof q.answer === 'number' && (!q.options || q.answer >= q.options.length)) {
        ctx.addIssue({ code: 'custom', message: 'listen dengan answer index wajib punya options yang valid' });
      }
      if (Array.isArray(q.answer) && q.options) {
        ctx.addIssue({ code: 'custom', message: 'listen dengan options harus memakai answer index' });
      }
    }
    if (q.type === 'arrange') {
      const pool = q.words.map((w) => w.toLowerCase());
      for (const w of q.answer.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/)) {
        const i = pool.indexOf(w);
        if (i === -1) ctx.addIssue({ code: 'custom', message: `kata "${w}" tidak ada di words` });
        else pool.splice(i, 1);
      }
    }
    if (q.exam && !q.skill) ctx.addIssue({ code: 'custom', message: 'soal ujian wajib punya skill' });
  });

export type Question = z.infer<typeof questionSchema>;
export type QuestionType = Question['type'];

export const vocabSchema = z.object({
  word: z.string().min(1),
  meaning: z.string().min(1),
  example: z.string().min(1),
});
export type VocabItem = z.infer<typeof vocabSchema>;

export const grammarSchema = z.object({
  topic: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  examples: z.array(z.string()).min(1),
});
export type Grammar = z.infer<typeof grammarSchema>;

export const unitSchema = z
  .object({
    id: z.string().regex(/^(a1|a2|b1|b2|c1|c2)-u\d{2}$/),
    level: levelSchema,
    order: z.number().int().positive(),
    title: z.string().min(1),
    titleId: z.string().min(1),
    vocab: z.array(vocabSchema).min(1),
    grammar: grammarSchema,
    questions: z.array(questionSchema).min(1),
  })
  .superRefine((u, ctx) => {
    if (!u.id.startsWith(u.level.toLowerCase())) ctx.addIssue({ code: 'custom', message: 'id unit tidak cocok dengan level' });
    u.questions.forEach((q, i) => {
      if (!q.id.startsWith(u.id + '-')) ctx.addIssue({ code: 'custom', path: ['questions', i, 'id'], message: `id soal harus diawali ${u.id}-` });
      if (q.level !== u.level) ctx.addIssue({ code: 'custom', path: ['questions', i, 'level'], message: 'level soal beda dengan unit' });
    });
  });
export type Unit = z.infer<typeof unitSchema>;

export const placementSchema = z.object({
  id: z.literal('placement'),
  questions: z.array(questionSchema).min(20).max(30),
});
export type Placement = z.infer<typeof placementSchema>;

/** IELTS / TOEFL practice set: a reading passage or listening script + questions. */
export const examSetSchema = z
  .object({
    id: z.string().regex(/^(ielts|toefl)-[a-z]+-\d{2}$/),
    exam: z.enum(['ielts', 'toefl']),
    skill: z.enum(['listening', 'reading']),
    level: levelSchema,
    order: z.number().int().positive(),
    title: z.string().min(1),
    titleId: z.string().min(1),
    /** short instruction in Indonesian, e.g. which IELTS part this mimics */
    intro: z.string().min(1),
    /** reading: passage text; listening: script read aloud by TTS */
    text: z.string().min(1),
    questions: z.array(questionSchema).min(4),
  })
  .superRefine((s, ctx) => {
    s.questions.forEach((q, i) => {
      if (!q.id.startsWith(s.id + '-')) ctx.addIssue({ code: 'custom', path: ['questions', i, 'id'], message: `id soal harus diawali ${s.id}-` });
      if (q.exam !== s.exam || q.skill !== s.skill) ctx.addIssue({ code: 'custom', path: ['questions', i], message: 'exam/skill soal harus sama dengan set' });
      if (q.module !== 'exam') ctx.addIssue({ code: 'custom', path: ['questions', i, 'module'], message: 'module soal ujian harus "exam"' });
    });
  });
export type ExamSet = z.infer<typeof examSetSchema>;
