import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { formatDateTime } from '../utils/questionFormat';

export default function HomePage({
  chapters,
  questions,
  progressMap,
  examHistory,
  studySessions,
  activeExam,
  lastActivity,
  onStartChapterStudy,
  onNavigate,
  onResumeExam,
}) {
  // Aggregate overall stats
  const totalQuestions = questions.length;
  const progressList = Object.values(progressMap);
  const answeredCount = progressList.filter((p) => p.attempts > 0).length;
  const totalAttempts = progressList.reduce((acc, p) => acc + (p.attempts || 0), 0);
  const totalCorrect = progressList.reduce((acc, p) => acc + (p.correctCount || 0), 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  // Recent activity combining study sessions & exam history
  const recentActivities = [
    ...examHistory.map((e) => ({
      id: e.id,
      type: 'exam',
      title: e.title || `Thi thử (${e.totalQuestions} câu)`,
      subtitle: `${e.correctCount}/${e.totalQuestions} đúng • ${e.accuracy}%`,
      date: e.completedAt || e.createdAt,
    })),
    ...studySessions.map((s) => {
      const ch = chapters.find((c) => c.id === s.chapterId);
      const answered = Object.keys(s.answers || {}).length;
      return {
        id: s.id,
        type: 'study',
        title: `Ôn tập ${ch ? ch.shortName : `Chương ${s.chapterId}`}`,
        subtitle: `Đã làm ${answered}/${s.questionIds?.length || 0} câu`,
        date: s.finishedAt || s.startedAt,
      };
    }),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const continueChapterId = lastActivity?.chapterId || 1;

  return (
    <div className="space-y-8">
      {/* Resume Active Exam Banner */}
      {activeExam && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                Bạn có một bài thi thử đang làm dở
              </div>
              <div className="text-sm text-amber-700 dark:text-amber-300/90 mt-0.5">
                {activeExam.title} — Đã trả lời {Object.keys(activeExam.userAnswers || {}).length}/
                {activeExam.questions.length} câu
              </div>
            </div>
          </div>
          <button
            onClick={onResumeExam}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Tiếp tục làm bài
          </button>
        </div>
      )}

      {/* Hero Greeting + 2 Primary Actions */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Ngân hàng {totalQuestions} câu hỏi OOP • Lưu trữ cục bộ trên thiết bị
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Chào mừng bạn quay lại ôn tập!
          </h1>
          <p className="mt-2 text-indigo-100 text-sm sm:text-base leading-relaxed">
            Hệ thống ôn tập và thi thử trắc nghiệm Lập trình Hướng đối tượng gồm 6 chương (C++, C#, Java).
            Mở lên là học ngay, mọi tiến độ được lưu tự động.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => onStartChapterStudy(continueChapterId)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition-colors shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Tiếp tục ôn tập (Chương {continueChapterId})
            </button>
            <button
              onClick={() => onNavigate('exam')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500/40 hover:bg-indigo-500/60 border border-white/25 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              Tạo đề thi thử ngẫu nhiên
            </button>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Số câu đã làm</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {answeredCount}
            <span className="text-sm font-normal text-slate-400"> / {totalQuestions}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Tỷ lệ trả lời đúng</span>
            <Target className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {overallAccuracy}%
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Số lượt thi thử</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {examHistory.length}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Hoàn thành ngân hàng</span>
            <CheckCircle2 className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0}%
          </div>
        </div>
      </section>

      {/* 6 Chapters Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              6 Chương Kiến Thức
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Chọn một chương để ôn tập theo chủ đề hoặc kiểm tra tiến độ
            </p>
          </div>
          <button
            onClick={() => onNavigate('study')}
            className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Vào ôn tập <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {chapters.map((ch) => {
            const chQuestions = questions.filter((q) => q.chapterId === ch.id);
            const chTotal = chQuestions.length;
            const chProgress = chQuestions
              .map((q) => progressMap[q.id])
              .filter((p) => p && p.attempts > 0);
            const chDone = chProgress.length;
            const chAttempts = chProgress.reduce((s, p) => s + p.attempts, 0);
            const chCorrect = chProgress.reduce((s, p) => s + p.correctCount, 0);
            const chAcc = chAttempts > 0 ? Math.round((chCorrect / chAttempts) * 100) : 0;
            const pct = chTotal > 0 ? Math.round((chDone / chTotal) * 100) : 0;

            return (
              <div
                key={ch.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                      {chTotal} câu hỏi
                    </span>
                    {ch.formUrl && (
                      <a
                        href={ch.formUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1"
                        title="Mở Google Form gốc"
                      >
                        Form gốc <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {ch.name}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {ch.description}
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
                    <span>
                      Đã làm: <strong>{chDone}/{chTotal}</strong>
                    </span>
                    <span>
                      Đúng: <strong>{chAcc}%</strong>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <button
                    onClick={() => onStartChapterStudy(ch.id)}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-indigo-600 text-slate-800 hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-600 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    Ôn tập chương này
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Hoạt động gần đây
          </h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs sm:text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Xem tất cả
          </button>
        </div>

        {recentActivities.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
            Chưa có hoạt động nào. Hãy bắt đầu ôn tập một chương hoặc tạo bài thi thử đầu tiên!
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivities.map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      act.type === 'exam'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                        : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                    }`}
                  >
                    {act.type === 'exam' ? (
                      <ClipboardCheck className="w-4 h-4" />
                    ) : (
                      <BookOpen className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {act.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{act.subtitle}</div>
                  </div>
                </div>
                <div className="text-xs text-slate-400 shrink-0">{formatDateTime(act.date)}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
