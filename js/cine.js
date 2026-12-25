// The camera kit for the opening. The rest of the game is drawn flat; the opening is filmed.
//   camera    a real one: a place, a point it looks at, a lens. Sets are built once in 3D and shot from any angle
//   poly      a flat shape in the set, drawn in the same wobbly ink, lit by the lights in the scene
//   sprite    a character drawn flat and then shaded like a cel: a hard shadow on the side away from the light,
//             a bright edge on the side that faces it
//   glove     Hosto's floating hands, with poses
// Nothing in here knows about the story. tv_opening.js has the shots.
import { ctx, W, H, t, INK, PAPER, hash, boil, useCtx, wobPath, wobRect, fillStroke, drawBlob } from './draw.js?v=12251415';

// ---------------------------------------------------------------- vectors
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- the camera
export const cam = { p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], fl: 900, near: 14, ox: 0, oy: 0 };
// pos: where the camera is. look: the point in the middle of the picture. fov: the lens, in degrees top to bottom.
// roll: tilts the horizon (a Dutch angle), in radians.
export function setCam(pos, look, fov = 50, roll = 0) {
  const f = norm(sub(look, pos)); let r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r2 = add(mul(r, c), mul(u, s)); u = add(mul(u, c), mul(r, -s)); r = r2; }
  cam.p = pos; cam.f = f; cam.r = r; cam.u = u; cam.fl = (H / 2) / Math.tan(fov * Math.PI / 360); cam.ox = 0; cam.oy = 0;
}
export function nudge(x, y) { cam.ox = x; cam.oy = y; } // slide the whole picture (a knock on the lens)
export const view = (p) => { const d = sub(p, cam.p); return [dot(d, cam.r), dot(d, cam.u), dot(d, cam.f)]; };
// A point in the set to a point on the screen: [x, y, k, depth]. k is how many pixels one unit is there. null = behind the lens
export function P(p) {
  const v = view(p); if (v[2] < cam.near) return null;
  const k = cam.fl / v[2]; return [W / 2 + cam.ox + v[0] * k, H / 2 + cam.oy - v[1] * k, k, v[2]];
}
export const depth = (p) => dot(sub(p, cam.p), cam.f);
export const facing = (n, at) => dot(n, sub(cam.p, at)) > 0; // can the camera see the front of a wall at this point?
function clipNear(v) { // cut a shape off where it goes behind the lens
  const out = [], n = cam.near;
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length], ia = a[2] >= n, ib = b[2] >= n;
    if (ia) out.push(a);
    if (ia !== ib) { const k = (n - a[2]) / (b[2] - a[2]); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k), n]); }
  }
  return out;
}

