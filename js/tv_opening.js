// The opening, shot by shot. About a minute. Any button skips it.
//
//   1  THE DEAD PARTY   A game night that ran out of game. The TV clicks on. Fifteen blobs, nothing to do.
//   2  SMALL HOURS      Close-ups of nothing happening: the clock, the couch, a house of cards, a party horn, a fly.
//   3  THE SET          Over their shoulders to the TV. Static, the test card, the news. Then nothing at all.
//   4  HOSTO            A curtain. A drum roll. He comes up into the light, looks the room over and knocks on the
//                       inside of the glass with his free hand. BORED?
//   5  THE GRAB         He parks the microphone in his hat band and puts both hands through the screen.
//                       They empty the room, one blob and one handful at a time, and switch the set off on the way out.
//   6  THE TUBE         Down a tunnel of bulbs, cards and dice.
//   7  THE STRIP        They land in a heap on Hosto's lot at night. The Golden Soup comes down. FIRST TO THE SOUP WINS.
//   8  BOARDOM          The sign.
//
// The set is built once (open_room.js, open_strip.js) and filmed with a moving camera (cine.js). Hosto has two hands
// in every shot: his left holds the microphone until he puts it in his hat, his right does everything else.
import { fastInk } from './ink.js?v=12250822';
import { LITE, cv, ctx, W, H, t, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, quiet, font, drawHosto, drawSoup, drawZimblort } from './draw.js?v=12250822';
import { ease, seg, burst, shake, flash, drawDie, drawParticles } from './fx.js?v=12250822';
import * as A from './audio.js?v=12250822';
import { cam, setCam, nudge, P, begin, put, flush, blob, sprite, glove, mic, castShadow, lens, forget, LIGHT, add, sub, mul, dot, norm, len, mix, mix3, clamp, smooth } from './cine.js?v=12250822';
import { roomLight, roomShell, roomProps, tvAt, tvPoint, TV, TV_N, TV_SCREEN, TV_TOP, TABLE, CARDS, SPOTS, EVERYONE, fly, zzz } from './open_room.js?v=12250822';
import { showStatic, showBars, showNews, stage, hostoOn, ripple } from './open_tv.js?v=12250822';
import { drawIntern } from './fun_draw.js?v=12250822';
import { stripLight, stripSky, stripSet, junk, SOUP_AT, PORTAL, SPACES } from './open_strip.js?v=12250822';

export const OPENING_CAST = EVERYONE;
// When each part starts, in seconds. wg = extra time for the Wrong Grab (the TV takes the cat first).
export function timeline(wg = 0) {
  const T = {}; let x = 0;
  const at = (name, long) => { T[name] = x; x += long; };
  at('on', 3.4); at('wide', 4.0); at('clock', 1.2); at('couch', 1.8); at('cards', 2.1); at('horn', 1.8); at('fly', 1.5);
  at('ots', 3.8); at('hosto', 6.6); at('react', 1.2); at('plan', 2.6); at('grab', 11.9 + wg);
  at('tunnel', 5.6); at('strip', 10.6); at('logo', 6.2); T.end = x;
  T.sly = T.hosto + 1.55; // the music under Hosto and the grab
  return T;
}

// Everything a shot needs from the front (tv_front.js): the time, who is in the cast, the events of the night.
let E = { a: 0, cast: EVERYONE, T: timeline(), fun: () => false, cue: () => {}, typed: () => 0, bubble: () => {}, route: 0, calm: false };
const has = (id) => E.cast.includes(id);
const lerp = mix;

// ---------------------------------------------------------------- the room, with everyone in it
const WINDOW = [-340, 210, 0];
const flyAt = (tm) => [372 + Math.cos(tm * 2.6) * 44 + Math.sin(tm * 7) * 6, 104 + Math.sin(tm * 3.7) * 22, 150 + Math.sin(tm * 2.6) * 30];
// What a blob does when there is nothing to do. tm = seconds into the opening.
function idle(id, tm) {
  const [x, y, z, s] = SPOTS[id], st = { p: [x, y, z], s, o: {}, eyes: TV_SCREEN };
  if (id === 'gloob') { st.o.mood = 'sad'; st.o.sy = 0.95; }
  else if (id === 'toast') st.o.sy = 0.97;
  else if (id === 'plinky') { st.o.mood = 'sleep'; st.o.rot = tm > E.T.couch + 1.15 ? -0.42 : -0.08; st.eyes = null; }
  else if (id === 'soupman') st.o.mood = 'sad';
  else if (id === 'nana') { st.o.mood = 'sleep'; st.eyes = null; st.z = 1; }
  else if (id === 'blortjr') { st.o.mood = 'sad'; st.eyes = [x, 400, z + 200]; }
  else if (id === 'wobbles') { st.o.mood = 'sad'; st.o.sy = 0.9; st.o.sx = 1.06; }
  else if (id === 'cumulo') { st.o.mood = 'sleep'; st.o.sy = 0.84; st.o.sx = 1.12; st.eyes = null; st.z = 1; }
  else if (id === 'trix') { st.o.mood = 'effort'; st.eyes = [CARDS.x, 56, CARDS.z]; }
  else if (id === 'mochi') st.eyes = SPOTS.spud;
  else if (id === 'spud') { st.o.mood = 'sleep'; st.o.rot = 0.22; st.eyes = null; st.z = 1; }
  else if (id === 'grub') { st.o.mood = 'sleep'; st.o.spin = -1.36; st.p = [x, 4, z]; st.eyes = null; st.z = 1; st.flat = true; }
  else if (id === 'doux') { st.o.mood = 'worry'; st.eyes = [0, 60, 200]; }
  else if (id === 'zappa') st.eyes = flyAt(tm);
  else if (id === 'pip') { st.o.mood = 'sad'; st.eyes = ballAt(tm); }
  return st;
}
// Pip's ball: off the wall and back, over and over.
function ballAt(tm) { const k = (tm / 1.3) % 1, out = k < 0.5 ? k * 2 : 2 - k * 2; return [lerp(274, 452, out), 34 + Math.sin(out * Math.PI) * 46 + (k < 0.5 ? 0 : 10 * Math.sin(out * Math.PI)), 470]; }
function drawBall(p, s = 11) { const q = P(p); if (!q) return; wobPath(q[0], q[1], s * q[2], s * q[2], 661, 0.05, 12); fillStroke('#e8553a', Math.max(2, 2.4 * q[2])); ctx.strokeStyle = PAPER; ctx.lineWidth = Math.max(1.5, 1.6 * q[2]); ctx.beginPath(); ctx.arc(q[0], q[1], s * 0.62 * q[2], 3.6, 5.0); ctx.stroke(); }

let SCENE = { color: '#9fb4d8', I: 0, lp: [0, 0, 0] };
// Light a blob from where it stands: the TV is the lamp, the moon fills in. Returns the light for cine's sprite().
function lightFor(p, size, o = {}) {
  const I = SCENE.I, lp = SCENE.lp, d = sub(lp, p), dist = len(d), fall = I / (1 + (dist / 430) * (dist / 430));
  const q = P(p), lq = P(lp);
  let dir;
  if (I > 0.05) { if (q && lq) dir = [lq[0] - q[0], lq[1] - (q[1] - size * 0.5)]; else { const v = [dot(d, cam.r), -dot(d, cam.u)]; dir = v; } }
  else { const wq = P(WINDOW); dir = q && wq ? [wq[0] - q[0], wq[1] - q[1]] : [-0.6, -0.8]; }
  const dl = Math.hypot(dir[0], dir[1]) || 1; dir = [dir[0] / dl, dir[1] / dl];
  const behind = I > 0.05 ? -dot(norm(d), norm(sub(cam.p, p))) : 0; // 1 = the light is straight behind it
  if (behind > 0.35 && !o.front) { const sil = smooth((behind - 0.35) / 0.4); return { dark: lerp(0.5, 0.9, sil), tint: '#060a1c', back: true, rim: SCENE.color, rimW: size * 0.035, rimA: clamp(0.35 + fall * 1.1) }; }
  if (I <= 0.05) return { dark: 0.56, tint: '#0a1030', dir, shade: 0.3, shadeW: size * 0.1, rim: '#8fa8ff', rimW: size * 0.03, rimA: 0.3 };
  return { dark: clamp(0.46 - fall * 0.42, 0.08, 0.5), tint: '#0a1030', dir, shade: 0.42, shadeW: size * 0.11, rim: SCENE.color, rimW: size * 0.04, rimA: clamp(fall * 1.3, 0, 0.85) };
}
function putBlob(id, st) {
  const p = st.p; if (st.gone) return;
  put(p, () => {
    const q = P(p); if (!q || q[3] < 30) return; const size = st.s * q[2] * (st.k || 1);
    if (SCENE.I > 0.05 && p[1] < 6 && !st.noShadow) castShadow([p[0], 0, p[2]], st.s * 0.42, SCENE.lp, 0.3 * clamp(SCENE.I));
    if (!st.air && !st.noSpot) { ctx.fillStyle = 'rgba(4,6,22,.42)'; ctx.beginPath(); ctx.ellipse(q[0], q[1] + (st.flat ? size * 0.06 : 0), size * (st.flat ? 0.6 : 0.44), size * 0.09, 0, 0, 7); ctx.fill(); }
    const L = st.L === undefined ? lightFor(p, size, st) : st.L, o = { ...st.o };
    // which way it faces: at what it is watching (the TV, unless the shot says otherwise). From behind there is no face to draw
    const f = st.face === undefined ? (st.eyes || TV_SCREEN) : st.face;
    if (f && !st.flat) { const d = [f[0] - p[0], f[2] - p[2]], c = [cam.p[0] - p[0], cam.p[2] - p[2]], dn = Math.hypot(d[0], d[1]) || 1, cn = Math.hypot(c[0], c[1]) || 1; if ((d[0] * c[0] + d[1] * c[1]) / dn / cn < -0.25) o.back = true; }
    if (st.eyes && !o.back && !o.look) { const e = P(st.eyes); if (e) { const dx = e[0] - q[0], dy = e[1] - (q[1] - size * 0.6), dd = Math.hypot(dx, dy) || 1; o.look = [dx / dd * 0.95, dy / dd * 0.8]; } }
    if (!(st.stretchTo && stretched(id, { ...st, o }, q, size, L))) blob(q[0], q[1], size, id, o, L);
    if (st.z && SCENE.snore) zzz(q[0] + size * (st.flat ? 0.5 : 0.4), q[1] - size * (st.flat ? 0.7 : 1.0), size * 0.7, SCENE.tm + st.s * 0.07);
    if (st.after) st.after(q, size);
  }, st.bias == null ? -34 : st.bias);
}
// One frame of the living room. o.who(id, st) can change or remove (return false) what a blob is doing.
function roomScene(o = {}) {
  const tm = o.time == null ? E.a : o.time, I = o.tvI || 0, color = o.tvColor || '#9fb4d8';
  SCENE = { color, I, lp: add(TV_SCREEN, mul(TV_N, 46)), snore: o.snore !== false, tm };
  LIGHT.calm = E.calm;
  roomLight(color, I, o.lamp || 0);
  ctx.fillStyle = '#04060e'; ctx.fillRect(0, 0, W, H);
  roomShell({ picture: E.route < 1, time: tm, tvI: I, tvColor: color });
  begin();
  roomProps({ tv: o.tv, hide: o.hide, lamp: o.lamp, cards: o.cards == null ? (tm > E.T.cards + 1.35 ? 1 : 0) : o.cards, bagSquash: o.bagSquash, cushion: o.cushion });
  for (const id of E.cast) { const st = idle(id, tm); if (o.who && o.who(id, st) === false) continue; putBlob(id, st); }
  if (o.extra) o.extra(tm);
  flush();
  if (o.over) o.over(tm);
}
// The TV's light: the colour of what is on, and a flicker.
const flick = (base = 0.9, amt = 0.14) => (E.calm ? base : base + (hash(Math.floor(t * 22), 5) - 0.5) * 2 * amt);
const CHAN = [[showStatic, '#aab6d4'], [showBars, '#e6dcc0'], [showNews, '#7fa6e6']];
// Before Hosto: the set goes round the three things that are on. Returns [show, colour, index]
function channel(a) { const i = a < 4.4 ? 0 : 1 + Math.floor((a - 4.4) / 1.9); return [...CHAN[i % 3], i]; }
function tvBefore(a) {
  const on = clamp((a - 0.05) / 0.45), [show, color, i] = channel(a);
  return { tv: { on, show: () => show() }, tvColor: color, tvI: on * flick(i % 3 === 0 ? 0.86 : 0.95, i % 3 === 0 ? 0.16 : 0.05), chan: i };
}
// Camera moves between two set-ups. k 0..1
function move(a0, a1, k, fov0 = 50, fov1 = fov0, roll = 0) { const s = smooth(k); setCam(mix3(a0[0], a1[0], s), mix3(a0[1], a1[1], s), mix(fov0, fov1, s), roll); }
const CAMS = {
  ots: [[96, 196, -196], [-262, 112, 470]],
  ots2: [[84, 190, -150], [-266, 112, 476]],
  wide: [[150, 250, 930], [-46, 74, 250]],
  wide2: [[70, 232, 900], [-40, 76, 250]],
  close: [add(TV_SCREEN, add(mul(TV_N, 252), [0, 2, 0])), add(TV_SCREEN, mul(TV_N, -40))],
  close2: [add(TV_SCREEN, add(mul(TV_N, 226), [0, 2, 0])), add(TV_SCREEN, mul(TV_N, -40))],
  master: [[372, 300, 694], [-96, 74, 276]],
};

