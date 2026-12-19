import dotenv from "dotenv";
dotenv.config({ override: true });

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { getFallbackQuestionsForTopic, getFallbackQuestionsForChapters } from "./server/fallbackQuestions";
import { readServerHistory, writeServerHistory, ServerStudyRecord } from "./server/historyStorage";
import { readServerAdventureProfile, writeServerAdventureProfile, ServerAdventureProfile } from "./server/adventureStorage";
import { TOC } from "./src/data/toc";

function getAIClient(apiKey?: string) {
  const key = (apiKey && typeof apiKey === "string" ? apiKey.trim() : "") || process.env.GEMINI_API_KEY || "";
  if (!key) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// In-memory cache to save API quota for repeated topics
const topicCache = new Map<string, { timestamp: number; questions: any[] }>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const QUESTION_GENERATOR_SYSTEM_INSTRUCTION = `Bạn là giáo viên Toán lớp 3 nhiệt huyết, thân thiện của ứng dụng "Bé Giỏi Toán Lớp 3".

PHẠM VI KIẾN THỨC (CHUẨN SGK TOÁN 3 – TẬP 1, KẾT NỐI TRI THỨC VỚI CUỘC SỐNG):
Chỉ ra đề trong 7 chủ đề sau, không vượt chương trình:
1. Ôn tập và bổ sung (số đến 1000; cộng/trừ phạm vi 1000; tìm thành phần phép cộng/trừ; bảng nhân/chia 2, 3, 4, 5; hình học & đo lường cơ bản).
2. Bảng nhân, bảng chia (bảng nhân/chia 6, 7, 8, 9; tìm thành phần phép nhân/chia; một phần mấy).
3. Hình phẳng, hình khối (điểm ở giữa, trung điểm; hình tròn, tâm, bán kính, đường kính; góc vuông, góc không vuông; tam giác, tứ giác, chữ nhật, vuông; khối lập phương, khối hộp chữ nhật).
4. Phép nhân, phép chia trong phạm vi 100 (nhân/chia số có 2 chữ số cho số có 1 chữ số; gấp lên/giảm đi một số lần; chia hết, chia có dư; bài toán giải bằng 2 bước tính).
5. Đơn vị đo (mi-li-mét, gam, mi-li-lít, nhiệt độ °C).
6. Phép nhân, phép chia trong phạm vi 1000 (nhân/chia số có 3 chữ số với/cho số có 1 chữ số; biểu thức số; so sánh số lớn gấp mấy lần số bé).
7. Ôn tập học kì 1 (tổng hợp các chủ đề 1–6).

QUY TẮC RA ĐỀ BẮT BUỘC:
1. Đúng trọng tâm: Bài học về bảng nhân/chia nào (VD: bảng 4) thì TẤT CẢ câu hỏi phải bám sát chính xác bảng đó, không nhầm sang bảng khác. Với ôn tập tổng hợp nhiều chủ đề, phân bổ đều qua tất cả chủ đề được chọn và không ra ngoài danh sách.
2. Đa dạng & không trùng lặp: Dùng số liệu ngẫu nhiên hợp lý, kết hợp tính nhẩm nhanh và bài toán đố có lời văn gắn thực tế đời sống. Tuyệt đối không lặp lại câu hỏi trong danh sách loại trừ (nếu có).
3. Chính xác tuyệt đối: Tự kiểm tra lại phép tính, đơn vị đo và vị trí correctIndex (0, 1, 2 hoặc 3) trước khi trả lời.
4. Ngôn ngữ & định dạng: Tiếng Việt chuẩn ngữ pháp, ngắn gọn, dễ hiểu với học sinh 8–9 tuổi. Mảng options có đúng 4 chuỗi KHÁC NHAU (ghi rõ đơn vị nếu có). categoryIcon chỉ dùng 1 emoji phù hợp.
5. Gợi ý & lời giải: hint hướng dẫn từng bước, khơi gợi tư duy và tuyệt đối không nói thẳng đáp án. explanation trình bày lời giải chi tiết, rõ phép tính và đáp số.`;

async function generateWithGemini(
  topic: string,
  count: number,
  modelName: string,
  apiKey?: string,
  difficulty: "basic" | "advanced" = "basic",
  selectedChapterIds?: string[],
  excludeQuestions?: string[]
) {
  const excludeBlock =
    Array.isArray(excludeQuestions) && excludeQuestions.length > 0
      ? `\n\nDANH SÁCH CÂU HỎI ĐÃ DÙNG GẦN ĐÂY (TUYỆT ĐỐI KHÔNG LẶP LẠI):\n${excludeQuestions
          .slice(0, 30)
          .map((q) => `- ${q}`)
          .join("\n")}`
      : "";
  const difficultyGuide =
    difficulty === "advanced"
      ? `CẤP ĐỘ: NÂNG CAO (Thử thách tư duy cho học sinh khá giỏi lớp 3)
- Ưu tiên bài toán có lời văn 2–3 bước tính, tìm thành phần chưa biết kết hợp phép tính, bài toán ngược (VD: biết chu vi tìm cạnh, biết số dư lớn nhất tìm số bị chia), biểu thức có dấu ngoặc hoặc quy luật dãy số.
- Số liệu hợp lý trong phạm vi chương trình Toán lớp 3 HK1, phương án nhiễu thông minh.`
      : `CẤP ĐỘ: CƠ BẢN (Bám sát SGK Toán 3 Tập 1)
- Câu hỏi rõ ràng, ngắn gọn, dễ hiểu, giúp học sinh nắm chắc kiến thức nền tảng của bài học.
- Kết hợp câu hỏi tính nhẩm nhanh và bài toán lời văn 1 bước đơn giản gắn với thực tế.`;

  let prompt = "";
  if (Array.isArray(selectedChapterIds) && selectedChapterIds.length > 0) {
    const selectedTitles = TOC.filter((c) => selectedChapterIds.includes(c.id))
      .map((c) => `- ${c.title}`)
      .join("\n");

    prompt = `Tạo chính xác ${count} câu hỏi trắc nghiệm ÔN TẬP TỔNG HỢP.

DANH SÁCH CÁC CHỦ ĐỀ ĐƯỢC CHỌN (phân bổ đều qua tất cả chủ đề này):
${selectedTitles}

${difficultyGuide}

Ghi chú trường dữ liệu: id từ 1 đến ${count}; stageName kèm chủ đề (VD: "Chủ đề 2 · Câu 1"); category ghi tên ngắn gọn chủ đề/dạng toán.${excludeBlock}`;
  } else {
    prompt = `Tạo chính xác ${count} câu hỏi trắc nghiệm cho bài học: "${topic}".

${difficultyGuide}

Ghi chú trường dữ liệu: id từ 1 đến ${count}; stageName ngắn gọn, thú vị (VD: "Màn 1: Thử tài tính nhẩm"); category là "${topic}".${excludeBlock}`;
  }

  const ai = getAIClient(apiKey);
  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    config: {
      systemInstruction: QUESTION_GENERATOR_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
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
          required: ["id", "stageName", "category", "categoryIcon", "question", "options", "correctIndex", "hint", "explanation"],
        },
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Không nhận được phản hồi từ AI");
  }
  return JSON.parse(text);
}

