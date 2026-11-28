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
  /** 2 = added later as its own stage (e.g. "Tata bahasa 3") so existing lesson ids never shift */
  part: z.literal(2).optional(),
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

/** speak: hideTarget = listen-and-repeat (sentence only heard, shown after checking) */
const speakQ = z.object({ ...base, type: z.literal('speak'), target: z.string().min(1), hideTarget: z.boolean().optional() });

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
      for (const w of q.answer.replace(/[.,!?;:"“”()—]/g, ' ').toLowerCase().split(/\s+/).filter(Boolean)) {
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

const examBase = {
  id: z.string().regex(/^(ielts|toefl)-[a-z]+-\d{2}$/),
  exam: z.enum(['ielts', 'toefl']),
  level: levelSchema,
  order: z.number().int().positive(),
  title: z.string().min(1),
  titleId: z.string().min(1),
  /** instruction in Indonesian, e.g. which part of the exam this mimics */
  intro: z.string().min(1),
};

/** Objective practice set (auto-scored): passage/script + questions. */
export const examSetSchema = z
  .object({
    ...examBase,
    kind: z.literal('practice'),
    skill: z.enum(['listening', 'reading', 'writing', 'speaking']),
    /** reading: passage; listening: script read by TTS. Optional when each question carries its own audio/prompt. */
    text: z.string().min(1).optional(),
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

const sampleSchema = z.object({
  /** band (IELTS) or rubric score (TOEFL 0–5) */
  score: z.number(),
  /** which question the sample answers (speaking) */
  question: z.string().optional(),
  text: z.string().min(1),
  /** why it gets this score, in Indonesian */
  comment: z.string().min(1),
});

const chartSchema = z
  .object({
    type: z.enum(['bar', 'line']),
    title: z.string().min(1),
    unit: z.string(),
    labels: z.array(z.string().min(1)).min(2),
    series: z.array(z.object({ name: z.string().min(1), values: z.array(z.number()) })).min(1).max(4),
  })
  .superRefine((c, ctx) => {
    c.series.forEach((sr, i) => {
      if (sr.values.length !== c.labels.length) ctx.addIssue({ code: 'custom', path: ['series', i], message: 'jumlah values harus sama dengan labels' });
    });
  });
export type Chart = z.infer<typeof chartSchema>;

/** Writing task: write, then self-assess with a rubric and compare with sample answers. */
export const writingTaskSchema = z.object({
  ...examBase,
  kind: z.literal('writing'),
  skill: z.literal('writing'),
  /** e.g. "Task 2", "Write an Email" */
  task: z.string().min(1),
  /** the task as shown in the exam (English) */
  prompt: z.string().min(1),
  /** extra material: email situation, discussion posts… (English) */
  context: z.string().optional(),
  chart: chartSchema.optional(),
  minWords: z.number().int().positive(),
  minutes: z.number().int().positive(),
  rubric: z.string().min(1),
  tips: z.array(z.string()).default([]),
  samples: z.array(sampleSchema).min(1),
});
export type WritingTask = z.infer<typeof writingTaskSchema>;

/** Speaking task: questions read aloud, user records answers, then self-assesses. */
export const speakingTaskSchema = z.object({
  ...examBase,
  kind: z.literal('speaking'),
  skill: z.literal('speaking'),
  /** e.g. "Part 2", "Take an Interview" */
  task: z.string().min(1),
  cueCard: z.object({ topic: z.string().min(1), points: z.array(z.string().min(1)).min(1) }).optional(),
  questions: z.array(z.string().min(1)).min(1),
  prepSeconds: z.number().int().nonnegative().default(0),
  answerSeconds: z.number().int().positive(),
  rubric: z.string().min(1),
  tips: z.array(z.string()).default([]),
  samples: z.array(sampleSchema).min(1),
});
export type SpeakingTask = z.infer<typeof speakingTaskSchema>;

export const examItemSchema = z.union([examSetSchema, writingTaskSchema, speakingTaskSchema]);
export type ExamItem = ExamSet | WritingTask | SpeakingTask;

/** Self-assessment rubric (descriptors in Indonesian). */
export const rubricSchema = z.object({
  id: z.string().regex(/^(ielts|toefl)-(writing|speaking)$/),
  exam: z.enum(['ielts', 'toefl']),
  skill: z.enum(['writing', 'speaking']),
  /** ielts: overall = mean of criteria rounded to .5; toefl: one holistic 0–5 score → 1–6 scale */
  overall: z.enum(['ielts-mean', 'toefl-holistic']),
  criteria: z
    .array(
      z.object({
        key: z.string().min(1),
        name: z.string().min(1),
        nameId: z.string().min(1),
        levels: z.array(z.object({ score: z.number(), desc: z.string().min(1) })).min(2),
      }),
    )
    .min(1),
});
export type Rubric = z.infer<typeof rubricSchema>;

/* ---------- Reference (Kamus A–Z, V1 V2 V3, Rumus Grammar) ---------- */

export const irregularVerbsSchema = z.object({
  id: z.literal('irregular-verbs'),
  note: z.string().min(1),
  verbs: z.array(z.object({ v1: z.string().min(1), v2: z.string().min(1), v3: z.string().min(1), meaning: z.string().min(1) })).min(1),
});
export type IrregularVerb = z.infer<typeof irregularVerbsSchema>['verbs'][number];

export const POS = ['n', 'v', 'adj', 'adv', 'prep', 'conj'] as const;
export const dictionarySchema = z.object({
  id: z.literal('dictionary'),
  words: z.array(z.object({ word: z.string().min(1), pos: z.enum(POS), meaning: z.string().min(1) })).min(1),
});

export const grammarFormulasSchema = z.object({
  id: z.literal('grammar-formulas'),
  items: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        group: z.string().min(1),
        name: z.string().min(1),
        nameId: z.string().min(1),
        formulas: z.array(z.object({ label: z.string().min(1), pattern: z.string().min(1) })).min(1),
        usage: z.string().min(1),
        examples: z.array(z.string().min(1)).min(1),
        signals: z.array(z.string()).default([]),
        /** unit ids whose Grammar Book page explains this */
        related: z.array(z.string().regex(/^(a1|a2|b1|b2|c1|c2)-u\d{2}$/)).default([]),
      }),
    )
    .min(1),
});
export type GrammarFormula = z.infer<typeof grammarFormulasSchema>['items'][number];