// The power button, before anything has happened: the same room, the set off, one red light.
export function gateRoom(env) {
  E = { ...E, ...env };
  setCam(...CAMS.ots, 36);
  roomScene({ time: 0, tv: { on: 0 } });
  lens(0.6, 0.05);
}

// ---------------------------------------------------------------- 1 and 2: the dead party
function clockTicks(from, to) { for (let s = Math.ceil(from); s < to; s++) E.cue(s, () => A.play('count', { vol: 1.6, rate: s % 2 ? 0.9 : 0.8 })); }
function shotOn(a) {
  const T = E.T, s = tvBefore(a);
  move(CAMS.ots, CAMS.ots2, a / 3.4, 36);
  roomScene({ ...s });
  E.cue(T.on + 0.05, () => { A.play('zap'); A.hiss(3.3, 0.05, 2600, 3400); shake(0.12); });
  lens(0.55, 0.06);
}
function shotWide(a) {
  const T = E.T, s = tvBefore(T.wide + a);
  move(CAMS.wide, CAMS.wide2, a / 4.0, 46);
  roomScene({ ...s, extra: (tm) => { if (has('pip')) { const b = ballAt(tm); put(b, () => drawBall(b)); } if (has('zappa')) { const f = flyAt(tm); put(f, () => { const q = P(f); if (q) fly(q[0], q[1], 7 * q[2]); }); } } });
  ballSounds(T.wide, T.wide + 4.0);
  chanSounds(T.wide, T.wide + 4.0);
  lens(0.5, 0.06);
}
function ballSounds(from, to) { for (let n = Math.ceil(from / 1.3 - 0.5); (n + 0.5) * 1.3 < to; n++) if (has('pip')) E.cue((n + 0.5) * 1.3, () => A.play('land', { vol: 0.5, rate: 1.5 })); }
function chanSounds(from, to) { for (let n = 0; 4.4 + n * 1.9 < to; n++) { const at = 4.4 + n * 1.9; if (at >= from) E.cue(at, () => { A.play('tick'); if ((n + 1) % 3 === 0) A.hiss(1.9, 0.045, 2600, 3400); }); } }
function shotClock(a) {
  const T = E.T, s = tvBefore(T.clock + a);
  setCam([236 - a * 6, 258, 150 - a * 10], [312, 284, 0], 30, -0.16);
  roomScene({ ...s, time: T.clock + a, who: () => false });
  lens(0.6, 0.07);
}
function shotCouch(a) {
  const T = E.T, s = tvBefore(T.couch + a), tilt = ease.outBounce(seg(a, 0.25, 1.15));
  setCam([-58 + a * 5, 104, 300 - a * 8], [-26, 96, 104], 33, 0.03);
  const fl = has('toast') ? P([-65 + Math.max(0, 1 - a / 0.9) * 120, 52 + 64 * 1.42 + Math.max(0, 1 - a / 0.9) * 40 * Math.abs(Math.sin(a * 9)), 104]) : null;
  roomScene({ ...s, who: (id, st) => {
    if (id === 'plinky') { st.o.rot = -0.08 - 0.34 * tilt; st.bias = -40; }
    if (id === 'toast') { st.o.look = a > 1.15 && a < 1.55 ? [0.9, 0.1] : null; st.eyes = st.o.look ? null : TV_SCREEN; if (a > 1.15) st.o.sx = 1 + Math.max(0, 0.06 - (a - 1.15) * 0.2); }
    return ['gloob', 'toast', 'plinky', 'soupman', 'blortjr'].includes(id);
  }, over: () => { if (fl) fly(fl[0], fl[1], 7 * fl[2]); } });
  E.cue(T.couch + 1.0, () => A.play('land', { vol: 0.5 }));
  E.cue(T.couch + 0.05, () => A.tone('sawtooth', 190, 205, 0.85, 0.012, 0, 26));
  lens(0.55, 0.07);
}
function shotCards(a) {
  const T = E.T, s = tvBefore(T.cards + a), hitAt = 1.05, fall = seg(a, hitAt, hitAt + 0.3);
  setCam([130, 66 + a * 1.5, 300], [-80, 52, 306], 29, -0.04);
  // Pip's ball gets away from him: two bounces across the rug and into the house of cards
  const k = a / hitAt, b = a < hitAt ? [lerp(250, CARDS.x + 4, k), 48 + Math.abs(Math.sin(k * Math.PI * 2)) * 60 * (1 - k * 0.6), lerp(440, CARDS.z, k)] : [CARDS.x + 4 - (a - hitAt) * 60, 48 + Math.abs(Math.sin((a - hitAt) * 8)) * 20 * Math.max(0, 1 - (a - hitAt) * 1.4), CARDS.z - (a - hitAt) * 120];
  roomScene({ ...s, cards: fall, snore: false, who: (id, st) => {
    if (id === 'trix') { st.o.mood = a < hitAt ? 'effort' : a < hitAt + 0.55 ? 'shock' : 'sad'; if (a >= hitAt && a < hitAt + 0.55) st.o.sy = 1.08; }
    return ['trix', 'cumulo', 'blortjr', 'gloob'].includes(id);
  }, extra: () => { if (has('pip')) put(b, () => drawBall(b), -40); } });
  if (has('pip')) { E.cue(T.cards + hitAt * 0.25, () => A.play('land', { vol: 0.5, rate: 1.4 })); E.cue(T.cards + hitAt * 0.75, () => A.play('land', { vol: 0.6, rate: 1.5 })); E.cue(T.cards + hitAt, () => { A.play('wood', { vol: 0.7 }); shake(0.1); for (let i = 0; i < 5; i++) A.play('roll', { delay: 0.04 + i * 0.05, vol: 0.7 }); }); }
  lens(0.55, 0.07);
}
// A party horn: unrolls, toots, rolls back. From (x, y) along angle an. k 0..1 = how far out
function partyHorn(x, y, an, k, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(an);
  wobRect(0, -s * 0.09, s * 0.3, s * 0.18, 671, 1); fillStroke('#f0c22a', Math.max(2, s * 0.045));
  const L = s * 1.5 * k;
  if (L > 2) { ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.1); ctx.lineTo(s * 0.3 + L, -s * 0.13); ctx.lineTo(s * 0.3 + L, s * 0.13); ctx.lineTo(s * 0.3, s * 0.1); ctx.closePath(); fillStroke('#e86fa8', Math.max(2, s * 0.045)); ctx.save(); ctx.clip(); ctx.fillStyle = '#7fd1ff'; for (let i = 0; i < 8; i++) ctx.fillRect(s * 0.36 + i * s * 0.22, -s * 0.2, s * 0.09, s * 0.4); ctx.restore(); }
  const r = s * 0.16 * (1 - k * 0.6) + s * 0.04; ctx.beginPath(); ctx.arc(s * 0.3 + L + r * 0.6, 0, r, 0, 7); fillStroke('#e86fa8', Math.max(2, s * 0.045)); ctx.beginPath(); ctx.arc(s * 0.3 + L + r * 0.6, 0, r * 0.45, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.stroke();
  ctx.restore();
}
function shotHorn(a) {
  const T = E.T, s = tvBefore(T.horn + a);
  setCam([150 - a * 5, 48, 590], [150, 40, 350], 30, 0.03);
  const out = a < 0.35 ? 0 : a < 1.15 ? ease.outCubic(seg(a, 0.35, 0.6)) * (0.9 + 0.1 * Math.sin(a * 40)) : 1 - ease.inCubic(seg(a, 1.15, 1.3));
  roomScene({ ...s, who: (id, st) => {
    if (id === 'mochi') { st.o.look = [0.9, 0]; st.eyes = null; if (out > 0.02) { st.o.sx = 1 + out * 0.1; st.o.sy = 1 - out * 0.06; } st.after = (q, size) => partyHorn(q[0] + size * 0.14, q[1] - size * 0.26, -0.04, out, size * 0.5); }
    if (id === 'spud' && out > 0.8) st.after = (q, size) => { ctx.strokeStyle = PAPER; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const an = -2.2 - i * 0.4; ctx.beginPath(); ctx.moveTo(q[0] - size * 0.5 + Math.cos(an) * size * 0.2, q[1] - size * 0.7 + Math.sin(an) * size * 0.2); ctx.lineTo(q[0] - size * 0.5 + Math.cos(an) * size * 0.32, q[1] - size * 0.7 + Math.sin(an) * size * 0.32); ctx.stroke(); } };
    return ['mochi', 'spud', 'wobbles', 'zappa', 'nana', 'soupman', 'plinky'].includes(id);
  } });
  if (has('mochi')) { E.cue(T.horn + 0.35, () => { A.tone('square', 600, 560, 0.25, 0.05, 0, 0); A.tone('square', 560, 300, 0.6, 0.05, 0.25, 14); }); E.cue(T.horn + 1.3, () => A.play('pop')); }
  lens(0.55, 0.07);
}
function shotFly(a) {
  const T = E.T, s = tvBefore(T.fly + a), land = a > 1.0, tm = T.fly + a;
  setCam([258 + a * 3, 60, 268], [372, 47, 150], 32, -0.06);
  const f = land ? [352, 48, 171] : [362 + Math.cos(tm * 4.4) * 34, 62 + Math.sin(tm * 6.3) * 18, 166];
  roomScene({ ...s, who: (id, st) => { if (id === 'zappa') { st.eyes = f; if (land) { st.eyes = null; st.o.look = [0, 0.15]; st.o.sx = 0.98; } } return ['zappa', 'nana', 'soupman'].includes(id); },
    extra: () => { if (has('zappa')) put(f, () => { const q = P(f); if (q) fly(q[0], q[1], 7 * q[2]); }, -80); } });
  E.cue(T.fly, () => A.tone('sawtooth', 200, 214, 1.0, 0.014, 0, 30));
  lens(0.55, 0.07);
}

