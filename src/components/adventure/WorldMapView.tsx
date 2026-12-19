import React, { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Home,
  Play,
  Shield,
  ShoppingBag,
  Star,
  UserCog,
  Sparkles,
} from 'lucide-react';
import { AdventureProfile, AdventureZone, DifficultyLevel } from '../../types';
import { ADVENTURE_ZONES, HOUSE_LEVEL_INFO } from '../../data/adventureCatalog';
import {
  computeEquipmentStats,
  getClearedZonesCount,
  getTotalStars,
} from '../../utils/adventureStorage';
import { HeroAvatar } from './HeroAvatar';
import { sound } from '../../utils/audio';
import worldMapImg from '../../assets/images/adventure_world_map_1797671753022.jpg';

interface WorldMapViewProps {
  profile: AdventureProfile;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (d: DifficultyLevel) => void;
  onSelectZone: (zone: AdventureZone, useDoubleCoin: boolean) => void;
  onOpenShopAndHome: () => void;
  onEditCharacter: () => void;
  onBackToMainHome: () => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  profile,
  difficulty,
  onChangeDifficulty,
  onSelectZone,
  onOpenShopAndHome,
  onEditCharacter,
  onBackToMainHome,
}) => {
  const [selectedZone, setSelectedZone] = useState<AdventureZone>(ADVENTURE_ZONES[0]);
  const [useDoubleCoin, setUseDoubleCoin] = useState<boolean>(false);

  const stats = computeEquipmentStats(profile);
  const totalStars = getTotalStars(profile);
  const clearedZones = getClearedZonesCount(profile);
  const houseInfo = HOUSE_LEVEL_INFO[profile.houseLevel] || HOUSE_LEVEL_INFO[1];
  const zoneProg = profile.zoneProgress[selectedZone.chapterId];

  const handleStartSelectedZone = () => {
    sound.playBattleStart();
    onSelectZone(selectedZone, useDoubleCoin && profile.consumables.doubleCoin > 0);
  };

  return (
    <div className="w-full space-y-5">
      {/* Compact Hero HUD Bar */}
      <div className="bg-white/95 rounded-3xl border-2 border-amber-200 shadow-lg p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onEditCharacter();
            }}
            className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0 overflow-hidden hover:border-amber-400 transition-colors cursor-pointer"
            title="Chỉnh sửa nhân vật"
          >
            <HeroAvatar
              appearance={profile.appearance}
              equipped={profile.equipped}
              pose="idle"
              size={64}
            />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xl md:text-2xl font-black text-slate-800 truncate">
                {profile.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  sound.playSelect();
                  onEditCharacter();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                title="Đổi tên / ngoại hình"
              >
                <UserCog className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm font-bold text-slate-600 mt-0.5 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Coins className="w-4 h-4 text-amber-500" />
                {profile.coins} xu
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                {totalStars}/21 sao
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-700">
                {houseInfo.name}
              </span>
              {stats.bonusCoinsPerCorrect > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-emerald-700">+{stats.bonusCoinsPerCorrect} xu/câu</span>
                </>
              )}
              {stats.shieldChargesPerRun > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-sky-700">
                    <Shield className="w-3.5 h-3.5" />
                    {stats.shieldChargesPerRun} khiên
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onOpenShopAndHome();
            }}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-sm shadow-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cửa hàng & Nhà</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onBackToMainHome();
            }}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </button>
        </div>
      </div>

      {/* Main Split: Interactive World Map + Zone Brief Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* World Map Canvas */}
        <div className="xl:col-span-8 bg-white rounded-3xl border-2 border-sky-200 shadow-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-black text-slate-800">
              Bản đồ 7 vùng đất kho báu
            </div>
            <div className="text-xs font-bold text-slate-500 tabular-nums">
              Đã chinh phục {clearedZones}/7 vùng · Chọn một điểm trên bản đồ
            </div>
          </div>

          <div className="relative w-full aspect-[16/9] bg-sky-200 overflow-hidden">
            <img
              src={worldMapImg}
              alt="Bản đồ 7 vùng đất kho báu Toán lớp 3"
              className="w-full h-full object-cover select-none"
              referrerPolicy="no-referrer"
            />

            {/* Soft vignette for button readability */}
            <div className="absolute inset-0 bg-slate-900/5 pointer-events-none" />

            {/* 7 Interactive Landmarks */}
            {ADVENTURE_ZONES.map((zone) => {
              const prog = profile.zoneProgress[zone.chapterId];
              const isSelected = selectedZone.chapterId === zone.chapterId;
              const stars = prog?.bestStars || 0;

              return (
                <button
                  key={zone.chapterId}
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setSelectedZone(zone);
                  }}
                  style={{ left: `${zone.mapX}%`, top: `${zone.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded-2xl ${
                    isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                  }`}
                >
                  <div
                    className={`w-10 h-10 md:w-12 md:h-12 rounded-full ${zone.accentClass} text-white font-black text-sm md:text-base flex items-center justify-center shadow-lg border-3 ${
                      isSelected ? 'border-yellow-300 ring-4 ring-white/80' : 'border-white'
                    }`}
                  >
                    {zone.zoneNumber}
                  </div>
                  <div
                    className={`mt-1 px-2 py-0.5 rounded-lg text-[10px] md:text-xs font-black whitespace-nowrap shadow-md border ${
                      isSelected
                        ? 'bg-amber-500 text-white border-yellow-200'
                        : 'bg-white/95 text-slate-800 border-slate-200 group-hover:bg-amber-50'
                    }`}
                  >
                    {zone.shortTitle}
                  </div>
                  {stars > 0 && (
                    <div className="mt-0.5 flex items-center gap-0.5 bg-slate-900/70 px-1.5 py-0.5 rounded-md">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${
                            s <= stars
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-slate-400'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Zone Launch Panel */}
        <div className="xl:col-span-4 bg-white rounded-3xl border-2 border-amber-200 shadow-lg p-5 md:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-bold text-slate-500 mb-1">
                Vùng đất {selectedZone.zoneNumber} / 7 · {selectedZone.subtitle}
              </div>
              <h3 className="text-2xl font-black text-slate-800 leading-tight">
                {selectedZone.name}
              </h3>
              <div className="mt-2.5 flex items-center gap-2 text-xs font-bold text-slate-600 tabular-nums">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= (zoneProg?.bestStars || 0)
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span aria-hidden="true">·</span>
                <span>
                  {zoneProg?.clears
                    ? `Đã vượt ${zoneProg.clears} lần`
                    : 'Chưa khám phá'}
                </span>
              </div>
            </div>

            {/* Stage Preview */}
            <div className="space-y-2 text-sm text-slate-700">
              <div className="font-black text-slate-800">Hành trình gồm 6 chặng:</div>
              <ul className="space-y-1.5 text-xs md:text-sm font-semibold text-slate-600">
                <li>• 4 quái vật canh đường theo đúng chủ đề Toán 3</li>
                <li>• 1 rương kho báu vàng chứa nhiều xu thưởng</li>
                <li>• Boss cuối: <span className="font-black text-rose-700">{selectedZone.boss.name}</span></li>
              </ul>
            </div>

            {/* Difficulty Segmented Control */}
            <div className="space-y-2">
              <div className="text-xs font-black text-slate-700">Độ khó chuyến đi</div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    onChangeDifficulty('basic');
                  }}
                  className={`py-2 rounded-xl text-xs md:text-sm font-extrabold cursor-pointer transition-all ${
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
                    onChangeDifficulty('advanced');
                  }}
                  className={`py-2 rounded-xl text-xs md:text-sm font-extrabold cursor-pointer transition-all ${
                    difficulty === 'advanced'
                      ? 'bg-white text-rose-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Nâng cao (×1.5 xu)
                </button>
              </div>
            </div>

            {/* Double coin charm toggle if owned */}
            <div className="pt-1">
              {profile.consumables.doubleCoin > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setUseDoubleCoin((v) => !v);
                  }}
                  className={`w-full p-3 rounded-2xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    useDoubleCoin
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Dùng Bùa nhân đôi xu (Còn {profile.consumables.doubleCoin})</span>
                  </div>
                  <span className="text-xs font-black">
                    {useDoubleCoin ? 'Đang bật' : 'Tắt'}
                  </span>
                </button>
              ) : (
                <p className="text-xs font-semibold text-slate-500">
                  Mẹo: Ghé Cửa hàng mua Bùa nhân đôi xu hoặc nâng cấp vũ khí để kiếm vàng nhanh hơn!
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleStartSelectedZone}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Bắt đầu phiêu lưu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSelect();
                onOpenShopAndHome();
              }}
              className="w-full py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4 text-amber-600" />
              <span>Về thăm nhà & Mua sắm</span>
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Zone Quick Picker Strip (accessible on small screens too) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {ADVENTURE_ZONES.map((zone) => {
          const isSelected = selectedZone.chapterId === zone.chapterId;
          const stars = profile.zoneProgress[zone.chapterId]?.bestStars || 0;
          return (
            <button
              key={zone.chapterId}
              type="button"
              onClick={() => {
                sound.playSelect();
                setSelectedZone(zone);
              }}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-amber-50 border-amber-500 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="text-[11px] font-bold text-slate-500">Chủ đề {zone.zoneNumber}</div>
              <div className="text-xs font-black text-slate-800 truncate mt-0.5">{zone.shortTitle}</div>
              <div className="flex items-center gap-0.5 mt-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-3 h-3 ${s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
