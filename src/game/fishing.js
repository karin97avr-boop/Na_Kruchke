import {
  BAITS,
  BAIT_ORDER,
  BASE_BAITS,
  BOT_NAMES,
  CHALLENGE_POOL,
  DRAG_LEVELS,
  FISH_SPECIES,
  LOCATION_BOSSES,
  LOCATIONS,
  MORPHS,
  PREDATOR_IDS,
  QUEST_POOL,
  RANK_EXAMS,
  RARITY,
  SEASONS,
  SECRET_SPOTS_BY_LOC,
  TACKLES,
  TOURNAMENT_MODES,
  getFeederModel,
  getHookModel,
  getLeaderModel,
  getLineModel,
  getReelModel,
  getRodModel,
  isFishAllowedForBait,
  isReusableLure,
} from '../data/config.js';
import { getFishBehavior } from '../data/fishBehavior.js';
import { getChumModel } from '../data/shopCatalog.js';
import { safeVibrate } from '../systems/audio.js';
import { ensureNpcOrder, persistSave } from '../systems/save.js';
import { tapticImpact, tapticNotification } from '../systems/vkBridge.js';
import { getKeepnetCap, isVipActive } from '../systems/vkPayments.js';
import {
  addFloatingText,
  addXp,
  clampToWater,
  getCatFriendship,
  getHorizonY,
  getNearWaterY,
  getRodBaseAndTip,
  isWeekendEvent,
  isWinterSeason,
  npcSay,
  resetToIdle,
  setActionUI,
  showToast,
  triggerShake,
  updateHud,
} from './state.js';

export function addRipple(game, x, y, r = 4) {
  game.ripples.push({ x, y, r, maxR: 28 + Math.random() * 16, a: 0.75 });
}

export function addSplash(game, x, y, count = 8, color = '#bae6fd') {
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * Math.random();
    const sp = 40 + Math.random() * 90;
    game.particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 30,
      life: 0.45 + Math.random() * 0.25,
      c: color,
    });
  }
}

function getChumNear(game, x, y) {
  let best = null;
  let bestD = 64;
  for (const cs of game.chumSpots) {
    const d = Math.hypot(x - cs.x * game.W, y - cs.y * game.H);
    if (d < bestD) {
      bestD = d;
      best = cs;
    }
  }
  return best;
}

function hasChumNear(game, x, y) {
  return Boolean(getChumNear(game, x, y));
}

export function throwChumToPoint(game, tx, ty, chumId) {
  const { save } = game;
  const id = chumId || save.selectedChum || 'chum_classic';
  const model = getChumModel(id);
  const cnt = save.chumCounts?.[model.id] || 0;
  if (cnt <= 0) {
    showToast(game, `Прикормка «${model.name}» закончилась — купите в Лавке!`);
    return false;
  }
  const clamped = clampToWater(game, tx, ty, 24, 18, 52);
  save.chumCounts[model.id] = cnt - 1;
  save.selectedChum = model.id;
  game.chumAiming = false;
  if (!Array.isArray(game.chumBalls)) game.chumBalls = [];
  game.chumBalls.push({
    startX: game.W * 0.42,
    startY: game.H * 0.94,
    targetX: clamped.x,
    targetY: clamped.y,
    t: 0,
    dur: 0.56,
    chumId: model.id,
    color: model.color,
    duration: model.duration,
    name: model.name,
  });
  game.sound.playCast();
  if (!save.tutorialDone && (save.tutorialStep || 0) === 3) {
    save.tutorialStep = 4;
  }
  persistSave(save);
  updateHud(game);
  return true;
}

function isInHotspot(game, x, y) {
  if (!game.save.hasSonar || !game.hotspot) return false;
  return Math.hypot(x - game.hotspot.x * game.W, y - game.hotspot.y * game.H) < 54;
}

const BOTTOM_SPECIES = ['carp', 'catfish', 'bream', 'eel', 'crucian', 'zander', 'arapaima', 'tench', 'grass_carp', 'burbot', 'redtail_catfish', 'sazan', 'beluga', 'cod', 'halibut'];

const SPIN_MODE_TARGETS = {
  steady: ['pike', 'perch', 'salmon', 'mackerel', 'piranha', 'char', 'omul'],
  step: ['zander', 'catfish', 'burbot', 'cod', 'halibut', 'beluga', 'redtail_catfish'],
  jerk: ['asp', 'trout', 'grayling', 'chub', 'peacock_bass', 'arapaima', 'taimen'],
};

// Связка «Приманка ↔ Проводка» («Идеальная игра!»)
const LURE_IDEAL_TEMPO = {
  popper: 'jerk',
  wobbler: 'jerk',
  twister: 'step',
  spinner: 'steady',
  lure: 'steady',
  crank: 'steady',
};

function getFishFightStyle(fishId) {
  if (['pike', 'trout', 'salmon', 'asp', 'grayling', 'taimen', 'arapaima', 'peacock_bass', 'mackerel'].includes(fishId)) return 'sprinter';
  if (['catfish', 'beluga', 'halibut', 'cod', 'burbot', 'eel', 'redtail_catfish'].includes(fishId)) return 'heavy';
  if (['carp', 'sazan', 'grass_carp', 'silver_carp', 'tench', 'bream'].includes(fishId)) return 'circler';
  return 'light';
}

export function triggerSonarScan(game) {
  const { save } = game;
  if (!save.hasBoat && !save.hasSonar) {
    showToast(game, 'Купите Лодку или Эхолот в Лавке, чтобы сканировать ямы!');
    return false;
  }
  if ((game.sonarCooldown || 0) > 0 || (game.sonarScanTimer || 0) > 0) return false;
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const spots = [];
  const labels = ['Яма · Крупняк', 'Бровка · Стайка'];
  for (let i = 0; i < 2; i++) {
    const rx = (i === 0 ? 0.24 + Math.random() * 0.24 : 0.52 + Math.random() * 0.24) * game.W;
    const ry = (i === 0 ? 0.49 + Math.random() * 0.12 : 0.58 + Math.random() * 0.14) * game.H;
    const cl = clampToWater(game, rx, ry, 42, 22, 64);
    const hY = getHorizonY(game);
    const nY = getNearWaterY(game);
    const dRatio = 1 - Math.max(0, Math.min(1, (cl.y - hY) / Math.max(1, nY - hY)));
    const depthCm = computeSpotDepthCm(game, dRatio) + (i === 0 ? 35 : 0);
    spots.push({
      x: cl.x / Math.max(1, game.W),
      y: cl.y / Math.max(1, game.H),
      depthM: depthCm / 100,
      label: labels[i],
      locId: loc.id,
      phase: i * 0.45,
    });
  }
  game.sonarSpots = spots;
  game.sonarScanTimer = 18;
  game.sonarWave = 0;
  game.sonarCooldown = 28;
  game.sound.playCast();
  showToast(game, '📡 Эхолот: найдены яма и бровка! Заброс туда даёт +35% к клёву и крупный вес!');
  updateHud(game);
  return true;
}

function isNearSonarSpot(game, x, y) {
  if ((game.sonarScanTimer || 0) <= 0 || !Array.isArray(game.sonarSpots)) return false;
  return game.sonarSpots.some((s) => Math.hypot(x - s.x * game.W, y - s.y * game.H) < 68);
}

export function getRankDiscountMult(save) {
  const lvl = save?.rankExamLevel || 0;
  if (lvl <= 0) return 1.0;
  const exam = RANK_EXAMS[Math.min(RANK_EXAMS.length - 1, lvl - 1)];
  return exam ? Math.max(0.75, 1 - (exam.discountPct || 0) / 100) : 1.0;
}

export function startNightHunt(game) {
  const { save } = game;
  const today = new Date().toISOString().slice(0, 10);
  if (save.nightHuntDate === today) {
    showToast(game, 'Сегодня вы уже ходили на Ночную вылазку — приходите завтра!');
    return false;
  }
  save.nightHuntDate = today;
  game.nightHunt = { timer: 180, caught: 0, target: 3 };
  game.timeCycle = 0.90;
  game.fogIntensity = Math.max(game.fogIntensity || 0, 0.35);
  persistSave(save);
  showToast(game, '🌙 Ночная вылазка началась (3 мин)! Поймайте 3 донных гигантов (×2 шанс) за 250 сер. + 2 🪙!');
  updateHud(game);
  return true;
}

function getSecretSpotNear(game, x, y) {
  const loc = LOCATIONS[game.save.selectedLocation] || LOCATIONS[0];
  const spots = SECRET_SPOTS_BY_LOC[loc.id] || [];
  for (const s of spots) {
    if (Math.hypot(x - s.x * game.W, y - s.y * game.H) < 58) return s;
  }
  return null;
}

export function isBaitMatchingTackle(baitId, tackleId, isWinter) {
  const b = BAITS[baitId];
  if (!b) return true;
  if (isWinter) return b.cat === 'live' || b.id === 'mormyshka' || b.cat === 'spoons';
  if (tackleId === 'spinning') return (b.cat === 'spoons' && b.id !== 'mormyshka') || b.cat === 'lures';
  if (tackleId === 'feeder') return b.cat === 'live' || b.cat === 'plant';
  return b.cat === 'live' || b.cat === 'plant';
}

export function pickBestBaitForTackle(save, tackleId, isWinter) {
  if (isBaitMatchingTackle(save.selectedBait, tackleId, isWinter)) return null;
  const preferredOrder = tackleId === 'spinning'
    ? ['crank', 'popper', 'wobbler', 'twister', 'spinner', 'lure']
    : (tackleId === 'feeder'
      ? ['boilie', 'nightcrawler', 'dough', 'corn', 'livebait', 'worm', 'bread']
      : ['maggot', 'bloodworm', 'corn', 'worm', 'bread']);
  for (const bid of preferredOrder) {
    if (BASE_BAITS.includes(bid) || (save.baitCounts[bid] || 0) > 0) {
      return bid;
    }
  }
  return tackleId === 'spinning' ? 'lure' : 'worm';
}

export function computeSpotDepthCm(game, depthRatio) {
  const loc = LOCATIONS[game.save.selectedLocation] || LOCATIONS[0];
  const locMaxMap = {
    bay: 270,
    river: 330,
    nightpond: 290,
    lake: 390,
    mountain: 310,
    volga: 410,
    baikal: 450,
    amazon: 440,
    fjord: 490,
  };
  const maxCm = locMaxMap[loc.id] || 340;
  const minCm = 85;
  return Math.round(minCm + Math.max(0, Math.min(1, depthRatio)) * (maxCm - minCm));
}

export function computeWaterTempC(game) {
  const loc = LOCATIONS[game.save.selectedLocation] || LOCATIONS[0];
  const season = SEASONS[game.save.seasonIndex] || SEASONS[1];
  const baseBySeason = { spring: 11, summer: 19, autumn: 8, winter: 2 };
  const locOffset = {
    bay: 1,
    river: 0,
    nightpond: -1,
    lake: -1,
    mountain: -5,
    volga: 2,
    baikal: -6,
    amazon: 8,
    fjord: -7,
  };
  const base = (baseBySeason[season.id] ?? 14) + (locOffset[loc.id] ?? 0);
  const nightDrop = (game.timeCycle > 0.76 || game.timeCycle < 0.14) ? -2 : 0;
  return Math.max(1, base + nightDrop);
}

function getSpotFatigueMult(game, x, y, inChum) {
  const now = Date.now();
  if (!Array.isArray(game.spotHistory)) game.spotHistory = [];
  game.spotHistory = game.spotHistory.filter((p) => now - p.at < 180000);
  const hits = game.spotHistory.filter((p) => Math.hypot(p.x - x, p.y - y) < 65).length;
  let mult = hits >= 5 ? 0.42 : (hits === 4 ? 0.58 : (hits === 3 ? 0.78 : 1.0));
  if (inChum && mult < 1.0) mult = Math.min(1.0, mult + 0.35);
  return mult;
}

export function computePressureMm(game) {
  if (game.rainIntensity > 0.25) return Math.round(738 + (1 - Math.min(1, game.rainIntensity)) * 9);
  if ((game.fogIntensity || 0) > 0.25) return 751;
  const tc = game.timeCycle || 0.45;
  return tc > 0.3 && tc < 0.62 ? 764 : 756;
}

function getTimeSlot(game) {
  const loc = LOCATIONS[game.save.selectedLocation] || LOCATIONS[0];
  const tc = game.timeCycle || 0.45;
  if (loc.id === 'nightpond' || tc > 0.76 || tc < 0.14) return 'night';
  if (tc < 0.30) return 'dawn';
  if (tc > 0.62) return 'sunset';
  return 'day';
}

function getSpeciesBiteStyle(fish) {
  if (!fish || fish.isSpecial) return 'nibble';
  const bh = getFishBehavior(fish.id);
  return bh.bite || 'nibble';
}

function getLocalTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ensurePassDailyCounters(save) {
  const today = getLocalTodayKey();
  if (save.passDailyDate !== today) {
    save.passDailyDate = today;
    save.passFirstFishDone = false;
    save.passTasksDoneToday = 0;
    save.passTourneyDoneToday = false;
  }
}

export function awardSeasonPassPoints(save, source, isWin = false) {
  ensurePassDailyCounters(save);
  let gained = 0;
  let note = '';
  if (source === 'fish') {
    gained += 1; // 1 рыба = 1 очко
    if (!save.passFirstFishDone) {
      save.passFirstFishDone = true;
      gained += 20;
      note = 'Первая рыба дня (+20 очков Пасса!)';
    }
  } else if (source === 'task') {
    if ((save.passTasksDoneToday || 0) < 3) {
      save.passTasksDoneToday = (save.passTasksDoneToday || 0) + 1;
      gained += 30;
      note = '+30 очков Пасса';
    }
  } else if (source === 'tourney') {
    if (!save.passTourneyDoneToday) {
      save.passTourneyDoneToday = true;
      gained += isWin ? 75 : 40;
      note = `+${gained} очков Пасса`;
    }
  }
  if (gained > 0) {
    save.seasonPassXp = (save.seasonPassXp || 0) + gained;
  }
  return { gained, note };
}

const LIVE_FEED_ANGLERS = [
  'Игорь М.', 'Алексей К.', 'Дмитрий В.', 'Сергей П.', 'Ольга Н.',
  'Максим Т.', 'Андрей С.', 'Елена Р.', 'Виктор Г.', 'Роман Б.',
  'Артём Л.', 'Павел Д.', 'Николай Ф.', 'Светлана К.', 'Денис Ш.',
];

function pushLiveFeed(game, text, isOwn = false) {
  const pill = game.ui?.liveFeedPill;
  if (!pill) return;
  pill.textContent = text;
  pill.classList.toggle('own', !!isOwn);
  pill.classList.remove('hidden', 'fading');
  game.liveFeedTimer = isOwn ? 5.2 : 4.6;
}

export function getLocationMastery(save, locId) {
  const species = FISH_SPECIES.filter((sp) => sp.locs.includes(locId));
  const total = species.length;
  let caught = 0;
  for (const sp of species) {
    if (save?.encyclopedia?.[sp.id]?.count > 0) caught += 1;
  }
  return { caught, total, completed: total > 0 && caught >= total };
}

