import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import QuestionCard from '../components/QuestionCard';
import { formatDuration, shuffleArray } from '../utils/questionFormat';

const PRESET_COUNTS = [10, 20, 30, 40, 60];

export default function MockExamPage({
  chapters,
  questions,
  activeExam,
  reviewExam,
  onClearReviewExam,
  onSaveActiveExam,
  onCompleteExam,
}) {
  const [selectedChapters, setSelectedChapters] = useState([1, 2, 3]);
  const [perChapterCount, setPerChapterCount] = useState(20);
  const [customCount, setCustomCount] = useState('25');
  const [useCustom, setUseCustom] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const requestedCount = useCustom ? Math.max(1, parseInt(customCount || '1', 10)) : perChapterCount;

  // Chapter availability analysis
  const chapterBreakdownPlan = useMemo(() => {
    return selectedChapters
      .slice()
      .sort((a, b) => a - b)
      .map((chId) => {
        const ch = chapters.find((c) => c.id === chId);
        const available = questions.filter((q) => q.chapterId === chId).length;
        const willTake = Math.min(requestedCount, available);
        return {
          chapterId: chId,
          name: ch?.shortName || `Chương ${chId}`,
          available,
          willTake,
          shortfall: available < requestedCount,
        };
      });
  }, [selectedChapters, chapters, questions, requestedCount]);

  const totalExamQuestions = chapterBreakdownPlan.reduce((sum, item) => sum + item.willTake, 0);
  const defaultMinutes = Math.max(5, totalExamQuestions); // ~1 min per question
  const examMinutes = customMinutes ? Math.max(1, parseInt(customMinutes, 10)) : defaultMinutes;

  const toggleChapter = (id) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Countdown timer for active exam
  useEffect(() => {
    if (!activeExam) return;
    const timer = setInterval(() => {
      const nextRemaining = activeExam.remainingSeconds - 1;
      if (nextRemaining <= 0) {
        clearInterval(timer);
        finalizeExam(activeExam, 0);
      } else {
        onSaveActiveExam({
          ...activeExam,
          remainingSeconds: nextRemaining,
        });
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam?.id, activeExam?.remainingSeconds]);

  const startMockExam = () => {
    if (totalExamQuestions === 0) return;

    // Take N random unique questions from each selected chapter, then shuffle all
    let picked = [];
    for (const item of chapterBreakdownPlan) {
      const pool = questions.filter((q) => q.chapterId === item.chapterId);
      const sampled = shuffleArray(pool).slice(0, item.willTake);
      picked.push(...sampled);
    }
    picked = shuffleArray(picked);

    // Shuffle options for each question & update correctIndex
    const preparedQuestions = picked.map((q) => {
      const indexedOpts = q.options.map((text, idx) => ({
        text,
        isCorrect: idx === q.correctIndex,
      }));
      const shuffledOpts = shuffleArray(indexedOpts);
      const newCorrectIdx = shuffledOpts.findIndex((o) => o.isCorrect);
      return {
        ...q,
        options: shuffledOpts.map((o) => o.text),
        correctIndex: newCorrectIdx,
      };
    });

    const durationSeconds = examMinutes * 60;
    const newExam = {
      id: `exam-${Date.now()}`,
      title: `Thi thử ${chapterBreakdownPlan.map((c) => c.name).join(', ')}`,
      chapterIds: selectedChapters,
      perChapterCount: requestedCount,
      questions: preparedQuestions,
      currentIndex: 0,
      userAnswers: {},
      flaggedIds: [],
      durationSeconds,
      remainingSeconds: durationSeconds,
      createdAt: new Date().toISOString(),
    };
    onSaveActiveExam(newExam);
  };

  const finalizeExam = (examObj, remainingSec) => {
    const total = examObj.questions.length;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    const chapterStats = {};
    examObj.questions.forEach((q) => {
      if (!chapterStats[q.chapterId]) {
        chapterStats[q.chapterId] = { chapterId: q.chapterId, total: 0, correct: 0, wrong: 0, unanswered: 0 };
      }
      chapterStats[q.chapterId].total += 1;

      const userAns = examObj.userAnswers[q.id];
      if (userAns === undefined || userAns === null) {
        unansweredCount += 1;
        chapterStats[q.chapterId].unanswered += 1;
      } else if (userAns === q.correctIndex) {
        correctCount += 1;
        chapterStats[q.chapterId].correct += 1;
      } else {
        wrongCount += 1;
        chapterStats[q.chapterId].wrong += 1;
      }
    });

    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const score = total > 0 ? Number(((correctCount / total) * 10).toFixed(2)) : 0;
    const timeSpentSeconds = Math.max(1, examObj.durationSeconds - remainingSec);

    const completedRecord = {
      id: examObj.id,
      title: examObj.title,
      chapterIds: examObj.chapterIds,
      perChapterCount: examObj.perChapterCount,
      totalQuestions: total,
      correctCount,
      wrongCount,
      unansweredCount,
      score,
      accuracy,
      durationSeconds: examObj.durationSeconds,
      timeSpentSeconds,
      chapterBreakdown: Object.values(chapterStats).sort((a, b) => a.chapterId - b.chapterId),
      questionsSnapshot: examObj.questions,
      userAnswers: examObj.userAnswers,
      flaggedIds: examObj.flaggedIds || [],
      createdAt: examObj.createdAt,
      completedAt: new Date().toISOString(),
    };

    setShowSubmitModal(false);
    onCompleteExam(completedRecord);
  };

  // 1. Exam Result & Review View
  if (reviewExam) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onClearReviewExam}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại tạo đề thi mới
          </button>
        </div>

        {/* Summary Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                Kết quả bài thi thử
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-2">
                {reviewExam.title}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Thời gian hoàn thành: {formatDuration(reviewExam.timeSpentSeconds)} /{' '}
                {formatDuration(reviewExam.durationSeconds)}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-center px-6 py-4 rounded-2xl bg-indigo-600 text-white">
                <div className="text-3xl font-bold">{reviewExam.score}</div>
                <div className="text-xs text-indigo-100 mt-0.5">Điểm (thang 10)</div>
              </div>
              <div className="text-center px-6 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <div className="text-3xl font-bold text-slate-900 dark:text-white">
                  {reviewExam.accuracy}%
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Chính xác</div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="text-xs text-slate-500 dark:text-slate-400">Tổng số câu</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {reviewExam.totalQuestions}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-xs text-emerald-600 dark:text-emerald-400">Số câu đúng</div>
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {reviewExam.correctCount}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <div className="text-xs text-rose-600 dark:text-rose-400">Số câu sai</div>
              <div className="text-xl font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                {reviewExam.wrongCount}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="text-xs text-amber-600 dark:text-amber-400">Chưa trả lời</div>
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                {reviewExam.unansweredCount}
              </div>
            </div>
          </div>

          {/* Per-chapter Breakdown */}
          {reviewExam.chapterBreakdown && reviewExam.chapterBreakdown.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                Thống kê chi tiết theo từng chương
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-4">Chương</th>
                      <th className="py-2 px-3">Số câu</th>
                      <th className="py-2 px-3 text-emerald-600">Đúng</th>
                      <th className="py-2 px-3 text-rose-600">Sai</th>
                      <th className="py-2 px-3 text-amber-600">Bỏ trống</th>
                      <th className="py-2 pl-3">Tỷ lệ đúng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reviewExam.chapterBreakdown.map((cb) => {
                      const ch = chapters.find((c) => c.id === cb.chapterId);
                      const pct = cb.total > 0 ? Math.round((cb.correct / cb.total) * 100) : 0;
                      return (
                        <tr key={cb.chapterId}>
                          <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                            {ch?.name || `Chương ${cb.chapterId}`}
                          </td>
                          <td className="py-2.5 px-3">{cb.total}</td>
                          <td className="py-2.5 px-3 text-emerald-600 font-semibold">{cb.correct}</td>
                          <td className="py-2.5 px-3 text-rose-600 font-semibold">{cb.wrong}</td>
                          <td className="py-2.5 px-3 text-amber-600">{cb.unanswered}</td>
                          <td className="py-2.5 pl-3 font-semibold">{pct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Full Question-by-Question Review */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Xem lại chi tiết bài làm ({reviewExam.questionsSnapshot.length} câu)
          </h2>
          {reviewExam.questionsSnapshot.map((q, idx) => {
            const chName = chapters.find((c) => c.id === q.chapterId)?.shortName;
            return (
              <QuestionCard
                key={q.id}
                question={q}
                questionNumberLabel={`Câu ${idx + 1}`}
                chapterName={chName}
                selectedIndex={reviewExam.userAnswers[q.id]}
                showResult={true}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 2. Active Exam Runner View
  if (activeExam) {
    const total = activeExam.questions.length;
    const currentQ = activeExam.questions[activeExam.currentIndex];
    const answeredCount = Object.keys(activeExam.userAnswers || {}).length;
    const unansweredCount = total - answeredCount;
    const isFlagged = (activeExam.flaggedIds || []).includes(currentQ.id);
    const pct = Math.round((answeredCount / total) * 100);
    const chName = chapters.find((c) => c.id === currentQ.chapterId)?.shortName;

    const handleSelect = (optIdx) => {
      onSaveActiveExam({
        ...activeExam,
        userAnswers: {
          ...activeExam.userAnswers,
          [currentQ.id]: optIdx,
        },
      });
    };

    const handleToggleFlag = () => {
      const exists = (activeExam.flaggedIds || []).includes(currentQ.id);
      const nextFlags = exists
        ? activeExam.flaggedIds.filter((id) => id !== currentQ.id)
        : [...(activeExam.flaggedIds || []), currentQ.id];
      onSaveActiveExam({
        ...activeExam,
        flaggedIds: nextFlags,
      });
    };

    const goToIndex = (idx) => {
      onSaveActiveExam({ ...activeExam, currentIndex: idx });
    };

    const isLowTime = activeExam.remainingSeconds <= 120;

    return (
      <div className="space-y-5">
        {/* Exam Top Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Đang làm bài thi thử</div>
            <div className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
              {activeExam.title}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono text-sm font-bold ${
                isLowTime
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 animate-pulse'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatDuration(activeExam.remainingSeconds)}
            </div>

            <button
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Nộp bài
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Tiến độ làm bài: <strong>{answeredCount}/{total}</strong> câu ({pct}%)
            </span>
            <span>Đánh dấu xem lại: {(activeExam.flaggedIds || []).length}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {/* Main 2-column layout: Question + Navigator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4">
            <QuestionCard
              question={currentQ}
              questionNumberLabel={`Câu ${activeExam.currentIndex + 1} / ${total}`}
              chapterName={chName}
              selectedIndex={activeExam.userAnswers[currentQ.id]}
              onSelect={handleSelect}
              showResult={false}
              isFlagged={isFlagged}
              onToggleFlag={handleToggleFlag}
            />

            <div className="flex items-center justify-between gap-3">
              <button
                disabled={activeExam.currentIndex === 0}
                onClick={() => goToIndex(activeExam.currentIndex - 1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-4 h-4" />
                Câu trước
              </button>

              <button
                disabled={activeExam.currentIndex === total - 1}
                onClick={() => goToIndex(activeExam.currentIndex + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Câu tiếp theo
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sticky top-20">
            <div className="text-sm font-bold text-slate-900 dark:text-white mb-3">
              Danh sách câu hỏi
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 mb-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-indigo-600 inline-block" /> Đã trả lời
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 inline-block" /> Chưa trả lời
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Xem lại
              </span>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5 max-h-[380px] overflow-y-auto code-scroll p-0.5">
              {activeExam.questions.map((q, idx) => {
                const answered = activeExam.userAnswers[q.id] !== undefined;
                const flagged = (activeExam.flaggedIds || []).includes(q.id);
                const isCurrent = idx === activeExam.currentIndex;

                let cls =
                  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                if (answered) {
                  cls = 'bg-indigo-600 text-white';
                }
                if (flagged) {
                  cls = answered
                    ? 'bg-amber-500 text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-400';
                }
                if (isCurrent) {
                  cls += ' ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => goToIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer relative ${cls}`}
                  >
                    {idx + 1}
                    {flagged && (
                      <Flag className="w-2.5 h-2.5 absolute top-0.5 right-0.5 fill-current" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-xl">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    unansweredCount > 0
                      ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                      : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                  }`}
                >
                  {unansweredCount > 0 ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Xác nhận nộp bài thi?
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {unansweredCount > 0
                      ? `Bạn vẫn còn ${unansweredCount} câu hỏi chưa trả lời. Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`
                      : `Bạn đã trả lời đầy đủ ${total}/${total} câu hỏi. Sẵn sàng chấm điểm!`}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  Làm tiếp
                </button>
                <button
                  onClick={() => finalizeExam(activeExam, activeExam.remainingSeconds)}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Nộp bài ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Mock Exam Setup View
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Thi thử ngẫu nhiên
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Chọn tổ hợp chương và số câu hỏi lấy ngẫu nhiên từ mỗi chương. Hệ thống sẽ xáo trộn câu hỏi và thứ tự đáp án.
        </p>
      </div>

      {/* Step 1: Select Chapters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900 dark:text-white">
            1. Chọn các chương tham gia thi
          </h2>
          <div className="flex gap-2 text-xs font-medium">
            <button
              onClick={() => setSelectedChapters(chapters.map((c) => c.id))}
              className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Chọn tất cả
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              onClick={() => setSelectedChapters([])}
              className="text-slate-500 hover:underline cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {chapters.map((ch) => {
            const count = questions.filter((q) => q.chapterId === ch.id).length;
            const checked = selectedChapters.includes(ch.id);
            return (
              <label
                key={ch.id}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  checked
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 dark:border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleChapter(ch.id)}
                  className="mt-1 w-4 h-4 accent-indigo-600 rounded"
                />
                <div className="flex-1">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {ch.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Có sẵn {count} câu hỏi
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Step 2: Select Questions per Chapter */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <h2 className="font-bold text-slate-900 dark:text-white">
          2. Số câu hỏi lấy từ MỖI chương
        </h2>

        <div className="flex flex-wrap gap-2.5">
          {PRESET_COUNTS.map((cnt) => {
            const active = !useCustom && perChapterCount === cnt;
            return (
              <button
                key={cnt}
                onClick={() => {
                  setUseCustom(false);
                  setPerChapterCount(cnt);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cnt} câu
              </button>
            );
          })}

          <button
            onClick={() => setUseCustom(true)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              useCustom
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Tùy chỉnh
          </button>

          {useCustom && (
            <input
              type="number"
              min="1"
              max="200"
              value={customCount}
              onChange={(e) => setCustomCount(e.target.value)}
              className="w-24 px-3 py-2 rounded-xl border border-indigo-400 dark:bg-slate-800 text-sm font-semibold focus:outline-none"
              placeholder="Số câu"
            />
          )}
        </div>

        {/* Warnings if any chapter has fewer questions */}
        {chapterBreakdownPlan.some((c) => c.shortfall) && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200 space-y-1">
            <div className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Lưu ý số lượng câu hỏi không đủ ở một số chương:
            </div>
            <ul className="list-disc list-inside text-xs space-y-0.5 pl-1">
              {chapterBreakdownPlan
                .filter((c) => c.shortfall)
                .map((c) => (
                  <li key={c.chapterId}>
                    <strong>{c.name}</strong> chỉ có <strong>{c.available}</strong> câu (yêu cầu{' '}
                    {requestedCount}) → hệ thống sẽ lấy tối đa <strong>{c.willTake}</strong> câu.
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>

      {/* Step 3: Exam Summary & Start */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="text-sm text-slate-500 dark:text-slate-400">Thông tin đề thi dự kiến</div>
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {totalExamQuestions}
              </span>{' '}
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                câu hỏi trắc nghiệm
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <Clock className="w-4 h-4 text-slate-400" />
              Thời gian (phút):
              <input
                type="number"
                min="1"
                max="300"
                placeholder={String(defaultMinutes)}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                className="w-20 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-semibold text-center"
              />
            </div>
          </div>
        </div>

        <button
          disabled={totalExamQuestions === 0}
          onClick={startMockExam}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          Bắt đầu thi thử
        </button>
      </div>
    </div>
  );
}
