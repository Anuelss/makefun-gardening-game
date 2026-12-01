// VERDANT's painter: the garden beds, the crops at every stage of growth,
// the gardener with the watering can in hand, the season calendar, the seed
// and harvest inventory, and the title / paused / season-end screens. It
// reads state only; every rule lives in world.js.

import { CROPS, CROP_ORDER, FIELD, FONT, PALETTE, PANEL, PATH, SEASON } from './config.js';
import { bedRect, sellPrice } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_X = PANEL.x;
const PANEL_W = PANEL.w;
const TOOL_BTN = { x: PANEL_X + 8, y: 130, w: 176, h: 46, gapX: 8, gapY: 6 };
const SEED_ROWS = { x: PANEL_X + 8, y: 264, w: 360, h: 44, gap: 4 };
const BASKET = { x: PANEL_X + 8, y: 488, w: 176, h: 40, gapX: 8, gapY: 6 };
const SELL_BTN = { x: PANEL_X + 8, y: 590, w: 360, h: 44 };
export const SLEEP_BTN = { x: 1120, y: 10, w: 140, h: 34 };

const TOOL_ORDER = ['plant', 'water', 'harvest', 'clear'];

/** Where a panel click lands, or null (main.js routes it). */
export function panelHit(x, y) {
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const bx = TOOL_BTN.x + (i % 2) * (TOOL_BTN.w + TOOL_BTN.gapX);
    const by = TOOL_BTN.y + Math.floor(i / 2) * (TOOL_BTN.h + TOOL_BTN.gapY);
    if (x >= bx && x < bx + TOOL_BTN.w && y >= by && y < by + TOOL_BTN.h) {
      return { action: 'tool', tool: TOOL_ORDER[i] };
    }
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const ry = SEED_ROWS.y + i * (SEED_ROWS.h + SEED_ROWS.gap);
    if (x >= SEED_ROWS.x && x < SEED_ROWS.x + SEED_ROWS.w && y >= ry && y < ry + SEED_ROWS.h) {
      const buyX = SEED_ROWS.x + SEED_ROWS.w - 72;
      if (x >= buyX) return { action: 'buy', crop: CROP_ORDER[i] };
      return { action: 'seed', crop: CROP_ORDER[i] };
    }
  }
  if (x >= SELL_BTN.x && x < SELL_BTN.x + SELL_BTN.w && y >= SELL_BTN.y && y < SELL_BTN.y + SELL_BTN.h) {
    return { action: 'sell' };
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant, drawn at (x, y) — the bed's centre, ground at y + 34. */
function drawPlant(ctx, cropKey, stage, maxStage, t) {
  const crop = CROPS[cropKey];
  const p = maxStage === 0 ? 1 : stage / maxStage;
  const grown = 0.35 + 0.65 * p;
  const bob = Math.sin(t * 2 + stage) * 1.5;
  ctx.save();
  ctx.translate(0, bob);
  if (cropKey === 'radish') {
    leaf(ctx, -6, 8, 26 * grown, -0.5, PALETTE.leaf);
    leaf(ctx, 6, 8, 26 * grown, 0.5, PALETTE.leafDark);
    leaf(ctx, 0, 6, 30 * grown, 0, PALETTE.sprout);
    ctx.fillStyle = PALETTE.radish;
    ctx.beginPath();
    ctx.arc(0, 26, 9 + 9 * p, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-4, 22, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropKey === 'lettuce') {
    for (let i = 0; i < 5; i += 1) {
      const a = -1.1 + (i * 2.2) / 4;
      leaf(ctx, 0, 26, (20 + 22 * p), a, i % 2 ? PALETTE.leaf : PALETTE.lettuce);
    }
    ctx.fillStyle = PALETTE.lettuce;
    ctx.beginPath();
    ctx.arc(0, 22, 8 + 10 * p, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropKey === 'tomato') {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(0, 30 - 46 * grown);
    ctx.stroke();
    leaf(ctx, -8, 6, 22 * grown, -0.7, PALETTE.leaf);
    leaf(ctx, 8, -2, 22 * grown, 0.7, PALETTE.leafDark);
    leaf(ctx, -6, -14, 18 * grown, -0.4, PALETTE.leaf);
    const count = stage >= maxStage ? 3 : stage >= 2 ? 2 : stage >= 1 ? 1 : 0;
    const spots = [[-12, 2], [12, 8], [0, -12]];
    for (let i = 0; i < count; i += 1) {
      ctx.fillStyle = stage >= maxStage ? PALETTE.tomato : '#e88a7a';
      ctx.beginPath();
      ctx.arc(spots[i][0], spots[i][1], 6 + 2 * p, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropKey === 'pumpkin') {
    ctx.strokeStyle = PALETTE.leafDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.quadraticCurveTo(-26, 20 - 10 * p, -34, 8 - 6 * p);
    ctx.moveTo(0, 28);
    ctx.quadraticCurveTo(26, 20 - 10 * p, 34, 8 - 6 * p);
    ctx.stroke();
    leaf(ctx, -18, 16, 20 * grown, -0.9, PALETTE.leaf);
    leaf(ctx, 18, 16, 20 * grown, 0.9, PALETTE.leafDark);
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, 18, 12 + 16 * p, 9 + 12 * p, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 18 - (9 + 12 * p) + 2);
    ctx.lineTo(0, 18 + (9 + 12 * p) - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeeds(ctx, x, y) {
  ctx.strokeStyle = '#2c5a22';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [ox, oy, h] of [[-24, 18, 22], [-8, 24, 28], [10, 20, 24], [26, 26, 18]]) {
    ctx.beginPath();
    ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + ox - 5, y + oy - h);
    ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + ox + 5, y + oy - h);
    ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + ox, y + oy - h - 4);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawTopbar(state) {
    ctx.fillStyle = '#3d6b34';
    ctx.fillRect(0, 0, FIELD.width, 88);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 84, FIELD.width, 4);
    text(ctx, '🌱 VERDANT', 20, 36, 28, '#fff', 'left', 'bold');
    text(ctx, `${SEASON.name} · Day ${Math.min(state.day, SEASON.days)} of ${SEASON.days}`, 20, 66, 16, '#dcecc9');
    // Calendar strip: the season's days, today highlighted.
    const cw = 46;
    const cx0 = 330;
    for (let d = 1; d <= SEASON.days; d += 1) {
      const x = cx0 + (d - 1) * (cw + 6);
      const today = d === state.day && !state.over;
      const past = d < state.day;
      ctx.fillStyle = today ? PALETTE.gold : past ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.12)';
      rr(ctx, x, 14, cw, 58, 8);
      ctx.fill();
      text(ctx, String(d), x + cw / 2, 40, 17, today ? '#3d2c00' : '#fff', 'center', 'bold');
      text(ctx, past ? '✓' : today ? '☀' : '·', x + cw / 2, 62, 13, today ? '#3d2c00' : '#dcecc9', 'center');
    }
    // Coins + goal.
    const goalW = 200;
    const gx = 880;
    text(ctx, `🪙 ${state.coins}c`, gx, 36, 24, '#fff', 'left', 'bold');
    const frac = Math.min(1, state.coins / SEASON.goalCoins);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    rr(ctx, gx, 46, goalW, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, gx, 46, Math.max(14, goalW * frac), 14, 7);
    ctx.fill();
    text(ctx, `Goal ${SEASON.goalCoins}c`, gx, 78, 13, '#dcecc9');
    // Sleep button.
    ctx.fillStyle = '#fff8e7';
    rr(ctx, SLEEP_BTN.x, SLEEP_BTN.y, SLEEP_BTN.w, SLEEP_BTN.h, 9);
    ctx.fill();
    text(ctx, '💤 Sleep ⏎', SLEEP_BTN.x + SLEEP_BTN.w / 2, SLEEP_BTN.y + 23, 16, '#2e2a1e', 'center', 'bold');
  }

  function drawGarden(state, mouse, t) {
    // Grass, path and fence.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 88, FIELD.width, FIELD.height - 88);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 197) % FIELD.width;
      const gy = 100 + ((i * 89) % 560);
      ctx.beginPath();
      ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.path;
    ctx.fillRect(PATH.x - 8, PATH.y - 6, PATH.w + 16, PATH.h + 12);
    ctx.strokeStyle = PALETTE.fence;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(16, 92);
    ctx.lineTo(856, 92);
    ctx.moveTo(16, 648);
    ctx.lineTo(856, 648);
    ctx.stroke();
    ctx.lineWidth = 2;

    const hover = mouse ? bedAtPointLocal(mouse.x, mouse.y) : -1;
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = bedRect(i);
      // Soil: darker when wet.
      const wet = plot.moisture / 100;
      ctx.fillStyle = wet > 0.3 ? PALETTE.soilWet : PALETTE.soil;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.bedEdge;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        const fy = r.y + (f * r.h) / 4;
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      // Moisture bar along the bed's bottom.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 10, r.y + r.h - 12, r.w - 20, 6);
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(r.x + 10, r.y + r.h - 12, (r.w - 20) * wet, 6);
      // Crop, weeds, ripeness.
      if (plot.crop) {
        ctx.save();
        ctx.translate(r.cx, r.cy - 6);
        drawPlant(ctx, plot.crop, plot.stage, CROPS[plot.crop].days, t);
        ctx.restore();
        const crop = CROPS[plot.crop];
        if (plot.stage >= crop.days) {
          const tw = 1 + 0.15 * Math.sin(t * 4);
          ctx.save();
          ctx.translate(r.cx + r.w / 2 - 16, r.y + 12);
          ctx.scale(tw, tw);
          text(ctx, '✦', 0, 10, 16, PALETTE.gold, 'center', 'bold');
          ctx.restore();
          text(ctx, 'RIPE!', r.cx, r.y + 26, 13, PALETTE.gold, 'center', 'bold');
        } else {
          text(ctx, `${plot.stage}/${crop.days}`, r.cx, r.y + 24, 12, 'rgba(255,255,255,0.85)', 'center');
        }
      }
      if (plot.weeds) {
        drawWeeds(ctx, r.cx - 6, r.cy + 6);
        text(ctx, 'WEEDS', r.cx, r.y + 24, 12, '#ffd34d', 'center', 'bold');
      }
      if (i === hover) {
        ctx.strokeStyle = state.tool === 'harvest' && plot.crop && plot.stage >= CROPS[plot.crop].days ? PALETTE.gold : '#fff';
        ctx.lineWidth = 3;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
        ctx.stroke();
      }
    }
    void hover;
  }

  function bedAtPointLocal(px, py) {
    for (let i = 0; i < 12; i += 1) {
      const r = bedRect(i);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
    }
    return -1;
  }

  function drawGardener(state, t) {
    const g = state.gardener;
    const x = g.x;
    const y = g.y;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: overalls + shirt.
    ctx.fillStyle = '#3a6ea5';
    rr(ctx, x - 13, y - 6, 26, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#e2574c';
    ctx.fillRect(x - 13, y - 6, 26, 10);
    // Head + straw hat.
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 9, y - 32, 18, 11);
    // The tool in hand — the watering can, when watering is selected.
    const hx = x + g.face * 16;
    if (state.tool === 'water') {
      ctx.fillStyle = '#4fc3f7';
      rr(ctx, hx - 8, y - 2, 18, 14, 4);
      ctx.fill();
      ctx.strokeStyle = '#2f8fc0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 9, y + 2);
      ctx.lineTo(hx + 20, y - 6);
      ctx.stroke();
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath();
      ctx.arc(hx + 21, y - 7, 3, 0, Math.PI * 2);
      ctx.fill();
      // A drip falling from the spout.
      const drip = (t * 30) % 14;
      ctx.fillStyle = 'rgba(79,195,247,0.9)';
      ctx.beginPath();
      ctx.arc(hx + 21, y - 2 + drip, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.tool === 'plant') {
      ctx.fillStyle = '#fff8e7';
      rr(ctx, hx - 7, y - 4, 14, 16, 3);
      ctx.fill();
      ctx.fillStyle = PALETTE.sprout;
      ctx.beginPath();
      ctx.arc(hx, y + 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.tool === 'harvest') {
      ctx.strokeStyle = '#8a6b45';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, y + 8, 9, 0, Math.PI);
      ctx.stroke();
    } else if (state.tool === 'clear') {
      ctx.strokeStyle = '#9aa0a6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx - 6, y + 10);
      ctx.lineTo(hx + 8, y - 8);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'text' || p.kind === 'gold') {
        text(ctx, p.text, p.x, p.y, 18, p.kind === 'gold' ? PALETTE.gold : '#fff', 'center', 'bold');
      } else if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(79,195,247,${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(242,201,76,${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(126,217,87,${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, PANEL_X, 96, PANEL_W, 564, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Tools.
    text(ctx, 'TOOLS  (click or 1 / 5 / 6 / 7)', PANEL_X + 12, 122, 13, PALETTE.muted, 'left', 'bold');
    const toolNames = { plant: '🌱 Plant', water: '🚿 Water', harvest: '🧺 Harvest', clear: '🌿 Clear weeds' };
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      const key = TOOL_ORDER[i];
      const bx = TOOL_BTN.x + (i % 2) * (TOOL_BTN.w + TOOL_BTN.gapX);
      const by = TOOL_BTN.y + Math.floor(i / 2) * (TOOL_BTN.h + TOOL_BTN.gapY);
      const active = state.tool === key;
      ctx.fillStyle = active ? '#3d6b34' : '#efe6cf';
      rr(ctx, bx, by, TOOL_BTN.w, TOOL_BTN.h, 8);
      ctx.fill();
      text(ctx, toolNames[key], bx + TOOL_BTN.w / 2, by + 28, 15, active ? '#fff' : PALETTE.ink, 'center', active ? 'bold' : 'normal');
    }
    // Seeds shop.
    text(ctx, 'SEEDS  (click a row to pick · Buy to stock up)', PANEL_X + 12, 256, 13, PALETTE.muted, 'left', 'bold');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const crop = CROPS[key];
      const ry = SEED_ROWS.y + i * (SEED_ROWS.h + SEED_ROWS.gap);
      const sel = state.seedSel === key;
      ctx.fillStyle = sel ? '#e6f2d8' : '#fbf4e2';
      rr(ctx, SEED_ROWS.x, ry, SEED_ROWS.w, SEED_ROWS.h, 8);
      ctx.fill();
      if (sel) {
        ctx.strokeStyle = '#3d6b34';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const dot = { radish: PALETTE.radish, lettuce: PALETTE.lettuce, tomato: PALETTE.tomato, pumpkin: PALETTE.pumpkin }[key];
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(SEED_ROWS.x + 16, ry + SEED_ROWS.h / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${i + 1} · ${crop.name}${crop.star ? ' ★' : ''}`, SEED_ROWS.x + 32, ry + 19, 14, PALETTE.ink, 'left', sel ? 'bold' : 'normal');
      text(ctx, `${crop.days}d · sells ${sellPrice(key)}c${crop.star ? ' (2×)' : ''}`, SEED_ROWS.x + 32, ry + 36, 12, PALETTE.muted);
      text(ctx, `×${state.seeds[key]}`, SEED_ROWS.x + SEED_ROWS.w - 84, ry + 28, 15, PALETTE.ink, 'right', 'bold');
      ctx.fillStyle = state.coins >= crop.cost ? '#3d6b34' : '#9a958a';
      rr(ctx, SEED_ROWS.x + SEED_ROWS.w - 72, ry + 7, 64, 30, 7);
      ctx.fill();
      text(ctx, `Buy ${crop.cost}c`, SEED_ROWS.x + SEED_ROWS.w - 40, ry + 27, 12, '#fff', 'center', 'bold');
    }
    // Basket.
    text(ctx, 'HARVEST BASKET  (C sells it all)', PANEL_X + 12, 482, 13, PALETTE.muted, 'left', 'bold');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const bx = BASKET.x + (i % 2) * (BASKET.w + BASKET.gapX);
      const by = BASKET.y + Math.floor(i / 2) * (BASKET.h + BASKET.gapY);
      ctx.fillStyle = '#fbf4e2';
      rr(ctx, bx, by, BASKET.w, BASKET.h, 8);
      ctx.fill();
      text(ctx, `${CROPS[key].short} ×${state.basket[key]}`, bx + 12, by + 25, 14, PALETTE.ink);
      text(ctx, `${state.basket[key] * sellPrice(key)}c`, bx + BASKET.w - 12, by + 25, 13, PALETTE.muted, 'right');
    }
    // Sell button.
    const basketTotal = CROP_ORDER.reduce((s, k) => s + state.basket[k] * sellPrice(k), 0);
    ctx.fillStyle = basketTotal > 0 ? '#b8860b' : '#9a958a';
    rr(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 9);
    ctx.fill();
    text(ctx, basketTotal > 0 ? `💰 Sell basket — ${basketTotal}c  (C)` : '💰 Sell basket — empty  (C)', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 28, 16, '#fff', 'center', 'bold');
    text(ctx, state.muted ? 'M — sound off' : 'M — sound on', PANEL_X + 12, 654, 12, PALETTE.muted);
  }

  function drawToasts(state) {
    let y = 668;
    for (const t of state.toasts.slice(-3)) {
      const a = t.t > 2.4 ? Math.max(0, 1 - (t.t - 2.4) / 0.8) : 1;
      ctx.font = `13px ${FONT}`;
      const w = ctx.measureText(t.text).width + 24;
      ctx.fillStyle = `rgba(46,42,30,${0.85 * a})`;
      rr(ctx, 20, y, Math.max(w, 60), 26, 13);
      ctx.fill();
      text(ctx, t.text, 32, y + 18, 13, `rgba(255,248,231,${a})`);
      y -= 32;
    }
    if (state.morning && !state.over) {
      ctx.fillStyle = 'rgba(61,107,52,0.92)';
      rr(ctx, 300, 668, 700, 26, 13);
      ctx.fill();
      text(ctx, state.morning, 650, 686, 13, '#fff', 'center');
    }
  }

  function drawHint(state) {
    text(ctx, 'WASD / arrows move · click a bed to use the tool · Space uses the tool here · Enter sleeps · P pauses', 640, 712, 13, 'rgba(255,255,255,0.85)', 'center');
    void state;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20,30,18,0.55)';
    ctx.fillRect(0, 88, FIELD.width, FIELD.height - 88);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 340, 150, 600, 400, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🌱 VERDANT', 640, 220, 52, '#3d6b34', 'center', 'bold');
    text(ctx, 'A Season in the Garden', 640, 258, 22, PALETTE.ink, 'center');
    text(ctx, 'Plant, water and harvest through 10 days of Spring.', 640, 300, 16, PALETTE.muted, 'center');
    text(ctx, 'Sun Tomatoes pay double this season — Moon Pumpkins', 640, 326, 16, PALETTE.muted, 'center');
    text(ctx, 'take 6 days but pay 40c. Reach 150c by the last day', 640, 350, 16, PALETTE.muted, 'center');
    text(ctx, 'to win the Harvest Festival.', 640, 374, 16, PALETTE.muted, 'center');
    text(ctx, 'WASD move · click beds to plant, water, harvest · Enter sleeps', 640, 414, 15, PALETTE.ink, 'center');
    if (best > 0) text(ctx, `Best season: ${best}c`, 640, 448, 15, '#b8860b', 'center', 'bold');
    ctx.fillStyle = '#3d6b34';
    rr(ctx, 490, 478, 300, 48, 10);
    ctx.fill();
    text(ctx, 'Press Space or click to start', 640, 508, 18, '#fff', 'center', 'bold');
    void state;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20,30,18,0.6)';
    ctx.fillRect(0, 88, FIELD.width, FIELD.height - 88);
    text(ctx, 'Paused', 640, 340, 48, '#fff', 'center', 'bold');
    text(ctx, 'Press P to keep gardening', 640, 384, 18, '#dcecc9', 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20,30,18,0.65)';
    ctx.fillRect(0, 88, FIELD.width, FIELD.height - 88);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 340, 160, 600, 380, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (state.over === 'won') {
      text(ctx, '🎉 HARVEST FESTIVAL!', 640, 230, 40, '#b8860b', 'center', 'bold');
      text(ctx, `You finished Spring with ${state.coins}c — the goal was ${SEASON.goalCoins}c.`, 640, 278, 18, PALETTE.ink, 'center');
    } else {
      text(ctx, 'The season ends…', 640, 230, 40, PALETTE.ink, 'center', 'bold');
      text(ctx, `You finished with ${state.coins}c — the festival needed ${SEASON.goalCoins}c.`, 640, 278, 18, PALETTE.ink, 'center');
    }
    const s = state.stats;
    text(ctx, `Planted ${s.planted} · Watered ${s.watered} · Harvested ${s.harvested} · Sold ${s.sold} for ${s.earned}c`, 640, 322, 16, PALETTE.muted, 'center');
    text(ctx, `Best season: ${best}c`, 640, 356, 16, '#b8860b', 'center', 'bold');
    text(ctx, 'The garden keeps next spring. Press Space to play again.', 640, 400, 16, PALETTE.ink, 'center');
    ctx.fillStyle = '#3d6b34';
    rr(ctx, 490, 440, 300, 48, 10);
    ctx.fill();
    text(ctx, 'Space — new season', 640, 470, 18, '#fff', 'center', 'bold');
  }

  function draw(state, screen, best, mouse) {
    const t = performance.now() / 1000;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    drawTopbar(state);
    drawGarden(state, mouse, t);
    drawGardener(state, t);
    drawParticles(state);
    drawPanel(state);
    drawToasts(state);
    drawHint(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw };
}
