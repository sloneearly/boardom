// BOARDOM TV screen. Runs the game (game.js) and draws it on one 1280x720 canvas
// in a wobbly hand-drawn style. Everything scales to the window.
import * as Game from './game.js?v=11271511';
import { gnow, SPEED } from './game.js?v=11271511';
import { HOST_NAME } from './content.js?v=11271511';

const W = 1280, H = 720;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const INK = '#2a160c', CREAM = '#fbe8c8', PAPER = '#fffaf0';
const SPACE_COL = { S: '#f2f2f2', B: '#4a6fd1', R: '#d9463b', Q: '#f0b429', Z: '#8a5bd1' };
const SPACE_ICON = { S: 'GO', B: '+', R: '-', Q: '?', Z: 'Z' };
const JOIN_URL = (location.host + location.pathname.replace(/\/tv\/?(index\.html)?$/, '')).replace(/\/$/, '');

let S = null;             // game state, re-read every frame
let t = 0, last = performance.now();
const disp = {};          // smoothed board position per player
const moving = {};
const pops = [];          // floating +coins text
const heckles = [];       // speech bubbles from phones
let typed = 0, lastSayId = -1;
let diceShow = 1, diceTimer = 0;
let showPin = false;

const zimImg = new Image(); zimImg.src = '../assets/zimblort_sheet.png';

// ---------------------------------------------------------------- sizing + keys
let scale = 1, offX = 0, offY = 0;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  scale = Math.min(cv.width / W, cv.height / H);
  offX = (cv.width - W * scale) / 2; offY = (cv.height - H * scale) / 2;
}
addEventListener('resize', resize); resize();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'f') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
  if (k === 'p') { showPin = !showPin; return; }
  if (k === ' ') { e.preventDefault(); Game.key('space'); return; }
  if (['enter', 'b', 'x', 'n', 'r'].includes(k)) Game.key(k);
});

// ---------------------------------------------------------------- sound (all synthesized placeholders)
let AC = null;
addEventListener('pointerdown', () => {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); play('join'); }
});
function tone(f, d, type = 'square', v = 0.08, slide = 0, delay = 0) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  const t0 = AC.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
function noise(d, v = 0.1, delay = 0) {
  if (!AC) return;
  const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = v;
  s.buffer = b; s.connect(g).connect(AC.destination); s.start(AC.currentTime + delay);
}
const SFX = {
  join: () => { tone(520, .08); tone(780, .12, 'square', .08, 0, .08); },
  pick: () => tone(660, .1, 'triangle', .12),
  turn: () => { tone(440, .1, 'triangle', .1); tone(660, .15, 'triangle', .1, 0, .1); },
  dice: () => { tone(300, .06); tone(500, .06, 'square', .08, 0, .06); tone(900, .15, 'square', .08, 0, .12); },
  step: () => tone(200 + Math.random() * 60, .05, 'triangle', .1),
  coin: () => { tone(988, .07, 'square', .06); tone(1319, .2, 'square', .06, 0, .07); },
  bad: () => tone(300, .35, 'sawtooth', .07, -200),
  sad: () => { tone(400, .2, 'triangle', .1, -50); tone(300, .35, 'triangle', .1, -80, .2); },
  soup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'square', .07, 0, i * .1)),
  whoosh: () => noise(.35, .12),
  event: () => [400, 500, 400, 600].forEach((f, i) => tone(f, .08, 'triangle', .1, 0, i * .08)),
  drum: () => { for (let i = 0; i < 10; i++) noise(.05, .08, i * .07); tone(150, .3, 'sine', .2, -80, .7); },
  frenzy: () => [300, 400, 300, 400, 600].forEach((f, i) => tone(f, .12, 'sawtooth', .06, 0, i * .12)),
  mgstart: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => tone(f, .1, 'square', .06, 0, i * .09)),
  tick: () => tone(880, .08, 'square', .07),
  go: () => tone(1320, .3, 'square', .08),
  draw: () => { noise(.2, .25); tone(1500, .25, 'square', .1); },
  bomb: () => { noise(.6, .3); tone(120, .5, 'sawtooth', .12, -80); },
  heckle: () => tone(700 + Math.random() * 300, .06, 'triangle', .06),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .2, 'square', .06, 0, i * .13)),
};
function play(n) { if (SFX[n]) SFX[n](); }

function onEvent(m) {
  if (m.kind === 'sfx') play(m.name);
  if (m.kind === 'pop') pops.push({ pid: m.pid, text: m.text, color: m.color, age: 0 });
  if (m.kind === 'heckle') { for (let i = heckles.length - 1; i >= 0; i--) if (heckles[i].pid === m.pid) heckles.splice(i, 1); heckles.push({ pid: m.pid, text: m.text, age: 0 }); play('heckle'); }
}

