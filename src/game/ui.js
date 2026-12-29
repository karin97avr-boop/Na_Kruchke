import {
  ACHIEVEMENTS,
  ANGLER_RANKS,
  BAITS,
  BAIT_CATEGORIES,
  BAIT_ORDER,
  BASE_BAITS,
  CHALLENGE_POOL,
  DAILY_REWARDS,
  DRAG_LEVELS,
  FISH_SPECIES,
  LINE_MODELS,
  LOCATIONS,
  MORPHS,
  MYSTERY_POOLS,
  PROFILE_SKILLS,
  PROFILE_TITLES,
  QUEST_POOL,
  RANK_EXAMS,
  RARITY,
  REEL_MODELS,
  ROD_MODELS,
  SEASONS,
  SHOP_BAITS,
  TACKLES,
  TOURNAMENT_MODES,
  getFeederModel,
  getHookModel,
  getLeaderModel,
  getLineModel,
  getReelModel,
  getRodModel,
  getTackleById,
  isTackleUnlocked,
} from '../data/config.js';
import {
  CATALOG_ACCESSORIES,
  CATALOG_CHUMS,
  CATALOG_FEEDERS,
  CATALOG_FLOATS,
  CATALOG_HOOKS,
  CATALOG_LEADERS,
  CATALOG_LINES,
  CATALOG_REELS,
  CATALOG_RODS,
  SHOP_CATS,
  getChumModel,
} from '../data/shopCatalog.js';
import { formatFishBehaviorSummary, getFishBehavior } from '../data/fishBehavior.js';
import { drawRealisticFish, drawTrophyStage } from '../render/fish.js';
import { closeModal, isAnyModalOpen, openModal } from '../systems/modals.js';
import { createSpecialOrder, ensureDailyMarket, ensureSpecialOrders, persistSave, resetSaveStorage } from '../systems/save.js';
import {
  addVkToFavorites,
  addVkToHomeScreen,
  allowVkNotifications,
  joinVkCommunity,
  parseIncomingChallenge,
  shareVkChallenge,
  shareVkStory,
  shareVkWallPost,
  showVkInviteBox,
  showVkLeaderboard,
  tapticImpact,
  VK_COMMUNITY_GROUP_ID,
} from '../systems/vkBridge.js';
import {
  FREE_AD_TIERS,
  getCurrentSeasonMeta,
  getKeepnetCap,
  getSeasonPassLevel,
  getSeasonPassProgress,
  GOLD_PACKS,
  isVipActive,
  isVkEnvironment,
  maybeShowInterstitialAd,
  purchaseVkProduct,
  SEASON_PASS_BONUS_MAX,
  SEASON_PASS_BONUS_STEP,
  SEASON_PASS_LEVELS,
  SEASON_PASS_MAX_LEVEL,
  showRewardedAd,
  SILVER_PACKS,
  VIP_PLANS,
  VK_PRODUCTS,
} from '../systems/vkPayments.js';
import {
  addRipple,
  addSplash,
  awardSeasonPassPoints,
  computeSpotDepthCm,
  ensurePassDailyCounters,
  executeCastToPoint,
  findSmallestKeepnetIndex,
  getBiteForecast,
  getLocationMastery,
  getRankDiscountMult,
  getTournamentStandings,
  releaseFromKeepnet,
  hasAnyBait,
  hookFish,
  onCatchSuccess,
  pickBestBaitForTackle,
  resolvePendingCatch,
  startDuel,
  startNightHunt,
  startTournament,
  throwChumToPoint,
  toggleRodPod,
  triggerNetScoop,
  triggerSonarScan,
  updateTournamentPill,
} from './fishing.js';
import {
  el,
  getCatFriendship,
  getHorizonY,
  getNearWaterY,
  isWinterSeason,
  resetToIdle,
  setActionUI,
  showToast,
  updateHud,
} from './state.js';

