// Инициализация VK Bridge и загрузка профиля игрока для публикации в VK Игры.
// Вне ВК (localhost / GitHub Pages) безопасно возвращает аккуратную заглушку.

function getBridge() {
  if (typeof window !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function') {
    return window.vkBridge;
  }
  return null;
}

function waitForBridge(timeoutMs = 2000) {
  const existing = getBridge();
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const start = Date.now();
    const timer = setInterval(() => {
      const b = getBridge();
      if (b) {
        clearInterval(timer);
        resolve(b);
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        resolve(null);
      }
    }, 50);
  });
}

export async function initVkBridge() {
  if (typeof window !== 'undefined' && (window.location.search.includes('vk_app_id=') || window.self !== window.top)) {
    document.body.classList.add('in-vk');
  }
  const bridge = await waitForBridge(2000);
  if (!bridge) return { ok: false, mode: 'demo' };
  try {
    await bridge.send('VKWebAppInit');
    return { ok: true, mode: 'vk' };
  } catch {
    return { ok: false, mode: 'vk-error' };
  }
}

export async function getVkUserInfo() {
  const fallback = {
    id: null,
    name: 'Рыболов',
    avatar: './ui/icons/home.png',
    isVk: false,
  };
  const bridge = getBridge();
  if (!bridge) return fallback;
  try {
    const info = await bridge.send('VKWebAppGetUserInfo');
    if (info && (info.first_name || info.last_name)) {
      const fullName = `${info.first_name || ''} ${info.last_name || ''}`.trim();
      return {
        id: info.id || null,
        name: fullName || 'Рыболов',
        avatar: info.photo_100 || info.photo_200 || './ui/icons/home.png',
        isVk: true,
      };
    }
  } catch {
    // Fallback outside VK or if user declined
  }
  return fallback;
}

const CLOUD_META_KEY = 'tz_save_meta';
const CLOUD_CHUNK_PREFIX = 'tz_save_';
const CLOUD_CHUNK_SIZE = 1600; // безопасно для кириллицы (UTF-8 до ~3200 байт < 4096 лимита VK)
let cloudSaveTimer = null;
let pendingCloudSave = null;

export async function loadVkCloudSave() {
  const bridge = getBridge();
  if (!bridge) return { ok: false, data: null, updatedAt: 0 };
  try {
    const metaRes = await bridge.send('VKWebAppStorageGet', { keys: [CLOUD_META_KEY] });
    const metaEntry = metaRes?.keys?.find((k) => k.key === CLOUD_META_KEY);
    if (!metaEntry || !metaEntry.value) return { ok: false, data: null, updatedAt: 0 };
    const meta = JSON.parse(metaEntry.value);
    const chunks = Number(meta?.chunks) || 0;
    if (chunks <= 0 || chunks > 25) return { ok: false, data: null, updatedAt: 0 };

    const chunkKeys = Array.from({ length: chunks }, (_, i) => `${CLOUD_CHUNK_PREFIX}${i}`);
    const chunksRes = await bridge.send('VKWebAppStorageGet', { keys: chunkKeys });
    const map = new Map((chunksRes?.keys || []).map((k) => [k.key, k.value || '']));
    let raw = '';
    for (const key of chunkKeys) {
      if (!map.has(key)) return { ok: false, data: null, updatedAt: 0 };
      raw += map.get(key);
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ok: false, data: null, updatedAt: 0 };
    return { ok: true, data: parsed, updatedAt: Number(meta.updatedAt || parsed.updatedAt || 0) };
  } catch {
    return { ok: false, data: null, updatedAt: 0 };
  }
}

export async function flushVkCloudSave(saveObj) {
  const bridge = getBridge();
  if (!bridge || !saveObj) return { ok: false };
  try {
    const raw = JSON.stringify(saveObj);
    const chunks = Math.ceil(raw.length / CLOUD_CHUNK_SIZE);
    if (chunks <= 0 || chunks > 25) return { ok: false };

    for (let i = 0; i < chunks; i++) {
      const slice = raw.slice(i * CLOUD_CHUNK_SIZE, (i + 1) * CLOUD_CHUNK_SIZE);
      await bridge.send('VKWebAppStorageSet', {
        key: `${CLOUD_CHUNK_PREFIX}${i}`,
        value: slice,
      });
    }
    await bridge.send('VKWebAppStorageSet', {
      key: CLOUD_META_KEY,
      value: JSON.stringify({
        chunks,
        updatedAt: Number(saveObj.updatedAt || Date.now()),
      }),
    });
    return { ok: true, chunks };
  } catch {
    return { ok: false };
  }
}