// ---------------------------------------------------------------- layout checker
// When window.__collect is on, every piece of text and every character records its box,
// so a test can prove nothing overlaps (see test/shots.py).
const BOXES = []; let boxSkip = 0;
function box(kind, x0, y0, x1, y1, label) {
  if (!window.__collect || boxSkip) return;
  const m = ctx.getTransform();
  const xs = [], ys = [];
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { xs.push((m.a * x + m.c * y + m.e - offX) / scale); ys.push((m.b * x + m.d * y + m.f - offY) / scale); }
  BOXES.push({ kind, label: String(label).slice(0, 40), x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
}

// ---------------------------------------------------------------- drawing helpers
function hash(a, b = 0, c = 0) { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }
const boil = () => Math.floor(t * 7); // hand-drawn "boiling line" frame

function wobPath(cx, cy, rx, ry, seed, amt = 0.05, pts = 20, shapeFn) {
  const f = boil();
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i % pts) / pts * Math.PI * 2;
    let r = 1 + (hash(seed, i % pts, f) - 0.5) * 2 * amt;
    if (shapeFn) r *= shapeFn(a);
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function wobRect(x, y, w, h, seed, amt = 3) {
  const f = boil(); const j = (i) => (hash(seed, i, f) - 0.5) * 2 * amt;
  ctx.beginPath();
  ctx.moveTo(x + j(1), y + j(2)); ctx.lineTo(x + w + j(3), y + j(4));
  ctx.lineTo(x + w + j(5), y + h + j(6)); ctx.lineTo(x + j(7), y + h + j(8)); ctx.closePath();
}
function fillStroke(fill, lw = 3, stroke = INK) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); } }
function panel(x, y, w, h, fill = CREAM, seed = 1) {
  ctx.save(); ctx.translate(6, 6); wobRect(x, y, w, h, seed + 50, 3); ctx.fillStyle = 'rgba(20,8,30,.4)'; ctx.fill(); ctx.restore();
  wobRect(x, y, w, h, seed, 3); fillStroke(fill, 4);
}
const font = (size) => { ctx.font = `${size}px VCR, monospace`; };
function txt(s, x, y, size = 24, color = INK, align = 'left', outline = 0, oc = INK) {
  s = String(s);
  font(size); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (outline) { ctx.lineWidth = outline; ctx.strokeStyle = oc; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  if (window.__collect && !boxSkip && s.trim()) {
    const w = ctx.measureText(s).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    box('text', x0, y - size * 0.36, x0 + w, y + size * 0.36, s);
  }
}
// Shrinks the text until it fits in maxW.
function txtFit(s, x, y, maxW, size, color, align, outline) {
  font(size);
  const w = ctx.measureText(String(s)).width;
  if (w > maxW) size = Math.max(8, Math.floor(size * maxW / w));
  txt(s, x, y, size, color, align, outline);
}
function wrap(s, maxW, size) {
  font(size);
  const words = String(s).split(' '), lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  if (line) lines.push(line);
  return lines;
}
function txtWrap(s, x, y, maxW, size, color = INK, align = 'left', lh = 1.25) {
  const lines = wrap(s, maxW, size);
  lines.forEach((l, i) => txt(l, x, y + i * size * lh, size, color, align));
  return lines.length;
}
// Wraps and also shrinks so the text never needs more than maxLines.
function txtBlock(s, x, y, maxW, size, maxLines, color = INK, align = 'left', lh = 1.25) {
  while (size > 10 && wrap(s, maxW, size).length > maxLines) size -= 1;
  txtWrap(s, x, y, maxW, size, color, align, lh);
  return size;
}
// Wrapped text centered on yMid. Shrinks until it fits in maxLines.
function txtMid(s, x, yMid, maxW, size, maxLines, color = INK, align = 'left') {
  while (size > 9 && wrap(s, maxW, size).length > maxLines) size -= 1;
  const lines = wrap(s, maxW, size).slice(0, maxLines), lh = size * 1.22;
  lines.forEach((l, i) => txt(l, x, yMid + (i - (lines.length - 1) / 2) * lh, size, color, align));
}
function wobText(s, x, y, size, color, outline = 8, seed = 0, maxW = 0) {
  // bouncy title text, letter by letter
  font(size);
  let total = ctx.measureText(s).width;
  if (maxW && total > maxW) { size = Math.floor(size * maxW / total); font(size); total = ctx.measureText(s).width; }
  let cx = x - total / 2;
  box('text', cx, y - size * 0.42, cx + total, y + size * 0.42, s);
  boxSkip++;
  for (let i = 0; i < s.length; i++) {
    font(size);
    const ch = s[i], cw = ctx.measureText(ch).width;
    const dy = Math.sin(t * 3 + i * 0.6 + seed) * size * 0.06, rot = (hash(i, seed, boil()) - 0.5) * 0.08;
    ctx.save(); ctx.translate(cx + cw / 2, y + dy); ctx.rotate(rot);
    txt(ch, 0, 0, size, color, 'center', outline);
    ctx.restore(); cx += cw;
  }
  boxSkip--;
}
const charById = (id) => (S && S.characters.find((c) => c.id === id)) || { color: '#999', shape: 'round', eyes: 1, hat: 'none' };
const playerById = (id) => S && S.players.find((p) => p.id === id);

// The player characters: wobbly blobs with eyes, a tongue and a hat.
// o.walk plays the 2-frame walk: the blob rocks back and forth.
function drawBlob(x, y, s, cid, o = {}) {
  const c = charById(cid);
  const seed = cid ? cid.charCodeAt(0) + cid.length * 7 : 1;
  let hop = o.hop ? Math.abs(Math.sin(t * 7 + seed)) * s * 0.3 : 0;
  const sq = 1 + Math.sin(t * 4 + seed) * 0.04;
  let rx = s * 0.5, ry = s * 0.5, fn = null;
  if (c.shape === 'tall') { rx *= 0.78; ry *= 1.2; }
  if (c.shape === 'wide') { rx *= 1.3; ry *= 0.85; }
  if (c.shape === 'square') fn = (a) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25) * 0.92;
  if (c.shape === 'pear') fn = (a) => 1 + Math.sin(a) * 0.18;
  if (c.shape === 'bean') fn = (a) => 1 + Math.cos(a * 2) * 0.12 - Math.sin(a) * 0.06;
  ry *= sq; rx /= sq;
  box('gfx', x - rx, y - 2 * ry - s * 0.3, x + rx, y, 'blob ' + cid);
  boxSkip++;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  // shadow
  ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 2, rx * 0.9, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  const frame = o.walk ? Math.floor(t * 7) % 2 : -1;
  if (o.walk) { hop = frame ? s * 0.1 : 0; ctx.translate(x, y); ctx.rotate(frame ? 0.17 : -0.17); ctx.translate(-x, -y); }
  const cy = y - ry - hop;
  // feet
  ctx.fillStyle = INK;
  [-0.4, 0.4].forEach((fx, i) => { const lift = frame === i ? s * 0.1 : 0; ctx.beginPath(); ctx.ellipse(x + fx * rx, y - hop - 1 - lift, s * 0.13, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); });
  wobPath(x, cy, rx, ry, seed, 0.04, 22, fn); fillStroke(c.color, Math.max(2, s * 0.07));
  // belly shine
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(x - rx * 0.35, cy - ry * 0.35, rx * 0.22, ry * 0.15, -0.5, 0, Math.PI * 2); ctx.fill();
  // eyes
  const blink = hash(seed, Math.floor(t * 1.3)) > 0.93 && (t * 1.3) % 1 < 0.15;
  const eyes = c.eyes === 2 ? [-0.32, 0.32] : [0];
  const er = s * (c.eyes === 2 ? 0.15 : 0.22);
  for (const ex of eyes) {
    const exx = x + ex * rx, eyy = cy - ry * 0.18;
    if (blink) { ctx.strokeStyle = INK; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(exx - er, eyy); ctx.lineTo(exx + er, eyy); ctx.stroke(); continue; }
    ctx.beginPath(); ctx.arc(exx, eyy, er, 0, Math.PI * 2); fillStroke('#fff', Math.max(1.5, s * 0.04));
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(exx + er * 0.1, eyy + er * 0.1, er * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // mouth + tongue
  const my = cy + ry * 0.32;
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.beginPath(); ctx.arc(x, my - s * 0.04, s * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (o.mood !== 'sad') { ctx.fillStyle = '#e8324a'; ctx.beginPath(); ctx.ellipse(x + s * 0.02, my + s * 0.08, s * 0.06, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); }
  drawHat(c.hat, x, cy - ry, s, seed);
  ctx.restore();
  boxSkip--;
}
function drawHat(h, x, y, s, seed) {
  ctx.lineWidth = Math.max(2, s * 0.05); ctx.strokeStyle = INK;
  if (h === 'top') { wobRect(x - s * 0.22, y - s * 0.42, s * 0.44, s * 0.36, seed, 1); fillStroke('#2a2a33', ctx.lineWidth); wobRect(x - s * 0.34, y - s * 0.08, s * 0.68, s * 0.08, seed + 1, 1); fillStroke('#2a2a33', ctx.lineWidth); }
  if (h === 'cone') { ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 0.04); ctx.lineTo(x + s * 0.05, y - s * 0.5); ctx.lineTo(x + s * 0.24, y + s * 0.04); ctx.closePath(); fillStroke('#f0b429'); ctx.beginPath(); ctx.arc(x + s * 0.05, y - s * 0.52, s * 0.07, 0, 7); fillStroke('#e86fa8'); }
  if (h === 'bow') { for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * s * 0.28, y - s * 0.16); ctx.lineTo(x + d * s * 0.28, y + s * 0.12); ctx.closePath(); fillStroke('#fff3a0'); } ctx.beginPath(); ctx.arc(x, y, s * 0.07, 0, 7); fillStroke('#fff3a0'); }
  if (h === 'leaf') { ctx.beginPath(); ctx.moveTo(x, y + s * 0.03); ctx.lineTo(x, y - s * 0.15); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + s * 0.12, y - s * 0.2, s * 0.15, s * 0.07, -0.5, 0, 7); fillStroke('#8fd14a'); }
  if (h === 'antenna') { ctx.beginPath(); ctx.moveTo(x, y + s * 0.03); ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.2, x - s * 0.02, y - s * 0.35); ctx.stroke(); ctx.beginPath(); ctx.arc(x - s * 0.02, y - s * 0.38, s * 0.08, 0, 7); fillStroke(Math.sin(t * 6) > 0 ? '#ffe08a' : '#ff8a4a'); }
  if (h === 'crown') { ctx.beginPath(); ctx.moveTo(x - s * 0.25, y + s * 0.04); ctx.lineTo(x - s * 0.25, y - s * 0.22); ctx.lineTo(x - s * 0.12, y - s * 0.08); ctx.lineTo(x, y - s * 0.28); ctx.lineTo(x + s * 0.12, y - s * 0.08); ctx.lineTo(x + s * 0.25, y - s * 0.22); ctx.lineTo(x + s * 0.25, y + s * 0.04); ctx.closePath(); fillStroke('#f0c22a'); }
  if (h === 'propeller') { wobRect(x - s * 0.2, y - s * 0.12, s * 0.4, s * 0.14, seed, 1); fillStroke('#e8553a', ctx.lineWidth); const a = t * 15; ctx.beginPath(); ctx.ellipse(x, y - s * 0.17, Math.abs(Math.cos(a)) * s * 0.3 + 2, s * 0.04, 0, 0, 7); fillStroke('#f0b429', ctx.lineWidth); }
}