// ---------------------------------------------------------------- light
// One soft light for everything (amb), and point lights with a colour: the TV, a lamp, a spotlight.
// lite: a slow computer. No cel shading, no grain: everything is drawn straight on (tv_front.js turns this on by itself).
export const LIGHT = { amb: [0.3, 0.34, 0.5], pts: [], calm: false, lite: false };
export function setLight(amb, pts = []) { LIGHT.amb = amb; LIGHT.pts = pts; }
const hexCache = {};
export function rgb(hex) {
  if (hexCache[hex]) return hexCache[hex];
  const n = parseInt(hex.slice(1), 16); return (hexCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
}
export const css = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
// How much light lands on a surface at p that faces along n. Stepped, so it reads as painted and not airbrushed.
export function lightAt(p, n) {
  const m = [LIGHT.amb[0], LIGHT.amb[1], LIGHT.amb[2]];
  for (const L of LIGHT.pts) {
    if (L.i <= 0) continue;
    const d = sub(L.p, p), dist = len(d), fall = 1 / (1 + (dist / L.range) * (dist / L.range));
    let k = n ? (dot(d, n) / (dist || 1)) * 0.75 + 0.25 : 1; if (k <= 0) continue;
    k = Math.round(k * fall * L.i * 5) / 5; // five steps of light
    m[0] += L.c[0] * k; m[1] += L.c[1] * k; m[2] += L.c[2] * k;
  }
  return m;
}
export function lit(hex, p, n) {
  const c = rgb(hex), m = lightAt(p, n);
  return css([Math.min(255, c[0] * m[0]), Math.min(255, c[1] * m[1]), Math.min(255, c[2] * m[2])]);
}

// ---------------------------------------------------------------- shapes in the set
const mid = (pts) => { const c = [0, 0, 0]; for (const p of pts) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; } return mul(c, 1 / pts.length); };
// Thick lines up close, thin far away, never hairline: w is the width in set units.
export const ink = (p, w = 1.2) => { const q = P(p); return q ? clamp(w * q[2], 1.5, 12) : 2; };
function trace(v, seed, wob) {
  const f = boil(); ctx.beginPath();
  for (let i = 0; i < v.length; i++) {
    const k = cam.fl / v[i][2], j = wob ? Math.min(wob, wob * k) : 0;
    const x = W / 2 + cam.ox + v[i][0] * k + (j ? (hash(seed, i, f) - 0.5) * 2 * j : 0), y = H / 2 + cam.oy - v[i][1] * k + (j ? (hash(seed, i + 31, f) - 0.5) * 2 * j : 0);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
}
// pts: corners in the set. fill: a colour (already lit, or pass o.lit with a base colour to light it here).
// o.lw 0 = no outline. o.wob = how much the corners shake. o.n = which way it faces (worked out if left off).
export function poly(pts, fill, o = {}) {
  const v = clipNear(pts.map(view)); if (v.length < 3) return false;
  trace(v, o.seed || 1, o.wob == null ? 1.4 : o.wob); ctx.closePath();
  if (o.lit) { const c = mid(pts), n = o.n || norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); fill = lit(o.lit, c, facing(n, c) ? n : mul(n, -1)); }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (o.lw !== 0) { ctx.lineWidth = o.lw || ink(mid(pts)); ctx.strokeStyle = o.stroke || INK; ctx.lineJoin = 'round'; ctx.stroke(); }
  return true;
}
export function line3(a, b, lw, color = INK, o = {}) {
  let va = view(a), vb = view(b); const n = cam.near;
  if (va[2] < n && vb[2] < n) return;
  if (va[2] < n) va = mix3(va, vb, (n - va[2]) / (vb[2] - va[2])); else if (vb[2] < n) vb = mix3(vb, va, (n - vb[2]) / (va[2] - vb[2]));
  const ka = cam.fl / va[2], kb = cam.fl / vb[2];
  ctx.beginPath(); ctx.moveTo(W / 2 + cam.ox + va[0] * ka, H / 2 + cam.oy - va[1] * ka); ctx.lineTo(W / 2 + cam.ox + vb[0] * kb, H / 2 + cam.oy - vb[1] * kb);
  ctx.lineWidth = lw || 3; ctx.strokeStyle = color; ctx.lineCap = o.cap || 'round'; ctx.stroke(); ctx.lineCap = 'butt';
}
// A box: where its middle sits on the floor (x, z), how high its bottom is, its size, and how far it is turned (yaw).
// col: one colour, or { top, side, front }. Only the faces the camera can see are drawn. Returns a helper that turns
// a point in the box's own space (x across, y up, z out of the front) into a point in the set, for details on a face.
export function box3(cx, y0, cz, w, h, d, col, o = {}) {
  const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0);
  const at = (x, y, z) => [cx + x * c + z * s, y0 + y, cz - x * s + z * c];
  const C = typeof col === 'string' ? { top: col, side: col, front: col } : col;
  const hw = w / 2, hd = d / 2;
  const faces = [
    [[-hw, 0, hd], [hw, 0, hd], [hw, h, hd], [-hw, h, hd], [0, 0, 1], C.front],
    [[hw, 0, -hd], [-hw, 0, -hd], [-hw, h, -hd], [hw, h, -hd], [0, 0, -1], C.back || C.front],
    [[hw, 0, hd], [hw, 0, -hd], [hw, h, -hd], [hw, h, hd], [1, 0, 0], C.side],
    [[-hw, 0, -hd], [-hw, 0, hd], [-hw, h, hd], [-hw, h, -hd], [-1, 0, 0], C.side],
    [[-hw, h, hd], [hw, h, hd], [hw, h, -hd], [-hw, h, -hd], [0, 1, 0], C.top],
    [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], [0, -1, 0], C.side],
  ];
  faces.forEach(([a, b, cc, dd, n, color], i) => {
    const pts = [at(...a), at(...b), at(...cc), at(...dd)], nw = [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], m = mid(pts);
    if (!facing(nw, m)) return;
    poly(pts, o.flat ? color : lit(color, m, nw), { seed: (o.seed || 7) + i * 13, lw: o.lw, wob: o.wob, stroke: o.stroke });
  });
  at.front = facing([s, 0, c], at(0, h / 2, hd)); at.back = facing([-s, 0, -c], at(0, h / 2, -hd));
  at.right = facing([c, 0, -s], at(hw, h / 2, 0)); at.left = facing([-c, 0, s], at(-hw, h / 2, 0)); at.top = cam.p[1] > y0 + h;
  return at;
}
// Draw flat art on a tilted surface (a TV screen, a rug, a pool of light on the floor). o = one corner, ux and vy = the
// two edges that leave it (w and h units long). fn then draws in a w x h box as if it were flat on.
// Good for small or nearly square-on surfaces; a big surface seen at a steep angle should be built from poly().
export function onPlane(o, ux, vy, w, h, fn, clip = true) {
  const a = P(o), b = P(add(o, ux)), c = P(add(o, vy)), d = P(add(add(o, ux), vy)); if (!a || !b || !c || !d) return false;
  ctx.save();
  if (clip) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(c[0], c[1]); ctx.closePath(); ctx.clip(); }
  // the far edge is shorter than the near one; split the difference so the art sits in the middle of the true shape
  const bx = (b[0] - a[0] + d[0] - c[0]) / 2, by = (b[1] - a[1] + d[1] - c[1]) / 2, cx = (c[0] - a[0] + d[0] - b[0]) / 2, cy = (c[1] - a[1] + d[1] - b[1]) / 2;
  const mx = (a[0] + b[0] + c[0] + d[0]) / 4, my = (a[1] + b[1] + c[1] + d[1]) / 4;
  ctx.transform(bx / w, by / w, cx / h, cy / h, mx - bx / 2 - cx / 2, my - by / 2 - cy / 2);
  fn(Math.hypot(bx, by) / w); ctx.restore(); return true;
}
// A pool of light (or shadow) lying on a flat surface, soft at the edge. c = middle, ux and vz = half-size along two axes.
export function pool(c, ux, vz, color, a, steps = 7, mode = 'lighter') {
  ctx.save(); ctx.globalCompositeOperation = mode; ctx.fillStyle = css(rgb(color), a / steps * 1.35);
  for (let i = 0; i < steps; i++) {
    const k = 1 - (i / steps) * 0.86, pts = [];
    for (let j = 0; j < 20; j++) { const an = j / 20 * Math.PI * 2; pts.push(add(c, add(mul(ux, Math.cos(an) * k), mul(vz, Math.sin(an) * k)))); }
    const v = clipNear(pts.map(view)); if (v.length < 3) continue;
    trace(v, 0, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- a painter's list
// Things in a shot are added with where they stand, then drawn far to near.
let list = [];
export function begin() { list = []; }
export function put(at, fn, bias = 0) { const d = depth(at); if (d > cam.near * 0.5 || bias > 1e5) list.push([d + bias, fn]); }
export function flush() { list.sort((a, b) => b[0] - a[0]); for (const [, fn] of list) fn(); list = []; }

// ---------------------------------------------------------------- cel-shaded sprites
// Draw something flat into its own little canvas, shade it there, and stamp that on the picture.
// The little canvas is kept and only redrawn twelve times a second (characters move "on twos", like drawn animation,
// while the camera stays smooth). That also keeps the work down: a frame is mostly stamping.
const KEPT = new Map();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// key: a name for this thing, the same every frame. (x, y) on the screen is where the art's own (0, 0) lands. The art
// must stay inside a box w wide and h high with its (0, 0) at (ax, ay) from the box's top left. L (the light):
//   dark 0..1     how far the whole thing sinks into the night colour (tint)
//   dir [x, y]    which way the light comes from on the screen (points at the light)
//   shade 0..1    strength of the hard shadow on the far side,  shadeW = how wide it is (in art units)
//   rim           colour of the bright edge on the lit side,  rimW, rimA
//   back true     the light is behind it: the bright edge goes all the way round
//   alpha         see-through.   live true = redraw every frame (something changing shape fast)
export function sprite(key, x, y, w, h, ax, ay, draw, L = null) {
  if (!L || LIGHT.lite) { ctx.save(); ctx.translate(x, y); if (L && L.alpha != null) ctx.globalAlpha = L.alpha; draw(); ctx.restore(); return; }
  const m = ctx.getTransform(), k0 = Math.hypot(m.a, m.b); // how big the art ends up on the real canvas
  // as sharp as the screen, but a very big close-up is kept to about 1500 pixels a side and stretched the rest of the way
  const k = Math.min(clamp(k0 * (L.res || 1), 0.35, 2.5), 1500 / Math.max(w, h)), pw = Math.ceil(w * k) + 2, ph = Math.ceil(h * k) + 2;
  if (pw > 2400 || ph > 2400 || pw < 3 || ph < 3) { ctx.save(); ctx.translate(x, y); draw(); ctx.restore(); return; }
  // twelve drawings a second; eight for something that fills the screen
  let e = KEPT.get(key); const tick = Math.floor(t * (pw * ph > 500000 ? 8 : 12) + hash(key.length, key.charCodeAt(0), key.charCodeAt(key.length - 1)) * 0.99);
  const misfit = !e || e.c.width < pw || e.c.height < ph || e.c.width > pw * 1.7 + 40 || e.c.height > ph * 1.7 + 40; // too small, or far too big (a close-up has ended)
  const stale = misfit || L.live || e.tick !== tick || Math.abs(e.w / e.h - w / h) > 0.01 || Math.abs(e.ax / e.w - ax / w) > 0.01 || Math.abs(e.ay / e.h - ay / h) > 0.01 || e.back !== !!L.back;
  if (stale) {
    if (misfit) { const c = mk(Math.ceil(pw * 1.15), Math.ceil(ph * 1.15)), r = mk(c.width, c.height); e = { c, g: c.getContext('2d'), r, rg: r.getContext('2d') }; KEPT.set(key, e); }
    Object.assign(e, { tick, w, h, ax, ay, pw, ph, back: !!L.back });
    const x0 = e.g, c0 = e.c, x1 = e.rg;
    x0.setTransform(1, 0, 0, 1, 0, 0); x0.globalCompositeOperation = 'source-over'; x0.globalAlpha = 1; x0.clearRect(0, 0, c0.width, c0.height);
    x0.setTransform(k, 0, 0, k, ax * k + 1, ay * k + 1);
    const old = useCtx(x0); try { draw(); } finally { useCtx(old); }
    x0.setTransform(1, 0, 0, 1, 0, 0);
    const tint = L.tint || '#0a1030', dir = L.dir || [0, -1], edge = L.shade || L.rim;
    if (edge) {
      // Keep a clean copy of the middle of the shape: what is left when the shape is slid a little towards the light
      // and a little away from it (or, lit from behind, shrunk). The band round the outside is what gets painted.
      const sw = (L.shade ? L.shadeW || w * 0.07 : 0) * k, rw = (L.rim ? L.rimW || w * 0.025 : 0) * k;
      // (everything is kept inside the part of the canvas in use, and moved by whole pixels: both matter for speed)
      x1.setTransform(1, 0, 0, 1, 0, 0); x1.globalCompositeOperation = 'source-over'; x1.globalAlpha = 1; x1.clearRect(0, 0, e.r.width, e.r.height);
      x1.save(); x1.beginPath(); x1.rect(0, 0, pw, ph); x1.clip(); x1.drawImage(c0, 0, 0, pw, ph, 0, 0, pw, ph);
      x1.globalCompositeOperation = 'destination-in';
      if (L.back) { const q = Math.round(rw); x1.drawImage(c0, 0, 0, pw, ph, q, q, pw - 2 * q, ph - 2 * q); }
      else { if (sw) { const dx = Math.round(dir[0] * sw), dy = Math.round(dir[1] * sw); x1.drawImage(c0, 0, 0, pw, ph, dx, dy, pw, ph); } if (rw) { const dx = -Math.round(dir[0] * rw), dy = -Math.round(dir[1] * rw); x1.drawImage(c0, 0, 0, pw, ph, dx, dy, pw, ph); } }
      x1.restore();
      if (L.dark) { x1.globalCompositeOperation = 'source-atop'; x1.globalAlpha = L.dark; x1.fillStyle = tint; x1.fillRect(0, 0, pw, ph); x1.globalAlpha = 1; }
      // paint the whole shape: dark on the far side, the light's colour on the near side
      x0.globalCompositeOperation = 'source-atop';
      const dk = rgb(tint), lc = rgb(L.rim || '#ffffff'), ra = L.rim ? (L.rimA == null ? 0.8 : L.rimA) : 0, da = Math.max(L.shade || 0, L.dark || 0);
      if (L.back) x0.fillStyle = css(lc, ra);
      else { const cx = pw / 2, cy = ph / 2, R = Math.max(pw, ph) * 0.5, g = x0.createLinearGradient(cx - dir[0] * R, cy - dir[1] * R, cx + dir[0] * R, cy + dir[1] * R); g.addColorStop(0, css(dk, da)); g.addColorStop(0.42, css(dk, da)); g.addColorStop(0.5, css(dk, (L.dark || 0) * 0.6)); g.addColorStop(0.58, css(lc, ra)); g.addColorStop(1, css(lc, ra)); x0.fillStyle = g; }
      x0.fillRect(0, 0, pw, ph);
      x0.globalCompositeOperation = 'source-over'; x0.drawImage(e.r, 0, 0, pw, ph, 0, 0, pw, ph);
    } else if (L.dark) { x0.globalCompositeOperation = 'source-atop'; x0.globalAlpha = L.dark; x0.fillStyle = tint; x0.fillRect(0, 0, pw, ph); x0.globalAlpha = 1; x0.globalCompositeOperation = 'source-over'; }
  }
  ctx.save(); ctx.translate(x - ax, y - ay); if (L.alpha != null) ctx.globalAlpha = L.alpha;
  const kx = e.pw / e.w; ctx.drawImage(e.c, 0, 0, e.pw, e.ph, -1 / kx * (w / e.w), -1 / kx * (h / e.h), e.pw / kx * (w / e.w), e.ph / kx * (h / e.h));
  ctx.restore();
}
export function forgetSprites() { KEPT.clear(); }
// A blob with its feet at (x, y). o is what drawBlob takes, plus spin (turn about its middle) for a blob in the air
// and key (a name, if the same blob is drawn twice in one shot).
export function blob(x, y, s, cid, o = {}, L = null) {
  const bx = Math.max(1, o.sx || 1), by = Math.max(1, o.sy || 1), lean = Math.abs(o.rot || 0) + (o.walk ? 0.2 : 0), key = o.key || cid;
  const w = s * (1.5 * bx + 1.0 + lean * 2.4), h = s * (1.45 * by + 1.25 + (o.hop ? 0.3 : 0));
  if (o.spin) {
    const c = Math.cos(-o.spin), sn = Math.sin(-o.spin), d = L && L.dir, L2 = d ? { ...L, dir: [d[0] * c - d[1] * sn, d[0] * sn + d[1] * c] } : L;
    ctx.save(); ctx.translate(x, y - s * 0.55); ctx.rotate(o.spin);
    sprite(key, 0, 0, w, h, w / 2, h - s * 0.75, () => drawBlob(0, s * 0.55, s, cid, { ...o, noShadow: true }), L2); ctx.restore(); return;
  }
  sprite(key, x, y, w, h, w / 2, h - s * 0.2, () => drawBlob(0, 0, s, cid, { ...o, noShadow: true }), L);
}
// The shadow something throws on the floor, away from a light. at = its feet. r = how wide it is.
export function castShadow(at, r, from, a = 0.38, stretch = 1.6) {
  let d = [at[0] - from[0], 0, at[2] - from[2]]; const dist = len(d) || 1; d = mul(d, 1 / dist);
  const side = [-d[2], 0, d[0]], long = r * (0.8 + stretch * clamp(from[1] > 1 ? 160 / from[1] : 1, 0.3, 2.2)), c = add([at[0], at[1] + 0.5, at[2]], mul(d, long * 0.75));
  const pts = []; for (let j = 0; j < 14; j++) { const an = j / 14 * Math.PI * 2; pts.push(add(c, add(mul(d, Math.cos(an) * long), mul(side, Math.sin(an) * r * 0.85)))); }
  const v = clipNear(pts.map(view)); if (v.length < 3) return;
  trace(v, 0, 0); ctx.closePath(); ctx.fillStyle = `rgba(4,6,22,${a})`; ctx.fill();
}

// ---------------------------------------------------------------- Hosto's hands
// A white glove drawn around the middle of its palm. The fingers point up before rot turns it.
//   curl 0..1     open hand to fist
//   pose          'open' | 'point' (the first finger out, thumb tucked in) | 'flat' (fingers together, a wall or a broom) | 'pinch' | 'walk' (two fingers for legs)
//   flip          the other hand
//   back          true shows the back of the glove (three stitched darts) and no palm lines
export function glove(x, y, s, rot = 0, o = {}) {
  const curl = clamp(o.curl || 0), pose = o.pose || 'open', lw = Math.max(2.5, s * 0.075), wig = o.wiggle ? Math.sin(t * 16) * 0.08 : 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (o.flip) ctx.scale(-1, 1);
  const fingers = [-1, 0, 1].map((i) => {
    const spread = pose === 'flat' ? 0.04 : pose === 'pinch' ? 0.2 : pose === 'walk' ? 0.16 : 0.42 * (1 - curl * 0.75);
    let L = s * (0.62 - Math.abs(i) * 0.06) * (1 - curl * 0.8);
    if (pose === 'point') L = i === -1 ? s * 0.74 : s * 0.1; // the first finger, the one beside the thumb
    if (pose === 'pinch') L = s * (i === -1 ? 0.5 : 0.2);
    if (pose === 'walk') L = i === 1 ? s * 0.1 : s * (0.56 + (i ? 1 : -1) * Math.sin(t * 17) * 0.14); // two fingers for legs
    const a = -Math.PI / 2 + (pose === 'point' && i === -1 ? 0.06 : i * spread) + (i ? wig * i : 0) + (pose === 'pinch' && i === -1 ? -0.5 : 0);
    const bx = i * s * 0.27, by = -s * 0.3;
    return [bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L];
  });
  // the thumb: out to the side when open, folded across the front when shut
  const ta = mix(Math.PI * 1.12, Math.PI * 1.65, pose === 'walk' || pose === 'point' ? 1 : curl) + (pose === 'pinch' ? 0.5 : 0), tl = s * mix(0.46, 0.32, curl) * (pose === 'pinch' ? 1.2 : 1);
  const thumb = [-s * 0.42, s * 0.02, -s * 0.42 + Math.cos(ta) * tl, s * 0.02 + Math.sin(ta) * tl];
  const fw = s * 0.3;
  const shapes = (grow, color) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round';
    wobRect(-s * 0.4 - grow, s * 0.36 - grow, s * 0.8 + grow * 2, s * 0.36 + grow * 2, 507, s * 0.012); ctx.fill(); // the cuff
    for (const [ax, ay, bx, by] of fingers) { ctx.lineWidth = fw + grow * 2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.lineWidth = fw * 1.02 + grow * 2; ctx.beginPath(); ctx.moveTo(thumb[0], thumb[1]); ctx.lineTo(thumb[2], thumb[3]); ctx.stroke();
    wobPath(0, 0, s * 0.52 + grow, s * 0.5 + grow, 508, 0.03, 16); ctx.fill();
    ctx.lineCap = 'butt';
  };
  shapes(lw, INK); shapes(0, o.color || PAPER);
  // the roll of the cuff, and either the three darts on the back or the creases of the palm
  ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.44); ctx.quadraticCurveTo(0, s * 0.52, s * 0.4, s * 0.44); ctx.stroke();
  if (o.back) for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(i * s * 0.2, -s * 0.2); ctx.lineTo(i * s * 0.17, s * 0.16); ctx.stroke(); }
  else if (curl > 0.6 && pose === 'open') for (const i of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(i * s * 0.27, -s * 0.42); ctx.lineTo(i * s * 0.27, -s * 0.2); ctx.stroke(); }
  ctx.lineCap = 'butt'; ctx.restore();
}
// The microphone, drawn around the middle of its handle, head up.
export function mic(x, y, s, rot = 0) {
  const lw = Math.max(2, s * 0.055);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  wobRect(-s * 0.045, -s * 0.2, s * 0.09, s * 0.4, 44, 1); fillStroke('#55506a', lw * 0.7);
  ctx.beginPath(); ctx.arc(0, -s * 0.26, s * 0.12, 0, 7); fillStroke('#c9c9d6', lw * 0.8);
  ctx.save(); ctx.beginPath(); ctx.arc(0, -s * 0.26, s * 0.11, 0, 7); ctx.clip(); ctx.lineWidth = Math.max(1, lw * 0.35); ctx.strokeStyle = INK;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.05, -s * 0.4); ctx.lineTo(i * s * 0.05, -s * 0.12); ctx.moveTo(-s * 0.14, -s * 0.26 + i * s * 0.05); ctx.lineTo(s * 0.14, -s * 0.26 + i * s * 0.05); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}

