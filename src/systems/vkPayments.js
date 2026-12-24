// Адаптер платежей для VK Mini Apps / VK Игры (VKWebAppShowOrderBox)
// Вне VK (локальный тест / GitHub Pages) работает безопасный демо-режим для проверки всех товаров.

export const VK_PRODUCTS = {
  vip_30d: {
    id: 'vip_30d',
    title: 'Клуб рыболова (VIP • 30 дней)',
    votes: 19,
    priceLabel: '19 голосов',
    desc: '+30% к монетам и XP, садок 30 мест, бесплатный ремонт снастей и золотой значок.',
  },
  season_pass_pro: {
    id: 'season_pass_pro',
    title: 'Золотой Пасс сезона',
    votes: 29,
    priceLabel: '29 голосов',
    desc: 'Открывает верхнюю золотую дорожку наград на все 20 уровней сезона.',
  },
  starter_pack: {
    id: 'starter_pack',
    title: 'Набор новичка (выгода 70%)',
    votes: 9,
    priceLabel: '9 голосов',
    desc: 'Удилище «Карбон Ладога», катушка 2000S, +15 топовых приманок и +500 монет.',
  },
  gold_50: { id: 'gold_50', title: '50 Золота', votes: 7, priceLabel: '7 голосов', gold: 50 },
  gold_150: { id: 'gold_150', title: '150 Золота (+15 бонус)', votes: 19, priceLabel: '19 голосов', gold: 165 },
  gold_400: { id: 'gold_400', title: '400 Золота (+60 бонус)', votes: 45, priceLabel: '45 голосов', gold: 460 },
  gold_1000: { id: 'gold_1000', title: '1000 Золота (+200 бонус)', votes: 99, priceLabel: '99 голосов', gold: 1200 },
};

export const SEASON_PASS_LEVELS = Array.from({ length: 20 }, (_, i) => {
  const lvl = i + 1;
  const freeReward =
    lvl % 5 === 0
      ? { type: 'gold', amount: 10, label: '+10 ✦' }
      : (lvl % 2 === 0
        ? { type: 'coins', amount: 80 + lvl * 15, label: `+${80 + lvl * 15} 🪙` }
        : { type: 'bait', baitId: lvl < 8 ? 'corn' : 'wobbler', amount: lvl < 8 ? 10 : 3, label: lvl < 8 ? 'Кукуруза ×10' : 'Воблер ×3' });
  const proReward =
    lvl === 20
      ? { type: 'gold', amount: 120, label: '+120 ✦' }
      : (lvl % 4 === 0
        ? { type: 'gold', amount: 25, label: '+25 ✦' }
        : (lvl % 2 === 0
          ? { type: 'coins', amount: 200 + lvl * 25, label: `+${200 + lvl * 25} 🪙` }
          : { type: 'bait', baitId: lvl < 10 ? 'livebait' : 'crank', amount: 5, label: lvl < 10 ? 'Живец ×5' : 'Крэнк ×5' }));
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

  // Демо-режим вне VK (для тестирования на localhost / GitHub Pages)
  return { ok: true, mode: 'demo', product: prod };
}
