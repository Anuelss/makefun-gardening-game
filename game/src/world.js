// VERDANT's rules: beds, crops, water and soil that carry between days, the
// seed shop, the harvest basket, and the sleep that ends each day cleanly.
// Nothing here touches the canvas or the network; the renderer paints state.

import { BEDS, CROP_ORDER, CROPS, DAY_SECONDS, GARDENER, MOISTURE_DECAY, MOISTURE_FULL, MOISTURE_GROW_MIN, PATH, RAIN_CHANCE, SEASON, WEED_CHANCE } from './config.js';
import { randomPick } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_CLEAR = 8;
export const EVENT_SELL = 16;
export const EVENT_SLEEP = 32;
export const EVENT_RAIN = 64;
export const EVENT_WEEDS = 128;
export const EVENT_OVER = 256;
export const EVENT_DENIED = 512;

const BED_COUNT = BEDS.cols * BEDS.rows;

/** A bed's rectangle on the field, by index (row-major). */
export function bedRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (BEDS.h + BEDS.gapY),
    w: BEDS.w,
    h: BEDS.h,
    cx: BEDS.x + col * (BEDS.w + BEDS.gapX) + BEDS.w / 2,
    cy: BEDS.y + row * (BEDS.h + BEDS.gapY) + BEDS.h / 2,
  };
}

/** The bed under a field point, or -1. */
export function bedAtPoint(px, py) {
  for (let i = 0; i < BED_COUNT; i += 1) {
    const r = bedRect(i);
    if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
  }
  return -1;
}

