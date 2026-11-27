// BOARDOM TV sound. Everything is synthesized in the browser, so there are no sound files.
//   play(name)        one-shot effects. UI sounds share one pitch family: up = yes, down = no.
//   blip(who, ch)     talking noises. One short voiced syllable per letter, a different voice per character.
//   music(track)      quiet looping tunes built from a few rules per track.
//   crowd(kind)       applause, cheer, aww, gasp, laugh
let AC = null, master = null, bus = {};
let muted = false;
export const ready = () => !!AC;

export function unlock() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004;
  master = AC.createGain(); master.gain.value = 0.9; master.connect(comp).connect(AC.destination);
  for (const [k, v] of [['sfx', 1], ['voice', 0.9], ['music', 0.55], ['crowd', 0.7]]) { bus[k] = AC.createGain(); bus[k].gain.value = v; bus[k].connect(master); }
  play('join');
  if (wantTrack) startMusic(wantTrack);
}
// M on the TV steps through: everything on, no music, everything off.
let soundMode = 0;
export function cycleSound() {
  soundMode = (soundMode + 1) % 3; muted = soundMode === 2;
  if (master) { master.gain.value = muted ? 0 : 0.9; bus.music.gain.value = soundMode === 0 ? 0.55 : 0; }
  return ['SOUND ON', 'MUSIC OFF', 'SOUND OFF'][soundMode];
}

function tone(f, d, type = 'square', v = 0.08, slide = 0, delay = 0, to = 'sfx') {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(bus[to]); o.start(t0); o.stop(t0 + d + 0.03);
}
let noiseBuf = null;
function noise(d, v = 0.1, delay = 0, o = {}) {
  if (!AC) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), g = AC.createGain(), t0 = AC.currentTime + delay;
  s.buffer = noiseBuf; s.loop = true;
  let node = s;
  if (o.f) { const f = AC.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f, t0); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + d); f.Q.value = o.q || 1; node = s.connect(f); }
  g.gain.setValueAtTime(o.swell ? 0.0001 : v, t0);
  if (o.swell) g.gain.linearRampToValueAtTime(v, t0 + d * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  node.connect(g).connect(bus[o.to || 'sfx']); s.start(t0, Math.random()); s.stop(t0 + d + 0.03);
}
const seq = (notes, step, d, type, v, to) => notes.forEach((f, i) => f && tone(f, d, type, v, 0, i * step, to));

