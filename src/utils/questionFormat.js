/**
 * Splits a question string into natural-language prompt and optional code snippet.
 * Handles multi-line C++, C#, and Java snippets cleanly.
 */
export function splitQuestionAndCode(rawText) {
  if (!rawText) return { prompt: '', code: '' };
  const lines = rawText.split('\n');
  const codeStartPattern =
    /^(\s*(?:\d+[\.:]?\s+)?(?:class\s|public\s|private\s|protected\s|interface\s|abstract\s|final\s|template\s*<|#include|const\s|int\s|void\s|static\s|using\s))/;

  let splitIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (codeStartPattern.test(lines[i])) {
      splitIdx = i;
      break;
    }
  }

  if (splitIdx === -1) {
    return { prompt: rawText.trim(), code: '' };
  }

  const prompt = lines.slice(0, splitIdx).join('\n').trim();
  const code = lines.slice(splitIdx).join('\n').trim();
  return {
    prompt: prompt || 'Đọc đoạn mã sau và chọn đáp án đúng:',
    code,
  };
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
