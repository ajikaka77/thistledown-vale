import { W, H, TAU, rng, clamp, lerp } from './util.js';
import { SEASONS } from './config.js';

function keyColors(seasonIdx) {
  // keyframes: night, dawn, day, dusk (time anchors 0.0, 0.22, 0.55, 0.9)
  const bySeason = [
    // spring
    [['#1a2450', '#0f1838'], ['#7ab0e8', '#f4c0a0'], ['#7ec8f4', '#d8ecff'], ['#d89a6a', '#e8a87a']],
    // summer
    [['#141e3a', '#0a1024'], ['#7aa8e0', '#ffc488'], ['#5cb8f4', '#c0e4ff'], ['#d0805a', '#ffa060']],
    // autumn
    [['#241a3a', '#120c24'], ['#9a6a9a', '#ffc070'], ['#b8a8e0', '#ffe0a0'], ['#c8685a', '#ff8a50']],
    // winter
    [['#2a3a5a', '#141e34'], ['#8aa8e0', '#ffd8c0'], ['#a8c8f4', '#e8f4ff'], ['#7a9ac8', '#d8c0a0']],
  ];
  return bySeason[seasonIdx % bySeason.length];
}

function nightness(t) {
  // 0 during the day, ramps to 1 in the night around t=0 and t=1
  const dEdge = Math.min(
    Math.min(Math.abs(t - 0.0), Math.abs(t - 1.0)),
    Math.abs(t - 0.08) < 0.2 ? Math.abs(t - 0.08) : 99,
    Math.abs(t - 0.92) < 0.2 ? Math.abs(t - 0.92) : 99
  );
  return clamp(1 - dEdge * 4, 0, 1);
}

export function initSky(seed) {
  const rand = rng(seed);
  const clouds = [];
  const layers = [0.2, 0.5, 0.8];
  for (let i = 0; i < 9; i++) {
    const layer = layers[i % 3];
    clouds.push({
      x: rand() * W,
      y: 20 + rand() * 160 + layer * 120,
      s: 0.6 + rand() * 1.1,
      speed: 6 + rand() * 14,
      layer,
    });
  }
  const stars = [];
  for (let i = 0; i < 140; i++) {
    stars.push({
      x: rand() * W,
      y: rand() * 340,
      r: 0.5 + rand() * 1.3,
      a: 0.3 + rand() * 0.7,
      tw: 0.5 + rand() * 2,
      ph: rand() * TAU,
    });
  }
  return { clouds, stars };
}

export function skyColors(s) {
  const keys = keyColors(s.season);
  const t = s.time;
  // keyframes at 0.0, 0.22, 0.55, 0.9
  const anchors = [0.0, 0.22, 0.55, 0.9];
  let i = 0;
  while (i < anchors.length - 2 && t > anchors[i + 1]) i++;
  const t0 = anchors[i];
  const t1 = anchors[i + 1];
  const f = clamp((t - t0) / (t1 - t0), 0, 1);
  const e = easeInOut(f);
  const top = mix(keys[i][0], keys[i + 1][0], e);
  const bottom = mix(keys[i][1], keys[i + 1][1], e);
  return { top, bottom };
}

function mix(a, b, t) {
  return hexRGBString(lerpColor(hex(a), hex(b), t));
}

function hex(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function lerpColor(a, b, t) {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

function hexRGBString(c) {
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function sunArc(t) {
  // rises at 0.22, sets at 0.9
  const rise = 0.22;
  const set = 0.9;
  if (t < rise || t > set) return null;
  const f = (t - rise) / (set - rise);
  const ang = Math.PI * f;
  const cx = W * (0.08 + 0.84 * f);
  const cy = H * 0.9 - Math.sin(ang) * H * 0.62;
  return { cx, cy, r: 34 };
}

export function drawSky(ctx, s, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const n = nightness(s.time);
  if (n > 0.01 && s.sky.stars) {
    const t = s.time * 1000;
    for (const st of s.sky.stars) {
      const a = st.a * n * (0.6 + 0.4 * Math.sin(t * st.tw + st.ph));
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const arc = sunArc(s.time);
  if (arc) {
    const night = nightness(s.time);
    const isMoon = night > 0.5;
    const body = isMoon ? '#e8ecf2' : '#fff0c8';
    const glowCol = isMoon ? '#c8d4e8' : '#ffe8a0';

    const rg = ctx.createRadialGradient(arc.cx, arc.cy, 0, arc.cx, arc.cy, arc.r * 4);
    rg.addColorStop(0, glowCol);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(arc.cx, arc.cy, arc.r * 4, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(arc.cx, arc.cy, arc.r, 0, TAU);
    ctx.fill();

    if (isMoon) {
      // craters
      ctx.fillStyle = 'rgba(140,150,170,0.4)';
      for (const c of [
        [-0.3, -0.25, 0.22],
        [0.35, 0.2, 0.16],
        [0.1, 0.4, 0.12],
        [-0.2, 0.35, 0.1],
      ]) {
        ctx.beginPath();
        ctx.arc(arc.cx + c[0] * arc.r, arc.cy + c[1] * arc.r, arc.r * c[2], 0, TAU);
        ctx.fill();
      }
    }
  }
}

export function drawClouds(ctx, s, time, dt) {
  const raining = s.weather && s.weather.id === 'rain';
  const mult = (s.weather && s.weather.id === 'breezy') ? 2 : 1;
  const t = time * 1000;
  for (const c of s.sky.clouds) {
    c.x += c.speed * mult * (dt / 1000);
    if (c.x > W + 200) c.x = -200;
    if (c.x < -200) c.x = W + 200;
    const baseY = c.y + Math.sin(t * 0.0006 + c.layer * 2) * 8;
    const color = raining ? '#9aa0a8' : '#ffffff';
    ctx.globalAlpha = 0.5 + c.layer * 0.3;
    ctx.fillStyle = color;
    const scl = c.s;
    const nBlobs = 2 + Math.floor(c.layer * 2);
    for (let b = 0; b < nBlobs; b++) {
      const bx = c.x + (b - 1) * 38 * scl;
      const by = baseY + Math.sin(b * 1.7 + c.layer) * 8 * scl;
      const br = Math.max(6, 22 + 18 * Math.sin(b * 2.3 + c.layer * 3) * scl);
      ctx.beginPath();
      ctx.ellipse(bx, by, br * 1.4, br, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawGodRays(ctx, s, time) {
  const arc = sunArc(s.time);
  if (!arc) return;
  const t = s.time;
  const golden = clamp(1 - Math.abs(t - 0.08) / 0.06, 0, 1) +
    clamp(1 - Math.abs(t - 0.92) / 0.06, 0, 1);
  const alpha = 0.1 * clamp(golden, 0, 1);
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const rays = 6;
  for (let i = 0; i < rays; i++) {
    const ang = Math.PI + (i / rays) * Math.PI * 0.8 - Math.PI * 0.4;
    ctx.save();
    ctx.translate(arc.cx, arc.cy);
    ctx.rotate(ang);
    const grad = ctx.createLinearGradient(0, 0, W * 0.6, 0);
    grad.addColorStop(0, 'rgba(255,235,160,1)');
    grad.addColorStop(1, 'rgba(255,235,160,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(W * 0.6, -34);
    ctx.lineTo(W * 0.6, 34);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
