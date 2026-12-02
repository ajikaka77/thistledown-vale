import { TAU, lerp } from './util.js';
import { CROPS_BY_ID } from './config.js';

const STAGE = [0, 0.35, 0.7, 1];

function leaves(ctx, x, y, len, spread, color, tilt) {
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * spread * 0.55, -len * 0.3, spread, len * 0.4, side * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function stem(ctx, x, baseY, topY, sway, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + sway * 0.4, (baseY + topY) * 0.5, x + sway, topY);
  ctx.stroke();
}

function flowerPainter(ctx, plot, cx, y, size, wind, tilt, time) {
  const petal = size * 0.55;
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.fillStyle = plot.bloom;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + time * 0.15;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * petal, Math.sin(a) * petal * 0.55, petal * 0.42, petal * 0.6, a, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = plot.bloom2;
  ctx.beginPath();
  ctx.arc(0, 0, petal * 0.42, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function thistlePainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.fillStyle = plot.bloom;
  for (let i = 0; i < 7; i++) {
    const a = -0.6 + (i / 6) * 1.2 + wind;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * size * 0.7, Math.sin(a) * size * 0.7 - size * 0.35);
    ctx.quadraticCurveTo(0, -size * 0.55, 0, 0);
    ctx.fill();
  }
  ctx.fillStyle = plot.bloom2;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function rootPainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.fillStyle = plot.bloom;
  ctx.beginPath();
  ctx.ellipse(cx + wind * 0.2, y + size * 0.4, size * 0.9, size * 0.6, 0.2 + tilt, 0, TAU);
  ctx.fill();
  ctx.fillStyle = plot.bloom2;
  ctx.beginPath();
  ctx.arc(cx + wind * 0.2 - size * 0.15, y + size * 0.3, size * 0.2, 0, TAU);
  ctx.fill();
}

function leafyPainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.fillStyle = plot.leaf;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + wind * 0.3;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * size * 0.8, Math.sin(a) * size * 0.55, size * 0.5, size * 0.35, a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function berryPainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.fillStyle = plot.bloom;
  for (const [dx, dy, r] of [[-0.6, 0.2, 0.42], [0.6, 0.25, 0.4], [0.1, -0.5, 0.5]]) {
    ctx.beginPath();
    ctx.arc(dx * size, dy * size, r * size, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const [dx, dy, r] of [[-0.6, 0.2, 0.42], [0.6, 0.25, 0.4], [0.1, -0.5, 0.5]]) {
    ctx.beginPath();
    ctx.arc(dx * size - r * size * 0.3, dy * size - r * size * 0.3, r * size * 0.28, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function gourdPainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.fillStyle = plot.bloom;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.75, size * 0.95, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = plot.bloom2;
  ctx.lineWidth = size * 0.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.5, size * 0.75, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = plot.leaf;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.85, size * 0.3, size * 0.4, 0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function fernPainter(ctx, plot, cx, y, size, wind, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = plot.leaf;
  ctx.lineWidth = size * 0.12;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + (i / 4) * 1.8 + wind;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(a) * size * 0.7,
      Math.sin(a) * size * 0.7 - size * 0.25,
      Math.cos(a) * size * 1.1,
      Math.sin(a) * size * 1.1 - size * 0.5
    );
    ctx.stroke();
  }
  if (plot.stage >= 3) {
    ctx.fillStyle = plot.bloom;
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + (i / 4) * 1.8 + wind;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * size * 1.1, Math.sin(a) * size * 1.1 - size * 0.5, size * 0.12, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPlant(ctx, plot, x, y, time, wind) {
  const crop = CROPS_BY_ID[plot.crop];
  if (!crop) return;
  // painters read the crop's colours and kind from the plot; project them once
  const p = { ...plot, stem: crop.stem, leaf: crop.leaf, bloom: crop.bloom, bloom2: crop.bloom2, kind: crop.kind };
  const grow = STAGE[p.stage] + (p.progress || 0) * 0.28;
  const height = 14 + grow * 52;
  const wilt = p.wilting ? 0.6 : 1;
  const sway = Math.sin(time * 1.8 + x * 0.05) * 3 * (wind * 0.7 + 0.3);
  const topY = y - height * wilt;
  const tilt = sway * 0.05;

  stem(ctx, x, y, topY, sway, p.stem, 2 + grow * 1.5);

  if (grow < 0.3) {
    leaves(ctx, x, topY + height * 0.1, 6 + grow * 10, 5, p.leaf, tilt);
    return;
  }

  leaves(ctx, x, topY + height * 0.3, 7 + grow * 8, 6, p.leaf, tilt);

  if (grow < 0.6) {
    leaves(ctx, x, topY + height * 0.12, 6 + grow * 8, 5, p.leaf, tilt);
    return;
  }

  const size = height * 0.24;
  const kind = p.kind || 'flower';
  const painters = {
    flower: flowerPainter,
    thistle: thistlePainter,
    root: rootPainter,
    leafy: leafyPainter,
    berry: berryPainter,
    gourd: gourdPainter,
    fern: fernPainter,
  };
  const paint = painters[kind] || flowerPainter;
  paint(ctx, p, x, topY, size, wind, tilt, time);
}
