import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const ADVENTURE_FILE = path.join(DATA_DIR, 'adventure_profile.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      console.warn('Could not create data dir:', e);
    }
  }
}

export interface ServerAdventureProfile {
  initialized: boolean;
  name: string;
  appearance: {
    skinTone: string;
    hairStyle: 'short' | 'spiky' | 'bob' | 'ponytail';
    hairColor: string;
    starterShirtColor: string;
  };
  coins: number;
  totalCoinsEarned: number;
  ownedItemIds: string[];
  equipped: {
    outfitId: string | null;
    hatId: string | null;
    weaponId: string;
    shieldId: string | null;
  };
  houseLevel: number;
  consumables: {
    potion: number;
    hintKey: number;
    doubleCoin: number;
  };
  zoneProgress: Record<
    string,
    {
      bestStars: number;
      clears: number;
      bestCoins: number;
      lastClearedAt?: number;
    }
  >;
  updatedAt: number;
}

export function readServerAdventureProfile(): ServerAdventureProfile | null {
  try {
    ensureDataDir();
    if (!fs.existsSync(ADVENTURE_FILE)) {
      return null;
    }
    const content = fs.readFileSync(ADVENTURE_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && typeof parsed.name === 'string') {
      return parsed as ServerAdventureProfile;
    }
    return null;
  } catch (err) {
    console.warn('Error reading adventure profile file:', err);
    return null;
  }
}

export function writeServerAdventureProfile(profile: ServerAdventureProfile): void {
  try {
    ensureDataDir();
    fs.writeFileSync(ADVENTURE_FILE, JSON.stringify(profile, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Error writing adventure profile file:', err);
  }
}
