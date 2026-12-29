import { BAITS, BAIT_ORDER, BASE_BAITS, FISH_SPECIES, LINE_MODELS, LOCATIONS, REEL_MODELS, ROD_MODELS } from '../data/config.js';
import { getCurrentSeasonMeta } from './vkPayments.js';
import { flushVkCloudSave, scheduleVkCloudSave } from './vkBridge.js';

export const SAVE_KEY = 'quiet_bay_fishing_v7';

export function createDefaultSave() {
  return {
    coins: 60,
    gold: 0,
    xp: 0,
    level: 1,
    vipUntil: 0,
    noAds: false,
    adWatchDate: '',
    adWatchCount: 0,
    adTierClaimed: [],
    lastInviteRewardDate: '',
    lastShareRewardDate: '',
    vkFavClaimed: false,
    vkHomeClaimed: false,
    vkNotifClaimed: false,
    vkGroupClaimed: false,
    dailyDay: 0,
    dailyLastClaimDate: '',
    xpBoostFish: 0,
    firstPlayDate: '',
    selectedTitle: 'novice',
    skills: { trophy: 0, power: 0, bite: 0, trade: 0 },
    starterPackBought: false,
    seasonPassPremium: false,
    seasonPassPlus: false,
    seasonPassMonth: '',
    seasonPassXp: 0,
    seasonPassClaimedFree: [],
    seasonPassClaimedPro: [],
    seasonPassBonusClaimed: 0,
    passDailyDate: '',
    passFirstFishDone: false,
    passTasksDoneToday: 0,
    passTourneyDoneToday: false,
    keepnetExtraCap: 0,
    caughtCount: 0,
    releasedCount: 0,
    totalWeight: 0,
    trophyCount: 0,
    morphCount: 0,
    tournamentsWon: 0,
    baitUsage: {},
    record: null,
    locRecords: {},
    selectedBait: 'worm',
    unlockedBaits: ['worm', 'bread'],
    baitCounts: { worm: 20, bread: 15 },
    selectedChum: 'chum_classic',
    chumCounts: { chum_classic: 3 },
    chumMigrated: false,
    wheelLastFreeDate: '',
    wheelAdDate: '',
    wheelAdCount: 0,
    catFedDate: '',
    catLuckUntil: 0,
    friendChallenge: null,
    completedChallenges: [],
    lastChallengeShareDate: '',
    defeatedBosses: [],
    soupXpUntil: 0,
    soupTrophyUntil: 0,
    oldManNoteDate: '',
    ownedFloats: ['float_classic'],
    selectedFloat: 'float_classic',
    catFriendXp: 0,
    hallOfFame: [],
    cabinAmbience: 'fire',
    realTimeSync: false,
    discoveredSpots: {},
    smokerSlots: [],
    trophyWall: [],
    gearPresets: [null, null, null],
    rankExamLevel: 0,
    rankExamProgress: {},
    nightHuntDate: '',
    starterBaitsMigrated: true,
    tackleIndex: 0,
    dragIndex: 1,
    spinTempo: 'steady',
    selectedLocation: 0,
    unlockedLocations: [0],
    seasonIndex: 1,
    rodPower: 1,
    reelPower: 1,
    linePower: 1,
    selectedRod: 'bamboo',
    ownedRods: ['bamboo'],
    selectedReel: 'basic_reel',
    ownedReels: ['basic_reel'],
    selectedLine: 'mono_020',
    ownedLines: ['mono_020'],
    selectedHook: 'hook_1',
    ownedHooks: ['hook_1'],
    selectedLeader: 'leader_1',
    ownedLeaders: ['leader_1'],
    selectedFeeder: 'feeder_1',
    ownedFeeders: ['feeder_1'],
    ownedAccessories: [],
    hasSonar: false,
    hasPier: false,
    hasBoat: false,
    hasRodPod: false,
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
    keepnet: [],
    marketDate: '',
    marketDemand: [],
    specialOrders: [],
    claimedAchievements: [],
    lastDailyDate: '',
    dailyStreak: 0,
    soundOn: true,
    hapticsOn: true,
    floatDepthCm: 150,
    sfxVolume: 0.85,
    ambientVolume: 0.75,
    tutorialDone: false,
    tutorialStep: 0,
  };
}