function rollBiteFish(game) {
  const { save } = game;
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];
  const baitId = save.selectedBait;
  const isNight = loc.id === 'nightpond' || game.timeCycle > 0.76 || game.timeCycle < 0.14;
  const isRain = game.rainIntensity > 0.2;
  const isJerkSpinning = !isWinterSeason(game) && tackle.id === 'spinning' && save.spinTempo === 'jerk';
  const isStepSpinning = !isWinterSeason(game) && tackle.id === 'spinning' && save.spinTempo === 'step';
  const spinMode = save.spinTempo || 'steady';
  const inHotspot = isInHotspot(game, game.bobberX, game.bobberY);
  const inSonarSpot = isNearSonarSpot(game, game.bobberX, game.bobberY);

  const rollSpecial = Math.random();
  if (rollSpecial < 0.006) {
    return {
      id: 'crucian',
      name: 'Золотая рыбка',
      rarity: 'epic',
      morph: 'golden',
      weight: 0.35,
      price: 150,
      str: 0.55,
      isSpecial: true,
      isGoldfish: true,
      isTrophy: true,
    };
  }
  if (!inHotspot && rollSpecial < 0.04) {
    return {
      id: 'boot',
      name: 'Старый сапог',
      rarity: 'common',
      morph: 'normal',
      weight: 1.2,
      price: 5,
      str: 0.45,
      isSpecial: true,
      isTrophy: false,
    };
  }
  if (!inHotspot && rollSpecial < 0.075) {
    return {
      id: 'chest',
      name: 'Сундучок',
      rarity: 'rare',
      morph: 'normal',
      weight: 2.8,
      price: 95,
      str: 0.85,
      isSpecial: true,
      isTrophy: false,
    };
  }

  const inChaseSpot = Boolean(
    game.chaseSwirl &&
    Math.hypot((game.bobberX || game.castTargetX) - game.chaseSwirl.x * game.W, (game.bobberY || game.castTargetY) - game.chaseSwirl.y * game.H) < 68
  );

  // Легендарный босс-монстр водоёма при забросе в красный бурун
  if (
    game.bossEvent &&
    game.bossEvent.locId === loc.id &&
    Math.hypot((game.bobberX || game.castTargetX) - game.bossEvent.x * game.W, (game.bobberY || game.castTargetY) - game.bossEvent.y * game.H) < 70
  ) {
    const b = game.bossEvent.boss;
    const baseSp = FISH_SPECIES.find((s) => s.id === b.id) || FISH_SPECIES[0];
    return {
      id: b.id,
      name: b.bossName,
      rarity: 'epic',
      morph: b.morph || 'golden',
      weight: Number((b.weight * (0.94 + Math.random() * 0.14)).toFixed(2)),
      price: Math.round(baseSp.basePrice * 1.4),
      str: b.str || 2.0,
      isSpecial: false,
      isUndersize: false,
      isLarge: true,
      isTrophy: true,
      isBoss: true,
      bossGold: b.goldReward || 3,
    };
  }
  const chasePredBonus = inChaseSpot && (tackle.id === 'spinning' || baitId === 'livebait');
  const nearChumSpot = getChumNear(game, game.bobberX || game.castTargetX, game.bobberY || game.castTargetY);
  const nearChumModel = nearChumSpot ? getChumModel(nearChumSpot.chumId) : null;

  const pool = [];
  const regionalSpecies = FISH_SPECIES.filter((sp) => sp.locs.includes(loc.id));
  const baseCandidates = regionalSpecies.length ? regionalSpecies : FISH_SPECIES;
  // Строгий фильтр по классу питания: мирная рыба и карп не клюют на живца/блёсны,
  // а хищник не клюёт на растительные насадки (хлеб, кукуруза, мастырка, бойл).
  const baitAllowed = baseCandidates.filter((sp) => isFishAllowedForBait(sp, baitId));
  const candidates = baitAllowed.length ? baitAllowed : baseCandidates;
  if (!baitAllowed.length) {
    showToast(game, 'На эту наживку здесь рыба берёт слабо — лучше сменить');
  }

  const season = SEASONS[save.seasonIndex] || SEASONS[1];
  const isPlantBait = ['bread', 'corn', 'dough', 'boilie'].includes(baitId);
  const isAnimalBait = ['worm', 'maggot', 'bloodworm', 'nightcrawler', 'livebait'].includes(baitId);
  const timeSlot = getTimeSlot(game);
  const waterTemp = typeof game.waterTempC === 'number' ? game.waterTempC : computeWaterTempC(game);
  const pressureMm = typeof game.pressureMm === 'number' ? game.pressureMm : computePressureMm(game);
  const pressureBand = pressureMm < 749 ? 'low' : (pressureMm > 762 ? 'high' : 'stable');
  const windStr = game.windStrength || 0;
  const lineMaxKg = getLineModel(save.selectedLine).maxKg || 4;
  const castDist = game.maxDist || 12;
  const distZone = castDist < 11 ? 'near' : (castDist > 19 ? 'far' : 'mid');
  const depthRatio = game.spotDepthCm > 0 ? (save.floatDepthCm || 150) / Math.max(60, game.spotDepthCm) : 0.6;

  for (const sp of candidates) {
    const bh = getFishBehavior(sp.id);
    // Базовая частотность вида (~72% common / ~22% rare / ~6% epic)
    let w = bh.freq || 15;

    // 1. Любимая наживка и сезон
    if (sp.baits.includes(baitId)) w *= 2.4;
    if (season.id === 'summer' && isPlantBait && (sp.diet === 'peaceful' || sp.diet === 'carp')) w *= 1.2;
    if ((season.id === 'spring' || season.id === 'autumn') && isAnimalBait) w *= 1.15;

    // 2. Температура воды (°C)
    const [tMin, tMax] = bh.temp;
    if (waterTemp >= tMin && waterTemp <= tMax) {
      w *= 1.45;
    } else {
      const tDiff = waterTemp < tMin ? tMin - waterTemp : waterTemp - tMax;
      w *= tDiff <= 4 ? 0.8 : 0.35;
    }

    // 3. Время суток
    if (bh.times.includes(timeSlot)) w *= 1.5;
    else if (timeSlot === 'night') w *= 0.25;
    else w *= 0.65;

    // 4. Погода / ветер
    if (bh.weather === 'rain' && (isRain || windStr > 0.35)) w *= 1.35;
    else if (bh.weather === 'calm' && !isRain && windStr <= 0.35) w *= 1.25;

    // 5. Атмосферное давление
    if (bh.pressure === pressureBand) w *= 1.3;
    else if (bh.pressure !== 'any' && bh.pressure !== pressureBand) w *= 0.8;

    // 6. Осторожность к толщине лески
    if (bh.cautious) {
      if (lineMaxKg <= 14) w *= 1.25;
      else if (lineMaxKg >= 40) w *= 0.72;
    }

    // 7. Дистанция заброса (берег / середина / дальняя бровка)
    if (bh.dist === distZone) w *= 1.3;
    else if (bh.dist !== 'any' && ((bh.dist === 'near' && distZone === 'far') || (bh.dist === 'far' && distZone === 'near'))) {
      w *= 0.65;
    }

    // 8. Строгий реалистичный фильтр горизонта глубины (поплавок) + лежачий поплавок
    if (!isWinterSeason(game) && tackle.id === 'float' && game.spotDepthCm > 0) {
      const [dMin, dMax] = bh.depth;
      if (game.bobberLying) {
        w *= dMin >= 0.65 ? 1.0 : (dMax < 0.55 ? 0 : 0.08);
      } else {
        const gap = depthRatio < dMin ? dMin - depthRatio : (depthRatio > dMax ? depthRatio - dMax : 0);
        if (gap === 0) w *= 1.85;
        else if (gap <= 0.18) w *= 0.6;
        else if (gap <= 0.35) w *= 0.12;
        else w = 0; // Донные виды (линь, сом, лещ, карп и др.) не клюют у самой поверхности!
      }
    }

    // 9. Снасть и спец-бонусы
    if (w > 0) {
      if (isJerkSpinning && PREDATOR_IDS.includes(sp.id)) w *= 1.55;
      if (!isWinterSeason(game) && tackle.id === 'spinning') {
        if (PREDATOR_IDS.includes(sp.id) || sp.id === 'chub') w *= 2.8;
        else w *= 0.2;
        if ((SPIN_MODE_TARGETS[spinMode] || []).includes(sp.id)) w *= 1.48;
      }
      if (baitId === 'honey_dough' && ['carp', 'sazan', 'tench', 'bream', 'grass_carp', 'silver_carp', 'crucian'].includes(sp.id)) {
        w *= 1.38;
      }
      if (baitId === 'worm_bundle' && ['catfish', 'eel', 'burbot', 'redtail_catfish', 'beluga', 'cod', 'halibut'].includes(sp.id)) {
        w *= 1.45;
      }
      if (!isWinterSeason(game) && tackle.id === 'feeder' && BOTTOM_SPECIES.includes(sp.id)) {
        w *= 2.0;
      }
      if (inHotspot && sp.rarity !== 'common') w *= 1.85;
      if (inSonarSpot && sp.rarity !== 'common') w *= 1.65;
      if (save.hasBoat && sp.rarity !== 'common') w *= 1.25;
      if (chasePredBonus && PREDATOR_IDS.includes(sp.id)) {
        w *= game.chaseSwirl?.predatorId === sp.id ? 2.8 : 1.75;
      }
      if (nearChumModel && Array.isArray(nearChumModel.targetSpecies) && nearChumModel.targetSpecies.includes(sp.id)) {
        w *= nearChumModel.targetWeightMult || 2.0;
      }
      if (game.rainIntensity >= 0.72 && ['catfish', 'burbot', 'eel', 'pike', 'zander', 'redtail_catfish'].includes(sp.id)) {
        w *= 1.45;
      }
      if (game.nightHunt && ['catfish', 'burbot', 'eel', 'beluga', 'redtail_catfish', 'cod', 'halibut'].includes(sp.id)) {
        w *= 2.4;
      }

      for (let c = 0; c < Math.max(1, Math.round(w)); c++) pool.push(sp);
    }
  }

  game.depthMismatchHint = false;
  let chosen = pool[Math.floor(Math.random() * pool.length)];
  if (!chosen) {
    // Если на этой глубине вообще никого нет — мягкий фоллбэк на ближайший по горизонту вид + подсказка
    game.depthMismatchHint = true;
    let bestSp = candidates[0] || FISH_SPECIES[0];
    let bestGap = Infinity;
    for (const sp of candidates) {
      const [dMin, dMax] = getFishBehavior(sp.id).depth;
      const g = depthRatio < dMin ? dMin - depthRatio : (depthRatio > dMax ? depthRatio - dMax : 0);
      if (g < bestGap) {
        bestGap = g;
        bestSp = sp;
      }
    }
    chosen = bestSp;
  }
  let sizeExp = baitId === 'livebait' || baitId === 'crank'
    ? 0.92
    : (baitId === 'wobbler' || baitId === 'nightcrawler' || baitId === 'popper'
      ? 1.05
      : (isJerkSpinning && PREDATOR_IDS.includes(chosen.id) ? 1.15 : 1.35));
  if (!isWinterSeason(game) && tackle.id === 'spinning' && PREDATOR_IDS.includes(chosen.id)) sizeExp *= 0.9;
  if (!isWinterSeason(game) && tackle.id === 'spinning' && (SPIN_MODE_TARGETS[spinMode] || []).includes(chosen.id)) sizeExp *= 0.90;
  if (baitId === 'honey_dough') sizeExp *= 0.82;
  if (baitId === 'worm_bundle') sizeExp *= 0.80;
  if (inHotspot) sizeExp *= 0.74;
  if (inSonarSpot) sizeExp *= 0.80;
  if (getSecretSpotNear(game, game.bobberX, game.bobberY)) sizeExp *= 0.86;
  if (save.hasBoat) sizeExp *= 0.88;
  if (chasePredBonus) sizeExp *= 0.85;
  if (nearChumModel) sizeExp *= nearChumModel.sizeExpMult || 1.0;
  if ((game.rainbowTimer || 0) > 0) sizeExp *= 0.85;
  if ((save.soupTrophyUntil || 0) > Date.now()) sizeExp *= 0.84;
  if ((game.catchStreak || 0) >= 5) sizeExp *= 0.86;
  else if ((game.catchStreak || 0) >= 3) sizeExp *= 0.93;
  const wRatio = Math.pow(Math.random(), sizeExp);
  let rawWeight = chosen.minW + (chosen.maxW - chosen.minW) * wRatio;
  if (getLocationMastery(save, loc.id).completed) {
    rawWeight = Math.min(chosen.maxW * 1.12, rawWeight * 1.10);
  }
  if (!isWinterSeason(game) && tackle.id === 'feeder') {
    const fdr = getFeederModel(save.selectedFeeder);
    rawWeight = Math.min(chosen.maxW * 1.18, rawWeight * 1.25 * (fdr.weightBonus || 1.0));
  }
  const weight = Number(rawWeight.toFixed(2));
  const trophySkill = Math.min(20, save.skills?.trophy || 0);
  const wSpan = Math.max(0.01, chosen.maxW - chosen.minW);
  const wFrac = (weight - chosen.minW) / wSpan;
  const isUndersize = wFrac < 0.25;
  const isTrophy = weight >= chosen.minW + wSpan * Math.max(0.55, 0.78 - trophySkill * 0.01);
  const isLarge = wFrac >= 0.55 || isTrophy;

  const morphChance = (baitId === 'boilie' ? 0.22 : (inHotspot ? 0.16 : 0.1)) + (nearChumModel?.morphBonus || 0) + ((game.rainbowTimer || 0) > 0 ? 0.12 : 0);
  let morph = 'normal';
  if (Math.random() < morphChance) {
    const mr = Math.random();
    morph = mr < 0.35 ? 'albino' : (mr < 0.7 ? 'golden' : 'scar');
  }

  const mObj = MORPHS[morph] || MORPHS.normal;
  const price = isUndersize
    ? Math.max(1, Math.min(4, Math.round(chosen.basePrice * 0.08 * loc.mult)))
    : Math.max(
        4,
        Math.round(chosen.basePrice * 0.30 * (0.6 + Math.pow(Math.max(0.1, weight), 0.65) * 0.7) * loc.mult * mObj.mult * (isTrophy ? 1.55 : 1.0))
      );
  return {
    id: chosen.id,
    name: chosen.name,
    rarity: chosen.rarity,
    morph,
    weight,
    price,
    str: chosen.str * (0.85 + wRatio * 0.55),
    isSpecial: false,
    isUndersize,
    isLarge,
    isTrophy,
  };
}

function triggerBite(game) {
  game.isRetrieving = false;
  game.spinStepCount = 0;
  game.spinStepBonusTimer = 0;
  game.spinPullDur = 0;
  game.spinPauseDur = 0;
  game.wasRetrieving = false;
  game.pendingBiteFish = game.approachingFish || rollBiteFish(game);
  game.approachingFish = null;
  game.biteStyle = getSpeciesBiteStyle(game.pendingBiteFish);
  game.state = 'bite';
  const hookBonus = getHookModel(game.save.selectedHook).hookBonus || 1.0;
  const baseWin = game.biteStyle === 'plunge' ? 2.7 : (game.biteStyle === 'lift' ? 3.5 : 3.2);
  game.biteTimer = baseWin * hookBonus;
  game.biteMaxTimer = game.biteTimer;
  game.feederBellTimer = 0.85;
  const activeTackle = TACKLES[game.save.tackleIndex] || TACKLES[0];
  if (!isWinterSeason(game) && activeTackle.id === 'feeder') {
    game.sound.playFeederBell();
    game.rodBendVel = (game.rodBendVel || 0) + 2.8;
  } else {
    game.sound.playBite();
  }
  tapticImpact('light', game.save.hapticsOn);
  addRipple(game, game.bobberX, game.bobberY, game.biteStyle === 'plunge' ? 11 : 7);
  setActionUI(game);
}

export function getBiteForecast(game) {
  const { save } = game;
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const isNight = loc.id === 'nightpond' || game.timeCycle > 0.76 || game.timeCycle < 0.14;
  const isDawn = !isNight && game.timeCycle >= 0.14 && game.timeCycle < 0.30;
  const isSunset = !isNight && game.timeCycle >= 0.62 && game.timeCycle <= 0.76;
  const timeKey = isNight ? 'night' : (isDawn ? 'dawn' : (isSunset ? 'sunset' : 'day'));
  const isRain = game.rainIntensity > 0.2;
  const isFog = (game.fogIntensity || 0) > 0.25;
  const season = SEASONS[save.seasonIndex] || SEASONS[1];
  const waterTemp = typeof game.waterTempC === 'number' ? game.waterTempC : computeWaterTempC(game);
  const pressureMm = typeof game.pressureMm === 'number' ? game.pressureMm : computePressureMm(game);
  const pressureBand = pressureMm < 749 ? 'low' : (pressureMm > 762 ? 'high' : 'stable');

  const regionalForecast = FISH_SPECIES.filter((sp) => sp.locs.includes(loc.id));
  const scored = (regionalForecast.length ? regionalForecast : FISH_SPECIES).map((sp) => {
    const bh = getFishBehavior(sp.id);
    let score = 46;
    if (bh.times.includes(timeKey)) score += 18;
    else score -= 12;

    const [tMin, tMax] = bh.temp;
    if (waterTemp >= tMin && waterTemp <= tMax) {
      score += 15;
    } else {
      const diff = waterTemp < tMin ? tMin - waterTemp : waterTemp - tMax;
      score -= Math.min(20, Math.round(diff * 2.4));
    }

    if (bh.weather === 'rain') score += isRain ? 12 : (isFog ? 5 : -4);
    else if (bh.weather === 'calm') score += !isRain ? 8 : -7;
    else score += 4;

    if (bh.pressure === pressureBand) score += 10;
    else if (bh.pressure !== 'any') score -= 6;

    if (season.id === 'autumn' && PREDATOR_IDS.includes(sp.id)) score += 8;
    if (season.id === 'winter' && ['perch', 'roach', 'zander', 'pike', 'omul', 'burbot', 'char'].includes(sp.id)) score += 8;
    if (sp.id === save.fishOfDay) score += 10;

    const bestBait = BAITS[sp.baits[sp.baits.length - 1]]?.name || 'Червь';
    return { sp, pct: Math.max(18, Math.min(98, Math.round(score))), bestBait };
  }).sort((a, b) => b.pct - a.pct);

  return {
    locName: loc.name,
    timeLabel: isNight ? 'Ночь' : (isDawn ? 'Рассвет' : (isSunset ? 'Закат' : 'День')),
    weatherLabel: isRain ? 'Дождь' : (isFog ? 'Туман' : 'Ясно'),
    seasonLabel: season.name,
    waterTemp,
    pressureMm,
    top: scored.slice(0, 3),
  };
}

export function updateDuelBar(game) {
  const bar = document.getElementById('duel-bar');
  if (!bar) return;
  const d = game.duel;
  if (!d) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  const meLbl = document.getElementById('duel-me-lbl');
  const botLbl = document.getElementById('duel-bot-lbl');
  const tLbl = document.getElementById('duel-time-lbl');
  const fill = document.getElementById('duel-tug-fill');
  if (meLbl) meLbl.textContent = `Вы: ${d.playerKg.toFixed(2)} кг`;
  if (botLbl) botLbl.textContent = `${d.botName}: ${d.botKg.toFixed(2)} кг`;
  if (tLbl) {
    const s = Math.max(0, Math.ceil(d.timeLeft));
    tLbl.textContent = `${Math.floor(s / 60)}:${(s % 60) < 10 ? '0' : ''}${s % 60}`;
  }
  if (fill) {
    const tot = d.playerKg + d.botKg;
    const pct = tot <= 0.01 ? 50 : Math.max(8, Math.min(92, (d.playerKg / tot) * 100));
    fill.style.width = `${pct.toFixed(1)}%`;
  }
}

