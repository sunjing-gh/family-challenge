// Background music: the 8-bit loop from the intro video (square lead,
// triangle bass, soft hats and kick, C major, 128 bpm), played live with Web
// Audio. Off by default; the 🎵 button in the top bar turns it on.
const BPM = 128, BEAT = 60 / BPM, BAR16 = 16 * BEAT;
const A = 'E5 G5 C6 - G5 E5 D5 - | F5 A5 C6 - A5 G5 F5 - | E5 G5 A5 G5 E5 C5 D5 - | G4 B4 D5 F5 E5 - D5 . |';
const B = 'E5 G5 C6 - D6 C6 A5 - | F5 A5 C6 - E6 D6 C6 - | A5 G5 E5 C5 D5 E5 F5 D5 | C5 . E5 G5 C6 - . . |';
const CHORDS = ['C3', 'F3', 'A2', 'G2', 'C3', 'F3', 'G2', 'C3'];
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => NOTE[s[0]] + (s.includes('#') ? 1 : 0) + 12 * (+s.slice(-1) + 1);
const hz = n => 440 * 2 ** ((n - 69) / 12);

// Melody as [eighth-note offset, length in eighths, midi note].
function notes(mel) {
  const toks = mel.replace(/\|/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < toks.length;) {
    let n = 1;
    while (toks[i + n] === '-') n++;
    if (toks[i] !== '.') out.push([i, n, midi(toks[i])]);
    i += n;
  }
  return out;
}
const PHRASES = [notes(A), notes(B)];

let ctx = null, master = null, pulse = null, noise = null, timer = null;
let on = false, nextPhrase = 0, k = 0;
try { on = localStorage.getItem('fc.music') === '1'; } catch { /* ignore */ }

export const musicOn = () => on;

function setup() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.18;
  master.connect(ctx.destination);
  // A 25% pulse wave, like the video's square lead.
  const N = 32, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) { re[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * 0.25); im[n] = 0; }
  pulse = ctx.createPeriodicWave(re, im);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 80);
}

function voice(t, len, freq, kind, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  if (kind === 'pulse') o.setPeriodicWave(pulse); else o.type = kind;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.setValueAtTime(vol, Math.max(t + 0.006, t + len - 0.06));
  g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + len + 0.02);
}

function schedulePhrase(t0, idx) {
  for (const [i, n, m] of PHRASES[idx % 2]) voice(t0 + i * BEAT / 2, n * BEAT / 2, hz(m), 'pulse', 0.16);
  for (let bar = 0; bar < 4; bar++) {
    const root = midi(CHORDS[(idx % 2) * 4 + bar]);
    for (let b = 0; b < 4; b++) {
      const t = t0 + (bar * 4 + b) * BEAT;
      voice(t, BEAT * 0.9, hz(root + (b % 2 ? 12 : 0)), 'triangle', 0.22);
      const hat = ctx.createBufferSource(), hg = ctx.createGain();
      hat.buffer = noise; hg.gain.value = 0.05;
      hat.connect(hg).connect(master); hat.start(t + BEAT / 2);
      if (b % 2 === 0) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g).connect(master); o.start(t); o.stop(t + 0.13);
      }
    }
  }
}

// Schedules a phrase a little ahead of time, so the loop never stutters.
function tick() {
  while (nextPhrase < ctx.currentTime + 1) { schedulePhrase(nextPhrase, k++); nextPhrase += BAR16; }
}

function start() {
  try {
    setup();
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0.18, ctx.currentTime);
    nextPhrase = ctx.currentTime + 0.1; k = 0;
    clearInterval(timer);
    tick();
    timer = setInterval(tick, 250);
  } catch { /* no audio, no problem */ }
}

function stop() {
  clearInterval(timer); timer = null;
  if (!ctx) return;
  // Silence what is already scheduled.
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.disconnect();
  master = ctx.createGain();
  master.connect(ctx.destination);
}

export function setMusic(v) {
  on = !!v;
  try { localStorage.setItem('fc.music', on ? '1' : '0'); } catch { /* ignore */ }
  if (on) start(); else stop();
}

// Browsers only allow sound after a tap, so if music was left on, start it
// with the first tap on the page.
if (on && typeof document !== 'undefined') {
  const kick = () => { document.removeEventListener('pointerdown', kick); if (on && !timer) start(); };
  document.addEventListener('pointerdown', kick);
}
// Pause while the app is in the background.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!on || !ctx) return;
    if (document.visibilityState === 'hidden') ctx.suspend(); else ctx.resume();
  });
}
