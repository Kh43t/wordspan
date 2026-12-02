// Tiny synthesised sounds (Web Audio, no audio files): a key tick, a chime for
// a word that lands, a buzz for a word that does not, a low note for a lost
// heart, and a little arpeggio for crossing. Sound starts only after the
// player has pressed a key or clicked, so the browser's autoplay rules stay
// happy. `muted` is the only state; everything else is a one-shot note.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function audio() {
  if (context === null) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** One note: `freq` Hz, `seconds` long, `type` wave, `when` seconds from now. */
function note(freq, seconds, type, when, volume) {
  if (muted) return;
  const ctx = audio();
  if (ctx === null) return;
  const start = ctx.currentTime + (when ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type ?? 'sine';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume ?? 0.12, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export const sfx = {
  key() {
    note(620, 0.06, 'triangle', 0, 0.05);
  },
  click() {
    note(440, 0.07, 'triangle', 0, 0.08);
  },
  valid() {
    note(523.25, 0.12, 'sine', 0, 0.12);
    note(783.99, 0.18, 'sine', 0.09, 0.12);
  },
  invalid() {
    note(160, 0.16, 'sawtooth', 0, 0.07);
    note(120, 0.2, 'sawtooth', 0.1, 0.07);
  },
  heart() {
    note(330, 0.25, 'sine', 0, 0.1);
    note(220, 0.35, 'sine', 0.16, 0.1);
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => note(freq, 0.22, 'sine', i * 0.11, 0.12));
  },
  lose() {
    [392, 330, 262, 196].forEach((freq, i) => note(freq, 0.25, 'triangle', i * 0.13, 0.1));
  },
};
