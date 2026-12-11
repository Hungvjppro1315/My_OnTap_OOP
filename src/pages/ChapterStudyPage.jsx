import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ListChecks,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import QuestionCard from '../components/QuestionCard';
import { shuffleArray } from '../utils/questionFormat';

const MODES = [
  {
    id: 'all',
    label: 'Ôn toàn bộ câu hỏi',
    desc: 'Học tuần tự từ câu đầu đến câu cuối của chương.',
    icon: ListChecks,
  },
  {
    id: 'random',
    label: 'Ôn tập ngẫu nhiên',
    desc: 'Xáo trộn thứ tự câu hỏi để ghi nhớ sâu hơn.',
    icon: Shuffle,
  },
  {
    id: 'wrong',
    label: 'Ôn lại câu hỏi sai',
    desc: 'Tập trung vào những câu bạn từng trả lời sai.',
    icon: XCircle,
  },
  {
    id: 'bookmarked',
    label: 'Ôn câu đã đánh dấu',
    desc: 'Xem lại những câu hỏi bạn đã gắn dấu sao.',
    icon: Bookmark,
  },
];

export default function ChapterStudyPage({
  chapters,
  questions,
  progressMap,
  initialChapterId,
  onAnswerQuestion,
  onToggleBookmark,
  onFinishSession,
}) {
  const [selectedChapterId, setSelectedChapterId] = useState(initialChapterId || 1);
  const [session, setSession] = useState(null); // { chapterId, mode, items, currentIndex, answers, startedAt, finished }

  const chapterQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.chapterId === selectedChapterId)
        .sort((a, b) => (a.number || 0) - (b.number || 0)),
    [questions, selectedChapterId]
  );

  const wrongQuestions = useMemo(
    () =>
      chapterQuestions.filter((q) => {
        const p = progressMap[q.id];
        return p && p.wrongCount > 0 && p.lastCorrect === false;
      }),
    [chapterQuestions, progressMap]
  );

  const bookmarkedQuestions = useMemo(
    () => chapterQuestions.filter((q) => progressMap[q.id]?.bookmarked),
    [chapterQuestions, progressMap]
  );

  const startStudy = (modeId) => {
    let pool = [];
    if (modeId === 'all') pool = [...chapterQuestions];
    else if (modeId === 'random') pool = shuffleArray(chapterQuestions);
    else if (modeId === 'wrong') pool = shuffleArray(wrongQuestions);
    else if (modeId === 'bookmarked') pool = shuffleArray(bookmarkedQuestions);

    if (pool.length === 0) return;

    setSession({
      id: `study-${Date.now()}`,
      chapterId: selectedChapterId,
      mode: modeId,
      items: pool,
      currentIndex: 0,
      answers: {},
      startedAt: new Date().toISOString(),
      finished: false,
    });
  };

  const handleSelectOption = (optionIdx) => {
    if (!session || session.finished) return;
    const currentQ = session.items[session.currentIndex];
    if (session.answers[currentQ.id] !== undefined) return;

    const isCorrect = optionIdx === currentQ.correctIndex;
    onAnswerQuestion(currentQ, isCorrect);

    setSession((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [currentQ.id]: optionIdx,
      },
    }));
  };

  const handleFinish = () => {
    if (!session) return;
    const finishedSession = {
      ...session,
      finished: true,
      finishedAt: new Date().toISOString(),
    };
    setSession(finishedSession);
    onFinishSession({
      id: finishedSession.id,
      chapterId: finishedSession.chapterId,
      mode: finishedSession.mode,
      questionIds: finishedSession.items.map((q) => q.id),
      answers: finishedSession.answers,
      startedAt: finishedSession.startedAt,
      finishedAt: finishedSession.finishedAt,
    });
  };

  // Mode Selection View
  if (!session) {
    const activeChapter = chapters.find((c) => c.id === selectedChapterId);
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Ôn tập theo chương</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Chọn chương kiến thức và chế độ ôn tập phù hợp với bạn.
          </p>
        </div>

        {/* Chapter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {chapters.map((ch) => {
            const count = questions.filter((q) => q.chapterId === ch.id).length;
            const active = ch.id === selectedChapterId;
            return (
              <button
                key={ch.id}
                onClick={() => setSelectedChapterId(ch.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div
                  className={`text-xs font-bold ${
                    active ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {ch.shortName}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                  {count} câu
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Chapter Info + Mode Cards */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {activeChapter?.name}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {activeChapter?.description}
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MODES.map((m) => {
              const Icon = m.icon;
              let available = chapterQuestions.length;
              if (m.id === 'wrong') available = wrongQuestions.length;
              if (m.id === 'bookmarked') available = bookmarkedQuestions.length;
              const disabled = available === 0;

              return (
                <button
                  key={m.id}
                  disabled={disabled}
                  onClick={() => startStudy(m.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3.5 ${
                    disabled
                      ? 'border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed bg-slate-50 dark:bg-slate-900/50'
                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 cursor-pointer'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">
                        {m.label}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {available} câu
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {m.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Summary View after finishing study session
  if (session.finished) {
    const answeredEntries = Object.entries(session.answers);
    const total = session.items.length;
    const answered = answeredEntries.length;
    const correct = session.items.filter(
      (q) => session.answers[q.id] === q.correctIndex
    ).length;
    const wrong = answered - correct;
    const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Hoàn thành lượt ôn tập!
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Chương {session.chapterId} • Đã trả lời {answered}/{total} câu hỏi
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {correct}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">Câu đúng</div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <div className="text-2xl font-bold text-rose-700 dark:text-rose-300">{wrong}</div>
              <div className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">Câu sai</div>
            </div>
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
              <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{acc}%</div>
              <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">Chính xác</div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => startStudy(session.mode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Ôn lại lượt mới
            </button>
            <button
              onClick={() => setSession(null)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
            >
              Chọn chế độ khác
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Study Question View
  const currentQ = session.items[session.currentIndex];
  const selectedOption = session.answers[currentQ.id];
  const hasAnswered = selectedOption !== undefined;
  const total = session.items.length;
  const answeredCount = Object.keys(session.answers).length;
  const pct = Math.round(((session.currentIndex + 1) / total) * 100);
  const chName = chapters.find((c) => c.id === currentQ.chapterId)?.shortName;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setSession(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại chọn chế độ
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Đã trả lời: <strong>{answeredCount}/{total}</strong>
          </span>
          <button
            onClick={handleFinish}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium cursor-pointer"
          >
            Kết thúc lượt ôn
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Question Card */}
      <QuestionCard
        question={currentQ}
        questionNumberLabel={`Câu ${session.currentIndex + 1} / ${total}`}
        chapterName={chName}
        selectedIndex={selectedOption}
        onSelect={handleSelectOption}
        showResult={hasAnswered}
        isBookmarked={Boolean(progressMap[currentQ.id]?.bookmarked)}
        onToggleBookmark={() => onToggleBookmark(currentQ)}
      />

      {/* Navigation controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          disabled={session.currentIndex === 0}
          onClick={() =>
            setSession((prev) => ({ ...prev, currentIndex: prev.currentIndex - 1 }))
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Câu trước
        </button>

        {session.currentIndex < total - 1 ? (
          <button
            onClick={() =>
              setSession((prev) => ({ ...prev, currentIndex: prev.currentIndex + 1 }))
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
          >
            Câu tiếp theo
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleFinish}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
          >
            Hoàn thành & Tổng kết
          </button>
        )}
      </div>

      {/* Compact question number strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
          Chuyển nhanh câu hỏi
        </div>
        <div className="flex flex-wrap gap-1.5">
          {session.items.map((item, idx) => {
            const ans = session.answers[item.id];
            const isCurrent = idx === session.currentIndex;
            let cls =
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
            if (ans !== undefined) {
              cls =
                ans === item.correctIndex
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300';
            }
            if (isCurrent) {
              cls += ' ring-2 ring-indigo-600';
            }
            return (
              <button
                key={item.id}
                onClick={() => setSession((prev) => ({ ...prev, currentIndex: idx }))}
                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
