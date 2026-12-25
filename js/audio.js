// BOARDOM TV sound. Every sound effect and most of the music is a real recording from Kenney's free CC0 packs.
// The theme, the board, Back Room, last-turns, results and end music, the winner sting and the short jingles are BOARDOM's own (dev/music/).
// See js/sounds.js for which file plays when, and assets/audio/CREDITS.md for where they come from.
//   play(name)        one-shot effects
//   blip(who, ch)     talking noises: a short sample per letter, a different voice per character
//   music(track)      looping background music with a short crossfade
//   crowd(kind)       clap, cheer, aww, gasp, laugh
import { AUDIO_BASE, SFX, VOICES, PLAYER_VOICES, MUSIC, MUSIC_LEN, MUSIC_RESUME, OWN } from './sounds.js?v=12242150';
import { RECORDINGS } from './slone.js?v=12242150';

let AC = null, master = null, bus = {}, comp = null, sdest = null;
const buf = {};            // file name -> decoded sound
const loading = {};
export const ready = () => !!AC && AC.state !== 'suspended'; // a phone's button can start the show, but the browser may still want a press on the TV for sound

function decode(ab) { return new Promise((res, rej) => { const p = AC.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }); }
// Unpacking every effect at the same moment made the first seconds of the opening stutter, so four go at a time. The
// files themselves are fetched while the title screen waits (prefetch), so the first press has nothing to download.
let decoding = 0; const queue = [];
const nextDecode = () => { while (decoding < 4 && queue.length) { decoding++; queue.shift()(); } };
const decodeSoon = (ab) => new Promise((res, rej) => { queue.push(() => decode(ab).then(res, rej).finally(() => { decoding--; nextDecode(); })); nextDecode(); });
const bytes = {};
const grab = (key) => bytes[key] || (bytes[key] = fetch(AUDIO_BASE + key + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))));
const effectFiles = () => { const files = new Set(); for (const s of Object.values(SFX)) s.f.forEach((f) => files.add(f)); for (const v of Object.values(VOICES)) files.add(v.f); PLAYER_VOICES.forEach((f) => files.add(f)); return [...files]; };
export function prefetch() { for (const f of effectFiles()) grab('sfx/' + f).catch(() => { delete bytes['sfx/' + f]; }); }
function load(dir, name) {
  const key = dir + '/' + name;
  if (!loading[key]) loading[key] = grab(key).then(decodeSoon).then((b) => (buf[key] = b)).catch(() => null).finally(() => { delete bytes[key]; });
  return loading[key];
}
// Slone's own recordings: files in assets/audio/slone/, listed by slot in slone.js. Loaded like any other sound.
// ownBuf(slot) hands back one take at random, or null when the slot is empty or the file would not load.
const ownFiles = (slot) => (Array.isArray(RECORDINGS[slot]) ? RECORDINGS[slot] : []).filter((f) => typeof f === 'string' && f.trim());
function loadOwn(file) {
  const key = 'slone/' + file;
  if (!loading[key]) loading[key] = fetch(AUDIO_BASE + key).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then(decode).then((b) => (buf[key] = b)).catch(() => { console.warn('BOARDOM: could not load your recording assets/audio/' + key); return null; });
  return loading[key];
}
function ownBuf(slot) { const got = ownFiles(slot).map((f) => buf['slone/' + f]).filter(Boolean); return got.length ? pickOf(got) : null; }
function fireBuf(b, o = {}) {
  if (!AC || !b) return;
  const s = AC.createBufferSource(), g = AC.createGain(), t0 = AC.currentTime + (o.delay || 0);
  s.buffer = b; g.gain.setValueAtTime(o.vol == null ? 1 : o.vol, t0); s.connect(g).connect(bus[o.to || 'sfx']); s.start(t0);
}
export function unlock() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  comp = AC.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.004;
  master = AC.createGain(); master.gain.value = 0.9; master.connect(comp).connect(AC.destination);
  for (const k of ['sfx', 'voice', 'music', 'crowd']) { bus[k] = AC.createGain(); bus[k].connect(master); }
  applyVol();
  // effects first (small), then the music
  Promise.all(effectFiles().map((f) => load('sfx', f))).then(() => { play('join'); });
  for (const slot of Object.keys(RECORDINGS)) ownFiles(slot).forEach(loadOwn);
  if (wantTrack) startMusic(wantTrack);
  (async () => { for (const f of new Set(Object.values(MUSIC))) await fetchMusic(f); })();
}
const MUSIC_VOL = 0.38;
// Volume, 0 to 10 each: everything, the music, the effects (and the crowd), the voices. Set from the Booth, the VIP's
// phone or M on the TV (playtest 3: one ON / NO MUSIC / OFF switch was not enough). Kept in game.js's room settings.
const BASE = { music: MUSIC_VOL, sfx: 1, crowd: 0.8, voice: 0.9 };
let vol = { all: 8, music: 7, fx: 8, voice: 8 }, volKey = '';
const level = (n) => Math.pow(Math.max(0, Math.min(10, n)) / 10, 1.6); // an even step for the ear, not for the number
const musicLevel = () => BASE.music * level(vol.music);
function applyVol() {
  if (!AC) return;
  master.gain.value = 0.9 * level(vol.all) / level(8); // 8 of 10 is the old full level, 10 is a little louder
  for (const k of ['sfx', 'crowd']) bus[k].gain.value = BASE[k] * level(vol.fx) / level(8);
  bus.voice.gain.value = BASE.voice * level(vol.voice) / level(8);
  bus.music.gain.cancelScheduledValues(AC.currentTime); bus.music.gain.value = musicLevel() / level(7);
}
export function setVols(v) {
  if (!v || typeof v !== 'object') return;
  const k = JSON.stringify(v); if (k === volKey) return; volKey = k;
  vol = { ...vol, ...v }; applyVol();
}
export const vols = () => ({ ...vol });
// M on the TV steps through: everything on, no music, everything off. Hands back the new settings to save.
export function cycleSound() {
  const i = (['ALL ON', 'NO MUSIC', 'OFF'].indexOf(soundLabel()) + 1) % 3;
  return [{ all: 8, music: 7 }, { all: 8, music: 0 }, { all: 0, music: 0 }][i];
}

