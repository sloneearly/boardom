// BOARDOM drawing kit: the canvas, the wobbly hand-drawn primitives, text, and the characters.
// Everything is drawn in a fixed 1280x720 space and scaled to the window.
// t (seconds) and S (game state) are live values that tv.js refreshes every frame.

export const W = 1280, H = 720;
export const cv = document.getElementById('c') || document.createElement('canvas');
export let ctx = cv.getContext('2d', { alpha: cv.id !== 'c' }); // nothing shows through the TV's picture, so the browser need not blend it
// Point the drawing kit at another canvas for a moment (phones use this to make character sprites).
export function useCtx(c) { const old = ctx; ctx = c; return old; }
// Run something that draws without drawing it: for when only the sounds it cues are wanted.
const NOWHERE = new Proxy({ measureText: (s) => ({ width: String(s).length * 10 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, { get: (o, k) => (k in o ? o[k] : () => NOWHERE), set: (o, k, v) => { o[k] = v; return true; } });
export function dry(fn) { const old = useCtx(NOWHERE); try { return fn(); } finally { useCtx(old); } }
export const INK = '#2a160c', CREAM = '#fbe8c8', PAPER = '#fffaf0';

export let t = 0, S = null, scale = 1, offX = 0, offY = 0;
// What each blob is wearing, by character id. Players pick an accessory in the lobby; without one, a blob wears its own.
let HATS = {};
export function setHats(map) { HATS = map || {}; }
// Fun events that change how things are drawn (fun.js): shiny blobs, wind on the lot, Hosto without his hat, the sandwich.
export const FUNV = { wind: false, hatless: false, sandwich: false };
let SHINY = {};
export function setFrame(time, state) {
  t = time; S = state;
  if (state && state.players && state.players.length) { HATS = {}; SHINY = {}; for (const p of state.players) { if (p.char && p.hat) HATS[p.char] = p.hat; if (p.char && p.shiny) SHINY[p.char] = true; } }
  const f = state && state.fun;
  FUNV.wind = !!f && f.weather === 'wind' && ['board', 'roll', 'intro', 'ad'].includes(state.phase);
  FUNV.hatless = !!f && !!f.sneezed;
  FUNV.sandwich = !!f && !!f.sandwich;
}
// A shiny blob keeps its shape and eyes but comes in another colour, like a shiny Pokemon.
const shinyCache = {};
export function shinyOf(hex) {
  if (shinyCache[hex]) return shinyCache[hex];
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 150 + 360) % 360; const L = Math.min(0.72, l + 0.1), Sx = Math.min(1, sat + 0.15);
  const c = (1 - Math.abs(2 * L - 1)) * Sx, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = L - c / 2;
  const [a, bb, cc] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return (shinyCache[hex] = '#' + [a, bb, cc].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''));
}
function sparkle(x, y, r) { ctx.beginPath(); for (let q = 0; q < 8; q++) { const rr = q % 2 ? r * 0.3 : r, a = q * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#fffbe0'; ctx.fill(); }
export function setScale(s, x, y) { scale = s; offX = x; offY = y; }

// ---------------------------------------------------------------- pictures that are kept (TV boxes)
// Drawing hundreds of ink lines is what a TV box is slow at. Stamping a finished picture is what it is good at. On a
// slow machine (LITE.on, set with the plain opening) the parts that only boil are drawn three times, kept, and stamped.
// A fast computer draws everything live, as before.
//   id      a name for the part     key  everything it is drawn from: a new key draws it again
//   x y w h the box it stays inside, in game units
// At most one kept picture is redrawn a frame while there is an older one of the same key to show, so there is no hitch.
export const LITE = { on: false };
export const keeping = () => LITE.on && !window.__collect && ctx.canvas === cv;
const kept = new Map(), KEPT_ROOM = 30e6; let keptAt = -1, keptPx = 0; // how many pixels are kept in all (4 bytes each)
export function keep(id, key, x, y, w, h, draw, frames = 3) {
  const k = `${key}|${scale}|${x}|${y}|${w}|${h}`, f = boil() % frames; let e = kept.get(id);
  if (!e) e = { pics: [] };
  kept.delete(id); kept.set(id, e); e.at = t; // the ones used last are at the end
  if (e.key !== k) { e.key = k; for (const p of e.pics) if (p) p.ok = false; }
  let p = e.pics[f];
  if (!p || !p.ok) {
    const older = e.pics.find((q) => q && q.ok);
    if (older && keptAt === t) return older.c;
    keptAt = t;
    const pw = Math.ceil(w * scale) + 1, ph = Math.ceil(h * scale) + 1;
    if (!p) { const c = document.createElement('canvas'); p = e.pics[f] = { c, g: c.getContext('2d') }; }
    if (p.c.width !== pw || p.c.height !== ph) {
      keptPx += pw * ph - (p.px || 0); p.px = pw * ph; p.c.width = pw; p.c.height = ph;
      for (const [k2, old] of kept) { if (keptPx < KEPT_ROOM || Math.abs(t - old.at) < 2) break; for (const q of old.pics) if (q) { keptPx -= q.px; q.c.width = q.c.height = 0; } kept.delete(k2); } // the last game's sets go first
    } else { p.g.setTransform(1, 0, 0, 1, 0, 0); p.g.clearRect(0, 0, pw, ph); }
    p.g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    const old = useCtx(p.g); p.g.save(); try { draw(); } finally { p.g.restore(); useCtx(old); }
    p.ok = true;
  }
  return p.c;
}
// Draw a part, or stamp the kept picture of it on whole pixels, so it is as sharp as the real thing.
export function still(id, key, x, y, w, h, draw, frames = 3) {
  if (!keeping()) return draw();
  const c = keep(id, key, x, y, w, h, draw, frames), m = ctx.getTransform();
  if (m.b || Math.abs(m.a - scale) > 1e-6) { ctx.drawImage(c, x, y, c.width / scale, c.height / scale); return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f)); ctx.restore();
}

// Characters move all the time but are the same picture for a while: a look, a mood, a boil frame. On a slow machine that
// picture is kept too, and what moves (hop, squash, lean, bob, floating hands) is done by placing it. ctx is already
// at the character's spot.
//   look    everything the picture depends on but its size     s  the size
//   l u w h the box it stays inside, counted in s, from the spot
//   draw    draws it at a size it is given, with the spot at 0, 0
//   o.kin    the name of the character. When a new look has to wait for its turn, their last one is shown
//   o.frames how many boil frames it has (3)
//   o.hold   make no new size now if any picture of o.kin will do (the camera is moving)
// Sizes go up in steps of 10%, so a zooming camera does not ask for a new one every frame. Returns false if it was not drawn.
const puppets = new Map(); let puppetPx = 0, puppetAt = -1, puppetNew = 0, puppetLast = -1; const kinfolk = new Map();
const PUPPET_STEP = Math.log(1.1), PUPPET_MAX = 260, PUPPET_ROOM = 12e6; // biggest size kept, and how many pixels are kept in all (4 bytes each)
export function puppet(look, s, l, u, w, h, draw, o = {}) {
  if (!keeping()) return false;
  const m = ctx.getTransform(), px = s * Math.hypot(m.a, m.b); if (!(px > 3) || px > PUPPET_MAX) return false;
  if (puppetAt !== t) { puppetAt = t; puppetNew = 0; }
  const step = Math.ceil(Math.log(px) / PUPPET_STEP), f = boil() % (o.frames || 3), key = `${look}|${scale}|${step}`;
  let e = puppets.get(key), p = e && e[f];
  if (!p && (o.hold || puppetNew >= 1 || Math.abs(t - puppetLast) < 0.06)) { // one new one at a time: show the nearest there is
    for (const d of [0, 1, -1, 2, -2, 3, -3]) { const q = d ? puppets.get(`${look}|${scale}|${step + d}`) : e; p = q && q.find(Boolean); if (p) break; }
    if (!p && o.kin) { p = kinfolk.get(o.kin); if (p && !p.c.width) p = null; }
  }
  if (!p) {
    puppetNew++; puppetLast = t;
    const size = Math.exp(step * PUPPET_STEP) / scale, k = scale * 1.2, c = document.createElement('canvas'); // a little finer than the screen, so placing it between pixels does not blur it
    c.width = Math.ceil(w * size * k) + 2; c.height = Math.ceil(h * size * k) + 2;
    p = { c, x: l * size - 1 / k, y: u * size - 1 / k, w: c.width / k, h: c.height / k, size };
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -p.x * k, -p.y * k);
    const old = useCtx(g); boxSkip++; try { draw(size); } finally { boxSkip--; useCtx(old); }
    if (!e) e = [null, null, null]; e[f] = p; puppetPx += c.width * c.height;
  }
  if (o.kin) kinfolk.set(o.kin, p);
  if (e) { puppets.delete(key); puppets.set(key, e); } // the ones used last are at the end
  for (const [k, old] of puppets) { if (puppetPx < PUPPET_ROOM || old === e) break; for (const q of old) if (q) { puppetPx -= q.c.width * q.c.height; q.c.width = q.c.height = 0; } puppets.delete(k); }
  const z = s / p.size; ctx.drawImage(p.c, p.x * z, p.y * z, p.w * z, p.h * z);
  return true;
}

// Draw something as it looks at one set moment, which only boils: for pictures that are kept while the clock runs on.
export function posed(fn) { const now = t; t = 40 + (boil() % 3) / 7 + 0.01; try { return fn(); } finally { t = now; } }

// ---------------------------------------------------------------- layout checker
// When window.__collect is on, every piece of text and every character records its box,
// so a test can prove nothing overlaps (see test/shots.py).
export const BOXES = []; let boxSkip = 0;
// Shouts from the phones. tv.js adds and draws them. The warm-up list shows them in the shouter's own row.
export const heckles = [];
// Run fn without recording boxes (for moving or layered things that may overlap on purpose).
export function quiet(fn) { boxSkip++; try { return fn(); } finally { boxSkip--; } }
export function box(kind, x0, y0, x1, y1, label) {
  if (!window.__collect || boxSkip) return;
  const m = ctx.getTransform();
  const xs = [], ys = [];
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { xs.push((m.a * x + m.c * y + m.e - offX) / scale); ys.push((m.b * x + m.d * y + m.f - offY) / scale); }
  BOXES.push({ kind, label: String(label).slice(0, 40), x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
}

// ---------------------------------------------------------------- drawing helpers
export function hash(a, b = 0, c = 0) { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }
export const boil = () => Math.floor(t * 7); // hand-drawn "boiling line" frame

export function wobPath(cx, cy, rx, ry, seed, amt = 0.05, pts = 20, shapeFn) {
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
export function wobRect(x, y, w, h, seed, amt = 3) {
  const f = boil(); const j = (i) => (hash(seed, i, f) - 0.5) * 2 * amt;
  ctx.beginPath();
  ctx.moveTo(x + j(1), y + j(2)); ctx.lineTo(x + w + j(3), y + j(4));
  ctx.lineTo(x + w + j(5), y + h + j(6)); ctx.lineTo(x + j(7), y + h + j(8)); ctx.closePath();
}
export function fillStroke(fill, lw = 3, stroke = INK) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); } }
export function panel(x, y, w, h, fill = CREAM, seed = 1) {
  ctx.save(); ctx.translate(6, 6); wobRect(x, y, w, h, seed + 50, 3); ctx.fillStyle = 'rgba(20,8,30,.4)'; ctx.fill(); ctx.restore();
  wobRect(x, y, w, h, seed, 3); fillStroke(fill, 4);
}
export const font = (size) => { ctx.font = `${size}px VCR, monospace`; };
// Small letters in a dark or middling color turn to mud inside a dark outline, so those get a pale one.
const lums = new Map();
function lum(c) { let v = lums.get(c); if (v == null) { v = /^#[0-9a-f]{6}$/i.test(c) ? (0.299 * parseInt(c.slice(1, 3), 16) + 0.587 * parseInt(c.slice(3, 5), 16) + 0.114 * parseInt(c.slice(5, 7), 16)) / 255 : 1; lums.set(c, v); } return v; }
// The same color, light enough to read on a dark sign.
export const onDark = (c) => { const l = lum(c), k = l >= 0.68 ? 0 : (0.68 - l) / (1 - l); return '#' + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join(''); };
export function txt(s, x, y, size = 24, color = INK, align = 'left', outline = 0, oc = INK) {
  if (outline && oc === INK && size <= 28 && lum(color) < 0.55) oc = '#fff4d6';
  if (ARENA.on) { const m = ctx.getTransform(); ARENA.names.push([String(s), m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]); } // the names a minigame writes itself (tv.js, whoIsWho)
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
export function txtFit(s, x, y, maxW, size, color, align, outline) {
  font(size);
  const w = ctx.measureText(String(s)).width;
  if (w > maxW) size = Math.max(8, Math.floor(size * maxW / w));
  txt(s, x, y, size, color, align, outline);
}
export function wrap(s, maxW, size) {
  font(size);
  const words = String(s).split(' '), lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  if (line) lines.push(line);
  return lines;
}
export function txtWrap(s, x, y, maxW, size, color = INK, align = 'left', lh = 1.25) {
  const lines = wrap(s, maxW, size);
  lines.forEach((l, i) => txt(l, x, y + i * size * lh, size, color, align));
  return lines.length;
}
// Wraps and also shrinks so the text never needs more than maxLines.
export function txtBlock(s, x, y, maxW, size, maxLines, color = INK, align = 'left', lh = 1.25) {
  while (size > 10 && wrap(s, maxW, size).length > maxLines) size -= 1;
  txtWrap(s, x, y, maxW, size, color, align, lh);
  return size;
}
// Wrapped text centered on yMid. Shrinks until it fits in maxLines.
export function txtMid(s, x, yMid, maxW, size, maxLines, color = INK, align = 'left') {
  while (size > 9 && wrap(s, maxW, size).length > maxLines) size -= 1;
  const lines = wrap(s, maxW, size).slice(0, maxLines), lh = size * 1.22;
  lines.forEach((l, i) => txt(l, x, yMid + (i - (lines.length - 1) / 2) * lh, size, color, align));
}
export function wobText(s, x, y, size, color, outline = 8, seed = 0, maxW = 0) {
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
export const charById = (id) => (S && S.characters.find((c) => c.id === id)) || { color: '#999', shape: 'round', eyes: 1, hat: 'none' };
export const playerById = (id) => S && S.players.find((p) => p.id === id);

// The player characters: wobbly blobs with eyes, a tongue and a hat.
// o.as draws a look of its own ({ color, shape, eyes, eye, mouth, hat }) in place of a character's: the crowd on the board.
// o.walk plays the 2-frame walk: the blob rocks back and forth.
// While a minigame's FINISH is on screen the TV fills this in (char id -> 'win' or 'lose'), and every blob in every game
// takes its bow: winners hop and cheer in a ring of light, everybody else droops under a small cloud. No game has to know.
export const POSE = {};
function poseBack(x, y, s) { // the light behind a winner
  ctx.save(); ctx.translate(x, y - s * 0.5); ctx.rotate(t * 0.9); ctx.globalAlpha = 0.55;
  for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.2, -s * (1.15 + 0.12 * Math.sin(t * 6 + i))); ctx.lineTo(s * 0.2, -s * (1.15 + 0.12 * Math.sin(t * 6 + i))); ctx.closePath(); ctx.fillStyle = i % 2 ? '#fff3a8' : '#ffd23f'; ctx.fill(); }
  ctx.restore();
}
function poseFront(x, top, s, win) {
  if (win) { for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57, k = 0.5 + 0.5 * Math.sin(t * 8 + i); sparkle(x + Math.cos(a) * s * 0.85, top + s * 0.55 + Math.sin(a) * s * 0.5, s * (0.08 + 0.07 * k)); } return; }
  const cx = x + s * 0.06, cy = top - s * 0.3 + Math.sin(t * 2) * s * 0.03; // a small grey cloud, raining
  ctx.strokeStyle = '#6aa8d8'; ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const k = (t * 1.8 + i * 0.37) % 1, dx = cx + (i - 1) * s * 0.2; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(dx, cy + s * 0.1 + k * s * 0.3); ctx.lineTo(dx - s * 0.03, cy + s * 0.19 + k * s * 0.3); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.beginPath();
  for (const [dx, dy, r] of [[-0.2, 0.02, 0.15], [0, -0.06, 0.2], [0.21, 0.02, 0.14]]) { ctx.moveTo(cx + dx * s + r * s, cy + dy * s); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); }
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, s * 0.1); ctx.stroke(); ctx.fillStyle = '#9aa3b5'; ctx.fill();
}
// During a minigame every blob gets a pale edge, so it stands off any floor, and the TV remembers where each one was drawn
// (the name tags at the start of a round point there).
export const ARENA = { on: false, at: {}, names: [] };
function trackBlob(x, cy, s, ry, cid, o) { if (!o.noTrack && (!ARENA.at[cid] || ARENA.at[cid][2] < s)) { const m = ctx.getTransform(); ARENA.at[cid] = [m.a * x + m.c * cy + m.e, m.b * x + m.d * cy + m.f, s, ry * m.d]; } }
// The drop that runs down a blob that works hard or worries, and the sparkles round a shiny one.
function sweat(x, rx, cy, ry, s, seed, M) { if (M !== 'effort' && M !== 'scared' && M !== 'worry') return; const k = (t * 1.6 + seed * 0.37) % 1, dx = x + rx * 0.78, dy = cy - ry * 0.55 + k * ry * 0.7, r = s * 0.06 * (1 - k * 0.4); ctx.globalAlpha *= 1 - k * 0.7; ctx.beginPath(); ctx.moveTo(dx, dy - r * 2); ctx.quadraticCurveTo(dx + r * 1.3, dy + r * 0.4, dx, dy + r); ctx.quadraticCurveTo(dx - r * 1.3, dy + r * 0.4, dx, dy - r * 2); fillStroke('#8fd3ff', Math.max(1.5, s * 0.03)); ctx.globalAlpha /= 1 - k * 0.7; }
function twinkle(x, rx, cy, ry, s, seed) { for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1, a = seed + i * 2.1 + t * 0.4; sparkle(x + Math.cos(a) * rx * 1.15, cy + Math.sin(a) * ry * 1.1, s * 0.09 * Math.sin(k * Math.PI)); } }
// The blob from its feet up, as a kept picture (see puppet).
export const part = (v, n = 4) => Math.round(v * n) / n;
function keptBlob(x, y, s, cid, o, c, seed, frame, sq) {
  const hat = o.hat || HATS[cid] || c.hat, blink = hash(seed, Math.floor(t * 1.3)) > 0.93 && (t * 1.3) % 1 < 0.15;
  const fine = s > 90 ? 3 : 1, gaze = (v) => part(Math.max(-1, Math.min(1, v)), fine) * (fine > 1 ? 1 : 0.8), look = o.look ? [gaze(o.look[0]), gaze(o.look[1])] : null; // a small blob looks nine ways
  const sx = part(o.sx || 1, 20), sy = part(o.sy || 1, 20), turns = hat === 'antenna' ? Math.sin(t * 6) > 0 : hat === 'propeller' ? Math.floor(t * 12) % 4 : 0;
  const key = `blob|${seed}|${c.color}|${c.shape}|${c.eye}|${c.eyes}|${c.mouth}|${hat}|${turns}|${o.mood || ''}|${blink}|${look}|${sx}|${sy}|${frame}|${!!o.back}|${!!o.mask}|${ARENA.on && s < 100}`;
  const wide = 1.05 * Math.max(1, sx), tall = 1.2 * Math.max(1, sy) + 1.1;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / sq, sq);
  const ok = puppet(key, s, -wide, -tall, 2 * wide, tall + 0.25, (z) => drawBlob(0, 0, z, cid, { as: c, hat, mood: o.mood, look, sx, sy, back: o.back, mask: o.mask, step: frame, shiny: false, noShadow: true, noPose: true, still: true, raw: true }), { kin: `blob|${seed}|${c.color}|${hat}|${!!o.back}`, frames: frame < 0 ? 3 : 1 }); // the two steps of a walk are its boil
  ctx.restore(); return ok;
}
export function drawBlob(x, y, s, cid, o = {}) {
  const pose = o.noPose ? null : POSE[cid];
  if (pose === 'win') o = { ...o, mood: 'cheer', hop: true, walk: false, rot: 0 };
  else if (pose) o = { ...o, mood: o.mood === 'ko' ? 'ko' : 'sad', hop: false, walk: false, sx: (o.sx || 1) * 1.07, sy: (o.sy || 1) * 0.9 };
  const c0 = o.as || charById(cid), shiny = o.shiny != null ? o.shiny : !!SHINY[cid], c = shiny ? { ...c0, color: shinyOf(c0.color) } : c0;
  const seed = cid ? cid.charCodeAt(0) + cid.length * 7 : 1;
  let hop = o.hop ? Math.abs(Math.sin(t * 7 + seed)) * s * 0.3 : 0;
  const sq = o.still ? 1 : 1 + Math.sin(t * 4 + seed) * 0.04;
  let rx = s * 0.5, ry = s * 0.5, fn = null;
  if (c.shape === 'tall') { rx *= 0.78; ry *= 1.2; }
  if (c.shape === 'wide') { rx *= 1.3; ry *= 0.85; }
  if (c.shape === 'square') fn = (a) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25) * 0.92;
  if (c.shape === 'pear') fn = (a) => 1 + Math.sin(a) * 0.18;
  if (c.shape === 'bean') fn = (a) => 1 + Math.cos(a * 2) * 0.12 - Math.sin(a) * 0.06;
  // the blobs added after playtest 3
  if (c.shape === 'gumdrop') fn = (a) => (Math.sin(a) > 0 ? 0.94 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25) : 1.02); // flat bottom, round top
  if (c.shape === 'drop') { rx *= 0.9; fn = (a) => 1 + 0.42 * Math.pow(Math.max(0, -Math.sin(a)), 7); } // a point on top
  if (c.shape === 'cloud') { rx *= 1.12; ry *= 0.92; fn = (a) => 1 + 0.08 * Math.abs(Math.cos(a * 3.5)); } // lumpy all round
  if (c.shape === 'potato') fn = (a) => 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.cos(a * 2);
  if (c.shape === 'tri') fn = (a) => 1 + 0.14 * Math.cos(3 * (a + Math.PI / 2)); // a soft triangle, point up
  ry *= sq; rx /= sq;
  if (o.sx) rx *= o.sx; if (o.sy) ry *= o.sy; // squash and stretch
  const M = o.mood || '';
  box('gfx', x - rx, y - 2 * ry - s * 0.3, x + rx, y, 'blob ' + cid);
  boxSkip++;
  if (pose === 'win') poseBack(x, y, s);
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  // shadow
  if (!o.noShadow) { ctx.fillStyle = ARENA.on ? 'rgba(20,8,30,.5)' : 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 2, rx * (ARENA.on ? 1.02 : 0.9), s * (ARENA.on ? 0.13 : 0.1), 0, 0, Math.PI * 2); ctx.fill(); }
  const frame = o.step != null ? o.step : o.walk ? Math.floor(t * 7) % 2 : -1;
  if (o.walk) { hop = frame ? s * 0.1 : 0; ctx.translate(x, y); ctx.rotate(frame ? 0.17 : -0.17); ctx.translate(-x, -y); }
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); } // lean, from the feet
  if (!o.raw && !FUNV.wind && keptBlob(x, y - hop, s, cid, o, c, seed, frame, sq)) {
    if (ARENA.on && !o.still) trackBlob(x, y - ry - hop, s, ry, cid, o);
    if (!o.back && !o.still) sweat(x, rx, y - ry - hop, ry, s, seed, M);
    if (shiny) twinkle(x, rx, y - ry - hop, ry, s, seed);
    if (pose) poseFront(x, y - 2 * ry - hop + s * 0.015 - s * (pose === 'win' ? 0 : 0.3), s, pose === 'win');
    ctx.restore(); boxSkip--; return;
  }
  const cy = y - ry - hop;
  // feet
  ctx.fillStyle = INK;
  [-0.4, 0.4].forEach((fx, i) => { const lift = frame === i ? s * 0.1 : 0; ctx.beginPath(); ctx.ellipse(x + fx * rx, y - hop - 1 - lift, s * 0.13, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); });
  if (ARENA.on) { if (!o.still) trackBlob(x, cy, s, ry, cid, o); if (s < 100) { wobPath(x, cy, rx, ry, seed, 0.04, 22, fn); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, s * 0.07) + Math.max(5, s * 0.12); ctx.strokeStyle = '#fff4d6'; ctx.stroke(); } }
  wobPath(x, cy, rx, ry, seed, 0.04, 22, fn); fillStroke(c.color, Math.max(2, s * 0.07));
  if (!o.back) { // o.back: seen from behind (the opening). No shine, no face
  // belly shine: a loose wobbly patch, not a perfect ellipse
  ctx.save(); ctx.translate(x - rx * 0.35, cy - ry * 0.35); ctx.rotate(-0.5); wobPath(0, 0, rx * 0.22, ry * 0.14, seed + 9, 0.12, 9); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); ctx.restore();
  if (o.mask) { ctx.save(); wobPath(x, cy, rx, ry, seed, 0.04, 22, fn); ctx.clip(); ctx.fillStyle = INK; ctx.fillRect(x - rx * 1.2, cy - ry * 0.52, rx * 2.4, ry * 0.68); ctx.restore(); } // a burglar's mask
  // eyes. Every character has its own kind (c.eye), and the outlines wobble like the body does.
  const blink = hash(seed, Math.floor(t * 1.3)) > 0.93 && (t * 1.3) % 1 < 0.15;
  const kind = c.eye || 'round', two = c.eyes === 2, three = c.eyes === 3;
  const eyes = three ? [-0.42, 0, 0.42] : two ? (kind === 'wide' ? [-0.46, 0.46] : [-0.32, 0.32]) : [0];
  const er0 = s * (three ? 0.12 : two ? 0.15 : 0.22) * (kind === 'big' ? 1.18 : 1), elw = Math.max(1.5, s * 0.04);
  // brows: down in the middle for angry and effort, up in the middle for sad and scared
  const brow = (exx, eyy, ew, eh, ex) => {
    const dn = M === 'angry' || M === 'effort', up = M === 'sad' || M === 'scared' || M === 'worry'; if (!dn && !up) return;
    const side = ex === 0 ? 0 : Math.sign(ex), by0 = eyy - eh * 1.25, k = (dn ? 1 : -1) * eh * 0.55;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.06); ctx.lineCap = 'round'; ctx.beginPath();
    if (side === 0) { ctx.moveTo(exx - ew * 1.1, by0 - k * 0.5); ctx.lineTo(exx, by0 + k * 0.5); ctx.lineTo(exx + ew * 1.1, by0 - k * 0.5); }
    else { ctx.moveTo(exx - side * ew * 1.1, by0 + k * 0.6); ctx.lineTo(exx + side * ew * 1.1, by0 - k * 0.6); }
    ctx.stroke(); ctx.lineCap = 'butt';
  };
  eyes.forEach((ex, ei) => {
    const exx = x + ex * rx, eyy = cy - ry * 0.18 - (three && ei === 1 ? s * 0.09 : 0);
    let ew = er0, eh = er0, pr = 0.5, px = 0.1, py = 0.1;
    if (kind === 'tall') { ew *= 0.78; eh *= 1.3; }
    if (kind === 'squint') { eh *= 0.5; ew *= 1.15; pr = 0.42; py = 0; }
    if (kind === 'uneven') { const k = ei ? 0.7 : 1.2; ew *= k; eh *= k; }
    if (kind === 'wide') { ew *= 0.8; eh *= 0.8; pr = 0.4; px = ei ? -0.3 : 0.3; }
    if (kind === 'big') { pr = 0.42; px = 0.18; py = 0.14; }
    // moods change the eyes: shut and smiling, crossed out, wide, or half shut
    if (M === 'sleep') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.055); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(exx, eyy - eh * 0.2, ew * 0.85, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.lineCap = 'butt'; return; } // shut, lashes down
    if (M === 'cheer' || M === 'happy') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.055); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(exx, eyy + eh * 0.35, ew * 0.85, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); ctx.lineCap = 'butt'; return; }
    if (M === 'ko' || M === 'dizzy') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.055); ctx.lineCap = 'round'; const q = ew * 0.75, sp = M === 'dizzy' ? t * 6 + ei : 0.78; ctx.beginPath(); ctx.moveTo(exx - Math.cos(sp) * q, eyy - Math.sin(sp) * q); ctx.lineTo(exx + Math.cos(sp) * q, eyy + Math.sin(sp) * q); ctx.moveTo(exx + Math.sin(sp) * q, eyy - Math.cos(sp) * q); ctx.lineTo(exx - Math.sin(sp) * q, eyy + Math.cos(sp) * q); ctx.stroke(); ctx.lineCap = 'butt'; return; }
    if (M === 'shock' || M === 'scared') { ew *= 1.28; eh *= 1.34; pr = 0.26; px = 0; py = 0; }
    if (M === 'smug') { eh *= 0.62; py = 0.05; }
    if (M === 'angry' || M === 'effort') { eh *= 0.8; }
    if (o.look) { px = Math.max(-1, Math.min(1, o.look[0])) * 0.42; py = Math.max(-1, Math.min(1, o.look[1])) * 0.36; }
    const noBlink = M === 'shock' || M === 'scared' || M === 'angry' || M === 'effort';
    if (blink && !noBlink) { ctx.strokeStyle = INK; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(exx - ew, eyy); ctx.lineTo(exx + ew, eyy + (hash(seed, ei) - 0.5) * s * 0.03); ctx.stroke(); return; }
    if (kind === 'dot' && M !== 'shock' && M !== 'scared') { wobPath(exx + (o.look ? px * ew * 0.9 : 0), eyy + (o.look ? py * eh * 0.9 : 0), ew * 0.42, eh * 0.5, seed + 20 + ei, 0.1, 9); ctx.fillStyle = INK; ctx.fill(); brow(exx, eyy, ew, eh, ex); return; } // no whites: two ink dots
    wobPath(exx, eyy, ew, eh, seed + 20 + ei, 0.06, 12); fillStroke('#fff', elw);
    wobPath(exx + ew * px, eyy + eh * py, Math.min(ew, eh) * pr, Math.min(ew, eh) * pr, seed + 30 + ei, 0.1, 9); ctx.fillStyle = INK; ctx.fill();
    if (kind === 'big') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(exx + ew * 0.02, eyy - eh * 0.12, ew * 0.13, 0, 7); ctx.fill(); }
    if (kind === 'glasses') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.05); wobPath(exx, eyy, ew * 1.35, eh * 1.35, seed + 50 + ei, 0.04, 14); ctx.stroke(); if (ei === 0 && eyes.length > 1) { ctx.beginPath(); ctx.moveTo(exx + ew * 1.35, eyy); ctx.lineTo(x + eyes[1] * rx - ew * 1.35, eyy); ctx.stroke(); } }
    if (kind === 'sleepy') { // a heavy lid over the top half
      ctx.save(); wobPath(exx, eyy, ew, eh, seed + 20 + ei, 0.06, 12); ctx.clip(); ctx.fillStyle = c.color; ctx.fillRect(exx - ew * 1.2, eyy - eh * 1.2, ew * 2.4, eh * 1.05); ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = elw; ctx.beginPath(); ctx.moveTo(exx - ew, eyy - eh * 0.12); ctx.lineTo(exx + ew, eyy - eh * 0.18); ctx.stroke();
      wobPath(exx, eyy, ew, eh, seed + 20 + ei, 0.06, 12); ctx.lineWidth = elw; ctx.strokeStyle = INK; ctx.stroke();
    }
    brow(exx, eyy, ew, eh, ex);
  });
  // mouth. Each character has its own (c.mouth). A sad mood overrides it.
  const my = cy + ry * 0.27, mw = s * 0.15, mh = s * 0.17, mk = c.mouth || 'grin';
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const openMouth = (w, h) => { ctx.beginPath(); ctx.moveTo(x - w, my); ctx.quadraticCurveTo(x, my + s * 0.04, x + w, my); ctx.bezierCurveTo(x + w * 0.95, my + h * 1.15, x - w * 0.95, my + h * 1.15, x - w, my); ctx.closePath(); };
  if (M === 'sad' || M === 'worry') { ctx.beginPath(); ctx.arc(x, my + s * 0.16, s * 0.11, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else if (M === 'shock') { wobPath(x, my + s * 0.09, s * 0.085, s * 0.11, seed + 40, 0.08, 10); fillStroke('#4a1020', ctx.lineWidth); }
  else if (M === 'sleep') { const br = o.still ? 0.85 : 0.75 + 0.25 * Math.sin(t * 1.6 + seed); wobPath(x + s * 0.02, my + s * 0.08, s * 0.05 * br, s * 0.06 * br, seed + 40, 0.08, 10); fillStroke('#4a1020', ctx.lineWidth); }
  else if (M === 'scared' || M === 'dizzy') { ctx.beginPath(); ctx.moveTo(x - mw * 1.1, my + s * 0.08); for (let i = 1; i <= 6; i++) ctx.lineTo(x - mw * 1.1 + (i / 6) * mw * 2.2, my + s * 0.08 + (i % 2 ? -1 : 1) * s * 0.035); ctx.stroke(); }
  else if (M === 'angry' || M === 'effort') { ctx.beginPath(); ctx.moveTo(x - mw * 1.05, my + s * 0.02); ctx.lineTo(x + mw * 1.05, my + s * 0.02); ctx.lineTo(x + mw * 0.95, my + mh * 0.75); ctx.lineTo(x - mw * 0.95, my + mh * 0.75); ctx.closePath(); fillStroke('#fff', ctx.lineWidth); ctx.lineWidth = Math.max(1, s * 0.025); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * mw * 0.55, my + s * 0.02); ctx.lineTo(x + i * mw * 0.55, my + mh * 0.75); ctx.stroke(); } ctx.lineWidth = Math.max(1.5, s * 0.045); }
  else if (M === 'smug') { ctx.beginPath(); ctx.moveTo(x - mw * 0.7, my + s * 0.07); ctx.quadraticCurveTo(x + mw * 0.2, my + s * 0.13, x + mw * 0.95, my - s * 0.01); ctx.stroke(); }
  else if (M === 'ko') { ctx.beginPath(); ctx.moveTo(x - mw * 0.9, my + s * 0.05); ctx.lineTo(x + mw * 0.9, my + s * 0.05); ctx.stroke(); wobPath(x + mw * 0.3, my + s * 0.13, s * 0.06, s * 0.09, seed + 41, 0.06, 10); fillStroke('#e8324a', ctx.lineWidth * 0.8); }
  else if (M === 'cheer' || M === 'happy') { openMouth(mw * 1.25, mh * (M === 'cheer' ? 1.35 : 1)); ctx.fillStyle = '#4a1020'; ctx.fill(); ctx.save(); openMouth(mw * 1.25, mh * 1.2); ctx.clip(); ctx.fillStyle = '#e8324a'; ctx.beginPath(); ctx.ellipse(x + s * 0.02, my + mh * 1.1, mw * 0.75, mh * 0.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); openMouth(mw * 1.25, mh * (M === 'cheer' ? 1.35 : 1)); ctx.stroke(); }
  else if (mk === 'flat') { ctx.beginPath(); ctx.moveTo(x - mw * 0.8, my + s * 0.05); ctx.lineTo(x + mw * 0.8, my + s * 0.035); ctx.stroke(); }
  else if (mk === 'o') { wobPath(x, my + s * 0.07, s * 0.055, s * 0.07, seed + 40, 0.08, 10); fillStroke('#4a1020', ctx.lineWidth); }
  else if (mk === 'smirk') { ctx.beginPath(); ctx.moveTo(x - mw * 0.7, my + s * 0.07); ctx.quadraticCurveTo(x + mw * 0.2, my + s * 0.13, x + mw * 0.95, my - s * 0.01); ctx.stroke(); }
  else if (mk === 'wavy') { ctx.beginPath(); ctx.moveTo(x - mw, my + s * 0.06); for (let i = 1; i <= 6; i++) ctx.lineTo(x - mw + (i / 6) * mw * 2, my + s * 0.06 + (i % 2 ? -1 : 1) * s * 0.028); ctx.stroke(); }
  else if (mk === 'fang') { ctx.beginPath(); ctx.moveTo(x - mw * 0.9, my + s * 0.02); ctx.quadraticCurveTo(x, my + s * 0.13, x + mw * 0.9, my + s * 0.02); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + mw * 0.2, my + s * 0.085); ctx.lineTo(x + mw * 0.36, my + s * 0.17); ctx.lineTo(x + mw * 0.52, my + s * 0.07); ctx.closePath(); fillStroke('#fff', ctx.lineWidth * 0.7); }
  else if (mk === 'teeth') { openMouth(mw * 1.15, mh * 0.8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.save(); openMouth(mw * 1.15, mh * 0.8); ctx.clip(); ctx.lineWidth = Math.max(1, s * 0.025); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * mw * 0.42, my - 2); ctx.lineTo(x + i * mw * 0.42, my + mh); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x - mw * 1.2, my + mh * 0.42); ctx.lineTo(x + mw * 1.2, my + mh * 0.42); ctx.stroke(); ctx.restore(); ctx.lineWidth = Math.max(1.5, s * 0.045); openMouth(mw * 1.15, mh * 0.8); ctx.stroke(); }
  else if (mk === 'cat') { ctx.beginPath(); ctx.moveTo(x - mw, my + s * 0.03); ctx.quadraticCurveTo(x - mw * 0.5, my + s * 0.12, x, my + s * 0.03); ctx.quadraticCurveTo(x + mw * 0.5, my + s * 0.12, x + mw, my + s * 0.03); ctx.stroke(); }
  else if (mk === 'tongue') { ctx.beginPath(); ctx.moveTo(x - mw * 0.9, my + s * 0.03); ctx.quadraticCurveTo(x, my + s * 0.12, x + mw * 0.9, my + s * 0.03); ctx.stroke(); wobPath(x + mw * 0.25, my + s * 0.14, s * 0.055, s * 0.075, seed + 41, 0.06, 10); fillStroke('#e8324a', ctx.lineWidth * 0.8); }
  else {
    // grin: an open mouth with the tongue inside it
    openMouth(mw, mh); ctx.fillStyle = '#4a1020'; ctx.fill();
    ctx.save(); openMouth(mw, mh); ctx.clip(); ctx.fillStyle = '#e8324a'; ctx.beginPath(); ctx.ellipse(x + s * 0.02, my + mh * 0.95, mw * 0.6, mh * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    openMouth(mw, mh); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  if (!o.still) sweat(x, rx, cy, ry, s, seed, M);
  }
  const hy = cy - ry * (fn ? fn(-Math.PI / 2) : 1) + s * 0.015; // pear, bean and square bodies are lower at the top than a round one
  if (FUNV.wind) { ctx.save(); ctx.translate(x, hy); ctx.rotate(0.12 + Math.sin(t * 5 + seed) * 0.16); ctx.translate(-x, -hy); }
  drawHat(o.hat || HATS[cid] || c.hat, x, hy, s, seed);
  if (FUNV.wind) ctx.restore();
  if (pose) poseFront(x, hy - s * (pose === 'win' ? 0 : 0.3), s, pose === 'win');
  if (shiny) twinkle(x, rx, cy, ry, s, seed);
  ctx.restore();
  boxSkip--;
}
export function drawHat(h, x, y, s, seed) {
  ctx.lineWidth = Math.max(2, s * 0.05); ctx.strokeStyle = INK;
  if (h === 'top') { wobRect(x - s * 0.22, y - s * 0.42, s * 0.44, s * 0.36, seed, 1); fillStroke('#2a2a33', ctx.lineWidth); wobRect(x - s * 0.34, y - s * 0.08, s * 0.68, s * 0.08, seed + 1, 1); fillStroke('#2a2a33', ctx.lineWidth); }
  if (h === 'cone') { ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 0.04); ctx.lineTo(x + s * 0.05, y - s * 0.5); ctx.lineTo(x + s * 0.24, y + s * 0.04); ctx.closePath(); fillStroke('#f0b429'); ctx.beginPath(); ctx.arc(x + s * 0.05, y - s * 0.52, s * 0.07, 0, 7); fillStroke('#e86fa8'); }
  if (h === 'bow') { for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * s * 0.28, y - s * 0.16); ctx.lineTo(x + d * s * 0.28, y + s * 0.12); ctx.closePath(); fillStroke('#fff3a0'); } ctx.beginPath(); ctx.arc(x, y, s * 0.07, 0, 7); fillStroke('#fff3a0'); }
  if (h === 'leaf') { ctx.beginPath(); ctx.moveTo(x, y + s * 0.03); ctx.lineTo(x, y - s * 0.15); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + s * 0.12, y - s * 0.2, s * 0.15, s * 0.07, -0.5, 0, 7); fillStroke('#8fd14a'); }
  if (h === 'antenna') { ctx.beginPath(); ctx.moveTo(x, y + s * 0.03); ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.2, x - s * 0.02, y - s * 0.35); ctx.stroke(); ctx.beginPath(); ctx.arc(x - s * 0.02, y - s * 0.38, s * 0.08, 0, 7); fillStroke(Math.sin(t * 6) > 0 ? '#ffe08a' : '#ff8a4a'); }
  if (h === 'crown') { ctx.beginPath(); ctx.moveTo(x - s * 0.25, y + s * 0.04); ctx.lineTo(x - s * 0.25, y - s * 0.22); ctx.lineTo(x - s * 0.12, y - s * 0.08); ctx.lineTo(x, y - s * 0.28); ctx.lineTo(x + s * 0.12, y - s * 0.08); ctx.lineTo(x + s * 0.25, y - s * 0.22); ctx.lineTo(x + s * 0.25, y + s * 0.04); ctx.closePath(); fillStroke('#f0c22a'); }
  if (h === 'party') { ctx.beginPath(); ctx.moveTo(x - s * 0.17, y + s * 0.03); ctx.lineTo(x, y - s * 0.46); ctx.lineTo(x + s * 0.17, y + s * 0.03); ctx.closePath(); fillStroke('#7fd1ff'); ctx.save(); ctx.clip(); ctx.fillStyle = '#ff5ab4'; for (let i = 0; i < 4; i++) ctx.fillRect(x - s * 0.2, y - s * 0.42 + i * s * 0.13, s * 0.4, s * 0.05); ctx.restore(); ctx.beginPath(); ctx.moveTo(x - s * 0.17, y + s * 0.03); ctx.lineTo(x, y - s * 0.46); ctx.lineTo(x + s * 0.17, y + s * 0.03); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - s * 0.48, s * 0.06, 0, 7); fillStroke('#ffe08a'); }
  if (h === 'hosto') { ctx.save(); ctx.translate(x, y + s * 0.02); ctx.rotate(0.2); ctx.beginPath(); ctx.moveTo(-s * 0.3, 0); ctx.lineTo(-s * 0.38, -s * 0.78); ctx.lineTo(s * 0.38, -s * 0.8); ctx.lineTo(s * 0.3, 0); ctx.closePath(); fillStroke('#2b2140'); ctx.beginPath(); ctx.moveTo(-s * 0.31, -s * 0.07); ctx.lineTo(-s * 0.33, -s * 0.2); ctx.lineTo(s * 0.33, -s * 0.2); ctx.lineTo(s * 0.31, -s * 0.07); ctx.closePath(); fillStroke('#f0c22a'); wobRect(-s * 0.5, -s * 0.06, s * 1.0, s * 0.11, seed, 1); fillStroke('#2b2140'); ctx.restore(); }
  if (h === 'soupcan') { wobRect(x - s * 0.2, y - s * 0.4, s * 0.4, s * 0.42, seed, 1); fillStroke('#f0c22a'); wobRect(x - s * 0.2, y - s * 0.26, s * 0.4, s * 0.15, seed + 2, 1); fillStroke('#fff4d6'); ctx.beginPath(); ctx.ellipse(x, y - s * 0.4, s * 0.2, s * 0.05, 0, 0, 7); fillStroke('#ffe07a'); for (const d of [-0.14, 0, 0.14]) { ctx.beginPath(); ctx.moveTo(x + d * s, y - s * 0.42); ctx.lineTo(x + d * s + s * 0.03, y - s * 0.55); ctx.lineTo(x + d * s + s * 0.06, y - s * 0.42); fillStroke('#f0c22a'); } }
  if (h === 'traffic') { ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.03); ctx.lineTo(x - s * 0.06, y - s * 0.6); ctx.lineTo(x + s * 0.06, y - s * 0.6); ctx.lineTo(x + s * 0.3, y + s * 0.03); ctx.closePath(); fillStroke('#ff7a2a'); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.4, y - s * 0.34, s * 0.8, s * 0.1); ctx.fillRect(x - s * 0.4, y - s * 0.12, s * 0.8, s * 0.08); ctx.restore(); ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.03); ctx.lineTo(x - s * 0.06, y - s * 0.6); ctx.lineTo(x + s * 0.06, y - s * 0.6); ctx.lineTo(x + s * 0.3, y + s * 0.03); ctx.closePath(); ctx.stroke(); wobRect(x - s * 0.36, y - s * 0.02, s * 0.72, s * 0.07, seed, 1); fillStroke('#ff7a2a'); }
  if (h === 'minihosto') { ctx.save(); ctx.translate(x + s * 0.05, y); ctx.rotate(0.25); wobRect(-s * 0.09, -s * 0.24, s * 0.18, s * 0.22, seed, 0.5); fillStroke('#2b2140'); wobRect(-s * 0.09, -s * 0.07, s * 0.18, s * 0.04, seed + 1, 0.5); fillStroke('#f0c22a', ctx.lineWidth * 0.6); wobRect(-s * 0.15, -s * 0.03, s * 0.3, s * 0.05, seed + 2, 0.5); fillStroke('#2b2140'); ctx.restore(); }
  // the hats added after playtest 3
  if (h === 'flower') { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; ctx.beginPath(); ctx.ellipse(x + s * 0.12 + Math.cos(a) * s * 0.1, y - s * 0.12 + Math.sin(a) * s * 0.1, s * 0.08, s * 0.06, a, 0, 7); fillStroke('#fff4d6', ctx.lineWidth * 0.7); } ctx.beginPath(); ctx.arc(x + s * 0.12, y - s * 0.12, s * 0.06, 0, 7); fillStroke('#f0c22a', ctx.lineWidth * 0.7); }
  if (h === 'cap') { ctx.beginPath(); ctx.moveTo(x - s * 0.26, y + s * 0.04); ctx.quadraticCurveTo(x - s * 0.24, y - s * 0.26, x, y - s * 0.27); ctx.quadraticCurveTo(x + s * 0.24, y - s * 0.26, x + s * 0.26, y + s * 0.04); ctx.closePath(); fillStroke('#4a6fd1'); wobRect(x + s * 0.1, y - s * 0.03, s * 0.34, s * 0.08, seed, 1); fillStroke('#4a6fd1'); ctx.beginPath(); ctx.arc(x, y - s * 0.27, s * 0.04, 0, 7); fillStroke('#fff4d6', ctx.lineWidth * 0.6); }
  if (h === 'halo') { const b = Math.sin(t * 3 + seed) * s * 0.025; ctx.save(); ctx.lineWidth = Math.max(3, s * 0.07); ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(x, y - s * 0.22 + b, s * 0.24, s * 0.07, 0, 0, 7); ctx.stroke(); ctx.lineWidth = Math.max(1.5, s * 0.035); ctx.strokeStyle = '#ffe08a'; ctx.stroke(); ctx.restore(); }
  if (h === 'chef') { wobRect(x - s * 0.18, y - s * 0.2, s * 0.36, s * 0.22, seed, 1); fillStroke('#fffaf0'); for (const d of [-0.14, 0, 0.14]) { ctx.beginPath(); ctx.arc(x + d * s, y - s * 0.3, s * 0.13, 0, 7); fillStroke('#fffaf0'); } wobRect(x - s * 0.2, y - s * 0.24, s * 0.4, s * 0.1, seed + 1, 0); ctx.fillStyle = '#fffaf0'; ctx.fill(); }
  if (h === 'horns') { for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * s * 0.26, y + s * 0.06); ctx.quadraticCurveTo(x + d * s * 0.32, y - s * 0.12, x + d * s * 0.2, y - s * 0.32); ctx.quadraticCurveTo(x + d * s * 0.2, y - s * 0.08, x + d * s * 0.1, y + s * 0.04); ctx.closePath(); fillStroke('#d9463b'); } }
  if (h === 'beanie') { ctx.beginPath(); ctx.moveTo(x - s * 0.27, y + s * 0.05); ctx.quadraticCurveTo(x - s * 0.26, y - s * 0.3, x, y - s * 0.3); ctx.quadraticCurveTo(x + s * 0.26, y - s * 0.3, x + s * 0.27, y + s * 0.05); ctx.closePath(); fillStroke('#e8553a'); wobRect(x - s * 0.29, y - s * 0.04, s * 0.58, s * 0.1, seed, 1); fillStroke('#fff4d6'); ctx.beginPath(); ctx.arc(x, y - s * 0.34, s * 0.08, 0, 7); fillStroke('#fff4d6'); }
  if (h === 'propeller') { wobRect(x - s * 0.2, y - s * 0.12, s * 0.4, s * 0.14, seed, 1); fillStroke('#e8553a', ctx.lineWidth); const a = t * 15; ctx.beginPath(); ctx.ellipse(x, y - s * 0.17, Math.abs(Math.cos(a)) * s * 0.3 + 2, s * 0.04, 0, 0, 7); fillStroke('#f0b429', ctx.lineWidth); }
}

