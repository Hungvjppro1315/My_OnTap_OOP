import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { splitQuestionAndCode } from '../utils/questionFormat';

const LETTERS = ['A', 'B', 'C', 'D'];

const EMPTY_FORM = {
  id: '',
  chapterId: 1,
  number: 1,
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctIndex: 0,
  explanation: '',
};

export default function QuestionBankPage({
  chapters,
  questions,
  onSaveQuestion,
  onDeleteQuestion,
  onImportQuestionsBulk,
  onResetDefault,
  onExportBackup,
  onImportBackup,
}) {
  const [search, setSearch] = useState('');
  const [filterChapter, setFilterChapter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState('');

  const excelInputRef = useRef(null);
  const backupInputRef = useRef(null);

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions
      .filter((q) => {
        if (filterChapter !== 'all' && q.chapterId !== Number(filterChapter)) return false;
        if (!qLower) return true;
        return (
          q.question.toLowerCase().includes(qLower) ||
          q.options.some((o) => o.toLowerCase().includes(qLower))
        );
      })
      .sort((a, b) => a.chapterId - b.chapterId || (a.number || 0) - (b.number || 0));
  }, [questions, filterChapter, search]);

  const openAddModal = () => {
    const chId = filterChapter === 'all' ? 1 : Number(filterChapter);
    const nextNum =
      questions.filter((q) => q.chapterId === chId).reduce((m, q) => Math.max(m, q.number || 0), 0) +
      1;
    setForm({
      ...EMPTY_FORM,
      id: `custom-${Date.now()}`,
      chapterId: chId,
      number: nextNum,
    });
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setForm({
      id: q.id,
      chapterId: q.chapterId,
      number: q.number || 1,
      question: q.question,
      optionA: q.options[0] || '',
      optionB: q.options[1] || '',
      optionC: q.options[2] || '',
      optionD: q.options[3] || '',
      correctIndex: q.correctIndex || 0,
      explanation: q.explanation || '',
    });
    setModalOpen(true);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    if (!form.question.trim() || !form.optionA.trim() || !form.optionB.trim()) return;
    const options = [form.optionA.trim(), form.optionB.trim(), form.optionC.trim(), form.optionD.trim()];
    const correctIdx = Number(form.correctIndex);
    onSaveQuestion({
      id: form.id,
      chapterId: Number(form.chapterId),
      number: Number(form.number),
      question: form.question.trim(),
      options,
      correctIndex: correctIdx,
      explanation:
        form.explanation.trim() ||
        `Đáp án đúng là ${LETTERS[correctIdx]}. ${options[correctIdx]}`,
    });
    setModalOpen(false);
    setStatusMsg('Đã lưu câu hỏi thành công!');
  };

  const handleExportExcel = () => {
    const rows = filteredQuestions.map((q) => ({
      ID: q.id,
      Chuong: q.chapterId,
      SoThuTu: q.number || 0,
      CauHoi: q.question,
      DapAnA: q.options[0] || '',
      DapAnB: q.options[1] || '',
      DapAnC: q.options[2] || '',
      DapAnD: q.options[3] || '',
      DapAnDung: LETTERS[q.correctIndex] || 'A',
      GiaiThich: q.explanation || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CauHoiOOP');
    XLSX.writeFile(wb, `ngan-hang-cau-hoi-oop-${new Date().toISOString().slice(0, 10)}.xlsx`);
    setStatusMsg(`Đã xuất ${rows.length} câu hỏi ra file Excel.`);
  };

  const handleImportExcelOrCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);

      const imported = rows
        .map((r, idx) => {
          const ch = Number(r.Chuong || r.chapterId || r.Chapter || 1);
          const question = String(r.CauHoi || r.question || r.Question || '').trim();
          const optA = String(r.DapAnA || r.optionA || r.A || '').trim();
          const optB = String(r.DapAnB || r.optionB || r.B || '').trim();
          const optC = String(r.DapAnC || r.optionC || r.C || '').trim();
          const optD = String(r.DapAnD || r.optionD || r.D || '').trim();
          const ansRaw = String(r.DapAnDung || r.correct || r.Answer || 'A')
            .trim()
            .toUpperCase();
          const correctIndex = Math.max(0, LETTERS.indexOf(ansRaw[0] || 'A'));
          const explanation = String(r.GiaiThich || r.explanation || '').trim();
          const options = [optA, optB, optC, optD];
          if (!question || !optA) return null;
          return {
            id: String(r.ID || r.id || `imp-${Date.now()}-${idx}`),
            chapterId: ch >= 1 && ch <= 6 ? ch : 1,
            number: Number(r.SoThuTu || r.number || idx + 1),
            question,
            options,
            correctIndex,
            explanation:
              explanation || `Đáp án đúng là ${LETTERS[correctIndex]}. ${options[correctIndex]}`,
          };
        })
        .filter(Boolean);

      if (imported.length === 0) {
        setStatusMsg('Không tìm thấy dữ liệu hợp lệ trong file Excel/CSV.');
        return;
      }
      await onImportQuestionsBulk(imported);
      setStatusMsg(`Đã nhập thành công ${imported.length} câu hỏi từ file ${file.name}.`);
    } catch (err) {
      setStatusMsg(`Lỗi đọc file: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      await onImportBackup(json);
      setStatusMsg('Đã khôi phục toàn bộ dữ liệu từ file sao lưu JSON!');
    } catch (err) {
      setStatusMsg(`Lỗi khôi phục: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Quản lý ngân hàng câu hỏi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tổng cộng <strong>{questions.length}</strong> câu hỏi. Hỗ trợ thêm, sửa, xóa, nhập/xuất Excel & sao lưu JSON.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm câu hỏi mới
        </button>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Import / Export / Backup Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap gap-2.5">
        <input
          ref={excelInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleImportExcelOrCsv}
        />
        <input
          ref={backupInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleRestoreBackup}
        />

        <button
          onClick={() => excelInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium cursor-pointer"
        >
          <Upload className="w-4 h-4 text-indigo-500" />
          Import Excel / CSV
        </button>

        <button
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Xuất Excel (.xlsx)
        </button>

        <button
          onClick={onExportBackup}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium cursor-pointer"
        >
          <Download className="w-4 h-4 text-amber-500" />
          Sao lưu JSON
        </button>

        <button
          onClick={() => backupInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium cursor-pointer"
        >
          <Upload className="w-4 h-4 text-amber-500" />
          Khôi phục JSON
        </button>

        <button
          onClick={() => {
            if (window.confirm('Khôi phục lại 360 câu hỏi mặc định ban đầu?')) {
              onResetDefault();
              setStatusMsg('Đã khôi phục ngân hàng 360 câu hỏi mặc định.');
            }
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-medium cursor-pointer ml-auto"
        >
          <RotateCcw className="w-4 h-4" />
          Khôi phục mặc định
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm nội dung câu hỏi, đoạn mã hoặc đáp án..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={filterChapter}
          onChange={(e) => setFilterChapter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium focus:outline-none focus:border-indigo-500"
        >
          <option value="all">Tất cả 6 chương ({questions.length})</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name} ({questions.filter((q) => q.chapterId === ch.id).length})
            </option>
          ))}
        </select>
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {filteredQuestions.slice(0, 100).map((q) => {
          const { prompt } = splitQuestionAndCode(q.question);
          const ch = chapters.find((c) => c.id === q.chapterId);
          return (
            <div
              key={q.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                    {ch?.shortName} • Câu {q.number}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Đáp án: {LETTERS[q.correctIndex]}
                  </span>
                </div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                  {prompt}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {q.options.map((opt, idx) => (
                    <span key={idx} className="mr-3">
                      <strong>{LETTERS[idx]}.</strong> {opt}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEditModal(q)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Chỉnh sửa"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (window.confirm('Xóa câu hỏi này khỏi ngân hàng?')) {
                      onDeleteQuestion(q.id);
                    }
                  }}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                  title="Xóa"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredQuestions.length > 100 && (
          <div className="text-center py-4 text-xs text-slate-500 dark:text-slate-400">
            Đang hiển thị 100 / {filteredQuestions.length} câu hỏi khớp bộ lọc. Hãy dùng ô tìm kiếm hoặc lọc theo chương để thu hẹp danh sách.
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitForm}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {questions.some((q) => q.id === form.id) ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Chương</label>
                <select
                  value={form.chapterId}
                  onChange={(e) => setForm({ ...form, chapterId: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm"
                >
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Đáp án đúng</label>
                <select
                  value={form.correctIndex}
                  onChange={(e) => setForm({ ...form, correctIndex: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm"
                >
                  {LETTERS.map((l, idx) => (
                    <option key={l} value={idx}>
                      Phương án {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Nội dung câu hỏi (có thể kèm đoạn mã)
              </label>
              <textarea
                required
                rows={4}
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono"
                placeholder="Nhập câu hỏi và đoạn code nếu có..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {['A', 'B', 'C', 'D'].map((l, idx) => {
                const key = `option${l}`;
                return (
                  <div key={l}>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Phương án {l}
                    </label>
                    <input
                      required={idx < 2}
                      type="text"
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm"
                    />
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Giải thích</label>
              <textarea
                rows={2}
                value={form.explanation}
                onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm"
                placeholder="Giải thích lý do đáp án đúng (tùy chọn)..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Lưu câu hỏi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