// The UI family lives on one pentatonic scale so everything sounds related.
const P = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
let coinStep = 0, coinAt = 0;
const SFX = {
  join: () => seq([P[0], P[2], P[4]], 0.07, 0.12, 'square', 0.07),
  pick: () => seq([P[2], P[4]], 0.05, 0.1, 'triangle', 0.12),
  back: () => seq([P[3], P[0]], 0.06, 0.1, 'triangle', 0.1),
  denied: () => tone(160, 0.22, 'square', 0.08),
  turn: () => { seq([P[0], P[2], P[3], P[5]], 0.08, 0.16, 'square', 0.07); noise(0.25, 0.05, 0, { f: 6000, type: 'highpass' }); },
  round: () => { seq([392, 523, 659, 784, 1047], 0.1, 0.22, 'square', 0.07); tone(131, 0.5, 'triangle', 0.14); },
  rattle: () => { for (let i = 0; i < 6; i++) noise(0.03, 0.09, i * 0.045 + Math.random() * 0.02, { f: 1800 + Math.random() * 2500, q: 3 }); },
  thunk: () => { tone(110, 0.22, 'sine', 0.3, -60); noise(0.09, 0.2, 0, { f: 900, type: 'lowpass' }); },
  dice: () => seq([P[1], P[3], P[6]], 0.06, 0.14, 'square', 0.08),
  step: () => { tone(190 + Math.random() * 50, 0.05, 'triangle', 0.1, 60); noise(0.03, 0.03, 0, { f: 500, type: 'lowpass' }); },
  hop: () => tone(300, 0.12, 'sine', 0.1, 300),
  land: () => { tone(140, 0.12, 'sine', 0.22, -50); noise(0.08, 0.08, 0, { f: 700, type: 'lowpass' }); },
  coin: () => { const n = AC ? AC.currentTime : 0; coinStep = n - coinAt < 0.5 ? Math.min(6, coinStep + 1) : 0; coinAt = n; tone(P[2 + coinStep], 0.06, 'square', 0.06); tone(P[Math.min(8, 4 + coinStep)], 0.18, 'square', 0.06, 0, 0.06); },
  count: () => tone(1320, 0.03, 'square', 0.035),
  bad: () => { tone(220, 0.3, 'sawtooth', 0.07, -110); tone(110, 0.35, 'square', 0.05, -40, 0.05); },
  sad: () => seq([392, 370, 349, 330], 0.16, 0.3, 'triangle', 0.1),
  soup: () => { seq([523, 659, 784, 1047, 1319, 1568], 0.09, 0.3, 'square', 0.07); seq([262, 0, 392, 0, 523], 0.09, 0.4, 'triangle', 0.1); noise(0.9, 0.05, 0.4, { f: 7000, type: 'highpass' }); },
  sparkle: () => { for (let i = 0; i < 6; i++) tone(1500 + Math.random() * 2000, 0.09, 'sine', 0.04, 0, i * 0.04); },
  whoosh: () => noise(0.4, 0.14, 0, { f: 400, f2: 3000, q: 1.2 }),
  swish: () => noise(0.18, 0.09, 0, { f: 2500, f2: 600, q: 1.5 }),
  curtain: () => { noise(0.6, 0.12, 0, { f: 300, f2: 1400, q: 0.8 }); tone(98, 0.5, 'triangle', 0.08, 30); },
  slam: () => { tone(82, 0.35, 'sine', 0.4, -40); noise(0.2, 0.25, 0, { f: 1200, type: 'lowpass' }); tone(660, 0.08, 'square', 0.05); },
  pop: () => tone(500, 0.07, 'sine', 0.14, 500),
  event: () => seq([P[0], P[2], P[0], P[3]], 0.08, 0.1, 'triangle', 0.1),
  drum: () => { for (let i = 0; i < 22; i++) noise(0.045, 0.05 + i * 0.004, i * 0.055, { f: 2400, q: 0.8 }); tone(120, 0.35, 'sine', 0.3, -60, 1.25); noise(0.5, 0.14, 1.25, { f: 6000, type: 'highpass' }); },
  frenzy: () => seq([311, 415, 311, 415, 622], 0.12, 0.14, 'sawtooth', 0.06),
  mgstart: () => { seq([392, 523, 659, 784, 659, 784, 1047], 0.085, 0.14, 'square', 0.07); tone(196, 0.6, 'triangle', 0.12); },
  tick: () => { tone(880, 0.09, 'square', 0.08); tone(220, 0.12, 'sine', 0.2, -40); },
  go: () => { seq([1047, 1319, 1568], 0.03, 0.45, 'square', 0.07); noise(0.3, 0.1, 0, { f: 5000, type: 'highpass' }); },
  whistle: () => { tone(2100, 0.12, 'sine', 0.12, 80); tone(2100, 0.5, 'sine', 0.12, -200, 0.16); },
  draw: () => { noise(0.2, 0.25); tone(1500, 0.25, 'square', 0.1); },
  bomb: () => { noise(0.7, 0.32, 0, { f: 2400, f2: 90, type: 'lowpass' }); tone(100, 0.6, 'sawtooth', 0.14, -70); },
  zap: () => { tone(1800, 0.2, 'sawtooth', 0.07, -1500); noise(0.12, 0.08, 0, { f: 4000, q: 2 }); },
  heckle: () => tone(700 + Math.random() * 300, 0.06, 'triangle', 0.06),
  note: () => tone([523, 659, 784, 659][Math.floor(Math.random() * 4)], 0.16, 'triangle', 0.07),
  pad0: () => tone(330, 0.3, 'triangle', 0.12), pad1: () => tone(415, 0.3, 'triangle', 0.12), pad2: () => tone(494, 0.3, 'triangle', 0.12), pad3: () => tone(622, 0.3, 'triangle', 0.12),
  honk: () => { tone(330, 0.25, 'sawtooth', 0.08); tone(415, 0.25, 'sawtooth', 0.08); },
  crash: () => { noise(0.5, 0.3, 0, { f: 3000, f2: 200, type: 'lowpass' }); for (let i = 0; i < 5; i++) tone(900 + Math.random() * 2500, 0.1, 'square', 0.03, 0, i * 0.03); },
  gulp: () => { tone(220, 0.09, 'sine', 0.16, 180); tone(180, 0.1, 'sine', 0.16, 260, 0.14); },
  win: () => { seq([523, 659, 784, 1047, 784, 1047, 1319], 0.13, 0.22, 'square', 0.07); seq([262, 330, 392, 523, 392, 523, 659], 0.13, 0.3, 'triangle', 0.09); },
  fanfare: () => { seq([523, 523, 523, 698, 880, 784, 1047], 0.11, 0.2, 'square', 0.07); seq([175, 0, 0, 233, 0, 262, 349], 0.11, 0.35, 'triangle', 0.11); },
};
export function play(n) { if (AC && SFX[n]) SFX[n](); }

