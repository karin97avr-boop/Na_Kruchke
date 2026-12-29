import {
  ACHIEVEMENTS,
  BAITS,
  BASE_BAITS,
  DRAG_LEVELS,
  FISH_SPECIES,
  LOCATIONS,
  NPC_LINES,
  SEASONS,
  TACKLES,
} from '../data/config.js';
import { SVG_ICONS } from '../data/icons.js';
import { getChumModel } from '../data/shopCatalog.js';
import { getKeepnetCap, getSeasonPassProgress, isVipActive, SEASON_PASS_LEVELS } from '../systems/vkPayments.js';

export function el(id) {
  return document.getElementById(id);
}

export function isWeekendEvent() {
  const d = new Date().getDay();
  return d === 0 || d === 6;
}

export function collectUI() {
  return {
    canvas: el('game-canvas'),
    hudCoins: el('hud-coins'),
    hudCoinIcon: el('hud-coin-icon'),
    hudRecord: el('hud-record'),
    hudTrophyIcon: el('hud-trophy-icon'),
    hudLevel: el('hud-level'),
    hudXpText: el('hud-xp-text'),
    hudXpFill: el('hud-xp-fill'),
    btnHome: el('btn-home'),
    btnTime: el('btn-time'),
    btnSound: el('btn-sound'),
    btnSettings: el('btn-settings'),
    homeScreen: el('home-screen'),
    vipModal: el('vip-modal'),
    passModal: el('pass-modal'),
    goldModal: el('gold-modal'),
    tensionArcSvg: el('tension-arc-svg'),
    tensionArcFill: el('tension-arc-fill'),
    zhorPill: el('zhor-pill'),
    rainbowPill: el('rainbow-pill'),
    catLuckPill: el('cat-luck-pill'),
    liveFeedPill: el('live-feed-pill'),
    tourneyPill: el('tourney-pill'),
    rodpodPill: el('rodpod-pill'),
    btnSonarScan: el('btn-sonar-scan'),
    toast: el('toast'),
    tutorialBanner: el('tutorial-banner'),
    btnTutorialClose: el('btn-tutorial-close'),
    leftWrap: el('left-wrap'),
    rightWrap: el('right-wrap'),
    btnLeftToggle: el('btn-left-toggle'),
    btnRightToggle: el('btn-right-toggle'),
    btnBait: el('btn-bait'),
    baitDropdown: el('bait-dropdown'),
    baitBadge: el('bait-badge'),
    baitIcon: el('bait-icon'),
    baitLabel: el('bait-label'),
    btnTackle: el('btn-tackle'),
    tackleIcon: el('tackle-icon'),
    tackleLabel: el('tackle-label'),
    btnDrag: el('btn-drag'),
    dragIcon: el('drag-icon'),
    dragLabel: el('drag-label'),
    btnChum: el('btn-chum'),
    chumIcon: el('chum-icon'),
    chumLabel: el('chum-label'),
    chumDropdown: el('chum-dropdown'),
    btnBag: el('btn-bag'),
    bagIcon: el('bag-icon'),
    btnLoc: el('btn-loc'),
    locIcon: el('loc-icon'),
    btnShop: el('btn-shop'),
    shopIcon: el('shop-icon'),
    btnQuests: el('btn-quests'),
    questsIcon: el('quests-icon'),
    btnTempo: el('btn-tempo'),
    hintPill: el('hint-pill'),
    btnAction: el('btn-action'),
    actionIcon: el('action-icon'),
    actionText: el('action-text'),
    actionDist: el('action-dist'),
    btnTiltLeft: el('btn-tilt-left'),
    btnTiltRight: el('btn-tilt-right'),
    btnNet: el('btn-net'),
    netIcon: el('net-icon'),
    catchModal: el('catch-modal'),
    catchCanvas: el('catch-fish-canvas'),
    catchFishName: el('catch-fish-name'),
    catchFishWeight: el('catch-fish-weight'),
    catchGearText: el('catch-gear-text'),
    catchCompare: el('catch-compare'),
    catchMorphBadge: el('catch-morph-badge'),
    catchPrice: el('catch-price'),
    catchXp: el('catch-xp'),
    catchRarity: el('catch-rarity'),
    catchFod: el('catch-fod'),
    catchNpcBonus: el('catch-npc-bonus'),
    catchTrophy: el('catch-trophy'),
    catchNewRecord: el('catch-new-record'),
    btnCatchSell: el('btn-catch-sell'),
    btnCatchRelease: el('btn-catch-release'),
    btnCatchKeep: el('btn-catch-keep'),
    btnCatchClose: el('btn-catch-close'),
    locModal: el('loc-modal'),
    locList: el('loc-list'),
    shopModal: el('shop-modal'),
    tabShopBaits: el('tab-shop-baits'),
    tabShopGear: el('tab-shop-gear'),
    tabShopRepair: el('tab-shop-repair'),
    shopBaitsList: el('shop-baits-list'),
    shopGearList: el('shop-gear-list'),
    shopRepairList: el('shop-repair-list'),
    questsModal: el('quests-modal'),
    tabQuestsMain: el('tab-quests-main'),
    tabQuestsTourney: el('tab-quests-tourney'),
    tabQuestsAchieve: el('tab-quests-achieve'),
    questsContent: el('quests-content'),
    tourneyContent: el('tourney-content'),
    achieveContent: el('achieve-content'),
    btnOpenAlbumFromQuests: el('btn-open-album-from-quests'),
    bagModal: el('bag-modal'),
    bagStats: el('bag-stats'),
    tabBagList: el('tab-bag-list'),
    tabBagAlbum: el('tab-bag-album'),
    tabBagStats: el('tab-bag-stats'),
    bagList: el('bag-list'),
    bagAlbum: el('bag-album'),
    bagProfileStats: el('bag-profile-stats'),
    settingsModal: el('settings-modal'),
    volSfx: el('vol-sfx'),
    volSfxVal: el('vol-sfx-val'),
    volAmbient: el('vol-ambient'),
    volAmbientVal: el('vol-ambient-val'),
    btnResetSave: el('btn-reset-save'),
    shareCardCanvas: el('share-card-canvas'),
  };
}

