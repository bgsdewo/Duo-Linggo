import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Level } from '../content/schema';
import { idbStorage } from '../lib/storage';
import { newItem, review, type SrsItem } from '../lib/srs';
import { DEFAULT_DAILY_GOAL, dayKey, updateStreak, type StreakState } from '../lib/scoring';
import type { Accent } from '../lib/speech';

export interface LessonRecord {
  bestAccuracy: number;
  times: number;
}

export interface ProgressData {
  xp: number;
  xpByDay: Record<string, number>;
  streak: StreakState;
  dailyGoal: number;
  accent: Accent;
  /** sound effects + vibration */
  sfx: boolean;
  /** speaking questions with the microphone (off → they become dictation) */
  speakQuestions: boolean;
  completedLessons: Record<string, LessonRecord>;
  /** best level-exam score (0..1) per level */
  examScores: Partial<Record<Level, number>>;
  placementDone: boolean;
  startLevel: Level;
  srs: Record<string, SrsItem>;
  /** IELTS/TOEFL practice sets: best score (0..1) and attempts per set id */
  examPrep: Record<string, { best: number; attempts: number }>;
  /** Writing/Speaking self-assessment per task id (score on the exam's scale) */
  selfAssess: Record<string, { best: number; last: number; scores: Record<string, number>; at: number }>;
  /** Writing drafts per task id */
  drafts: Record<string, string>;
}

interface ProgressActions {
  addXp: (n: number) => void;
  completeLesson: (lessonId: string, accuracy: number) => void;
  recordAnswer: (itemId: string, correct: boolean) => void;
  setPlacement: (level: Level) => void;
  recordExam: (level: Level, score: number) => void;
  recordExamPrep: (setId: string, score: number) => void;
  recordSelfAssess: (taskId: string, overall: number, scores: Record<string, number>) => void;
  saveDraft: (taskId: string, text: string) => void;
  setDailyGoal: (n: number) => void;
  setAccent: (a: Accent) => void;
  setSfx: (on: boolean) => void;
  setSpeakQuestions: (on: boolean) => void;
  importData: (d: ProgressData) => void;
  resetAll: () => void;
}

const initial: ProgressData = {
  xp: 0,
  xpByDay: {},
  streak: { streak: 0, lastGoalDay: null },
  dailyGoal: DEFAULT_DAILY_GOAL,
  accent: 'en-US',
  sfx: true,
  speakQuestions: false,
  completedLessons: {},
  examScores: {},
  placementDone: false,
  startLevel: 'A1',
  srs: {},
  examPrep: {},
  selfAssess: {},
  drafts: {},
};

export const useProgress = create<ProgressData & ProgressActions & { hydrated: boolean }>()(
  persist(
    (setState, get) => ({
      ...initial,
      hydrated: false,
      addXp: (n) => {
        const today = dayKey();
        const s = get();
        const todayXp = (s.xpByDay[today] ?? 0) + n;
        setState({
          xp: s.xp + n,
          xpByDay: { ...s.xpByDay, [today]: todayXp },
          streak: updateStreak(s.streak, todayXp, s.dailyGoal, today),
        });
      },
      completeLesson: (lessonId, acc) => {
        const prev = get().completedLessons[lessonId];
        setState({
          completedLessons: {
            ...get().completedLessons,
            [lessonId]: { bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, acc), times: (prev?.times ?? 0) + 1 },
          },
        });
      },
      recordAnswer: (itemId, correct) => {
        const srs = get().srs;
        const existing = srs[itemId];
        if (correct && !existing) return; // only track items that were missed at least once
        const item = review(existing ?? newItem(itemId), correct ? 4 : 1);
        setState({ srs: { ...srs, [itemId]: item } });
      },
      setPlacement: (level) => setState({ placementDone: true, startLevel: level }),
      recordExam: (level, score) =>
        setState({ examScores: { ...get().examScores, [level]: Math.max(get().examScores[level] ?? 0, score) } }),
      recordExamPrep: (setId, score) => {
        const prev = get().examPrep[setId];
        setState({ examPrep: { ...get().examPrep, [setId]: { best: Math.max(prev?.best ?? 0, score), attempts: (prev?.attempts ?? 0) + 1 } } });
      },
      recordSelfAssess: (taskId, overall, scores) => {
        const prev = get().selfAssess[taskId];
        setState({ selfAssess: { ...get().selfAssess, [taskId]: { best: Math.max(prev?.best ?? 0, overall), last: overall, scores, at: Date.now() } } });
      },
      saveDraft: (taskId, text) => setState({ drafts: { ...get().drafts, [taskId]: text } }),
      setDailyGoal: (n) => {
        const s = get();
        const today = dayKey();
        setState({ dailyGoal: n, streak: updateStreak(s.streak, s.xpByDay[today] ?? 0, n, today) });
      },
      setAccent: (accent) => setState({ accent }),
      setSfx: (sfx) => setState({ sfx }),
      setSpeakQuestions: (speakQuestions) => setState({ speakQuestions }),
      importData: (d) => setState({ ...initial, ...d }),
      resetAll: () => setState({ ...initial }),
    }),
    {
      name: 'progress',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => {
        const { hydrated: _h, ...rest } = s;
        void _h;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as ProgressData;
      },
      onRehydrateStorage: () => () => useProgress.setState({ hydrated: true }),
    },
  ),
);
