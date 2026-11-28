import { useEffect } from 'react';
import { HashRouter, Outlet, Route, Routes } from 'react-router-dom';
import { setSfxEnabled } from '../lib/sound';
import { BottomNav } from '../components/BottomNav';
import { LevelExamPage } from '../features/exam/LevelExamPage';
import { ExamPrepPage } from '../features/exam/ExamPrepPage';
import { ExamItemPage } from '../features/exam/ExamSetPage';
import { GrammarPage } from '../features/grammar/GrammarPage';
import { PracticePage } from '../features/grammar/PracticePage';
import { HomePage } from '../features/home/HomePage';
import { LessonPage } from '../features/lesson/LessonPage';
import { PlacementPage } from '../features/placement/PlacementPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { ResultPage } from '../features/result/ResultPage';
import { ReviewPage } from '../features/review/ReviewPage';
import { ReviewSession } from '../features/review/ReviewSession';
import { DictPage } from '../features/vocab/DictPage';
import { FlashcardPage } from '../features/vocab/FlashcardPage';
import { t } from './strings';
import { useProgress } from './store';

function TabsLayout() {
  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  );
}

export function App() {
  const hydrated = useProgress((s) => s.hydrated);
  const sfxOn = useProgress((s) => s.sfx);
  useEffect(() => setSfxEnabled(sfxOn), [sfxOn]);
  if (!hydrated) return <div className="flex h-full items-center justify-center font-bold text-muted">{t.common.loading}</div>;
  // HashRouter: works on any static host (incl. GitHub Pages) without rewrite rules
  return (
    <HashRouter>
      <Routes>
        <Route element={<TabsLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/dict" element={<DictPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/grammar/:unitId" element={<GrammarPage />} />
          <Route path="/exam-prep" element={<ExamPrepPage />} />
        </Route>
        <Route path="/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/practice/:unitId" element={<PracticePage />} />
        <Route path="/review/session" element={<ReviewSession />} />
        <Route path="/result" element={<ResultPage />} />
        <Route path="/flashcards" element={<FlashcardPage />} />
        <Route path="/placement" element={<PlacementPage />} />
        <Route path="/exam/:level" element={<LevelExamPage />} />
        <Route path="/exam-prep/:setId" element={<ExamItemPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </HashRouter>
  );
}
