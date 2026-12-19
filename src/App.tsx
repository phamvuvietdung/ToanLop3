import { useState, useCallback, useEffect } from 'react';
import { MATH_QUESTIONS } from './data/questions';
import {
  BearState,
  DifficultyLevel,
  GameMode,
  Lesson,
  Question,
  StudyRecord,
  UserAnswer,
} from './types';
import { BearCheerleader } from './components/BearCheerleader';
import { ProgressBar } from './components/ProgressBar';
import { QuestionCard } from './components/QuestionCard';
import { EndScreen } from './components/EndScreen';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { ApiKeyModal } from './components/ApiKeyModal';
import { HistoryModal } from './components/HistoryModal';
import { CustomReviewModal } from './components/CustomReviewModal';
import { BattleSetupModal } from './components/BattleSetupModal';
import { BattleArena } from './components/BattleArena';
import { AdventureHub } from './components/adventure/AdventureHub';
import { getStoredApiKey, hasStoredApiKey } from './utils/apiKeyStorage';
import { requestQuestions, ApiError } from './utils/questionService';
import { saveStudyRecord, syncHistoryWithServer } from './utils/historyStorage';
import { sound } from './utils/audio';

type PendingAction = {
  type: 'lesson' | 'generate_new';
  lesson: Lesson;
  difficulty: DifficultyLevel;
  mode: GameMode;
  questionCount: number;
  selectedChapterIds?: string[];
};