// ---------------------------------------------------------------- the lens
// Film grain and dark corners, over a whole shot. Made once, moved about every frame.
let grainC = null;
export function lens(vig = 0.5, grain = 0.06) {
  if (vig > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.72); g.addColorStop(0, 'rgba(4,4,14,0)'); g.addColorStop(1, `rgba(4,4,14,${vig})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (grain > 0 && !LIGHT.calm && !LIGHT.lite && !window.__film) { // no grain on the film for TV boxes: it made the file three times the size
    if (!grainC) { grainC = document.createElement('canvas'); grainC.width = grainC.height = 256; const g = grainC.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
    const f = Math.floor(t * 12), ox = Math.floor(hash(f, 1) * 256), oy = Math.floor(hash(f, 2) * 256);
    ctx.save(); ctx.globalAlpha = grain; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(grainC, 'repeat'); ctx.translate(-ox, -oy); ctx.fillRect(ox, oy, W, H); ctx.restore();
  }
}
// Paint a still background once and keep it (close-ups shoot the actors over a painted, out-of-focus room).
const kept = {};
export function backdrop(key, blur, paint) {
  let c = kept[key];
  if (!c) {
    c = kept[key] = document.createElement('canvas'); c.width = W; c.height = H;
    const raw = document.createElement('canvas'); raw.width = W; raw.height = H;
    const old = useCtx(raw.getContext('2d')); try { paint(); } finally { useCtx(old); }
    const g = c.getContext('2d'); if (blur) g.filter = `blur(${blur}px)`; g.drawImage(raw, 0, 0); g.filter = 'none';
  }
  ctx.drawImage(c, 0, 0, W, H);
}
export function forget() { for (const k of Object.keys(kept)) delete kept[k]; forgetSprites(); }
