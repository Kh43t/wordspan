// The wordbook: plain, common English words, 3 to 8 letters long, grouped by
// their first letter. Every word's last letter has words that start with it
// somewhere in this book (no word ends in Q, J, Z, X or V), so a chain can
// always continue. Keep it that way when adding words: a word that ends in a
// letter with no followers is a dead end for the player who plays it.

export const WORDS_BY_FIRST = {
  A: ['apple', 'anchor', 'amber', 'answer', 'angle', 'animal', 'april', 'arrow', 'artist', 'autumn', 'alarm', 'afraid'],
  B: ['banana', 'basket', 'beach', 'beacon', 'berry', 'better', 'bicycle', 'blanket', 'blossom', 'brave', 'bread', 'bridge'],
  C: ['candle', 'castle', 'center', 'cherry', 'circle', 'clever', 'climate', 'cloud', 'coffee', 'comet', 'copper', 'courage'],
  D: ['daisy', 'danger', 'desert', 'diamond', 'dinner', 'doctor', 'dolphin', 'dragon', 'dream', 'drum', 'duck', 'dwarf'],
  E: ['eagle', 'earth', 'easel', 'echo', 'eight', 'elder', 'ember', 'engine', 'enjoy', 'escape'],
  F: ['falcon', 'family', 'feather', 'fence', 'fever', 'field', 'finger', 'fire', 'flower', 'forest', 'fortune', 'friend'],
  G: ['garden', 'gentle', 'giant', 'gift', 'glacier', 'glass', 'globe', 'golden', 'goose', 'grape', 'grass', 'green'],
  H: ['hammer', 'harbor', 'happy', 'harvest', 'heart', 'heaven', 'helmet', 'hero', 'hidden', 'hill', 'honey', 'horse'],
  I: ['ice', 'idea', 'igloo', 'image', 'impact', 'inch', 'indeed', 'indoor', 'infant', 'island'],
  J: ['jacket', 'jam', 'jelly', 'jewel', 'join', 'joke', 'journey', 'jump'],
  K: ['keen', 'keep', 'kettle', 'key', 'kick', 'kind', 'king', 'kite'],
  L: ['ladder', 'lake', 'lamp', 'lantern', 'laugh', 'lazy', 'leaf', 'lemon', 'letter', 'lion', 'little', 'lively'],
  M: ['magic', 'magnet', 'mango', 'maple', 'marble', 'market', 'mask', 'meadow', 'melon', 'memory', 'mentor', 'middle'],
  N: ['nail', 'narrow', 'nation', 'native', 'nature', 'near', 'needle', 'nephew', 'nest', 'noble'],
  O: ['oak', 'oasis', 'ocean', 'october', 'offer', 'olive', 'onion', 'open', 'orange', 'orbit'],
  P: ['palace', 'paper', 'parade', 'parent', 'park', 'party', 'path', 'peach', 'pencil', 'people', 'pepper', 'piano'],
  Q: ['queen', 'quest', 'quick', 'quiet', 'quilt', 'quite'],
  R: ['rabbit', 'radio', 'rainbow', 'rain', 'raisin', 'rapid', 'raven', 'reach', 'ready', 'reason', 'ribbon', 'river'],
  S: ['sailor', 'salmon', 'sand', 'school', 'science', 'season', 'secret', 'seed', 'shadow', 'shark', 'sheep', 'silver'],
  T: ['table', 'talent', 'teacher', 'temple', 'tent', 'tiger', 'timber', 'tomato', 'tower', 'town', 'trail', 'treasure'],
  U: ['umbrella', 'uncle', 'under', 'union', 'unique', 'unit', 'until', 'upon'],
  V: ['valley', 'vapor', 'velvet', 'venture', 'verse', 'vessel', 'victory', 'village'],
  W: ['wagon', 'wallet', 'walnut', 'wander', 'warm', 'water', 'wave', 'wealth', 'weather', 'whale', 'wheat', 'window'],
  X: ['xenon', 'xylem'],
  Y: ['yarn', 'year', 'yellow', 'yes', 'yield', 'yoga', 'yolk', 'young'],
  Z: ['zebra', 'zenith', 'zero', 'zip', 'zone', 'zoom'],
};

/** All words, flat, in book order. */
export const ALL_WORDS = Object.values(WORDS_BY_FIRST).flat();

/** Words starting with `letter` (a single capital A-Z), in book order. */
export function wordsStartingWith(letter) {
  return WORDS_BY_FIRST[letter.toUpperCase()] ?? [];
}

/** True when `word` is in the book (case-insensitive). */
export function isWord(word) {
  const lower = word.toLowerCase();
  if (lower.length < 1) return false;
  const group = WORDS_BY_FIRST[lower[0].toUpperCase()];
  return group !== undefined && group.includes(lower);
}

/** The last letter of a word, capitalised, for chaining. */
export function lastLetter(word) {
  return word[word.length - 1].toUpperCase();
}
