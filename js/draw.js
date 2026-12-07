// BOARDOM drawing kit: the canvas, the wobbly hand-drawn primitives, text, and the characters.
// Everything is drawn in a fixed 1280x720 space and scaled to the window.
// t (seconds) and S (game state) are live values that tv.js refreshes every frame.

export const W = 1280, H = 720;
export const cv = document.getElementById('c') || document.createElement('canvas');
export let ctx = cv.getContext('2d');
// Point the drawing kit at another canvas for a moment (phones use this to make character sprites).
export function useCtx(c) { const old = ctx; ctx = c; return old; }
export const INK = '#2a160c', CREAM = '#fbe8c8', PAPER = '#fffaf0';

export let t = 0, S = null, scale = 1, offX = 0, offY = 0;
// What each blob is wearing, by character id. Players pick an accessory in the lobby; without one, a blob wears its own.
let HATS = {};
export function setHats(map) { HATS = map || {}; }
export function setFrame(time, state) { t = time; S = state; if (state && state.players && state.players.length) { HATS = {}; for (const p of state.players) if (p.char && p.hat) HATS[p.char] = p.hat; } }
export function setScale(s, x, y) { scale = s; offX = x; offY = y; }

const zimImg = new Image(); zimImg.src = new URL('../assets/zimblort_sheet.png', import.meta.url).href;

// ---------------------------------------------------------------- layout checker
// When window.__collect is on, every piece of text and every character records its box,
// so a test can prove nothing overlaps (see test/shots.py).
export const BOXES = []; let boxSkip = 0;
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
export function txt(s, x, y, size = 24, color = INK, align = 'left', outline = 0, oc = INK) {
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
// o.walk plays the 2-frame walk: the blob rocks back and forth.
export function drawBlob(x, y, s, cid, o = {}) {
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
  // mouth: an open grin with the tongue inside it, so the tongue is part of the face
  const my = cy + ry * 0.27, mw = s * 0.15, mh = s * 0.17;
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineJoin = 'round';
  if (o.mood === 'sad') { ctx.beginPath(); ctx.arc(x, my + s * 0.16, s * 0.11, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else {
    const mouth = () => { ctx.beginPath(); ctx.moveTo(x - mw, my); ctx.quadraticCurveTo(x, my + s * 0.04, x + mw, my); ctx.bezierCurveTo(x + mw * 0.95, my + mh * 1.15, x - mw * 0.95, my + mh * 1.15, x - mw, my); ctx.closePath(); };
    mouth(); ctx.fillStyle = '#4a1020'; ctx.fill();
    ctx.save(); mouth(); ctx.clip(); ctx.fillStyle = '#e8324a'; ctx.beginPath(); ctx.ellipse(x + s * 0.02, my + mh * 0.95, mw * 0.6, mh * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    mouth(); ctx.stroke();
  }
  drawHat(o.hat || HATS[cid] || c.hat, x, cy - ry * (fn ? fn(-Math.PI / 2) : 1) + s * 0.015, s, seed); // pear, bean and square bodies are lower at the top than a round one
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
  if (h === 'propeller') { wobRect(x - s * 0.2, y - s * 0.12, s * 0.4, s * 0.14, seed, 1); fillStroke('#e8553a', ctx.lineWidth); const a = t * 15; ctx.beginPath(); ctx.ellipse(x, y - s * 0.17, Math.abs(Math.cos(a)) * s * 0.3 + 2, s * 0.04, 0, 0, 7); fillStroke('#f0b429', ctx.lineWidth); }
}

// Hosto Mosto, the host. Floats in the air. Comically large top hat, curly mustache,
// bow tie, floating hands, microphone. (x, y) is the middle of his body.
export function drawHosto(x, y, s, talking) {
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

export function drawSoup(x, y, s, glow = true) {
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
export function drawZimblort(x, y, size) {
  if (!zimImg.complete || !zimImg.naturalWidth) return;
  const fr = Math.floor(t * 3) % 4;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(zimImg, fr * 24, 0, 24, 24, x - size / 2, y - size + Math.sin(t * 2.5) * 3, size, size);
  ctx.imageSmoothingEnabled = true;
}

