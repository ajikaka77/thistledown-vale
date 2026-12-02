import { W, H, TAU, rng, clamp, lerp, easeInOut } from './util.js';
import { CROPS_BY_ID } from './config.js';
import { newState, advanceTime } from './sim.js';
import { initSky, skyColors, drawSky, drawClouds, drawGodRays } from './sky.js';
import { GEO, initWorld, drawWorld, drawTrees, drawStand, drawBed, drawPond, drawWell, roundedRect } from './world.js';
import { drawPlant } from './plants.js';
import { initEntities, updateEntities, drawEntities } from './entities.js';
import { initWeather, updateWeather, drawWeather } from './weather.js';
import { hudTick, drawHUD } from './hud.js';
import { createInput, drawCursor } from './tools.js';
import { sfxWater, sfxPlant, sfxHarvest, sfxCoin } from './audio.js';

let canvasCtx = null;

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvasCtx = ctx;
  canvas.width = W;
  canvas.height = H;

  const seedParam = new URLSearchParams(location.search).get('seed');
  const seed = seedParam ? Number(seedParam) : 12345;

  const ui = {
    tool: 0,
    seedSel: 'sunpetal',
    seedOpen: false,
    scene: 'title',
    titleT: 0,
    panelAnim: 0,
    coinPop: 0,
    coinPopV: 0,
    hoverPlot: -1,
    cursor: { x: 0, y: 0 },
  };

  const s = newState(seed);
  s.ui = ui;
  s.sky = initSky(seed + 1);
  s.world = initWorld(seed + 2);
  s.entities = initEntities(seed + 3);
  s.weatherFx = initWeather(seed + 4);

  function seedCrop() {
    return CROPS_BY_ID[ui.seedSel];
  }

  function apply(action, plotIdx) {
    const plot = plotIdx >= 0 ? s.plots[plotIdx] : null;
    if (action === 'water') {
      if (plot && waterS(plot)) return true;
    } else if (action === 'plant') {
      if (plot && plantS(plot)) return true;
    } else if (action === 'harvest') {
      if (plot && harvestS(plot)) return true;
    }
    return false;
  }

  function waterS(plot) {
    if (!plot.crop || plot.watered || s.canWater <= 0) return false;
    plot.watered = true;
    plot.wilting = false;
    s.canWater--;
    sfxWater();
    return true;
  }

  function plantS(plot) {
    if (plot.crop || (s.seedStock[ui.seedSel] || 0) <= 0) return false;
    plot.crop = ui.seedSel;
    plot.stage = 0;
    plot.progress = 0;
    plot.watered = false;
    plot.wilting = false;
    s.seedStock[ui.seedSel]--;
    sfxPlant();
    return true;
  }

  function harvestS(plot) {
    if (!plot.crop || plot.stage < 3) return false;
    const count = inSeason(plot.crop) ? 1 + (s._rand() < 0.5 ? 1 : 0) : 1;
    s.basket[plot.crop] = (s.basket[plot.crop] || 0) + count;
    plot.crop = null;
    plot.stage = 0;
    plot.progress = 0;
    plot.watered = false;
    plot.wilting = false;
    sfxHarvest();
    return true;
  }

  function inSeason(id) {
    const crop = CROPS_BY_ID[id];
    return crop && crop.seasons.includes(['spring', 'summer', 'autumn', 'winter'][s.season]);
  }

  const input = createInput(canvas, s, ui);
  const game = { state: s, ui, seedCrop, apply };
  window.game = game;

  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;

  function loop(now) {
    const dt = Math.min(now - last, 250);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    render(dt);
    requestAnimationFrame(loop);
  }

  function update(dt) {
    ui.titleT += dt / 1000;
    if (ui.scene === 'title') return;
    const prevCoins = s.coins;
    advanceTime(s, dt);
    updateEntities(dt, s);
    updateWeather(dt, s);
    hudTick(dt, s, prevCoins);
    if (s.coins > prevCoins) sfxCoin();
  }

  function render(dt) {
    ctx.clearRect(0, 0, W, H);
    const sky = skyColors(s);
    drawSky(ctx, s, sky);
    drawClouds(ctx, s, performance.now() / 1000, dt);
    drawGodRays(ctx, s, s.time);

    // horizon hills
    const hill = ctx.createLinearGradient(0, GEO.horizon - 120, 0, GEO.horizon);
    hill.addColorStop(0, 'rgba(120,160,110,0.0)');
    hill.addColorStop(1, 'rgba(90,130,90,0.35)');
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(0, GEO.horizon);
    for (let x = 0; x <= W; x += 8) {
      const y = GEO.horizon - 30 - Math.sin(x * 0.008) * 18 - Math.sin(x * 0.02) * 8;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, GEO.horizon);
    ctx.closePath();
    ctx.fill();

    drawWorld(ctx, s, s.time, dt);
    drawTrees(ctx, s, s.time);
    drawStand(ctx, s, s.time);
    for (const bed of GEO.beds) {
      drawBed(ctx, bed, s);
    }
    // plants in bed order
    for (let i = 0; i < s.plots.length; i++) {
      const p = s.plots[i];
      if (!p.crop) continue;
      const bed = GEO.beds[p.bed];
      const tw = bed.w / 2, th = bed.h / 2;
      const cx = bed.x + (p.tile % 2) * tw + tw / 2;
      const cy = bed.y + Math.floor(p.tile / 2) * th + th * 0.72;
      drawPlant(ctx, p, cx, cy, s.time, (s.weather && s.weather.wind) || 0);
    }
    drawPond(ctx, s, s.time);
    drawWell(ctx, s, s.time);
    drawEntities(ctx, s, s.time);
    drawWeather(ctx, s);

    // warm haze + vignette grade
    const haze = ctx.createLinearGradient(0, 0, 0, H);
    haze.addColorStop(0, 'rgba(255,180,90,0.06)');
    haze.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    haze.addColorStop(1, 'rgba(40,20,10,0.10)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, W, H);
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(20,10,5,0.35)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    if (ui.scene === 'title') {
      drawTitle(ctx);
    } else {
      drawHUD(ctx, s);
      drawCursor(ctx, s, ui);
      drawWateringCan(ctx, ui.cursor.x, ui.cursor.y, 0.9, 0.5, s.time);
    }
  }

  function drawTitle(ctx) {
    ctx.fillStyle = '#f4ead2';
    ctx.font = '64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Thistledown Vale', W / 2, H / 2 - 40);
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.85)';
    ctx.fillText('a quiet garden, four seasons deep', W / 2, H / 2 + 20);
    const pulse = 0.5 + 0.5 * Math.sin(ui.titleT * 2.5);
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffd76e';
    ctx.fillText('click to open the gate', W / 2, H / 2 + 70);
    ctx.globalAlpha = 1;
  }

  canvas.addEventListener('click', () => {
    if (ui.scene === 'title') ui.scene = 'garden';
  });

  requestAnimationFrame(loop);
}

boot();

export function drawWateringCan(cx, cy, tilt, pour, t) {
  const scale = 1.25;
  const ctx = canvasCtx;
  if (!ctx) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);

  // hand grip circle
  ctx.strokeStyle = '#5a3f26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-14, -26, 9, 0, TAU);
  ctx.stroke();

  // body
  ctx.fillStyle = '#8a6a42';
  roundedRect(ctx, -20, -18, 40, 30, 5);
  ctx.fill();
  // ribs
  ctx.strokeStyle = '#5a3f26';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-20 + i * 14, -18);
    ctx.lineTo(-20 + i * 14, 12);
    ctx.stroke();
  }
  // spout arc + rose
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.quadraticCurveTo(34, -8, 36, -20);
  ctx.stroke();
  ctx.fillStyle = '#7c5a38';
  ctx.beginPath();
  ctx.ellipse(36, -22, 6, 4, 0, 0, TAU);
  ctx.fill();

  // pour droplets
  if (pour > 0) {
    ctx.fillStyle = '#5a9ad4';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const dx = Math.cos(a) * 16;
      const dy = Math.sin(a) * 16;
      ctx.beginPath();
      ctx.arc(38 + dx * pour, -18 + dy * pour, 2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
