// Адаптер платежей для VK Mini Apps / VK Игры (VKWebAppShowOrderBox)
// Вне VK (локальный тест / GitHub Pages) работает безопасный демо-режим для проверки всех товаров.

export const VIP_PLANS = [
  { id: 'vip_1d', days: 1, title: 'VIP • 1 день', votes: 5, priceLabel: '5 голосов' },
  { id: 'vip_3d', days: 3, title: 'VIP • 3 дня', votes: 12, priceLabel: '12 голосов', tag: 'Старт' },
  { id: 'vip_15d', days: 15, title: 'VIP • 15 дней', votes: 39, priceLabel: '39 голосов', tag: 'Хит' },
  { id: 'vip_30d', days: 30, title: 'VIP • 30 дней', votes: 65, priceLabel: '65 голосов' },
  { id: 'vip_90d', days: 90, title: 'VIP • 90 дней', votes: 149, priceLabel: '149 голосов', tag: '-58%' },
  { id: 'vip_180d', days: 180, title: 'VIP • 180 дней', votes: 249, priceLabel: '249 голосов', tag: '-65%' },
  { id: 'vip_365d', days: 365, title: 'VIP • 1 год', votes: 399, priceLabel: '399 голосов', tag: '-73%' },
];

export const GOLD_PACKS = [
  { id: 'gold_4', title: '4 Золота', gold: 4, votes: 5, priceLabel: '5 голосов' },
  { id: 'gold_11', title: '10 Золота (+1)', gold: 11, votes: 12, priceLabel: '12 голосов' },
  { id: 'gold_27', title: '24 Золота (+3)', gold: 27, votes: 29, priceLabel: '29 голосов', tag: 'Выгода' },
  { id: 'gold_58', title: '50 Золота (+8)', gold: 58, votes: 59, priceLabel: '59 голосов', tag: 'Хит' },
  { id: 'gold_145', title: '120 Золота (+25)', gold: 145, votes: 135, priceLabel: '135 голосов', tag: '+21%' },
];

export const SILVER_PACKS = [
  { id: 'sil_200', silver: 200, goldCost: 1, title: '200 серебра' },
  { id: 'sil_1000', silver: 1000, goldCost: 5, title: '1 000 серебра' },
  { id: 'sil_2200', silver: 2200, goldCost: 10, title: '2 200 серебра', tag: '+10%' },
  { id: 'sil_6000', silver: 6000, goldCost: 25, title: '6 000 серебра', tag: '+20%' },
  { id: 'sil_13000', silver: 13000, goldCost: 50, title: '13 000 серебра', tag: '+30%' },
];

export const FREE_AD_TIERS = [
  { views: 2, silver: 100 },
  { views: 4, silver: 200 },
  { views: 6, silver: 350 },
  { views: 8, silver: 500 },
  { views: 10, silver: 700 },
  { views: 12, silver: 1000 },
];

export const VK_PRODUCTS = {
  ...Object.fromEntries(VIP_PLANS.map((p) => [p.id, { ...p, desc: '+30% к серебру и XP, садок 30 мест, бесплатный ремонт и золотой значок.' }])),
  ...Object.fromEntries(GOLD_PACKS.map((p) => [p.id, p])),
  no_ads: {
    id: 'no_ads',
    title: 'Отключение рекламы навсегда',
    votes: 30,
    priceLabel: '30 голосов',
    desc: 'Полностью убирает всю рекламу из игры.',
  },
  season_pass_pro: {
    id: 'season_pass_pro',
    title: 'Золотой Пасс сезона',
    votes: 29,
    priceLabel: '29 голосов',
    desc: 'Открывает 30 элитных наград: 8 🪙 золота, 4 200+ серебра, прикормки, садок +5 и +10% XP.',
  },
  season_pass_plus: {
    id: 'season_pass_plus',
    title: 'Пасс+ (+10 уровней сразу)',
    votes: 59,
    priceLabel: '59 голосов',
    desc: 'Всё из Золотого Пасса + сразу +10 уровней, +10 🪙 бонусного золота и титул «Легенда сезона».',
  },
  starter_pack: {
    id: 'starter_pack',
    title: 'Набор новичка (выгода 70%)',
    votes: 9,
    priceLabel: '9 голосов',
    desc: 'Удилище «Карбон Ладога», катушка 2000S, +15 топовых приманок и +500 серебра.',
  },
};

const RU_MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

export function getCurrentSeasonMeta() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const id = `${y}-${String(m + 1).padStart(2, '0')}`;
  const lastDay = new Date(y, m + 1, 0).getDate();
  const daysLeft = Math.max(1, lastDay - now.getDate() + 1);
  return {
    id,
    name: `Сезон: ${RU_MONTHS[m]}`,
    daysLeft,
    dateRange: `01.${String(m + 1).padStart(2, '0')} – ${lastDay}.${String(m + 1).padStart(2, '0')}`,
  };
}