export function startDuel(game, stake) {
  const { save } = game;
  const cost = Number(stake) || 50;
  if (save.coins < cost) {
    showToast(game, `Недостаточно серебра для ставки ${cost} сер.`);
    return false;
  }
  if (game.duel) {
    showToast(game, 'Дуэль уже идёт!');
    return false;
  }
  save.coins -= cost;
  const botName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] || 'Соперник';
  game.duel = {
    stake: cost,
    timeLeft: 90,
    playerKg: 0,
    botKg: 0,
    botName,
    nextBotCatchIn: 10 + Math.random() * 9,
  };
  persistSave(save);
  updateHud(game);
  updateDuelBar(game);
  showToast(game, `⚔️ Дуэль 1 на 1 против ${botName}! Банк: ${cost * 2} сер. (90 сек)`);
  return true;
}

export function startTournament(game, modeIndex) {
  const mode = TOURNAMENT_MODES[modeIndex % TOURNAMENT_MODES.length];
  const shuffled = BOT_NAMES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  game.tournament = {
    mode,
    timeLeft: mode.duration,
    playerScore: 0,
    bots: shuffled.map((name) => ({
      name,
      score: 0,
      nextCatchIn: 14 + Math.random() * 18,
    })),
  };
  showToast(game, `Турнир начался: ${mode.title} (3:00)`);
  updateTournamentPill(game);
}

export function getTournamentStandings(tourney) {
  if (!tourney) return [];
  const rows = [
    { name: 'Вы', score: Number(tourney.playerScore.toFixed(2)), isPlayer: true },
    ...tourney.bots.map((b) => ({ name: b.name, score: Number(b.score.toFixed(2)), isPlayer: false })),
  ];
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

export function updateTournamentPill(game) {
  const pill = game.ui.tourneyPill;
  if (!pill) return;
  const t = game.tournament;
  if (!t) {
    pill.classList.add('hidden');
    return;
  }
  const standings = getTournamentStandings(t);
  const rank = standings.findIndex((r) => r.isPlayer) + 1;
  const mins = Math.floor(t.timeLeft / 60);
  const secs = Math.floor(t.timeLeft % 60);
  pill.textContent = `🏆 #${rank} • ${t.playerScore.toFixed(1)} ${t.mode.unit} • ${mins}:${secs < 10 ? '0' : ''}${secs}`;
  pill.classList.remove('hidden');
}

export function findAnyAvailableBait(save) {
  return BAIT_ORDER.find((id) => (save?.baitCounts?.[id] || 0) > 0) || null;
}

export function hasAnyBait(save) {
  return !!findAnyAvailableBait(save);
}

function consumeSelectedBait(game) {
  const { save } = game;
  const usedBaitId = save.selectedBait;
  // Многоразовые приманки (блёсны, воблеры) НЕ тратятся при забросе/поимке — только при обрыве!
  if (isReusableLure(usedBaitId)) return;

  const left = Math.max(0, (save.baitCounts[usedBaitId] || 0) - 1);
  save.baitCounts[usedBaitId] = left;
  if (left <= 0) {
    const depletedName = BAITS[usedBaitId]?.name || usedBaitId;
    const nextBait = findAnyAvailableBait(save);
    if (nextBait) {
      save.selectedBait = nextBait;
      showToast(game, `Закончилась наживка «${depletedName}» — переключено на ${BAITS[nextBait]?.name}`);
    } else {
      showToast(game, 'Закончились все наживки! Купите в Лавке или накопайте червей за рекламу.');
    }
  }
  persistSave(save);
  updateHud(game);
}

export function executeCastToPoint(game, tx, ty) {
  const { save, W, H } = game;
  if (!((save.baitCounts[save.selectedBait] || 0) > 0)) {
    const nextBait = findAnyAvailableBait(save);
    if (nextBait) {
      save.selectedBait = nextBait;
      persistSave(save);
      updateHud(game);
      showToast(game, `Автовыбор наживки: ${BAITS[nextBait]?.name}`);
    } else {
      showToast(game, 'Закончились все наживки! Купите в Лавке или накопайте червей за рекламу.');
      return false;
    }
  }
  if (!save.tutorialDone && (save.tutorialStep || 0) === 0) {
    save.tutorialStep = 1;
    persistSave(save);
    updateHud(game);
  }

  const hY = getHorizonY(game);
  const nY = getNearWaterY(game);
  const clamped = clampToWater(game, tx, ty);
  const cx = clamped.x;
  const cy = clamped.y;

  // Зимняя рыбалка: бурим лунку и сразу опускаем снасть в неё
  if (isWinterSeason(game)) {
    game.iceHole = { x: cx / W, y: cy / H };
    game.castTargetX = cx;
    game.castTargetY = cy;
    game.bobberX = cx;
    game.bobberY = cy;
    game.maxDist = 6.5;
    game.fishDist = 6.5;
    game.state = 'waiting';
    game.isReeling = false;
    game.isRetrieving = false;
  game.spinStepCount = 0;
  game.spinStepBonusTimer = 0;
  game.spinPullDur = 0;
  game.spinPauseDur = 0;
  game.wasRetrieving = false;
    game.waitTimer = 2.0 + Math.random() * 2.8;
    game.sound.playIceDrill();
    addSplash(game, cx, cy, 12, '#f8fafc');
    addFloatingText(game, 'ЛУНКА!', cx, cy - 18, '#bae6fd');
    consumeSelectedBait(game);
    setActionUI(game);
    return;
  }

  const depthRatio = Math.max(0, Math.min(1, (nY - cy) / Math.max(1, nY - hY)));
  const rodModel = getRodModel(save.selectedRod);
  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];
  game.spotDepthCm = computeSpotDepthCm(game, depthRatio);
  game.waterTempC = computeWaterTempC(game);
  game.pressureMm = computePressureMm(game);
  game.bobberLying = tackle.id === 'float' && (save.floatDepthCm || 150) > game.spotDepthCm + 15;
  const pierMult = save.hasPier ? 1.15 : 1.0;
  const feederDistMult = tackle.id === 'feeder' ? 1.2 : 1.0;
  game.maxDist = Number((1.5 + depthRatio * (rodModel.maxDist * pierMult * feederDistMult - 1.5)).toFixed(1));
  game.fishDist = game.maxDist;

  if (!isBaitMatchingTackle(save.selectedBait, tackle.id, false)) {
    showToast(
      game,
      tackle.id === 'spinning'
        ? 'Совет: для спиннинга лучше блесна или воблер'
        : 'Совет: для этой снасти лучше живая или растительная наживка'
    );
  }

  // Эффект кормушки на донке: 2-й заброс в ту же точку автоматически закармливает дно
  if (tackle.id === 'feeder') {
    const prev = game.feederLastSpot;
    if (prev && Math.hypot(cx - prev.x, cy - prev.y) < 68) {
      game.chumSpots.push({ x: cx / W, y: cy / H, timer: 40, maxTimer: 40 });
      showToast(game, 'Кормушка прикормила точку на дне!');
      game.feederLastSpot = null;
    } else {
      game.feederLastSpot = { x: cx, y: cy };
    }
  }

  const rod = getRodBaseAndTip(game);
  game.castStartX = rod.tipX;
  game.castStartY = rod.tipY;
  game.castTargetX = cx;
  game.castTargetY = cy;
  const curLoc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  game.lastCastSpot = { locId: curLoc.id, x: cx / Math.max(1, W), y: cy / Math.max(1, H) };
  // Проверка открытия секретной точки водоёма
  const secSpot = getSecretSpotNear(game, cx, cy);
  if (secSpot) {
    if (!save.discoveredSpots || typeof save.discoveredSpots !== 'object') save.discoveredSpots = {};
    if (!Array.isArray(save.discoveredSpots[curLoc.id])) save.discoveredSpots[curLoc.id] = [];
    if (!save.discoveredSpots[curLoc.id].includes(secSpot.id)) {
      save.discoveredSpots[curLoc.id].push(secSpot.id);
      save.coins += 25;
      addFloatingText(game, `🗺️ ${secSpot.name}! +25 сер.`, cx, cy - 22, '#fbbf24');
      showToast(game, `🗺️ Открыта секретная точка «${secSpot.name}»! +25 сер. и бонус к трофеям!`);
      persistSave(save);
    }
  }
  game.castAnim = 0;
  game.castWhipTimer = 0.58;
  game.rodBendVel = 5.4; // Хлёсткий импульс пружины бланка при броске
  game.nibbleTimer = 0;
  game.didNibble = false;
  game.spinPauseWindow = 0;
  game.state = 'casting';
  game.isReeling = false;
  game.isRetrieving = false;
  game.spinStepCount = 0;
  game.spinStepBonusTimer = 0;
  game.spinPullDur = 0;
  game.spinPauseDur = 0;
  game.wasRetrieving = false;
  game.sound.playCast();

  consumeSelectedBait(game);
  setActionUI(game);
}

export function hookFish(game) {
  if (game.state !== 'bite') return;
  game.currentFish = game.pendingBiteFish || rollBiteFish(game);
  game.pendingBiteFish = null;

  const biteFrac = (game.biteTimer || 0) / Math.max(0.5, game.biteMaxTimer || 3.0);
  game.perfectHookset = biteFrac >= 0.56;

  game.state = 'fighting';
  game.fightRedZoneTouched = false;
  game.fishStamina = 100;
  game.fishLeapTimer = 0;
  game.fishLeapDur = 0.85;
  game.fishLeapCd = 3.2 + Math.random() * 2.2;
  game.fishDugInTimer = 0;
  game.fishDugInCd = 4.2 + Math.random() * 2.5;
  game.pumpCd = 0;
  game.pumpWindow = 0;
  game.lastTiltDir = 0;
  game.hooksetJerkTimer = 0.28;
  game.hooksetZoomTimer = 1.25;
  game.rodBendVel = 6.5; // Пружинный импульс бланка при подсечке
  game.fishDist = Math.max(2.2, (game.fishDist || game.maxDist) * (game.perfectHookset ? 0.88 : 1.0));
  game.maxDist = Math.max(game.maxDist, game.fishDist);
  game.tension = game.perfectHookset ? 14 : 18;
  game.isReeling = false;
  game.isRetrieving = false;
  game.spinStepCount = 0;
  game.spinStepBonusTimer = 0;
  game.spinPullDur = 0;
  game.spinPauseDur = 0;
  game.wasRetrieving = false;
  game.playerTilt = 0;
  game.dartTimer = 1.8 + Math.random() * 1.4;
  game.dartDir = Math.random() < 0.5 ? -1 : 1;
  game.dartActive = false;
  game.dartCueTime = 0;
  game.dartParried = false;
  game.sound.playSplash();
  tapticImpact(game.currentFish.isTrophy ? 'heavy' : 'medium', game.save.hapticsOn);
  addSplash(game, game.bobberX, game.bobberY, 10);
  triggerShake(game, game.currentFish.isTrophy ? 7 : 3.5, game.currentFish.isTrophy ? 0.32 : 0.18);
  const hookLabel = game.perfectHookset
    ? (game.currentFish.isTrophy ? '⚡ ИДЕАЛЬНЫЙ ТРОФЕЙ! +20% XP' : '⚡ ИДЕАЛЬНАЯ ПОДСЕЧКА! +20% XP')
    : (game.currentFish.isTrophy ? 'ТРОФЕЙ!' : 'ПОДСЕЧКА!');
  addFloatingText(
    game,
    hookLabel,
    game.bobberX,
    game.bobberY - 22,
    (game.perfectHookset || game.currentFish.isTrophy) ? '#fbbf24' : '#34d399'
  );
  setActionUI(game);
  updateHud(game);
}

export function toggleRodPod(game) {
  const { save } = game;
  if (!save.hasRodPod || isWinterSeason(game)) return;

  // Если на второй удочке сейчас поклёвка — переключаемся и подсекаем!
  if (game.rodPod && game.rodPod.state === 'bite') {
    if (game.state === 'fighting' || game.state === 'scooping') {
      showToast(game, 'Сначала дотяните рыбу на основной удочке!');
      return;
    }
    const fish = game.rodPod.fish || rollBiteFish(game);
    const tx = game.rodPod.x * game.W;
    const ty = game.rodPod.y * game.H;
    game.rodPod = null;
    game.castTargetX = tx;
    game.castTargetY = ty;
    game.bobberX = tx;
    game.bobberY = ty;
    game.maxDist = 11.5;
    game.fishDist = 11.5;
    game.pendingBiteFish = fish;
    game.state = 'bite';
    hookFish(game);
    updateHud(game);
    return;
  }

  // Если вторая удочка уже стоит и ждёт — убираем её
  if (game.rodPod) {
    game.rodPod = null;
    updateHud(game);
    showToast(game, '2-я донка снята со стойки');
    return;
  }

  // Забрасываем вторую донку на правую сторону водоёма
  const rx = 0.64 + Math.random() * 0.16;
  const ry = 0.48 + Math.random() * 0.16;
  game.rodPod = {
    state: 'waiting',
    x: rx,
    y: ry,
    waitTimer: 8 + Math.random() * 10,
    biteTimer: 0,
    fish: null,
  };
  game.sound.playCast();
  addSplash(game, rx * game.W, ry * game.H, 6);
  addRipple(game, rx * game.W, ry * game.H, 6);
  updateHud(game);
  showToast(game, '2-я донка установлена на стойку с колокольчиком!');
}

export function triggerNetScoop(game) {
  if (game.state !== 'fighting' || !game.currentFish) return;
  game.state = 'scooping';
  game.isReeling = false;
  game.netScoop = {
    x: game.bobberX,
    y: game.bobberY,
    t: 0,
    duration: 0.62,
    fish: game.currentFish,
  };
  if (game.ui.btnNet) game.ui.btnNet.classList.add('hidden');
  game.sound.playSplash();
  addSplash(game, game.bobberX, game.bobberY, 16, '#e0f2fe');
  addRipple(game, game.bobberX, game.bobberY, 14);
  addFloatingText(game, 'В ПОДСАК!', game.bobberX, game.bobberY - 24, '#34d399');
}