export function ensureNpcOrder(save) {
  if (save.npcOrder) return;
  const sp = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
  const minW = Number((sp.minW + (sp.maxW - sp.minW) * 0.45).toFixed(1));
  save.npcOrder = { speciesId: sp.id, name: sp.name, minW };
}

export function ensureDailyMarket(save) {
  const today = new Date().toISOString().slice(0, 10);
  if (save.marketDate === today && Array.isArray(save.marketDemand) && save.marketDemand.length === 3) return;
  const pool = FISH_SPECIES.map((s) => s.id).sort(() => Math.random() - 0.5);
  save.marketDate = today;
  save.marketDemand = pool.slice(0, 3);
}

export function createSpecialOrder(save, excludeIds = []) {
  const unlockedIds = (save.unlockedLocations || [0])
    .map((idx) => LOCATIONS[idx]?.id)
    .filter(Boolean);
  let candidates = FISH_SPECIES.filter(
    (sp) => !excludeIds.includes(sp.id) && sp.locs.some((l) => unlockedIds.includes(l))
  );
  if (!candidates.length) {
    candidates = FISH_SPECIES.filter((sp) => !excludeIds.includes(sp.id));
  }
  const sp = candidates[Math.floor(Math.random() * candidates.length)] || FISH_SPECIES[0];
  const mult = sp.rarity === 'epic' ? 2.8 : (sp.rarity === 'rare' ? 2.5 : 2.2);
  const reward = Math.max(20, Math.round(sp.basePrice * mult));
  return { speciesId: sp.id, name: sp.name, reward };
}

export function ensureSpecialOrders(save) {
  if (!Array.isArray(save.specialOrders)) save.specialOrders = [];
  save.specialOrders = save.specialOrders.filter((o) => o && FISH_SPECIES.some((sp) => sp.id === o.speciesId));
  while (save.specialOrders.length < 4) {
    const used = save.specialOrders.map((o) => o.speciesId);
    save.specialOrders.push(createSpecialOrder(save, used));
  }
}

