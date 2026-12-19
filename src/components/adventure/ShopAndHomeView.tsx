import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Home,
  Shield,
  Shirt,
  Crown,
  Sword,
  Package,
} from 'lucide-react';
import { AdventureProfile, ShopCategory, ShopItem } from '../../types';
import {
  HOUSE_LEVEL_INFO,
  SHOP_ITEMS,
} from '../../data/adventureCatalog';
import { computeEquipmentStats } from '../../utils/adventureStorage';
import { HeroAvatar } from './HeroAvatar';
import { HouseVisual } from './HouseVisual';
import { sound } from '../../utils/audio';
import homeMeadowImg from '../../assets/images/adventure_home_meadow_1797671752611.jpg';

interface ShopAndHomeViewProps {
  profile: AdventureProfile;
  onUpdateProfile: (next: AdventureProfile) => void;
  onBackToMap: () => void;
}

const SHOP_TABS: Array<{ id: ShopCategory; label: string; icon: React.ReactNode }> = [
  { id: 'outfit', label: 'Quần áo', icon: <Shirt className="w-4 h-4" /> },
  { id: 'hat', label: 'Mũ', icon: <Crown className="w-4 h-4" /> },
  { id: 'weapon', label: 'Vũ khí', icon: <Sword className="w-4 h-4" /> },
  { id: 'shield', label: 'Khiên', icon: <Shield className="w-4 h-4" /> },
  { id: 'house', label: 'Nhà cửa', icon: <Home className="w-4 h-4" /> },
  { id: 'consumable', label: 'Vật phẩm', icon: <Package className="w-4 h-4" /> },
];