// Hosto Mosto, the host. Floats in the air. Comically large top hat, curly mustache,
// bow tie, floating hands, microphone. (x, y) is the middle of his body.
// o (all optional, used by the opening): hands false = no hands and no mic (the caller draws his two hands itself),
// look [x, y] -1..1 = where his eyes point, grin = a wide smile, brow -1..1 = eyebrows (down is stern, up is surprised),
// noShadow, still = no bobbing.
export function drawHosto(x, y, s, talking, o = {}) {
  const bob = o.still ? 0 : Math.sin(t * 2.2) * s * 0.06;
  box('gfx', x - s * 0.9, y - s * 1.72 - s * 0.06, x + s * 0.9, y + s * 0.82, 'hosto');
  boxSkip++;
  const lw = Math.max(2, s * 0.055);
  // shadow on the floor, far below
  if (!o.noShadow) { ctx.fillStyle = 'rgba(20,8,30,.28)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.92, s * (0.42 - bob / s * 0.6), s * 0.07, 0, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(x, y + bob);
  if (!o.body) {
    const look = o.look ? [part(o.look[0]), part(o.look[1])] : null, brow = part(o.brow || 0), blinks = hash(7, Math.floor(t * 1.1)) > 0.9 && (t * 1.1) % 1 < 0.14;
    if (puppet(`hosto|${look}|${brow}|${!!o.grin}|${blinks}|${talking ? Math.round((0.5 + 0.5 * Math.sin(t * 16)) * 3) : 0}|${FUNV.hatless}`, s, -0.8, -2, 1.6, 2.9, (z) => drawHosto(0, 0, z, talking, { look, brow, grin: o.grin, body: true, hands: false, still: true, noShadow: true }))) {
      if (o.hands !== false) hostoHands(s, talking, lw);
      ctx.restore(); boxSkip--; return;
    }
  }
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
  const lx = o.look ? Math.max(-1, Math.min(1, o.look[0])) * s * 0.045 : 0, ly = o.look ? Math.max(-1, Math.min(1, o.look[1])) * s * 0.035 : 0;
  for (const d of [-1, 1]) {
    if (blink && !o.look) { ctx.beginPath(); ctx.moveTo(d * s * 0.13 - s * 0.04, -s * 0.46); ctx.lineTo(d * s * 0.13 + s * 0.04, -s * 0.46); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(d * s * 0.13 + lx, -s * 0.46 + ly, s * 0.038, 0, 7); ctx.fill(); }
    if (o.brow) { ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(d * s * 0.06, -s * 0.56 + o.brow * s * 0.035); ctx.lineTo(d * s * 0.21, -s * 0.56 - o.brow * s * 0.045); ctx.stroke(); ctx.lineCap = 'butt'; }
  }
  // mouth
  const open = talking ? (0.5 + 0.5 * Math.sin(t * 16)) : 0;
  if (open > 0.15) { ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.06, s * 0.03 + s * 0.05 * open, 0, 0, 7); fillStroke('#7a1f2e', lw * 0.6); }
  else if (o.grin) { ctx.beginPath(); ctx.moveTo(-s * 0.15, -s * 0.24); ctx.quadraticCurveTo(0, -s * 0.2, s * 0.15, -s * 0.24); ctx.quadraticCurveTo(0, -s * 0.06, -s * 0.15, -s * 0.24); ctx.closePath(); fillStroke(PAPER, lw * 0.6); }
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
  // comically large top hat, tilted. Gone while it sits on a player's head after a sneeze
  if (!FUNV.hatless) {
  ctx.save(); ctx.translate(s * 0.04, -s * 0.67); ctx.rotate(0.2 + Math.sin(t * 2.2) * 0.02);
  ctx.beginPath(); ctx.moveTo(-s * 0.26, 0); ctx.lineTo(-s * 0.36, -s * 1.0); ctx.lineTo(s * 0.36, -s * 1.02); ctx.lineTo(s * 0.26, 0); ctx.closePath(); fillStroke('#2b2140', lw);
  ctx.beginPath(); ctx.moveTo(-s * 0.268, -s * 0.07); ctx.lineTo(-s * 0.285, -s * 0.21); ctx.lineTo(s * 0.285, -s * 0.21); ctx.lineTo(s * 0.268, -s * 0.07); ctx.closePath(); fillStroke('#f0c22a', lw * 0.6);
  wobRect(-s * 0.46, -s * 0.06, s * 0.92, s * 0.11, 43, s * 0.012); fillStroke('#2b2140', lw);
  ctx.restore();
  }
  if (o.hands !== false) hostoHands(s, talking, lw);
  ctx.restore();
  boxSkip--;
}
// His floating hands. The left one holds the mic.
function hostoHands(s, talking, lw) {
  const h1 = Math.sin(t * 3) * s * 0.05, h2 = Math.sin(t * 3 + 2) * s * (talking ? 0.12 : 0.06);
  ctx.save(); ctx.translate(-s * 0.7, s * 0.02 + h1); ctx.rotate(-0.25);
  if (!puppet('mic', s, -0.2, -0.55, 0.4, 0.75, (z) => hostoMic(z, Math.max(2, z * 0.055)))) hostoMic(s, lw);
  ctx.restore();
  ctx.save(); ctx.translate(s * 0.72, s * 0.1 + h2);
  if (!puppet('hand', s, -0.2, -0.2, 0.4, 0.4, (z) => hostoHand(z, Math.max(2, z * 0.055)))) hostoHand(s, lw);
  ctx.restore();
}
function hostoHand(s, lw) { ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, 7); fillStroke(PAPER, lw); }
function hostoMic(s, lw) {
  wobRect(-s * 0.045, -s * 0.3, s * 0.09, s * 0.4, 44, 1); fillStroke('#55506a', lw * 0.7);
  ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.12, 0, 7); fillStroke('#c9c9d6', lw * 0.8);
  ctx.save(); ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.11, 0, 7); ctx.clip(); ctx.lineWidth = Math.max(1, lw * 0.35); ctx.strokeStyle = INK;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.05, -s * 0.5); ctx.lineTo(i * s * 0.05, -s * 0.22); ctx.moveTo(-s * 0.14, -s * 0.36 + i * s * 0.05); ctx.lineTo(s * 0.14, -s * 0.36 + i * s * 0.05); ctx.stroke(); }
  ctx.restore();
  hostoHand(s, lw);
}

