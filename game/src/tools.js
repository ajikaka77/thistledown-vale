// Input + tools: hit-testing beds, applying the active tool, well refill, and cursor preview.
import { W, H } from './util.js';
import { GEO, roundedRect } from './world.js';
import { water, plant, harvest, refillCan, sellAll } from './sim.js';
import { CROPS_BY_ID } from './config.js';

// ui.tool: 0 water, 1 plant, 2 harvest
export function createInput(canvas, s, ui) {
  let mx = -100, my = -100;

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mx = (e.clientX - r.left) * (W / r.width);
    my = (e.clientY - r.top) * (H / r.height);
    ui.hoverPlot = plotAt(mx, my);
    ui.cursor = { x: mx, y: my };
  });

  canvas.addEventListener('mousedown', () => {
    if (ui.scene !== 'garden') return;
    const plot = ui.hoverPlot != null && ui.hoverPlot >= 0 ? s.plots[ui.hoverPlot] : null;
    if (plot) applyTool(s, ui, plot);
    else {
      const w = GEO.well;
      if (Math.hypot(mx - w.x, my - w.y) < 60) refillCan(s);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (ui.scene !== 'garden') return;
    if (e.key === '1') ui.tool = 0;
    else if (e.key === '2') ui.tool = 1;
    else if (e.key === '3') ui.tool = 2;
    else if (e.key === 'e' || e.key === 'E') refillCan(s);
    else if (e.key === 'x' || e.key === 'X') sellAll(s);
    else if (e.key === 's' || e.key === 'S') ui.seedOpen = !ui.seedOpen;
  });
}

function applyTool(s, ui, plot) {
  if (ui.tool === 0) water(s, plot);
  else if (ui.tool === 1) plant(s, plot, ui.seedSel);
  else if (ui.tool === 2) harvest(s, plot);
}

export function plotAt(x, y) {
  for (const bed of GEO.beds) {
    if (x < bed.x || x >= bed.x + bed.w || y < bed.y || y >= bed.y + bed.h) continue;
    const col = Math.floor((x - bed.x) / (bed.w / 2));
    const row = Math.floor((y - bed.y) / (bed.h / 2));
    return bed.id * 4 + row * 2 + col;
  }
  return null;
}

export function drawCursor(ctx, s, ui) {
  const t = performance.now() / 1000;
  const idx = ui.hoverPlot;
  if (idx != null && idx >= 0) {
    const p = s.plots[idx];
    const bed = GEO.beds[p.bed];
    const tw = bed.w / 2, th = bed.h / 2;
    const tx = bed.x + (p.tile % 2) * tw;
    const ty = bed.y + Math.floor(p.tile / 2) * th;
    ctx.strokeStyle = `rgba(255,225,130,${0.65 + Math.sin(t * 5) * 0.2})`;
    ctx.lineWidth = 2;
    roundedRect(ctx, tx + 3, ty + 3, tw - 6, th - 6, 6);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  const c = ui.cursor;
  if (ui.tool === 1 && ui.seedSel) {
    const crop = CROPS_BY_ID[ui.seedSel];
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(c.x + 12, c.y + 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2416';
    ctx.beginPath();
    ctx.arc(c.x + 12, c.y + 12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (ui.tool === 2) {
    ctx.strokeStyle = 'rgba(255,215,110,0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - 9, c.y - 9, 18, 18);
    ctx.lineWidth = 1;
  }
}