export function normalizeSave(rawObj) {
  const save = createDefaultSave();
  if (rawObj && typeof rawObj === 'object') {
    Object.assign(save, rawObj);
  }

  if (!BAITS[save.selectedBait]) save.selectedBait = 'worm';
  if (!save.baitCounts || typeof save.baitCounts !== 'object') save.baitCounts = {};
  if (!Array.isArray(save.unlockedBaits)) save.unlockedBaits = ['worm', 'bread'];
  if (!save.starterBaitsMigrated) {
    save.baitCounts.worm = Math.max(20, save.baitCounts.worm || 0);
    save.baitCounts.bread = Math.max(15, save.baitCounts.bread || 0);
    if (!save.unlockedBaits.includes('worm')) save.unlockedBaits.push('worm');
    if (!save.unlockedBaits.includes('bread')) save.unlockedBaits.push('bread');
    save.starterBaitsMigrated = true;
  }
  if (!((save.baitCounts[save.selectedBait] || 0) > 0)) {
    const fallback = BAIT_ORDER.find((id) => (save.baitCounts[id] || 0) > 0);
    if (fallback) save.selectedBait = fallback;
  }
  if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
  if (!save.chumMigrated) {
    save.chumCounts.chum_classic = Math.max(3, save.chumCounts.chum_classic || 0);
    save.chumMigrated = true;
  }
  if (!save.selectedChum) save.selectedChum = 'chum_classic';
  if (typeof save.wheelLastFreeDate !== 'string') save.wheelLastFreeDate = '';
  if (typeof save.wheelAdDate !== 'string') save.wheelAdDate = '';
  if (typeof save.wheelAdCount !== 'number') save.wheelAdCount = 0;
  if (typeof save.catFedDate !== 'string') save.catFedDate = '';
  if (typeof save.catLuckUntil !== 'number') save.catLuckUntil = 0;
  if (!Array.isArray(save.completedChallenges)) save.completedChallenges = [];
  if (typeof save.lastChallengeShareDate !== 'string') save.lastChallengeShareDate = '';
  if (!Array.isArray(save.defeatedBosses)) save.defeatedBosses = [];
  if (typeof save.soupXpUntil !== 'number') save.soupXpUntil = 0;
  if (typeof save.soupTrophyUntil !== 'number') save.soupTrophyUntil = 0;
  if (typeof save.oldManNoteDate !== 'string') save.oldManNoteDate = '';
  if (!Array.isArray(save.ownedFloats) || !save.ownedFloats.length) save.ownedFloats = ['float_classic'];
  if (!save.ownedFloats.includes(save.selectedFloat)) save.selectedFloat = save.ownedFloats[0];
  if (typeof save.catFriendXp !== 'number') save.catFriendXp = 0;
  if (!Array.isArray(save.hallOfFame)) save.hallOfFame = [];
  if (!['fire', 'forest', 'night'].includes(save.cabinAmbience)) save.cabinAmbience = 'fire';
  if (!Array.isArray(save.bagHistory)) save.bagHistory = [];
  if (!Array.isArray(save.keepnet)) save.keepnet = [];
  if (!Array.isArray(save.marketDemand)) save.marketDemand = [];
  if (!Array.isArray(save.specialOrders)) save.specialOrders = [];
  if (typeof save.hasRodPod !== 'boolean') save.hasRodPod = false;
  if (typeof save.hapticsOn !== 'boolean') save.hapticsOn = true;
  if (typeof save.floatDepthCm !== 'number' || Number.isNaN(save.floatDepthCm)) save.floatDepthCm = 150;
  save.floatDepthCm = Math.max(30, Math.min(450, Math.round(save.floatDepthCm)));
  if (typeof save.gold !== 'number') save.gold = 0;
  if (typeof save.vipUntil !== 'number') save.vipUntil = 0;
  if (typeof save.starterPackBought !== 'boolean') save.starterPackBought = false;
  if (typeof save.seasonPassPremium !== 'boolean') save.seasonPassPremium = false;
  if (typeof save.seasonPassPlus !== 'boolean') save.seasonPassPlus = false;
  if (typeof save.seasonPassMonth !== 'string') save.seasonPassMonth = '';
  if (typeof save.seasonPassXp !== 'number') save.seasonPassXp = 0;
  if (!Array.isArray(save.seasonPassClaimedFree)) save.seasonPassClaimedFree = [];
  if (!Array.isArray(save.seasonPassClaimedPro)) save.seasonPassClaimedPro = [];
  if (typeof save.seasonPassBonusClaimed !== 'number') save.seasonPassBonusClaimed = 0;
  if (typeof save.passDailyDate !== 'string') save.passDailyDate = '';
  if (typeof save.passFirstFishDone !== 'boolean') save.passFirstFishDone = false;
  if (typeof save.passTasksDoneToday !== 'number') save.passTasksDoneToday = 0;
  if (typeof save.passTourneyDoneToday !== 'boolean') save.passTourneyDoneToday = false;
  // Автоматический месячный цикл Пасса сезона
  const curSeasonId = getCurrentSeasonMeta().id;
  if (!save.seasonPassMonth) {
    save.seasonPassMonth = curSeasonId;
  } else if (save.seasonPassMonth !== curSeasonId) {
    save.seasonPassMonth = curSeasonId;
    save.seasonPassPremium = false;
    save.seasonPassPlus = false;
    save.seasonPassXp = 0;
    save.seasonPassClaimedFree = [];
    save.seasonPassClaimedPro = [];
    save.seasonPassBonusClaimed = 0;
  }
  if (typeof save.keepnetExtraCap !== 'number') save.keepnetExtraCap = 0;
  if (!save.locRecords || typeof save.locRecords !== 'object') save.locRecords = {};
  if (!save.encyclopedia || typeof save.encyclopedia !== 'object') save.encyclopedia = {};
  if (!Array.isArray(save.unlockedLocations)) save.unlockedLocations = [0];
  if (!save.linePower || save.linePower < 1) save.linePower = 1;
  if (!Array.isArray(save.ownedRods) || !save.ownedRods.length) {
    const rodIdx = Math.min(ROD_MODELS.length - 1, Math.max(0, (save.rodPower || 1) - 1));
    save.ownedRods = ROD_MODELS.slice(0, rodIdx + 1).map((r) => r.id);
    save.selectedRod = ROD_MODELS[rodIdx].id;
  }
  if (!Array.isArray(save.ownedReels) || !save.ownedReels.length) {
    const reelIdx = Math.min(REEL_MODELS.length - 1, Math.max(0, (save.reelPower || 1) - 1));
    save.ownedReels = REEL_MODELS.slice(0, reelIdx + 1).map((r) => r.id);
    save.selectedReel = REEL_MODELS[reelIdx].id;
  }
  if (!Array.isArray(save.ownedLines) || !save.ownedLines.length) {
    const lineIdx = Math.min(LINE_MODELS.length - 1, Math.max(0, (save.linePower || 1) - 1));
    save.ownedLines = LINE_MODELS.slice(0, lineIdx + 1).map((l) => l.id);
    save.selectedLine = LINE_MODELS[lineIdx].id;
  }
  if (!save.ownedRods.includes(save.selectedRod)) save.selectedRod = save.ownedRods[0];
  if (!save.ownedReels.includes(save.selectedReel)) save.selectedReel = save.ownedReels[0];
  if (!save.ownedLines.includes(save.selectedLine)) save.selectedLine = save.ownedLines[0];
  if (!Array.isArray(save.ownedHooks) || !save.ownedHooks.length) save.ownedHooks = ['hook_1'];
  if (!save.ownedHooks.includes(save.selectedHook)) save.selectedHook = save.ownedHooks[0];
  if (!Array.isArray(save.ownedLeaders) || !save.ownedLeaders.length) save.ownedLeaders = ['leader_1'];
  if (!save.ownedLeaders.includes(save.selectedLeader)) save.selectedLeader = save.ownedLeaders[0];
  if (!Array.isArray(save.ownedFeeders) || !save.ownedFeeders.length) save.ownedFeeders = ['feeder_1'];
  if (!save.ownedFeeders.includes(save.selectedFeeder)) save.selectedFeeder = save.ownedFeeders[0];
  if (!Array.isArray(save.ownedAccessories)) save.ownedAccessories = [];
  if (!Array.isArray(save.claimedAchievements)) save.claimedAchievements = [];
  if (!save.baitUsage || typeof save.baitUsage !== 'object') save.baitUsage = {};
  if (typeof save.totalWeight !== 'number') save.totalWeight = 0;
  if (typeof save.sfxVolume !== 'number') save.sfxVolume = 0.85;
  if (typeof save.ambientVolume !== 'number') save.ambientVolume = 0.75;
  if (typeof save.tutorialStep !== 'number') {
    save.tutorialStep = (save.tutorialDone || save.caughtCount >= 3) ? 5 : 0;
  }
  if (save.caughtCount >= 3 && save.tutorialStep === 0) {
    save.tutorialDone = true;
    save.tutorialStep = 5;
  }

  ensureNpcOrder(save);
  ensureDailyMarket(save);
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
    save.updatedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    scheduleVkCloudSave(save);
  } catch {
    // Ignore storage quota errors
  }
}

export function applyCloudSaveData(rawCloud) {
  return normalizeSave(rawCloud);
}

export function resetSaveStorage() {
  const fresh = normalizeSave(null);
  fresh.updatedAt = Date.now() + 5000;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    flushVkCloudSave(fresh);
  } catch {
    // Ignore
  }
  return fresh;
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