// ---------------------------------------------------------------- 3: over their shoulders to the set
function shotOts(a) {
  const T = E.T, k = smooth(seg(a, 0.2, 3.5));
  const p = mix3(CAMS.ots2[0], CAMS.close[0], k), l = mix3(CAMS.ots2[1], CAMS.close[1], k); p[1] += Math.sin(k * Math.PI) * 22;
  setCam(p, l, mix(36, 30, k));
  // static, the test card, the news, static, and then the set goes dark by itself
  const show = a < 0.9 ? showStatic : a < 1.6 ? showBars : a < 2.6 ? showNews : a < 3.05 ? showStatic : null;
  const color = show === showBars ? '#e6dcc0' : show === showNews ? '#7fa6e6' : '#aab6d4';
  roomScene({ tv: { on: show ? 1 : 0, show: () => show(), dot: show ? 0 : Math.max(0, 1 - (a - 3.05) * 2.2) }, tvColor: color, tvI: show ? flick(show === showStatic ? 0.86 : 0.95, show === showStatic ? 0.16 : 0.05) : 0.12 * Math.max(0, 1 - (a - 3.05) * 2.2) });
  E.cue(T.ots, () => A.hiss(0.9, 0.05, 2600, 3400));
  E.cue(T.ots + 0.9, () => A.play('tick')); E.cue(T.ots + 1.6, () => A.play('tick'));
  E.cue(T.ots + 2.6, () => { A.play('tick'); A.hiss(0.45, 0.06, 2600, 3400); });
  E.cue(T.ots + 3.05, () => A.play('zap', { rate: 0.6, vol: 0.8 }));
  lens(0.55, 0.06);
}

// A speech bubble whose tail points at (tx, ty). n = how many letters are out yet.
function say(x, y, text, n, size, tx, ty) {
  font(size); const w = ctx.measureText(text).width + size * 1.7, h = size * 2.1;
  const ang = Math.atan2(ty - y, tx - x), bx = x + Math.cos(ang) * w * 0.3, by = y + Math.sign(ty - y) * h * 0.46, nx = -Math.sin(ang), ny = Math.cos(ang);
  ctx.beginPath(); ctx.moveTo(bx + nx * 16, by + ny * 4); ctx.lineTo(x + (tx - x) * 0.62, y + (ty - y) * 0.62); ctx.lineTo(bx - nx * 16, by - ny * 4); ctx.closePath(); fillStroke(PAPER, 4);
  wobRect(x - w / 2, y - h / 2, w, h, 503, 2); fillStroke(PAPER, 4);
  ctx.beginPath(); ctx.moveTo(bx + nx * 13, by + ny * 3 - Math.sign(ty - y) * 3); ctx.lineTo(x + (tx - x) * 0.55, y + (ty - y) * 0.55); ctx.lineTo(bx - nx * 13, by - ny * 3 - Math.sign(ty - y) * 3); ctx.closePath(); ctx.fillStyle = PAPER; ctx.fill();
  txt(text.slice(0, n), x - w / 2 + size * 0.85, y + 2, size, INK);
}

// ---------------------------------------------------------------- 4: Hosto
const HOSTO_LIGHT = '#ff9c78';
const KNOCKS = [4.3, 4.55, 4.98];
const BORED = () => (E.fun('intern') ? 'UM. BORED?' : 'BORED?');
// Hosto's first scene, by the second (a = seconds since the curtain came on). Returns what hostoOn() draws.
function hostoPose(a) {
  const rise = ease.outBack(seg(a, 1.55, 2.0)), lean = smooth(seg(a, 2.5, 2.95));
  const s = mix(92, 158, lean), x = 200, y = mix(mix(470, 178, rise), 214, lean), rest = [x + s * 0.72, y + s * 0.1];
  const o = { rise, lean, spotOn: a > 1.5 ? 1 : 0.2 };
  let R = null;
  if (a >= 2.0 && a < 2.5) { const k = ease.outBack(seg(a, 2.0, 2.2)); R = { x: mix(rest[0], x + s * 1.0, k), y: mix(rest[1], y - s * 0.55, k), rot: 0.5 * k, curl: 0 }; }              // here I am
  else if (a >= 2.5 && a < 4.1) { const k = smooth(seg(a, 2.5, 2.9)) * (1 - smooth(seg(a, 3.9, 4.1))); R = { x: mix(rest[0], x + s * 0.26, k), y: mix(rest[1], y - s * 0.73, k), rot: -1.45 * k, pose: k > 0.3 ? 'flat' : 'open', curl: 0, back: true }; } // a hand over his eyes, looking out
  else if (a >= 4.1 && a < 5.3) {                                                                                                                                                         // knuckles on the glass
    let hit = 0; for (const K of KNOCKS) hit = Math.max(hit, a <= K ? Math.pow(seg(a, K - 0.13, K), 2) : 1 - seg(a, K, K + 0.12));
    const inK = smooth(seg(a, 4.1, 4.22)) * (1 - smooth(seg(a, 5.12, 5.3)));
    R = { x: mix(rest[0], mix(272, 290, hit), inK), y: mix(rest[1], mix(200, 178, hit), inK), s: mix(1, mix(1.45, 2.0, hit), inK), rot: -0.2 * inK, curl: mix(0.25, 1, inK), back: true };
  }
  o.R = R;
  o.look = a < 2.9 ? null : a < 3.3 ? [-1, 0.2] : a < 3.7 ? [1, 0.2] : a < 4.1 ? [0, 0.7] : [0, 0.3];
  o.brow = a >= 4.0 && a < 5.2 ? -0.7 : a >= 5.2 ? 0.5 : 0;
  const line = BORED(); o.talk = a > 5.25 && a < 5.25 + line.length * 0.045 + 0.05; o.grin = a > 5.25 + line.length * 0.045 + 0.2;
  return o;
}
const knockJolt = (a) => { let j = 0; for (const K of KNOCKS) if (a >= K) j = Math.max(j, 1 - (a - K) / 0.28); return Math.max(0, j); };
// The TV while Hosto is on it. pose = what hostoOn() takes. glass = extra drawing on the glass.
function hostoTv(pose, o = {}) {
  const spot = o.spot || [200, 1];
  return { tv: { on: o.on == null ? 1 : o.on, jolt: o.jolt || 0, show: () => { stage({ spot }); if (pose) hostoOn({ ...pose, intern: E.fun('intern') }); }, glass: o.glass }, tvColor: HOSTO_LIGHT, tvI: (o.on == null ? 1 : o.on) * (0.55 + 0.45 * spot[1]) * flick(1, 0.03) };
}
function shotHosto(a) {
  const T = E.T, jolt = knockJolt(a), pose = hostoPose(a);
  move(CAMS.close, CAMS.close2, a / 6.6, 30);
  if (jolt > 0 && !E.calm) nudge((hash(Math.floor(t * 50), 3) - 0.5) * 16 * jolt, (hash(Math.floor(t * 50), 4) - 0.5) * 10 * jolt);
  const spot = a < 0.25 ? [200, 0] : a < 1.55 ? [200 + Math.sin(a * 4.6) * 130, 1] : [200, 1];
  const scene = hostoTv(a > 1.5 ? pose : null, { on: clamp(a / 0.3), jolt, spot, glass: () => { for (const K of KNOCKS) if (a >= K && a < K + 0.6) ripple(290, 178, (a - K) / 0.6, 0.8); } });
  roomScene({ ...scene, snore: false, who: (id, st) => { if (id === 'doux') { st.p = [st.p[0], st.p[1] + jolt * 9, st.p[2]]; st.o.mood = a > KNOCKS[0] ? 'shock' : 'worry'; st.air = jolt > 0.1; } } });
  E.cue(T.hosto, () => { A.play('zap'); A.play('drum'); });
  E.cue(T.hosto + 1.6, () => { A.play('whoosh'); A.play('hop'); });
  E.cue(T.hosto + 2.05, () => A.play('sparkle'));
  E.cue(T.hosto + 2.5, () => A.play('swish', { vol: 0.6 }));
  KNOCKS.forEach((K, i) => E.cue(T.hosto + K, () => { A.play('wood', { vol: 1.3, rate: i === 2 ? 0.85 : 1 }); A.play('thud', { vol: 0.5 }); shake(0.22); const q = P(TV_TOP); if (q) burst('dust', q[0], q[1], 5, { w: 300 }); }));
  // the bubble comes out of the set, so it is drawn over the picture and not on the glass
  if (a > 5.25) { const line = BORED(), m = P(tvPoint(200, 150)); say(E.fun('intern') ? 950 : 1000, 150, line, E.typed(line, 5.25, a, 'hosto'), 52, m ? m[0] + 70 : 640, m ? m[1] + 30 : 360); }
  lens(0.5, 0.06);
}
// The couch hears it.
function shotReact(a) {
  const T = E.T, zoom = ease.outCubic(seg(a, 0, 0.22));
  setCam([-150, 118, 478], [22, 98, 104], mix(44, 33, zoom), 0.03 * zoom);
  const scene = hostoTv(null);
  roomScene({ ...scene, snore: false, who: (id, st) => {
    if (id === 'nana') return true; // sleeps through it
    const jump = Math.max(0, Math.sin(seg(a, 0.02 + (st.p[0] + 150) * 0.0004, 0.4 + (st.p[0] + 150) * 0.0004) * Math.PI));
    st.o.mood = 'shock'; st.o.rot = 0; st.o.sy = 1 + jump * 0.14; st.o.sx = 1 - jump * 0.06; st.p = [st.p[0], st.p[1] + jump * 16, st.p[2]]; st.eyes = TV_SCREEN; st.air = jump > 0.2;
    return ['gloob', 'toast', 'plinky', 'soupman', 'blortjr', 'zappa', 'wobbles'].includes(id);
  } });
  E.cue(T.react, () => { A.crowd('gasp'); A.play('pop'); shake(0.12); });
  lens(0.5, 0.06);
}
// He puts the microphone in his hat band, cracks his knuckles and comes through the glass.
function shotPlan(a) {
  const T = E.T, s = 158, x = 200, y = 214;
  setCam(...CAMS.close2, 30);
  const toHat = smooth(seg(a, 0.08, 0.42)) * (1 - smooth(seg(a, 0.5, 0.72))), meet = smooth(seg(a, 0.72, 0.9)) * (1 - smooth(seg(a, 1.25, 1.4))), reach = ease.inCubic(seg(a, 1.35, 2.0)), out = ease.inCubic(seg(a, 2.0, 2.6));
  const crack = Math.max(0, 1 - Math.abs(a - 1.0) * 9, 1 - Math.abs(a - 1.14) * 9);
  const Lr = [x - s * 0.7, y + s * 0.02], Rr = [x + s * 0.72, y + s * 0.1];
  const Lh = { x: mix(mix(mix(Lr[0], x - s * 0.5, toHat), x - s * 0.13, meet), 112, reach), y: mix(mix(mix(Lr[1], y - s * 0.95, toHat), y + s * 0.3 + crack * 4, meet), 172, reach), rot: mix(mix(-0.25, -0.5, toHat), 0.5, meet) * (1 - reach), curl: mix(mix(a < 0.5 ? 0.95 : 0.3, 0.9, meet), 0, reach), s: 1 + reach * 1.5, back: reach < 0.5, wiggle: reach > 0.2 };
  const Rh = { x: mix(mix(Rr[0], x + s * 0.13, meet), 288, reach), y: mix(mix(Rr[1], y + s * 0.3 - crack * 4, meet), 172, reach), rot: -0.5 * meet * (1 - reach), curl: mix(mix(0.25, 0.9, meet), 0, reach), s: 1 + reach * 1.5, back: reach < 0.5, wiggle: reach > 0.2 };
  if (a >= 2.0) { Lh.hide = true; Rh.hide = true; }
  const intern = E.fun('intern');
  const pose = { rise: 1, lean: 1 - reach * 0.25, grin: true, brow: -0.5, look: [0, 0.3], L: Lh, R: Rh, mic: a < 0.5 ? 'hand' : 'hat' };
  const scene = hostoTv(pose, { glass: () => { if (a > 1.6 && !intern) { ripple(112, 172, (a - 1.6) / 0.9, 1.2); ripple(288, 172, (a - 1.68) / 0.9, 1.2); if (a > 2.0) { ripple(112, 172, (a - 2.0) / 0.5, 1.6); ripple(288, 172, (a - 2.0) / 0.5, 1.6); } } } });
  roomScene({ ...scene, snore: false, who: (id, st) => { if (id === 'doux') st.o.mood = 'shock'; } });
  // out of the set: the same two gloves, now in the room and coming at the lens
  if (a >= 2.0 && !intern) for (const [u, side] of [[112, -1], [288, 1]]) {
    const q = P(tvPoint(u + side * out * 60, 172 - out * 10, 4 + out * 196)); if (!q) continue;
    const gs = 0.3 * s * 2.5 * 0.315 * q[2];
    sprite(side < 0 ? 'outL' : 'outR', q[0], q[1], gs * 3.4, gs * 3.4, gs * 1.7, gs * 1.9, () => glove(0, 0, gs, side * 0.25, { curl: 0, flip: side > 0, wiggle: true }), { dark: 0.05, tint: '#3a0a18', dir: [0, -1], shade: 0.25, shadeW: gs * 0.16, rim: HOSTO_LIGHT, rimW: gs * 0.06, rimA: 0.7, back: true });
  }
  if (!intern) { E.cue(T.plan + 0.42, () => A.play('pop')); E.cue(T.plan + 1.0, () => A.play('roll', { vol: 1.4 })); E.cue(T.plan + 1.14, () => A.play('roll', { vol: 1.4, rate: 0.8 })); }
  E.cue(T.plan + 1.35, () => { A.tone('sawtooth', 70, 420, 1.2, 0.05); A.hiss(1.25, 0.07, 300, 5000); });
  E.cue(T.plan + 2.0, () => { A.play('whoosh'); A.play('zap', { vol: 1.2 }); shake(0.35); });
  E.cue(T.plan + 2.5, () => flash('#fff', 0.85, 0.3));
  lens(0.5, 0.06);
}

