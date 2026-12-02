// Keyboard and mouse: the only place that turns a key press or a click into a
// move. Letters type the next word, Enter lays it as a plank, H asks for a
// hint, R starts a fresh round, M mutes. Clicks hit the buttons the renderer
// registered for the current screen (see render.js `clickTargets`).

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startRound, submitWord, useHint } from './state.js';
import { clickTargets } from './render.js';
import { isMuted, sfx, toggleMuted } from './audio.js';
import { makeRng } from './random.js';
import { RULES } from './config.js';

/** A new round with a fresh seed from the clock. */
function newRound(game) {
  startRound(game.state, makeRng((Date.now() % 2147483647) | 0), game.best);
  game.announce(`New round. First word must start with ${game.state.openingLetter}.`);
  sfx.click();
}

/** One key press, by screen. Returns nothing; the state carries the result. */
export function onKey(game, event) {
  const state = game.state;
  const key = event.key;
  if (state.screen === SCREEN_TITLE) {
    if (key === 'Enter' || key === ' ') newRound(game);
    if (key === 'm' || key === 'M') {
      toggleMuted();
      game.announce(isMuted() ? 'Sound off.' : 'Sound on.');
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (key === 'Enter' || key === 'r' || key === 'R') newRound(game);
    if (key === 'm' || key === 'M') {
      toggleMuted();
      game.announce(isMuted() ? 'Sound off.' : 'Sound on.');
    }
    return;
  }
  if (state.screen !== SCREEN_PLAY) return;
  if (key === 'Enter') {
    if (submitWord(state)) {
      if (state.screen === SCREEN_OVER) {
        if (state.won) sfx.win();
        else sfx.lose();
        game.saveBest();
      } else {
        sfx.valid();
      }
      game.announce(state.toast.text);
    } else {
      sfx.invalid();
      game.announce(state.toast.text);
    }
    return;
  }
  if (key === 'Backspace') {
    state.typed = state.typed.slice(0, -1);
    return;
  }
  if (key === 'Escape') {
    state.typed = '';
    return;
  }
  // H, R and M double as letters, so they only work as shortcuts while no
  // word is being typed — and never when the next word must start with that
  // very letter, or the shortcut would eat the letter (59% of the book
  // contains H, M or R, SCHOOL and MENTOR included). Otherwise the key
  // falls through to the letter rule below and types normally.
  const typing = state.typed.length > 0;
  const letterNeeded = !typing && state.requiredLetter === key.toUpperCase();
  if ((key === 'h' || key === 'H') && !typing && !letterNeeded) {
    if (useHint(state)) sfx.click();
    game.announce(state.toast.text);
    return;
  }
  if ((key === 'r' || key === 'R') && !typing && !letterNeeded) {
    newRound(game);
    return;
  }
  if ((key === 'm' || key === 'M') && !typing && !letterNeeded) {
    toggleMuted();
    game.announce(isMuted() ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (/^[a-zA-Z]$/.test(key) && state.typed.length < 8) {
    state.typed += key.toUpperCase();
    sfx.key();
  }
}

/** One click at logical (canvas) coordinates `x, y`. */
export function onPointer(game, x, y) {
  const state = game.state;
  for (const target of clickTargets()) {
    if (x >= target.x && x <= target.x + target.w && y >= target.y && y <= target.y + target.h) {
      if (target.id === 'mute') {
        toggleMuted();
        game.announce(isMuted() ? 'Sound off.' : 'Sound on.');
        return;
      }
      if (target.id === 'start' || target.id === 'again') {
        newRound(game);
        return;
      }
      if (state.screen !== SCREEN_PLAY) return;
      if (target.id === 'submit') {
        onKey(game, { key: 'Enter' });
        return;
      }
      if (target.id === 'clear') {
        state.typed = '';
        sfx.click();
        return;
      }
      if (target.id === 'hint') {
        if (useHint(state)) sfx.click();
        game.announce(state.toast.text);
        return;
      }
      if (target.id === 'restart') {
        newRound(game);
        return;
      }
    }
  }
}

/** The one-line help the title screen and the HUD point at. */
export function helpLine() {
  return `Type a word, Enter to lay it • H hint (−${RULES.hintCost}) • R restart • M sound`;
}
