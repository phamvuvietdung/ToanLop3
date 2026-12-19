import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Swords, Check, Trophy, Clock, Zap } from 'lucide-react';
import { DifficultyLevel, Lesson } from '../types';
import { TOC } from '../data/toc';
import { SieuLiAvatar } from './SieuLiAvatar';
import { sound } from '../utils/audio';

interface BattleSetupModalProps {
  isOpen: boolean;
  defaultDifficulty: DifficultyLevel;
  initialLesson?: Lesson | null;
  onClose: () => void;
  onStartBattle: (params: {
    lesson: Lesson;
    difficulty: DifficultyLevel;
    questionCount: number;
    selectedChapterIds?: string[];
  }) => void;
}

const CORE_CHAPTERS = TOC.slice(0, 6);

export const BattleSetupModal: React.FC<BattleSetupModalProps> = ({
  isOpen,
  defaultDifficulty,
  initialLesson,
  onClose,
  onStartBattle,
}) => {
  const [sourceType, setSourceType] = useState<'chapters' | 'lesson'>(
    initialLesson ? 'lesson' : 'chapters'
  );
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(
    CORE_CHAPTERS.map((c) => c.id)
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLesson?.id || TOC[0].lessons[0].id
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [questionCount, setQuestionCount] = useState<number>(10);

  useEffect(() => {
    if (isOpen) {
      setDifficulty(defaultDifficulty);
      if (initialLesson) {
        setSourceType('lesson');
        setSelectedLessonId(initialLesson.id);
      } else {
        setSourceType('chapters');
      }
    }
  }, [isOpen, defaultDifficulty, initialLesson]);

  if (!isOpen) return null;

  const allLessons = TOC.flatMap((c) =>
    c.lessons.map((l) => ({
      ...l,
      chapterShort: c.title.match(/Chủ đề \d+/i)?.[0] || c.title,
    }))
  );

  const toggleChapter = (id: string) => {
    sound.playSelect();
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canStart =
    sourceType === 'lesson'
      ? Boolean(selectedLessonId)
      : selectedChapterIds.length >= 1;

  const handleStart = () => {
    if (!canStart) return;
    sound.playBattleStart();

    if (sourceType === 'lesson') {
      const lesson = allLessons.find((l) => l.id === selectedLessonId) || allLessons[0];
      onStartBattle({
        lesson: { id: lesson.id, title: lesson.title },
        difficulty,
        questionCount,
      });
    } else {
      const sorted = CORE_CHAPTERS.map((c) => c.id).filter((id) =>
        selectedChapterIds.includes(id)
      );
      const nums = sorted.map((id) => id.replace('ch', '')).join(', ');
      onStartBattle({
        lesson: {
          id: `custom_${sorted.join('_')}`,
          title:
            sorted.length === 6
              ? 'Thi đấu tổng hợp (Chủ đề 1–6)'
              : `Thi đấu tùy chọn (Chủ đề ${nums})`,
        },
        difficulty,
        questionCount,
        selectedChapterIds: sorted,
      });
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="bg-white rounded-3xl shadow-2xl border border-rose-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="battle-setup-title"
        >
          {/* Arena Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-rose-600 to-orange-500 text-white flex items-center justify-between gap-4 flex-shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <div className="bg-white/95 rounded-2xl p-1 shadow-md flex-shrink-0">
                <SieuLiAvatar mood="smug" size="sm" />
              </div>
              <div className="min-w-0">
                <h3
                  id="battle-setup-title"
                  className="font-black text-xl md:text-2xl leading-tight flex items-center gap-2"
                >
                  <span>Thi đấu với Siêu lì</span>
                </h3>
                <p className="text-xs md:text-sm text-rose-50 font-semibold mt-0.5">
                  &ldquo;Tớ lì lắm đấy, cậu dám đấu Toán với tớ không?&rdquo;
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-2 rounded-xl text-white/90 hover:text-white hover:bg-white/20 transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 md:p-6 overflow-y-auto space-y-5 flex-1">
            {/* Compact Rules Row */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs font-bold text-slate-700 bg-rose-50/70 rounded-2xl p-3 border border-rose-100">
              <div className="flex flex-col items-center gap-1">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Đúng: +10 điểm</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Zap className="w-4 h-4 text-rose-500" />
                <span>Nhanh hơn &amp; đúng: +2 điểm</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>{difficulty === 'advanced' ? '35 giây / câu' : '25 giây / câu'}</span>
              </div>
            </div>

            {/* Source Mode Switch */}
            <div>
              <div className="text-xs font-extrabold text-slate-600 mb-2">
                Chọn nội dung thi đấu
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setSourceType('chapters');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    sourceType === 'chapters'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo chủ đề (1–6)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setSourceType('lesson');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    sourceType === 'lesson'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo 1 bài học
                </button>
              </div>
            </div>

            {/* Source Picker */}
            {sourceType === 'chapters' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-600">
                    Đã chọn <span className="text-rose-600 font-black tabular-nums">{selectedChapterIds.length}/6</span> chủ đề
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setSelectedChapterIds(CORE_CHAPTERS.map((c) => c.id));
                      }}
                      className="font-bold text-sky-700 hover:underline cursor-pointer"
                    >
                      Chọn cả 6
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setSelectedChapterIds([]);
                      }}
                      className="font-bold text-slate-500 hover:underline cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CORE_CHAPTERS.map((ch, idx) => {
                    const active = selectedChapterIds.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChapter(ch.id)}
                        className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2 ${
                          active
                            ? 'bg-rose-50 border-rose-500 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${
                            active
                              ? 'bg-rose-500 text-white'
                              : 'bg-white border border-slate-300'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <span className="text-xs font-extrabold truncate">
                          Chủ đề {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="battle-lesson-select"
                  className="block text-xs font-bold text-slate-600 mb-1.5"
                >
                  Chọn bài học trong SGK Toán 3
                </label>
                <select
                  id="battle-lesson-select"
                  value={selectedLessonId}
                  onChange={(e) => setSelectedLessonId(e.target.value)}
                  className="w-full p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 text-sm font-bold text-slate-800 focus:border-rose-500 focus:bg-white outline-none"
                >
                  {TOC.map((ch) => (
                    <optgroup key={ch.id} label={ch.title}>
                      {ch.lessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            {/* Difficulty & Length */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <div className="text-xs font-extrabold text-slate-600 mb-2">
                  Cấp độ (Độ khó của Siêu lì)
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSelect();
                      setDifficulty('basic');
                    }}
                    className={`py-2 px-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      difficulty === 'basic'
                        ? 'bg-white text-sky-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cơ bản
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSelect();
                      setDifficulty('advanced');
                    }}
                    className={`py-2 px-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      difficulty === 'advanced'
                        ? 'bg-white text-rose-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Nâng cao
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-extrabold text-slate-600 mb-2">
                  Số hiệp thi đấu
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl">
                  {[10, 15].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setQuestionCount(num);
                      }}
                      className={`py-2 px-3 rounded-xl text-sm font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                        questionCount === num
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {num} câu
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-2xl font-bold text-sm text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!canStart}
              onClick={handleStart}
              className={`px-7 py-3 rounded-2xl font-black text-base flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                canStart
                  ? 'bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 text-white shadow-md cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Swords className="w-5 h-5" />
              <span>Bắt đầu thi đấu</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