// Three notes on the bell. Falling: something just went wrong for good. Rising: it went back.
export function chime(down) { for (let i = 0; i < 3; i++) play('bell', { delay: i * 0.42, rate: down ? 1 - i * 0.16 : 0.68 + i * 0.16, vol: 0.8 }); }
// The crowd can be told to say nothing at all.
let hush = false;
export function setHush(b) { hush = !!b; }
export const soundLabel = () => (vol.all <= 0 ? 'OFF' : vol.music <= 0 ? 'NO MUSIC' : 'ALL ON');
// Fetch a track's bytes ahead of time, so it starts on the beat it was cued for. Needs no sound to be on yet.
export function preload(name) { if (MUSIC[name]) fetchMusic(MUSIC[name]); }
function fire(file, o = {}) {
  const b = buf['sfx/' + file]; if (!AC || !b) return;
  const s = AC.createBufferSource(), g = AC.createGain(), t0 = AC.currentTime + (o.delay || 0);
  s.buffer = b; s.playbackRate.value = o.rate || 1;
  g.gain.setValueAtTime(o.vol == null ? 1 : o.vol, t0);
  if (o.cut) g.gain.setTargetAtTime(0.0001, t0 + o.cut, 0.03);
  s.connect(g).connect(bus[o.to || 'sfx']); s.start(t0);
  if (o.cut) s.stop(t0 + o.cut + 0.25);
}
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
let coinStep = 0, coinAt = 0;
export function play(name, o = {}) {
  const d = SFX[name]; if (!AC || !d) return;
  if (name === 'drum') return drumRoll();
  // Slone's voice takes the announcer's lines when he has recorded them. The bell or tick that goes with it still plays.
  const mine = OWN.sfx[name] && ownBuf(OWN.sfx[name]);
  if (mine) { fireBuf(mine, { vol: 1, delay: o.delay, to: 'voice' }); for (const [other, delay] of d.also || []) play(other, { delay: (o.delay || 0) + delay, to: o.to }); return; }
  if (OWN.add[name]) fireBuf(ownBuf(OWN.add[name]), { vol: 1, delay: (o.delay || 0) + 0.25, to: 'voice' });
  let rate = d.r ? d.r[0] + Math.random() * (d.r[1] - d.r[0]) : 1;
  if (name === 'coin') { const n = AC.currentTime; coinStep = n - coinAt < 0.6 ? Math.min(7, coinStep + 1) : 0; coinAt = n; rate = 1 + coinStep * 0.06; } // quick coins climb in pitch
  const file = pickOf(d.f);
  fire(file, { vol: (d.v == null ? 1 : d.v) * (o.vol == null ? 1 : o.vol), rate: rate * (o.rate || 1), delay: o.delay, to: o.to });
  if (d.duck && buf['sfx/' + file]) duckMusic(d.duck, o.delay || 0, d.duckTo || 0);
  for (const [other, delay] of d.also || []) play(other, { delay: (o.delay || 0) + delay, to: o.to });
}
// A sting that owns its moment: the music steps aside for it and comes back when it has rung out.
function duckMusic(sec, delay, to = 0) {
  const g = bus.music.gain, t = AC.currentTime + delay, back = musicLevel() / level(7);
  g.cancelScheduledValues(t); g.setTargetAtTime(Math.max(0.0001, back * to), t, 0.04); g.setTargetAtTime(back, t + sec, 0.3);
}
SFX.drum = { f: SFX.roll.f };
function drumRoll() { // a roll that speeds up, then a bell
  let at = 0;
  for (let i = 0; i < 26; i++) { play('roll', { delay: at, vol: 0.5 + i * 0.03, rate: 0.9 + i * 0.01 }); at += Math.max(0.035, 0.085 - i * 0.002); }
  play('bell2', { delay: at + 0.02 }); play('thud', { delay: at + 0.02 });
}

