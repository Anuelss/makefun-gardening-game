// Keyboard and mouse for VERDANT: WASD/arrows move the gardener, number keys
// pick a tool or a seed, Space uses the tool on the nearest bed, Enter sleeps,
// C sells the basket, P pauses, M mutes. Clicks are reported in field
// coordinates (the renderer scales the canvas; this module un-scales them).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SLEEP = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;

const TOOL_KEYS = { Digit1: 'plant', Digit5: 'water', Digit6: 'harvest', Digit7: 'clear' };
const SEED_KEYS = { Digit1: 'radish', Digit2: 'lettuce', Digit3: 'tomato', Digit4: 'pumpkin' };

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clicks = [];
  let mouse = { x: 0, y: 0 };

  function fieldPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      // Space confirms / uses the tool; Enter sleeps. Both scroll the page
      // unless stopped, and this page must not scroll.
      event.preventDefault();
    }
    if (event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'Enter') actions |= ACTION_SLEEP;
    if (event.code === 'KeyC') actions |= ACTION_SELL;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    mouse = fieldPoint(event.clientX, event.clientY);
  }

  function onMouseDown(event) {
    const p = fieldPoint(event.clientX, event.clientY);
    mouse = p;
    clicks.push(p);
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Normalised movement direction from WASD / arrows. */
    direction() {
      let dx = 0;
      let dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      return { dx, dy };
    },
    /** Tool picked by a number key this frame, or null. */
    toolKey() {
      for (const code of Object.keys(TOOL_KEYS)) {
        if (keys.has(code)) {
          keys.delete(code);
          return TOOL_KEYS[code];
        }
      }
      return null;
    },
    /** Seed picked by a number key this frame, or null. */
    seedKey() {
      for (const code of Object.keys(SEED_KEYS)) {
        if (keys.has(code)) {
          keys.delete(code);
          return SEED_KEYS[code];
        }
      }
      return null;
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeClicks() {
      const c = clicks;
      clicks = [];
      return c;
    },
    mouse() {
      return mouse;
    },
  };
}
