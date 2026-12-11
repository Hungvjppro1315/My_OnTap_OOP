import React from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Database,
  History,
  Home,
  Moon,
  Sun,
  GraduationCap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'study', label: 'Ôn tập', icon: BookOpen },
  { id: 'exam', label: 'Thi thử', icon: ClipboardCheck },
  { id: 'history', label: 'Lịch sử', icon: History },
  { id: 'bank', label: 'Ngân hàng', icon: Database },
];

export default function Navbar({ activeTab, onNavigate, theme, onToggleTheme, hasActiveExam }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition-colors">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="hidden sm:block">
            <div className="font-bold text-slate-900 dark:text-white leading-tight text-sm sm:text-base">
              OOP Master
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Ôn tập & Thi thử Cá nhân
            </div>
          </div>
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
                {item.id === 'exam' && hasActiveExam && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Có bài thi đang làm" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          onClick={onToggleTheme}
          aria-label="Đổi giao diện Sáng/Tối"
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
