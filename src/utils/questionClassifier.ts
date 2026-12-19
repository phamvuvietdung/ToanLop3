import { Question } from '../types';

export interface QuestionTimingProfile {
  isMentalMath: boolean;
  timeLimitSec: number | null; // null = không giới hạn thời gian
  label: string;
}

/**
 * Tự động phân loại câu hỏi thành:
 * - "Tính nhẩm nhanh" (có đếm ngược nhẹ 20 giây để thưởng tốc độ; hết giờ KHÔNG phạt thua)
 * - "Bài toán đố / suy luận / hình học" (KHÔNG giới hạn thời gian để bé tính nháp thoải mái)
 *
 * Khi câu hỏi ở ranh giới khó phân biệt, ưu tiên an toàn là KHÔNG giới hạn thời gian.
 */
export function classifyQuestionTiming(question: Question): QuestionTimingProfile {
  const raw = (question.question || '').trim();
  const lower = raw.toLowerCase();

  // Word problem or multi-step / geometry / measurement indicators -> ALWAYS no timer
  const wordProblemKeywords = [
    'bạn',
    'cô',
    'chú',
    'mẹ',
    'bố',
    'anh',
    'chị',
    'em',
    'học sinh',
    'cửa hàng',
    'bó hoa',
    'quyển sách',
    'quả',
    'chiếc',
    'con ',
    'cái ',
    'thùng',
    'hộp',
    'túi',
    'giỏ',
    'bình',
    'chai',
    'khối',
    'hình',
    'góc',
    'tam giác',
    'tứ giác',
    'chữ nhật',
    'bán kính',
    'đường kính',
    'trung điểm',
    'đoạn thẳng',
    'chu vi',
    'diện tích',
    'nhiệt độ',
    'đồng hồ',
    'lúc ',
    'giờ',
    'phút',
    'mỗi ',
    'có tất cả',
    'còn lại',
    'nhiều hơn',
    'ít hơn',
    'gấp mấy lần',
    'giảm đi',
    'gấp lên',
    'bài toán',
    'hỏi ',
    'nếu ',
    'trong đó',
    'biết rằng',
    'tìm x',
    'số bị chia',
    'số chia',
    'thương',
    'số dư',
    'biểu thức',
    'dãy số',
    'quy luật',
  ];

  const hasWordProblemIndicator = wordProblemKeywords.some((kw) => lower.includes(kw));
  const hasMathOperator = /[+\-×÷*:/x]/.test(raw) || /\b(nhân|chia|cộng|trừ)\b/i.test(raw);
  const isShort = raw.length <= 58;
  const looksLikeExpression =
    /^\s*(tính(\s+nhẩm)?(\s+kết quả)?\s*[:\-]?\s*)?[\d\s+\-×÷*:()=?.,]+\s*$/i.test(raw) ||
    /(=\s*\?|\.\.\.\s*=\s*\d|\?\s*$)/.test(raw);

  // Also check if question is a quick "7 × 8 bằng bao nhiêu?" style
  const isSimpleArithmeticPrompt =
    isShort &&
    !hasWordProblemIndicator &&
    hasMathOperator &&
    (looksLikeExpression || lower.includes('kết quả') || lower.includes('tính nhẩm') || lower.includes('bằng bao nhiêu'));

  if (isSimpleArithmeticPrompt) {
    return {
      isMentalMath: true,
      timeLimitSec: 20,
      label: 'Tính nhẩm nhanh · Thưởng tốc độ',
    };
  }

  return {
    isMentalMath: false,
    timeLimitSec: null,
    label: 'Không giới hạn thời gian · Bé tính nháp nhé!',
  };
}
