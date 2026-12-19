import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Clock,
  Swords,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trophy,
  RotateCcw,
  RefreshCw,
  BookOpen,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Lock,
} from 'lucide-react';
import {
  BattleResult,
  BattleRoundRecord,
  DifficultyLevel,
  Lesson,
  Question,
  SieuLiMood,
} from '../types';
import { SieuLiAvatar } from './SieuLiAvatar';
import { sound } from '../utils/audio';

interface BattleArenaProps {
  questions: Question[];
  currentLesson: Lesson;
  difficulty: DifficultyLevel;
  source: 'ai' | 'smart_standard';
  selectedChapterIds?: string[];
  onRecordSaved: (record: {
    lessonId: string;
    lessonTitle: string;
    score: number;
    totalScore: number;
    correctCount: number;
    totalQuestions: number;
    source: 'ai' | 'smart_standard';
    difficulty: DifficultyLevel;
    mode: 'battle';
    opponentName: string;
    opponentScore: number;
    battleResult: BattleResult;
    selectedChapters?: string[];
  }) => void;
  onRematchSameQuestions: () => void;
  onNewBattleQuestions: () => void;
  onBackToHome: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const BASE_POINTS = 10;
const SPEED_BONUS = 2;

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

interface SieuLiPlan {
  selectedIndex: number;
  thinkSec: number;
}

function planSieuLiAnswer(q: Question, difficulty: DifficultyLevel): SieuLiPlan {
  const accuracy = difficulty === 'advanced' ? 0.78 : 0.68;
  const isCorrect = Math.random() < accuracy;

  let selectedIndex = q.correctIndex;
  if (!isCorrect) {
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
    selectedIndex = pick(wrongIndices);
  }

  const thinkSec =
    difficulty === 'advanced'
      ? Number((6 + Math.random() * 9).toFixed(1))
      : Number((4 + Math.random() * 6).toFixed(1));

  return { selectedIndex, thinkSec };
}

const QUOTES = {
  start: [
    'Tớ là Siêu lì! Hôm nay không ai cản được tớ đâu nhé!',
    'Sẵn sàng chưa? Tớ lì lắm, thua là đòi đấu lại ngay đó!',
  ],
  thinking: [
    'Khoan đã, câu này thú vị đấy...',
    'Để tớ nhẩm kỹ một chút nào!',
    'Hmm... sắp ra đáp án rồi!',
  ],
  locked: [
    'Xong rồi nhé! Tớ chốt rồi, tới lượt cậu đó!',
    'Hehe, Siêu lì ra tay xong rồi!',
    'Tớ xong trước rồi nha, cậu nhanh lên!',
  ],
  playerWonRound: [
    'Ái chà! Cậu giỏi quá, nhưng tớ chưa chịu thua đâu!',
    'Hừm, câu này tớ sảy chân thôi, câu sau tớ gỡ!',
    'Đợi đấy, Siêu lì sẽ bám sát ngay!',
  ],
  sieuLiWonRound: [
    'Hehe! Siêu lì ghi điểm rồi nhé!',
    'Cẩn thận nhé, tớ đang tăng tốc đấy!',
    'Lì một chút là đúng ngay mà!',
  ],
  bothRight: [
    'Hay quá! Cả hai cùng đúng luôn!',
    'Ngang tài ngang sức thật đấy!',
  ],
  bothWrong: [
    'Ôi, câu này khó thật! Xem lời giải để câu sau phục thù!',
    'Cả hai cùng trượt rồi, rút kinh nghiệm nha!',
  ],
  matchWin:
    'Oa! Cậu thắng Siêu lì rồi! Cho tớ khâm phục một cái... nhưng tớ vẫn muốn tái đấu!',
  matchDraw:
    'Hòa rồi á? Không thể nào! Đấu lại thêm một trận phân thắng bại đi cậu ơi!',
  matchLose:
    'Hehe, hôm nay Siêu lì thắng rồi! Nhưng đừng bỏ cuộc nhé, đấu lại để phục thù nào!',
};

export const BattleArena: React.FC<BattleArenaProps> = ({
  questions,
  currentLesson,
  difficulty,
  source,
  selectedChapterIds,
  onRecordSaved,
  onRematchSameQuestions,
  onNewBattleQuestions,
  onBackToHome,
}) => {
  const roundLimit = difficulty === 'advanced' ? 35 : 25;
  const totalQuestions = questions.length;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'revealing' | 'finished'>('playing');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [playerStreak, setPlayerStreak] = useState(0);
  const [rounds, setRounds] = useState<BattleRoundRecord[]>([]);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [sieuLiLocked, setSieuLiLocked] = useState(false);
  const [sieuLiMood, setSieuLiMood] = useState<SieuLiMood>('thinking');
  const [sieuLiQuote, setSieuLiQuote] = useState<string>(pick(QUOTES.start));
  const [lastRoundResult, setLastRoundResult] = useState<BattleRoundRecord | null>(null);
  const [expandedDetails, setExpandedDetails] = useState(true);

  const planRef = useRef<SieuLiPlan | null>(null);
  const lastTickRef = useRef<number>(roundLimit);
  const resolvedRef = useRef<boolean>(false);
  const savedRef = useRef<boolean>(false);

  const currentQuestion = questions[currentIdx];
  const isLastQuestion = currentIdx === totalQuestions - 1;

  // Initialize each round
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;

    resolvedRef.current = false;
    setSelectedOption(null);
    setShowHint(false);
    setElapsedSec(0);
    setSieuLiLocked(false);
    setSieuLiMood('thinking');
    setSieuLiQuote(
      currentIdx === 0 ? pick(QUOTES.start) : pick(QUOTES.thinking)
    );
    lastTickRef.current = roundLimit;
    planRef.current = planSieuLiAnswer(currentQuestion, difficulty);
  }, [currentIdx, phase, currentQuestion, difficulty, roundLimit]);

  const resolveRound = useCallback(
    (chosenOption: number | null, playerTime: number) => {
      if (resolvedRef.current || !currentQuestion || !planRef.current) return;
      resolvedRef.current = true;

      const plan = planRef.current;
      const oppTime = Math.min(roundLimit, plan.thinkSec);

      const playerCorrect =
        chosenOption !== null && chosenOption === currentQuestion.correctIndex;
      const oppCorrect = plan.selectedIndex === currentQuestion.correctIndex;

      // Speed bonus (+2) awarded to whoever locked in faster AND got it right
      const playerSpeedBonus = playerCorrect && playerTime <= oppTime;
      const oppSpeedBonus = oppCorrect && oppTime < playerTime;

      const pPoints = playerCorrect
        ? BASE_POINTS + (playerSpeedBonus ? SPEED_BONUS : 0)
        : 0;
      const oPoints = oppCorrect
        ? BASE_POINTS + (oppSpeedBonus ? SPEED_BONUS : 0)
        : 0;

      const record: BattleRoundRecord = {
        questionId: currentQuestion.id,
        playerSelectedIndex: chosenOption,
        playerCorrect,
        playerTimeSec: Number(playerTime.toFixed(1)),
        playerPoints: pPoints,
        playerSpeedBonus,
        opponentSelectedIndex: plan.selectedIndex,
        opponentCorrect: oppCorrect,
        opponentTimeSec: oppTime,
        opponentPoints: oPoints,
        opponentSpeedBonus: oppSpeedBonus,
      };

      setLastRoundResult(record);
      setRounds((prev) => [...prev, record]);
      setPlayerScore((prev) => prev + pPoints);
      setOpponentScore((prev) => prev + oPoints);
      setSieuLiLocked(true);

      if (playerCorrect) {
        setPlayerStreak((prev) => prev + 1);
        sound.playRoundWin();
      } else {
        setPlayerStreak(0);
        sound.playRoundLose();
      }

      if (playerCorrect && !oppCorrect) {
        setSieuLiMood('shocked');
        setSieuLiQuote(pick(QUOTES.playerWonRound));
      } else if (!playerCorrect && oppCorrect) {
        setSieuLiMood('smug');
        setSieuLiQuote(pick(QUOTES.sieuLiWonRound));
      } else if (playerCorrect && oppCorrect) {
        setSieuLiMood(playerSpeedBonus ? 'shocked' : 'smug');
        setSieuLiQuote(pick(QUOTES.bothRight));
      } else {
        setSieuLiMood('thinking');
        setSieuLiQuote(pick(QUOTES.bothWrong));
      }

      setPhase('revealing');
    },
    [currentQuestion, roundLimit]
  );

  // Round timer loop
  useEffect(() => {
    if (phase !== 'playing') return;

    const startTime = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      setElapsedSec(elapsed);

      const remaining = Math.max(0, roundLimit - elapsed);
      const ceilRem = Math.ceil(remaining);
      if (ceilRem <= 5 && ceilRem > 0 && ceilRem < lastTickRef.current) {
        lastTickRef.current = ceilRem;
        sound.playTick();
      }

      if (planRef.current && elapsed >= planRef.current.thinkSec) {
        setSieuLiLocked((prev) => {
          if (!prev) {
            setSieuLiMood('locked');
            setSieuLiQuote(pick(QUOTES.locked));
          }
          return true;
        });
      }

      if (elapsed >= roundLimit) {
        window.clearInterval(timer);
        resolveRound(selectedOption, roundLimit);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [phase, roundLimit, resolveRound, selectedOption]);

  const handleLockAnswer = () => {
    if (phase !== 'playing' || selectedOption === null) return;
    sound.playLockIn();
    resolveRound(selectedOption, Math.min(roundLimit, elapsedSec));
  };

  const handleNextRound = () => {
    sound.playSelect();
    if (isLastQuestion) {
      setPhase('finished');
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setPhase('playing');
  };

  // Handle match finish side effects (confetti, sound, save history once)
  useEffect(() => {
    if (phase !== 'finished' || savedRef.current) return;
    savedRef.current = true;

    const result: BattleResult =
      playerScore > opponentScore
        ? 'win'
        : playerScore < opponentScore
        ? 'lose'
        : 'draw';

    const correctCount = rounds.filter((r) => r.playerCorrect).length;

    if (result === 'win') {
      setSieuLiMood('defeated');
      setSieuLiQuote(QUOTES.matchWin);
      sound.playVictory();
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.6 },
        colors: ['#38BDF8', '#F59E0B', '#10B981', '#F43F5E'],
      });
    } else if (result === 'draw') {
      setSieuLiMood('locked');
      setSieuLiQuote(QUOTES.matchDraw);
      sound.playSelect();
    } else {
      setSieuLiMood('victory');
      setSieuLiQuote(QUOTES.matchLose);
      sound.playRoundLose();
    }

    onRecordSaved({
      lessonId: currentLesson.id,
      lessonTitle: currentLesson.title,
      score: playerScore,
      totalScore: totalQuestions * (BASE_POINTS + SPEED_BONUS),
      correctCount,
      totalQuestions,
      source,
      difficulty,
      mode: 'battle',
      opponentName: 'Siêu lì',
      opponentScore,
      battleResult: result,
      selectedChapters: selectedChapterIds,
    });
  }, [
    phase,
    playerScore,
    opponentScore,
    rounds,
    currentLesson,
    totalQuestions,
    source,
    difficulty,
    selectedChapterIds,
    onRecordSaved,
  ]);

  const timeLeft = Math.max(0, roundLimit - elapsedSec);
  const timePercent = (timeLeft / roundLimit) * 100;
  const isUrgent = timeLeft <= 5 && phase === 'playing';

  // FINISHED VIEW (HEAD-TO-HEAD RESULTS)
  if (phase === 'finished') {
    const result: BattleResult =
      playerScore > opponentScore
        ? 'win'
        : playerScore < opponentScore
        ? 'lose'
        : 'draw';

    const playerCorrectCount = rounds.filter((r) => r.playerCorrect).length;
    const oppCorrectCount = rounds.filter((r) => r.opponentCorrect).length;
    const avgPlayerTime =
      rounds.length > 0
        ? (rounds.reduce((sum, r) => sum + r.playerTimeSec, 0) / rounds.length).toFixed(1)
        : '0.0';

    const verdictTitle =
      result === 'win'
        ? 'Bé đã chiến thắng Siêu lì!'
        : result === 'draw'
        ? 'Trận đấu bất phân thắng bại!'
        : 'Siêu lì thắng trận này rồi!';

    const verdictAccent =
      result === 'win'
        ? 'from-emerald-500 to-teal-500'
        : result === 'draw'
        ? 'from-amber-500 to-orange-500'
        : 'from-rose-500 to-orange-500';

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-5xl mx-auto bg-white/95 rounded-3xl p-5 md:p-8 shadow-2xl border border-slate-200 space-y-6"
      >
        {/* Verdict Banner */}
        <div className={`rounded-3xl p-6 bg-gradient-to-r ${verdictAccent} text-white text-center shadow-md`}>
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white/90 mb-1">
            <Swords className="w-4 h-4" />
            <span>
              Kết quả thi đấu · {difficulty === 'advanced' ? 'Nâng cao' : 'Cơ bản'}
            </span>
          </div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight">
            {verdictTitle}
          </h1>
          <p className="text-sm md:text-base font-semibold text-white/90 mt-1">
            {currentLesson.title}
          </p>
        </div>

        {/* Head-to-Head Scoreboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Player */}
          <div
            className={`rounded-3xl p-5 text-center border-2 ${
              result === 'win'
                ? 'bg-emerald-50 border-emerald-400'
                : 'bg-sky-50/70 border-sky-200'
            }`}
          >
            <div className="text-xs font-extrabold text-sky-700 uppercase mb-1">
              {result === 'win' ? 'Quán quân' : 'Bé (Người chơi)'}
            </div>
            <div className="text-5xl md:text-6xl font-black text-slate-900 tabular-nums">
              {playerScore}
            </div>
            <div className="text-xs md:text-sm font-bold text-slate-600 mt-2">
              Đúng {playerCorrectCount}/{totalQuestions} câu · TB {avgPlayerTime}s/câu
            </div>
          </div>

          {/* Center VS */}
          <div className="text-center flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white font-black text-lg flex items-center justify-center shadow-md">
              VS
            </div>
            <p className="text-xs md:text-sm font-bold text-slate-600 max-w-xs bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5">
              &ldquo;{sieuLiQuote}&rdquo;
            </p>
          </div>

          {/* Siêu lì */}
          <div
            className={`rounded-3xl p-5 text-center border-2 flex flex-col items-center ${
              result === 'lose'
                ? 'bg-rose-50 border-rose-400'
                : 'bg-orange-50/70 border-orange-200'
            }`}
          >
            <div className="text-xs font-extrabold text-rose-700 uppercase mb-1">
              {result === 'lose' ? 'Quán quân' : 'Đối thủ'} · Siêu lì
            </div>
            <SieuLiAvatar mood={sieuLiMood} size="md" />
            <div className="text-4xl md:text-5xl font-black text-slate-900 tabular-nums mt-1">
              {opponentScore}
            </div>
            <div className="text-xs md:text-sm font-bold text-slate-600 mt-1">
              Đúng {oppCorrectCount}/{totalQuestions} câu
            </div>
          </div>
        </div>

        {/* Round-by-round breakdown */}
        <div className="bg-slate-50 rounded-2xl p-4 md:p-5 border border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">
              Chi tiết từng hiệp đấu ({totalQuestions} câu)
            </h2>
            <button
              type="button"
              onClick={() => setExpandedDetails(!expandedDetails)}
              className="text-xs font-extrabold text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-slate-200"
            >
              <span>{expandedDetails ? 'Thu gọn' : 'Xem chi tiết'}</span>
              {expandedDetails ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {expandedDetails && (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const r = rounds[idx];
                if (!r) return null;
                return (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-2xl border ${
                      r.playerCorrect
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-extrabold text-slate-800">
                        Hiệp {idx + 1}: <span className="font-bold text-slate-700">{q.question}</span>
                      </p>
                      <span className="text-xs font-black tabular-nums whitespace-nowrap text-slate-700">
                        Bé +{r.playerPoints}đ · Siêu lì +{r.opponentPoints}đ
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-xs font-bold">
                      <div className={r.playerCorrect ? 'text-emerald-800' : 'text-rose-700'}>
                        {r.playerCorrect ? '✓' : '✗'} Bé chọn:{' '}
                        {r.playerSelectedIndex !== null
                          ? `${OPTION_LETTERS[r.playerSelectedIndex]}. ${q.options[r.playerSelectedIndex]}`
                          : 'Hết giờ'}{' '}
                        <span className="text-slate-500">({r.playerTimeSec}s)</span>
                      </div>
                      <div className={r.opponentCorrect ? 'text-emerald-800' : 'text-rose-700'}>
                        {r.opponentCorrect ? '✓' : '✗'} Siêu lì chọn:{' '}
                        {OPTION_LETTERS[r.opponentSelectedIndex]}. {q.options[r.opponentSelectedIndex]}{' '}
                        <span className="text-slate-500">({r.opponentTimeSec}s)</span>
                      </div>
                    </div>

                    {!r.playerCorrect && (
                      <div className="mt-2 text-xs bg-white/90 rounded-xl p-2.5 border border-slate-200 text-slate-700">
                        <span className="font-black text-emerald-700">
                          Đáp án đúng: {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                        </span>
                        <span className="mx-1.5 text-slate-300">|</span>
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch justify-center">
          <button
            type="button"
            onClick={() => {
              sound.playBattleStart();
              onRematchSameQuestions();
            }}
            className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-black text-base py-3.5 px-5 rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Đấu lại với Siêu lì</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playBattleStart();
              onNewBattleQuestions();
            }}
            className="flex-1 bg-sky-600 hover:bg-sky-700 text-white font-black text-base py-3.5 px-5 rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Bộ đề mới đấu tiếp</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onBackToHome();
            }}
            className="sm:w-auto bg-slate-800 hover:bg-slate-900 text-white font-black text-base py-3.5 px-6 rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <BookOpen className="w-5 h-5" />
            <span>Về mục lục</span>
          </button>
        </div>
      </motion.div>
    );
  }

  // ACTIVE ROUND VIEW
  const hasSelected = selectedOption !== null;
  const maxPossible = totalQuestions * (BASE_POINTS + SPEED_BONUS);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5">
      {/* Top 1v1 Live Scoreboard HUD */}
      <div className="bg-white/95 rounded-3xl p-4 md:p-5 shadow-lg border border-rose-200">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
          {/* Player Side */}
          <div className="flex items-center gap-3.5 bg-sky-50/80 rounded-2xl p-3 border border-sky-200">
            <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm font-black text-xl">
              BÉ
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-slate-800 truncate">
                  Bé (Bạn)
                </span>
                <span className="text-2xl font-black text-sky-700 tabular-nums">
                  {playerScore}đ
                </span>
              </div>
              <div className="h-2.5 bg-sky-100 rounded-full overflow-hidden mt-1.5">
                <motion.div
                  className="h-full bg-sky-500 rounded-full"
                  animate={{ width: `${Math.min(100, (playerScore / maxPossible) * 100)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="text-[11px] font-bold text-slate-500 mt-1">
                {playerStreak >= 2
                  ? `Chuỗi đúng ${playerStreak} câu liên tiếp!`
                  : `Đúng ${rounds.filter((r) => r.playerCorrect).length}/${rounds.length} câu`}
              </div>
            </div>
          </div>

          {/* Center Round & Timer */}
          <div className="flex flex-col items-center justify-center px-3">
            <div className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              Hiệp <span className="text-slate-900 tabular-nums">{currentIdx + 1}/{totalQuestions}</span>
              {' · '}
              <span className={difficulty === 'advanced' ? 'text-rose-600' : 'text-sky-600'}>
                {difficulty === 'advanced' ? 'Nâng cao' : 'Cơ bản'}
              </span>
            </div>
            <div
              className={`mt-1 flex items-center gap-1.5 px-4 py-1.5 rounded-2xl font-black text-xl tabular-nums transition-colors ${
                isUrgent
                  ? 'bg-rose-600 text-white animate-pulse'
                  : phase === 'revealing'
                  ? 'bg-slate-100 text-slate-500'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              <Clock className="w-5 h-5" />
              <span>{phase === 'revealing' ? '--' : `${Math.ceil(timeLeft)}s`}</span>
            </div>
            {phase === 'playing' && (
              <div className="w-28 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                <div
                  className={`h-full transition-all duration-100 ${
                    isUrgent ? 'bg-rose-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${timePercent}%` }}
                />
              </div>
            )}
          </div>

          {/* Siêu lì Side */}
          <div className="flex items-center gap-3.5 bg-orange-50/80 rounded-2xl p-3 border border-orange-200">
            <SieuLiAvatar mood={sieuLiMood} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-rose-800 truncate">
                  Siêu lì
                </span>
                <span className="text-2xl font-black text-rose-600 tabular-nums">
                  {opponentScore}đ
                </span>
              </div>
              <div className="h-2.5 bg-orange-100 rounded-full overflow-hidden mt-1.5">
                <motion.div
                  className="h-full bg-rose-500 rounded-full"
                  animate={{ width: `${Math.min(100, (opponentScore / maxPossible) * 100)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="text-[11px] font-bold text-rose-700 mt-1 flex items-center gap-1 truncate">
                {phase === 'playing' ? (
                  sieuLiLocked ? (
                    <>
                      <Lock className="w-3 h-3 flex-shrink-0" />
                      <span>Đã chốt đáp án!</span>
                    </>
                  ) : (
                    <span>Đang suy nghĩ...</span>
                  )
                ) : (
                  <span>
                    {lastRoundResult?.opponentCorrect
                      ? `Đúng (${lastRoundResult.opponentTimeSec}s)`
                      : `Sai (${lastRoundResult?.opponentTimeSec}s)`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Siêu lì Dialogue Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs md:text-sm font-bold text-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-rose-600 font-black whitespace-nowrap">Siêu lì:</span>
            <span className="truncate">&ldquo;{sieuLiQuote}&rdquo;</span>
          </div>
          <span className="text-xs text-slate-400 font-semibold whitespace-nowrap hidden sm:inline">
            {currentLesson.title}
          </span>
        </div>
      </div>

      {/* Main Question Arena Card */}
      {currentQuestion && (
        <div className="w-full bg-white rounded-3xl p-5 md:p-8 shadow-xl border-2 border-slate-200">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-dashed border-slate-200">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-3xl">{currentQuestion.categoryIcon}</span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600">
                  {currentQuestion.stageName}
                </div>
                <div className="text-sm font-bold text-slate-500 truncate">
                  {currentQuestion.category}
                </div>
              </div>
            </div>

            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => {
                  sound.playHint();
                  setShowHint((prev) => !prev);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-sm border transition-colors cursor-pointer whitespace-nowrap ${
                  showHint
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
              </button>
            )}
          </div>

          {/* Question */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 md:p-6 mb-6">
            <p className="text-xl md:text-2xl lg:text-3xl font-black text-slate-800 leading-relaxed">
              {currentQuestion.question}
            </p>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {currentQuestion.options.map((optionText, idx) => {
              const letter = OPTION_LETTERS[idx];
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              const isOppPick =
                phase === 'revealing' &&
                lastRoundResult?.opponentSelectedIndex === idx;

              let btnStyle =
                'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-800';
              let letterStyle =
                'bg-white border border-slate-300 text-slate-700';

              if (phase === 'revealing') {
                if (isCorrect) {
                  btnStyle = 'bg-emerald-500 border-emerald-600 text-white shadow-md';
                  letterStyle = 'bg-white text-emerald-700 font-black';
                } else if (isSelected) {
                  btnStyle = 'bg-rose-500 border-rose-600 text-white shadow-md';
                  letterStyle = 'bg-white text-rose-700 font-black';
                } else {
                  btnStyle = 'bg-slate-100/70 border-slate-200 text-slate-400';
                  letterStyle = 'bg-white text-slate-400 border border-slate-200';
                }
              } else if (isSelected) {
                btnStyle =
                  'bg-sky-600 border-sky-700 text-white shadow-md ring-4 ring-sky-200';
                letterStyle = 'bg-white text-sky-700 font-black';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={phase === 'revealing'}
                  onClick={() => {
                    sound.playSelect();
                    setSelectedOption(idx);
                  }}
                  className={`w-full min-h-[72px] p-4 rounded-2xl border-2 text-left font-bold text-base md:text-xl flex items-center gap-3.5 transition-all duration-150 ${btnStyle} ${
                    phase === 'playing' ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${letterStyle}`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 font-extrabold">{optionText}</span>

                  {phase === 'revealing' && (
                    <div className="flex flex-col items-end gap-1 text-[11px] font-black flex-shrink-0">
                      {isSelected && (
                        <span className="bg-white/25 px-2 py-0.5 rounded-md">
                          Bé chọn
                        </span>
                      )}
                      {isOppPick && (
                        <span className="bg-orange-950/35 px-2 py-0.5 rounded-md text-white">
                          Siêu lì chọn
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hint Box */}
          <AnimatePresence>
            {phase === 'playing' && showHint && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-6 bg-amber-50 border border-amber-300 rounded-2xl p-4 text-sm md:text-base font-bold text-amber-900"
              >
                <span className="font-black">Gợi ý: </span>
                {currentQuestion.hint}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Round Reveal Banner */}
          <AnimatePresence>
            {phase === 'revealing' && lastRoundResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 rounded-2xl p-4 md:p-5 border bg-slate-50 border-slate-200 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-black text-base md:text-lg">
                    {lastRoundResult.playerCorrect ? (
                      <>
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                        <span className="text-emerald-800">
                          Chính xác! Bé được +{lastRoundResult.playerPoints} điểm
                        </span>
                        {lastRoundResult.playerSpeedBonus && (
                          <span className="text-xs font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5 text-amber-600" />
                            Nhanh hơn +2đ
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <XCircle className="w-6 h-6 text-rose-600" />
                        <span className="text-rose-800">
                          {lastRoundResult.playerSelectedIndex === null
                            ? 'Hết giờ mất rồi! (0 điểm)'
                            : 'Chưa chính xác! (0 điểm)'}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="text-xs md:text-sm font-extrabold text-slate-600 tabular-nums">
                    Siêu lì: {lastRoundResult.opponentCorrect ? `Đúng +${lastRoundResult.opponentPoints}đ` : 'Sai 0đ'} ({lastRoundResult.opponentTimeSec}s)
                  </div>
                </div>

                <p className="text-sm text-slate-700 font-semibold bg-white rounded-xl p-3 border border-slate-200">
                  <span className="font-black text-slate-900">Lời giải: </span>
                  {currentQuestion.explanation}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Action Row */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="text-xs md:text-sm font-bold text-slate-500">
              {phase === 'playing'
                ? hasSelected
                  ? `Bé đã chọn đáp án ${OPTION_LETTERS[selectedOption]}. Bấm "Chốt đáp án" để so tài với Siêu lì!`
                  : 'Chọn nhanh đáp án đúng trước khi hết giờ để nhận thưởng +2đ nhanh tay!'
                : isLastQuestion
                ? 'Đã xong hiệp cuối! Bấm để xem ai là người chiến thắng!'
                : 'Sẵn sàng cho hiệp tiếp theo chưa?'}
            </div>

            {phase === 'playing' ? (
              <button
                type="button"
                disabled={!hasSelected}
                onClick={handleLockAnswer}
                className={`px-8 py-3.5 rounded-2xl font-black text-base md:text-lg flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  hasSelected
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Swords className="w-5 h-5" />
                <span>Chốt đáp án</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className="px-8 py-3.5 rounded-2xl font-black text-base md:text-lg bg-sky-600 hover:bg-sky-700 text-white shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>
                  {isLastQuestion ? 'Xem kết quả đấu' : 'Hiệp tiếp theo'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