export function createGameState(save, ui, sound) {
  const rainDrops = [];
  for (let i = 0; i < 65; i++) {
    rainDrops.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.7 });
  }

  const leaves = [];
  for (let j = 0; j < 20; j++) {
    leaves.push({
      x: Math.random(),
      y: Math.random(),
      vx: 0.02 + Math.random() * 0.03,
      vy: 0.03 + Math.random() * 0.04,
      rot: Math.random() * 6.28,
      c: j % 2 === 0 ? '#f59e0b' : '#ea580c',
    });
  }

  const dragonflies = [];
  for (let d = 0; d < 2; d++) {
    const sx = 0.22 + Math.random() * 0.56;
    const sy = 0.48 + Math.random() * 0.22;
    dragonflies.push({
      x: sx,
      y: sy,
      tx: sx,
      ty: sy,
      dir: Math.random() < 0.5 ? 1 : -1,
      hoverTimer: 0.8 + Math.random() * 1.6,
      p: Math.random() * 6.28,
    });
  }

  const fireflies = [];
  for (let ff = 0; ff < 14; ff++) {
    fireflies.push({
      x: 0.06 + Math.random() * 0.88,
      y: 0.36 + Math.random() * 0.44,
      p: Math.random() * 6.28,
      sp: 0.55 + Math.random() * 0.75,
      r: 1.4 + Math.random() * 1.4,
    });
  }

  const lilies = [
    { x: 0.19, y: 0.47, r: 13, flower: true },
    { x: 0.24, y: 0.50, r: 10, flower: false },
    { x: 0.78, y: 0.48, r: 12, flower: true },
    { x: 0.83, y: 0.51, r: 9, flower: false },
    { x: 0.14, y: 0.64, r: 11, flower: false },
    { x: 0.87, y: 0.66, r: 12, flower: true },
  ];

  if (ui.chumIcon) ui.chumIcon.innerHTML = '<img class="hud-photo-icon" src="./ui/icons/chum.png" alt="Прикормка" />';
  if (ui.bagIcon) ui.bagIcon.innerHTML = '<img class="hud-photo-icon" src="./ui/icons/bag.png" alt="Садок" />';
  if (ui.hudCoinIcon) ui.hudCoinIcon.innerHTML = '<img class="hud-coin-img" src="./ui/icons/silver.png" alt="Серебро" />';
  if (ui.hudTrophyIcon) ui.hudTrophyIcon.innerHTML = '<img class="hud-coin-img" src="./ui/icons/records.png" alt="Рекорд" />';
  if (ui.btnSettings) ui.btnSettings.innerHTML = '<img class="hud-brass-img" src="./ui/icons/settings.png" alt="Настройки" />';
  if (ui.locIcon) ui.locIcon.innerHTML = '<img class="hud-photo-icon" src="./ui/icons/map.png" alt="Места" />';
  if (ui.shopIcon) ui.shopIcon.innerHTML = '<img class="hud-photo-icon" src="./ui/icons/shop.png" alt="Магазин" />';
  if (ui.questsIcon) ui.questsIcon.innerHTML = '<img class="hud-photo-icon" src="./ui/icons/quests.png" alt="Задания" />';
  if (ui.netIcon) ui.netIcon.innerHTML = SVG_ICONS.actNet;

  return {
    save,
    ui,
    sound,
    W: 390,
    H: 720,
    dpr: 1,
    state: 'idle',
    timeCycle: 0.28,
    elapsed: 0,
    lastTs: Date.now(),
    chargePower: 0.5,
    chargeDir: 1,
    isReeling: false,
    isRetrieving: false,
    castStartX: 0,
    castStartY: 0,
    castTargetX: 0,
    castTargetY: 0,
    castAnim: 0,
    castWhipTimer: 0,
    hooksetJerkTimer: 0,
    reelAngle: 0,
    dragSlipping: false,
    bobberX: 0,
    bobberY: 0,
    waitTimer: 0,
    nibbleTimer: 0,
    didNibble: false,
    spinPauseWindow: 0,
    feederLastSpot: null,
    biteTimer: 0,
    biteStyle: 'nibble',
    pendingBiteFish: null,
    currentFish: null,
    pendingCatch: null,
    maxDist: 12,
    fishDist: 12,
    tension: 0,
    rodBend: 0,
    playerTilt: 0,
    smoothTilt: 0,
    dartTimer: 0,
    dartDir: 1,
    dartActive: false,
    dartCueTime: 0,
    dartParried: false,
    lastCaughtFish: null,
    iceHole: null,
    shakeTime: 0,
    shakeAmp: 0,
    floatingTexts: [],
    hotspot: { x: 0.62, y: 0.54, depth: 5.2, timer: 42 },
    tournament: null,
    weatherState: 'clear',
    targetRain: 0,
    rainIntensity: 0,
    targetFog: 0,
    fogIntensity: 0,
    weatherTimer: 25 + Math.random() * 30,
    windStrength: 0.3,
    hadHeavyRain: false,
    lightningFlash: 0,
    lightningBolt: null,
    nextLightningIn: 8,
    thunderDelay: 0,
    rainbowTimer: 0,
    rainbowMax: 44,
    fireflies,
    netScoop: null,
    rodPod: null,
    chumSpots: [],
    chumBalls: [],
    chumAiming: false,
    chaseSwirl: null,
    bossEvent: null,
    nextBossIn: 145,
    bossCandleTimer: 0,
    bossCandleCd: 4.5,
    duel: null,
    camZoom: 1,
    camFocusX: 0.5,
    camFocusY: 0.55,
    hooksetZoomTimer: 0,
    nextLiveFeedIn: 14,
    liveFeedTimer: 0,
    guest: null,
    nextGuestIn: 6,
    jumpFish: null,
    nextJumpIn: 12,
    zhorTimer: 0,
    nextZhorIn: 75,
    school: {
      x: 0.48,
      y: 0.58,
      targetX: 0.48,
      targetY: 0.58,
      timer: 15,
      vx: 0,
      vy: 0,
      moving: 0,
    },
    npcLine: NPC_LINES[0],
    npcBubbleTimer: 5,
    toastTimer: 0,
    particles: [],
    ripples: [],
    rainDrops,
    leaves,
    dragonflies,
    lilies,
  };
}

