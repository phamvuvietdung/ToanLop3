import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Coins, Map, ShoppingBag, Star, RotateCcw } from 'lucide-react';
import {
  AdventureProfile,
  AdventureScreen,
  AdventureZone,
  DifficultyLevel,
  Question,
  StudyRecord,
} from '../../types';
import {
  getAdventureProfile,
  saveAdventureProfile,
  syncAdventureProfileWithServer,
} from '../../utils/adventureStorage';
import { getStoredApiKey } from '../../utils/apiKeyStorage';
import { requestQuestions } from '../../utils/questionService';
import { CharacterSetup } from './CharacterSetup';
import { WorldMapView } from './WorldMapView';
import { ShopAndHomeView } from './ShopAndHomeView';
import { AdventureStageView, StageRunSummary } from './AdventureStageView';
import { HeroAvatar } from './HeroAvatar';
import { MonsterSprite } from './MonsterSprite';
import { LoadingScreen } from '../LoadingScreen';
import { sound } from '../../utils/audio';

interface AdventureHubProps {
  defaultDifficulty: DifficultyLevel;
  onRecordSaved: (record: Omit<StudyRecord, 'id' | 'timestamp'>) => void;
  onExitToMainHome: () => void;
}

const ENCOUNTER_COUNT = 6;

export const AdventureHub: React.FC<AdventureHubProps> = ({
  defaultDifficulty,
  onRecordSaved,
  onExitToMainHome,
}) => {
  const [profile, setProfile] = useState<AdventureProfile | null>(() => getAdventureProfile());
  const [screen, setScreen] = useState<AdventureScreen>(() =>
    getAdventureProfile() ? 'TITLE_MAP' : 'CHARACTER_SETUP'
  );
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [activeZone, setActiveZone] = useState<AdventureZone | null>(null);
  const [runQuestions, setRunQuestions] = useState<Question[]>([]);
  const [runSource, setRunSource] = useState<'ai' | 'smart_standard'>('smart_standard');
  const [doubleCoinActive, setDoubleCoinActive] = useState(false);
  const [loadingRun, setLoadingRun] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [stageSummary, setStageSummary] = useState<StageRunSummary | null>(null);
  const [runSeed, setRunSeed] = useState(0);

  // Sync profile with server in background on mount
  useEffect(() => {
    let active = true;
    syncAdventureProfileWithServer().then((synced) => {
      if (!active || !synced) return;
      setProfile(synced);
      setScreen((curr) => (curr === 'CHARACTER_SETUP' && !isEditingProfile ? 'TITLE_MAP' : curr));
    });
    return () => {
      active = false;
    };
  }, [isEditingProfile]);

  const updateProfile = useCallback((next: AdventureProfile) => {
    const saved = saveAdventureProfile(next);
    setProfile(saved);
  }, []);

  const handleCharacterSaved = (savedProfile: AdventureProfile) => {
    updateProfile(savedProfile);
    setIsEditingProfile(false);
    setScreen('TITLE_MAP');
  };

  const handleStartZone = async (zone: AdventureZone, useDoubleCoin: boolean) => {
    if (!profile) return;
    setActiveZone(zone);
    setLoadingRun(true);
    setLoadError(null);

    try {
      const apiKey = getStoredApiKey();
      const targetChapters =
        zone.chapterId === 'ch7'
          ? ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6']
          : [zone.chapterId];
      const result = await requestQuestions(
        zone.name,
        ENCOUNTER_COUNT,
        apiKey,
        true,
        difficulty,
        targetChapters
      );

      if (useDoubleCoin && profile.consumables.doubleCoin > 0) {
        updateProfile({
          ...profile,
          consumables: {
            ...profile.consumables,
            doubleCoin: Math.max(0, profile.consumables.doubleCoin - 1),
          },
        });
        setDoubleCoinActive(true);
      } else {
        setDoubleCoinActive(false);
      }

      setRunQuestions(result.questions.slice(0, ENCOUNTER_COUNT));
      setRunSource(result.source);
      setStageSummary(null);
      setRunSeed((s) => s + 1);
      setScreen('PLAYING_MOVING');
    } catch {
      setLoadError('Không thể tải câu hỏi cho vùng đất này. Bé hãy thử lại nhé!');
    } finally {
      setLoadingRun(false);
    }
  };

  const handleUseConsumable = useCallback(
    (key: 'potion' | 'hintKey'): boolean => {
      if (!profile || (profile.consumables[key] || 0) <= 0) return false;
      updateProfile({
        ...profile,
        consumables: {
          ...profile.consumables,
          [key]: Math.max(0, profile.consumables[key] - 1),
        },
      });
      return true;
    },
    [profile, updateProfile]
  );

  const handleStageComplete = (summary: StageRunSummary) => {
    if (!profile || !activeZone) return;

    const accuracy = summary.firstTryCorrectCount / Math.max(1, summary.totalEncounters);
    const stars = accuracy >= 0.8 ? 3 : accuracy >= 0.5 ? 2 : 1;
    const prevZone = profile.zoneProgress[activeZone.chapterId];

    const updatedProfile: AdventureProfile = {
      ...profile,
      coins: profile.coins + summary.coinsEarned,
      totalCoinsEarned: profile.totalCoinsEarned + summary.coinsEarned,
      zoneProgress: {
        ...profile.zoneProgress,
        [activeZone.chapterId]: {
          bestStars: Math.max(prevZone?.bestStars || 0, stars),
          clears: (prevZone?.clears || 0) + 1,
          bestCoins: Math.max(prevZone?.bestCoins || 0, summary.coinsEarned),
          lastClearedAt: Date.now(),
        },
      },
    };
    updateProfile(updatedProfile);

    // Record inside shared study history / scoreboard
    onRecordSaved({
      lessonId: `adv_${activeZone.chapterId}`,
      lessonTitle: `Phiêu lưu · ${activeZone.name}`,
      score: summary.firstTryCorrectCount * 10,
      totalScore: summary.totalEncounters * 10,
      correctCount: summary.firstTryCorrectCount,
      totalQuestions: summary.totalEncounters,
      source: runSource,
      difficulty,
      mode: 'adventure',
      selectedChapters: [activeZone.chapterId],
    });

    setStageSummary(summary);
    setScreen('STAGE_CLEAR');
    sound.playVictory();
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  };

  if (loadingRun) {
    return <LoadingScreen />;
  }

  if (screen === 'CHARACTER_SETUP' || !profile) {
    return (
      <CharacterSetup
        existingProfile={isEditingProfile ? profile : null}
        onComplete={handleCharacterSaved}
        onBack={() => {
          if (isEditingProfile && profile) {
            setIsEditingProfile(false);
            setScreen('TITLE_MAP');
          } else {
            onExitToMainHome();
          }
        }}
      />
    );
  }

  if (screen === 'SHOP_AND_HOME') {
    return (
      <ShopAndHomeView
        profile={profile}
        onUpdateProfile={updateProfile}
        onBackToMap={() => setScreen('TITLE_MAP')}
      />
    );
  }

  if (screen === 'PLAYING_MOVING' && activeZone && runQuestions.length > 0) {
    return (
      <AdventureStageView
        key={runSeed}
        profile={profile}
        zone={activeZone}
        questions={runQuestions}
        difficulty={difficulty}
        doubleCoinActive={doubleCoinActive}
        onUseConsumable={handleUseConsumable}
        onStageComplete={handleStageComplete}
        onExitToMap={() => setScreen('TITLE_MAP')}
      />
    );
  }

  if (screen === 'STAGE_CLEAR' && activeZone && stageSummary) {
    const accuracy = stageSummary.firstTryCorrectCount / Math.max(1, stageSummary.totalEncounters);
    const stars = accuracy >= 0.8 ? 3 : accuracy >= 0.5 ? 2 : 1;

    return (
      <div className="w-full max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl border-2 border-amber-300 shadow-xl p-6 md:p-8 text-center space-y-6">
          <div className="space-y-1">
            <div className="text-xs font-bold text-amber-700">
              Hoàn thành vùng đất {activeZone.zoneNumber} · {activeZone.name}
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-800">
              Chúc mừng {profile.name}!
            </h2>
          </div>

          <div className="flex items-center justify-center gap-4">
            <HeroAvatar
              appearance={profile.appearance}
              equipped={profile.equipped}
              pose="celebrate"
              size={128}
            />
            <MonsterSprite
              monster={{
                id: 'victory_chest',
                name: 'Rương kho báu lớn',
                kind: 'chest',
                primaryColor: '#B45309',
                accentColor: '#FACC15',
                taunt: '',
                isChest: true,
              }}
              state="opened"
              size={120}
            />
          </div>

          {/* Stars */}
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 ${
                  s <= stars ? 'text-amber-400 fill-amber-400 drop-shadow-sm' : 'text-slate-200'
                }`}
              />
            ))}
          </div>

          {/* Summary Numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center tabular-nums">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="text-xs font-bold text-amber-800">Xu vàng nhận được</div>
              <div className="mt-1 text-2xl font-black text-amber-900 flex items-center justify-center gap-1">
                <Coins className="w-5 h-5 text-amber-500" />
                +{stageSummary.coinsEarned}
              </div>
              {stageSummary.doubleCoinUsed && (
                <div className="text-[11px] font-bold text-emerald-700 mt-0.5">Đã áp dụng Bùa ×2 xu</div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs font-bold text-emerald-800">Đúng ngay lần đầu</div>
              <div className="mt-1 text-2xl font-black text-emerald-900">
                {stageSummary.firstTryCorrectCount}/{stageSummary.totalEncounters}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200">
              <div className="text-xs font-bold text-sky-800">Thưởng tính nhẩm nhanh</div>
              <div className="mt-1 text-2xl font-black text-sky-900">
                {stageSummary.speedBonusCount} câu
              </div>
            </div>
          </div>

          <div className="text-sm font-bold text-slate-600 tabular-nums">
            Tổng số xu vàng hiện tại của bé: <strong className="text-amber-700">{profile.coins} xu</strong>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                sound.playSelect();
                setScreen('SHOP_AND_HOME');
              }}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-sm md:text-base shadow-md flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              <span>Vào Cửa hàng & Nâng nhà</span>
            </button>

            <button
              type="button"
              onClick={() => handleStartZone(activeZone, false)}
              className="px-5 py-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-extrabold text-sm md:text-base flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chơi lại vùng này</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSelect();
                setScreen('TITLE_MAP');
              }}
              className="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm md:text-base flex items-center gap-2 cursor-pointer"
            >
              <Map className="w-4 h-4" />
              <span>Về bản đồ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {loadError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold text-center">
          {loadError}
        </div>
      )}
      <WorldMapView
        profile={profile}
        difficulty={difficulty}
        onChangeDifficulty={setDifficulty}
        onSelectZone={handleStartZone}
        onOpenShopAndHome={() => setScreen('SHOP_AND_HOME')}
        onEditCharacter={() => {
          setIsEditingProfile(true);
          setScreen('CHARACTER_SETUP');
        }}
        onBackToMainHome={onExitToMainHome}
      />
    </div>
  );
};