export function getPassStepXp(level) {
  if (level <= 10) return 50;
  if (level <= 20) return 80;
  return 120;
}

function buildSeasonPassLevels() {
  const levels = [];
  let cumXp = 0;
  for (let lvl = 1; lvl <= 30; lvl++) {
    const stepXp = getPassStepXp(lvl);
    cumXp += stepXp;

    // Бесплатная дорожка (~1 800 сер. + 2 🪙 + наживки + 2 пачки базовой прикормки)
    let freeReward;
    if (lvl === 30) {
      freeReward = { type: 'gold', amount: 2, label: '+2 🪙 Золото', short: '+2 🪙', icon: './ui/icons/gold.png', highlight: true };
    } else if (lvl === 15) {
      freeReward = { type: 'zhor', amount: 180, label: 'ЖОР ×2 (3 мин)', short: 'ЖОР 3м', icon: './ui/icons/chum.png', highlight: true };
    } else if (lvl === 10) {
      freeReward = { type: 'chum', chumId: 'chum_classic', amount: 3, label: 'Универсальная ×3', short: '×3', icon: './tackle/chum_classic.png' };
    } else if (lvl === 20) {
      freeReward = { type: 'chum', chumId: 'chum_carp', amount: 2, label: 'Карповый жмых ×2', short: '×2', icon: './tackle/chum_carp.png' };
    } else if (lvl % 2 === 0) {
      const amt = 80 + Math.floor(lvl / 2) * 10;
      freeReward = { type: 'coins', amount: amt, label: `+${amt} сер.`, short: `+${amt}`, icon: './ui/icons/silver.png' };
    } else if (lvl <= 7) {
      freeReward = { type: 'bait', baitId: 'maggot', amount: 12, label: 'Опарыш ×12', short: '×12', icon: './baits/maggot.png' };
    } else if (lvl <= 17) {
      freeReward = { type: 'bait', baitId: 'corn', amount: 10, label: 'Кукуруза ×10', short: '×10', icon: './baits/corn.png' };
    } else if (lvl <= 23) {
      freeReward = { type: 'bait', baitId: 'bloodworm', amount: 12, label: 'Мотыль ×12', short: '×12', icon: './baits/bloodworm.png' };
    } else {
      freeReward = { type: 'bait', baitId: 'nightcrawler', amount: 8, label: 'Выползок ×8', short: '×8', icon: './baits/nightcrawler.png' };
    }

    // Золотой Пасс (~4 200 сер. + 8 🪙 + топ-прикормки + садок +5 + +10% XP)
    let proReward;
    if (lvl === 1) {
      proReward = { type: 'pass_perk', label: 'Бонус +10% XP сезона', short: '+10% XP', icon: './ui/icons/vip.png', highlight: true };
    } else if (lvl === 10 || lvl === 20 || lvl === 28) {
      proReward = { type: 'gold', amount: 2, label: '+2 🪙 Золото', short: '+2 🪙', icon: './ui/icons/gold.png', highlight: true };
    } else if (lvl === 15) {
      proReward = { type: 'keepnet_cap', amount: 5, label: 'Садок +5 мест навсегда', short: '+5 мест', icon: './ui/icons/bag.png', highlight: true };
    } else if (lvl === 30) {
      proReward = { type: 'pass_finale', gold: 2, chumId: 'chum_trophy', chumQty: 3, label: '+2 🪙 + Золотой жор ×3', short: '2🪙 + ×3', icon: './tackle/chum_trophy.png', highlight: true };
    } else if (lvl % 2 === 0) {
      const amt = 200 + Math.floor(lvl / 2) * 20;
      proReward = { type: 'coins', amount: amt, label: `+${amt} сер.`, short: `+${amt}`, icon: './ui/icons/silver.png' };
    } else if (lvl === 5 || lvl === 13) {
      proReward = { type: 'chum', chumId: 'chum_carp', amount: 3, label: 'Карповый жмых ×3', short: '×3', icon: './tackle/chum_carp.png' };
    } else if (lvl === 9 || lvl === 19) {
      proReward = { type: 'chum', chumId: 'chum_feeder', amount: 3, label: 'Фидерная «Речная» ×3', short: '×3', icon: './tackle/chum_feeder.png' };
    } else if (lvl === 17 || lvl === 25) {
      proReward = { type: 'chum', chumId: 'chum_predator', amount: 3, label: 'Аттрактант «Хищник» ×3', short: '×3', icon: './tackle/chum_predator.png' };
    } else if (lvl === 23 || lvl === 29) {
      proReward = { type: 'chum', chumId: 'chum_trophy', amount: 2, label: 'Золотой жор ×2', short: '×2', icon: './tackle/chum_trophy.png' };
    } else if (lvl === 7 || lvl === 21) {
      proReward = { type: 'bait', baitId: 'livebait', amount: 6, label: 'Живец ×6', short: '×6', icon: './baits/livebait.png' };
    } else {
      proReward = { type: 'bait', baitId: 'boilie', amount: 8, label: 'Бойл ×8', short: '×8', icon: './baits/boilie.png' };
    }

    levels.push({ level: lvl, stepXp, xpRequired: cumXp, freeReward, proReward });
  }
  return levels;
}

