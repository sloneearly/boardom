// BOARDOM show kit: the things that make a minigame look like a production instead of a diagram.
// Only the TV uses this. Nothing in here changes a rule: games put what happened in d.ev (see emitter in
// biggames5.js) and the drawing code turns each event into dust, stars, a shout or a shake, once.
//   full(fn)            draw on the whole 1280 x 720 screen from inside a game (games are drawn in a 950-wide stage)
//   events(d, on)       calls on[kind](event) once for every new event in d.ev
//   actor(...)          a blob that leans into its run, stretches when it jumps and can hold a face for a moment
//   spark / pop / pow / ring / drawFx      particles, floating words, comic bursts and shock rings, in stage coordinates
//   crowd(...)          a row of spectators whose eyes and bodies follow a point
//   spot / vignette / glow / sky           light
//   crt(...)            a picture inside an old TV set, with scan lines
//   slam / drawSlam     a word that hits the screen
import { LITE, puppet, still, ctx, t, W, H, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, charById, quiet, S, panel, onDark, posed, keeping } from './draw.js?v=12251415';
import { shake, ease, opts as FXO } from './fx.js?v=12251415';

export const OX = 165;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const colorOf = (p) => charById(p.char).color;
export const full = (fn) => quiet(() => { ctx.save(); ctx.translate(-OX, 0); try { fn(); } finally { ctx.restore(); } });
// A backdrop and what stands still in front of it. On a TV box it is painted three times, kept, and stamped (see still in
// draw.js), so whatever sways or bobs in it takes one of three poses instead of gliding.
export function scene(id, key, x, y, w, h, draw, frames = 3) { if (!keeping()) return draw(); still(id, key, x, y, w, h, () => posed(draw), frames); }
export const calm = () => !!FXO.calm;
export { shake, ease };

// ---------------------------------------------------------------- events
const seenEv = new WeakMap();
export function events(d, on) {
  const list = d && d.ev; if (!list) return;
  let last = seenEv.has(d) ? seenEv.get(d) : -1;
  for (const e of list) if (e.n > last) { last = e.n; if (on[e.k]) { try { on[e.k](e); } catch (err) { console.error(err); } } }
  seenEv.set(d, last);
}

// ---------------------------------------------------------------- what changed since the last frame
// The older games never learned to report events. The TV works out what just happened from their state instead:
// diff() is how much a number moved, rose() is true on the frame something becomes true, chg() on the frame a value changes.
// A value nobody has looked at for over a second starts again from nothing, so a new round never fires old news.
const was = new Map();
const prev = (key, v) => { const o = was.get(key); if (was.size > 3000) was.clear(); was.set(key, { v, t }); return o && t - o.t <= 1.2 && t >= o.t ? o : null; };
export function diff(key, v) { const o = prev(key, v); return o ? v - o.v : 0; }
export const rose = (key, on) => diff(key, on ? 1 : 0) > 0;
export const chg = (key, v) => { const o = prev(key, v); return !!o && o.v !== v; };
// born() is true the first frame a thing is seen: a new shell, a fresh flame. Give it a key that stays the same while the thing lasts.
export const born = (key) => !prev(key, 1);