// ---------------------------------------------------------------- 5: the grab
// One piece of choreography, worked out in the room itself, so any camera can film it. g = seconds since the hands came out.
const PI = Math.PI;
const SCR = add(TV_SCREEN, mul(TV_N, 10));                 // just in front of the glass
const headOf = (id, up = 1.05) => { const [x, y, z, s] = SPOTS[id]; return [x, y + s * up, z]; };
const RUNNERS = ['trix', 'mochi', 'spud', 'pip', 'wobbles', 'zappa'];
const RUN_AT = { trix: 0.4, mochi: 0.45, spud: 0.72, pip: 0.5, wobbles: 0.82, zappa: 0.95 };
const loopAt = (i, g) => { const a = i * PI / 3 + g * 2.5; return [TABLE.x + Math.cos(a) * 215, 0, TABLE.z + 12 + Math.sin(a) * 128]; };
const WALL = [-232, 0, 322], PALM = [-120, 150, 330];
const PILE = [[-34, 0, -8], [0, 0, 8], [34, 0, -4], [-17, 30, 2], [17, 30, 4], [0, 58, 3]];
const HOV_R = [-60, 250, 340], HOV_L = [-150, 236, 400];
const TV_DIR = norm(sub(SCR, headOf('gloob')));
const PULL = add(headOf('gloob'), add(mul(TV_DIR, 95), [0, 34, 0])), PULL2 = add(headOf('gloob'), add(mul(TV_DIR, 128), [0, 44, 0]));
const blortAt = (g) => { const k = Math.max(0, g - 3.0); return [-207 + Math.sin(k * 5.2) * 64 + k * 46, 80 + Math.min(150, k * 150) + Math.sin(k * 9) * 10, 96 + (1 - Math.cos(k * 5.2)) * 56]; };
const GRUB_TOP = [SPOTS.grub[0], 66, SPOTS.grub[2]];
// [time, where, { curl, rot, pose, hide, carry, arc, wiggle }]: the glove is at "where" at "time". What is in the braces
// describes the move that ends there. carry = the blob in its fingers on the way.
const R_KEYS = [
  [0, SCR, { hide: 1 }], [0.02, SCR, { curl: 0.9, rot: 0 }], [0.35, HOV_R, { curl: 0, rot: 0, arc: 20 }], [0.62, HOV_R, { curl: 0, rot: 0, wiggle: 1 }],
  [0.86, headOf('soupman'), { curl: 0.1, rot: PI }], [1.0, headOf('soupman'), { curl: 0.75, rot: PI }], [1.4, SCR, { curl: 0.75, rot: PI, arc: 50, carry: 'soupman' }],
  [1.46, SCR, { hide: 1, curl: 0.2, rot: PI }], [1.76, headOf('toast'), { curl: 0.1, rot: PI, arc: 30 }], [1.9, headOf('toast'), { curl: 0.75, rot: PI }], [2.3, SCR, { curl: 0.75, rot: PI, arc: 50, carry: 'toast' }],
  [2.36, SCR, { hide: 1, curl: 0.2, rot: PI }], [2.74, headOf('gloob'), { curl: 0.1, rot: PI, arc: 30 }], [2.9, headOf('gloob'), { curl: 0.75, rot: PI }],
  [3.25, PULL, { curl: 0.85, rot: 2.5 }], [3.6, PULL2, { curl: 0.85, rot: 2.5 }], [3.9, SCR, { curl: 0.85, rot: PI, carry: 'gloob' }],
  [4.78, SCR, { hide: 1, curl: 0, rot: -PI / 2 }],
  [5.02, [170, 62, 330], { curl: 0, rot: -PI / 2, pose: 'flat', arc: 70 }], [5.6, [-130, 62, 330], { curl: 0, rot: -PI / 2, pose: 'flat' }],
  [5.85, [-120, 24, 334], { curl: 0.3, rot: 0 }], [6.2, PALM, { curl: 0.3, rot: 0 }], [6.85, PALM, { curl: 0.3, rot: 0, rattle: 1 }], [7.05, add(PALM, [-70, 40, 60]), { curl: 0, rot: -0.9 }], [7.4, [-230, 214, 318], { curl: 0, rot: 0 }], // (well clear of the next camera)
  [7.88, headOf('cumulo'), { curl: 0.1, rot: PI }], [8.0, headOf('cumulo'), { curl: 0.75, rot: PI }], [8.6, SCR, { curl: 0.75, rot: PI, arc: 60, carry: 'cumulo' }],
  [9.05, SCR, { hide: 1, curl: 0, rot: PI }],
  [9.3, add(SCR, [70, -72, -40]), { rot: PI, pose: 'walk' }], [10.0, [GRUB_TOP[0] - 46, 40, GRUB_TOP[2] - 4], { rot: PI, pose: 'walk', tiptoe: 1 }], [10.12, GRUB_TOP, { curl: 0.7, rot: PI, pose: 'pinch' }],
  [10.36, add(GRUB_TOP, [-20, 70, 0]), { curl: 0.7, rot: PI, pose: 'pinch', carry: 'grub' }], [10.65, SCR, { curl: 0.7, rot: PI, pose: 'pinch', carry: 'grub', arc: 16 }], [99, SCR, { hide: 1 }],
];
const DOUX_HEAD = headOf('doux'), KNOB = tvAt(68, 94, 62);
const L_KEYS = [
  [0, SCR, { hide: 1 }], [0.06, SCR, { curl: 0.9, rot: 0 }], [0.4, HOV_L, { curl: 0, rot: 0, arc: 20 }], [0.95, HOV_L, { curl: 0, rot: 0, wiggle: 1 }],
  [1.16, headOf('plinky'), { curl: 0.1, rot: PI }], [1.3, headOf('plinky'), { curl: 0.75, rot: PI }], [1.7, SCR, { curl: 0.75, rot: PI, arc: 50, carry: 'plinky' }],
  [1.76, SCR, { hide: 1, curl: 0.2, rot: PI }], [2.06, headOf('nana'), { curl: 0.1, rot: PI, arc: 30 }], [2.2, headOf('nana'), { curl: 0.75, rot: PI }], [2.6, SCR, { curl: 0.75, rot: PI, arc: 50, carry: 'nana' }],
  [3.0, SCR, { hide: 1, curl: 0, rot: PI }],
  [4.15, SCR, { chase: 1, curl: 0.1, rot: PI }], [4.55, SCR, { curl: 0.75, rot: PI, carry: 'blortjr', from: 'catch' }],
  [4.8, SCR, { hide: 1, curl: 0, rot: 0 }],
  [5.3, add(WALL, [0, 66, 0]), { curl: 0, rot: 0, pose: 'flat', arc: 40 }], [5.7, add(WALL, [0, 66, 0]), { curl: 0, rot: 0, pose: 'flat' }],
  [5.95, add(PALM, [0, -40, 0]), { curl: 0.35, rot: PI }], [6.2, add(PALM, [0, 96, 0]), { curl: 0.35, rot: PI }], [6.85, add(PALM, [0, 96, 0]), { curl: 0.35, rot: PI, rattle: 1 }], [7.05, add(PALM, [-70, 120, 60]), { curl: 0, rot: PI + 0.9 }], [7.32, SCR, { curl: 0.5, rot: PI }],
  [7.5, SCR, { hide: 1, curl: 0.2, rot: 0 }],
  [7.72, tvAt(70, 176, 30), { pose: 'walk', rot: PI, curl: 0, arc: 30 }], [8.02, tvAt(40, 172, 10), { pose: 'walk', rot: PI, tiptoe: 1 }], [8.06, tvAt(38, 160, 10), { pose: 'point', aim: DOUX_HEAD }], [8.32, tvAt(38, 160, 10), { pose: 'point', aim: DOUX_HEAD, tap: 1 }],
  [8.42, DOUX_HEAD, { curl: 0.75, rot: PI }], [8.62, tvAt(0, 214, 70), { curl: 0.75, rot: PI, carry: 'doux' }], [8.9, SCR, { curl: 0.75, rot: PI, carry: 'doux' }],
  [10.75, SCR, { hide: 1, curl: 0.2, rot: -PI / 2 }],
  [10.95, KNOB, { pose: 'pinch', rot: -PI / 2, curl: 0.4, arc: 14 }], [11.06, KNOB, { pose: 'pinch', rot: -PI / 2 + 0.9, curl: 0.4 }], [11.17, SCR, { curl: 0.6, rot: -PI / 2 }], [99, SCR, { hide: 1 }],
];
function track(keys, g) {
  let prev = keys[0]; if (g <= prev[0]) return { ...(prev[2] || {}), p: prev[1] };
  for (let i = 1; i < keys.length; i++) {
    const cur = keys[i];
    if (g < cur[0]) {
      const k = smooth((g - prev[0]) / (cur[0] - prev[0])), o0 = prev[2] || {}, o1 = cur[2] || {}, p = mix3(prev[1], cur[1], k);
      if (o1.arc) p[1] += Math.sin(k * PI) * o1.arc;
      return { ...o1, p, k, t0: prev[0], t1: cur[0], curl: mix(o0.curl || 0, o1.curl == null ? (o0.curl || 0) : o1.curl, k), rot: mix(o0.rot || 0, o1.rot == null ? (o0.rot || 0) : o1.rot, k) };
    }
    prev = cur;
  }
  return { ...(prev[2] || {}), p: prev[1], k: 1 };
}
function gloveR(g) {
  const h = track(R_KEYS, g);
  if (h.rattle) h.p = add(h.p, [0, Math.sin(g * 30) * 14, 0]);
  if (h.tiptoe) h.p = add(h.p, [0, Math.abs(Math.sin(h.k * PI * 5)) * 12, 0]);
  if (g > 2.9 && g < 3.6) h.p = add(h.p, [Math.sin(g * 60) * 2.5, Math.sin(g * 47) * 2.5, 0]); // the strain of pulling Gloob off the couch
  return h;
}
function gloveL(g) {
  const h = track(L_KEYS, g);
  if (h.chase) { const b = blortAt(g - 0.22 * (1 - seg(g, 3.7, 4.15))); h.p = mix3(SCR, add(b, [0, 62 * (1 - seg(g, 3.95, 4.15)) + 50, 0]), smooth(seg(g, 3.0, 3.45))); h.wiggle = 1; }
  if (h.from === 'catch') { const c = add(blortAt(4.15), [0, 50, 0]); h.p = mix3(c, SCR, h.k); }
  if (h.rattle) h.p = add(h.p, [0, Math.sin(g * 30) * 14, 0]);
  if (h.tiptoe) h.p = add(h.p, [0, Math.abs(Math.sin(h.k * PI * 3)) * 8, 0]);
  if (h.tap) { const d = norm(sub([DOUX_HEAD[0], DOUX_HEAD[1] - 22, DOUX_HEAD[2]], h.p)); h.p = add(h.p, mul(d, Math.max(0, Math.sin((g - 8.06) / 0.26 * PI * 2)) * 10)); }
  return h;
}
// When each blob is taken and when it goes through the glass. [hand, taken, gone]
const TAKEN = { soupman: ['R', 1.0, 1.4], plinky: ['L', 1.3, 1.7], toast: ['R', 1.9, 2.3], nana: ['L', 2.2, 2.6], gloob: ['R', 3.6, 3.9], blortjr: ['L', 4.15, 4.55], cumulo: ['R', 8.0, 8.6], doux: ['L', 8.42, 8.9], grub: ['R', 10.12, 10.65] };
const thrownAt = (i) => 6.9 + i * 0.07;
const GONE_AT = { ...Object.fromEntries(Object.entries(TAKEN).map(([id, v]) => [id, v[2]])), ...Object.fromEntries(RUNNERS.map((id, i) => [id, thrownAt(i) + 0.42])) };
const SLEEPS = ['nana', 'cumulo', 'grub'];
// What a blob is doing at g. Changes st (from idle()) or returns false when it has gone.
function grabbedState(id, st, g, R, L) {
  if (g >= GONE_AT[id]) return false;
  const near = (p) => { const a = R.hide ? null : R.p, b = L.hide ? null : L.p; if (!a && !b) return SCR; if (!a) return b; if (!b) return a; return len(sub(a, p)) < len(sub(b, p)) ? a : b; };
  const awake = !SLEEPS.includes(id);
  st.face = TV_SCREEN;
  if (awake) { st.o.mood = 'scared'; st.o.rot = 0; st.o.sx = 1; st.o.sy = 1; st.eyes = near(st.p); st.p = [st.p[0] + Math.sin(t * 50 + st.s) * 1.2, st.p[1], st.p[2]]; st.z = 0; }
  const tk = TAKEN[id];
  if (tk && g >= tk[1]) { // in a glove, on the way to the glass
    const h = tk[0] === 'R' ? R : L, sink = smooth(seg(g, tk[2] - 0.16, tk[2]));
    st.k = 1 - 0.74 * sink; st.p = add(h.p, [0, -st.s * 1.06 * st.k, 0]); st.air = true; st.bias = -52; st.eyes = null; st.o.look = [0, -0.7]; st.o.sy = 1.12; st.o.sx = 0.94; st.o.spin = 0; st.flat = false; st.face = cam.p; st.noShadow = true;
    if (id === 'grub') { st.o.spin = 0; st.o.mood = 'sleep'; st.z = 1; st.front = true; }
    return true;
  }
  if (id === 'gloob' && g >= 2.9) { st.stretchTo = R.p; st.o.mood = 'effort'; st.bias = -52; }
  if (id === 'blortjr' && g >= 3.0) { st.p = blortAt(g); st.air = true; st.o.mood = 'effort'; st.face = cam.p; st.o.rot = Math.sin(g * 9) * 0.2; st.noShadow = true; }
  if (id === 'grub') st.front = true;
  if (id === 'doux') { st.o.sy = 0.92; st.eyes = g > 8.08 && g < 8.42 ? L.p : null; st.o.look = st.eyes ? null : [0, 0.5]; if (g > 8.08 && g < 8.42) st.o.mood = 'shock'; st.p = [SPOTS.doux[0], SPOTS.doux[1], SPOTS.doux[2]]; }
  const ri = RUNNERS.indexOf(id);
  if (ri >= 0) {
    const from = [SPOTS[id][0], SPOTS[id][1], SPOTS[id][2]], go = smooth(seg(g, RUN_AT[id], RUN_AT[id] + 0.55));
    if (g < RUN_AT[id]) { if (id === 'spud') { st.o.mood = 'sleep'; st.o.rot = 0.22; st.z = 1; } return true; }
    let p = mix3(from, loopAt(ri, g), go); p[1] += Math.sin(go * PI) * 34;
    st.o.walk = go >= 1; st.face = cam.p; st.eyes = near(p);
    const pile = smooth(seg(g, 5.05 + ri * 0.04, 5.6)), hold = smooth(seg(g, 5.7, 6.2));
    if (pile > 0) { const spot = add(WALL, [46 + (ri % 3) * 30, 0, (ri % 2 ? 1 : -1) * (10 + ri * 6)]); p = mix3(p, spot, pile); st.o.walk = pile < 1; }
    if (hold > 0) { const palm = add(R.p, [0, 26, 0]); p = mix3(p, add(palm, PILE[ri]), hold); st.air = true; st.o.walk = false; st.bias = -54 - ri; st.noShadow = true; st.o.rot = (ri - 2.5) * 0.12; }
    const th = thrownAt(ri);
    if (g >= th) { const k = seg(g, th, th + 0.42), start = add(add(PALM, [-70, 60, 60]), PILE[ri]); p = mix3(start, SCR, k); p[1] += Math.sin(k * PI) * 70; st.k = 1 - 0.74 * smooth(seg(k, 0.6, 1)); st.o.spin = k * (7 + ri); st.o.rot = 0; st.air = true; st.noShadow = true; st.eyes = null; st.o.mood = ri % 2 ? 'dizzy' : 'scared'; }
    st.p = p; return true;
  }
  return true;
}
// Where the grab's clock is, with the Wrong Grab (if it is that kind of night) held in the middle of it.
function grabClock() {
  const T = E.T, raw = E.a - T.grab, wg = E.fun('grab') ? 1.3 : 0;
  if (!wg || raw < 0.6) return { g: raw, w: -1, wg };
  if (raw < 0.6 + wg) return { g: 0.6, w: raw - 0.6, wg };
  return { g: raw - wg, w: -1, wg };
}
const cueG = (at, fn) => { const T = E.T, wg = E.fun('grab') ? 1.3 : 0; E.cue(T.grab + (at > 0.6 ? at + wg : at), fn); };
const PROP_AT = [36, 0, 446];
function putGlove(h, key, o = {}) {
  if (!h || h.hide) return;
  put(h.p, () => {
    const q = P(h.p); if (!q || q[3] < 24) return; const gs = 46 * q[2] * (h.size || 1);
    const L = lightFor(h.p, gs * 2, { front: true }); L.dark = (L.dark || 0) * 0.2; L.shade = 0.26; L.shadeW = gs * 0.15; L.rimW = gs * 0.05; L.rimA = Math.min(0.5, L.rimA || 0);
    let rot = h.rot || 0; if (h.aim) { const e = P([h.aim[0], h.aim[1] - 22, h.aim[2]]); if (e) rot = Math.atan2(e[0] - q[0], -(e[1] - q[1])); }
    sprite(key, q[0], q[1], gs * 3.6, gs * 3.6, gs * 1.8, gs * 1.8, () => glove(0, 0, gs, rot, { curl: h.curl, pose: h.pose, flip: key === 'gR', back: o.back == null ? h.back : o.back, wiggle: h.wiggle }), L);
  }, o.bias == null ? -64 : o.bias);
}
// Gloob with his feet on the couch and his head in a glove
function stretched(id, st, q, size, L) {
  const e = P(st.stretchTo); if (!e) return false;
  const dx = e[0] - q[0], dy = e[1] - q[1], d = Math.hypot(dx, dy), sy = clamp(d / (size * 1.0), 1, 3.2);
  ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(Math.atan2(dy, dx) + PI / 2);
  blob(0, 0, size, id, { ...st.o, sy, sx: 1 / Math.sqrt(sy), look: [0, -0.8] }, L); ctx.restore(); return true;
}
function shotGrab() {
  const T = E.T, { g, w } = grabClock(), raw = E.a - T.grab;
  let R = gloveR(g), L = gloveL(g), prop = null;
  if (w >= 0) { // the Wrong Grab: the right hand takes the cat (or the lamp, or the pizza), the set spits it back
    const home = PROP_AT, top = add(home, [0, 50, 0]);
    if (w < 0.3) { R = { p: mix3(HOV_R, top, smooth(w / 0.3)), curl: 0.1, rot: PI }; prop = { p: home, k: 1, rot: 0 }; }
    else if (w < 0.42) { R = { p: top, curl: 0.75, rot: PI }; prop = { p: home, k: 1, rot: 0 }; }
    else if (w < 0.74) { const k = smooth(seg(w, 0.42, 0.74)), p = mix3(top, SCR, k); p[1] += Math.sin(k * PI) * 50; R = { p, curl: 0.75, rot: PI }; prop = { p: add(p, [0, -50 * (1 - k * 0.7), 0]), k: 1 - 0.74 * smooth(seg(k, 0.6, 1)), rot: k * 2 }; }
    else if (w < 0.86) R = { hide: 1, p: SCR };
    else { const k = seg(w, 0.86, 1.18), p = mix3(SCR, add(home, [-30, 0, -20]), k); p[1] += Math.sin(k * PI) * 110; prop = { p, k: 0.3 + 0.7 * smooth(k * 2), rot: k < 1 ? -k * 9 : -0.25 }; R = w < 1.02 ? { hide: 1, p: SCR } : { p: mix3(SCR, HOV_R, smooth(seg(w, 1.02, 1.3))), curl: 0, rot: 0, wiggle: 1 }; }
  } else if (E.fun('grab')) prop = g < 0.6 ? { p: PROP_AT, k: 1, rot: 0 } : { p: add(PROP_AT, [-30, 0, -20]), k: 1, rot: -0.25 };
  // the camera: wide, then from the set's own point of view, then from above, then by the set, then down on the floor
  let seg5 = 0;
  if (g < 2.9) { const k = raw / (2.9 + (E.fun('grab') ? 1.3 : 0)); move(CAMS.master, [[330, 270, 660], [-104, 80, 270]], k, 50, 47); }
  else if (g < 4.7) { seg5 = 1; const look = mix3(headOf('gloob', 0.9), blortAt(Math.min(g, 4.15)), 0.45 * smooth(seg(g, 3.55, 3.95))); setCam(add(SCR, add(mul(TV_N, 52), [0, 34, 0])), look, 62, Math.sin(g * 3) * 0.02); }
  else if (g < 7.4) { seg5 = 2; move([[330, 420, 650], [-90, 30, 320]], [[250, 330, 640], [-150, 110, 350]], seg(g, 4.7, 7.4), 46); if (g > 6.2 && g < 6.85 && !E.calm) nudge(0, Math.sin(g * 30) * 5); }
  else if (g < 9.0) { seg5 = 3; move([[70, 220, 300], [-300, 120, 470]], [[30, 200, 330], [-290, 134, 500]], seg(g, 7.4, 9.0), 40, 38, -0.03); }
  else { seg5 = 4; const push = smooth(seg(g, 10.6, 11.3)); setCam(mix3([-178, 44, 208], [-120, 78, 300], push), mix3([-166, 46, 470], [-272, 112, 500], push), mix(48, 40, push), 0.03 * (1 - push)); }
  const off = seg(g, 11.17, 11.34), on = g < 11.17 ? 1 : 0.9999 * (1 - off);
  const pose = { rise: 1, lean: 0.4, grin: true, brow: -0.3, look: [0.5, 0.4], mic: 'hat', L: { hide: g < 0.1 || !L.hide, curl: 0.25 }, R: { hide: g < 0.1 || !R.hide } }; // a hand that is not out in the room is back on the screen with him
  const rips = [0, 0.06, ...Object.values(GONE_AT), 1.46, 1.76, 2.36, 4.78, 4.8, 7.5, 9.05, 10.75];
  const scene = hostoTv(pose, { on, glass: () => { for (const r of rips) if (g >= r && g < r + 0.45) ripple(200, 150, (g - r) / 0.45, 0.9); } });
  scene.tv.knob = g > 11.0 ? 0.9 * seg(g, 10.95, 11.06) : 0; scene.tv.dot = g >= 11.34 ? Math.max(0, 1 - (g - 11.34) * 2.4) : 0; if (g >= 11.17) scene.tvI *= (1 - off);
  const cush = g >= 3.6 ? Math.min(1, (g - 3.6) / 0.9) : -1;
  roomScene({ ...scene, snore: true, cards: 1, bagSquash: g > 8.0 && g < 8.5 ? 1 + Math.sin(seg(g, 8.0, 8.5) * PI) * 0.45 : 1,
    who: (id, st) => grabbedState(id, st, g, R, L),
    extra: () => {
      putGlove(R, 'gR', { back: seg5 === 1 }); putGlove(L, 'gL', { back: seg5 === 1 });
      if (cush >= 0 && has('gloob')) { const p = [-150 + cush * 130, 60 + Math.sin(cush * PI) * 150 - cush * 54, 110 + cush * 170]; put(p, () => { const q = P(p); if (!q) return; ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(cush < 1 ? cush * 9 : 0.2); wobRect(-36 * q[2], -15 * q[2], 72 * q[2], 30 * q[2], 591, 2); fillStroke('#c96a3a', Math.max(2, 3 * q[2])); ctx.restore(); }); }
      if (prop) put(prop.p, () => { const q = P(prop.p); if (q) grabbed(E.grabWhat || 'cat', q[0], q[1], 54 * q[2] * prop.k, prop.rot); }, -50);
    } });
  // sound
  cueG(0, () => { A.play('whoosh'); A.play('zap'); shake(0.3); A.crowd('gasp'); });
  for (const [id, [, taken, gone]] of Object.entries(TAKEN)) if (has(id)) { cueG(taken - 0.2, () => A.play('swish', { vol: 0.7 })); cueG(taken, () => { A.play('pop'); shake(0.08); }); cueG(gone - 0.02, () => A.play('gulp')); }
  if (has('gloob')) { cueG(2.92, () => A.play('cloth')); cueG(3.25, () => A.play('cloth', { rate: 1.3 })); cueG(3.6, () => { A.play('whoosh'); A.play('thud'); shake(0.3); }); cueG(4.5, () => A.play('land', { vol: 0.6 })); }
  if (has('blortjr')) cueG(3.0, () => A.tone('sawtooth', 95, 150, 1.1, 0.03, 0, 18));
  if (E.cast.length) for (let i = 0; i < 26; i++) cueG(0.6 + i * 0.19, () => A.play('step', { vol: 0.7, rate: 1.3 }));
  cueG(4.8, () => { A.play('whoosh'); A.play('longwoosh'); }); cueG(5.6, () => { A.play('land'); shake(0.15); });
  cueG(6.22, () => A.play('rattle')); cueG(6.52, () => A.play('rattle', { rate: 1.1 })); cueG(6.86, () => { A.play('thunk'); A.play('whoosh'); });
  RUNNERS.forEach((id, i) => { if (has(id)) cueG(thrownAt(i) + 0.4, () => A.play('gulp', { rate: 0.9 + i * 0.06 })); });
  cueG(7.5, () => A.play('swish', { vol: 0.5 })); for (let i = 0; i < 3; i++) cueG(7.76 + i * 0.1, () => A.play('heckle', { vol: 0.7, rate: 1 + i * 0.1 })); cueG(8.12, () => A.play('heckle')); cueG(8.25, () => A.play('heckle', { rate: 1.2 }));
  for (let i = 0; i < 5; i++) cueG(9.37 + i * 0.14, () => A.play('heckle', { vol: 0.8, rate: 0.8 + i * 0.1 }));
  cueG(10.76, () => A.play('swish', { vol: 0.5 })); cueG(11.06, () => { A.play('tick'); A.play('wood', { vol: 0.4, rate: 1.6 }); }); cueG(11.2, () => A.play('zap', { rate: 0.6, vol: 0.8 })); cueG(11.4, () => A.tone('sawtooth', 200, 214, 0.45, 0.012, 0, 30));
  if (w >= 0) { E.cue(T.grab + 0.6 + 0.3, () => A.play('pop')); E.cue(T.grab + 0.6 + 0.74, () => A.play('gulp')); E.cue(T.grab + 0.6 + 0.86, () => { A.play('pop'); A.play('whoosh'); }); E.cue(T.grab + 0.6 + 1.18, () => { A.play((E.grabWhat || 'cat') === 'cat' ? 'question' : 'thud'); shake(0.2); }); }
  lens(0.5, 0.06);
}