export function onCatchSuccess(game, usedNet, openTrophyModal) {
  if (!game.currentFish) {
    resetToIdle(game);
    return;
  }

  const { save } = game;
  const fish = game.currentFish;
  game.catCheerTimer = 2.4;

  // Ультра-редкая «Золотая рыбка» — открывает окно выбора 1 из 3 желаний!
  if (fish.isGoldfish) {
    game.currentFish = null;
    resetToIdle(game);
    game.sound.playCatch();
    addFloatingText(game, '✨ ЗОЛОТАЯ РЫБКА! 3 ЖЕЛАНИЯ!', game.W * 0.5, game.H * 0.34, '#fde047');
    if (typeof game.onGoldfishCaught === 'function') {
      game.onGoldfishCaught();
    }
    return;
  }
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const season = SEASONS[save.seasonIndex] || SEASONS[1];
  const tackleObj = TACKLES[save.tackleIndex] || TACKLES[0];
  const baitObj = BAITS[save.selectedBait] || BAITS.worm;

  let price = fish.price;
  let isFod = false;
  let isNpcOrder = false;
  let isNewRecord = false;
  let isNewLocRecord = false;
  let isNewSpecies = false;

  // Опыт от редкости + реального веса + градации (незачёт / зачёт / трофей) + локации
  // Плотва 0.5 кг: 1 XP, обычная 1–4 кг: 2–3 XP, редкая: 4–8 XP, трофей/эпик: 8–20 XP
  let baseXp = 1;
  if (!fish.isSpecial) {
    const rarityBase = fish.rarity === 'epic' ? 6 : (fish.rarity === 'rare' ? 2.5 : 0.6);
    const weightXp = Math.sqrt(Math.max(0.1, fish.weight)) * 1.0;
    const gradeXpMult = fish.isTrophy ? 1.6 : (fish.isUndersize ? 0.7 : 1.0);
    const locXpMult = 0.9 + loc.mult * 0.1;
    baseXp = Math.max(1, Math.round((rarityBase + weightXp) * gradeXpMult * locXpMult));

    // Серия без сходов (Комбо: 3+ -> +10%, 5+ -> +20%, 10+ -> +30% XP + бонус к шансу трофея)
    game.catchStreak = (game.catchStreak || 0) + 1;
    const streakMult = game.catchStreak >= 10 ? 1.3 : (game.catchStreak >= 5 ? 1.2 : (game.catchStreak >= 3 ? 1.1 : 1.0));
    baseXp = Math.max(1, Math.round(baseXp * streakMult));
    if (game.perfectHookset) {
      baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.2));
      game.perfectHookset = false;
    }
    if (!game.fightRedZoneTouched) {
      baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.25));
      addFloatingText(game, '✨ ЧИСТОЕ ВЫВАЖИВАНИЕ +25% XP', game.W * 0.5, game.H * 0.44, '#34d399');
      if (!isReusableLure(baitObj.id) && Math.random() < 0.25) {
        save.baitCounts[baitObj.id] = (save.baitCounts[baitObj.id] || 0) + 1;
        showToast(game, `✨ Чистое вываживание! Наживка «${baitObj.name}» сохранилась (+1)!`);
      }
    }
    if (game.catchStreak === 3 || game.catchStreak === 5 || game.catchStreak === 10) {
      addFloatingText(game, `🔥 СЕРИЯ ×${game.catchStreak}! Трофей чаще`, game.W * 0.5, game.H * 0.38, '#fbbf24');
    }
  }

  if (isVipActive(save)) {
    price = Math.round(price * 1.3);
    baseXp = Math.round(baseXp * 1.3);
  }
  if (save.seasonPassPremium && (save.seasonPassClaimedPro || []).includes(1)) {
    baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.1));
  }
  if ((save.soupXpUntil || 0) > Date.now()) {
    baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.25));
  }
  if (isWeekendEvent()) {
    baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.25));
  }
  if (!fish.isSpecial) {
    if (!game.sessionStats) game.sessionStats = { count: 0, totalKg: 0, bestName: '', bestKg: 0 };
    game.sessionStats.count += 1;
    game.sessionStats.totalKg += fish.weight || 0;
    if ((fish.weight || 0) > game.sessionStats.bestKg) {
      game.sessionStats.bestKg = fish.weight || 0;
      game.sessionStats.bestName = fish.name;
    }
  }
  if (fish.isBoss) {
    const gRew = fish.bossGold || 3;
    save.gold = (save.gold || 0) + gRew;
    save.seasonPassXp = (save.seasonPassXp || 0) + 50;
    if (!Array.isArray(save.defeatedBosses)) save.defeatedBosses = [];
    if (!save.defeatedBosses.includes(loc.id)) save.defeatedBosses.push(loc.id);
    game.bossEvent = null;
    game.nextBossIn = 220 + Math.random() * 140;
    addFloatingText(game, `🐉 МОНСТР ПОВЕРЖЕН! +${gRew} 🪙`, game.W * 0.5, game.H * 0.24, '#fbbf24');
    showToast(game, `🐉 Легенда «${fish.name}» поймана! +${gRew} 🪙 золота и +50 очков Пасса!`);
  }
  const tradeSkill = Math.min(20, save.skills?.trade || 0);
  if (tradeSkill > 0) {
    price = Math.round(price * (1 + tradeSkill * 0.02));
  }
  if (!fish.isSpecial) {
    const passRes = awardSeasonPassPoints(save, 'fish');
    if (passRes.note) {
      addFloatingText(game, '🏅 +20 ОЧКОВ ПАССА!', game.W * 0.5, game.H * 0.30, '#38bdf8');
    }
  }
  let compareText = `${loc.name} • ${season.name}`;

  if (!fish.isSpecial) {
    if (fish.id === save.fishOfDay) {
      price *= 2;
      isFod = true;
    }
    if (save.npcOrder && fish.id === save.npcOrder.speciesId && fish.weight >= save.npcOrder.minW) {
      price *= 2;
      isNpcOrder = true;
      npcSay(game, 'Вот это рыбина! Держи двойную награду!', 5);
      save.npcOrder = null;
      ensureNpcOrder(save);
    }

    const prevLocRec = save.locRecords[loc.id] || 0;
    if (fish.weight > prevLocRec) {
      save.locRecords[loc.id] = fish.weight;
      isNewLocRecord = true;
      compareText = `Новый рекорд локации: ${loc.name}!`;
    } else {
      compareText = `До рекорда: ${(prevLocRec - fish.weight).toFixed(2)} кг (${loc.name})`;
    }

    if (!save.record || fish.weight > save.record.weight) {
      save.record = { id: fish.id, name: fish.name, weight: fish.weight };
      isNewRecord = true;
    }

    const hadSpecies = Boolean(save.encyclopedia[fish.id] && save.encyclopedia[fish.id].count > 0);
    if (!hadSpecies) {
      isNewSpecies = true;
      baseXp += 3; // Разовый бонус за открытие нового вида в альбоме
    }
    if (isNewRecord || isNewLocRecord) {
      baseXp = Math.max(baseXp + 1, Math.round(baseXp * 1.15)); // +15% XP за новый рекорд
    }

    const enc = save.encyclopedia[fish.id] || { count: 0, maxW: 0, trophy: false, morph: 'normal' };
    enc.count += 1;
    if (fish.weight > enc.maxW) {
      enc.maxW = fish.weight;
      enc.morph = fish.morph || 'normal';
    }
    if (fish.isTrophy) {
      enc.trophy = true;
      save.trophyCount = (save.trophyCount || 0) + 1;
    }
    save.encyclopedia[fish.id] = enc;
    // Проверка Мастерства локации (собраны все виды на текущем водоёме)
    if (!Array.isArray(save.masteredLocations)) save.masteredLocations = [];
    if (!save.masteredLocations.includes(loc.id) && getLocationMastery(save, loc.id).completed) {
      save.masteredLocations.push(loc.id);
      save.gold = (save.gold || 0) + 3;
      addFloatingText(game, `🏅 МАСТЕР: ${loc.name.toUpperCase()}! +3 🪙`, game.W * 0.5, game.H * 0.34, '#fbbf24');
      showToast(game, `🏅 Мастер локации «${loc.name}»! +3 золота и +10% к весу навсегда!`);
    }
    if (fish.morph && fish.morph !== 'normal') {
      save.morphCount = (save.morphCount || 0) + 1;
    }
    save.encyclopedia[fish.id] = enc;
    save.caughtCount += 1;
    if (!save.tutorialDone && (save.tutorialStep || 0) <= 1) {
      save.tutorialStep = 2;
    }

    // Проверка личного вызова от друга по ссылке
    const fc = save.friendChallenge;
    if (fc && fish.id === fc.fishId && fish.weight > fc.targetWeight) {
      if (!Array.isArray(save.completedChallenges)) save.completedChallenges = [];
      if (!save.completedChallenges.includes(fc.id)) save.completedChallenges.push(fc.id);
      save.friendChallenge = null;
      save.coins += 100;
      save.seasonPassXp = (save.seasonPassXp || 0) + 25;
      tapticNotification('success', save.hapticsOn);
      addFloatingText(game, '⚔️ ВЫЗОВ ПОБИТ! +100 СЕР.', game.W * 0.5, game.H * 0.28, '#fbbf24');
      showToast(game, `⚔️ Вы побили рекорд ${fc.fromName} (${fc.targetWeight.toFixed(2)} кг)! +100 сер. и +25 очков Пасса!`);
    }
    save.totalWeight = Number(((save.totalWeight || 0) + fish.weight).toFixed(2));
    save.baitUsage[baitObj.id] = (save.baitUsage[baitObj.id] || 0) + 1;

    // Учёт улова в активной дуэли 1 на 1
    if (game.duel) {
      game.duel.playerKg += fish.weight;
      updateDuelBar(game);
    }

    // Учёт улова в активном турнире
    if (game.tournament) {
      const mId = game.tournament.mode.id;
      if (mId === 'total_weight') {
        game.tournament.playerScore += fish.weight;
      } else if (mId === 'biggest_fish') {
        game.tournament.playerScore = Math.max(game.tournament.playerScore, fish.weight);
      } else if (mId === 'predator_hunt' && PREDATOR_IDS.includes(fish.id)) {
        game.tournament.playerScore += fish.weight;
      }
      updateTournamentPill(game);
    }

    if (fish.isTrophy || isNewRecord || fish.isBoss) {
      const playerName = (game.vkUser && game.vkUser.name) || 'Вы';
      const prefix = fish.isBoss ? '🐉' : '🏆';
      pushLiveFeed(game, `${prefix} ${playerName}: ${fish.name} ${fish.weight.toFixed(2)} кг (${loc.name})!`, true);
    }

    const q = QUEST_POOL[save.questIndex % QUEST_POOL.length];
    if (q.check(fish)) {
      save.questProgress += 1;
      if (save.questProgress >= q.target) {
        save.coins += q.reward;
        const tp = awardSeasonPassPoints(save, 'task');
        showToast(game, `Задание выполнено! +${q.reward} сер.${tp.note ? ` • ${tp.note}` : ''}`);
        save.questIndex += 1;
        save.questProgress = 0;
      }
    }

    const ch = CHALLENGE_POOL[save.challengeIndex % CHALLENGE_POOL.length];
    if (ch.check(fish, { tackleId: tackleObj.id, usedNet: !!usedNet, tempo: save.spinTempo })) {
      save.challengeProgress += 1;
      if (save.challengeProgress >= ch.target) {
        save.coins += ch.reward;
        save.npcRep += 1;
        const tp = awardSeasonPassPoints(save, 'task');
        showToast(game, `Челлендж соседа! +${ch.reward} сер. и +1 реп.${tp.note ? ` • ${tp.note}` : ''}`);
        save.challengeIndex += 1;
        save.challengeProgress = 0;
      }
    }

    save.durability = Math.max(0, Number((save.durability - (fish.isTrophy ? 2.5 : 1)).toFixed(1)));

    // Прогресс Экзамена на разряд
    const examIdx = save.rankExamLevel || 0;
    const curExam = RANK_EXAMS[examIdx];
    if (curExam && curExam.check(fish, { tackleId: tackleObj.id })) {
      if (!save.rankExamProgress || typeof save.rankExamProgress !== 'object') save.rankExamProgress = {};
      const nextP = (save.rankExamProgress[curExam.level] || 0) + 1;
      save.rankExamProgress[curExam.level] = nextP;
      if (nextP >= curExam.target) {
        save.rankExamLevel = examIdx + 1;
        save.gold = (save.gold || 0) + curExam.rewardGold;
        addFloatingText(game, `🎖️ ${curExam.title}! +${curExam.rewardGold} 🪙`, game.W * 0.5, game.H * 0.28, '#fbbf24');
        showToast(game, `🎖️ Экзамен сдан: ${curExam.title}! +${curExam.rewardGold} 🪙 и вечная скидка −${curExam.discountPct}% в Лавке!`);
      }
    }

    // Прогресс Ночной вылазки на сома
    if (game.nightHunt && ['catfish', 'burbot', 'eel', 'beluga', 'redtail_catfish', 'cod', 'halibut'].includes(fish.id)) {
      game.nightHunt.caught += 1;
      if (game.nightHunt.caught >= game.nightHunt.target) {
        game.nightHunt = null;
        save.coins += 250;
        save.gold = (save.gold || 0) + 2;
        addFloatingText(game, '🌙 ВЫЛАЗКА ВЫПОЛНЕНА! +250 СЕР. +2 🪙', game.W * 0.5, game.H * 0.26, '#fde047');
        showToast(game, '🌙 Ночная вылазка завершена! Сундук: +250 сер. и +2 🪙!');
      } else {
        showToast(game, `🌙 Ночная вылазка: ${game.nightHunt.caught}/${game.nightHunt.target} донных гигантов!`);
      }
    }
  }

  const entry = {
    id: fish.id,
    name: fish.name,
    rarity: fish.rarity,
    morph: fish.morph || 'normal',
    weight: fish.weight,
    price,
    xp: baseXp,
    releaseXp: Math.max(baseXp + 1, Math.round(baseXp * 1.5)),
    tackleId: tackleObj.id,
    tackleName: isWinterSeason(game) ? 'Зимняя удочка' : tackleObj.name,
    baitId: baitObj.id,
    baitName: baitObj.name,
    locName: loc.name,
    seasonName: season.name,
    compareText,
    isSpecial: !!fish.isSpecial,
    isUndersize: !!fish.isUndersize,
    isLarge: !!fish.isLarge,
    isTrophy: !!fish.isTrophy,
    isFod,
    isNpcOrder,
    isNewRecord,
    isNewSpecies,
    released: false,
  };

  if (fish.isSpecial) {
    save.coins += price;
    addXp(game, baseXp);
    save.bagHistory.unshift(entry);
    if (save.bagHistory.length > 24) save.bagHistory.pop();
    game.pendingCatch = null;
    addFloatingText(game, `+${price} сер.`, game.W * 0.5, game.H * 0.45, '#fbbf24');
  } else {
    if ((save.xpBoostFish || 0) > 0) {
      entry.xp = Math.round(entry.xp * 2);
      if (entry.releaseXp) entry.releaseXp = Math.round(entry.releaseXp * 2);
      save.xpBoostFish = Math.max(0, save.xpBoostFish - 1);
    }
    game.pendingCatch = entry;
  }

  persistSave(save);
  if (!Array.isArray(game.spotHistory)) game.spotHistory = [];
  game.spotHistory.push({ x: game.bobberX || 0, y: game.bobberY || 0, at: Date.now() });
  if (game.spotHistory.length > 14) game.spotHistory.shift();
  game.sound.playCatch();
  if (entry.isTrophy || entry.isNewRecord || entry.isNewSpecies) {
    tapticNotification('success', save.hapticsOn);
  } else {
    tapticImpact('light', save.hapticsOn);
  }
  openTrophyModal(entry, false);
  resetToIdle(game);
}

export function releaseFromKeepnet(game, idx) {
  const { save } = game;
  if (!Array.isArray(save.keepnet) || idx < 0 || idx >= save.keepnet.length) return null;
  const item = save.keepnet[idx];
  save.keepnet.splice(idx, 1);
  const relXp = Math.max(1, Math.round((item.xp || 2) * 1.5));
  save.releasedCount = (save.releasedCount || 0) + 1;
  save.npcRep = (save.npcRep || 0) + 1;
  addXp(game, relXp);
  game.sound.playRelease();
  persistSave(save);
  updateHud(game);
  return { item, relXp };
}