// ---------------------------------------------------------------- crowd
export function crowd(kind) {
  if (!AC) return;
  if (kind === 'clap' || kind === 'cheer') {
    const d = kind === 'cheer' ? 2.4 : 1.5;
    for (let i = 0; i < d * 60; i++) noise(0.025, 0.035 + Math.random() * 0.03, Math.random() * d * (0.6 + 0.4 * Math.random()), { f: 1200 + Math.random() * 2600, q: 1.5, to: 'crowd' });
    if (kind === 'cheer') { noise(1.6, 0.07, 0, { f: 900, f2: 2600, q: 0.7, swell: true, to: 'crowd' }); [392, 494, 587].forEach((f) => tone(f, 1.2, 'sawtooth', 0.012, f * 0.25, 0, 'crowd')); }
  }
  if (kind === 'aww') [440, 370, 311].forEach((f, i) => tone(f * (1 + i * 0.004), 0.9, 'sawtooth', 0.02, -f * 0.22, 0, 'crowd'));
  if (kind === 'gasp') noise(0.45, 0.1, 0, { f: 700, f2: 3200, q: 0.8, swell: true, to: 'crowd' });
  if (kind === 'laugh') for (let i = 0; i < 7; i++) tone(330 + Math.random() * 180, 0.09, 'sawtooth', 0.018, -60, i * 0.11 + Math.random() * 0.03, 'crowd');
}

// ---------------------------------------------------------------- talking
// Each voice is a buzzy tone pushed through a vowel-shaped filter, like a tiny mouth.
const VOICES = {
  hosto: { base: 150, wave: 'sawtooth', len: 0.085, vol: 0.2, range: [0, 3, 5, 7, 10] },
  zim: { base: 560, wave: 'square', len: 0.05, vol: 0.07, range: [0, 6, 1, 7, 11], warble: 30 },
  carl: { base: 230, wave: 'triangle', len: 0.09, vol: 0.25, range: [0, 2, 4, 7] },
  tax: { base: 92, wave: 'sawtooth', len: 0.11, vol: 0.2, range: [0, 1, 3] },
};
const FORMANT = { a: 850, e: 520, i: 320, o: 460, u: 350 };
const lastNote = {};
export function voiceFor(key, idx) { if (!VOICES[key]) VOICES[key] = { base: 260 + ((idx * 97) % 360), wave: idx % 2 ? 'square' : 'sawtooth', len: 0.06, vol: idx % 2 ? 0.07 : 0.16, range: [0, 2, 4, 7, 9] }; return key; }
export function blip(who, ch, isEnd) {
  if (!AC) return;
  const v = VOICES[who] || VOICES.hosto;
  const c = ch.toLowerCase(), code = c.charCodeAt(0);
  if (!/[a-z0-9]/.test(c)) return;
  let k = code % v.range.length;
  if (k === lastNote[who]) k = (k + 1) % v.range.length; // never the same syllable twice in a row
  lastNote[who] = k;
  const vowel = 'aeiou'.includes(c), loud = ch !== c;
  const f = v.base * Math.pow(2, (v.range[k] + (loud ? 4 : 0) - (isEnd ? 5 : 0)) / 12);
  const d = v.len * (vowel ? 1.5 : 1) * (isEnd ? 2.2 : 1), t0 = AC.currentTime;
  const o = AC.createOscillator(), bp = AC.createBiquadFilter(), g = AC.createGain();
  o.type = v.wave; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * (isEnd ? 0.8 : 1.06), t0 + d);
  if (v.warble) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = v.warble; lg.gain.value = f * 0.08; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + d + 0.02); }
  bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.setValueAtTime(FORMANT['aeiou'[code % 5]] * (v.base > 400 ? 2 : 1.3), t0);
  bp.frequency.linearRampToValueAtTime(FORMANT['aeiou'[(code + 2) % 5]] * (v.base > 400 ? 2 : 1.3), t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v.vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(bp).connect(g).connect(bus.voice); o.start(t0); o.stop(t0 + d + 0.02);
}

