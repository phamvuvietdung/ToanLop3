import { DifficultyLevel, Question } from '../types';
import { TOC } from '../data/toc';

const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/**
 * Shuffle an array using Fisher-Yates.
 */
function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeQuestionText(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?()[\]{}"'“”]/g, '')
    .trim();
}

/**
 * Build exactly 4 unique, non-colliding multiple-choice options and return shuffled list + correctIndex.
 */
function buildUniqueOptions(
  correct: string,
  candidates: string[],
  extraGenerator?: () => string
): { options: string[]; correctIndex: number } {
  const seen = new Set<string>([correct]);
  const list: string[] = [correct];

  for (const c of candidates) {
    if (list.length >= 4) break;
    if (c && !seen.has(c)) {
      seen.add(c);
      list.push(c);
    }
  }

  let guard = 0;
  while (list.length < 4 && guard < 30) {
    guard++;
    const next = extraGenerator
      ? extraGenerator()
      : `${correct} (${guard + 1})`;
    if (next && !seen.has(next)) {
      seen.add(next);
      list.push(next);
    }
  }

  const options = shuffle(list);
  return { options, correctIndex: options.indexOf(correct) };
}

function buildNumericOptions(
  correctVal: number,
  candidates: number[],
  unit: string = ''
): { options: string[]; correctIndex: number } {
  const fmt = (v: number) => (unit ? `${v} ${unit}` : `${v}`);
  const cleanCandidates = candidates
    .filter((v) => Number.isFinite(v) && v >= 0 && v !== correctVal)
    .map(fmt);

  return buildUniqueOptions(fmt(correctVal), cleanCandidates, () => {
    const delta = pick([-12, -10, -5, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
    const val = Math.max(0, correctVal + delta);
    return fmt(val === correctVal ? correctVal + rand(1, 9) : val);
  });
}

function detectTableNumber(normalized: string): number {
  if (/\b4\b|bảng nhân 4|bảng chia 4|cửu chương 4/.test(normalized)) return 4;
  if (/\b3\b|bảng nhân 3|bảng chia 3|cửu chương 3/.test(normalized)) return 3;
  if (/\b2\b|bảng nhân 2|bảng chia 2|cửu chương 2/.test(normalized)) return 2;
  if (/\b5\b|bảng nhân 5|bảng chia 5|cửu chương 5/.test(normalized)) return 5;
  if (/\b6\b|bảng nhân 6|bảng chia 6|cửu chương 6/.test(normalized)) return 6;
  if (/\b7\b|bảng nhân 7|bảng chia 7|cửu chương 7/.test(normalized)) return 7;
  if (/\b8\b|bảng nhân 8|bảng chia 8|cửu chương 8/.test(normalized)) return 8;
  if (/\b9\b|bảng nhân 9|bảng chia 9|cửu chương 9/.test(normalized)) return 9;
  return rand(2, 9);
}

/**
 * Generates a single question tailored to a specific topic and difficulty level ('basic' | 'advanced').
 */
function generateSingleQuestion(
  topic: string,
  index: number,
  difficulty: DifficultyLevel,
  stagePrefix?: string
): Question {
  const normalized = topic.toLowerCase();
  const isAdv = difficulty === 'advanced';
  const stageLabel = stagePrefix ? `${stagePrefix} · Câu ${index}` : `Màn ${index}`;

  let question = '';
  let options: string[] = [];
  let correctIndex = 0;
  let hint = '';
  let explanation = '';
  let stageName = `${stageLabel}: Thử thách`;
  let categoryIcon = '⭐';

  // 1. ĐƠN VỊ ĐO (mm, gam, ml, nhiệt độ)
  if (
    normalized.includes('mi-li-mét') ||
    normalized.includes('gam') ||
    normalized.includes('mi-li-lít') ||
    normalized.includes('nhiệt độ') ||
    normalized.includes('đo lường')
  ) {
    categoryIcon = '⚖️';
    stageName = `${stageLabel}: ${isAdv ? 'Đo lường nâng cao' : 'Nhà đo lường tài ba'}`;
    const type = (index + rand(0, 3)) % 4;

    if (isAdv) {
      if (type === 0) {
        const dm = rand(1, 3);
        const cm = rand(2, 8);
        const mm = rand(2, 9);
        const totalMm = dm * 100 + cm * 10 + mm;
        const cutMm = rand(25, 95);
        const remain = totalMm - cutMm;
        question = `Một sợi dây dài ${dm} dm ${cm} cm ${mm} mm. Người ta cắt đi ${cutMm} mm. Hỏi sợi dây còn lại dài bao nhiêu mi-li-mét?`;
        ({ options, correctIndex } = buildNumericOptions(
          remain,
          [remain + 10, remain - 10, totalMm, dm * 10 + cm * 10 + mm - cutMm],
          'mm'
        ));
        hint = `Bước 1: Đổi ${dm} dm ${cm} cm ${mm} mm ra mm (1 dm = 100 mm, 1 cm = 10 mm). Bước 2: Trừ đi ${cutMm} mm.`;
        explanation = `Đổi: ${dm} dm ${cm} cm ${mm} mm = ${totalMm} mm. Sợi dây còn lại: ${totalMm} - ${cutMm} = ${remain} (mm).`;
      } else if (type === 1) {
        const boxCount = rand(3, 5);
        const perBox = rand(120, 220);
        const bagWeight = rand(150, 350);
        const total = boxCount * perBox + bagWeight;
        question = `Mẹ mua ${boxCount} hộp bánh giống nhau, mỗi hộp nặng ${perBox} g và 1 túi đường nặng ${bagWeight} g. Hỏi cả hai thứ nặng tất cả bao nhiêu gam?`;
        ({ options, correctIndex } = buildNumericOptions(
          total,
          [total + perBox, total - 100, perBox + bagWeight, total + 20],
          'g'
        ));
        hint = `Bước 1: Tính cân nặng ${boxCount} hộp bánh (${perBox} × ${boxCount}). Bước 2: Cộng thêm ${bagWeight} g đường.`;
        explanation = `${boxCount} hộp bánh nặng: ${perBox} × ${boxCount} = ${boxCount * perBox} (g). Tổng cân nặng: ${boxCount * perBox} + ${bagWeight} = ${total} (g).`;
      } else if (type === 2) {
        const totalMl = rand(6, 9) * 100;
        const cupMl = rand(120, 180);
        const cups = 3;
        const remain = totalMl - cupMl * cups;
        question = `Một bình nước chứa ${totalMl} ml nước. Rót đầy ${cups} cốc, mỗi cốc chứa ${cupMl} ml. Hỏi trong bình còn lại bao nhiêu mi-li-lít nước?`;
        ({ options, correctIndex } = buildNumericOptions(
          remain,
          [totalMl - cupMl, remain + 30, remain - 20, cupMl * cups],
          'ml'
        ));
        hint = `Bước 1: Tính tổng lượng nước đã rót ra (${cupMl} × ${cups}). Bước 2: Lấy ${totalMl} trừ đi lượng nước đã rót.`;
        explanation = `Lượng nước đã rót ra là: ${cupMl} × ${cups} = ${cupMl * cups} (ml). Còn lại: ${totalMl} - ${cupMl * cups} = ${remain} (ml).`;
      } else {
        const tMorning = rand(17, 23);
        const tUp = rand(7, 11);
        const tDown = rand(4, 6);
        const tEvening = tMorning + tUp - tDown;
        question = `Buổi sáng nhiệt độ là ${tMorning}°C. Buổi trưa tăng thêm ${tUp}°C so với buổi sáng. Đến tối giảm đi ${tDown}°C so với buổi trưa. Hỏi nhiệt độ buổi tối là bao nhiêu?`;
        ({ options, correctIndex } = buildNumericOptions(
          tEvening,
          [tMorning + tUp, tEvening + 2, tMorning + tDown, tEvening - 3],
          ''
        ));
        // Add °C suffix cleanly
        options = options.map((o) => `${o}°C`);
        hint = `Tính nhiệt độ buổi trưa (${tMorning} + ${tUp}), rồi trừ đi ${tDown} để ra buổi tối.`;
        explanation = `Trưa: ${tMorning} + ${tUp} = ${tMorning + tUp}°C. Tối: ${tMorning + tUp} - ${tDown} = ${tEvening}°C.`;
      }
    } else {
      if (type === 0) {
        const cm = rand(2, 9);
        const mm = rand(1, 9);
        const totalMm = cm * 10 + mm;
        question = `Đổi: ${cm} cm ${mm} mm = ... mm?`;
        ({ options, correctIndex } = buildNumericOptions(
          totalMm,
          [cm * 10, totalMm + 10, cm + mm],
          'mm'
        ));
        hint = `Bé nhớ quy tắc: 1 cm = 10 mm nhé!`;
        explanation = `Vì 1 cm = 10 mm nên ${cm} cm = ${cm * 10} mm. Do đó: ${cm} cm ${mm} mm = ${cm * 10} + ${mm} = ${totalMm} mm.`;
      } else if (type === 1) {
        const g1 = rand(150, 450);
        const g2 = rand(100, 350);
        const sum = g1 + g2;
        const fruit = pick(['túi cam', 'gói bánh', 'hộp kẹo', 'túi táo']);
        question = `Mẹ mua một ${fruit} cân nặng ${g1} g và một hộp sữa cân nặng ${g2} g. Cả hai món đồ cân nặng tất cả bao nhiêu gam?`;
        ({ options, correctIndex } = buildNumericOptions(
          sum,
          [sum - 10, sum + 20, sum - 50],
          'g'
        ));
        hint = `Bé thực hiện phép cộng cân nặng của 2 món đồ: ${g1} + ${g2}.`;
        explanation = `Cả hai món đồ cân nặng: ${g1} + ${g2} = ${sum} (g).`;
      } else if (type === 2) {
        const bottle = rand(200, 500);
        const drink = rand(50, 150);
        const remain = bottle - drink;
        question = `Một bình nước có ${bottle} ml nước. Bạn An đã uống ${drink} ml nước. Trong bình còn lại bao nhiêu mi-li-lít nước?`;
        ({ options, correctIndex } = buildNumericOptions(
          remain,
          [remain + 20, remain - 10, bottle + drink],
          'ml'
        ));
        hint = `Bé lấy lượng nước ban đầu trừ đi lượng nước đã uống: ${bottle} - ${drink}.`;
        explanation = `Trong bình còn lại: ${bottle} - ${drink} = ${remain} (ml).`;
      } else {
        const tMorning = rand(18, 24);
        const increase = rand(4, 8);
        const tNoon = tMorning + increase;
        question = `Nhiệt độ buổi sáng là ${tMorning}°C. Đến buổi trưa, nhiệt độ tăng thêm ${increase}°C. Hỏi nhiệt độ buổi trưa là bao nhiêu độ C?`;
        ({ options, correctIndex } = buildNumericOptions(
          tNoon,
          [tNoon - 2, tNoon + 3, tMorning],
          ''
        ));
        options = options.map((o) => `${o}°C`);
        hint = `Nhiệt độ tăng thêm thì bé làm phép cộng: ${tMorning} + ${increase}.`;
        explanation = `Nhiệt độ buổi trưa là: ${tMorning} + ${increase} = ${tNoon}°C.`;
      }
    }
  }

  // 2. HÌNH HỌC
  else if (
    normalized.includes('hình') ||
    normalized.includes('chu vi') ||
    normalized.includes('trung điểm') ||
    normalized.includes('góc') ||
    normalized.includes('khối')
  ) {
    categoryIcon = '📐';
    stageName = `${stageLabel}: ${isAdv ? 'Hình học tư duy' : 'Thám tử hình học'}`;

    if (isAdv) {
      if (normalized.includes('tròn') || normalized.includes('bán kính') || normalized.includes('đường kính')) {
        const rSmall = rand(4, 9);
        const rBig = rSmall + rand(3, 6);
        const diffD = (rBig - rSmall) * 2;
        question = `Hình tròn lớn có bán kính ${rBig} cm, hình tròn nhỏ có bán kính ${rSmall} cm. Đường kính hình tròn lớn dài hơn đường kính hình tròn nhỏ bao nhiêu xăng-ti-mét?`;
        ({ options, correctIndex } = buildNumericOptions(
          diffD,
          [rBig - rSmall, rBig * 2, diffD + 4],
          'cm'
        ));
        hint = `Tính đường kính từng hình (bán kính × 2), rồi lấy hiệu của hai đường kính.`;
        explanation = `Đường kính hình lớn: ${rBig * 2} cm. Đường kính hình nhỏ: ${rSmall * 2} cm. Hiệu là: ${rBig * 2} - ${rSmall * 2} = ${diffD} (cm).`;
      } else if (normalized.includes('trung điểm') || normalized.includes('điểm ở giữa')) {
        const total = rand(4, 10) * 4;
        const quarter = total / 4;
        question = `Đoạn thẳng AB dài ${total} cm. M là trung điểm của AB, N là trung điểm của đoạn AM. Hỏi độ dài đoạn thẳng NB là bao nhiêu xăng-ti-mét?`;
        ({ options, correctIndex } = buildNumericOptions(
          total - quarter,
          [quarter, total / 2, total - quarter + 2],
          'cm'
        ));
        hint = `M chia AB thành 2 phần bằng nhau (AM = MB = ${total / 2} cm). N chia AM thành 2 phần bằng nhau. Chú ý NB = NM + MB!`;
        explanation = `AM = MB = ${total} : 2 = ${total / 2} cm. NM = ${total / 2} : 2 = ${quarter} cm. Vậy NB = NM + MB = ${quarter} + ${total / 2} = ${total - quarter} (cm).`;
      } else if (normalized.includes('khối')) {
        const variant = (index + rand(0, 3)) % 4;
        if (variant === 0) {
          const count = rand(2, 5);
          question = `Bạn Minh ghép ${count} khối lập phương giống nhau thẳng hàng thành 1 khối hộp chữ nhật mới. Khối hộp chữ nhật mới đó có bao nhiêu đỉnh và bao nhiêu mặt?`;
          ({ options, correctIndex } = buildUniqueOptions('8 đỉnh, 6 mặt', [
            `${count * 8} đỉnh, ${count * 6} mặt`,
            '12 đỉnh, 10 mặt',
            '8 đỉnh, 10 mặt',
          ]));
          hint = `Dù ghép từ ${count} khối lập phương thì hình tạo thành vẫn là một khối hộp chữ nhật nhé!`;
          explanation = `Khối hộp chữ nhật luôn có đúng 8 đỉnh, 6 mặt và 12 cạnh.`;
        } else if (variant === 1) {
          const edge = rand(4, 12);
          const totalLen = edge * 12;
          question = `Một khung đèn lồng hình khối lập phương có độ dài mỗi cạnh là ${edge} cm. Tổng độ dài tất cả các cạnh của khung đèn là:`;
          ({ options, correctIndex } = buildNumericOptions(totalLen, [edge * 6, edge * 8, totalLen + edge], 'cm'));
          hint = `Khối lập phương có tất cả 12 cạnh bằng nhau. Bé lấy ${edge} × 12 nhé!`;
          explanation = `Tổng độ dài 12 cạnh là: ${edge} × 12 = ${totalLen} (cm).`;
        } else if (variant === 2) {
          const stacked = rand(3, 6);
          const hiddenFaces = (stacked - 1) * 2;
          const totalFaces = stacked * 6;
          const visibleFaces = totalFaces - hiddenFaces;
          question = `Xếp chồng ${stacked} khối lập phương giống nhau lên thành một cột thẳng đứng. Hỏi có tất cả bao nhiêu mặt hình vuông lộ ra xung quanh (kể cả mặt trên cùng và mặt đáy)?`;
          ({ options, correctIndex } = buildNumericOptions(visibleFaces, [totalFaces, visibleFaces + 2, visibleFaces - 2], 'mặt'));
          hint = `Mỗi chỗ tiếp giáp giữa 2 khối làm ẩn đi 2 mặt. Có ${stacked - 1} chỗ tiếp giáp nên ẩn đi ${hiddenFaces} mặt.`;
          explanation = `Tổng số mặt ban đầu: ${stacked} × 6 = ${totalFaces}. Số mặt bị che: ${stacked - 1} × 2 = ${hiddenFaces}. Số mặt lộ ra: ${totalFaces} - ${hiddenFaces} = ${visibleFaces} (mặt).`;
        } else {
          const cubes = rand(2, 6);
          const edges = cubes * 12;
          question = `Cô giáo chuẩn bị ${cubes} bộ que tính rời để mỗi bộ lắp vừa khít 1 khối lập phương. Hỏi cô giáo cần tất cả bao nhiêu que tính bằng nhau?`;
          ({ options, correctIndex } = buildNumericOptions(edges, [cubes * 8, cubes * 6, edges + 4], 'que tính'));
          hint = `Mỗi khối lập phương cần đúng 12 cạnh (12 que tính).`;
          explanation = `Số que tính cần dùng là: ${cubes} × 12 = ${edges} (que tính).`;
        }
      } else {
        // Advanced perimeter: reverse problem or find length from perimeter & width
        if (index % 2 === 1) {
          const width = rand(5, 11);
          const length = width + rand(4, 9);
          const perimeter = (length + width) * 2;
          question = `Một hình chữ nhật có chu vi ${perimeter} cm và chiều rộng ${width} cm. Chiều dài của hình chữ nhật đó là:`;
          ({ options, correctIndex } = buildNumericOptions(
            length,
            [perimeter - width, Math.floor(perimeter / 2), length + 2],
            'cm'
          ));
          hint = `Bước 1: Tìm nửa chu vi = Chu vi : 2. Bước 2: Chiều dài = Nửa chu vi - Chiều rộng.`;
          explanation = `Nửa chu vi là: ${perimeter} : 2 = ${perimeter / 2} (cm). Chiều dài là: ${perimeter / 2} - ${width} = ${length} (cm).`;
        } else {
          const side = rand(6, 12);
          const totalP = side * 6;
          question = `Ghép 2 hình vuông giống hệt nhau có cạnh ${side} cm thành một hình chữ nhật. Chu vi của hình chữ nhật đó là:`;
          ({ options, correctIndex } = buildNumericOptions(
            totalP,
            [side * 8, side * 4, totalP + side],
            'cm'
          ));
          hint = `Hình chữ nhật mới có chiều dài bằng ${side} × 2 = ${side * 2} cm, chiều rộng giữ nguyên ${side} cm.`;
          explanation = `Chiều dài là ${side} × 2 = ${side * 2} (cm), chiều rộng ${side} cm. Chu vi là (${side * 2} + ${side}) × 2 = ${totalP} (cm).`;
        }
      }
    } else {
      if (normalized.includes('tròn') || normalized.includes('bán kính') || normalized.includes('đường kính')) {
        const r = rand(3, 15);
        const d = r * 2;
        if (index % 2 === 1) {
          question = `Một hình tròn có bán kính bằng ${r} cm. Đường kính của hình tròn đó là:`;
          ({ options, correctIndex } = buildNumericOptions(d, [r, d + 2, r * 3], 'cm'));
          hint = `Bé ghi nhớ: Độ dài đường kính gấp 2 lần bán kính (Đường kính = Bán kính × 2).`;
          explanation = `Đường kính của hình tròn là: ${r} × 2 = ${d} (cm).`;
        } else {
          question = `Một hình tròn có đường kính bằng ${d} cm. Bán kính của hình tròn đó là:`;
          ({ options, correctIndex } = buildNumericOptions(r, [d, d * 2, r + 2], 'cm'));
          hint = `Bé ghi nhớ: Độ dài bán kính bằng đường kính chia cho 2 (Bán kính = Đường kính : 2).`;
          explanation = `Bán kính hình tròn là: ${d} : 2 = ${r} (cm).`;
        }
      } else if (normalized.includes('trung điểm') || normalized.includes('điểm ở giữa')) {
        const length = rand(6, 20) * 2;
        const half = length / 2;
        question = `Đoạn thẳng AB dài ${length} cm. Điểm M là trung điểm của đoạn thẳng AB. Độ dài đoạn thẳng AM là:`;
        ({ options, correctIndex } = buildNumericOptions(half, [length, half + 2, half - 2], 'cm'));
        hint = `Trung điểm chia đoạn thẳng thành hai đoạn bằng nhau: AM = AB : 2.`;
        explanation = `Độ dài đoạn AM là: ${length} : 2 = ${half} (cm).`;
      } else if (normalized.includes('khối')) {
        const variant = (index + rand(0, 4)) % 5;
        const shape = pick(['khối lập phương', 'khối hộp chữ nhật']);
        if (variant === 0) {
          question = `Một ${shape} có bao nhiêu đỉnh và bao nhiêu mặt?`;
          ({ options, correctIndex } = buildUniqueOptions('8 đỉnh, 6 mặt', [
            '6 đỉnh, 8 mặt',
            '8 đỉnh, 12 mặt',
            '12 đỉnh, 6 mặt',
          ]));
          hint = `Bé đếm các mặt và đỉnh của một hộp quà hoặc viên xúc xắc nhé!`;
          explanation = `Mỗi ${shape} đều có 8 đỉnh, 6 mặt và 12 cạnh.`;
        } else if (variant === 1) {
          const boxCount = rand(2, 5);
          const totalFaces = boxCount * 6;
          const obj = pick(['viên xúc xắc', 'hộp quà hình lập phương', 'chiếc hộp giấy hình hộp chữ nhật']);
          question = `Có ${boxCount} ${obj} để rời nhau. Hỏi tất cả chúng có bao nhiêu mặt?`;
          ({ options, correctIndex } = buildNumericOptions(totalFaces, [boxCount * 8, boxCount * 4, totalFaces + 6], 'mặt'));
          hint = `Mỗi khối đều có 6 mặt. Bé lấy ${boxCount} × 6 nhé!`;
          explanation = `Tổng số mặt là: ${boxCount} × 6 = ${totalFaces} (mặt).`;
        } else if (variant === 2) {
          const boxCount = rand(2, 4);
          const totalVertices = boxCount * 8;
          question = `Bé có ${boxCount} ${shape} tách rời nhau. Hỏi tổng số đỉnh của tất cả các khối đó là bao nhiêu?`;
          ({ options, correctIndex } = buildNumericOptions(totalVertices, [boxCount * 6, boxCount * 12, totalVertices + 2], 'đỉnh'));
          hint = `Mỗi ${shape} có đúng 8 đỉnh. Bé tính ${boxCount} × 8 nhé!`;
          explanation = `Tổng số đỉnh là: ${boxCount} × 8 = ${totalVertices} (đỉnh).`;
        } else if (variant === 3) {
          const edge = rand(3, 9);
          const obj = pick(['khối gỗ lập phương', 'hộp phấn lập phương', 'viên gạch lập phương']);
          question = `Một ${obj} có tất cả 12 cạnh bằng nhau, mỗi cạnh dài ${edge} cm. Tổng độ dài 4 cạnh của một mặt là:`;
          ({ options, correctIndex } = buildNumericOptions(edge * 4, [edge * 6, edge * 12, edge + 4], 'cm'));
          hint = `Mỗi mặt của khối lập phương là hình vuông gồm 4 cạnh bằng nhau.`;
          explanation = `Tổng độ dài 4 cạnh là: ${edge} × 4 = ${edge * 4} (cm).`;
        } else {
          const boxCount = rand(2, 5);
          question = `Để dán giấy màu phủ kín toàn bộ các mặt của ${boxCount} chiếc hộp hình lập phương rời nhau, bé cần dán tất cả bao nhiêu mặt vuông?`;
          ({ options, correctIndex } = buildNumericOptions(boxCount * 6, [boxCount * 4, boxCount * 8, boxCount * 12], 'mặt'));
          hint = `Mỗi chiếc hộp hình lập phương có 6 mặt vuông.`;
          explanation = `Số mặt vuông cần dán là: ${boxCount} × 6 = ${boxCount * 6} (mặt).`;
        }
      } else {
        if (index % 2 === 1) {
          const cd = rand(8, 20);
          const cr = rand(4, cd - 2);
          const cv = (cd + cr) * 2;
          question = `Tính chu vi hình chữ nhật có chiều dài ${cd} cm và chiều rộng ${cr} cm.`;
          ({ options, correctIndex } = buildNumericOptions(cv, [cd + cr, cv - 4, cd * cr], 'cm'));
          hint = `Công thức: Chu vi = (Chiều dài + Chiều rộng) × 2.`;
          explanation = `Chu vi hình chữ nhật là: (${cd} + ${cr}) × 2 = ${cv} (cm).`;
        } else {
          const canh = rand(5, 18);
          const cv = canh * 4;
          question = `Một cái bàn hình vuông có cạnh dài ${canh} dm. Chu vi của cái bàn đó là:`;
          ({ options, correctIndex } = buildNumericOptions(cv, [canh * 2, cv + 4, canh * canh], 'dm'));
          hint = `Công thức: Chu vi hình vuông = Độ dài một cạnh × 4.`;
          explanation = `Chu vi cái bàn là: ${canh} × 4 = ${cv} (dm).`;
        }
      }
    }
  }

  // 3. TÌM THÀNH PHẦN CHƯA BIẾT
  else if (normalized.includes('thành phần')) {
    categoryIcon = '🔍';
    stageName = `${stageLabel}: ${isAdv ? 'Giải mã ẩn số x (Nâng cao)' : 'Đi tìm ẩn số x'}`;

    if (isAdv) {
      const formType = rand(1, 3);
      if (formType === 1) {
        const a = rand(3, 8);
        const x = rand(4, 9);
        const b = rand(5, 25);
        const c = a * x + b;
        question = `Tìm x, biết: ${a} × x + ${b} = ${c}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${x + 1}`,
          `x = ${x + 2}`,
          `x = ${Math.max(1, x - 1)}`,
        ]));
        hint = `Bước 1: Coi "${a} × x" là số hạng chưa biết, tính ${c} - ${b}. Bước 2: Chia cho ${a}.`;
        explanation = `${a} × x = ${c} - ${b} = ${a * x}. Suy ra x = ${a * x} : ${a} = ${x}.`;
      } else if (formType === 2) {
        const a = rand(4, 8);
        const q = rand(5, 12);
        const b = rand(10, 30);
        const x = a * q - b;
        if (x > 5) {
          question = `Tìm x, biết: (x + ${b}) : ${a} = ${q}`;
          ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
            `x = ${x + a}`,
            `x = ${x + b}`,
            `x = ${Math.max(1, x - a)}`,
          ]));
          hint = `Bước 1: Tìm (x + ${b}) = ${q} × ${a}. Bước 2: Lấy kết quả trừ đi ${b}.`;
          explanation = `x + ${b} = ${q} × ${a} = ${a * q}. Suy ra x = ${a * q} - ${b} = ${x}.`;
        } else {
          const p = rand(3, 7);
          const q2 = rand(4, 9);
          const d = rand(12, 35);
          const x2 = p * q2 + d;
          question = `Tìm x, biết: x - ${d} = ${p} × ${q2}`;
          ({ options, correctIndex } = buildUniqueOptions(`x = ${x2}`, [
            `x = ${p * q2}`,
            `x = ${x2 + 10}`,
            `x = ${Math.max(1, x2 - 10)}`,
          ]));
          hint = `Bước 1: Tính vế phải ${p} × ${q2}. Bước 2: Muốn tìm số bị trừ x, cộng thêm ${d}.`;
          explanation = `x - ${d} = ${p * q2}. Suy ra x = ${p * q2} + ${d} = ${x2}.`;
        }
      } else {
        const a = rand(3, 7);
        const b = rand(15, 45);
        const q = rand(3, 9);
        const c = b + q;
        const x = a * q;
        question = `Tìm x, biết: x : ${a} + ${b} = ${c}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${x + a}`,
          `x = ${Math.max(1, x - a)}`,
          `x = ${q + a}`,
        ]));
        hint = `Bước 1: Tìm x : ${a} = ${c} - ${b}. Bước 2: Nhân kết quả với ${a}.`;
        explanation = `x : ${a} = ${c} - ${b} = ${q}. Suy ra x = ${q} × ${a} = ${x}.`;
      }
    } else {
      const formType = rand(1, 4);
      if (formType === 1) {
        const x = rand(25, 90);
        const a = rand(15, 60);
        const b = x + a;
        question = `Tìm x, biết: x + ${a} = ${b}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${x + 10}`,
          `x = ${b + a}`,
          `x = ${Math.max(1, x - 5)}`,
        ]));
        hint = `Muốn tìm số hạng chưa biết, bé lấy tổng trừ đi số hạng đã biết: x = ${b} - ${a}.`;
        explanation = `Ta có: x = ${b} - ${a} => x = ${x}.`;
      } else if (formType === 2) {
        const a = rand(20, 70);
        const b = rand(30, 80);
        const x = a + b;
        question = `Tìm x, biết: x - ${a} = ${b}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${Math.abs(b - a)}`,
          `x = ${x + 10}`,
          `x = ${x - 10}`,
        ]));
        hint = `Muốn tìm số bị trừ, bé lấy hiệu cộng với số trừ: x = ${b} + ${a}.`;
        explanation = `Ta có: x = ${b} + ${a} => x = ${x}.`;
      } else if (formType === 3) {
        const a = rand(3, 9);
        const x = rand(4, 9);
        const b = a * x;
        question = `Tìm x, biết: ${a} × x = ${b}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${x + 1}`,
          `x = ${Math.max(1, x - 1)}`,
          `x = ${x + 2}`,
        ]));
        hint = `Muốn tìm thừa số chưa biết, bé lấy tích chia cho thừa số kia: x = ${b} : ${a}.`;
        explanation = `Ta có: x = ${b} : ${a} => x = ${x}.`;
      } else {
        const a = rand(3, 8);
        const b = rand(4, 9);
        const x = a * b;
        question = `Tìm x, biết: x : ${a} = ${b}`;
        ({ options, correctIndex } = buildUniqueOptions(`x = ${x}`, [
          `x = ${x + a}`,
          `x = ${Math.max(1, x - a)}`,
          `x = ${b + a}`,
        ]));
        hint = `Muốn tìm số bị chia, bé lấy thương nhân với số chia: x = ${b} × ${a}.`;
        explanation = `Ta có: x = ${b} × ${a} => x = ${x}.`;
      }
    }
  }

  // 4. MỘT PHẦN MẤY
  else if (normalized.includes('một phần mấy')) {
    categoryIcon = '🍰';
    stageName = `${stageLabel}: ${isAdv ? 'Phân số nâng cao' : 'Phân số kỳ thú'}`;

    if (isAdv) {
      const part = rand(3, 6);
      const unitVal = rand(5, 12);
      const total = part * unitVal;
      const remain = total - unitVal;
      const item = pick(['cái kẹo', 'quả cam', 'quyển vở', 'viên bi']);
      question = `Lan có ${total} ${item}. Lan tặng bạn 1/${part} số ${item} đó. Hỏi Lan còn lại bao nhiêu ${item}?`;
      ({ options, correctIndex } = buildNumericOptions(
        remain,
        [unitVal, remain - unitVal, remain + 3],
        item
      ));
      hint = `Bước 1: Tìm số ${item} Lan tặng bạn (${total} : ${part}). Bước 2: Lấy ${total} trừ đi số đã tặng.`;
      explanation = `Số ${item} tặng bạn: ${total} : ${part} = ${unitVal} (${item}). Còn lại: ${total} - ${unitVal} = ${remain} (${item}).`;
    } else {
      const part = rand(2, 6);
      const total = part * rand(3, 8);
      const val = total / part;
      const item = pick(['quả táo', 'viên bi', 'bông hoa', 'quyển sách']);
      if (index % 2 === 1) {
        question = `Một phần ${part} (1/${part}) của ${total} ${item} là bao nhiêu ${item}?`;
        ({ options, correctIndex } = buildNumericOptions(val, [val + 1, Math.max(1, val - 1), val + 2], item));
        hint = `Muốn tìm 1/${part} của ${total}, bé lấy ${total} chia cho ${part}.`;
        explanation = `Ta có: ${total} : ${part} = ${val} (${item}).`;
      } else {
        question = `Bà có ${total} ${item}. Bà đem chia đều cho ${part} cháu. Hỏi mỗi cháu được một phần mấy số ${item} của bà?`;
        ({ options, correctIndex } = buildUniqueOptions(`1/${part}`, [
          `1/${part + 1}`,
          `1/${Math.max(1, part - 1)}`,
          `1/${total}`,
        ]));
        hint = `Chia đều cho ${part} bạn thì mỗi bạn nhận được một phần mấy?`;
        explanation = `Vì chia đều thành ${part} phần bằng nhau nên mỗi cháu được 1/${part} số ${item}.`;
      }
    }
  }

  // 5. GẤP / GIẢM / SO SÁNH SỐ LỚN GẤP MẤY LẦN SỐ BÉ
  else if (
    normalized.includes('gấp') ||
    normalized.includes('giảm') ||
    normalized.includes('lớn gấp mấy lần')
  ) {
    categoryIcon = '🚀';
    stageName = `${stageLabel}: ${isAdv ? 'Tư duy gấp – giảm' : 'Cấp số nhân biến hình'}`;

    if (isAdv) {
      const small = rand(4, 9);
      const times = rand(3, 6);
      const big = small * times;
      const addMore = small * rand(1, 2);
      const newTimes = (big + addMore) / small;
      question = `Thùng nhỏ có ${small} lít nước, thùng lớn có ${big} lít nước. Nếu đổ thêm ${addMore} lít nước vào thùng lớn thì thùng lớn gấp mấy lần thùng nhỏ?`;
      ({ options, correctIndex } = buildNumericOptions(
        newTimes,
        [times, newTimes + 1, Math.max(1, newTimes - 1)],
        'lần'
      ));
      hint = `Bước 1: Tính số lít nước thùng lớn sau khi đổ thêm (${big} + ${addMore}). Bước 2: Chia cho thùng nhỏ (${small}).`;
      explanation = `Sau khi đổ thêm, thùng lớn có: ${big} + ${addMore} = ${big + addMore} (lít). Số lần là: ${big + addMore} : ${small} = ${newTimes} (lần).`;
    } else if (normalized.includes('giảm')) {
      const times = rand(2, 5);
      const ans = rand(6, 18);
      const original = ans * times;
      question = `Giảm số ${original} đi ${times} lần thì được kết quả là:`;
      ({ options, correctIndex } = buildNumericOptions(ans, [original - times, ans + 1, Math.max(1, ans - 2)]));
      hint = `Muốn giảm một số đi nhiều lần, ta lấy số đó chia cho số lần (${original} : ${times}).`;
      explanation = `Ta có: ${original} : ${times} = ${ans}.`;
    } else if (normalized.includes('gấp một số lên')) {
      const times = rand(3, 6);
      const num = rand(7, 15);
      const product = num * times;
      question = `Gấp số ${num} lên ${times} lần thì được số nào dưới đây?`;
      ({ options, correctIndex } = buildNumericOptions(product, [num + times, product - times, product + 2]));
      hint = `Muốn gấp một số lên nhiều lần, ta lấy số đó nhân với số lần (${num} × ${times}).`;
      explanation = `Ta có: ${num} × ${times} = ${product}.`;
    } else {
      const times = rand(3, 7);
      const small = rand(4, 9);
      const big = small * times;
      question = `Đoạn dây thứ nhất dài ${big} m, đoạn dây thứ hai dài ${small} m. Hỏi đoạn dây thứ nhất dài gấp mấy lần đoạn dây thứ hai?`;
      ({ options, correctIndex } = buildNumericOptions(
        times,
        [times + 1, Math.max(1, times - 1), big - small],
        'lần'
      ));
      hint = `Muốn tìm số lớn gấp mấy lần số bé, bé lấy số lớn chia cho số bé: ${big} : ${small}.`;
      explanation = `Đoạn thứ nhất dài gấp đoạn thứ hai số lần là: ${big} : ${small} = ${times} (lần).`;
    }
  }

  // 6. BIỂU THỨC SỐ & BÀI TOÁN 2 BƯỚC TÍNH
  else if (normalized.includes('biểu thức') || normalized.includes('hai bước tính')) {
    categoryIcon = '🧩';
    stageName = `${stageLabel}: ${isAdv ? 'Biểu thức thử thách' : 'Chuỗi phép tính thông thái'}`;

    if (isAdv) {
      if (index % 2 === 1) {
        const a = rand(12, 28);
        const b = rand(6, 14);
        const c = rand(3, 5);
        const d = rand(15, 35);
        const res = (a + b) * c - d;
        question = `Tính giá trị biểu thức: (${a} + ${b}) × ${c} - ${d} = ?`;
        ({ options, correctIndex } = buildNumericOptions(res, [
          a + b * c - d,
          res + 10,
          Math.max(0, res - 10),
        ]));
        hint = `Thực hiện trong ngoặc trước (${a} + ${b}), sau đó nhân với ${c}, cuối cùng trừ ${d}.`;
        explanation = `(${a} + ${b}) × ${c} - ${d} = ${a + b} × ${c} - ${d} = ${(a + b) * c} - ${d} = ${res}.`;
      } else {
        const first = rand(18, 32);
        const second = first * 2;
        const given = rand(10, 20);
        const ans = first + second - given;
        question = `Bao thứ nhất có ${first} kg gạo. Bao thứ hai có gấp đôi bao thứ nhất. Người ta lấy đi ${given} kg gạo. Hỏi cả hai bao còn lại bao nhiêu ki-lô-gam gạo?`;
        ({ options, correctIndex } = buildNumericOptions(
          ans,
          [first + second, second - given, ans + 5],
          'kg'
        ));
        hint = `Bước 1: Tìm bao thứ 2 (${first} × 2). Bước 2: Cộng 2 bao. Bước 3: Trừ đi ${given} kg đã lấy.`;
        explanation = `Bao thứ hai: ${first} × 2 = ${second} kg. Tổng ban đầu: ${first + second} kg. Còn lại: ${first + second} - ${given} = ${ans} (kg).`;
      }
    } else {
      if (index % 2 === 1) {
        const a = rand(15, 45);
        const b = rand(2, 6);
        const c = rand(3, 8);
        const res = a + b * c;
        question = `Giá trị của biểu thức: ${a} + ${b} × ${c} là:`;
        ({ options, correctIndex } = buildNumericOptions(res, [(a + b) * c, res + 10, Math.max(0, res - 5)]));
        hint = `Quy tắc: Nhân chia trước, cộng trừ sau! Bé tính ${b} × ${c} trước nhé!`;
        explanation = `Ta thực hiện phép nhân trước: ${b} × ${c} = ${b * c}. Sau đó: ${a} + ${b * c} = ${res}.`;
      } else {
        const b1 = rand(15, 30);
        const b2 = rand(5, 12);
        const ans = b1 + (b1 + b2);
        question = `Thùng thứ nhất có ${b1} lít dầu, thùng thứ hai có nhiều hơn thùng thứ nhất ${b2} lít dầu. Hỏi cả hai thùng có tất cả bao nhiêu lít dầu?`;
        ({ options, correctIndex } = buildNumericOptions(
          ans,
          [b1 + b2, ans - 5, b1 * 2],
          'lít'
        ));
        hint = `Bước 1: Tìm số dầu thùng thứ 2 (${b1} + ${b2}). Bước 2: Cộng cả hai thùng lại.`;
        explanation = `Thùng thứ hai có: ${b1} + ${b2} = ${b1 + b2} (lít). Cả hai thùng có: ${b1} + ${b1 + b2} = ${ans} (lít).`;
      }
    }
  }

  // 7. PHÉP CHIA HẾT VÀ CHIA CÓ DƯ
  else if (normalized.includes('chia có dư') || normalized.includes('phép chia hết')) {
    categoryIcon = '➗';
    stageName = `${stageLabel}: ${isAdv ? 'Phép chia có dư nâng cao' : 'Phép chia có số dư'}`;

    if (isAdv) {
      if (index % 2 === 1) {
        const div = rand(4, 8);
        const quot = rand(6, 12);
        const maxRem = div - 1;
        const dividend = div * quot + maxRem;
        question = `Một số khi chia cho ${div} thì được thương là ${quot} và số dư là số dư lớn nhất có thể. Số bị chia đó là:`;
        ({ options, correctIndex } = buildNumericOptions(dividend, [
          div * quot,
          dividend - 1,
          div * quot + div,
        ]));
        hint = `Số dư lớn nhất khi chia cho ${div} luôn là ${div} - 1 = ${maxRem}.`;
        explanation = `Số dư lớn nhất là ${maxRem}. Số bị chia = ${div} × ${quot} + ${maxRem} = ${dividend}.`;
      } else {
        const cap = rand(4, 7);
        const fullCars = rand(5, 9);
        const extra = rand(1, cap - 1);
        const people = fullCars * cap + extra;
        const needed = fullCars + 1;
        question = `Có ${people} học sinh đi dã ngoại bằng ô tô, mỗi xe chở được tối đa ${cap} học sinh. Hỏi cần ít nhất bao nhiêu xe ô tô để chở hết số học sinh đó?`;
        ({ options, correctIndex } = buildNumericOptions(
          needed,
          [fullCars, needed + 1, Math.max(1, fullCars - 1)],
          'xe'
        ));
        hint = `Thực hiện ${people} : ${cap}. Nếu còn dư bạn nào thì cần thêm 1 xe nữa nhé!`;
        explanation = `${people} : ${cap} = ${fullCars} (dư ${extra}). Cần thêm 1 xe cho ${extra} bạn còn lại, vậy cần ít nhất ${fullCars} + 1 = ${needed} (xe).`;
      }
    } else {
      const div = rand(3, 8);
      const quot = rand(4, 9);
      const rem = rand(1, div - 1);
      const dividend = div * quot + rem;
      question = `Thực hiện phép chia: ${dividend} : ${div} được thương và số dư là:`;
      ({ options, correctIndex } = buildUniqueOptions(
        `Thương ${quot}, dư ${rem}`,
        [
          `Thương ${quot + 1}, dư ${rem}`,
          `Thương ${quot}, dư ${rem + 1}`,
          `Thương ${Math.max(1, quot - 1)}, dư 0`,
        ]
      ));
      hint = `Bé tìm số lớn nhất chia hết cho ${div} mà nhỏ hơn ${dividend}, rồi tìm phần dư.`;
      explanation = `Vì ${div} × ${quot} = ${div * quot} và ${dividend} - ${div * quot} = ${rem} nên ${dividend} : ${div} = ${quot} (dư ${rem}).`;
    }
  }

  // 8. BẢNG NHÂN / BẢNG CHIA (2-9 hoặc 2, 3 chữ số)
  else if (
    normalized.includes('nhân') ||
    normalized.includes('chia') ||
    normalized.includes('phép nhân') ||
    normalized.includes('phép chia') ||
    normalized.includes('bảng nhân') ||
    normalized.includes('bảng chia')
  ) {
    categoryIcon = '🔢';
    stageName = `${stageLabel}: ${isAdv ? 'Cao thủ tính nhanh' : 'Siêu sao tính nhẩm'}`;

    if (normalized.includes('ba chữ số') || normalized.includes('hai chữ số')) {
      if (isAdv) {
        if (index % 2 === 1) {
          const num2 = rand(125, 295);
          const mult = rand(3, 4);
          const add = rand(45, 130);
          const res = num2 * mult + add;
          question = `Tính giá trị biểu thức: ${num2} × ${mult} + ${add} = ?`;
          ({ options, correctIndex } = buildNumericOptions(res, [
            res + 10,
            res - 20,
            num2 * mult,
          ]));
          hint = `Nhân trước: ${num2} × ${mult}, sau đó cộng với ${add}.`;
          explanation = `${num2} × ${mult} = ${num2 * mult}. Sau đó: ${num2 * mult} + ${add} = ${res}.`;
        } else {
          const mult = rand(3, 6);
          const quot = rand(115, 220);
          const dividend = mult * quot;
          const sub = rand(18, 55);
          const res = quot - sub;
          question = `Tính giá trị biểu thức: ${dividend} : ${mult} - ${sub} = ?`;
          ({ options, correctIndex } = buildNumericOptions(res, [
            quot,
            res + 10,
            Math.max(0, res - 10),
          ]));
          hint = `Thực hiện phép chia ${dividend} : ${mult} trước, rồi trừ đi ${sub}.`;
          explanation = `${dividend} : ${mult} = ${quot}. Sau đó: ${quot} - ${sub} = ${res}.`;
        }
      } else {
        if (index % 2 === 1) {
          const num2 = rand(102, 320);
          const mult = rand(2, 4);
          const prod = num2 * mult;
          question = `Tính: ${num2} × ${mult} = ?`;
          ({ options, correctIndex } = buildNumericOptions(prod, [
            prod + 10,
            prod - 20,
            prod + mult,
          ]));
          hint = `Bé nhân lần lượt từ phải sang trái: ${mult} nhân hàng đơn vị, chục, rồi đến trăm.`;
          explanation = `Ta đặt tính rồi tính: ${num2} × ${mult} = ${prod}.`;
        } else {
          const mult = rand(2, 5);
          const quot = rand(102, 230);
          const dividend = mult * quot;
          question = `Kết quả của phép tính ${dividend} : ${mult} là:`;
          ({ options, correctIndex } = buildNumericOptions(quot, [
            quot + 10,
            Math.max(1, quot - 10),
            quot + 2,
          ]));
          hint = `Bé chia lần lượt từ hàng cao nhất (trăm) đến hàng đơn vị.`;
          explanation = `Ta có: ${dividend} : ${mult} = ${quot}.`;
        }
      }
    } else {
      // Exact multiplication/division table detection (2–9)
      const baseNum = detectTableNumber(normalized);

      if (isAdv) {
        const subType = index % 3;
        if (subType === 0) {
          const k = rand(3, 9);
          const extra = rand(4, 19);
          const total = baseNum * k + extra;
          question = `Tìm số thích hợp điền vào chỗ trống: ${baseNum} × ? + ${extra} = ${total}`;
          ({ options, correctIndex } = buildNumericOptions(k, [k + 1, Math.max(1, k - 1), k + 2]));
          hint = `Trước hết tính ${baseNum} × ? = ${total} - ${extra}, sau đó chia cho ${baseNum}.`;
          explanation = `${baseNum} × ? = ${total} - ${extra} = ${baseNum * k}. Vậy ? = ${baseNum * k} : ${baseNum} = ${k}.`;
        } else if (subType === 1) {
          const k = rand(3, 8);
          const added = rand(3, 9);
          const total = baseNum * k + added;
          const pair = pick([
            { box: 'túi', item: 'quả cam' },
            { box: 'gói', item: 'cái kẹo' },
            { box: 'lọ', item: 'bông hoa' },
            { box: 'chồng', item: 'quyển truyện' },
          ]);
          question = `Có ${k} ${pair.box}, mỗi ${pair.box} có ${baseNum} ${pair.item} và bên ngoài còn lẻ ${added} ${pair.item}. Hỏi có tất cả bao nhiêu ${pair.item}?`;
          ({ options, correctIndex } = buildNumericOptions(
            total,
            [baseNum * k, total + baseNum, total - added + 1],
            pair.item
          ));
          hint = `Tính số ${pair.item} trong ${k} ${pair.box} (${baseNum} × ${k}), rồi cộng thêm ${added} ${pair.item} bên ngoài.`;
          explanation = `Trong ${k} ${pair.box} có: ${baseNum} × ${k} = ${baseNum * k} (${pair.item}). Tất cả có: ${baseNum * k} + ${added} = ${total} (${pair.item}).`;
        } else {
          const k = rand(3, 9);
          const dividend = baseNum * k;
          const extra = rand(1, baseNum - 1);
          const realTotal = dividend + extra;
          const unit = pick(['chiếc bánh', 'quyển vở', 'viên bi', 'bút chì']);
          question = `Cô có ${realTotal} ${unit} chia đều vào các túi, mỗi túi đúng ${baseNum} ${unit}. Hỏi cô chia được nhiều nhất mấy túi và còn thừa mấy ${unit}?`;
          ({ options, correctIndex } = buildUniqueOptions(
            `${k} túi, thừa ${extra}`,
            [
              `${k + 1} túi, thừa ${extra}`,
              `${k} túi, thừa ${extra === 1 ? 0 : extra - 1}`,
              `${Math.max(1, k - 1)} túi, thừa ${extra + baseNum}`,
            ]
          ));
          hint = `Nhẩm bảng nhân ${baseNum}: số nào gần ${realTotal} nhất mà không vượt quá ${realTotal}?`;
          explanation = `Vì ${baseNum} × ${k} = ${dividend} và ${realTotal} - ${dividend} = ${extra}, nên chia được ${k} túi và còn thừa ${extra} ${unit}.`;
        }
      } else {
        const subType = index % 3;
        if (subType === 0) {
          const k = rand(2, 9);
          const ans = baseNum * k;
          question = `Tính kết quả của phép tính: ${baseNum} × ${k} = ?`;
          ({ options, correctIndex } = buildNumericOptions(ans, [
            ans - baseNum > 0 ? ans - baseNum : ans + 2,
            ans + baseNum,
            ans + 1,
          ]));
          hint = `Bé nhớ lại bảng nhân ${baseNum}: ${baseNum} nhân ${k} bằng bao nhiêu nhé!`;
          explanation = `Ta có: ${baseNum} × ${k} = ${ans}.`;
        } else if (subType === 1) {
          const k = rand(2, 9);
          const dividend = baseNum * k;
          question = `Kết quả của phép chia: ${dividend} : ${baseNum} là:`;
          ({ options, correctIndex } = buildNumericOptions(k, [
            k + 1,
            k > 2 ? k - 1 : k + 3,
            k + 2,
          ]));
          hint = `Bé nhẩm xem: ${baseNum} nhân với mấy thì bằng ${dividend}?`;
          explanation = `Ta có: ${dividend} : ${baseNum} = ${k} (vì ${baseNum} × ${k} = ${dividend}).`;
        } else {
          const k = rand(3, 8);
          const total = baseNum * k;
          const objectName = pick(['hộp bút', 'gói bánh', 'túi táo', 'bình hoa']);
          const unit = pick(['chiếc bút', 'cái bánh', 'quả táo', 'bông hoa']);
          if (index % 2 === 1) {
            question = `Có ${k} ${objectName}, mỗi ${objectName} có ${baseNum} ${unit}. Hỏi có tất cả bao nhiêu ${unit}?`;
            ({ options, correctIndex } = buildNumericOptions(
              total,
              [total - baseNum, total + baseNum, k + baseNum],
              unit
            ));
            hint = `Muốn tìm tất cả, bé lấy số ${unit} trong 1 hộp nhân với số hộp: ${baseNum} × ${k}.`;
            explanation = `Có tất cả số ${unit} là: ${baseNum} × ${k} = ${total} (${unit}).`;
          } else {
            question = `Cô giáo có ${total} ${unit} chia đều cho các bạn, mỗi bạn được ${baseNum} ${unit}. Hỏi có bao nhiêu bạn được chia?`;
            ({ options, correctIndex } = buildNumericOptions(
              k,
              [k + 1, k > 2 ? k - 1 : k + 2, k + 3],
              'bạn'
            ));
            hint = `Bé lấy tổng số chia cho số phần mỗi bạn nhận được: ${total} : ${baseNum}.`;
            explanation = `Số bạn được chia là: ${total} : ${baseNum} = ${k} (bạn).`;
          }
        }
      }
    }
  }

  // 9. SỐ ĐẾN 1000, CỘNG TRỪ (Mặc định)
  else {
    categoryIcon = '💡';
    stageName = `${stageLabel}: ${isAdv ? 'Tư duy số học' : 'Toán hay lớp 3'}`;
    if (isAdv) {
      if (index % 2 === 1) {
        const a = rand(140, 320);
        const b = rand(110, 250);
        const c = rand(90, 220);
        const res = a + b - c;
        question = `Một kho gạo buổi sáng nhập ${a} kg, buổi chiều nhập thêm ${b} kg, rồi xuất bán ${c} kg. Hỏi trong kho còn lại bao nhiêu ki-lô-gam gạo?`;
        ({ options, correctIndex } = buildNumericOptions(
          res,
          [a + b, res + 10, Math.max(0, res - 10)],
          'kg'
        ));
        hint = `Bước 1: Cộng tổng số gạo nhập (${a} + ${b}). Bước 2: Trừ số gạo đã bán (${c}).`;
        explanation = `Tổng gạo nhập: ${a} + ${b} = ${a + b} kg. Còn lại: ${a + b} - ${c} = ${res} (kg).`;
      } else {
        const start = rand(120, 420);
        const step = pick([15, 20, 25, 30, 50]);
        const ans = start + step * 3;
        question = `Tìm số tiếp theo trong dãy số: ${start}, ${start + step}, ${start + step * 2}, ...`;
        ({ options, correctIndex } = buildNumericOptions(ans, [
          ans + step,
          ans - 5,
          start + step * 2 + 10,
        ]));
        hint = `Bé tìm quy luật tăng đều giữa hai số liên tiếp trong dãy nhé!`;
        explanation = `Mỗi số sau bằng số trước cộng thêm ${step}. Vậy số tiếp theo là: ${start + step * 2} + ${step} = ${ans}.`;
      }
    } else {
      if (index % 2 === 1) {
        const a = rand(150, 480);
        const b = rand(120, 390);
        const sum = a + b;
        question = `Tính tổng của hai số ${a} và ${b}:`;
        ({ options, correctIndex } = buildNumericOptions(sum, [sum - 10, sum + 10, sum - 1]));
        hint = `Bé cộng lần lượt từ hàng đơn vị, chục, đến trăm. Nhớ viết nhớ nếu có nhé!`;
        explanation = `Ta có: ${a} + ${b} = ${sum}.`;
      } else {
        const a = rand(450, 920);
        const b = rand(130, 380);
        const diff = a - b;
        question = `Tính hiệu của hai số ${a} và ${b}:`;
        ({ options, correctIndex } = buildNumericOptions(diff, [diff - 10, diff + 10, diff + 2]));
        hint = `Bé trừ từ phải sang trái: lấy ${a} trừ đi ${b}.`;
        explanation = `Ta có: ${a} - ${b} = ${diff}.`;
      }
    }
  }

  return {
    id: index,
    stageName,
    category: topic,
    categoryIcon,
    question,
    options,
    correctIndex,
    hint,
    explanation,
    difficulty,
  };
}