// ---------------------------------------------------------------- crowd
export function crowd(kind) {
  if (!AC || hush) return;
  const real = OWN.crowd[kind] && ownBuf(OWN.crowd[kind]); // a real room of people, if Slone has recorded one
  if (real) return fireBuf(real, { vol: 1, to: 'crowd' });
  if (kind === 'clap' || kind === 'cheer') {
    const d = kind === 'cheer' ? 2.6 : 1.6, n = kind === 'cheer' ? 150 : 80;
    for (let i = 0; i < n; i++) { const at = Math.random() * d; play('clap', { delay: at, vol: 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, (at + 0.3) / d)), to: 'crowd' }); }
  }
  if (kind === 'aww') play('aww', { to: 'crowd' });
  if (kind === 'gasp') play('gasp', { to: 'crowd' });
  if (kind === 'laugh') for (let i = 0; i < 5; i++) play('laugh', { delay: i * 0.13 + Math.random() * 0.04, to: 'crowd' });
}

// ---------------------------------------------------------------- talking
const SCALE = [0, 2, 4, 5, 7, 9];
const lastNote = {};
export function voiceFor(key, idx) { if (!VOICES[key]) VOICES[key] = { f: PLAYER_VOICES[idx % PLAYER_VOICES.length], base: 0.85 + ((idx * 0.17) % 0.6), v: 0.5 }; return key; }
export function blip(who, ch, isEnd) {
  const v = VOICES[who] || VOICES.hosto, c = ch.toLowerCase();
  if (!AC || !/[a-z0-9]/.test(c)) return;
  let k = c.charCodeAt(0) % SCALE.length;
  if (k === lastNote[who]) k = (k + 1) % SCALE.length;   // never the same syllable twice in a row
  lastNote[who] = k;
  const semi = SCALE[k] + (ch !== c ? 3 : 0) - (isEnd ? 5 : 0);
  fire(v.f, { vol: v.v, rate: v.base * Math.pow(2, semi / 12), cut: isEnd ? 0.22 : 0.1, to: 'voice' });
}

