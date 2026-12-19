import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Coins,
  Heart,
  KeyRound,
  Lightbulb,
  Shield,
  Sparkles,
  Infinity as InfinityIcon,
  RotateCcw,
} from 'lucide-react';
import {
  AdventureMonster,
  AdventureProfile,
  AdventureZone,
  DifficultyLevel,
  Question,
} from '../../types';
import { computeEquipmentStats } from '../../utils/adventureStorage';
import { classifyQuestionTiming } from '../../utils/questionClassifier';
import { HeroAvatar, HeroPose } from './HeroAvatar';
import { MonsterSprite } from './MonsterSprite';
import { sound } from '../../utils/audio';
import forestBg from '../../assets/images/adventure_stage_forest_1797671751698.jpg';
import castleBg from '../../assets/images/adventure_stage_castle_1797671753086.jpg';

export interface StageRunSummary {
  coinsEarned: number;
  baseCoins: number;
  speedBonusCount: number;
  firstTryCorrectCount: number;
  totalEncounters: number;
  heartsRemaining: number;
  doubleCoinUsed: boolean;
}

interface AdventureStageViewProps {
  profile: AdventureProfile;
  zone: AdventureZone;
  questions: Question[];
  difficulty: DifficultyLevel;
  doubleCoinActive: boolean;
  onUseConsumable: (key: 'potion' | 'hintKey') => boolean;
  onStageComplete: (summary: StageRunSummary) => void;
  onExitToMap: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const MAX_HEARTS = 3;

export const AdventureStageView: React.FC<AdventureStageViewProps> = ({
  profile,
  zone,
  questions,
  difficulty,
  doubleCoinActive,
  onUseConsumable,
  onStageComplete,
  onExitToMap,
}) => {
  const encounters = useMemo<AdventureMonster[]>(() => {
    const selectedMonsters = zone.monsters.slice(0, Math.max(0, questions.length - 1));
    return [...selectedMonsters, zone.boss].slice(0, questions.length);
  }, [zone, questions.length]);

  const equipStats = useMemo(() => computeEquipmentStats(profile), [profile]);
  const diffMultiplier = difficulty === 'advanced' ? 1.5 : 1;

  const [stageIdx, setStageIdx] = useState(0);
  const [phase, setPhase] = useState<'moving' | 'encounter' | 'cleared_step'>('moving');
  const [heroPose, setHeroPose] = useState<HeroPose>('walk');
  const [monsterState, setMonsterState] = useState<'idle' | 'hurt' | 'defeated' | 'opened'>('idle');
  const [heroOffsetPct, setHeroOffsetPct] = useState(6);

  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [shieldsLeft, setShieldsLeft] = useState(equipStats.shieldChargesPerRun);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [baseCoinsTotal, setBaseCoinsTotal] = useState(0);
  const [speedBonusCount, setSpeedBonusCount] = useState(0);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);

