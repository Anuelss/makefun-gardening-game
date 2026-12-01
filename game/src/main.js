// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and season over.
//
// ?seed=N fixes the rain and weed rolls. ?shot=start|garden|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { bedAtPoint, createWorld, EVENT_CLEAR, EVENT_DENIED, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SELL, EVENT_SLEEP, EVENT_WATER, nearestBed } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, ACTION_SLEEP, createInput } from './input.js';
import { createAudio } from './audio.js';
import { SLEEP_BTN, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer, panelHit } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
// The backing store must match the window, or the canvas stretches blurry.
// Assigning canvas.width clears the bitmap even when the value is unchanged,
// so only assign when the size really changed.
function fitCanvas() {
  if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  // Repaint every frame: a resize (e.g. the screenshot driver's metrics
  // override) clears the canvas, and the frame must be there when the
  // screenshot lands, whenever that is.
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, null);
    painted += 1;
    if (painted >= 2) window.__shotReady = true;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The debug handle the playtest drives: state, screen and tool, nothing else.
  window.__verdant = {
    state: () => world.state,
    screen: () => screen,
    tool: () => world.state.tool,
    best: () => best,
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playSound(events) {
    if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_SELL) audio.coin();
    else if (events & EVENT_SLEEP) audio.sleep();
    else if (events & EVENT_CLEAR) audio.plant();
    else if (events & EVENT_DENIED) audio.denied();
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Spring, day 1. Plant, water and harvest to 150 coins.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(world.state.over === 'won'
      ? `Harvest Festival! You finished with ${world.state.coins} coins.`
      : `The season ends. You finished with ${world.state.coins} coins.`);
  }

  function useToolAt(px, py) {
    const bed = bedAtPoint(px, py);
    if (bed < 0) return;
    const events = world.applyTool(bed);
    playSound(events);
    if (events & EVENT_OVER) endSeason();
  }

  function useToolHere() {
    const g = world.state.gardener;
    const bed = nearestBed(g.x, g.y);
    if (bed < 0) return;
    const events = world.applyTool(bed);
    playSound(events);
    if (events & EVENT_OVER) endSeason();
  }

  function sleepDay() {
    const events = world.sleep();
    playSound(events);
    if (events & EVENT_OVER) endSeason();
    else announce(`Day ${world.state.day}. ${world.state.morning}`);
  }

  function sellAll() {
    const events = world.sellBasket();
    playSound(events);
  }

  function routeClick(p) {
    const hit = panelHit(p.x, p.y);
    if (hit) {
      audio.unlock();
      if (hit.action === 'tool') world.state.tool = hit.tool;
      else if (hit.action === 'seed') {
        world.state.seedSel = hit.crop;
        world.state.tool = 'plant';
      } else if (hit.action === 'buy') playSound(world.buySeed(hit.crop));
      else if (hit.action === 'sell') sellAll();
      return;
    }
    if (p.x >= SLEEP_BTN.x && p.x < SLEEP_BTN.x + SLEEP_BTN.w && p.y >= SLEEP_BTN.y && p.y < SLEEP_BTN.y + SLEEP_BTN.h) {
      audio.unlock();
      if (screen === SCREEN_PLAY) sleepDay();
      return;
    }
    audio.unlock();
    if (screen === SCREEN_PLAY) useToolAt(p.x, p.y);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
      announce(world.state.muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const seedKey = input.seedKey();
    if (seedKey) {
      world.state.seedSel = seedKey;
      world.state.tool = 'plant';
    }
    const toolKey = input.toolKey();
    if (toolKey) world.state.tool = toolKey;
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      useToolHere();
    }
    if (actions & ACTION_SLEEP) sleepDay();
    if (actions & ACTION_SELL) sellAll();
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const dir = input.direction();
    const events = world.step(STEP, dir.dx, dir.dy);
    if (events & EVENT_OVER) endSeason();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    for (const p of input.takeClicks()) routeClick(p);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, input.mouse());
  }

  // Leaving the tab pauses a running game rather than letting daylight burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('VERDANT, a season in the garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
