import { FISH_SPECIES, MORPHS } from '../data/config.js';

const fishPhotoCache = new Map();
const locBgCache = new Map();
let netOverlayEntry = null;

function getNetOverlayPhoto(onLoadRedraw) {
  if (!netOverlayEntry) {
    const img = new Image();
    netOverlayEntry = { img, failed: false, listeners: [] };
    img.onerror = () => {
      netOverlayEntry.failed = true;
      netOverlayEntry.listeners = [];
    };
    img.onload = () => {
      const fns = netOverlayEntry.listeners.slice();
      netOverlayEntry.listeners = [];
      for (const fn of fns) fn();
    };
    img.src = './ui/net-overlay.png';
  }
  if (netOverlayEntry.failed) return null;
  if (netOverlayEntry.img.complete && netOverlayEntry.img.naturalWidth > 0) return netOverlayEntry.img;
  if (onLoadRedraw && !netOverlayEntry.listeners.includes(onLoadRedraw)) {
    netOverlayEntry.listeners.push(onLoadRedraw);
  }
  return null;
}

function getLocBgPhoto(bgSrc, onLoadRedraw) {
  if (!bgSrc) return null;
  let entry = locBgCache.get(bgSrc);
  if (!entry) {
    const img = new Image();
    entry = { img, failed: false, listeners: [] };
    img.onerror = () => {
      entry.failed = true;
      entry.listeners = [];
    };
    img.onload = () => {
      const fns = entry.listeners.slice();
      entry.listeners = [];
      for (const fn of fns) fn();
    };
    img.src = bgSrc;
    locBgCache.set(bgSrc, entry);
  }
  if (entry.failed) return null;
  if (entry.img.complete && entry.img.naturalWidth > 0) return entry.img;
  if (onLoadRedraw && !entry.listeners.includes(onLoadRedraw)) {
    entry.listeners.push(onLoadRedraw);
  }
  return null;
}

function getFishPhoto(id, onLoadRedraw) {
  if (!id || id === 'boot' || id === 'chest') return null;
  let entry = fishPhotoCache.get(id);
  if (!entry) {
    const img = new Image();
    entry = { img, failed: false, listeners: [] };
    img.onerror = () => {
      entry.failed = true;
      entry.listeners = [];
    };
    img.onload = () => {
      const fns = entry.listeners.slice();
      entry.listeners = [];
      for (const fn of fns) fn();
    };
    img.src = `./fish/${id}.png`;
    fishPhotoCache.set(id, entry);
  }
  if (entry.failed) return null;
  if (entry.img.complete && entry.img.naturalWidth > 0) return entry.img;
  if (onLoadRedraw && !entry.listeners.includes(onLoadRedraw)) {
    entry.listeners.push(onLoadRedraw);
  }
  return null;
}

function drawFinWithRays(c, points, fillColor, strokeColor, rayOrigin, rayTargets) {
  c.save();
  c.fillStyle = fillColor;
  c.strokeStyle = strokeColor;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    c.lineTo(points[i][0], points[i][1]);
  }
  c.closePath();
  c.fill();
  c.stroke();

  if (rayOrigin && rayTargets) {
    c.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    c.lineWidth = 0.65;
    for (const [tx, ty] of rayTargets) {
      c.beginPath();
      c.moveTo(rayOrigin[0], rayOrigin[1]);
      c.lineTo(tx, ty);
      c.stroke();
    }
  }
  c.restore();
}

