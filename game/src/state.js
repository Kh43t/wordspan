// The game itself: one round of Wordspan, from the opening letter to the far
// cliff or an empty heart row. No drawing here and no DOM here — the renderer
// reads this state, the input module writes to it through these functions.

import { CHASM, OPENING_LETTERS, RULES } from './config.js';
import { isWord, lastLetter, wordsStartingWith } from './words.js';
import { pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh state, before any round has started. */
export function freshState() {
  return {
    screen: SCREEN_TITLE,
    rng: null,
    openingLetter: 'S',
    requiredLetter: 'S',
    chain: [],
    used: new Set(),
    typed: '',
    score: 0,
    best: 0,
    hearts: RULES.hearts,
    streak: 0,
    timeLeft: RULES.secondsPerWord,
    lettersPlaced: 0,
    longestWord: '',
    won: false,
    toast: { text: '', kind: '', until: 0 },
    floaters: [],
    shakeUntil: 0,
    hintUsed: false,
    bestSaved: false,
    now: 0,
  };
}

/** Start a round: a fresh chain, a fresh opening letter, full hearts. */
export function startRound(state, rng, best) {
  state.rng = rng;
  state.screen = SCREEN_PLAY;
  state.openingLetter = pick(rng, OPENING_LETTERS);
  state.requiredLetter = state.openingLetter;
  state.chain = [];
  state.used = new Set();
  state.typed = '';
  state.score = 0;
  state.best = best;
  state.hearts = RULES.hearts;
  state.streak = 0;
  state.timeLeft = RULES.secondsPerWord;
  state.lettersPlaced = 0;
  state.longestWord = '';
  state.won = false;
  state.hintUsed = false;
  state.bestSaved = false;
  state.floaters = [];
  state.toast = { text: `First word must start with ${state.openingLetter} — type it and press Enter.`, kind: 'info', until: state.now + 4000 };
}

/** How far across the chasm the bridge reaches, 0 to 1. */
export function progress(state) {
  return Math.min(1, state.lettersPlaced / CHASM.lettersToCross);
}

/** The walker's x on the deck, standing on the newest plank. */
export function walkerX(state) {
  const span = CHASM.right - CHASM.left;
  return CHASM.left + progress(state) * span;
}

/** Points a valid word earns: its letters, a long-word bonus, a streak bonus. */
export function pointsFor(state, word) {
  let points = word.length;
  if (word.length >= RULES.longWordLength) points += RULES.longWordBonus;
  if (state.streak + 1 >= RULES.streakBonusAfter) points += RULES.streakBonus;
  return points;
}

/** Show a message line for `ms` more milliseconds (kind: info | good | bad). */
function say(state, text, kind, ms) {
  state.toast = { text, kind, until: state.now + (ms ?? 3500) };
}

/** A floating "+N" that rises off the newest plank and fades. */
function floatScore(state, text) {
  state.floaters.push({ text, x: walkerX(state), y: CHASM.deckY - 64, born: state.now, life: 1400 });
}

/** The word the player typed, cleaned up: letters only, upper case. */
function cleanTyped(state) {
  return state.typed.replace(/[^A-Za-z]/g, '').toUpperCase();
}

/** Why `word` cannot be laid as the next plank, or '' when it can. */
export function rejection(state, word) {
  if (word.length < RULES.minWordLength) return `Words need at least ${RULES.minWordLength} letters.`;
  if (word[0] !== state.requiredLetter) {
    return state.chain.length === 0
      ? `The first word must start with ${state.requiredLetter}.`
      : `It must start with ${state.requiredLetter} — the last letter of ${state.chain[state.chain.length - 1]}.`;
  }
  if (state.used.has(word.toLowerCase())) return `${word} is already on the bridge — use a fresh word.`;
  if (!isWord(word)) return `${word} is not in the wordbook — try another word.`;
  return '';
}

/** Try to lay the typed word as the next plank. Returns true when it lands. */
export function submitWord(state) {
  const word = cleanTyped(state);
  const why = rejection(state, word);
  if (why !== '') {
    state.streak = 0;
    state.shakeUntil = state.now + 350;
    say(state, why, 'bad', 3500);
    return false;
  }
  const earned = pointsFor(state, word);
  state.chain.push(word);
  state.used.add(word.toLowerCase());
  state.lettersPlaced += word.length;
  state.score += earned;
  state.streak += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.typed = '';
  state.hintUsed = false;
  state.timeLeft = RULES.secondsPerWord;
  floatScore(state, `+${earned}`);
  const bits = [];
  if (word.length >= RULES.longWordLength) bits.push('long-word bonus +5');
  if (state.streak >= RULES.streakBonusAfter) bits.push(`streak x${state.streak} +2`);
  say(
    state,
    `${word} lays a plank! +${earned} points${bits.length ? ` (${bits.join(', ')})` : ''} — next word starts with ${lastLetter(word)}.`,
    'good',
    4000,
  );
  state.requiredLetter = lastLetter(word);
  if (state.lettersPlaced >= CHASM.lettersToCross) finishRound(state, true);
  return true;
}

/** Reveal a clue for the next word: its first two letters and its length. */
export function useHint(state) {
  if (state.screen !== SCREEN_PLAY || state.hintUsed) return false;
  if (state.score < RULES.hintCost) {
    say(state, `A hint costs ${RULES.hintCost} points — you have ${state.score}.`, 'bad', 3000);
    return false;
  }
  const candidates = wordsStartingWith(state.requiredLetter).filter((w) => !state.used.has(w));
  if (candidates.length === 0) {
    say(state, 'No fresh words left for that letter — that should never happen.', 'bad', 3000);
    return false;
  }
  const word = candidates[Math.floor(state.rng() * candidates.length)];
  state.score -= RULES.hintCost;
  state.hintUsed = true;
  say(state, `Hint (-${RULES.hintCost}): a ${word.length}-letter word starting ${word.slice(0, 2).toUpperCase()}…`, 'info', 5000);
  return true;
}

/** End the round, win or lose, with the win bonus for hearts kept. */
export function finishRound(state, won) {
  state.won = won;
  state.screen = SCREEN_OVER;
  state.typed = '';
  if (won) {
    const bonus = state.hearts * RULES.winBonusPerHeart;
    state.score += bonus;
    say(state, `You crossed! Heart bonus +${bonus}.`, 'good', 5000);
  }
}

/** Advance the clock: drain the per-word timer, age floaters and toasts. */
export function tick(state, dtMs) {
  state.now += dtMs;
  state.floaters = state.floaters.filter((f) => state.now - f.born < f.life);
  if (state.screen !== SCREEN_PLAY) return;
  state.timeLeft -= dtMs / 1000;
  if (state.timeLeft > 0) return;
  state.hearts -= 1;
  state.streak = 0;
  state.timeLeft = RULES.secondsPerWord;
  if (state.hearts <= 0) {
    finishRound(state, false);
    say(state, 'Out of time — the last plank rots and the bridge is lost.', 'bad', 5000);
  } else {
    say(state, `Out of time! A heart is lost — ${state.hearts} left. The word still starts with ${state.requiredLetter}.`, 'bad', 4000);
  }
}
