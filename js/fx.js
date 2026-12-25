// BOARDOM TV "juice": screen shake, particles, flashes, banners, the stage curtain and the dice.
// Nothing in here changes the rules. It only makes things that happen feel like they happened.
import { LITE, ctx, W, H, t, INK, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, quiet, font, drawBlob } from './draw.js?v=12250856';
import { play } from './audio.js?v=12250856';

export const opts = { shake: !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), calm: false };
export const ease = {
  outCubic: (k) => 1 - Math.pow(1 - k, 3),
  inCubic: (k) => k * k * k,
  outBack: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
  outElastic: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * 2.094) + 1),
  outBounce: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; },
};
const clamp = (v) => Math.max(0, Math.min(1, v));
export const seg = (age, a, b) => clamp((age - a) / (b - a)); // 0..1 progress of age between a and b

// ---------------------------------------------------------------- shake
// "Trauma" goes up with every hit and drains away. The shake is trauma squared, on smooth noise,
// so small hits barely move the picture and big ones rattle it.
let trauma = 0, st = 0;
export function shake(a) { if (opts.shake && !opts.calm) trauma = Math.min(1, trauma + a); }
const sn = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1; };
export function shakeNow() { const k = trauma * trauma; return { x: 24 * k * sn(st * 19, 1), y: 17 * k * sn(st * 19, 2), r: 0.02 * k * sn(st * 15, 3) }; }

