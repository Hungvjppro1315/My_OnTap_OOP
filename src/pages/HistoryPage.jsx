import React from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Eye,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { formatDateTime, formatDuration, splitQuestionAndCode } from '../utils/questionFormat';

export default function HistoryPage({
  chapters,
  questions,
  progressMap,
  examHistory,
  studySessions,
  onReviewExam,
  onDeleteExam,
}) {
  const sortedExams = [...examHistory].sort(
    (a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt)
  );
  const sortedStudies = [...studySessions].sort(
    (a, b) => new Date(b.finishedAt || b.startedAt) - new Date(a.finishedAt || a.startedAt)
  );

  const highestScore =
    sortedExams.length > 0 ? Math.max(...sortedExams.map((e) => Number(e.score) || 0)) : 0;
  const avgScore =
    sortedExams.length > 0
      ? (
          sortedExams.reduce((acc, e) => acc + (Number(e.score) || 0), 0) / sortedExams.length
        ).toFixed(2)
      : '0.00';

  // Frequently missed questions
  const frequentlyWrong = questions
    .map((q) => ({
      question: q,
      progress: progressMap[q.id],
    }))
    .filter((item) => item.progress && item.progress.wrongCount > 0)
    .sort((a, b) => b.progress.wrongCount - a.progress.wrongCount)
    .slice(0, 15);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Lịch sử & Tiến độ học tập
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Theo dõi điểm thi thử, tiến độ từng chương và các câu hỏi thường trả lời sai.
        </p>
      </div>

      {/* Exam Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tổng số lượt thi thử</span>
            <ClipboardCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {sortedExams.length}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Điểm cao nhất</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {highestScore}
            <span className="text-sm font-normal text-slate-400"> / 10</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Điểm trung bình</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {avgScore}
            <span className="text-sm font-normal text-slate-400"> / 10</span>
          </div>
        </div>
      </div>

      {/* Mock Exam History */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          Lịch sử thi thử
        </h2>

        {sortedExams.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
            Bạn chưa hoàn thành bài thi thử nào.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedExams.map((exam) => (
              <div
                key={exam.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">
                    {exam.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    <span>
                      Điểm: <strong className="text-indigo-600 dark:text-indigo-400">{exam.score}/10</strong>
                    </span>
                    <span>
                      Đúng: <strong>{exam.correctCount}/{exam.totalQuestions}</strong> ({exam.accuracy}%)
                    </span>
                    <span>Thời gian: {formatDuration(exam.timeSpentSeconds)}</span>
                    <span>{formatDateTime(exam.completedAt || exam.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onReviewExam(exam)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem lại
                  </button>
                  <button
                    onClick={() => onDeleteExam(exam.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    title="Xóa bài thi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Frequently Missed Questions */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-500" />
          Câu hỏi thường trả lời sai
        </h2>

        {frequentlyWrong.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
            Chưa ghi nhận câu hỏi nào trả lời sai.
          </div>
        ) : (
          <div className="space-y-3">
            {frequentlyWrong.map(({ question, progress }) => {
              const { prompt } = splitQuestionAndCode(question.question);
              const ch = chapters.find((c) => c.id === question.chapterId);
              return (
                <div
                  key={question.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {ch?.shortName} • Câu {question.number}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                      Sai {progress.wrongCount} lần / {progress.attempts} lượt
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 line-clamp-2">
                    {prompt}
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1.5 font-medium">
                    Đáp án đúng: {String.fromCharCode(65 + question.correctIndex)}.{' '}
                    {question.options[question.correctIndex]}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Study Sessions History */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          Lịch sử ôn tập theo chương
        </h2>

        {sortedStudies.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
            Chưa có lượt ôn tập nào được ghi lại.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedStudies.slice(0, 15).map((s) => {
              const ch = chapters.find((c) => c.id === s.chapterId);
              const ansCount = Object.keys(s.answers || {}).length;
              return (
                <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {ch?.name || `Chương ${s.chapterId}`}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Chế độ: {s.mode} • Đã trả lời {ansCount}/{s.questionIds?.length || 0} câu
                    </div>
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatDateTime(s.finishedAt || s.startedAt)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
