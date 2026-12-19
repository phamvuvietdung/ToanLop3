import React, { useState } from 'react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { AdventureAppearance, AdventureProfile } from '../../types';
import {
  HAIR_COLORS,
  HAIR_STYLES,
  SKIN_TONES,
  STARTER_SHIRT_COLORS,
  createDefaultAdventureProfile,
} from '../../data/adventureCatalog';
import { HeroAvatar } from './HeroAvatar';
import { sound } from '../../utils/audio';

interface CharacterSetupProps {
  existingProfile?: AdventureProfile | null;
  onComplete: (profile: AdventureProfile) => void;
  onBack: () => void;
}

export const CharacterSetup: React.FC<CharacterSetupProps> = ({
  existingProfile,
  onComplete,
  onBack,
}) => {
  const [name, setName] = useState(existingProfile?.name || '');
  const [appearance, setAppearance] = useState<AdventureAppearance>(
    existingProfile?.appearance || {
      skinTone: SKIN_TONES[0].hex,
      hairStyle: 'short',
      hairColor: HAIR_COLORS[0].hex,
      starterShirtColor: STARTER_SHIRT_COLORS[0].hex,
    }
  );
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(existingProfile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError('Bé hãy nhập tên nhân vật trước khi lên đường nhé!');
      sound.playIncorrect();
      return;
    }
    sound.playVictory();
    if (existingProfile) {
      onComplete({
        ...existingProfile,
        name: cleaned.slice(0, 18),
        appearance,
      });
    } else {
      onComplete(createDefaultAdventureProfile(cleaned, appearance));
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="bg-white/95 rounded-3xl border-2 border-amber-200 shadow-xl p-6 md:p-8">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-bold text-amber-700 mb-1">
              Hành Trình Kho Báu Toán Học
            </p>
            <h2 className="text-2xl md:text-3xl font-black text-slate-800">
              {isEditing ? 'Chỉnh sửa nhân vật của bé' : 'Tạo nhân vật phiêu lưu'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onBack();
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          {/* Live Character Preview */}
          <div className="md:col-span-5 flex flex-col items-center justify-between bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100 rounded-2xl p-6 border border-sky-200">
            <div className="text-center">
              <div className="text-sm font-black text-slate-800 truncate max-w-[200px]">
                {name.trim() || 'Nhà Thám Hiểm'}
              </div>
              <div className="text-xs font-semibold text-slate-600 mt-0.5">
                {isEditing ? 'Đang mặc trang bị hiện tại' : 'Sẵn sàng khám phá 7 vùng đất'}
              </div>
            </div>

            <div className="my-4 animate-float">
              <HeroAvatar
                appearance={appearance}
                equipped={
                  existingProfile?.equipped || {
                    outfitId: null,
                    hatId: null,
                    weaponId: 'weapon_wood_sword',
                    shieldId: null,
                  }
                }
                pose="celebrate"
                size={168}
              />
            </div>

            {!isEditing && (
              <div className="w-full text-center pt-3 border-t border-sky-200/80 text-xs font-bold text-emerald-900">
                Quà tân thủ: 100 xu vàng · Kiếm gỗ · Lều nhỏ · 1 Bình hồi tim · 2 Chìa khóa gợi ý
              </div>
            )}
          </div>

          {/* Customization Controls */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-5">
            <div>
              <label htmlFor="hero-name-input" className="block text-sm font-black text-slate-800 mb-2">
                Tên nhân vật của bé
              </label>
              <input
                id="hero-name-input"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ví dụ: Minh Kho Báu, Bông Đáng Yêu..."
                className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 focus:border-amber-500 outline-none text-base font-extrabold text-slate-800 bg-slate-50 focus:bg-white transition-colors"
              />
              {error && (
                <p className="mt-1.5 text-xs font-bold text-rose-600">{error}</p>
              )}
            </div>

            {/* Hair Style */}
            <div>
              <div className="text-sm font-black text-slate-800 mb-2">Kiểu tóc</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HAIR_STYLES.map((style) => {
                  const active = appearance.hairStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setAppearance((prev) => ({ ...prev, hairStyle: style.id }));
                      }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Skin Tone & Hair Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-sm font-black text-slate-800 mb-2">Màu da</div>
                <div className="flex items-center gap-2.5">
                  {SKIN_TONES.map((tone) => {
                    const active = appearance.skinTone === tone.hex;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => {
                          sound.playSelect();
                          setAppearance((prev) => ({ ...prev, skinTone: tone.hex }));
                        }}
                        title={tone.label}
                        className={`w-11 h-11 rounded-full border-3 flex items-center justify-center cursor-pointer transition-transform ${
                          active ? 'border-amber-500 scale-110 shadow-sm' : 'border-slate-200 hover:scale-105'
                        }`}
                        style={{ backgroundColor: tone.hex }}
                      >
                        {active && <Check className="w-4 h-4 text-slate-800" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-sm font-black text-slate-800 mb-2">Màu tóc</div>
                <div className="flex items-center gap-2.5">
                  {HAIR_COLORS.map((c) => {
                    const active = appearance.hairColor === c.hex;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          sound.playSelect();
                          setAppearance((prev) => ({ ...prev, hairColor: c.hex }));
                        }}
                        title={c.label}
                        className={`w-11 h-11 rounded-full border-3 flex items-center justify-center cursor-pointer transition-transform ${
                          active ? 'border-amber-500 scale-110 shadow-sm' : 'border-slate-200 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {active && <Check className="w-4 h-4 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Starter Shirt */}
            <div>
              <div className="text-sm font-black text-slate-800 mb-2">Màu áo khởi đầu</div>
              <div className="flex flex-wrap items-center gap-2.5">
                {STARTER_SHIRT_COLORS.map((c) => {
                  const active = appearance.starterShirtColor === c.hex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setAppearance((prev) => ({ ...prev, starterShirtColor: c.hex }));
                      }}
                      className={`px-3 py-2 rounded-xl border-2 flex items-center gap-2 text-xs font-extrabold cursor-pointer transition-all ${
                        active ? 'border-amber-500 bg-amber-50 text-slate-900' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-base md:text-lg shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isEditing ? 'Lưu thay đổi' : 'Bắt đầu hành trình'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