// ---------------------------------------------------------------- music
let wantTrack = null, cur = null;
// Music is kept as the small MP3 bytes and only unpacked to play. An unpacked minute of music takes about 20 MB,
// and twenty tracks unpacked at once would sit on 110 MB of a TV browser's memory. The last three played stay unpacked.
const musicBytes = {}, musicBuf = new Map();
function fetchMusic(f) {
  if (!musicBytes[f]) musicBytes[f] = fetch(AUDIO_BASE + 'music/' + f + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).catch(() => { delete musicBytes[f]; return null; });
  return musicBytes[f];
}
async function musicBuffer(f) {
  if (musicBuf.has(f)) { const b = musicBuf.get(f); musicBuf.delete(f); musicBuf.set(f, b); return b; }
  const ab = await fetchMusic(f); if (!ab) return null;
  const b = await decode(ab.slice(0)).catch(() => null); if (!b) return null; // decoding takes the bytes away, so hand it a copy
  musicBuf.set(f, b); while (musicBuf.size > 3) musicBuf.delete(musicBuf.keys().next().value);
  return b;
}
// Loop over the track's true length. Chrome decodes these MP3s to exactly that length, so the whole buffer loops.
// A browser that leaves the encoder's sliver of silence at the start gets that much skipped and no more.
// (This used to trim quiet samples off both ends, which cut up to 60 ms of real music and made the beat stumble.)
function loopPoints(b, file) {
  const len = MUSIC_LEN[file];
  if (len && b.duration >= len - 0.003) {
    if (b.duration - len < 0.003) return [0, b.duration];
    const ch = b.getChannelData(0), most = Math.floor((b.duration - len) * b.sampleRate);
    let a = 0; while (a < most && Math.abs(ch[a]) < 0.0005) a++;
    return [a / b.sampleRate, a / b.sampleRate + len];
  }
  const ch = b.getChannelData(0); let a = 0, z = ch.length - 1;
  while (a < z && Math.abs(ch[a]) < 0.004) a++;
  while (z > a && Math.abs(ch[z]) < 0.004) z--;
  return [a / b.sampleRate, (z + 1) / b.sampleRate];
}
const leftAt = {}; // for the tracks in MUSIC_RESUME: how far into the loop each was when it last stopped
async function startMusic(name) {
  const theme = OWN.music[name] && ownFiles(OWN.music[name])[0]; // Slone's own theme, if there is one for this spot
  // The same file under another name (the title and the lobby share the theme): let it play on.
  if (!theme && cur && cur.file && cur.file === MUSIC[name]) { cur.name = name; return; }
  const b = (theme && await loadOwn(theme)) || await musicBuffer(MUSIC[name]);
  if (!b || wantTrack !== name || (cur && cur.name === name)) return;
  stopMusic();
  const s = AC.createBufferSource(), g = AC.createGain(), [a, z] = loopPoints(b, theme ? null : MUSIC[name]);
  const off = MUSIC_RESUME.includes(name) && leftAt[name] ? leftAt[name] % (z - a) : 0;
  s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z;
  g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.linearRampToValueAtTime(1, AC.currentTime + 0.5);
  s.connect(g).connect(bus.music); s.start(0, a + off);
  cur = { name, s, g, file: theme ? null : MUSIC[name], t0: AC.currentTime, off, len: z - a };
}
function stopMusic() {
  if (!cur) return;
  if (MUSIC_RESUME.includes(cur.name)) leftAt[cur.name] = (cur.off + AC.currentTime - cur.t0) % cur.len;
  const { s, g } = cur; cur = null;
  g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.12); s.stop(AC.currentTime + 0.6);
}
export function music(name) {
  if (name && !MUSIC[name]) name = null;
  if (name === wantTrack) return;
  wantTrack = name;
  if (window.__benchEvent) window.__benchEvent({ kind: 'music', name }); // AI playtest bench
  if (!AC) return;
  if (!name) return stopMusic();
  startMusic(name);
}