export function scheduleVkCloudSave(saveObj) {
  if (!getBridge() || !saveObj) return;
  pendingCloudSave = saveObj;
  if (cloudSaveTimer) return;
  cloudSaveTimer = setTimeout(() => {
    cloudSaveTimer = null;
    const snap = pendingCloudSave;
    pendingCloudSave = null;
    if (snap) flushVkCloudSave(snap);
  }, 600);
}

if (typeof window !== 'undefined') {
  const flushNow = () => {
    if (pendingCloudSave) {
      if (cloudSaveTimer) {
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = null;
      }
      const snap = pendingCloudSave;
      pendingCloudSave = null;
      flushVkCloudSave(snap);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushNow();
  });
  window.addEventListener('pagehide', flushNow);
}

export function bindVkLifecycle({ onHide, onRestore } = {}) {
  if (typeof window === 'undefined') return;
  let subscribed = false;

  const trySubscribe = () => {
    if (subscribed) return;
    const bridge = getBridge();
    if (bridge && typeof bridge.subscribe === 'function') {
      subscribed = true;
      bridge.subscribe((e) => {
        const type = e?.detail?.type;
        if (type === 'VKWebAppViewHide') {
          if (onHide) onHide();
        } else if (type === 'VKWebAppViewRestore') {
          if (onRestore) onRestore();
        }
      });
    }
  };

  trySubscribe();
  waitForBridge(2500).then(trySubscribe);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (onHide) onHide();
    } else if (document.visibilityState === 'visible') {
      if (onRestore) onRestore();
    }
  });
  window.addEventListener('pagehide', () => {
    if (onHide) onHide();
  });
  window.addEventListener('pageshow', () => {
    if (onRestore) onRestore();
  });
}

export async function showVkLeaderboard(score) {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Рейтинг друзей доступен в приложении ВКонтакте' };
  }
  try {
    await bridge.send('VKWebAppShowLeaderBoardBox', {
      user_result: Math.max(0, Math.floor(Number(score) || 0)),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось открыть рейтинг друзей ВК',
    };
  }
}

export async function showVkInviteBox() {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Приглашение друзей доступно в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppShowInviteBox', {});
    if (res && res.success) return { ok: true };
    return { ok: false, reason: 'Приглашение отменено' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось открыть окно приглашения',
    };
  }
}

export async function shareVkWallPost(message) {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Публикация на стене доступна в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppShowWallPostBox', {
      message: String(message || 'Ловлю рыбу в «Тихом Затоне»!'),
      attachments: 'https://vk.com/app54994712',
    });
    if (res && (res.post_id || res.result)) return { ok: true, postId: res.post_id };
    return { ok: false, reason: 'Публикация отменена' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось опубликовать запись',
    };
  }
}

export function tapticImpact(style = 'light', enabled = true) {
  if (!enabled) return;
  const bridge = getBridge();
  if (bridge) {
    try {
      bridge.send('VKWebAppTapticImpactOccurred', { style }).catch(() => {});
      return;
    } catch {
      // ignore
    }
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = style === 'heavy' ? 45 : (style === 'medium' ? 28 : 16);
      navigator.vibrate(ms);
    }
  } catch {
    // ignore
  }
}

export function tapticNotification(type = 'success', enabled = true) {
  if (!enabled) return;
  const bridge = getBridge();
  if (bridge) {
    try {
      bridge.send('VKWebAppTapticNotificationOccurred', { type }).catch(() => {});
      return;
    } catch {
      // ignore
    }
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern = type === 'error' ? [70, 40, 70] : (type === 'warning' ? [40, 30, 40] : [35, 35, 65]);
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore
  }
}

// Укажите числовой ID сообщества ВК (когда создадите паблик игры), чтобы активировать награду за вступление
export const VK_COMMUNITY_GROUP_ID = 0;