export function findSmallestKeepnetIndex(keepnet) {
  if (!Array.isArray(keepnet) || !keepnet.length) return -1;
  let bestIdx = 0;
  let bestScore = Infinity;
  for (let i = 0; i < keepnet.length; i++) {
    const it = keepnet[i];
    // Приоритет на выпуск: сначала обычная мелочь, в последнюю очередь редкие/трофеи
    const rarityPenalty = (it.isTrophy ? 50 : 0) + (it.rarity === 'epic' ? 40 : (it.rarity === 'rare' ? 18 : 0));
    const score = (it.weight || 0) + rarityPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function resolvePendingCatch(game, action) {
  const entry = game.pendingCatch;
  if (!entry) return;
  game.pendingCatch = null;
  const { save } = game;

  if (action === 'release') {
    entry.released = true;
    entry.xp = entry.releaseXp || Math.round(entry.xp * 1.8);
    save.releasedCount = (save.releasedCount || 0) + 1;
    save.npcRep += 1;
    addXp(game, entry.xp);
    game.sound.playRelease();
    addSplash(game, game.W * 0.5, game.H * 0.62, 10);
    addFloatingText(game, `+${entry.xp} XP • +1 реп.`, game.W * 0.5, game.H * 0.46, '#34d399');
    showToast(game, `Отпущено на волю: +${entry.xp} XP и +1 репутация!`);
  } else if (action === 'replace_smallest') {
    if (!Array.isArray(save.keepnet)) save.keepnet = [];
    const cap = getKeepnetCap(save);
    const smallIdx = findSmallestKeepnetIndex(save.keepnet);
    let swappedMsg = '';
    if (smallIdx >= 0 && save.keepnet.length >= cap) {
      const removed = save.keepnet.splice(smallIdx, 1)[0];
      const relXp = Math.max(1, Math.round((removed.xp || 2) * 1.5));
      save.releasedCount = (save.releasedCount || 0) + 1;
      save.npcRep = (save.npcRep || 0) + 1;
      addXp(game, relXp);
      swappedMsg = ` (отпущена «${removed.name}» +${relXp} XP)`;
    }
    save.keepnet.unshift(entry);
    addXp(game, entry.xp);
    game.sound.playRelease();
    addFloatingText(game, `В САДОК (${save.keepnet.length}/${cap}) • +${entry.xp} XP`, game.W * 0.5, game.H * 0.46, '#34d399');
    showToast(game, `${entry.name} в садке${swappedMsg}`);
  } else {
    if (!Array.isArray(save.keepnet)) save.keepnet = [];
    const cap = getKeepnetCap(save);
    if (save.keepnet.length >= cap) {
      entry.released = true;
      addXp(game, entry.xp);
      showToast(game, `Садок полон (${cap}/${cap})! Рыба отпущена (+${entry.xp} XP). Сдайте улов на Рынке в Избе.`);
    } else {
      save.keepnet.unshift(entry);
      addXp(game, entry.xp);
      addFloatingText(game, `В САДОК (${save.keepnet.length}/${cap}) • +${entry.xp} XP`, game.W * 0.5, game.H * 0.46, '#34d399');
      showToast(game, `${entry.name} в садке (${save.keepnet.length}/${cap}) • +${entry.xp} XP`);
    }
  }

  save.bagHistory.unshift(entry);
  if (save.bagHistory.length > 24) save.bagHistory.pop();
  // Зал славы («Дневник рекордов» — топ-20 самых тяжёлых рыб за всё время)
  if (!entry.isSpecial && typeof entry.weight === 'number' && entry.weight > 0) {
    if (!Array.isArray(save.hallOfFame)) save.hallOfFame = [];
    const nowD = new Date();
    const dateStr = `${String(nowD.getDate()).padStart(2, '0')}.${String(nowD.getMonth() + 1).padStart(2, '0')}.${nowD.getFullYear()}`;
    save.hallOfFame.push({ ...entry, caughtDate: dateStr });
    save.hallOfFame.sort((a, b) => (b.weight || 0) - (a.weight || 0));
    if (save.hallOfFame.length > 20) save.hallOfFame.length = 20;
  }
  persistSave(save);
  updateHud(game);
}

export function updateGame(game, dt, openTrophyModal) {
  const { save, ui } = game;
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const isWinter = isWinterSeason(game);
  const isNight = loc.id === 'nightpond' || game.timeCycle > 0.76 || game.timeCycle < 0.14;

  game.elapsed += dt;
  if (game.nightHunt) {
    game.nightHunt.timer -= dt;
    game.timeCycle = 0.90;
    if (game.nightHunt.timer <= 0) {
      const done = game.nightHunt.caught;
      game.nightHunt = null;
      showToast(game, `🌙 Ночная вылазка окончена (поймано ${done}/3 гигантов).`);
    }
  } else if (save.realTimeSync) {
    const nowD = new Date();
    const hr = nowD.getHours() + nowD.getMinutes() / 60;
    // 6:00 -> 0.18 (рассвет), 12:00 -> 0.45 (день), 19:00 -> 0.74 (закат), 0:00 -> 0.95 (ночь)
    game.timeCycle = ((hr - 1.5 + 24) % 24) / 24;
  } else {
    game.timeCycle = (game.timeCycle + dt / 480) % 1;
  }
  if (game.castWhipTimer > 0) game.castWhipTimer = Math.max(0, game.castWhipTimer - dt);
  if (game.hooksetJerkTimer > 0) game.hooksetJerkTimer = Math.max(0, game.hooksetJerkTimer - dt);
  if (game.hooksetZoomTimer > 0) game.hooksetZoomTimer = Math.max(0, game.hooksetZoomTimer - dt);
  if ((game.catCheerTimer || 0) > 0) game.catCheerTimer = Math.max(0, game.catCheerTimer - dt);

  // Плавный кинематографичный микро-зум камеры на точку поклёвки и подсечки
  const targetZoom = game.state === 'bite' ? 1.075 : (game.hooksetZoomTimer > 0 ? 1.05 : 1.0);
  const tgtFx = targetZoom > 1.005 && game.W > 0 ? Math.max(0.2, Math.min(0.8, game.bobberX / game.W)) : 0.5;
  const tgtFy = targetZoom > 1.005 && game.H > 0 ? Math.max(0.35, Math.min(0.75, game.bobberY / game.H)) : 0.55;
  game.camZoom = (game.camZoom || 1) + (targetZoom - (game.camZoom || 1)) * Math.min(1, dt * 5.2);
  game.camFocusX = (game.camFocusX ?? 0.5) + (tgtFx - (game.camFocusX ?? 0.5)) * Math.min(1, dt * 5.5);
  game.camFocusY = (game.camFocusY ?? 0.55) + (tgtFy - (game.camFocusY ?? 0.55)) * Math.min(1, dt * 5.5);

  // Вращение шпули катушки и лёгкий статус трещотки
  const activeDrag = DRAG_LEVELS[save.dragIndex] || DRAG_LEVELS[1];
  game.dragSlipping = game.state === 'fighting' && game.isReeling && game.tension >= activeDrag.slipAt;
  if (game.isReeling || game.isRetrieving) {
    const rev = game.dragSlipping ? -1 : 1;
    const spd = game.dragSlipping ? 18 : (game.isRetrieving ? (save.spinTempo === 'jerk' ? 14 : 10) : 13);
    game.reelAngle = (game.reelAngle || 0) + dt * spd * rev;
    // Капельки воды с мокрой лески у катушки при подмотке
    if (!isWinter && Math.random() < dt * 7) {
      const rPos = getRodBaseAndTip(game);
      const rx = rPos.baseX + (rPos.tipX - rPos.baseX) * 0.23;
      const ry = rPos.baseY + (rPos.tipY - rPos.baseY) * 0.23;
      game.particles.push({
        x: rx + (Math.random() - 0.5) * 10,
        y: ry + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 28,
        vy: -20 - Math.random() * 26,
        life: 0.25 + Math.random() * 0.14,
        c: 'rgba(224, 242, 254, 0.78)',
      });
    }
  }

  if (game.shakeTime > 0) {
    game.shakeTime = Math.max(0, game.shakeTime - dt);
    if (game.shakeTime <= 0) game.shakeAmp = 0;
  }

  for (let fi = game.floatingTexts.length - 1; fi >= 0; fi--) {
    const ft = game.floatingTexts[fi];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) game.floatingTexts.splice(fi, 1);
  }

  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    game.weatherTimer = 25 + Math.random() * 30;
    const wr = Math.random();
    if (wr < 0.42) {
      game.weatherState = 'clear';
      game.targetRain = 0;
      game.targetFog = 0;
    } else if (wr < 0.62) {
      game.weatherState = 'fog';
      game.targetRain = 0;
      game.targetFog = 0.85;
    } else if (wr < 0.82) {
      game.weatherState = 'drizzle';
      game.targetRain = 0.42;
      game.targetFog = 0.25;
    } else {
      game.weatherState = 'rain';
      game.targetRain = 0.95;
      game.targetFog = 0.15;
    }
  }

  const targetWind = game.weatherState === 'rain' ? 0.85 : (game.weatherState === 'drizzle' ? 0.52 : 0.25);
  game.windStrength += (targetWind + 0.2 * Math.sin(game.elapsed * 0.28) - game.windStrength) * Math.min(1, dt * 0.8);
  game.rainIntensity += (game.targetRain - game.rainIntensity) * Math.min(1, dt * 0.45);
  game.fogIntensity = (game.fogIntensity || 0) + ((game.targetFog || 0) - (game.fogIntensity || 0)) * Math.min(1, dt * 0.35);

  // Далёкая гроза при сильном дожде + радуга после окончания дождя
  if (!isWinter) {
    if (game.rainIntensity >= 0.4) game.hadHeavyRain = true;

    if (game.rainIntensity >= 0.72) {
      game.nextLightningIn = (game.nextLightningIn || 8) - dt;
      if (game.nextLightningIn <= 0) {
        game.nextLightningIn = 9 + Math.random() * 8;
        game.lightningFlash = 1.0;
        const bx = 0.18 + Math.random() * 0.64;
        const segs = [{ x: bx, y: 0 }];
        let cx = bx;
        for (let s = 1; s <= 5; s++) {
          cx += (Math.random() - 0.5) * 0.055;
          segs.push({ x: cx, y: s * 0.068 });
        }
        game.lightningBolt = { segs, alpha: 1.0 };
        game.thunderDelay = 0.85 + Math.random() * 0.95;
      }
    }

    if ((game.lightningFlash || 0) > 0) {
      game.lightningFlash = Math.max(0, game.lightningFlash - dt * 2.6);
    }
    if (game.lightningBolt) {
      game.lightningBolt.alpha -= dt * 3.8;
      if (game.lightningBolt.alpha <= 0) game.lightningBolt = null;
    }
    if ((game.thunderDelay || 0) > 0) {
      game.thunderDelay -= dt;
      if (game.thunderDelay <= 0) {
        game.thunderDelay = 0;
        game.sound.playThunder();
        tapticImpact('light', save.hapticsOn);
      }
    }

    // Радуга появляется, когда дождь закончился днём/на закате/рассвете
    if (!isNight && game.hadHeavyRain && game.rainIntensity < 0.2 && (game.rainbowTimer || 0) <= 0) {
      game.hadHeavyRain = false;
      game.rainbowMax = 44;
      game.rainbowTimer = 44;
      showToast(game, '🌈 Радуга после дождя! +20% к трофеям и редким окрасам!');
      updateHud(game);
    }

    if ((game.rainbowTimer || 0) > 0) {
      const prevSec = Math.ceil(game.rainbowTimer);
      game.rainbowTimer = Math.max(0, game.rainbowTimer - dt);
      if (Math.ceil(game.rainbowTimer) !== prevSec) {
        updateHud(game);
      }
    }
  }

  // Живые круги на воде от капель дождя
  if (!isWinter && game.rainIntensity > 0.14 && Math.random() < dt * 11 * game.rainIntensity) {
    const hY = getHorizonY(game) + 16;
    const rx = game.W * (0.08 + Math.random() * 0.84);
    const ry = hY + Math.random() * Math.max(40, game.H - hY - 80);
    game.ripples.push({ x: rx, y: ry, r: 1.5, maxR: 9 + Math.random() * 7, a: 0.48 * game.rainIntensity });
  }

  // Обновление иконки времени суток в верхнем HUD
  if (ui.btnTime) {
    const tc = game.timeCycle;
    const key = (loc.id === 'nightpond' || tc > 0.76 || tc < 0.14)
      ? 'night'
      : (tc < 0.30 ? 'dawn' : (tc >= 0.62 ? 'sunset' : 'day'));
    if (ui.btnTime.dataset.timeKey !== key) {
      ui.btnTime.dataset.timeKey = key;
      ui.btnTime.innerHTML = `<img class="time-img" src="./ui/icons/time-${key}.png" alt="Время суток" />`;
    }
  }
  game.sound.updateRain(game.rainIntensity);
  game.sound.updateAmbient(dt, { isNight, isWinter, rainIntensity: game.rainIntensity });

  if (game.toastTimer > 0) {
    game.toastTimer -= dt;
    if (game.toastTimer <= 0) ui.toast.classList.add('hidden');
  }
  // Живая лента уловов на водоёме (эффект живого озера; не отвлекает во время поклёвки/вываживания)
  if (ui.liveFeedPill) {
    if ((game.liveFeedTimer || 0) > 0) {
      game.liveFeedTimer -= dt;
      if (game.liveFeedTimer <= 0.45) ui.liveFeedPill.classList.add('fading');
      if (game.liveFeedTimer <= 0) {
        ui.liveFeedPill.classList.add('hidden');
        ui.liveFeedPill.classList.remove('fading');
      }
    } else if (game.state === 'idle' || game.state === 'waiting') {
      game.nextLiveFeedIn = (game.nextLiveFeedIn ?? 18) - dt;
      if (game.nextLiveFeedIn <= 0) {
        game.nextLiveFeedIn = 32 + Math.random() * 24;
        const angler = LIVE_FEED_ANGLERS[Math.floor(Math.random() * LIVE_FEED_ANGLERS.length)];
        // 45% шанс показать улов с текущей или следующей локации
        const maxUnlocked = Math.max(0, ...(save.unlockedLocations || [0]));
        const pickLocIdx = Math.random() < 0.45
          ? Math.min(LOCATIONS.length - 1, Math.random() < 0.6 ? save.selectedLocation : maxUnlocked + 1)
          : Math.floor(Math.random() * LOCATIONS.length);
        const feedLoc = LOCATIONS[pickLocIdx] || LOCATIONS[0];
        const locFish = FISH_SPECIES.filter((s) => s.locs.includes(feedLoc.id));
        const sp = (locFish.length ? locFish : FISH_SPECIES)[Math.floor(Math.random() * (locFish.length || FISH_SPECIES.length))];
        const wFrac = 0.62 + Math.random() * 0.36;
        const wKg = (sp.minW + (sp.maxW - sp.minW) * wFrac).toFixed(2);
        const isTr = wFrac >= 0.8;
        const tag = isTr ? 'Трофей! ' : '';
        pushLiveFeed(game, `🎣 ${angler}: ${tag}${sp.name} ${wKg} кг (${feedLoc.name})`, false);
      }
    }
  }
  if (game.npcBubbleTimer > 0) game.npcBubbleTimer -= dt;

  for (let ci = game.chumSpots.length - 1; ci >= 0; ci--) {
    game.chumSpots[ci].timer -= dt;
    if (game.chumSpots[ci].timer <= 0) game.chumSpots.splice(ci, 1);
  }

  // Полёт шаров прикормки по дуге
  if (Array.isArray(game.chumBalls) && game.chumBalls.length) {
    for (let bi = game.chumBalls.length - 1; bi >= 0; bi--) {
      const b = game.chumBalls[bi];
      b.t += dt / Math.max(0.2, b.dur);
      if (b.t >= 1) {
        game.chumBalls.splice(bi, 1);
        game.chumSpots.push({
          x: b.targetX / Math.max(1, game.W),
          y: b.targetY / Math.max(1, game.H),
          timer: b.duration || 60,
          maxTimer: b.duration || 60,
          chumId: b.chumId || 'chum_classic',
          color: b.color || [163, 230, 53],
        });
        game.sound.playSplash();
        addSplash(game, b.targetX, b.targetY, 10, '#fef08a');
        addRipple(game, b.targetX, b.targetY, 12);
        addFloatingText(game, `🎯 ${b.name}!`, b.targetX, b.targetY - 22, '#a3e635');
        showToast(game, `Прикормка «${b.name}» в воде (${b.duration} с)`);
        // Притягиваем стайку рыб ближе к прикормленному пятну!
        if (game.school && game.W > 0 && game.H > 0) {
          const sxPx = game.school.x * game.W;
          const syPx = game.school.y * game.H;
          const d = Math.hypot(b.targetX - sxPx, b.targetY - syPx);
          if (d < 240) {
            const pull = clampToWater(game, sxPx + (b.targetX - sxPx) * 0.72, syPx + (b.targetY - syPx) * 0.72, 32, 22, 60);
            game.school.targetX = pull.x / game.W;
            game.school.targetY = pull.y / game.H;
            game.school.timer = Math.max(game.school.timer || 10, 18);
          }
        }
      }
    }
  }

  if (game.chaseSwirl) {
    game.chaseSwirl.timer -= dt;
    if (game.chaseSwirl.timer <= 0) game.chaseSwirl = null;
  }

  // Таймеры эхолота
  if ((game.sonarScanTimer || 0) > 0) {
    game.sonarScanTimer = Math.max(0, game.sonarScanTimer - dt);
    game.sonarWave = (game.sonarWave || 0) + dt;
    if (game.sonarScanTimer <= 0) {
      game.sonarSpots = [];
      updateHud(game);
    } else if (Math.floor(game.sonarScanTimer + dt) !== Math.floor(game.sonarScanTimer)) {
      updateHud(game);
    }
  }
  if ((game.sonarCooldown || 0) > 0) {
    const prevCd = Math.ceil(game.sonarCooldown);
    game.sonarCooldown = Math.max(0, game.sonarCooldown - dt);
    if (Math.ceil(game.sonarCooldown) !== prevCd) updateHud(game);
  }

  // Редкое событие «Замечен гигант!» (легендарный монстр локации на 3 минуты)
  if (!isWinter) {
    if (game.bossEvent) {
      if (game.bossEvent.locId !== loc.id) {
        game.bossEvent = null;
      } else {
        game.bossEvent.timer -= dt;
        if (Math.random() < dt * 2.2) {
          addRipple(game, game.bossEvent.x * game.W, game.bossEvent.y * game.H, 9);
        }
        if (game.bossEvent.timer <= 0) {
          game.bossEvent = null;
          showToast(game, 'Монстр ушёл на глубину...');
        }
      }
    } else if (LOCATION_BOSSES[loc.id]) {
      game.nextBossIn = (game.nextBossIn ?? 145) - dt;
      if (game.nextBossIn <= 0) {
        game.nextBossIn = 240 + Math.random() * 140;
        const rawX = (0.26 + Math.random() * 0.48) * game.W;
        const rawY = (0.50 + Math.random() * 0.18) * game.H;
        const cl = clampToWater(game, rawX, rawY, 44, 24, 68);
        const boss = LOCATION_BOSSES[loc.id];
        game.bossEvent = { x: cl.x / Math.max(1, game.W), y: cl.y / Math.max(1, game.H), timer: 180, locId: loc.id, boss };
        addSplash(game, cl.x, cl.y, 14, '#fde68a');
        addRipple(game, cl.x, cl.y, 16);
        showToast(game, `🐉 ЗАМЕЧЕН МОНСТР: «${boss.bossName}»! Кидайте в красный бурун (3 мин)!`);
      }
    }
  }

  // Региональные водные обитатели (лебедь, бобёр, байкальская нерпа, кайман)
  const waterWildlifeByLoc = {
    bay: ['swan'],
    river: ['beaver'],
    lake: ['swan'],
    karelia: ['swan', 'beaver'],
    baikal: ['nerpa'],
    amazon: ['caiman'],
    volga: ['swan'],
    fjord: ['nerpa'],
  };
  if (game.guest) {
    if (isWinter || game.guest.locId !== loc.id) {
      game.guest = null;
    } else {
      game.guest.x += game.guest.vx * dt;
      game.guest.life -= dt;
      if (game.guest.life <= 0 || game.guest.x < -0.22 || game.guest.x > 1.22) game.guest = null;
    }
  } else if (!isWinter && waterWildlifeByLoc[loc.id]) {
    game.nextGuestIn -= dt;
    if (game.nextGuestIn <= 0) {
      game.nextGuestIn = 22 + Math.random() * 18;
      const pool = waterWildlifeByLoc[loc.id];
      const gt = pool[Math.floor(Math.random() * pool.length)];
      const fromLeft = Math.random() < 0.5;
      const speed = gt === 'caiman' ? 0.018 : (gt === 'swan' ? 0.025 : (gt === 'nerpa' ? 0.028 : 0.032));
      game.guest = {
        type: gt,
        locId: loc.id,
        x: fromLeft ? -0.14 : 1.14,
        y: 0.45 + Math.random() * 0.13,
        vx: fromLeft ? speed : -speed,
        life: 60,
      };
    }
  }

  // Интерактивный бой хищника: выпрыгивающая рыба создаёт круги, заброс туда даёт шанс быстрой атаки!
  const jumpPredatorByLoc = {
    bay: ['pike', 'perch'],
    river: ['asp', 'pike'],
    lake: ['pike', 'zander'],
    mountain: ['trout', 'grayling'],
    nightpond: ['zander', 'catfish'],
    karelia: ['salmon', 'trout'],
    baikal: ['taimen', 'omul'],
    amazon: ['peacock_bass', 'arapaima'],
    volga: ['asp', 'pike'],
    fjord: ['mackerel', 'salmon'],
  };
  if (game.jumpFish) {
    game.jumpFish.t += dt;
    if (game.jumpFish.t >= game.jumpFish.dur) {
      const lx = game.jumpFish.endX * game.W;
      const ly = game.jumpFish.baseY * game.H;
      addSplash(game, lx, ly, 10, '#e0f2fe');
      addRipple(game, lx, ly, 11);
      game.chaseSwirl = {
        x: game.jumpFish.endX,
        y: game.jumpFish.baseY,
        timer: 8.5,
        predatorId: game.jumpFish.fishId,
      };
      if (game.state === 'idle' && ui.hintPill) {
        ui.hintPill.textContent = '🌊 Бой хищника! Кидайте спиннинг или живца в круги!';
      }
      game.jumpFish = null;
    }
  } else if (!isWinter && jumpPredatorByLoc[loc.id]) {
    game.nextJumpIn -= dt;
    if (game.nextJumpIn <= 0) {
      game.nextJumpIn = 20 + Math.random() * 18;
      const rawStartX = (0.22 + Math.random() * 0.56) * game.W;
      const rawBaseY = (0.48 + Math.random() * 0.20) * game.H;
      const clampedStart = clampToWater(game, rawStartX, rawBaseY, 44, 24, 66);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const clampedEnd = clampToWater(game, clampedStart.x + dir * (40 + Math.random() * 24), clampedStart.y, 34, 22, 62);
      const startX = clampedStart.x / Math.max(1, game.W);
      const endX = clampedEnd.x / Math.max(1, game.W);
      const baseY = clampedStart.y / Math.max(1, game.H);
      const pool = jumpPredatorByLoc[loc.id];
      const fishId = pool[Math.floor(Math.random() * pool.length)];
      game.jumpFish = { fishId, startX, endX, baseY, dir: endX >= startX ? 1 : -1, t: 0, dur: 0.72 };
      addSplash(game, clampedStart.x, clampedStart.y, 6, '#e0f2fe');
      addRipple(game, clampedStart.x, clampedStart.y, 6);
    }
  }

  // Живое порхание стрекоз с зависанием и рывками (днём без дождя)
  if (!isWinter && !isNight && game.rainIntensity < 0.15) {
    for (const dr of game.dragonflies) {
      const dx = dr.tx - dr.x;
      const dy = dr.ty - dr.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.012) {
        const step = Math.min(dist, dt * 0.24);
        dr.x += (dx / dist) * step;
        dr.y += (dy / dist) * step;
        dr.dir = dx >= 0 ? 1 : -1;
      } else {
        dr.hoverTimer -= dt;
        if (dr.hoverTimer <= 0) {
          dr.hoverTimer = 1.4 + Math.random() * 2.0;
          dr.tx = 0.16 + Math.random() * 0.68;
          dr.ty = 0.46 + Math.random() * 0.24;
        }
      }
    }
  }

  if (game.zhorTimer > 0) {
    const prevSec = Math.ceil(game.zhorTimer);
    game.zhorTimer -= dt;
    if (game.zhorTimer <= 0) {
      game.zhorTimer = 0;
      updateHud(game);
    } else if (Math.ceil(game.zhorTimer) !== prevSec && ui.zhorPill) {
      const s = Math.ceil(game.zhorTimer);
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      ui.zhorPill.textContent = `🔥 ЖОР ×2 · ${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
  } else {
    game.nextZhorIn -= dt;
    if (game.nextZhorIn <= 0) {
      game.nextZhorIn = 95;
      game.zhorTimer = 30;
      showToast(game, '🔥 Начался ЖОР! Клёв x2');
      updateHud(game);
    }
  }

  // Обновление второй удочки на стойке (Род-под)
  if (game.rodPod) {
    if (isWinter) {
      game.rodPod = null;
      updateHud(game);
    } else if (game.rodPod.state === 'waiting') {
      game.rodPod.waitTimer -= dt * (game.zhorTimer > 0 ? 1.6 : 1.0);
      if (game.rodPod.waitTimer <= 0) {
        game.rodPod.state = 'bite';
        game.rodPod.biteTimer = 8.0;
        game.rodPod.fish = rollBiteFish(game);
        game.sound.playBite();
        tapticImpact('light', save.hapticsOn);
        addRipple(game, game.rodPod.x * game.W, game.rodPod.y * game.H, 9);
        updateHud(game);
        showToast(game, '🔔 Звенит колокольчик на 2-й донке!');
      }
    } else if (game.rodPod.state === 'bite') {
      game.rodPod.biteTimer -= dt;
      if (Math.random() < dt * 3) {
        addRipple(game, game.rodPod.x * game.W, game.rodPod.y * game.H, 5);
      }
      if (game.rodPod.biteTimer <= 0) {
        game.rodPod.state = 'waiting';
        game.rodPod.fish = null;
        game.rodPod.waitTimer = 10 + Math.random() * 10;
        updateHud(game);
      }
    }
  }

  // Плавное переплывание стайки рыб строго в границах воды (clampToWater)
  const sc = game.school;
  if (sc && game.W > 0 && game.H > 0) {
    if (typeof sc.targetX !== 'number') {
      sc.targetX = sc.x;
      sc.targetY = sc.y;
      sc.vx = 0;
      sc.vy = 0;
      sc.moving = 0;
    }

    // Всегда держим текущую позицию и цель внутри трапеции воды с отступом от берегов
    const safeCur = clampToWater(game, sc.x * game.W, sc.y * game.H, 30, 22, 60);
    sc.x = safeCur.x / game.W;
    sc.y = safeCur.y / game.H;
    const safeTgt = clampToWater(game, sc.targetX * game.W, sc.targetY * game.H, 34, 24, 66);
    sc.targetX = safeTgt.x / game.W;
    sc.targetY = safeTgt.y / game.H;

    const dxPx = (sc.targetX - sc.x) * game.W;
    const dyPx = (sc.targetY - sc.y) * game.H;
    const distPx = Math.hypot(dxPx, dyPx);

    if (distPx > 3.5) {
      // Спокойное естественное переплывание к новой точке (с плавным замедлением на подходе)
      const cruiseSpeed = Math.min(30, Math.max(12, distPx * 0.65));
      const nx = dxPx / distPx;
      const ny = dyPx / distPx;
      // Лёгкое живое виляние траектории, чтобы стайка не плыла как по линейке
      const weave = Math.sin(game.elapsed * 1.45) * 4.5 * Math.min(1, distPx / 45);
      const vxPx = nx * cruiseSpeed - ny * weave;
      const vyPx = ny * cruiseSpeed + nx * weave;
      const stepX = sc.x * game.W + vxPx * dt;
      const stepY = sc.y * game.H + vyPx * dt;
      const clampedStep = clampToWater(game, stepX, stepY, 30, 22, 60);
      sc.x = clampedStep.x / game.W;
      sc.y = clampedStep.y / game.H;
      sc.vx = vxPx;
      sc.vy = vyPx;
      sc.moving = Math.min(1, (sc.moving || 0) + dt * 2.4);
    } else {
      sc.moving = Math.max(0, (sc.moving || 0) - dt * 2.0);
      sc.timer -= dt;
      if (sc.timer <= 0) {
        sc.timer = 16 + Math.random() * 10;
        // Подбираем новую точку подальше от текущей, строго внутри воды
        let best = null;
        for (let attempt = 0; attempt < 6; attempt++) {
          const candX = (0.18 + Math.random() * 0.64) * game.W;
          const candY = (0.48 + Math.random() * 0.28) * game.H;
          const clamped = clampToWater(game, candX, candY, 34, 24, 66);
          const d = Math.hypot(clamped.x - sc.x * game.W, clamped.y - sc.y * game.H);
          if (!best || d > best.d) {
            best = { x: clamped.x / game.W, y: clamped.y / game.H, d };
          }
          if (d >= 75) break;
        }
        if (best) {
          sc.targetX = best.x;
          sc.targetY = best.y;
        }
      }
    }
  }

  // Перемещение трофейной точки эхолота
  if (game.hotspot) {
    game.hotspot.timer -= dt;
    if (game.hotspot.timer <= 0) {
      game.hotspot.timer = 38 + Math.random() * 18;
      game.hotspot.x = 0.22 + Math.random() * 0.56;
      game.hotspot.y = 0.44 + Math.random() * 0.28;
      game.hotspot.depth = Number((2.4 + (0.78 - game.hotspot.y) * 14).toFixed(1));
    }
  }

  // Обновление активной дуэли 1 на 1 (90 сек)
  if (game.duel) {
    const d = game.duel;
    d.timeLeft -= dt;
    d.nextBotCatchIn -= dt;
    if (d.nextBotCatchIn <= 0) {
      d.nextBotCatchIn = 11 + Math.random() * 11;
      const locMult = (LOCATIONS[save.selectedLocation]?.mult || 1.0);
      d.botKg += Number(((0.45 + Math.random() * 2.4) * Math.min(1.6, locMult)).toFixed(2));
    }
    if (d.timeLeft <= 0) {
      const bank = d.stake * 2;
      if (d.playerKg > d.botKg) {
        save.coins += bank;
        save.seasonPassXp = (save.seasonPassXp || 0) + 30;
        tapticNotification('success', save.hapticsOn);
        showToast(game, `⚔️ ПОБЕДА В ДУЭЛИ! (${d.playerKg.toFixed(2)} vs ${d.botKg.toFixed(2)} кг) +${bank} сер.!`);
        addFloatingText(game, `⚔️ ПОБЕДА! +${bank} СЕР.`, game.W * 0.5, game.H * 0.34, '#4ade80');
      } else if (Math.abs(d.playerKg - d.botKg) < 0.01) {
        save.coins += d.stake;
        showToast(game, `⚔️ Ничья в дуэли — ставка ${d.stake} сер. возвращена.`);
      } else {
        showToast(game, `⚔️ ${d.botName} победил (${d.botKg.toFixed(2)} vs ${d.playerKg.toFixed(2)} кг). Реванш?`);
      }
      game.duel = null;
      persistSave(save);
      updateHud(game);
      updateDuelBar(game);
    } else {
      updateDuelBar(game);
    }
  }

  // Обновление активного турнира и ботов
  if (game.tournament) {
    const t = game.tournament;
    t.timeLeft -= dt;
    for (const bot of t.bots) {
      bot.nextCatchIn -= dt;
      if (bot.nextCatchIn <= 0) {
        bot.nextCatchIn = 18 + Math.random() * 24;
        const w = Number((0.6 + Math.random() * 3.8).toFixed(2));
        if (t.mode.id === 'biggest_fish') {
          bot.score = Math.max(bot.score, w);
        } else {
          bot.score += w;
        }
      }
    }
    if (t.timeLeft <= 0) {
      const standings = getTournamentStandings(t);
      const rank = standings.findIndex((r) => r.isPlayer) + 1;
      const prizes = [250, 130, 70, 20];
      const reward = prizes[Math.min(prizes.length - 1, Math.max(0, rank - 1))];
      save.coins += reward;
      if (rank === 1) save.tournamentsWon = (save.tournamentsWon || 0) + 1;
      const tp = awardSeasonPassPoints(save, 'tourney', rank === 1);
      persistSave(save);
      game.tournament = null;
      updateTournamentPill(game);
      updateHud(game);
      showToast(game, `Турнир завершён! ${rank} место • +${reward} сер.${tp.note ? ` • ${tp.note}` : ''}`);
      addFloatingText(game, `${rank} МЕСТО! +${reward} сер.`, game.W * 0.5, game.H * 0.36, '#fbbf24');
    } else {
      updateTournamentPill(game);
    }
  }

  for (let i = game.ripples.length - 1; i >= 0; i--) {
    const rp = game.ripples[i];
    rp.r += dt * 28;
    rp.a -= dt * 0.45;
    if (rp.a <= 0 || rp.r >= rp.maxR) game.ripples.splice(i, 1);
  }

  for (let j = game.particles.length - 1; j >= 0; j--) {
    const pt = game.particles[j];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 220 * dt;
    pt.life -= dt;
    if (pt.life <= 0) game.particles.splice(j, 1);
  }

  if (game.rainIntensity > 0.02) {
    for (const rd of game.rainDrops) {
      rd.y += dt * (isWinter ? 0.22 + rd.s * 0.14 : 0.75 + rd.s * 0.45);
      rd.x -= dt * (isWinter ? 0.02 : 0.06 + game.windStrength * 0.08);
      if (rd.y > 1) {
        rd.y = -0.05;
        rd.x = Math.random();
      }
    }
  }

  if ((SEASONS[save.seasonIndex] || SEASONS[1]).id === 'autumn') {
    for (const lf of game.leaves) {
      lf.x += (lf.vx + game.windStrength * 0.03) * dt;
      lf.y += lf.vy * dt;
      lf.rot += dt * 1.4;
      if (lf.y > 1) {
        lf.y = -0.04;
        lf.x = Math.random();
      }
    }
  }

  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];

  if (game.state === 'scooping' && game.netScoop) {
    game.netScoop.t += dt;
    const scT = game.netScoop.t / Math.max(0.1, game.netScoop.duration);
    if (scT >= 0.44 && !game.netScoop._scoopedSplash) {
      game.netScoop._scoopedSplash = true;
      addSplash(game, game.netScoop.x, game.netScoop.y, 18, '#e0f2fe');
      addRipple(game, game.netScoop.x, game.netScoop.y, 14);
      addRipple(game, game.netScoop.x, game.netScoop.y, 7);
    }
    if (game.netScoop.t >= game.netScoop.duration) {
      game.netScoop = null;
      onCatchSuccess(game, true, openTrophyModal);
    }
    return;
  }

  if (game.state === 'charging') {
    game.chargePower += game.chargeDir * dt * 1.25;
    if (game.chargePower >= 1) {
      game.chargePower = 1;
      game.chargeDir = -1;
    }
    if (game.chargePower <= 0.12) {
      game.chargePower = 0.12;
      game.chargeDir = 1;
    }
  } else if (game.state === 'casting') {
    game.castAnim += dt * 2.1;
    const t = Math.min(1, game.castAnim);
    game.bobberX = game.castStartX + (game.castTargetX - game.castStartX) * t;
    game.bobberY = game.castStartY + (game.castTargetY - game.castStartY) * t - Math.sin(t * Math.PI) * 95;
    if (t >= 1) {
      game.state = 'waiting';
      const inSchool = Math.hypot(game.castTargetX - game.school.x * game.W, game.castTargetY - game.school.y * game.H) < 58;
      const nearChum = getChumNear(game, game.castTargetX, game.castTargetY);
      const inChum = Boolean(nearChum);
      const inChase = game.chaseSwirl && Math.hypot(game.castTargetX - game.chaseSwirl.x * game.W, game.castTargetY - game.chaseSwirl.y * game.H) < 58;
      const cornSpeed = save.selectedBait === 'corn' ? 1.35 : (save.selectedBait === 'sandwich' ? 1.22 : 1.0);
      const sonarSpeed = isNearSonarSpot(game, game.bobberX, game.bobberY) ? 1.35 : 1.0;
      const chumMult = nearChum ? (getChumModel(nearChum.chumId).biteMult || 1.4) : 1.0;
      const baitMatchMult = isBaitMatchingTackle(save.selectedBait, tackle.id, false) ? 1.0 : 0.55;
      const feederCalm = tackle.id === 'feeder' ? 1.15 : 1.0;

      const biteSkillMult = 1 + Math.min(20, save.skills?.bite || 0) * 0.02;
      const feederGearMult = tackle.id === 'feeder' ? (getFeederModel(save.selectedFeeder).biteBonus || 1.0) : 1.0;
      const slot = getTimeSlot(game);
      const timeMult = slot === 'dawn' || slot === 'sunset' ? 1.3 : (slot === 'night' ? 0.85 : 1.0);
      const weatherMult = game.rainIntensity >= 0.72
        ? 1.28
        : ((game.rainbowTimer || 0) > 0 ? 1.15 : ((game.rainIntensity > 0.2 || (game.fogIntensity || 0) > 0.25) ? 1.18 : 1.0));
      const lyingMult = game.bobberLying ? 0.48 : 1.0;
      const fatigueMult = getSpotFatigueMult(game, game.castTargetX, game.castTargetY, inChum);

      game.approachingFish = rollBiteFish(game);
      const apprSp = game.approachingFish && !game.approachingFish.isSpecial
        ? FISH_SPECIES.find((s) => s.id === game.approachingFish.id)
        : null;
      const apprBh = apprSp ? getFishBehavior(apprSp.id) : null;
      const favBaitMult = !apprSp || apprSp.baits.includes(save.selectedBait) ? 1.2 : 0.78;
      let depthMatchMult = 1.0;
      if (!isWinter && tackle.id === 'float' && game.spotDepthCm > 0 && apprBh && !game.bobberLying) {
        const dFrac = (save.floatDepthCm || 150) / Math.max(60, game.spotDepthCm);
        depthMatchMult = game.depthMismatchHint
          ? 0.55
          : (dFrac >= apprBh.depth[0] && dFrac <= apprBh.depth[1] ? 1.25 : 0.78);
      }

      const chaseMult = inChase ? (tackle.id === 'spinning' || save.selectedBait === 'livebait' ? 2.15 : 1.55) : 1.0;
      const catLuckMult = (save.catLuckUntil || 0) > Date.now() ? (1 + getCatFriendship(save).bonusPct / 100) : 1.0;
      const weekendMult = isWeekendEvent() ? 1.20 : 1.0;
      const rawWait =
        ((9.5 + Math.random() * 6.0) * feederCalm) /
        (tackle.biteBonus * feederGearMult * cornSpeed * sonarSpeed * weekendMult * baitMatchMult * favBaitMult * depthMatchMult * biteSkillMult * timeMult * weatherMult * lyingMult * fatigueMult * (inSchool ? 1.4 : 1) * (game.zhorTimer > 0 ? 1.65 : 1) * chumMult * chaseMult * catLuckMult);
      game.waitTimer = Math.max(3.8, Math.min(32, rawWait));
      game.nibbleTimer = 0;
      game.nibblePausesLeft = 0;
      game.didNibble = false;
      game.spinPauseWindow = 0;
      // Реалистичная постановка поплавка после заброса: глубокий нырок, всплеск и затухающее качание
      game.bobberSettleTimer = Math.max(0.95, Math.min(2.1, (save.floatDepthCm || 150) / 145));
      game.bobberAngle = Math.PI * 0.5;
      game.bobberAngleVel = -2.2;
      game.bobberDip = 6;
      game.bobberDipVel = 48; // Сочный нырок и выныривание при падении в воду
      game.bobberDriftX = 0;
      game.bobberDriftVel = 0;
      game.nibblePulseCd = 0;
      game.sound.playSplash();
      addRipple(game, game.bobberX, game.bobberY, 6);
      addSplash(game, game.bobberX, game.bobberY, 6);
      if (inChase) {
        addFloatingText(game, '🎯 В БОЙ ХИЩНИКА!', game.bobberX, game.bobberY - 22, '#fbbf24');
      } else if (inSchool) {
        addFloatingText(game, '🎯 ТОЧНО В СТАЙКУ!', game.bobberX, game.bobberY - 22, '#38bdf8');
      } else if (inChum) {
        addFloatingText(game, '🎯 В ПРИКОРМ!', game.bobberX, game.bobberY - 22, '#a3e635');
      }
      setActionUI(game);
      if (game.bobberLying && ui.hintPill) {
        ui.hintPill.textContent = 'Поплавок лежит — уменьшите глубину, иначе клёв редкий';
      } else if (game.depthMismatchHint && ui.hintPill) {
        const dFrac = (save.floatDepthCm || 150) / Math.max(60, game.spotDepthCm || 200);
        ui.hintPill.textContent = dFrac < 0.5
          ? 'На этой глубине тихо — опустите оснастку глубже'
          : 'На этой глубине тихо — поднимите оснастку выше';
      } else if (fatigueMult <= 0.6 && !inChum && ui.hintPill) {
        ui.hintPill.textContent = 'Точка выбита — киньте чуть в сторону или подбросьте прикормки';
      }
    }
  } else if (game.state === 'waiting') {
    // Активная проводка на спиннинге (летом/весной/осенью)
    if (!isWinter && tackle.id === 'spinning') {
      const rod = getRodBaseAndTip(game);
      if (game.isRetrieving) {
        // Ступенчатая проводка: переход из короткой паузы обратно в подмотку
        if (!game.wasRetrieving && game.spinPauseDur >= 0.25 && game.spinPauseDur <= 1.8 && game.spinPullDur >= 0.35) {
          game.spinStepCount = (game.spinStepCount || 0) + 1;
          if (game.spinStepCount >= 2) {
            game.spinStepBonusTimer = 3.8;
            if (game.spinStepCount === 2) {
              showToast(game, '✨ Удачная ступенька! Шанс атаки ×1.45');
            }
          }
        }
        game.wasRetrieving = true;
        game.spinPullDur = (game.spinPullDur || 0) + dt;
        game.spinPauseDur = 0;
        if (game.spinStepBonusTimer > 0) game.spinStepBonusTimer = Math.max(0, game.spinStepBonusTimer - dt);

        const isJerk = save.spinTempo === 'jerk';
        const isStep = save.spinTempo === 'step';
        const jerkPulse = isJerk
          ? (Math.sin(game.elapsed * 9) > -0.15 ? 1.45 : 0.2)
          : (isStep ? (Math.sin(game.elapsed * 3.8) > -0.1 ? 1.25 : 0.15) : 1.0);
        const retrieveSpeed = 3.1 * jerkPulse;
        game.fishDist = Math.max(0, game.fishDist - retrieveSpeed * dt);
        const prog = 1 - game.fishDist / Math.max(0.1, game.maxDist);
        const sway = isJerk ? Math.sin(game.elapsed * 16) * 5 : (isStep ? Math.sin(game.elapsed * 7) * 3 : Math.sin(game.elapsed * 6) * 2);
        const nearShoreY = Math.max(game.castTargetY + 24, getNearWaterY(game) - 28);
        const nearShoreX = game.W * 0.5 + (game.smoothTilt || 0) * 30;
        game.bobberX = game.castTargetX + (nearShoreX - game.castTargetX) * prog + sway;
        game.bobberY = game.castTargetY + (nearShoreY - game.castTargetY) * prog;
        game.rodBend = Math.min(0.35, game.rodBend + dt * 2.5);

        if (Math.random() < dt * 4.5) addRipple(game, game.bobberX, game.bobberY, 2.5);
        if (save.selectedBait === 'popper' && isJerk && Math.random() < dt * 3.8) {
          addSplash(game, game.bobberX, game.bobberY, 3, '#e0f2fe');
        }
        const idealTempo = LURE_IDEAL_TEMPO[save.selectedBait];
        const isIdealLurePlay = idealTempo && idealTempo === (save.spinTempo || 'steady');
        const modeLbl = isJerk ? 'Твичинг' : (isStep ? 'Ступенька' : 'Ровная');
        const idealTag = isIdealLurePlay ? ' • ✨ Идеальная игра!' : '';
        const stepTag = game.spinStepBonusTimer > 0 ? ' • Пауза ×1.45!' : '';
        ui.hintPill.textContent = `Проводка (${modeLbl}): ${game.fishDist.toFixed(1)} м${idealTag}${stepTag}`;

        const inSchool = Math.hypot(game.bobberX - game.school.x * game.W, game.bobberY - game.school.y * game.H) < 62;
        const inSonarSpin = isNearSonarSpot(game, game.bobberX, game.bobberY);
        const nearChum = getChumNear(game, game.bobberX, game.bobberY);
        const inChum = Boolean(nearChum);
        const inChase = game.chaseSwirl && Math.hypot(game.bobberX - game.chaseSwirl.x * game.W, game.bobberY - game.chaseSwirl.y * game.H) < 62;
        const baitMatchMult = isBaitMatchingTackle(save.selectedBait, 'spinning', false) ? 1.0 : 0.48;
        const idealPlayMult = isIdealLurePlay ? 1.25 : 1.0;
        const stepMult = game.spinStepBonusTimer > 0 ? 1.45 : (isStep ? 1.18 : 1.0);
        const spinChumMult = nearChum ? (getChumModel(nearChum.chumId).biteMult || 1.3) : 1.0;
        const catLuckMult = (save.catLuckUntil || 0) > Date.now() ? (1 + getCatFriendship(save).bonusPct / 100) : 1.0;
        if (isJerk) game.spinPauseWindow = 1.45;
        const strikeRate =
          0.24 *
          baitMatchMult *
          idealPlayMult *
          stepMult *
          catLuckMult *
          (isJerk ? 1.38 : 1.0) *
          (inSchool ? 1.45 : 1) *
          (inSonarSpin ? 1.35 : 1) *
          (game.zhorTimer > 0 ? 1.65 : 1) *
          spinChumMult *
          (inChase ? 1.7 : 1);

        if (Math.random() < strikeRate * dt) {
          triggerBite(game);
          return;
        }

        if (game.fishDist <= 0.4) {
          if (Math.random() < 0.35) {
            game.chaseSwirl = { x: game.bobberX / game.W, y: game.bobberY / game.H, timer: 14 };
            addRipple(game, game.bobberX, game.bobberY, 10);
            resetToIdle(game, 'Бурун у берега! Рыба шла вдогон — кидайте туда же!');
          } else {
            resetToIdle(game, 'Проводка завершена');
          }
          return;
        }
      } else {
        if (game.wasRetrieving) {
          game.wasRetrieving = false;
          game.spinPauseDur = 0;
        }
        game.spinPauseDur = (game.spinPauseDur || 0) + dt;
        if (game.spinStepBonusTimer > 0) game.spinStepBonusTimer = Math.max(0, game.spinStepBonusTimer - dt);
        game.rodBend = Math.max(0, game.rodBend - dt * 3);
        const baitMatchMult = isBaitMatchingTackle(save.selectedBait, 'spinning', false) ? 1.0 : 0.48;
        const stepMult = game.spinStepBonusTimer > 0 ? 1.45 : 1.0;
        // Твичинг-пауза или ступенька: на паузе шанс атаки хищника резко возрастает!
        if (game.spinPauseWindow > 0 || (game.spinStepBonusTimer > 0 && game.spinPauseDur <= 1.5)) {
          game.spinPauseWindow = Math.max(0, (game.spinPauseWindow || 0) - dt);
          ui.hintPill.textContent = game.spinStepBonusTimer > 0
            ? 'Пауза на ступеньке... хищник атакует!'
            : 'Пауза после рывка... возможен удар хищника!';
          if (Math.random() < 0.52 * baitMatchMult * stepMult * dt) {
            triggerBite(game);
            return;
          }
        } else if (Math.random() < 0.08 * baitMatchMult * dt) {
          triggerBite(game);
        }
      }
    } else if (!isWinter && tackle.id === 'float' && game.nibbleTimer > 0) {
      // 3-фазная поклёвка: фаза 2 — осторожная проба (тычки + возможная пауза у крупной/осторожной рыбы)
      game.nibbleTimer -= dt;
      if (Math.random() < dt * 3.5) addRipple(game, game.bobberX, game.bobberY, 3);
      ui.hintPill.textContent = 'Рыба пробует наживку... не спешите с подсечкой!';
      if (game.nibbleTimer <= 0) {
        const appr = game.approachingFish;
        const spObj = appr && !appr.isSpecial ? FISH_SPECIES.find((s) => s.id === appr.id) : null;
        const bh = appr && !appr.isSpecial ? getFishBehavior(appr.id) : null;
        const isFavBait = !spObj || spObj.baits.includes(save.selectedBait);

        // Осторожная рыба может сделать короткую паузу перед решающей поклёвкой
        if (game.nibblePausesLeft > 0) {
          game.nibblePausesLeft -= 1;
          game.waitTimer = 1.0 + Math.random() * 1.2;
          ui.hintPill.textContent = 'Затихла... ждите продолжения поклёвки!';
        } else if ((!isFavBait || game.bobberLying) && bh && Math.random() < (game.bobberLying ? 0.34 : Math.min(0.28, bh.shy * 0.42))) {
          // Шанс холостой пробы при нелюбимой наживке или лежачем поплавке
          game.didNibble = false;
          game.waitTimer = 5.0 + Math.random() * 4.5;
          game.approachingFish = rollBiteFish(game);
          ui.hintPill.textContent = 'Рыба попробовала и отошла — смените глубину или наживку';
        } else {
          triggerBite(game);
        }
      }
    } else {
      game.waitTimer -= dt;
      if (Math.random() < dt * 0.6) addRipple(game, game.bobberX, game.bobberY, 3);
      if (game.waitTimer <= 0) {
        if (!isWinter && tackle.id === 'float' && !game.didNibble) {
          game.didNibble = true;
          const appr = game.approachingFish;
          const bh = appr && !appr.isSpecial ? getFishBehavior(appr.id) : null;
          game.nibblePausesLeft = bh && bh.shy >= 0.4 && Math.random() < 0.6 ? 1 : 0;
          game.nibbleTimer = 1.6 + Math.random() * 1.4;
          addRipple(game, game.bobberX, game.bobberY, 4);
        } else {
          triggerBite(game);
        }
      }
    }
  } else if (game.state === 'bite') {
    game.biteTimer -= dt;
    if (Math.random() < dt * 3.5) addRipple(game, game.bobberX, game.bobberY, 4);
    if (!isWinter && tackle.id === 'feeder') {
      // Живое подёргивание квивертипа и повторный звон колокольчика на донке
      game.feederBellTimer = (game.feederBellTimer || 0) - dt;
      if (game.feederBellTimer <= 0) {
        game.feederBellTimer = 0.9;
        game.sound.playFeederBell();
        game.rodBendVel = (game.rodBendVel || 0) + 2.2;
      }
    }
    if (game.biteTimer <= 0) {
      game.catchStreak = 0;
      resetToIdle(game, 'Рыба сорвалась — подсекайте быстрее!');
    }
  } else if (game.state === 'fighting' && game.currentFish) {
    const drag = DRAG_LEVELS[save.dragIndex] || DRAG_LEVELS[1];
    const rodModel = getRodModel(save.selectedRod);
    const reelModel = getReelModel(save.selectedReel);
    const lineModel = getLineModel(save.selectedLine);

    if (game.dartActive) {
      game.dartCueTime -= dt;
      if (game.dartCueTime <= 0) {
        game.dartActive = false;
        game.dartParried = false;
        game.dartTimer = 2.4 + Math.random() * 2.2;
      }
    } else {
      game.dartTimer -= dt;
      if (game.dartTimer <= 0) {
        game.dartActive = true;
        game.dartParried = false;
        game.dartCueTime = 1.85;
        game.dartDir = Math.random() < 0.5 ? -1 : 1;
        addSplash(game, game.bobberX, game.bobberY, 7);
      }
    }

    const counterDir = -game.dartDir;
    const isCountering = game.dartActive && game.playerTilt === counterDir;
    const fightStyle = getFishFightStyle(game.currentFish.id);

    // Выносливость рыбы и выкачивание удилищем (Pump & Reel)
    if (typeof game.fishStamina !== 'number') game.fishStamina = 100;
    if ((game.pumpCd || 0) > 0) game.pumpCd = Math.max(0, game.pumpCd - dt);
    if ((game.pumpWindow || 0) > 0) game.pumpWindow = Math.max(0, game.pumpWindow - dt);

    const stamDrainRate = fightStyle === 'sprinter' ? 14 : (fightStyle === 'heavy' ? 6.5 : 9.5);
    if (game.isReeling || isCountering) {
      game.fishStamina = Math.max(0, game.fishStamina - stamDrainRate * (isCountering ? 1.45 : 1.0) * dt);
    }

    // Выкачивание: новый наклон удилища вбок срывает тяжеловоза со дна или даёт рывок к берегу!
    if (game.playerTilt !== 0 && game.playerTilt !== game.lastTiltDir) {
      if ((game.fishDugInTimer || 0) > 0) {
        game.fishDugInTimer = 0;
        game.fishStamina = Math.max(0, game.fishStamina - 16);
        game.fishDist = Math.max(0.8, game.fishDist - 1.4);
        game.pumpWindow = 0.9;
        game.pumpCd = 2.4;
        addFloatingText(game, '💪 ОТОРВАЛИ ОТ ДНА!', game.bobberX, game.bobberY - 26, '#34d399');
      } else if ((game.pumpCd || 0) <= 0 && (game.currentFish.weight >= 2.0 || game.currentFish.isBoss)) {
        game.pumpCd = 2.6;
        game.pumpWindow = 0.85;
        game.fishDist = Math.max(0.8, game.fishDist - 1.25);
        game.fishStamina = Math.max(0, game.fishStamina - 12);
        game.rodBendVel = (game.rodBendVel || 0) + 3.2;
        addFloatingText(game, '🎣 ВЫКАЧИВАНИЕ!', game.bobberX, game.bobberY - 22, '#7dd3fc');
      }
    }
    game.lastTiltDir = game.playerTilt;

    // Архетип «Спринтер»: свечка из воды у хищников (щука, форель, лосось, таймень, арапайма)
    if (fightStyle === 'sprinter' && !game.currentFish.isBoss && game.currentFish.weight >= 1.4) {
      if ((game.fishLeapTimer || 0) > 0) {
        game.fishLeapTimer = Math.max(0, game.fishLeapTimer - dt);
        if (Math.random() < dt * 8) addSplash(game, game.bobberX, game.bobberY, 3, '#e0f2fe');
      } else if (game.fishStamina > 25) {
        game.fishLeapCd = (game.fishLeapCd ?? 3.5) - dt;
        if (game.fishLeapCd <= 0) {
          game.fishLeapCd = 4.2 + Math.random() * 2.8;
          game.fishLeapTimer = 0.85;
          game.fishLeapDur = 0.85;
          addSplash(game, game.bobberX, game.bobberY, 12, '#e0f2fe');
          addRipple(game, game.bobberX, game.bobberY, 10);
          addFloatingText(game, '💨 СВЕЧКА!', game.bobberX, game.bobberY - 30, '#fde047');
        }
      }
    }

    // Архетип «Тяжеловоз»: залегание на дно (сом, белуга, палтус, треска)
    if (fightStyle === 'heavy' && game.currentFish.weight >= 3.5) {
      if ((game.fishDugInTimer || 0) > 0) {
        game.fishDugInTimer = Math.max(0, game.fishDugInTimer - dt);
      } else if (game.fishStamina > 30) {
        game.fishDugInCd = (game.fishDugInCd ?? 4.8) - dt;
        if (game.fishDugInCd <= 0) {
          game.fishDugInCd = 5.5 + Math.random() * 3.0;
          game.fishDugInTimer = 2.4;
          addFloatingText(game, '⚓ ЗАЛЁГ НА ДНО! (← / →)', game.bobberX, game.bobberY - 26, '#fbbf24');
        }
      }
    }

    // Архетип «Кружила»: карп/сазан/амур ходят широкой дугой вдоль берега
    if (fightStyle === 'circler') {
      game.bobberX = Math.max(game.W * 0.14, Math.min(game.W * 0.86, game.bobberX + Math.sin(game.elapsed * 1.9) * 34 * dt));
    }

    // Фаза «Свечка!» у легендарного босса: прыжок из воды — нужно отпустить подмотку на секунду!
    if (game.currentFish.isBoss) {
      if ((game.bossCandleTimer || 0) > 0) {
        game.bossCandleTimer -= dt;
        if (game.isReeling) {
          game.tension += dt * 30;
        } else {
          game.tension = Math.max(8, game.tension - dt * 18);
          game.fishDist = Math.max(0.8, game.fishDist - dt * 1.1);
        }
        if (ui.hintPill) ui.hintPill.textContent = '⚡ СВЕЧКА! Отпустите «ТЯНУТЬ» на секунду!';
      } else {
        game.bossCandleCd = (game.bossCandleCd || 4.5) - dt;
        if (game.bossCandleCd <= 0) {
          game.bossCandleCd = 4.8 + Math.random() * 2.5;
          game.bossCandleTimer = 1.35;
          addSplash(game, game.bobberX, game.bobberY, 16, '#fef08a');
          triggerShake(game, 6, 0.25);
          addFloatingText(game, '⚡ СВЕЧКА! ОТПУСТИТЕ!', game.bobberX, game.bobberY - 28, '#f87171');
        }
      }
    }

    if (ui.btnTiltLeft) {
      ui.btnTiltLeft.classList.toggle('counter-pulse', game.dartActive && counterDir < 0);
      ui.btnTiltLeft.classList.toggle('active', game.playerTilt < 0);
    }
    if (ui.btnTiltRight) {
      ui.btnTiltRight.classList.toggle('counter-pulse', game.dartActive && counterDir > 0);
      ui.btnTiltRight.classList.toggle('active', game.playerTilt > 0);
    }

    if (isCountering && !game.dartParried) {
      game.dartParried = true;
      addFloatingText(game, 'ПАРИРОВАНО!', game.bobberX, game.bobberY - 24, '#34d399');
    }

    const dartBoost = game.dartActive ? (isCountering ? 0.62 : 1.38) : 1.0;
    const staminaFactor = game.fishStamina > 30 ? 1.0 : (0.62 + (game.fishStamina / 30) * 0.38);
    const stylePullMult = fightStyle === 'sprinter'
      ? (game.fishStamina > 35 ? 1.16 : 0.78)
      : (fightStyle === 'heavy' ? ((game.fishDugInTimer || 0) > 0 ? 1.32 : 1.05) : 1.0);
    const pumpRelief = (game.pumpWindow || 0) > 0 ? 0.55 : 1.0;
    const fishPull = game.currentFish.str * dartBoost * staminaFactor * stylePullMult * (0.7 + 0.5 * Math.sin(game.elapsed * (fightStyle === 'light' ? 5.2 : 3.2)));
    const durMult = save.durability >= 50 ? 1.0 : (save.durability > 0 ? 0.90 + (save.durability / 50) * 0.10 : 0.84);
    const leaderModel = getLeaderModel(save.selectedLeader);
    const hookModel = getHookModel(save.selectedHook);
    const gearMult = rodModel.power * reelModel.speed;
    const lineResist = lineModel.resist * (tackle.id === 'spinning' ? (leaderModel.resistBonus || 1.0) : 1.0) / Math.max(1, (hookModel.hookBonus || 1.0) * 0.96);

    if (isCountering) {
      game.tension -= 34 * dt;
    }

    if (game.isReeling) {
      const parrySpeed = isCountering ? 1.35 : 1.0;
      const dugSlow = (game.fishDugInTimer || 0) > 0 ? 0.25 : 1.0;
      const powerSkillMult = 1 + Math.min(20, save.skills?.power || 0) * 0.02;
      const reelSpeed = 3.1 * drag.pullMult * tackle.speedMult * gearMult * durMult * parrySpeed * dugSlow * powerSkillMult;
      game.fishDist = Math.max(0, game.fishDist - reelSpeed * dt);
      game.tension += 28 * drag.tensionRate * lineResist * fishPull * pumpRelief * dt;
      game.rodBend = Math.min(1, game.rodBend + dt * 5);
      if ((game.fishDugInTimer || 0) > 0) {
        ui.hintPill.textContent = '⚓ ЗАЛЁГ НА ДНО! Качните ← или →!';
        ui.hintPill.style.color = '#fbbf24';
        ui.hintPill.classList.add('blink-slip');
      } else if (game.dartActive && !isCountering) {
        ui.hintPill.textContent = counterDir < 0 ? '◀ УВЕДИТЕ ВЛЕВО!' : 'УВЕДИТЕ ВПРАВО! ▶';
        ui.hintPill.style.color = '#fbbf24';
        ui.hintPill.classList.add('blink-slip');
      } else if (isCountering) {
        ui.hintPill.textContent = '● Отлично! Рывок погашен';
        ui.hintPill.style.color = '#34d399';
        ui.hintPill.classList.remove('blink-slip');
      } else if (game.tension >= drag.slipAt) {
        game.sound.playDragClick(game.tension);
        game.fishDist = Math.min(game.maxDist, game.fishDist + fishPull * 0.9 * dt);
        ui.hintPill.textContent = '● ТРЕЩОТКА / ФРИКЦИОН ТРАВИТ';
        ui.hintPill.style.color = '#fbbf24';
        ui.hintPill.classList.add('blink-slip');
      } else {
        ui.hintPill.textContent = (game.pumpWindow || 0) > 0
          ? '● Выкачивание! Мотайте быстрее!'
          : (game.fishStamina <= 25 ? '● Рыба устала — дотягивайте!' : '● Тяните!');
        ui.hintPill.style.color = '#34d399';
        ui.hintPill.classList.remove('blink-slip');
      }
    } else {
      game.tension -= 42 * dt;
      game.rodBend = Math.max(0.2, game.rodBend - dt * 3);
      game.fishDist = Math.min(game.maxDist, game.fishDist + fishPull * 1.15 * dt);
      if (game.dartActive && !isCountering) {
        ui.hintPill.textContent = counterDir < 0 ? '◀ УВЕДИТЕ ВЛЕВО!' : 'УВЕДИТЕ ВПРАВО! ▶';
        ui.hintPill.style.color = '#fbbf24';
        ui.hintPill.classList.add('blink-slip');
      } else {
        ui.hintPill.textContent = '● Ослабьте, рыба тянет';
        ui.hintPill.style.color = '#7dd3fc';
        ui.hintPill.classList.remove('blink-slip');
      }
    }

    game.tension = Math.max(0, Math.min(100, game.tension));
    if (game.tension >= 82 && game.tension < 100) {
      game.fightRedZoneTouched = true;
      const nowMs = performance.now();
      if (!game._redTapticAt || nowMs - game._redTapticAt > 480) {
        game._redTapticAt = nowMs;
        tapticImpact('heavy', save.hapticsOn);
      }
    }
    if (game.tension >= 100) {
      game.catchStreak = 0;
      game.sound.playSnap();
      tapticNotification('error', save.hapticsOn);
      triggerShake(game, 8, 0.3);
      addFloatingText(game, 'ОБРЫВ!', game.bobberX, game.bobberY - 20, '#ef4444');
      save.durability = Math.max(0, save.durability - 8);
      let snapMsg = 'Обрыв! Гасите рывки (←/→) или усильте леску.';
      if (isReusableLure(save.selectedBait)) {
        const lostId = save.selectedBait;
        const lostName = BAITS[lostId]?.name || 'Приманка';
        const left = Math.max(0, (save.baitCounts[lostId] || 0) - 1);
        save.baitCounts[lostId] = left;
        snapMsg = `Обрыв! Приманка «${lostName}» утеряна!`;
        if (left <= 0) {
          const nextBait = findAnyAvailableBait(save);
          if (nextBait) save.selectedBait = nextBait;
        }
      }
      persistSave(save);
      updateHud(game);
      resetToIdle(game, snapMsg);
      return;
    }

    const rod = getRodBaseAndTip(game);
    const progress = 1 - game.fishDist / Math.max(0.1, game.maxDist);
    const dartOffset = game.dartActive ? game.dartDir * 24 * (1 - progress * 0.5) : 0;
    if (isWinter && game.iceHole) {
      game.bobberX = game.iceHole.x * game.W + Math.sin(game.elapsed * 12) * 5 * (1 - progress);
      game.bobberY = game.iceHole.y * game.H - progress * 14;
    } else {
      const nearShoreY = Math.max(game.castTargetY + 30, getNearWaterY(game) - 26);
      const nearShoreX = game.W * 0.5 + (game.smoothTilt || 0) * 38;
      game.bobberX = game.castTargetX + (nearShoreX - game.castTargetX) * progress + Math.sin(game.elapsed * 9) * 8 * (1 - progress) + dartOffset;
      game.bobberY = game.castTargetY + (nearShoreY - game.castTargetY) * progress;
    }

    const ARC_LEN = 217.82;
    if (ui.tensionArcFill) {
      ui.tensionArcFill.style.strokeDashoffset = (ARC_LEN * (1 - game.tension / 100)).toFixed(2);
    }
    if (ui.tensionArcSvg) {
      ui.tensionArcSvg.classList.toggle('danger-glow', game.tension >= 75);
    }
    // Две шкалы нагрузки: «Удочка» и «Леска»
    const rodFillEl = document.getElementById('load-rod-fill');
    const lineFillEl = document.getElementById('load-line-fill');
    if (rodFillEl && lineFillEl && game.currentFish) {
      const rodMax = Math.max(2, rodModel.maxKg || 4);
      const lineMax = Math.max(2, lineModel.maxKg || 4);
      const wFactor = Math.max(0.45, Math.min(1.45, game.currentFish.weight / Math.min(rodMax, lineMax)));
      const rodStress = Math.max(4, Math.min(100, game.tension * (0.78 + (lineMax / (rodMax + lineMax)) * 0.42) * Math.min(1.18, 0.85 + wFactor * 0.25)));
      const lineStress = Math.max(4, Math.min(100, game.tension * (0.78 + (rodMax / (rodMax + lineMax)) * 0.42) * (lineModel.resist || 1.0) * 1.08));
      rodFillEl.style.width = `${Math.round(rodStress)}%`;
      rodFillEl.className = `load-bar-fill${rodStress >= 80 ? ' hot' : (rodStress >= 55 ? ' mid' : '')}`;
      lineFillEl.style.width = `${Math.round(lineStress)}%`;
      lineFillEl.className = `load-bar-fill${lineStress >= 80 ? ' hot' : (lineStress >= 55 ? ' mid' : '')}`;
    }
    if (ui.actionDist) {
      ui.actionDist.textContent = `${game.fishDist.toFixed(1)} м`;
    }
    if (game.fishDist <= 3.0 && Math.random() < dt * 5.5) {
      addSplash(game, game.bobberX, game.bobberY, 4, '#e0f2fe');
      addRipple(game, game.bobberX, game.bobberY, 5);
    }
    ui.btnNet.classList.toggle('hidden', !(game.maxDist > 0 && game.fishDist / game.maxDist <= 0.22));

    if (game.fishDist <= 0.15) {
      onCatchSuccess(game, false, openTrophyModal);
    }
  } else {
    game.playerTilt = 0;
    game.rodBend = Math.max(0, game.rodBend - dt * 4);
  }

  game.smoothTilt += (game.playerTilt - game.smoothTilt) * Math.min(1, dt * 10);

  // ===== ПРУЖИННАЯ ФИЗИКА БЛАНКА УДИЛИЩА (Spring-Damper) =====
  const safeDt = Math.min(0.05, dt);
  let targetBend = 0;
  if (game.state === 'charging') {
    targetBend = -0.26 * (game.chargePower || 0);
  } else if (game.state === 'casting') {
    targetBend = game.castAnim < 0.3 ? 0.32 : 0;
  } else if (game.state === 'waiting' && game.isRetrieving) {
    targetBend = 0.26;
  } else if (game.state === 'bite' && tackle.id === 'feeder') {
    targetBend = 0.2 + Math.sin(game.elapsed * 32) * 0.08;
  } else if (game.state === 'fighting') {
    targetBend = Math.min(1.15, (game.tension / 100) * (game.isReeling ? 1.05 : 0.62) + (game.dartActive ? 0.2 : 0));
  }
  const bendAcc = (targetBend - (game.rodBend || 0)) * 96 - (game.rodBendVel || 0) * 11.5;
  game.rodBendVel = (game.rodBendVel || 0) + bendAcc * safeDt;
  game.rodBend = Math.max(-0.35, Math.min(1.35, (game.rodBend || 0) + game.rodBendVel * safeDt));

  // ===== ПРУЖИННАЯ ПЛАВУЧЕСТЬ, ПОСТАНОВКА И УВОД ПОПЛАВКА =====
  if (game.state === 'waiting' || game.state === 'bite') {
    if ((game.bobberSettleTimer || 0) > 0) {
      game.bobberSettleTimer = Math.max(0, game.bobberSettleTimer - safeDt);
    }
    const settling = (game.bobberSettleTimer || 0) > 0.35;
    const isLiftBite = game.state === 'bite' && game.biteStyle === 'lift';
    const isPlungeBite = game.state === 'bite' && game.biteStyle === 'plunge';
    const isPullBite = game.state === 'bite' && game.biteStyle === 'pull';

    // 1) Угол наклона поплавка (лежит -> плавно встаёт вертикально -> ложится на подъёме / наклоняется при уводе)
    let targetAngle = 0;
    if (settling || game.bobberLying || isLiftBite) {
      targetAngle = Math.PI * 0.5;
    } else if (isPullBite) {
      targetAngle = 0.42 * (game.bobberDriftVel >= 0 ? 1 : -1);
    } else if (game.state === 'bite') {
      targetAngle = Math.sin(game.elapsed * 18) * 0.16;
    } else {
      targetAngle = Math.sin(game.elapsed * 2.1) * 0.035;
    }
    const angAcc = (targetAngle - (game.bobberAngle || 0)) * 42 - (game.bobberAngleVel || 0) * 7.8;
    game.bobberAngleVel = (game.bobberAngleVel || 0) + angAcc * safeDt;
    game.bobberAngle = (game.bobberAngle || 0) + game.bobberAngleVel * safeDt;

    // 2) Вертикальная пружина плавучести + дискретные импульсы тычков
    let targetDip = Math.sin(game.elapsed * 2.3) * 1.4;
    if (isPlungeBite) {
      targetDip = 23;
      if (Math.random() < safeDt * 6) addRipple(game, game.bobberX + (game.bobberDriftX || 0), game.bobberY, 4);
    } else if (isLiftBite) {
      targetDip = -6.5;
    } else if (isPullBite) {
      targetDip = 8 + Math.sin(game.elapsed * 10) * 3;
    } else if (game.state === 'bite') {
      game.nibblePulseCd = (game.nibblePulseCd || 0) - safeDt;
      if (game.nibblePulseCd <= 0) {
        game.nibblePulseCd = 0.24 + Math.random() * 0.22;
        game.bobberDipVel = (game.bobberDipVel || 0) + 56 + Math.random() * 26;
        addRipple(game, game.bobberX + (game.bobberDriftX || 0), game.bobberY, 5);
      }
      targetDip = 4;
    } else if (game.nibbleTimer > 0) {
      game.nibblePulseCd = (game.nibblePulseCd || 0) - safeDt;
      if (game.nibblePulseCd <= 0) {
        game.nibblePulseCd = 0.38 + Math.random() * 0.36;
        game.bobberDipVel = (game.bobberDipVel || 0) + 34 + Math.random() * 24;
        addRipple(game, game.bobberX + (game.bobberDriftX || 0), game.bobberY, 3.5);
      }
    }
    const dipAcc = (targetDip - (game.bobberDip || 0)) * 68 - (game.bobberDipVel || 0) * 6.8;
    game.bobberDipVel = (game.bobberDipVel || 0) + dipAcc * safeDt;
    game.bobberDip = Math.max(-7, Math.min(24, (game.bobberDip || 0) + game.bobberDipVel * safeDt));

    // 3) Боковой увод поплавка при потяжке/уводе
    let targetDrift = 0;
    if (isPullBite) {
      const pullDir = (game.pendingBiteFish?.weight || 1) % 2 > 1 ? 1 : -1;
      targetDrift = pullDir * 24;
    } else if (game.state === 'bite' && game.biteStyle === 'nibble') {
      targetDrift = Math.sin(game.elapsed * 5.5) * 9;
    }
    const driftAcc = (targetDrift - (game.bobberDriftX || 0)) * 18 - (game.bobberDriftVel || 0) * 4.5;
    game.bobberDriftVel = (game.bobberDriftVel || 0) + driftAcc * safeDt;
    game.bobberDriftX = Math.max(-34, Math.min(34, (game.bobberDriftX || 0) + game.bobberDriftVel * safeDt));
  } else {
    game.bobberDip = 0;
    game.bobberDipVel = 0;
    game.bobberDriftX = 0;
    game.bobberDriftVel = 0;
  }

  // Живое провисание лески (плавно натягивается в струну при подсечке/бое)
  const targetSlack = (game.state === 'fighting' || game.state === 'bite' || game.isRetrieving) ? 0 : (14 + (game.windStrength || 0.2) * 10);
  game.lineSlack = (game.lineSlack ?? 14) + (targetSlack - (game.lineSlack ?? 14)) * Math.min(1, safeDt * 12);
}