// ---------------------------------------------------------------- 6: the tube
const TUBE = ['#ff5ab4', '#7fd1ff', '#ffe08a'];
const tubeMid = (z) => [Math.sin(z * 0.0016) * 130, Math.cos(z * 0.0012) * 80 - 80, z];
const TUBE_MOOD = ['scared', 'dizzy', 'cheer', 'scared', 'shock', 'dizzy', 'scared', 'cheer', 'dizzy', 'scared', 'shock', 'cheer', 'dizzy', 'scared', 'shock'];
function shotTunnel(a) {
  const T = E.T, speed = 1500, zc = -a * speed, back = a >= 2.9, dir = back ? 1 : -1; // the second half looks back up the tube
  setCam(tubeMid(zc), tubeMid(zc + dir * 320), 70, a * 0.45 * -dir);
  ctx.fillStyle = '#070a16'; ctx.fillRect(0, 0, W, H);
  // the far end: ahead of them a light, behind them the little bright screen they came through
  const end = P(tubeMid(zc + dir * 22 * 180));
  if (end) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = back ? 150 : 250 + a * 40, g = ctx.createRadialGradient(end[0], end[1], 2, end[0], end[1], r); g.addColorStop(0, back ? 'rgba(190,210,255,.8)' : 'rgba(255,232,170,.9)'); g.addColorStop(1, 'rgba(255,232,170,0)'); ctx.fillStyle = g; ctx.fillRect(end[0] - r, end[1] - r, r * 2, r * 2); ctx.restore(); if (back) { ctx.fillStyle = '#dfe6ff'; ctx.fillRect(end[0] - 13, end[1] - 10, 26, 20); } }
  // rings of neon and bulbs, far to near, each one turned a little more than the last
  const base = Math.round(zc / 180), N = 12, ringPts = (n) => { const z = n * 180, c = tubeMid(z), out = []; for (let j = 0; j < N; j++) { const an = j / N * PI * 2 + n * 0.21; out.push(P([c[0] + Math.cos(an) * 300, c[1] + Math.sin(an) * 300, z])); } return out; };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let prev = null;
  for (let i = 22; i >= 0; i--) {
    const n = base + dir * i, pts = ringPts(n), fog = Math.pow(1 - i / 23, 1.6), col = TUBE[((n % 3) + 3) % 3];
    if (pts.every((q) => q)) {
      const lw = Math.max(1.5, 13 * pts[0][2]);
      ctx.beginPath(); pts.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.globalAlpha = fog * 0.28; ctx.strokeStyle = col; ctx.lineWidth = lw * 2.6; ctx.stroke();
      ctx.globalAlpha = fog; ctx.lineWidth = lw; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = fog * 0.7; ctx.lineWidth = lw * 0.3; ctx.stroke();
      if (prev) { ctx.globalAlpha = fog * 0.4; ctx.strokeStyle = '#3a2f6a'; ctx.lineWidth = lw * 0.5; for (let j = 0; j < N; j += 2) { ctx.beginPath(); ctx.moveTo(pts[j][0], pts[j][1]); ctx.lineTo(prev[j][0], prev[j][1]); ctx.stroke(); } }
      if (((n % 2) + 2) % 2 === 0) { ctx.globalAlpha = fog; for (let j = 0; j < N; j++) { ctx.beginPath(); ctx.arc(pts[j][0], pts[j][1], lw * 0.9, 0, 7); ctx.fillStyle = (j + Math.floor(t * 8)) % 2 ? '#fff4d6' : '#8a6a3a'; ctx.fill(); } }
      prev = pts;
    } else prev = null;
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  // everything in the tube, far to near: dice, chips and cards; the blobs; Hosto
  const things = [];
  for (let i = 0; i < 26; i++) { const d = 2500 - ((i * 173 + a * speed * 0.8) % 2500), z = zc + dir * d, c = tubeMid(z), an = i * 2.39, r = 90 + hash(i, 61) * 180; things.push([d, () => { const q = P([c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r, z]); if (q && q[2] < 6) { ctx.globalAlpha = clamp(2.2 - d / 1100); junk(i % 3, q[0], q[1], 34 * q[2], t * 3 + i, i); ctx.globalAlpha = 1; } }]); }
  E.cast.forEach((id, i) => {
    const d = back ? 1500 - (a - 2.9 - i * 0.1) * 950 : (a - 0.1 - i * 0.16) * 520 + 50; if (d < 50 || d > 2400) return;
    const z = zc + dir * d, c = tubeMid(z), an = i * 2.4 + a * 1.3, r = 50 + (i % 4) * 44;
    things.push([d, () => {
      const q = P([c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r, z]); if (!q) return; const size = 78 * q[2];
      if (size > 560) return;
      const asleep = id === 'grub', dx = (end ? end[0] : W / 2) - q[0], dy = (end ? end[1] : H / 2) - q[1], dl = Math.hypot(dx, dy) || 1;
      blob(q[0], q[1] + size * 0.55, size, id, { mood: asleep ? 'sleep' : id === 'gloob' ? 'cheer' : TUBE_MOOD[i % 15], spin: asleep ? a * 1.2 : a * (3 + (i % 5)) * (i % 2 ? 1 : -1) }, { dark: 0.2 * clamp(d / 900, 0.3, 1), tint: '#10082a', dir: [dx / dl, dy / dl], shade: 0.36, shadeW: size * 0.11, rim: TUBE[i % 3], rimW: size * 0.045, rimA: 0.75, alpha: clamp(2.4 - d / 900) });
    }]);
  });
  { // the host goes down his own tube standing up
    const d = back ? 1500 - (a - 2.9 - 1.55) * 950 : 430 + Math.sin(a * 2) * 40;
    if (d > 26 && d < 2400) things.push([d, () => { const z = zc + dir * d, c = tubeMid(z), q = P([c[0] + Math.sin(a * 1.7) * 60, c[1] - 30 + Math.cos(a * 2.3) * 30, z]); if (!q) return; const hs = 62 * q[2]; if (hs > 520) return;
      if (E.fun('intern')) { ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(t * 4); drawIntern(0, hs, hs * 2, { hat: 'tiny' }); ctx.restore(); return; }
      sprite('hosto', q[0], q[1], hs * 2.6, hs * 3.4, hs * 1.3, hs * 2.2, () => drawHosto(0, 0, hs, false, { noShadow: true, grin: true }), { dark: 0.12, tint: '#10082a', dir: [0, -1], shade: 0.3, shadeW: hs * 0.12, rim: '#ffe08a', rimW: hs * 0.05, rimA: 0.8 }); }]);
  }
  things.sort((x, y) => y[0] - x[0]); for (const [, fn] of things) fn();
  // speed
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,244,214,.16)'; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const an = hash(i, 91) * PI * 2 + a * 0.3, k = (a * (1.4 + hash(i, 92)) + hash(i, 93)) % 1, r0 = 260 + k * 520, r1 = r0 + 90 + k * 200; ctx.lineWidth = 2 + k * 5; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0 * 0.6); ctx.lineTo(W / 2 + Math.cos(an) * r1, H / 2 + Math.sin(an) * r1 * 0.6); ctx.stroke(); }
  ctx.restore(); ctx.lineCap = 'butt';
  const wh = seg(a, 5.15, 5.6); if (wh > 0) { ctx.fillStyle = `rgba(255,248,228,${wh})`; ctx.fillRect(0, 0, W, H); }
  E.cue(T.tunnel, () => { A.play('longwoosh'); A.hiss(2.8, 0.05, 500, 2400); });
  E.cue(T.tunnel + 2.9, () => { A.play('whoosh'); A.hiss(2.6, 0.05, 2400, 500); });
  E.cast.forEach((c, i) => { if (i % 2 === 0) E.cue(T.tunnel + 2.9 + i * 0.1 + 1.45, () => A.play('swish', { vol: 0.7 })); });
  lens(0.45, 0.05);
}

