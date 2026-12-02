// The screenshot scenes behind ?shot=title|play|chain|win. Each one plays the
// real rules forward from a fresh round for a fixed number of words, steered
// by a simple autopilot (the first fresh word the book offers for the letter
// the chain needs, in a seeded shuffle), so every frame is what a short game
// really looks like and the same seed always gives the same frame. The clock
// is frozen after staging, so a screenshot never catches a half-faded toast.

import { SCREEN_OVER, SCREEN_PLAY, startRound, submitWord } from './state.js';
import { makeRng, shuffled } from './random.js';
import { wordsStartingWith } from './words.js';
import { RULES } from './config.js';

/** Lay one valid word for the letter the chain needs, from a seeded shuffle. */
function autoWord(state, rng) {
  const candidates = shuffled(
    rng,
    wordsStartingWith(state.requiredLetter).filter((w) => !state.used.has(w)),
  );
  const word = candidates[0];
  if (word === undefined) return false;
  state.now += 500;
  state.typed = word.toUpperCase();
  return submitWord(state);
}

/** Play `count` words forward, or until the round ends. */
function autoPlay(state, rng, count) {
  for (let i = 0; i < count; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    if (!autoWord(state, rng)) break;
  }
}

function stagePlay(state, rng) {
  startRound(state, rng, 0);
  autoPlay(state, rng, 5);
  // A word half-typed for the next letter, so the shot shows the input alive.
  const next = wordsStartingWith(state.requiredLetter).find((w) => !state.used.has(w));
  if (next !== undefined) state.typed = next.slice(0, 2).toUpperCase();
  state.timeLeft = 12.4;
  state.now += 300;
}

function stageChain(state, rng) {
  startRound(state, rng, 0);
  // 7 words = 36/48 letters with seed 1: a long chain still mid-crossing.
  // (9 words already reaches 48/48 and flips to the win screen, which made
  // the chain shot identical to the win shot.)
  autoPlay(state, rng, 7);
  state.timeLeft = 14.6;
  state.now += 300;
}

function stageWin(state, rng) {
  startRound(state, rng, 0);
  autoPlay(state, rng, 40);
  state.timeLeft = RULES.secondsPerWord;
  state.now += 300;
}

/**
 * Set `state` to the named scene (title, play, chain or win; any other name
 * is title) and return the screen to draw. `seed` fixes the shuffle, so the
 * same scene always stages the same words.
 */
export function stageShot(name, state, seed) {
  const rng = makeRng(seed ?? 1);
  state.now = 0;
  state.best = 0;
  if (name === 'play') {
    stagePlay(state, rng);
    return SCREEN_PLAY;
  }
  if (name === 'chain') {
    stageChain(state, rng);
    return SCREEN_PLAY;
  }
  if (name === 'win') {
    stageWin(state, rng);
    return SCREEN_OVER;
  }
  state.screen = 'title';
  state.now = 2000;
  return 'title';
}