export function getCatFriendship(save) {
  const xp = Math.max(0, Math.floor(save?.catFriendXp || 0));
  const thresholds = [0, 2, 5, 9, 14];
  const bonuses = [15, 17, 20, 22, 25];
  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
  }
  const nextNeed = level < 5 ? thresholds[level] : thresholds[4];
  const prevNeed = thresholds[level - 1];
  const bonusPct = bonuses[level - 1] || 15;
  return { level, maxLevel: 5, xp, prevNeed, nextNeed, bonusPct };
}

export function isWinterSeason(game) {
  return (SEASONS[game.save.seasonIndex] || SEASONS[1]).id === 'winter';
}

function getLocationWaterBounds(game) {
  const loc = LOCATIONS[game?.save?.selectedLocation] || LOCATIONS[0];
  return loc.water || { top: 0.44, bot: 0.88, tl: 0.14, tr: 0.86, bl: 0.14, br: 0.86 };
}

export function getHorizonY(game) {
  const wb = getLocationWaterBounds(game);
  return game.H * wb.top;
}

export function getNearWaterY(game) {
  const wb = getLocationWaterBounds(game);
  return game.H * wb.bot;
}

export function clampToWater(game, x, y, insetX = 0, insetTop = 0, insetBot = 0) {
  const wb = getLocationWaterBounds(game);
  const rawTopY = game.H * wb.top;
  const rawBotY = game.H * wb.bot;
  const topY = Math.min(rawBotY, rawTopY + insetTop);
  const botY = Math.max(topY, rawBotY - insetBot);
  const cy = Math.max(topY, Math.min(botY, y));
  const t = Math.max(0, Math.min(1, (cy - rawTopY) / Math.max(1, rawBotY - rawTopY)));
  const rawMinX = game.W * (wb.tl + (wb.bl - wb.tl) * t);
  const rawMaxX = game.W * (wb.tr + (wb.br - wb.tr) * t);
  const midX = (rawMinX + rawMaxX) * 0.5;
  const minX = Math.min(midX, rawMinX + insetX);
  const maxX = Math.max(midX, rawMaxX - insetX);
  const cx = Math.max(minX, Math.min(maxX, x));
  return { x: cx, y: cy };
}