// ---------------------------------------------------------------- 7: the Strip
// Where everyone ends up after the fall: a heap in the road, then two rows across it
const heapSpot = (i) => { const row = i < 6 ? 0 : i < 11 ? 1 : i < 14 ? 2 : 3, n = [6, 5, 3, 1][row], j = i - [0, 6, 11, 14][row]; return [(j - (n - 1) / 2) * 52, row * 44, -40 - row * 6]; };
const lineSpot = (i) => (i < 8 ? [(i - 3.5) * 84, 0, 24] : [(i - 11) * 84, 0, -66]);
const NEON_L = '#ff5ab4', NEON_R = '#7fd1ff', GOLD = '#ffe08a';
// Light for somebody standing in the street: neon from the side they are on, gold when the soup is out
function streetLight(p, size, gold = 0, front = false) {
  const side = p[0] < 0 ? -1 : 1, q = P(p), s = P(SOUP_AT);
  if (gold > 0.3 && q && s && !front) { const dx = s[0] - q[0], dy = s[1] - q[1], dl = Math.hypot(dx, dy) || 1; return { dark: 0.3, tint: '#0c0a24', dir: [dx / dl, dy / dl], shade: 0.4, shadeW: size * 0.1, rim: GOLD, rimW: size * 0.045, rimA: 0.85 * gold }; }
  if (front) return { dark: 0.14, tint: '#0c0a24', dir: [0, -1], shade: 0.3, shadeW: size * 0.1, rim: GOLD, rimW: size * 0.05, rimA: 0.8 * gold };
  return { dark: 0.3, tint: '#0c0a24', dir: [cam.r[0] * side > 0 ? 0.9 : -0.9, -0.4], shade: 0.4, shadeW: size * 0.1, rim: side < 0 ? NEON_L : NEON_R, rimW: size * 0.04, rimA: 0.7 };
}
function stripScene(o, blobs, extra) {
  LIGHT.calm = E.calm; stripLight(); SCENE = { color: GOLD, I: 0, lp: SOUP_AT, snore: true, tm: E.a };
  stripSky(o.glow || 0);
  begin(); stripSet(o);
  E.cast.forEach((id, i) => { const st = blobs(id, i); if (st) putBlob(id, st); });
  if (extra) extra();
  flush();
}
// Hosto in the street, floating, with his microphone back in his left hand and his right hand free to point
function streetHosto(p, s, o = {}) {
  put(p, () => {
    const q = P(p); if (!q) return; const hs = s * q[2];
    if (E.fun('intern')) { drawIntern(q[0], q[1] + hs * 1.3, hs * 2.4, { hat: 'tiny', wave: o.talk, walk: o.walk }); return; }
    const L = { dark: 0.16, tint: '#0c0a24', dir: [-0.5, -0.8], shade: 0.32, shadeW: hs * 0.12, rim: GOLD, rimW: hs * 0.05, rimA: 0.75 };
    sprite('hosto', q[0], q[1], hs * 2.6, hs * 3.4, hs * 1.3, hs * 2.2, () => drawHosto(0, 0, hs, !!o.talk, { hands: false, noShadow: true, grin: o.grin, look: o.look, brow: o.brow }), L);
    const bob = Math.sin(t * 2.2) * hs * 0.06, gs = hs * 0.3, pt = o.point || 0;
    sprite('handL', q[0] - hs * 0.72, q[1] + hs * 0.04 + bob + Math.sin(t * 3) * hs * 0.04, gs * 3.6, gs * 5, gs * 1.8, gs * 3.4, () => { mic(0, -gs * 0.3, hs, -0.25); glove(0, 0, gs, -0.25, { curl: 0.95 }); }, L);
    sprite('handR', q[0] + hs * mix(0.72, 0.98, pt), q[1] + hs * mix(0.1, -0.56, pt) + bob, gs * 3.6, gs * 3.6, gs * 1.8, gs * 1.8, () => glove(0, 0, gs, mix(0, o.pointRot == null ? 0.5 : o.pointRot, pt), { curl: mix(0.25, 0, pt), flip: true }), L);
  }, o.bias || 0);
}
const SOUP_LINE = () => (E.fun('intern') ? 'FIRST TO THE SOUP... WINS?' : 'FIRST TO THE SOUP WINS.');
function shotStrip(a) {
  const T = E.T, landAt = (i) => 0.3 + i * 0.105, soupK = ease.outCubic(seg(a, 3.5, 4.9)), soup = a > 3.4 ? [SOUP_AT[0], SOUP_AT[1] + (1 - soupK) * 900, SOUP_AT[2]] : null;
  const glow = seg(a, 3.6, 4.6), lit = a < 4.4 ? 0 : (a - 4.4) * 16;
  if (a < 3.1) {
    // A. Out of the sky and into a heap. The camera is down in the road
    const k = smooth(seg(a, 0, 3.1)); setCam(mix3([150, 26, 300], [110, 44, 330], k), mix3([0, 190, -40], [0, 80, -30], smooth(seg(a, 0.2, 1.6))), 58, 0.03 * (1 - k));
    stripScene({ portal: clamp(a / 0.2) * (1 - seg(a, 2.2, 2.7)) }, (id, i) => {
      const fall = seg(a, landAt(i) - 0.42, landAt(i)), up = ease.outCubic(seg(a, 2.15 + i * 0.012, 2.55 + i * 0.012)); if (fall <= 0) return null;
      const h = heapSpot(i), l = lineSpot(i), sq = Math.max(0, 1 - (a - landAt(i)) / 0.25);
      let p = mix3([PORTAL[0] + (h[0] * 0.3), PORTAL[1], PORTAL[2]], h, fall * fall); const st = { s: 62, o: {}, eyes: null, face: cam.p };
      if (fall < 1) { st.o.spin = (1 - fall) * (i % 2 ? 5 : -5); st.air = true; st.o.mood = id === 'grub' ? 'sleep' : 'scared'; }
      else { st.o.mood = id === 'grub' ? 'sleep' : 'dizzy'; st.o.sy = 1 - sq * 0.3; st.o.sx = 1 + sq * 0.25; st.o.rot = up < 1 ? (i % 2 ? 0.3 : -0.25) * (1 - up) : 0; st.noSpot = h[1] > 0 && up < 0.5; }
      if (up > 0) { p = mix3(h, l, up); p[1] += Math.sin(up * PI) * 80; st.air = up < 1; if (up >= 1 && id !== 'grub') st.after = (q, size) => { for (let j = 0; j < 3; j++) { const an = t * 5 + j * 2.1 + i; ctx.save(); ctx.translate(q[0] + Math.cos(an) * size * 0.42, q[1] - size * 1.25 + Math.sin(an) * size * 0.1); ctx.fillStyle = GOLD; ctx.beginPath(); for (let w = 0; w < 8; w++) { const r = (w % 2 ? 0.04 : 0.1) * size, aa = w * PI / 4; ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); } }; }
      st.p = p; st.L = streetLight(p, 62 * 1.5); st.bias = -30 - h[1] * 0.2; if (id === 'grub') st.z = 1; return st;
    });
    E.cast.forEach((c, i) => E.cue(T.strip + landAt(i), () => { const q = P(heapSpot(i)); A.play(i === E.cast.length - 1 ? 'thud' : 'land', { rate: 0.9 + (i % 5) * 0.06 }); shake(i === E.cast.length - 1 ? 0.3 : 0.07); if (q) burst('dust', q[0], q[1], 4, { w: 40 }); }));
    E.cue(T.strip + 2.15, () => { A.play('hop'); A.play('swish'); });
  } else if (a < 6.6) {
    // B. Behind them, looking down the Strip. The soup comes down on the Main Stage and the road lights up
    const k = smooth(seg(a, 3.1, 6.6)); setCam(mix3([40, 120, 380], [0, 170, 430], k), mix3([0, 120, -700], [0, 250, -1500], k), mix(52, 44, k));
    stripScene({ soup, glow, lit }, (id, i) => { const p = lineSpot(i), st = { p, s: 62, o: { mood: id === 'grub' ? 'sleep' : a > 3.8 ? 'shock' : 'dizzy' }, face: SOUP_AT, eyes: SOUP_AT }; if (a > 3.8 && id !== 'grub') { const j = Math.max(0, Math.sin(seg(a, 3.8 + i * 0.03, 4.2 + i * 0.03) * PI)); st.p = [p[0], j * 22, p[2]]; st.air = j > 0.1; } st.L = streetLight(p, 90, glow); if (id === 'grub') st.z = 1; return st; });
    E.cue(T.strip + 3.5, () => { A.play('sparkle'); A.crowd('gasp'); });
    E.cue(T.strip + 4.4, () => A.play('soup'));
    for (let i = 0; i < 14; i++) E.cue(T.strip + 4.4 + (i + 0.5) / 16, () => A.play('note', { vol: 0.5, rate: 0.8 + i * 0.05 }));
    E.cue(T.strip + 4.9, () => { A.play('bell'); const q = P(SOUP_AT); if (q) burst('star', q[0], q[1], 12, { speed: 300 }); });
  } else if (a < 8.9) {
    // C. Their faces, gold. Hosto comes down in front of them and puts the whole game in one line
    const b = a - 6.6, k = smooth(b / 2.3); setCam(mix3([30, 36, -440], [0, 42, -400], k), [-30, 118, 0], 46, -0.02);
    const hk = ease.outBack(seg(b, 0.15, 0.6)), line = SOUP_LINE(), talkAt = 0.7;
    stripScene({ lit: 99 }, (id, i) => { const p = lineSpot(i), st = { p, s: 62, o: { mood: id === 'grub' ? 'sleep' : b < 0.5 ? 'shock' : 'cheer' }, face: cam.p, eyes: null }; st.o.look = id === 'grub' ? null : b > 0.4 && b < 1.9 ? [0.75, -0.3] : [0.1, -0.9]; st.o.hop = b > 1.9 && id !== 'grub'; st.L = streetLight(p, 100, 1, true); if (id === 'grub') st.z = 1; return st; },
      () => {
        streetHosto([-158, mix(470, 128, hk), -118], 62, { talk: b > talkAt && b < talkAt + line.length * 0.045, grin: b >= talkAt + line.length * 0.045, point: smooth(seg(b, 0.6, 0.9)), pointRot: 0.55, look: [-0.4, 0.2], bias: -100 });
        // Zimblort, who was not invited, behind a sign he cannot read
        put([130, 0, -130], () => { const q = P([130, 0, -130]); if (!q) return; const k2 = ease.outCubic(seg(b, 0.5, 1.1)); quiet(() => drawZimblort(q[0] - (20 + 34 * k2) * q[2], q[1], 52 * q[2])); const w = 66 * q[2]; wobRect(q[0] - w / 2, q[1] - w * 1.15, w, w * 1.15, 611, 2); fillStroke('#3a2a4a', Math.max(2, 4 * q[2])); txt('NO', q[0], q[1] - w * 0.72, Math.round(13 * q[2]), '#ff6a5a', 'center'); txt('LOITERING', q[0], q[1] - w * 0.48, Math.round(8 * q[2]), '#ff6a5a', 'center'); }, -140);
      });
    if (b > talkAt && b < 2.25) { const hq = P([-158, 128, -118]); say(600, 104, line, E.typed(line, talkAt, b, 'hosto'), 30, hq ? hq[0] - 30 : 900, hq ? hq[1] - 70 : 300); }
    E.cue(T.strip + 6.6 + 0.15, () => A.play('whoosh'));
    E.cue(T.strip + 6.6 + 1.9, () => A.crowd('cheer'));
  } else {
    // D. They look at each other. Then everybody goes at once
    const b = a - 8.9, go = 0.5, run = Math.max(0, b - go), tilt = smooth(seg(b, 1.15, 1.7));
    setCam([0, mix(52, 90, tilt), 330 - run * 60], mix3([0, 120, -600], [0, 900, -1500], tilt), mix(56, 50, tilt));
    stripScene({ soup: SOUP_AT, glow: 1, lit: 99 }, (id, i) => {
      const l = lineSpot(i), speed = 520 + ((i * 37) % 9) * 46, z = l[2] - run * run * 0.5 * 900 - run * speed * (id === 'grub' ? 0 : 1), sp = SPACES[Math.min(21, Math.max(0, Math.round((150 - z) / 108)))];
      const p = [mix(l[0], sp[0] + (l[0] * 0.5), clamp(run * 1.5)), 0, z], st = { p, s: 62, o: {}, face: SOUP_AT, eyes: null };
      if (id === 'grub') { st.o.mood = 'sleep'; st.z = 1; st.face = cam.p; } // sleeps through that as well
      else if (run <= 0) { st.face = cam.p; st.o.mood = 'effort'; st.o.look = [Math.sin(b * 14 + i) > 0 ? 0.9 : -0.9, 0]; }
      else { st.o.walk = true; st.o.mood = 'effort'; }
      st.L = streetLight(p, 90, 1); return st;
    }, () => {
      streetHosto([120, 210 + run * 80, -120 - run * 700], 60, { grin: true, point: 1, pointRot: -0.2 });
      if (run > 0.1) { const dz = 150 - run * 760, dp = [-150, 26 + Math.abs(Math.sin(run * 9)) * 60, dz]; put(dp, () => { const q = P(dp); if (q) drawDie(q[0], q[1], 56 * q[2], 1 + Math.floor(run * 9) % 6, run * 10); }); }
    });
    E.cue(T.strip + 8.9 + go, () => { A.play('whoosh'); A.play('go'); A.crowd('cheer'); shake(0.25); });
    for (let i = 0; i < 9; i++) E.cue(T.strip + 8.9 + go + 0.05 + i * 0.11, () => { A.play('step', { vol: 0.9, rate: 1.2 }); const q = P([(i % 5 - 2) * 80, 0, -60 - i * 110]); if (q) burst('dust', q[0], q[1], 3, { w: 60 }); });
    E.cue(T.logo - 0.03, () => flash('#fff', 0.9, 0.35));
  }
  lens(0.45, 0.05);
}

