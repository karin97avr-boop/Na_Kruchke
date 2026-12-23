import { FISH_SPECIES, MORPHS } from '../data/config.js';

export function drawRealisticFish(c, id, x, y, scale, flip, wobble, morphId, silhouette) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -scale : scale, scale);
  c.rotate((wobble || 0) * 0.08);

  if (id === 'boot') {
    c.fillStyle = silhouette ? '#0f172a' : '#475569';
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
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
    return;
  }

  if (id === 'chest') {
    c.fillStyle = silhouette ? '#0f172a' : '#78350f';
    c.fillRect(-16, -10, 32, 22);
    c.strokeStyle = silhouette ? 'rgba(148,163,184,0.25)' : '#fbbf24';
    c.lineWidth = 2.5;
    c.strokeRect(-16, -10, 32, 22);
    if (!silhouette) {
      c.fillStyle = '#fde047';
      c.fillRect(-4, -2, 8, 8);
    }
    c.restore();
    return;
  }

  const sp = FISH_SPECIES.find((item) => item.id === id) || FISH_SPECIES[0];
  let bodyCol = sp.body;
  let bellyCol = sp.belly;
  let finCol = sp.fin;

  if (silhouette) {
    bodyCol = '#0f172a';
    bellyCol = '#0f172a';
    finCol = '#0f172a';
  } else if (morphId === 'albino') {
    bodyCol = '#e2e8f0';
    bellyCol = '#ffffff';
    finCol = '#fda4af';
  } else if (morphId === 'golden') {
    bodyCol = '#f59e0b';
    bellyCol = '#fef9c3';
    finCol = '#d97706';
  }

  // Угорь: вытянутое змеевидное тело
  if (id === 'eel') {
    c.strokeStyle = bodyCol;
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-46, 2);
    c.bezierCurveTo(-24, -10, -4, 10, 18, -4);
    c.quadraticCurveTo(32, -10, 44, -2);
    c.stroke();

    c.strokeStyle = bellyCol;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-40, 4);
    c.bezierCurveTo(-22, -6, -4, 12, 18, -1);
    c.quadraticCurveTo(32, -6, 40, 0);
    c.stroke();

    if (!silhouette) {
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.arc(38, -4, 2.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = morphId === 'albino' ? '#ef4444' : '#0f172a';
      c.beginPath();
      c.arc(39, -4, 1.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return;
  }

  const longBody = id === 'pike' || id === 'zander' || id === 'catfish' || id === 'trout' || id === 'salmon';
  const bw = longBody ? 46 : 36;
  const bh = longBody ? 13 : 18;

  c.fillStyle = finCol;
  c.beginPath();
  c.moveTo(-bw + 2, 0);
  c.lineTo(-bw - 16, -bh * 0.78);
  c.lineTo(-bw - 11, 0);
  c.lineTo(-bw - 16, bh * 0.78);
  c.closePath();
  c.fill();

  // У хариуса высокий парусный спинной плавник
  const dorsalH = id === 'grayling' ? 1.85 : 1.38;
  c.beginPath();
  c.moveTo(-bw * 0.25, -bh * 0.75);
  c.lineTo(-bw * 0.05, -bh * dorsalH);
  c.lineTo(bw * 0.28, -bh * 0.75);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(bw * 0.1, bh * 0.6);
  c.lineTo(-bw * 0.1, bh * 1.15);
  c.lineTo(-bw * 0.25, bh * 0.6);
  c.closePath();
  c.fill();

  const grad = c.createLinearGradient(0, -bh, 0, bh);
  grad.addColorStop(0, bodyCol);
  grad.addColorStop(0.55, bodyCol);
  grad.addColorStop(1, bellyCol);
  c.fillStyle = grad;
  c.beginPath();
  c.ellipse(0, 0, bw, bh, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = silhouette ? 'rgba(148,163,184,0.28)' : 'rgba(15, 23, 42, 0.35)';
  c.lineWidth = 1.2;
  c.stroke();

  if (!silhouette) {
    if (id === 'perch' || id === 'zander') {
      c.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      c.lineWidth = 3;
      for (let sx = -bw * 0.55; sx < bw * 0.45; sx += 11) {
        c.beginPath();
        c.moveTo(sx, -bh * 0.75);
        c.lineTo(sx - 3, bh * 0.25);
        c.stroke();
      }
    }
    if (id === 'pike') {
      c.fillStyle = 'rgba(254, 240, 138, 0.45)';
      for (let px = -bw * 0.6; px < bw * 0.4; px += 10) {
        c.beginPath();
        c.ellipse(px, -2, 3, 2, 0.3, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (id === 'trout' || id === 'salmon') {
      c.strokeStyle = id === 'salmon' ? 'rgba(251, 113, 133, 0.65)' : 'rgba(244, 63, 94, 0.55)';
      c.lineWidth = id === 'salmon' ? 3.8 : 3;
      c.beginPath();
      c.moveTo(-bw * 0.65, 1);
      c.lineTo(bw * 0.45, 0);
      c.stroke();
      c.fillStyle = 'rgba(15, 23, 42, 0.55)';
      for (let tx = -bw * 0.55; tx < bw * 0.45; tx += 9) {
        c.beginPath();
        c.arc(tx, -bh * 0.32, 1.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (morphId === 'scar') {
      c.strokeStyle = '#ef4444';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(bw * 0.12, -bh * 0.45);
      c.lineTo(bw * 0.28, bh * 0.35);
      c.stroke();
    }
    if (id === 'catfish') {
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(bw - 4, 2);
      c.quadraticCurveTo(bw + 10, 8, bw + 14, 15);
      c.stroke();
      c.beginPath();
      c.moveTo(bw - 2, -2);
      c.quadraticCurveTo(bw + 10, 0, bw + 16, 4);
      c.stroke();
    }
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.arc(bw * 0.68, -bh * 0.24, 3.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = morphId === 'albino' ? '#ef4444' : '#0f172a';
    c.beginPath();
    c.arc(bw * 0.72, -bh * 0.24, 1.9, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

export function drawTrophyStage(c, cw, ch, fishId, scale, morphId, silhouette) {
  c.clearRect(0, 0, cw, ch);
  const bg = c.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, '#132a3a');
  bg.addColorStop(0.55, '#193b36');
  bg.addColorStop(1, '#0c1829');
  c.fillStyle = bg;
  c.fillRect(0, 0, cw, ch);

  c.fillStyle = 'rgba(20, 83, 45, 0.36)';
  for (let gx = 6; gx < cw; gx += 18) {
    c.beginPath();
    c.moveTo(gx, ch);
    c.quadraticCurveTo(gx - 5, ch * 0.5, gx + 4, ch * 0.22);
    c.quadraticCurveTo(gx + 10, ch * 0.55, gx + 12, ch);
    c.fill();
  }

  c.save();
  c.translate(cw * 0.5, ch * 0.52);
  c.strokeStyle = 'rgba(110, 231, 183, 0.26)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(0, 0, cw * 0.39, ch * 0.38, -0.05, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  c.lineWidth = 1;
  for (let mx = -cw * 0.34; mx <= cw * 0.34; mx += 22) {
    c.beginPath();
    c.moveTo(mx, -ch * 0.32);
    c.lineTo(mx * 0.72, ch * 0.32);
    c.stroke();
  }
  for (let my = -ch * 0.28; my <= ch * 0.28; my += 20) {
    c.beginPath();
    c.moveTo(-cw * 0.34, my);
    c.lineTo(cw * 0.34, my);
    c.stroke();
  }
  c.restore();

  c.fillStyle = 'rgba(2, 6, 23, 0.48)';
  c.beginPath();
  c.ellipse(cw * 0.5, ch * 0.63, cw * 0.29, 13, 0, 0, Math.PI * 2);
  c.fill();
  drawRealisticFish(c, fishId, cw * 0.5, ch * 0.5, scale || 1.45, false, 0, morphId || 'normal', !!silhouette);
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
    : `Награды: +${entry.price} 🪙   +${entry.xp} XP`;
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
