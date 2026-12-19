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
 * Dùng ranh giới từ an toàn để tránh trùng chuỗi con (ví dụ: "quả" trong "kết quả",
 * "em" trong "xem", "bố" trong "bốn", "cô" trong "công").
 * Khi câu hỏi ở ranh giới khó phân biệt, ưu tiên an toàn là KHÔNG giới hạn thời gian.
 */
export function classifyQuestionTiming(question: Question): QuestionTimingProfile {
  const raw = (question.question || '').trim();
  const lower = raw.toLowerCase();

  // Multi-word phrases safe with .includes()
  const wordProblemPhrases = [
    'học sinh',
    'cửa hàng',
    'bó hoa',
    'quyển sách',
    'quyển vở',
    'quyển truyện',
    'bông hoa',
    'quả cam',
    'quả táo',
    'cái kẹo',
    'cái bánh',
    'chiếc bánh',
    'chiếc bút',
    'viên bi',
    'bút chì',
    'hộp bánh',
    'hộp bút',
    'hộp kẹo',
    'hộp quà',
    'hộp sữa',
    'túi cam',
    'túi táo',
    'túi đường',
    'gói bánh',
    'gói kẹo',
    'lọ hoa',
    'bình hoa',
    'bình nước',
    'thùng dầu',
    'thùng nước',
    'khối lập phương',
    'khối hộp',
    'hình tròn',
    'hình vuông',
    'hình chữ nhật',
    'hình tam giác',
    'hình tứ giác',
    'góc vuông',
    'góc không vuông',
    'bán kính',
    'đường kính',
    'trung điểm',
    'đoạn thẳng',
    'chu vi',
    'diện tích',
    'nhiệt độ',
    'độ c',
    'đồng hồ',
    'có tất cả',
    'còn lại',
    'nhiều hơn',
    'ít hơn',
    'gấp mấy lần',
    'giảm đi',
    'gấp lên',
    'bài toán',
    'trong đó',
    'biết rằng',
    'sợi dây',
    'cái bàn',
    'bao gạo',
    'kho gạo',
    'đi dã ngoại',
    'dãy số',
    'quy luật',
    'một phần',
    '1/',
    'số dư',
    'số bị chia',
    'số chia',
    'số hạng',
    'số bị trừ',
    'giá trị biểu thức',
    'giá trị của biểu thức',
    'tìm x',
  ];

  // Single Vietnamese words checked with Unicode-aware word boundary
  const wordProblemWords = [
    'bạn',
    'cô',
    'chú',
    'mẹ',
    'bố',
    'bà',
    'ông',
    'anh',
    'chị',
    'em',
    'lan',
    'minh',
    'an',
    'mỗi',
    'hỏi',
    'nếu',
    'xe',
    'lít',
    'ml',
    'gam',
    'kg',
    'cm',
    'dm',
    'mm',
    'giờ',
    'phút',
    'đổi',
    'ghép',
    'xếp',
    'chồng',
    'dán',
    'đỉnh',
    'cạnh',
    'mặt',
  ];

  const hasWordPhrase = wordProblemPhrases.some((ph) => lower.includes(ph));
  const hasWordToken = wordProblemWords.some((w) => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, 'u');
    return re.test(lower);
  });

  if (hasWordPhrase || hasWordToken) {
    return {
      isMentalMath: false,
      timeLimitSec: null,
      label: 'Không giới hạn thời gian · Bé tính nháp nhé!',
    };
  }

  // Must be short and contain a direct arithmetic operation
  const isShort = raw.length <= 64;
  const hasDirectOperator =
    /[+\-×÷*:]/.test(raw) ||
    lower.includes('tính tổng') ||
    lower.includes('tính hiệu') ||
    lower.includes('bảng nhân') ||
    lower.includes('bảng chia');
  const looksLikeQuickCalc =
    /^\s*(tính(\s+nhẩm)?(\s+kết\s+quả)?(\s+của\s+phép\s+(tính|nhân|chia|cộng|trừ))?\s*[:\-]?\s*)?[\d\s+\-×÷*:()=?.,]+\s*$/i.test(raw) ||
    lower.includes('kết quả của phép tính') ||
    lower.includes('kết quả của phép chia') ||
    lower.includes('kết quả của phép nhân') ||
    lower.includes('tính nhẩm') ||
    lower.includes('tính tổng của hai số') ||
    lower.includes('tính hiệu của hai số') ||
    lower.includes('bằng bao nhiêu');

  if (isShort && hasDirectOperator && looksLikeQuickCalc) {
    // Exclude multi-digit 3-digit * or / (give kids calm time to calculate on scratch paper)
    const hasThreeDigitMulDiv = /\b\d{3}\s*(?:[×÷*]|:\s+\d)|(?:[×÷*]|\s:\s)\s*\d{3}\b/.test(raw);
    if (!hasThreeDigitMulDiv) {
      return {
        isMentalMath: true,
        timeLimitSec: 20,
        label: 'Tính nhẩm nhanh · Thưởng tốc độ',
      };
    }
  }

  return {
    isMentalMath: false,
    timeLimitSec: null,
    label: 'Không giới hạn thời gian · Bé tính nháp nhé!',
  };
}
