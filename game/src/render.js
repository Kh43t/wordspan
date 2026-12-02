// Everything the player sees, drawn on one canvas at a fixed 1280x720 logical
// size and scaled to the window. The draw reads the state only; it never
// changes it, except for rebuilding the list of clickable buttons, which the
// input module reads back through `clickTargets`.

import { CHASM, FIELD, FONT, PALETTE, RULES } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, progress, walkerX } from './state.js';
import { isMuted } from './audio.js';

let targets = [];

/** The buttons drawn on the last frame, for the input module to hit-test. */
export function clickTargets() {
  return targets;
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

function button(ctx, id, x, y, w, h, label, accent) {
  targets.push({ id, x, y, w, h });
  ctx.fillStyle = accent ? PALETTE.gold : PALETTE.panelEdge;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = accent ? '#2e1d0e' : PALETTE.text;
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawSky(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173 + 41) % FIELD.width;
    const y = (i * 97 + 23) % 300;
    const twinkle = 0.35 + 0.4 * Math.abs(Math.sin(now / 900 + i));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1120, 88, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.arc(1108, 80, 7, 0, Math.PI * 2);
  ctx.arc(1132, 98, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCliffs(ctx) {
  // Left cliff: grassy top, rocky face falling into the void.
  ctx.fillStyle = PALETTE.cliff;
  ctx.beginPath();
  ctx.moveTo(0, CHASM.deckY);
  ctx.lineTo(0, 330);
  ctx.lineTo(70, 372);
  ctx.lineTo(CHASM.left, 392);
  ctx.lineTo(CHASM.left, CHASM.deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.lineTo(70, 372);
  ctx.lineTo(CHASM.left, 392);
  ctx.lineTo(CHASM.left, 408);
  ctx.lineTo(70, 388);
  ctx.lineTo(0, 346);
  ctx.closePath();
  ctx.fill();
  // Right cliff, mirrored, with a goal flag on top.
  ctx.fillStyle = PALETTE.cliff;
  ctx.beginPath();
  ctx.moveTo(FIELD.width, CHASM.deckY);
  ctx.lineTo(FIELD.width, 330);
  ctx.lineTo(1210, 372);
  ctx.lineTo(CHASM.right, 392);
  ctx.lineTo(CHASM.right, CHASM.deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.moveTo(FIELD.width, 330);
  ctx.lineTo(1210, 372);
  ctx.lineTo(CHASM.right, 392);
  ctx.lineTo(CHASM.right, 408);
  ctx.lineTo(1210, 388);
  ctx.lineTo(FIELD.width, 346);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cliffDark;
  ctx.fillRect(CHASM.right + 52, 300, 5, 96);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(CHASM.right + 57, 300);
  ctx.lineTo(CHASM.right + 96, 311);
  ctx.lineTo(CHASM.right + 57, 324);
  ctx.closePath();
  ctx.fill();
  // The void below the deck: dark water glinting far down.
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, CHASM.deckY + 2, FIELD.width, 70);
  ctx.fillStyle = 'rgba(242, 201, 76, 0.16)';
  ctx.fillRect(CHASM.left + 40, CHASM.deckY + 26, 220, 3);
  ctx.fillRect(CHASM.left + 560, CHASM.deckY + 44, 180, 3);
  ctx.fillRect(CHASM.left + 300, CHASM.deckY + 58, 120, 2);
  // START sign on the left cliff.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 28, 404, 96, 30, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START', 76, 420);
}

function drawBridge(ctx, state) {
  // Sagging rope rails, drawn first so the planks sit on them.
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 3;
  for (const lift of [-30, 16]) {
    ctx.beginPath();
    ctx.moveTo(CHASM.left, CHASM.deckY + lift);
    ctx.quadraticCurveTo(640, CHASM.deckY + lift + 34, CHASM.right, CHASM.deckY + lift);
    ctx.stroke();
  }
  // One plank per word, its width in proportion to the word's letters.
  const span = CHASM.right - CHASM.left;
  let x = CHASM.left;
  state.chain.forEach((word, i) => {
    const w = (word.length / CHASM.lettersToCross) * span;
    const y = CHASM.deckY - 12 + ((i * 37) % 7) - 3;
    const fresh = i === state.chain.length - 1;
    ctx.fillStyle = fresh ? PALETTE.plankFresh : PALETTE.plank;
    rr(ctx, x + 2, y, w - 4, 22, 5);
    ctx.fill();
    ctx.strokeStyle = PALETTE.plankEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.plankText;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, x + w / 2, y + 12);
    x += w;
  });
}

function drawWalker(ctx, state, now) {
  const x = walkerX(state);
  const bob = state.screen === SCREEN_PLAY ? Math.sin(now / 220) * 2 : 0;
  const y = CHASM.deckY - 12 + bob;
  const legSwing = state.screen === SCREEN_PLAY ? Math.sin(now / 160) * 5 : 0;
  ctx.strokeStyle = PALETTE.walkerDark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 18);
  ctx.lineTo(x - 2 - legSwing, y);
  ctx.moveTo(x + 3, y - 18);
  ctx.lineTo(x + 3 + legSwing, y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.walker;
  rr(ctx, x - 8, y - 38, 17, 22, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.walkerDark;
  ctx.beginPath();
  ctx.arc(x, y - 46, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x, y - 46, 8, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(20, 23, 42, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 56);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('WORDSPAN', 24, 29);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText('chain words · cross the chasm', 178, 31);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`SCORE ${state.score}`, 640, 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText(`BEST ${Math.max(state.best, state.score)}`, 640, 44);
  // Progress across the chasm.
  const pct = progress(state);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText(`ACROSS ${state.lettersPlaced}/${CHASM.lettersToCross}`, 1052, 20);
  ctx.fillStyle = PALETTE.panelEdge;
  rr(ctx, 912, 30, 140, 8, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  if (pct > 0) {
    rr(ctx, 912, 30, Math.max(8, 140 * pct), 8, 4);
    ctx.fill();
  }
  // Hearts.
  ctx.font = `700 22px ${FONT}`;
  for (let i = 0; i < RULES.hearts; i += 1) {
    ctx.fillStyle = i < state.hearts ? '#e5534b' : 'rgba(255,255,255,0.18)';
    ctx.fillText('♥', 1080 + i * 26, 30);
  }
  button(ctx, 'mute', 1172, 12, 88, 32, isMuted() ? 'SOUND OFF' : 'SOUND ON', false);
}

function drawPanel(ctx, state, now) {
  const panelY = 524;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 24, panelY, 1232, 180, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Per-word timer bar.
  const frac = Math.max(0, state.timeLeft / RULES.secondsPerWord);
  ctx.fillStyle = PALETTE.input;
  rr(ctx, 40, panelY + 12, 1200, 9, 4);
  ctx.fill();
  ctx.fillStyle = frac < 0.25 ? PALETTE.timerLow : PALETTE.timer;
  if (frac > 0) {
    rr(ctx, 40, panelY + 12, Math.max(9, 1200 * frac), 9, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(state.timeLeft)}s per word`, 1240, panelY + 38);
  // The chain line: last word, arrow, required letter.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const last = state.chain.length === 0 ? '—' : state.chain[state.chain.length - 1];
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('LAST WORD', 40, panelY + 56);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(last, 40, panelY + 82);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('→', 40 + ctx.measureText(last).width + 62, panelY + 82);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 14px ${FONT}`;
  const arrowX = 40 + ctx.measureText(last).width + 62;
  ctx.fillText('NEXT LETTER', arrowX + 34, panelY + 56);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(state.requiredLetter, arrowX + 34, panelY + 86);
  // The typing box (shakes on a rejected word).
  const shake = now < state.shakeUntil ? Math.sin(now * 0.045) * 6 : 0;
  const boxX = 560 + shake;
  ctx.fillStyle = PALETTE.input;
  rr(ctx, boxX, panelY + 58, 330, 52, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.inputEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'left';
  const shown = state.typed === '' ? state.requiredLetter : state.typed;
  ctx.globalAlpha = state.typed === '' ? 0.35 : 1;
  ctx.fillText(shown, boxX + 16, panelY + 85);
  ctx.globalAlpha = 1;
  if (state.screen === SCREEN_PLAY && now % 1000 < 550) {
    const w = ctx.measureText(shown).width;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(boxX + 16 + w + 4, panelY + 68, 3, 32);
  }
  // Buttons.
  button(ctx, 'submit', 912, panelY + 58, 104, 52, 'LAY IT ↵', true);
  button(ctx, 'clear', 1024, panelY + 58, 84, 52, 'CLEAR', false);
  button(ctx, 'hint', 1116, panelY + 58, 60, 52, 'HINT', false);
  button(ctx, 'restart', 1184, panelY + 58, 56, 52, '↺', false);
  // Toast + help line.
  const toast = state.toast;
  if (state.now < toast.until && toast.text !== '') {
    ctx.fillStyle = toast.kind === 'bad' ? PALETTE.bad : toast.kind === 'good' ? PALETTE.good : PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(toast.text.length > 108 ? `${toast.text.slice(0, 105)}…` : toast.text, 40, panelY + 138);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('Type a word · Enter lays it · H hint (−5) · R restart · M sound', 1240, panelY + 138);
  // Floating +N scores.
  for (const f of state.floaters) {
    const age = (state.now - f.born) / f.life;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y - age * 46);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, now) {
  ctx.fillStyle = 'rgba(12, 14, 29, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('WORDSPAN', 640, 128);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText('Cross the chasm, one word at a time.', 640, 184);
  // The rules, in one panel.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 290, 220, 700, 218, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  const rules = [
    ['1', 'Chain words: each word must start with the last letter of the word before it.'],
    ['2', 'Every word lays a plank. Longer words reach further — 48 letters cross the chasm.'],
    ['3', '20 seconds per word. Run out and a heart rots away. Three hearts, then the fall.'],
  ];
  rules.forEach(([num, text], i) => {
    const y = 258 + i * 52;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(num, 318, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText(text, 352, y);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 15px ${FONT}`;
  ctx.fillText('Bonuses: words of 6+ letters +5 · 3-word streaks +2 · hints cost 5 · win keeps +10 per heart.', 640, 420);
  // A sample bridge, so the twist is visible before the first key press.
  const sample = ['SCHOOL', 'LEMON', 'NOBLE', 'EAGLE'];
  let x = 400;
  ctx.textAlign = 'center';
  sample.forEach((word, i) => {
    const w = word.length * 16 + 26;
    ctx.fillStyle = i === sample.length - 1 ? PALETTE.plankFresh : PALETTE.plank;
    rr(ctx, x, 470, w, 26, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.plankText;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(word, x + w / 2, 484);
    x += w + 8;
  });
  const pulse = 0.6 + 0.4 * Math.sin(now / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER OR CLICK TO START', 640, 560);
  ctx.globalAlpha = 1;
  button(ctx, 'start', 540, 592, 200, 52, 'START CROSSING', true);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText('Keyboard + mouse · no sign-up · your best score stays in this browser', 640, 668);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(12, 14, 29, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = state.won ? PALETTE.gold : PALETTE.bad;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(state.won ? 'YOU CROSSED!' : 'THE CHASM WINS', 640, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 22px ${FONT}`;
  ctx.fillText(
    state.won
      ? 'Every plank held. The far cliff is yours.'
      : 'Out of hearts — the bridge is lost to the dark below.',
    640, 206,
  );
  const rows = [
    ['Words laid', String(state.chain.length)],
    ['Longest word', state.longestWord === '' ? '—' : state.longestWord],
    ['Letters across', `${state.lettersPlaced} / ${CHASM.lettersToCross}`],
    ['Score', String(state.score)],
    ['Best', String(Math.max(state.best, state.score))],
  ];
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 440, 244, 400, 238, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  rows.forEach(([label, value], i) => {
    const y = 278 + i * 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText(label, 470, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(value, 810, y);
  });
  if (state.won && state.score > state.best && state.best > 0) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('NEW BEST!', 640, 512);
  }
  const pulse = 0.6 + 0.4 * Math.sin(state.now / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 552);
  ctx.globalAlpha = 1;
  button(ctx, 'again', 540, 584, 200, 52, 'PLAY AGAIN', true);
}

/** Draw one frame. `now` is the state's clock in milliseconds. */
export function draw(ctx, state, now) {
  targets = [];
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, now);
  drawCliffs(ctx);
  if (state.screen !== SCREEN_TITLE) drawBridge(ctx, state);
  if (state.screen !== SCREEN_TITLE) drawWalker(ctx, state, now);
  drawHud(ctx, state);
  if (state.screen === SCREEN_PLAY) drawPanel(ctx, state, now);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, now);
  if (state.screen === SCREEN_OVER) {
    drawPanel(ctx, state, now);
    drawOver(ctx, state);
  }
}