export const SEASON_PASS_LEVELS = buildSeasonPassLevels();
export const SEASON_PASS_MAX_LEVEL = 30;
export const SEASON_PASS_MAX_XP = SEASON_PASS_LEVELS[SEASON_PASS_LEVELS.length - 1].xpRequired; // 2500
export const SEASON_PASS_BONUS_STEP = 150;
export const SEASON_PASS_BONUS_MAX = 10;

export function isVipActive(save) {
  return !!save && typeof save.vipUntil === 'number' && save.vipUntil > Date.now();
}

export function getKeepnetCap(save) {
  return 15 + (isVipActive(save) ? 15 : 0) + (save?.keepnetExtraCap || 0);
}

export function getSeasonPassProgress(save) {
  const xp = Math.max(0, Math.floor(save?.seasonPassXp || 0));
  let level = 0;
  let prevReq = 0;
  let nextStep = SEASON_PASS_LEVELS[0].stepXp;
  for (const row of SEASON_PASS_LEVELS) {
    if (xp >= row.xpRequired) {
      level = row.level;
      prevReq = row.xpRequired;
    } else {
      nextStep = row.stepXp;
      break;
    }
  }
  const curInLvl = level >= SEASON_PASS_MAX_LEVEL ? 0 : (xp - prevReq);
  const needInLvl = level >= SEASON_PASS_MAX_LEVEL ? SEASON_PASS_BONUS_STEP : nextStep;
  const pct = level >= SEASON_PASS_MAX_LEVEL ? 100 : Math.min(100, (curInLvl / Math.max(1, needInLvl)) * 100);
  const overflowXp = Math.max(0, xp - SEASON_PASS_MAX_XP);
  const bonusTotal = Math.min(SEASON_PASS_BONUS_MAX, Math.floor(overflowXp / SEASON_PASS_BONUS_STEP));
  const bonusClaimed = Math.max(0, save?.seasonPassBonusClaimed || 0);
  const bonusAvail = save?.seasonPassPremium ? Math.max(0, bonusTotal - bonusClaimed) : 0;
  return {
    level,
    maxLevel: SEASON_PASS_MAX_LEVEL,
    xp,
    curInLvl,
    needInLvl,
    pct,
    overflowXp,
    bonusTotal,
    bonusClaimed,
    bonusAvail,
  };
}

export function getSeasonPassLevel(save) {
  return getSeasonPassProgress(save).level;
}

export function isVkEnvironment() {
  if (typeof window === 'undefined') return false;
  if (window.vkBridge && typeof window.vkBridge.send === 'function') return true;
  return window.location.search.includes('vk_app_id=');
}

export async function purchaseVkProduct(productId) {
  const prod = VK_PRODUCTS[productId];
  if (!prod) return { ok: false, reason: 'Товар не найден' };

  if (typeof window !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function') {
    try {
      const res = await window.vkBridge.send('VKWebAppShowOrderBox', {
        type: 'item',
        item: prod.id,
      });
      if (res && res.success) {
        return { ok: true, mode: 'vk', product: prod };
      }
      return { ok: false, reason: 'Оплата отменена' };
    } catch (err) {
      return { ok: false, reason: err?.error_data?.error_reason || 'Ошибка VK Pay' };
    }
  }

  if (isVkEnvironment()) {
    return { ok: false, reason: 'Сервис оплаты ВК временно недоступен' };
  }

  // Демо-режим вне VK (только для локального теста / GitHub Pages)
  return { ok: true, mode: 'demo', product: prod };
}

export async function showRewardedAd() {
  if (typeof window !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function') {
    try {
      const res = await window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' });
      if (res && res.result) return { ok: true, mode: 'vk' };
      return { ok: false, reason: 'Просмотр рекламы не завершён' };
    } catch (err) {
      return { ok: false, reason: err?.error_data?.error_reason || 'Реклама сейчас недоступна' };
    }
  }
  if (isVkEnvironment()) {
    return { ok: false, reason: 'Реклама сейчас недоступна' };
  }
  // Безопасный демо-просмотр вне VK (только для теста на localhost / GitHub Pages)
  await new Promise((r) => setTimeout(r, 1200));
  return { ok: true, mode: 'demo' };
}

let lastInterstitialAt = 0;
const INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000; // Не чаще 1 раза в 5 минут

export async function maybeShowInterstitialAd(save) {
  if (!save || save.noAds) return false;
  if ((save.level || 1) < 2) return false;
  const now = Date.now();
  if (now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return false;

  if (typeof window !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function') {
    lastInterstitialAt = now;
    try {
      const res = await window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' });
      return !!(res && res.result);
    } catch {
      return false;
    }
  }
  return false;
}