// ---------------------------------------------------------------- 8: the sign
function shotLogo(a) {
  const T = E.T, mids = E.logoMids(), at = (i) => 0.15 + i * 0.13, out = seg(a, 5.5, 6.2);
  // high over the Strip, every space lit, the soup on the Main Stage
  setCam([0, 360 + a * 12, 560], [0, 300, -1000], 50);
  stripScene({ soup: SOUP_AT, glow: 1, lit: 99 }, () => null);
  ctx.fillStyle = 'rgba(6,8,18,.62)'; ctx.fillRect(0, 0, W, H);
  if (out > 0 && E.menuBg) { ctx.save(); ctx.globalAlpha = smooth(out); E.menuBg(); ctx.restore(); } // the street the menu stands in comes up underneath
  ctx.save(); ctx.translate(640, 300); ctx.rotate(t * 0.15); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 900, i * PI / 6, (i + 0.5) * PI / 6); ctx.closePath(); ctx.fillStyle = `rgba(255,224,138,${0.08 * clamp(a / 0.6) * (1 - out)})`; ctx.fill(); }
  ctx.restore();
  // each letter hits like it weighs something
  // a letter first hits the ground 0.164 s into its 0.45 s bounce (outBounce lands at 1 / 2.75): the thud, the shake
  // and the ring go there. They were on the second, smaller bounce, so the sound came while the letter was in the air
  const HIT = 0.45 / 2.75;
  [...'BOARDOM'].forEach((ch, i) => { const k = (a - at(i) - HIT) / 0.4; if (k > 0 && k < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,244,214,${0.6 * (1 - k)})`; ctx.lineWidth = 8 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(mids[i], 352, 30 + k * 130, 8 + k * 26, 0, 0, 7); ctx.stroke(); ctx.restore(); } });
  E.logo(640, 300, 1, (i) => seg(a, at(i), at(i) + 0.45), { crooked: E.fun('intern') });
  [...'BOARDOM'].forEach((ch, i) => E.cue(T.logo + at(i) + HIT, () => { A.play(i === 1 || i === 5 ? 'roll' : 'slam', { vol: 0.8 }); shake(0.16); burst('star', mids[i], 350, 5, { speed: 380 }); }));
  E.cue(T.logo + 1.25, () => { A.play('round'); A.crowd('cheer'); burst('confetti', 640, 220, 70, { speed: 640, life: 1.4 }); burst('star', 640, 300, 16, { speed: 560 }); });
  for (const [ft, fx, fy] of [[2.0, 210, 150], [2.5, 1070, 130], [3.1, 380, 96], [3.6, 930, 110], [4.3, 160, 220], [4.8, 1120, 200]]) E.cue(T.logo + ft, () => { burst('star', fx, fy, 18, { speed: 420, color: TUBE[Math.floor(ft * 2) % 3] }); burst('confetti', fx, fy, 26, { speed: 380, life: 1 }); A.play('boom', { vol: 0.5 }); });
  // the cast: one on each letter, the rest along the front, all of them pleased with themselves
  const fallOff = Math.pow(seg(a, 5.45, 6.1), 2) * 560;
  E.cast.forEach((id, i) => {
    const L = { dark: 0.06, tint: '#0c0a24', dir: [0, -1], shade: 0.28, shadeW: 6, rim: GOLD, rimW: 2.5, rimA: 0.7 };
    if (i < 7) { const k = seg(a, 1.55 + i * 0.1, 1.9 + i * 0.1); if (k <= 0) return; blob(mids[i], lerp(-80, 254, ease.outBounce(k)) + fallOff * (1 + (i % 3) * 0.2), 56, id, { mood: id === 'grub' ? 'sleep' : 'cheer', hop: k >= 1 && a > 2.7 && id !== 'grub', key: id }, L); E.cue(T.logo + 1.55 + 0.35 / 2.75 + i * 0.1, () => A.play('hop')); } // on the first landing, not the last little bounce
    else { const j = i - 7, k = ease.outBack(seg(a, 2.1 + j * 0.07, 2.5 + j * 0.07)); if (k <= 0) return; blob(150 + j * 140, 672 + (1 - k) * 170 + fallOff, 80, id, { mood: id === 'grub' ? 'sleep' : j % 3 === 1 ? 'happy' : 'cheer', hop: k >= 1 && id !== 'grub', key: id }, L); }
  });
  if (a > 1.35) { ctx.save(); ctx.globalAlpha = 1 - out; drawSoup(640, 112, 58); ctx.restore(); }
  if (a > 1.6) txt('a party game hosted by Hosto Mosto', 640, 410, 22, `rgba(230,214,255,${1 - out})`, 'center', 4);
  if (E.fun('intern') && a > 2.2) { const k = ease.outCubic(seg(a, 2.2, 2.8)); drawHosto(lerp(1460, 1176, k) + out * 400, 468, 60, a > 2.8 && a < 3.9); if (a > 2.8 && a < 4.6) say(1012, 440, 'SORRY. TRAFFIC.', E.typed('SORRY. TRAFFIC.', 2.8, a, 'hosto'), 22, 1142, 462); }
  drawParticles();
  lens(0.35 * (1 - out), 0.04 * (1 - out));
}

// ---------------------------------------------------------------- the shots, in order
const SHOTS = [['on', shotOn], ['wide', shotWide], ['clock', shotClock], ['couch', shotCouch], ['cards', shotCards], ['horn', shotHorn], ['fly', shotFly], ['ots', shotOts], ['hosto', shotHosto], ['react', shotReact], ['plan', shotPlan], ['grab', shotGrab], ['tunnel', shotTunnel], ['strip', shotStrip], ['logo', shotLogo]];
export function resetOpening() { forget(); }
// A slow computer gets the opening without the cel shading and the grain (cine.js). The front turns this on by itself
// when frames are taking too long; /tv/?lite=1 forces it for testing.
export function setLite(on) { LIGHT.lite = LITE.on = !!on; fastInk(cv.getContext('2d'), LITE.on); }
export const isLite = () => LIGHT.lite;
if (new URLSearchParams(location.search).get('lite') === '1') setLite(true);
export function shotAt(env) { let name = SHOTS[0][0]; for (const [n] of SHOTS) if (env.a >= env.T[n]) name = n; return name; }
// Draw the opening at env.a seconds. Returns the name of the shot, so the front can tell when one starts.
export function drawOpening(env) {
  E = { ...E, ...env };
  const T = E.T, a = E.a;
  let name = SHOTS[0][0], fn = SHOTS[0][1];
  for (const [n, f] of SHOTS) if (a >= T[n]) { name = n; fn = f; }
  clockTicks(Math.max(E.was, 0.5), Math.min(a, T.ots + 0.5));
  quiet(() => fn(a - T[name]));
  return name;
}

// The Wrong Grab: the first thing the TV takes is the cat, the lamp or the pizza. Drawn around where it sits.
export function grabbed(kind, x, y, s, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (kind === 'cat') { wobPath(0, -s * 0.25, s * 0.5, s * 0.28, 801, 0.05, 14); fillStroke('#8a8a9a', 4); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.25 + d * s * 0.1, -s * 0.46); ctx.lineTo(s * 0.3 + d * s * 0.16, -s * 0.66); ctx.lineTo(s * 0.35 + d * s * 0.04, -s * 0.46); fillStroke('#8a8a9a', 4); } ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.2); ctx.quadraticCurveTo(-s * 0.8, -s * 0.3, -s * 0.7, -s * 0.6); ctx.stroke(); for (const d of [0.18, 0.38]) { ctx.beginPath(); ctx.moveTo(d * s - 6, -s * 0.36); ctx.lineTo(d * s + 6, -s * 0.36); ctx.stroke(); } }
  else if (kind === 'lamp') { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 1.1); ctx.stroke(); wobRect(-s * 0.3, -s * 0.04, s * 0.6, s * 0.08, 802, 1); fillStroke('#3a2a1e', 4); ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.95); ctx.lineTo(-s * 0.18, -s * 1.35); ctx.lineTo(s * 0.18, -s * 1.35); ctx.lineTo(s * 0.32, -s * 0.95); ctx.closePath(); fillStroke('#e8c07a', 4); }
  else { wobRect(-s * 0.5, -s * 0.16, s, s * 0.16, 803, 1); fillStroke('#d8b58a', 4); ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.16); ctx.lineTo(-s * 0.42, -s * 0.5); ctx.lineTo(s * 0.58, -s * 0.5); ctx.lineTo(s * 0.5, -s * 0.16); ctx.closePath(); fillStroke('#e8c89a', 4); txt('PIZZA', s * 0.08, -s * 0.33, Math.round(s * 0.18), '#d9463b', 'center'); }
  ctx.restore();
}