// ---------------------------------------------------------------- toys (fun.js): the secret heckles and the party horn
// Made on the spot with oscillators, no files: a kazoo, an air horn, a slow clap, a party horn.
// One note from an oscillator, sliding from f0 to f1. vib = how much it wobbles. Used by the toys and by the opening.
export function tone(type, f0, f1, dur, vol, at = 0, vib = 0) {
  if (!AC || hush) return;
  const t0 = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f0, t0 + at); o.frequency.linearRampToValueAtTime(f1, t0 + at + dur);
  if (vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t0 + at); l.stop(t0 + at + dur + 0.05); }
  f.type = 'bandpass'; f.frequency.value = Math.max(f0, f1) * 2; f.Q.value = 0.8;
  g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.03); g.gain.setValueAtTime(vol, t0 + at + Math.max(0.04, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
  o.connect(f).connect(g).connect(bus.sfx); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
}
// A stretch of hiss: an untuned TV, air rushing past. The band slides from f0 to f1. Made on the spot, no file.
let hissBuf = null;
export function hiss(dur, vol = 0.1, f0 = 3000, f1 = 3000, at = 0) {
  if (!AC || hush) return;
  if (!hissBuf) { const n = AC.sampleRate * 2; hissBuf = AC.createBuffer(1, n, AC.sampleRate); const d = hissBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = AC.currentTime + at, n = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = hissBuf; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(f0, t0); bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03); g.gain.setValueAtTime(vol, t0 + Math.max(0.04, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(bp).connect(g).connect(bus.sfx); n.start(t0, Math.random()); n.stop(t0 + dur + 0.05);
}
export function toy(kind) {
  if (!AC || hush) return;
  if (kind === 'KAZOO') { tone('sawtooth', 330, 392, 0.28, 0.18, 0, 9); tone('sawtooth', 392, 294, 0.5, 0.18, 0.3, 12); }
  else if (kind === 'AIR HORN') for (const f of [440, 554, 659]) { tone('sawtooth', f, f * 0.98, 0.35, 0.1, 0); tone('sawtooth', f, f * 0.98, 0.8, 0.1, 0.45); }
  else if (kind === 'SLOW CLAP') for (let i = 0; i < 4; i++) play('clap', { delay: i * 0.55, vol: 2.4, rate: 0.9 });
  else if (kind === 'TOOT!') { tone('square', 520, 880, 0.45, 0.08, 0); play('sparkle', { delay: 0.1 }); }
}

// The TV's sound as a stream, for screens that only watch (playtest 3). Null until the sound is on.
export function streamAudio() {
  if (!AC || !comp) return null;
  if (!sdest) { try { sdest = AC.createMediaStreamDestination(); comp.connect(sdest); } catch (e) { return null; } }
  return sdest.stream;
}

// GHOST IN THE MACHINE ROOM: the TV screams too when the ghost gets someone (playtest 3). Made on the spot.
export function scream() {
  if (!AC || hush) return;
  const t0 = AC.currentTime, len = Math.ceil(AC.sampleRate * 1.3), b = AC.createBuffer(1, len, AC.sampleRate), dd = b.getChannelData(0);
  for (let i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
  const n = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = b; bp.type = 'bandpass'; bp.Q.value = 2.5;
  bp.frequency.setValueAtTime(2600, t0); bp.frequency.exponentialRampToValueAtTime(450, t0 + 1.2);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.8, t0 + 0.03); g.gain.setValueAtTime(0.8, t0 + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.25);
  n.connect(bp).connect(g).connect(bus.sfx); n.start(t0);
  const o = AC.createOscillator(), og = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(1000, t0); o.frequency.exponentialRampToValueAtTime(150, t0 + 1.2); lfo.frequency.value = 21; lg.gain.value = 55; lfo.connect(lg).connect(o.frequency);
  og.gain.setValueAtTime(0.0001, t0); og.gain.exponentialRampToValueAtTime(0.3, t0 + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
  o.connect(og).connect(bus.sfx); o.start(t0); lfo.start(t0); o.stop(t0 + 1.3); lfo.stop(t0 + 1.3);
}
