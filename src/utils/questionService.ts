import { DifficultyLevel, Question } from '../types';
import { TOC } from '../data/toc';
import {
  getFallbackQuestionsForTopic,
  getFallbackQuestionsForChapters,
} from './fallbackQuestions';
import {
  buildQuestionScopeKey,
  getRecentExcludedQuestions,
  normalizeQuestionKey,
  recordRecentSessionQuestions,
} from './recentQuestionsStorage';
import { GoogleGenAI, Type } from '@google/genai';

export interface GenerateResult {
  questions: Question[];
  notice?: string;
  source: 'ai' | 'smart_standard';
}

export class ApiError extends Error {
  code?: number | string;
  constructor(message: string, code?: number | string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

function buildPrompt(
  topic: string,
  count: number,
  difficulty: DifficultyLevel,
  selectedChapterIds?: string[],
  excludeQuestions?: string[]
): string {
  const excludeBlock =
    excludeQuestions && excludeQuestions.length > 0
      ? `\n\nDANH SÁCH CÂU HỎI ĐÃ DÙNG TRONG 2 LẦN CHƠI GẦN NHẤT (TUYỆT ĐỐI KHÔNG ĐƯỢC LẶP LẠI HOẶC CHỈ ĐỔI NHẸ CÁCH DIỄN ĐẠT):\n${excludeQuestions
          .slice(0, 30)
          .map((q) => `- ${q}`)
          .join('\n')}`
      : '';
  const difficultyGuide =
    difficulty === 'advanced'
      ? `CẤP ĐỘ: NÂNG CAO (Thử thách tư duy cho học sinh khá giỏi lớp 3)
- Ưu tiên bài toán có lời văn 2–3 bước tính, tìm thành phần chưa biết kết hợp phép tính, bài toán ngược (VD: biết chu vi tìm cạnh, biết số dư lớn nhất tìm số bị chia), biểu thức có dấu ngoặc hoặc quy luật dãy số.
- Số liệu hợp lý trong phạm vi chương trình Toán lớp 3 HK1, có phương án nhiễu thông minh.`
      : `CẤP ĐỘ: CƠ BẢN (Bám sát SGK Toán 3 Tập 1)
- Câu hỏi rõ ràng, ngắn gọn, dễ hiểu, giúp học sinh nắm chắc kiến thức nền tảng của bài học.
- Kết hợp câu hỏi tính nhẩm nhanh và bài toán lời văn 1 bước đơn giản gắn với thực tế.`;

  if (selectedChapterIds && selectedChapterIds.length > 0) {
    const selectedTitles = TOC.filter((c) => selectedChapterIds.includes(c.id))
      .map((c) => `- ${c.title}`)
      .join('\n');

    return `Bạn là một giáo viên Toán lớp 3 nhiệt huyết. Nhiệm vụ của bạn là tạo ra chính xác ${count} câu hỏi trắc nghiệm ÔN TẬP TỔNG HỢP bám sát Sách giáo khoa Toán 3 (Bộ sách Kết nối tri thức với cuộc sống - Tập 1).

DANH SÁCH CÁC CHỦ ĐỀ ĐƯỢC CHỌN (BẮT BUỘC PHÂN BỔ ĐỀU CÂU HỎI QUA TẤT CẢ CÁC CHỦ ĐỀ NÀY, KHÔNG RA CÂU HỎI NGOÀI DANH SÁCH):
${selectedTitles}

${difficultyGuide}

YÊU CẦU ĐỊNH DẠNG JSON NGHIÊM NGẶT. Trả về mảng gồm chính xác ${count} object, mỗi object gồm:
- id: số thứ tự (1-${count})
- stageName: Tên màn chơi kèm chủ đề (VD: "Chủ đề 2 · Câu 1")
- category: Tên ngắn gọn chủ đề / dạng toán của câu hỏi đó
- categoryIcon: 1 emoji đại diện phù hợp
- question: Nội dung câu hỏi rõ ràng, chuẩn ngữ pháp tiếng Việt
- options: Mảng chính xác 4 chuỗi đáp án KHÁC NHAU (ghi rõ đơn vị nếu có)
- correctIndex: Vị trí đáp án đúng trong options (0, 1, 2 hoặc 3)
- hint: Câu gợi ý từng bước, không nói thẳng đáp án
- explanation: Lời giải chi tiết, dễ hiểu${excludeBlock}`;
  }

  return `Bạn là một giáo viên Toán lớp 3 nhiệt huyết. Nhiệm vụ của bạn là tạo ra chính xác ${count} câu hỏi trắc nghiệm Toán học bám sát nội dung bài học: "${topic}" trong Sách giáo khoa Toán 3 (Bộ sách Kết nối tri thức với cuộc sống).

${difficultyGuide}

ĐIỀU KIỆN BẮT BUỘC VỀ NỘI DUNG BÀI HỌC:
1. ĐÚNG CHỦ ĐỀ: Nếu bài học là Bảng nhân/chia nào (Ví dụ: "Bảng nhân 4, bảng chia 4") thì TẤT CẢ các câu hỏi tính toán và bài toán đố phải bám sát chính xác con số đó (ví dụ số 4), tuyệt đối không nhầm sang bảng nhân chia khác.
2. SỐ LIỆU ĐA DẠNG: Sử dụng các con số ngẫu nhiên khác nhau trong mỗi câu hỏi để học sinh có thể ôn tập nhiều lần mà không trùng lặp đề.
3. ĐA DẠNG CÂU HỎI: Kết hợp câu hỏi tính nhẩm, điền số và bài toán đố có lời văn gắn với thực tế đời sống.

Tuân thủ định dạng JSON nghiêm ngặt. Trả về một mảng gồm ${count} object, mỗi object có cấu trúc sau:
- id: số thứ tự (1-${count})
- stageName: Tên màn chơi thú vị, ngắn gọn (VD: "Màn 1: Thử tài tính nhẩm")
- category: Tên dạng toán (VD: "${topic}")
- categoryIcon: 1 emoji đại diện phù hợp
- question: Nội dung câu hỏi rõ ràng, chuẩn ngữ pháp tiếng Việt dành cho học sinh lớp 3
- options: Mảng chứa chính xác 4 chuỗi đáp án KHÁC NHAU (VD: ["16", "20", "24", "28"]). Cần ghi rõ đơn vị nếu có (VD: "16 bông hoa").
- correctIndex: Vị trí của đáp án đúng trong mảng options (0, 1, 2, hoặc 3)
- hint: Câu gợi ý từng bước, khơi gợi tư duy cho bé (tuyệt đối không nói thẳng đáp án)
- explanation: Lời giải chi tiết${excludeBlock}`;
}

/**
 * Directly generate questions from client using the user's saved API key
 * This enables AI generation to work on static hosts like GitHub Pages.
 */
async function generateDirectlyWithGemini(
  topic: string,
  count: number,
  apiKey: string,
  difficulty: DifficultyLevel,
  selectedChapterIds?: string[],
  excludeQuestions?: string[]
): Promise<Question[]> {
  const prompt = buildPrompt(topic, count, difficulty, selectedChapterIds, excludeQuestions);

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            stageName: { type: Type.STRING },
            category: { type: Type.STRING },
            categoryIcon: { type: Type.STRING },
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            correctIndex: { type: Type.INTEGER },
            hint: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
          required: [
            'id',
            'stageName',
            'category',
            'categoryIcon',
            'question',
            'options',
            'correctIndex',
            'hint',
            'explanation',
          ],
        },
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Không nhận được phản hồi từ AI');
  }
  const parsed = JSON.parse(text) as Question[];
  return parsed.map((q) => ({ ...q, difficulty }));
}

