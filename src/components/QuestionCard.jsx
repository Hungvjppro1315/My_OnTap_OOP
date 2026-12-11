import React from 'react';
import { Bookmark, CheckCircle2, Flag, XCircle } from 'lucide-react';
import { splitQuestionAndCode } from '../utils/questionFormat';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuestionCard({
  question,
  questionNumberLabel,
  selectedIndex,
  onSelect,
  showResult = false,
  isBookmarked = false,
  onToggleBookmark,
  isFlagged = false,
  onToggleFlag,
  chapterName,
}) {
  const { prompt, code } = splitQuestionAndCode(question.question);
  const hasAnswered = selectedIndex !== undefined && selectedIndex !== null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-7 transition-all">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            {questionNumberLabel}
          </span>
          {chapterName && (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {chapterName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu'}
            </button>
          )}
          {onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isFlagged
                  ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
              {isFlagged ? 'Cần xem lại' : 'Xem lại'}
            </button>
          )}
        </div>
      </div>

      {/* Prompt */}
      <h2 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
        {prompt}
      </h2>

      {/* Code block */}
      {code && (
        <pre className="mt-4 p-4 rounded-xl bg-slate-900 text-slate-100 dark:bg-slate-950 dark:border dark:border-slate-800 text-xs sm:text-sm font-mono overflow-x-auto code-scroll leading-relaxed">
          <code>{code}</code>
        </pre>
      )}

      {/* Options */}
      <div className="mt-5 space-y-2.5">
        {question.options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = question.correctIndex === idx;

          let style =
            'border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-slate-50 dark:hover:bg-slate-800/60';
          let badgeStyle =
            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

          if (showResult) {
            if (isCorrect) {
              style =
                'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-600';
              badgeStyle = 'bg-emerald-600 text-white';
            } else if (isSelected && !isCorrect) {
              style =
                'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 dark:border-rose-600';
              badgeStyle = 'bg-rose-600 text-white';
            } else {
              style = 'border-slate-200 dark:border-slate-800 opacity-65';
            }
          } else if (isSelected) {
            style =
              'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500 ring-1 ring-indigo-600/20';
            badgeStyle = 'bg-indigo-600 text-white';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={showResult && hasAnswered}
              onClick={() => onSelect && onSelect(idx)}
              className={`w-full text-left flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border transition-all ${
                showResult && hasAnswered ? 'cursor-default' : 'cursor-pointer'
              } ${style}`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-colors ${badgeStyle}`}
              >
                {LETTERS[idx] || idx + 1}
              </span>
              <span className="flex-1 text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                {opt}
              </span>
              {showResult && isCorrect && (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              {showResult && isSelected && !isCorrect && (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation */}
      {showResult && (
        <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
            Giải thích & Đáp án
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {question.explanation ||
              `Đáp án đúng là ${LETTERS[question.correctIndex]}. ${question.options[question.correctIndex]}`}
          </p>
        </div>
      )}
    </div>
  );
}
