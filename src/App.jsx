import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ChapterStudyPage from './pages/ChapterStudyPage';
import MockExamPage from './pages/MockExamPage';
import HistoryPage from './pages/HistoryPage';
import QuestionBankPage from './pages/QuestionBankPage';
import { DEFAULT_CHAPTERS } from './data/chapters';
import { dbApi, initDatabase, resetQuestionsToDefault } from './db/indexedDb';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [studyChapterId, setStudyChapterId] = useState(1);

  const [theme, setTheme] = useState('light');
  const [questions, setQuestions] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [studySessions, setStudySessions] = useState([]);
  const [examHistory, setExamHistory] = useState([]);
  const [activeExam, setActiveExam] = useState(null);
  const [reviewExam, setReviewExam] = useState(null);
  const [lastActivity, setLastActivity] = useState(null);

  const loadAllFromDB = async () => {
    const [qs, progList, studies, exams, currentExam, settings] = await Promise.all([
      initDatabase(),
      dbApi.getAllProgress(),
      dbApi.getStudySessions(),
      dbApi.getExamHistory(),
      dbApi.getActiveExam(),
      dbApi.getSettings(),
    ]);
    setQuestions(qs);
    const pMap = {};
    progList.forEach((p) => {
      pMap[p.questionId] = p;
    });
    setProgressMap(pMap);
    setStudySessions(studies);
    setExamHistory(exams);
    setActiveExam(currentExam);
    if (settings?.theme) setTheme(settings.theme);
    if (settings?.lastActivity) setLastActivity(settings.lastActivity);
    setLoading(false);
  };

  useEffect(() => {
    loadAllFromDB();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    await dbApi.saveSettings({ theme: next, lastActivity });
  };

  const handleStartChapterStudy = async (chapterId) => {
    setStudyChapterId(chapterId);
    setActiveTab('study');
    const nextAct = { type: 'study', chapterId, updatedAt: new Date().toISOString() };
    setLastActivity(nextAct);
    await dbApi.saveSettings({ theme, lastActivity: nextAct });
  };

  const handleAnswerQuestion = async (q, isCorrect) => {
    const existing = progressMap[q.id] || {
      questionId: q.id,
      chapterId: q.chapterId,
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      lastCorrect: null,
      bookmarked: false,
    };
    const updated = {
      ...existing,
      attempts: existing.attempts + 1,
      correctCount: existing.correctCount + (isCorrect ? 1 : 0),
      wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
      lastCorrect: isCorrect,
      updatedAt: new Date().toISOString(),
    };
    setProgressMap((prev) => ({ ...prev, [q.id]: updated }));
    await dbApi.saveProgress(updated);
  };

  const handleToggleBookmark = async (q) => {
    const existing = progressMap[q.id] || {
      questionId: q.id,
      chapterId: q.chapterId,
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      lastCorrect: null,
      bookmarked: false,
    };
    const updated = {
      ...existing,
      bookmarked: !existing.bookmarked,
      updatedAt: new Date().toISOString(),
    };
    setProgressMap((prev) => ({ ...prev, [q.id]: updated }));
    await dbApi.saveProgress(updated);
  };

  const handleFinishStudySession = async (sessionObj) => {
    setStudySessions((prev) => [...prev, sessionObj]);
    await dbApi.saveStudySession(sessionObj);
  };

  const handleSaveActiveExam = async (examObj) => {
    setActiveExam(examObj);
    await dbApi.saveActiveExam(examObj);
  };

  const handleCompleteExam = async (completedRecord) => {
    // Also update per-question progress from exam answers
    for (const q of completedRecord.questionsSnapshot) {
      const userAns = completedRecord.userAnswers[q.id];
      if (userAns !== undefined && userAns !== null) {
        await handleAnswerQuestion(q, userAns === q.correctIndex);
      }
    }
    setActiveExam(null);
    await dbApi.clearActiveExam();
    setExamHistory((prev) => [...prev, completedRecord]);
    await dbApi.saveExamHistory(completedRecord);
    setReviewExam(completedRecord);
  };

  const handleDeleteExamHistory = async (id) => {
    setExamHistory((prev) => prev.filter((e) => e.id !== id));
    await dbApi.deleteExamHistory(id);
  };

  const handleSaveQuestion = async (q) => {
    await dbApi.saveQuestion(q);
    setQuestions((prev) => {
      const exists = prev.some((x) => x.id === q.id);
      return exists ? prev.map((x) => (x.id === q.id ? q : x)) : [...prev, q];
    });
  };

  const handleDeleteQuestion = async (id) => {
    await dbApi.deleteQuestion(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleImportQuestionsBulk = async (imported) => {
    await dbApi.saveQuestionsBulk(imported);
    const all = await dbApi.getQuestions();
    setQuestions(all);
  };

  const handleResetDefault = async () => {
    const qs = await resetQuestionsToDefault();
    setQuestions(qs);
  };

  const handleExportBackup = async () => {
    const data = await dbApi.exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oop-quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (json) => {
    await dbApi.importAllData(json);
    await loadAllFromDB();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm">
        Đang tải ngân hàng câu hỏi từ IndexedDB...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onNavigate={(tab) => {
          if (tab !== 'exam') setReviewExam(null);
          setActiveTab(tab);
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        hasActiveExam={Boolean(activeExam)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'home' && (
          <HomePage
            chapters={DEFAULT_CHAPTERS}
            questions={questions}
            progressMap={progressMap}
            examHistory={examHistory}
            studySessions={studySessions}
            activeExam={activeExam}
            lastActivity={lastActivity}
            onStartChapterStudy={handleStartChapterStudy}
            onNavigate={setActiveTab}
            onResumeExam={() => setActiveTab('exam')}
          />
        )}

        {activeTab === 'study' && (
          <ChapterStudyPage
            key={studyChapterId}
            chapters={DEFAULT_CHAPTERS}
            questions={questions}
            progressMap={progressMap}
            initialChapterId={studyChapterId}
            onAnswerQuestion={handleAnswerQuestion}
            onToggleBookmark={handleToggleBookmark}
            onFinishSession={handleFinishStudySession}
          />
        )}

        {activeTab === 'exam' && (
          <MockExamPage
            chapters={DEFAULT_CHAPTERS}
            questions={questions}
            activeExam={activeExam}
            reviewExam={reviewExam}
            onClearReviewExam={() => setReviewExam(null)}
            onSaveActiveExam={handleSaveActiveExam}
            onCompleteExam={handleCompleteExam}
          />
        )}

        {activeTab === 'history' && (
          <HistoryPage
            chapters={DEFAULT_CHAPTERS}
            questions={questions}
            progressMap={progressMap}
            examHistory={examHistory}
            studySessions={studySessions}
            onReviewExam={(exam) => {
              setReviewExam(exam);
              setActiveTab('exam');
            }}
            onDeleteExam={handleDeleteExamHistory}
          />
        )}

        {activeTab === 'bank' && (
          <QuestionBankPage
            chapters={DEFAULT_CHAPTERS}
            questions={questions}
            onSaveQuestion={handleSaveQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onImportQuestionsBulk={handleImportQuestionsBulk}
            onResetDefault={handleResetDefault}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>
    </div>
  );
}
