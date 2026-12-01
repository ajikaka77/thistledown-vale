import { W, H, TAU, rng } from './util.js';
import { WEATHERS } from './config.js';

export function initWeather(seed) {
  const rand = rng(seed);
  const drops = [];
  for (let i = 0; i < 170; i++) {
    drops.push({
      x: rand() * W,
      y: rand() * H,
      len: 8 + rand() * 12,
      sp: 700 + rand() * 500,
      ph: rand() * TAU,
    });
  }
  const splashes = [];
  const cloudShadows = [];
  for (let i = 0; i < 5; i++) {
    cloudShadows.push({
      x: rand() * W,
      y: rand() * H,
      rx: 120 + rand() * 160,
      ry: 30 + rand() * 30,
      speed: 8 + rand() * 12,
      dir: rand() < 0.5 ? -1 : 1,
      alpha: 0.12 + rand() * 0.1,
    });
  }
  return { drops, splashes, cloudShadows };
}

export function updateWeather(dt, s) {
  const secs = dt / 1000;
  const raining = s.weather && s.weather.id === 'rain';
  const shadow = s.weather && s.weather.id !== 'clear';
  for (const d of s.weatherFx.drops) {
    if (raining) {
      d.y += d.sp * secs;
      d.x -= 40 * secs;
      if (d.y > H + d.len) {
        d.y = -20;
        d.x = (d.x + 40 * (H / d.sp)) % W;
        // spawn ground splash
        if (d.y > H - 30) {
          s.weatherFx.splashes.push({ x: d.x, y: H - 4, t: 0, r: 2 + rand() * 3 });
        }
        if (s.weatherFx.splashes.length > 40) s.weatherFx.splashes.shift();
      }
    }
  }
  for (const sp of s.weatherFx.splashes) {
    sp.t += dt;
    sp.r += 0.06;
  }
  s.weatherFx.splashes = s.weatherFx.splashes.filter((sp) => sp.t < 500);
  for (const c of s.weatherFx.cloudShadows) {
    c.x += c.speed * c.dir * secs;
    if (c.dir > 0 && c.x > W + c.rx) c.x = -c.rx;
    if (c.dir < 0 && c.x < -c.rx) c.x = W + c.rx;
  }
}

export function drawWeather(ctx, s) {
  const raining = s.weather && s.weather.id === 'rain';
  const shadow = s.weather && s.weather.id !== 'clear';
  if (shadow) {
    for (const c of s.weatherFx.cloudShadows) {
      ctx.globalAlpha = c.alpha;
      ctx.fillStyle = '#20303a';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (raining) {
    ctx.strokeStyle = 'rgba(200,215,235,0.5)';
    ctx.lineWidth = 1.5;
    for (const d of s.weatherFx.drops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + 2, d.y + d.len);
      ctx.stroke();
    }
    for (const sp of s.weatherFx.splashes) {
      ctx.strokeStyle = 'rgba(200,220,240,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.4, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,80,110,0.12)';
    ctx.fillRect(0, 0, W, H);
  }
}