export async function shareVkStory(blobDataUrl) {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Истории доступны в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppShowStoryBox', {
      background_type: 'image',
      blob: blobDataUrl,
      attachment: {
        text: 'play',
        type: 'url',
        url: 'https://vk.com/app54994712',
      },
    });
    if (res && res.result) return { ok: true };
    return { ok: false, reason: 'Публикация истории отменена' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось открыть редактор Историй',
    };
  }
}

export async function addVkToFavorites() {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Избранное доступно в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppAddToFavorites');
    if (res && res.result) return { ok: true };
    return { ok: false, reason: 'Добавление отменено' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось добавить в избранное',
    };
  }
}

export async function addVkToHomeScreen() {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Ярлык на экран доступен в приложении ВКонтакте (Android)' };
  }
  try {
    const res = await bridge.send('VKWebAppAddToHomeScreen');
    if (res && res.result) return { ok: true };
    return { ok: false, reason: 'Добавление ярлыка отменено' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Ярлык на экран поддерживается на Android в приложении ВК',
    };
  }
}

export async function allowVkNotifications() {
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Уведомления доступны в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppAllowNotifications');
    if (res && res.result) return { ok: true };
    return { ok: false, reason: 'Разрешение не выдано' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось включить уведомления',
    };
  }
}

export async function joinVkCommunity(groupId = VK_COMMUNITY_GROUP_ID) {
  const gid = Number(groupId) || 0;
  if (gid <= 0) {
    return { ok: false, reason: 'Сообщество игры скоро откроется!' };
  }
  const bridge = getBridge();
  if (!bridge) {
    return { ok: false, reason: 'Вступление в сообщество доступно в приложении ВКонтакте' };
  }
  try {
    const res = await bridge.send('VKWebAppJoinGroup', { group_id: gid });
    if (res && res.result) return { ok: true };
    return { ok: false, reason: 'Вступление отменено' };
  } catch (err) {
    return {
      ok: false,
      reason: err?.error_data?.error_reason || 'Не удалось вступить в сообщество',
    };
  }
}

export function buildChallengeLink({ fishId, weight, fromName }) {
  const safeName = String(fromName || 'Друг').trim().slice(0, 18);
  const wStr = Number(weight || 0).toFixed(2);
  const payload = `ch=${encodeURIComponent(fishId)}:${wStr}:${encodeURIComponent(safeName)}`;
  const inVk = typeof window !== 'undefined' && (window.location.search.includes('vk_app_id=') || Boolean(getBridge()));
  if (inVk) {
    return `https://vk.com/app54994712#${payload}`;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${window.location.pathname}#${payload}`;
  }
  return `https://vk.com/app54994712#${payload}`;
}

export async function shareVkChallenge({ fishId, fishName, weight, locName, fromName }) {
  const link = buildChallengeLink({ fishId, weight, fromName });
  const bridge = getBridge();
  if (bridge) {
    try {
      const res = await bridge.send('VKWebAppShare', { link });
      if (res) return { ok: true, mode: 'vk', link };
    } catch {
      // Fallback to clipboard below
    }
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(link);
      return { ok: true, mode: 'clipboard', link };
    }
  } catch {
    // Ignore clipboard failure
  }
  return { ok: false, reason: 'Не удалось поделиться ссылкой вызова', link };
}

export function parseIncomingChallenge() {
  if (typeof window === 'undefined') return null;
  try {
    const rawHash = (window.location.hash || '').replace(/^#/, '');
    const rawSearch = (window.location.search || '').replace(/^\?/, '');
    const combined = [rawHash, rawSearch].filter(Boolean).join('&');
    const params = new URLSearchParams(combined);
    const val = params.get('ch') || params.get('challenge');
    if (!val) return null;
    const parts = val.split(':');
    if (parts.length < 2) return null;
    const fishId = decodeURIComponent(parts[0] || '').trim();
    const targetWeight = Number(parts[1]);
    const fromName = decodeURIComponent(parts.slice(2).join(':') || 'Друг').trim().slice(0, 18) || 'Друг';
    if (!fishId || !Number.isFinite(targetWeight) || targetWeight <= 0) return null;
    return {
      id: `${fishId}_${targetWeight.toFixed(2)}_${fromName}`,
      fishId,
      targetWeight: Number(targetWeight.toFixed(2)),
      fromName,
    };
  } catch {
    return null;
  }
}
