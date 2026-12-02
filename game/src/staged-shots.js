import { CROPS_BY_ID, SEASONS, WEATHERS } from './config.js';
import { toast } from './sim.js';

const CROP_IDS = Object.keys(CROPS_BY_ID);

function fill(s, list) {
  for (let i = 0; i < s.plots.length; i++) {
    const item = list[i % list.length];
    const p = s.plots[i];
    p.crop = item[0];
    p.stage = item[1];
    p.progress = 0;
    p.watered = false;
    p.wilting = false;
  }
}

function mixedStages() {
  const list = [];
  for (let i = 0; i < 24; i++) {
    list.push([CROP_IDS[i % CROP_IDS.length], 1 + (i % 3)]);
  }
  return list;
}

function midStages() {
  const list = [];
  for (let i = 0; i < 24; i++) {
    list.push([CROP_IDS[i % CROP_IDS.length], 2 + (i % 2)]);
  }
  return list;
}

function winterMix() {
  const ids = ['frostleaf', 'rainbell', 'duskthistle', 'starfern'];
  const list = [];
  for (let i = 0; i < 24; i++) {
    list.push([ids[i % ids.length], 1 + (i % 3)]);
  }
  return list;
}

export const shots = {
  start(s, ui) {
    ui.scene = 'title';
  },

  play(s, ui) {
    ui.scene = 'garden';
    s.time = 0.34;
    s.weather = WEATHERS.clear;
    fill(s, mixedStages());
    // 4 wet tiles
    for (let i = 0; i < 4; i++) {
      s.plots[i].watered = true;
    }
    toast(s, 'Morning in the vale — the Sunpetals are ripe');
  },

  harvest(s, ui) {
    ui.scene = 'garden';
    s.time = 0.52;
    s.weather = WEATHERS.breezy;
    ui.tool = 2;
    fill(s, midStages());
    s.basket = {
      sunpetal: 6,
      moonbelle: 4,
      frostleaf: 3,
      goldberry: 2,
      starfern: 1,
    };
    toast(s, 'Basket full — press X to sell at the stand');
  },

  evening(s, ui) {
    ui.scene = 'garden';
    s.time = 0.86;
    s.weather = WEATHERS.rain;
    ui.tool = 0;
    fill(s, winterMix());
    toast(s, 'Evening rain waters the beds for you');
  },
};

export function applyShot(s, ui) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot || !shots[shot]) return;
  setTimeout(() => {
    shots[shot](s, ui);
    window.__shotReady = true;
  }, 400);
}

// auto-run: stage the requested shot once the game boots
{
  const params = new URLSearchParams(location.search);
  if (params.get('shot')) {
    setTimeout(() => {
      const g = window.game;
      if (!g) { window.__shotError = 'no window.game'; return; }
      shots[params.get('shot')](g.state, g.ui);
      window.__shotReady = true;
    }, 400);
  }
}
