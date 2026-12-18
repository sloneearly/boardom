// The Strip from the opening: Hosto's lot at night, built as a street the camera can stand in (cine.js).
// One long road of board spaces between casinos and sound stages, signs hanging out over the pavement,
// and the Main Stage at the far end with the Golden Soup on its roof.
import { ctx, W, H, t, INK, PAPER, hash, wobPath, fillStroke, txt, quiet, drawSoup } from './draw.js?v=12181344';
import { cam, P, poly, line3, box3, pool, put, ink, setLight, clamp, rgb, css } from './cine.js?v=12181344';
import { drawDie } from './fx.js?v=12181344';

export const FAR = -2300;                       // where the street ends
export const SOUP_AT = [0, 452, FAR + 30];      // where the Golden Soup comes to rest
export const PORTAL = [0, 760, -60];            // the hole in the sky they fall out of
const ROAD = 210;                               // half the width of the road
// The board spaces, down the middle of the road
export const SPACES = Array.from({ length: 22 }, (_, i) => [Math.sin(i * 0.85) * 96, 0, 150 - i * 108]);
const SPACE_COL = ['#4a6fd1', '#d9463b', '#4a6fd1', '#4a6fd1', '#f0c22a', '#d9463b', '#4a6fd1', '#5bb04a', '#4a6fd1'];
const WALLS = ['#1f2b4a', '#2a1f3a', '#1d3440', '#2c2340', '#2a2a3c'];
const NEON = ['#ff5ab4', '#7fd1ff', '#ffe08a', '#7cff6a', '#ff8a5a'];
// The buildings: both sides, near to far. Made once, the same every time.
const BUILDINGS = [];
for (const side of [-1, 1]) { let z = 330, i = 0; while (z > FAR + 260) { const w = 190 + hash(i, side, 1) * 130, h = 250 + hash(i, side, 2) * 380, d = 210 + hash(i, side, 4) * 60; BUILDINGS.push({ side, z: z - w / 2, w, h, d, x: side * (ROAD + 56 + d / 2), col: WALLS[Math.floor(hash(i, side, 3) * 5)], sign: hash(i, side, 5) > 0.3 ? Math.floor(hash(i, side, 6) * 5) : -1, n: i }); z -= w + 16 + hash(i, side, 7) * 30; i++; } }