/**
 * Ngân hàng sinh câu hỏi Toán lớp 3 thông minh (Algorithmic Math Generator)
 * Bám sát 100% chương trình SGK Toán 3 (Kết nối tri thức với cuộc sống - Tập 1)
 * Hỗ trợ 2 cấp độ: 'basic' (Cơ bản) và 'advanced' (Nâng cao).
 */
export function getFallbackQuestionsForTopic(
  topic: string,
  count: number = 10,
  difficulty: DifficultyLevel = 'basic',
  excludeNormalized?: Set<string>
): Question[] {
  const questions: Question[] = [];
  const usedInBatch = new Set<string>();
  const isBlocked = (text: string) => {
    const key = normalizeQuestionText(text);
    return usedInBatch.has(key) || Boolean(excludeNormalized && excludeNormalized.has(key));
  };

  for (let i = 1; i <= count; i++) {
    let chosen: Question | null = null;
    for (let attempt = 0; attempt < 45; attempt++) {
      const candidate = generateSingleQuestion(topic, i + attempt, difficulty);
      candidate.id = i;
      if (!isBlocked(candidate.question)) {
        chosen = candidate;
        break;
      }
    }

    // Extra safety fallback if a super narrow topic pool was exhausted
    if (!chosen) {
      const altTopics = ['Ôn tập phép cộng, phép trừ trong phạm vi 1000', 'Biểu thức số', 'Ôn tập các số đến 1000'];
      for (let attempt = 0; attempt < 25; attempt++) {
        const altTopic = altTopics[attempt % altTopics.length];
        const candidate = generateSingleQuestion(altTopic, i + attempt, difficulty);
        candidate.id = i;
        candidate.category = topic;
        if (!isBlocked(candidate.question)) {
          chosen = candidate;
          break;
        }
      }
    }

    if (!chosen) {
      chosen = generateSingleQuestion(topic, i, difficulty);
      chosen.id = i;
    }

    usedInBatch.add(normalizeQuestionText(chosen.question));
    questions.push(chosen);
  }
  return questions;
}

