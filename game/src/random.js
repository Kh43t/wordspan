// A small seeded random source (mulberry32) so a screenshot scene and a
// replayed round always come out the same way for the same seed. Real play
// seeds from the clock; the shot scenes seed from the URL.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer from 0 (inclusive) to `n` (exclusive). */
export function intBelow(rng, n) {
  return Math.floor(rng() * n);
}

/** One element of `items`, picked by the rng. */
export function pick(rng, items) {
  return items[intBelow(rng, items.length)];
}

/** A copy of `items` shuffled in place order by the rng (Fisher-Yates). */
export function shuffled(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = intBelow(rng, i + 1);
    const held = out[i];
    out[i] = out[j];
    out[j] = held;
  }
  return out;
}