// Two things that have just come together: bonk('bumper', [[id, x, y], ...], 52, (x, y, a, b) => ...) calls back once per meeting.
export function bonk(ns, list, rad, on) { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (rose(ns + a[0] + '|' + b[0], Math.hypot(a[1] - b[1], a[2] - b[2]) < rad)) on((a[1] + b[1]) / 2, (a[2] + b[2]) / 2, a, b); } }
// Steam coming off something hot: n wisps along a line w wide.
export function steam(x, y, w, n = 4, a = 0.5) { quiet(() => { ctx.lineCap = 'round'; ctx.lineWidth = 4; for (let i = 0; i < n; i++) { const k = (t * 0.5 + i / n + hash(i, 3) * 0.3) % 1, sx = x + (i + 0.5) / n * w + Math.sin(t * 1.3 + i * 2) * 6, sy = y - k * 60; ctx.strokeStyle = `rgba(255,250,240,${(a * Math.sin(k * Math.PI)).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx + 9, sy - 9, sx - 9, sy - 18, sx, sy - 28); ctx.stroke(); } ctx.lineCap = 'butt'; }); }
// The shadow a playfield throws on the set behind it, so the board sits in the room instead of on the picture.
export function lift(x, y, w, h) { quiet(() => { ctx.fillStyle = 'rgba(30,12,50,.22)'; ctx.fillRect(x + 9, y + 12, w, h); }); }

// ---------------------------------------------------------------- actors
const mem = new Map();
const memOf = (key, x, y) => {
  let m = mem.get(key);
  if (!m || t - m.t > 0.6 || t < m.t) { if (mem.size > 300) mem.clear(); m = { x, y, vx: 0, vy: 0, t, mood: '', until: 0, bump: -9 }; mem.set(key, m); }
  return m;
};
// Hold a face for a moment: react('rally' + pid, 'cheer', 1.2). bump makes the blob pop bigger for an instant.
export function react(key, mood, secs = 0.9, bump = true) { const m = mem.get(key); if (m) { m.mood = mood; m.until = t + secs; if (bump) m.bump = t; } }
export function actor(key, x, y, size, cid, o = {}) {
  const m = memOf(key, x, y), dt = Math.max(0.001, t - m.t);
  if (dt > 0.004) { const k = Math.min(1, dt * 10); m.vx += ((x - m.x) / dt - m.vx) * k; m.vy += ((y - m.y) / dt - m.vy) * k; m.x = x; m.y = y; m.t = t; }
  const lean = clamp(m.vx / 700, -0.28, 0.28) * (o.lean == null ? 1 : o.lean), up = clamp(Math.abs(o.vz != null ? o.vz : 0) / 520, 0, 0.22);
  const b = t - m.bump, pop = b < 0.4 ? 1 + 0.22 * Math.exp(-b * 9) * Math.cos(b * 26) : 1;
  const mood = o.mood || (t < m.until ? m.mood : '');
  const run = !o.still && Math.hypot(m.vx, m.vy) > 40 && !up;
  drawBlob(x, y, size * pop, cid, { ...o, mood, rot: (o.rot || 0) + lean, sx: (o.sx || 1) * (1 - up * 0.6), sy: (o.sy || 1) * (1 + up), walk: o.walk != null ? o.walk : run });
  return m;
}

// ---------------------------------------------------------------- particles, words, bursts and rings (stage coordinates)
const parts = [], words = [], pows = [], rings = [];
let fxAt = 0;
const CONF = ['#e8553a', '#f0c22a', '#5bb04a', '#4a6fd1', '#e86fa8', '#8a5bd1', '#3fb0a8'];
export function spark(kind, x, y, n = 10, o = {}) {
  if (LITE.on) n = Math.ceil(n / 2); // a slow machine throws half as much
  const most = LITE.on ? 120 : 500; if (parts.length > most) parts.splice(0, parts.length - most);
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + (Math.random() - 0.5) * (o.spread == null ? 1.2 : o.spread) : Math.random() * 6.283, sp = (o.speed || 240) * (0.35 + Math.random() * 0.85);
    const p = { kind, x: x + (Math.random() - 0.5) * (o.w || 8), y: y + (Math.random() - 0.5) * (o.h || 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: (o.life || 0.7) * (0.6 + Math.random() * 0.7), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, size: (o.size || 8) * (0.6 + Math.random() * 0.8), g: o.g == null ? 700 : o.g, color: o.color || '#ffe08a' };
    if (kind === 'confetti') { p.color = CONF[Math.floor(Math.random() * CONF.length)]; p.g = 260; p.life *= 2.4; }
    if (kind === 'dust' || kind === 'smoke') { p.g = kind === 'smoke' ? -60 : -20; p.vx *= 0.4; p.vy *= 0.3; p.color = o.color || 'rgba(245,232,205,'; }
    if (kind === 'coin') { p.color = '#f0c22a'; p.g = 1000; }
    parts.push(p);
  }
}
export function pop(text, x, y, o = {}) {
  const twin = words.find((w) => w.text === text && Math.abs(w.x - x) < 90 && Math.abs(w.y - y) < 60 && w.age < 0.6); // the same shout twice in one spot is a smear. The first one stays up a little longer
  if (twin) { twin.age = Math.min(twin.age, 0.15); return; }
  words.push({ text, x, y, age: 0, life: o.life || 1.0, size: o.size || 22, color: o.color || '#ffe08a', vy: o.vy == null ? -46 : o.vy, seed: Math.random() * 99 }); if (words.length > 40) words.shift(); }
export function pow(x, y, size = 60, color = '#ffe08a', text = '') { pows.push({ x, y, size, color, text, age: 0, rot: Math.random() * 6 }); if (pows.length > 30) pows.shift(); }
export function ring(x, y, r = 60, color = '#fff4d6', ky = 1) { rings.push({ x, y, r, color, ky, age: 0 }); if (rings.length > 30) rings.shift(); }
export function clearFx() { parts.length = words.length = pows.length = rings.length = slams.length = 0; }
const ONE = { frames: 1 }; // these do not boil
const star = (s, color) => { ctx.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? s * 0.45 : s, a = q * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); fillStroke(color, 2); };
const dot = (s, color) => { ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, 7); fillStroke(color, 1.5); };
const burst = (s, color, cut) => {
  ctx.beginPath(); for (let q = 0; q < 18; q++) { const rr = q % 2 ? s * 0.48 : s * (0.86 + hash(q, cut) * 0.3), a = q * Math.PI / 9; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); fillStroke(color, 4);
  ctx.beginPath(); for (let q = 0; q < 18; q++) { const rr = (q % 2 ? s * 0.3 : s * 0.55), a = q * Math.PI / 9 + 0.17; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#fffbe6'; ctx.fill();
};
// Draws everything above and moves it on. A game calls it once, last (or between its layers with what = 'under').
export function drawFx() {
  const dt = clamp(t - fxAt, 0, 0.1); fxAt = t;
  quiet(() => {
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.age += dt; const k = r.age / 0.45; if (k >= 1) { rings.splice(i, 1); continue; } ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * ease.outCubic(k), r.r * ease.outCubic(k) * r.ky, 0, 0, 7); ctx.strokeStyle = r.color; ctx.lineWidth = 7 * (1 - k) + 1; ctx.stroke(); ctx.globalAlpha = 1; }
    for (let i = pows.length - 1; i >= 0; i--) {
      const p = pows[i]; p.age += dt; const k = p.age / 0.34; if (k >= 1) { pows.splice(i, 1); continue; }
      const s = p.size * 0.6 * (0.5 + 0.7 * ease.outBack(Math.min(1, k * 1.6))); // about as wide as the blob it hits. Any bigger and people lose themselves behind it
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      const cut = Math.floor(p.rot); if (!puppet(`pow|${p.color}|${cut}`, s, -1.3, -1.3, 2.6, 2.6, (r) => burst(r, p.color, cut), ONE)) burst(s, p.color, cut);
      ctx.restore(); if (p.text) { ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; txt(p.text, p.x, p.y + 2, p.size * 0.36, INK, 'center'); } ctx.globalAlpha = 1;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt; if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const k = p.age / p.life;
      if (p.kind === 'dust' || p.kind === 'smoke') { ctx.fillStyle = p.color + (0.6 * (1 - k)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + k * 1.3), 0, 7); ctx.fill(); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      if (p.kind === 'star') { if (!puppet('star|' + p.color, p.size, -1.4, -1.4, 2.8, 2.8, (r) => star(r, p.color), ONE)) star(p.size, p.color); }
      else if (p.kind === 'coin') { ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * Math.abs(Math.cos(p.rot * 2)) + 1, 0, 0, 7); fillStroke(p.color, 2); }
      else if (p.kind === 'line') { ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.rotate(-p.rot + Math.atan2(p.vy, p.vx)); ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0); ctx.stroke(); ctx.lineCap = 'butt'; }
      else if (p.kind === 'drop') { if (!puppet('drop|' + p.color, p.size, -0.8, -0.8, 1.6, 1.6, (r) => dot(r, p.color), ONE)) dot(p.size, p.color); }
      else { ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); if (p.kind !== 'confetti') { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); } }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i]; w.age += dt; if (w.age >= w.life) { words.splice(i, 1); continue; }
      const k = w.age / w.life, s = w.size * (0.6 + 0.4 * ease.outBack(Math.min(1, k * 5)));
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; txt(w.text, w.x, w.y + w.vy * w.age, s, w.color, 'center', Math.max(4, s * 0.22)); ctx.globalAlpha = 1;
    }
  });
}

// ---------------------------------------------------------------- a word that hits the screen
const slams = [];
export function slam(text, o = {}) { slams.length = 0; slams.push({ text, age: 0, life: o.life || 1.3, color: o.color || '#ffe08a', size: o.size || 92, y: o.y || 330, sub: o.sub || '', x: o.x || 475 }); if (o.shake !== 0) shake(o.shake || 0.35); }
let slamAt = 0;
export function drawSlam() {
  const dt = clamp(t - slamAt, 0, 0.1); slamAt = t;
  for (let i = slams.length - 1; i >= 0; i--) {
    const s = slams[i]; s.age += dt; if (s.age >= s.life) { slams.splice(i, 1); continue; }
    const k = s.age / s.life, sc = s.age < 0.18 ? 2.6 - 1.6 * ease.outCubic(s.age / 0.18) : 1 + 0.03 * Math.sin(t * 9), a = k > 0.8 ? (1 - k) / 0.2 : 1;
    quiet(() => { ctx.globalAlpha = a; wobText(s.text, s.x, s.y, s.size * sc, s.color, Math.max(8, s.size * 0.13), 3, 900); if (s.sub) txt(s.sub, s.x, s.y + s.size * 0.62, 24, '#fff4d6', 'center', 6); ctx.globalAlpha = 1; });
  }
}

// ---------------------------------------------------------------- light
export function sky(y0, y1, stops, x0 = 0, x1 = W) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
export function glow(x, y, r, color, a = 0.6) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
// a cone of light from a lamp at (x0, y0) to a pool on the floor at (x, y)
export function spot(x0, y0, x, y, rx, ry, color = 'rgba(255,244,200,', a = 0.22) {
  const g = ctx.createLinearGradient(x0, y0, x, y); g.addColorStop(0, color + a + ')'); g.addColorStop(1, color + a * 0.25 + ')');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 - 8, y0); ctx.lineTo(x0 + 8, y0); ctx.lineTo(x + rx, y); ctx.lineTo(x - rx, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color + a * 0.9 + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
}
export function vignette(a = 0.45, x0 = 0, y0 = 0, w = W, h = H) { const g = ctx.createRadialGradient(x0 + w / 2, y0 + h / 2, Math.min(w, h) * 0.42, x0 + w / 2, y0 + h / 2, Math.max(w, h) * 0.74); g.addColorStop(0, 'rgba(10,4,24,0)'); g.addColorStop(1, `rgba(10,4,24,${a})`); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h); }

// ---------------------------------------------------------------- the crowd
// Who sits in the stands: the people in the room who are not playing first, then blobs nobody picked.
export function spectators(ps, n) {
  const playing = new Set(ps.map((p) => p.char)), out = [];
  for (const p of (S && S.players) || []) if (!ps.some((q) => q.id === p.id)) { out.push({ char: p.char, name: p.name, real: true }); playing.add(p.char); }
  const rest = ((S && S.characters) || []).filter((c) => !playing.has(c.id));
  for (let i = 0; out.length < n && rest.length; i++) out.push({ char: rest[(i * 7 + 3) % rest.length].id });
  return out.slice(0, n);
}
// One spectator. look = [x, y] in stage coordinates: the eyes go there and the body leans after them.
// mood: '' | 'cheer' | 'shock' | 'sad'. Each one is a little out of step with the next (i).
export function fan(i, x, y, size, cid, look, mood = '', o = {}) {
  const dx = look ? clamp((look[0] - x) / 260, -1, 1) : 0, dy = look ? clamp((look[1] - (y - size * 0.6)) / 220, -1, 1) : 0;
  const lag = Math.sin(t * 2.1 + i * 1.7) * 0.03, hop = mood === 'cheer' ? Math.abs(Math.sin(t * 9 + i * 1.3)) * size * 0.28 : 0;
  drawBlob(x + dx * size * 0.1, y - hop, size, cid, { look: [dx, dy * 0.6], rot: dx * 0.2 + lag, mood: mood === 'shock' ? 'shock' : mood === 'cheer' ? 'cheer' : mood === 'sad' ? 'sad' : '', ...o });
}

// ---------------------------------------------------------------- an old TV set with a picture in it
// inner(w, h) draws the picture with (0, 0) at the screen's top left. label goes on the plate under the screen.
export function crt(x, y, w, h, inner, o = {}) {
  const pad = 12, seed = o.seed || 1, col = o.color || '#5a4a3a';
  quiet(() => {
    // legs, the box, the antenna
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    if (o.antenna !== false) { ctx.beginPath(); ctx.moveTo(x + w * 0.42, y - pad); ctx.lineTo(x + w * 0.22, y - pad - 34); ctx.moveTo(x + w * 0.58, y - pad); ctx.lineTo(x + w * 0.8, y - pad - 30); ctx.stroke(); for (const [ax, ay] of [[0.22, 34], [0.8, 30]]) { ctx.beginPath(); ctx.arc(x + w * ax, y - pad - ay, 4, 0, 7); fillStroke('#d9463b', 3); } }
    ctx.lineCap = 'butt';
    wobRect(x - pad, y - pad, w + pad * 2, h + pad * 2 + 26, 930 + seed, 2); fillStroke(col, 5);
    wobRect(x - 4, y - 4, w + 8, h + 8, 940 + seed, 1); fillStroke('#17121f', 4);
    ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 10) : ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x, y);
    try { inner(w, h); } catch (e) { console.error(e); }
    // the tube: scan lines, a band that rolls down, dark corners and a shine
    ctx.fillStyle = 'rgba(8,4,20,.16)'; for (let ly = 0; ly < h; ly += 3) ctx.fillRect(0, ly, w, 1);
    const by = ((t * 46) % (h + 60)) - 30; const bg = ctx.createLinearGradient(0, by - 26, 0, by + 26); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(0.5, 'rgba(255,255,255,.07)'); bg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bg; ctx.fillRect(0, by - 26, w, 52);
    ctx.fillStyle = 'rgba(120,255,200,.04)'; ctx.fillRect(0, 0, w, h);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.beginPath(); ctx.ellipse(w * 0.26, h * 0.2, w * 0.2, h * 0.09, -0.5, 0, 7); ctx.fill();
    if (o.live) { if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(14, 14, 5, 0, 7); ctx.fill(); } ctx.font = '12px VCR, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff4d6'; ctx.fillText(o.live, 24, 18); }
    ctx.restore();
    // the plate and two knobs
    if (o.label) { wobRect(x - 2, y + h + 9, w - 44, 22, 950 + seed, 1); fillStroke(o.plate || PAPER, 3); }
    for (const kx of [w - 30, w - 10]) { ctx.beginPath(); ctx.arc(x + kx, y + h + 20, 7, 0, 7); fillStroke('#2a2233', 3); }
  });
  if (o.label) txtFit(o.label, x + (w - 44) / 2 - 2, y + h + 21, w - 56, 15, o.ink || INK, 'center');
}

// ---------------------------------------------------------------- the score cards along the bottom
// One card a player: face, name, score. The number jumps when it goes up. hi: whose card is lit. dim(p): out, so greyed.
const cardAt = {};
export function strip(ps, val, y = 606, hi = null, dim = null) {
  const n = ps.length, bw = Math.min(190, 1180 / n), h = 50, x0 = 475 - (n * bw) / 2;
  ps.forEach((p, i) => {
    const x = x0 + i * bw, off = !!(dim && dim(p)), v = String(val(p)), num = Number(v);
    if (v !== '' && !Number.isNaN(num) && diff('strip' + p.id, num) > 0) { cardAt[p.id] = t; spark('star', x + bw - 22, y + 32, 4, { speed: 160, size: 6 }); }
    const age = t - (cardAt[p.id] == null || t < cardAt[p.id] ? -9 : cardAt[p.id]), sc = age < 0.4 ? 1 + 0.5 * Math.exp(-age * 9) * Math.abs(Math.cos(age * 18)) : 1;
    quiet(() => still('card' + p.id, `${p.char}|${p.id === hi}|${off}`, x - 2, y - 6, bw + 4, h + 12, () => { wobRect(x + 3, y, bw - 6, h, 40 + i, 1.5); fillStroke(p.id === hi ? '#ffe08a' : off ? '#d8cdb8' : PAPER, 4); if (off) ctx.globalAlpha = 0.5; drawBlob(x + 28, y + h - 5, 36, p.char, { mood: off ? 'sad' : '', noShadow: true }); ctx.globalAlpha = 1; }));
    txtFit(p.name, x + 51, y + 15, bw - 60, 15, off ? '#8a7a68' : INK); txt(v, x + bw - 12, y + 34, (v.length > 4 ? 17 : 22) * sc, off ? '#8a7a68' : v === 'BLUE' ? '#4a6fd1' : '#d9463b', 'right');
  });
}

// ---------------------------------------------------------------- small pieces of set
export function cone(x, y, s = 1) { quiet(() => { ctx.beginPath(); ctx.moveTo(x - 11 * s, y); ctx.lineTo(x - 3 * s, y - 26 * s); ctx.lineTo(x + 3 * s, y - 26 * s); ctx.lineTo(x + 11 * s, y); ctx.closePath(); fillStroke('#f0803a', 3); ctx.fillStyle = '#fff4d6'; ctx.fillRect(x - 6.5 * s, y - 15 * s, 13 * s, 5 * s); wobRect(x - 14 * s, y - 2 * s, 28 * s, 6 * s, 960, 1); fillStroke('#f0803a', 3); }); }
// A light stand, the kind every film set has: three legs, a pole and a lamp head that can point somewhere.
export function cstand(x, y, h, on = true, dir = 1) {
  quiet(() => {
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.moveTo(x, y - 8); ctx.lineTo(x - 18, y + 6); ctx.moveTo(x, y - 8); ctx.lineTo(x + 18, y + 6); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.save(); ctx.translate(x, y - h); ctx.rotate(dir * 0.5); wobRect(-16, -14, 34, 28, 961, 1); fillStroke('#2a2233', 4); ctx.fillStyle = on ? '#fff3a8' : '#6a6480'; ctx.fillRect(dir > 0 ? 14 : -18, -11, 5, 22); ctx.restore();
  });
}
export function crate(x, y, w, h, fill = '#c98a4a', seed = 1) { quiet(() => { wobRect(x, y, w, h, 962 + seed, 2); fillStroke(fill, 4); ctx.strokeStyle = 'rgba(42,22,12,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + w - 4, y + h - 4); ctx.moveTo(x + w - 4, y + 4); ctx.lineTo(x + 4, y + h - 4); ctx.stroke(); }); }
// A plain name tag. The plate is as wide as the words.
export function tagAt(s, x, y, size = 14, fill = PAPER, col = INK) { quiet(() => { ctx.font = `${size}px VCR, monospace`; const w = ctx.measureText(s).width + 14; wobRect(x - w / 2, y - size * 0.72, w, size * 1.44, 963, 1); fillStroke(fill, 2.5); }); txt(s, x, y + 1, size, col, 'center'); }
// The game's name and a clock, for games that paint the whole screen and cover the usual ones.
export function marquee(name, color, sub) {
  ctx.font = '22px VCR, monospace'; const w = Math.max(260, ctx.measureText(name).width + 70);
  const sign = () => { wobRect(475 - w / 2, 64, w, 38, 970, 2); fillStroke('#2a1b52', 5); for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(475 - w / 2 + 14 + i * ((w - 28) / 8), 64, 4, 0, 7); ctx.fillStyle = (i + Math.floor(t * 3)) % 3 ? '#8a6a3a' : '#ffe08a'; ctx.fill(); } };
  quiet(() => still('marquee' + Math.floor(t * 3) % 3, name, 465 - w / 2, 54, w + 20, 58, sign, 1));
  txt(name, 475, 85, 22, onDark(color), 'center');
  if (sub) txt(sub, 475, 116, 16, '#fff4d6', 'center', 4);
}
export { drawHosto, panel };
