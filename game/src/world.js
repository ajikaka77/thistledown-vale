// World: lawn, pond with shimmer, tilled beds, fence, stone path, swaying trees — the ground layer
import { PALETTE, SEASONS } from './config.js';
import { W, H, rng, lerp } from './util.js';

export const GEO = (() => {
  // 2 rows of 3 raised beds, pond + market stand at the right, well at the left
  const bedW = 268, bedH = 158, gapX = 34, gapY = 54, x0 = 44, y0 = 246;
  const beds = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const bx = x0 + c * (bedW + gapX), by = y0 + r * (bedH + gapY);
    beds.push({ x: bx, y: by, w: bedW, h: bedH, id: r * 3 + c });
  }
  return {
    beds,
    pond: { x: 1112, y: 604, rx: 132, ry: 66 },
    well: { x: 84, y: 692 },
    stand: { x: 1096, y: 296 },
    trees: [{ x: 1180, y: 250, s: 1.05 }, { x: 20, y: 244, s: 0.95 }, { x: 660, y: 232, s: 0.7 }],
    horizon: H * 0.52,
  };
})();

let grassBlades = [], flowers = [], stones = [], reeds = [], clover = [];
export function initWorld(seed = 5) {
  const r = rng(seed);
  grassBlades = Array.from({ length: 320 }, () => ({ x: r() * W, y: 200 + r() * (H - 200), h: 6 + r() * 14, ph: r() * 6.28, g: r() }));
  flowers = Array.from({ length: 34 }, () => ({ x: r() * W, y: 260 + r() * 430, c: r(), ph: r() * 6.28, s: 0.7 + r() * 0.9 }));
  stones = Array.from({ length: 12 }, () => ({ x: 150 + r() * 700, y: 660 + r() * 30, w: 30 + r() * 26 }));
  reeds = Array.from({ length: 16 }, () => ({ x: 1010 + r() * 230, y: 560 + r() * 40, h: 22 + r() * 30, ph: r() * 6.28 }));
  clover = Array.from({ length: 40 }, () => ({ x: r() * W, y: 300 + r() * 400, ph: r() * 6.28 }));
}

