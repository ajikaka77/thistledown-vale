import { W, H, TAU, clamp, lerp, easeInOut, easeOutBack, mixHex } from './util.js';
import { CROPS, CROPS_BY_ID, SEASONS, PALETTE } from './config.js';

function timeToClock(time) {
  const totalMin = time * 24 * 60;
  const h = Math.floor(totalMin / 60);
  const m = Math.floor(totalMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hudTick(dt, s, prevCoins) {
  s.ui.panelAnim = clamp(s.ui.panelAnim + dt / 300, 0, 1);
  if (s.coins > prevCoins) {
    s.ui.coinPop = 1;
    s.ui.coinPopV = 0.02;
  }
  if (s.ui.coinPop > 0) {
    s.ui.coinPopV = lerp(s.ui.coinPopV, -0.006, dt / 200);
    s.ui.coinPop = clamp(s.ui.coinPop + s.ui.coinPopV, 0, 1);
    if (s.ui.coinPop <= 0) s.ui.coinPop = 0;
  }
  // typewriter reveal for toasts
  for (const t of s.toasts) {
    const age = performance.now() - t.birth;
    t.reveal = clamp(age / 200, 0, 1);
  }
  // fade out toasts older than 3.4s
  s.toasts = s.toasts.filter((t) => performance.now() - t.birth < 3400);
}

export function drawHUD(ctx, s) {
  drawCoins(ctx, s);
  drawClock(ctx, s);
  drawCalendar(ctx, s);
  drawSeedPouch(ctx, s);
  drawBasket(ctx, s);
  drawToolBelt(ctx, s);
  drawCanGauge(ctx, s);
  drawToasts(ctx, s);
}

function drawCoins(ctx, s) {
  const x = 24;
  const y = 24;
  const pop = 1 + s.ui.coinPop * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  // gold coin disc
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#c89a3c';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff0b0';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.fillText(String(s.coins), x + 24, y - 12);
}

function drawClock(ctx, s) {
  const label = timeToClock(s.time);
  const w = s.weather;
  const name = w ? w.id : 'clear';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = PALETTE.uiText;
  ctx.fillText(label, W - 24, 20);
  const dotCol = w && w.id === 'rain' ? '#6a9ad4' : w && w.id === 'breezy' ? '#e8d88a' : '#ffd76e';
  ctx.fillStyle = dotCol;
  ctx.beginPath();
  ctx.arc(W - 24, 46, 5, 0, TAU);
  ctx.fill();
  ctx.font = '13px sans-serif';
  ctx.fillStyle = PALETTE.uiText;
  ctx.fillText(name.charAt(0).toUpperCase() + name.slice(1), W - 24 - 10, 40);
}

function drawCalendar(ctx, s) {
  const cw = 528;
  const ch = 36;
  const x = (W - cw) / 2;
  const y = 14;
  const segW = cw / SEASONS.length;
  ctx.fillStyle = 'rgba(20,16,10,0.5)';
  ctx.fillRect(x, y, cw, ch);
  ctx.strokeStyle = PALETTE.uiGold;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, cw, ch);

  for (let i = 0; i < SEASONS.length; i++) {
    const season = SEASONS[i];
    const sx = x + i * segW;
    if (i === s.season) {
      ctx.fillStyle = season.grass;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(sx, y, segW, ch);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = i === s.season ? '#ffffff' : 'rgba(255,255,255,0.6)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(season.name, sx + 6, y + 12);
    ctx.fillStyle = i === s.season ? '#ffffff' : 'rgba(255,255,255,0.5)';
    ctx.font = '10px sans-serif';
    ctx.fillText(i === s.season ? `${s.dayOfSeason}/${season.days}` : `${season.days}d`, sx + 6, y + 26);   // day marker within active segment
    if (i === s.season) {
      const fx = sx + (s.dayOfSeason / season.days) * segW;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, y + ch - 4);
      ctx.lineTo(fx, y + ch);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, y + ch - 2, 2.5, 0, TAU);
      ctx.fill();
    }
  }
  // Year N
  const year = Math.floor((s.day - 1) / 40) + 1;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.uiText;
  ctx.fillText(`Year ${year}`, x + cw - 6, y - 18);
}

function panelAnim(s) {
  return easeOutBack(s.ui.panelAnim);
}