function checkIs429(err: any): boolean {
  if (!err) return false;
  if (err.status === 429 || err.code === 429) return true;
  const raw = `${err?.message || ''} ${JSON.stringify(err || {})}`.toLowerCase();
  return (
    raw.includes('429') ||
    raw.includes('resource_exhausted') ||
    raw.includes('quota') ||
    raw.includes('too many requests')
  );
}

function getSmartFallback(
  topic: string,
  count: number,
  difficulty: DifficultyLevel,
  selectedChapterIds?: string[],
  excludeNormalized?: Set<string>
): Question[] {
  if (selectedChapterIds && selectedChapterIds.length > 0) {
    return getFallbackQuestionsForChapters(selectedChapterIds, count, difficulty, excludeNormalized);
  }
  return getFallbackQuestionsForTopic(topic, count, difficulty, excludeNormalized);
}

/**
 * Đảm bảo danh sách câu hỏi không chứa câu trùng lặp trong cùng 1 đề
 * và không trùng với 2 lần chơi gần nhất (nếu AI vô tình lặp lại sẽ tự động bù câu mới).
 */
function ensureNoDuplicates(
  incoming: Question[],
  targetCount: number,
  topic: string,
  difficulty: DifficultyLevel,
  selectedChapterIds: string[] | undefined,
  excludeNormalized: Set<string>
): Question[] {
  const unique: Question[] = [];
  const seen = new Set<string>(excludeNormalized);

  for (const q of incoming) {
    const key = normalizeQuestionKey(q?.question || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push({ ...q, difficulty });
    if (unique.length >= targetCount) break;
  }

  if (unique.length < targetCount) {
    const needed = targetCount - unique.length;
    const filler = getSmartFallback(topic, needed, difficulty, selectedChapterIds, seen);
    for (const fq of filler) {
      const key = normalizeQuestionKey(fq?.question || '');
      if (key && !seen.has(key)) {
        seen.add(key);
        unique.push({ ...fq, difficulty });
      }
      if (unique.length >= targetCount) break;
    }
  }

  return unique.map((q, idx) => ({ ...q, id: idx + 1 }));
}

/**
 * Universal question generator supporting:
 * - Basic & Advanced difficulty levels
 * - Multi-chapter custom review (1–6 chapters)
 * - Guaranteed no-duplicate questions against the last 2 play sessions
 * - Hybrid Mode (Smart Standard SGK free generator or Gemini AI with user's key)
 */
export async function requestQuestions(
  topic: string,
  count: number = 10,
  apiKey?: string,
  forceRefresh: boolean = false,
  difficulty: DifficultyLevel = 'basic',
  selectedChapterIds?: string[]
): Promise<GenerateResult> {
  const trimmedKey = apiKey ? apiKey.trim() : '';
  const scopeKey = buildQuestionScopeKey(topic, difficulty, selectedChapterIds);
  const { rawList: excludeQuestions, normalizedSet: excludeNormalized } =
    getRecentExcludedQuestions(scopeKey);

  // Mode 1: No API Key -> Smart SGK curriculum generator
  if (!trimmedKey) {
    const fallback = getSmartFallback(topic, count, difficulty, selectedChapterIds, excludeNormalized);
    recordRecentSessionQuestions(scopeKey, fallback);
    return {
      questions: fallback,
      notice: 'Đang làm bài với Bộ đề thông minh chuẩn SGK Toán 3 (Miễn phí & không cần API Key).',
      source: 'smart_standard',
    };
  }

  // Mode 2: User provided Gemini API Key -> Attempt AI Generation
  let isStaticHost = false;
  try {
    const response = await fetch('/api/generate-questions-by-topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        count,
        forceRefresh: forceRefresh || excludeQuestions.length > 0,
        apiKey: trimmedKey,
        difficulty,
        selectedChapterIds,
        excludeQuestions,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.status === 404 || contentType.includes('text/html')) {
      isStaticHost = true;
    } else {
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429 || data.code === 429 || data.error?.includes('429')) {
          throw new ApiError(
            'API Key hiện tại đã hết hạn mức (lỗi 429). Vui lòng nhập hoặc đổi sang API Key khác để tiếp tục!',
            429
          );
        }
        if (response.status === 401 || data.code === 401) {
          throw new ApiError(
            data.error || 'API Key không hợp lệ. Vui lòng kiểm tra lại!',
            401
          );
        }
        throw new ApiError(data.error || 'Lỗi từ máy chủ', response.status);
      }

      const rawIncoming = Array.isArray(data.questions) ? (data.questions as Question[]) : [];
      const finalQuestions = ensureNoDuplicates(
        rawIncoming,
        count,
        topic,
        difficulty,
        selectedChapterIds,
        excludeNormalized
      );
      recordRecentSessionQuestions(scopeKey, finalQuestions);
      return {
        questions: finalQuestions,
        notice: data.notice,
        source: 'ai',
      };
    }
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    isStaticHost = true;
  }

  // Static hosting (GitHub Pages) fallback with client-side Gemini SDK
  if (isStaticHost) {
    try {
      const rawQuestions = await generateDirectlyWithGemini(
        topic,
        count,
        trimmedKey,
        difficulty,
        selectedChapterIds,
        excludeQuestions
      );
      const finalQuestions = ensureNoDuplicates(
        rawQuestions,
        count,
        topic,
        difficulty,
        selectedChapterIds,
        excludeNormalized
      );
      recordRecentSessionQuestions(scopeKey, finalQuestions);
      return {
        questions: finalQuestions,
        source: 'ai',
      };
    } catch (clientErr: any) {
      if (checkIs429(clientErr)) {
        throw new ApiError(
          'API Key hiện tại đã hết hạn mức (lỗi 429). Vui lòng nhập hoặc đổi sang API Key khác để tiếp tục!',
          429
        );
      }

      const msg = clientErr?.message?.toLowerCase() || '';
      if (
        msg.includes('api_key_invalid') ||
        msg.includes('not valid') ||
        clientErr?.status === 400 ||
        clientErr?.status === 403
      ) {
        throw new ApiError('API Key không hợp lệ. Vui lòng kiểm tra lại!', 401);
      }

      console.warn('AI generation error, using smart generator:', clientErr);
      const fallback = getSmartFallback(topic, count, difficulty, selectedChapterIds, excludeNormalized);
      recordRecentSessionQuestions(scopeKey, fallback);
      return {
        questions: fallback,
        notice: 'Tạm thời dùng Bộ đề thông minh chuẩn SGK do kết nối AI bị gián đoạn.',
        source: 'smart_standard',
      };
    }
  }

  const fallback = getSmartFallback(topic, count, difficulty, selectedChapterIds, excludeNormalized);
  recordRecentSessionQuestions(scopeKey, fallback);
  return {
    questions: fallback,
    source: 'smart_standard',
  };
}