/** The nearest bed to a field point, within reach, or -1. */
export function nearestBed(px, py, reach = 150) {
  let best = -1;
  let bestD = reach * reach;
  for (let i = 0; i < BED_COUNT; i += 1) {
    const r = bedRect(i);
    const dx = r.cx - px;
    const dy = r.cy - py;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

/** The sell price of one harvested crop (the star crop pays double). */
export function sellPrice(cropKey) {
  const crop = CROPS[cropKey];
  return crop.star ? crop.sell * 2 : crop.sell;
}

export function createWorld(rng) {
  const seeds = {};
  const basket = {};
  for (const key of CROP_ORDER) {
    seeds[key] = CROPS[key].startSeeds;
    basket[key] = 0;
  }
  const plots = [];
  for (let i = 0; i < BED_COUNT; i += 1) plots.push({ crop: null, stage: 0, moisture: 0, weeds: false });

  const state = {
    day: 1,
    dayTime: 0,
    coins: SEASON.startCoins,
    seeds,
    basket,
    plots,
    tool: 'water',
    seedSel: 'radish',
    gardener: { x: BEDS.x + BEDS.w / 2, y: PATH.y + PATH.h / 2, face: 1 },
    over: null,
    muted: false,
    morning: '',
    toasts: [],
    particles: [],
    stats: { planted: 0, watered: 0, harvested: 0, cleared: 0, sold: 0, earned: 0, slept: 0 },
  };

  function toast(text) {
    state.toasts.push({ text, t: 0 });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function burst(x, y, kind, n = 8) {
    for (let i = 0; i < n; i += 1) {
      const a = rng() * Math.PI * 2;
      const sp = 40 + rng() * 90;
      state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.7 + rng() * 0.4, max: 1.1, kind });
    }
  }

  function floatText(x, y, text, kind) {
    state.particles.push({ x, y, vx: 0, vy: -46, life: 1.1, max: 1.1, kind, text });
  }

  /** Plant the selected seed in a bed. Returns an event mask. */
  function plantAt(index) {
    const plot = state.plots[index];
    if (!plot || plot.crop || plot.weeds) return EVENT_DENIED;
    const crop = CROPS[state.seedSel];
    if (state.seeds[state.seedSel] <= 0) {
      toast(`No ${crop.name} seeds — buy more in the shop`);
      return EVENT_DENIED;
    }
    state.seeds[state.seedSel] -= 1;
    plot.crop = state.seedSel;
    plot.stage = 0;
    state.stats.planted += 1;
    const r = bedRect(index);
    burst(r.cx, r.cy, 'leaf', 6);
    toast(`Planted ${crop.name}`);
    return EVENT_PLANT;
  }

  /** Water a bed: its soil is wet until the next sleep carries it on. */
  function waterAt(index) {
    const plot = state.plots[index];
    if (!plot) return EVENT_DENIED;
    plot.moisture = MOISTURE_FULL;
    state.stats.watered += 1;
    const r = bedRect(index);
    burst(r.cx, r.cy - 10, 'drop', 12);
    return EVENT_WATER;
  }

  /** Harvest a mature crop into the basket. */
  function harvestAt(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return EVENT_DENIED;
    const crop = CROPS[plot.crop];
    if (plot.stage < crop.days) {
      toast(`${crop.name} is not ripe yet (${plot.stage}/${crop.days})`);
      return EVENT_DENIED;
    }
    state.basket[plot.crop] += 1;
    state.stats.harvested += 1;
    const r = bedRect(index);
    burst(r.cx, r.cy, 'spark', 10);
    floatText(r.cx, r.cy - 20, `+1 ${crop.short}`, 'text');
    plot.crop = null;
    plot.stage = 0;
    toast(`Harvested ${crop.name}`);
    return EVENT_HARVEST;
  }

  /** Clear weeds from a bed so its crop can grow again. */
  function clearAt(index) {
    const plot = state.plots[index];
    if (!plot || !plot.weeds) return EVENT_DENIED;
    plot.weeds = false;
    state.stats.cleared += 1;
    const r = bedRect(index);
    burst(r.cx, r.cy, 'leaf', 8);
    toast('Weeds cleared');
    return EVENT_CLEAR;
  }

  /** Apply the current tool to a bed. */
  function applyTool(index) {
    if (index < 0) return EVENT_DENIED;
    if (state.tool === 'plant') return plantAt(index);
    if (state.tool === 'water') return waterAt(index);
    if (state.tool === 'harvest') return harvestAt(index);
    if (state.tool === 'clear') return clearAt(index);
    return EVENT_DENIED;
  }

  /** Buy one seed of a crop from the shop. */
  function buySeed(cropKey) {
    const crop = CROPS[cropKey];
    if (state.coins < crop.cost) {
      toast(`Not enough coins for ${crop.name} seeds (${crop.cost}c)`);
      return EVENT_DENIED;
    }
    state.coins -= crop.cost;
    state.seeds[cropKey] += 1;
    state.seedSel = cropKey;
    toast(`Bought 1 ${crop.name} seed`);
    return EVENT_PLANT;
  }

  /** Sell everything in the basket. */
  function sellBasket() {
    let total = 0;
    let count = 0;
    for (const key of CROP_ORDER) {
      total += state.basket[key] * sellPrice(key);
      count += state.basket[key];
      state.basket[key] = 0;
    }
    if (count === 0) {
      toast('Basket is empty — harvest something first');
      return EVENT_DENIED;
    }
    state.coins += total;
    state.stats.sold += count;
    state.stats.earned += total;
    floatText(state.gardener.x, state.gardener.y - 40, `+${total}c`, 'gold');
    toast(`Sold ${count} crops for ${total}c`);
    return EVENT_SELL;
  }

  /** End the day: crops grow on wet, weed-free beds; soil dries; rain and
   * weeds may come; the calendar moves on. When the season ends, the game
   * is over: 150 coins by the end of day 10 wins the Harvest Festival. */
  function sleep() {
    if (state.over) return EVENT_DENIED;
    let grown = 0;
    let rained = false;
    for (const plot of state.plots) {
      if (plot.crop && !plot.weeds && plot.moisture >= MOISTURE_GROW_MIN) {
        const crop = CROPS[plot.crop];
        if (plot.stage < crop.days) { plot.stage += 1; grown += 1; }
      }
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
    }
    if (rng() < RAIN_CHANCE) {
      rained = true;
      for (const plot of state.plots) plot.moisture = MOISTURE_FULL;
    }
    let weeded = 0;
    if (rng() < WEED_CHANCE) {
      const planted = state.plots.map((p, i) => (p.crop && !p.weeds ? i : -1)).filter((i) => i >= 0);
      if (planted.length > 0) {
        state.plots[randomPick(rng, planted)].weeds = true;
        weeded = 1;
      }
    }
    state.day += 1;
    state.dayTime = 0;
    state.stats.slept += 1;
    const bits = [grown > 0 ? `🌱 ${grown} crop${grown > 1 ? 's' : ''} grew` : 'Nothing grew overnight'];
    if (rained) bits.push('🌧 Rain watered every bed');
    if (weeded) bits.push('🌿 Weeds sprouted in a bed');
    state.morning = `Day ${Math.min(state.day, SEASON.days)} — ${bits.join(' · ')}`;
    if (state.day > SEASON.days) {
      state.over = state.coins >= SEASON.goalCoins ? 'won' : 'lost';
      return EVENT_SLEEP | EVENT_OVER | (rained ? EVENT_RAIN : 0) | (weeded ? EVENT_WEEDS : 0);
    }
    return EVENT_SLEEP | (rained ? EVENT_RAIN : 0) | (weeded ? EVENT_WEEDS : 0);
  }

  /** Advance the clock, the gardener and the particles by dt seconds. */
  function step(dt, dx, dy) {
    if (state.over) return 0;
    state.dayTime += dt;
    const g = state.gardener;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy) || 1;
      g.x += (dx / len) * GARDENER.speed * dt;
      g.y += (dy / len) * GARDENER.speed * dt;
      g.face = dx < 0 ? -1 : dx > 0 ? 1 : g.face;
      g.x = Math.max(BEDS.x - 10, Math.min(BEDS.x + BEDS.cols * BEDS.w + (BEDS.cols - 1) * BEDS.gapX + 10, g.x));
      g.y = Math.max(BEDS.y - 30, Math.min(PATH.y + PATH.h - 10, g.y));
    }
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const t of state.toasts) t.t += dt;
    state.toasts = state.toasts.filter((t) => t.t < 3.2);
    if (state.dayTime >= DAY_SECONDS) return sleep();
    return 0;
  }

  function reset() {
    // Replace this state's fields in place (main.js holds this object):
    // a fresh world's inner state, not the wrapper's function keys.
    const freshState = createWorld(rng).state;
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, freshState);
  }

  return { state, plantAt, waterAt, harvestAt, clearAt, applyTool, buySeed, sellBasket, sleep, step, reset, toast };
}