export function getRodBaseAndTip(game) {
  const tackle = TACKLES[game.save.tackleIndex] || TACKLES[0];
  const tiltShift = (game.smoothTilt || 0) * 52;
  const elapsed = game.elapsed || 0;

  // Плавное живое дыхание рук рыболова
  const breathX = Math.sin(elapsed * 1.15) * 1.8;
  const breathY = Math.cos(elapsed * 1.55) * 2.1;

  // Замах при зарядке заброса (charging) с лёгким дрожанием от напряжения
  const chargePull = game.state === 'charging' ? (game.chargePower || 0) : 0;
  const chargeShakeX = chargePull > 0.4 ? Math.sin(elapsed * 34) * (chargePull - 0.4) * 3.5 : 0;

  // Хлёсткий заброс вперёд с выраженной затухающей пружинистой вибрацией кончика
  let whipX = chargeShakeX;
  let whipY = 0;
  if ((game.castWhipTimer || 0) > 0) {
    const wt = game.castWhipTimer / 0.55;
    const spring = Math.sin((1 - wt) * Math.PI * 4.2) * wt * wt;
    whipX += spring * 24;
    whipY += -spring * 32;
  }

  // Живая упругая отдача в руку при сильном натяжении/рывке рыбы
  if (game.state === 'fighting' && (game.tension || 0) > 45) {
    const throb = ((game.tension || 0) - 45) / 55;
    whipX += Math.sin(elapsed * 22) * throb * 3.6;
    whipY += Math.cos(elapsed * 19) * throb * 2.8;
  }

  // Сочный рывок вверх при подсечке
  let jerkY = 0;
  let jerkX = 0;
  if ((game.hooksetJerkTimer || 0) > 0) {
    const jt = game.hooksetJerkTimer / 0.24;
    const kick = Math.sin(jt * Math.PI);
    jerkY = -kick * 36;
    jerkX = -kick * 10;
  }

  // Твичинг / вибрация при активной проводке спиннинга
  let spinX = 0;
  let spinY = 0;
  if (!isWinterSeason(game) && tackle.id === 'spinning' && game.state === 'waiting' && game.isRetrieving) {
    if (game.save.spinTempo === 'jerk') {
      spinX = Math.sin(elapsed * 11) * 9;
      spinY = Math.cos(elapsed * 11) * 7;
    } else if (game.save.spinTempo === 'step') {
      const cyc = (elapsed * 1.4) % 1;
      spinY = cyc < 0.5 ? -Math.sin((cyc / 0.5) * Math.PI) * 7 : 1.5;
      spinX = Math.sin(elapsed * 5) * 2.5;
    } else {
      spinY = Math.sin(elapsed * 18) * 1.6;
    }
  }

  const baseX = game.W * 0.56 + (game.smoothTilt || 0) * 14 + breathX * 0.35;
  const baseY = game.H * 0.99 + breathY * 0.25;

  if (isWinterSeason(game)) {
    const straightTipX = (game.iceHole ? game.iceHole.x * game.W : game.W * 0.46) + tiltShift * 0.45 + breathX;
    const straightTipY = (game.iceHole ? game.iceHole.y * game.H - 42 : game.H * 0.68) + jerkY * 0.5;
    const bendPx = Math.max(0, game.rodBend || 0) * 24;
    const ang = Math.atan2(straightTipY - baseY, straightTipX - baseX);
    const nx = Math.cos(ang + Math.PI * 0.5);
    const ny = Math.sin(ang + Math.PI * 0.5);
    return {
      baseX,
      baseY,
      straightTipX,
      straightTipY,
      tipX: straightTipX + nx * bendPx,
      tipY: straightTipY + ny * bendPx,
      bendPx,
    };
  }

  const lenMult = tackle.id === 'float' ? 1.0 : (tackle.id === 'spinning' ? 0.84 : 0.92);
  const quiverX = tackle.id === 'feeder' && game.state === 'bite'
    ? Math.sin(elapsed * 38) * 7.5
    : 0;
  const quiverY = tackle.id === 'feeder' && game.state === 'bite'
    ? Math.abs(Math.sin(elapsed * 38)) * 4.5
    : 0;

  // Дрожь кончика при вываживании (особенно в рывках и при травлении фрикциона)
  const fightTremble = game.state === 'fighting'
    ? Math.sin(elapsed * (game.dragSlipping ? 34 : 18)) * (game.dartActive ? 4.2 : 1.9)
    : 0;

  // Параболический пружинный прогиб бланка (поддерживает и лёгкий замах назад < 0, и хлыст вперёд > 0)
  const bendAmt = Number.isFinite(game.rodBend) ? game.rodBend : 0;
  const bendPx = bendAmt * 50 + (game.dartActive ? 10 : 0) + (tackle.id === 'feeder' && game.state === 'bite' ? 8 : 0);

  const straightTipX =
    game.W * (0.45 + (1 - lenMult) * 0.04) +
    tiltShift +
    breathX +
    whipX +
    jerkX +
    spinX -
    chargePull * 24 +
    quiverX +
    fightTremble * 0.55;
  const straightTipY =
    game.H * (0.44 + (1 - lenMult) * 0.09) +
    breathY +
    whipY +
    jerkY +
    spinY -
    chargePull * 18 +
    quiverY +
    fightTremble;

  const rodAngle = Math.atan2(straightTipY - baseY, straightTipX - baseX);
  const nx = Math.cos(rodAngle + Math.PI * 0.5);
  const ny = Math.sin(rodAngle + Math.PI * 0.5);

  return {
    baseX,
    baseY,
    straightTipX,
    straightTipY,
    tipX: straightTipX + nx * bendPx,
    tipY: straightTipY + ny * bendPx,
    bendPx,
  };
}

export function triggerShake(game, amp = 5, duration = 0.25) {
  game.shakeAmp = Math.max(game.shakeAmp, amp);
  game.shakeTime = Math.max(game.shakeTime, duration);
}

export function addFloatingText(game, text, x, y, color = '#fde68a') {
  game.floatingTexts.push({
    text,
    x,
    y,
    vy: -36,
    life: 1.45,
    maxLife: 1.45,
    color,
  });
}

export function showToast(game, msg) {
  game.ui.toast.textContent = msg;
  game.ui.toast.classList.remove('hidden');
  game.toastTimer = 2.4;
}

export function npcSay(game, text, dur = 4.5) {
  game.npcLine = text;
  game.npcBubbleTimer = dur;
}

export function xpNeed(lvl) {
  const n = Math.max(1, lvl);
  return Math.round(20 + (n - 1) * 25 + Math.pow(n - 1, 1.4) * 8);
}

export function addXp(game, amount) {
  const { save } = game;
  save.xp += amount;
  while (save.xp >= xpNeed(save.level)) {
    save.xp -= xpNeed(save.level);
    save.level += 1;
    save.coins += 30;
    if (save.level === 3) {
      showToast(game, 'Уровень 3! +30 сер. • Открыт Спиннинг (+ Блесна)!');
    } else if (save.level === 5) {
      showToast(game, 'Уровень 5! +30 сер. • Открыта Донка (фидер)!');
    } else {
      showToast(game, `Уровень ${save.level}! +30 сер. • +1 очко навыка`);
    }
    addFloatingText(game, `LEVEL ${save.level}!`, game.W * 0.5, game.H * 0.34, '#34d399');
  }
}

