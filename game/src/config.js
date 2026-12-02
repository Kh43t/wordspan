// Wordspan tuning and look, all in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The chasm the bridge must span: left cliff edge to right cliff edge, and the
// deck height the walker and planks sit on.
export const CHASM = { left: 150, right: 1130, deckY: 452, lettersToCross: 48 };

// One round: three hearts, twenty seconds to find each next word.
export const RULES = {
  hearts: 3,
  secondsPerWord: 20,
  minWordLength: 3,
  longWordLength: 6,
  longWordBonus: 5,
  streakBonusAfter: 3,
  streakBonus: 2,
  hintCost: 5,
  winBonusPerHeart: 10,
};

// Letters a round is allowed to open with: every one of them has plenty of
// words behind it in the wordbook, so the first word is never a dead end.
export const OPENING_LETTERS = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'L', 'M', 'P', 'R', 'S', 'T', 'W'];

export const PALETTE = {
  skyTop: '#1b2044',
  skyBottom: '#3b2c50',
  star: '#e8e4f5',
  moon: '#f2d98c',
  cliff: '#8a5a33',
  cliffDark: '#6b4423',
  grass: '#7fae5a',
  grassDark: '#5d8a42',
  void: '#0c0e1d',
  plank: '#b07a45',
  plankEdge: '#8a5a2e',
  plankFresh: '#e8b25c',
  plankText: '#2e1d0e',
  rope: '#d8c49a',
  walker: '#f2c94c',
  walkerDark: '#2e2a1e',
  panel: '#232744',
  panelEdge: '#3a4066',
  text: '#f4efe6',
  muted: '#a8a3b8',
  gold: '#f2c94c',
  good: '#7fd08a',
  bad: '#e5534b',
  input: '#14172a',
  inputEdge: '#4a5078',
  timer: '#7fd08a',
  timerLow: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordspan.best';
