import { DifficultyLevel, Question } from '../types';

const STORAGE_KEY = 'toan_lop3_recent_questions_v1';
const MAX_RECENT_SESSIONS = 2;
const MAX_SCOPES = 60;

interface RecentSessionEntry {
  timestamp: number;
  questions: string[]; // original question texts (trimmed)
}

type RecentStore = Record<string, RecentSessionEntry[]>;

export function normalizeQuestionKey(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?()[\]{}"'“”]/g, '')
    .trim();
}

export function buildQuestionScopeKey(
  topic: string,
  difficulty: DifficultyLevel,
  selectedChapterIds?: string[]
): string {
  if (selectedChapterIds && selectedChapterIds.length > 0) {
    const sorted = [...selectedChapterIds].sort().join(',');
    return `chapters::${difficulty}::${sorted}`;
  }
  return `topic::${difficulty}::${normalizeQuestionKey(topic)}`;
}

function readStore(): RecentStore {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as RecentStore;
    }
    return {};
  } catch {
    return {};
  }
}

function writeStore(store: RecentStore): void {
  try {
    if (typeof localStorage === 'undefined') return;
    // Prune least recently updated scopes to keep storage light
    const entries = Object.entries(store);
    if (entries.length > MAX_SCOPES) {
      entries.sort((a, b) => {
        const aTime = a[1]?.[0]?.timestamp || 0;
        const bTime = b[1]?.[0]?.timestamp || 0;
        return bTime - aTime;
      });
      const trimmed: RecentStore = {};
      for (const [k, v] of entries.slice(0, MAX_SCOPES)) {
        trimmed[k] = v;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota issues safely
  }
}

/**
 * Lấy danh sách câu hỏi đã xuất hiện trong 2 lần chơi gần nhất của cùng bài/chủ đề
 * (kèm 2 lần chơi gần nhất toàn hệ thống để tránh trùng giữa chế độ Luyện tập và Phiêu lưu).
 */
export function getRecentExcludedQuestions(scopeKey: string): {
  rawList: string[];
  normalizedSet: Set<string>;
} {
  const store = readStore();
  const scopeEntries = store[scopeKey] || [];
  const globalEntries = store['__global__'] || [];

  const rawList: string[] = [];
  const normalizedSet = new Set<string>();

  for (const entry of [...scopeEntries.slice(0, MAX_RECENT_SESSIONS), ...globalEntries.slice(0, MAX_RECENT_SESSIONS)]) {
    if (!entry || !Array.isArray(entry.questions)) continue;
    for (const q of entry.questions) {
      const norm = normalizeQuestionKey(q);
      if (norm && !normalizedSet.has(norm)) {
        normalizedSet.add(norm);
        rawList.push(q);
      }
    }
  }

  return { rawList, normalizedSet };
}

/**
 * Ghi nhận danh sách câu hỏi của lượt chơi mới và chỉ giữ lại 2 lượt gần nhất.
 */
export function recordRecentSessionQuestions(scopeKey: string, questions: Question[]): void {
  const texts = questions
    .map((q) => (q?.question || '').trim())
    .filter(Boolean);
  if (texts.length === 0) return;

  const store = readStore();
  const newEntry: RecentSessionEntry = {
    timestamp: Date.now(),
    questions: texts,
  };

  store[scopeKey] = [newEntry, ...(store[scopeKey] || [])].slice(0, MAX_RECENT_SESSIONS);
  store['__global__'] = [newEntry, ...(store['__global__'] || [])].slice(0, MAX_RECENT_SESSIONS);
  writeStore(store);
}