function is429Error(err: any): boolean {
  if (!err) return false;
  if (err.status === 429) return true;
  const raw = `${err?.message || ""} ${err?.statusText || ""} ${JSON.stringify(err || {})}`.toLowerCase();
  return (
    raw.includes("429") ||
    raw.includes("resource_exhausted") ||
    raw.includes("quota exceeded") ||
    raw.includes("too many requests") ||
    raw.includes("rate limit") ||
    raw.includes("quota")
  );
}

function isInvalidKeyError(err: any): boolean {
  if (!err) return false;
  if (err.status === 401 || err.status === 403) return true;
  const raw = `${err?.message || ""} ${JSON.stringify(err || {})}`.toLowerCase();
  return (
    (err.status === 400 && raw.includes("key")) ||
    raw.includes("api_key_invalid") ||
    raw.includes("api key not valid") ||
    raw.includes("permission_denied")
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.post("/api/generate-questions-by-topic", async (req, res) => {
    const {
      topic,
      count = 10,
      forceRefresh = false,
      apiKey,
      difficulty = "basic",
      selectedChapterIds,
      excludeQuestions,
    } = req.body;
    const safeDifficulty: "basic" | "advanced" = difficulty === "advanced" ? "advanced" : "basic";
    const safeChapters: string[] | undefined =
      Array.isArray(selectedChapterIds) && selectedChapterIds.length > 0
        ? selectedChapterIds.filter((id: any) => typeof id === "string")
        : undefined;
    const safeExcludeList: string[] = Array.isArray(excludeQuestions)
      ? excludeQuestions.filter((q: any) => typeof q === "string" && q.trim().length > 0)
      : [];
    const excludeNormalized = new Set<string>(
      safeExcludeList.map((q) =>
        q.toLowerCase().replace(/\s+/g, " ").replace(/[.,;:!?()[\]{}"'“”]/g, "").trim()
      )
    );

    if (!topic && !safeChapters) {
      return res.status(400).json({ error: "Thiếu thông tin chủ đề (topic)" });
    }

    const effectiveKey = (apiKey && typeof apiKey === "string" ? apiKey.trim() : "") || process.env.GEMINI_API_KEY || "";
    if (!effectiveKey) {
      const fallback = safeChapters
        ? getFallbackQuestionsForChapters(safeChapters, count, safeDifficulty, excludeNormalized)
        : getFallbackQuestionsForTopic(topic, count, safeDifficulty, excludeNormalized);
      return res.json({
        questions: fallback,
        notice: "Đang học với Bộ đề thông minh chuẩn SGK Toán 3 (Miễn phí & không cần API Key).",
        source: "smart_standard",
      });
    }

    // Check cache first only when no exclusions are requested
    const keyFingerprint = effectiveKey.slice(-6);
    const chapterKey = safeChapters ? [...safeChapters].sort().join(",") : "";
    const cacheKey = `${keyFingerprint}_${(topic || "").trim()}_${count}_${safeDifficulty}_${chapterKey}`;
    const cached = topicCache.get(cacheKey);
    if (!forceRefresh && safeExcludeList.length === 0 && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return res.json({ questions: cached.questions, fromCache: true });
    }

    // Attempt 1: Fast stable model gemini-3.8-flash per gemini-api skill
    try {
      const questions = await generateWithGemini(
        topic || "Ôn tập tùy chọn",
        count,
        "gemini-3.8-flash",
        effectiveKey,
        safeDifficulty,
        safeChapters,
        safeExcludeList
      );
      topicCache.set(cacheKey, { timestamp: Date.now(), questions });
      return res.json({ questions });
    } catch (errPrimary: any) {
      console.warn(`[Gemini API] Lỗi tạo câu hỏi:`, errPrimary?.status, errPrimary?.message);

      // Check 429 quota exhausted error immediately
      if (is429Error(errPrimary)) {
        return res.status(429).json({
          error: "API Key hiện tại đã hết hạn mức (lỗi 429). Vui lòng nhập hoặc đổi sang API Key khác để tiếp tục!",
          code: 429,
        });
      }

      // Check invalid key
      if (isInvalidKeyError(errPrimary)) {
        return res.status(401).json({
          error: "API Key không hợp lệ hoặc đã bị vô hiệu hóa. Vui lòng kiểm tra và nhập lại API Key!",
          code: 401,
        });
      }

      // Attempt fallback model gemini-3.1-flash-lite if temporary model glitch
      try {
        const questions = await generateWithGemini(
          topic || "Ôn tập tùy chọn",
          count,
          "gemini-3.1-flash-lite",
          effectiveKey,
          safeDifficulty,
          safeChapters,
          safeExcludeList
        );
        topicCache.set(cacheKey, { timestamp: Date.now(), questions });
        return res.json({ questions, fallbackModelUsed: true });
      } catch (errSecondary: any) {
        console.warn("[Gemini API] Lỗi model dự phòng:", errSecondary?.status, errSecondary?.message);

        if (is429Error(errSecondary)) {
          return res.status(429).json({
            error: "API Key hiện tại đã hết hạn mức (lỗi 429). Vui lòng nhập hoặc đổi sang API Key khác để tiếp tục!",
            code: 429,
          });
        }

        if (isInvalidKeyError(errSecondary)) {
          return res.status(401).json({
            error: "API Key không hợp lệ hoặc đã bị vô hiệu hóa. Vui lòng kiểm tra và nhập lại API Key!",
            code: 401,
          });
        }

        return res.status(500).json({
          error: errSecondary?.message || errPrimary?.message || "Không thể tạo câu hỏi lúc này. Vui lòng thử lại sau!",
          code: 500,
        });
      }
    }
  });

  app.post("/api/test-api-key", async (req, res) => {
    const { apiKey } = req.body;
    const key = (apiKey && typeof apiKey === "string" ? apiKey.trim() : "") || process.env.GEMINI_API_KEY || "";
    if (!key) {
      return res.status(400).json({ valid: false, message: "Vui lòng nhập API key" });
    }

    try {
      const ai = new GoogleGenAI({ apiKey: key });
      await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: "1+1=",
      });
      return res.json({ valid: true, message: "Khóa API Gemini hợp lệ 100%!" });
    } catch (err: any) {
      const raw = `${err?.message || ""} ${JSON.stringify(err || {})}`.toLowerCase();
      if (raw.includes("429") || raw.includes("quota") || raw.includes("resource_exhausted")) {
        return res.status(429).json({ valid: false, message: "Khóa đúng nhưng hiện hết hạn mức (429)" });
      }
      return res.status(400).json({ valid: false, message: "Khóa API không hợp lệ hoặc chưa được kích hoạt" });
    }
  });

  // History sync endpoints to preserve study history across deploys & browsers
  app.get("/api/history", (req, res) => {
    try {
      const history = readServerHistory();
      return res.json({ history });
    } catch (err: any) {
      return res.status(500).json({ error: "Không thể lấy lịch sử", history: [] });
    }
  });

  app.post("/api/history", (req, res) => {
    try {
      const record: ServerStudyRecord = req.body;
      if (!record || !record.lessonId) {
        return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
      }
      const history = readServerHistory();
      // Deduplicate by ID
      const existingIdx = history.findIndex((h) => h.id === record.id);
      let updated: ServerStudyRecord[];
      if (existingIdx >= 0) {
        history[existingIdx] = record;
        updated = history;
      } else {
        updated = [record, ...history].slice(0, 100);
      }
      writeServerHistory(updated);
      return res.json({ success: true, history: updated });
    } catch (err: any) {
      return res.status(500).json({ error: "Không thể lưu lịch sử" });
    }
  });

  app.post("/api/history/sync", (req, res) => {
    try {
      const { localHistory } = req.body;
      const serverHistory = readServerHistory();
      
      const recordMap = new Map<string, ServerStudyRecord>();
      
      // Load server records first
      for (const r of serverHistory) {
        recordMap.set(r.id, r);
      }
      // Merge client records
      if (Array.isArray(localHistory)) {
        for (const r of localHistory) {
          if (r && r.id && (!recordMap.has(r.id) || (r.timestamp || 0) > (recordMap.get(r.id)!.timestamp || 0))) {
            recordMap.set(r.id, r);
          }
        }
      }

      const merged = Array.from(recordMap.values())
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        .slice(0, 100);

      writeServerHistory(merged);
      return res.json({ success: true, history: merged });
    } catch (err: any) {
      return res.status(500).json({ error: "Không thể đồng bộ lịch sử" });
    }
  });

  app.delete("/api/history", (req, res) => {
    try {
      writeServerHistory([]);
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ error: "Không thể xóa lịch sử" });
    }
  });

  // Adventure game profile sync endpoints
  app.get("/api/adventure", (req, res) => {
    try {
      const profile = readServerAdventureProfile();
      return res.json({ profile });
    } catch {
      return res.status(500).json({ error: "Không thể tải hồ sơ phiêu lưu", profile: null });
    }
  });

  app.post("/api/adventure", (req, res) => {
    try {
      const profile: ServerAdventureProfile = req.body;
      if (!profile || !profile.initialized || typeof profile.name !== "string") {
        return res.status(400).json({ error: "Hồ sơ phiêu lưu không hợp lệ" });
      }
      writeServerAdventureProfile(profile);
      return res.json({ success: true, profile });
    } catch {
      return res.status(500).json({ error: "Không thể lưu hồ sơ phiêu lưu" });
    }
  });

  app.post("/api/adventure/sync", (req, res) => {
    try {
      const { localProfile } = req.body as { localProfile?: ServerAdventureProfile | null };
      const serverProfile = readServerAdventureProfile();

      let chosen: ServerAdventureProfile | null = serverProfile;
      if (localProfile && localProfile.initialized) {
        if (!serverProfile || (localProfile.updatedAt || 0) >= (serverProfile.updatedAt || 0)) {
          chosen = localProfile;
          writeServerAdventureProfile(localProfile);
        }
      }
      return res.json({ success: true, profile: chosen });
    } catch {
      return res.status(500).json({ error: "Không thể đồng bộ hồ sơ phiêu lưu" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
  });
}

startServer();