// Hosto Mosto, the host. Floats in the air. Comically large top hat, curly mustache,
// bow tie, floating hands, microphone. (x, y) is the middle of his body.
function drawHosto(x, y, s, talking) {
  const bob = Math.sin(t * 2.2) * s * 0.06;
  box('gfx', x - s * 0.9, y - s * 1.72 - s * 0.06, x + s * 0.9, y + s * 0.82, 'hosto');
  boxSkip++;
  const lw = Math.max(2, s * 0.055);
  // shadow on the floor, far below
  ctx.fillStyle = 'rgba(20,8,30,.28)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.92, s * (0.42 - bob / s * 0.6), s * 0.07, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y + bob);
  // feet
  for (const d of [-1, 1]) { ctx.save(); ctx.translate(d * s * 0.27, s * 0.62); ctx.rotate(d * -0.35 + Math.sin(t * 2.2 + d) * 0.08); wobPath(0, 0, s * 0.2, s * 0.13, 40 + d, 0.05, 12); fillStroke('#3b2a5a', lw); ctx.restore(); }
  // body: suit
  wobPath(0, s * 0.27, s * 0.27, s * 0.31, 41, 0.04, 16); fillStroke('#6a3fb0', lw);
  ctx.beginPath(); ctx.moveTo(-s * 0.11, s * 0.02); ctx.lineTo(0, s * 0.3); ctx.lineTo(s * 0.11, s * 0.02); ctx.closePath(); fillStroke(PAPER, lw * 0.6);
  // head
  wobPath(0, -s * 0.38, s * 0.37, s * 0.35, 42, 0.03, 20); fillStroke('#ffe9c4', lw);
  // bow tie
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.02); ctx.lineTo(d * s * 0.2, -s * 0.12); ctx.lineTo(d * s * 0.2, s * 0.09); ctx.closePath(); fillStroke('#e8324a', lw * 0.8); }
  ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.05, 0, 7); fillStroke('#e8324a', lw * 0.8);
  // eyes
  const blink = hash(7, Math.floor(t * 1.1)) > 0.9 && (t * 1.1) % 1 < 0.14;
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8;
  for (const d of [-1, 1]) {
    if (blink) { ctx.beginPath(); ctx.moveTo(d * s * 0.13 - s * 0.04, -s * 0.46); ctx.lineTo(d * s * 0.13 + s * 0.04, -s * 0.46); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(d * s * 0.13, -s * 0.46, s * 0.038, 0, 7); ctx.fill(); }
  }
  // mouth
  const open = talking ? (0.5 + 0.5 * Math.sin(t * 16)) : 0;
  if (open > 0.15) { ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.06, s * 0.03 + s * 0.05 * open, 0, 0, 7); fillStroke('#7a1f2e', lw * 0.6); }
  else { ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.07, 0.2 * Math.PI, 0.8 * Math.PI); ctx.lineWidth = lw * 0.7; ctx.stroke(); }
  // curly mustache
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.strokeStyle = INK;
  const tw = Math.sin(t * 3) * s * 0.012;
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.31);
    ctx.bezierCurveTo(d * s * 0.16, -s * 0.24, d * s * 0.36, -s * 0.2, d * s * 0.5, -s * 0.33 + tw);
    ctx.bezierCurveTo(d * s * 0.56, -s * 0.42 + tw, d * s * 0.43, -s * 0.45 + tw, d * s * 0.44, -s * 0.37 + tw);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // comically large top hat, tilted
  ctx.save(); ctx.translate(s * 0.04, -s * 0.67); ctx.rotate(0.2 + Math.sin(t * 2.2) * 0.02);
  ctx.beginPath(); ctx.moveTo(-s * 0.26, 0); ctx.lineTo(-s * 0.36, -s * 1.0); ctx.lineTo(s * 0.36, -s * 1.02); ctx.lineTo(s * 0.26, 0); ctx.closePath(); fillStroke('#2b2140', lw);
  ctx.beginPath(); ctx.moveTo(-s * 0.268, -s * 0.07); ctx.lineTo(-s * 0.285, -s * 0.21); ctx.lineTo(s * 0.285, -s * 0.21); ctx.lineTo(s * 0.268, -s * 0.07); ctx.closePath(); fillStroke('#f0c22a', lw * 0.6);
  wobRect(-s * 0.46, -s * 0.06, s * 0.92, s * 0.11, 43, s * 0.012); fillStroke('#2b2140', lw);
  ctx.restore();
  // floating hands. The left one holds the mic.
  const h1 = Math.sin(t * 3) * s * 0.05, h2 = Math.sin(t * 3 + 2) * s * (talking ? 0.12 : 0.06);
  ctx.save(); ctx.translate(-s * 0.7, s * 0.02 + h1); ctx.rotate(-0.25);
  wobRect(-s * 0.045, -s * 0.3, s * 0.09, s * 0.4, 44, 1); fillStroke('#55506a', lw * 0.7);
  ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.12, 0, 7); fillStroke('#c9c9d6', lw * 0.8);
  ctx.save(); ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.11, 0, 7); ctx.clip(); ctx.lineWidth = Math.max(1, lw * 0.35); ctx.strokeStyle = INK;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.05, -s * 0.5); ctx.lineTo(i * s * 0.05, -s * 0.22); ctx.moveTo(-s * 0.14, -s * 0.36 + i * s * 0.05); ctx.lineTo(s * 0.14, -s * 0.36 + i * s * 0.05); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, 7); fillStroke(PAPER, lw);
  ctx.restore();
  ctx.beginPath(); ctx.arc(s * 0.72, s * 0.1 + h2, s * 0.13, 0, 7); fillStroke(PAPER, lw);
  ctx.restore();
  boxSkip--;
}