/**
 * Sinh đề ôn tập tổng hợp từ danh sách các Chủ đề tùy chọn (từ 1 đến 6 chủ đề).
 * Phân bổ đều câu hỏi qua từng chủ đề đã chọn, không bỏ sót chủ đề nào và không trùng câu hỏi với 2 lần chơi gần nhất.
 */
export function getFallbackQuestionsForChapters(
  chapterIds: string[],
  count: number = 10,
  difficulty: DifficultyLevel = 'basic',
  excludeNormalized?: Set<string>
): Question[] {
  const selectedChapters = TOC.filter((c) => chapterIds.includes(c.id));
  if (selectedChapters.length === 0) {
    return getFallbackQuestionsForTopic('Ôn tập chung', count, difficulty, excludeNormalized);
  }

  const shuffledChapters = shuffle(selectedChapters);
  const questions: Question[] = [];
  const usedInBatch = new Set<string>();
  const lastLessonByChapter = new Map<string, string>();
  const isBlocked = (text: string) => {
    const key = normalizeQuestionText(text);
    return usedInBatch.has(key) || Boolean(excludeNormalized && excludeNormalized.has(key));
  };

  for (let i = 1; i <= count; i++) {
    const ch = shuffledChapters[(i - 1) % shuffledChapters.length];
    const lastLessonId = lastLessonByChapter.get(ch.id);
    const nonReviewLessons = ch.lessons.filter(
      (l) => !l.title.toLowerCase().includes('luyện tập chung')
    );
    const pool = nonReviewLessons.length > 0 ? nonReviewLessons : ch.lessons;
    const candidates = pool.filter((l) => l.id !== lastLessonId);
    const shortChTag = ch.title.match(/Chủ đề \d+/i)?.[0] || ch.title;

    let chosen: Question | null = null;
    let chosenLessonId = '';

    for (let attempt = 0; attempt < 45; attempt++) {
      const lesson = pick(
        attempt < 15 && candidates.length > 0 ? candidates : pool
      );
      const q = generateSingleQuestion(lesson.title, i + attempt, difficulty, shortChTag);
      q.id = i;
      q.category = `${shortChTag} · ${lesson.title.replace(/^Bài\s+\d+\.\s*/i, '')}`;
      if (!isBlocked(q.question)) {
        chosen = q;
        chosenLessonId = lesson.id;
        break;
      }
    }

    if (!chosen) {
      const fallbackPool = TOC.flatMap((c) => c.lessons);
      for (let attempt = 0; attempt < 25; attempt++) {
        const lesson = pick(fallbackPool);
        const q = generateSingleQuestion(lesson.title, i + attempt, difficulty, shortChTag);
        q.id = i;
        q.category = `${shortChTag} · ${lesson.title.replace(/^Bài\s+\d+\.\s*/i, '')}`;
        if (!isBlocked(q.question)) {
          chosen = q;
          chosenLessonId = lesson.id;
          break;
        }
      }
    }

    if (!chosen) {
      const lesson = pick(pool);
      chosen = generateSingleQuestion(lesson.title, i, difficulty, shortChTag);
      chosen.id = i;
      chosen.category = `${shortChTag} · ${lesson.title.replace(/^Bài\s+\d+\.\s*/i, '')}`;
      chosenLessonId = lesson.id;
    }

    lastLessonByChapter.set(ch.id, chosenLessonId);
    usedInBatch.add(normalizeQuestionText(chosen.question));
    questions.push(chosen);
  }

  return questions;
}