// ---------------------------------------------------------------- particles
const parts = [];
const CONF = ['#e8553a', '#f0c22a', '#5bb04a', '#4a6fd1', '#e86fa8', '#8a5bd1', '#3fb0a8'];
export function burst(kind, x, y, n = 12, o = {}) {
  if (LITE.on) n = Math.ceil(n / 2); // a slow machine throws half as much
  for (let i = 0; i < n; i++) {
    const a = o.up ? -Math.PI / 2 + (Math.random() - 0.5) * (o.spread || 1.6) : Math.random() * Math.PI * 2;
    const sp = (o.speed || 260) * (0.4 + Math.random() * 0.8);
    const p = { kind, x: x + (Math.random() - 0.5) * (o.w || 10), y: y + (Math.random() - 0.5) * (o.h || 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: (o.life || 0.9) * (0.7 + Math.random() * 0.6), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, size: (o.size || 10) * (0.7 + Math.random() * 0.6), g: 900, color: o.color };
    if (kind === 'coin') { p.color = '#f0c22a'; p.g = 1100; }
    if (kind === 'confetti') { p.color = CONF[Math.floor(Math.random() * CONF.length)]; p.g = 320; p.life *= 2.2; }
    if (kind === 'dust') { p.color = o.color || 'rgba(240,225,200,'; p.g = -40; p.vx *= 0.35; p.vy = -Math.abs(p.vy) * 0.2; p.life *= 0.6; }
    if (kind === 'star') { p.color = o.color || '#ffe08a'; p.g = 120; }
    if (kind === 'bad') { p.color = '#d9463b'; p.g = 700; }
    if (kind === 'heart') { p.color = '#e8324a'; p.g = -120; p.vx *= 0.3; }
    if (kind === 'note') { p.color = o.color || '#8a5bd1'; p.g = -90; p.vx *= 0.4; p.vr = 0; p.rot = 0; }
    parts.push(p);
  }
  const most = LITE.on ? 140 : 700; if (parts.length > most) parts.splice(0, parts.length - most);
}
let rainKind = null, rainLeft = 0;
export function rain(kind, seconds) { rainKind = kind; rainLeft = seconds; }
let partAt = null; // the canvas transform the particles are drawn under
function drawPart(p) {
  const k = p.age / p.life, a = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1, s = p.size;
  if (p.kind === 'confetti') { const c = Math.cos(p.rot), q = Math.sin(p.rot), e = s * 0.5 * Math.cos(p.rot * 3), m = partAt; ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.setTransform(m.a * c + m.c * q, m.b * c + m.d * q, m.c * c - m.a * q, m.d * c - m.b * q, m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f); ctx.fillRect(-s * 0.5, -e / 2, s, e); return; } // hundreds of these at once, so no save and restore
  ctx.setTransform(partAt); ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = a;
  if (p.kind === 'dust') { ctx.globalAlpha = 1; ctx.fillStyle = p.color + (0.6 * (1 - k)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(0, 0, s * (0.6 + k * 1.4), 0, 7); ctx.fill(); ctx.restore(); return; }
  ctx.rotate(p.rot);
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  if (p.kind === 'coin') { ctx.scale(Math.abs(Math.cos(p.rot * 2)) * 0.8 + 0.2, 1); ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, 7); ctx.fillStyle = p.color; ctx.fill(); ctx.stroke(); }
  else if (p.kind === 'star') { ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.3 : s * 0.8, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = p.color; ctx.fill(); ctx.stroke(); }
  else if (p.kind === 'bad') { ctx.beginPath(); ctx.moveTo(-s * 0.5, 0); ctx.lineTo(0, -s * 0.2); ctx.lineTo(s * 0.5, 0); ctx.lineTo(0, s * 0.2); ctx.closePath(); ctx.fillStyle = p.color; ctx.fill(); ctx.stroke(); }
  else if (p.kind === 'heart') { ctx.rotate(-p.rot); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(-s * 0.25, 0, s * 0.3, 0, 7); ctx.arc(s * 0.25, 0, s * 0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.52, s * 0.12); ctx.lineTo(0, s * 0.75); ctx.lineTo(s * 0.52, s * 0.12); ctx.fill(); }
  else if (p.kind === 'note') { ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.3, -0.4, 0, 7); ctx.fill(); ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s * 0.36, 0); ctx.lineTo(s * 0.36, -s * 1.2); ctx.lineTo(s * 0.9, -s * 0.9); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- flash, banner, curtain
const flashes = [];
export function flash(color = '#fff', a = 0.55, d = 0.28) { if (!opts.calm) flashes.push({ color, a, d, age: 0 }); }

let ban = null;
// A big ribbon that slams across the screen, holds, and leaves. full = whole screen, otherwise the board area.
export function banner(text, o = {}) {
  ban = { text, sub: o.sub || '', bg: o.bg || '#d9463b', color: o.color || '#fff4d6', hold: o.hold || 1.3, age: 0, char: o.char || null, char2: o.char2 || null, full: !!o.full, y: o.y || 300 };
  play(o.sfx || 'slam'); shake(o.shake == null ? 0.3 : o.shake);
}
export const bannerOn = () => !!ban;
function drawBanner() {
  if (!ban) return;
  const b = ban, wd = b.full ? W : 925, inK = ease.outBack(seg(b.age, 0, 0.32)), outK = ease.inCubic(seg(b.age, 0.32 + b.hold, 0.6 + b.hold));
  if (b.age > 0.6 + b.hold) { ban = null; return; }
  const cx = wd / 2 + (1 - inK) * -wd + outK * wd * 1.1, h = b.sub ? 150 : 124;
  quiet(() => {
    ctx.save(); if (!b.full) { ctx.beginPath(); ctx.rect(0, 0, 925, H); ctx.clip(); } // a board banner stays on the board, off the scoreboard
    ctx.translate(cx, b.y); ctx.rotate(-0.035);
    ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fillRect(-wd, -h / 2 + 12, wd * 2, h);
    ctx.fillStyle = b.bg; ctx.fillRect(-wd, -h / 2, wd * 2, h);
    ctx.fillStyle = INK; ctx.fillRect(-wd, -h / 2 - 6, wd * 2, 7); ctx.fillRect(-wd, h / 2 - 1, wd * 2, 7);
    const tx = b.char ? 60 : 0;
    if (b.char2) drawBlob(-wd * 0.3 + 34, 46, 92, b.char2, { hop: true });
    if (b.char) drawBlob(-wd * 0.3 - (b.char2 ? 42 : 0), 52, b.char2 ? 98 : 110, b.char, { hop: true });
    wobText(b.text, tx, b.sub ? -16 : 4, b.text.length > 14 ? 60 : 78, b.color, 10, 3, wd * (b.char ? 0.62 : 0.86));
    if (b.sub) txtFit(b.sub, tx, 46, wd * 0.7, 26, '#ffe08a', 'center', 5);
    ctx.restore();
  });
}

const cur = { pos: 0, target: 0, closedFor: 0 };
export function curtain(close) { if ((close ? 1 : 0) !== cur.target) { cur.target = close ? 1 : 0; play('curtain'); } }
export const curtainPos = () => cur.pos;
function drawCurtain() {
  if (cur.pos <= 0.001) return;
  const k = ease.outCubic(cur.pos), wHalf = (W / 2 + 30) * k;
  quiet(() => {
    for (const side of [0, 1]) {
      ctx.save(); if (side) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      ctx.fillStyle = '#a81f2c'; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(wHalf, -10);
      for (let y = 0; y <= H + 10; y += 30) ctx.lineTo(wHalf + Math.sin(y * 0.05 + t * 2) * 7 * (1 - k * 0.6), y);
      ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,5,15,.45)'; ctx.lineWidth = 10;
      for (let x = wHalf - 30; x > 0; x -= 74) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x - 16, H / 2, x - 4, H); ctx.stroke(); }
      ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 9; ctx.beginPath();
      for (let y = 0; y <= H + 10; y += 30) { const x = wHalf + Math.sin(y * 0.05 + t * 2) * 7 * (1 - k * 0.6) - 5; y ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    // the valance along the top
    ctx.fillStyle = '#8a1722'; ctx.beginPath(); ctx.moveTo(0, -5);
    const dip = 46 * k;
    for (let i = 0; i <= 8; i++) { const x0 = i * W / 8; ctx.lineTo(x0, dip * 0.5); if (i < 8) ctx.quadraticCurveTo(x0 + W / 16, dip * 1.6, x0 + W / 8, dip * 0.5); }
    ctx.lineTo(W, -5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 5 * k; ctx.stroke();
  });
}

// ---------------------------------------------------------------- dice
let die = null;
export function drawDie(x, y, s, face, rot = 0, gold = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.fillRect(-s / 2 + 5, -s / 2 + 8, s, s);
  wobRect(-s / 2, -s / 2, s, s, 41, s * 0.03); fillStroke(gold ? '#f0c22a' : '#fffaf0', Math.max(3, s * 0.07));
  if (gold) { ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(-s / 2, -s * 0.1); ctx.lineTo(-s * 0.1, -s / 2); ctx.lineTo(s * 0.1, -s / 2); ctx.lineTo(-s / 2, s * 0.1); ctx.closePath(); ctx.fill(); ctx.restore(); }
  const d = s * 0.27, r = s * 0.095;
  const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[face] || [];
  ctx.fillStyle = face === 1 ? '#d9463b' : INK;
  for (const [px, py] of pips) { ctx.beginPath(); ctx.arc(px * d, py * d, face === 1 ? r * 1.5 : r, 0, 7); ctx.fill(); }
  ctx.restore();
}
// Dice drop in, tumble, land with a thud, show the total, then fly off to the corner.
// A person's roll is "wild": the dice bounce around the lot first, and only land once the phone has shown the roll.
export function dice(vals, o = {}) {
  const cx = o.cx == null ? 462 : o.cx, cy = o.cy == null ? 300 : o.cy, wild = !!o.wild && !o.fast;
  die = { vals, age: 0, rate: o.fast ? 1.45 : 1, cx, cy, landed: false, char: o.char, to: o.to || [886, 33], wild, land: wild ? 2.3 : 0.95, hops: -1, gold: !!o.gold, edge: o.edge ? EDGE : 0 };
  if (wild) die.paths = vals.map((_, i) => { const pts = [[cx + (Math.random() - 0.5) * 700, -90]]; for (let k = 0; k < 5; k++) pts.push([170 + Math.random() * 590, 170 + Math.random() * 270]); pts.push([cx + (i - (vals.length - 1) / 2) * 150, cy]); return pts; });
  play('rattle');
}
// The edge roll (fun.js): the die lands on its corner and stays up. A blob from the front row pokes it over.
const EDGE = 3.7;
function drawDice(dt) {
  if (!die) return;
  const d = die, n = d.vals.length, LAND = d.land, GO = LAND + d.edge + 1.45, END = GO + 0.35;
  const prev = d.age; d.age += dt * d.rate;
  if (d.age > END) { die = null; return; }
  if (!d.wild) { const b1 = LAND / 2.75, b2 = LAND * 2 / 2.75; if (prev < b1 && d.age >= b1) play('rattle'); if (prev < b2 && d.age >= b2) play('rattle'); } // on the die's first two bounces (outBounce)
  if (!d.landed && d.age >= LAND) { d.landed = true; play('thunk'); play('dice'); shake(0.38); burst('dust', d.cx, d.cy + 50, 12, { w: 120 }); burst('star', d.cx, d.cy, 8, { speed: 420 }); }
  quiet(() => {
    const fly = ease.inCubic(seg(d.age, GO, END));
    d.vals.forEach((v, i) => {
      const off = (i - (n - 1) / 2) * 150;
      let x = d.cx + off, y, s = 120, rot = 0, face = v;
      if (d.age < LAND && d.wild) {
        // hop from point to point, each hop a little slower than the one before
        const pts = d.paths[i], segs = pts.length - 1, u = Math.pow(d.age / LAND, 0.8) * segs, k = Math.min(segs - 1, Math.floor(u)), f = u - k;
        if (i === 0 && k !== d.hops) { d.hops = k; if (k) { play('rattle'); burst('dust', pts[k][0], pts[k][1] + 40, 5, { w: 60 }); } }
        x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f; y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f - Math.sin(f * Math.PI) * (k ? 80 : 0);
        rot = (1 - d.age / LAND) * (16 + i * 5) * (i ? -1 : 1); face = 1 + Math.floor(hash(Math.floor(d.age * 14), i) * 6);
      } else if (d.age < LAND) { const k = d.age / LAND; y = -90 + (d.cy + 90) * ease.outBounce(k); rot = (1 - k) * (9 + i * 3) * (i ? -1 : 1); face = 1 + Math.floor(hash(Math.floor(d.age * 16), i) * 6); x += (1 - k) * (i ? 90 : -90); }
      else if (d.edge && d.age < LAND + d.edge) {
        const e = d.age - LAND, fall = ease.inCubic(seg(e, 3.05, 3.45));
        rot = Math.PI / 4 * (1 - fall) + Math.sin(e * 9) * 0.05 * Math.exp(-e * 1.5) * (1 - fall); y = d.cy - 120 * 0.2 * (1 - fall);
        if (e >= 3.45 && !d.fell) { d.fell = true; play('thunk'); shake(0.25); burst('dust', d.cx, d.cy + 50, 8, { w: 100 }); }
        const poke = seg(e, 2.2, 2.8) - seg(e, 3.2, 3.7);
        if (poke > 0) { const px = x + 130, py = d.cy + 220 - 160 * ease.outCubic(poke); drawBlob(px, py, 90, 'grub', { hop: false }); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(px - 52, py - 70 + Math.sin(e * 20) * 4 * (e > 2.8 && e < 3.1 ? 1 : 0), 12, 9, -0.4, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      else { y = d.cy; s = 120 * (1 + 0.28 * Math.exp(-(d.age - LAND - d.edge) * 9) * Math.cos((d.age - LAND - d.edge) * 24)); }
      x += (d.to[0] - x) * fly; y += (d.to[1] - y) * fly; s *= 1 - fly * 0.8;
      drawDie(x, y, s, face, rot, d.gold);
    });
    if (d.landed && n > 1 && d.age < GO) { const k = ease.outBack(seg(d.age, LAND + 0.25, LAND + 0.5)); if (k > 0) wobText('= ' + d.vals.reduce((a, b) => a + b, 0), d.cx, d.cy + 118, 64 * k, '#ffe08a', 9); }
  });
}
export const diceBusy = () => !!die;
// The host stopped the show (skip, redo, undo): whatever was mid-air on the TV goes away with it.
export function clear() { die = null; ban = null; }
export function noDie() { die = null; } // an overlay is up: the dice have been read
// A minigame set has taken over the screen. Anything that belongs to the board (a board-width banner,
// dice in the air) goes away with the board, so it is never drawn across a set on a slow TV.
export function boardGone() { die = null; if (ban && !ban.full) ban = null; }
// The results table is up: the FINISH banner must not sit across it.
export function dropBanner() { ban = null; }

// ---------------------------------------------------------------- little springs and counters
const bumps = {};
export function bump(key) { bumps[key] = 0; }
export function bumpScale(key, amt = 0.35) { const a = bumps[key]; return a == null ? 1 : 1 + amt * Math.exp(-a * 8) * Math.cos(a * 20); }
const shownN = {};
let countTick = 0;
// A number that counts toward its target instead of jumping, ticking as it goes.
export function counted(key, target) {
  if (shownN[key] == null) shownN[key] = target;
  return Math.round(shownN[key]);
}
const targets = {};
export function setTarget(key, target) { if (targets[key] !== target) { if (targets[key] != null) bump(key); targets[key] = target; } if (shownN[key] == null) shownN[key] = target; }

// ---------------------------------------------------------------- frame hooks
export function update(dt) {
  st += dt; trauma = Math.max(0, trauma - dt * 1.25);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.age += dt; if (p.age >= p.life) { parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.kind === 'confetti') p.vx *= 0.985; }
  if (rainLeft > 0) { rainLeft -= dt; for (let i = 0; i < 3; i++) burst(rainKind, Math.random() * W, -10, 1, { up: false, speed: 120, life: 1.6, size: 13 }); }
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].age += dt; if (flashes[i].age >= flashes[i].d) flashes.splice(i, 1); }
  if (ban) ban.age += dt;
  cur.pos += Math.sign(cur.target - cur.pos) * Math.min(Math.abs(cur.target - cur.pos), dt * 2.3);
  cur.closedFor = cur.pos > 0.98 ? cur.closedFor + dt : 0;
  if (cur.pos > 0.98) { parts.length = 0; rainLeft = 0; } // a closed curtain is a clean slate
  if (cur.closedFor > 5) cur.target = 0; // never leave the audience staring at a curtain
  for (const k in bumps) { bumps[k] += dt; if (bumps[k] > 1.2) delete bumps[k]; }
  countTick -= dt;
  for (const k in targets) {
    const cur2 = shownN[k], tg = targets[k];
    if (cur2 === tg) continue;
    const stepv = Math.max(8, Math.abs(tg - cur2) * 5) * dt;
    const nv = Math.abs(tg - cur2) <= stepv ? tg : cur2 + Math.sign(tg - cur2) * stepv;
    if (Math.round(nv) !== Math.round(cur2) && countTick <= 0) { play('count'); countTick = 0.045; }
    shownN[k] = nv;
  }
}
export function drawParticles() { if (parts.length) quiet(() => { ctx.save(); partAt = ctx.getTransform(); for (const p of parts) drawPart(p); ctx.restore(); }); }
export function drawOver(dt) {
  drawBanner(); drawDice(dt);
  for (const f of flashes) { ctx.globalAlpha = f.a * (1 - f.age / f.d); ctx.fillStyle = f.color; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.globalAlpha = 1; }
  drawCurtain();
}
void wobPath; void txt; void font;