function drawSoup(x, y, s, glow = true) {
  const bob = Math.sin(t * 3) * s * 0.08;
  y += bob;
  if (glow) { const g = ctx.createRadialGradient(x, y, 2, x, y, s * 1.3); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 1.3, 0, 7); ctx.fill(); }
  boxSkip++;
  wobRect(x - s * 0.4, y - s * 0.55, s * 0.8, s * 1.1, 77, 1.5); fillStroke('#f0c22a', 3);
  wobRect(x - s * 0.4, y - s * 0.15, s * 0.8, s * 0.4, 78, 1); fillStroke('#fff4d6', 2);
  txt('SOUP', x, y + s * 0.05, s * 0.28, '#d9463b', 'center');
  ctx.beginPath(); ctx.ellipse(x, y - s * 0.55, s * 0.4, s * 0.1, 0, 0, 7); fillStroke('#ffe07a', 3);
  boxSkip--;
}
// Zimblort is a side character now: he hangs out in the middle of the board selling deals.
function drawZimblort(x, y, size) {
  if (!zimImg.complete || !zimImg.naturalWidth) return;
  const fr = Math.floor(t * 3) % 4;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(zimImg, fr * 24, 0, 24, 24, x - size / 2, y - size + Math.sin(t * 2.5) * 3, size, size);
  ctx.imageSmoothingEnabled = true;
}

// ---------------------------------------------------------------- background: a game show studio
function drawBG() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1b52'); g.addColorStop(1, '#5b2d86');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // slow sunburst
  ctx.save(); ctx.translate(W * 0.36, H * 0.44); ctx.rotate(t * 0.03);
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -150); ctx.lineTo(1400, 150); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // stage floor
  ctx.fillStyle = '#3a2166'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,8,30,.45)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = 0; x <= W; x += 40) { const y = 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  // marquee bulbs along the top
  for (let i = 0; i < 33; i++) {
    const on = (i + Math.floor(t * 2)) % 3 === 0;
    ctx.beginPath(); ctx.arc(20 + i * 38.75, 5, 4, 0, 7); ctx.fillStyle = on ? '#ffe08a' : '#8a6a3a'; ctx.fill();
  }
}

