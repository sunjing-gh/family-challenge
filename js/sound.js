// Little chiptune sounds made on the fly, with a mute switch.
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('fc.muted') === '1'; } catch { /* ignore */ }

export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem('fc.muted', muted ? '1' : '0'); } catch { /* ignore */ }
}

function tone(freq, start, dur, type = 'square', vol = 0.06) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
}

const TUNES = {
  boop: [[660, 0, 0.08]],
  oops: [[392, 0, 0.12], [311, 0.12, 0.2]],
  reminder: [[784, 0, 0.1], [988, 0.12, 0.14]],
  sparkle: [[880, 0, 0.08], [1175, 0.08, 0.08], [1568, 0.16, 0.16]],
  confetti: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.25]],
  tick: [[1200, 0, 0.02, 'triangle', 0.05]],
  jump: [[440, 0, 0.06], [660, 0.06, 0.06], [880, 0.12, 0.1]],
  snore: [[180, 0, 0.35, 'triangle', 0.08], [140, 0.4, 0.4, 'triangle', 0.06]],
  tune: [[523, 0, 0.12, 'triangle'], [659, 0.14, 0.12, 'triangle'], [784, 0.28, 0.12, 'triangle'], [659, 0.42, 0.12, 'triangle'], [1047, 0.56, 0.22, 'triangle']],
  sneeze: [[700, 0, 0.08, 'triangle'], [760, 0.12, 0.08, 'triangle'], [300, 0.3, 0.15, 'sawtooth', 0.05]],
};

export function play(name) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    for (const [f, s, d, t, v] of TUNES[name] || TUNES.boop) tone(f, s, d, t, v);
  } catch { /* no audio, no problem */ }
}