export const ShopAndHomeView: React.FC<ShopAndHomeViewProps> = ({
  profile,
  onUpdateProfile,
  onBackToMap,
}) => {
  const [activeTab, setActiveTab] = useState<ShopCategory>('outfit');
  const [toast, setToast] = useState<string | null>(null);

  const items = SHOP_ITEMS.filter((item) => item.category === activeTab);
  const stats = computeEquipmentStats(profile);
  const houseInfo = HOUSE_LEVEL_INFO[profile.houseLevel] || HOUSE_LEVEL_INFO[1];

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const isEquipped = (item: ShopItem): boolean => {
    if (item.category === 'outfit') return profile.equipped.outfitId === item.id;
    if (item.category === 'hat') return profile.equipped.hatId === item.id;
    if (item.category === 'weapon') return profile.equipped.weaponId === item.id;
    if (item.category === 'shield') return profile.equipped.shieldId === item.id;
    return false;
  };

  const handleEquip = (item: ShopItem) => {
    sound.playSelect();
    const nextEquipped = { ...profile.equipped };
    if (item.category === 'outfit') {
      nextEquipped.outfitId = nextEquipped.outfitId === item.id ? null : item.id;
    } else if (item.category === 'hat') {
      nextEquipped.hatId = nextEquipped.hatId === item.id ? null : item.id;
    } else if (item.category === 'weapon') {
      nextEquipped.weaponId = item.id;
    } else if (item.category === 'shield') {
      nextEquipped.shieldId = nextEquipped.shieldId === item.id ? null : item.id;
    }
    onUpdateProfile({
      ...profile,
      equipped: nextEquipped,
    });
    showNotice(`Đã trang bị ${item.name}!`);
  };

  const handleBuy = (item: ShopItem) => {
    if (profile.coins < item.price) {
      sound.playIncorrect();
      showNotice(`Cần thêm ${item.price - profile.coins} xu vàng nữa bé ơi!`);
      return;
    }

    if (item.category === 'consumable' && item.consumableKey) {
      sound.playCoin();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - item.price,
        consumables: {
          ...profile.consumables,
          [item.consumableKey]: (profile.consumables[item.consumableKey] || 0) + 1,
        },
      });
      showNotice(`Đã mua thêm 1 ${item.name}!`);
      return;
    }

    if (item.category === 'house' && item.houseLevelValue) {
      if (item.houseLevelValue <= profile.houseLevel) return;
      if (item.houseLevelValue > profile.houseLevel + 1) {
        sound.playIncorrect();
        showNotice(`Bé hãy nâng cấp nhà cấp ${profile.houseLevel + 1} trước nhé!`);
        return;
      }
      sound.playUpgrade();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - item.price,
        houseLevel: item.houseLevelValue,
      });
      showNotice(`Chúc mừng bé đã xây được ${item.name}!`);
      return;
    }

    // Permanent gear purchase + auto-equip
    sound.playUpgrade();
    const nextEquipped = { ...profile.equipped };
    if (item.category === 'outfit') nextEquipped.outfitId = item.id;
    if (item.category === 'hat') nextEquipped.hatId = item.id;
    if (item.category === 'weapon') nextEquipped.weaponId = item.id;
    if (item.category === 'shield') nextEquipped.shieldId = item.id;

    onUpdateProfile({
      ...profile,
      coins: profile.coins - item.price,
      ownedItemIds: profile.ownedItemIds.includes(item.id)
        ? profile.ownedItemIds
        : [...profile.ownedItemIds, item.id],
      equipped: nextEquipped,
    });
    showNotice(`Đã mua và mặc ${item.name}!`);
  };

  return (
    <div className="w-full space-y-5">
      {/* Top Bar */}
      <div className="bg-white/95 rounded-3xl border-2 border-amber-200 shadow-lg p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-amber-700">Ngôi nhà & Cửa hàng kho báu</div>
          <h2 className="text-2xl font-black text-slate-800">
            Mua sắm & Nâng cấp cho {profile.name}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-2 font-black text-amber-900 tabular-nums">
            <Coins className="w-5 h-5 text-amber-500" />
            <span>{profile.coins} xu vàng</span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              onBackToMap();
            }}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về bản đồ</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-extrabold text-center shadow-md">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Home & Character Live Showcase */}
        <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-sky-200 shadow-lg overflow-hidden flex flex-col">
          <div className="relative aspect-[16/11] w-full bg-sky-200 overflow-hidden">
            <img
              src={homeMeadowImg}
              alt="Thảo nguyên ngôi nhà của bé"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-x-0 bottom-2 flex items-end justify-center gap-2 px-4">
              <div className="drop-shadow-lg -mr-3">
                <HouseVisual level={profile.houseLevel} size={235} />
              </div>
              <div className="drop-shadow-md pb-1">
                <HeroAvatar
                  appearance={profile.appearance}
                  equipped={profile.equipped}
                  pose="celebrate"
                  size={104}
                />
              </div>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-bold text-slate-500">
                Nhà cấp {profile.houseLevel} / 4
              </div>
              <h3 className="text-xl font-black text-slate-800">{houseInfo.name}</h3>
              <p className="text-sm font-medium text-slate-600 mt-1">{houseInfo.desc}</p>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs font-bold tabular-nums">
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-900">
                <div className="text-emerald-700 font-semibold">Thưởng trang bị</div>
                <div className="text-base font-black mt-0.5">
                  +{stats.bonusCoinsPerCorrect} xu / câu
                </div>
              </div>
              <div className="p-3 rounded-xl bg-sky-50 text-sky-900">
                <div className="text-sky-700 font-semibold">Khiên bảo vệ</div>
                <div className="text-base font-black mt-0.5">
                  {stats.shieldChargesPerRun} lần / chuyến
                </div>
              </div>
            </div>

            <div className="text-xs font-bold text-slate-600 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
              <span>Bình tim: <strong className="text-rose-700">{profile.consumables.potion}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Chìa khóa gợi ý: <strong className="text-amber-700">{profile.consumables.hintKey}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Bùa ×2 xu: <strong className="text-emerald-700">{profile.consumables.doubleCoin}</strong></span>
            </div>
          </div>
        </div>

        {/* Right: Shop Catalog */}
        <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-amber-200 shadow-lg p-5 flex flex-col">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-slate-100 scrollbar-none">
            {SHOP_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setActiveTab(tab.id);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    active
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Items Grid */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1 content-start">
            {items.map((item) => {
              const isConsumable = item.category === 'consumable';
              const isHouse = item.category === 'house';
              const owned = !isConsumable && !isHouse && profile.ownedItemIds.includes(item.id);
              const equipped = isEquipped(item);
              const houseReached = isHouse && (item.houseLevelValue || 0) <= profile.houseLevel;
              const houseLocked = isHouse && (item.houseLevelValue || 0) > profile.houseLevel + 1;
              const canAfford = profile.coins >= item.price;
              const ownedCount =
                isConsumable && item.consumableKey
                  ? profile.consumables[item.consumableKey] || 0
                  : 0;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 transition-colors ${
                    equipped || houseReached
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : 'bg-slate-50/60 border-slate-200 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Crisp Visual Swatch / Preview */}
                    <div
                      className="w-12 h-12 rounded-2xl shrink-0 border-2 border-white shadow-sm flex items-center justify-center overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${item.primaryColor}, ${item.secondaryColor || item.primaryColor})`,
                      }}
                    >
                      {isHouse && item.houseLevelValue ? (
                        <HouseVisual level={item.houseLevelValue} size={44} />
                      ) : item.category === 'consumable' ? (
                        <span className="text-xl text-white font-black">
                          {item.consumableKey === 'potion'
                            ? '❤'
                            : item.consumableKey === 'hintKey'
                            ? '🔑'
                            : '×2'}
                        </span>
                      ) : (
                        <span className="text-white font-black text-sm">
                          C{item.tier}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-black text-sm md:text-base text-slate-800 leading-tight">
                        {item.name}
                      </h4>
                      <p className="text-xs font-semibold text-slate-600 mt-1">
                        {item.description}
                      </p>
                      <div className="mt-1.5 text-xs font-extrabold text-emerald-700">
                        {item.bonusLabel}
                        {isConsumable && ownedCount > 0 && (
                          <span className="text-slate-500 font-bold tabular-nums">
                            {' '}· Đang có {ownedCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action button */}
                  {isHouse ? (
                    houseReached ? (
                      <div className="py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black text-center flex items-center justify-center gap-1">
                        <Check className="w-4 h-4" />
                        <span>Đã xây dựng</span>
                      </div>
                    ) : houseLocked ? (
                      <div className="py-2 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold text-center">
                        Cần xây cấp {(item.houseLevelValue || 2) - 1} trước
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuy(item)}
                        className={`py-2.5 rounded-xl text-xs md:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all tabular-nums ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Coins className="w-4 h-4" />
                        <span>Nâng cấp · {item.price} xu</span>
                      </button>
                    )
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleEquip(item)}
                      className={`py-2.5 rounded-xl text-xs md:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        equipped
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border-2 border-slate-300 text-slate-800 hover:border-amber-500'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Đang mặc</span>
                        </>
                      ) : (
                        <span>Mặc ngay</span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuy(item)}
                      className={`py-2.5 rounded-xl text-xs md:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all tabular-nums ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>Mua · {item.price} xu</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