export default function App() {
  const [appState, setAppState] = useState<'home' | 'loading' | 'playing' | 'battle' | 'adventure' | 'end'>('home');
  const [questions, setQuestions] = useState<Question[]>(MATH_QUESTIONS);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('basic');
  const [activeDifficulty, setActiveDifficulty] = useState<DifficultyLevel>('basic');
  const [activeQuestionCount, setActiveQuestionCount] = useState<number>(10);
  const [activeSelectedChapters, setActiveSelectedChapters] = useState<string[] | undefined>(undefined);
  const [activeQuestionSource, setActiveQuestionSource] = useState<'ai' | 'smart_standard'>('smart_standard');
  const [battleRoundSeed, setBattleRoundSeed] = useState<number>(0);

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, UserAnswer>>({});
  const [showHint, setShowHint] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Modals state
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const [isCustomReviewOpen, setIsCustomReviewOpen] = useState<boolean>(false);
  const [isBattleSetupOpen, setIsBattleSetupOpen] = useState<boolean>(false);
  const [battleInitialLesson, setBattleInitialLesson] = useState<Lesson | null>(null);

  // Sync study history with server on initial mount
  useEffect(() => {
    syncHistoryWithServer().catch(() => {});
  }, []);

  // Gemini API Key modal & pending action states
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);
  const [apiKeyErrorMessage, setApiKeyErrorMessage] = useState<string | null>(null);
  const [apiKeyInfoMessage, setApiKeyInfoMessage] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => hasStoredApiKey());
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  // Bear cheer state
  const [bearState, setBearState] = useState<BearState>('normal');
  const [bearMessage, setBearMessage] = useState<string>(
    'Chào bé! Cùng học Toán nhé! Mỗi câu chỉ trả lời 1 lần thôi nhé! 🐻'
  );

  const currentQuestion = questions[currentIdx];
  const isLastQuestion = currentIdx === questions.length - 1;

  // Toggle sound
  const handleToggleSound = useCallback(() => {
    sound.enabled = !soundEnabled;
    setSoundEnabled(!soundEnabled);
  }, [soundEnabled]);

  // Open API Key Modal
  const handleOpenApiKeyModal = useCallback((errorMsg?: string, infoMsg?: string) => {
    setApiKeyErrorMessage(errorMsg || null);
    setApiKeyInfoMessage(infoMsg || null);
    setIsApiKeyModalOpen(true);
  }, []);

  const handleCloseApiKeyModal = useCallback(() => {
    setIsApiKeyModalOpen(false);
    setApiKeyErrorMessage(null);
    setApiKeyInfoMessage(null);
  }, []);

  // Option selection: records user answer without revealing right/wrong in practice mode
  const handleSelectOption = useCallback(
    (index: number) => {
      if (!currentQuestion) return;
      sound.playSelect();
      setSelectedOption(index);
      setBearState('normal');
      setBearMessage(
        'Bé đã chọn đáp án rồi! Hãy bấm "Câu tiếp theo" (hoặc "Nộp bài") để tiếp tục nhé! 🐾'
      );
    },
    [currentQuestion]
  );

  // Advance to next question or show end screen and save history (Practice mode)
  const handleNextQuestion = useCallback(() => {
    if (!currentQuestion) return;

    if (selectedOption === null) {
      setBearState('thinking');
      setBearMessage('Bé hãy chọn một đáp án trước khi bấm qua câu tiếp theo nhé! 👆');
      sound.playIncorrect();
      return;
    }

    sound.playSelect();
    const isCorrect = selectedOption === currentQuestion.correctIndex;
    const updatedAnswers = {
      ...userAnswers,
      [currentQuestion.id]: {
        questionId: currentQuestion.id,
        selectedIndex: selectedOption,
        isCorrect,
      },
    };
    setUserAnswers(updatedAnswers);

    if (isLastQuestion) {
      const correctCount = questions.filter((q) => {
        if (q.id === currentQuestion.id) {
          return isCorrect;
        }
        return updatedAnswers[q.id]?.isCorrect;
      }).length;

      const finalScore = correctCount * 10;
      setScore(finalScore);

      if (currentLesson) {
        saveStudyRecord({
          lessonId: currentLesson.id,
          lessonTitle: currentLesson.title,
          score: finalScore,
          totalScore: questions.length * 10,
          correctCount,
          totalQuestions: questions.length,
          source: activeQuestionSource,
          difficulty: activeDifficulty,
          mode: 'practice',
          selectedChapters: activeSelectedChapters,
        });
      }

      setBearState(finalScore >= questions.length * 10 * 0.7 ? 'celebrate' : 'normal');
      setBearMessage(
        'Chúc mừng bé đã hoàn thành bài thi! Cùng xem bảng điểm và lời giải chi tiết bên dưới nhé! 🎉'
      );
      setAppState('end');
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
      setShowHint(false);
      setBearState('normal');
      setBearMessage('Câu tiếp theo đã sẵn sàng! Bé đọc kỹ đề bài trước khi chọn nhé! 🚀');
    }
  }, [
    currentQuestion,
    selectedOption,
    userAnswers,
    isLastQuestion,
    questions,
    currentLesson,
    activeQuestionSource,
    activeDifficulty,
    activeSelectedChapters,
  ]);

  const handleToggleHint = useCallback(() => {
    setShowHint((prev) => {
      const nextState = !prev;
      if (nextState) {
        setBearMessage(
          'Bé đọc kỹ gợi ý nhé, suy nghĩ cẩn thận để chọn đáp án đúng nhất! 💡'
        );
      }
      return nextState;
    });
  }, []);

  // Return to Table of Contents
  const handleBackToHome = useCallback(() => {
    sound.playSelect();
    setAppState('home');
    setBearState('normal');
    setBearMessage('Chào bé! Bé hãy chọn bài học trong 7 chủ đề bên dưới để luyện tập nhé! 🐻');
  }, []);

  // Re-play the exact same set of questions
  const handleRetrySameQuestions = useCallback(() => {
    sound.playSelect();
    setCurrentIdx(0);
    setScore(0);
    setSelectedOption(null);
    setUserAnswers({});
    setShowHint(false);
    setBearState('normal');
    setBearMessage('Cố gắng đạt điểm tối đa ở lần thử này nhé bé ơi! 🐻💪');
    setAppState('playing');
  }, []);

  // Unified session launcher for Practice & Battle modes, single lesson & custom chapters
  const launchSession = useCallback(
    async (params: {
      lesson: Lesson;
      difficulty: DifficultyLevel;
      mode: GameMode;
      questionCount?: number;
      selectedChapterIds?: string[];
      forceRefresh?: boolean;
      overrideKey?: string;
    }) => {
      const {
        lesson,
        difficulty: lvl,
        mode,
        questionCount = 10,
        selectedChapterIds,
        forceRefresh = false,
        overrideKey,
      } = params;

      const key = overrideKey !== undefined ? overrideKey : getStoredApiKey();
      setIsCustomReviewOpen(false);
      setIsBattleSetupOpen(false);
      setAppState('loading');

      const applySession = (loadedQuestions: Question[], source: 'ai' | 'smart_standard', notice?: string) => {
        setQuestions(loadedQuestions);
        setCurrentLesson(lesson);
        setActiveDifficulty(lvl);
        setActiveQuestionCount(questionCount);
        setActiveSelectedChapters(selectedChapterIds);
        setActiveQuestionSource(source);
        setCurrentIdx(0);
        setScore(0);
        setSelectedOption(null);
        setUserAnswers({});
        setShowHint(false);
        setPendingAction(null);

        if (mode === 'battle') {
          setBattleRoundSeed((s) => s + 1);
          setAppState('battle');
        } else {
          setBearState('normal');
          const lvlLabel = lvl === 'advanced' ? 'Nâng cao' : 'Cơ bản';
          setBearMessage(
            notice
              ? `Gấu đã mở bài cấp độ ${lvlLabel} (${loadedQuestions.length} câu)! Bé làm thật cẩn thận nhé! 🐻`
              : `100% sẵn sàng (${lvlLabel})! Bé đọc kỹ từng câu trước khi chọn nhé! 🐻`
          );
          setAppState('playing');
        }
      };

      try {
        const data = await requestQuestions(
          lesson.title,
          questionCount,
          key,
          forceRefresh,
          lvl,
          selectedChapterIds
        );
        applySession(data.questions, data.source, data.notice);
      } catch (err: any) {
        if (err instanceof ApiError && err.code === 429) {
          try {
            const fallbackData = await requestQuestions(
              lesson.title,
              questionCount,
              '',
              forceRefresh,
              lvl,
              selectedChapterIds
            );
            applySession(
              fallbackData.questions,
              'smart_standard',
              'API Key tạm hết hạn mức (429). Đã chuyển sang Bộ đề thông minh chuẩn SGK.'
            );
            return;
          } catch {
            // Fall through to error handling
          }
        }

        setAppState('home');
        if (err instanceof ApiError && err.code === 401) {
          setPendingAction({
            type: forceRefresh ? 'generate_new' : 'lesson',
            lesson,
            difficulty: lvl,
            mode,
            questionCount,
            selectedChapterIds,
          });
          handleOpenApiKeyModal(
            err.message || 'API Key không hợp lệ. Vui lòng kiểm tra lại!'
          );
          return;
        }

        setBearState('thinking');
        setBearMessage(err?.message || 'Không thể tạo câu hỏi mới. Vui lòng thử lại.');
      }
    },
    [handleOpenApiKeyModal]
  );

  // Pick a lesson from HomeScreen or HistoryModal
  const handleStartLesson = useCallback(
    (lesson: Lesson) => {
      launchSession({
        lesson,
        difficulty,
        mode: 'practice',
        questionCount: 10,
      });
    },
    [difficulty, launchSession]
  );

  // Start custom review (1–6 chapters) from Topic 7 modal
  const handleStartCustomReview = useCallback(
    (params: {
      chapterIds: string[];
      difficulty: DifficultyLevel;
      questionCount: number;
      mode: GameMode;
    }) => {
      const nums = params.chapterIds.map((id) => id.replace('ch', '')).join(', ');
      const title =
        params.chapterIds.length === 6
          ? 'Ôn tập tổng hợp (Chủ đề 1–6)'
          : `Ôn tập tùy chọn (Chủ đề ${nums})`;

      setDifficulty(params.difficulty);
      launchSession({
        lesson: {
          id: `custom_${params.chapterIds.join('_')}`,
          title,
        },
        difficulty: params.difficulty,
        mode: params.mode,
        questionCount: params.questionCount,
        selectedChapterIds: params.chapterIds,
      });
    },
    [launchSession]
  );

  // Start battle from BattleSetupModal
  const handleStartBattle = useCallback(
    (params: {
      lesson: Lesson;
      difficulty: DifficultyLevel;
      questionCount: number;
      selectedChapterIds?: string[];
    }) => {
      setDifficulty(params.difficulty);
      launchSession({
        lesson: params.lesson,
        difficulty: params.difficulty,
        mode: 'battle',
        questionCount: params.questionCount,
        selectedChapterIds: params.selectedChapterIds,
        forceRefresh: true,
      });
    },
    [launchSession]
  );

  // Generate fresh set of questions for the current lesson (Practice mode)
  const handleGenerateNewQuestions = useCallback(() => {
    if (!currentLesson) {
      setAppState('home');
      return;
    }
    launchSession({
      lesson: currentLesson,
      difficulty: activeDifficulty,
      mode: 'practice',
      questionCount: activeQuestionCount,
      selectedChapterIds: activeSelectedChapters,
      forceRefresh: true,
    });
  }, [currentLesson, activeDifficulty, activeQuestionCount, activeSelectedChapters, launchSession]);

  // Switch difficulty straight from EndScreen
  const handleSwitchDifficultyFromEnd = useCallback(
    (nextDifficulty: DifficultyLevel) => {
      if (!currentLesson) return;
      setDifficulty(nextDifficulty);
      launchSession({
        lesson: currentLesson,
        difficulty: nextDifficulty,
        mode: 'practice',
        questionCount: activeQuestionCount,
        selectedChapterIds: activeSelectedChapters,
        forceRefresh: true,
      });
    },
    [currentLesson, activeQuestionCount, activeSelectedChapters, launchSession]
  );

  // Challenge Siêu lì right after finishing a practice session
  const handleChallengeBattleFromEnd = useCallback(() => {
    if (!currentLesson) return;
    launchSession({
      lesson: currentLesson,
      difficulty: activeDifficulty,
      mode: 'battle',
      questionCount: Math.min(15, activeQuestionCount),
      selectedChapterIds: activeSelectedChapters,
      forceRefresh: true,
    });
  }, [currentLesson, activeDifficulty, activeQuestionCount, activeSelectedChapters, launchSession]);

  // Save battle history callback
  const handleBattleRecordSaved = useCallback(
    (record: Omit<StudyRecord, 'id' | 'timestamp'>) => {
      saveStudyRecord(record);
    },
    []
  );

  // Handler when user saves or changes mode in the API Key modal
  const handleSaveApiKey = useCallback(
    (newKey: string) => {
      const isKeySaved = Boolean(newKey && newKey.trim());
      setHasApiKey(isKeySaved);
      setIsApiKeyModalOpen(false);
      setApiKeyErrorMessage(null);
      setApiKeyInfoMessage(null);

      if (pendingAction) {
        const action = pendingAction;
        setPendingAction(null);
        launchSession({
          lesson: action.lesson,
          difficulty: action.difficulty,
          mode: action.mode,
          questionCount: action.questionCount,
          selectedChapterIds: action.selectedChapterIds,
          forceRefresh: action.type === 'generate_new',
          overrideKey: newKey,
        });
      } else {
        setBearState('celebrate');
        setBearMessage(
          isKeySaved
            ? 'Đã kích hoạt chế độ Gemini AI! Bé cùng bắt đầu ôn tập nhé! 🐻✨'
            : 'Đã chuyển sang chế độ Đề chuẩn SGK (Miễn phí 100%)! Cùng học nào bé ơi! 🐻📚'
        );
      }
    },
    [pendingAction, launchSession]
  );

  const questionIds = questions.map((q) => q.id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 font-sans text-slate-800 flex flex-col relative overflow-x-hidden selection:bg-sky-200">
      {/* Decorative math background symbols */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <span className="absolute top-12 left-10 text-4xl opacity-15 font-black text-sky-700 animate-float select-none">+</span>
        <span className="absolute top-36 right-16 text-4xl opacity-15 font-black text-amber-700 animate-float select-none" style={{ animationDelay: '1s' }}>×</span>
        <span className="absolute bottom-28 left-16 text-3xl opacity-15 font-black text-emerald-700 animate-float select-none" style={{ animationDelay: '1.5s' }}>÷</span>
        <span className="absolute bottom-36 right-12 text-3xl opacity-15 font-black text-sky-700 animate-float select-none" style={{ animationDelay: '2s' }}>=</span>
      </div>

      <main
        className={`relative z-10 w-full ${
          appState === 'home' || appState === 'adventure' ? 'max-w-7xl' : 'max-w-5xl lg:max-w-6xl'
        } mx-auto px-4 py-4 md:py-8 flex-1 flex flex-col transition-all duration-300`}
      >
        <Header
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onReset={handleBackToHome}
          hasApiKey={hasApiKey}
          onOpenApiKeyModal={() => handleOpenApiKeyModal()}
          onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
        />

        {appState === 'home' && (
          <div className="w-full my-2 md:my-4">
            <HomeScreen
              difficulty={difficulty}
              onChangeDifficulty={setDifficulty}
              onSelectLesson={handleStartLesson}
              onOpenCustomReview={() => setIsCustomReviewOpen(true)}
              onOpenBattleSetup={() => {
                setBattleInitialLesson(null);
                setIsBattleSetupOpen(true);
              }}
              onOpenAdventure={() => setAppState('adventure')}
              onOpenHistory={() => setIsHistoryModalOpen(true)}
            />
          </div>
        )}

        {appState === 'loading' && <LoadingScreen />}

        {appState === 'playing' && currentQuestion && (
          <div className="flex-1 flex flex-col justify-center w-full max-w-5xl mx-auto">
            <div className="mb-4">
              <BearCheerleader state={bearState} message={bearMessage} />
            </div>
            <ProgressBar
              currentIndex={currentIdx}
              totalQuestions={questions.length}
              score={score}
              userAnswers={userAnswers}
              questionIds={questionIds}
            />
            <QuestionCard
              question={currentQuestion}
              selectedOption={selectedOption}
              onSelectOption={handleSelectOption}
              onNextQuestion={handleNextQuestion}
              showHint={showHint}
              onToggleHint={handleToggleHint}
              isLastQuestion={isLastQuestion}
            />
          </div>
        )}

        {appState === 'battle' && currentLesson && (
          <div className="flex-1 flex flex-col justify-center w-full">
            <BattleArena
              key={battleRoundSeed}
              questions={questions}
              currentLesson={currentLesson}
              difficulty={activeDifficulty}
              source={activeQuestionSource}
              selectedChapterIds={activeSelectedChapters}
              onRecordSaved={handleBattleRecordSaved}
              onRematchSameQuestions={() => {
                setBattleRoundSeed((s) => s + 1);
                setAppState('battle');
              }}
              onNewBattleQuestions={() =>
                launchSession({
                  lesson: currentLesson,
                  difficulty: activeDifficulty,
                  mode: 'battle',
                  questionCount: activeQuestionCount,
                  selectedChapterIds: activeSelectedChapters,
                  forceRefresh: true,
                })
              }
              onBackToHome={handleBackToHome}
            />
          </div>
        )}

        {appState === 'adventure' && (
          <div className="flex-1 w-full my-2 md:my-4">
            <AdventureHub
              defaultDifficulty={difficulty}
              onRecordSaved={handleBattleRecordSaved}
              onExitToMainHome={handleBackToHome}
            />
          </div>
        )}

        {appState === 'end' && (
          <div className="my-auto">
            <EndScreen
              score={score}
              totalScore={questions.length * 10}
              questions={questions}
              userAnswers={userAnswers}
              currentLesson={currentLesson}
              difficulty={activeDifficulty}
              onRetrySameQuestions={handleRetrySameQuestions}
              onGenerateNewQuestions={handleGenerateNewQuestions}
              onChallengeBattle={handleChallengeBattleFromEnd}
              onSwitchDifficulty={handleSwitchDifficultyFromEnd}
              onBackToHome={handleBackToHome}
            />
          </div>
        )}
      </main>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={handleCloseApiKeyModal}
        onSave={handleSaveApiKey}
        errorMessage={apiKeyErrorMessage}
        infoMessage={apiKeyInfoMessage}
      />

      {/* History & Scoreboard Modal */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onSelectLesson={handleStartLesson}
      />

      {/* Custom Multi-Chapter Review Modal (Topic 7) */}
      <CustomReviewModal
        isOpen={isCustomReviewOpen}
        defaultDifficulty={difficulty}
        onClose={() => setIsCustomReviewOpen(false)}
        onStart={handleStartCustomReview}
      />

      {/* Battle Setup Modal (vs Siêu lì) */}
      <BattleSetupModal
        isOpen={isBattleSetupOpen}
        defaultDifficulty={difficulty}
        initialLesson={battleInitialLesson}
        onClose={() => setIsBattleSetupOpen(false)}
        onStartBattle={handleStartBattle}
      />

      <footer className="relative z-10 py-3 text-center text-xs md:text-sm font-bold text-sky-900/70">
        <span>Bé Giỏi Toán Lớp 3 · Kết nối tri thức với cuộc sống</span>
      </footer>
    </div>
  );
}