export function updateHud(game) {
  const { save, ui } = game;
  ui.hudCoins.textContent = String(save.coins);
  ui.hudRecord.textContent = save.record ? `${save.record.weight.toFixed(2)} кг` : '—';
  ui.hudLevel.textContent = `Lv.${save.level}`;
  const need = xpNeed(save.level);
  ui.hudXpText.textContent = `${save.xp}/${need}`;
  ui.hudXpFill.style.width = `${Math.min(100, (save.xp / need) * 100)}%`;
  const soundImgSrc = save.soundOn ? './ui/icons/sound-on.png' : './ui/icons/sound-off.png';
  if (ui.btnSound && ui.btnSound.dataset.src !== soundImgSrc) {
    ui.btnSound.dataset.src = soundImgSrc;
    ui.btnSound.innerHTML = `<img class="hud-brass-img" src="${soundImgSrc}" alt="Звук" />`;
  }
  const soundLbl = el('sound-status-lbl');
  if (soundLbl) soundLbl.textContent = save.soundOn ? 'Включён' : 'Выключен';
  const hapticsOn = save.hapticsOn !== false;
  const hapticsLbl = el('haptics-status-lbl');
  if (hapticsLbl) hapticsLbl.textContent = hapticsOn ? 'Включена (поклёвка, подсечка, трофей)' : 'Выключена';
  const btnHaptics = el('btn-haptics');
  if (btnHaptics) btnHaptics.textContent = hapticsOn ? 'Вкл' : 'Выкл';

  const bait = BAITS[save.selectedBait] || BAITS.worm;
  ui.baitIcon.innerHTML = bait.icon;
  ui.baitLabel.textContent = bait.name;
  if (ui.baitBadge) {
    ui.baitBadge.textContent = BASE_BAITS.includes(bait.id) ? '∞' : String(Math.max(0, save.baitCounts[bait.id] || 0));
  }

  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];
  const isWinter = isWinterSeason(game);
  ui.tackleIcon.innerHTML = tackle.icon;
  ui.tackleLabel.textContent = isWinter ? 'Зимняя' : tackle.name;
  if (ui.btnTempo) {
    ui.btnTempo.classList.toggle('hidden', isWinter || tackle.id !== 'spinning');
    const tempoLabels = {
      steady: 'Проводка: Ровная',
      step: 'Проводка: Ступенька',
      jerk: 'Проводка: Твичинг',
    };
    ui.btnTempo.textContent = tempoLabels[save.spinTempo] || tempoLabels.steady;
  }
  if (ui.btnSonarScan) {
    const canSonar = !isWinter && (save.hasBoat || save.hasSonar);
    ui.btnSonarScan.classList.toggle('hidden', !canSonar);
    if (canSonar) {
      if ((game.sonarScanTimer || 0) > 0) {
        ui.btnSonarScan.textContent = `📡 Скан · ${Math.ceil(game.sonarScanTimer)}с`;
        ui.btnSonarScan.disabled = true;
      } else if ((game.sonarCooldown || 0) > 0) {
        ui.btnSonarScan.textContent = `📡 ${Math.ceil(game.sonarCooldown)}с`;
        ui.btnSonarScan.disabled = true;
      } else {
        ui.btnSonarScan.textContent = '📡 Эхолот';
        ui.btnSonarScan.disabled = false;
      }
    }
  }
  const btnDepth = el('btn-depth');
  if (btnDepth) {
    btnDepth.classList.toggle('hidden', isWinter || tackle.id !== 'float');
  }
  const depthLbl = el('depth-label');
  if (depthLbl) depthLbl.textContent = `${save.floatDepthCm || 150} см`;

  const drag = DRAG_LEVELS[save.dragIndex] || DRAG_LEVELS[1];
  const dragImg = save.dragIndex === 0 ? './ui/icons/drag-low.png' : (save.dragIndex === 2 ? './ui/icons/drag-high.png' : './ui/icons/drag-mid.png');
  if (ui.dragIcon && ui.dragIcon.dataset.src !== dragImg) {
    ui.dragIcon.dataset.src = dragImg;
    ui.dragIcon.innerHTML = `<img class="drag-img" src="${dragImg}" alt="${drag.name}" />`;
  }
  ui.dragLabel.textContent = `${drag.name} ${drag.pct}%`;
  ui.dragLabel.style.color = drag.color;

  const activeChum = getChumModel(save.selectedChum);
  const chumCount = (save.chumCounts && save.chumCounts[activeChum.id]) || 0;
  if (ui.chumIcon && ui.chumIcon.dataset.src !== activeChum.icon) {
    ui.chumIcon.dataset.src = activeChum.icon;
    ui.chumIcon.innerHTML = `<img class="hud-photo-icon" src="${activeChum.icon}" onerror="this.onerror=null;this.src='./ui/icons/chum.png'" alt="${activeChum.name}" />`;
  }
  if (ui.chumLabel) {
    ui.chumLabel.textContent = chumCount > 0 ? `×${chumCount}` : 'Купить';
    ui.chumLabel.style.color = chumCount > 0 ? '#fde68a' : '#fca5a5';
  }

  const season = SEASONS[save.seasonIndex] || SEASONS[1];

  if (ui.zhorPill) {
    const active = game.zhorTimer > 0;
    ui.zhorPill.classList.toggle('hidden', !active);
    if (active) {
      const s = Math.ceil(game.zhorTimer);
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      ui.zhorPill.textContent = `🔥 ЖОР ×2 · ${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
  }
  if (ui.rainbowPill) {
    const rbActive = (game.rainbowTimer || 0) > 0;
    ui.rainbowPill.classList.toggle('hidden', !rbActive);
    if (rbActive) {
      ui.rainbowPill.classList.toggle('shifted', game.zhorTimer > 0);
      const s = Math.ceil(game.rainbowTimer);
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      ui.rainbowPill.textContent = `🌈 После дождя · +20% трофей · ${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
  }
  const catLuckLeftMs = Math.max(0, (save.catLuckUntil || 0) - Date.now());
  const catLuckOn = catLuckLeftMs > 0;
  if (ui.catLuckPill) {
    ui.catLuckPill.classList.toggle('hidden', !catLuckOn);
    if (catLuckOn) {
      const shifts = (game.zhorTimer > 0 ? 1 : 0) + ((game.rainbowTimer || 0) > 0 ? 1 : 0);
      ui.catLuckPill.classList.toggle('shift-1', shifts === 1);
      ui.catLuckPill.classList.toggle('shift-2', shifts >= 2);
      const s = Math.ceil(catLuckLeftMs / 1000);
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      const cf = getCatFriendship(save);
      ui.catLuckPill.textContent = `🐱 Удача кота (Ур.${cf.level}) · +${cf.bonusPct}% · ${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
  }
  const homeCatImg = el('home-cat-img');
  const homeCatBubble = el('home-cat-bubble');
  const dNow = new Date();
  const todayStr = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;
  const catFedToday = save.catFedDate === todayStr;
  if (homeCatImg) {
    const wantSrc = (catLuckOn || catFedToday) ? './wildlife/cat_happy.png' : './wildlife/cat_idle.png';
    if (homeCatImg.getAttribute('src') !== wantSrc) homeCatImg.setAttribute('src', wantSrc);
  }
  if (homeCatBubble) {
    homeCatBubble.textContent = catLuckOn ? '💛' : (catFedToday ? '✨' : '🐟');
  }

  const noteBtn = el('btn-home-note');
  if (noteBtn) {
    const unread = save.oldManNoteDate !== todayStr;
    noteBtn.classList.toggle('unread', unread);
    const dot = el('home-note-dot');
    if (dot) dot.classList.toggle('hidden', !unread);
  }

  const fcPill = el('friend-challenge-pill');
  const fcTxt = el('friend-challenge-text');
  if (fcPill) {
    const fc = save.friendChallenge;
    fcPill.classList.toggle('hidden', !fc);
    if (fc && fcTxt) {
      const sp = FISH_SPECIES.find((f) => f.id === fc.fishId);
      fcTxt.textContent = `⚔️ ${fc.fromName}: ${sp ? sp.name : fc.fishId} > ${Number(fc.targetWeight).toFixed(2)} кг (+100 сер.)`;
    }
  }
  if (ui.rodpodPill) {
    const showPod = !!save.hasRodPod && !isWinterSeason(game);
    ui.rodpodPill.classList.toggle('hidden', !showPod);
    if (showPod) {
      const bellHtml = '<img class="pill-bell-icon" src="./ui/icons/bell.png" alt="" />';
      if (!game.rodPod) {
        ui.rodpodPill.innerHTML = `${bellHtml}<span>Поставить донку</span>`;
        ui.rodpodPill.classList.remove('biting');
      } else if (game.rodPod.state === 'bite') {
        ui.rodpodPill.innerHTML = `${bellHtml}<span>КЛЮЁТ НА ДОНКУ! Подсечь!</span>`;
        ui.rodpodPill.classList.add('biting');
      } else {
        ui.rodpodPill.innerHTML = `${bellHtml}<span>2-я донка ждёт...</span>`;
        ui.rodpodPill.classList.remove('biting');
      }
    }
  }
  const TUTORIAL_STEPS = [
    {
      title: '1/5 · Первый заброс',
      desc: 'Тапните прямо по воде (лучше в круги стайки!) или зажмите кнопку «ЗАБРОС».',
    },
    {
      title: '2/5 · Подсечка и вываживание',
      desc: 'Дождитесь уверенной поклёвки, жмите «ПОДСЕЧКА», затем держите «ТЯНУТЬ» и уводите палец против рывков.',
    },
    {
      title: '3/5 · Глубина поплавка',
      desc: 'Нажмите «150 см» слева: донная рыба (лещ, карась, линь) берёт у дна, а краснопёрка — у поверхности.',
    },
    {
      title: '4/5 · Прикормите точку',
      desc: 'У вас есть 3 прикормки! Нажмите на пачку слева и бросьте шар в воду — клёв ускорится и подтянет стайку.',
    },
    {
      title: '5/5 · Продажа на Рынке (+50 сер.)',
      desc: 'Вернитесь в Избу (🏠 вверху справа) и откройте «Садок / Рынок», чтобы продать улов или сдать Спецзаказ!',
    },
  ];
  const tutStep = Math.max(0, Math.min(5, save.tutorialStep || 0));
  const showTut = !save.tutorialDone && tutStep < TUTORIAL_STEPS.length;
  if (ui.tutorialBanner) {
    ui.tutorialBanner.classList.toggle('hidden', !showTut);
    if (showTut) {
      const tTitle = el('tutorial-title');
      const tDesc = el('tutorial-desc');
      if (tTitle) tTitle.textContent = TUTORIAL_STEPS[tutStep].title;
      if (tDesc) tDesc.textContent = TUTORIAL_STEPS[tutStep].desc;
    }
  }
  const bDepthTut = el('btn-depth');
  if (bDepthTut) bDepthTut.classList.toggle('tut-pulse', showTut && tutStep === 2);
  if (ui.btnChum) ui.btnChum.classList.toggle('tut-pulse', showTut && tutStep === 3);
  if (ui.btnHome) ui.btnHome.classList.toggle('tut-pulse', showTut && tutStep === 4);
  const bHomeMktTut = el('btn-home-market');
  if (bHomeMktTut) bHomeMktTut.classList.toggle('tut-pulse', showTut && tutStep === 4);

  // Синхронизация главного экрана «Изба рыболова»
  const homeLvl = el('home-level');
  if (homeLvl) homeLvl.textContent = String(save.level);
  const homeUser = el('home-user-name');
  if (homeUser) homeUser.textContent = (game.vkUser && game.vkUser.name) || 'Рыболов';
  const homeAvatar = el('home-avatar-img');
  if (homeAvatar && game.vkUser && game.vkUser.avatar && homeAvatar.dataset.src !== game.vkUser.avatar) {
    homeAvatar.dataset.src = game.vkUser.avatar;
    homeAvatar.src = game.vkUser.avatar;
  }
  const homeProfileVip = el('home-profile-vip');
  const vipOn = isVipActive(save);
  if (homeProfileVip) homeProfileVip.classList.toggle('active', vipOn);
  const homeLoc = el('home-loc-name');
  if (homeLoc) {
    const locObj = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
    homeLoc.textContent = locObj.name;
  }
  const homeXpFill = el('home-xp-fill');
  if (homeXpFill) homeXpFill.style.width = `${Math.min(100, (save.xp / need) * 100)}%`;
  const homeXpText = el('home-xp-text');
  if (homeXpText) homeXpText.textContent = `${save.xp} / ${need} XP`;
  const homeCoins = el('home-coins');
  if (homeCoins) homeCoins.textContent = String(save.coins);
  const homeGold = el('home-gold');
  if (homeGold) homeGold.textContent = String(save.gold || 0);
  const btnHomeSettings = el('btn-home-settings');
  if (btnHomeSettings && !btnHomeSettings.dataset.init) {
    btnHomeSettings.dataset.init = '1';
    btnHomeSettings.innerHTML = '<img class="hud-brass-img" src="./ui/icons/settings.png" alt="Настройки" />';
  }

  const passProg = getSeasonPassProgress(save);
  const passLvl = passProg.level;
  const homePassLvl = el('home-pass-lvl');
  if (homePassLvl) homePassLvl.textContent = `ур. ${passLvl}`;
  const homePassFill = el('home-pass-fill');
  if (homePassFill) homePassFill.style.width = `${passProg.pct}%`;
  const homePassSub = el('home-pass-sub');
  if (homePassSub) {
    homePassSub.textContent = passLvl >= passProg.maxLevel
      ? 'Ур. 30 · Улов сезона!'
      : `${passProg.curInLvl} / ${passProg.needInLvl} очков`;
  }

  let unclaimedPass = passProg.bonusAvail || 0;
  for (const row of SEASON_PASS_LEVELS) {
    if (row.level <= passLvl) {
      if (!(save.seasonPassClaimedFree || []).includes(row.level)) unclaimedPass++;
      if (save.seasonPassPremium && !(save.seasonPassClaimedPro || []).includes(row.level)) unclaimedPass++;
    }
  }
  const passDot = el('home-pass-dot');
  if (passDot) {
    passDot.classList.toggle('hidden', unclaimedPass === 0);
    passDot.textContent = String(unclaimedPass);
  }

  const starterBtn = el('btn-home-starter');
  if (starterBtn) starterBtn.classList.toggle('hidden', !!save.starterPackBought);

  const vipLbl = el('home-vip-lbl');
  if (vipLbl) vipLbl.textContent = vipOn ? 'VIP ✓' : 'VIP';

  const albumLbl = el('home-album-lbl');
  if (albumLbl) {
    const opened = FISH_SPECIES.filter((sp) => !!save.encyclopedia[sp.id]).length;
    albumLbl.textContent = `${opened}/${FISH_SPECIES.length}`;
  }
  const keepLbl = el('home-keep-lbl');
  if (keepLbl) {
    keepLbl.textContent = `Садок ${(save.keepnet || []).length}/${getKeepnetCap(save)}`;
  }
  const qDot = el('home-quests-dot');
  if (qDot) {
    const claimed = save.claimedAchievements || [];
    const hasReadyAch = ACHIEVEMENTS.some((a) => a.getVal(save) >= a.target && !claimed.includes(a.id));
    qDot.classList.toggle('hidden', !hasReadyAch);
  }
  const mktDot = el('home-market-dot');
  if (mktDot) {
    const nowTs = Date.now();
    const hasSmokedReady = Array.isArray(save.smokerSlots) && save.smokerSlots.some((s) => s && (s.readyAt || 0) <= nowTs);
    mktDot.classList.toggle('hidden', !hasSmokedReady);
  }
  const wkPill = el('home-weekend-pill');
  if (wkPill) {
    wkPill.classList.toggle('hidden', !isWeekendEvent());
  }

  // Трофейная табличка на стене избы (главный рекорд игрока)
  const trophyImg = el('home-trophy-img');
  const trophyEmpty = el('home-trophy-empty');
  const trophyPlate = el('home-trophy-plate');
  if (trophyImg && trophyEmpty && trophyPlate) {
    if (save.record && save.record.id) {
      const src = `./fish/${save.record.id}.png`;
      if (trophyImg.dataset.src !== src) {
        trophyImg.dataset.src = src;
        trophyImg.src = src;
      }
      trophyImg.classList.remove('hidden');
      trophyEmpty.classList.add('hidden');
      trophyPlate.textContent = `${save.record.weight.toFixed(2)} кг`;
    } else {
      trophyImg.classList.add('hidden');
      trophyEmpty.classList.remove('hidden');
      trophyPlate.textContent = '—';
    }
  }
}

export function setActionUI(game) {
  const { ui, state, maxDist, fishDist, save } = game;
  if (!ui.btnAction) return;
  ui.btnAction.classList.remove('bite', 'reel');

  const isWinter = isWinterSeason(game);
  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];

  const isFighting = state === 'fighting';
  const dualBars = el('dual-load-bars');
  if (dualBars) dualBars.classList.toggle('hidden', !isFighting);

  const wiPill = el('water-info-pill');
  if (wiPill) {
    const showInfo = !isWinter && (state === 'waiting' || state === 'bite' || state === 'fighting');
    wiPill.classList.toggle('hidden', !showInfo);
    if (showInfo) {
      const wt = el('wi-temp');
      const wd = el('wi-depth');
      const wp = el('wi-press');
      const ww = el('wi-warn');
      const tempVal = typeof game.waterTempC === 'number' ? game.waterTempC : 15;
      const depthM = ((game.spotDepthCm || 200) / 100).toFixed(2);
      const pressMm = typeof game.pressureMm === 'number' ? game.pressureMm : 756;
      if (wt) wt.textContent = `${tempVal > 0 ? '+' : ''}${tempVal}°C`;
      if (wd) wd.textContent = `${depthM} м`;
      if (wp) wp.textContent = `${pressMm} мм`;
      if (ww) ww.classList.toggle('hidden', !(tackle.id === 'float' && game.bobberLying));
    }
  }

  if (ui.tensionArcSvg) {
    ui.tensionArcSvg.classList.toggle('hidden', !isFighting);
    if (!isFighting) ui.tensionArcSvg.classList.remove('danger-glow');
  }
  if (ui.actionDist) {
    ui.actionDist.classList.toggle('hidden', !isFighting);
  }
  if (ui.hintPill && !isFighting) {
    ui.hintPill.style.color = '';
    ui.hintPill.classList.remove('blink-slip');
  }
  if (ui.btnTiltLeft) {
    ui.btnTiltLeft.classList.toggle('hidden', !isFighting);
    if (!isFighting) ui.btnTiltLeft.classList.remove('counter-pulse', 'active');
  }
  if (ui.btnTiltRight) {
    ui.btnTiltRight.classList.toggle('hidden', !isFighting);
    if (!isFighting) ui.btnTiltRight.classList.remove('counter-pulse', 'active');
  }

  if (state === 'idle') {
    ui.actionIcon.innerHTML = isWinter ? SVG_ICONS.actIce : SVG_ICONS.actCast;
    ui.actionText.textContent = isWinter ? 'ЛУНКА' : 'ЗАБРОС';
    ui.hintPill.textContent = isWinter
      ? 'Тапните по льду, чтобы пробурить лунку, или жмите «ЛУНКА»'
      : 'Тапните по воде или удерживайте «ЗАБРОС» / Пробел';
    ui.btnNet.classList.add('hidden');
  } else if (state === 'charging') {
    ui.actionIcon.innerHTML = SVG_ICONS.actPower;
    ui.actionText.textContent = 'БРОСОК';
    ui.hintPill.textContent = 'Отпустите, чтобы забросить';
    ui.btnNet.classList.add('hidden');
  } else if (state === 'casting') {
    ui.actionIcon.innerHTML = SVG_ICONS.actCast;
    ui.actionText.textContent = 'ЛЕТИТ';
    ui.hintPill.textContent = 'Снасть летит в воду...';
    ui.btnNet.classList.add('hidden');
  } else if (state === 'waiting') {
    if (!isWinter && tackle.id === 'spinning') {
      ui.btnAction.classList.add('reel');
      ui.actionIcon.innerHTML = SVG_ICONS.actReel;
      ui.actionText.textContent = 'ПРОВОДКА';
      ui.hintPill.textContent = `Удерживайте «ПРОВОДКА» / Пробел (${fishDist.toFixed(1)} м)`;
    } else {
      ui.actionIcon.innerHTML = SVG_ICONS.actReel;
      ui.actionText.textContent = 'ВЫМОТАТЬ';
      ui.hintPill.textContent = isWinter
        ? 'Мормышка в лунке — ждите поклёвку...'
        : `Ждите поклёвку... (${maxDist.toFixed(1)} м)`;
    }
    ui.btnNet.classList.add('hidden');
  } else if (state === 'bite') {
    ui.btnAction.classList.add('bite');
    ui.actionIcon.innerHTML = SVG_ICONS.actBite;
    ui.actionText.textContent = 'ПОДСЕЧЬ!';
    ui.hintPill.textContent = 'Клюёт! Жмите «ПОДСЕЧЬ!» или Пробел';
    ui.btnNet.classList.add('hidden');
  } else if (state === 'fighting') {
    ui.btnAction.classList.add('reel');
    ui.actionIcon.innerHTML = SVG_ICONS.actReel;
    ui.actionText.textContent = 'ТЯНУТЬ';
    ui.hintPill.textContent = '● Тяните!';
    ui.hintPill.style.color = '#34d399';
    if (ui.actionDist) ui.actionDist.textContent = `${fishDist.toFixed(1)} м`;
    ui.btnNet.classList.toggle('hidden', !(maxDist > 0 && fishDist / maxDist <= 0.22));
  }
}

export function resetToIdle(game, toastMsg) {
  game.state = 'idle';
  game.isReeling = false;
  game.isRetrieving = false;
  game.playerTilt = 0;
  game.dartActive = false;
  game.dartCueTime = 0;
  game.dartParried = false;
  game.currentFish = null;
  game.nibbleTimer = 0;
  game.didNibble = false;
  game.spinPauseWindow = 0;
  game.tension = 0;
  game.rodBend = 0;
  setActionUI(game);
  updateHud(game);
  if (toastMsg) showToast(game, toastMsg);
}
