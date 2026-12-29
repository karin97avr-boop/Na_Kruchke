import { LOCATIONS, SEASONS, SECRET_SPOTS_BY_LOC, TACKLES, WINTER_ROD_IMAGE } from '../data/config.js';
import { getFloatModel } from '../data/shopCatalog.js';
import { getHorizonY, getRodBaseAndTip, isWinterSeason } from '../game/state.js';
import { drawRealisticFish } from './fish.js';

const imageCache = new Map();

function getCachedImage(src) {
  if (!src) return null;
  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, failed: false };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = src;
    imageCache.set(src, entry);
  }
  if (entry.failed) return null;
  return entry.img.complete && entry.img.naturalWidth > 0 ? entry.img : null;
}

function drawCoverImage(ctx, img, W, H) {
  const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = (W - dw) * 0.5;
  const dy = (H - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawReedCluster(ctx, game, x, y, count, hBase, flip) {
  const gust = game.windStrength * 5;
  for (let i = 0; i < count; i++) {
    const ox = (i - count / 2) * 7;
    const sway = Math.sin(game.elapsed * (1.3 + game.windStrength) + i * 0.9 + x * 0.02) * (3.5 + gust);
    const h = hBase * (0.72 + (i % 3) * 0.16);
    ctx.strokeStyle = i % 2 === 0 ? '#166534' : '#3f6212';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + ox, y);
    ctx.quadraticCurveTo(x + ox + sway * 0.5, y - h * 0.5, x + ox + sway + (flip ? -3 : 3), y - h);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = '#713f12';
      ctx.beginPath();
      ctx.ellipse(x + ox + sway * 0.9 + (flip ? -2 : 2), y - h * 0.86, 3.2, 8.5, sway * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPineTree(ctx, x, baseY, h, colDark, colLight) {
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x - 3, baseY - 12, 6, 14);
  for (let tier = 0; tier < 3; tier++) {
    const ty = baseY - 10 - tier * (h * 0.24);
    const tw = (22 - tier * 5) * (h / 54);
    const th = h * 0.36;
    ctx.fillStyle = tier % 2 === 0 ? colDark : colLight;
    ctx.beginPath();
    ctx.moveTo(x, ty - th);
    ctx.lineTo(x - tw, ty);
    ctx.lineTo(x + tw, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLocationBackdrop(ctx, game, locId, season, hY, isNight) {
  const { W, H, elapsed, timeCycle } = game;

  if (locId === 'river') {
    const pineDark = season.id === 'winter' ? '#475569' : '#064e3b';
    const pineLight = season.id === 'winter' ? '#94a3b8' : '#0f766e';
    for (let px = 8; px < W + 24; px += 28) {
      drawPineTree(ctx, px, hY + 2, 46 + (px % 22), pineDark, pineLight);
    }
    ctx.fillStyle = season.id === 'winter' ? '#cbd5e1' : '#14532d';
    ctx.beginPath();
    ctx.moveTo(0, hY - 2);
    ctx.quadraticCurveTo(W * 0.16, hY + 18, W * 0.06, H * 0.72);
    ctx.lineTo(0, H * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W, hY - 2);
    ctx.quadraticCurveTo(W * 0.84, hY + 18, W * 0.94, H * 0.72);
    ctx.lineTo(W, H * 0.72);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (locId === 'mountain') {
    // Высокие скалистые пики со снежными шапками
    ctx.fillStyle = isNight ? '#0f172a' : '#334155';
    ctx.beginPath();
    ctx.moveTo(0, hY + 2);
    ctx.lineTo(W * 0.22, hY - 78);
    ctx.lineTo(W * 0.44, hY - 24);
    ctx.lineTo(W * 0.68, hY - 92);
    ctx.lineTo(W * 0.88, hY - 40);
    ctx.lineTo(W, hY - 62);
    ctx.lineTo(W, hY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isNight ? 'rgba(226,232,240,0.38)' : 'rgba(248,250,252,0.85)';
    ctx.beginPath();
    ctx.moveTo(W * 0.22, hY - 78);
    ctx.lineTo(W * 0.15, hY - 52);
    ctx.lineTo(W * 0.22, hY - 56);
    ctx.lineTo(W * 0.29, hY - 50);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W * 0.68, hY - 92);
    ctx.lineTo(W * 0.59, hY - 60);
    ctx.lineTo(W * 0.67, hY - 65);
    ctx.lineTo(W * 0.75, hY - 58);
    ctx.closePath();
    ctx.fill();

    const pineDark = season.id === 'winter' ? '#64748b' : '#065f46';
    const pineLight = season.id === 'winter' ? '#cbd5e1' : '#0d9488';
    for (let px = 12; px < W; px += 34) {
      drawPineTree(ctx, px, hY + 2, 34 + (px % 16), pineDark, pineLight);
    }
    return;
  }

  if (locId === 'nightpond') {
    // Силуэты ив и тёплый береговой фонарь
    ctx.fillStyle = '#0f172a';
    for (let wx = -6; wx < W + 30; wx += 44) {
      ctx.beginPath();
      ctx.arc(wx, hY - 12, 26 + (wx % 12), 0, Math.PI * 2);
      ctx.fill();
    }
    // Фонарь на столбе слева
    const lx = W * 0.18;
    const ly = hY - 2;
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx - 2, ly - 38, 4, 38);
    ctx.fillRect(lx - 2, ly - 38, 12, 3);
    const glow = ctx.createRadialGradient(lx + 10, ly - 32, 2, lx + 10, ly - 32, 34);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
    glow.addColorStop(0.45, 'rgba(251, 191, 36, 0.25)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx + 10, ly - 32, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx + 10, ly - 32, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (locId === 'baikal') {
    // Скалистые берега Байкала (шаман-скала + снежные хребты)
    ctx.fillStyle = isNight ? '#0f172a' : '#334155';
    ctx.beginPath();
    ctx.moveTo(0, hY + 2);
    ctx.lineTo(W * 0.16, hY - 62);
    ctx.lineTo(W * 0.34, hY - 26);
    ctx.lineTo(W * 0.62, hY - 76);
    ctx.lineTo(W * 0.86, hY - 34);
    ctx.lineTo(W, hY - 48);
    ctx.lineTo(W, hY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isNight ? 'rgba(203,213,225,0.35)' : 'rgba(240,249,255,0.88)';
    ctx.beginPath();
    ctx.moveTo(W * 0.62, hY - 76);
    ctx.lineTo(W * 0.54, hY - 48);
    ctx.lineTo(W * 0.63, hY - 52);
    ctx.lineTo(W * 0.71, hY - 46);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (locId === 'amazon') {
    // Густые тропические джунгли Амазонки
    ctx.fillStyle = isNight ? '#052e16' : '#14532d';
    for (let tx = -12; tx < W + 40; tx += 34) {
      ctx.beginPath();
      ctx.arc(tx, hY - 14, 28 + (tx % 14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNight ? '#064e3b' : '#16a34a';
    for (let tx2 = 8; tx2 < W + 30; tx2 += 42) {
      ctx.beginPath();
      ctx.arc(tx2, hY - 22, 20 + (tx2 % 12), 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (locId === 'lake') {
    ctx.fillStyle = isNight ? '#0f172a' : (season.id === 'winter' ? '#64748b' : '#334155');
    ctx.beginPath();
    ctx.moveTo(0, hY + 2);
    ctx.lineTo(W * 0.18, hY - 46);
    ctx.lineTo(W * 0.36, hY - 12);
    ctx.lineTo(W * 0.56, hY - 58);
    ctx.lineTo(W * 0.78, hY - 18);
    ctx.lineTo(W * 0.92, hY - 42);
    ctx.lineTo(W, hY - 8);
    ctx.lineTo(W, hY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isNight ? 'rgba(203,213,225,0.28)' : 'rgba(248,250,252,0.72)';
    ctx.beginPath();
    ctx.moveTo(W * 0.56, hY - 58);
    ctx.lineTo(W * 0.51, hY - 41);
    ctx.lineTo(W * 0.55, hY - 44);
    ctx.lineTo(W * 0.60, hY - 40);
    ctx.closePath();
    ctx.fill();

    const lx = W * 0.16;
    const ly = hY - 2;
    ctx.fillStyle = '#475569';
    ctx.fillRect(lx - 14, ly - 5, 28, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(lx - 4, ly - 32, 8, 27);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(lx - 4, ly - 24, 8, 6);
    ctx.fillRect(lx - 5, ly - 35, 10, 4);

    if (isNight || (timeCycle >= 0.62 && timeCycle <= 0.78)) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.moveTo(lx, ly - 31);
      ctx.lineTo(lx + 90 + Math.sin(elapsed * 1.4) * 20, ly - 48);
      ctx.lineTo(lx + 90 + Math.sin(elapsed * 1.4) * 20, ly - 16);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(W * 0.66, hY - 3, 28, 4);
    ctx.beginPath();
    ctx.moveTo(W * 0.72, hY - 1);
    ctx.lineTo(W * 0.75, hY - 1);
    ctx.lineTo(W * 0.735, hY - 14);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.fillStyle = season.foliageDark;
  for (let tx = -10; tx < W + 40; tx += 42) {
    ctx.beginPath();
    ctx.arc(tx, hY - 8, 26 + (tx % 15), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = season.foliage;
  for (let tx2 = 12; tx2 < W + 30; tx2 += 54) {
    ctx.beginPath();
    ctx.arc(tx2, hY - 14, 20 + (tx2 % 12), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWinterIce(ctx, game, hY, isNight) {
  const { W, H, iceHole } = game;
  const ice = ctx.createLinearGradient(0, hY, 0, H);
  if (isNight) {
    ice.addColorStop(0, '#334155');
    ice.addColorStop(0.5, '#1e293b');
    ice.addColorStop(1, '#0f172a');
  } else {
    ice.addColorStop(0, '#e0f2fe');
    ice.addColorStop(0.45, '#bae6fd');
    ice.addColorStop(1, '#7dd3fc');
  }
  ctx.fillStyle = ice;
  ctx.fillRect(0, hY, W, H - hY);

  // Лёгкие трещины и блики на льду
  ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.25)' : 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.12, hY + 40);
  ctx.lineTo(W * 0.36, hY + 95);
  ctx.lineTo(W * 0.28, hY + 155);
  ctx.moveTo(W * 0.78, hY + 60);
  ctx.lineTo(W * 0.62, hY + 135);
  ctx.lineTo(W * 0.72, hY + 220);
  ctx.stroke();

  // Сугробы вдоль горизонта
  ctx.fillStyle = isNight ? 'rgba(203, 213, 225, 0.35)' : 'rgba(248, 250, 252, 0.78)';
  ctx.beginPath();
  ctx.ellipse(W * 0.22, hY + 6, 70, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(W * 0.76, hY + 8, 84, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Пробуренная лунка игрока
  if (iceHole) {
    const hx = iceHole.x * W;
    const hy = iceHole.y * H;
    // Снежная крошка вокруг лунки
    ctx.fillStyle = isNight ? 'rgba(203, 213, 225, 0.45)' : 'rgba(248, 250, 252, 0.9)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 2, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Кромка льда
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 25, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Тёмная вода в лунке
    ctx.fillStyle = '#071426';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 1, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGuest(ctx, game) {
  const { guest, W, H, elapsed } = game;
  if (!guest || isWinterSeason(game)) return;

  const img = getCachedImage(`./wildlife/${guest.type}.png`);
  if (!img) return;

  const depthScale = 0.78 + Math.max(0, Math.min(1, (guest.y - 0.44) / 0.18)) * 0.34;
  const baseW = guest.type === 'caiman' ? 92 : (guest.type === 'swan' ? 62 : (guest.type === 'nerpa' ? 58 : 54));
  const dw = baseW * depthScale;
  const dh = dw * (img.naturalHeight / Math.max(1, img.naturalWidth));

  const gx = guest.x * W;
  const gy = guest.y * H + Math.sin(elapsed * 2.8) * 1.2;
  const dir = guest.vx >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(dir, 1);

  // Реалистичный V-образный след на воде за плывущим животным
  const wakeAlpha = 0.26 + Math.sin(elapsed * 3.8) * 0.05;
  ctx.strokeStyle = `rgba(226, 240, 250, ${wakeAlpha.toFixed(2)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(dw * 0.38, 1);
  ctx.quadraticCurveTo(-dw * 0.15, 5, -dw * 0.95, 12);
  ctx.moveTo(dw * 0.38, 0);
  ctx.quadraticCurveTo(-dw * 0.15, -2, -dw * 0.9, -6);
  ctx.stroke();

  // Мягкое перевёрнутое отражение животного в воде
  ctx.save();
  ctx.translate(0, 1);
  ctx.scale(1, -0.42);
  ctx.globalAlpha = 0.24;
  ctx.drawImage(img, -dw * 0.5, -dh, dw, dh);
  ctx.restore();

  // Само фотореалистичное животное точно по ватерлинии
  ctx.drawImage(img, -dw * 0.5, -dh + 1, dw, dh);

  // Тонкий светлый блик воды вдоль ватерлинии
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-dw * 0.45, 1.5);
  ctx.lineTo(dw * 0.45, 1.5);
  ctx.stroke();

  ctx.restore();
}

function drawJumpFish(ctx, game) {
  const jf = game.jumpFish;
  if (!jf) return;
  const p = Math.max(0, Math.min(1, jf.t / jf.dur));
  const x = (jf.startX + (jf.endX - jf.startX) * p) * game.W;
  const arcH = 42;
  const y = jf.baseY * game.H - Math.sin(p * Math.PI) * arcH;
  const angle = (0.5 - p) * 1.15 * jf.dir;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawRealisticFish(ctx, jf.fishId, 0, 0, 0.34, jf.dir < 0, 0, 'normal', false);
  ctx.restore();
}

function drawNpc(ctx, game, hY) {
  const { W, elapsed, npcBubbleTimer, npcLine, ui } = game;
  const isWinter = isWinterSeason(game);
  const nx = W * 0.82;
  const ny = hY - 6;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(nx, ny - 6, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(nx, ny - 26, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(nx, ny - 31, 12, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.sin(elapsed * 2.2) * (npcBubbleTimer > 0 ? 3 : 1);
  const rodTipX = nx - (isWinter ? 34 : 74);
  const rodTipY = ny - (isWinter ? 18 : 26) + bob;
  ctx.strokeStyle = isWinter ? '#38bdf8' : '#cbd5e1';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(nx - 6, ny - 10);
  ctx.quadraticCurveTo(nx - 32, ny - 32, rodTipX, rodTipY);
  ctx.stroke();

  const floatX = rodTipX - (isWinter ? 2 : 10);
  const floatY = isWinter ? hY + 26 : hY + 46 + bob * 0.6;
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rodTipX, rodTipY);
  ctx.lineTo(floatX, floatY);
  ctx.stroke();

  if (isWinter) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(floatX, floatY + 2, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(floatX, floatY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(floatX, floatY - 2, 4, Math.PI, 0);
    ctx.fill();
  }

  if (npcBubbleTimer > 0) {
    const rightOffset = ui.rightWrap.classList.contains('collapsed') ? 38 : 98;
    ctx.font = '600 11px -apple-system, sans-serif';
    const tw = Math.min(W - rightOffset - 24, ctx.measureText(npcLine).width + 20);
    const bx = Math.max(12, Math.min(nx - tw + 20, W - rightOffset - tw));
    const by = ny - 64;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, tw, 24, 10);
    else ctx.rect(bx, by, tw, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'center';
    ctx.fillText(npcLine, bx + tw / 2, by + 15.5, tw - 12);
  }
}

function drawPlayerRod(ctx, game, rod, isNight) {
  const { save, W, H, rodBend, state, elapsed } = game;
  const isWinter = isWinterSeason(game);
  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];
  const rodSrc = isWinter ? WINTER_ROD_IMAGE : tackle.rodImage;
  const rodImg = getCachedImage(rodSrc);

  if (rodImg) {
    // Гибридное удилище (Вариант 1):
    // 1) Нижние ~50% (рукоять + катушка + стык) рисуются цельным фото-PNG без разрезов.
    // 2) Верхние ~50% (гибкий бланк + кольца + цветной кончик) рисуются гладкой параболой.
    const metaKey = isWinter ? 'winter' : (tackle.id || 'float');
    const ROD_META = {
      float:    { butt: [48.6, 596.9], joint: [320, 316.5], tip: [609.5, 21.3], blank: '#1b1f24', highlight: 'rgba(226,232,240,0.40)', tipColor: '#eab308', baseW: 4.8, tipW: 1.25 },
      spinning: { butt: [36.5, 598.3], joint: [320, 312.5], tip: [606.9, 23.1], blank: '#2c2f33', highlight: 'rgba(203,213,225,0.44)', tipColor: '#cbd5e1', baseW: 4.4, tipW: 1.15 },
      feeder:   { butt: [48.6, 596.9], joint: [320, 316.5], tip: [609.5, 21.3], blank: '#3b2614', highlight: 'rgba(254,243,199,0.38)', tipColor: '#f97316', baseW: 5.0, tipW: 1.3 },
      winter:   { butt: [35.0, 448.1], joint: [240, 237.0], tip: [455.9, 16.9], blank: '#0f3b6c', highlight: 'rgba(186,230,253,0.48)', tipColor: '#f97316', baseW: 4.1, tipW: 1.15 },
    };
    const meta = ROD_META[metaKey] || ROD_META.float;

    const stTipX = rod.straightTipX ?? rod.tipX;
    const stTipY = rod.straightTipY ?? rod.tipY;
    const dx = stTipX - rod.baseX;
    const dy = stTipY - rod.baseY;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle + Math.PI * 0.5);
    const ny = Math.sin(angle + Math.PI * 0.5);
    const bendPx = rod.bendPx || 0;

    // Параметры оси внутри исходного PNG (комль -> стык -> тюльпан)
    const srcW = rodImg.naturalWidth;
    const srcH = rodImg.naturalHeight;
    const [bx0, by0] = meta.butt;
    const [jx0, jy0] = meta.joint;
    const [tx0, ty0] = meta.tip;
    const axisDX = tx0 - bx0;
    const axisDY = ty0 - by0;
    const axisLen = Math.hypot(axisDX, axisDY);
    const axisAngle = Math.atan2(axisDY, axisDX);
    const scale = len / Math.max(1, axisLen);
    const jointDist = Math.hypot(jx0 - bx0, jy0 - by0) * scale;
    const jointFrac = Math.min(0.62, Math.max(0.38, jointDist / Math.max(1, len)));

    // Рогулька-стойка под удилище в спокойном состоянии и при ожидании поклёвки
    if (!isWinter && (state === 'idle' || state === 'waiting' || state === 'bite')) {
      const standX = rod.baseX + (stTipX - rod.baseX) * 0.26;
      const standY = rod.baseY + (stTipY - rod.baseY) * 0.26;
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(standX, H);
      ctx.lineTo(standX, standY + 4);
      ctx.stroke();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(standX - 8, standY - 5);
      ctx.quadraticCurveTo(standX, standY + 6, standX + 8, standY - 5);
      ctx.stroke();
      ctx.restore();
    }

    // Видимая оснастка на весу до заброса (реальные PNG: поплавок -> грузило -> крючок -> наживка)
    if (!isWinter && state === 'idle') {
      const sway = Math.sin(elapsed * 2.1) * 4;
      const lx = rod.tipX;
      const ly = rod.tipY;
      const bobberImg = getCachedImage('./tackle/bobber.png');
      const sinkerImg = getCachedImage('./tackle/sinker.png');
      const hookImg = getCachedImage('./tackle/hook.png');
      const leaderImg = getCachedImage('./tackle/leader.png');
      const feederImg = getCachedImage('./tackle/feeder.png');
      const baitImg = getCachedImage(`./baits/${save.selectedBait || 'worm'}.png`);

      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 1.25;
      if (tackle.id === 'spinning') {
        // Леска идёт ровно до верхнего вертлюжка поводка
        const joinX = lx - 4 + sway * 0.5;
        const joinY = ly + 46;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx - 2 + sway * 0.22, ly + 23, joinX, joinY);
        ctx.stroke();

        // Стальной поводок с вертлюжком и карабином строго от конца лески вниз
        const ldh = 52;
        if (leaderImg && leaderImg.naturalWidth > 0) {
          const ldw = ldh * (leaderImg.naturalWidth / leaderImg.naturalHeight);
          ctx.drawImage(leaderImg, joinX - ldw / 2, joinY - 2, ldw, ldh);
        }
        // Приманка висит ВЕРТИКАЛЬНО прямо на нижнем карабине поводка
        const clipX = joinX;
        const clipY = joinY + ldh - 4;
        if (baitImg && baitImg.naturalWidth > 0) {
          const sc = Math.min(20 / baitImg.naturalWidth, 20 / baitImg.naturalHeight);
          const lw = baitImg.naturalWidth * sc;
          const lh = baitImg.naturalHeight * sc;
          const isWide = baitImg.naturalWidth > baitImg.naturalHeight * 1.15;
          ctx.save();
          ctx.translate(clipX, clipY + (isWide ? lw * 0.45 : lh * 0.45));
          if (isWide) ctx.rotate(Math.PI * 0.5);
          ctx.drawImage(baitImg, -lw / 2, -lh / 2, lw, lh);
          ctx.restore();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx - 4 + sway * 0.4, ly + 66, lx - 6 + sway, ly + 132);
        ctx.stroke();
      }

      if (tackle.id === 'float') {
        // 1) Поплавок
        const fx = lx - 2.5 + sway * 0.34;
        const fy = ly + 44;
        if (bobberImg && bobberImg.naturalWidth > 0) {
          const bh = 44;
          const bw = bh * (bobberImg.naturalWidth / bobberImg.naturalHeight);
          ctx.drawImage(bobberImg, fx - bw / 2, fy - bh / 2, bw, bh);
        }
        // 2) Грузило
        const sx = lx - 4.5 + sway * 0.72;
        const sy = ly + 92;
        if (sinkerImg && sinkerImg.naturalWidth > 0) {
          const sh = 14;
          const sw = sh * (sinkerImg.naturalWidth / sinkerImg.naturalHeight);
          ctx.drawImage(sinkerImg, sx - sw / 2, sy - sh / 2, sw, sh);
        }
        // 3) Крючок и 4) Наживка (единый компактный бокс по ширине и высоте)
        const hx = lx - 6 + sway;
        const hy = ly + 130;
        const baitHasOwnHook = ['corn', 'bread', 'boilie'].includes(save.selectedBait);
        if (baitHasOwnHook) {
          if (baitImg && baitImg.naturalWidth > 0) {
            const sc = Math.min(14 / baitImg.naturalWidth, 18 / baitImg.naturalHeight);
            const btw = baitImg.naturalWidth * sc;
            const bth = baitImg.naturalHeight * sc;
            ctx.drawImage(baitImg, hx - btw * 0.5, hy - 3, btw, bth);
          }
        } else {
          if (hookImg && hookImg.naturalWidth > 0) {
            const hh = 14;
            const hw = hh * (hookImg.naturalWidth / hookImg.naturalHeight);
            ctx.drawImage(hookImg, hx - hw * 0.35, hy - 3, hw, hh);
          }
          if (baitImg && baitImg.naturalWidth > 0) {
            const sc = Math.min(11 / baitImg.naturalWidth, 10 / baitImg.naturalHeight);
            const btw = baitImg.naturalWidth * sc;
            const bth = baitImg.naturalHeight * sc;
            ctx.drawImage(baitImg, hx - btw * 0.25, hy + 5.5, btw, bth);
          }
        }
      } else if (tackle.id === 'feeder') {
        // Фидерная кормушка -> поводок -> крючок -> наживка
        const bx = lx - 4.5 + sway * 0.72;
        const by = ly + 92;
        if (feederImg && feederImg.naturalWidth > 0) {
          const fh = 26;
          const fw = fh * (feederImg.naturalWidth / feederImg.naturalHeight);
          ctx.drawImage(feederImg, bx - fw / 2, by - fh / 2, fw, fh);
        }
        const hx = lx - 6 + sway;
        const hy = ly + 130;
        const baitHasOwnHook = ['corn', 'bread', 'boilie'].includes(save.selectedBait);
        if (baitHasOwnHook) {
          if (baitImg && baitImg.naturalWidth > 0) {
            const sc = Math.min(13 / baitImg.naturalWidth, 17 / baitImg.naturalHeight);
            const btw = baitImg.naturalWidth * sc;
            const bth = baitImg.naturalHeight * sc;
            ctx.drawImage(baitImg, hx - btw * 0.5, hy - 3, btw, bth);
          }
        } else {
          if (hookImg && hookImg.naturalWidth > 0) {
            const hh = 13.5;
            const hw = hh * (hookImg.naturalWidth / hookImg.naturalHeight);
            ctx.drawImage(hookImg, hx - hw * 0.35, hy - 3, hw, hh);
          }
          if (baitImg && baitImg.naturalWidth > 0) {
            const sc = Math.min(10.5 / baitImg.naturalWidth, 9.5 / baitImg.naturalHeight);
            const btw = baitImg.naturalWidth * sc;
            const bth = baitImg.naturalHeight * sc;
            ctx.drawImage(baitImg, hx - btw * 0.25, hy + 5, btw, bth);
          }
        }
      }
      ctx.restore();
    }

    // 1) Цельный фотореалистичный комель + ручка + катушка (обрезается перпендикулярно оси на стыке)
    ctx.save();
    ctx.translate(rod.baseX, rod.baseY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.rect(-len * 0.25, -len * 0.65, jointDist + len * 0.25 + 1.5, len * 1.3);
    ctx.clip();
    ctx.rotate(-axisAngle);
    ctx.shadowColor = 'rgba(2, 6, 23, 0.52)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(rodImg, -bx0 * scale, -by0 * scale, srcW * scale, srcH * scale);
    ctx.restore();

    // 2) Гладкий гибкий векторный бланк от точного стыка до (rod.tipX, rod.tipY)
    const ux = dx / Math.max(1, len);
    const uy = dy / Math.max(1, len);
    const jx = rod.baseX + ux * jointDist;
    const jy = rod.baseY + uy * jointDist;
    const upperLen = len - jointDist;
    const segs = 22;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const flex = u * u;
      const px = jx + ux * (upperLen * u) + nx * (flex * bendPx);
      const py = jy + uy * (upperLen * u) + ny * (flex * bendPx);
      pts.push({ x: px, y: py, u });
    }

    // Небольшая тень под бланком для глубины над водой
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.34)';
    ctx.lineWidth = meta.baseW * 0.9;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 2, pts[0].y + 4);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x + 2, pts[i].y + 4);
    ctx.stroke();

    // Основное конусное тело бланка + цветной кончик
    for (let i = 0; i < segs; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const uMid = (a.u + b.u) * 0.5;
      const w = meta.baseW + (meta.tipW - meta.baseW) * uMid;
      ctx.strokeStyle = uMid > 0.82 ? meta.tipColor : meta.blank;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Лёгкий глянцевый блик по верхней грани лакированного бланка
      ctx.strokeStyle = uMid > 0.82 ? 'rgba(255,255,255,0.45)' : meta.highlight;
      ctx.lineWidth = Math.max(0.5, w * 0.28);
      ctx.beginPath();
      ctx.moveTo(a.x - nx * (w * 0.24), a.y - ny * (w * 0.24));
      ctx.lineTo(b.x - nx * (w * 0.24), b.y - ny * (w * 0.24));
      ctx.stroke();
    }

    // Аккуратная металлическая гильза стыка (феррула) на границе фото-ручки и гибкого бланка
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(jx, jy, meta.baseW * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Пропускные кольца вдоль кривой бланка
    const guideFracs = [0.2, 0.42, 0.64, 0.84, 1.0];
    for (const gf of guideFracs) {
      const idx = Math.min(segs, Math.round(gf * segs));
      const p = pts[idx];
      const r = gf === 1.0 ? 2.1 : Math.max(1.4, 2.7 - gf * 1.1);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(p.x + nx * (r * 0.9), p.y + ny * (r * 0.9), r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Компактный металлический блик вращения и индикация трещотки прямо на шпуле катушки
    if (game.isReeling || game.isRetrieving || game.dragSlipping) {
      const vib = game.dragSlipping ? Math.sin(elapsed * 42) * 1.4 : 0;
      const ra = game.reelAngle || 0;
      const reelX = rod.baseX + ux * (len * (jointFrac * 0.46)) + nx * 12;
      const reelY = rod.baseY + uy * (len * (jointFrac * 0.46)) + ny * 12;
      ctx.save();
      ctx.translate(reelX + vib, reelY + vib * 0.5);

      ctx.strokeStyle = game.dragSlipping ? 'rgba(251, 146, 60, 0.72)' : 'rgba(224, 242, 254, 0.44)';
      ctx.lineWidth = game.dragSlipping ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 8, ra, ra + Math.PI * 0.65);
      ctx.stroke();

      if (game.dragSlipping) {
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
        g.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (isNight) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
      ctx.beginPath();
      ctx.arc(rod.tipX, rod.tipY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(rod.tipX, rod.tipY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!isWinter && tackle.id === 'feeder') {
      const isBiting = state === 'bite';
      const swing = isBiting ? Math.sin(elapsed * 38) * 0.55 : Math.sin(elapsed * 3.2) * 0.05;
      ctx.save();
      ctx.translate(rod.tipX, rod.tipY + 2);
      ctx.rotate(swing);
      // Прищепка-крепление
      ctx.fillStyle = '#15803d';
      ctx.fillRect(-3.5, -2, 7, 5);
      // Пружинка
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(-2, 6);
      ctx.lineTo(2, 9);
      ctx.lineTo(0, 12);
      ctx.stroke();
      // Латунный бубенец
      const bellGrad = ctx.createRadialGradient(-2, 14, 1, 0, 16, 6.5);
      bellGrad.addColorStop(0, '#fef08a');
      bellGrad.addColorStop(0.55, '#eab308');
      bellGrad.addColorStop(1, '#854d0e');
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.arc(0, 16, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Прорезь бубенца
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, 17);
      ctx.lineTo(4, 17);
      ctx.stroke();
      ctx.restore();

      // Звуковые дуги при звоне колокольчика
      if (isBiting) {
        const pulse = (elapsed * 4.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.85 * (1 - pulse)).toFixed(2)})`;
        ctx.lineWidth = 1.8;
        const r = 10 + pulse * 14;
        ctx.beginPath();
        ctx.arc(rod.tipX, rod.tipY + 18, r, -0.5, 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rod.tipX, rod.tipY + 18, r, Math.PI - 0.5, Math.PI + 0.5);
        ctx.stroke();
        ctx.restore();
      }
    }
    return;
  }

  const midX = (rod.baseX + rod.tipX) * 0.5 - 12;
  const midY = (rod.baseY + rod.tipY) * 0.5 - 10 + rodBend * 14;

  if (!isWinter && tackle.id === 'feeder') {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, H * 0.99);
    ctx.lineTo(midX - 6, midY + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(midX - 13, midY - 2);
    ctx.lineTo(midX - 6, midY + 4);
    ctx.lineTo(midX + 1, midY - 2);
    ctx.stroke();
  }

  ctx.strokeStyle = isWinter
    ? '#38bdf8'
    : (tackle.id === 'float' ? '#9a3412' : (tackle.id === 'spinning' ? '#38bdf8' : '#d97706'));
  ctx.lineWidth = isWinter ? 3.8 : (tackle.id === 'feeder' ? 5.2 : 4.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rod.baseX, rod.baseY);
  ctx.quadraticCurveTo(midX, midY, rod.tipX, rod.tipY);
  ctx.stroke();

  ctx.strokeStyle = isWinter ? '#f97316' : (tackle.id === 'spinning' ? '#1e293b' : '#d6a36e');
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(rod.baseX, rod.baseY);
  ctx.lineTo(rod.baseX + (midX - rod.baseX) * 0.28, rod.baseY + (midY - rod.baseY) * 0.28);
  ctx.stroke();

  const rx = rod.baseX + (midX - rod.baseX) * 0.24;
  const ry = rod.baseY + (midY - rod.baseY) * 0.24;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rx, ry, isWinter ? 8 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!isWinter) {
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const ix = (1 - t) * (1 - t) * rod.baseX + 2 * (1 - t) * t * midX + t * t * rod.tipX;
      const iy = (1 - t) * (1 - t) * rod.baseY + 2 * (1 - t) * t * midY + t * t * rod.tipY;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ix + 2, iy + 2, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (isNight) {
    ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.beginPath();
    ctx.arc(rod.tipX, rod.tipY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(rod.tipX, rod.tipY, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!isWinter && tackle.id === 'feeder') {
    const ring = state === 'bite' ? Math.sin(elapsed * 32) * 5 : 0;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(rod.tipX + ring, rod.tipY + 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderFrame(ctx, game) {
  const { save, W, H, elapsed, timeCycle, windStrength, rainIntensity } = game;
  const season = SEASONS[save.seasonIndex] || SEASONS[1];
  const loc = LOCATIONS[save.selectedLocation] || LOCATIONS[0];
  const hY = getHorizonY(game);
  const isWinter = isWinterSeason(game);
  const isNight = loc.id === 'nightpond' || timeCycle > 0.76 || timeCycle < 0.14;
  const isDawn = !isNight && timeCycle >= 0.14 && timeCycle < 0.30;
  const isSunset = !isNight && timeCycle >= 0.62 && timeCycle <= 0.76;
  const isDawnOrDusk = isDawn || isSunset;
  const fogAmt = Math.max(game.fogIntensity || 0, isDawn ? 0.32 : 0);

  ctx.save();
  if (game.shakeTime > 0) {
    const mag = game.shakeAmp * (game.shakeTime / 0.35);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  const zoom = game.camZoom || 1;
  if (zoom > 1.001) {
    const fx = (game.camFocusX ?? 0.5) * W;
    const fy = (game.camFocusY ?? 0.55) * H;
    ctx.translate(fx, fy);
    ctx.scale(zoom, zoom);
    ctx.translate(-fx, -fy);
  }

  const bgImg = getCachedImage(loc.bgImage);

  if (bgImg) {
    drawCoverImage(ctx, bgImg, W, H);

    if (isNight) {
      const nightGrad = ctx.createLinearGradient(0, 0, 0, H);
      nightGrad.addColorStop(0, 'rgba(3, 9, 28, 0.64)');
      nightGrad.addColorStop(0.45, 'rgba(8, 18, 44, 0.52)');
      nightGrad.addColorStop(1, 'rgba(4, 10, 24, 0.62)');
      ctx.fillStyle = nightGrad;
      ctx.fillRect(0, 0, W, H);

      // Мерцающие звёзды в верхнем небе
      for (let s = 0; s < 30; s++) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * (1.2 + (s % 4) * 0.4) + s));
        ctx.fillStyle = `rgba(241, 245, 255, ${(tw * 0.8).toFixed(2)})`;
        ctx.fillRect((s * 97) % W, (s * 43) % (hY * 0.68), 1.6, 1.6);
      }

      // Серебристая лунная дорожка на тёмной воде ночью
      if (!isWinter) {
        const moonX = W * 0.74;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let m = 0; m < 16; m++) {
          const mf = m / 16;
          const my = hY + 8 + mf * (H - hY - 56);
          const mw = 14 + mf * 54 + Math.sin(elapsed * 2.4 + m * 1.1) * 6;
          const mx = moonX + Math.sin(elapsed * 1.3 + m * 0.9) * (4 + mf * 9);
          const ma = (0.24 - mf * 0.14) * (0.72 + 0.28 * Math.sin(elapsed * 3.1 + m));
          ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0.02, ma).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(mx, my, mw * 0.5, 1.8 + mf * 1.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (isSunset) {
      // Тёплое закатное освещение без искусственных полосок
      const sunsetGrad = ctx.createLinearGradient(0, 0, 0, H);
      sunsetGrad.addColorStop(0, 'rgba(124, 45, 18, 0.22)');
      sunsetGrad.addColorStop(0.38, 'rgba(234, 88, 12, 0.22)');
      sunsetGrad.addColorStop(0.58, 'rgba(251, 146, 60, 0.14)');
      sunsetGrad.addColorStop(1, 'rgba(30, 27, 75, 0.22)');
      ctx.fillStyle = sunsetGrad;
      ctx.fillRect(0, 0, W, H);
    } else if (isDawn) {
      // Розово-золотой рассвет
      const dawnGrad = ctx.createLinearGradient(0, 0, 0, H);
      dawnGrad.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
      dawnGrad.addColorStop(0.4, 'rgba(251, 191, 36, 0.14)');
      dawnGrad.addColorStop(1, 'rgba(15, 23, 42, 0.12)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // Дрейфующие полосы утреннего / погодного тумана над водой
    if (fogAmt > 0.04 && !isWinter) {
      ctx.save();
      for (let fm = 0; fm < 4; fm++) {
        const fx = ((elapsed * (7 + fm * 3) + fm * 110) % (W + 180)) - 90;
        const fy = hY + 6 + fm * 24;
        const fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, 110 + fm * 18);
        fg.addColorStop(0, `rgba(226, 238, 248, ${(fogAmt * 0.24).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(226, 238, 248, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 115 + fm * 18, 26 + fm * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (season.id === 'autumn') {
      ctx.fillStyle = 'rgba(180, 83, 9, 0.12)';
      ctx.fillRect(0, 0, W, H);
    }

    if (isWinter) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      drawWinterIce(ctx, game, hY, isNight);
      ctx.restore();
      if (game.iceHole) {
        const hx = game.iceHole.x * W;
        const hy = game.iceHole.y * H;
        ctx.fillStyle = '#071426';
        ctx.beginPath();
        ctx.ellipse(hx, hy + 1, 22, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Живая вода: мягкая солнечная/лунная дорожка и перспективные блики
      if ((game.rainIntensity || 0) < 0.65) {
        ctx.save();
        const isWarm = (game.timeCycle >= 0.14 && game.timeCycle <= 0.28) || (game.timeCycle >= 0.65 && game.timeCycle <= 0.79);
        const glintColor = isNight ? '186, 230, 253' : (isWarm ? '254, 215, 130' : '255, 255, 240');
        const pathX = W * (isNight ? 0.54 : (isWarm ? 0.44 : 0.50));
        const waterTop = hY + 4;
        const waterSpan = Math.max(40, H * 0.90 - waterTop);
        const rainFade = Math.max(0.25, 1 - (game.rainIntensity || 0) * 1.1);
        for (let gi = 0; gi < 22; gi++) {
          const frac = (gi + 0.5) / 22;
          const persp = frac * frac;
          const gy = waterTop + persp * waterSpan;
          const spread = (16 + persp * 95) * (1 + Math.sin(elapsed * 0.7 + gi) * 0.08);
          const gx = pathX + Math.sin(elapsed * (1.1 + (gi % 4) * 0.28) + gi * 2.1) * spread;
          const gw = 5 + persp * 26 + Math.sin(elapsed * 3.1 + gi * 1.7) * (2 + persp * 6);
          const gh = 0.8 + persp * 1.8;
          const shimmer = 0.5 + 0.5 * Math.sin(elapsed * (2.6 + (gi % 5) * 0.45) + gi * 1.9);
          const ga = (isNight ? 0.14 : (isWarm ? 0.19 : 0.13)) * shimmer * rainFade * (0.45 + 0.55 * frac);
          ctx.fillStyle = `rgba(${glintColor}, ${ga.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(gx, gy, Math.max(2, gw), gh, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Открытые секретные точки водоёма + призрачный маркер прошлого заброса + глубина под пальцем
      const discIds = save.discoveredSpots?.[loc.id] || [];
      if (discIds.length > 0) {
        const locSpots = SECRET_SPOTS_BY_LOC[loc.id] || [];
        ctx.save();
        for (const sp of locSpots) {
          if (!discIds.includes(sp.id)) continue;
          const sx = sp.x * W;
          const sy = sp.y * H;
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.36)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 22, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '700 8.5px -apple-system, sans-serif';
          ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
          ctx.textAlign = 'center';
          ctx.fillText(`✦ ${sp.name}`, sx, sy - 11);
        }
        ctx.restore();
      }

      if (game.state === 'idle' && game.lastCastSpot && game.lastCastSpot.locId === loc.id) {
        const lx = game.lastCastSpot.x * W;
        const ly = game.lastCastSpot.y * H;
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 11, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lx - 4, ly);
        ctx.lineTo(lx + 4, ly);
        ctx.moveTo(lx, ly - 2.5);
        ctx.lineTo(lx, ly + 2.5);
        ctx.stroke();
        ctx.restore();
      }

      if (game.aimProbe && (save.hasSonar || save.hasBoat) && game.state === 'idle') {
        const ap = game.aimProbe;
        ctx.save();
        ctx.fillStyle = 'rgba(8, 22, 36, 0.82)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1;
        const lbl = `📏 ${(ap.depthCm / 100).toFixed(1)} м · ${ap.zone}`;
        ctx.font = '700 10px -apple-system, sans-serif';
        const tw = ctx.measureText(lbl).width + 14;
        const bx0 = Math.max(8, Math.min(W - tw - 8, ap.x - tw / 2));
        const by0 = Math.max(60, ap.y - 34);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx0, by0, tw, 19, 8);
        else ctx.rect(bx0, by0, tw, 19);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, bx0 + tw / 2, by0 + 13);
        ctx.restore();
      }

      // Живые элементы поверх фотореалистичной воды
      for (const cs of game.chumSpots) {
        const alpha = Math.max(0.12, cs.timer / Math.max(1, cs.maxTimer));
        const cx = cs.x * W;
        const cy = cs.y * H;
        const [cr, cg, cb] = cs.color || [163, 230, 53];
        const rx = 36 * (0.55 + 0.45 * alpha);
        const ry = 15 * (0.55 + 0.45 * alpha);
        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.42).toFixed(2)})`);
        grad.addColorStop(0.65, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.18).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Пузырьки прикормки на поверхности
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(2)})`;
        for (let b = 0; b < 4; b++) {
          const bp = (elapsed * 0.9 + b * 0.27) % 1;
          const bx = cx + Math.cos(b * 1.9 + elapsed * 0.6) * rx * 0.55;
          const by = cy + Math.sin(b * 2.3) * ry * 0.45 - bp * 4;
          ctx.beginPath();
          ctx.arc(bx, by, 1.3 + (1 - bp) * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Летящие шары прикормки по параболической дуге
      if (Array.isArray(game.chumBalls) && game.chumBalls.length) {
        for (const b of game.chumBalls) {
          const t = Math.max(0, Math.min(1, b.t));
          const bx = b.startX + (b.targetX - b.startX) * t;
          const by = b.startY + (b.targetY - b.startY) * t - Math.sin(t * Math.PI) * 115;
          const [cr, cg, cb] = b.color || [163, 230, 53];
          const rad = 7.5 - t * 2.5;
          ctx.save();
          ctx.fillStyle = `rgb(${Math.round(cr * 0.72)}, ${Math.round(cg * 0.68)}, ${Math.round(cb * 0.45)})`;
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (game.bossEvent && game.bossEvent.locId === loc.id) {
        const bx = game.bossEvent.x * W;
        const by = game.bossEvent.y * H;
        const bp1 = (elapsed * 1.15) % 1;
        const bp2 = (elapsed * 1.15 + 0.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${(0.88 * (1 - bp1)).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(bx, by, 14 + bp1 * 42, 6 + bp1 * 17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.78 * (1 - bp2)).toFixed(2)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bx, by, 12 + bp2 * 34, 5 + bp2 * 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
        ctx.beginPath();
        ctx.roundRect(bx - 52, by - 30, 104, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🐉 ${game.bossEvent.boss.bossName}`, bx, by - 19);
        ctx.restore();
      }

      if (game.chaseSwirl) {
        const cx = game.chaseSwirl.x * W;
        const cy = game.chaseSwirl.y * H;
        const p1 = (elapsed * 1.35) % 1;
        const p2 = (elapsed * 1.35 + 0.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.82 * (1 - p1)).toFixed(2)})`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 10 + p1 * 32, 4.5 + p1 * 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(224, 242, 254, ${(0.72 * (1 - p2)).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8 + p2 * 26, 3.5 + p2 * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const scx = game.school.x * W;
      const scy = game.school.y * H;
      const moveBlend = Math.max(0, Math.min(1, game.school.moving || 0));
      const swimAngle = Math.atan2(game.school.vy || 0, game.school.vx || 1);
      // Живая стайка рыб: подводные силуэты + заметные круги и серебристые блики на воде
      ctx.save();
      for (let sf = 0; sf < 4; sf++) {
        const ang = elapsed * (0.95 + sf * 0.14) + sf * 1.57;
        // При переплывании стайка выстраивается в живой косяк по ходу движения
        const orbitX = Math.cos(ang) * (16 + (sf % 2) * 8);
        const orbitY = Math.sin(ang) * (6 + (sf % 2) * 3);
        const slotAlong = (sf - 1.5) * 11 + Math.sin(elapsed * 3.1 + sf) * 2.5;
        const slotSide = ((sf % 2) * 2 - 1) * 7.5 + Math.cos(elapsed * 2.4 + sf) * 2.0;
        const formX = Math.cos(swimAngle) * slotAlong - Math.sin(swimAngle) * slotSide;
        const formY = (Math.sin(swimAngle) * slotAlong + Math.cos(swimAngle) * slotSide) * 0.55;
        const fx = scx + orbitX * (1 - moveBlend) + formX * moveBlend;
        const fy = scy + orbitY * (1 - moveBlend) + formY * moveBlend;
        const circleHeading = Math.atan2(Math.cos(ang) * 0.4, -Math.sin(ang));
        const swimHeading = swimAngle + Math.sin(elapsed * 5.2 + sf * 1.4) * 0.12;
        const dAng = Math.atan2(Math.sin(swimHeading - circleHeading), Math.cos(swimHeading - circleHeading));
        const heading = circleHeading + dAng * moveBlend;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(heading);
        ctx.fillStyle = isNight ? 'rgba(203, 213, 225, 0.24)' : 'rgba(6, 24, 36, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-12, -2.6);
        ctx.lineTo(-12, 2.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
      ctx.lineWidth = 1.35;
      for (let sf = 0; sf < 3; sf++) {
        const phase = (elapsed * 0.65 + sf * 0.33) % 1;
        const ox = Math.cos(sf * 2.2) * 16;
        const oy = Math.sin(sf * 2.2) * 6;
        ctx.globalAlpha = (1 - phase) * 0.78;
        ctx.beginPath();
        ctx.ellipse(scx + ox, scy + oy, 6 + phase * 24, 2.6 + phase * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // Эхолот: подсветка трофейной точки и глубины на воде
      if (save.hasSonar && game.hotspot) {
        const hx = game.hotspot.x * W;
        const hy = game.hotspot.y * H;
        const pulse = (elapsed * 0.8) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 * (1 - pulse)).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 12 + pulse * 34, 5 + pulse * 14, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 26, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(8, 14, 24, 0.72)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1;
        const lbl = `${game.hotspot.depth.toFixed(1)} м • Трофей`;
        ctx.font = '700 9px -apple-system, sans-serif';
        const tw = ctx.measureText(lbl).width + 12;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(hx - tw / 2, hy - 25, tw, 15, 7);
        else ctx.rect(hx - tw / 2, hy - 25, tw, 15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, hx, hy - 14.5);
        ctx.restore();
      }

      // Активный сканер эхолота (лодка / эхолот): волна сонара + подсветка ям и крупняка
      if ((game.sonarScanTimer || 0) > 0 && Array.isArray(game.sonarSpots) && game.sonarSpots.length) {
        ctx.save();
        if ((game.sonarWave || 0) < 2.2) {
          const wp = (game.sonarWave || 0) / 2.2;
          const wy = H * 0.92 - wp * H * 0.52;
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 * (1 - wp)).toFixed(2)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(W * 0.5, wy, W * (0.28 + wp * 0.36), 14 + wp * 26, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        const fade = Math.min(1, (game.sonarScanTimer || 0) / 3);
        for (const sp of game.sonarSpots) {
          const sx = sp.x * W;
          const sy = sp.y * H;
          const p = (elapsed * 1.1 + sp.phase) % 1;
          ctx.strokeStyle = `rgba(250, 204, 21, ${(0.65 * (1 - p) * fade).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 14 + p * 32, 6 + p * 13, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = `rgba(14, 165, 233, ${(0.18 * fade).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 32, 13, 0, 0, Math.PI * 2);
          ctx.fill();

          const lbl = `🐟 ${sp.label} · ${sp.depthM.toFixed(1)} м`;
          ctx.font = '700 9px -apple-system, sans-serif';
          const tw = ctx.measureText(lbl).width + 12;
          ctx.fillStyle = `rgba(8, 20, 32, ${(0.78 * fade).toFixed(2)})`;
          ctx.strokeStyle = `rgba(250, 204, 21, ${(0.58 * fade).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sx - tw / 2, sy - 24, tw, 15, 7);
          else ctx.rect(sx - tw / 2, sy - 24, tw, 15);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = `rgba(253, 224, 71, ${fade.toFixed(2)})`;
          ctx.textAlign = 'center';
          ctx.fillText(lbl, sx, sy - 13.5);
        }
        ctx.restore();
      }
    }

    drawGuest(ctx, game);
    drawJumpFish(ctx, game);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, hY);
    if (isNight) {
      sky.addColorStop(0, '#020617');
      sky.addColorStop(1, '#1e293b');
    } else if (isDawnOrDusk) {
      sky.addColorStop(0, '#1e3a8a');
      sky.addColorStop(0.55, '#c2410c');
      sky.addColorStop(1, '#fbbf24');
    } else {
      sky.addColorStop(0, '#0c4a6e');
      sky.addColorStop(1, '#38bdf8');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hY + 2);

    if (isNight) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
      for (let s = 0; s < 28; s++) {
        ctx.fillRect((s * 97) % W, (s * 53) % (hY * 0.72), 1.8, 1.8);
      }
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(W * 0.22, hY * 0.28, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isDawnOrDusk ? 'rgba(253, 224, 71, 0.9)' : 'rgba(254, 249, 195, 0.92)';
      ctx.beginPath();
      ctx.arc(W * 0.56, hY * (isDawnOrDusk ? 0.75 : 0.42), 20, 0, Math.PI * 2);
      ctx.fill();
    }

    drawLocationBackdrop(ctx, game, loc.id, season, hY, isNight);

    if (isDawnOrDusk) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.18)';
      ctx.fillRect(0, hY - 18, W, 36);
    }

    if (isWinter) {
      drawWinterIce(ctx, game, hY, isNight);
    } else {
      const water = ctx.createLinearGradient(0, hY, 0, H);
      if (isNight) {
        water.addColorStop(0, loc.id === 'lake' || loc.id === 'nightpond' ? '#070f24' : '#0f172a');
        water.addColorStop(1, '#020617');
      } else if (loc.id === 'river') {
        water.addColorStop(0, '#0f766e');
        water.addColorStop(1, '#064e3b');
      } else if (loc.id === 'mountain') {
        water.addColorStop(0, '#0284c7');
        water.addColorStop(1, '#0c4a6e');
      } else if (loc.id === 'baikal') {
        water.addColorStop(0, '#0369a1');
        water.addColorStop(1, '#082f49');
      } else if (loc.id === 'amazon') {
        water.addColorStop(0, '#115e59');
        water.addColorStop(1, '#1c1917');
      } else if (loc.id === 'lake') {
        water.addColorStop(0, '#1e3a8a');
        water.addColorStop(1, '#091128');
      } else {
        water.addColorStop(0, season.waterTop);
        water.addColorStop(1, season.waterBot);
      }
      ctx.fillStyle = water;
      ctx.fillRect(0, hY, W, H - hY);

      if (loc.id === 'river' || loc.id === 'mountain') {
        const speedBase = loc.id === 'mountain' ? 88 : 58;
        ctx.strokeStyle = loc.id === 'mountain' ? 'rgba(224, 242, 254, 0.36)' : 'rgba(224, 242, 254, 0.24)';
        ctx.lineWidth = loc.id === 'mountain' ? 2 : 1.6;
        for (let fi = 0; fi < 14; fi++) {
          const fx = ((elapsed * (speedBase + (fi % 3) * 18) + fi * 92) % (W + 120)) - 60;
          const fy = hY + 20 + (fi * 31) % Math.max(40, H - hY - 80);
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + 38 + (fi % 3) * 14, fy + Math.sin(elapsed * 2 + fi) * 2);
          ctx.stroke();
        }
      } else if (loc.id === 'lake' || loc.id === 'nightpond') {
        ctx.fillStyle = loc.id === 'nightpond' ? 'rgba(253, 224, 71, 0.09)' : (isNight ? 'rgba(147, 197, 253, 0.08)' : 'rgba(191, 219, 254, 0.14)');
        for (let lyw = hY + 18; lyw < H - 40; lyw += 22) {
          const lw = 48 + (lyw - hY) * 0.22;
          ctx.fillRect(W * 0.5 - lw / 2 + Math.sin(elapsed * 1.1 + lyw * 0.03) * 10, lyw, lw, 3);
        }
      } else {
        ctx.fillStyle = isNight ? 'rgba(226, 232, 240, 0.08)' : 'rgba(254, 240, 138, 0.12)';
        for (let wy = hY + 12; wy < H - 40; wy += 16) {
          const ww = 28 + (wy - hY) * 0.14;
          ctx.fillRect(W * 0.52 - ww / 2 + Math.sin(elapsed * (2 + windStrength) + wy * 0.05) * (5 + windStrength * 8), wy, ww, 4);
        }
      }

      for (const cs of game.chumSpots) {
        const alpha = Math.max(0.08, cs.timer / cs.maxTimer);
        const cx = cs.x * W;
        const cy = cs.y * H;
        ctx.fillStyle = `rgba(34, 197, 94, ${(alpha * 0.28).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 34 * (0.5 + 0.5 * alpha), 15 * (0.5 + 0.5 * alpha), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(134, 239, 172, ${(alpha * 0.5).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (game.bossEvent && game.bossEvent.locId === loc.id) {
        const bx = game.bossEvent.x * W;
        const by = game.bossEvent.y * H;
        const bp1 = (elapsed * 1.15) % 1;
        const bp2 = (elapsed * 1.15 + 0.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${(0.88 * (1 - bp1)).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(bx, by, 14 + bp1 * 42, 6 + bp1 * 17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.78 * (1 - bp2)).toFixed(2)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bx, by, 12 + bp2 * 34, 5 + bp2 * 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
        ctx.beginPath();
        ctx.roundRect(bx - 52, by - 30, 104, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🐉 ${game.bossEvent.boss.bossName}`, bx, by - 19);
        ctx.restore();
      }

      if (game.chaseSwirl) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          game.chaseSwirl.x * W,
          game.chaseSwirl.y * H,
          18 + Math.sin(elapsed * 8) * 5,
          8 + Math.sin(elapsed * 8) * 2,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      if (loc.id === 'bay' || loc.id === 'nightpond') {
        for (const li of game.lilies) {
          const lx2 = li.x * W;
          const ly2 = li.y * H;
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(lx2, ly2, li.r, 0.25, Math.PI * 1.9);
          ctx.lineTo(lx2, ly2);
          ctx.closePath();
          ctx.fill();
          if (li.flower) {
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(lx2 - 2, ly2 - 2, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(lx2 - 2, ly2 - 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const scx = game.school.x * W;
      const scy = game.school.y * H;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(scx, scy, 38, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      for (let sf = 0; sf < 5; sf++) {
        const ang = elapsed * 1.6 + sf * 1.25;
        ctx.beginPath();
        ctx.arc(scx + Math.cos(ang) * 18, scy + Math.sin(ang) * 7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (loc.id === 'river' || loc.id === 'mountain') {
      const boulders = [
        [0.14, hY + 18, 22],
        [0.27, hY + 8, 16],
        [0.76, hY + 24, 24],
        [0.89, hY + 12, 18],
      ];
      for (const [rx, by, br] of boulders) {
        const bx = rx * W;
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(bx, by, br, br * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bx + 2, by + br * 0.28, br * 0.9, br * 0.24, 0, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      drawReedCluster(ctx, game, W * 0.05, hY + 12, 5, 36, false);
      drawReedCluster(ctx, game, W * 0.94, hY + 14, 5, 36, true);
    } else if (loc.id === 'lake') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(W * 0.08, hY + 6, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W * 0.92, hY + 6, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawReedCluster(ctx, game, W * 0.06, hY + 10, 4, 32, false);
    } else {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(W * 0.33, hY + 2, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W * 0.65, hY + 2, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawReedCluster(ctx, game, W * 0.08, hY + 10, 9, 48, false);
      drawReedCluster(ctx, game, W * 0.2, hY + 8, 7, 42, false);
      drawReedCluster(ctx, game, W * 0.9, hY + 12, 9, 46, true);
    }

    if (save.hasPier) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(W * 0.28, H * 0.85, W * 0.44, H * 0.07);
      ctx.fillStyle = '#92400e';
      for (let py = 0; py < 4; py++) {
        ctx.fillRect(W * 0.28, H * 0.855 + py * 10, W * 0.44, 6);
      }
    }

    if (save.hasBoat && !isWinter) {
      const btx = W * 0.26;
      const bty = hY + 52 + Math.sin(elapsed * 1.5) * 3;
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(btx - 24, bty);
      ctx.lineTo(btx + 24, bty);
      ctx.lineTo(btx + 16, bty + 11);
      ctx.lineTo(btx - 16, bty + 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    drawGuest(ctx, game);
    drawJumpFish(ctx, game);
    drawNpc(ctx, game, hY);
  }

  for (const rp of game.ripples) {
    ctx.strokeStyle = `rgba(224, 242, 254, ${rp.a.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const rod = getRodBaseAndTip(game);
  const tackle = TACKLES[save.tackleIndex] || TACKLES[0];
  if (game.state === 'casting' || game.state === 'waiting' || game.state === 'bite' || game.state === 'fighting') {
    const dip = game.state === 'waiting' || game.state === 'bite' ? (game.bobberDip || 0) : 0;
    const driftX = game.state === 'waiting' || game.state === 'bite' ? (game.bobberDriftX || 0) : 0;
    const bx = game.bobberX + driftX;
    const by = game.bobberY + dip;

    // Живая леска: колышется ветром на паузе и натягивается в звенящую струну (меняет цвет от натяжения!)
    const slack = game.lineSlack ?? (game.state === 'fighting' ? 0 : 14);
    const windSway = slack > 2 ? Math.sin(elapsed * 2.7) * (3 + (game.windStrength || 0.2) * 6) : 0;
    const isFighting = game.state === 'fighting';
    const tens = isFighting ? (game.tension || 0) : 0;
    const vib = isFighting && tens > 65 ? Math.sin(elapsed * 58) * ((tens - 65) / 35) * 2.2 : 0;
    const midX = (rod.tipX + bx) * 0.5 + windSway + vib;
    const midY = (rod.tipY + by) * 0.5 + slack;
    const taut = slack < 1.5;

    let lineColor = taut
      ? (isNight ? 'rgba(224, 242, 254, 0.82)' : 'rgba(255, 255, 255, 0.82)')
      : (isNight ? 'rgba(186, 230, 253, 0.52)' : 'rgba(241, 245, 249, 0.62)');
    if (isFighting && tens >= 80) {
      lineColor = 'rgba(248, 113, 113, 0.95)';
    } else if (isFighting && tens >= 58) {
      lineColor = 'rgba(253, 224, 71, 0.90)';
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isFighting && tens >= 75 ? 1.55 : (taut ? 1.25 : 1.05);
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();

    // Брызги-капли с натянутой лески при подсечке и сильном натяжении
    if (taut && ((game.hooksetJerkTimer || 0) > 0 || (game.state === 'fighting' && game.tension > 52))) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      for (let di = 0; di < 4; di++) {
        const u = ((elapsed * 2.4 + di * 0.25) % 0.85) + 0.08;
        const dx = rod.tipX + (bx - rod.tipX) * u + Math.sin(elapsed * 18 + di) * 2.5;
        const dy = rod.tipY + (by - rod.tipY) * u + ((elapsed * 28 + di * 7) % 10);
        ctx.beginPath();
        ctx.arc(dx, dy, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isNight) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
      ctx.beginPath();
      ctx.arc(bx, by - 4, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    if (game.state === 'fighting' && game.currentFish) {
      // Реалистичное проявление рыбы в воде у берега, «Свечка» хищника и полоска выносливости
      const thrash = Math.sin(elapsed * 14);
      const fishAngle = thrash * 0.22;
      const bodyLen = Math.min(36, 16 + game.currentFish.weight * 2.4);
      const distFrac = game.maxDist > 0 ? game.fishDist / game.maxDist : 1;
      const nearSurface = game.fishDist <= 5.5 || distFrac <= 0.36;
      const leapDur = game.fishLeapDur || 0.85;
      const isLeaping = (game.fishLeapTimer || 0) > 0 || (game.bossCandleTimer || 0) > 0;

      if (isLeaping) {
        const lt = (game.fishLeapTimer || 0) > 0
          ? 1 - (game.fishLeapTimer / Math.max(0.1, leapDur))
          : 1 - ((game.bossCandleTimer || 0) / 1.35);
        const arc = Math.sin(Math.max(0, Math.min(1, lt)) * Math.PI);
        const jumpY = by - arc * 44;
        ctx.save();
        ctx.translate(bx, jumpY);
        ctx.rotate((lt < 0.5 ? -0.45 : 0.45) + thrash * 0.12);
        drawRealisticFish(
          ctx,
          game.currentFish.id,
          0,
          0,
          Math.min(0.74, 0.40 + game.currentFish.weight * 0.045),
          thrash < 0,
          thrash * 1.8,
          game.currentFish.morph || 'normal',
          false
        );
        ctx.restore();
      } else if (nearSurface) {
        // Реальный спрайт рыбы плавно проявляется сквозь воду и бьёт хвостом
        const visAlpha = Math.max(0.45, Math.min(0.96, 1.08 - (game.fishDist / 6.2) * 0.58));
        ctx.save();
        ctx.globalAlpha = visAlpha;
        drawRealisticFish(
          ctx,
          game.currentFish.id,
          bx,
          by + 4,
          Math.min(0.72, 0.38 + game.currentFish.weight * 0.045),
          thrash < 0,
          thrash * 1.4,
          game.currentFish.morph || 'normal',
          false
        );
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(bx, by + 10);
        ctx.rotate(fishAngle);
        // Тёмный силуэт под толщей воды
        ctx.fillStyle = 'rgba(4, 18, 28, 0.54)';
        ctx.beginPath();
        ctx.ellipse(0, 0, bodyLen, bodyLen * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        // Всплеск хвостового плавника
        ctx.beginPath();
        ctx.moveTo(-bodyLen * 0.85, 0);
        ctx.lineTo(-bodyLen * 1.28, -bodyLen * 0.26);
        ctx.lineTo(-bodyLen * 1.28, bodyLen * 0.26);
        ctx.closePath();
        ctx.fill();
        // Серебристый блик бока при развороте
        if (Math.abs(thrash) > 0.62) {
          ctx.fillStyle = 'rgba(226, 244, 255, 0.42)';
          ctx.beginPath();
          ctx.ellipse(bodyLen * 0.1, -1, bodyLen * 0.45, bodyLen * 0.11, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Полоска выносливости у крупной рыбы (от 4 кг или босса)
      if ((game.currentFish.weight >= 4.0 || game.currentFish.isBoss) && typeof game.fishStamina === 'number') {
        const stamFrac = Math.max(0, Math.min(1, game.fishStamina / 100));
        const bw = 46;
        const bh = 5;
        const sx = bx - bw / 2;
        const sy = by - (isLeaping ? 56 : 24);
        ctx.save();
        ctx.fillStyle = 'rgba(8, 15, 28, 0.72)';
        ctx.fillRect(sx - 1, sy - 1, bw + 2, bh + 2);
        ctx.fillStyle = stamFrac > 0.45 ? '#38bdf8' : (stamFrac > 0.18 ? '#fbbf24' : '#34d399');
        ctx.fillRect(sx, sy, bw * stamFrac, bh);
        ctx.restore();
      }

      // Белая пена и бурун на поверхности воды (сильнее у самого берега или при свечке)
      const foamBoost = isLeaping ? 1.75 : (nearSurface ? 1.45 : 1.0);
      ctx.strokeStyle = `rgba(241, 248, 255, ${nearSurface ? '0.78' : '0.58'})`;
      ctx.lineWidth = nearSurface ? 2.2 : 1.8;
      ctx.beginPath();
      ctx.ellipse(bx, by + 4, (14 + Math.abs(thrash) * 8) * foamBoost, (5 + Math.abs(thrash) * 3) * foamBoost, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.56)';
      for (let fm = 0; fm < (nearSurface ? 7 : 4); fm++) {
        const fa = elapsed * 9 + fm * 1.1;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(fa) * 13 * foamBoost, by + 3 + Math.sin(fa) * 5 * foamBoost, nearSurface ? 2.3 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!isWinter && tackle.id === 'spinning' && game.state !== 'fighting') {
      if (game.state === 'bite') {
        // Удар хищника по блесне/воблеру — бурун и брызги вместо поплавка
        const strike = Math.abs(Math.sin(elapsed * 22));
        ctx.strokeStyle = 'rgba(241, 248, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bx, by, 10 + strike * 9, 4 + strike * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
        ctx.beginPath();
        ctx.ellipse(bx, by, 5, 2.2, Math.sin(elapsed * 24) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Реальная блесна/воблер на воде с пенистыми «усами» (сильнее для поппера и твичинга!)
        const lureImg = getCachedImage(`./baits/${save.selectedBait || 'spinner'}.png`);
        if (game.isRetrieving) {
          const isPopper = save.selectedBait === 'popper' || save.selectedBait === 'wobbler';
          const wakeLen = isPopper || save.spinTempo === 'jerk' ? 22 : 12;
          const wakeSpread = isPopper ? 9 : 4.5;
          ctx.strokeStyle = isPopper ? 'rgba(241, 248, 255, 0.72)' : 'rgba(224, 242, 254, 0.48)';
          ctx.lineWidth = isPopper ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(bx - wakeLen, by - wakeSpread);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx - wakeLen, by + wakeSpread);
          ctx.stroke();
          if (isPopper) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(bx - 5, by, 7 + Math.abs(Math.sin(elapsed * 14)) * 5, 3, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        if (lureImg && lureImg.naturalWidth > 0) {
          const sc = Math.min(16 / lureImg.naturalWidth, 14 / lureImg.naturalHeight);
          const lw = lureImg.naturalWidth * sc;
          const lh = lureImg.naturalHeight * sc;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(Math.sin(elapsed * 14) * 0.2);
          ctx.drawImage(lureImg, -lw / 2, -lh / 2, lw, lh);
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
          ctx.beginPath();
          ctx.ellipse(bx, by, 6, 2.2, Math.sin(elapsed * 14) * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (!isWinter && tackle.id === 'feeder' && game.state !== 'fighting') {
      if (game.state === 'casting') {
        // Полёт реальной фидерной кормушки при забросе донки
        const fImg = getCachedImage('./tackle/feeder.png');
        if (fImg && fImg.naturalWidth > 0) {
          const fh = 16;
          const fw = fh * (fImg.naturalWidth / fImg.naturalHeight);
          ctx.drawImage(fImg, bx - fw / 2, by - fh / 2, fw, fh);
        } else {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.ellipse(bx, by, 4.5, 3, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Донка на дне: без поплавка — только точка входа лески в воду и круги при поклёвке
        const pulse = game.state === 'bite' ? Math.abs(Math.sin(elapsed * 20)) : 0;
        ctx.strokeStyle = game.state === 'bite'
          ? 'rgba(253, 224, 71, 0.8)'
          : 'rgba(226, 240, 250, 0.38)';
        ctx.lineWidth = game.state === 'bite' ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.ellipse(bx, by, 5 + pulse * 9, 2.2 + pulse * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (game.state !== 'fighting') {
      // Подводная тень подходящей рыбы перед и во время поклёвки (размер зависит от реального веса рыбы!)
      const fishApproaching =
        (game.state === 'waiting' && ((game.waitTimer > 0 && game.waitTimer < 2.2) || game.nibbleTimer > 0)) ||
        game.state === 'bite';
      if (fishApproaching) {
        const refFish = game.pendingBiteFish || game.approachingFish;
        const wKg = refFish && !refFish.isSpecial ? Math.max(0.2, refFish.weight || 0.6) : 0.7;
        const shadowScale = Math.max(0.68, Math.min(2.15, 0.72 + Math.pow(wKg, 0.36) * 0.45));
        const approachPhase = game.state === 'bite' || game.nibbleTimer > 0 ? 1 : Math.max(0.15, 1 - (game.waitTimer || 0) / 2.2);
        const sx = bx + Math.cos(elapsed * 2.4) * (18 * (1.15 - approachPhase * 0.7));
        const sy = by + 18 + Math.sin(elapsed * 2.1) * 5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.sin(elapsed * 3.5) * 0.25);
        ctx.scale(shadowScale, shadowScale);
        ctx.fillStyle = `rgba(6, 22, 34, ${(0.22 + approachPhase * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-15, -3.8);
        ctx.lineTo(-15, 3.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const physAngle = Number.isFinite(game.bobberAngle) ? game.bobberAngle : 0;
      const isSubmerged =
        (game.bobberDip || 0) >= 13.5 ||
        (game.state === 'bite' && game.biteStyle === 'plunge' && (game.bobberDip || 0) > 10);
      const isLying = !isSubmerged && Math.abs(physAngle) > 0.72;

      // V-образный след («усы») на воде при уводе поплавка в сторону
      const driftSpeed = game.bobberDriftVel || 0;
      if (Math.abs(driftSpeed) > 5 || (game.state === 'bite' && game.biteStyle === 'pull')) {
        const dir = driftSpeed >= 0 ? 1 : -1;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(bx - dir * 16, by - 5);
        ctx.lineTo(bx, by + 1);
        ctx.lineTo(bx - dir * 16, by + 7);
        ctx.stroke();
      }

      // Концентрические круги на воде вокруг поплавка
      const ringCount = game.state === 'bite' ? 3 : 2;
      for (let ri = 0; ri < ringCount; ri++) {
        const rp = ((elapsed * (game.state === 'bite' ? 1.45 : 0.55) + ri / ringCount) % 1);
        const rr = 5 + rp * (game.state === 'bite' ? 24 : 15);
        const ra = (1 - rp) * (game.state === 'bite' ? 0.58 : 0.3);
        ctx.strokeStyle = `rgba(224, 242, 254, ${ra.toFixed(2)})`;
        ctx.lineWidth = game.state === 'bite' ? 1.5 : 1.05;
        ctx.beginPath();
        ctx.ellipse(bx, by + 1, rr, rr * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const floatSkin = getFloatModel(save.selectedFloat);
      const useCustomSkin = floatSkin && floatSkin.id !== 'float_classic';
      const bobberWaterImg = getCachedImage('./tackle/bobber.png');
      const drawStyledBobber = (ctx2, lying) => {
        ctx2.save();
        if (lying) {
          ctx2.rotate(physAngle);
        } else {
          ctx2.rotate(physAngle);
        }
        // Киль / тело / антенна
        ctx2.strokeStyle = floatSkin.bottom || '#1e293b';
        ctx2.lineWidth = 1.6;
        ctx2.beginPath();
        ctx2.moveTo(0, 6);
        ctx2.lineTo(0, 14);
        ctx2.stroke();

        // Тело поплавка
        const bodyRx = floatSkin.id === 'float_quill' ? 2.4 : 4.2;
        const bodyRy = floatSkin.id === 'float_quill' ? 11 : 7.5;
        ctx2.fillStyle = floatSkin.body;
        ctx2.beginPath();
        ctx2.ellipse(0, -1, bodyRx, bodyRy, 0, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx2.lineWidth = 0.9;
        ctx2.stroke();

        // Антенна
        ctx2.strokeStyle = floatSkin.tip;
        ctx2.lineWidth = 2.1;
        ctx2.lineCap = 'round';
        ctx2.beginPath();
        ctx2.moveTo(0, -bodyRy);
        ctx2.lineTo(0, -21);
        ctx2.stroke();

        // Свечение для Неона и Золотого поплавка
        if (floatSkin.glow) {
          ctx2.globalCompositeOperation = 'screen';
          const sg = ctx2.createRadialGradient(0, -18, 1, 0, -18, 12);
          sg.addColorStop(0, floatSkin.glow);
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx2.fillStyle = sg;
          ctx2.beginPath();
          ctx2.arc(0, -18, 12, 0, Math.PI * 2);
          ctx2.fill();
        }
        ctx2.restore();
      };

      if (isSubmerged) {
        // Поплавок полностью ушёл под воду — видна только точка входа лески и круги
        ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.beginPath();
        ctx.arc(bx, by + 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isLying) {
        // Плавная укладка / лежачий поплавок
        ctx.save();
        ctx.translate(bx, by + 1);
        if (useCustomSkin) {
          drawStyledBobber(ctx, true);
        } else {
          ctx.rotate(physAngle);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          ctx.beginPath();
          ctx.ellipse(3, 0, 3.4, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          if (bobberWaterImg && bobberWaterImg.naturalWidth > 0) {
            const bh = 36;
            const bw = bh * (bobberWaterImg.naturalWidth / bobberWaterImg.naturalHeight);
            ctx.drawImage(bobberWaterImg, -bw / 2, -bh / 2, bw, bh);
          }
        }
        ctx.restore();
      } else if (useCustomSkin) {
        ctx.save();
        ctx.translate(bx, by + 1);
        drawStyledBobber(ctx, false);
        ctx.restore();
      } else if (bobberWaterImg && bobberWaterImg.naturalWidth > 0) {
        // Стоячий фотореалистичный поплавок с плавным пружинным наклоном и отражением
        const bh = 42;
        const bw = bh * (bobberWaterImg.naturalWidth / bobberWaterImg.naturalHeight);
        const waterlineFrac = 0.52;
        const aboveH = bh * waterlineFrac;

        ctx.save();
        ctx.translate(bx, by + 1);
        ctx.scale(1, -0.55);
        ctx.globalAlpha = 0.34;
        ctx.rotate(-physAngle);
        ctx.drawImage(
          bobberWaterImg,
          0, 0, bobberWaterImg.naturalWidth, bobberWaterImg.naturalHeight * waterlineFrac,
          -bw / 2, -aboveH, bw, aboveH
        );
        ctx.restore();

        ctx.save();
        ctx.translate(bx, by + 1);
        ctx.rotate(physAngle);
        ctx.drawImage(
          bobberWaterImg,
          0, 0, bobberWaterImg.naturalWidth, bobberWaterImg.naturalHeight * waterlineFrac,
          -bw / 2, -aboveH, bw, aboveH
        );
        ctx.restore();

        // Ночной неоново-зелёный светлячок на антенке поплавка + отражение в воде
        if (isNight) {
          const tipX = bx + Math.sin(physAngle) * (aboveH - 2);
          const tipY = by + 1 - Math.cos(physAngle) * (aboveH - 2);
          const glowPulse = 0.85 + 0.15 * Math.sin(elapsed * 6);
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const gg = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, 16);
          gg.addColorStop(0, `rgba(134, 239, 172, ${(0.95 * glowPulse).toFixed(2)})`);
          gg.addColorStop(0.4, `rgba(74, 222, 128, ${(0.45 * glowPulse).toFixed(2)})`);
          gg.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 16, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#dcfce7';
          ctx.beginPath();
          ctx.arc(tipX, tipY, 2.4, 0, Math.PI * 2);
          ctx.fill();

          // Отражение светлячка на тёмной воде
          const rg = ctx.createRadialGradient(bx, by + 8, 1, bx, by + 10, 15);
          rg.addColorStop(0, `rgba(74, 222, 128, ${(0.42 * glowPulse).toFixed(2)})`);
          rg.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(bx, by + 10, 15, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  // Ночной луч налобного фонаря при подсечке и вываживании
  if (isNight && (game.state === 'fighting' || game.state === 'bite')) {
    const lx = game.bobberX;
    const ly = game.bobberY;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const cone = ctx.createLinearGradient(W * 0.5, H, lx, ly);
    cone.addColorStop(0, 'rgba(254, 249, 195, 0.02)');
    cone.addColorStop(0.65, 'rgba(254, 249, 195, 0.13)');
    cone.addColorStop(1, 'rgba(254, 249, 195, 0.22)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - 12, H);
    ctx.lineTo(W * 0.5 + 12, H);
    ctx.lineTo(lx + 46, ly - 10);
    ctx.lineTo(lx - 46, ly - 10);
    ctx.closePath();
    ctx.fill();

    const spot = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58);
    spot.addColorStop(0, 'rgba(254, 252, 232, 0.28)');
    spot.addColorStop(0.6, 'rgba(254, 243, 199, 0.10)');
    spot.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 58, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlayerRod(ctx, game, rod, isNight);

  // Фотореалистичная вторая донка на стойке (Род-под) справа на берегу с живым бубенчиком
  if (game.rodPod && !isWinter) {
    const rp = game.rodPod;
    const isBiting = rp.state === 'bite';
    const rockAngle = isBiting ? Math.sin(elapsed * 26) * 0.055 : Math.sin(elapsed * 1.8) * 0.006;
    const dw = Math.min(182, W * 0.46);
    const podImg = getCachedImage('./rods/rodpod.png');
    const bellImg = getCachedImage('./ui/icons/bell.png');
    const dh = podImg ? dw * (podImg.naturalHeight / Math.max(1, podImg.naturalWidth)) : dw * 0.81;

    // Якорь: правый нижний край берега
    const drawX = W - dw + 18;
    const drawY = H * 0.885 - dh;
    const pivotX = drawX + dw * 0.50;
    const pivotY = drawY + dh * 0.52;

    // Кончик удилища (top-left угол спрайта) с учётом покачивания
    const relTipX = drawX + dw * 0.006 - pivotX;
    const relTipY = drawY + dh * 0.014 - pivotY;
    const tipX = pivotX + relTipX * Math.cos(rockAngle) - relTipY * Math.sin(rockAngle);
    const tipY = pivotY + relTipX * Math.sin(rockAngle) + relTipY * Math.cos(rockAngle);
    const waterX = rp.x * W;
    const waterY = rp.y * H;

    // Сохраняем область нажатия для подсечки тапом прямо по донке / бубенчику
    game.rodPodBounds = {
      x: Math.min(tipX, drawX) - 18,
      y: Math.min(tipY, drawY) - 24,
      w: Math.max(drawX + dw, tipX + 40) - Math.min(tipX, drawX) + 32,
      h: Math.max(drawY + dh, tipY + 60) - Math.min(tipY, drawY) + 32,
    };

    ctx.save();
    // Тонкая леска от кончика донки к точке в воде
    ctx.strokeStyle = isNight ? 'rgba(186, 230, 253, 0.5)' : 'rgba(241, 245, 249, 0.6)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    const slackY = isBiting ? 0 : 12;
    ctx.quadraticCurveTo((tipX + waterX) * 0.5, (tipY + waterY) * 0.5 + slackY, waterX, waterY);
    ctx.stroke();

    // Рисуем фотореалистичный род-под с мягкой тенью
    if (podImg) {
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(rockAngle);
      ctx.shadowColor = 'rgba(2, 6, 23, 0.58)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(podImg, -dw * 0.50, -dh * 0.52, dw, dh);
      ctx.restore();
    }

    // Латунный бубенчик на кончике донки + золотые волны звука при поклёвке
    const bellSwing = isBiting ? Math.sin(elapsed * 32) * 0.48 : Math.sin(elapsed * 2.2) * 0.05;
    if (isBiting) {
      const pulse = (elapsed * 2.4) % 1;
      const glow = ctx.createRadialGradient(tipX, tipY + 6, 2, tipX, tipY + 6, 26);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tipX, tipY + 6, 26, 0, Math.PI * 2);
      ctx.fill();

      // Расходящиеся волны звона
      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.8 * (1 - pulse)).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tipX, tipY + 6, 8 + pulse * 18, 0, Math.PI * 2);
      ctx.stroke();

      // Подпись «ПОДСЕЧЬ!» над бубенчиком
      ctx.font = '800 10px -apple-system, sans-serif';
      const lbl = 'ПОДСЕЧЬ!';
      const lw = ctx.measureText(lbl).width + 12;
      const ly = tipY - 22;
      ctx.fillStyle = 'rgba(217, 119, 6, 0.94)';
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tipX - lw / 2, ly, lw, 16, 8);
      else ctx.rect(tipX - lw / 2, ly, lw, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1c1306';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, tipX, ly + 11.2);
    }

    ctx.save();
    ctx.translate(tipX, tipY + 1);
    ctx.rotate(bellSwing);
    if (bellImg) {
      ctx.drawImage(bellImg, -8.5, 0, 17, 17);
    } else {
      ctx.fillStyle = isBiting ? '#fde047' : '#d97706';
      ctx.beginPath();
      ctx.arc(0, 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  } else {
    game.rodPodBounds = null;
  }

  // 3-фазная анимация подхвата рыбы настоящим подсаком прямо в воде
  if (game.netScoop) {
    const ns = game.netScoop;
    const t = Math.min(1, ns.t / ns.duration);
    const startX = W + 75;
    const startY = H * 0.90;
    // Фаза 1 (0..0.44): подвод под рыбу; Фаза 2 (0.44..0.62): подхват с брызгами; Фаза 3 (0.62..1): подъём вверх
    const approach = Math.min(1, t / 0.46);
    const easeApp = 1 - Math.pow(1 - approach, 3);
    const scoopDip = t > 0.38 && t < 0.62 ? Math.sin(((t - 0.38) / 0.24) * Math.PI) * 14 : 0;
    const liftFrac = t > 0.56 ? (t - 0.56) / 0.44 : 0;
    const liftEase = liftFrac * liftFrac * (3 - 2 * liftFrac);
    const liftY = liftEase * 78;
    const nx = startX + (ns.x - startX) * easeApp;
    const ny = startY + (ns.y - startY) * easeApp + scoopDip - liftY;
    const netImg = getCachedImage('./ui/net-overlay.png');
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(-0.28 + easeApp * 0.12 + liftEase * 0.34);
    if (netImg) {
      const nw = 176;
      const nh = nw * (netImg.naturalHeight / Math.max(1, netImg.naturalWidth));
      ctx.drawImage(netImg, -nw * 0.48, -nh * 0.5, nw, nh);
    } else {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ns.fish) {
      drawRealisticFish(
        ctx,
        ns.fish.id,
        0,
        -2,
        Math.min(0.64, 0.38 + ns.fish.weight * 0.04),
        false,
        Math.sin(t * 28) * 1.45,
        ns.fish.morph || 'normal',
        false
      );
    }
    ctx.restore();
  }

  // Камыши переднего плана рисуются ТОЛЬКО если нет фотореалистичного фона
  if (!bgImg) {
    if (loc.id === 'bay' || loc.id === 'nightpond') {
      drawReedCluster(ctx, game, W * 0.05, H * 0.86, 6, 56, false);
      drawReedCluster(ctx, game, W * 0.94, H * 0.86, 7, 58, true);
    } else if (loc.id === 'river' || loc.id === 'mountain') {
      drawReedCluster(ctx, game, W * 0.04, H * 0.88, 3, 44, false);
      drawReedCluster(ctx, game, W * 0.95, H * 0.88, 3, 44, true);
    }
  }

  for (const p of game.particles) {
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x, p.y, 3, 3);
  }

  // Светлячки ночью/на закате и стрекозы днём
  if (!isWinter) {
    if (isNight || isSunset) {
      const ffAlpha = isNight ? 1 : 0.55;
      for (const ff of (game.fireflies || [])) {
        const fx = ff.x * W + Math.sin(elapsed * ff.sp + ff.p) * 26;
        const fy = ff.y * H + Math.cos(elapsed * ff.sp * 1.25 + ff.p) * 12;
        const pulse = (0.3 + 0.7 * Math.abs(Math.sin(elapsed * 2.4 + ff.p))) * ffAlpha;
        const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, ff.r * 4.5);
        g.addColorStop(0, `rgba(254, 240, 138, ${(pulse * 0.95).toFixed(2)})`);
        g.addColorStop(0.4, `rgba(250, 204, 21, ${(pulse * 0.45).toFixed(2)})`);
        g.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, ff.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (rainIntensity < 0.15 && ['bay', 'river', 'lake', 'karelia'].includes(loc.id)) {
      const dfImg = getCachedImage('./wildlife/dragonfly.png');
      if (dfImg) {
        const dw = 26;
        const dh = dw * (dfImg.naturalHeight / Math.max(1, dfImg.naturalWidth));
        for (const dr of game.dragonflies) {
          const dx = dr.x * W;
          const dy = dr.y * H + Math.sin(elapsed * 8 + dr.p) * 2.2;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.scale(dr.dir || 1, 1);
          ctx.rotate(Math.sin(elapsed * 18 + dr.p) * 0.05);
          ctx.drawImage(dfImg, -dw * 0.5, -dh * 0.5, dw, dh);
          ctx.restore();
        }
      }
    }
  }

  // Нежная полупрозрачная радуга после дождя (только над горизонтом)
  if (!isWinter && !isNight && (game.rainbowTimer || 0) > 0) {
    const rbMax = game.rainbowMax || 44;
    const rbElapsed = rbMax - game.rainbowTimer;
    const rbAlpha = Math.max(0, Math.min(1, rbElapsed / 4) * Math.min(1, game.rainbowTimer / 5));
    if (rbAlpha > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, hY + 8);
      ctx.clip();
      ctx.globalCompositeOperation = 'screen';
      const rcx = W * 0.5;
      const rcy = hY + W * 0.22;
      const rOuter = W * 0.56;
      const rInner = W * 0.44;
      const rbGrad = ctx.createRadialGradient(rcx, rcy, rInner, rcx, rcy, rOuter);
      const a = (v) => (v * rbAlpha).toFixed(3);
      rbGrad.addColorStop(0.0, 'rgba(139, 92, 246, 0)');
      rbGrad.addColorStop(0.14, `rgba(139, 92, 246, ${a(0.11)})`);
      rbGrad.addColorStop(0.28, `rgba(59, 130, 246, ${a(0.13)})`);
      rbGrad.addColorStop(0.44, `rgba(34, 197, 94, ${a(0.14)})`);
      rbGrad.addColorStop(0.60, `rgba(250, 204, 21, ${a(0.15)})`);
      rbGrad.addColorStop(0.76, `rgba(249, 115, 22, ${a(0.13)})`);
      rbGrad.addColorStop(0.90, `rgba(239, 68, 68, ${a(0.11)})`);
      rbGrad.addColorStop(1.0, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = rbGrad;
      ctx.beginPath();
      ctx.arc(rcx, rcy, rOuter, Math.PI, Math.PI * 2);
      ctx.arc(rcx, rcy, rInner, Math.PI * 2, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Далёкая гроза: мягкая подсветка неба и тонкий зигзаг молнии высоко над горизонтом
  if (!isWinter && ((game.lightningFlash || 0) > 0.01 || game.lightningBolt)) {
    ctx.save();
    const fl = game.lightningFlash || 0;
    if (fl > 0.01) {
      // Двойной мягкий импульс вспышки
      const pulse = fl * (0.65 + 0.35 * Math.abs(Math.sin(fl * Math.PI * 2.5)));
      const skyFlash = ctx.createLinearGradient(0, 0, 0, hY + 30);
      skyFlash.addColorStop(0, `rgba(219, 234, 254, ${(pulse * 0.22).toFixed(3)})`);
      skyFlash.addColorStop(0.75, `rgba(191, 219, 254, ${(pulse * 0.11).toFixed(3)})`);
      skyFlash.addColorStop(1, 'rgba(191, 219, 254, 0)');
      ctx.fillStyle = skyFlash;
      ctx.fillRect(0, 0, W, hY + 30);
    }
    if (game.lightningBolt && game.lightningBolt.alpha > 0.02) {
      const ba = game.lightningBolt.alpha;
      const segs = game.lightningBolt.segs;
      ctx.strokeStyle = `rgba(147, 197, 253, ${(ba * 0.55).toFixed(2)})`;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      segs.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * W, pt.y * H);
        else ctx.lineTo(pt.x * W, pt.y * H);
      });
      ctx.stroke();

      ctx.strokeStyle = `rgba(248, 250, 252, ${(ba * 0.92).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (rainIntensity > 0.02) {
    const count = Math.round(game.rainDrops.length * rainIntensity);
    ctx.save();
    for (let r = 0; r < count; r++) {
      const rd = game.rainDrops[r];
      const rx = rd.x * W;
      const ry = rd.y * H;
      if (isWinter) {
        const sa = (0.42 + rd.s * 0.35) * rainIntensity;
        ctx.fillStyle = `rgba(248, 250, 252, ${sa.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(rx, ry, 1.1 + rd.s * 1.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Тонкие полупрозрачные струйки дождя с плавным затуханием к концам
        const dx = -(2.5 + windStrength * 3.5) * (0.7 + rd.s * 0.5);
        const dy = (14 + rd.s * 14);
        const alpha = (0.12 + rd.s * 0.18) * rainIntensity;
        const grad = ctx.createLinearGradient(rx, ry, rx + dx, ry + dy);
        grad.addColorStop(0, 'rgba(219, 234, 254, 0)');
        grad.addColorStop(0.5, `rgba(219, 234, 254, ${alpha.toFixed(2)})`);
        grad.addColorStop(1, 'rgba(219, 234, 254, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.65 + rd.s * 0.45;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + dx, ry + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (season.id === 'autumn') {
    for (const lf of game.leaves) {
      ctx.save();
      ctx.translate(lf.x * W, lf.y * H);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.c;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Уголок деревянного причала в левом нижнем углу + Кот-талисман Рыжик на нём
  {
    const catCheering = (game.catCheerTimer || 0) > 0;
    const catHappy = catCheering || (save.catLuckUntil || 0) > Date.now();
    const catImg = getCachedImage(catHappy ? './wildlife/cat_happy.png' : './wildlife/cat_idle.png');
    if (catImg) {
      const pierW = Math.max(108, W * 0.28);
      const pierTopY = H - 56;
      const pierRightTopY = H - 36;

      ctx.save();
      // Тень и отражение причала на воде
      ctx.fillStyle = 'rgba(6, 14, 22, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, pierTopY + 6);
      ctx.lineTo(pierW + 10, pierRightTopY + 10);
      ctx.lineTo(pierW + 18, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Деревянная свая в воде у угла причала
      const postX = pierW - 8;
      const postGrad = ctx.createLinearGradient(postX - 6, 0, postX + 6, 0);
      postGrad.addColorStop(0, '#3a2414');
      postGrad.addColorStop(0.45, '#6b472a');
      postGrad.addColorStop(1, '#26170c');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postX - 5, pierRightTopY + 2, 10, H - pierRightTopY);

      // Лёгкая рябь воды вокруг сваи
      ctx.strokeStyle = 'rgba(226, 244, 255, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(postX, H - 10, 12 + Math.sin(elapsed * 2.2) * 2, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Торец настила (толщина досок)
      ctx.fillStyle = '#3b2413';
      ctx.beginPath();
      ctx.moveTo(0, pierTopY + 5);
      ctx.lineTo(pierW, pierRightTopY + 7);
      ctx.lineTo(pierW + 10, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Верхняя поверхность деревянного причала (4 доски в перспективе)
      const deckGrad = ctx.createLinearGradient(0, pierTopY, pierW, H);
      deckGrad.addColorStop(0, '#7c5534');
      deckGrad.addColorStop(0.55, '#614025');
      deckGrad.addColorStop(1, '#472d18');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.moveTo(0, pierTopY);
      ctx.lineTo(pierW, pierRightTopY);
      ctx.lineTo(pierW + 10, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Швы между досками и шляпки гвоздей
      ctx.strokeStyle = 'rgba(26, 15, 7, 0.65)';
      ctx.lineWidth = 1.4;
      for (let p = 1; p <= 3; p++) {
        const f = p / 4;
        const yL = pierTopY + (H - pierTopY) * f;
        const yR = pierRightTopY + (H - pierRightTopY) * f;
        const xR = pierW + 10 * f;
        ctx.beginPath();
        ctx.moveTo(0, yL);
        ctx.lineTo(xR, yR);
        ctx.stroke();

        // Тёплый верхний блик на кромке доски
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, yL + 1.5);
        ctx.lineTo(xR, yR + 1.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(26, 15, 7, 0.65)';
        ctx.lineWidth = 1.4;

        // Гвоздик у края доски
        ctx.fillStyle = 'rgba(28, 18, 10, 0.72)';
        ctx.beginPath();
        ctx.arc(xR - 9, yR - 5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Светлая кромка переднего края причала
      ctx.strokeStyle = 'rgba(234, 199, 146, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, pierTopY);
      ctx.lineTo(pierW, pierRightTopY);
      ctx.stroke();
      ctx.restore();

      // Сам Рыжик сидит уверенно на досках причала (живое дыхание, взгляд на поплавок и радостный прыжок!)
      const cw = 64;
      const ch = cw * (catImg.naturalHeight / Math.max(1, catImg.naturalWidth));
      const cx = pierW * 0.48;
      const cy = H - 22;
      const breath = 1 + Math.sin(elapsed * 2.1) * 0.024;
      const cheerHop = catCheering ? Math.abs(Math.sin(elapsed * 12)) * 11 : 0;
      const watchLean = (game.state === 'fighting' || game.state === 'bite')
        ? Math.max(-0.08, Math.min(0.11, ((game.bobberX || W * 0.5) - cx) / W * 0.16))
        : Math.sin(elapsed * 0.7) * 0.015;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 10, 4, 0.48)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, cw * (0.31 - cheerHop * 0.008), 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(cx, cy - cheerHop);
      ctx.rotate(watchLean);
      ctx.scale(1, breath);
      ctx.drawImage(catImg, -cw * 0.5, -ch, cw, ch);
      ctx.restore();

      if (catCheering) {
        const hp = 1 - ((game.catCheerTimer || 0) / 2.4);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - hp * 0.9);
        ctx.font = '15px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❤️', cx + Math.sin(elapsed * 7) * 6, cy - ch - 6 - hp * 24);
        ctx.restore();
      }
      game.shoreCatBounds = { x: cx - cw * 0.45, y: cy - ch, w: cw * 0.9, h: ch };
    }
  }

  // Подводная камера (Picture-in-Picture) при подходе рыбы, пробе и поклёвке
  {
    const camFish = game.state === 'bite'
      ? (game.pendingBiteFish || game.approachingFish)
      : (game.state === 'waiting' && ((game.waitTimer || 99) < 4.5 || (game.nibbleTimer || 0) > 0)
        ? game.approachingFish
        : null);
    const showCam = Boolean(camFish && !camFish.isSpecial && !isWinter);
    game._uwCamAlpha = (game._uwCamAlpha || 0) + ((showCam ? 1 : 0) - (game._uwCamAlpha || 0)) * 0.14;
    if (game._uwCamAlpha > 0.04 && (camFish || game._lastCamFish)) {
      if (camFish) game._lastCamFish = camFish;
      const cf = camFish || game._lastCamFish;
      const R = 50;
      const cx = W - R - 16;
      const cy = Math.max(150, hY + R + 16);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, game._uwCamAlpha));

      // Круглая линза с клиппингом
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // Подводная толща воды
      const uwGrad = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
      uwGrad.addColorStop(0, isNight ? '#0a2234' : '#134e5e');
      uwGrad.addColorStop(0.55, isNight ? '#061522' : '#0b3544');
      uwGrad.addColorStop(1, '#04121b');
      ctx.fillStyle = uwGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Лучи света сверху в толще воды
      if (!isNight) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.11)';
        for (let r = 0; r < 3; r++) {
          const rx = cx - 28 + r * 26 + Math.sin(elapsed * 0.9 + r) * 4;
          ctx.beginPath();
          ctx.moveTo(rx, cy - R);
          ctx.lineTo(rx + 12, cy - R);
          ctx.lineTo(rx - 8, cy + R);
          ctx.lineTo(rx - 22, cy + R);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Подводные пузырьки
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      for (let b = 0; b < 5; b++) {
        const bp = (elapsed * 0.35 + b * 0.21) % 1;
        const bx = cx - 32 + ((b * 23) % 64) + Math.sin(elapsed * 2 + b) * 3;
        const by = cy + R - bp * (R * 2);
        ctx.beginPath();
        ctx.arc(bx, by, 1.2 + (b % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Леска и наживка в центре камеры
      const hookX = cx - 8;
      const hookY = cy + 2 + Math.sin(elapsed * 2.6) * 2.5 + (game.state === 'bite' ? Math.sin(elapsed * 22) * 4 : 0);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(hookX, cy - R);
      ctx.lineTo(hookX, hookY - 4);
      ctx.stroke();

      const baitImg = getCachedImage(`./baits/${save.selectedBait || 'worm'}.png`);
      if (baitImg && baitImg.naturalWidth > 0) {
        const bs = 18;
        const sc = Math.min(bs / baitImg.naturalWidth, bs / baitImg.naturalHeight);
        const bw = baitImg.naturalWidth * sc;
        const bh = baitImg.naturalHeight * sc;
        ctx.drawImage(baitImg, hookX - bw * 0.5, hookY - bh * 0.5, bw, bh);
      }

      // Живая рыба подплывает ГОЛОВОЙ вперёд к наживке, пробует и хватает!
      let fishOffX = 48;
      let fishOffY = 4;
      if (game.state === 'bite') {
        fishOffX = 18 + Math.sin(elapsed * 24) * 3;
        fishOffY = Math.cos(elapsed * 18) * 3;
      } else if ((game.nibbleTimer || 0) > 0) {
        fishOffX = 26 + Math.sin(elapsed * 7.5) * 5;
        fishOffY = Math.sin(elapsed * 4.5) * 2.5;
      } else {
        const apprFrac = Math.max(0, Math.min(1, 1 - (game.waitTimer || 0) / 4.5));
        fishOffX = 64 - apprFrac * 34;
        fishOffY = 6 - apprFrac * 4 + Math.sin(elapsed * 3) * 2;
      }
      ctx.save();
      ctx.translate(hookX + fishOffX, hookY + fishOffY);
      drawRealisticFish(ctx, cf.id, 0, 0, 0.42, false, Math.sin(elapsed * (game.state === 'bite' ? 18 : 6)) * 0.25, cf.morph || 'normal', false);
      ctx.restore();
      ctx.restore();

      // Латунный обод объектива камеры
      ctx.strokeStyle = game.state === 'bite' ? '#fbbf24' : 'rgba(217, 166, 78, 0.85)';
      ctx.lineWidth = game.state === 'bite' ? 3 : 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Аккуратная пилюля-подпись под линзой (никогда не обрезается кругом)
      const camLbl = game.state === 'bite' ? 'ПОКЛЁВКА!' : 'ПОД ВОДОЙ';
      ctx.fillStyle = game.state === 'bite' ? 'rgba(120, 53, 15, 0.92)' : 'rgba(4, 18, 28, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx - 38, cy + R - 7, 76, 15, 7.5);
      ctx.fill();
      ctx.strokeStyle = game.state === 'bite' ? '#fbbf24' : 'rgba(217, 166, 78, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = game.state === 'bite' ? '#fde047' : '#bae6fd';
      ctx.font = '800 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(camLbl, cx, cy + R + 3.2);
      ctx.restore();
    }
  }

  // Всплывающие награды / эффекты
  for (const ft of game.floatingTexts) {
    const a = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '800 15px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  if (game.state === 'charging') {
    const pw = 140;
    const ph = 12;
    const px = W / 2 - pw / 2;
    const py = H - 188;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px + 2, py + 2, (pw - 4) * game.chargePower, ph - 4);
  }

  // Передний план: мягкие покачивающиеся веточки камыша в нижних углах для глубины кадра
  if (!isWinter) {
    ctx.save();
    const wAmp = 4 + (game.windStrength || 0.25) * 14;
    const reedCol = isNight ? 'rgba(8, 18, 24, 0.55)' : 'rgba(24, 48, 22, 0.42)';
    ctx.strokeStyle = reedCol;
    ctx.lineCap = 'round';
    const corners = [
      { bx: -4, dir: 1 },
      { bx: W + 4, dir: -1 },
    ];
    for (const c of corners) {
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(elapsed * (1.35 + i * 0.22) + i * 1.4) * wAmp;
        const baseX = c.bx + c.dir * (i * 10);
        const h = 58 + i * 24;
        const tipX = baseX + c.dir * (18 + i * 8) + sway;
        const tipY = H - h;
        ctx.lineWidth = 3.2 - i * 0.5;
        ctx.beginPath();
        ctx.moveTo(baseX, H + 6);
        ctx.quadraticCurveTo(baseX + c.dir * 8 + sway * 0.4, H - h * 0.52, tipX, tipY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();

  // Лёгкая кинематографичная виньетка при микро-зуме на поклёвке
  if ((game.camZoom || 1) > 1.004) {
    const vz = Math.min(1, ((game.camZoom || 1) - 1) / 0.075);
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.52, W * 0.28, W * 0.5, H * 0.52, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, `rgba(4, 10, 20, ${(vz * 0.28).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