  const [wrongOptionIndices, setWrongOptionIndices] = useState<number[]>([]);
  const [resolvedCorrectIndex, setResolvedCorrectIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [floatingCoinText, setFloatingCoinText] = useState<string | null>(null);
  const [needsRecovery, setNeedsRecovery] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const stepTimerRef = useRef<number | null>(null);
  const actionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current !== null) {
        window.clearTimeout(stepTimerRef.current);
      }
      actionTimersRef.current.forEach((id) => window.clearTimeout(id));
      actionTimersRef.current = [];
    };
  }, []);
  const currentQuestion = questions[stageIdx];
  const currentMonster = encounters[stageIdx];
  const timing = useMemo(
    () => (currentQuestion ? classifyQuestionTiming(currentQuestion) : null),
    [currentQuestion]
  );

  // Trigger walking transition into each obstacle
  useEffect(() => {
    setPhase('moving');
    setHeroPose('walk');
    setMonsterState('idle');
    setHeroOffsetPct(6);
    setWrongOptionIndices([]);
    setResolvedCorrectIndex(null);
    setShowHint(false);
    setFeedbackMessage(null);
    setFloatingCoinText(null);
    setTimeLeft(null);

    const startWalk = window.setTimeout(() => {
      sound.playStep();
      setHeroOffsetPct(26);
    }, 60);

    const arrive = window.setTimeout(() => {
      setPhase('encounter');
      setHeroPose('idle');
      if (timing?.isMentalMath && timing.timeLimitSec) {
        setTimeLeft(timing.timeLimitSec);
      }
    }, 820);

    stepTimerRef.current = arrive;
    return () => {
      window.clearTimeout(startWalk);
      window.clearTimeout(arrive);
    };
  }, [stageIdx, timing?.isMentalMath, timing?.timeLimitSec]);

  // Gentle speed-bonus countdown ONLY for mental math questions
  useEffect(() => {
    if (phase !== 'encounter' || resolvedCorrectIndex !== null || needsRecovery) return;
    if (!timing?.isMentalMath || timeLeft === null || timeLeft <= 0) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, resolvedCorrectIndex, needsRecovery, timing?.isMentalMath, timeLeft]);

  const handleSelectOption = (optionIdx: number) => {
    if (phase !== 'encounter' || resolvedCorrectIndex !== null || needsRecovery) return;
    if (wrongOptionIndices.includes(optionIdx) || !currentQuestion || !currentMonster) return;

    const isCorrect = optionIdx === currentQuestion.correctIndex;

    if (isCorrect) {
      const isFirstTry = wrongOptionIndices.length === 0;
      const gotSpeedBonus = Boolean(timing?.isMentalMath && timeLeft !== null && timeLeft > 0);
      const isBoss = Boolean(currentMonster.isBoss);
      const isChest = Boolean(currentMonster.isChest);

      const base = isBoss ? 40 : isChest ? 35 : 15;
      const speedBonus = gotSpeedBonus ? 8 : 0;
      const firstTryBonus = isFirstTry ? 5 : 0;
      const equipBonus = equipStats.bonusCoinsPerCorrect;
      const rawTotal = Math.round((base + speedBonus + firstTryBonus + equipBonus) * diffMultiplier);
      const finalGain = doubleCoinActive ? rawTotal * 2 : rawTotal;

      setResolvedCorrectIndex(optionIdx);
      setPhase('cleared_step');
      setHeroPose('attack');
      setHeroOffsetPct(42);
      setMonsterState(isChest ? 'opened' : 'hurt');

      if (isChest) {
        sound.playChestOpen();
      } else {
        sound.playAttack();
        actionTimersRef.current.push(window.setTimeout(() => sound.playCoin(), 140));
      }

      actionTimersRef.current.push(
        window.setTimeout(() => {
          setHeroPose('celebrate');
          if (!isChest) setMonsterState('defeated');
        }, 360)
      );

      setCoinsEarned((c) => c + finalGain);
      setBaseCoinsTotal((c) => c + base);
      if (gotSpeedBonus) setSpeedBonusCount((s) => s + 1);
      if (isFirstTry) setFirstTryCorrectCount((f) => f + 1);

      setFloatingCoinText(`+${finalGain} xu`);
      setFeedbackMessage(
        isChest
          ? `Tuyệt vời! Bé mở được rương kho báu và nhận ${finalGain} xu vàng!`
          : isBoss
          ? `Chiến thắng! Bé đã hạ gục ${currentMonster.name} (+${finalGain} xu)!`
          : `Chính xác! Bé vượt qua ${currentMonster.name} (+${finalGain} xu${gotSpeedBonus ? ', có thưởng tốc độ' : ''})!`
      );
    } else {
      // Wrong answer: gentle retry without losing earlier progress
      setWrongOptionIndices((prev) => [...prev, optionIdx]);
      setHeroPose('hit');
      actionTimersRef.current.push(window.setTimeout(() => setHeroPose('idle'), 350));

      if (shieldsLeft > 0) {
        sound.playShieldBlock();
        setShieldsLeft((s) => s - 1);
        setFeedbackMessage('Khiên bảo vệ đã đỡ cho bé! Bé đọc lại đề và chọn đáp án khác nhé.');
      } else {
        sound.playIncorrect();
        const nextHearts = Math.max(0, hearts - 0.5);
        setHearts(nextHearts);
        if (nextHearts <= 0) {
          setNeedsRecovery(true);
          setFeedbackMessage('Bé đã hết tim rồi, hãy hồi phục để tiếp tục chinh phục chặng này nhé!');
        } else {
          setFeedbackMessage('Chưa đúng rồi, không sao đâu! Bé thử tính lại hoặc bấm Gợi ý nhé.');
        }
      }
    }
  };

  const handleUseHint = () => {
    if (showHint) return;
    if (profile.consumables.hintKey > 0) {
      const ok = onUseConsumable('hintKey');
      if (ok) {
        sound.playHint();
        setShowHint(true);
        setFeedbackMessage('Đã dùng 1 Chìa khóa gợi ý! Bé đọc kỹ mẹo giải nhé.');
        return;
      }
    }
    // Always let kids read hint freely when out of keys so they don't get stuck
    sound.playHint();
    setShowHint(true);
  };

  const handleUsePotion = () => {
    if (hearts >= MAX_HEARTS && !needsRecovery) return;
    const ok = onUseConsumable('potion');
    if (ok) {
      sound.playCorrect();
      setHearts((h) => Math.min(MAX_HEARTS, h + 1));
      setNeedsRecovery(false);
      setFeedbackMessage('Đã uống Bình thuốc hồi tim! Bé lại tràn đầy năng lượng rồi!');
    }
  };

  const handleFreeRecover = () => {
    sound.playCorrect();
    setHearts(2);
    setNeedsRecovery(false);
    setFeedbackMessage('Chú Gấu đã cổ vũ hồi sức cho bé! Mình thử lại câu này nhé!');
  };

  const handleNextStep = () => {
    sound.playSelect();
    if (stageIdx >= encounters.length - 1) {
      onStageComplete({
        coinsEarned,
        baseCoins: baseCoinsTotal,
        speedBonusCount,
        firstTryCorrectCount,
        totalEncounters: encounters.length,
        heartsRemaining: hearts,
        doubleCoinUsed: doubleCoinActive,
      });
    } else {
      setStageIdx((i) => i + 1);
    }
  };

  if (!currentQuestion || !currentMonster) return null;

  const backdropUrl = zone.backdrop === 'castle' ? castleBg : forestBg;
  const progressPct = Math.round(((stageIdx + (resolvedCorrectIndex !== null ? 1 : 0)) / encounters.length) * 100);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      {/* Top Compact HUD */}
      <div className="bg-white/95 rounded-2xl border-2 border-amber-200 shadow-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onExitToMap();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs md:text-sm flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bản đồ</span>
          </button>

          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-500 truncate">
              {zone.name}
            </div>
            <div className="text-sm font-black text-slate-800 tabular-nums">
              Chặng {stageIdx + 1}/{encounters.length}
              {currentMonster.isBoss && ' · Boss cuối'}
              {currentMonster.isChest && ' · Rương báu'}
            </div>
          </div>
        </div>

        {/* Vital Stats */}
        <div className="flex flex-wrap items-center gap-3 md:gap-4 text-xs md:text-sm font-black tabular-nums">
          <div className="inline-flex items-center gap-1 text-rose-600" title="Sinh lực">
            {[1, 2, 3].map((idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 md:w-5 md:h-5 ${
                  hearts >= idx
                    ? 'fill-rose-500 text-rose-500'
                    : hearts >= idx - 0.5
                    ? 'fill-rose-200 text-rose-500'
                    : 'text-slate-300'
                }`}
              />
            ))}
            <span className="ml-0.5 text-slate-700">{hearts}/{MAX_HEARTS}</span>
          </div>

          <div className="inline-flex items-center gap-1 text-sky-700" title="Khiên chắn">
            <Shield className="w-4 h-4" />
            <span>{shieldsLeft}</span>
          </div>

          <div className="inline-flex items-center gap-1 text-amber-700" title="Xu kiếm được">
            <Coins className="w-4 h-4 text-amber-500" />
            <span>+{coinsEarned}</span>
          </div>

          {doubleCoinActive && (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-black">
              <Sparkles className="w-4 h-4" />
              <span>×2 xu</span>
            </span>
          )}
        </div>
      </div>

      {/* Linear Progress */}
      <div className="w-full h-2.5 bg-white/80 rounded-full overflow-hidden border border-sky-200">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 2D Side-Scrolling Stage */}
      <div className="relative w-full aspect-[16/6.6] min-h-[200px] max-h-[300px] rounded-3xl overflow-hidden border-2 border-sky-200 shadow-lg bg-sky-200">
        <img
          src={backdropUrl}
          alt={zone.name}
          className="w-full h-full object-cover object-bottom select-none"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: zone.tintOverlay }} />

        {/* Stage Milestone Dots along top */}
        <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
          <span className="px-3 py-1 rounded-xl bg-white/90 text-xs font-black text-slate-800 shadow-sm">
            {profile.name}
          </span>
          <span className="px-3 py-1 rounded-xl bg-slate-900/75 text-xs font-black text-white shadow-sm">
            {currentMonster.name}
          </span>
        </div>

        {/* Hero Character */}
        <div
          className="absolute bottom-3 md:bottom-5 transition-all duration-700 ease-out"
          style={{ left: `${heroOffsetPct}%` }}
        >
          <div className={heroPose === 'walk' ? 'animate-bounce' : heroPose === 'celebrate' ? 'animate-bounce-slow' : ''}>
            <HeroAvatar
              appearance={profile.appearance}
              equipped={profile.equipped}
              pose={heroPose}
              size={112}
              className="md:scale-110 origin-bottom"
            />
          </div>
        </div>

        {/* Floating coin gain text */}
        {floatingCoinText && (
          <div className="absolute right-[24%] top-[20%] px-3 py-1 rounded-xl bg-amber-400 text-amber-950 font-black text-base shadow-lg animate-bounce tabular-nums">
            {floatingCoinText}
          </div>
        )}

        {/* Monster / Treasure Chest / Boss */}
        <div className="absolute bottom-3 md:bottom-5 right-[10%] md:right-[14%]">
          <MonsterSprite
            monster={currentMonster}
            state={monsterState}
            size={currentMonster.isBoss ? 132 : 112}
            className="md:scale-110 origin-bottom"
          />
        </div>
      </div>

      {/* Recovery Overlay Modal inside stage if hearts hit 0 */}
      {needsRecovery ? (
        <div className="bg-white rounded-3xl border-2 border-rose-200 shadow-xl p-6 text-center space-y-4">
          <h3 className="text-xl md:text-2xl font-black text-slate-800">
            Cần tiếp thêm năng lượng rồi bé ơi!
          </h3>
          <p className="text-sm font-semibold text-slate-600">
            Bé đã đi tới chặng {stageIdx + 1}/{encounters.length}. Hãy hồi tim để vượt qua {currentMonster.name} ngay nhé!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {profile.consumables.potion > 0 && (
              <button
                type="button"
                onClick={handleUsePotion}
                className="px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-white" />
                <span>Dùng Bình hồi tim (Còn {profile.consumables.potion})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleFreeRecover}
              className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Gấu cổ vũ · Hồi 2 tim và thử lại</span>
            </button>
          </div>
        </div>
      ) : (
        /* Obstacle Math Challenge Card */
        <div className="bg-white rounded-3xl border-2 border-sky-200 shadow-xl p-5 md:p-6 space-y-4">
          {/* Encounter Header & Smart Timing Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="text-xs md:text-sm font-bold text-slate-600">
              <span className="text-slate-900 font-black">{currentMonster.name}:</span>{' '}
              “{currentMonster.taunt}”
            </div>

            {timing?.isMentalMath ? (
              <div className="flex items-center gap-2 text-xs font-extrabold whitespace-nowrap tabular-nums shrink-0">
                <Clock className={`w-4 h-4 ${timeLeft !== null && timeLeft > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                {timeLeft !== null && timeLeft > 0 ? (
                  <span className="text-amber-700">
                    Thưởng tốc độ: {timeLeft}s
                  </span>
                ) : (
                  <span className="text-slate-500">
                    Hết thưởng tốc độ · Bé cứ làm tiếp nhé!
                  </span>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0">
                <InfinityIcon className="w-4 h-4" />
                <span>Không giới hạn thời gian · Bé tính nháp nhé!</span>
              </div>
            )}
          </div>

          {/* Gentle countdown bar for mental math only */}
          {timing?.isMentalMath && timing.timeLimitSec && resolvedCorrectIndex === null && (
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 linear ${
                  (timeLeft ?? 0) > 6 ? 'bg-amber-400' : 'bg-orange-400'
                }`}
                style={{ width: `${Math.max(0, ((timeLeft ?? 0) / timing.timeLimitSec) * 100)}%` }}
              />
            </div>
          )}

          {/* Question Text */}
          <div className="space-y-1">
            <div className="text-xs font-bold text-sky-700">
              {currentQuestion.category}
            </div>
            <h3 className="text-lg md:text-2xl font-black text-slate-800 leading-snug">
              {currentQuestion.question}
            </h3>
          </div>

          {/* Answer Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isWrong = wrongOptionIndices.includes(idx);
              const isCorrect = resolvedCorrectIndex === idx;
              const disabled = isWrong || resolvedCorrectIndex !== null;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectOption(idx)}
                  className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3 min-h-[56px] transition-all font-extrabold text-sm md:text-base ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm'
                      : isWrong
                      ? 'bg-rose-50 border-rose-200 text-rose-400 line-through cursor-not-allowed'
                      : 'bg-slate-50 hover:bg-sky-50 border-slate-200 hover:border-sky-400 text-slate-800 cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                      isCorrect
                        ? 'bg-emerald-600 text-white'
                        : isWrong
                        ? 'bg-rose-200 text-rose-700'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {OPTION_LABELS[idx]}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Feedback / Explanation */}
          {feedbackMessage && (
            <div
              className={`p-3.5 rounded-2xl text-xs md:text-sm font-bold ${
                resolvedCorrectIndex !== null
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              <div>{feedbackMessage}</div>
              {resolvedCorrectIndex !== null && currentQuestion.explanation && (
                <div className="mt-1 font-semibold text-emerald-800">
                  Giải thích: {currentQuestion.explanation}
                </div>
              )}
            </div>
          )}

          {/* Hint Box */}
          {showHint && resolvedCorrectIndex === null && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs md:text-sm font-bold text-sky-900 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>Gợi ý: {currentQuestion.hint}</span>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {resolvedCorrectIndex === null && (
                <button
                  type="button"
                  onClick={handleUseHint}
                  className="px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-extrabold text-xs md:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  {profile.consumables.hintKey > 0 ? (
                    <>
                      <KeyRound className="w-4 h-4 text-amber-600" />
                      <span>Gợi ý (Có {profile.consumables.hintKey} chìa)</span>
                    </>
                  ) : (
                    <>
                      <Lightbulb className="w-4 h-4 text-amber-600" />
                      <span>Xem gợi ý</span>
                    </>
                  )}
                </button>
              )}

              {hearts < MAX_HEARTS && profile.consumables.potion > 0 && resolvedCorrectIndex === null && (
                <button
                  type="button"
                  onClick={handleUsePotion}
                  className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-extrabold text-xs md:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-rose-600 fill-rose-500" />
                  <span>Hồi tim ({profile.consumables.potion})</span>
                </button>
              )}
            </div>

            {resolvedCorrectIndex !== null && (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-sm md:text-base shadow-md flex items-center gap-2 cursor-pointer ml-auto"
              >
                <span>
                  {stageIdx >= encounters.length - 1 ? 'Mở rương tổng kết' : 'Tiếp tục phiêu lưu'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
