import { BAITS, BASE_BAITS, FISH_SPECIES } from '../data/config.js';

export const SAVE_KEY = 'quiet_bay_fishing_v7';

export function createDefaultSave() {
  return {
    coins: 60,
    xp: 0,
    level: 1,
    caughtCount: 0,
    releasedCount: 0,
    trophyCount: 0,
    morphCount: 0,
    tournamentsWon: 0,
    record: null,
    locRecords: {},
    selectedBait: 'worm',
    unlockedBaits: BASE_BAITS.slice(),
    baitCounts: {},
    tackleIndex: 0,
    dragIndex: 1,
    spinTempo: 'steady',
    selectedLocation: 0,
    unlockedLocations: [0],
    seasonIndex: 1,
    rodPower: 1,
    reelPower: 1,
    linePower: 1,
    hasSonar: false,
    hasPier: false,
    hasBoat: false,
    durability: 100,
    questIndex: 0,
    questProgress: 0,
    npcRep: 0,
    challengeIndex: 0,
    challengeProgress: 0,
    fishOfDay: FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)].id,
    npcOrder: null,
    encyclopedia: {},
    bagHistory: [],
    claimedAchievements: [],
    lastDailyDate: '',
    dailyStreak: 0,
    soundOn: true,
    tutorialDone: false,
  };
}

export function ensureNpcOrder(save) {
  if (save.npcOrder) return;
  const sp = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
  const minW = Number((sp.minW + (sp.maxW - sp.minW) * 0.45).toFixed(1));
  save.npcOrder = { speciesId: sp.id, name: sp.name, minW };
}

export function normalizeSave(rawObj) {
  const save = createDefaultSave();
  if (rawObj && typeof rawObj === 'object') {
    Object.assign(save, rawObj);
  }

  if (!BAITS[save.selectedBait]) save.selectedBait = 'worm';
  if (!save.baitCounts || typeof save.baitCounts !== 'object') save.baitCounts = {};
  if (!Array.isArray(save.unlockedBaits)) save.unlockedBaits = BASE_BAITS.slice();
  for (const id of BASE_BAITS) {
    if (!save.unlockedBaits.includes(id)) save.unlockedBaits.push(id);
  }
  if (!BASE_BAITS.includes(save.selectedBait) && !(save.baitCounts[save.selectedBait] > 0)) {
    save.selectedBait = 'worm';
  }
  if (!save.unlockedBaits.includes(save.selectedBait)) save.selectedBait = 'worm';
  if (!Array.isArray(save.bagHistory)) save.bagHistory = [];
  if (!save.locRecords || typeof save.locRecords !== 'object') save.locRecords = {};
  if (!save.encyclopedia || typeof save.encyclopedia !== 'object') save.encyclopedia = {};
  if (!Array.isArray(save.unlockedLocations)) save.unlockedLocations = [0];
  if (!save.linePower || save.linePower < 1) save.linePower = 1;
  if (!Array.isArray(save.claimedAchievements)) save.claimedAchievements = [];
  if (save.caughtCount > 0) save.tutorialDone = true;

  ensureNpcOrder(save);
  return save;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      return normalizeSave(JSON.parse(raw));
    }
  } catch {
    // Ignore corrupt or blocked localStorage
  }
  return normalizeSave(null);
}

export function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSaveStorage() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
  return normalizeSave(null);
}

export function exportSaveJson(save) {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSave(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.coins !== 'number') {
    throw new Error('Некорректный формат файла сохранения');
  }
  return normalizeSave(parsed);
}
