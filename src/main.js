import './styles/main.css';
import { applyCloudSaveData, loadSave } from './systems/save.js';
import { createSoundSystem } from './systems/audio.js';
import { bindModalGlobalEvents } from './systems/modals.js';
import { bindVkLifecycle, getVkUserInfo, initVkBridge, loadVkCloudSave } from './systems/vkBridge.js';
import { collectUI, createGameState, el, setActionUI, updateHud } from './game/state.js';
import { updateGame } from './game/fishing.js';
import { createUIController } from './game/ui.js';
import { renderFrame } from './render/scene.js';

function showErrorBanner(msg) {
  const banner = el('error-banner');
  const text = el('error-banner-text');
  if (banner && text) {
    text.textContent = `Ошибка игры: ${msg}`;
    banner.classList.remove('hidden');
  }
}

const errClose = el('error-banner-close');
if (errClose) {
  errClose.addEventListener('click', () => {
    el('error-banner')?.classList.add('hidden');
  });
}

window.onerror = (message, _source, lineno) => {
  showErrorBanner(`${String(message)}${lineno ? ` (строка ${lineno})` : ''}`);
  return false;
};

function init() {
  const save = loadSave();
  const ui = collectUI();
  let game = null;
  const sound = createSoundSystem(
    () => (game ? game.save.soundOn : save.soundOn),
    () => {
      const s = game ? game.save : save;
      return { sfx: s.sfxVolume ?? 0.85, ambient: s.ambientVolume ?? 0.75 };
    }
  );
  game = createGameState(save, ui, sound);
  const ctx = ui.canvas.getContext('2d');

  function syncCabinTrophyPos() {
    const hs = ui.homeScreen;
    const tr = el('home-wall-trophy');
    if (!hs || !tr) return;
    const bg = hs.querySelector('.home-bg');
    const imgW = (bg && bg.naturalWidth) || 780;
    const imgH = (bg && bg.naturalHeight) || 1387;
    const cw = game.W || hs.clientWidth || 390;
    const ch = game.H || hs.clientHeight || 720;
    const scale = Math.max(cw / imgW, ch / imgH);
    const dispW = imgW * scale;
    const dispH = imgH * scale;
    const offX = (cw - dispW) * 0.5;
    const offY = (ch - dispH) * 0.5;
    // Координаты деревянной таблички строго в системе координат самой картинки cabin.jpg
    tr.style.left = `${(offX + 0.518 * dispW).toFixed(1)}px`;
    tr.style.top = `${(offY + 0.404 * dispH).toFixed(1)}px`;
    tr.style.width = `${(0.256 * dispW).toFixed(1)}px`;
    tr.style.height = `${(0.112 * dispH).toFixed(1)}px`;
  }

  function resizeCanvas() {
    const rect = ui.canvas.getBoundingClientRect();
    game.W = Math.max(240, rect.width || window.innerWidth || 390);
    game.H = Math.max(320, rect.height || window.innerHeight || 720);
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);
    ui.canvas.width = Math.round(game.W * game.dpr);
    ui.canvas.height = Math.round(game.H * game.dpr);
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
    syncCabinTrophyPos();
  }

  const cabinBg = ui.homeScreen?.querySelector('.home-bg');
  if (cabinBg) cabinBg.addEventListener('load', syncCabinTrophyPos);

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  if (window.ResizeObserver) {
    try {
      new ResizeObserver(resizeCanvas).observe(ui.canvas);
    } catch {
      // Ignore ResizeObserver errors
    }
  }

  bindModalGlobalEvents();
  // Блокируем pinch-zoom и double-tap zoom в iOS Safari / VK при нажатии двумя пальцами
  const blockZoom = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  document.addEventListener('gesturestart', blockZoom, { passive: false });
  document.addEventListener('gesturechange', blockZoom, { passive: false });
  document.addEventListener('gestureend', blockZoom, { passive: false });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    },
    { passive: false }
  );
  bindVkLifecycle({
    onHide: () => sound.suspendForBackground(),
    onRestore: () => sound.resumeFromBackground(),
  });
  const controller = createUIController(game, showErrorBanner);
  controller.bindEvents();

  function loop() {
    const now = Date.now();
    const dt = Math.min(0.05, (now - game.lastTs) / 1000);
    game.lastTs = now;
    try {
      const inCabin = Boolean(ui.homeScreen && !ui.homeScreen.classList.contains('hidden'));
      if (inCabin) {
        if (game.toastTimer > 0) {
          game.toastTimer = Math.max(0, game.toastTimer - dt);
          if (game.toastTimer <= 0 && ui.toast) ui.toast.classList.add('hidden');
        }
        game.sound.stopLakeAmbient?.();
        game.sound.updateCabinAmbient?.(dt, { rainIntensity: game.rainIntensity || 0, scene: game.save.cabinAmbience || 'fire' });
      } else {
        game.sound.stopCabinAmbient?.();
        updateGame(game, dt, controller.openTrophyModal);
        ctx.clearRect(0, 0, game.W, game.H);
        renderFrame(ctx, game);
      }
    } catch (err) {
      showErrorBanner(err?.message || String(err));
    }
    requestAnimationFrame(loop);
  }

  updateHud(game);
  setActionUI(game);
  renderFrame(ctx, game);
  requestAnimationFrame(loop);

  // Инициализация VK Bridge, профиль игрока (аватарка + имя) и облачное сохранение VK
  initVkBridge().then(async () => {
    const [user, cloud] = await Promise.all([getVkUserInfo(), loadVkCloudSave()]);
    game.vkUser = user;
    if (cloud && cloud.ok && cloud.data) {
      const localTs = Number(game.save.updatedAt || 0);
      const cloudTs = Number(cloud.updatedAt || cloud.data.updatedAt || 0);
      if (cloudTs > localTs) {
        game.save = applyCloudSaveData(cloud.data);
        try {
          localStorage.setItem('quiet_bay_fishing_v7', JSON.stringify(game.save));
        } catch {
          // Ignore quota errors
        }
      }
    }
    updateHud(game);
  });

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

try {
  init();
} catch (err) {
  showErrorBanner(err?.message || String(err));
}
