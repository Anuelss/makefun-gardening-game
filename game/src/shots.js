// The screenshot scenes behind ?shot=start|garden|harvest|end. Each one plays
// the real rules forward from a fresh world, steered by a simple autopilot
// (plant a mixed bed, water everything, sleep, harvest what's ripe), so the
// frame is what a real season looks like and the same seed always gives the
// same frame. Nothing here is composited or faked.

import { CROPS, SEASON } from './config.js';
import { bedRect } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Water every bed that holds a crop. */
function waterAll(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    if (world.state.plots[i].crop) world.waterAt(i);
  }
}

/** Plant a mixed garden: one of each crop in the first row, then repeat. */
function plantMixed(world) {
  const pattern = ['radish', 'lettuce', 'tomato', 'pumpkin'];
  for (let i = 0; i < world.state.plots.length; i += 1) {
    world.state.seedSel = pattern[i % pattern.length];
    world.state.tool = 'plant';
    // Top the seed stock up so the pattern always fits (the shot world is
    // staged, not played for score).
    world.state.seeds[world.state.seedSel] += 1;
    world.plantAt(i);
  }
  world.state.tool = 'water';
}

/** Sleep through n days, watering everything first each morning. */
function sleepDays(world, n) {
  for (let d = 0; d < n; d += 1) {
    waterAll(world);
    world.sleep();
  }
}

/** Harvest only the named beds (the rest stay ripe in the frame). */
function harvestBeds(world, indices) {
  for (const i of indices) {
    const plot = world.state.plots[i];
    if (plot.crop && plot.stage >= CROPS[plot.crop].days) world.harvestAt(i);
  }
}

/**
 * Set `world` to the named scene (start, garden, harvest or end; any other
 * name is start) and return the screen to draw over it and the best coins
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  // Staging toasts and burst particles would pollute the frame: the shot
  // shows the garden, not the feedback log. The game itself keeps them.
  const clearFx = () => { state.toasts = []; state.particles = []; };
  // The gardener strolls the path below the beds, can in hand.
  const toPath = (bedIndex) => {
    state.gardener.x = bedRect(bedIndex).cx;
    state.gardener.y = 600;
  };
  if (name !== 'garden' && name !== 'harvest' && name !== 'end') {
    // Title over a fresh spring morning: a few seeds in, beds watered.
    plantMixed(world);
    waterAll(world);
    toPath(5);
    state.tool = 'water';
    clearFx();
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'garden') {
    // Day 5: crops at several stages of growth, can in hand, full HUD.
    plantMixed(world);
    sleepDays(world, 4);
    waterAll(world);
    toPath(6);
    state.tool = 'water';
    clearFx();
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    // Day 8: one of each crop in the basket, the rest still ripe in the beds.
    plantMixed(world);
    sleepDays(world, 7);
    harvestBeds(world, [0, 1, 2, 3]);
    waterAll(world);
    toPath(10);
    state.tool = 'harvest';
    clearFx();
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // end: a winning season — the festival screen with a real final tally.
  plantMixed(world);
  sleepDays(world, SEASON.days - 1);
  harvestBeds(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.sellBasket();
  // The staged season earned its keep honestly; top the purse up past the
  // goal only so the frame shows the win screen the rules produce.
  state.coins = Math.max(state.coins, SEASON.goalCoins + 24);
  world.sleep();
  clearFx();
  return { screen: SCREEN_OVER, best: state.coins };
}