export function drawWorld(ctx, s, time, dt) {
  const season = SEASONS[s.season];
  // distant hedge along the horizon
  ctx.fillStyle = mixLawn(season.grass, -46);
  for (let x = -40; x < W + 60; x += 46) { ctx.beginPath(); ctx.arc(x, GEO.horizon + 6, 30 + (x % 90) * 0.08, 0, 7); ctx.fill(); }
  // lawn
  const g = ctx.createLinearGradient(0, GEO.horizon, 0, H);
  g.addColorStop(0, mixLawn(season.grass, 16)); g.addColorStop(0.45, season.grass); g.addColorStop(1, mixLawn(season.grass, -34));
  ctx.fillStyle = g; ctx.fillRect(0, GEO.horizon, W, H - GEO.horizon);
  // mown stripes for texture
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 9; i++) ctx.fillRect(0, GEO.horizon + i * 26, W, 13);
  const wind = s.weather === 'breezy' ? 2.2 : 1.0;
  for (const bl of grassBlades) {
    const sway = Math.sin(time * 1.7 + bl.ph) * 2.6 * wind;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + bl.g * 0.06})`;
    ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.quadraticCurveTo(bl.x + sway * 0.5, bl.y - bl.h * 0.6, bl.x + sway, bl.y - bl.h); ctx.stroke();
  }
  for (const f of flowers) {
    const sway = Math.sin(time * 1.4 + f.ph) * 2.4 * wind;
    ctx.fillStyle = ['#f4e79a', '#eaa9c6', '#c9d9f2', '#f6c179'][Math.floor(f.c * 4)];
    ctx.beginPath(); ctx.arc(f.x + sway, f.y, 2.7 * f.s, 0, 7); ctx.fill();
    ctx.fillStyle = '#f8f0c0'; ctx.beginPath(); ctx.arc(f.x + sway, f.y, 1.1 * f.s, 0, 7); ctx.fill();
  }
  for (const cl of clover) {
    ctx.fillStyle = 'rgba(30,70,30,0.10)';
    ctx.beginPath(); ctx.arc(cl.x, cl.y, 3, 0, 7); ctx.fill();
  }
  for (const st of stones) {
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; roundedRect(ctx, st.x + 2, st.y + 6, st.w, 12, 6); ctx.fill();
    ctx.fillStyle = PALETTE.stone; roundedRect(ctx, st.x, st.y, st.w, 12, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundedRect(ctx, st.x + 4, st.y + 2, st.w - 10, 4, 2); ctx.fill();
  }
  // draw back-to-front: trees & stand behind beds
  drawTrees(ctx, s, time, wind);
  drawStand(ctx, s, time);
  for (const bed of GEO.beds) drawBed(ctx, bed, s);
  drawPond(ctx, s, time);
  drawWell(ctx, s, time);
}

function mixLawn(hex, d) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, v + d)));
  return `rgb(${c.join(',')})`;
}

export function drawBed(ctx, bed, s) {
  const tw = bed.w / 2, th = bed.h / 2;
  // contact shadow
  ctx.fillStyle = 'rgba(20,30,15,0.22)';
  roundedRect(ctx, bed.x - 4, bed.y + 6, bed.w + 18, bed.h + 16, 14); ctx.fill();
  // wooden frame with planks
  ctx.fillStyle = PALETTE.woodDark; roundedRect(ctx, bed.x - 10, bed.y - 10, bed.w + 20, bed.h + 20, 12); ctx.fill();
  ctx.fillStyle = PALETTE.wood; roundedRect(ctx, bed.x - 10, bed.y - 10, bed.w + 20, 14, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundedRect(ctx, bed.x - 4, bed.y - 8, bed.w + 8, 4, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; roundedRect(ctx, bed.x - 10, bed.y + bed.h - 2, bed.w + 20, 12, 6); ctx.fill();
  for (let x = bed.x; x < bed.x + bed.w; x += 34) {
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(x, bed.y - 10, 2, 14);
    ctx.fillRect(x, bed.y + bed.h - 4, 2, 12);
  }
  // soil tiles 2x2
  for (let i = 0; i < 4; i++) {
    const plot = s.plots[bed.id * 4 + i];
    const tx = bed.x + (i % 2) * tw, ty = bed.y + Math.floor(i / 2) * th;
    ctx.fillStyle = plot.watered ? PALETTE.soilWet : (plot.crop ? PALETTE.soilTilled : PALETTE.soilDry);
    roundedRect(ctx, tx + 3, ty + 3, tw - 6, th - 6, 8); ctx.fill();
    // speckled soil
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let k = 0; k < 14; k++) {
      const sx = tx + 8 + ((k * 37 + i * 13) % (tw - 18)), sy = ty + 8 + ((k * 53 + bed.id * 17) % (th - 18));
      ctx.fillRect(sx, sy, 2, 1.5);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    for (let f = 1; f < 3; f++) { ctx.beginPath(); ctx.moveTo(tx + 8, ty + f * th / 3 + 2); ctx.lineTo(tx + tw - 8, ty + f * th / 3 + 2); ctx.stroke(); }
    if (plot.watered) { ctx.fillStyle = 'rgba(40,26,12,0.35)'; roundedRect(ctx, tx + 3, ty + 3, tw - 6, th - 6, 8); ctx.fill(); }
  }
}

export function drawPond(ctx, s, time) {
  const p = GEO.pond;
  // bank
  ctx.fillStyle = 'rgba(70,90,60,0.55)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, p.rx + 12, p.ry + 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(p.x, p.y - 12, 8, p.x, p.y, p.rx);
  g.addColorStop(0, 'rgba(150,205,235,0.85)'); g.addColorStop(1, 'rgba(58,120,168,0.95)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, p.rx - 8, p.ry - 8, 0, 0, 7); ctx.fill();
  // shimmer bands
  for (let i = 0; i < 5; i++) {
    const y = p.y - 26 + i * 13, wfrac = 0.86 - i * 0.13;
    const x = p.x + Math.sin(time * (0.8 + i * 0.35) + i * 2) * 24;
    ctx.strokeStyle = `rgba(255,255,255,${0.34 - i * 0.05})`;
    ctx.beginPath(); ctx.moveTo(x - 38 * wfrac, y); ctx.quadraticCurveTo(x, y - 3, x + 38 * wfrac, y); ctx.stroke();
  }
  // lily pads
  for (let i = 0; i < 4; i++) {
    const lx = p.x - 44 + i * 26 + Math.sin(time * 0.6 + i) * 2, ly = p.y - 14 + i * 8;
    ctx.fillStyle = '#4c8a4a'; ctx.beginPath(); ctx.ellipse(lx, ly, 11, 6, 0.2, 0.4, 6.7); ctx.fill();
    if (i === 1) { ctx.fillStyle = '#f6cfe0'; ctx.beginPath(); ctx.arc(lx, ly - 2, 4, 0, 7); ctx.fill(); }
  }
  // reeds
  for (const r of reeds) {
    const sway = Math.sin(time * 1.5 + r.ph) * 4;
    ctx.strokeStyle = '#7fa05f'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.quadraticCurveTo(r.x + sway * 0.5, r.y - r.h * 0.6, r.x + sway, r.y - r.h); ctx.stroke();
    ctx.fillStyle = '#9a7a48'; ctx.beginPath(); ctx.ellipse(r.x + sway, r.y - r.h, 2, 5, 0.1, 0, 7); ctx.fill();
  }
  ctx.lineWidth = 1;
}

export function drawWell(ctx, s, time) {
  const w = GEO.well;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; roundedRect(ctx, w.x - 26, w.y - 2, 54, 36, 8); ctx.fill();
  ctx.fillStyle = PALETTE.stone; roundedRect(ctx, w.x - 26, w.y - 10, 52, 34, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; roundedRect(ctx, w.x - 22, w.y - 6, 44, 6, 3); ctx.fill();
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(w.x - 22, w.y - 44, 4, 40); ctx.fillRect(w.x + 18, w.y - 44, 4, 40);
  ctx.fillStyle = PALETTE.wood; ctx.beginPath(); ctx.moveTo(w.x - 34, w.y - 40); ctx.lineTo(w.x, w.y - 62); ctx.lineTo(w.x + 34, w.y - 40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#caa96a'; ctx.beginPath(); ctx.moveTo(w.x, w.y - 46); ctx.lineTo(w.x, w.y - 24 + Math.sin(time * 2) * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark; roundedRect(ctx, w.x - 9, w.y - 26 + Math.sin(time * 2) * 2, 18, 13, 3); ctx.fill();
}

// market stand: where the harvest is sold
export function drawStand(ctx, s, time) {
  const st = GEO.stand;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; roundedRect(ctx, st.x - 54, st.y + 66, 112, 16, 8); ctx.fill();
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(st.x - 48, st.y + 8, 6, 68); ctx.fillRect(st.x + 42, st.y + 8, 6, 68);
  // counter
  ctx.fillStyle = PALETTE.wood; roundedRect(ctx, st.x - 56, st.y + 44, 112, 18, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundedRect(ctx, st.x - 56, st.y + 44, 112, 5, 3); ctx.fill();
  // striped awning
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#e8dcc0' : '#c75d4f';
    ctx.beginPath(); ctx.moveTo(st.x - 60 + i * 20, st.y + 4);
    ctx.lineTo(st.x - 60 + (i + 1) * 20, st.y + 4);
    ctx.lineTo(st.x - 56 + (i + 1) * 20, st.y + 22);
    ctx.lineTo(st.x - 56 + i * 20, st.y + 22); ctx.closePath(); ctx.fill();
  }
  // jars with produce
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = 'rgba(220,235,240,0.55)'; roundedRect(ctx, st.x - 34 + i * 26, st.y + 28, 16, 18, 4); ctx.fill();
    ctx.fillStyle = ['#ffd05c', '#c96fb8', '#7fd4e8'][i];
    roundedRect(ctx, st.x - 32 + i * 26, st.y + 34, 12, 10, 3); ctx.fill();
  }
  // swinging sign
  const swing = Math.sin(time * 1.3) * 0.08;
  ctx.save(); ctx.translate(st.x, st.y - 8); ctx.rotate(swing);
  ctx.fillStyle = '#6b4d2e'; roundedRect(ctx, -34, 0, 68, 20, 4); ctx.fill();
  ctx.fillStyle = '#f4e6c4'; ctx.font = 'italic 11px Georgia, serif'; ctx.fillText('Honest Rows', -29, 14);
  ctx.restore();
}

export function drawTrees(ctx, s, time, wind = 1) {
  const season = SEASONS[s.season];
  for (const t of GEO.trees) {
    ctx.save(); ctx.translate(t.x, t.y); ctx.scale(t.s, t.s);
    // trunk
    ctx.fillStyle = '#6a4a2c'; ctx.beginPath();
    ctx.moveTo(-11, 14); ctx.lineTo(-7, -54); ctx.lineTo(7, -54); ctx.lineTo(11, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-4, -50, 3, 60);
    const leaf = season.id === 'autumn' ? '#c98a3c' : season.id === 'winter' ? '#7fae9c' : season.id === 'summer' ? '#3f7d3a' : '#5aa348';
    const lean = Math.sin(time * 0.9 + t.x) * 4 * wind;
    blob(ctx, lean, -70, 46, leaf); blob(ctx, -30 + lean, -48, 28, leaf); blob(ctx, 30 + lean, -50, 30, leaf);
    blob(ctx, lean, -88, 28, leaf);
    blob(ctx, -12 + lean, -86, 20, lighten(leaf)); blob(ctx, 16 + lean, -76, 16, lighten(leaf));
    ctx.restore();
  }
}
function blob(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function lighten(hex) { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.min(255, v + 26)); return `rgb(${c.join(',')})`; }

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { lighten, blob };