function drawSeedPouch(ctx, s) {
  const slide = panelAnim(s);
  const pw = 200;
  const px = -pw + slide * pw + 8;
  const py = 120;
  const ph = 300;
  ctx.fillStyle = PALETTE.uiPanel;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PALETTE.uiGold;
  ctx.strokeRect(px, py, pw, ph);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = PALETTE.uiText;
  ctx.fillText('Seed Pouch', px + 10, py + 8);

  const ids = Object.keys(s.seedStock);
  let ry = py + 30;
  ctx.font = '12px sans-serif';
  for (const id of ids) {
    const crop = CROPS_BY_ID[id];
    const count = s.seedStock[id];
    const selected = s.ui.seedSel === id;
    if (selected) {
      ctx.fillStyle = 'rgba(255,215,110,0.25)';
      ctx.fillRect(px + 4, ry - 2, pw - 8, 20);
    }
    // bloom dot
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(px + 16, ry + 8, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = selected ? '#ffffff' : PALETTE.uiText;
    ctx.fillText(crop.name, px + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillText(`${count}`, px + pw - 10, ry);
    ctx.textAlign = 'left';
    ry += 22;
  }
  if (s.ui.seedSel) {
    const crop = CROPS_BY_ID[s.ui.seedSel];
    ctx.fillStyle = PALETTE.uiGold;
    ctx.font = '12px sans-serif';
    ctx.fillText(`sowing ${crop.name}`, px + 10, py + ph - 20);
  }
}

function drawBasket(ctx, s) {
  const slide = panelAnim(s);
  const bw = 210;
  const bx = W - bw - 8 + (1 - slide) * (bw + 8);
  const by = 120;
  const bh = 300;
  ctx.fillStyle = PALETTE.uiPanel;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = PALETTE.uiGold;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = PALETTE.uiText;
  ctx.fillText('Basket', bx + 10, by + 8);

  const entries = Object.entries(s.basket);
  let ry = by + 30;
  ctx.font = '12px sans-serif';
  let total = 0;
  for (const [id, count] of entries) {
    const crop = CROPS_BY_ID[id];
    const val = crop.sell * count;
    total += val;
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(bx + 14, ry + 8, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.uiText;
    ctx.fillText(`${crop.name} x ${count}`, bx + 24, ry);
    ctx.textAlign = 'right';
    ctx.fillText(`${val} Tc`, bx + bw - 10, ry);
    ctx.textAlign = 'left';
    ry += 20;
  }
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`sell all [X] ${total} Tc`, bx + 10, by + bh - 22);
}

function drawToolBelt(ctx, s) {
  const tools = [
    { id: 1, label: 'Water', key: '1' },
    { id: 2, label: 'Plant', key: '2' },
    { id: 3, label: 'Harvest', key: '3' },
  ];
  const bw = 110;
  const bh = 44;
  const gap = 12;
  const totalW = tools.length * bw + (tools.length - 1) * gap;
  const x0 = (W - totalW) / 2;
  const y0 = H - bh - 14;
  for (let i = 0; i < tools.length; i++) {
    const t = tools[i];
    const tx = x0 + i * (bw + gap);
    const active = s.ui.tool === t.id;
    ctx.fillStyle = active ? 'rgba(40,32,18,0.9)' : PALETTE.uiPanel;
    ctx.fillRect(tx, y0, bw, bh);
    if (active) {
      ctx.strokeStyle = PALETTE.uiGold;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, y0 - 3, bw, bh + 6);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? PALETTE.uiGold : PALETTE.uiText;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(t.label, tx + bw / 2 + 8, y0 + bh / 2);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`[${t.key}]`, tx + 18, y0 + bh / 2);
  }
}

function drawCanGauge(ctx, s) {
  const gw = 130;
  const gh = 20;
  const gx = 24;
  const gy = H - 40;
  ctx.fillStyle = PALETTE.uiPanel;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = PALETTE.uiText;
  ctx.strokeRect(gx, gy, gw, gh);
  const frac = s.canWater / s.canMax;
  ctx.fillStyle = 'rgba(20,24,28,0.55)';
  ctx.fillRect(gx + 2, gy + 2, (gw - 4) * frac, gh - 4);
  ctx.fillStyle = '#7ac0e8';
  ctx.fillRect(gx + 2, gy + 2, (gw - 4) * frac, gh - 4);
  // drop shadow behind the label for legibility over the fill
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(`Can ${s.canWater}/${s.canMax}`, gx + 9, gy + gh / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Can ${s.canWater}/${s.canMax}`, gx + 8, gy + gh / 2);
}

function drawToasts(ctx, s) {
  let ty = H - 110;
  for (const t of s.toasts) {
    const age = performance.now() - t.birth;
    const fadeIn = clamp(age / 300, 0, 1);
    const fadeOut = clamp((3400 - age) / 600, 0, 1);
    const alpha = Math.min(fadeIn, fadeOut);
    const reveal = t.reveal || clamp(age / 200, 0, 1);
    const chars = Math.floor(reveal * t.text.length);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.uiPanel;
    const tw = ctx.measureText(t.text).width + 24;
    ctx.fillRect((W - tw) / 2, ty, tw, 26);
    ctx.fillStyle = PALETTE.uiText;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text.slice(0, chars), W / 2, ty + 13);
    ctx.globalAlpha = 1;
    ty -= 34;
  }
}