export function drawSoup(x, y, s, glow = true) {
  if (FUNV.sandwich) return drawSandwich(x, y, s, glow);
  const bob = Math.sin(t * 3) * s * 0.08;
  y += bob;
  if (glow) { const g = ctx.createRadialGradient(x, y, 2, x, y, s * 1.3); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 1.3, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(x, y); const ok = puppet('soup', s, -0.55, -0.8, 1.1, 1.5, (z) => soupCan(0, 0, z)); ctx.restore();
  if (!ok) soupCan(x, y, s);
}
function soupCan(x, y, s) {
  boxSkip++;
  wobRect(x - s * 0.4, y - s * 0.55, s * 0.8, s * 1.1, 77, 1.5); fillStroke('#f0c22a', 3);
  wobRect(x - s * 0.4, y - s * 0.15, s * 0.8, s * 0.4, 78, 1); fillStroke('#fff4d6', 2);
  txt('SOUP', x, y + s * 0.05, s * 0.28, '#d9463b', 'center');
  ctx.beginPath(); ctx.ellipse(x, y - s * 0.55, s * 0.4, s * 0.1, 0, 0, 7); fillStroke('#ffe07a', 3);
  boxSkip--;
}
// Hosto's Birthday's cousin: the night Catering ran out of soup. Same prize, two slices of bread.
export function drawSandwich(x, y, s, glow = true) {
  const bob = Math.sin(t * 3) * s * 0.08; y += bob;
  if (glow) { const g = ctx.createRadialGradient(x, y, 2, x, y, s * 1.3); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 1.3, 0, 7); ctx.fill(); }
  boxSkip++;
  const lw = Math.max(2, s * 0.05), slice = (dy, seed) => { ctx.beginPath(); ctx.moveTo(x - s * 0.55, y + dy + s * 0.12); ctx.quadraticCurveTo(x - s * 0.6, y + dy - s * 0.14, x - s * 0.3, y + dy - s * 0.16); ctx.quadraticCurveTo(x, y + dy - s * 0.3, x + s * 0.3, y + dy - s * 0.16); ctx.quadraticCurveTo(x + s * 0.6, y + dy - s * 0.14, x + s * 0.55, y + dy + s * 0.12); ctx.closePath(); fillStroke('#f0c22a', lw); void seed; };
  slice(s * 0.22, 1);
  ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(x - s * 0.55 + i * s * 0.1375, y + s * 0.1 + (i % 2 ? s * 0.08 : 0)); ctx.lineTo(x + s * 0.55, y + s * 0.02); ctx.lineTo(x - s * 0.55, y + s * 0.02); ctx.closePath(); fillStroke('#5bd14a', lw * 0.7);
  wobRect(x - s * 0.52, y - s * 0.08, s * 1.04, s * 0.12, 79, 1); fillStroke('#e8553a', lw * 0.7);
  wobRect(x - s * 0.5, y - s * 0.16, s * 1.0, s * 0.09, 80, 1); fillStroke('#ffe07a', lw * 0.7);
  slice(-s * 0.12, 2);
  boxSkip--;
}
// Zimblort is a side character now: he hangs out in the middle of the board selling deals.
// He is Slone's own character. This is his pixel sprite (assets/originals/zimblort_sheet.png) redrawn in the
// game's wobbly ink: a blue-grey lump, one tall eye, a red tongue that never goes back in, two stub legs.
// (x, y) is where his feet touch the ground. size is how tall and wide he is.
export function drawZimblort(x, y, size) {
  const s = size, bob = Math.sin(t * 2.5) * s * 0.03, lean = Math.sin(t * 1.3) * 0.05, lw = Math.max(2, s * 0.06);
  box('gfx', x - s * 0.45, y - s * 0.95, x + s * 0.45, y, 'zimblort');
  boxSkip++;
  ctx.save();
  ctx.fillStyle = 'rgba(20,8,30,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 1, s * 0.34, s * 0.06, 0, 0, 7); ctx.fill();
  ctx.translate(x, y);
  if (!puppet('zim legs', s, -0.4, -0.3, 0.8, 0.45, (z) => zimLegs(z, Math.max(2, z * 0.06)))) zimLegs(s, lw);
  ctx.translate(0, -s * 0.5 + bob); ctx.rotate(lean);
  const blink = hash(61, Math.floor(t * 0.9)) > 0.9 && (t * 0.9) % 1 < 0.12;
  if (!puppet('zim' + blink, s, -0.6, -0.6, 1.2, 1.2, (z) => zimBody(z, Math.max(2, z * 0.06), blink))) zimBody(s, lw, blink);
  ctx.restore();
  boxSkip--;
}
function zimLegs(s, lw) { for (const d of [-1, 1]) { wobRect(d * s * 0.17 - s * 0.07, -s * 0.16, s * 0.14, s * 0.16, 61 + d, s * 0.012); fillStroke('#4a63a0', lw); } } // two stubs
function zimBody(s, lw, blink) {
  // body: lumpy, a little heavier at the bottom
  wobPath(0, 0, s * 0.4, s * 0.4, 60, 0.05, 20, (a) => 1 + Math.sin(a) * 0.1 + Math.cos(a * 3) * 0.035); fillStroke('#5f7fc0', lw);
  ctx.save(); ctx.translate(-s * 0.16, -s * 0.2); ctx.rotate(-0.5); wobPath(0, 0, s * 0.09, s * 0.05, 62, 0.12, 9); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(); ctx.restore();
  // one tall eye, a little off centre
  if (blink) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(s * 0.0, -s * 0.1); ctx.lineTo(s * 0.18, -s * 0.11); ctx.stroke(); }
  else { wobPath(s * 0.09, -s * 0.1, s * 0.085, s * 0.125, 63, 0.05, 12); fillStroke('#fff', lw * 0.8); wobPath(s * 0.1 + Math.sin(t * 0.7) * s * 0.015, -s * 0.08, s * 0.035, s * 0.06, 64, 0.08, 8); ctx.fillStyle = INK; ctx.fill(); }
  // the tongue
  ctx.lineWidth = lw * 0.8; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-s * 0.02, s * 0.13); ctx.lineTo(s * 0.17, s * 0.12); ctx.stroke();
  wobPath(s * 0.075, s * 0.2 + Math.sin(t * 5) * s * 0.008, s * 0.055, s * 0.085, 65, 0.06, 10); fillStroke('#e8324a', lw * 0.7);
}
// A still picture of Zimblort as an image address, for places that need an <img> (the phone's whack game).
export function zimblortPicture(px = 96) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const old = useCtx(c.getContext('2d')); try { drawZimblort(px / 2, px * 0.97, px * 0.98); } finally { useCtx(old); }
  return c.toDataURL();
}
