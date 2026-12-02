import { rng } from './util.js';
import { CROPS, CROPS_BY_ID, SEASONS, WEATHERS, TIME } from './config.js';

const WEATHER_LIST = Object.values(WEATHERS);

function inSeason(cropId, seasonIdx) {
  const crop = CROPS_BY_ID[cropId];
  return crop && crop.seasons.includes(SEASONS[seasonIdx].id);
}

function rollWeather(s) {
  let total = 0;
  for (const w of WEATHER_LIST) total += w.weight;
  let r = s._rand() * total;
  for (const w of WEATHER_LIST) {
    r -= w.weight;
    if (r <= 0) {
      s.weather = w;
      return s.weather;
    }
  }
  s.weather = WEATHER_LIST[WEATHER_LIST.length - 1];
  return s.weather;
}

export function newState(seed) {
  const plots = [];
  for (let bed = 0; bed < 6; bed++) {
    for (let tile = 0; tile < 4; tile++) {
      plots.push({
        bed,
        tile,
        crop: null,
        stage: 0,
        progress: 0,
        watered: false,
        wilting: false,
      });
    }
  }
  const s = {
    plots,
    day: 1,
    dayOfSeason: 1,
    season: 0,
    time: 0.32,
    coins: 45,
    weather: null,
    canWater: 4,
    canMax: 6,
    seedStock: {
      sunpetal: 4,
      moonbelle: 2,
      rainbell: 3,
      duskthistle: 2,
      emberroot: 2,
      frostleaf: 2,
      goldberry: 1,
      hollowgourd: 1,
      starfern: 1,
    },
    basket: {},
    toasts: [],
    ledger: { cropsSold: 0, seedsBought: 0, totalEarned: 0, totalSpent: 0 },
    _rand: rng(seed),
  };
  rollWeather(s);
  return s;
}

export function nextDay(s) {
  s.day++;
  s.dayOfSeason++;
  if (s.dayOfSeason > SEASONS[s.season].days) {
    s.dayOfSeason = 1;
    s.season = (s.season + 1) % SEASONS.length;
  }
  const raining = s.weather.id === 'rain';
  for (const p of s.plots) {
    if (!p.crop) continue;
    const crop = CROPS_BY_ID[p.crop];
    const watered = p.watered || raining;
    if (watered) {
      const mult = inSeason(p.crop, s.season) ? 1 : 0.5;
      p.progress += crop.pay * mult;
      p.watered = false;
    } else {
      p.wilting = true;
    }
    if (p.progress >= 1 && p.stage < 3) {
      p.stage++;
      p.progress = 0;
    }
  }
  rollWeather(s);
  s.canWater = s.canMax;
}

export function advanceTime(s, dt) {
  s.time += dt / 1000 / TIME.DAY_SECONDS;
  while (s.time >= 1) {
    s.time -= 1;
    nextDay(s);
  }
  return s;
}

export function plant(s, plot, cropId) {
  if (!plot || plot.crop || !(cropId in CROPS_BY_ID)) return false;
  if ((s.seedStock[cropId] || 0) <= 0) return false;
  plot.crop = cropId;
  plot.stage = 0;
  plot.progress = 0;
  plot.watered = false;
  plot.wilting = false;
  s.seedStock[cropId]--;
  s.ledger.seedsBought++;
  return true;
}

export function water(s, plot) {
  if (!plot || !plot.crop || plot.watered || s.canWater <= 0) return false;
  plot.watered = true;
  plot.wilting = false;
  s.canWater--;
  return true;
}

export function refillCan(s) {
  s.canWater = s.canMax;
  return s.canWater;
}

export function harvest(s, plot) {
  if (!plot || !plot.crop || plot.stage < 3) return null;
  const crop = CROPS_BY_ID[plot.crop];
  const inS = inSeason(plot.crop, s.season);
  const count = inS ? 1 + (s._rand() < 0.5 ? 1 : 0) : 1;
  s.basket[plot.crop] = (s.basket[plot.crop] || 0) + count;
  s.ledger.cropsSold += count;
  plot.crop = null;
  plot.stage = 0;
  plot.progress = 0;
  plot.watered = false;
  plot.wilting = false;
  return count;
}

export function sellAll(s) {
  let gained = 0;
  for (const id of Object.keys(s.basket)) {
    const crop = CROPS_BY_ID[id];
    const value = (s.basket[id] || 0) * crop.sell;
    s.coins += value;
    s.ledger.totalEarned += value;
    gained += value;
  }
  s.basket = {};
  return gained;
}

export function buySeed(s, id, n = 1) {
  const crop = CROPS_BY_ID[id];
  if (!crop) return 0;
  n = Math.max(0, Math.floor(n));
  const cost = crop.cost * n;
  if (cost > s.coins) return 0;
  s.coins -= cost;
  s.seedStock[id] = (s.seedStock[id] || 0) + n;
  s.ledger.seedsBought += n;
  s.ledger.totalSpent += cost;
  return n;
}

export function toast(s, text) {
  s.toasts.push({ text, birth: performance.now() });
  while (s.toasts.length > 4) s.toasts.shift();
  return s.toasts;
}
