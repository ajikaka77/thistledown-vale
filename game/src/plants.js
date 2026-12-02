// Plants: per-crop silhouette painters with growth stages and wind sway
import { CROPS_BY_ID, SEASONS } from './config.js';

// draw one plant centered at (x, groundY); scale from stage+progress; sway from wind
export function drawPlant(ctx, plot, x, y, time, wind) {
  if (!plot.crop) { // tilled-with-seed hint
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(x, y - 3, 3, 0, 7); ctx.fill();
    return;
  }
  const c = CROPS_BY_ID[plot.crop];
  const season = SEASONS.find(s => s.id === c.seasons[0]);
  const grow = [0, 0.35, 0.7, 1][plot.stage] + plot.progress * 0.28;
  const h = 14 + grow * 52;
  const sway = Math.sin(time * 1.8 + x * 0.05) * (2.2 + wind * 2.6) * grow;
  ctx.save(); ctx.translate(x, y);
  const droop = plot.wilting ? 0.6 : 1;
  ctx.strokeStyle = c.stem; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 0.5, -h * 0.55 * droop, sway, -h * droop); ctx.stroke();
  const painters = { flower: drawFlower, thistle: drawThistle, root: drawRoot, leafy: drawLeafy, berry: drawBerry, gourd: drawGourd, fern: drawFern };
  (painters[c.kind] || drawFlower)(ctx, c, sway, -h * droop, grow, plot.stage, time, h);
  ctx.restore();
}

function drawFlower(ctx, c, sway, top, grow, stage, time) {
  if (stage < 2) return leaves(ctx, top, grow, c.leaf, sway);
  const r = 4 + grow * 7, bloom = stage === 3;
  ctx.save(); ctx.translate(sway, top);
  const petals = 6;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 + Math.sin(time) * 0.05;
    ctx.fillStyle = bloom ? c.bloom : c.bloom2;
    ctx.globalAlpha = bloom ? 1 : 0.75;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.48, r * 0.28, a, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = bloom ? '#fff2b0' : c.bloom2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, 7); ctx.fill();
  ctx.restore();
  leaves(ctx, top, grow, c.leaf, sway);
}

function drawThistle(ctx, c, sway, top, grow, stage) {
  if (stage < 2) return leaves(ctx, top, grow, c.leaf, sway);
  ctx.fillStyle = stage === 3 ? c.bloom : c.bloom2;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(sway, top);
    ctx.lineTo(sway + Math.cos(a) * (5 + grow * 6), top + Math.sin(a) * (5 + grow * 6) - 3);
    ctx.lineTo(sway + Math.cos(a + 0.5) * 4, top + Math.sin(a + 0.5) * 4 - 1); ctx.closePath(); ctx.fill();
  }
  leaves(ctx, top, grow, c.leaf, sway);
}

function drawRoot(ctx, c, sway, top, grow, stage) {
  leaves(ctx, top, grow, c.leaf, sway, 3, 1.3);
  if (stage === 3) { ctx.fillStyle = c.bloom; ctx.beginPath(); ctx.arc(0, 2, 5 + grow * 3, 0, 7); ctx.fill(); ctx.fillStyle = c.bloom2; ctx.beginPath(); ctx.arc(0, 3, 3, 0, 7); ctx.fill(); }
}

function drawLeafy(ctx, c, sway, top, grow, stage) {
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 ? c.leaf : c.bloom2;
    ctx.beginPath(); ctx.ellipse(sway * 0.5 + i * 3, top * 0.5 - Math.abs(i) * 2, 7 * grow, 3 * grow, i * 0.4, 0, 7); ctx.fill();
  }
  leaves(ctx, top, grow, c.leaf, sway);
}

function drawBerry(ctx, c, sway, top, grow, stage, time) {
  leaves(ctx, top, grow, c.leaf, sway);
  if (stage >= 2) for (let i = 0; i < 3; i++) {
    const px = sway + [ -6, 5, 0 ][i], py = top * 0.6 + [0, -4, 6][i];
    ctx.fillStyle = stage === 3 ? c.bloom : c.bloom2;
    ctx.beginPath(); ctx.arc(px, py, 3 + grow * 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(px - 1, py - 1, 1, 0, 7); ctx.fill();
  }
}

function drawGourd(ctx, c, sway, top, grow, stage) {
  leaves(ctx, top, grow, c.leaf, sway, 2, 1.6);
  if (stage >= 2) {
    ctx.fillStyle = stage === 3 ? c.bloom : c.bloom2;
    ctx.beginPath(); ctx.ellipse(0, -4, 6 + grow * 6, 9 + grow * 7, 0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, -4, 4 + grow * 4, 6 + grow * 5, 0.2, 0, 7); ctx.stroke();
  }
}

function drawFern(ctx, c, sway, top, grow, stage, time) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = -1.8 + (i / (n - 1)) * 1.6;
    const len = (8 + grow * 22) * (1 - Math.abs(i - 2) * 0.18);
    ctx.strokeStyle = i % 2 ? c.leaf : c.stem; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, top * 0.4);
    ctx.quadraticCurveTo(Math.cos(a) * len * 0.5 + sway, top * 0.4 + Math.sin(a) * len * 0.5, Math.cos(a) * len + sway, top * 0.4 + Math.sin(a) * len);
    ctx.stroke();
  }
  if (stage === 3) { // pale star-tips
    for (let i = 0; i < 4; i++) {
      const a = -1.5 + i * 0.5, len = 10 + grow * 20;
      ctx.fillStyle = c.bloom; ctx.beginPath();
      ctx.arc(Math.cos(a) * len + sway, top * 0.4 + Math.sin(a) * len, 1.6 + Math.sin(time * 3 + i) * 0.4, 0, 7); ctx.fill();
    }
  }
}

function leaves(ctx, top, grow, color, sway, n = 2, sz = 1.35) {
  for (let i = 0; i < n; i++) {
    const y = top * 0.55 + i * 9;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(sway * 0.6 - 7 * sz, y, 8 * sz * grow, 3.4 * sz * grow, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sway * 0.6 + 7 * sz, y + 4, 8 * sz * grow, 3.4 * sz * grow, 0.5, 0, 7); ctx.fill();
  }
}
