import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, BookOpen, Swords, SlidersHorizontal } from 'lucide-react';
import { DifficultyLevel, GameMode } from '../types';
import { TOC } from '../data/toc';
import { sound } from '../utils/audio';

interface CustomReviewModalProps {
  isOpen: boolean;
  defaultDifficulty: DifficultyLevel;
  defaultMode?: GameMode;
  onClose: () => void;
  onStart: (params: {
    chapterIds: string[];
    difficulty: DifficultyLevel;
    questionCount: number;
    mode: GameMode;
  }) => void;
}

const CORE_CHAPTERS = TOC.slice(0, 6);

export const CustomReviewModal: React.FC<CustomReviewModalProps> = ({
  isOpen,
  defaultDifficulty,
  defaultMode = 'practice',
  onClose,
  onStart,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(['ch1', 'ch2']);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [questionCount, setQuestionCount] = useState<number>(10);

  useEffect(() => {
    if (isOpen) {
      setDifficulty(defaultDifficulty);
    }
  }, [isOpen, defaultDifficulty]);

  if (!isOpen) return null;

  const toggleChapter = (id: string) => {
    sound.playSelect();
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const selectPreset = (ids: string[]) => {
    sound.playSelect();
    setSelectedIds(ids);
  };

  const canStart = selectedIds.length >= 1;

  const handleLaunch = (mode: GameMode) => {
    if (!canStart) return;
    sound.playSelect();
    const sortedIds = CORE_CHAPTERS.map((c) => c.id).filter((id) =>
      selectedIds.includes(id)
    );
    onStart({
      chapterIds: sortedIds,
      difficulty,
      questionCount,
      mode,
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="bg-white rounded-3xl shadow-2xl border border-amber-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-review-title"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 id="custom-review-title" className="font-black text-lg md:text-xl leading-tight">
                  Ôn tập tùy chọn
                </h3>
                <p className="text-xs md:text-sm text-amber-50 font-semibold">
                  Chọn từ 1 đến 6 chủ đề bé muốn ôn tập chung
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-2 rounded-xl text-white/90 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 md:p-6 overflow-y-auto space-y-5 flex-1">
            {/* Quick Presets + Counter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-slate-800">
                Chọn chủ đề ôn tập:{' '}
                <span className="text-amber-600 tabular-nums">
                  {selectedIds.length} / 6
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectPreset(['ch1', 'ch2', 'ch3'])}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chủ đề 1–3
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset(['ch4', 'ch5', 'ch6'])}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chủ đề 4–6
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset(CORE_CHAPTERS.map((c) => c.id))}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chọn cả 6
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset([])}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* 6 Core Chapter Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CORE_CHAPTERS.map((ch, idx) => {
                const isSelected = selectedIds.includes(ch.id);
                const shortTitle = ch.title.replace(/^Chủ đề \d+:\s*/i, '');
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all duration-150 flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50 border-amber-500 text-slate-900 shadow-sm'
                        : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-amber-500 text-white'
                          : 'bg-white border-2 border-slate-300'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-700">
                        Chủ đề {idx + 1} · {ch.lessons.length} bài
                      </div>
                      <div className="text-sm font-bold text-slate-800 leading-snug mt-0.5">
                        {shortTitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Difficulty & Count Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              <div>
                <div className="text-xs font-extrabold text-slate-600 mb-2">
                  Cấp độ bài tập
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
                  Số lượng câu hỏi
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl">
                  {[10, 15, 20].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setQuestionCount(num);
                      }}
                      className={`py-2 px-2 rounded-xl text-sm font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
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

            {!canStart && (
              <p className="text-xs font-bold text-rose-600 text-center">
                Bé hãy chọn ít nhất 1 chủ đề để bắt đầu nhé!
              </p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 flex-shrink-0">
            <button
              type="button"
              disabled={!canStart}
              onClick={() => handleLaunch(defaultMode === 'battle' ? 'practice' : 'battle')}
              className={`px-5 py-3 rounded-2xl font-black text-sm md:text-base flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                canStart
                  ? defaultMode === 'battle'
                    ? 'bg-white border-2 border-sky-300 text-sky-700 hover:bg-sky-50 cursor-pointer'
                    : 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {defaultMode === 'battle' ? (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>Ôn tập thường</span>
                </>
              ) : (
                <>
                  <Swords className="w-4 h-4" />
                  <span>Thi đấu với Siêu lì</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!canStart}
              onClick={() => handleLaunch(defaultMode === 'battle' ? 'battle' : 'practice')}
              className={`px-6 py-3 rounded-2xl font-black text-sm md:text-base flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                canStart
                  ? defaultMode === 'battle'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md cursor-pointer'
                    : 'bg-sky-600 hover:bg-sky-700 text-white shadow-md cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {defaultMode === 'battle' ? (
                <>
                  <Swords className="w-4 h-4" />
                  <span>Bắt đầu đấu Siêu lì</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>Bắt đầu ôn tập</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
