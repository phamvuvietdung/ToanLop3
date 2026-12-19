import { AdventureProfile, AdventureZoneProgress } from '../types';
import { getShopItemById } from '../data/adventureCatalog';

const STORAGE_KEY = 'toan_lop3_adventure_profile_v1';

let memoryCache: AdventureProfile | null = null;

export function getAdventureProfile(): AdventureProfile | null {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdventureProfile;
    if (parsed && parsed.initialized && typeof parsed.name === 'string') {
      memoryCache = parsed;
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAdventureProfile(profile: AdventureProfile): AdventureProfile {
  const updated: AdventureProfile = {
    ...profile,
    updatedAt: Date.now(),
  };
  memoryCache = updated;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Không thể lưu hồ sơ phiêu lưu vào localStorage:', err);
  }

  // Background sync to Express server
  fetch('/api/adventure', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updated),
  }).catch(() => {});

  return updated;
}

export async function syncAdventureProfileWithServer(): Promise<AdventureProfile | null> {
  const local = getAdventureProfile();
  try {
    const res = await fetch('/api/adventure/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ localProfile: local }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.profile && data.profile.initialized) {
        memoryCache = data.profile;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.profile));
        return data.profile;
      }
    }
  } catch {
    // Offline fallback safely uses localStorage
  }
  return local;
}

export function computeEquipmentStats(profile: AdventureProfile): {
  bonusCoinsPerCorrect: number;
  shieldChargesPerRun: number;
} {
  const equippedIds = [
    profile.equipped.outfitId,
    profile.equipped.hatId,
    profile.equipped.weaponId,
    profile.equipped.shieldId,
  ];
  let bonusCoinsPerCorrect = 0;
  let shieldChargesPerRun = 0;

  for (const id of equippedIds) {
    const item = getShopItemById(id);
    if (!item) continue;
    bonusCoinsPerCorrect += item.bonusCoinsPerCorrect || 0;
    shieldChargesPerRun += item.shieldChargesPerRun || 0;
  }

  return { bonusCoinsPerCorrect, shieldChargesPerRun };
}

export function getTotalStars(profile: AdventureProfile): number {
  return (Object.values(profile.zoneProgress) as AdventureZoneProgress[]).reduce(
    (sum, z) => sum + (z.bestStars || 0),
    0
  );
}

export function getClearedZonesCount(profile: AdventureProfile): number {
  return (Object.values(profile.zoneProgress) as AdventureZoneProgress[]).filter(
    (z) => z.clears > 0
  ).length;
}