// ---------------------------------------------------------------- board
const BCX = 455, BCY = 325;
function spacePos(i, n) {
  const a = Math.PI / 2 + (i / n) * Math.PI * 2;
  return [BCX + 385 * Math.cos(a) + 22 * Math.sin(3 * a), BCY + 180 * Math.sin(a) + 14 * Math.cos(2 * a)];
}
function posAt(f, n) { // fractional position along the loop
  const i = Math.floor(f) % n, j = (i + 1) % n, k = f - Math.floor(f);
  const [x1, y1] = spacePos(i, n), [x2, y2] = spacePos(j, n);
  return [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k - Math.sin(k * Math.PI) * 18];
}
function tokenPos(p) {
  const n = S.board.length;
  const f = disp[p.id] ?? p.pos;
  let [x, y] = posAt(f, n);
  // spread out players sharing a space
  const same = S.players.filter((q) => Math.round(disp[q.id] ?? q.pos) % n === Math.round(f) % n);
  if (same.length > 1) { const k = same.indexOf(p); const a = (k / same.length) * Math.PI * 2; x += Math.cos(a) * 26; y += Math.sin(a) * 14; }
  return [x, y];
}
function updateTokens(dt) {
  const n = S.board.length;
  for (const p of S.players) {
    let d = disp[p.id]; if (d === undefined) d = p.pos;
    const diff = ((p.pos - d) % n + n) % n;
    moving[p.id] = false;
    if (diff > 5 && diff < n - 0.01) d = p.pos; // teleport
    else if (diff > 0.001) { d += Math.min(diff, dt * 6); moving[p.id] = true; }
    disp[p.id] = d % n;
  }
}
function drawBoard() {
  const n = S.board.length;
  boxSkip++;
  ctx.setLineDash([10, 10]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(251,232,200,.5)';
  ctx.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = spacePos(i % n, n); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < n; i++) {
    const [x, y] = spacePos(i, n), ty = S.board[i];
    const big = ty === 'S' ? 1.25 : 1;
    ctx.fillStyle = 'rgba(20,8,30,.4)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, 25 * big, 19 * big, 0, 0, 7); ctx.fill();
    wobPath(x, y, 25 * big, 19 * big, i + 3, 0.06); fillStroke(SPACE_COL[ty], 3);
    txt(SPACE_ICON[ty], x, y + 1, ty === 'S' ? 18 : 22, ty === 'S' ? INK : '#fff', 'center', ty === 'S' ? 0 : 4);
  }
  // Zimblort, the shady dealer in the middle
  drawZimblort(BCX, BCY - 18, 64);
  txt("ZIMBLORT'S DEALS", BCX, BCY - 2, 13, CREAM, 'center', 3);
  txt('land on a Z', BCX, BCY + 14, 11, '#cdb8ee', 'center', 3);
  if (S.soupIdx != null) { const [x, y] = spacePos(S.soupIdx, n); drawSoup(x, y - 48, 38); }
  // tokens, back to front
  const order = S.players.slice().sort((a, b) => tokenPos(a)[1] - tokenPos(b)[1]);
  const curP = S.players[S.cur];
  for (const p of order) {
    const [x, y] = tokenPos(p); const isCur = curP && curP.id === p.id;
    if (isCur) { ctx.fillStyle = 'rgba(255,240,150,.6)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 34, 14, 0, 0, 7); ctx.fill(); }
    drawBlob(x, y + 6, isCur ? 50 : 40, p.char, { hop: isCur && S.diceSpin, walk: moving[p.id], alpha: p.connected ? 1 : 0.45 });
  }
  // dice above the current player
  if (curP && (S.diceSpin || S.dice != null)) {
    const [x, y] = tokenPos(curP);
    if (S.diceSpin) { diceTimer -= 1; if (diceTimer <= 0) { diceShow = 1 + Math.floor(Math.random() * 10); diceTimer = 5; } }
    const v = S.diceSpin ? diceShow : S.dice;
    ctx.save(); ctx.translate(x, y - 110 + Math.sin(t * 6) * 4); ctx.rotate(S.diceSpin ? Math.sin(t * 20) * 0.15 : 0);
    wobRect(-30, -30, 60, 60, 9, 2.5); fillStroke('#fff', 4);
    txt(String(v), 0, 2, 38, S.diceSpin ? INK : '#d9463b', 'center');
    ctx.restore();
  }
  boxSkip--;
}

function drawTopBar() {
  panel(20, 12, 200, 40, CREAM, 4);
  txt(`TURN ${Math.max(1, Math.min(S.turn, S.maxTurns))} / ${S.maxTurns}`, 120, 33, 22, INK, 'center');
  if (S.frenzy) { panel(236, 12, 300, 40, '#d9463b', 5); txt('LAST 3 TURNS: DOUBLE SPACES', 386, 33, 16, '#fff', 'center'); }
}
const SB = { x: 935, w: 330 };
function sbRow(i) { const n = S.players.length, h = Math.min(72, 600 / n - 6); return { y: 14 + i * (h + 6), h }; }
function drawSidebar() {
  const ps = S.players; if (!ps.length) return;
  const { x, w } = SB;
  const curP = S.players[S.cur];
  ps.forEach((p, i) => {
    const { y, h } = sbRow(i);
    const isCur = curP && curP.id === p.id;
    panel(x, y, w, h, isCur ? '#fff3a8' : p.asking ? '#dff0ff' : CREAM, 30 + i);
    drawBlob(x + 36, y + h - 8, h * 0.6, p.char, { hop: isCur });
    txtFit(p.name, x + 72, y + h * 0.32, 195, 22, p.connected ? INK : '#9a7a60');
    if (!p.connected) txt('(phone asleep?)', x + 72, y + h * 0.7, 14, '#b04a2a');
    else {
      drawSoup(x + 84, y + h * 0.7, 18, false); txt('x' + p.soups, x + 98, y + h * 0.7, 20, INK);
      ctx.beginPath(); ctx.arc(x + 160, y + h * 0.7, 9, 0, 7); fillStroke('#f0c22a', 2);
      txt(String(p.coins), x + 176, y + h * 0.7, 20, INK);
      if (p.bot) txt('BOT', x + 232, y + h * 0.7, 13, '#8a5bd1');
    }
    txt('#' + p.place, x + w - 14, y + h * 0.66, 24, p.place === 1 ? '#d9463b' : '#8e4a24', 'right');
  });
  // how to get back in, always visible
  txt('ROOM ' + S.code, x + w / 2, 648, 26, CREAM, 'center', 5);
  txtFit(JOIN_URL, x + w / 2, 678, w, 16, '#cdb8ee', 'center', 3);
  if (S.net !== 'open') txt('signal lost. retrying...', x + w / 2, 702, 13, '#ff9a8a', 'center', 3);
}
function drawHostBubble() {
  if (!S.say) return;
  if (S.sayId !== lastSayId) { lastSayId = S.sayId; typed = 0; }
  typed += 1;
  const shown = S.say.slice(0, Math.floor(typed * 0.9));
  drawHosto(72, 668, 50, shown.length < S.say.length);
  panel(150, 600, 760, 100, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(152, 652); ctx.lineTo(128, 660); ctx.lineTo(152, 672); fillStroke(PAPER, 0);
  txt(HOST_NAME, 168, 617, 14, '#8a5bd1');
  // size from the full line so the text does not jump while it types
  let size = 22; while (size > 12 && wrap(S.say, 725, size).length > (size > 18 ? 2 : 3)) size -= 1;
  boxSkip++; txtWrap(shown, 168, size > 18 ? 645 : 640, 725, size, INK); boxSkip--;
  if (window.__collect) wrap(S.say, 725, size).forEach((l, i) => { font(size); box('text', 168, (size > 18 ? 645 : 640) + i * size * 1.25 - size * 0.36, 168 + ctx.measureText(l).width, (size > 18 ? 645 : 640) + i * size * 1.25 + size * 0.36, l); });
}
function drawPops(dt) {
  boxSkip++;
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.age += dt;
    if (p.age > 2) { pops.splice(i, 1); continue; }
    const pl = playerById(p.pid); if (!pl) continue;
    let x, y;
    let rise = 40, size = 30;
    if (S.phase === 'board') { [x, y] = tokenPos(pl); y -= 70; }
    else { const r = sbRow(S.players.indexOf(pl)); x = SB.x + SB.w - 62; y = r.y + r.h * 0.5; rise = 6; size = 20; }
    ctx.globalAlpha = Math.min(1, 2 - p.age);
    txt(p.text, x, y - p.age * rise, size, p.color, 'center', 6);
    ctx.globalAlpha = 1;
  }
  for (let i = heckles.length - 1; i >= 0; i--) {
    const h = heckles[i]; h.age += dt;
    if (h.age > 2.2) { heckles.splice(i, 1); continue; }
    const idx = S.players.findIndex((p) => p.id === h.pid); if (idx < 0) continue;
    const r = sbRow(idx);
    font(18); const w = ctx.measureText(h.text).width + 24;
    const x = SB.x - 16 - w, y = r.y + r.h / 2 - 17 - Math.sin(Math.min(1, h.age * 4) * Math.PI / 2) * 4;
    ctx.globalAlpha = Math.min(1, (2.2 - h.age) * 3);
    wobRect(x, y, w, 34, 900 + idx, 2); fillStroke('#fff', 3);
    ctx.beginPath(); ctx.moveTo(x + w - 2, y + 10); ctx.lineTo(x + w + 12, y + 17); ctx.lineTo(x + w - 2, y + 24); fillStroke('#fff', 0);
    txt(h.text, x + w / 2, y + 18, 18, INK, 'center');
    ctx.globalAlpha = 1;
  }
  boxSkip--;
}

// ---------------------------------------------------------------- lobby
function drawLobby() {
  wobText('BOARDOM', 420, 82, 100, '#fff4d6', 14);
  txt('a party game hosted by Hosto Mosto', 420, 148, 20, '#e6d6ff', 'center', 4);

  // how to join
  panel(40, 178, 760, 168, PAPER, 2);
  txt('1. On your phone, go to', 64, 208, 20, INK);
  txtFit(JOIN_URL, 64, 246, 500, 32, '#4a6fd1');
  txt('2. Type in the room code', 64, 288, 20, INK);
  if (S.net === 'open') txt('No app needed. Any phone browser works.', 64, 322, 15, '#8e4a24');
  else txt('Connecting to the internet...', 64, 322, 15, '#d9463b');
  wobRect(590, 196, 190, 132, 21, 2); fillStroke('#fff3a8', 4);
  txt('ROOM CODE', 685, 218, 16, '#8e4a24', 'center');
  wobText(S.code, 685, 276, 66, '#d9463b', 8, 2, 170);

  // player slots
  for (let i = 0; i < S.maxPlayers; i++) {
    const p = S.players[i];
    const x0 = 40 + (i % 4) * 193, y0 = 366 + Math.floor(i / 4) * 124, cx = x0 + 90;
    panel(x0, y0, 180, 112, p ? '#fff3a8' : 'rgba(251,232,200,.35)', 60 + i);
    if (p) {
      if (p.char) drawBlob(cx, y0 + 80, 50, p.char, { hop: true, alpha: p.connected ? 1 : 0.45 });
      else txt('picking...', cx, y0 + 50, 16, '#8e4a24', 'center');
      txtFit(p.name + (p.bot ? ' (bot)' : ''), cx, y0 + 97, 164, 16, INK, 'center');
    } else txt('?', cx, y0 + 56, 40, 'rgba(251,232,200,.5)', 'center');
  }
  const vip = S.players.find((p) => p.connected && !p.bot);
  const ready = S.players.length > 0 && S.players.every((p) => p.char);
  if (vip) txtFit(`VIP: ${vip.name} starts the game from their phone`, 420, 640, 760, 20, '#fff4d6', 'center', 4);
  else if (S.players.length && ready) txt('Press ENTER to start a bot game', 420, 640, 20, '#fff4d6', 'center', 4);
  else txt('Waiting for players...', 420, 640, 20, '#fff4d6', 'center', 4);
  txt('TV keys: ENTER start  B add bot  X remove bot  F fullscreen  P admin', 420, 672, 13, '#cdb8ee', 'center', 3);
  if (!AC) txt('Click anywhere on this screen to turn on sound', 420, 698, 13, '#ffe08a', 'center', 3);

  // right column: how to play, Hosto Mosto, and what he is saying
  panel(830, 30, 420, 196, CREAM, 9);
  txt('HOW TO PLAY', 1040, 58, 24, '#d9463b', 'center');
  const n1 = txtWrap('Roll dice. Walk the board. Buy the Golden Soup for 20 coins. Win minigames for coins. Most soup wins.', 850, 94, 380, 17, INK);
  txtWrap('Your phone is your controller. Do not drop it in the soup.', 850, 94 + n1 * 21.25 + 16, 380, 17, '#4a6fd1');
  if (S.say !== undefined && S.sayId !== lastSayId) { lastSayId = S.sayId; typed = 0; }
  typed += 1;
  const shown = (S.say || '').slice(0, Math.floor(typed * 0.9));
  drawHosto(1040, 420, 104, shown.length < (S.say || '').length);
  panel(830, 548, 420, 150, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(1020, 550); ctx.lineTo(1040, 528); ctx.lineTo(1060, 550); fillStroke(PAPER, 0);
  txt(HOST_NAME, 850, 570, 14, '#8a5bd1');
  let size = 19; while (size > 12 && wrap(S.say || '', 380, size).length > 4) size -= 1;
  boxSkip++; txtWrap(shown, 850, 598, 380, size, INK); boxSkip--;
}

// ---------------------------------------------------------------- minigames
function mgPanel() { panel(40, 68, 870, 506, PAPER, 3); }
function colX(i, n) { return 100 + (i + 0.5) * (750 / n); }
// Names under a row of characters. With 6+ players every other name drops a line so they stay big.
function nameUnder(p, x, y, n, i = 0) {
  if (n > 5) txtFit(p.name, x, y + (i % 2) * 17, Math.min(170, 1500 / n - 12), 15, INK, 'center');
  else txtFit(p.name, x, y, Math.min(150, 750 / n - 8), 16, INK, 'center');
}
function drawMgIntro() {
  const m = S.mg;
  mgPanel();
  panel(70, 88, 190, 40, m.color, 11); txtFit(m.tag, 165, 109, 170, 22, '#fff', 'center', 4);
  wobText(m.name, 475, 190, 62, m.color, 8, 4, 800);
  let y = 262;
  m.desc.forEach((d) => { const n = txtWrap(d, 475, y, 780, 24, INK, 'center'); y += n * 30 + 14; });
  const ready = S.players.filter((p) => p.ready).length;
  txt(`Ready: ${ready} / ${S.players.length}    (press READY on your phone)`, 475, 468, 20, '#8e4a24', 'center');
  const n = S.players.length;
  S.players.forEach((p, i) => drawBlob(475 + (i - (n - 1) / 2) * 92, 556, 42, p.char, { hop: p.ready, alpha: p.ready ? 1 : 0.45 }));
}
function drawCountdown() {
  const c = S.mg.countdown; if (c == null) return;
  ctx.fillStyle = 'rgba(20,8,30,.45)'; ctx.fillRect(0, 0, W, H);
  boxSkip++; wobText(c === 0 ? 'GO!' : String(c), 475, 330, 200, c === 0 ? '#5bb04a' : '#fff4d6', 16, c); boxSkip--;
}
function timeBar(left, dur, y) {
  const k = Math.max(0, Math.min(1, left / dur));
  wobRect(80, y, 790, 18, 99, 1); fillStroke('#e8d3b0', 3);
  if (k > 0.004) { wobRect(80, y, 790 * k, 18, 98, 1); fillStroke(k < 0.25 ? '#d9463b' : '#5bb04a', 3); }
}
function drawMg() {
  const m = S.mg, d = m.data || {};
  mgPanel();
  txt(m.name, 475, 92, 22, m.color, 'center', 4, INK);
  const ps = S.players, n = ps.length;
  const cx = (i) => colX(i, n);
  if (m.id === 'mash' || m.id === 'swat') {
    const vals = m.id === 'mash' ? d.taps || {} : d.scores || {};
    const max = Math.max(m.id === 'mash' ? 50 : 20, ...Object.values(vals));
    timeBar(d.left ?? 0, d.duration || 1, 114);
    txt(m.id === 'swat' ? 'Tap the Zimblorts on your phone! Avoid bombs!' : 'MASH MASH MASH MASH MASH', 475, 152, 18, '#8e4a24', 'center');
    ps.forEach((p, i) => {
      const v = vals[p.id] || 0, h = Math.max(0, v) / max * 200, x = cx(i);
      wobRect(x - 28, 510 - h, 56, h, i, 2); fillStroke(charById(p.char).color, 3);
      drawBlob(x, 510 - h, 44, p.char, { hop: true });
      txt(String(v), x, 510 - h - 96, 26, INK, 'center');
      nameUnder(p, x, 534, n, i);
    });
  }
  if (m.id === 'waiting') {
    const el = d.start != null ? (gnow() - d.start) / SPEED : 0;
    const hidden = el > d.hideAfter && !d.revealed;
    wobText(d.revealed ? '10.00' : hidden ? '?.??' : (el / 1000).toFixed(2), 475, 215, 110, hidden ? '#8a5bd1' : '#3f7fd1', 10);
    txt(hidden ? 'The timer is hiding. You are on your own.' : d.revealed ? 'That was the target. How did you do?' : 'Memorize the rhythm...', 475, 310, 20, INK, 'center');
    ps.forEach((p, i) => {
      const x = cx(i); const st = d.stops && d.stops[p.id];
      if (st != null) txt(d.revealed ? (st / 1000).toFixed(2) + 's' : 'STOPPED', x, 400, d.revealed ? (n > 6 ? 19 : 24) : 15, d.revealed ? (Math.abs(st - 10000) < 500 ? '#2faa4a' : '#d9463b') : '#8e4a24', 'center');
      drawBlob(x, 510, 48, p.char, { hop: st == null });
      nameUnder(p, x, 536, n, i);
    });
  }
  if (m.id === 'quickdraw') {
    txt(`ROUND ${d.round || 1} / 3`, 475, 128, 20, '#8e4a24', 'center');
    if (d.state === 'wait') wobText('WAIT...', 475, 230, 104, '#8e4a24', 10);
    else if (d.state === 'draw') { ctx.fillStyle = 'rgba(91,176,74,.25)'; ctx.fillRect(44, 72, 862, 498); wobText('DRAW!!!', 475, 230, 120, '#2faa4a', 12); }
    else if (d.state === 'done') {
      const wn = playerById(d.winner);
      wobText(wn ? `${wn.name} WINS!` : 'NOBODY?!', 475, 220, 60, wn ? '#d9463b' : '#8e4a24', 8, 0, 800);
      if (wn) txt(`${d.reaction} ms`, 475, 290, 24, INK, 'center');
    }
    ps.forEach((p, i) => {
      const x = cx(i); const foul = (d.fouls || []).includes(p.id), pts = (d.points || {})[p.id] || 0;
      txt(pts ? '*'.repeat(pts) : '-', x, 372, 28, '#f0b429', 'center', 4);
      if (foul) txtFit('TOO EARLY', x, 404, 750 / n - 8, 15, '#d9463b', 'center');
      drawBlob(x, 510, 48, p.char, { hop: d.state === 'draw' && !foul, alpha: foul ? 0.4 : 1, mood: foul ? 'sad' : '' });
      nameUnder(p, x, 536, n, i);
    });
  }
  if (m.id === 'boxes') {
    const cnt = d.count || 4, bw = 760 / cnt;
    for (let i = 0; i < cnt; i++) {
      const x = 95 + i * bw + bw / 2, open = (d.open || []).includes(i), v = open && d.values ? d.values[i] : null;
      ctx.save(); ctx.translate(x, 210 + (open ? 0 : Math.sin(t * 4 + i) * 4));
      wobRect(-52, -52, 104, 104, 200 + i, 3); fillStroke(open ? (v < 0 ? '#3a2a2a' : '#fff4d6') : '#c86a32', 4);
      if (!open) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.stroke(); txt(String(i + 1), 0, -24, 32, '#fff4d6', 'center', 5); }
      else if (v < 0) { txt('BOOM', 0, -14, 28, '#ff5a4a', 'center', 5); txt(String(v), 0, 22, 26, '#fff', 'center'); }
      else txt(v > 0 ? '+' + v : 'zip', 0, 0, v > 0 ? 42 : 28, v > 0 ? '#2faa4a' : '#8e4a24', 'center');
      ctx.restore();
      // everyone who picked this box lines up under it, in rows of 3
      const pickers = ps.filter((p) => d.picks && d.picks[p.id] === i);
      const per = Math.max(1, Math.min(3, Math.floor(bw / 38)));
      pickers.forEach((p, k) => {
        const row = Math.floor(k / per), inRow = Math.min(per, pickers.length - row * per), col = k % per;
        drawBlob(x + (col - (inRow - 1) / 2) * 38, 330 + row * 56, 32, p.char, { hop: !open });
      });
    }
    const waiting = ps.filter((p) => !d.picks || d.picks[p.id] == null).map((p) => p.name);
    txtFit(waiting.length ? 'Still picking: ' + waiting.join(', ') : 'Everyone picked. Here we go.', 475, 548, 800, 18, INK, 'center');
  }
  if (m.id === 'greed') {
    txt('Unique numbers pay out. Matching numbers pay zero.', 475, 140, 20, INK, 'center');
    const counts = {}; if (d.revealed) for (const v of Object.values(d.picks || {})) counts[v] = (counts[v] || 0) + 1;
    const bs = Math.min(80, 750 / n - 14);
    ps.forEach((p, i) => {
      const x = cx(i), v = d.picks && d.picks[p.id];
      ctx.save(); ctx.translate(x, 290);
      wobRect(-bs / 2, -bs / 2, bs, bs, 300 + i, 2); fillStroke(d.revealed ? (counts[v] > 1 ? '#d9463b' : '#5bb04a') : v != null ? '#f0b429' : '#e8d3b0', 4);
      txt(d.revealed ? String(v) : v != null ? 'OK' : '...', 0, 2, d.revealed ? bs * 0.5 : bs * 0.3, '#fff', 'center', 4);
      ctx.restore();
      drawBlob(x, 490, 52, p.char, { hop: d.revealed && counts[v] === 1, mood: d.revealed && counts[v] > 1 ? 'sad' : '' });
      nameUnder(p, x, 518, n, i);
    });
  }
  if (m.id === 'quip') {
    const lines = wrap(d.prompt || '', 780, 28);
    lines.forEach((l, i) => txt(l, 475, 136 + i * 34, 28, '#d9463b', 'center'));
    const top = 136 + lines.length * 34 + 6;
    if (d.stage === 'write') {
      txt(`Answers in: ${d.written || 0} / ${ps.length}`, 475, 320, 28, INK, 'center');
      txt('Type your funniest answer on your phone!', 475, 366, 20, '#8e4a24', 'center');
      ps.forEach((p, i) => drawBlob(cx(i), 520, 44, p.char, { hop: true }));
    } else if (d.answers) {
      const k = d.answers.length, cols = k > 4 ? 2 : 1, rows = Math.ceil(k / cols);
      const bottom = d.stage === 'vote' ? 536 : 560;
      const bw = cols === 2 ? 400 : 800, bh = Math.min(84, (bottom - top) / rows - 8);
      const best = Math.max(...d.votes);
      d.answers.forEach((a, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = 75 + col * (bw + 10), y = top + row * (bh + 8);
        const reveal = d.stage === 'reveal';
        panel(x, y, bw, bh, reveal && d.votes[i] === best && best > 0 ? '#fff3a8' : '#fff', 400 + i);
        const tw = bw - 24 - (reveal ? 140 : 0);
        if (reveal) {
          const au = playerById(d.authors[i]);
          if (au) { txt(au.name + ' wrote:', x + 12, y + 14, 12, '#8e4a24'); drawBlob(x + bw - 118, y + bh / 2 + 18, Math.min(36, bh * 0.5), au.char, {}); }
          txtMid(a.text, x + 12, y + bh / 2 + 9, tw, 17, bh >= 70 ? 2 : 1, INK);
          txt(d.votes[i] + (d.votes[i] === 1 ? ' vote' : ' votes'), x + bw - 12, y + bh / 2, 15, '#d9463b', 'right');
        } else txtMid(a.text, x + 12, y + bh / 2, tw, 18, bh >= 60 ? 3 : 2, INK);
      });
      if (d.stage === 'vote') txt(`Votes in: ${d.voted || 0} / ${ps.length}`, 475, 554, 18, '#8e4a24', 'center');
    }
  }
  if (m.id === 'janken') {
    const ICON = { rock: 'ROCK', paper: 'PAPER', scissors: 'SCISSORS' };
    txt(`ROUND ${d.round || 1}`, 150, 128, 22, '#8e4a24', 'center');
    drawHosto(475, 268, 62, !d.zthrow);
    panel(370, 336, 210, 46, '#fff', 8); txt(d.zthrow ? ICON[d.zthrow] : 'thinking...', 475, 360, 22, '#8a5bd1', 'center');
    ps.forEach((p, i) => {
      const x = cx(i), out = d.out && d.out[p.id] != null, th = d.throws && d.throws[p.id];
      txtFit(out ? 'OUT' : th ? (d.zthrow ? ICON[th] : 'LOCKED') : '...', x, 424, 750 / n - 8, 16, out ? '#d9463b' : INK, 'center');
      drawBlob(x, 510, 44, p.char, { alpha: out ? 0.35 : 1, mood: out ? 'sad' : '', hop: !out && !th });
      nameUnder(p, x, 534, n, i);
    });
  }
  if (m.id === 'math') {
    txt(`QUESTION ${d.q || 1} / 5`, 475, 128, 20, '#8e4a24', 'center');
    wobText((d.question || '') + ' = ' + (d.answer != null ? d.answer : '?'), 475, 230, 76, '#3fb0a8', 9);
    ps.forEach((p, i) => {
      const x = cx(i), ok = d.answer != null && (d.correct || []).includes(p.id);
      txtFit(((d.points || {})[p.id] || 0) + ' pts', x, 400, 750 / n - 8, 20, ok ? '#2faa4a' : INK, 'center');
      drawBlob(x, 510, 48, p.char, { hop: ok });
      nameUnder(p, x, 536, n, i);
    });
  }
}
function drawResults() {
  mgPanel();
  wobText('RESULTS', 475, 122, 56, S.mg.color, 8);
  const rs = S.mg.results || [];
  const step = Math.min(56, 392 / Math.max(1, rs.length));
  rs.forEach((r, i) => {
    const p = playerById(r.pid); if (!p) return;
    const y = 190 + i * step;
    drawBlob(150, y + 16, Math.min(34, step * 0.66), p.char, { hop: i === 0 });
    txtFit(p.name, 190, y, 220, 22, INK);
    txtFit(r.label, 590, y, 300, 18, '#8e4a24', 'center');
    txt((r.delta >= 0 ? '+' : '') + r.delta, 850, y, 26, r.delta > 0 ? '#2faa4a' : r.delta < 0 ? '#d9463b' : '#8e4a24', 'right');
  });
}
function drawAwards() {
  mgPanel();
  wobText('BONUS SOUPS', 475, 126, 48, '#d9463b', 8);
  (S.awards || []).forEach((a, i) => {
    const y = 196 + i * 122;
    txt(a.title, 110, y, 26, '#4a6fd1');
    txt(a.desc, 110, y + 30, 15, '#8e4a24');
    const ws = a.winners.map(playerById).filter(Boolean);
    const gap = Math.min(64, 330 / Math.max(1, ws.length));
    ws.forEach((p, k) => drawBlob(520 + k * gap, y + 34, 42, p.char, { hop: true }));
    if (!ws.length) txt('nobody', 560, y + 10, 22, '#8e4a24');
    else txtFit(ws.map((p) => p.name).join(' & '), 500, y + 56, 320, 15, INK);
  });
}
function drawEnd() {
  wobText('FINAL RESULTS', 475, 84, 58, '#fff4d6', 10);
  const ranked = S.players.slice().sort((a, b) => a.place - b.place);
  const podium = [[475, 330, 140], [285, 370, 100], [665, 400, 70]];
  ranked.slice(0, 3).forEach((p, i) => {
    const [x, y, h] = podium[i];
    wobRect(x - 90, y, 180, h + 30, 500 + i, 3); fillStroke(['#f0c22a', '#d9d9e0', '#c8803a'][i], 4);
    txt('#' + p.place, x, y + 30, 38, INK, 'center');
    txt(`${p.soups} soup / ${p.coins} coins`, x, y + 62, 14, INK, 'center');
    const bs = i === 0 ? 104 : 78;
    drawBlob(x, y, bs, p.char, { hop: i === 0 });
    txtFit(p.name, x, y - bs * 1.72, 180, 24, '#fff', 'center', 6);
  });
  const rest = ranked.slice(3);
  rest.forEach((p, i) => txtFit(`#${p.place} ${p.name}  ${p.soups} soup  ${p.coins} coins`, rest.length > 2 ? (i % 2 ? 670 : 280) : 475, 512 + Math.floor(rest.length > 2 ? i / 2 : i) * 22, 370, 16, '#fff4d6', 'center', 3));
}

// ---------------------------------------------------------------- overlays
function dim(a = 0.6) { ctx.fillStyle = `rgba(20,8,30,${a})`; ctx.fillRect(0, 0, W, H); }
function drawPaused() {
  dim(0.7); BOXES.length = 0;
  wobText('PAUSED', W / 2, 310, 130, '#fff4d6', 14);
  txt('The show will be right back. Phones are frozen too.', W / 2, 420, 22, '#e6d6ff', 'center', 4);
}
function drawPin() {
  dim(0.75); BOXES.length = 0;
  panel(340, 200, 600, 300, PAPER, 5);
  txt('ADMIN', W / 2, 240, 30, '#d9463b', 'center');
  txt('On any phone or laptop, open', W / 2, 290, 18, INK, 'center');
  txtFit(JOIN_URL + '/admin', W / 2, 326, 560, 26, '#4a6fd1', 'center');
  txt(`ROOM ${S.code}     PIN ${S.pin}`, W / 2, 390, 32, INK, 'center');
  txt('Press P to hide this. Keep the PIN away from cheaters.', W / 2, 456, 15, '#8e4a24', 'center');
}
function drawResume() {
  wobText('BOARDOM', W / 2, 150, 100, '#fff4d6', 14);
  panel(290, 260, 700, 250, PAPER, 5);
  txt(`The game in room ${S.code} got interrupted.`, W / 2, 310, 24, INK, 'center');
  txt(`Picking up where it left off in ${Math.ceil(S.resumeLeft)}...`, W / 2, 360, 24, '#d9463b', 'center');
  txt('ENTER: resume now', W / 2, 420, 20, INK, 'center');
  txt('N: forget it and open a new room', W / 2, 456, 20, INK, 'center');
}

// ---------------------------------------------------------------- main loop
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
  if (window.__collect) BOXES.length = 0;
  S = Game.state();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#160c2b'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  drawBG();
  if (S.phase === 'resume') drawResume();
  else if (S.phase === 'lobby') drawLobby();
  else {
    updateTokens(dt);
    const overlay = (S.phase === 'mg_intro' || S.phase === 'mg' || S.phase === 'mg_results') && S.mg;
    if (S.phase !== 'end') drawBoard();
    drawTopBar();
    drawSidebar();
    if (S.phase === 'mg_intro' && S.mg) drawMgIntro();
    if (S.phase === 'mg' && S.mg) drawMg();
    if (S.phase === 'mg_results' && S.mg) drawResults();
    if (S.phase === 'awards') drawAwards();
    if (S.phase === 'end') { drawEnd(); txt('VIP: tap PLAY AGAIN on your phone (or press R here)', 475, 581, 14, '#cdb8ee', 'center', 3); }
    drawHostBubble();
    if (S.phase === 'mg' && S.mg) drawCountdown();
    drawPops(dt);
    void overlay;
  }
  if (S.paused) drawPaused();
  if (showPin) drawPin();
  ctx.restore();
  if (window.__collect) window.__boxes = BOXES.slice();
  requestAnimationFrame(frame);
}

window.__state = () => S;
document.fonts.load('24px VCR').finally(() => { Game.boot({ onEvent }); requestAnimationFrame(frame); });