export function stripLight() { setLight([0.62, 0.62, 0.86], [{ p: [-2600, 3600, 1800], c: [0.3, 0.32, 0.46], i: 1, range: 1e7 }]); }
// The sky: flat on, behind everything. glow 0..1 = how much the soup lights the far end of the street.
export function stripSky(glow = 0) {
  const far = P([0, 0, FAR - 4000]), hy = far ? far[1] : H * 0.6;
  const g = ctx.createLinearGradient(0, hy - 620, 0, hy); g.addColorStop(0, '#060d1a'); g.addColorStop(0.7, '#14283a'); g.addColorStop(1, '#4a2a1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const p = P([(hash(i, 3) - 0.5) * 9000, 300 + hash(i, 4) * 4200, FAR - 3000]); if (p) { ctx.fillStyle = `rgba(255,244,214,${0.3 + hash(i, 9) * 0.6})`; ctx.fillRect(p[0], p[1], 2.5, 2.5); } }
  const mo = P([-1900, 2300, FAR - 3000]); if (mo) { wobPath(mo[0], mo[1], 44, 44, 522, 0.04, 16); ctx.fillStyle = '#fff3c4'; ctx.fill(); }
  // searchlights from behind the roofs
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [bx, sp, ph] of [[-900, 0.5, 0], [800, 0.42, 2], [-300, 0.36, 4]]) {
    const a = P([bx, 200, FAR - 600]), an = Math.sin(t * sp + ph) * 0.5, b = P([bx + Math.sin(an) * 2600, 2800, FAR - 600]); if (!a || !b) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    ctx.fillStyle = 'rgba(255,240,190,.07)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + nx * l * 0.09, b[1] + ny * l * 0.09); ctx.lineTo(b[0] - nx * l * 0.09, b[1] - ny * l * 0.09); ctx.closePath(); ctx.fill();
  }
  if (glow > 0) { const s = P(SOUP_AT); if (s) { const r = 900 * s[2] + 120, gg = ctx.createRadialGradient(s[0], s[1], 2, s[0], s[1], r); gg.addColorStop(0, `rgba(255,226,130,${0.55 * glow})`); gg.addColorStop(1, 'rgba(255,226,130,0)'); ctx.fillStyle = gg; ctx.fillRect(s[0] - r, s[1] - r, r * 2, r * 2); } }
  ctx.restore();
}
// A sign that hangs out over the pavement, with a picture on it and no words
function blade(b, lod) {
  const x0 = b.side * (ROAD + 56), x1 = b.side * (ROAD - 14), y0 = 120 + (b.n % 3) * 26, y1 = y0 + 150, z = b.z + (hash(b.n, 8) - 0.5) * b.w * 0.5, col = NEON[b.sign], on = Math.floor(t * 1.5 + b.n * 1.7) % 7 !== 0;
  line3([x0, y1 - 14, z], [x1, y1 - 14, z], ink([x1, y1, z], 2)); line3([x0, y0 + 14, z], [x1, y0 + 14, z], ink([x1, y0, z], 2));
  const pts = [[x1 - b.side * 6, y0, z], [x1 + b.side * 62, y0, z], [x1 + b.side * 62, y1, z], [x1 - b.side * 6, y1, z]];
  poly(pts, '#141826', { seed: 900 + b.n, lw: ink(pts[0], 1.6) });
  const c = P([x1 + b.side * 28, (y0 + y1) / 2, z]); if (!c) return;
  const k = c[2], glow = on ? col : '#4a3a4a';
  ctx.save(); ctx.strokeStyle = glow; ctx.fillStyle = glow; ctx.lineWidth = Math.max(1.5, 4 * k); ctx.lineJoin = 'round';
  if (on && lod) { ctx.shadowColor = col; ctx.shadowBlur = 10; }
  const s = 22 * k;
  if (b.sign === 0) { ctx.strokeRect(c[0] - s, c[1] - s, s * 2, s * 2); for (const [dx, dy] of [[-0.5, -0.5], [0.5, 0.5], [0, 0]]) { ctx.beginPath(); ctx.arc(c[0] + dx * s, c[1] + dy * s, s * 0.16, 0, 7); ctx.fill(); } }                         // a die
  else if (b.sign === 1) { ctx.strokeRect(c[0] - s * 0.7, c[1] - s, s * 1.4, s * 2.1); ctx.beginPath(); ctx.ellipse(c[0], c[1] - s, s * 0.7, s * 0.22, 0, 0, 7); ctx.stroke(); }                                                                                   // a soup can
  else if (b.sign === 2) { ctx.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? s * 0.5 : s * 1.15, a = -Math.PI / 2 + q * Math.PI / 5; ctx.lineTo(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); }                 // a star
  else if (b.sign === 3) { ctx.beginPath(); ctx.arc(c[0], c[1], s, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(c[0], c[1], s * 0.5, 0, 7); ctx.stroke(); for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + t; ctx.beginPath(); ctx.moveTo(c[0] + Math.cos(a) * s * 0.5, c[1] + Math.sin(a) * s * 0.5); ctx.lineTo(c[0] + Math.cos(a) * s, c[1] + Math.sin(a) * s); ctx.stroke(); } } // a chip
  else { ctx.beginPath(); ctx.moveTo(c[0], c[1] + s * 1.3); ctx.lineTo(c[0] - s * 0.9, c[1] + s * 0.2); ctx.lineTo(c[0] - s * 0.4, c[1] + s * 0.2); ctx.lineTo(c[0] - s * 0.4, c[1] - s * 1.2); ctx.lineTo(c[0] + s * 0.4, c[1] - s * 1.2); ctx.lineTo(c[0] + s * 0.4, c[1] + s * 0.2); ctx.lineTo(c[0] + s * 0.9, c[1] + s * 0.2); ctx.closePath(); ctx.stroke(); } // an arrow down: this way in
  ctx.restore();
}
// The street. o.lit = how many board spaces have lit up (a chase towards the stage). o.soup = [x, y, z] of the Golden
// Soup, or null. o.portal 0..1 = the hole in the sky. Things are added to the painter's list; the caller flushes.
export function stripSet(o = {}) {
  // the road, the kerbs, the pavements
  poly([[-ROAD - 1400, 0, 500], [ROAD + 1400, 0, 500], [ROAD + 1400, 0, FAR - 200], [-ROAD - 1400, 0, FAR - 200]], '#15131c', { lw: 0, wob: 0 });
  poly([[-ROAD, 0.2, 500], [ROAD, 0.2, 500], [ROAD, 0.2, FAR], [-ROAD, 0.2, FAR]], '#211e2a', { lw: 0, wob: 0 });
  for (const s of [-1, 1]) { line3([s * ROAD, 0.4, 500], [s * ROAD, 0.4, FAR], ink([s * ROAD, 0, cam.p[2] - 300], 3), INK, { cap: 'butt' }); line3([s * (ROAD + 50), 0.4, 500], [s * (ROAD + 50), 0.4, FAR], ink([s * ROAD, 0, cam.p[2] - 300], 1.2), 'rgba(255,224,138,.25)', { cap: 'butt' }); }
  // street lamps down both kerbs, each with its own pool of light
  for (let z = 240; z > FAR + 200; z -= 330) for (const sd of [-1, 1]) {
    const x = sd * (ROAD + 22); if (Math.abs(z - cam.p[2]) > 1700) continue;
    pool([sd * (ROAD - 50), 0.5, z], [110, 0, 0], [0, 0, 110], '#ffd98a', 0.16, 3);
    put([x, 0, z], () => { line3([x, 0, z], [x, 178, z], ink([x, 90, z], 2.6)); line3([x, 178, z], [x - sd * 40, 190, z], ink([x, 180, z], 2.2)); const q = P([x - sd * 44, 184, z]); if (q) { const r = 34 * q[2]; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(q[0], q[1], 1, q[0], q[1], r); g.addColorStop(0, 'rgba(255,217,138,.4)'); g.addColorStop(1, 'rgba(255,217,138,0)'); ctx.fillStyle = g; ctx.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); ctx.restore(); wobPath(q[0], q[1], 8 * q[2], 8 * q[2], 880, 0.06, 10); fillStroke('#fff0c0', Math.max(1.5, 2 * q[2])); } }, 60);
  }
  // wet tarmac: every lit sign leaves a streak of its colour on the road
  for (const b of BUILDINGS) if (b.sign >= 0 && Math.abs(b.z - cam.p[2]) < 1500) pool([b.side * (ROAD - 60), 0.5, b.z], [70, 0, 0], [0, 0, 150], NEON[b.sign], 0.13, 3);
  // the board spaces
  SPACES.forEach((sp, i) => {
    const on = o.lit != null && i < o.lit, flashK = o.lit != null ? clamp(1 - Math.abs(o.lit - i - 0.5)) : 0;
    if (on) pool([sp[0], 0.6, sp[2]], [82, 0, 0], [0, 0, 66], SPACE_COL[i % 9], 0.3 + flashK * 0.3, 3);
    const pts = []; for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; pts.push([sp[0] + Math.cos(a) * 50, 1, sp[2] + Math.sin(a) * 40]); }
    const c = rgb(SPACE_COL[i % 9]), k = on ? 1.15 + flashK * 0.5 : 0.62;
    poly(pts, css([Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)]), { seed: 570 + i, lw: ink(sp, 2.2), wob: 1 });
  });
  // the buildings, with their windows and their signs
  for (const b of BUILDINGS) put([b.x, 0, b.z], () => {
    const near = Math.abs(b.z - cam.p[2]) < 1300, at = box3(b.x, 0, b.z, b.d, b.h, b.w, b.col, { seed: 700 + b.n + (b.side > 0 ? 50 : 0), lw: near ? undefined : 2.5 });
    const face = (inward) => { // windows on the wall that faces the road (inward) or the camera
      const cols = inward ? Math.max(2, Math.round(b.w / 70)) : 3, rows = Math.max(3, Math.round(b.h / (near ? 62 : 110)));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (hash(b.n * 7 + r, c, b.side + (inward ? 0 : 9)) < 0.42) continue;
        const u = (c + 0.5) / cols - 0.5, y = 70 + r * (b.h - 110) / rows, flick = hash(b.n + r, c, Math.floor(t * 0.5)) > 0.96, col = flick ? '#8a6a3a' : '#ffd98a';
        const w2 = 13, h2 = 19;
        if (inward) { const x = -b.side * (b.d / 2 + 0.6), z = u * b.w * 0.86; poly([at(x, y, z - w2), at(x, y, z + w2), at(x, y + h2 * 2, z + w2), at(x, y + h2 * 2, z - w2)], col, { lw: 0, wob: 0 }); }
        else { const x = u * b.d * 0.8, z = b.w / 2 + 0.6; poly([at(x - w2, y, z), at(x + w2, y, z), at(x + w2, y + h2 * 2, z), at(x - w2, y + h2 * 2, z)], col, { lw: 0, wob: 0 }); }
      }
    };
    if (near && hash(b.n, b.side, 11) > 0.5) { const rx = (hash(b.n, 12) - 0.5) * b.d * 0.4, rz = (hash(b.n, 13) - 0.5) * b.w * 0.4; if (hash(b.n, 14) > 0.5) { line3(at(rx, b.h, rz), at(rx, b.h + 90, rz), ink(at(rx, b.h, rz), 1.6)); line3(at(rx - 16, b.h + 62, rz), at(rx + 16, b.h + 62, rz), ink(at(rx, b.h, rz), 1.4)); const q = P(at(rx, b.h + 92, rz)); if (q && Math.sin(t * 3 + b.n) > 0) { ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(2, 5 * q[2]), 0, 7); ctx.fillStyle = '#ff3a2a'; ctx.fill(); } } else box3(b.x + rx, b.h + 16, b.z + rz, 46, 44, 46, '#3a2a2e', { seed: 760 + b.n, lw: 2.5 }); }
    if (b.side < 0 ? at.right : at.left) face(true);
    if (at.front && near) face(false);
    if (b.sign >= 0) blade(b, near);
  }, b.side * 0 + 120);
  // the Main Stage at the far end: a theatre front, a marquee, and the roof the soup lands on
  put([0, 0, FAR], () => {
    box3(0, 0, FAR - 60, 760, 330, 120, { top: '#7a2a36', side: '#4a1822', front: '#5a1f2a' }, { seed: 701 });
    poly([[-400, 330, FAR], [0, 440, FAR], [400, 330, FAR]], '#7a2a36', { seed: 702 });
    poly([[-130, 0, FAR + 1], [130, 0, FAR + 1], [130, 190, FAR + 1], [-130, 190, FAR + 1]], '#ffd98a', { seed: 704 });
    for (const d of [-1, 1]) poly([[d * 130, 190, FAR + 2], [d * 60, 120, FAR + 2], [d * 96, 0, FAR + 2], [d * 130, 0, FAR + 2]], '#a81f2c', { seed: 705 + d, lw: 2 });
    poly([[-300, 210, FAR + 30], [300, 210, FAR + 30], [300, 300, FAR + 30], [-300, 300, FAR + 30]], '#d9463b', { seed: 706 });
    for (let i = 0; i < 15; i++) { const q = P([-280 + i * 40, 204, FAR + 32]); if (q) { ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(1.5, 9 * q[2]), 0, 7); ctx.fillStyle = (i + Math.floor(t * 6)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); } }
    const m = P([0, 255, FAR + 32]); if (m && m[2] > 0.14) quiet(() => txt('MAIN STAGE', m[0], m[1], Math.round(64 * m[2]), '#fff4d6', 'center'));
    box3(0, 440, FAR, 90, 14, 60, '#f0c22a', { seed: 707 });
  });
  if (o.soup) put(o.soup, () => {
    const q = P(o.soup); if (!q) return; const s = Math.max(10, 120 * q[2]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; // two spotlights cross on it
    for (const sx of [-700, 700]) { const a = P([sx, 0, FAR + 200]); if (a) { ctx.fillStyle = 'rgba(255,236,170,.13)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0] - s * 0.7, q[1] - s * 0.9); ctx.lineTo(q[0] + s * 0.7, q[1] + s * 0.9); ctx.closePath(); ctx.fill(); } }
    ctx.restore();
    quiet(() => drawSoup(q[0], q[1], s));
  }, -200);
  if (o.portal > 0) put(PORTAL, () => { // the way they came in: a TV-shaped hole in the sky, full of static
    const q = P(PORTAL); if (!q) return; const w = 300 * q[2] * o.portal, h = 220 * q[2] * o.portal;
    ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(0.08);
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 1.6); g.addColorStop(0, 'rgba(190,210,255,.5)'); g.addColorStop(1, 'rgba(190,210,255,0)'); ctx.fillStyle = g; ctx.fillRect(-w * 1.6, -w * 1.6, w * 3.2, w * 3.2);
    ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#9aa4b8'; ctx.fill(); ctx.save(); ctx.clip();
    const f = Math.floor(t * 30); for (let i = 0; i < 40; i++) { ctx.fillStyle = hash(i, f) > 0.5 ? '#e6e6f0' : '#3a3a4a'; ctx.fillRect(-w / 2 + hash(i, f, 1) * w, -h / 2 + hash(i, f, 2) * h, w * 0.12, h * 0.04); }
    ctx.restore(); ctx.lineWidth = Math.max(3, 14 * q[2]); ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  }, -100);
}
// A die, a chip or a playing card, flat on to the camera: the litter of the tube and the Strip. kind 0, 1 or 2
export function junk(kind, x, y, s, rot, i = 0) {
  if (kind === 0) return drawDie(x, y, s, 1 + (i % 6), rot);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (kind === 1) {
    const r = s * 0.5, color = ['#d9463b', '#4a6fd1', '#5bb04a'][i % 3];
    wobPath(0, 0, r, r, 511, 0.03, 18); fillStroke(color, Math.max(2, r * 0.1));
    ctx.strokeStyle = PAPER; ctx.lineWidth = r * 0.22; for (let q = 0; q < 6; q++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.82, q * Math.PI / 3, q * Math.PI / 3 + 0.4); ctx.stroke(); }
    wobPath(0, 0, r * 0.55, r * 0.55, 512, 0.05, 14); fillStroke(PAPER, Math.max(1.5, r * 0.07));
  } else {
    ctx.beginPath(); ctx.rect(-s * 0.35, -s * 0.5, s * 0.7, s); fillStroke(PAPER, Math.max(2, s * 0.05));
    ctx.beginPath(); ctx.moveTo(0, -s * 0.22); ctx.lineTo(s * 0.16, 0); ctx.lineTo(0, s * 0.22); ctx.lineTo(-s * 0.16, 0); ctx.closePath(); ctx.fillStyle = i % 2 ? '#d9463b' : INK; ctx.fill();
  }
  ctx.restore();
}