export function createUIController(game, showErrorBanner) {
  const { ui } = game;
  const SILVER_ICO = '<img class="coin-ico" src="./ui/icons/silver.png" alt="сер." />';
  const GOLD_ICO = '<img class="coin-ico" src="./ui/icons/gold.png" alt="зол." />';
  let resetConfirmArmed = false;
  let shopCat = 'float_rods';
  let shopSelectedId = null;
  let dropBaitCat = 'all';

  function getSpeciesTip(sp) {
    if (!sp) return '';
    if (sp.id === 'taimen' || sp.id === 'arapaima' || sp.id === 'redtail_catfish') {
      return 'Крупный трофейный хищник! Берите прочную снасть, фрикцион «Норм/Слабо» и живца или крэнк.';
    }
    if (sp.id === 'omul') {
      return 'Любит холодную чистую воду Байкала — отлично идёт на мормышку, мотыля и вертушку.';
    }
    if (sp.diet === 'bottom_predator') {
      return 'Донный хищник — лучше всего клюёт ночью и в дождь на донку с выползком или живцом.';
    }
    if (sp.diet === 'salmonid') {
      return 'Предпочитает течение и прохладу — эффективны вертушка, воблер и крэнк на спиннинге.';
    }
    if (sp.diet === 'predator') {
      return 'Активный хищник — хорошо реагирует на спиннинг (проводка рывками), поппер, воблер или живца.';
    }
    if (sp.diet === 'carp') {
      return 'Крупная карповая рыба — прикормите точку и ловите на донку с бойлом, кукурузой или мастыркой.';
    }
    if (sp.diet === 'omnivore') {
      return 'Всеядная речная рыба — клюёт и на поплавок (хлеб, кукуруза, червь), и на мелкие вертушки/попперы.';
    }
    return 'Мирная рыба — забрасывайте прикормку и ловите на поплавок или донку.';
  }

  function equipOptimalSetupForSpecies(sp) {
    const { save } = game;
    const bh = getFishBehavior(sp.id);
    const notes = [];

    // 1. Выбор локации (оставляем текущую, если вид там водится; иначе первую открытую)
    const curLoc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
    let targetLoc = curLoc;
    if (!sp.locs.includes(curLoc.id)) {
      const unlockedIdx = sp.locs
        .map((lid) => LOCATIONS.findIndex((l) => l.id === lid))
        .find((idx) => idx >= 0 && save.unlockedLocations.includes(idx));
      if (unlockedIdx !== undefined && unlockedIdx >= 0) {
        save.selectedLocation = unlockedIdx;
        targetLoc = LOCATIONS[unlockedIdx];
        notes.push(`📍 ${targetLoc.name}`);
      } else {
        const firstLoc = LOCATIONS.find((l) => l.id === sp.locs[0]);
        if (firstLoc) notes.push(`🔒 Откройте: ${firstLoc.name}`);
      }
    } else {
      notes.push(`📍 ${curLoc.name}`);
    }

    // 2. Поиск лучшей купленной наживки из любимых
    const ownedFavBaits = sp.baits
      .slice()
      .reverse()
      .filter((bid) => BAITS[bid] && (save.baitCounts[bid] || 0) > 0);
    const hasLureFav = ownedFavBaits.find((bid) => {
      const cat = BAITS[bid]?.cat;
      return (cat === 'spoons' && bid !== 'mormyshka') || cat === 'lures';
    });
    const hasRegularFav = ownedFavBaits.find((bid) => {
      const cat = BAITS[bid]?.cat;
      return cat === 'live' || cat === 'plant';
    });

    // 3. Выбор оптимальной открытой снасти (Спиннинг / Донка / Поплавок) + лучшего удилища
    const spinUnlocked = isTackleUnlocked(save, TACKLES[1]);
    const feederUnlocked = isTackleUnlocked(save, TACKLES[2]);
    const [dMin, dMax] = bh.depth || [0.3, 0.8];

    let chosenTackleIdx = 0; // Поплавок по умолчанию
    let chosenBait = null;
    if (sp.diet === 'predator' && spinUnlocked && hasLureFav) {
      chosenTackleIdx = 1;
      chosenBait = hasLureFav;
    } else if (dMin >= 0.78 && feederUnlocked && (hasRegularFav || !hasLureFav)) {
      chosenTackleIdx = 2;
      chosenBait = hasRegularFav || null;
    } else if (hasRegularFav) {
      chosenTackleIdx = 0;
      chosenBait = hasRegularFav;
    } else if (hasLureFav && spinUnlocked) {
      chosenTackleIdx = 1;
      chosenBait = hasLureFav;
    }

    save.tackleIndex = chosenTackleIdx;
    const chosenTackle = TACKLES[chosenTackleIdx] || TACKLES[0];
    const bestRodId = pickBestOwnedRodForTackle(save, chosenTackle.id);
    if (bestRodId) save.selectedRod = bestRodId;
    notes.push(`🎣 ${chosenTackle.name}`);

    if (chosenBait) {
      save.selectedBait = chosenBait;
      notes.push(`🪱 ${BAITS[chosenBait].name}`);
    } else {
      const recNames = sp.baits.slice(0, 2).map((bid) => BAITS[bid]?.name).filter(Boolean).join('/');
      if (recNames) notes.push(`купите: ${recNames}`);
    }

    // 4. Оптимальная глубина поплавка под горизонт вида и типичную глубину водоёма
    const locTypicalDepth = {
      bay: 220,
      river: 230,
      nightpond: 240,
      lake: 320,
      mountain: 270,
      karelia: 330,
      baikal: 380,
      amazon: 350,
      volga: 360,
      fjord: 420,
    }[targetLoc.id] || 240;
    const midFrac = Math.min(0.94, Math.max(0.15, (dMin + dMax) * 0.5));
    const optDepth = Math.max(30, Math.min(450, Math.round((locTypicalDepth * midFrac) / 10) * 10));
    save.floatDepthCm = optDepth;
    if (chosenTackle.id === 'float') notes.push(`📏 ${optDepth} см`);

    // 5. Подбор подходящей прикормки (если есть в запасе)
    const ownedChum = CATALOG_CHUMS.find(
      (c) => (save.chumCounts?.[c.id] || 0) > 0 && Array.isArray(c.targetSpecies) && c.targetSpecies.includes(sp.id)
    );
    if (ownedChum) {
      save.selectedChum = ownedChum.id;
    }

    persistSave(save);
    updateHud(game);
    closeModal(ui.catchModal);
    closeModal(ui.bagModal);
    showToast(game, `Снасть на «${sp.name}»: ${notes.join(' • ')}`);
  }

  function openSpeciesGuide(sp, enc = null) {
    const { save } = game;
    const primaryLoc = LOCATIONS.find((l) => l.id === sp.locs[0]) || LOCATIONS[0];
    const locChips = sp.locs
      .map((lid) => {
        const idx = LOCATIONS.findIndex((l) => l.id === lid);
        const loc = LOCATIONS[idx];
        if (!loc) return '';
        const unlocked = save.unlockedLocations.includes(idx);
        return `<span class="guide-chip${unlocked ? ' ok' : ''}">${loc.name}${unlocked ? '' : ' 🔒'}</span>`;
      })
      .join('');

    const baitChips = sp.baits
      .map((bid) => {
        const b = BAITS[bid];
        if (!b) return '';
        const has = (save.baitCounts[bid] || 0) > 0;
        return `<span class="guide-chip${has ? ' warm' : ''}">${b.name}</span>`;
      })
      .join('');

    const beh = formatFishBehaviorSummary(sp.id);
    const behaviorRows =
      `<div class="guide-sec"><div class="guide-lbl">Повадки вида</div>` +
      `<div class="guide-chips">` +
      `<span class="guide-chip">${beh.depthLabel}</span>` +
      `<span class="guide-chip">${beh.timesLabel}</span>` +
      `<span class="guide-chip">${beh.tempLabel}</span>` +
      `<span class="guide-chip">${beh.weatherLabel}</span>` +
      `<span class="guide-chip">${beh.distLabel}</span>` +
      `</div>` +
      `<div class="guide-tip" style="margin-top:5px;"><strong>Поклёвка:</strong> ${beh.biteLabel} • ${beh.cautiousLabel}</div>` +
      `</div>`;

    const isCaught = !!enc;
    openTrophyModal(
      {
        id: sp.id,
        name: sp.name,
        rarity: sp.rarity,
        morph: enc ? (enc.morph || 'normal') : 'normal',
        weight: enc ? enc.maxW : (sp.minW + sp.maxW) * 0.5,
        isGuide: true,
        isGuideCaught: isCaught,
        isTrophy: !!(enc && enc.trophy),
        guideWeightText: enc ? `Рекорд: ${enc.maxW.toFixed(2)} кг` : `Вес: ${sp.minW} – ${sp.maxW} кг`,
        guideMetaText: enc
          ? `Поймано: ${enc.count} шт. • Диапазон ${sp.minW}–${sp.maxW} кг`
          : 'Ещё не поймана • Справочник ихтиолога',
        guideHtml:
          `<div class="guide-sec"><div class="guide-lbl">Где водится</div><div class="guide-chips">${locChips}</div></div>` +
          `<div class="guide-sec"><div class="guide-lbl">Любимые приманки</div><div class="guide-chips">${baitChips}</div></div>` +
          behaviorRows +
          `<div class="guide-tip">${getSpeciesTip(sp)}</div>` +
          `<button type="button" id="btn-guide-equip" class="btn shop-buy-btn" style="width:100%;margin-top:4px;padding:7px 10px;font-size:11.5px;white-space:normal;line-height:1.2;">🎯 Подобрать снасть</button>`,
        guideSpecies: sp,
        locName: primaryLoc.name,
        tackleName: '',
        baitName: '',
        price: 0,
        xp: 0,
      },
      true
    );
  }

  function openTrophyModal(entry, isFromBag) {
    game.lastCaughtFish = entry;
    const morph = MORPHS[entry.morph || 'normal'] || MORPHS.normal;
    const isGuide = !!entry.isGuide;
    const needsChoice = !isFromBag && !isGuide && !entry.isSpecial && !!game.pendingCatch;

    const rarityKey = entry.isSpecial ? 'rare' : (entry.rarity || 'common');
    const rarityLabel = entry.isSpecial ? 'Находка' : (RARITY[entry.rarity]?.label || 'Обычная');
    if (ui.catchRarity) {
      ui.catchRarity.className = `catch-rarity-stamp rarity-${rarityKey}`;
      const span = ui.catchRarity.querySelector('span');
      if (span) span.textContent = rarityLabel;
      else ui.catchRarity.textContent = rarityLabel;
    }

    if (morph.label && !isGuide) {
      ui.catchMorphBadge.textContent = morph.label;
      ui.catchMorphBadge.classList.remove('hidden');
    } else {
      ui.catchMorphBadge.classList.add('hidden');
    }

    if (ui.catchFishName) ui.catchFishName.textContent = entry.name;
    const catchCard = ui.catchModal ? ui.catchModal.querySelector('.catch-card') : null;
    if (catchCard) {
      catchCard.classList.remove('catch-pop-in', 'catch-trophy-glow');
      void catchCard.offsetWidth;
      catchCard.classList.add('catch-pop-in');
      if (!isGuide && (entry.isTrophy || entry.isNewRecord || entry.isBoss)) {
        catchCard.classList.add('catch-trophy-glow');
      }
    }
    if (ui.catchFishWeight) {
      if (isGuide) {
        ui.catchFishWeight.textContent = entry.guideWeightText;
      } else if (entry.isSpecial) {
        ui.catchFishWeight.textContent = 'Находка';
      } else if (!isFromBag) {
        // Живой счётчик веса 0.00 -> X.XX кг
        const targetW = Number(entry.weight) || 0;
        const startAt = performance.now();
        const durMs = 460;
        const animId = (game._weightAnimId = (game._weightAnimId || 0) + 1);
        const tickWeight = (now) => {
          if (game._weightAnimId !== animId) return;
          const p = Math.min(1, (now - startAt) / durMs);
          const ease = 1 - Math.pow(1 - p, 3);
          ui.catchFishWeight.textContent = `${(targetW * ease).toFixed(2)} кг`;
          if (p < 1) requestAnimationFrame(tickWeight);
          else ui.catchFishWeight.textContent = `${targetW.toFixed(2)} кг`;
        };
        requestAnimationFrame(tickWeight);
      } else {
        ui.catchFishWeight.textContent = `${entry.weight.toFixed(2)} кг`;
      }
    }
    if (ui.catchGearText) {
      ui.catchGearText.textContent = isGuide
        ? entry.guideMetaText
        : `${entry.tackleName} • ${entry.baitName} • ${entry.locName}`;
    }
    if (ui.catchCompare) {
      const cmp = isGuide ? '' : (entry.compareText || '');
      ui.catchCompare.textContent = cmp;
      ui.catchCompare.classList.toggle('hidden', !cmp);
    }

    const guideBox = el('catch-guide-box');
    if (guideBox) {
      if (isGuide && entry.guideHtml) {
        guideBox.innerHTML = entry.guideHtml;
        guideBox.classList.remove('hidden');
        const eqBtn = el('btn-guide-equip');
        if (eqBtn && entry.guideSpecies) {
          eqBtn.addEventListener('click', () => equipOptimalSetupForSpecies(entry.guideSpecies));
        }
      } else {
        guideBox.innerHTML = '';
        guideBox.classList.add('hidden');
      }
    }

    const rewardsRow = el('catch-rewards-row');
    if (rewardsRow) rewardsRow.classList.toggle('hidden', isGuide);

    ui.catchPrice.textContent = entry.released
      ? 'Отпущено'
      : (needsChoice ? 'В садок → Рынок' : `+${entry.price} сер.`);
    ui.catchXp.textContent = `+${entry.xp} XP`;

    ui.catchFod.classList.toggle('hidden', isGuide || !entry.isFod);
    ui.catchNpcBonus.classList.toggle('hidden', isGuide || !entry.isNpcOrder);
    ui.catchTrophy.classList.toggle('hidden', isGuide || !entry.isTrophy);
    ui.catchNewRecord.classList.toggle('hidden', isGuide || !entry.isNewRecord);

    if (ui.btnCatchSell) {
      ui.btnCatchSell.classList.add('hidden');
    }
    if (ui.btnCatchRelease) {
      ui.btnCatchRelease.classList.toggle('hidden', !needsChoice);
      if (needsChoice) {
        ui.btnCatchRelease.textContent = `Отпустить (+${entry.releaseXp || Math.round(entry.xp * 2)} XP)`;
      }
    }
    if (ui.btnCatchKeep) {
      const keepCount = (game.save.keepnet || []).length;
      const keepCap = getKeepnetCap(game.save);
      const hasRoom = keepCount < keepCap;
      ui.btnCatchKeep.classList.toggle('hidden', !needsChoice);
      ui.btnCatchKeep.disabled = false;
      ui.btnCatchKeep.textContent = hasRoom
        ? `В садок (${keepCount}/${keepCap})`
        : `Заменить мелкую в садке (${keepCap}/${keepCap})`;
    }
    if (ui.btnCatchClose) {
      ui.btnCatchClose.classList.toggle('hidden', needsChoice);
      ui.btnCatchClose.textContent = isGuide ? 'Понятно' : (isFromBag ? 'Закрыть' : 'Забрать');
    }
    const shareRow = el('catch-share-row');
    const shareBtn = el('btn-catch-share');
    const storyBtn = el('btn-catch-story');
    const chalBtn = el('btn-catch-challenge');
    if (shareRow) {
      const canShare = !isGuide && !entry.isSpecial && (entry.isTrophy || entry.isNewRecord || isFromBag);
      shareRow.classList.toggle('hidden', !canShare);
      if (chalBtn) chalBtn.classList.toggle('hidden', !canShare);
      if (canShare) {
        const d = new Date();
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const hasBonus = game.save.lastShareRewardDate !== today;
        const hasChalBonus = game.save.lastChallengeShareDate !== today;
        const wallSvg = '<svg class="share-btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';
        const storySvg = '<svg class="share-btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
        const bonusHtml = hasBonus ? `<span class="share-bonus-pill">+50 ${SILVER_ICO}</span>` : '';
        const chalBonusHtml = hasChalBonus ? `<span class="share-bonus-pill">+50 ${SILVER_ICO}</span>` : '';
        if (shareBtn) shareBtn.innerHTML = `${wallSvg}<span>На стену</span>${bonusHtml}`;
        if (storyBtn) storyBtn.innerHTML = `${storySvg}<span>История</span>${bonusHtml}`;
        if (chalBtn) chalBtn.innerHTML = `<span>⚔️ Вызвать друга побить рекорд</span>${chalBonusHtml}`;
      }
    }

    const matchedLoc = LOCATIONS.find((l) => l.name === entry.locName) || LOCATIONS[game.save.selectedLocation] || LOCATIONS[0];
    const sp = FISH_SPECIES.find((f) => f.id === entry.id);
    let fishScale = 1.24;
    if (!isGuide && sp && typeof entry.weight === 'number') {
      const span = Math.max(0.1, sp.maxW - sp.minW);
      const rel = Math.max(0, Math.min(1.25, (entry.weight - sp.minW) / span));
      const absBonus = Math.max(0, Math.min(0.28, Math.log10(Math.max(0.15, entry.weight) / 0.25) * 0.14));
      fishScale = 0.96 + rel * 0.34 + absBonus + (entry.isTrophy ? 0.16 : 0);
      if (entry.isTrophy) fishScale = Math.max(fishScale, 1.52);
      fishScale = Math.max(0.95, Math.min(1.72, fishScale));
    }
    drawTrophyStage(
      ui.catchCanvas.getContext('2d'),
      ui.catchCanvas.width,
      ui.catchCanvas.height,
      entry.id,
      fishScale,
      entry.morph || 'normal',
      isGuide && !entry.isGuideCaught,
      matchedLoc.bgImage
    );

    const tagCard = ui.catchModal?.querySelector('.catch-tag-card');
    if (tagCard) {
      const celebrate = !isFromBag && !isGuide && !entry.isSpecial && (entry.isTrophy || entry.isNewRecord || entry.isNewSpecies);
      tagCard.classList.toggle('trophy-celebrate', celebrate);
      tagCard.querySelectorAll('.trophy-burst').forEach((n) => n.remove());
      if (celebrate) {
        const burst = document.createElement('div');
        burst.className = 'trophy-burst';
        for (let i = 0; i < 14; i++) {
          const dot = document.createElement('span');
          const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.25;
          const dist = 70 + Math.random() * 68;
          dot.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
          dot.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
          dot.style.setProperty('--d', `${(Math.random() * 0.12).toFixed(2)}s`);
          if (i % 3 === 0) dot.className = 'drop';
          burst.appendChild(dot);
        }
        tagCard.appendChild(burst);
        setTimeout(() => burst.remove(), 1250);
      }
    }

    openModal(ui.catchModal);
  }

  function flushPendingCatchIfClosed() {
    if (game.pendingCatch && ui.catchModal.classList.contains('hidden')) {
      resolvePendingCatch(game, 'keep');
    }
  }

  function onActionDown(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (isAnyModalOpen()) return;
    const isWinter = isWinterSeason(game);
    const tackle = TACKLES[game.save.tackleIndex] || TACKLES[0];

    if (game.state === 'idle') {
      if (!hasAnyBait(game.save)) {
        openBaitDropdown();
        showToast(game, 'Закончились все наживки! Купите в Лавке или накопайте червей за рекламу.');
        return;
      }
      if (isWinter) {
        executeCastToPoint(game, game.W * (0.42 + Math.random() * 0.16), game.H * (0.56 + Math.random() * 0.12));
        return;
      }
      game.state = 'charging';
      game.chargePower = 0.2;
      game.chargeDir = 1;
      setActionUI(game);
    } else if (game.state === 'waiting') {
      if (!isWinter && tackle.id === 'spinning') {
        game.isRetrieving = true;
      } else if (!isWinter && tackle.id === 'float' && game.nibbleTimer > 0) {
        addRipple(game, game.bobberX, game.bobberY, 10);
        resetToIdle(game, 'Рано! Рыба испугалась — ждите уверенной поклёвки!');
      } else {
        resetToIdle(game, 'Снасть вымотана');
      }
    } else if (game.state === 'bite') {
      hookFish(game);
    } else if (game.state === 'fighting') {
      game.isReeling = true;
    }
  }

  function onActionUp() {
    if (game.state === 'charging') {
      const hY = getHorizonY(game) + 18;
      const nY = getNearWaterY(game) - 16;
      const ty = nY - game.chargePower * (nY - hY);
      const tx = game.W * (0.38 + Math.random() * 0.28);
      executeCastToPoint(game, tx, ty);
    }
    game.isReeling = false;
    game.isRetrieving = false;
  }

  function renderLocationsModal() {
    const { save } = game;
    const locCoins = el('loc-coins-badge');
    if (locCoins) locCoins.textContent = `${save.coins} сер.`;
    let html = '';
    for (let i = 0; i < LOCATIONS.length; i++) {
      const loc = LOCATIONS[i];
      const unlocked = save.unlockedLocations.includes(i);
      const selected = save.selectedLocation === i;
      const actionHtml = selected
        ? '<span class="shop-owned-tag">Выбрано</span>'
        : (unlocked
          ? `<button type="button" class="btn shop-equip-btn" data-select-loc="${i}">Выбрать</button>`
          : `<button type="button" class="btn shop-buy-btn" data-unlock-loc="${i}">${loc.cost} сер.</button>`);
      const mastery = getLocationMastery(save, loc.id);
      const masteryBadge = mastery.completed
        ? '<span class="cat-tag" style="background:rgba(217,146,28,0.22);color:#8c5308;">🏅 Мастер +10% вес</span>'
        : `<span class="cat-tag">Виды ${mastery.caught}/${mastery.total}</span>`;
      html += `<div class="list-item"><div class="shop-item-main"><span class="loc-thumb"><img src="${loc.bgImage}" alt="${loc.name}" loading="lazy" /></span><div class="shop-item-info"><div class="shop-item-title"><span>${loc.name}</span><span class="cat-tag">×${loc.mult.toFixed(2)}</span></div><div class="shop-item-desc">${loc.bonus}</div><div style="margin-top:3px;">${masteryBadge}</div></div></div>${actionHtml}</div>`;
    }
    ui.locList.innerHTML = html;

    ui.locList.querySelectorAll('[data-select-loc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-select-loc'));
        if (!save.unlockedLocations.includes(idx)) return;
        save.selectedLocation = idx;
        game.iceHole = null;
        persistSave(save);
        updateHud(game);
        closeModal(ui.locModal);
        showToast(game, `Локация: ${LOCATIONS[idx].name}`);
      });
    });

    ui.locList.querySelectorAll('[data-unlock-loc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-unlock-loc'));
        const loc = LOCATIONS[idx];
        if (!loc || save.unlockedLocations.includes(idx)) return;
        if (save.coins < loc.cost) {
          showToast(game, 'Недостаточно серебра');
          return;
        }
        save.coins -= loc.cost;
        save.unlockedLocations.push(idx);
        save.selectedLocation = idx;
        game.iceHole = null;
        persistSave(save);
        updateHud(game);
        renderLocationsModal();
        showToast(game, `Открыта локация: ${loc.name}!`);
      });
    });
  }

  function setShopTab(tab) {
    if (tab === 'baits') shopCat = 'baits';
    else if (tab === 'gear') shopCat = 'float_rods';
    else if (tab === 'repair') shopCat = 'accessories';
    else if (SHOP_CATS.some((c) => c.id === tab)) shopCat = tab;
    shopSelectedId = null;
    renderFullShop();
  }

  function syncShopCoins() {
    const badge = el('shop-coins-badge');
    if (badge) badge.innerHTML = `${game.save.coins} ${SILVER_ICO} • ${game.save.gold || 0} ${GOLD_ICO}`;
  }

  function getShopItemsForCat(cat) {
    const { save } = game;
    const lvl = save.level || 1;
    const vipFreeRepair = isVipActive(save);

    if (cat === 'float_rods' || cat === 'spin_rods' || cat === 'feeder_rods') {
      return CATALOG_RODS.filter((r) => r.cat === cat).map((r) => ({
        ...r,
        itemType: 'rod',
        owned: save.ownedRods.includes(r.id),
        equipped: save.selectedRod === r.id,
        locked: !save.ownedRods.includes(r.id) && lvl < (r.minLevel || 1),
        statLine: `Макс. вес: ${r.maxKg} кг`,
        fullStat: `Макс. вес: ${r.maxKg} кг • Тяга ×${r.power.toFixed(2)} • ${r.maxDist} м`,
        placeholder: '🎣',
      }));
    }
    if (cat === 'reels') {
      return CATALOG_REELS.filter((r) => r.cat === 'reels').map((r) => ({
        ...r,
        itemType: 'reel',
        owned: save.ownedReels.includes(r.id),
        equipped: save.selectedReel === r.id,
        locked: !save.ownedReels.includes(r.id) && lvl < (r.minLevel || 1),
        statLine: `Мощность: ${r.powerPct}%`,
        fullStat: `Мощность: ${r.powerPct}% • Подмотка ×${r.speed.toFixed(2)}`,
        placeholder: '⚙️',
      }));
    }
    if (cat === 'lines') {
      return CATALOG_LINES.map((ln) => {
        const pct = Math.round((1 - ln.resist) * 100);
        return {
          ...ln,
          itemType: 'line',
          owned: save.ownedLines.includes(ln.id),
          equipped: save.selectedLine === ln.id,
          locked: !save.ownedLines.includes(ln.id) && lvl < (ln.minLevel || 1),
          statLine: `Макс. вес: ${ln.maxKg} кг`,
          fullStat: `Макс. вес: ${ln.maxKg} кг • Натяжение -${pct}%`,
          placeholder: '🧵',
        };
      });
    }
    if (cat === 'hooks') {
      const ownedArr = save.ownedHooks || ['hook_1'];
      return CATALOG_HOOKS.map((h) => ({
        ...h,
        itemType: 'hook',
        owned: ownedArr.includes(h.id),
        equipped: (save.selectedHook || 'hook_1') === h.id,
        locked: !ownedArr.includes(h.id) && lvl < (h.minLevel || 1),
        statLine: `Шанс схода: ${h.escapePct}%`,
        fullStat: `Шанс схода: ${h.escapePct}% • Подсечка +${Math.round((h.hookBonus - 1) * 100)}%`,
        placeholder: '🪝',
      }));
    }
    if (cat === 'leaders') {
      const ownedArr = save.ownedLeaders || ['leader_1'];
      return CATALOG_LEADERS.map((ld) => {
        const pct = Math.round((1 - ld.resistBonus) * 100);
        return {
          ...ld,
          itemType: 'leader',
          owned: ownedArr.includes(ld.id),
          equipped: (save.selectedLeader || 'leader_1') === ld.id,
          locked: !ownedArr.includes(ld.id) && lvl < (ld.minLevel || 1),
          statLine: `Шанс схода: ${ld.escapePct}%`,
          fullStat: `Спиннинг • Шанс схода: ${ld.escapePct}% • Защита +${pct}%`,
          placeholder: '➰',
        };
      });
    }
    if (cat === 'feeders') {
      const ownedArr = save.ownedFeeders || ['feeder_1'];
      return CATALOG_FEEDERS.map((f) => ({
        ...f,
        itemType: 'feeder',
        owned: ownedArr.includes(f.id),
        equipped: (save.selectedFeeder || 'feeder_1') === f.id,
        locked: !ownedArr.includes(f.id) && lvl < (f.minLevel || 1),
        statLine: `Клёв +${Math.round((f.biteBonus - 1) * 100)}%`,
        fullStat: `Донка • Клёв +${Math.round((f.biteBonus - 1) * 100)}% • Вес +${Math.round((f.weightBonus - 1) * 100)}%`,
        placeholder: '🧺',
      }));
    }
    if (cat === 'baits' || cat === 'lures') {
      const allowed = cat === 'baits' ? ['live', 'plant'] : ['spoons', 'lures'];
      return SHOP_BAITS.filter((id) => BAITS[id] && allowed.includes(BAITS[id].cat)).map((id) => {
        const b = BAITS[id];
        const count = Math.max(0, save.baitCounts[id] || 0);
        const isLure = cat === 'lures';
        return {
          id,
          itemType: 'bait',
          name: b.name,
          desc: b.desc,
          cost: b.cost,
          goldCost: Math.max(1, Math.ceil(b.cost / 200)),
          pack: b.pack || 1,
          stock: count,
          owned: false,
          equipped: false,
          locked: false,
          statLine: isLure ? `1 шт. • Есть: ${count}` : `+${b.pack || 1} шт. • Есть: ${count}`,
          fullStat: isLure
            ? `Многоразовая (теряется только при обрыве) • В наличии: ${count} шт.`
            : `Пачка: +${b.pack || 1} шт. • В наличии: ${count} шт.`,
          placeholder: b.icon || '🪱',
        };
      });
    }
    if (cat === 'floats') {
      const ownedArr = save.ownedFloats || ['float_classic'];
      return CATALOG_FLOATS.map((f) => ({
        ...f,
        itemType: 'float',
        owned: ownedArr.includes(f.id),
        equipped: (save.selectedFloat || 'float_classic') === f.id,
        locked: save.level < f.minLevel && !ownedArr.includes(f.id),
        statLine: f.glow ? 'Светящийся скин' : 'Скин поплавка',
        fullStat: f.desc,
        placeholder: '🎈',
      }));
    }
    if (cat === 'chum') {
      return CATALOG_CHUMS.map((c) => {
        const count = (save.chumCounts && save.chumCounts[c.id]) || 0;
        return {
          ...c,
          itemType: 'chum',
          stock: count,
          owned: false,
          equipped: save.selectedChum === c.id && count > 0,
          locked: false,
          statLine: `+${c.qty} шт. • Есть: ${count}`,
          fullStat: `Пачка: +${c.qty} шт. • В наличии: ${count} шт.`,
          placeholder: '🥣',
        };
      });
    }
    if (cat === 'accessories') {
      const ownedAcc = save.ownedAccessories || [];
      return CATALOG_ACCESSORIES.map((a) => {
        if (a.kind === 'repair') {
          const rCost = vipFreeRepair ? 0 : Math.max(10, Math.round((100 - save.durability) * 0.6));
          return {
            ...a,
            itemType: 'accessory',
            cost: rCost,
            goldCost: 0,
            owned: save.durability >= 100,
            equipped: false,
            locked: false,
            statLine: `Прочность: ${save.durability}%`,
            fullStat: vipFreeRepair ? 'VIP: ремонт всегда бесплатный' : `Текущая прочность: ${save.durability}%`,
            placeholder: '🔧',
          };
        }
        const isOwned = a.kind === 'flag' ? !!save[a.flag] : ownedAcc.includes(a.id);
        return {
          ...a,
          itemType: 'accessory',
          owned: isOwned,
          equipped: isOwned,
          locked: false,
          statLine: a.kind === 'keepnet' ? `+${a.extraCap} мест в садке` : 'Полезный бонус',
          fullStat: a.desc,
          placeholder: '🎒',
        };
      });
    }
    // exclusive
    const exRods = CATALOG_RODS.filter((r) => r.cat === 'exclusive').map((r) => ({
      ...r,
      itemType: 'rod',
      owned: save.ownedRods.includes(r.id),
      equipped: save.selectedRod === r.id,
      locked: false,
      statLine: `Макс. вес: ${r.maxKg} кг`,
      fullStat: `ЭКСКЛЮЗИВ • Макс. вес: ${r.maxKg} кг • Тяга ×${r.power.toFixed(2)}`,
      placeholder: '👑',
    }));
    const exReels = CATALOG_REELS.filter((r) => r.cat === 'exclusive').map((r) => ({
      ...r,
      itemType: 'reel',
      owned: save.ownedReels.includes(r.id),
      equipped: save.selectedReel === r.id,
      locked: false,
      statLine: `Мощность: ${r.powerPct}%`,
      fullStat: `ЭКСКЛЮЗИВ • Мощность: ${r.powerPct}% • Подмотка ×${r.speed.toFixed(2)}`,
      placeholder: '👑',
    }));
    return [...exRods, ...exReels];
  }

  function handleShopAction(item, currency) {
    const { save } = game;
    const isGold = currency === 'gold';
    const discMult = getRankDiscountMult(save);
    const price = isGold
      ? Math.max(1, Math.ceil(item.goldCost || 1))
      : (item.cost > 0 ? Math.max(1, Math.round(item.cost * discMult)) : 0);

    if (item.itemType === 'bait') {
      if (isGold) {
        if ((save.gold || 0) < price) { showToast(game, 'Недостаточно золота 🪙'); return; }
        save.gold -= price;
      } else {
        if (save.coins < price) { showToast(game, 'Недостаточно серебра'); return; }
        save.coins -= price;
      }
      if (!save.unlockedBaits.includes(item.id)) save.unlockedBaits.push(item.id);
      save.baitCounts[item.id] = (save.baitCounts[item.id] || 0) + (item.pack || 1);
      save.selectedBait = item.id;
      persistSave(save);
      updateHud(game);
      renderFullShop();
      showToast(game, `Куплено: ${item.name} +${item.pack} шт.`);
      return;
    }

    if (item.itemType === 'chum') {
      if (isGold) {
        if ((save.gold || 0) < price) { showToast(game, 'Недостаточно золота 🪙'); return; }
        save.gold -= price;
      } else {
        if (save.coins < price) { showToast(game, 'Недостаточно серебра'); return; }
        save.coins -= price;
      }
      if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
      save.chumCounts[item.id] = (save.chumCounts[item.id] || 0) + (item.qty || 5);
      save.selectedChum = item.id;
      persistSave(save);
      updateHud(game);
      renderFullShop();
      showToast(game, `Куплено: ${item.name} +${item.qty || 5} шт.`);
      return;
    }

    if (item.itemType === 'accessory') {
      if (item.kind === 'repair') {
        if (save.durability >= 100) { showToast(game, 'Снасть уже в идеале (100%)'); return; }
        if (save.coins < price) { showToast(game, 'Недостаточно серебра'); return; }
        save.coins -= price;
        save.durability = 100;
        persistSave(save);
        updateHud(game);
        renderFullShop();
        showToast(game, 'Снасть отремонтирована до 100%!');
        return;
      }
      if (item.owned) return;
      if (isGold) {
        if ((save.gold || 0) < price) { showToast(game, 'Недостаточно золота 🪙'); return; }
        save.gold -= price;
      } else {
        if (save.coins < price) { showToast(game, 'Недостаточно серебра'); return; }
        save.coins -= price;
      }
      if (item.kind === 'flag') {
        save[item.flag] = true;
      } else if (item.kind === 'keepnet') {
        if (!Array.isArray(save.ownedAccessories)) save.ownedAccessories = [];
        save.ownedAccessories.push(item.id);
        save.keepnetExtraCap = (save.keepnetExtraCap || 0) + (item.extraCap || 0);
      }
      persistSave(save);
      updateHud(game);
      renderFullShop();
      showToast(game, `Куплено: ${item.name}!`);
      return;
    }

    // Gear: rod, reel, line, hook, leader, feeder
    const map = {
      rod: ['ownedRods', 'selectedRod'],
      reel: ['ownedReels', 'selectedReel'],
      line: ['ownedLines', 'selectedLine'],
      hook: ['ownedHooks', 'selectedHook'],
      leader: ['ownedLeaders', 'selectedLeader'],
      feeder: ['ownedFeeders', 'selectedFeeder'],
      float: ['ownedFloats', 'selectedFloat'],
    };
    const pair = map[item.itemType];
    if (!pair) return;
    const [ownedKey, selKey] = pair;
    if (!Array.isArray(save[ownedKey])) save[ownedKey] = [];

    if (currency === 'equip') {
      if (!save[ownedKey].includes(item.id)) return;
      save[selKey] = item.id;
      if (item.itemType === 'rod') {
        const rodTackleIdx = getTackleIndexForRod(item);
        if (rodTackleIdx >= 0 && isTackleUnlocked(save, TACKLES[rodTackleIdx])) {
          save.tackleIndex = rodTackleIdx;
          const ab = pickBestBaitForTackle(save, TACKLES[rodTackleIdx].id, false);
          if (ab) save.selectedBait = ab;
        }
      }
      persistSave(save);
      updateHud(game);
      renderFullShop();
      renderGearModal();
      showToast(game, `Установлено: ${item.name}`);
      return;
    }

    if (save[ownedKey].includes(item.id)) return;
    if (!isGold && item.locked) {
      showToast(game, `Доступно с уровня ${item.minLevel} (или купите за золото 🪙)`);
      return;
    }
    if (isGold) {
      if ((save.gold || 0) < price) { showToast(game, 'Недостаточно золота 🪙'); return; }
      save.gold -= price;
    } else {
      if (save.coins < price) { showToast(game, 'Недостаточно серебра'); return; }
      save.coins -= price;
    }
    save[ownedKey].push(item.id);
    save[selKey] = item.id;
    if (item.itemType === 'rod') {
      const rodTackleIdx = getTackleIndexForRod(item);
      if (rodTackleIdx >= 0 && isTackleUnlocked(save, TACKLES[rodTackleIdx])) {
        save.tackleIndex = rodTackleIdx;
        const ab = pickBestBaitForTackle(save, TACKLES[rodTackleIdx].id, false);
        if (ab) save.selectedBait = ab;
      }
    }
    persistSave(save);
    updateHud(game);
    renderFullShop();
    renderGearModal();
    showToast(game, `Куплено и установлено: ${item.name}!`);
  }

  function getTackleIndexForRod(rodObj) {
    if (!rodObj) return -1;
    if (rodObj.cat === 'spin_rods' || rodObj.id === 'ex_spin') return 1;
    if (rodObj.cat === 'feeder_rods' || rodObj.id === 'ex_feeder') return 2;
    if (rodObj.cat === 'float_rods' || rodObj.id === 'ex_float') return 0;
    return -1;
  }

  function isRodMatchingTackle(rodObj, tackleId) {
    if (!rodObj) return false;
    if (tackleId === 'spinning') return rodObj.cat === 'spin_rods' || rodObj.id === 'ex_spin';
    if (tackleId === 'feeder') return rodObj.cat === 'feeder_rods' || rodObj.id === 'ex_feeder';
    return rodObj.cat === 'float_rods' || rodObj.id === 'ex_float';
  }

  function pickBestOwnedRodForTackle(save, tackleId) {
    const owned = save.ownedRods || ['bamboo'];
    const curRod = CATALOG_RODS.find((r) => r.id === save.selectedRod);
    if (curRod && owned.includes(curRod.id) && isRodMatchingTackle(curRod, tackleId)) {
      return curRod.id;
    }
    const matching = CATALOG_RODS.filter((r) => owned.includes(r.id) && isRodMatchingTackle(r, tackleId));
    if (matching.length) {
      matching.sort((a, b) => (b.maxKg || 0) - (a.maxKg || 0));
      return matching[0].id;
    }
    return save.selectedRod || owned[0] || 'bamboo';
  }

  function renderGearModal() {
    const { save } = game;
    const tabsBox = el('gear-kit-tabs');
    const summaryBox = el('gear-summary');
    const slotsBox = el('gear-slots');
    const durPill = el('gear-dur-pill');
    if (!tabsBox || !summaryBox || !slotsBox) return;

    if (durPill) {
      const durRound = Math.round(save.durability);
      durPill.textContent = `Прочность ${durRound}%`;
      durPill.style.color = durRound < 35 ? '#991b1b' : '';
    }
    const quickOilBtn = el('btn-quick-oil');
    if (quickOilBtn) {
      const needOil = save.durability < 99.5;
      quickOilBtn.classList.toggle('hidden', !needOil);
      if (needOil) {
        const vipFree = isVipActive(save);
        const oilCost = vipFree ? 0 : Math.max(8, Math.round((100 - save.durability) * 0.45));
        quickOilBtn.textContent = vipFree ? '🛢️ Смазать (VIP)' : `🛢️ Смазать (${oilCost} сер.)`;
        quickOilBtn.onclick = () => {
          if (save.coins < oilCost) {
            showToast(game, `Недостаточно серебра (нужно ${oilCost} сер.)`);
            return;
          }
          save.coins -= oilCost;
          save.durability = 100;
          game.sound.playCatch();
          persistSave(save);
          updateHud(game);
          renderGearModal();
          showToast(game, '🛢️ Снасть смазана и почищена — прочность 100%!');
        };
      }
    }

    const activeTackle = TACKLES[save.tackleIndex] || TACKLES[0];
    const rodShopCat = activeTackle.id === 'spinning' ? 'spin_rods' : (activeTackle.id === 'feeder' ? 'feeder_rods' : 'float_rods');

    // 3 быстрых пресета снастей (сохранить / переключить в 1 клик)
    const presetsRow = el('gear-presets-row');
    if (presetsRow) {
      if (!Array.isArray(save.gearPresets) || save.gearPresets.length < 3) save.gearPresets = [null, null, null];
      const presetNames = ['Мирная', 'Спиннинг', 'Гигант'];
      presetsRow.innerHTML = save.gearPresets
        .map((pr, idx) => {
          const has = !!pr;
          const lbl = has ? `⚡ ${pr.label || presetNames[idx]}` : `💾 Слот ${idx + 1}`;
          return (
            `<div style="display:flex;gap:2px;">` +
            `<button type="button" class="btn ${has ? 'shop-equip-btn' : 'catch-btn-keep'}" data-preset-use="${idx}" style="flex:1;padding:5px 3px;font-size:10px;margin-top:0;">${lbl}</button>` +
            (has ? `<button type="button" class="btn catch-btn-keep" data-preset-save="${idx}" title="Перезаписать слот" style="padding:5px 5px;font-size:10px;margin-top:0;">💾</button>` : '') +
            `</div>`
          );
        })
        .join('');
      const savePresetSlot = (idx) => {
        const t = TACKLES[save.tackleIndex] || TACKLES[0];
        save.gearPresets[idx] = {
          label: t.name.slice(0, 8),
          tackleIndex: save.tackleIndex,
          selectedRod: save.selectedRod,
          selectedReel: save.selectedReel,
          selectedLine: save.selectedLine,
          selectedBait: save.selectedBait,
          floatDepthCm: save.floatDepthCm || 150,
        };
        persistSave(save);
        renderGearModal();
        showToast(game, `💾 Сборка сохранена в слот ${idx + 1}!`);
      };
      presetsRow.querySelectorAll('[data-preset-use]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-preset-use'));
          const pr = save.gearPresets[idx];
          if (!pr) {
            savePresetSlot(idx);
            return;
          }
          save.tackleIndex = pr.tackleIndex ?? 0;
          if (pr.selectedRod) save.selectedRod = pr.selectedRod;
          if (pr.selectedReel) save.selectedReel = pr.selectedReel;
          if (pr.selectedLine) save.selectedLine = pr.selectedLine;
          if (pr.selectedBait && (save.baitCounts?.[pr.selectedBait] || 0) > 0) save.selectedBait = pr.selectedBait;
          if (pr.floatDepthCm) save.floatDepthCm = pr.floatDepthCm;
          persistSave(save);
          updateHud(game);
          renderGearModal();
          showToast(game, `⚡ Пресет ${idx + 1} («${pr.label}») активирован!`);
        });
      });
      presetsRow.querySelectorAll('[data-preset-save]').forEach((btn) => {
        btn.addEventListener('click', () => savePresetSlot(Number(btn.getAttribute('data-preset-save'))));
      });
    }

    tabsBox.innerHTML = TACKLES.map((t, idx) => {
      const unlocked = isTackleUnlocked(save, t);
      const active = save.tackleIndex === idx;
      const sub = unlocked ? (active ? 'Активна' : 'Выбрать') : `🔒 Ур. ${t.minLevel}`;
      return (
        `<button type="button" class="gear-kit-btn${active ? ' active' : ''}${unlocked ? '' : ' locked'}" data-gear-kit="${idx}">` +
        `<span>${t.name}</span><span class="gear-kit-sub">${sub}</span>` +
        `</button>`
      );
    }).join('');

    tabsBox.querySelectorAll('[data-gear-kit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-gear-kit'));
        const t = TACKLES[idx];
        if (!t) return;
        if (!isTackleUnlocked(save, t)) {
          showToast(game, `${t.name} откроется на ${t.minLevel} уровне!`);
          return;
        }
        save.tackleIndex = idx;
        save.selectedRod = pickBestOwnedRodForTackle(save, t.id);
        const ab = pickBestBaitForTackle(save, t.id, false);
        if (ab) save.selectedBait = ab;
        persistSave(save);
        updateHud(game);
        renderGearModal();
      });
    });

    const rod = getRodModel(save.selectedRod);
    const reel = getReelModel(save.selectedReel);
    const line = getLineModel(save.selectedLine);
    const hook = getHookModel(save.selectedHook);
    const leader = getLeaderModel(save.selectedLeader);
    const feeder = getFeederModel(save.selectedFeeder);

    const maxLoadKg = Math.min(rod.maxKg || 4, line.maxKg || 4);
    const reelPct = reel.powerPct || Math.round((reel.speed || 1) * 100);
    const maxDistM = Math.round((rod.maxDist || 22) * (save.hasPier ? 1.15 : 1));

    let alertClass = 'ok';
    let alertText = '✅ Сбалансированная сборка — все элементы отлично подходят друг к другу!';
    let alertShopCat = null;
    let alertBtnLbl = '';

    if (save.durability < 35) {
      alertClass = 'danger';
      alertText = `⚠️ Низкая прочность снасти (${save.durability}%) — пора отремонтировать!`;
      alertShopCat = 'accessories';
      alertBtnLbl = 'Ремонт →';
    } else if ((line.maxKg || 4) < (rod.maxKg || 4) * 0.75) {
      alertClass = 'warn';
      alertText = `⚠️ Слабое звено: леска (${line.maxKg || 4} кг) слабее удилища (${rod.maxKg || 4} кг)!`;
      alertShopCat = 'lines';
      alertBtnLbl = 'Лески →';
    } else if ((rod.maxKg || 4) < (line.maxKg || 4) * 0.7) {
      alertClass = 'warn';
      alertText = `⚠️ Слабое звено: удилище (${rod.maxKg || 4} кг) слабее лески (${line.maxKg || 4} кг).`;
      alertShopCat = rodShopCat;
      alertBtnLbl = 'Удилища →';
    } else if ((reel.speed || 1) < 1.15 && (rod.maxKg || 4) >= 12) {
      alertClass = 'warn';
      alertText = '💡 Катушка слабовата для этого удилища — мощнее ускорит вываживание.';
      alertShopCat = 'reels';
      alertBtnLbl = 'Катушки →';
    }

    summaryBox.innerHTML =
      `<div class="gear-metrics">` +
      `<div class="gear-metric-box"><div class="gear-metric-lbl">Макс. нагрузка</div><div class="gear-metric-val">${maxLoadKg} кг</div></div>` +
      `<div class="gear-metric-box"><div class="gear-metric-lbl">Мощность</div><div class="gear-metric-val">${reelPct}%</div></div>` +
      `<div class="gear-metric-box"><div class="gear-metric-lbl">Дальность</div><div class="gear-metric-val">${maxDistM} м</div></div>` +
      `</div>` +
      `<div class="gear-alert ${alertClass}"><span>${alertText}</span>` +
      (alertShopCat ? `<button type="button" class="btn shop-buy-btn gear-alert-btn" data-gear-shop="${alertShopCat}">${alertBtnLbl}</button>` : '') +
      `</div>`;

    const buildSelect = (slotKey, ownedIds, catalog, currentId) => {
      const list = catalog.filter((x) => ownedIds.includes(x.id));
      if (list.length <= 1) return '';
      return (
        `<select class="gear-slot-select" data-gear-sel="${slotKey}">` +
        list.map((x) => `<option value="${x.id}"${x.id === currentId ? ' selected' : ''}>${x.name}</option>`).join('') +
        `</select>`
      );
    };

    const fourthSlot = activeTackle.id === 'spinning'
      ? {
          kind: 'Поводок (для спиннинга)',
          img: './tackle/leader.png',
          name: leader.name,
          stat: `Шанс схода: ${leader.escapePct}% • Защита +${Math.round((1 - leader.resistBonus) * 100)}%`,
          shopCat: 'leaders',
          selectHtml: buildSelect('selectedLeader', save.ownedLeaders || ['leader_1'], CATALOG_LEADERS, leader.id),
        }
      : (activeTackle.id === 'feeder'
        ? {
            kind: 'Кормушка (для донки)',
            img: './tackle/feeder.png',
            name: feeder.name,
            stat: `Клёв +${Math.round((feeder.biteBonus - 1) * 100)}% • Вес +${Math.round((feeder.weightBonus - 1) * 100)}%`,
            shopCat: 'feeders',
            selectHtml: buildSelect('selectedFeeder', save.ownedFeeders || ['feeder_1'], CATALOG_FEEDERS, feeder.id),
          }
        : {
            kind: 'Крючок (для поплавка)',
            img: './tackle/hook.png',
            name: hook.name,
            stat: `Шанс схода: ${hook.escapePct}% • Подсечка +${Math.round((hook.hookBonus - 1) * 100)}%`,
            shopCat: 'hooks',
            selectHtml: buildSelect('selectedHook', save.ownedHooks || ['hook_1'], CATALOG_HOOKS, hook.id),
          });

    const curBait = BAITS[save.selectedBait] || BAITS.worm;
    const baitStock = BASE_BAITS.includes(curBait.id) ? '∞' : `${Math.max(0, save.baitCounts[curBait.id] || 0)} шт.`;
    const baitShopCat = activeTackle.id === 'spinning' ? 'lures' : 'baits';

    const matchingOwnedRods = CATALOG_RODS.filter((r) => (save.ownedRods || ['bamboo']).includes(r.id) && isRodMatchingTackle(r, activeTackle.id));
    const rodSelectHtml = matchingOwnedRods.length > 1
      ? buildSelect('selectedRod', matchingOwnedRods.map((r) => r.id), CATALOG_RODS, rod.id)
      : '';
    const rodKindLbl = activeTackle.id === 'spinning' ? 'Удилище (Спиннинг)' : (activeTackle.id === 'feeder' ? 'Удилище (Донка)' : 'Удилище (Поплавок)');

    const slots = [
      {
        kind: rodKindLbl,
        img: rod.icon || rod.preview || './rods/float.png',
        name: rod.name,
        stat: matchingOwnedRods.length
          ? `Макс. вес: ${rod.maxKg || 4} кг • Тяга ×${rod.power.toFixed(2)} • ${rod.maxDist} м`
          : `Нет профильного удилища — купите в Лавке`,
        shopCat: rodShopCat,
        selectHtml: rodSelectHtml,
      },
      {
        kind: 'Катушка',
        img: reel.icon || './tackle/reel_basic.png',
        name: reel.name,
        stat: `Мощность: ${reelPct}% • Подмотка ×${reel.speed.toFixed(2)}`,
        shopCat: 'reels',
        selectHtml: buildSelect('selectedReel', save.ownedReels || ['basic_reel'], CATALOG_REELS, reel.id),
      },
      {
        kind: 'Леска',
        img: line.icon || './tackle/line_mono.png',
        name: line.name,
        stat: `Макс. вес: ${line.maxKg || 4} кг • Натяжение -${Math.round((1 - line.resist) * 100)}%`,
        shopCat: 'lines',
        selectHtml: buildSelect('selectedLine', save.ownedLines || ['mono_020'], CATALOG_LINES, line.id),
      },
      fourthSlot,
      {
        kind: activeTackle.id === 'spinning' ? 'Спиннинговая приманка' : 'Наживка',
        img: `./baits/${curBait.id}.png`,
        name: curBait.name,
        stat: `В наличии: ${baitStock}`,
        shopCat: baitShopCat,
        selectHtml: '',
      },
    ];

    slotsBox.innerHTML = slots
      .map(
        (s) =>
          `<div class="gear-slot-card">` +
          `<div class="gear-slot-top">` +
          `<div class="gear-slot-icon">${s.img ? `<img src="${s.img}" alt="" />` : s.icon}</div>` +
          `<div class="gear-slot-info"><div class="gear-slot-kind">${s.kind}</div><div class="gear-slot-name">${s.name}</div><div class="gear-slot-stat">${s.stat}</div></div>` +
          `<div class="gear-slot-actions"><button type="button" class="btn shop-equip-btn" style="padding:6px 9px;font-size:11px;" data-gear-shop="${s.shopCat}">Лавка</button></div>` +
          `</div>` +
          s.selectHtml +
          `</div>`
      )
      .join('');

    const bindShopJump = (root) => {
      root.querySelectorAll('[data-gear-shop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetCat = btn.getAttribute('data-gear-shop') || 'float_rods';
          setShopTab(targetCat);
          openModal(ui.shopModal);
        });
      });
    };
    bindShopJump(summaryBox);
    bindShopJump(slotsBox);

    slotsBox.querySelectorAll('[data-gear-sel]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const key = sel.getAttribute('data-gear-sel');
        if (!key) return;
        save[key] = sel.value;
        persistSave(save);
        updateHud(game);
        renderGearModal();
        showToast(game, 'Сборка обновлена!');
      });
    });
  }

  function renderFullShop() {
    syncShopCoins();
    const strip = el('shop-cat-strip');
    const grid = el('shop-grid');
    const detail = el('shop-detail-bar');
    if (!strip || !grid || !detail) return;

    strip.innerHTML = SHOP_CATS.map(
      (c) => `<button type="button" class="shop-cat-btn${shopCat === c.id ? ' active' : ''}" data-shop-cat-id="${c.id}">${c.name}</button>`
    ).join('');

    strip.querySelectorAll('[data-shop-cat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        shopCat = btn.getAttribute('data-shop-cat-id') || 'float_rods';
        shopSelectedId = null;
        renderFullShop();
      });
    });

    const items = getShopItemsForCat(shopCat);
    if (!shopSelectedId || !items.some((x) => x.id === shopSelectedId)) {
      shopSelectedId = items[0]?.id || null;
    }
    const selItem = items.find((x) => x.id === shopSelectedId) || items[0] || null;

    grid.innerHTML = items
      .map((it) => {
        const isSel = selItem && selItem.id === it.id;
        let badge = '';
        if (it.equipped) badge = '<span class="shop-card-badge eq">Надето</span>';
        else if (it.owned && it.itemType !== 'accessory') badge = '<span class="shop-card-badge own">Есть</span>';
        else if (it.owned && it.itemType === 'accessory') badge = '<span class="shop-card-badge eq">✓</span>';
        else if (it.locked) badge = `<span class="shop-card-badge lock">Ур.${it.minLevel}</span>`;

        const fallbackSrc = it.itemType === 'chum' ? './ui/icons/chum.png' : '';
        const imgHtml = it.icon
          ? `<img class="shop-card-img" src="${it.icon}"${fallbackSrc ? ` onerror="this.onerror=null;this.src='${fallbackSrc}'"` : ''} alt="${it.name}" />`
          : `<div class="shop-card-placeholder">${it.placeholder || '🎣'}</div>`;

        const priceLabel = (it.equipped && it.itemType !== 'chum')
          ? 'Установлено'
          : (it.owned
            ? (it.itemType === 'accessory' ? 'Куплено' : 'В наличии')
            : (it.cost === 0 ? 'Бесплатно' : `${it.cost} ${SILVER_ICO}`));

        return (
          `<button type="button" class="shop-card${isSel ? ' selected' : ''}${it.locked ? ' locked' : ''}" data-shop-pick="${it.id}">` +
          badge +
          imgHtml +
          `<div class="shop-card-name">${it.name}</div>` +
          `<div class="shop-card-stat">${it.statLine}</div>` +
          `<div class="shop-card-price">${priceLabel}</div>` +
          `</button>`
        );
      })
      .join('');

    grid.querySelectorAll('[data-shop-pick]').forEach((card) => {
      card.addEventListener('click', () => {
        shopSelectedId = card.getAttribute('data-shop-pick');
        renderFullShop();
      });
    });

    if (!selItem) {
      detail.innerHTML = '';
      return;
    }

    let btnsHtml = '';
    if (selItem.itemType === 'bait' || selItem.itemType === 'chum') {
      const gCost = Math.max(1, Math.ceil(selItem.goldCost || 1));
      btnsHtml =
        `<button type="button" id="shop-buy-silver" class="btn shop-buy-btn">${SILVER_ICO} ${selItem.cost}</button>` +
        `<button type="button" id="shop-buy-gold" class="btn shop-equip-btn">${GOLD_ICO} ${gCost}</button>`;
    } else if (selItem.itemType === 'accessory' && selItem.kind === 'repair') {
      btnsHtml = selItem.owned
        ? '<span class="shop-owned-tag">Прочность 100%</span>'
        : `<button type="button" id="shop-buy-silver" class="btn shop-equip-btn">${selItem.cost === 0 ? 'Починить бесплатно (VIP)' : `Починить · ${selItem.cost} ${SILVER_ICO}`}</button>`;
    } else if (selItem.equipped) {
      btnsHtml = '<span class="shop-owned-tag">✓ Установлено</span>';
    } else if (selItem.owned) {
      btnsHtml = selItem.itemType === 'accessory'
        ? '<span class="shop-owned-tag">✓ Куплено</span>'
        : '<button type="button" id="shop-equip-sel" class="btn shop-equip-btn">Выбрать снасть</button>';
    } else {
      const gCost = Math.max(1, Math.ceil(selItem.goldCost || 1));
      const silverBtn = selItem.locked
        ? `<button type="button" class="btn shop-buy-btn" disabled>Нужен ур. ${selItem.minLevel}</button>`
        : `<button type="button" id="shop-buy-silver" class="btn shop-buy-btn">${SILVER_ICO} ${selItem.cost}</button>`;
      const goldBtn = selItem.goldCost > 0
        ? `<button type="button" id="shop-buy-gold" class="btn shop-equip-btn">${selItem.locked ? `Без ур. · ${GOLD_ICO} ${gCost}` : `${GOLD_ICO} ${gCost}`}</button>`
        : '';
      btnsHtml = silverBtn + goldBtn;
    }

    detail.innerHTML =
      `<div class="shop-detail-info">` +
      `<div class="shop-detail-title">${selItem.name}</div>` +
      `<div class="shop-detail-desc">${selItem.desc}</div>` +
      `<div class="shop-detail-stat">${selItem.fullStat}</div>` +
      `</div>` +
      `<div class="shop-detail-btns">${btnsHtml}</div>`;

    const bs = el('shop-buy-silver');
    if (bs) bs.addEventListener('click', () => handleShopAction(selItem, 'silver'));
    const bg = el('shop-buy-gold');
    if (bg) bg.addEventListener('click', () => handleShopAction(selItem, 'gold'));
    const beq = el('shop-equip-sel');
    if (beq) beq.addEventListener('click', () => handleShopAction(selItem, 'equip'));
  }

  function renderShopBaits() {
    renderFullShop();
  }

  function renderShopGearAndRepair() {
    renderFullShop();
  }

  function getFishGoldValue(item) {
    if (!item) return 0;
    const isRareMorph = item.morph && item.morph !== 'normal';
    if (item.isTrophy && item.rarity === 'epic') return 2;
    if (item.isTrophy && item.rarity === 'rare') return 1;
    if (isRareMorph) return 1;
    return 0;
  }

  function isLargeFish(item) {
    if (!item) return false;
    if (typeof item.isLarge === 'boolean') return item.isLarge;
    if (item.isTrophy) return true;
    const sp = FISH_SPECIES.find((f) => f.id === item.id);
    if (!sp) return !item.isUndersize;
    const span = Math.max(0.01, sp.maxW - sp.minW);
    return (item.weight - sp.minW) / span >= 0.55;
  }

  function getBalancedSilverBase(item) {
    const sp = FISH_SPECIES.find((f) => f.id === item.id);
    const maxCap = sp
      ? Math.max(5, Math.round(sp.basePrice * 0.34 * (0.6 + Math.pow(Math.max(0.1, item.weight || 0.5), 0.65) * 0.7) * (item.isTrophy ? 1.55 : 1.0) * 1.4))
      : 45;
    return Math.max(1, Math.min(item.price || 4, maxCap));
  }

  function setBagTab(tab) {
    ui.tabBagList.classList.toggle('active', tab === 'list');
    ui.tabBagAlbum.classList.toggle('active', tab === 'album');
    if (ui.tabBagStats) ui.tabBagStats.classList.toggle('active', tab === 'stats');
    ui.bagList.classList.toggle('hidden', tab !== 'list');
    ui.bagAlbum.classList.toggle('hidden', tab !== 'album');
    if (ui.bagProfileStats) ui.bagProfileStats.classList.toggle('hidden', tab !== 'stats');
  }

  function renderMarketModal() {
    const { save } = game;
    if (!save.tutorialDone && (save.tutorialStep || 0) === 4) {
      save.tutorialStep = 5;
      save.tutorialDone = true;
      save.coins += 50;
      persistSave(save);
      updateHud(game);
      showToast(game, '🎉 Обучение пройдено! Награда +50 серебра!');
    }
    ensureSpecialOrders(save);
    const box = el('market-content');
    const pill = el('market-bal-pill');
    if (!box) return;

    const keepnet = save.keepnet || [];
    const keepCap = getKeepnetCap(save);
    if (pill) pill.innerHTML = `Садок ${keepnet.length}/${keepCap} • ${save.coins} ${SILVER_ICO} • ${save.gold || 0} ${GOLD_ICO}`;

    // 1. Трофей редкой/эпической рыбы или редкая морфа -> за золото (1–2 🪙)
    const rareItems = keepnet.filter((it) => getFishGoldValue(it) > 0);
    const rareGoldSum = rareItems.reduce((acc, it) => acc + getFishGoldValue(it), 0);

    // 2. Действительно крупная рыба (вес >= 55% диапазона или трофей) -> дорого за серебро
    const largeItems = keepnet.filter((it) => isLargeFish(it));
    const largeSilverSum = largeItems.reduce((acc, it) => acc + Math.max(8, Math.round(getBalancedSilverBase(it) * 1.25)), 0);

    // 3. Вся рыба оптом -> дёшево (мелочь по 1–3 сер., остальная с оптовым дисконтом 0.45)
    const bulkSilverSum = keepnet.reduce((acc, it) => {
      const base = getBalancedSilverBase(it);
      if (it.isUndersize) return acc + Math.max(1, Math.min(3, Math.round(base * 0.6)));
      return acc + Math.max(2, Math.round(base * 0.45));
    }, 0);

    const ordersHtml = (save.specialOrders || [])
      .map((ord, idx) => {
        const matchIdx = keepnet.findIndex((it) => it.id === ord.speciesId);
        const ready = matchIdx >= 0;
        return (
          `<div class="market-order-card${ready ? ' ready' : ''}">` +
          `<img class="market-order-img" src="./fish/${ord.speciesId}.png" alt="${ord.name}" />` +
          `<div class="market-order-name">${ord.name}</div>` +
          `<div class="market-order-rew">${ord.reward} ${SILVER_ICO}</div>` +
          (ready
            ? `<button type="button" class="btn shop-equip-btn" style="width:100%;padding:6px 8px;font-size:11px;" data-fill-order="${idx}">Сдать (+${ord.reward} ${SILVER_ICO})</button>`
            : '<div class="market-order-status">Поймайте в садок</div>') +
          `</div>`
        );
      })
      .join('');

    box.innerHTML =
      `<div class="market-sec-title">Опции продажи</div>` +
      `<div class="market-opt-card gold-tier">` +
      `<div class="market-opt-icon"><img src="./ui/icons/gold.png" style="width:28px;height:28px;object-fit:contain;" alt="" /></div>` +
      `<div class="market-opt-info"><div class="market-opt-title">Продать редкую рыбу за золото</div><div class="market-opt-sub">У вас: ${rareItems.length} шт. • Оценка: <strong>${rareGoldSum} ${GOLD_ICO}</strong></div></div>` +
      `<button type="button" id="btn-mkt-sell-gold" class="btn shop-buy-btn market-opt-btn" ${rareItems.length ? '' : 'disabled'}>+${rareGoldSum} ${GOLD_ICO}</button>` +
      `</div>` +
      `<div class="market-opt-card">` +
      `<div class="market-opt-icon"><img src="./ui/icons/silver.png" style="width:28px;height:28px;object-fit:contain;" alt="" /></div>` +
      `<div class="market-opt-info"><div class="market-opt-title">Продать крупную рыбу (Дорого)</div><div class="market-opt-sub">У вас: ${largeItems.length} шт. • Оценка: <strong>${largeSilverSum} ${SILVER_ICO}</strong></div></div>` +
      `<button type="button" id="btn-mkt-sell-large" class="btn shop-equip-btn market-opt-btn" ${largeItems.length ? '' : 'disabled'}>+${largeSilverSum} ${SILVER_ICO}</button>` +
      `</div>` +
      `<div class="market-opt-card">` +
      `<div class="market-opt-icon">🧺</div>` +
      `<div class="market-opt-info"><div class="market-opt-title">Продать всю рыбу оптом (Дёшево)</div><div class="market-opt-sub">У вас: ${keepnet.length} шт. • Оценка: <strong>${bulkSilverSum} ${SILVER_ICO}</strong></div></div>` +
      `<button type="button" id="btn-mkt-sell-bulk" class="btn catch-btn-release market-opt-btn" ${keepnet.length ? '' : 'disabled'}>+${bulkSilverSum} ${SILVER_ICO}</button>` +
      `</div>` +
      `<div class="market-sec-title" style="margin-top:6px;">Специальные заказы (повышенная награда)</div>` +
      `<div class="market-orders-grid">${ordersHtml}</div>` +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:4px;">` +
      `<button type="button" id="btn-mkt-open-bag" class="btn catch-btn-keep" style="margin-top:0;">Садок (${keepnet.length}/${keepCap})</button>` +
      `<button type="button" id="btn-mkt-open-soup" class="btn shop-buy-btn" style="margin-top:0;">🍲 Сварить уху</button>` +
      `</div>`;

    const bGold = el('btn-mkt-sell-gold');
    if (bGold) {
      bGold.addEventListener('click', () => {
        if (!rareItems.length) return;
        save.gold = (save.gold || 0) + rareGoldSum;
        save.keepnet = keepnet.filter((it) => getFishGoldValue(it) === 0);
        persistSave(save);
        updateHud(game);
        renderMarketModal();
        showToast(game, `Редкая рыба (${rareItems.length} шт.) продана за +${rareGoldSum} 🪙!`);
      });
    }

    const bLarge = el('btn-mkt-sell-large');
    if (bLarge) {
      bLarge.addEventListener('click', () => {
        if (!largeItems.length) return;
        save.coins += largeSilverSum;
        save.keepnet = keepnet.filter((it) => !isLargeFish(it));
        persistSave(save);
        updateHud(game);
        renderMarketModal();
        showToast(game, `Крупная рыба (${largeItems.length} шт.) продана за +${largeSilverSum} сер.!`);
      });
    }

    const bBulk = el('btn-mkt-sell-bulk');
    if (bBulk) {
      bBulk.addEventListener('click', () => {
        if (!keepnet.length) return;
        const cnt = keepnet.length;
        save.coins += bulkSilverSum;
        save.keepnet = [];
        persistSave(save);
        updateHud(game);
        renderMarketModal();
        showToast(game, `Весь садок (${cnt} шт.) продан оптом за +${bulkSilverSum} сер.`);
      });
    }

    box.querySelectorAll('[data-fill-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-fill-order'));
        const ord = save.specialOrders[idx];
        if (!ord) return;
        const matchIdx = save.keepnet.findIndex((it) => it.id === ord.speciesId);
        if (matchIdx < 0) return;
        save.keepnet.splice(matchIdx, 1);
        save.coins += ord.reward;
        const tp = awardSeasonPassPoints(save, 'task');
        const used = save.specialOrders.map((o, i) => (i === idx ? null : o.speciesId)).filter(Boolean);
        save.specialOrders[idx] = createSpecialOrder(save, [...used, ord.speciesId]);
        persistSave(save);
        updateHud(game);
        renderMarketModal();
        showToast(game, `Заказ выполнен: ${ord.name} (+${ord.reward} сер.)${tp.note ? ` • ${tp.note}` : ''}!`);
      });
    });

    const bBag = el('btn-mkt-open-bag');
    if (bBag) {
      bBag.addEventListener('click', () => {
        renderBagModal();
        setBagTab('list');
        openModal(ui.bagModal);
      });
    }

    const bSoup = el('btn-mkt-open-soup');
    if (bSoup) {
      bSoup.addEventListener('click', () => {
        closeModal(el('market-modal'));
        renderSoupModal();
        openModal(el('soup-modal'));
      });
    }
  }

  function renderSoupModal() {
    const { save } = game;
    const keepnet = save.keepnet || [];
    const pill = el('soup-keep-pill');
    const box = el('soup-content');
    if (!box) return;
    if (pill) pill.textContent = `В садке: ${keepnet.length} шт.`;

    const predIds = ['perch', 'pike', 'zander', 'trout', 'salmon', 'asp', 'grayling', 'char', 'taimen', 'peacock_bass', 'piranha', 'arapaima', 'beluga', 'mackerel', 'cod', 'halibut'];
    const peaceIds = ['crucian', 'roach', 'rudd', 'bream', 'tench', 'carp', 'grass_carp', 'chub', 'omul', 'sazan', 'silver_carp'];

    const predCount = keepnet.filter((it) => predIds.includes(it.id)).length;
    const peaceCount = keepnet.filter((it) => peaceIds.includes(it.id)).length;
    const now = Date.now();
    const xpLeftMin = Math.ceil(Math.max(0, (save.soupXpUntil || 0) - now) / 60000);
    const trLeftMin = Math.ceil(Math.max(0, (save.soupTrophyUntil || 0) - now) / 60000);

    const recipes = [
      {
        id: 'folk',
        title: '🍲 Народная уха',
        needText: `Любые 3 рыбы из садка (есть: ${keepnet.length}/3)`,
        bonus: '+25% к XP на 20 мин' + (xpLeftMin > 0 ? ` • активно ${xpLeftMin}м` : ''),
        canCook: keepnet.length >= 3,
      },
      {
        id: 'royal',
        title: '👑 Царская уха',
        needText: `2 хищника/лососёвых (есть: ${predCount}/2)`,
        bonus: '+20% к шансу трофея на 20 мин' + (trLeftMin > 0 ? ` • активно ${trLeftMin}м` : ''),
        canCook: predCount >= 2,
      },
      {
        id: 'chum_pot',
        title: '🥣 Рыбацкий приварок',
        needText: `2 мирные/карповые рыбы (есть: ${peaceCount}/2)`,
        bonus: 'Прикормка «Золотой жор» ×2',
        canCook: peaceCount >= 2,
      },
    ];

    const baitRecipes = [
      {
        id: 'sandwich',
        title: '🪱 Бутерброд (×6)',
        need: [{ id: 'worm', qty: 3 }, { id: 'maggot', qty: 3 }],
        outQty: 6,
        bonus: 'Клюёт всё +20% клёв',
      },
      {
        id: 'honey_dough',
        title: '🍯 Медовая мастырка (×6)',
        need: [{ id: 'bread', qty: 3 }, { id: 'corn', qty: 3 }],
        outQty: 6,
        bonus: '+25% к весу карповых',
      },
      {
        id: 'worm_bundle',
        title: '🐍 Пучок выползка (×5)',
        need: [{ id: 'nightcrawler', qty: 2 }, { id: 'bloodworm', qty: 4 }],
        outQty: 5,
        bonus: '+25% к весу сома/белуги/трески',
      },
    ];

    const craftHtml = baitRecipes
      .map((br) => {
        const canCraft = br.need.every((n) => (save.baitCounts?.[n.id] || 0) >= n.qty);
        const needLbl = br.need
          .map((n) => `${BAITS[n.id]?.name || n.id} ${save.baitCounts?.[n.id] || 0}/${n.qty}`)
          .join(' + ');
        const have = save.baitCounts?.[br.id] || 0;
        return (
          `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:5px;">` +
          `<div class="j-row"><span class="shop-item-title">${br.title}${have > 0 ? ` <small class="j-muted">(есть ${have})</small>` : ''}</span><span class="j-badge j-accent-teal">${br.bonus}</span></div>` +
          `<div class="shop-item-desc">${needLbl}</div>` +
          `<button type="button" class="btn shop-equip-btn" data-craft-bait="${br.id}" ${canCraft ? '' : 'disabled'} style="width:100%;padding:7px 10px;font-size:12px;">${canCraft ? `Смешать +${br.outQty} шт.` : 'Не хватает ингредиентов'}</button>` +
          `</div>`
        );
      })
      .join('');

    // Секция «🔥 Коптильня» (3 слота, 15 минут оффлайн -> продажа ×1.8)
    if (!Array.isArray(save.smokerSlots)) save.smokerSlots = [];
    const smokerDurMs = 15 * 60 * 1000;
    const smokerHtml = [0, 1, 2]
      .map((slotIdx) => {
        const sl = save.smokerSlots[slotIdx];
        if (!sl) {
          const canPut = keepnet.length > 0;
          return (
            `<div class="list-item" style="padding:7px 9px;">` +
            `<div class="shop-item-info"><div class="shop-item-title">🔥 Слот ${slotIdx + 1} · Свободен</div><div class="shop-item-desc">Положите самую крупную рыбу (15 мин → цена ×1.8)</div></div>` +
            `<button type="button" class="btn shop-equip-btn" data-smoker-put="${slotIdx}" ${canPut ? '' : 'disabled'} style="padding:6px 9px;font-size:11px;">Закоптить</button>` +
            `</div>`
          );
        }
        const leftMs = Math.max(0, (sl.readyAt || 0) - now);
        const ready = leftMs <= 0;
        const leftMin = Math.ceil(leftMs / 60000);
        return (
          `<div class="list-item" style="padding:7px 9px;${ready ? 'border-color:#d97706;' : ''}">` +
          `<div class="shop-item-info"><div class="shop-item-title">${sl.name} (${sl.weight.toFixed(2)} кг)</div><div class="shop-item-desc">${ready ? 'Готово! Продайте за ×1.8' : `Коптится · осталось ~${leftMin} мин`}</div></div>` +
          `<button type="button" class="btn ${ready ? 'daily-claim-btn' : 'catch-btn-keep'}" data-smoker-claim="${slotIdx}" ${ready ? '' : 'disabled'} style="padding:6px 9px;font-size:11px;margin-top:0;">${ready ? `+${sl.rewardCoins} сер.` : `${leftMin}м`}</button>` +
          `</div>`
        );
      })
      .join('');

    box.innerHTML =
      `<div class="j-muted" style="font-size:11px;text-align:center;">Варите уху из мелкой рыбы в садке (сначала берутся самые лёгкие экземпляры)</div>` +
      recipes
        .map(
          (r) =>
            `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:5px;">` +
            `<div class="j-row"><span class="shop-item-title">${r.title}</span><span class="j-badge j-accent-gold">${r.bonus}</span></div>` +
            `<div class="shop-item-desc">${r.needText}</div>` +
            `<button type="button" class="btn shop-equip-btn" data-cook-soup="${r.id}" ${r.canCook ? '' : 'disabled'} style="width:100%;padding:7px 10px;font-size:12px;">${r.canCook ? 'Сварить в котелке' : 'Не хватает рыбы в садке'}</button>` +
            `</div>`
        )
        .join('') +
      `<div class="shop-item-title j-accent-gold" style="margin-top:8px;text-align:center;">🔥 Коптильня (×1.8 цены за 15 мин оффлайн)</div>` +
      smokerHtml +
      `<div class="shop-item-title j-accent-gold" style="margin-top:8px;text-align:center;">🪱 Крафт фирменных насадок</div>` +
      craftHtml;

    box.querySelectorAll('[data-smoker-put]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-smoker-put'));
        if (!keepnet.length) return;
        let bestI = 0;
        for (let i = 1; i < keepnet.length; i++) {
          if ((keepnet[i].price || 0) > (keepnet[bestI].price || 0)) bestI = i;
        }
        const [fish] = save.keepnet.splice(bestI, 1);
        const rewardCoins = Math.max(15, Math.round((fish.price || 20) * 1.8));
        save.smokerSlots[idx] = {
          id: fish.id,
          name: fish.name,
          weight: fish.weight || 1,
          rewardCoins,
          readyAt: Date.now() + smokerDurMs,
        };
        game.sound.playCatch();
        persistSave(save);
        updateHud(game);
        renderSoupModal();
        showToast(game, `🔥 ${fish.name} в коптильне! Через 15 мин заберите +${rewardCoins} сер.`);
      });
    });

    box.querySelectorAll('[data-smoker-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-smoker-claim'));
        const sl = save.smokerSlots[idx];
        if (!sl || Date.now() < (sl.readyAt || 0)) return;
        save.coins += sl.rewardCoins;
        save.smokerSlots[idx] = null;
        game.sound.playCatch();
        persistSave(save);
        updateHud(game);
        renderSoupModal();
        showToast(game, `🔥 Копчёный трофей продан за +${sl.rewardCoins} сер.!`);
      });
    });

    box.querySelectorAll('[data-craft-bait]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bid = btn.getAttribute('data-craft-bait');
        const br = baitRecipes.find((x) => x.id === bid);
        if (!br) return;
        if (!br.need.every((n) => (save.baitCounts?.[n.id] || 0) >= n.qty)) return;
        for (const n of br.need) {
          save.baitCounts[n.id] = Math.max(0, (save.baitCounts[n.id] || 0) - n.qty);
        }
        save.baitCounts[br.id] = (save.baitCounts[br.id] || 0) + br.outQty;
        if (!save.unlockedBaits.includes(br.id)) save.unlockedBaits.push(br.id);
        game.sound.playCatch();
        persistSave(save);
        updateHud(game);
        renderSoupModal();
        showToast(game, `Готово! ${BAITS[br.id]?.name || br.title} +${br.outQty} шт.`);
      });
    });

    box.querySelectorAll('[data-cook-soup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-cook-soup');
        const consumeSmallest = (count, filterFn) => {
          const idxs = save.keepnet
            .map((it, i) => ({ it, i }))
            .filter(({ it }) => filterFn(it))
            .sort((a, b) => (a.it.weight || 0) - (b.it.weight || 0))
            .slice(0, count)
            .map((x) => x.i)
            .sort((a, b) => b - a);
          if (idxs.length < count) return false;
          for (const idx of idxs) save.keepnet.splice(idx, 1);
          return true;
        };

        if (rid === 'folk' && consumeSmallest(3, () => true)) {
          save.soupXpUntil = Date.now() + 20 * 60 * 1000;
          showToast(game, '🍲 Народная уха сварена! +25% к XP на 20 мин!');
        } else if (rid === 'royal' && consumeSmallest(2, (it) => predIds.includes(it.id))) {
          save.soupTrophyUntil = Date.now() + 20 * 60 * 1000;
          showToast(game, '👑 Царская уха готова! +20% к шансу трофея на 20 мин!');
        } else if (rid === 'chum_pot' && consumeSmallest(2, (it) => peaceIds.includes(it.id))) {
          if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
          save.chumCounts.chum_trophy = (save.chumCounts.chum_trophy || 0) + 2;
          showToast(game, '🥣 Рыбацкий приварок готов! +2 пачки «Золотого жора»!');
        } else {
          return;
        }
        game.sound.playCatch();
        persistSave(save);
        updateHud(game);
        renderSoupModal();
      });
    });
  }

  function renderBagModal() {
    const { save } = game;
    ensureDailyMarket(save);
    const totalSpecies = FISH_SPECIES.length;
    const openedCount = FISH_SPECIES.filter((sp) => !!save.encyclopedia[sp.id]).length;
    ui.tabBagAlbum.textContent = `Альбом (${openedCount}/${totalSpecies})`;

    ui.bagStats.innerHTML =
      `<div class="stat-box"><span class="hud-lbl">Улов</span><div class="hud-val">${save.caughtCount}</div></div>` +
      `<div class="stat-box"><span class="hud-lbl">Износ</span><div class="hud-val ${save.durability < 30 ? 'j-accent-rust' : 'j-accent-green'}">${save.durability}%</div></div>` +
      `<div class="stat-box"><span class="hud-lbl">Репутация</span><div class="hud-val j-accent-teal">${save.npcRep}</div></div>`;

    const demandIds = save.marketDemand || [];
    const demandChips = demandIds
      .map((id) => {
        const sp = FISH_SPECIES.find((f) => f.id === id);
        return sp ? `<span class="guide-chip warm">${sp.name} +35%</span>` : '';
      })
      .join('');

    const keepnet = save.keepnet || [];
    const keepCap = getKeepnetCap(save);
    const inCabin = ui.homeScreen && !ui.homeScreen.classList.contains('hidden');

    const smallestIdx = findSmallestKeepnetIndex(keepnet);
    const smallestItem = smallestIdx >= 0 ? keepnet[smallestIdx] : null;
    const smallestRelXp = smallestItem ? Math.max(1, Math.round((smallestItem.xp || 2) * 1.5)) : 0;

    let bagHtml =
      `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:6px;">` +
      `<div class="j-row"><span class="shop-item-title j-accent-gold">Садок рыболова</span><span class="j-badge">${keepnet.length}/${keepCap} рыб</span></div>` +
      `<div class="shop-item-desc">Продажа улова и спецзаказы доступны на <strong>Рынке в Избе</strong>. Здесь можно выпустить мелкую рыбу за бонусный XP и освободить место под трофей.</div>` +
      (smallestItem
        ? `<button type="button" id="btn-bag-release-smallest" class="btn catch-btn-release" style="width:100%;padding:8px 12px;font-size:12px;">Отпустить мелкую: ${smallestItem.name} (${smallestItem.weight.toFixed(2)} кг) → +${smallestRelXp} XP</button>`
        : '') +
      (inCabin
        ? `<button type="button" id="btn-bag-open-market" class="btn shop-buy-btn" style="width:100%;padding:8px 12px;font-size:12px;">Перейти на Рынок (Продажа рыбы) →</button>`
        : '') +
      `</div>`;

    if (keepnet.length) {
      bagHtml += keepnet
        .map((item, idx) => {
          const isRareGold = item.rarity === 'rare' || item.rarity === 'epic' || item.isTrophy;
          const relXp = Math.max(1, Math.round((item.xp || 2) * 1.5));
          const tag = isRareGold
            ? '<span class="cat-tag" style="background:rgba(217,146,28,0.22);color:#8c5308;">🪙 Редкая</span>'
            : (item.isUndersize ? '<span class="cat-tag">Мелочь</span>' : '<span class="cat-tag">Крупная</span>');
          return `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title"><span>${item.name} — ${item.weight.toFixed(2)} кг</span>${tag}</div><div class="shop-item-desc">${item.locName} • В садке</div></div><button type="button" class="btn catch-btn-release" style="font-size:11px;padding:6px 9px;" data-release-keep="${idx}">+${relXp} XP</button></div>`;
        })
        .join('');
    }

    if (!save.bagHistory.length) {
      bagHtml += '<div class="list-item j-muted" style="justify-content:center;font-size:12px;">История уловов пока пуста — поймайте первую рыбу!</div>';
    } else {
      bagHtml += `<div class="guide-lbl" style="padding:4px 2px 0;">История уловов</div>`;
      bagHtml += save.bagHistory
        .map((item, i) => {
          const morphLbl = MORPHS[item.morph]?.label ? ` • ${MORPHS[item.morph].label}` : '';
          const relLbl = item.released ? ' • отпущена' : '';
          return `<div class="list-item clickable" data-bag-idx="${i}"><div class="shop-item-info"><div class="shop-item-title">${item.name} — ${item.weight.toFixed(2)} кг${relLbl}</div><div class="shop-item-desc">${item.locName} • ${item.seasonName} • ${item.tackleName}${morphLbl}</div></div><span class="j-badge">Карточка</span></div>`;
        })
        .join('');
    }
    ui.bagList.innerHTML = bagHtml;

    const openMktBtn = el('btn-bag-open-market');
    if (openMktBtn) {
      openMktBtn.addEventListener('click', () => {
        closeModal(ui.bagModal);
        renderMarketModal();
        openModal(el('market-modal'));
      });
    }

    const relSmallestBtn = el('btn-bag-release-smallest');
    if (relSmallestBtn) {
      relSmallestBtn.addEventListener('click', () => {
        const idx = findSmallestKeepnetIndex(save.keepnet);
        const res = releaseFromKeepnet(game, idx);
        if (!res) return;
        renderBagModal();
        showToast(game, `Отпущена «${res.item.name}» (+${res.relXp} XP, +1 реп.)`);
      });
    }

    ui.bagList.querySelectorAll('[data-release-keep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-release-keep'));
        const res = releaseFromKeepnet(game, idx);
        if (!res) return;
        renderBagModal();
        showToast(game, `Отпущена «${res.item.name}» (+${res.relXp} XP, +1 реп.)`);
      });
    });

    ui.bagList.querySelectorAll('[data-bag-idx]').forEach((row) => {
      row.addEventListener('click', () => {
        const idx = Number(row.getAttribute('data-bag-idx'));
        const entry = save.bagHistory[idx];
        if (entry) openTrophyModal(entry, true);
      });
    });

    ui.bagAlbum.innerHTML = '';
    for (const sp of FISH_SPECIES) {
      const enc = save.encyclopedia[sp.id];
      const cell = document.createElement('div');
      cell.className = `album-cell${enc ? ' caught' : ''}`;

      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 54;
      cv.style.width = '100%';
      cv.style.height = 'auto';
      cv.style.display = 'block';
      const redrawCell = () => {
        const c2 = cv.getContext('2d');
        c2.clearRect(0, 0, cv.width, cv.height);
        drawRealisticFish(c2, sp.id, 48, 27, 0.56, false, 0, enc ? enc.morph : 'normal', !enc, redrawCell);
      };
      redrawCell();

      const lbl = document.createElement('div');
      lbl.className = enc ? 'album-lbl caught' : 'album-lbl';
      lbl.textContent = sp.name;

      cell.appendChild(cv);
      cell.appendChild(lbl);

      if (enc) {
        cell.title = 'Рекорд и повадки вида';
        cell.addEventListener('click', () => openSpeciesGuide(sp, enc));
      } else {
        cell.title = 'Открыть справку о рыбе';
        cell.addEventListener('click', () => openSpeciesGuide(sp, null));
      }

      ui.bagAlbum.appendChild(cell);
    }

    if (ui.bagProfileStats) {
      let favBaitName = '—';
      let favCount = 0;
      for (const [bid, cnt] of Object.entries(save.baitUsage || {})) {
        if (cnt > favCount && BAITS[bid]) {
          favCount = cnt;
          favBaitName = `${BAITS[bid].name} (${cnt})`;
        }
      }
      const totalKg = Number(save.totalWeight || 0).toFixed(1);
      const anglerScore = Math.round((save.caughtCount || 0) * 10 + (save.trophyCount || 0) * 50 + (save.totalWeight || 0) * 5);
      const locRows = LOCATIONS.map((l) => {
        const rec = save.locRecords[l.id];
        const m = getLocationMastery(save, l.id);
        const mTag = m.completed ? ' 🏅' : ` (${m.caught}/${m.total})`;
        return `<div class="j-row j-divider"><span>${l.name}<span class="j-muted" style="font-size:11px;">${mTag}</span></span><span class="${rec ? 'j-accent-green' : 'j-muted'}" style="font-weight:800;">${rec ? `${rec.toFixed(2)} кг` : '—'}</span></div>`;
      }).join('');
      const masteredNames = LOCATIONS.filter((l) => getLocationMastery(save, l.id).completed).map((l) => l.name);

      const hofList = (save.hallOfFame || []).slice(0, 20);
      const hofHtml = hofList.length
        ? hofList
            .map(
              (it, idx) =>
                `<div class="j-row j-divider clickable" data-hof-idx="${idx}" style="padding:4px 0;">` +
                `<span><strong>#${idx + 1}</strong> ${it.name} <span class="j-muted" style="font-size:10px;">(${it.locName}${it.caughtDate ? ` • ${it.caughtDate}` : ''})</span></span>` +
                `<span class="j-accent-gold" style="font-weight:900;">${Number(it.weight || 0).toFixed(2)} кг</span>` +
                `</div>`
            )
            .join('')
        : '<div class="j-muted" style="font-size:11px;text-align:center;padding:4px 0;">Поймайте первую рыбу, чтобы открыть Зал славы!</div>';

      ui.bagProfileStats.innerHTML =
        `<div class="tr-card highlight" style="margin-bottom:2px;">` +
        `<img class="tr-icon" src="./ui/icons/tourney.png" alt="" />` +
        `<div class="tr-info"><div class="tr-title">Счёт рыболова: ${anglerScore}</div><div class="tr-sub">Улов ×10 + Трофеи ×50 + Вес ×5</div></div>` +
        `<button type="button" id="btn-vk-leaderboard-stats" class="btn shop-buy-btn">Друзья ВК</button>` +
        `</div>` +
        `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:5px;">` +
        `<div class="shop-item-title j-accent-gold">Сводка рыболова</div>` +
        `<div class="j-row"><span class="j-muted">Общий выловленный вес</span><strong>${totalKg} кг</strong></div>` +
        `<div class="j-row"><span class="j-muted">Поймано / Отпущено</span><strong>${save.caughtCount} / ${save.releasedCount || 0}</strong></div>` +
        `<div class="j-row"><span class="j-muted">Любимая наживка</span><strong class="j-accent-gold">${favBaitName}</strong></div>` +
        `<div class="j-row"><span class="j-muted">Побед в турнирах</span><strong class="j-accent-teal">${save.tournamentsWon || 0}</strong></div>` +
        `<div class="j-row"><span class="j-muted">Мастер локаций</span><strong class="j-accent-gold">${masteredNames.length}/${LOCATIONS.length}${masteredNames.length ? ' 🏅' : ''}</strong></div>` +
        `<div class="j-row"><span class="j-muted">Активные бонусы</span><strong class="j-accent-green">${[save.hasPier ? 'Мостки +15%' : '', save.hasBoat ? 'Лодка (ямы)' : '', save.hasSonar ? 'Эхолот' : ''].filter(Boolean).join(', ') || 'Нет'}</strong></div>` +
        `</div>` +
        `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:3px;">` +
        `<div class="shop-item-title j-accent-teal" style="margin-bottom:2px;">Доска почёта (рекорды водоёмов)</div>` +
        `${locRows}</div>` +
        `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:3px;">` +
        `<div class="shop-item-title j-accent-gold" style="margin-bottom:2px;">🏆 Дневник рекордов (Зал славы • Топ-${hofList.length})</div>` +
        `${hofHtml}</div>`;

      ui.bagProfileStats.querySelectorAll('[data-hof-idx]').forEach((row) => {
        row.addEventListener('click', () => {
          const entry = hofList[Number(row.getAttribute('data-hof-idx'))];
          if (entry) openTrophyModal(entry, true);
        });
      });

      const lbStatsBtn = el('btn-vk-leaderboard-stats');
      if (lbStatsBtn) {
        lbStatsBtn.addEventListener('click', async () => {
          const res = await showVkLeaderboard(anglerScore);
          if (!res.ok) showToast(game, `${res.reason} (ваш счёт: ${anglerScore})`);
        });
      }
    }
  }

  function isBaitDropdownOpen() {
    return ui.baitDropdown && !ui.baitDropdown.classList.contains('hidden');
  }

  function closeBaitDropdown() {
    if (ui.baitDropdown) ui.baitDropdown.classList.add('hidden');
  }

  function renderBaitDropdown() {
    if (!ui.baitDropdown) return;
    const { save } = game;
    const available = [];
    const empty = [];

    for (const id of BAIT_ORDER) {
      const b = BAITS[id];
      if (dropBaitCat !== 'all' && b.cat !== dropBaitCat) continue;
      const isBase = BASE_BAITS.includes(id);
      const qty = Math.max(0, save.baitCounts[id] || 0);
      if (isBase || qty > 0) available.push({ id, isBase, qty });
      else empty.push({ id, isBase: false, qty: 0 });
    }

    const catPillsHtml =
      '<div class="cat-pills compact">' +
      BAIT_CATEGORIES.map(
        (c) => `<button type="button" class="cat-pill${dropBaitCat === c.id ? ' active' : ''}" data-drop-cat="${c.id}">${c.name}</button>`
      ).join('') +
      '</div>';

    const ordered = [...available, ...empty];
    const itemsHtml = ordered
      .map(({ id, isBase, qty }) => {
        const b = BAITS[id];
        const isSelected = save.selectedBait === id;
        const isEmpty = !isBase && qty <= 0;
        const rightHtml = isEmpty
          ? `<span class="bait-option-buy" data-buy-redirect="${id}">Купить</span>`
          : `<span class="bait-option-qty">${isBase ? '∞' : `${qty} шт.`}</span>`;
        return `<button type="button" class="bait-option${isSelected ? ' selected' : ''}${isEmpty ? ' empty' : ''}" data-pick-bait="${id}" data-empty="${isEmpty ? '1' : '0'}">` +
          `<span class="bait-option-icon">${b.icon}</span>` +
          `<span class="bait-option-info"><div class="bait-option-name">${b.name}</div><div class="bait-option-desc">${b.desc}</div></span>` +
          `${rightHtml}</button>`;
      })
      .join('');

    ui.baitDropdown.innerHTML =
      `<div class="bait-dropdown-head"><span>Выбор наживки</span><span style="color:#94a3b8;font-weight:700;">${available.length}/${ordered.length}</span></div>` +
      catPillsHtml +
      `<button type="button" id="btn-dig-worms-drop" class="btn shop-equip-btn" style="width:100%;margin-bottom:6px;padding:6px 8px;font-size:11px;white-space:normal;line-height:1.2;">🪱 Накопать +10 червей${save.noAds ? '' : ' (реклама)'}</button>` +
      `<div class="bait-dropdown-list">${itemsHtml}</div>`;

    const digBtn = el('btn-dig-worms-drop');
    if (digBtn) {
      digBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        digBtn.disabled = true;
        digBtn.textContent = 'Загрузка...';
        if (!save.noAds) {
          const res = await showRewardedAd();
          if (!res.ok) {
            showToast(game, res.reason);
            renderBaitDropdown();
            return;
          }
        }
        save.baitCounts.worm = (save.baitCounts.worm || 0) + 10;
        if (!save.unlockedBaits.includes('worm')) save.unlockedBaits.push('worm');
        save.selectedBait = 'worm';
        persistSave(save);
        updateHud(game);
        renderBaitDropdown();
        showToast(game, '🪱 Накопали +10 червей!');
      });
    }

    ui.baitDropdown.querySelectorAll('[data-drop-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropBaitCat = btn.getAttribute('data-drop-cat') || 'all';
        renderBaitDropdown();
      });
    });

    ui.baitDropdown.querySelectorAll('[data-pick-bait]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bid = btn.getAttribute('data-pick-bait');
        const isEmpty = btn.getAttribute('data-empty') === '1';
        if (isEmpty) {
          closeBaitDropdown();
          const bCat = BAITS[bid]?.cat;
          setShopTab(bCat === 'spoons' || bCat === 'lures' ? 'lures' : 'baits');
          openModal(ui.shopModal);
          return;
        }
        save.selectedBait = bid;
        persistSave(save);
        updateHud(game);
        closeBaitDropdown();
        const curBait = BAITS[bid];
        const qtyTxt = BASE_BAITS.includes(bid) ? '∞' : `${save.baitCounts[bid] || 0} шт.`;
        showToast(game, `Наживка: ${curBait.name} (${qtyTxt})`);
      });
    });
  }

  function bindEvents() {
    let swipeStartX = null;
    ui.canvas.addEventListener('pointerdown', (e) => {
      if (isBaitDropdownOpen()) {
        closeBaitDropdown();
        return;
      }
      if (isChumDropdownOpen()) {
        closeChumDropdown();
        return;
      }
      if (isAnyModalOpen()) return;
      const rect = ui.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Прицельный бросок прикормки по тапу на воде
      if (game.chumAiming) {
        if (y >= getHorizonY(game) - 10 && y <= getNearWaterY(game) + 10) {
          throwChumToPoint(game, x, y, game.save.selectedChum);
        } else {
          game.chumAiming = false;
          showToast(game, 'Бросок прикормки отменён');
        }
        return;
      }

      // Тап по коту Рыжику на берегу — открывает угощение / мурлыканье!
      if (game.shoreCatBounds && game.state === 'idle') {
        const cb = game.shoreCatBounds;
        if (x >= cb.x && x <= cb.x + cb.w && y >= cb.y && y <= cb.y + cb.h) {
          openCatModal();
          return;
        }
      }

      // Прямой тап по 2-й донке / бубенчику при поклёвке — мгновенная подсечка!
      if (game.rodPod && game.rodPod.state === 'bite' && game.rodPodBounds) {
        const b = game.rodPodBounds;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          toggleRodPod(game);
          return;
        }
      }

      if (game.state === 'fighting') {
        swipeStartX = e.clientX;
        return;
      }
      if (game.state !== 'idle' && game.state !== 'waiting') return;
      if (y >= getHorizonY(game) - 10 && y <= getNearWaterY(game) + 10) {
        executeCastToPoint(game, x, y);
      }
    });

    ui.canvas.addEventListener('pointermove', (e) => {
      if (game.state === 'idle' && (game.save.hasSonar || game.save.hasBoat) && !isWinterSeason(game)) {
        const rect = ui.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const hY = getHorizonY(game);
        const nY = getNearWaterY(game);
        if (y >= hY && y <= nY) {
          const dRatio = 1 - Math.max(0, Math.min(1, (y - hY) / Math.max(1, nY - hY)));
          const depthCm = computeSpotDepthCm(game, dRatio);
          const zone = dRatio > 0.7 ? 'Яма' : (dRatio > 0.35 ? 'Бровка' : 'Мель');
          game.aimProbe = { x, y, depthCm, zone };
        } else {
          game.aimProbe = null;
        }
      } else {
        game.aimProbe = null;
      }
      if (game.state !== 'fighting' || swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      if (dx < -18) game.playerTilt = -1;
      else if (dx > 18) game.playerTilt = 1;
    });
    ui.canvas.addEventListener('pointerleave', () => { game.aimProbe = null; });

    const releaseTilt = () => {
      swipeStartX = null;
      game.playerTilt = 0;
    };

    let activeActionPointerId = null;
    let actionStartX = 0;

    ui.btnAction.addEventListener('pointerdown', (e) => {
      activeActionPointerId = e.pointerId;
      actionStartX = e.clientX;
      onActionDown(e);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeActionPointerId) return;
      if (game.state !== 'fighting') return;
      const dx = e.clientX - actionStartX;
      if (dx < -20) {
        game.playerTilt = -1;
      } else if (dx > 20) {
        game.playerTilt = 1;
      } else if (Math.abs(dx) < 12) {
        game.playerTilt = 0;
      }
      const shift = Math.max(-12, Math.min(12, dx * 0.28));
      const wrap = ui.btnAction.parentElement || ui.btnAction;
      wrap.style.transform = `translateX(${shift.toFixed(1)}px)`;
    });

    const resetActionPointer = () => {
      activeActionPointerId = null;
      const wrap = ui.btnAction.parentElement || ui.btnAction;
      wrap.style.transform = '';
      onActionUp();
      releaseTilt();
    };

    const handlePointerEnd = (e) => {
      if (e.pointerId === activeActionPointerId) {
        resetActionPointer();
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('blur', resetActionPointer);

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        closeBaitDropdown();
        setTimeout(flushPendingCatchIfClosed, 0);
        return;
      }
      if (isAnyModalOpen() || isBaitDropdownOpen()) return;
      if (game.state === 'fighting' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) {
        e.preventDefault();
        game.playerTilt = -1;
        return;
      }
      if (game.state === 'fighting' && (e.code === 'ArrowRight' || e.code === 'KeyD')) {
        e.preventDefault();
        game.playerTilt = 1;
        return;
      }
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (e.repeat) return;
      onActionDown();
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        game.playerTilt = 0;
        return;
      }
      if (e.code !== 'Space') return;
      e.preventDefault();
      onActionUp();
    });

    document.addEventListener('click', (e) => {
      if (isBaitDropdownOpen()) {
        const t = e.target;
        if (!ui.baitDropdown.contains(t) && !ui.btnBait.contains(t)) {
          closeBaitDropdown();
        }
      }
      setTimeout(flushPendingCatchIfClosed, 0);
    });

    if (ui.btnCatchSell) {
      ui.btnCatchSell.addEventListener('click', () => {
        resolvePendingCatch(game, 'sell');
        closeModal(ui.catchModal);
      });
    }

    if (ui.btnCatchRelease) {
      ui.btnCatchRelease.addEventListener('click', () => {
        resolvePendingCatch(game, 'release');
        closeModal(ui.catchModal);
      });
    }

    if (ui.btnCatchKeep) {
      ui.btnCatchKeep.addEventListener('click', () => {
        const keepCount = (game.save.keepnet || []).length;
        const keepCap = getKeepnetCap(game.save);
        resolvePendingCatch(game, keepCount < keepCap ? 'keep' : 'replace_smallest');
        closeModal(ui.catchModal);
      });
    }

    if (ui.btnTutorialClose) {
      ui.btnTutorialClose.addEventListener('click', () => {
        game.save.tutorialDone = true;
        game.save.tutorialStep = 5;
        persistSave(game.save);
        updateHud(game);
      });
    }

    if (ui.rodpodPill) {
      ui.rodpodPill.addEventListener('click', () => toggleRodPod(game));
    }

    ui.btnNet.addEventListener('click', () => {
      if (game.state === 'fighting' && game.currentFish) {
        triggerNetScoop(game);
      }
    });

    if (ui.btnTime) {
      ui.btnTime.addEventListener('click', () => {
        const tc = game.timeCycle;
        let next = 0.45;
        let label = 'День';
        if (tc < 0.14 || tc > 0.76) { next = 0.21; label = 'Рассвет (туман)'; }
        else if (tc < 0.30) { next = 0.45; label = 'День'; }
        else if (tc < 0.62) { next = 0.69; label = 'Закат'; }
        else { next = 0.86; label = 'Ночь (светлячки)'; }
        game.timeCycle = next;
        showToast(game, `Время суток: ${label}`);
      });
    }

    ui.btnTempo.addEventListener('click', () => {
      const order = ['steady', 'step', 'jerk'];
      const curIdx = Math.max(0, order.indexOf(game.save.spinTempo || 'steady'));
      const nextMode = order[(curIdx + 1) % order.length];
      game.save.spinTempo = nextMode;
      persistSave(game.save);
      updateHud(game);
      const msgs = {
        steady: 'Проводка: Ровная (щука, окунь, лосось, скумбрия)',
        step: 'Проводка: Ступенька у дна (судак, сом, треска, палтус)',
        jerk: 'Проводка: Твичинг (жерех, форель, таймень, павлиний окунь)',
      };
      showToast(game, msgs[nextMode]);
    });

    if (ui.btnSonarScan) {
      ui.btnSonarScan.addEventListener('click', () => {
        triggerSonarScan(game);
      });
    }

    ui.btnSound.addEventListener('click', () => {
      game.save.soundOn = !game.save.soundOn;
      if (!game.save.soundOn) game.sound.stopAllAmbient();
      persistSave(game.save);
      updateHud(game);
      showToast(game, game.save.soundOn ? 'Звук включён' : 'Звук выключен');
    });

    if (ui.btnSettings) {
      let devTapCount = 0;
      let devTapTimer = null;
      const settingsTitle = ui.settingsModal?.querySelector('.journal-title');
      if (settingsTitle) {
        settingsTitle.addEventListener('click', () => {
          devTapCount += 1;
          clearTimeout(devTapTimer);
          devTapTimer = setTimeout(() => { devTapCount = 0; }, 2500);
          if (devTapCount >= 5) {
            devTapCount = 0;
            const resetRow = el('settings-reset-row');
            if (resetRow) resetRow.classList.remove('hidden');
            showToast(game, 'Режим теста: кнопка сброса открыта');
          }
        });
      }

      ui.btnSettings.addEventListener('click', () => {
        resetConfirmArmed = false;
        if (ui.btnResetSave) ui.btnResetSave.textContent = 'Сбросить';
        const resetRow = el('settings-reset-row');
        if (resetRow) resetRow.classList.toggle('hidden', isVkEnvironment());
        const sfxPct = Math.round((game.save.sfxVolume ?? 0.85) * 100);
        const ambPct = Math.round((game.save.ambientVolume ?? 0.75) * 100);
        if (ui.volSfx) ui.volSfx.value = String(sfxPct);
        if (ui.volSfxVal) ui.volSfxVal.textContent = `${sfxPct}%`;
        if (ui.volAmbient) ui.volAmbient.value = String(ambPct);
        if (ui.volAmbientVal) ui.volAmbientVal.textContent = `${ambPct}%`;
        openModal(ui.settingsModal);
      });
    }

    if (ui.volSfx) {
      ui.volSfx.addEventListener('input', () => {
        const v = Number(ui.volSfx.value);
        game.save.sfxVolume = v / 100;
        if (ui.volSfxVal) ui.volSfxVal.textContent = `${v}%`;
        persistSave(game.save);
      });
    }

    if (ui.volAmbient) {
      ui.volAmbient.addEventListener('input', () => {
        const v = Number(ui.volAmbient.value);
        game.save.ambientVolume = v / 100;
        if (ui.volAmbientVal) ui.volAmbientVal.textContent = `${v}%`;
        if (v === 0) game.sound.stopAllAmbient();
        persistSave(game.save);
      });
    }

    if (ui.btnResetSave) {
      ui.btnResetSave.addEventListener('click', () => {
        if (!resetConfirmArmed) {
          resetConfirmArmed = true;
          ui.btnResetSave.textContent = 'Точно сбросить?';
          return;
        }
        const fresh = resetSaveStorage();
        Object.assign(game.save, fresh);
        game.iceHole = null;
        game.pendingCatch = null;
        resetConfirmArmed = false;
        ui.btnResetSave.textContent = 'Сбросить';
        resetToIdle(game, 'Прогресс сброшен!');
        closeModal(ui.settingsModal);
      });
    }

    ui.btnLeftToggle.addEventListener('click', () => {
      const collapsed = ui.leftWrap.classList.toggle('collapsed');
      ui.btnLeftToggle.textContent = collapsed ? '›' : '‹';
      if (collapsed) closeBaitDropdown();
    });

    ui.btnRightToggle.addEventListener('click', () => {
      const collapsed = ui.rightWrap.classList.toggle('collapsed');
      ui.btnRightToggle.textContent = collapsed ? '‹' : '›';
    });

    ui.btnBait.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isBaitDropdownOpen()) {
        closeBaitDropdown();
      } else {
        renderBaitDropdown();
        ui.baitDropdown.classList.remove('hidden');
      }
    });

    ui.btnTackle.addEventListener('click', () => {
      if (isWinterSeason(game)) {
        showToast(game, 'Зимой используется зимняя удочка для лунки');
        return;
      }
      const unlockedIndices = TACKLES.map((t, idx) => (isTackleUnlocked(game.save, t) ? idx : -1)).filter((i) => i >= 0);
      if (unlockedIndices.length <= 1) {
        showToast(game, 'Спиннинг откроется на 3 уровне, Донка — на 5 уровне');
        return;
      }
      const pos = unlockedIndices.indexOf(game.save.tackleIndex);
      game.save.tackleIndex = unlockedIndices[(pos + 1) % unlockedIndices.length];
      const newTackle = TACKLES[game.save.tackleIndex];
      game.save.selectedRod = pickBestOwnedRodForTackle(game.save, newTackle.id);
      const autoBait = pickBestBaitForTackle(game.save, newTackle.id, false);
      if (autoBait) {
        game.save.selectedBait = autoBait;
      }
      persistSave(game.save);
      updateHud(game);
      setActionUI(game);
      const baitName = BAITS[game.save.selectedBait]?.name || '';
      showToast(game, autoBait ? `${newTackle.name} • автоподбор: ${baitName}` : `Снасть: ${newTackle.name}`);
    });

    ui.btnDrag.addEventListener('click', () => {
      game.save.dragIndex = (game.save.dragIndex + 1) % DRAG_LEVELS.length;
      persistSave(game.save);
      updateHud(game);
      const d = DRAG_LEVELS[game.save.dragIndex];
      showToast(game, `Фрикцион: ${d.name} (${d.pct}%)`);
    });

    function isChumDropdownOpen() {
      return Boolean(ui.chumDropdown && !ui.chumDropdown.classList.contains('hidden'));
    }

    function closeChumDropdown() {
      if (ui.chumDropdown) ui.chumDropdown.classList.add('hidden');
    }

    function renderChumDropdown() {
      if (!ui.chumDropdown) return;
      const { save } = game;
      const inWater = game.state === 'waiting';
      const activeModel = getChumModel(save.selectedChum);
      const activeCnt = (save.chumCounts && save.chumCounts[activeModel.id]) || 0;
      const availCount = CATALOG_CHUMS.filter((c) => ((save.chumCounts && save.chumCounts[c.id]) || 0) > 0).length;

      const quickBtnHtml = activeCnt > 0
        ? (inWater
          ? `<button type="button" id="btn-chum-quick" class="btn shop-equip-btn" style="width:100%;margin-bottom:6px;padding:7px 8px;font-size:11px;line-height:1.2;white-space:normal;">🎯 Бросить «${activeModel.name}» к поплавку</button>`
          : `<button type="button" id="btn-chum-quick" class="btn shop-equip-btn" style="width:100%;margin-bottom:6px;padding:7px 8px;font-size:11px;line-height:1.2;white-space:normal;">🎯 Бросить «${activeModel.name}» в центр воды</button>`)
        : '';

      const rows = CATALOG_CHUMS.map((c) => {
        const cnt = (save.chumCounts && save.chumCounts[c.id]) || 0;
        const selected = save.selectedChum === c.id;
        const isEmpty = cnt <= 0;
        const rightHtml = isEmpty
          ? `<span class="bait-option-buy">Купить</span>`
          : `<span class="bait-option-qty">${cnt} шт.</span>`;
        return `<button type="button" class="bait-option${selected ? ' selected' : ''}${isEmpty ? ' empty' : ''}" data-chum-id="${c.id}">` +
          `<span class="bait-option-icon"><img src="${c.icon}" onerror="this.onerror=null;this.src='./ui/icons/chum.png'" alt="${c.name}" style="width:32px;height:32px;object-fit:contain;display:block;" /></span>` +
          `<span class="bait-option-info"><div class="bait-option-name">${c.name}</div><div class="bait-option-desc">${c.duration} с • Клёв +${Math.round((c.biteMult - 1) * 100)}%</div></span>` +
          `${rightHtml}</button>`;
      }).join('');

      ui.chumDropdown.innerHTML =
        `<div class="bait-dropdown-head"><span>Выбор прикормки</span><span style="color:#94a3b8;font-weight:700;">${availCount}/${CATALOG_CHUMS.length}</span></div>` +
        quickBtnHtml +
        `<div class="bait-dropdown-list">${rows}</div>`;

      const quickBtn = el('btn-chum-quick');
      if (quickBtn) {
        quickBtn.addEventListener('click', () => {
          closeChumDropdown();
          const tx = inWater ? game.bobberX : game.W * 0.5;
          const ty = inWater ? game.bobberY : game.H * 0.58;
          throwChumToPoint(game, tx, ty, activeModel.id);
        });
      }

      ui.chumDropdown.querySelectorAll('[data-chum-id]').forEach((row) => {
        row.addEventListener('click', () => {
          const cid = row.getAttribute('data-chum-id');
          const cnt = (save.chumCounts && save.chumCounts[cid]) || 0;
          if (cnt <= 0) {
            closeChumDropdown();
            setShopTab('chum');
            openModal(ui.shopModal);
            return;
          }
          save.selectedChum = cid;
          persistSave(save);
          updateHud(game);
          closeChumDropdown();
          if (game.state === 'waiting') {
            throwChumToPoint(game, game.bobberX, game.bobberY, cid);
          } else {
            game.chumAiming = true;
            if (ui.hintPill) ui.hintPill.textContent = `🎯 Тапните по воде, чтобы бросить «${getChumModel(cid).name}»`;
            showToast(game, 'Тапните по воде, куда бросить прикормку!');
          }
        });
      });
    }

    function openChumDropdown() {
      closeBaitDropdown();
      renderChumDropdown();
      if (ui.chumDropdown) ui.chumDropdown.classList.remove('hidden');
    }

    ui.btnChum.addEventListener('click', () => {
      if (isChumDropdownOpen()) closeChumDropdown();
      else openChumDropdown();
    });

    ui.btnLoc.addEventListener('click', () => {
      renderLocationsModal();
      openModal(ui.locModal);
    });

    ui.tabShopBaits.addEventListener('click', () => { setShopTab('baits'); renderShopBaits(); });
    ui.tabShopGear.addEventListener('click', () => { setShopTab('gear'); renderShopGearAndRepair(); });
    ui.tabShopRepair.addEventListener('click', () => { setShopTab('repair'); renderShopGearAndRepair(); });

    ui.btnShop.addEventListener('click', () => {
      renderShopBaits();
      renderShopGearAndRepair();
      setShopTab('baits');
      openModal(ui.shopModal);
    });

    function setQuestsTab(tab) {
      ui.tabQuestsMain.classList.toggle('active', tab === 'main');
      ui.tabQuestsTourney.classList.toggle('active', tab === 'tourney');
      ui.tabQuestsAchieve.classList.toggle('active', tab === 'achieve');
      ui.questsContent.classList.toggle('hidden', tab !== 'main');
      ui.tourneyContent.classList.toggle('hidden', tab !== 'tourney');
      ui.achieveContent.classList.toggle('hidden', tab !== 'achieve');
    }

    function renderQuestsMain() {
      const { save } = game;
      const q = QUEST_POOL[save.questIndex % QUEST_POOL.length];
      const ch = CHALLENGE_POOL[save.challengeIndex % CHALLENGE_POOL.length];
      const fod = FISH_SPECIES.find((item) => item.id === save.fishOfDay) || FISH_SPECIES[0];
      const ord = save.npcOrder;
      const fc = getBiteForecast(game);

      const forecastRows = fc.top
        .map((r) => `<div class="j-row" style="margin-top:3px;"><span>${r.sp.name} <span class="j-muted">(${r.bestBait})</span></span><span class="j-accent-green" style="font-weight:800;">${r.pct}%</span></div>`)
        .join('');

      const examIdx = save.rankExamLevel || 0;
      const curExam = RANK_EXAMS[examIdx];
      const examProg = curExam ? (save.rankExamProgress?.[curExam.level] || 0) : 0;
      const examHtml = curExam
        ? `<div class="list-item" style="border-color:rgba(217,119,6,0.55);"><div class="shop-item-info"><div class="shop-item-title j-accent-gold">🎖️ Экзамен: ${curExam.title}</div><div class="shop-item-desc">${curExam.desc} (${examProg}/${curExam.target}) → скидка −${curExam.discountPct}% в Лавке</div></div><span class="j-badge j-accent-gold">+${curExam.rewardGold} 🪙</span></div>`
        : `<div class="list-item" style="border-color:#15803d;"><div class="shop-item-info"><div class="shop-item-title j-accent-green">🎖️ Все разряды сданы (КМС)</div><div class="shop-item-desc">Ваша вечная скидка в Лавке: −15%</div></div><span class="j-badge">MAX</span></div>`;

      ui.questsContent.innerHTML =
        examHtml +
        `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:4px;"><div class="j-row"><span class="shop-item-title j-accent-teal">Прогноз клёва • ${fc.locName}</span><span class="j-badge">${fc.timeLabel}, ${fc.weatherLabel}</span></div>${forecastRows}</div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">${q.title}</div><div class="shop-item-desc">Прогресс: ${save.questProgress}/${q.target}</div></div><span class="j-badge j-accent-gold">+${q.reward} ${SILVER_ICO}</span></div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title j-accent-teal">Челлендж соседа: ${ch.title}</div><div class="shop-item-desc">Прогресс: ${save.challengeProgress}/${ch.target} • Реп: ${save.npcRep}</div></div><span class="j-badge j-accent-gold">+${ch.reward} ${SILVER_ICO}</span></div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">Рыба дня: ${fod.name} • Заказ: ${ord.name} (${ord.minW.toFixed(1)}+ кг)</div><div class="shop-item-desc">Двойная награда при продаже</div></div><span class="j-badge j-accent-rust">×2</span></div>`;

      if (ui.btnOpenAlbumFromQuests) {
        const openedCount = FISH_SPECIES.filter((sp) => !!save.encyclopedia[sp.id]).length;
        ui.btnOpenAlbumFromQuests.textContent = `Открыть мини-альбом (${openedCount}/${FISH_SPECIES.length})`;
      }
    }

    function renderTourneyTab() {
      const t = game.tournament;
      if (t) {
        const mins = Math.floor(t.timeLeft / 60);
        const secs = Math.floor(t.timeLeft % 60);
        const rows = getTournamentStandings(t)
          .map((r, idx) => `<div class="list-item${r.isPlayer ? ' j-player-row' : ''}"><div class="shop-item-title">#${idx + 1} ${r.name}</div><span class="j-badge${r.isPlayer ? ' j-accent-gold' : ''}">${r.score.toFixed(2)} ${t.mode.unit}</span></div>`)
          .join('');
        ui.tourneyContent.innerHTML =
          `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title j-accent-gold">${t.mode.title}</div><div class="shop-item-desc">Призы: 1м +250 сер. • 2м +130 сер. • 3м +70 сер.</div></div><span class="j-badge j-accent-rust">${mins}:${secs < 10 ? '0' : ''}${secs}</span></div>` +
          rows;
        return;
      }

      const duelCardHtml = game.duel
        ? `<div class="list-item" style="border-color:#d97706;"><div class="shop-item-info"><div class="shop-item-title j-accent-gold">⚔️ Дуэль 1 на 1 идёт!</div><div class="shop-item-desc">Вы: ${game.duel.playerKg.toFixed(2)} кг vs ${game.duel.botName}: ${game.duel.botKg.toFixed(2)} кг • Банк: ${game.duel.stake * 2} сер.</div></div><span class="j-badge">${Math.ceil(game.duel.timeLeft)}с</span></div>`
        : `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:4px;border-color:rgba(217,119,6,0.55);background:linear-gradient(180deg,#fff9e6,#f7e5b7);">` +
          `<div class="j-row"><span class="shop-item-title j-accent-gold">⚔️ Быстрая Дуэль 1 на 1</span><span class="j-badge">90 сек • ×2 банк</span></div>` +
          `<div class="shop-item-desc">Выберите ставку — кто наловит больший вес за 90 секунд, забирает двойной банк!</div>` +
          `<div class="duel-stake-row">` +
          `<button type="button" class="btn shop-equip-btn" data-start-duel="50" style="padding:6px 4px;font-size:11px;">50 ${SILVER_ICO}</button>` +
          `<button type="button" class="btn shop-buy-btn" data-start-duel="150" style="padding:6px 4px;font-size:11px;">150 ${SILVER_ICO}</button>` +
          `<button type="button" class="btn daily-claim-btn" data-start-duel="500" style="padding:6px 4px;font-size:11px;">500 ${SILVER_ICO}</button>` +
          `</div></div>`;

      const todayStr = new Date().toISOString().slice(0, 10);
      const nhDoneToday = game.save.nightHuntDate === todayStr;
      const nightHuntHtml = game.nightHunt
        ? `<div class="list-item" style="border-color:#38bdf8;"><div class="shop-item-info"><div class="shop-item-title j-accent-teal">🌙 Ночная вылазка идёт!</div><div class="shop-item-desc">Поймано донных гигантов: ${game.nightHunt.caught}/${game.nightHunt.target}</div></div><span class="j-badge">${Math.ceil(game.nightHunt.timer)}с</span></div>`
        : `<div class="list-item" style="border-color:rgba(56,189,248,0.5);"><div class="shop-item-info"><div class="shop-item-title j-accent-teal">🌙 Ночная вылазка на сома</div><div class="shop-item-desc">3 мин тумана, ×2 шанс на сома/угря/налима/белугу → +250 сер. +2 🪙</div></div><button type="button" class="btn shop-equip-btn" id="btn-start-nighthunt" ${nhDoneToday ? 'disabled' : ''} style="padding:6px 10px;font-size:11px;">${nhDoneToday ? 'Завтра' : 'Старт'}</button></div>`;

      ui.tourneyContent.innerHTML =
        duelCardHtml +
        nightHuntHtml +
        `<div class="j-muted" style="font-size:11px;text-align:center;margin-top:4px;">Побед в турнирах: <strong class="j-accent-gold">${game.save.tournamentsWon || 0}</strong> • Заезд длится 3 минуты</div>` +
        TOURNAMENT_MODES.map(
          (m, i) => `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">${m.title}</div><div class="shop-item-desc">${m.desc}</div></div><button type="button" class="btn shop-buy-btn" data-start-tourney="${i}">Старт</button></div>`
        ).join('');

      const nhBtn = el('btn-start-nighthunt');
      if (nhBtn) {
        nhBtn.addEventListener('click', () => {
          if (startNightHunt(game)) {
            closeModal(ui.questsModal);
            if (ui.homeScreen && !ui.homeScreen.classList.contains('hidden')) {
              enterWaterFromHome();
            }
          }
        });
      }

      ui.tourneyContent.querySelectorAll('[data-start-duel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stake = Number(btn.getAttribute('data-start-duel')) || 50;
          if (startDuel(game, stake)) {
            closeModal(ui.questsModal);
            if (ui.homeScreen && !ui.homeScreen.classList.contains('hidden')) {
              enterWaterFromHome();
            }
          }
        });
      });

      ui.tourneyContent.querySelectorAll('[data-start-tourney]').forEach((btn) => {
        btn.addEventListener('click', () => {
          startTournament(game, Number(btn.getAttribute('data-start-tourney')));
          renderTourneyTab();
        });
      });
    }

    function renderAchieveTab() {
      const { save } = game;
      ui.achieveContent.innerHTML = ACHIEVEMENTS.map((a) => {
        const val = a.getVal(save);
        const pct = Math.min(100, (val / a.target) * 100);
        const claimed = save.claimedAchievements.includes(a.id);
        const ready = val >= a.target && !claimed;
        const actionHtml = claimed
          ? '<span class="shop-owned-tag">Получено</span>'
          : (ready
            ? `<button type="button" class="btn shop-equip-btn" data-claim-ach="${a.id}">+${a.reward} сер.</button>`
            : `<span class="j-badge">${val}/${a.target}</span>`);
        return `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">${a.title}</div><div class="shop-item-desc">${a.desc}</div><div class="ach-bar"><div class="ach-fill" style="width:${pct}%"></div></div></div>${actionHtml}</div>`;
      }).join('');

      ui.achieveContent.querySelectorAll('[data-claim-ach]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.getAttribute('data-claim-ach');
          const a = ACHIEVEMENTS.find((item) => item.id === aid);
          if (!a || save.claimedAchievements.includes(aid)) return;
          save.claimedAchievements.push(aid);
          save.coins += a.reward;
          persistSave(save);
          updateHud(game);
          renderAchieveTab();
          showToast(game, `Достижение «${a.title}»: +${a.reward} сер.!`);
        });
      });
    }

    ui.tabQuestsMain.addEventListener('click', () => { setQuestsTab('main'); renderQuestsMain(); });
    ui.tabQuestsTourney.addEventListener('click', () => { setQuestsTab('tourney'); renderTourneyTab(); });
    ui.tabQuestsAchieve.addEventListener('click', () => { setQuestsTab('achieve'); renderAchieveTab(); });

    if (ui.tourneyPill) {
      ui.tourneyPill.addEventListener('click', () => {
        setQuestsTab('tourney');
        renderTourneyTab();
        openModal(ui.questsModal);
      });
    }

    ui.btnQuests.addEventListener('click', () => {
      setQuestsTab('main');
      renderQuestsMain();
      openModal(ui.questsModal);
    });

    ui.btnOpenAlbumFromQuests.addEventListener('click', () => {
      closeModal(ui.questsModal);
      renderBagModal();
      setBagTab('album');
      openModal(ui.bagModal);
    });

    ui.tabBagList.addEventListener('click', () => setBagTab('list'));
    ui.tabBagAlbum.addEventListener('click', () => setBagTab('album'));
    if (ui.tabBagStats) ui.tabBagStats.addEventListener('click', () => setBagTab('stats'));

    ui.btnBag.addEventListener('click', () => {
      renderBagModal();
      setBagTab('list');
      openModal(ui.bagModal);
    });

    // =========================================================
    // ГЛАВНЫЙ ЭКРАН «ИЗБА РЫБОЛОВА» И МОДАЛКИ МОНЕТИЗАЦИИ (VK)
    // =========================================================
    function getTodayStr() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function isDailyAvailable() {
      return game.save.dailyLastClaimDate !== getTodayStr();
    }

    function updateDailyNotifDot() {
      const dot = el('home-daily-dot');
      if (dot) dot.classList.toggle('hidden', !isDailyAvailable());
      if (typeof updateWheelHomeBadge === 'function') updateWheelHomeBadge();
    }

    let dailyWeek = 1;

    function openMysteryPreview(poolKey) {
      const pool = MYSTERY_POOLS[poolKey];
      const modal = el('mystery-preview-modal');
      const list = el('mystery-preview-list');
      if (!pool || !modal || !list) return;
      list.innerHTML = pool
        .map(
          (item) =>
            `<div class="mystery-row">` +
            `<img src="${item.icon}" alt="" />` +
            `<span class="mystery-row-label">${item.label}</span>` +
            `${item.rare ? '<span class="mystery-rare-pill">редко</span>' : ''}` +
            `</div>`
        )
        .join('');
      openModal(modal);
    }

    function grantDailyItem(item) {
      const { save } = game;
      if (item.type === 'coins') {
        const mult = isVipActive(save) ? 1.5 : 1.0;
        const amt = Math.round(item.qty * mult);
        save.coins += amt;
        return `+${amt} сер.`;
      }
      if (item.type === 'gold') {
        save.gold = (save.gold || 0) + item.qty;
        return `+${item.qty} 🪙`;
      }
      if (item.type === 'bait') {
        save.baitCounts[item.id] = (save.baitCounts[item.id] || 0) + item.qty;
        if (!save.unlockedBaits.includes(item.id)) save.unlockedBaits.push(item.id);
        return `${BAITS[item.id]?.name || item.id} ×${item.qty}`;
      }
      if (item.type === 'xp_boost') {
        save.xpBoostFish = (save.xpBoostFish || 0) + item.qty;
        return `×2 опыта на ${item.qty} рыб`;
      }
      if (item.type === 'zhor') {
        game.zhorTimer = Math.max(game.zhorTimer || 0, item.qty);
        return `ЖОР ×2 (${Math.round(item.qty / 60)} мин)`;
      }
      if (item.type === 'vip') {
        const now = Date.now();
        const base = save.vipUntil && save.vipUntil > now ? save.vipUntil : now;
        save.vipUntil = base + item.qty * 86400000;
        return `VIP на ${item.qty} дн.`;
      }
      return '';
    }

    function renderDailyModal() {
      const grid = el('daily-grid');
      const pill = el('daily-day-pill');
      const claimBtn = el('btn-daily-claim');
      const w1 = el('tab-daily-w1');
      const w2 = el('tab-daily-w2');
      if (!grid || !claimBtn) return;

      const { save } = game;
      const available = isDailyAvailable();
      const claimedCount = Math.min(14, Math.max(0, save.dailyDay || 0));
      const todayDay = available ? ((claimedCount % 14) + 1) : claimedCount || 1;
      if (pill) pill.textContent = `День ${todayDay} из 14`;

      if (w1) w1.classList.toggle('active', dailyWeek === 1);
      if (w2) w2.classList.toggle('active', dailyWeek === 2);

      const startIdx = dailyWeek === 1 ? 0 : 7;
      const slice = DAILY_REWARDS.slice(startIdx, startIdx + 7);
      grid.innerHTML = slice
        .map((r) => {
          const isClaimed = available
            ? r.day <= (claimedCount % 14)
            : r.day <= claimedCount;
          const isToday = available && r.day === todayDay;
          const isTomorrow = available && r.day === ((todayDay % 14) + 1);
          const classes = ['daily-card'];
          if (r.wide) classes.push('wide');
          if (r.mystery) classes.push('mystery');
          if (isToday) classes.push('today');
          else if (isClaimed) classes.push('claimed');

          let badge = '';
          if (isToday) badge = '<span class="daily-card-badge">Сегодня</span>';
          else if (isClaimed) badge = '<span class="daily-card-badge">Получено ✓</span>';
          else if (isTomorrow) badge = '<span class="daily-card-badge">Завтра</span>';
          else if (r.day > todayDay) badge = `<span class="daily-card-badge">через ${r.day - todayDay} дн.</span>`;

          const qBadge = r.mystery ? '<span class="daily-mystery-badge" title="Что может выпасть">?</span>' : '';
          const iconHtml = r.mystery
            ? `<div class="daily-icon-wrap"><img class="daily-card-img" src="${r.icon}" alt="${r.title}" />${qBadge}</div>`
            : `<img class="daily-card-img" src="${r.icon}" alt="${r.title}" />`;

          return (
            `<div class="${classes.join(' ')}" ${r.mystery ? `data-mystery-pool="${r.mystery}"` : ''}>` +
            `<span class="daily-card-num">${r.day}</span>` +
            badge +
            iconHtml +
            `<div><div class="daily-card-title">${r.title}</div>${r.sub ? `<div class="daily-card-sub">${r.sub}</div>` : ''}</div>` +
            `</div>`
          );
        })
        .join('');

      grid.querySelectorAll('[data-mystery-pool]').forEach((card) => {
        card.addEventListener('click', () => {
          openMysteryPreview(card.getAttribute('data-mystery-pool'));
        });
      });

      claimBtn.disabled = !available;
      claimBtn.textContent = available ? 'Забрать' : 'Получено сегодня ✓';
    }

    function openDailyModal() {
      const modal = el('daily-modal');
      if (!modal) return;
      const available = isDailyAvailable();
      const nextDay = ((game.save.dailyDay || 0) % 14) + 1;
      dailyWeek = (available ? nextDay : (game.save.dailyDay || 1)) > 7 ? 2 : 1;
      renderDailyModal();
      openModal(modal);
    }

    function claimDailyReward() {
      if (!isDailyAvailable()) return;
      const { save } = game;
      const nextDay = ((save.dailyDay || 0) % 14) + 1;
      const reward = DAILY_REWARDS[nextDay - 1];
      if (!reward) return;

      const gained = [];
      if (reward.mystery) {
        const pool = MYSTERY_POOLS[reward.mystery] || MYSTERY_POOLS.week1;
        const total = pool.reduce((s, x) => s + x.weight, 0);
        let roll = Math.random() * total;
        let picked = pool[0];
        for (const it of pool) {
          roll -= it.weight;
          if (roll <= 0) { picked = it; break; }
        }
        gained.push(`Тайник: ${grantDailyItem(picked)}`);
      } else if (reward.items) {
        for (const it of reward.items) gained.push(grantDailyItem(it));
      }

      save.dailyDay = nextDay >= 14 ? 14 : nextDay;
      save.dailyLastClaimDate = getTodayStr();
      persistSave(save);
      updateHud(game);
      updateDailyNotifDot();
      renderDailyModal();
      showToast(game, `Подарок дня ${nextDay}: ${gained.join(', ')}`);
    }

    function enterWaterFromHome() {
      if (!ui.homeScreen) return;
      if (game.sound && game.sound.ensure) game.sound.ensure();
      if (game.sound && game.sound.stopCabinAmbient) game.sound.stopCabinAmbient();
      ui.homeScreen.classList.add('closing');
      setTimeout(() => {
        ui.homeScreen.classList.add('hidden');
        ui.homeScreen.classList.remove('closing');
      }, 260);
    }

    function actuallyEnterCabin() {
      if (!ui.homeScreen) return;
      document.body.classList.remove('zen-mode');
      resetToIdle(game);
      game.rodPod = null;
      game.netScoop = null;
      game.chaseSwirl = null;
      if (game.sound && game.sound.stopLakeAmbient) game.sound.stopLakeAmbient();
      ui.homeScreen.classList.remove('hidden', 'closing');
      updateHud(game);
      updateDailyNotifDot();
      if (game.sessionStats && game.sessionStats.count >= 2) {
        const st = game.sessionStats;
        showToast(
          game,
          `🎣 Итоги вылазки: ${st.count} рыб · ${st.totalKg.toFixed(1)} кг • Лучшая: ${st.bestName} (${st.bestKg.toFixed(2)} кг)`
        );
      }
      game.sessionStats = null;
      maybeShowInterstitialAd(game.save);
      if (isDailyAvailable() && !isAnyModalOpen()) {
        setTimeout(() => {
          if (ui.homeScreen && !ui.homeScreen.classList.contains('hidden') && isDailyAvailable() && !isAnyModalOpen()) {
            openDailyModal();
          }
        }, 350);
      }
    }

    function returnToHomeCabin() {
      if (!ui.homeScreen) return;
      if (game.sound && game.sound.ensure) game.sound.ensure();
      if (game.tournament) {
        const leaveModal = el('leave-tourney-modal');
        if (leaveModal) {
          openModal(leaveModal);
          return;
        }
      }
      actuallyEnterCabin();
    }

    async function handleVkPurchase(productId, onGranted) {
      const res = await purchaseVkProduct(productId);
      if (!res.ok) {
        showToast(game, res.reason || 'Покупка отменена');
        return;
      }
      onGranted(res.product, res.mode);
      persistSave(game.save);
      updateHud(game);
    }

    function applyRewardObj(rew) {
      const { save } = game;
      if (rew.type === 'coins') {
        save.coins += rew.amount;
      } else if (rew.type === 'gold') {
        save.gold = (save.gold || 0) + rew.amount;
      } else if (rew.type === 'bait') {
        if (!save.unlockedBaits.includes(rew.baitId)) save.unlockedBaits.push(rew.baitId);
        save.baitCounts[rew.baitId] = (save.baitCounts[rew.baitId] || 0) + rew.amount;
      } else if (rew.type === 'chum') {
        if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
        save.chumCounts[rew.chumId] = (save.chumCounts[rew.chumId] || 0) + rew.amount;
      } else if (rew.type === 'zhor') {
        game.zhorTimer = Math.max(game.zhorTimer || 0, rew.amount || 180);
      } else if (rew.type === 'keepnet_cap') {
        save.keepnetExtraCap = (save.keepnetExtraCap || 0) + (rew.amount || 5);
      } else if (rew.type === 'pass_finale') {
        save.gold = (save.gold || 0) + (rew.gold || 2);
        if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
        save.chumCounts[rew.chumId] = (save.chumCounts[rew.chumId] || 0) + (rew.chumQty || 3);
      }
    }

    function renderVipModal() {
      const { save } = game;
      const box = el('vip-content');
      const pill = el('vip-status-pill');
      if (!box) return;
      const vipOn = isVipActive(save);
      const daysLeft = vipOn ? Math.max(1, Math.ceil((save.vipUntil - Date.now()) / 86400000)) : 0;
      if (pill) pill.textContent = vipOn ? `Активен (${daysLeft} д.)` : 'Не активен';

      const prod = VK_PRODUCTS.vip_30d;
      const modeHint = isVkEnvironment() ? 'Оплата через VK Pay' : 'Демо-режим VK Pay (вне ВК)';
      box.innerHTML =
        `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:6px;">` +
        `<div class="shop-item-title j-accent-gold">Преимущества Клуба рыболова</div>` +
        `<div class="j-row"><span>Бонус к серебру и опыту за улов</span><strong class="j-accent-green">+30%</strong></div>` +
        `<div class="j-row"><span>Вместимость садка</span><strong class="j-accent-green">30 мест</strong></div>` +
        `<div class="j-row"><span>Ремонт снастей в Лавке</span><strong class="j-accent-green">Бесплатно</strong></div>` +
        `<div class="j-row"><span>Золотая корона в профиле</span><strong class="j-accent-gold">👑 VIP</strong></div>` +
        `</div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">${prod.title}</div><div class="shop-item-desc">${modeHint}</div></div><button type="button" id="btn-buy-vip" class="btn shop-buy-btn">${prod.priceLabel}</button></div>`;

      const buyBtn = el('btn-buy-vip');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          handleVkPurchase('vip_30d', (_, mode) => {
            const base = Math.max(Date.now(), save.vipUntil || 0);
            save.vipUntil = base + 30 * 86400000;
            showToast(game, `👑 Клуб рыболова активирован на 30 дней!${mode === 'demo' ? ' (тест)' : ''}`);
            renderVipModal();
          });
        });
      }
    }

    let passTab = 'rewards';

    function grantPassPlusBoost(save) {
      const prog = getSeasonPassProgress(save);
      const targetLvl = Math.min(SEASON_PASS_MAX_LEVEL, prog.level + 10);
      const targetRow = SEASON_PASS_LEVELS.find((r) => r.level === targetLvl);
      if (targetRow && (save.seasonPassXp || 0) < targetRow.xpRequired) {
        save.seasonPassXp = targetRow.xpRequired;
      }
      save.gold = (save.gold || 0) + 10;
      save.seasonPassPremium = true;
      save.seasonPassPlus = true;
    }

    function renderPassModal() {
      const { save } = game;
      ensurePassDailyCounters(save);
      const meta = getCurrentSeasonMeta();
      const prog = getSeasonPassProgress(save);
      const curLvl = prog.level;

      const titleEl = el('pass-season-title');
      if (titleEl) titleEl.textContent = meta.name;
      const pill = el('pass-lvl-pill');
      if (pill) pill.textContent = `Ур. ${curLvl}/30 • ${meta.daysLeft} дн.`;

      const progWrap = el('pass-prog-wrap');
      if (progWrap) {
        const rightLbl = curLvl >= SEASON_PASS_MAX_LEVEL
          ? `Улов сезона: ${prog.bonusClaimed}/${SEASON_PASS_BONUS_MAX}`
          : `${prog.curInLvl} / ${prog.needInLvl} очков`;
        progWrap.innerHTML =
          `<div class="pass-prog-meta"><span>Уровень ${curLvl}${curLvl < 30 ? ` → ${curLvl + 1}` : ' (Макс.)'}</span><span>${rightLbl}</span></div>` +
          `<div class="pass-prog-bar"><div class="pass-prog-fill" style="width:${prog.pct.toFixed(1)}%"></div></div>`;
      }

      const tabRew = el('tab-pass-rewards');
      const tabHow = el('tab-pass-howto');
      if (tabRew) tabRew.classList.toggle('active', passTab === 'rewards');
      if (tabHow) tabHow.classList.toggle('active', passTab === 'howto');

      const headBox = el('pass-header-box');
      const list = el('pass-list');
      const nextGoalBox = el('pass-next-goal');
      if (!list) return;

      if (headBox) {
        const prodPro = VK_PRODUCTS.season_pass_pro;
        const prodPlus = VK_PRODUCTS.season_pass_plus;
        if (save.seasonPassPlus) {
          headBox.innerHTML = `<div class="list-item" style="justify-content:center;margin-bottom:6px;"><span class="shop-owned-tag">👑 Пасс+ активен • Легенда сезона</span></div>`;
        } else if (save.seasonPassPremium) {
          headBox.innerHTML = `<div class="list-item" style="margin-bottom:6px;"><div class="shop-item-info"><div class="shop-item-title j-accent-gold">✦ Золотой Пасс активен</div><div class="shop-item-desc">Улучшите до Пасс+: +10 уровней сразу и +10 🪙</div></div><button type="button" id="btn-buy-pass-plus" class="btn shop-buy-btn">${prodPlus.priceLabel}</button></div>`;
        } else {
          headBox.innerHTML =
            `<div class="pass-upgrade-grid">` +
            `<div class="pass-tier-card">` +
            `<div><div class="pass-tier-title"><span>Золотой Пасс</span></div><div class="pass-tier-desc">30 наград: 8 🪙, 4200 сер., прикормки, садок +5, +10% XP</div></div>` +
            `<button type="button" id="btn-buy-pass" class="btn shop-equip-btn" style="width:100%;padding:6px 8px;font-size:11px;">${prodPro.priceLabel}</button>` +
            `</div>` +
            `<div class="pass-tier-card plus">` +
            `<div><div class="pass-tier-title"><span>Пасс+</span><span class="pass-tier-badge">+10 ур.</span></div><div class="pass-tier-desc">Всё из Пасса + сразу 10 уровней и +10 🪙 золота!</div></div>` +
            `<button type="button" id="btn-buy-pass-plus" class="btn shop-buy-btn" style="width:100%;padding:6px 8px;font-size:11px;">${prodPlus.priceLabel}</button>` +
            `</div>` +
            `</div>`;
        }

        const buyPass = el('btn-buy-pass');
        if (buyPass) {
          buyPass.addEventListener('click', () => {
            handleVkPurchase('season_pass_pro', (_, mode) => {
              save.seasonPassPremium = true;
              showToast(game, `✦ Золотой Пасс сезона открыт!${mode === 'demo' ? ' (тест)' : ''}`);
              renderPassModal();
            });
          });
        }
        const buyPlus = el('btn-buy-pass-plus');
        if (buyPlus) {
          buyPlus.addEventListener('click', () => {
            handleVkPurchase('season_pass_plus', (_, mode) => {
              grantPassPlusBoost(save);
              showToast(game, `👑 Пасс+ открыт! +10 уровней и +10 🪙!${mode === 'demo' ? ' (тест)' : ''}`);
              renderPassModal();
            });
          });
        }
      }

      if (passTab === 'howto') {
        if (nextGoalBox) nextGoalBox.classList.add('hidden');
        list.innerHTML =
          `<div class="pass-howto-card"><div><div class="shop-item-title">🐟 Пойманная рыба</div><div class="shop-item-desc">Каждая пойманная рыба приносит очко Пасса без ограничений</div></div><div class="pass-howto-pts">+1 очко</div></div>` +
          `<div class="pass-howto-card"><div><div class="shop-item-title">⭐ Первая рыба дня</div><div class="shop-item-desc">${save.passFirstFishDone ? 'Сегодня уже получено ✓' : 'Поймайте любую рыбу сегодня'}</div></div><div class="pass-howto-pts">${save.passFirstFishDone ? '✓' : '+20 очков'}</div></div>` +
          `<div class="pass-howto-card"><div><div class="shop-item-title">📋 Задания и спецзаказы</div><div class="shop-item-desc">До 3 наград в день • Выполнено: ${save.passTasksDoneToday || 0}/3</div></div><div class="pass-howto-pts">+30 очков</div></div>` +
          `<div class="pass-howto-card"><div><div class="shop-item-title">🏆 Турнир дня</div><div class="shop-item-desc">${save.passTourneyDoneToday ? 'Сегодня уже получено ✓' : '+40 за участие или +75 за 1 место'}</div></div><div class="pass-howto-pts">${save.passTourneyDoneToday ? '✓' : '+40 / +75'}</div></div>` +
          `<div class="pass-howto-card"><div><div class="shop-item-title">🎁 После 30-го уровня — «Улов сезона»</div><div class="shop-item-desc">Только с Золотым Пассом: каждые ${SEASON_PASS_BONUS_STEP} очков дают Золотой жор ×1 + 100 сер. (до ${SEASON_PASS_BONUS_MAX} раз)</div></div><div class="pass-howto-pts">${prog.bonusClaimed}/${SEASON_PASS_BONUS_MAX}</div></div>`;
        return;
      }

      let rowsHtml = SEASON_PASS_LEVELS.map((row) => {
        const reached = curLvl >= row.level;
        const freeClaimed = (save.seasonPassClaimedFree || []).includes(row.level);
        const proClaimed = (save.seasonPassClaimedPro || []).includes(row.level);

        const freeBtn = freeClaimed
          ? '<span class="shop-owned-tag">✓</span>'
          : (reached
            ? `<button type="button" class="btn shop-equip-btn" style="padding:3px 7px;font-size:10px;" data-claim-free="${row.level}">Забрать</button>`
            : '<span class="j-muted" style="font-size:9px;">Бесплатно</span>');

        const proBtn = proClaimed
          ? '<span class="shop-owned-tag">✓</span>'
          : (reached && save.seasonPassPremium
            ? `<button type="button" class="btn shop-buy-btn" style="padding:3px 7px;font-size:10px;" data-claim-pro="${row.level}">Забрать</button>`
            : `<span class="j-accent-gold" style="font-size:9px;">${save.seasonPassPremium ? 'Пасс' : '🔒 Пасс'}</span>`);

        const freeIcon = row.freeReward.icon ? `<img class="pass-rew-icon" src="${row.freeReward.icon}" alt="" />` : '';
        const proIcon = row.proReward.icon ? `<img class="pass-rew-icon" src="${row.proReward.icon}" alt="" />` : '';

        return (
          `<div class="pass-row${reached ? ' reached' : ''}">` +
          `<div class="pass-lvl-num">${row.level}</div>` +
          `<div class="pass-track-cell${row.freeReward.highlight ? ' milestone' : ''}">${freeIcon}<span>${row.freeReward.short || row.freeReward.label}</span>${freeBtn}</div>` +
          `<div class="pass-track-cell pro${row.proReward.highlight ? ' milestone' : ''}">${proIcon}<span>${row.proReward.short || row.proReward.label}</span>${proBtn}</div>` +
          `</div>`
        );
      }).join('');

      // Бонусный «Улов сезона» после 30-го уровня
      rowsHtml +=
        `<div class="pass-howto-card" style="margin-top:4px;border-color:#d97706;">` +
        `<img class="pass-rew-icon" src="./tackle/chum_trophy.png" alt="" />` +
        `<div style="flex:1;"><div class="shop-item-title">Улов сезона (${prog.bonusClaimed}/${SEASON_PASS_BONUS_MAX})</div><div class="shop-item-desc">Каждые ${SEASON_PASS_BONUS_STEP} очков после 30 ур.: Золотой жор ×1 + 100 сер.</div></div>` +
        (prog.bonusAvail > 0
          ? `<button type="button" id="btn-pass-claim-bonus" class="btn shop-buy-btn" style="padding:5px 9px;font-size:11px;">Забрать (${prog.bonusAvail})</button>`
          : `<span class="j-muted" style="font-size:10px;">${save.seasonPassPremium ? 'Копите очки' : '🔒 Пасс'}</span>`) +
        `</div>`;

      list.innerHTML = rowsHtml;

      // Полоска ближайшей крупной цели внизу
      if (nextGoalBox) {
        const nextMilestone = SEASON_PASS_LEVELS.find((r) => r.level > curLvl && (r.proReward.highlight || r.freeReward.highlight));
        if (nextMilestone) {
          const leftPts = Math.max(0, nextMilestone.xpRequired - prog.xp);
          const rew = nextMilestone.proReward.highlight ? nextMilestone.proReward : nextMilestone.freeReward;
          nextGoalBox.innerHTML = `<span>🎯 Ур. ${nextMilestone.level}: ${rew.label}</span><span class="j-accent-gold">ещё ${leftPts} очков</span>`;
          nextGoalBox.classList.remove('hidden');
        } else {
          nextGoalBox.classList.add('hidden');
        }
      }

      list.querySelectorAll('[data-claim-free]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lvl = Number(btn.getAttribute('data-claim-free'));
          const row = SEASON_PASS_LEVELS.find((r) => r.level === lvl);
          if (!row || save.seasonPassClaimedFree.includes(lvl)) return;
          save.seasonPassClaimedFree.push(lvl);
          applyRewardObj(row.freeReward);
          persistSave(save);
          updateHud(game);
          renderPassModal();
          showToast(game, `Награда Пасса (ур. ${lvl}): ${row.freeReward.label}`);
        });
      });

      list.querySelectorAll('[data-claim-pro]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lvl = Number(btn.getAttribute('data-claim-pro'));
          const row = SEASON_PASS_LEVELS.find((r) => r.level === lvl);
          if (!row || !save.seasonPassPremium || save.seasonPassClaimedPro.includes(lvl)) return;
          save.seasonPassClaimedPro.push(lvl);
          applyRewardObj(row.proReward);
          persistSave(save);
          updateHud(game);
          renderPassModal();
          showToast(game, `Золотая награда (ур. ${lvl}): ${row.proReward.label}`);
        });
      });

      const bonusBtn = el('btn-pass-claim-bonus');
      if (bonusBtn) {
        bonusBtn.addEventListener('click', () => {
          const p = getSeasonPassProgress(save);
          if (p.bonusAvail <= 0) return;
          save.seasonPassBonusClaimed = (save.seasonPassBonusClaimed || 0) + 1;
          save.coins += 100;
          if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
          save.chumCounts.chum_trophy = (save.chumCounts.chum_trophy || 0) + 1;
          persistSave(save);
          updateHud(game);
          renderPassModal();
          showToast(game, '🎁 Улов сезона: Золотой жор ×1 + 100 сер.!');
        });
      }
    }

    function renderGoldModal() {
      const { save } = game;
      const box = el('gold-content');
      const pill = el('gold-modal-pill');
      if (!box) return;
      if (pill) pill.textContent = `${save.gold || 0} 🪙`;

      const modeHint = isVkEnvironment() ? 'Оплата голосами VK' : 'Демо-режим VK Pay (вне ВК)';
      const starterHtml = save.starterPackBought
        ? ''
        : `<div class="list-item j-player-row"><div class="shop-item-info"><div class="shop-item-title j-accent-rust">🎁 Набор новичка (-70%)</div><div class="shop-item-desc">${VK_PRODUCTS.starter_pack.desc}</div></div><button type="button" id="btn-buy-starter" class="btn shop-buy-btn">${VK_PRODUCTS.starter_pack.priceLabel}</button></div>`;

      const goldSpendHtml =
        `<div class="guide-lbl" style="padding:2px 2px 0;">Потратить Золото (🪙)</div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">Элитный прикорм (ЖОР ×2)</div><div class="shop-item-desc">Мгновенно включает ЖОР ×2 на 5 минут</div></div><button type="button" id="btn-spend-zhor" class="btn shop-equip-btn">15 🪙</button></div>` +
        `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title">Расширение садка (+15 мест)</div><div class="shop-item-desc">Увеличивает садок навсегда (сейчас ${getKeepnetCap(save)} мест)</div></div><button type="button" id="btn-spend-keepcap" class="btn shop-equip-btn">35 🪙</button></div>`;

      const goldPacks = GOLD_PACKS
        .map((p) => `<div class="list-item"><div class="shop-item-info"><div class="shop-item-title"><span class="j-accent-gold">✦</span> ${p.title}</div><div class="shop-item-desc">${modeHint}</div></div><button type="button" class="btn shop-buy-btn" data-buy-gold="${p.id}">${p.priceLabel}</button></div>`)
        .join('');

      box.innerHTML = starterHtml + goldSpendHtml + `<div class="guide-lbl" style="padding:4px 2px 0;">Пополнить Золото</div>` + goldPacks;

      const starterBtn = el('btn-buy-starter');
      if (starterBtn) {
        starterBtn.addEventListener('click', () => {
          handleVkPurchase('starter_pack', (_, mode) => {
            save.starterPackBought = true;
            save.coins += 500;
            if (!save.ownedRods.includes('carbon_match')) save.ownedRods.push('carbon_match');
            save.selectedRod = 'carbon_match';
            if (!save.ownedReels.includes('silver_2000')) save.ownedReels.push('silver_2000');
            save.selectedReel = 'silver_2000';
            for (const [bid, qty] of [['wobbler', 5], ['boilie', 5], ['livebait', 5]]) {
              if (!save.unlockedBaits.includes(bid)) save.unlockedBaits.push(bid);
              save.baitCounts[bid] = (save.baitCounts[bid] || 0) + qty;
            }
            showToast(game, `🎁 Набор новичка получен! +500 сер. и снасти${mode === 'demo' ? ' (тест)' : ''}`);
            renderGoldModal();
          });
        });
      }

      const zhorBtn = el('btn-spend-zhor');
      if (zhorBtn) {
        zhorBtn.addEventListener('click', () => {
          if ((save.gold || 0) < 15) { showToast(game, 'Недостаточно Золота (нужно 15 🪙)'); return; }
          save.gold -= 15;
          game.zhorTimer = 300;
          persistSave(save);
          updateHud(game);
          renderGoldModal();
          showToast(game, '🔥 Элитный прикорм активирован: ЖОР ×2 на 5 минут!');
        });
      }

      const capBtn = el('btn-spend-keepcap');
      if (capBtn) {
        capBtn.addEventListener('click', () => {
          if ((save.gold || 0) < 35) { showToast(game, 'Недостаточно Золота (нужно 35 🪙)'); return; }
          save.gold -= 35;
          save.keepnetExtraCap = (save.keepnetExtraCap || 0) + 15;
          persistSave(save);
          updateHud(game);
          renderGoldModal();
          showToast(game, `Садок расширен! Теперь ${getKeepnetCap(save)} мест.`);
        });
      }

      box.querySelectorAll('[data-buy-gold]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-buy-gold');
          handleVkPurchase(pid, (prod, mode) => {
            save.gold = (save.gold || 0) + prod.gold;
            showToast(game, `Зачислено +${prod.gold} 🪙 Золота!${mode === 'demo' ? ' (тест)' : ''}`);
            renderGoldModal();
          });
        });
      });
    }

    if (ui.btnHome) ui.btnHome.addEventListener('click', returnToHomeCabin);
    const bindClick = (id, fn) => { const n = el(id); if (n) n.addEventListener('click', fn); };
    bindClick('btn-stay-tourney', () => closeModal(el('leave-tourney-modal')));
    function grantShareDailyBonus(label) {
      const today = getTodayStr();
      if (game.save.lastShareRewardDate !== today) {
        game.save.lastShareRewardDate = today;
        game.save.coins += 50;
        persistSave(game.save);
        updateHud(game);
        const btn = el('btn-catch-share');
        if (btn) btn.textContent = '📢 На стену';
        const sBtn = el('btn-catch-story');
        if (sBtn) sBtn.textContent = '📸 В Историю';
        showToast(game, `${label} Награда: +50 сер.`);
      } else {
        showToast(game, label);
      }
    }

    function renderTrophyStoryBlob(entry) {
      const c = document.createElement('canvas');
      c.width = 540;
      c.height = 960;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 960);
      g.addColorStop(0, '#0f2336');
      g.addColorStop(0.5, '#193b52');
      g.addColorStop(1, '#0b1824');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 540, 960);

      // Золотая рамка
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 5;
      ctx.strokeRect(22, 22, 496, 916);

      // Заголовок игры
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ТИХИЙ ЗАТОН', 270, 92);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText(entry.isTrophy ? '🏆 ТРОФЕЙНЫЙ УЛОВ' : (entry.isNewRecord ? '🏆 НОВЫЙ РЕКОРД' : '🎣 МОЙ УЛОВ'), 270, 128);

      // Карточка с рыбой из catchCanvas
      if (ui.catchCanvas) {
        ctx.save();
        ctx.fillStyle = 'rgba(246, 236, 214, 0.96)';
        ctx.fillRect(45, 220, 450, 290);
        ctx.drawImage(ui.catchCanvas, 55, 230, 430, 270);
        ctx.restore();
      }

      // Название и вес
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 40px Georgia, serif';
      ctx.fillText(entry.name || 'Рыба', 270, 590);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 50px system-ui, sans-serif';
      ctx.fillText(`${Number(entry.weight || 0).toFixed(2)} кг`, 270, 656);

      if (entry.locName) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
        ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText(`Локация: ${entry.locName}`, 270, 710);
      }

      ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText('Попробуй побить мой рекорд в ВК!', 270, 815);

      return c.toDataURL('image/png');
    }

    bindClick('btn-catch-share', async () => {
      const entry = game.lastCaughtFish;
      if (!entry || entry.isGuide || entry.isSpecial) return;
      const wStr = Number(entry.weight || 0).toFixed(2);
      const locPart = entry.locName ? ` на локации «${entry.locName}»` : '';
      let msg = `🎣 Мой улов в игре «Тихий Затон»: ${entry.name} — ${wStr} кг${locPart}! Заходи на рыбалку!`;
      if (entry.isNewRecord && entry.isTrophy) {
        msg = `🏆 Новый рекорд! Поймал трофейную рыбу: ${entry.name} (${wStr} кг)${locPart} в игре «Тихий Затон»! Попробуй побить мой рекорд 🎣`;
      } else if (entry.isTrophy) {
        msg = `🎣 Трофейный улов в «Тихом Затоне»! Поймал: ${entry.name} — ${wStr} кг${locPart}. Заходи на рыбалку!`;
      } else if (entry.isNewRecord) {
        msg = `🏆 Новый личный рекорд в «Тихом Затоне»: ${entry.name} на ${wStr} кг${locPart}! Попробуй поймать крупнее 🎣`;
      }
      const res = await shareVkWallPost(msg);
      if (!res.ok) {
        showToast(game, res.reason);
        return;
      }
      grantShareDailyBonus('Запись опубликована на стене ВК!');
    });

    bindClick('btn-catch-story', async () => {
      const entry = game.lastCaughtFish;
      if (!entry || entry.isGuide || entry.isSpecial) return;
      const blob = renderTrophyStoryBlob(entry);
      const res = await shareVkStory(blob);
      if (!res.ok) {
        showToast(game, res.reason);
        return;
      }
      grantShareDailyBonus('Трофей опубликован в Истории ВК!');
    });

    bindClick('btn-catch-challenge', async () => {
      const entry = game.lastCaughtFish;
      if (!entry || entry.isGuide || entry.isSpecial) return;
      const fromName = (game.vkUser && game.vkUser.name) || 'Рыболов';
      const res = await shareVkChallenge({
        fishId: entry.id,
        fishName: entry.name,
        weight: entry.weight,
        locName: entry.locName,
        fromName,
      });
      if (!res.ok) {
        showToast(game, res.reason || 'Не удалось создать ссылку вызова');
        return;
      }
      const today = getTodayStr();
      let bonusMsg = '';
      if (game.save.lastChallengeShareDate !== today) {
        game.save.lastChallengeShareDate = today;
        game.save.coins += 50;
        persistSave(game.save);
        updateHud(game);
        bonusMsg = ' (+50 сер.!)';
      }
      const cBtn = el('btn-catch-challenge');
      if (cBtn) cBtn.innerHTML = '<span>⚔️ Вызвать друга побить рекорд</span>';
      showToast(
        game,
        res.mode === 'clipboard'
          ? `⚔️ Ссылка-вызов скопирована! Отправьте другу${bonusMsg}`
          : `⚔️ Вызов отправлен другу в ВК!${bonusMsg}`
      );
    });

    bindClick('btn-friend-challenge-close', () => {
      game.save.friendChallenge = null;
      persistSave(game.save);
      updateHud(game);
    });

    // Обработка входящего вызова от друга по ссылке (#ch=...)
    const incomingChallenge = parseIncomingChallenge();
    if (incomingChallenge) {
      const sp = FISH_SPECIES.find((f) => f.id === incomingChallenge.fishId);
      const alreadyDone = (game.save.completedChallenges || []).includes(incomingChallenge.id);
      if (sp && !alreadyDone) {
        game.save.friendChallenge = incomingChallenge;
        persistSave(game.save);
        updateHud(game);
        setTimeout(() => {
          showToast(game, `⚔️ Вызов от ${incomingChallenge.fromName}: поймайте «${sp.name}» > ${incomingChallenge.targetWeight.toFixed(2)} кг за +100 сер.!`);
        }, 700);
      }
    }
    bindClick('btn-confirm-leave-tourney', () => {
      closeModal(el('leave-tourney-modal'));
      game.tournament = null;
      updateTournamentPill(game);
      actuallyEnterCabin();
      showToast(game, 'Турнир завершён. Прогресс утерян.');
    });
    let treasuryTab = 'free';
    let adWatching = false;

    function syncAdDay() {
      const { save } = game;
      const today = getTodayStr();
      if (save.adWatchDate !== today) {
        save.adWatchDate = today;
        save.adWatchCount = 0;
        save.adTierClaimed = [];
        persistSave(save);
      }
    }

    function renderTreasuryModal() {
      const { save } = game;
      const box = el('treasury-content');
      const pill = el('treasury-bal-pill');
      if (!box) return;
      syncAdDay();
      if (pill) pill.innerHTML = `${save.gold || 0} ${GOLD_ICO} • ${save.coins} ${SILVER_ICO}`;

      document.querySelectorAll('[data-tr-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-tr-tab') === treasuryTab);
      });

      if (treasuryTab === 'free') {
        const today = getTodayStr();
        const canInviteReward = save.lastInviteRewardDate !== today;
        const vkCardsHtml =
          `<div class="tr-card highlight">` +
          `<img class="tr-icon" src="./ui/icons/silver.png" alt="" />` +
          `<div class="tr-info"><div class="tr-title">Позвать друзей в ВК${canInviteReward ? '<span class="tr-tag">+150 сер.</span>' : ''}</div><div class="tr-sub">${canInviteReward ? 'Награда раз в день за приглашение' : 'Награда за сегодня получена — можно звать ещё'}</div></div>` +
          `<button type="button" id="btn-vk-invite-tr" class="btn shop-buy-btn">Позвать</button>` +
          `</div>` +
          `<div class="tr-card${save.vkFavClaimed ? '' : ' highlight'}">` +
          `<img class="tr-icon" src="./ui/icons/star.png" alt="" onerror="this.src='./ui/icons/silver.png'" />` +
          `<div class="tr-info"><div class="tr-title">В избранное ВК${save.vkFavClaimed ? '' : '<span class="tr-tag">+250 сер.</span>'}</div><div class="tr-sub">Быстрый доступ к игре из меню ВК</div></div>` +
          (save.vkFavClaimed ? '<span class="shop-owned-tag">Получено</span>' : '<button type="button" id="btn-vk-fav-tr" class="btn shop-buy-btn">Добавить</button>') +
          `</div>` +
          `<div class="tr-card${save.vkNotifClaimed ? '' : ' highlight'}">` +
          `<img class="tr-icon" src="./ui/icons/bell.png" alt="" />` +
          `<div class="tr-info"><div class="tr-title">Уведомления ВК${save.vkNotifClaimed ? '' : '<span class="tr-tag">+150 сер.</span>'}</div><div class="tr-sub">Напоминания о подарках и турнирах</div></div>` +
          (save.vkNotifClaimed ? '<span class="shop-owned-tag">Получено</span>' : '<button type="button" id="btn-vk-notif-tr" class="btn shop-buy-btn">Включить</button>') +
          `</div>` +
          `<div class="tr-card${save.vkHomeClaimed ? '' : ' highlight'}">` +
          `<img class="tr-icon" src="./ui/icons/home.png" alt="" />` +
          `<div class="tr-info"><div class="tr-title">Иконка на экран${save.vkHomeClaimed ? '' : '<span class="tr-tag">+150 сер.</span>'}</div><div class="tr-sub">Ярлык на рабочий стол (Android)</div></div>` +
          (save.vkHomeClaimed ? '<span class="shop-owned-tag">Получено</span>' : '<button type="button" id="btn-vk-home-tr" class="btn shop-buy-btn">Создать</button>') +
          `</div>` +
          (VK_COMMUNITY_GROUP_ID > 0
            ? `<div class="tr-card${save.vkGroupClaimed ? '' : ' highlight'}">` +
              `<img class="tr-icon" src="./ui/icons/tourney.png" alt="" />` +
              `<div class="tr-info"><div class="tr-title">Сообщество игры${save.vkGroupClaimed ? '' : '<span class="tr-tag">+300 сер.</span>'}</div><div class="tr-sub">Новости, промокоды и турниры</div></div>` +
              (save.vkGroupClaimed ? '<span class="shop-owned-tag">Вступил</span>' : '<button type="button" id="btn-vk-group-tr" class="btn shop-buy-btn">Вступить</button>') +
              `</div>`
            : '');

        const bindVkFreeBtns = () => {
          const invBtn = el('btn-vk-invite-tr');
          if (invBtn) {
            invBtn.addEventListener('click', async () => {
              const res = await showVkInviteBox();
              if (!res.ok) { showToast(game, res.reason); return; }
              if (save.lastInviteRewardDate !== getTodayStr()) {
                save.lastInviteRewardDate = getTodayStr();
                save.coins += 150;
                persistSave(save);
                updateHud(game);
                showToast(game, 'Спасибо! Награда за приглашение друзей: +150 сер.');
              } else {
                showToast(game, 'Приглашение отправлено друзьям!');
              }
              renderTreasuryModal();
            });
          }
          const favBtn = el('btn-vk-fav-tr');
          if (favBtn) {
            favBtn.addEventListener('click', async () => {
              const res = await addVkToFavorites();
              if (!res.ok) { showToast(game, res.reason); return; }
              if (!save.vkFavClaimed) {
                save.vkFavClaimed = true;
                save.coins += 250;
                persistSave(save);
                updateHud(game);
                showToast(game, 'Игра добавлена в Избранное! +250 сер.');
              }
              renderTreasuryModal();
            });
          }
          const notifBtn = el('btn-vk-notif-tr');
          if (notifBtn) {
            notifBtn.addEventListener('click', async () => {
              const res = await allowVkNotifications();
              if (!res.ok) { showToast(game, res.reason); return; }
              if (!save.vkNotifClaimed) {
                save.vkNotifClaimed = true;
                save.coins += 150;
                persistSave(save);
                updateHud(game);
                showToast(game, 'Уведомления включены! +150 сер.');
              }
              renderTreasuryModal();
            });
          }
          const homeBtn = el('btn-vk-home-tr');
          if (homeBtn) {
            homeBtn.addEventListener('click', async () => {
              const res = await addVkToHomeScreen();
              if (!res.ok) { showToast(game, res.reason); return; }
              if (!save.vkHomeClaimed) {
                save.vkHomeClaimed = true;
                save.coins += 150;
                persistSave(save);
                updateHud(game);
                showToast(game, 'Ярлык добавлен на экран! +150 сер.');
              }
              renderTreasuryModal();
            });
          }
          const grpBtn = el('btn-vk-group-tr');
          if (grpBtn) {
            grpBtn.addEventListener('click', async () => {
              const res = await joinVkCommunity(VK_COMMUNITY_GROUP_ID);
              if (!res.ok) { showToast(game, res.reason); return; }
              if (!save.vkGroupClaimed) {
                save.vkGroupClaimed = true;
                save.coins += 300;
                persistSave(save);
                updateHud(game);
                showToast(game, 'Добро пожаловать в сообщество! +300 сер.');
              }
              renderTreasuryModal();
            });
          }
        };

        if (save.noAds) {
          box.innerHTML =
            vkCardsHtml +
            '<div class="tr-disabled-note"><strong>Реклама отключена навсегда</strong><br />Бесплатные просмотры рекламы за серебро недоступны для аккаунтов с отключённой рекламой.</div>';
          bindVkFreeBtns();
          return;
        }
        const views = save.adWatchCount || 0;
        const pct = Math.min(100, Math.round((views / 12) * 100));
        const claimed = Array.isArray(save.adTierClaimed) ? save.adTierClaimed : [];

        box.innerHTML =
          vkCardsHtml +
          `<div class="tr-progress-wrap">` +
          `<div class="j-row" style="font-size:12px;font-weight:800;color:#2b241d;"><span>Просмотров сегодня</span><span>${views} / 12</span></div>` +
          `<div class="tr-progress-bar"><div class="tr-progress-fill" style="width:${pct}%"></div></div>` +
          `<div style="margin-top:8px;">` +
          `<button id="btn-watch-ad" type="button" class="btn daily-claim-btn" ${views >= 12 || adWatching ? 'disabled' : ''}>` +
          `${adWatching ? 'Загрузка ролика...' : (views >= 12 ? 'Лимит на сегодня достигнут' : 'Смотреть рекламу (+1 просмотр)')}` +
          `</button></div></div>` +
          FREE_AD_TIERS.map((t) => {
            const isClaimed = claimed.includes(t.views);
            const canClaim = !isClaimed && views >= t.views;
            return (
              `<div class="tr-card${canClaim ? ' highlight' : ''}">` +
              `<img class="tr-icon" src="./ui/icons/silver.png" alt="" />` +
              `<div class="tr-info"><div class="tr-title">+${t.silver} серебра</div><div class="tr-sub">За ${t.views} просм. сегодня</div></div>` +
              (isClaimed
                ? '<span class="shop-owned-tag">Получено</span>'
                : `<button type="button" class="btn shop-buy-btn" data-claim-ad-tier="${t.views}" ${canClaim ? '' : 'disabled'}>${canClaim ? 'Забрать' : `${views}/${t.views}`}</button>`) +
              `</div>`
            );
          }).join('');

        const watchBtn = el('btn-watch-ad');
        bindVkFreeBtns();
        if (watchBtn) {
          watchBtn.addEventListener('click', async () => {
            if (adWatching || (save.adWatchCount || 0) >= 12 || save.noAds) return;
            adWatching = true;
            renderTreasuryModal();
            const res = await showRewardedAd();
            adWatching = false;
            if (!res.ok) {
              showToast(game, res.reason || 'Не удалось показать рекламу');
              renderTreasuryModal();
              return;
            }
            save.adWatchCount = Math.min(12, (save.adWatchCount || 0) + 1);
            persistSave(save);
            showToast(game, `Просмотр засчитан (${save.adWatchCount}/12)${res.mode === 'demo' ? ' (тест)' : ''}`);
            renderTreasuryModal();
          });
        }

        box.querySelectorAll('[data-claim-ad-tier]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const v = Number(btn.getAttribute('data-claim-ad-tier'));
            const tier = FREE_AD_TIERS.find((x) => x.views === v);
            if (!tier) return;
            if (!Array.isArray(save.adTierClaimed)) save.adTierClaimed = [];
            if (save.adTierClaimed.includes(v) || (save.adWatchCount || 0) < v) return;
            save.adTierClaimed.push(v);
            save.coins += tier.silver;
            persistSave(save);
            updateHud(game);
            showToast(game, `Получено +${tier.silver} сер. за ${v} просм.!`);
            renderTreasuryModal();
          });
        });
        return;
      }

      if (treasuryTab === 'silver') {
        box.innerHTML = SILVER_PACKS.map(
          (p) =>
            `<div class="tr-card${p.tag ? ' highlight' : ''}">` +
            `<img class="tr-icon" src="./ui/icons/silver.png" alt="" />` +
            `<div class="tr-info"><div class="tr-title">${p.title}${p.tag ? `<span class="tr-tag">${p.tag}</span>` : ''}</div><div class="tr-sub">Обмен Золота на Серебро</div></div>` +
            `<button type="button" class="btn shop-buy-btn" data-buy-silver="${p.id}">${p.goldCost} 🪙</button>` +
            `</div>`
        ).join('');

        box.querySelectorAll('[data-buy-silver]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pack = SILVER_PACKS.find((x) => x.id === btn.getAttribute('data-buy-silver'));
            if (!pack) return;
            if ((save.gold || 0) < pack.goldCost) {
              showToast(game, `Недостаточно Золота (нужно ${pack.goldCost} 🪙)`);
              return;
            }
            save.gold -= pack.goldCost;
            save.coins += pack.silver;
            persistSave(save);
            updateHud(game);
            showToast(game, `Обменяно: +${pack.silver} сер. за ${pack.goldCost} 🪙`);
            renderTreasuryModal();
          });
        });
        return;
      }

      if (treasuryTab === 'gold') {
        box.innerHTML = GOLD_PACKS.map(
          (p) =>
            `<div class="tr-card${p.tag ? ' highlight' : ''}">` +
            `<img class="tr-icon" src="./ui/icons/gold.png" alt="" />` +
            `<div class="tr-info"><div class="tr-title">${p.title}${p.tag ? `<span class="tr-tag">${p.tag}</span>` : ''}</div><div class="tr-sub">Зачисляется сразу на баланс</div></div>` +
            `<button type="button" class="btn shop-buy-btn" data-tr-vk="${p.id}">${p.priceLabel}</button>` +
            `</div>`
        ).join('');

        box.querySelectorAll('[data-tr-vk]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-tr-vk');
            handleVkPurchase(pid, (prod, mode) => {
              save.gold = (save.gold || 0) + prod.gold;
              showToast(game, `Зачислено +${prod.gold} 🪙 Золота!${mode === 'demo' ? ' (тест)' : ''}`);
              renderTreasuryModal();
            });
          });
        });
        return;
      }

      if (treasuryTab === 'vip') {
        const vipOn = isVipActive(save);
        const daysLeft = vipOn ? Math.max(1, Math.ceil((save.vipUntil - Date.now()) / 86400000)) : 0;
        box.innerHTML =
          `<div class="tr-progress-wrap" style="font-size:11.5px;color:#2b241d;line-height:1.4;">` +
          `<strong>${vipOn ? `👑 VIP активен (осталось ${daysLeft} дн.)` : '👑 Преимущества VIP-клуба'}</strong><br />` +
          `+30% к серебру и XP • садок 30 мест • бесплатный ремонт • ×1.5 серебра в подарках` +
          `</div>` +
          VIP_PLANS.map(
            (p) =>
              `<div class="tr-card${p.tag === 'Хит' ? ' highlight' : ''}">` +
              `<img class="tr-icon" src="./ui/icons/vip.png" alt="" />` +
              `<div class="tr-info"><div class="tr-title">${p.title}${p.tag ? `<span class="tr-tag">${p.tag}</span>` : ''}</div><div class="tr-sub">Срок суммируется при продлении</div></div>` +
              `<button type="button" class="btn shop-buy-btn" data-tr-vip="${p.id}">${p.priceLabel}</button>` +
              `</div>`
          ).join('');

        box.querySelectorAll('[data-tr-vip]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-tr-vip');
            const plan = VIP_PLANS.find((x) => x.id === pid);
            if (!plan) return;
            handleVkPurchase(pid, (_prod, mode) => {
              const now = Date.now();
              const base = save.vipUntil && save.vipUntil > now ? save.vipUntil : now;
              save.vipUntil = base + plan.days * 86400000;
              showToast(game, `👑 VIP продлён на ${plan.days} дн.!${mode === 'demo' ? ' (тест)' : ''}`);
              renderTreasuryModal();
            });
          });
        });
        return;
      }

      if (treasuryTab === 'noads') {
        const prod = VK_PRODUCTS.no_ads;
        box.innerHTML =
          `<div class="tr-card highlight">` +
          `<img class="tr-icon" src="./ui/icons/vip.png" alt="" />` +
          `<div class="tr-info"><div class="tr-title">Отключить рекламу навсегда</div><div class="tr-sub">Полностью убирает всю рекламу из игры. Просмотры во вкладке «Бесплатно» также будут отключены.</div></div>` +
          (save.noAds
            ? '<span class="shop-owned-tag">Куплено</span>'
            : `<button type="button" class="btn shop-buy-btn" id="btn-buy-noads">${prod.priceLabel}</button>`) +
          `</div>`;
        const buyBtn = el('btn-buy-noads');
        if (buyBtn) {
          buyBtn.addEventListener('click', () => {
            handleVkPurchase('no_ads', (_p, mode) => {
              save.noAds = true;
              showToast(game, `Реклама отключена навсегда!${mode === 'demo' ? ' (тест)' : ''}`);
              renderTreasuryModal();
            });
          });
        }
      }
    }

    function openTreasuryModal(tab = 'free') {
      treasuryTab = tab;
      renderTreasuryModal();
      openModal(el('treasury-modal'));
    }

    let profileTab = 'overview';

    function getDaysInGame() {
      const { save } = game;
      if (!save.firstPlayDate) {
        save.firstPlayDate = getTodayStr();
        persistSave(save);
      }
      const start = new Date(`${save.firstPlayDate}T00:00:00`).getTime();
      const now = new Date(`${getTodayStr()}T00:00:00`).getTime();
      return Math.max(1, Math.floor((now - start) / 86400000) + 1);
    }

    function getSkillPointsLeft() {
      const { save } = game;
      const skills = save.skills || {};
      const spent = PROFILE_SKILLS.reduce((sum, s) => sum + (skills[s.id] || 0), 0);
      return Math.max(0, (save.level || 1) - spent);
    }

    function renderProfileModal() {
      const { save } = game;
      const head = el('profile-header');
      const box = el('profile-content');
      const pill = el('profile-skill-pts-pill');
      if (!head || !box) return;

      if (!save.skills) save.skills = { trophy: 0, power: 0, bite: 0, trade: 0 };
      const freePts = getSkillPointsLeft();
      const skillsTabBtn = document.querySelector('[data-pf-tab="skills"]');
      if (skillsTabBtn) skillsTabBtn.textContent = freePts > 0 ? `Навыки (${freePts})` : 'Навыки';

      const userName = (game.vkUser && game.vkUser.name) || 'Рыболов';
      const userAvatar = (game.vkUser && game.vkUser.avatar) || './ui/icons/home.png';
      const vipOn = isVipActive(save);
      const vipDays = vipOn ? Math.max(1, Math.ceil((save.vipUntil - Date.now()) / 86400000)) : 0;
      const titleObj = PROFILE_TITLES.find((t) => t.id === save.selectedTitle && t.check(save)) || PROFILE_TITLES[0];
      const daysInGame = getDaysInGame();

      head.innerHTML =
        `<img class="profile-head-avatar" src="${userAvatar}" alt="" />` +
        `<div class="profile-head-info">` +
        `<div class="profile-head-name">${userName}</div>` +
        `<div class="profile-head-chips">` +
        `<span class="profile-chip">Ур. ${save.level}</span>` +
        `<span class="profile-chip">${titleObj.name}</span>` +
        `<span class="profile-chip">В игре: ${daysInGame} дн.</span>` +
        `<button type="button" id="btn-profile-vip-chip" class="profile-chip vip">${vipOn ? `VIP: ${vipDays} дн.` : 'VIP: Нет'}</button>` +
        `</div></div>`;

      const vipChip = el('btn-profile-vip-chip');
      if (vipChip) vipChip.addEventListener('click', () => openTreasuryModal('vip'));

      document.querySelectorAll('[data-pf-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-pf-tab') === profileTab);
      });

      if (profileTab === 'overview') {
        let curRank = ANGLER_RANKS[0];
        let nextRank = ANGLER_RANKS[1];
        for (let i = 0; i < ANGLER_RANKS.length; i++) {
          if (save.level >= ANGLER_RANKS[i].minLevel) {
            curRank = ANGLER_RANKS[i];
            nextRank = ANGLER_RANKS[i + 1] || null;
          }
        }
        const rankPct = nextRank
          ? Math.min(100, Math.round(((save.level - curRank.minLevel) / Math.max(1, nextRank.minLevel - curRank.minLevel)) * 100))
          : 100;
        const speciesCount = Object.keys(save.encyclopedia || {}).length;
        const earnedAch = ACHIEVEMENTS.filter((a) => a.getVal(save) >= a.target).slice(0, 3);
        const medalsHtml = [0, 1, 2]
          .map((idx) => {
            const a = earnedAch[idx];
            if (!a) return '<div class="profile-medal-slot"><span>Пусто</span></div>';
            return `<div class="profile-medal-slot earned"><img src="./ui/icons/tourney.png" style="width:22px;height:22px;object-fit:contain;" alt="" /><span>${a.title}</span></div>`;
          })
          .join('');
        const recHtml = save.record && save.record.id
          ? `<div class="tr-card highlight"><img class="tr-icon" style="width:46px;height:30px;" src="./fish/${save.record.id}.png" alt="" /><div class="tr-info"><div class="tr-title">Главный рекорд</div><div class="tr-sub">${save.record.name} • <strong>${Number(save.record.weight).toFixed(2)} кг</strong></div></div></div>`
          : '<div class="tr-disabled-note" style="padding:10px;">Рекордов пока нет — пора на рыбалку!</div>';

        box.innerHTML =
          `<div class="tr-progress-wrap">` +
          `<div class="j-row" style="font-size:12px;font-weight:800;color:#2b241d;"><span>Ранг ${curRank.rank} из ${ANGLER_RANKS.length}: ${curRank.name}</span><span>${nextRank ? `до «${nextRank.name}»: Ур. ${nextRank.minLevel}` : 'Макс.'}</span></div>` +
          `<div class="tr-progress-bar"><div class="tr-progress-fill" style="width:${rankPct}%"></div></div>` +
          `</div>` +
          `<div class="profile-stats-grid">` +
          `<div class="profile-stat-box"><div class="profile-stat-val">${save.caughtCount || 0}</div><div class="profile-stat-lbl">Поймано рыб</div></div>` +
          `<div class="profile-stat-box"><div class="profile-stat-val">${speciesCount}/${FISH_SPECIES.length}</div><div class="profile-stat-lbl">Видов в альбоме</div></div>` +
          `<div class="profile-stat-box"><div class="profile-stat-val">${save.trophyCount || 0}</div><div class="profile-stat-lbl">Трофеев</div></div>` +
          `<div class="profile-stat-box"><div class="profile-stat-val">${save.tournamentsWon || 0}</div><div class="profile-stat-lbl">Побед в турнирах</div></div>` +
          `</div>` +
          recHtml +
          `<div style="font-size:11.5px;font-weight:900;color:#4b3a28;margin-top:2px;">Витрина медалей</div>` +
          `<div class="profile-medals-row">${medalsHtml}</div>` +
          `<div style="display:flex;gap:7px;">` +
          `<button type="button" id="btn-profile-all-ach" class="btn shop-buy-btn" style="flex:1;">Достижения →</button>` +
          `<button type="button" id="btn-profile-vk-lb" class="btn shop-equip-btn" style="flex:1;">🏆 Друзья ВК</button>` +
          `</div>`;

        const allAchBtn = el('btn-profile-all-ach');
        if (allAchBtn) {
          allAchBtn.addEventListener('click', () => {
            renderAchieveTab();
            setQuestsTab('achieve');
            openModal(ui.questsModal);
          });
        }
        const pfLbBtn = el('btn-profile-vk-lb');
        if (pfLbBtn) {
          pfLbBtn.addEventListener('click', async () => {
            const score = Math.round((save.caughtCount || 0) * 10 + (save.trophyCount || 0) * 50 + (save.totalWeight || 0) * 5);
            const res = await showVkLeaderboard(score);
            if (!res.ok) showToast(game, `${res.reason} (ваш счёт: ${score})`);
          });
        }
        return;
      }

      if (profileTab === 'skills') {
        const skills = save.skills || {};
        box.innerHTML =
          `<div class="tr-progress-wrap" style="font-size:11.5px;color:#2b241d;">` +
          `Свободных очков навыков: <strong>${freePts}</strong> (по +1 за каждый уровень)` +
          `</div>` +
          PROFILE_SKILLS.map((sk) => {
            const val = skills[sk.id] || 0;
            const canUp = freePts > 0 && val < sk.max;
            return (
              `<div class="tr-card">` +
              `<div class="profile-skill-val">${val}</div>` +
              `<div class="tr-info"><div class="tr-title">${sk.name}</div><div class="tr-sub">${sk.desc} (${val}/${sk.max})</div></div>` +
              `<button type="button" class="btn shop-buy-btn" data-up-skill="${sk.id}" ${canUp ? '' : 'disabled'}>+</button>` +
              `</div>`
            );
          }).join('');

        box.querySelectorAll('[data-up-skill]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const sid = btn.getAttribute('data-up-skill');
            const sk = PROFILE_SKILLS.find((x) => x.id === sid);
            if (!sk) return;
            if (getSkillPointsLeft() <= 0 || (save.skills[sid] || 0) >= sk.max) return;
            save.skills[sid] = (save.skills[sid] || 0) + 1;
            persistSave(save);
            showToast(game, `Навык «${sk.name}» повышен до ${save.skills[sid]}!`);
            renderProfileModal();
          });
        });
        return;
      }

      if (profileTab === 'titles') {
        box.innerHTML = PROFILE_TITLES.map((t) => {
          const unlocked = t.check(save);
          const selected = (save.selectedTitle || 'novice') === t.id;
          return (
            `<div class="tr-card${selected ? ' highlight' : ''}" style="${unlocked ? '' : 'opacity:0.6;'}">` +
            `<div class="tr-info"><div class="tr-title">${t.name}</div><div class="tr-sub">${unlocked ? 'Открыт' : `Условие: ${t.req}`}</div></div>` +
            (selected
              ? '<span class="shop-owned-tag">Выбран</span>'
              : `<button type="button" class="btn shop-buy-btn" data-pick-title="${t.id}" ${unlocked ? '' : 'disabled'}>Выбрать</button>`) +
            `</div>`
          );
        }).join('');

        box.querySelectorAll('[data-pick-title]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tid = btn.getAttribute('data-pick-title');
            save.selectedTitle = tid;
            persistSave(save);
            showToast(game, 'Титул обновлён!');
            renderProfileModal();
          });
        });
      }
    }

    function openProfileModal(tab = 'overview') {
      profileTab = tab;
      renderProfileModal();
      openModal(el('profile-modal'));
    }

    bindClick('btn-home-profile', () => openProfileModal('overview'));
    document.querySelectorAll('[data-pf-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profileTab = btn.getAttribute('data-pf-tab') || 'overview';
        renderProfileModal();
      });
    });

    bindClick('btn-home-treasury', () => openTreasuryModal('free'));
    document.querySelectorAll('[data-tr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        treasuryTab = btn.getAttribute('data-tr-tab') || 'free';
        renderTreasuryModal();
      });
    });
    // ===== КОЛЕСО УДАЧИ В ИЗБЕ (1 бесплатный + 1 за рекламу, ежедневная ротация) =====
    const WHEEL_MAX_AD_SPINS = 1;
    const DAILY_BAIT_ROTATION = [
      { id: 'rot_corn', label: 'Кукуруза ×8', short: '×8', icon: './baits/corn.png', baitId: 'corn', qty: 8 },
      { id: 'rot_maggot', label: 'Опарыш ×10', short: '×10', icon: './baits/maggot.png', baitId: 'maggot', qty: 10 },
      { id: 'rot_nightcrawler', label: 'Выползок ×6', short: '×6', icon: './baits/nightcrawler.png', baitId: 'nightcrawler', qty: 6 },
      { id: 'rot_dough', label: 'Мастырка ×8', short: '×8', icon: './baits/dough.png', baitId: 'dough', qty: 8 },
    ];
    const DAILY_CHUM_ROTATION = [
      { id: 'rot_chum_carp', label: 'Карповый жмых ×1', short: '×1', icon: './tackle/chum_carp.png', chumId: 'chum_carp', qty: 1 },
      { id: 'rot_chum_feeder', label: 'Фидерная «Речная» ×1', short: '×1', icon: './tackle/chum_feeder.png', chumId: 'chum_feeder', qty: 1 },
      { id: 'rot_chum_pred', label: 'Аттрактант «Хищник» ×1', short: '×1', icon: './tackle/chum_predator.png', chumId: 'chum_predator', qty: 1 },
      { id: 'rot_chum_classic', label: 'Универсальная ×2', short: '×2', icon: './tackle/chum_classic.png', chumId: 'chum_classic', qty: 2 },
    ];

    function getWheelSectors() {
      const today = getTodayStr();
      let seed = 0;
      for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
      const dayBait = DAILY_BAIT_ROTATION[seed % DAILY_BAIT_ROTATION.length];
      const dayChum = DAILY_CHUM_ROTATION[Math.floor(seed / 7) % DAILY_CHUM_ROTATION.length];
      return [
        { id: 'silver_40', label: '+40 сер.', short: '+40', icon: './ui/icons/silver.png', dark: false, weight: 24, type: 'coins', qty: 40 },
        { ...dayBait, dark: true, weight: 18, type: 'bait' },
        { id: 'zhor_120', label: 'ЖОР ×2 (2 мин)', short: 'ЖОР', icon: './ui/icons/chum.png', dark: false, weight: 12, type: 'zhor', qty: 120 },
        { ...dayChum, dark: true, weight: 14, type: 'chum' },
        { id: 'silver_75', label: '+75 сер.', short: '+75', icon: './ui/icons/silver.png', dark: false, weight: 15, type: 'coins', qty: 75 },
        { id: 'worm_12', label: 'Червь ×12', short: '×12', icon: './baits/worm.png', dark: true, weight: 15, type: 'bait', baitId: 'worm', qty: 12 },
        { id: 'silver_150', label: '+150 сер.', short: '+150', icon: './ui/icons/silver.png', dark: false, weight: 6, type: 'coins', qty: 150 },
        { id: 'gold_1', label: '+1 🪙 Золото', short: '+1', icon: './ui/icons/gold.png', dark: true, weight: 3, type: 'gold', qty: 1 },
      ];
    }

    const wheelImgCache = new Map();
    function getWheelImg(src) {
      if (!src) return null;
      let im = wheelImgCache.get(src);
      if (!im) {
        im = new Image();
        im.onload = () => {
          const modal = el('wheel-modal');
          if (modal && !modal.classList.contains('hidden')) drawWheelCanvas(wheelAngle);
        };
        im.src = src;
        wheelImgCache.set(src, im);
      }
      return im.complete && im.naturalWidth > 0 ? im : null;
    }

    let wheelAngle = 0;
    let wheelSpinning = false;

    function getWheelState() {
      const { save } = game;
      const today = getTodayStr();
      const freeAvail = save.wheelLastFreeDate !== today;
      const adUsed = save.wheelAdDate === today ? (save.wheelAdCount || 0) : 0;
      const adLeft = Math.max(0, WHEEL_MAX_AD_SPINS - adUsed);
      return { today, freeAvail, adUsed, adLeft };
    }

    function updateWheelHomeBadge() {
      const { freeAvail, adLeft } = getWheelState();
      const btn = el('btn-home-wheel');
      const dot = el('home-wheel-dot');
      const sub = el('home-wheel-sub');
      if (btn) btn.classList.toggle('hidden', !freeAvail && adLeft <= 0);
      if (dot) dot.classList.toggle('hidden', !freeAvail);
      if (sub) {
        sub.textContent = freeAvail
          ? 'Бесплатный спин!'
          : (adLeft > 0 ? 'Спин за рекламу' : 'Завтра новый спин');
      }
    }

    function drawWheelCanvas(angleRad) {
      const cv = el('wheel-canvas');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const W = cv.width;
      const H = cv.height;
      const cx = W * 0.5;
      const cy = H * 0.5;
      const sectors = getWheelSectors();
      const n = sectors.length;
      const step = (Math.PI * 2) / n;

      ctx.clearRect(0, 0, W, H);
      const baseImg = getWheelImg('./ui/wheel_base.png');

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);

      if (baseImg) {
        const wheelSize = W * 0.98;
        ctx.drawImage(baseImg, -wheelSize * 0.5, -wheelSize * 0.5, wheelSize, wheelSize);
      } else {
        const innerR = W * 0.43;
        for (let i = 0; i < n; i++) {
          const a0 = i * step - Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, innerR, a0, a0 + step);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? '#f6ebd2' : '#9c5a26';
          ctx.fill();
        }
      }

      // Рисуем реальные иконки призов с точным сохранением пропорций (contain)
      for (let i = 0; i < n; i++) {
        const sec = sectors[i];
        const midAng = (i + 0.5) * step - Math.PI * 0.5;
        ctx.save();
        ctx.rotate(midAng + Math.PI * 0.5);

        const ico = getWheelImg(sec.icon);
        const icoY = -W * 0.305;
        const maxBox = W * 0.115;
        if (ico) {
          const nw = Math.max(1, ico.naturalWidth);
          const nh = Math.max(1, ico.naturalHeight);
          const sc = Math.min(maxBox / nw, maxBox / nh);
          const dw = nw * sc;
          const dh = nh * sc;
          ctx.save();
          ctx.shadowColor = 'rgba(28, 14, 4, 0.45)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
          ctx.drawImage(ico, -dw * 0.5, icoY - dh * 0.5, dw, dh);
          ctx.restore();
        }

        // Аккуратная подпись строго внутри границ сектора
        const lblY = -W * 0.195;
        ctx.font = `900 ${Math.round(W * 0.038)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = sec.dark ? 'rgba(35, 16, 4, 0.85)' : 'rgba(255, 250, 235, 0.92)';
        ctx.strokeText(sec.short, 0, lblY);
        ctx.fillStyle = sec.dark ? '#fef3c7' : '#3b1d07';
        ctx.fillText(sec.short, 0, lblY);
        ctx.restore();
      }
      ctx.restore();
    }

    function updateWheelModalUI() {
      const { freeAvail, adLeft } = getWheelState();
      const pill = el('wheel-status-pill');
      const btn = el('btn-wheel-spin');
      const btnTxt = el('wheel-btn-text');
      const btnIco = el('wheel-btn-ico');
      if (pill) {
        pill.textContent = freeAvail
          ? 'Бесплатный спин'
          : (adLeft > 0 ? 'Осталась 1 попытка' : 'На сегодня всё');
      }
      if (btn) {
        if (wheelSpinning) {
          btn.disabled = true;
          if (btnTxt) btnTxt.textContent = 'Крутится...';
          if (btnIco) btnIco.classList.add('hidden');
        } else if (freeAvail) {
          btn.disabled = false;
          if (btnTxt) btnTxt.textContent = 'Крутить бесплатно';
          if (btnIco) btnIco.classList.add('hidden');
        } else if (adLeft > 0) {
          btn.disabled = false;
          if (btnTxt) btnTxt.textContent = game.save.noAds ? 'Крутить ещё раз' : 'Смотреть рекламу и крутить';
          if (btnIco) btnIco.classList.toggle('hidden', !!game.save.noAds);
        } else {
          btn.disabled = true;
          if (btnTxt) btnTxt.textContent = 'Приходите завтра';
          if (btnIco) btnIco.classList.add('hidden');
        }
      }
      drawWheelCanvas(wheelAngle);
      updateWheelHomeBadge();
    }

    function grantWheelPrize(sec) {
      const { save } = game;
      if (sec.type === 'coins') {
        save.coins += sec.qty;
      } else if (sec.type === 'gold') {
        save.gold = (save.gold || 0) + sec.qty;
      } else if (sec.type === 'zhor') {
        game.zhorTimer = Math.max(game.zhorTimer || 0, sec.qty);
      } else if (sec.type === 'bait') {
        if (!save.unlockedBaits.includes(sec.baitId)) save.unlockedBaits.push(sec.baitId);
        save.baitCounts[sec.baitId] = (save.baitCounts[sec.baitId] || 0) + sec.qty;
      } else if (sec.type === 'chum') {
        if (!save.chumCounts || typeof save.chumCounts !== 'object') save.chumCounts = {};
        save.chumCounts[sec.chumId] = (save.chumCounts[sec.chumId] || 0) + sec.qty;
      }
      persistSave(save);
      updateHud(game);
    }

    async function handleWheelSpinClick() {
      if (wheelSpinning) return;
      const { save } = game;
      const { today, freeAvail, adUsed, adLeft } = getWheelState();
      if (!freeAvail && adLeft <= 0) return;

      if (!freeAvail && !save.noAds) {
        const btn = el('btn-wheel-spin');
        const btnTxt = el('wheel-btn-text');
        if (btn) btn.disabled = true;
        if (btnTxt) btnTxt.textContent = 'Загрузка рекламы...';
        const res = await showRewardedAd();
        if (!res.ok) {
          showToast(game, res.reason || 'Реклама недоступна');
          updateWheelModalUI();
          return;
        }
      }

      if (freeAvail) {
        save.wheelLastFreeDate = today;
      } else {
        save.wheelAdDate = today;
        save.wheelAdCount = adUsed + 1;
      }
      persistSave(save);

      // Взвешенный выбор призового сектора из дневной ротации
      const sectors = getWheelSectors();
      const totalW = sectors.reduce((s, x) => s + x.weight, 0);
      let roll = Math.random() * totalW;
      let winIdx = 0;
      for (let i = 0; i < sectors.length; i++) {
        roll -= sectors[i].weight;
        if (roll <= 0) { winIdx = i; break; }
      }
      const winSec = sectors[winIdx];

      const n = sectors.length;
      const step = (Math.PI * 2) / n;
      // Сектор i находится под верхней стрелкой (угол -PI/2), когда wheelAngle % 2PI == -(i + 0.5) * step
      const jitter = (Math.random() - 0.5) * step * 0.55;
      const targetMod = (((-(winIdx + 0.5) * step + jitter) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const curMod = ((wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let delta = targetMod - curMod;
      if (delta <= 0) delta += Math.PI * 2;
      const fullSpins = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
      const startAngle = wheelAngle;
      const endAngle = startAngle + fullSpins + delta;

      wheelSpinning = true;
      const resBox = el('wheel-result-box');
      if (resBox) resBox.classList.add('hidden');
      updateWheelModalUI();

      const durMs = 4200;
      const startTs = performance.now();
      let lastSpoke = Math.floor(startAngle / step);

      function animStep(now) {
        const p = Math.min(1, (now - startTs) / durMs);
        const eased = 1 - Math.pow(1 - p, 3.2);
        wheelAngle = startAngle + (endAngle - startAngle) * eased;
        drawWheelCanvas(wheelAngle);

        const curSpoke = Math.floor(wheelAngle / step);
        if (curSpoke !== lastSpoke) {
          lastSpoke = curSpoke;
          game.sound.playDragClick();
          if (p > 0.55) tapticImpact('light', save.hapticsOn);
        }

        if (p < 1) {
          requestAnimationFrame(animStep);
        } else {
          wheelSpinning = false;
          grantWheelPrize(winSec);
          game.sound.playCatch();
          tapticImpact('heavy', save.hapticsOn);
          if (resBox) {
            resBox.textContent = `🎉 Выпало: ${winSec.label}!`;
            resBox.classList.remove('hidden');
          }
          showToast(game, `🎡 Колесо удачи: ${winSec.label}!`);
          updateWheelModalUI();
        }
      }
      requestAnimationFrame(animStep);
    }

    function openWheelModal() {
      const resBox = el('wheel-result-box');
      if (resBox) resBox.classList.add('hidden');
      updateWheelModalUI();
      openModal(el('wheel-modal'));
    }

    // ===== КОТ-ТАЛИСМАН РЫЖИК (с уровнями дружбы 1–5) =====
    function renderCatModal() {
      const { save } = game;
      const today = getTodayStr();
      const fedToday = save.catFedDate === today;
      const luckLeftMs = Math.max(0, (save.catLuckUntil || 0) - Date.now());
      const luckOn = luckLeftMs > 0;
      const cf = getCatFriendship(save);
      const img = el('cat-modal-img');
      const pill = el('cat-status-pill');
      const desc = el('cat-modal-desc');
      const actions = el('cat-modal-actions');
      if (!actions) return;

      if (img) img.setAttribute('src', (luckOn || fedToday) ? './wildlife/cat_happy.png' : './wildlife/cat_idle.png');
      if (pill) {
        if (luckOn) {
          const s = Math.ceil(luckLeftMs / 1000);
          pill.textContent = `Ур.${cf.level} · +${cf.bonusPct}% · ${Math.floor(s / 60)}:${(s % 60) < 10 ? '0' : ''}${s % 60}`;
        } else {
          pill.textContent = `Дружба Ур.${cf.level}/5 • +${cf.bonusPct}%`;
        }
      }

      const frNote = cf.level < 5
        ? `Дружба: Ур.${cf.level}/5 (${cf.xp}/${cf.nextNeed} кормлений → на Ур.5 до +25% клёва!)`
        : `Максимальная дружба Ур.5/5! Бонус клёва: +${cf.bonusPct}%`;

      if (!fedToday) {
        const keepnet = save.keepnet || [];
        const smallIdx = findSmallestKeepnetIndex(keepnet);
        const smallFish = smallIdx >= 0 ? keepnet[smallIdx] : null;
        if (desc) {
          desc.innerHTML = `Угостите Рыжика мелкой рыбкой из садка (1 раз в день) → <strong>«Кошачья удача» +${cf.bonusPct}% к клёву на 15 мин</strong>.<div style="margin-top:4px;font-size:10.5px;color:#78350f;">${frNote}</div>`;
        }
        if (smallFish) {
          actions.innerHTML =
            `<button type="button" id="btn-cat-feed" class="btn daily-claim-btn" style="width:100%;">🐟 Угостить: ${smallFish.name} (${smallFish.weight.toFixed(2)} кг)</button>` +
            `<button type="button" id="btn-cat-pet" class="btn catch-btn-keep" style="width:100%;">Погладить Рыжика</button>`;
          const feedBtn = el('btn-cat-feed');
          if (feedBtn) {
            feedBtn.addEventListener('click', () => {
              const idx = findSmallestKeepnetIndex(save.keepnet);
              if (idx < 0) return;
              const fish = save.keepnet.splice(idx, 1)[0];
              save.catFedDate = today;
              save.catFriendXp = (save.catFriendXp || 0) + 1;
              const newCf = getCatFriendship(save);
              save.catLuckUntil = Date.now() + 15 * 60 * 1000;
              save.npcRep = (save.npcRep || 0) + 1;
              persistSave(save);
              game.sound.playCatPurr();
              tapticImpact('light', save.hapticsOn);
              updateHud(game);
              renderCatModal();
              showToast(game, `🐱 Рыжик съел «${fish.name}»! Дружба Ур.${newCf.level} → Клёв +${newCf.bonusPct}% на 15 мин!`);
            });
          }
        } else {
          actions.innerHTML =
            `<div class="j-muted" style="text-align:center;font-size:11.5px;padding:4px 0;">Садок пуст — поймайте любую рыбку, чтобы угостить Рыжика!</div>` +
            `<button type="button" id="btn-cat-pet" class="btn catch-btn-keep" style="width:100%;">Погладить Рыжика</button>`;
        }
      } else {
        if (desc) {
          desc.innerHTML = (luckOn
            ? `Рыжик доволен и приносит вам <strong>«Кошачью удачу» (+${cf.bonusPct}% к клёву)</strong>!`
            : 'Рыжик сегодня уже сыт и греется в Избе. Приходите угостить его завтра!') +
            `<div style="margin-top:4px;font-size:10.5px;color:#78350f;">${frNote}</div>`;
        }
        actions.innerHTML = `<button type="button" id="btn-cat-pet" class="btn daily-claim-btn" style="width:100%;">💛 Погладить Рыжика</button>`;
      }

      const petBtn = el('btn-cat-pet');
      if (petBtn) {
        petBtn.addEventListener('click', () => {
          game.sound.playCatPurr();
          tapticImpact('light', save.hapticsOn);
          showToast(game, '🐱 Мурр-р... Рыжик доволен!');
        });
      }
    }

    function openCatModal() {
      renderCatModal();
      openModal(el('cat-modal'));
    }

    function openOldManNoteModal() {
      const { save } = game;
      const today = getTodayStr();
      const body = el('oldman-note-body');
      const actions = el('oldman-note-actions');
      const pill = el('oldman-note-pill');
      if (!body || !actions) return;

      const unlockedLocIds = save.unlockedLocations.map((i) => LOCATIONS[i]?.id).filter(Boolean);
      const fodSp = FISH_SPECIES.find((f) => f.id === save.fishOfDay && f.locs.some((l) => unlockedLocIds.includes(l)))
        || FISH_SPECIES.find((f) => f.locs.some((l) => unlockedLocIds.includes(l)))
        || FISH_SPECIES[0];
      const locObj = LOCATIONS.find((l) => unlockedLocIds.includes(l.id) && fodSp.locs.includes(l.id)) || LOCATIONS[0];
      const beh = formatFishBehaviorSummary(fodSp.id);
      const bestBait = BAITS[fodSp.baits[fodSp.baits.length - 1]]?.name || 'Червь';
      const alreadyClaimed = save.oldManNoteDate === today;

      if (pill) pill.textContent = alreadyClaimed ? 'Прочитано' : '+20 сер.';
      body.innerHTML =
        `<p style="margin:0 0 6px;">«Доброго дня, рыболов! По моим приметам, сегодня отлично пойдёт <strong>${fodSp.name}</strong> на водоёме <strong>${locObj.name}</strong>.</p>` +
        `<p style="margin:0 0 6px;">Ставь <strong>${bestBait}</strong>, горизонт — <strong>${beh.depthLabel.toLowerCase()}</strong> (${beh.timesLabel.toLowerCase()}). Поклёвка: ${beh.biteLabel.toLowerCase()}.</p>` +
        `<p style="margin:0;color:#78350f;">А если пойдёт дождь с грозой — жди выхода крупного сома и щуки, а после дождя лови под радугой!»</p>`;

      actions.innerHTML =
        (!alreadyClaimed
          ? `<button type="button" id="btn-note-claim" class="btn daily-claim-btn" style="width:100%;">Забрать наводку (+20 ${SILVER_ICO})</button>`
          : '') +
        `<button type="button" id="btn-note-equip" class="btn shop-equip-btn" style="width:100%;">🎯 Подобрать снасть под «${fodSp.name}»</button>`;

      const claimBtn = el('btn-note-claim');
      if (claimBtn) {
        claimBtn.addEventListener('click', () => {
          save.oldManNoteDate = today;
          save.coins += 20;
          persistSave(save);
          game.sound.playCatch();
          updateHud(game);
          openOldManNoteModal();
          showToast(game, '📜 Совет дня прочитан! +20 серебра.');
        });
      }
      const eqBtn = el('btn-note-equip');
      if (eqBtn) {
        eqBtn.addEventListener('click', () => {
          closeModal(el('oldman-note-modal'));
          equipOptimalSetupForSpecies(fodSp);
          enterWaterFromHome();
        });
      }
      openModal(el('oldman-note-modal'));
    }

    function syncCabinAmbienceBtns() {
      const cur = game.save.cabinAmbience || 'fire';
      document.querySelectorAll('[data-cabin-amb]').forEach((b) => {
        const active = b.getAttribute('data-cabin-amb') === cur;
        b.classList.toggle('shop-equip-btn', active);
        b.classList.toggle('catch-btn-keep', !active);
      });
    }
    syncCabinAmbienceBtns();
    document.querySelectorAll('[data-cabin-amb]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = b.getAttribute('data-cabin-amb') || 'fire';
        game.save.cabinAmbience = val;
        persistSave(game.save);
        syncCabinAmbienceBtns();
        const names = { fire: 'Костёр и дождь', forest: 'Утренний лес', night: 'Тихая ночь у озера' };
        showToast(game, `Атмосфера в Избе: ${names[val] || val}`);
      });
    });

    bindClick('btn-home-note', openOldManNoteModal);
    bindClick('btn-home-cat', openCatModal);
    bindClick('btn-home-wheel', openWheelModal);
    bindClick('btn-wheel-spin', handleWheelSpinClick);
    bindClick('btn-home-daily', openDailyModal);
    bindClick('tab-daily-w1', () => { dailyWeek = 1; renderDailyModal(); });
    bindClick('tab-daily-w2', () => { dailyWeek = 2; renderDailyModal(); });
    bindClick('btn-daily-claim', claimDailyReward);
    bindClick('btn-home-play', enterWaterFromHome);
    bindClick('btn-home-locs', () => { renderLocationsModal(); openModal(ui.locModal); });
    bindClick('btn-home-shop', () => { renderShopBaits(); renderShopGearAndRepair(); setShopTab('baits'); openModal(ui.shopModal); });
    bindClick('btn-home-gear', () => { renderGearModal(); openModal(el('gear-modal')); });
    bindClick('btn-home-market', () => { renderMarketModal(); openModal(el('market-modal')); });
    bindClick('btn-home-album', () => { renderBagModal(); setBagTab('album'); openModal(ui.bagModal); });
    bindClick('btn-home-records', () => { renderBagModal(); setBagTab('stats'); openModal(ui.bagModal); });
    bindClick('btn-home-quests', () => { renderQuestsMain(); setQuestsTab('main'); openModal(ui.questsModal); });
    bindClick('btn-home-tourney', () => { renderTourneyTab(); setQuestsTab('tourney'); openModal(ui.questsModal); });
    bindClick('btn-home-vip', () => openTreasuryModal('vip'));
    const profileVipBtn = el('home-profile-vip');
    if (profileVipBtn) {
      profileVipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openTreasuryModal('vip');
      });
    }
    bindClick('tab-pass-rewards', () => { passTab = 'rewards'; renderPassModal(); });
    bindClick('tab-pass-howto', () => { passTab = 'howto'; renderPassModal(); });
    bindClick('btn-home-pass', () => { passTab = 'rewards'; renderPassModal(); openModal(ui.passModal); });
    bindClick('btn-home-gold', () => openTreasuryModal('gold'));
    bindClick('btn-home-starter', () => { renderGoldModal(); openModal(ui.goldModal); });
    bindClick('btn-haptics', () => {
      game.save.hapticsOn = !(game.save.hapticsOn !== false);
      persistSave(game.save);
      updateHud(game);
      if (game.save.hapticsOn) tapticImpact('light', true);
      showToast(game, game.save.hapticsOn ? 'Вибрация включена' : 'Вибрация выключена');
    });

    // Модалка «Настройки глубины поплавка»
    let draftDepthCm = game.save.floatDepthCm || 150;
    function renderDepthModal() {
      const maxCm = game.spotDepthCm > 0 ? Math.max(250, Math.min(450, game.spotDepthCm + 80)) : 450;
      const spotCm = game.spotDepthCm || 260;
      draftDepthCm = Math.max(30, Math.min(450, Math.round(draftDepthCm)));
      const valEl = el('depth-val-cm');
      const pillEl = el('depth-spot-pill');
      const markerEl = el('depth-marker');
      const redEl = el('depth-red-line');
      const badgeEl = el('depth-zone-badge');
      const hintEl = el('depth-hint-text');

      if (valEl) valEl.textContent = String(draftDepthCm);
      if (pillEl) {
        pillEl.textContent = game.spotDepthCm > 0
          ? `В точке: ${(game.spotDepthCm / 100).toFixed(2)} м`
          : `Макс: ${maxCm} см`;
      }
      const pct = Math.max(4, Math.min(96, (draftDepthCm / maxCm) * 100));
      if (markerEl) markerEl.style.top = `${pct}%`;
      if (redEl) {
        const spotPct = Math.max(10, Math.min(95, (spotCm / maxCm) * 100));
        redEl.style.top = `${spotPct}%`;
      }
      const ratio = draftDepthCm / Math.max(60, spotCm);
      if (badgeEl && hintEl) {
        if (draftDepthCm > spotCm + 15 && game.spotDepthCm > 0) {
          badgeEl.textContent = 'ГЛУБЖЕ ДНА (ПОПЛАВОК ЛЯЖЕТ)';
          badgeEl.className = 'depth-zone-badge bottom';
          hintEl.textContent = 'Уменьшите глубину ниже отметки дна';
        } else if (ratio <= 0.42) {
          badgeEl.textContent = 'ПОВЕРХНОСТЬ';
          badgeEl.className = 'depth-zone-badge surface';
          hintEl.textContent = 'Краснопёрка, голавль, жерех, омуль';
        } else if (ratio >= 0.68) {
          badgeEl.textContent = 'У ДНА';
          badgeEl.className = 'depth-zone-badge bottom';
          hintEl.textContent = 'Карась, лещ, карп, линь, сом, налим';
        } else {
          badgeEl.textContent = 'ПОЛВОДЫ';
          badgeEl.className = 'depth-zone-badge';
          hintEl.textContent = 'Плотва, окунь, щука, судак, форель';
        }
      }
    }

    bindClick('btn-depth', () => {
      if (!game.save.tutorialDone && (game.save.tutorialStep || 0) === 2) {
        game.save.tutorialStep = 3;
        persistSave(game.save);
        updateHud(game);
      }
      draftDepthCm = game.save.floatDepthCm || 150;
      renderDepthModal();
      openModal(el('depth-modal'));
    });
    bindClick('btn-depth-minus', () => { draftDepthCm -= 10; renderDepthModal(); });
    bindClick('btn-depth-plus', () => { draftDepthCm += 10; renderDepthModal(); });
    document.querySelectorAll('[data-depth-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Number(btn.getAttribute('data-depth-preset')) || 150;
        if (v >= 300 && game.spotDepthCm > 0) draftDepthCm = Math.max(40, game.spotDepthCm - 10);
        else if (v === 180 && game.spotDepthCm > 0) draftDepthCm = Math.round(game.spotDepthCm * 0.52);
        else draftDepthCm = v;
        renderDepthModal();
      });
    });
    const depthCol = el('depth-column');
    if (depthCol) {
      const pickCol = (ev) => {
        const rect = depthCol.getBoundingClientRect();
        const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
        const frac = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
        const maxCm = game.spotDepthCm > 0 ? Math.max(250, Math.min(450, game.spotDepthCm + 80)) : 450;
        draftDepthCm = Math.round((30 + frac * (maxCm - 30)) / 5) * 5;
        renderDepthModal();
      };
      depthCol.addEventListener('pointerdown', pickCol);
    }
    bindClick('btn-depth-confirm', () => {
      game.save.floatDepthCm = Math.max(30, Math.min(450, Math.round(draftDepthCm)));
      if (game.spotDepthCm > 0) {
        const t = TACKLES[game.save.tackleIndex] || TACKLES[0];
        game.bobberLying = t.id === 'float' && game.save.floatDepthCm > game.spotDepthCm + 15;
      }
      persistSave(game.save);
      updateHud(game);
      setActionUI(game);
      closeModal(el('depth-modal'));
      showToast(game, `Глубина поплавка: ${game.save.floatDepthCm} см`);
    });

    bindClick('btn-home-settings', () => { ui.btnSettings.click(); });
    bindClick('btn-shop-open-soup', () => {
      closeModal(ui.shopModal);
      renderSoupModal();
      openModal(el('soup-modal'));
    });
    bindClick('btn-zen', () => {
      const on = document.body.classList.toggle('zen-mode');
      if (on) showToast(game, '👁️ Режим Дзен — нажмите на глазок снова, чтобы вернуть кнопки');
    });

    // Реальное время суток (переключатель в Настройках)
    const rtBtn = el('btn-realtime-sync');
    const syncRtBtn = () => {
      if (!rtBtn) return;
      const on = !!game.save.realTimeSync;
      rtBtn.textContent = on ? 'Вкл ✓' : 'Выкл';
      rtBtn.className = on ? 'btn shop-equip-btn' : 'btn catch-btn-keep';
    };
    syncRtBtn();
    if (rtBtn) {
      rtBtn.addEventListener('click', () => {
        game.save.realTimeSync = !game.save.realTimeSync;
        persistSave(game.save);
        syncRtBtn();
        showToast(game, game.save.realTimeSync ? '🕒 Время суток синхронизировано с вашими часами!' : '🕒 Включён игровой цикл дня и ночи');
      });
    }

    // Золотая рыбка (3 желания)
    game.onGoldfishCaught = () => openModal(el('goldfish-modal'));
    bindClick('btn-wish-silver', () => {
      game.save.coins += 400;
      persistSave(game.save);
      updateHud(game);
      closeModal(el('goldfish-modal'));
      showToast(game, '✨ Золотая рыбка исполнила желание: +400 серебра!');
    });
    bindClick('btn-wish-gold', () => {
      game.save.gold = (game.save.gold || 0) + 3;
      persistSave(game.save);
      updateHud(game);
      closeModal(el('goldfish-modal'));
      showToast(game, '✨ Золотая рыбка исполнила желание: +3 золота 🪙!');
    });
    bindClick('btn-wish-zhor', () => {
      game.zhorTimer = Math.max(game.zhorTimer || 0, 900);
      updateHud(game);
      closeModal(el('goldfish-modal'));
      showToast(game, '✨ Золотая рыбка исполнила желание: ЖОР ×2 на 15 минут!');
    });

    // Стена трофеев (до 6 рамок в Избе)
    function renderTrophyWallModal() {
      const box = el('trophy-wall-content');
      const pill = el('trophy-wall-pill');
      if (!box) return;
      if (!Array.isArray(game.save.trophyWall)) game.save.trophyWall = [];
      const wall = game.save.trophyWall;
      if (pill) pill.textContent = `${wall.length}/6 рамок`;

      const wallGrid = wall.length
        ? `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">` +
          wall
            .map(
              (w, i) =>
                `<div class="list-item" style="flex-direction:column;align-items:center;text-align:center;gap:3px;padding:7px;">` +
                `<img src="./fish/${w.id}.png" alt="${w.name}" style="width:74px;height:38px;object-fit:contain;" />` +
                `<div class="shop-item-title" style="font-size:11.5px;">${w.name}</div>` +
                `<div class="j-accent-gold" style="font-size:11px;font-weight:800;">${Number(w.weight).toFixed(2)} кг</div>` +
                `<div class="j-muted" style="font-size:9.5px;">${w.locName || ''}</div>` +
                `<button type="button" class="btn catch-btn-keep" data-wall-rm="${i}" style="padding:3px 7px;font-size:9.5px;margin-top:2px;">Снять</button>` +
                `</div>`
            )
            .join('') +
          `</div>`
        : `<div class="j-muted" style="font-size:11.5px;text-align:center;padding:8px;">Стена пока пуста — повесьте сюда свои лучшие трофеи из Зала славы!</div>`;

      const hof = (game.save.hallOfFame || []).slice(0, 10);
      const addList = hof.length
        ? hof
            .map((e, i) => {
              const already = wall.some((w) => w.id === e.id && Math.abs(w.weight - e.weight) < 0.01);
              return (
                `<div class="list-item" style="padding:6px 8px;">` +
                `<div class="shop-item-info"><div class="shop-item-title" style="font-size:11.5px;">${e.name} • ${Number(e.weight).toFixed(2)} кг</div><div class="shop-item-desc">${e.locName || ''}</div></div>` +
                `<button type="button" class="btn shop-equip-btn" data-wall-add="${i}" ${already || wall.length >= 6 ? 'disabled' : ''} style="padding:5px 8px;font-size:10.5px;">${already ? 'Висит' : 'Повесить'}</button>` +
                `</div>`
              );
            })
            .join('')
        : `<div class="j-muted" style="font-size:11px;text-align:center;">Поймайте пару рыб, чтобы повесить их на стену.</div>`;

      box.innerHTML =
        wallGrid +
        `<div class="shop-item-title j-accent-gold" style="margin-top:6px;">Добавить из Дневника рекордов</div>` +
        addList;

      box.querySelectorAll('[data-wall-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          wall.splice(Number(btn.getAttribute('data-wall-rm')), 1);
          persistSave(game.save);
          renderTrophyWallModal();
        });
      });
      box.querySelectorAll('[data-wall-add]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = hof[Number(btn.getAttribute('data-wall-add'))];
          if (!item || wall.length >= 6) return;
          wall.push({ id: item.id, name: item.name, weight: item.weight, locName: item.locName || '' });
          persistSave(game.save);
          renderTrophyWallModal();
          showToast(game, `🖼️ «${item.name}» повешен на Стену трофеев!`);
        });
      });
    }

    bindClick('home-wall-trophy', () => {
      renderTrophyWallModal();
      openModal(el('trophy-wall-modal'));
    });

    updateDailyNotifDot();
    if (ui.homeScreen && !ui.homeScreen.classList.contains('hidden') && isDailyAvailable()) {
      setTimeout(() => {
        if (ui.homeScreen && !ui.homeScreen.classList.contains('hidden') && isDailyAvailable() && !isAnyModalOpen()) {
          openDailyModal();
        }
      }, 450);
    }
  }

  return { openTrophyModal, bindEvents };
}
