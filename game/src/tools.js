// Input + tools: hit-testing tiles, applying can/seeds/basket, cursor preview, keyboard shortcuts
import { W, H } from './util.js';
import { GEO, roundedRect } from './world.js';
import { plant, water, harvest, refillCan, sellAll, buySeed } from './sim.js';
import { CROPS_BY_ID } from './config.js';

export function createInput(canvas, s, ui) {
  const state = { mx: -100, my: -100, hoverPlot: null };
  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    state.mx = (e.clientX - r.left) * (W / r.width);
    state.my = (e.clientY - r.top) * (H / r.height);
    state.hoverPlot = plotAt(state.mx, state.my);
    ui.hoverPlot = state.hoverPlot;
    ui.cursor = { x: state.mx, y: state.my };
  });
  canvas.addEventListener('mousedown', e => {
    if (ui.scene && ui.scene !== 'garden') return;
    if (state.hoverPlot != null) applyTool(s, ui, state.hoverPlot);
    else {
      const w = GEO.well;
      if (Math.hypot(state.mx - w.x, state.my - (w.y - 10)) < 60) refillCan(s);
    }
  });
  window.addEventListener('keydown', e => {
    if (ui.scene && ui.scene !== 'garden') return;
    if (e.key >= '1' && e.key <= '3') ui.tool = +e.key - 1;
    if (e.key === 'e' || e.key === 'E') refillCan(s);
    if (e.key === 's' || e.key === 'S') ui.seedOpen = !ui.seedOpen;
    if (e.key === 'x' || e.key === 'X') sellAll(s);
    if (ui.seedOpen && e.key >= '1' && e.key <= '9') ui.seedSel = Object.keys(s.seedStock)[+e.key - 1] ?? ui.seedSel;
  });
  return state;
}

export function plotAt(x, y) {
  for (const bed of GEO.beds) {
    if (x >= bed.x && x < bed.x + bed.w && y >= bed.y && y < bed.y + bed.h) {
      const i = Math.floor((x - bed.x) / (bed.w / 2)) + Math.floor((y - bed.y) / (bed.h / 2)) * 2;
      return bed.id * 4 + i;
    }
  }
  return null;
}

export function applyTool(s, ui, plotIndex) {
  const p = s.plots[plotIndex];
  if (ui.tool === 0) water(s, p);
  else if (ui.tool === 1) plant(s, p, ui.seedSel);
  else if (ui.tool === 2) harvest(s, p);
}

// hover highlight + ghost of the selected seed (called as drawCursor(ctx, s, ui))
export function drawCursor(ctx, s, ui, time = performance.now() / 1000) {
  if (ui.hoverPlot != null && ui.hoverPlot >= 0) {
    const p = s.plots[ui.hoverPlot];
    const bed = GEO.beds[p.bed];
    const i = p.tile;
    const tw = bed.w / 2, th = bed.h / 2;
    const tx = bed.x + (i % 2) * tw, ty = bed.y + Math.floor(i / 2) * th;
    ctx.strokeStyle = `rgba(255,225,130,${0.7 + Math.sin(time * 5) * 0.2})`;
    ctx.lineWidth = 2; roundedRect(ctx, tx + 3, ty + 3, tw - 6, th - 6, 6); ctx.stroke(); ctx.lineWidth = 1;
  }
  if (ui.tool === 1 && ui.seedSel) {
    const c = CROPS_BY_ID[ui.seedSel];
    ctx.fillStyle = c.bloom; ctx.beginPath(); ctx.arc(ui.cursor.x + 12, ui.cursor.y + 12, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c2416'; ctx.beginPath(); ctx.arc(ui.cursor.x + 12, ui.cursor.y + 12, 3, 0, 7); ctx.fill();
  } else if (ui.tool === 0) {
    // no extra ring: the can itself is the cursor
  } else if (ui.tool === 2) {
    ctx.strokeStyle = 'rgba(255,210,90,0.9)';
    ctx.strokeRect(ui.cursor.x - 9, ui.cursor.y - 9, 18, 18);
  }
}
