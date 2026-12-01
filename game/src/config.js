// VERDANT — every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds of daylight before the day ends on its own (Enter sleeps early). */
export const DAY_SECONDS = 75;

/** One season: 10 days of Spring. The goal is the Harvest Festival. */
export const SEASON = { name: 'Spring', days: 10, goalCoins: 150, startCoins: 30 };

/** Chance (0-1) of overnight rain watering every bed, rolled at each sleep. */
export const RAIN_CHANCE = 0.25;
/** Chance (0-1) that weeds sprout on one random planted bed each morning. */
export const WEED_CHANCE = 0.2;

/** Moisture a plot loses at each sleep; growth needs at least this much. */
export const MOISTURE_DECAY = 40;
export const MOISTURE_GROW_MIN = 30;
/** Watering a bed sets its moisture to this. */
export const MOISTURE_FULL = 100;

/** The garden beds: 4 columns x 3 rows. */
export const BEDS = { cols: 4, rows: 3, x: 32, y: 100, w: 192, h: 142, gapX: 14, gapY: 14 };
/** The strip below the beds where the gardener strolls. */
export const PATH = { x: 32, y: 566, w: 808, h: 74 };
export const PANEL = { x: 872, y: 100, w: 376, h: 540 };
export const TOPBAR = { h: 88 };

export const GARDENER = { radius: 20, speed: 300 };

/** Crops. days = watered sleeps to mature. star = the season's star crop, worth 2x. */
export const CROPS = {
  radish: { key: 'radish', name: 'Crimson Radish', short: 'Radish', cost: 3, days: 2, sell: 8, startSeeds: 4, star: false },
  lettuce: { key: 'lettuce', name: 'Butter Lettuce', short: 'Lettuce', cost: 5, days: 3, sell: 14, startSeeds: 3, star: false },
  tomato: { key: 'tomato', name: 'Sun Tomato', short: 'Tomato', cost: 8, days: 4, sell: 24, startSeeds: 2, star: true },
  pumpkin: { key: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin', cost: 12, days: 6, sell: 40, startSeeds: 1, star: false },
};
export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'pumpkin'];

/** Tools. plant uses the selected seed; water carries the can. */
export const TOOLS = {
  plant: { key: 'plant', name: 'Plant seeds', hotkey: '1' },
  water: { key: 'water', name: 'Watering can', hotkey: '5' },
  harvest: { key: 'harvest', name: 'Harvest', hotkey: '6' },
  clear: { key: 'clear', name: 'Clear weeds', hotkey: '7' },
};

export const PALETTE = {
  sky: '#bfe3a8',
  grass: '#7cb35a',
  grassDark: '#6aa84e',
  path: '#d9c08a',
  fence: '#8a6b45',
  soil: '#6b4a2f',
  soilWet: '#4a3220',
  soilDry: '#8a6a45',
  bedEdge: '#54381f',
  sprout: '#7ed957',
  leaf: '#3f9e3a',
  leafDark: '#2f7d2c',
  radish: '#d6336c',
  lettuce: '#a8d94e',
  tomato: '#e2483d',
  pumpkin: '#f28c28',
  panel: '#fff8e7',
  panelEdge: '#c9b183',
  ink: '#2e2a1e',
  muted: '#6f6a58',
  gold: '#f2c94c',
  water: '#4fc3f7',
  red: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season result is kept between visits (this browser only). */
export const BEST_KEY = 'verdant.bestCoins';
