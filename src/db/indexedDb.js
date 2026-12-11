import defaultQuestions from '../data/defaultQuestions.json';

const DB_NAME = 'oop_quiz_personal_db';
const DB_VERSION = 1;

const STORES = {
  QUESTIONS: 'questions',
  PROGRESS: 'progress',
  STUDY_SESSIONS: 'studySessions',
  EXAM_HISTORY: 'examHistory',
  ACTIVE_EXAM: 'activeExam',
  SETTINGS: 'settings',
};

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORES.QUESTIONS)) {
        const qStore = db.createObjectStore(STORES.QUESTIONS, { keyPath: 'id' });
        qStore.createIndex('chapterId', 'chapterId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.PROGRESS)) {
        const pStore = db.createObjectStore(STORES.PROGRESS, { keyPath: 'questionId' });
        pStore.createIndex('chapterId', 'chapterId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.STUDY_SESSIONS)) {
        db.createObjectStore(STORES.STUDY_SESSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.EXAM_HISTORY)) {
        db.createObjectStore(STORES.EXAM_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ACTIVE_EXAM)) {
        db.createObjectStore(STORES.ACTIVE_EXAM, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function getOne(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function putOne(storeName, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve(item);
    tx.onerror = () => reject(tx.error);
  });
}

async function putMany(storeName, items) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    items.forEach((item) => store.put(item));
    tx.oncomplete = () => resolve(items.length);
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteOne(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function clearStore(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function initDatabase() {
  const existing = await getAll(STORES.QUESTIONS);
  if (existing.length === 0) {
    await putMany(STORES.QUESTIONS, defaultQuestions);
    return defaultQuestions;
  }
  return existing;
}

export async function resetQuestionsToDefault() {
  await clearStore(STORES.QUESTIONS);
  await putMany(STORES.QUESTIONS, defaultQuestions);
  return defaultQuestions;
}

export const dbApi = {
  // Questions
  getQuestions: () => getAll(STORES.QUESTIONS),
  saveQuestion: (q) => putOne(STORES.QUESTIONS, q),
  saveQuestionsBulk: (qs) => putMany(STORES.QUESTIONS, qs),
  deleteQuestion: (id) => deleteOne(STORES.QUESTIONS, id),
  replaceAllQuestions: async (qs) => {
    await clearStore(STORES.QUESTIONS);
    await putMany(STORES.QUESTIONS, qs);
  },

  // Progress
  getAllProgress: () => getAll(STORES.PROGRESS),
  saveProgress: (p) => putOne(STORES.PROGRESS, p),
  clearProgress: () => clearStore(STORES.PROGRESS),

  // Study sessions
  getStudySessions: () => getAll(STORES.STUDY_SESSIONS),
  saveStudySession: (s) => putOne(STORES.STUDY_SESSIONS, s),

  // Exam history
  getExamHistory: () => getAll(STORES.EXAM_HISTORY),
  saveExamHistory: (e) => putOne(STORES.EXAM_HISTORY, e),
  deleteExamHistory: (id) => deleteOne(STORES.EXAM_HISTORY, id),

  // Active exam
  getActiveExam: () => getOne(STORES.ACTIVE_EXAM, 'current'),
  saveActiveExam: (exam) => putOne(STORES.ACTIVE_EXAM, { ...exam, id: 'current' }),
  clearActiveExam: () => deleteOne(STORES.ACTIVE_EXAM, 'current'),

  // Settings
  getSettings: () => getOne(STORES.SETTINGS, 'user'),
  saveSettings: (settings) => putOne(STORES.SETTINGS, { ...settings, id: 'user' }),

  // Full Backup / Restore
  exportAllData: async () => {
    const [questions, progress, studySessions, examHistory, settings] = await Promise.all([
      getAll(STORES.QUESTIONS),
      getAll(STORES.PROGRESS),
      getAll(STORES.STUDY_SESSIONS),
      getAll(STORES.EXAM_HISTORY),
      getOne(STORES.SETTINGS, 'user'),
    ]);
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      questions,
      progress,
      studySessions,
      examHistory,
      settings,
    };
  },
  importAllData: async (data) => {
    if (!data || !Array.isArray(data.questions)) {
      throw new Error('File sao lưu không hợp lệ (thiếu danh sách câu hỏi).');
    }
    await clearStore(STORES.QUESTIONS);
    await putMany(STORES.QUESTIONS, data.questions);
    if (Array.isArray(data.progress)) {
      await clearStore(STORES.PROGRESS);
      await putMany(STORES.PROGRESS, data.progress);
    }
    if (Array.isArray(data.studySessions)) {
      await clearStore(STORES.STUDY_SESSIONS);
      await putMany(STORES.STUDY_SESSIONS, data.studySessions);
    }
    if (Array.isArray(data.examHistory)) {
      await clearStore(STORES.EXAM_HISTORY);
      await putMany(STORES.EXAM_HISTORY, data.examHistory);
    }
    if (data.settings) {
      await putOne(STORES.SETTINGS, { ...data.settings, id: 'user' });
    }
  },
};