// ---------------------------------------------------------------- music
// A track is a key, a tempo, four chords and a feel. Notes are scheduled a little ahead of time.
const TRACKS = {
  lobby: { bpm: 96, root: 48, chords: [0, 5, 3, 4], scale: [0, 2, 4, 5, 7, 9, 11], motif: [0, 2, 4, 2, 5, 4, 2, 1], feel: 'bounce' },
  board: { bpm: 108, root: 50, chords: [0, 3, 4, 0], scale: [0, 2, 4, 5, 7, 9, 11], motif: [4, 2, 0, 2, 4, 4, 5, 4], feel: 'walk' },
  frenzy: { bpm: 132, root: 47, chords: [0, 5, 6, 4], scale: [0, 2, 3, 5, 7, 8, 10], motif: [0, 0, 2, 0, 4, 2, 6, 4], feel: 'chase' },
  mgA: { bpm: 138, root: 52, chords: [0, 4, 5, 3], scale: [0, 2, 4, 5, 7, 9, 11], motif: [0, 2, 4, 7, 4, 2, 4, 5], feel: 'chase' },
  mgB: { bpm: 120, root: 45, chords: [0, 5, 3, 6], scale: [0, 2, 3, 5, 7, 8, 10], motif: [7, 4, 2, 4, 0, 2, 4, 2], feel: 'sneak' },
  mgC: { bpm: 150, root: 55, chords: [0, 3, 0, 4], scale: [0, 2, 4, 7, 9, 12, 14], motif: [0, 2, 4, 2, 3, 4, 5, 4], feel: 'bounce' },
  mgD: { bpm: 112, root: 49, chords: [0, 2, 5, 4], scale: [0, 2, 4, 5, 7, 9, 10], motif: [4, 4, 2, 0, 2, 4, 6, 4], feel: 'walk' },
  drive: { bpm: 144, root: 43, chords: [0, 0, 3, 4], scale: [0, 3, 5, 6, 7, 10, 12], motif: [0, 2, 4, 2, 6, 4, 2, 0], feel: 'chase' },
  results: { bpm: 116, root: 53, chords: [0, 4, 5, 3], scale: [0, 2, 4, 5, 7, 9, 11], motif: [0, 4, 7, 4, 2, 4, 5, 7], feel: 'bounce' },
};
let track = null, wantTrack = null, nextAt = 0, stepN = 0, timer = null;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function schedule() {
  if (!AC || !track) return;
  const T = TRACKS[track], stepLen = 60 / T.bpm / 2;
  while (nextAt < AC.currentTime + 0.25) {
    const bar = Math.floor(stepN / 8) % 4, s = stepN % 8, deg = T.chords[bar];
    const note = (d, oct) => hz(T.root + 12 * oct + T.scale[(deg + d) % T.scale.length] + 12 * Math.floor((deg + d) / T.scale.length));
    const at = nextAt - AC.currentTime;
    // bass
    if (T.feel === 'chase' ? s % 2 === 0 : s === 0 || s === 4 || (T.feel === 'bounce' && s === 3)) tone(note(s === 4 ? 4 : 0, 0), stepLen * (T.feel === 'chase' ? 0.9 : 1.6), 'triangle', 0.11, 0, at, 'music');
    // lead
    const m = T.motif[(s + (bar === 3 ? 3 : 0)) % 8];
    if (T.feel !== 'sneak' || s % 2 === 0) if (!(bar % 2 === 1 && s === 7)) tone(note(m, 2), stepLen * 0.8, 'square', 0.022, 0, at, 'music');
    // chord stab on the off beat
    if (s === 2 || s === 6) [0, 2, 4].forEach((d) => tone(note(d, 1), stepLen * 0.6, 'triangle', 0.02, 0, at, 'music'));
    // drums
    if (s % 4 === 0) { tone(120, 0.12, 'sine', 0.16, -70, at, 'music'); }
    if (s % 4 === 2) noise(0.07, 0.05, at, { f: 1800, q: 0.7, to: 'music' });
    if (T.feel !== 'sneak' || s % 2 === 0) noise(0.025, 0.02, at, { f: 8000, type: 'highpass', to: 'music' });
    nextAt += stepLen; stepN++;
  }
}
function startMusic(name) {
  track = name; stepN = 0; nextAt = AC.currentTime + 0.08;
  if (!timer) timer = setInterval(schedule, 90);
}
export function music(name) {
  if (name && !TRACKS[name]) name = null;
  if (name === wantTrack) return;
  wantTrack = name;
  if (!AC) return;
  if (!name) { track = null; return; }
  startMusic(name);
}
