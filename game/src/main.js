// Wordspan boot: find the canvas, fit the 1280x720 field to the window, run
// the clock, and wire keys and clicks to the input module. With ?shot= in the
// URL it stages one frozen screenshot scene instead of a live game, so the
// screenshots are byte-for-byte the game, never a mock-up.

import { BEST_KEY, FIELD } from './config.js';
import { SCREEN_OVER, freshState, tick } from './state.js';
import { draw } from './render.js';
import { onKey, onPointer } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const state = freshState();

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

const game = {
  state,
  best: readBest(),
  announce(text) {
    statusLine.textContent = text;
  },
  saveBest() {
    if (state.score > game.best) {
      game.best = state.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(game.best));
      } catch {
        // Private windows and sandboxes refuse storage; the score still shows.
      }
    }
    state.bestSaved = true;
  },
};

/** Fit the logical field into the window, letterboxed, at device pixels. */
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const wantW = Math.round(w * dpr);
  const wantH = Math.round(h * dpr);
  if (canvas.width !== wantW || canvas.height !== wantH) {
    canvas.width = wantW;
    canvas.height = wantH;
  }
  const scale = Math.min(w / FIELD.width, h / FIELD.height);
  const ox = (w - FIELD.width * scale) / 2;
  const oy = (h - FIELD.height * scale) / 2;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
  return { scale, ox, oy };
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const { scale, ox, oy } = fit();
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

if (shotName !== null) {
  // A frozen scene: stage it, draw it once, and stop. No clock runs, so the
  // frame a screenshot catches is the frame the scene staged.
  stageShot(shotName, state, seed);
  state.best = game.best;
  fit();
  draw(ctx, state, state.now);
  document.fonts?.ready.then(() => {
    fit();
    draw(ctx, state, state.now);
  });
} else {
  let last = performance.now();
  let previousScreen = state.screen;
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
    onKey(game, event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    onPointer(game, point.x, point.y);
  });
  window.addEventListener('resize', () => fit());

  (function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    tick(state, dt);
    if (previousScreen !== SCREEN_OVER && state.screen === SCREEN_OVER) {
      if (!state.bestSaved) {
        game.saveBest();
        if (state.won) sfx.win();
        else sfx.lose();
      }
      game.announce(state.toast.text);
    }
    previousScreen = state.screen;
    fit();
    draw(ctx, state, state.now);
    requestAnimationFrame(frame);
  })(last);
}