export function drawRealisticFish(c, id, x, y, scale, flip, wobble, morphId, silhouette, onLoadRedraw) {
  const photo = getFishPhoto(id, onLoadRedraw);
  if (photo) {
    c.save();
    c.translate(x, y);
    c.scale(flip ? -1 : 1, 1);
    c.rotate((wobble || 0) * 0.06);
    const maxW = 165 * scale;
    const maxH = 88 * scale;
    const ratio = Math.min(maxW / photo.naturalWidth, maxH / photo.naturalHeight);
    const dw = photo.naturalWidth * ratio;
    const dh = photo.naturalHeight * ratio;
    if (silhouette) {
      c.filter = 'brightness(0) opacity(0.75)';
    } else if (morphId === 'albino') {
      c.filter = 'saturate(0.18) brightness(1.32) contrast(0.95)';
    } else if (morphId === 'golden') {
      c.filter = 'sepia(0.65) saturate(1.9) hue-rotate(-8deg) brightness(1.08)';
    }
    const wob = wobble || 0;
    if (!silhouette && Math.abs(wob) > 0.04) {
      // Живой S-образный изгиб тела рыбы (голова стабильна, хвост извивается волной)
      const slices = 10;
      const srcSliceW = photo.naturalWidth / slices;
      const dstSliceW = dw / slices;
      for (let i = 0; i < slices; i++) {
        const u = i / (slices - 1); // 0 = голова слева, 1 = хвост справа
        const bend = u * u * Math.sin(u * 2.8 + wob * 1.15) * Math.min(7.5, Math.abs(wob) * 4.4);
        c.drawImage(
          photo,
          i * srcSliceW,
          0,
          srcSliceW + 0.5,
          photo.naturalHeight,
          -dw * 0.5 + i * dstSliceW,
          -dh * 0.5 + bend,
          dstSliceW + 0.6,
          dh
        );
      }
    } else {
      c.drawImage(photo, -dw * 0.5, -dh * 0.5, dw, dh);
    }
    c.filter = 'none';
    if (!silhouette && morphId === 'scar') {
      c.strokeStyle = 'rgba(220, 38, 38, 0.85)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(dw * 0.08, -dh * 0.22);
      c.lineTo(dw * 0.16, dh * 0.18);
      c.stroke();
    }
    c.restore();
    return;
  }

  c.save();
  c.translate(x, y);
  c.scale(flip ? -scale : scale, scale);
  c.rotate((wobble || 0) * 0.06);

  if (id === 'boot') {
    c.fillStyle = silhouette ? '#0f172a' : '#334155';
    c.beginPath();
    c.moveTo(-12, -14);
    c.lineTo(4, -14);
    c.lineTo(4, 2);
    c.lineTo(18, 4);
    c.lineTo(18, 12);
    c.lineTo(-14, 12);
    c.closePath();
    c.fill();
    c.strokeStyle = silhouette ? 'rgba(148,163,184,0.25)' : '#94a3b8';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
    return;
  }

  if (id === 'chest') {
    c.fillStyle = silhouette ? '#0f172a' : '#78350f';
    c.fillRect(-16, -10, 32, 22);
    c.strokeStyle = silhouette ? 'rgba(148,163,184,0.25)' : '#fbbf24';
    c.lineWidth = 2.4;
    c.strokeRect(-16, -10, 32, 22);
    if (!silhouette) {
      c.fillStyle = '#fde047';
      c.fillRect(-4, -2, 8, 8);
    }
    c.restore();
    return;
  }

  const sp = FISH_SPECIES.find((item) => item.id === id) || FISH_SPECIES[0];
  let backCol = sp.body;
  let flankCol = sp.body;
  let bellyCol = sp.belly;
  let finCol = sp.fin;

  if (silhouette) {
    backCol = '#0b1322';
    flankCol = '#0f172a';
    bellyCol = '#0f172a';
    finCol = '#0b1322';
  } else if (morphId === 'albino') {
    backCol = '#cbd5e1';
    flankCol = '#f1f5f9';
    bellyCol = '#ffffff';
    finCol = '#fda4af';
  } else if (morphId === 'golden') {
    backCol = '#b45309';
    flankCol = '#f59e0b';
    bellyCol = '#fef3c7';
    finCol = '#d97706';
  }

  // Угорь: реалистичное гибкое тело с плавниковой каймой
  if (id === 'eel') {
    c.save();
    c.strokeStyle = silhouette ? '#0f172a' : 'rgba(148, 163, 184, 0.35)';
    c.lineWidth = 15;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-48, 2);
    c.bezierCurveTo(-24, -12, -2, 12, 20, -4);
    c.quadraticCurveTo(35, -11, 46, -2);
    c.stroke();

    c.strokeStyle = backCol;
    c.lineWidth = 10.5;
    c.stroke();

    if (!silhouette) {
      c.strokeStyle = bellyCol;
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(-42, 4.5);
      c.bezierCurveTo(-22, -7, -2, 14, 20, -1);
      c.quadraticCurveTo(34, -7, 42, 0.5);
      c.stroke();

      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(40, -4, 2.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#020617';
      c.beginPath();
      c.arc(40.6, -4, 1.3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.restore();
    return;
  }

  const isTorpedo = id === 'pike' || id === 'zander' || id === 'trout' || id === 'salmon' || id === 'catfish' || id === 'taimen' || id === 'arapaima';
  const isDeep = id === 'bream' || id === 'crucian' || id === 'carp' || id === 'piranha';
  const L = isTorpedo ? 52 : 44; // half-length
  const H = isTorpedo ? 13.5 : (isDeep ? 20.5 : 16.5); // half-height

  const finFill = silhouette ? '#0b1322' : `${finCol}bb`;
  const finStroke = silhouette ? 'rgba(148,163,184,0.2)' : 'rgba(15, 23, 42, 0.45)';

  // 1. Хвостовой плавник (раздвоенный с лучами)
  const tailX = -L + 6;
  drawFinWithRays(
    c,
    [
      [tailX, -H * 0.24],
      [tailX - 19, -H * 0.92],
      [tailX - 13, 0],
      [tailX - 19, H * 0.92],
      [tailX, H * 0.24],
    ],
    finFill,
    finStroke,
    [tailX, 0],
    [
      [tailX - 17, -H * 0.72],
      [tailX - 15, -H * 0.36],
      [tailX - 12, 0],
      [tailX - 15, H * 0.36],
      [tailX - 17, H * 0.72],
    ]
  );

  // 2. Спинной плавник (у хариуса — высокий парусный, у щуки — смещён к хвосту)
  const dorsalStart = id === 'pike' ? -L * 0.62 : -L * 0.28;
  const dorsalEnd = id === 'pike' ? -L * 0.16 : L * 0.26;
  const dorsalPeak = id === 'grayling' ? -H * 1.95 : -H * 1.42;
  drawFinWithRays(
    c,
    [
      [dorsalStart, -H * 0.62],
      [(dorsalStart + dorsalEnd) * 0.42, dorsalPeak],
      [dorsalEnd, -H * 0.78],
    ],
    finFill,
    finStroke,
    [(dorsalStart + dorsalEnd) * 0.5, -H * 0.7],
    [
      [dorsalStart + 4, dorsalPeak * 0.78],
      [(dorsalStart + dorsalEnd) * 0.42, dorsalPeak * 0.96],
      [dorsalEnd - 5, dorsalPeak * 0.75],
    ]
  );

  // 3. Анальный и брюшной плавники
  drawFinWithRays(
    c,
    [
      [-L * 0.45, H * 0.62],
      [-L * 0.56, H * 1.18],
      [-L * 0.2, H * 0.78],
    ],
    finFill,
    finStroke
  );
  drawFinWithRays(
    c,
    [
      [L * 0.05, H * 0.78],
      [-L * 0.12, H * 1.28],
      [L * 0.2, H * 0.8],
    ],
    finFill,
    finStroke
  );

  // 4. Анатомический силуэт тела (сужающийся хвост + естественная голова и нос)
  c.beginPath();
  c.moveTo(L, -H * 0.06); // кончик носа
  c.bezierCurveTo(L * 0.78, -H * 0.72, L * 0.2, -H * 1.08, -L * 0.24, -H * 0.82);
  c.bezierCurveTo(-L * 0.58, -H * 0.6, -L * 0.78, -H * 0.26, tailX, -H * 0.22);
  c.lineTo(tailX, H * 0.22);
  c.bezierCurveTo(-L * 0.78, H * 0.26, -L * 0.55, H * 0.68, -L * 0.16, H * 0.92);
  c.bezierCurveTo(L * 0.28, H * 1.05, L * 0.76, H * 0.62, L, H * 0.1);
  c.closePath();

  const bodyGrad = c.createLinearGradient(0, -H, 0, H);
  bodyGrad.addColorStop(0, backCol);
  bodyGrad.addColorStop(0.38, flankCol);
  bodyGrad.addColorStop(0.72, silhouette ? '#0f172a' : 'rgba(226, 232, 240, 0.82)');
  bodyGrad.addColorStop(1, bellyCol);
  c.fillStyle = bodyGrad;
  c.fill();

  if (!silhouette) {
    // Внутренняя прорисовка внутри контура тела (clip)
    c.save();
    c.clip();

    // Тёмная спинка для объёма
    const dorsalShadow = c.createLinearGradient(0, -H, 0, -H * 0.15);
    dorsalShadow.addColorStop(0, 'rgba(2, 6, 23, 0.45)');
    dorsalShadow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    c.fillStyle = dorsalShadow;
    c.fillRect(-L, -H, L * 2, H);

    // Металлический блик по боку
    const sheen = c.createLinearGradient(0, -H * 0.35, 0, H * 0.35);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = sheen;
    c.fillRect(-L, -H * 0.35, L * 2, H * 0.7);

    // Текстура чешуи (кроме сома)
    if (id !== 'catfish') {
      c.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      c.lineWidth = 0.7;
      for (let sx = -L * 0.68; sx < L * 0.48; sx += 6.5) {
        for (let sy = -H * 0.6; sy < H * 0.55; sy += 5.5) {
          const offset = Math.round(sy) % 2 === 0 ? 0 : 3.2;
          c.beginPath();
          c.arc(sx + offset, sy, 3.2, -Math.PI * 0.45, Math.PI * 0.45);
          c.stroke();
        }
      }
    }

    // Видовые окрасы
    if (id === 'perch' || id === 'zander') {
      c.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      c.lineWidth = 3.2;
      for (let px = -L * 0.58; px < L * 0.42; px += 10.5) {
        c.beginPath();
        c.moveTo(px, -H * 0.95);
        c.quadraticCurveTo(px - 2.5, -H * 0.1, px - 1, H * 0.25);
        c.stroke();
      }
    }
    if (id === 'pike') {
      c.fillStyle = 'rgba(254, 240, 138, 0.42)';
      for (let px = -L * 0.64; px < L * 0.42; px += 8.5) {
        c.beginPath();
        c.ellipse(px, -H * 0.2 + (px % 5), 3.4, 1.7, 0.25, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (id === 'trout' || id === 'salmon') {
      c.strokeStyle = id === 'salmon' ? 'rgba(251, 113, 133, 0.48)' : 'rgba(244, 63, 94, 0.52)';
      c.lineWidth = id === 'salmon' ? 4.2 : 3.4;
      c.beginPath();
      c.moveTo(-L * 0.72, 0);
      c.quadraticCurveTo(0, -1.5, L * 0.52, -0.5);
      c.stroke();
      c.fillStyle = 'rgba(15, 23, 42, 0.52)';
      for (let tx = -L * 0.58; tx < L * 0.48; tx += 7.5) {
        c.beginPath();
        c.arc(tx, -H * 0.36 + (Math.abs(tx) % 4), 1.35, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (morphId === 'scar') {
      c.strokeStyle = '#ef4444';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(L * 0.1, -H * 0.45);
      c.lineTo(L * 0.26, H * 0.35);
      c.stroke();
    }

    // Боковая линия
    c.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(-L * 0.72, 0);
    c.quadraticCurveTo(0, -H * 0.12, L * 0.52, -H * 0.1);
    c.stroke();

    // Жаберная крышка (operculum)
    c.strokeStyle = 'rgba(15, 23, 42, 0.52)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(L * 0.56, -H * 0.52);
    c.quadraticCurveTo(L * 0.44, 0, L * 0.54, H * 0.52);
    c.stroke();
    c.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(L * 0.54, -H * 0.48);
    c.quadraticCurveTo(L * 0.42, 0, L * 0.52, H * 0.48);
    c.stroke();

    // Линия рта
    c.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(L, H * 0.08);
    c.quadraticCurveTo(L * 0.86, H * 0.16, L * 0.76, H * 0.14);
    c.stroke();

    c.restore();

    // Контур тела
    c.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    c.lineWidth = 1.1;
    c.stroke();

    // Грудной плавник поверх жабры
    drawFinWithRays(
      c,
      [
        [L * 0.46, H * 0.22],
        [L * 0.22, H * 0.62],
        [L * 0.3, H * 0.14],
      ],
      `${finCol}aa`,
      'rgba(15, 23, 42, 0.35)'
    );

    // Усы у сома и карпа
    if (id === 'catfish') {
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(L - 3, 2);
      c.quadraticCurveTo(L + 10, 9, L + 15, 16);
      c.moveTo(L - 2, -2);
      c.quadraticCurveTo(L + 10, 0, L + 17, 4);
      c.stroke();
    } else if (id === 'carp') {
      c.strokeStyle = '#d97706';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(L - 2, H * 0.14);
      c.quadraticCurveTo(L + 3, H * 0.3, L + 2, H * 0.4);
      c.stroke();
    }

    // Реалистичный многослойный глаз
    const ex = L * 0.74;
    const ey = -H * 0.18;
    c.fillStyle = 'rgba(15, 23, 42, 0.55)';
    c.beginPath();
    c.arc(ex, ey, 4.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = morphId === 'albino' ? '#fda4af' : '#e2e8f0';
    c.beginPath();
    c.arc(ex, ey, 3.3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = morphId === 'albino' ? '#dc2626' : '#020617';
    c.beginPath();
    c.arc(ex + 0.35, ey, 1.9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ex - 0.7, ey - 1.0, 0.9, 0, Math.PI * 2);
    c.fill();
  } else {
    c.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    c.lineWidth = 1;
    c.stroke();
  }

  c.restore();
}

export function drawTrophyStage(c, cw, ch, fishId, scale, morphId, silhouette, locBgSrc) {
  const redraw = () => drawTrophyStage(c, cw, ch, fishId, scale, morphId, silhouette, locBgSrc);
  c.clearRect(0, 0, cw, ch);

  const bgPhoto = getLocBgPhoto(locBgSrc || './locations/bay.jpg', redraw);
  if (bgPhoto) {
    // Размытый фон текущей локации (вода и берег видны сквозь ячейки подсака)
    c.save();
    c.filter = 'blur(3px) brightness(0.78) saturate(1.1)';
    const srcW = bgPhoto.naturalWidth;
    const srcH = bgPhoto.naturalHeight;
    const targetAspect = cw / ch;
    const cropW = srcW;
    const cropH = Math.min(srcH, cropW / targetAspect);
    const cropY = Math.max(0, (srcH - cropH) * 0.58);
    c.drawImage(bgPhoto, 0, cropY, cropW, cropH, -8, -8, cw + 16, ch + 16);
    c.filter = 'none';
    c.restore();

    const vignette = c.createRadialGradient(cw * 0.48, ch * 0.5, cw * 0.16, cw * 0.5, ch * 0.5, cw * 0.62);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0.04)');
    vignette.addColorStop(1, 'rgba(4, 10, 18, 0.52)');
    c.fillStyle = vignette;
    c.fillRect(0, 0, cw, ch);
  } else {
    const bg = c.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, '#0f2233');
    bg.addColorStop(0.55, '#153136');
    bg.addColorStop(1, '#091322');
    c.fillStyle = bg;
    c.fillRect(0, 0, cw, ch);
  }

  // Прозрачный фотореалистичный подсак (Вариант 1) поверх размытого фона локации
  const netOverlay = getNetOverlayPhoto(redraw);
  if (netOverlay) {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.5)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 4;
    const imgRatio = netOverlay.naturalWidth / netOverlay.naturalHeight;
    const canvasRatio = cw / ch;
    let dw = cw;
    let dh = ch;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      dh = ch;
      dw = ch * imgRatio;
      dx = (cw - dw) * 0.5;
    } else {
      dw = cw;
      dh = cw / imgRatio;
      dy = (ch - dh) * 0.5;
    }
    c.drawImage(netOverlay, dx, dy, dw, dh);
    c.restore();
  }

  // Реалистичная мягкая тень под рыбой, масштабируется пропорционально размеру рыбы
  const finalScale = scale || 1.28;
  const shadowRx = Math.max(cw * 0.18, Math.min(cw * 0.38, cw * (0.21 + (finalScale - 0.95) * 0.2)));
  const shadowRy = Math.max(ch * 0.08, Math.min(ch * 0.16, ch * (0.09 + (finalScale - 0.95) * 0.08)));
  c.save();
  const shadow = c.createRadialGradient(cw * 0.48, ch * 0.56, 6, cw * 0.48, ch * 0.56, shadowRx);
  shadow.addColorStop(0, 'rgba(2, 6, 14, 0.7)');
  shadow.addColorStop(0.65, 'rgba(2, 6, 14, 0.34)');
  shadow.addColorStop(1, 'rgba(2, 6, 14, 0)');
  c.fillStyle = shadow;
  c.beginPath();
  c.ellipse(cw * 0.48, ch * 0.56, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  drawRealisticFish(
    c,
    fishId,
    cw * 0.48,
    ch * 0.49,
    finalScale,
    false,
    0,
    morphId || 'normal',
    !!silhouette,
    redraw
  );
}

export function exportShareCard(shareCardCanvas, entry, onSaved) {
  if (!entry || !shareCardCanvas) return;
  const sctx = shareCardCanvas.getContext('2d');
  sctx.fillStyle = '#091120';
  sctx.fillRect(0, 0, shareCardCanvas.width, shareCardCanvas.height);
  sctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  sctx.lineWidth = 3;
  sctx.strokeRect(14, 14, shareCardCanvas.width - 28, shareCardCanvas.height - 28);

  sctx.fillStyle = '#f8fafc';
  sctx.font = '800 24px -apple-system, sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('Тихий Затон — Трофей выловлен!', shareCardCanvas.width / 2, 50);

  sctx.fillStyle = '#94a3b8';
  sctx.font = '600 14px -apple-system, sans-serif';
  sctx.fillText(`Снасть: ${entry.tackleName} • Наживка: ${entry.baitName}`, shareCardCanvas.width / 2, 74);

  const stage = document.createElement('canvas');
  stage.width = 520;
  stage.height = 176;
  drawTrophyStage(stage.getContext('2d'), 520, 176, entry.id, 2.0, entry.morph || 'normal', false);
  sctx.drawImage(stage, 40, 88);

  sctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  sctx.fillRect(90, 274, shareCardCanvas.width - 180, 40);
  sctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  sctx.lineWidth = 1.5;
  sctx.strokeRect(90, 274, shareCardCanvas.width - 180, 40);

  sctx.fillStyle = '#fef3c7';
  sctx.font = '800 20px -apple-system, sans-serif';
  const morphText = MORPHS[entry.morph]?.label ? ` (${MORPHS[entry.morph].label})` : '';
  sctx.fillText(`${entry.name}${morphText} : ${entry.weight.toFixed(2)} кг`, shareCardCanvas.width / 2, 301);

  sctx.fillStyle = '#94a3b8';
  sctx.font = '600 13px -apple-system, sans-serif';
  sctx.fillText(entry.compareText || `${entry.locName} • ${entry.seasonName}`, shareCardCanvas.width / 2, 336);

  sctx.fillStyle = '#fbbf24';
  sctx.font = '700 15px -apple-system, sans-serif';
  const rewardLine = entry.released
    ? `Отпущено на волю • +${entry.xp} XP • +1 реп.`
    : `Награды: +${entry.price} сер.   +${entry.xp} XP`;
  sctx.fillText(rewardLine, shareCardCanvas.width / 2, 362);

  try {
    const a = document.createElement('a');
    a.href = shareCardCanvas.toDataURL('image/png');
    a.download = `catch_${entry.id}.png`;
    a.click();
    if (onSaved) onSaved();
  } catch {
    // Ignore download errors
  }
}
