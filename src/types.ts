export type BearState = 'normal' | 'thinking' | 'celebrate' | 'happy' | 'sad';

export type DifficultyLevel = 'basic' | 'advanced';

export type GameMode = 'practice' | 'battle' | 'adventure';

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

// ===== Adventure Game Types =====

export type AdventureScreen =
  | 'CHARACTER_SETUP'
  | 'TITLE_MAP'
  | 'PLAYING_MOVING'
  | 'ENCOUNTER_QUESTION'
  | 'STAGE_CLEAR'
  | 'SHOP_AND_HOME';

export type ShopCategory = 'outfit' | 'hat' | 'weapon' | 'shield' | 'house' | 'consumable';

export interface AdventureAppearance {
  skinTone: string;
  hairStyle: 'short' | 'spiky' | 'bob' | 'ponytail';
  hairColor: string;
  starterShirtColor: string;
}

export interface AdventureZoneProgress {
  bestStars: number; // 0..3
  clears: number;
  bestCoins: number;
  lastClearedAt?: number;
}

export interface AdventureConsumables {
  potion: number; // Hồi 1 tim
  hintKey: number; // Mở gợi ý miễn phí
  doubleCoin: number; // Nhân đôi xu trong 1 chuyến phiêu lưu
}

export interface AdventureEquipped {
  outfitId: string | null;
  hatId: string | null;
  weaponId: string;
  shieldId: string | null;
}

export interface AdventureProfile {
  initialized: boolean;
  name: string;
  appearance: AdventureAppearance;
  coins: number;
  totalCoinsEarned: number;
  ownedItemIds: string[];
  equipped: AdventureEquipped;
  houseLevel: number; // 1..4
  consumables: AdventureConsumables;
  zoneProgress: Record<string, AdventureZoneProgress>;
  updatedAt: number;
}

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  description: string;
  bonusLabel?: string;
  tier: 1 | 2 | 3 | 4;
  // Visual styling tokens for layered SVG avatar / icon
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  // Gameplay stats
  bonusCoinsPerCorrect?: number;
  shieldChargesPerRun?: number; // Number of wrong answers absorbed per run
  houseLevelValue?: number; // Only for house upgrades
  consumableKey?: keyof AdventureConsumables;
}

export interface AdventureMonster {
  id: string;
  name: string;
  kind: 'slime' | 'goblin' | 'golem' | 'crab' | 'owl' | 'yeti' | 'dragon' | 'chest';
  primaryColor: string;
  accentColor: string;
  taunt: string;
  isBoss?: boolean;
  isChest?: boolean;
}

export interface AdventureZone {
  chapterId: string;
  zoneNumber: number;
  name: string;
  shortTitle: string;
  subtitle: string;
  mapX: number; // % position on world map
  mapY: number; // % position on world map
  backdrop: 'forest' | 'castle';
  tintOverlay: string; // subtle tint to distinguish the 7 biomes
  accentClass: string;
  monsters: AdventureMonster[];
  boss: AdventureMonster;
}

