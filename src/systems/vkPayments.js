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
    desc: 'Открывает верхнюю дорожку элитных наград: крупное серебро, живец и топовые крэнки.',
  },
  starter_pack: {
    id: 'starter_pack',
    title: 'Набор новичка (выгода 70%)',
    votes: 9,
    priceLabel: '9 голосов',
    desc: 'Удилище «Карбон Ладога», катушка 2000S, +15 топовых приманок и +500 серебра.',
  },
};

export const SEASON_PASS_LEVELS = Array.from({ length: 20 }, (_, i) => {
  const lvl = i + 1;
  const freeReward =
    lvl % 2 === 0
      ? { type: 'coins', amount: 80 + lvl * 15, label: `+${80 + lvl * 15} сер.` }
      : { type: 'bait', baitId: lvl < 8 ? 'corn' : 'wobbler', amount: lvl < 8 ? 10 : 3, label: lvl < 8 ? 'Кукуруза ×10' : 'Воблер ×3' };
  const proReward =
    lvl === 20
      ? { type: 'coins', amount: 1500, label: '+1500 сер.' }
      : (lvl % 2 === 0
        ? { type: 'coins', amount: 220 + lvl * 30, label: `+${220 + lvl * 30} сер.` }
        : { type: 'bait', baitId: lvl < 10 ? 'livebait' : 'crank', amount: 6, label: lvl < 10 ? 'Живец ×6' : 'Крэнк ×6' });
  return { level: lvl, xpRequired: lvl * 40, freeReward, proReward };
});

export function isVipActive(save) {
  return !!save && typeof save.vipUntil === 'number' && save.vipUntil > Date.now();
}

export function getKeepnetCap(save) {
  return 15 + (isVipActive(save) ? 15 : 0) + (save?.keepnetExtraCap || 0);
}

export function getSeasonPassLevel(save) {
  const xp = save?.seasonPassXp || 0;
  return Math.min(20, Math.floor(xp / 40));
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
