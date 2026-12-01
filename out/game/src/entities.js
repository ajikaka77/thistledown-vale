import { W, H, TAU, rng } from './util.js';

const HORIZON = 0.52 * H;

function isDusk(time) {
  return time > 0.8 || time < 0.24;
}

export function initEntities(seed) {
  const rand = rng(seed);
  const bugs = [];
  for (let i = 0; i < 14; i++) {
    const isButterfly = rand() < 2 / 3;
    bugs.push({
      type: isButterfly ? 'butterfly' : 'bee',
      x: 80 + rand() * (W - 160),
      y: 260 + rand() * (H - 400),
      tx: 80 + rand() * (W - 160),
      ty: 260 + rand() * (H - 400),
      speed: isButterfly ? 30 + rand() * 40 : 50 + rand() * 40,
      ph: rand() * TAU,
      wing: 0.4 + rand() * 0.6,
      color: isButterfly
        ? ['#ff8a8a', '#ffd166', '#b6e3f4', '#d4ff4a', '#f4a261'][Math.floor(rand() * 5)]
        : '#3a3a2a',
      size: isButterfly ? 3.5 + rand() * 3 : 2.5 + rand() * 1.5,
    });
  }
  const birds = [];
  for (let i = 0; i < 5; i++) {
    birds.push({
      x: rand() * W,
      y: 40 + rand() * 120,
      speed: 40 + rand() * 50,
      dir: rand() < 0.5 ? -1 : 1,
      ph: rand() * TAU,
      size: 5 + rand() * 4,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 26; i++) {
    fireflies.push({
      x: rand() * W,
      y: HORIZON + rand() * (H - HORIZON - 60),
      ph: rand() * TAU,
      sp: 0.8 + rand() * 1.6,
      r: 1.5 + rand() * 1.5,
    });
  }
  return { bugs, birds, fireflies };
}

export function updateEntities(dt, s) {
  const secs = dt / 1000;
  const rand = s._rand;
  for (const b of s.entities.bugs) {
    const dx = b.tx - b.x;
    const dy = b.ty - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 12 || rand() < 0.002) {
      b.tx = 80 + rand() * (W - 160);
      b.ty = 260 + rand() * (H - 400);
    }
    if (d > 0.001) {
      b.x += (dx / d) * b.speed * secs;
      b.y += (dy / d) * b.speed * secs;
    }
    b.ph += secs * 6;
    b.y += Math.sin(b.ph) * 0.2;
  }
  for (const bird of s.entities.birds) {
    bird.x += bird.speed * bird.dir * secs;
    bird.y += Math.sin(bird.ph + bird.x * 0.02) * 0.4;
    bird.ph += secs * 4;
    if (bird.dir > 0 && bird.x > W + 40) bird.x = -40;
    if (bird.dir < 0 && bird.x < -40) bird.x = W + 40;
  }
  for (const f of s.entities.fireflies) {
    f.ph += secs * f.sp;
    f.x += Math.sin(f.ph) * 8 * secs;
    f.y += Math.cos(f.ph * 1.3) * 6 * secs;
  }
}

export function drawEntities(ctx, s, time) {
  for (const b of s.entities.bugs) {
    const flap = Math.sin(b.ph) * b.wing;
    if (b.type === 'butterfly') {
      ctx.save();
      ctx.translate(b.x, b.y);
      const wl = b.size * 2.4;
      const wh = b.size * 1.6;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(-wl * 0.5, 0, wl * (0.5 + flap * 0.3), wh, -flap * 0.6, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(wl * 0.5, 0, wl * (0.5 + flap * 0.3), wh, flap * 0.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3a3a2a';
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size * 0.7, b.size * 1.1, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(b.x, b.y);
      const bs = b.size;
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-bs, -bs, bs * 0.9, bs * 0.5, -0.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bs, -bs, bs * 0.9, bs * 0.5, 0.5, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.ellipse(0, 0, bs * 1.1, bs * 1.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3a3a2a';
      ctx.fillRect(-bs * 1.1, -bs * 0.4, bs * 2.2, bs * 0.8);
      ctx.beginPath();
      ctx.arc(bs * 1.2, 0, bs * 0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  for (const bird of s.entities.birds) {
    const flap = Math.sin(bird.ph) * 0.5;
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bird.x - bird.size, bird.y + flap * bird.size);
    ctx.quadraticCurveTo(bird.x - bird.size * 0.4, bird.y - bird.size * 0.5, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + bird.size * 0.4, bird.y - bird.size * 0.5, bird.x + bird.size, bird.y + flap * bird.size);
    ctx.stroke();
  }
  if (isDusk(time)) {
    for (const f of s.entities.fireflies) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(f.ph));
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4);
      g.addColorStop(0, `rgba(255, 240, 120, ${a})`);
      g.addColorStop(1, 'rgba(255, 240, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 250, 180, ${a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
  }
}
