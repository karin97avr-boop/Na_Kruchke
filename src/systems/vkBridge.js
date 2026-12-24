// Инициализация VK Bridge и загрузка профиля игрока для публикации в VK Игры.
// Вне ВК (localhost / GitHub Pages) безопасно возвращает аккуратную заглушку.

function getBridge() {
  if (typeof window !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function') {
    return window.vkBridge;
  }
  return null;
}

export async function initVkBridge() {
  const bridge = getBridge();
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
