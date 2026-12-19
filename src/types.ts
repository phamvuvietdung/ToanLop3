export type BearState = 'normal' | 'thinking' | 'celebrate' | 'happy' | 'sad';

export type DifficultyLevel = 'basic' | 'advanced';

export type GameMode = 'practice' | 'battle';

export type BattleResult = 'win' | 'lose' | 'draw';

export type SieuLiMood =
  | 'idle'
  | 'thinking'
  | 'locked'
  | 'smug'
  | 'shocked'
  | 'victory'
  | 'defeated'
  | 'draw';

export interface Question {
  id: number;
  stageName: string;
  category: string;
  categoryIcon: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  difficulty?: DifficultyLevel;
}

export interface UserAnswer {
  questionId: number;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface BattleRoundRecord {
  questionId: number;
  playerSelectedIndex: number | null;
  playerCorrect: boolean;
  playerTimeSec: number;
  playerPoints: number;
  playerSpeedBonus: boolean;
  opponentSelectedIndex: number;
  opponentCorrect: boolean;
  opponentTimeSec: number;
  opponentPoints: number;
  opponentSpeedBonus: boolean;
}

export interface GameStats {
  score: number;
  questionsAnswered: number;
  correctAnswersCount: number;
  hintsUsed: number;
}

export interface Lesson {
  id: string;
  title: string;
}

export interface Chapter {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface SessionConfig {
  lesson: Lesson;
  difficulty: DifficultyLevel;
  mode: GameMode;
  questionCount: number;
  selectedChapterIds?: string[];
}

export interface StudyRecord {
  id: string;
  lessonId: string;
  lessonTitle: string;
  score: number;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  timestamp: number;
  source: 'ai' | 'smart_standard';
  difficulty?: DifficultyLevel;
  mode?: GameMode;
  opponentName?: string;
  opponentScore?: number;
  battleResult?: BattleResult;
  selectedChapters?: string[];
}
