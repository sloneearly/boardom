// The living room from the opening, built as a set the camera can walk around (cine.js).
// A game night that died: a couch along the back wall, the TV in the corner turned to face it, a coffee table with
// an abandoned board game, bunting that has come off the wall at one end. Fifteen blobs with nothing to do.
// The phones still draw the old flat room (room.js) for one of the things that should not be there.
import { ctx, t, INK, PAPER, hash, wobPath, fillStroke, txt, quiet, drawSoup } from './draw.js?v=12221806';
import { cam, P, poly, line3, box3, onPlane, pool, put, lit, ink, facing, add, sub, mul, mix, clamp, LIGHT, setLight, rgb, css } from './cine.js?v=12221806';
import { drawDie } from './fx.js?v=12221806';

// ---------------------------------------------------------------- where everything is
export const RW = 460, RD = 720, RH = 360;                 // half the width, the depth, the height
export const TV = { x: -300, z: 520, yaw: 2.475, y0: 46, w: 176, h: 128, d: 92 };
const tc = Math.cos(TV.yaw), ts = Math.sin(TV.yaw);
export const tvAt = (x, y, z) => [TV.x + x * tc + z * ts, TV.y0 + y, TV.z - x * ts + z * tc]; // a point on the TV, in its own space
export const TV_N = [ts, 0, tc];                            // the way the screen faces
export const TV_SCREEN = tvAt(-15, 65, 47);                 // the middle of the glass
export const TV_TOP = tvAt(0, 128, 0);
// A point on the glass, given where it is in the 400 x 300 picture
export const tvPoint = (u, v, out = 0) => tvAt(-78 + u / 400 * 126, 112 - v / 300 * 94, 46.6 + out);
export const CARDS = { x: -62, z: 324 }; // the house of cards, at Trix's end of the coffee table
export const SEAT = { y: 52, z: 104, xs: [-150, -65, 20, 105, 190] };
export const TABLE = { x: -10, z: 300, y: 41 };
export const CHAIR = { x: 352, z: 330, yaw: -1.27 };
export const BAG = { x: -330, z: 250 };
export const LAMP = { x: 412, z: 96 };
export const SHELF = { x: 438, z: 540 };

// Where each blob is when nobody has anything to do. [x, y, z, size]
export const SPOTS = {
  gloob: [SEAT.xs[0], SEAT.y, SEAT.z, 66], toast: [SEAT.xs[1], SEAT.y, SEAT.z, 64], plinky: [SEAT.xs[2], SEAT.y, SEAT.z, 62], soupman: [SEAT.xs[3], SEAT.y, SEAT.z, 66], nana: [SEAT.xs[4], SEAT.y, SEAT.z, 62],
  blortjr: [-207, 80, 96, 50], wobbles: [CHAIR.x - 6, 43, CHAIR.z + 2, 60], cumulo: [BAG.x, 34, BAG.z, 60],
  trix: [-132, 14, 300, 60], mochi: [95, 0, 350, 54], spud: [205, 0, 350, 60], grub: [-60, 0, 470, 58],
  doux: [TV_TOP[0], TV_TOP[1], TV_TOP[2], 48], zappa: [372, 0, 150, 58], pip: [250, 0, 470, 52],
};
export const EVERYONE = Object.keys(SPOTS);

// ---------------------------------------------------------------- light
// The moon through the window, and whatever colour the TV is throwing. tvI 0 = the TV is off.
export function roomLight(tvColor = '#9fb4d8', tvI = 0, lamp = 0) {
  const c = rgb(tvColor), pts = [];
  if (tvI > 0) pts.push({ p: add(TV_SCREEN, mul(TV_N, 40)), c: [c[0] / 255 * 1.05, c[1] / 255 * 1.05, c[2] / 255 * 1.05], i: tvI, range: 420 });
  if (lamp > 0) pts.push({ p: [LAMP.x - 10, 215, LAMP.z + 10], c: [1.0, 0.82, 0.5], i: lamp, range: 260 });
  setLight([0.25, 0.3, 0.47], pts);
}
const amb = (hex, k = 1) => { const c = rgb(hex), a = LIGHT.amb; return css([c[0] * a[0] * k, c[1] * a[1] * k, c[2] * a[2] * k]); };

// ---------------------------------------------------------------- the shell: floor and walls
// o.picture false: the frame over the couch is empty. o.time: seconds, for the clock. o.tvI, o.tvColor: the TV's light.
export function roomShell(o = {}) {
  const tvI = o.tvI || 0, tvColor = o.tvColor || '#9fb4d8';
  // floor
  poly([[-RW, 0, 0], [RW, 0, 0], [RW, 0, RD], [-RW, 0, RD]], amb('#7a4f2e', 1.5), { lw: 0, wob: 0 });
  ctx.globalAlpha = 0.5; for (let x = -RW + 58; x < RW; x += 58) line3([x, 0.2, 0], [x, 0.2, RD], Math.max(1.5, ink([x, 0, RD * 0.5], 0.7)), '#1a0e0a');
  for (let i = 0; i < 26; i++) { const x = -RW + 58 * (i % 16), z = 60 + hash(i, 5) * 600; line3([x, 0.2, z], [x + 58, 0.2, z], Math.max(1.5, ink([x, 0, z], 0.6)), '#1a0e0a'); }
  ctx.globalAlpha = 1;
  if (cam.p[1] < RH) poly([[-RW, RH, 0], [-RW, RH, RD], [RW, RH, RD], [RW, RH, 0]], amb('#3a5566', 1.2), { lw: 0, wob: 0 });
  const wall = (pts, n, base, stripes) => {
    if (!facing(n, pts[0])) return false;
    poly(pts, amb(base, 1.5), { lw: 0, wob: 0 });
    stripes();
    return true;
  };
  const stripeCol = 'rgba(255,255,255,.05)';
  // back wall: teal paper with wide stripes, a baseboard
  wall([[-RW, 0, 0], [RW, 0, 0], [RW, RH, 0], [-RW, RH, 0]], [0, 0, 1], '#2f5163', () => {
    for (let x = -RW; x < RW; x += 92) poly([[x, 14, 0.2], [x + 40, 14, 0.2], [x + 40, RH, 0.2], [x, RH, 0.2]], stripeCol, { lw: 0, wob: 0 });
    poly([[-RW, 0, 0.4], [RW, 0, 0.4], [RW, 16, 0.4], [-RW, 16, 0.4]], amb('#e8dcc0', 1.3), { lw: ink([0, 8, 0], 0.8), seed: 3 });
    backWallThings(o);
  });
  wall([[-RW, 0, RD], [-RW, 0, 0], [-RW, RH, 0], [-RW, RH, RD]], [1, 0, 0], '#2a495a', () => {
    for (let z = 0; z < RD; z += 92) poly([[-RW + 0.2, 14, z], [-RW + 0.2, 14, z + 40], [-RW + 0.2, RH, z + 40], [-RW + 0.2, RH, z]], stripeCol, { lw: 0, wob: 0 });
    poly([[-RW + 0.4, 0, RD], [-RW + 0.4, 0, 0], [-RW + 0.4, 16, 0], [-RW + 0.4, 16, RD]], amb('#e8dcc0', 1.2), { lw: ink([-RW, 8, RD / 2], 0.8), seed: 4 });
    // a poster nobody looks at
    poly([[-RW + 1, 150, 330], [-RW + 1, 150, 240], [-RW + 1, 270, 240], [-RW + 1, 270, 330]], amb('#d9463b', 1.4), { seed: 61 });
    poly([[-RW + 1.5, 190, 312], [-RW + 1.5, 190, 258], [-RW + 1.5, 250, 258], [-RW + 1.5, 250, 312]], amb('#f0c22a', 1.4), { seed: 62, lw: 2 });
  });
  wall([[RW, 0, 0], [RW, 0, RD], [RW, RH, RD], [RW, RH, 0]], [-1, 0, 0], '#2a495a', () => {
    for (let z = 0; z < RD; z += 92) poly([[RW - 0.2, 14, z], [RW - 0.2, 14, z + 40], [RW - 0.2, RH, z + 40], [RW - 0.2, RH, z]], stripeCol, { lw: 0, wob: 0 });
    poly([[RW - 0.4, 0, 0], [RW - 0.4, 0, RD], [RW - 0.4, 16, RD], [RW - 0.4, 16, 0]], amb('#e8dcc0', 1.2), { lw: ink([RW, 8, RD / 2], 0.8), seed: 5 });
  });
  wall([[RW, 0, RD], [-RW, 0, RD], [-RW, RH, RD], [RW, RH, RD]], [0, 0, -1], '#284556', () => {
    for (let x = -RW; x < RW; x += 92) poly([[x, 14, RD - 0.2], [x + 40, 14, RD - 0.2], [x + 40, RH, RD - 0.2], [x, RH, RD - 0.2]], stripeCol, { lw: 0, wob: 0 });
    poly([[RW, 0, RD - 0.4], [-RW, 0, RD - 0.4], [-RW, 16, RD - 0.4], [RW, 16, RD - 0.4]], amb('#e8dcc0', 1.2), { lw: ink([0, 8, RD], 0.8), seed: 6 });
    // the door out, shut
    poly([[250, 0, RD - 1], [130, 0, RD - 1], [130, 250, RD - 1], [250, 250, RD - 1]], amb('#6a4426', 1.5), { seed: 63 });
    poly([[236, 130, RD - 1.5], [144, 130, RD - 1.5], [144, 234, RD - 1.5], [236, 234, RD - 1.5]], amb('#5a3a22', 1.5), { seed: 64, lw: ink([190, 180, RD], 0.6) });
    poly([[236, 16, RD - 1.5], [144, 16, RD - 1.5], [144, 112, RD - 1.5], [236, 112, RD - 1.5]], amb('#5a3a22', 1.5), { seed: 65, lw: ink([190, 60, RD], 0.6) });
    const kb = P([150, 120, RD - 3]); if (kb) { ctx.beginPath(); ctx.arc(kb[0], kb[1], 5 * kb[2], 0, 7); fillStroke(amb('#f0c22a', 2), Math.max(2, kb[2] * 1.2)); }
  });
  // the rug
  const rug = []; for (let j = 0; j < 26; j++) { const an = j / 26 * Math.PI * 2; rug.push([TABLE.x + Math.cos(an) * 250, 0.6, TABLE.z + 20 + Math.sin(an) * 165]); }
  poly(rug, amb('#9a3f3f', 1.5), { seed: 525, lw: ink([TABLE.x, 0, TABLE.z + 160], 1) });
  poly(rug.map((p) => [TABLE.x + (p[0] - TABLE.x) * 0.84, 0.8, TABLE.z + 20 + (p[2] - TABLE.z - 20) * 0.84]), null, { seed: 526, lw: ink([TABLE.x, 0, TABLE.z + 160], 0.7), stroke: amb('#e8c07a', 1.2) });
  // moonlight through the window, lying on the floor with the bars of the frame across it
  const mdir = [0.42, -0.8, 1], hit = (x, y) => { const k = y / 0.8; return [x + mdir[0] * k, 1, mdir[2] * k]; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x0, x1, y0, y1] of [[-416, -344, 124, 206], [-336, -264, 124, 206], [-416, -344, 214, 296], [-336, -264, 214, 296]]) poly([hit(x0, y0), hit(x1, y0), hit(x1, y1), hit(x0, y1)], 'rgba(120,150,230,.26)', { lw: 0, wob: 1 });
  ctx.restore();
  // the TV's light on the floor and on the wall behind the couch
  if (tvI > 0) {
    const f = add(TV_SCREEN, mul(TV_N, 190)), side = [TV_N[2], 0, -TV_N[0]];
    pool([f[0], 1.2, f[2]], mul(TV_N, 380), mul(side, 290), tvColor, 0.4 * tvI);
    if (facing([0, 0, 1], [0, 0, 0])) pool([40, 120, 1.5], [380, 0, 0], [0, 190, 0], tvColor, 0.3 * tvI);
    if (facing([-1, 0, 0], [RW, 0, 0])) pool([RW - 1.5, 110, 250], [0, 0, 260], [0, 170, 0], tvColor, 0.16 * tvI);
  }
}
function backWallThings(o) {
  // the window: night, a moon, a cross of glazing bars, two limp curtains
  poly([[-420, 120, 0.6], [-260, 120, 0.6], [-260, 300, 0.6], [-420, 300, 0.6]], '#101c34', { seed: 521, lw: ink([-340, 210, 0], 1.6) });
  const mo = P([-300, 258, 0.8]);
  if (mo) { ctx.save(); const a = P([-420, 300, 0.6]), b = P([-260, 120, 0.6]); if (a && b) { ctx.beginPath(); ctx.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); ctx.clip(); } wobPath(mo[0], mo[1], 22 * mo[2], 22 * mo[2], 522, 0.05, 14); fillStroke('#fff3c4', Math.max(2, mo[2] * 1.2)); ctx.fillStyle = '#fff3c4'; for (let i = 0; i < 9; i++) { const s = P([-410 + hash(i, 1) * 140, 130 + hash(i, 2) * 160, 0.8]); if (s) ctx.fillRect(s[0], s[1], 2.5 * s[2], 2.5 * s[2]); } ctx.restore(); }
  line3([-340, 120, 1], [-340, 300, 1], ink([-340, 210, 0], 1.4)); line3([-420, 210, 1], [-260, 210, 1], ink([-340, 210, 0], 1.4));
  poly([[-432, 104, 1.2], [-248, 104, 1.2], [-248, 120, 1.2], [-432, 120, 1.2]], lit('#e8dcc0', [-340, 112, 0], [0, 0, 1]), { seed: 527 });
  for (const d of [-1, 1]) { const x = -340 + d * 96; poly([[x - 22, 118, 2], [x + 22, 118, 2], [x + 16 - d * 8, 312, 2], [x - 16 - d * 8, 312, 2]], lit('#8a3a3a', [x, 200, 0], [0, 0, 1]), { seed: 528 + d }); }
  line3([-450, 312, 2], [-232, 312, 2], ink([-340, 312, 0], 1.8), '#3a2418');
  // the Golden Soup, framed, over the couch
  poly([[-58, 196, 0.6], [62, 196, 0.6], [62, 300, 0.6], [-58, 300, 0.6]], lit('#c98a4a', [0, 250, 0], [0, 0, 1]), { seed: 523, lw: ink([0, 250, 0], 1.6) });
  poly([[-44, 210, 0.9], [48, 210, 0.9], [48, 286, 0.9], [-44, 286, 0.9]], lit('#3a5a4a', [0, 250, 0], [0, 0, 1]), { seed: 524, lw: ink([0, 250, 0], 0.9) });
  if (o.picture !== false) onPlane([-44, 286, 1], [92, 0, 0], [0, -76, 0], 92, 76, () => quiet(() => { ctx.globalAlpha = 0.85; drawSoup(46, 38 - Math.sin(t * 3) * 3.5, 44, false); ctx.globalAlpha = 1; }));
  // a clock that is the loudest thing in the room
  const cl = P([318, 282, 1]);
  if (cl) {
    const r = 30 * cl[2], tm = o.time || 0, sec = Math.floor(tm) + clamp((tm % 1) * 8, 0, 1) * 0 ;
    ctx.fillStyle = 'rgba(4,6,22,.3)'; ctx.beginPath(); ctx.ellipse(cl[0] + r * 0.14, cl[1] + r * 0.16, r * 1.02, r * 1.02, 0, 0, 7); ctx.fill();
    wobPath(cl[0], cl[1], r, r, 529, 0.03, 18); fillStroke(lit('#f4ecd8', [318, 282, 0], [0, 0, 1]), Math.max(2.5, cl[2] * 2));
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1.5, cl[2] * 1.6); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cl[0], cl[1], r * 0.86, 3.5, 4.3); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.lineWidth = Math.max(1.5, cl[2] * (i % 3 ? 0.8 : 1.4)); ctx.beginPath(); ctx.moveTo(cl[0] + Math.cos(a) * r * 0.8, cl[1] + Math.sin(a) * r * 0.8); ctx.lineTo(cl[0] + Math.cos(a) * r * 0.92, cl[1] + Math.sin(a) * r * 0.92); ctx.stroke(); }
    const handAt = (a, l, w, c = INK) => { ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.5, cl[2] * w); ctx.beginPath(); ctx.moveTo(cl[0], cl[1]); ctx.lineTo(cl[0] + Math.sin(a) * r * l, cl[1] - Math.cos(a) * r * l); ctx.stroke(); };
    handAt(-0.42, 0.5, 2); handAt(4.9, 0.72, 1.5); handAt(sec * Math.PI / 30, 0.8, 0.8, '#d9463b');
    ctx.lineCap = 'butt';
  }
  // bunting. The right-hand end has let go of the wall
  const flags = ['#d9463b', '#f0c22a', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1'];
  const sag = (k) => [mix(-236, 150, k), 338 - Math.sin(k * Math.PI) * 26, 2.5];
  for (let i = 0; i < 11; i++) { const a = sag(i / 11), b = sag((i + 1) / 11); line3(a, b, ink(a, 0.6), '#f4ecd8'); if (i < 11) poly([a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 30, 2.6]], lit(flags[i % 6], a, [0, 0, 1]), { seed: 540 + i, lw: ink(a, 0.7) }); }
  const fall = (k) => [150 + Math.sin(k * 2.2) * 26 + k * 20, 338 - k * 318, 3 + k * 8];
  for (let i = 0; i < 7; i++) { const a = fall(i / 7), b = fall((i + 1) / 7); line3(a, b, ink(a, 0.6), '#f4ecd8'); poly([a, b, [(a[0] + b[0]) / 2 + 26, (a[1] + b[1]) / 2 - 6, 3.2]], lit(flags[(i + 3) % 6], a, [0, 0, 1]), { seed: 560 + i, lw: ink(a, 0.7) }); }
}

// ---------------------------------------------------------------- the furniture, added to the painter's list
const turn = (yaw, x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x * c + z * s, -x * s + z * c]; };
// o.tv = { on: 0..1, show(w, h, k) draws the picture in a 400 x 300 box, led, shake }  o.hide: a set of names to leave out
// o.lamp 0..1: the floor lamp in the corner is on.  o.cushion false: one couch cushion is gone.  o.cards 0..1: the card house (1 = fallen)
export function roomProps(o = {}) {
  const hide = o.hide || new Set();
  // the couch, in four pieces so the blobs can sit between them
  if (!hide.has('couch')) {
    put([30, 60, 46], () => { const at = box3(30, 0, 46, 440, 112, 32, { top: '#c66a3a', side: '#a94a26', front: '#b5562f' }, { seed: 531 }); if (at.front) for (const x of [-132, -44, 44, 132]) line3(at(x, 56, 16.5), at(x, 106, 16.5), ink(at(x, 80, 16), 0.6), 'rgba(42,22,12,.45)'); });
    put([30, 30, 108], () => {
      const at = box3(30, 0, 106, 440, 52, 88, { top: '#d07642', side: '#a94a26', front: '#c96a3a' }, { seed: 532 });
      for (const x of [-132, -44, 44, 132]) { if (at.top) line3(at(x, 52.4, -44), at(x, 52.4, 44), ink(at(x, 52, 0), 0.7), 'rgba(42,22,12,.5)'); if (at.front) line3(at(x, 52, 44.4), at(x, 20, 44.4), ink(at(x, 36, 44), 0.7), 'rgba(42,22,12,.5)'); }
      if (at.front) line3(at(-220, 20, 44.5), at(220, 20, 44.5), ink(at(0, 20, 44), 0.7), 'rgba(42,22,12,.5)');
    });
    for (const x of [-207.5, 267.5]) put([x, 40, 96], () => box3(x, 0, 90, 35, 80, 120, { top: '#b85a30', side: '#983f20', front: '#a94a26' }, { seed: 533 + x }));
  }
  // the coffee table: a board game nobody finished, a pizza box, a house of cards
  if (!hide.has('table')) {
    put([TABLE.x, 20, TABLE.z], () => {
      for (const [dx, dz] of [[-64, -32], [64, -32], [-64, 32], [64, 32]]) line3([TABLE.x + dx, 34, TABLE.z + dz], [TABLE.x + dx * 1.08, 0, TABLE.z + dz * 1.1], ink([TABLE.x + dx, 17, TABLE.z + dz], 3.2), '#2a160c');
      const at = box3(TABLE.x, 34, TABLE.z, 160, 7, 88, { top: '#b07a48', side: '#7a4f2e', front: '#8a5a32' }, { seed: 571 });
      if (!at.top) return;
      // the board: a loop of spaces, two dice, tokens left where they stood
      const b = (x, z) => [TABLE.x + x, 41.6, TABLE.z + z];
      poly([b(-22, -36), b(52, -36), b(52, 36), b(-22, 36)], lit('#2f7a5a', b(15, 0), [0, 1, 0]), { seed: 572, lw: ink(b(15, 0), 0.8) });
      const cols = ['#4a6fd1', '#d9463b', '#f0c22a', '#4a6fd1', '#5bb04a', '#4a6fd1', '#d9463b', '#4a6fd1', '#f0c22a', '#4a6fd1'];
      cols.forEach((c, i) => { const an = i / cols.length * Math.PI * 2, q = P(b(15 + Math.cos(an) * 27, Math.sin(an) * 27)); if (!q) return; ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, clamp((cam.p[1] - 41) / 500, 0.25, 0.8)); ctx.beginPath(); ctx.arc(0, 0, 6.5 * q[2], 0, 7); ctx.restore(); fillStroke(lit(c, b(15, 0), [0, 1, 0]), Math.max(1.2, q[2] * 0.8)); });
      const d1 = P(b(8, -4)), d2 = P(b(24, 6)); if (d1) drawDie(d1[0], d1[1] - 4 * d1[2], 9 * d1[2], 3, 0.3); if (d2) drawDie(d2[0], d2[1] - 4 * d2[2], 9 * d2[2], 1, -0.5);
      cardHouse(o.cards || 0);
    });
  }
  if (!hide.has('table')) {
    put([SPOTS.trix[0], 7, SPOTS.trix[2]], () => box3(SPOTS.trix[0], 0, SPOTS.trix[2], 54, 14, 54, { top: '#e8c07a', side: '#b8904a', front: '#c9a05a' }, { seed: 576 }), 20);
    put([268, 4, 322], () => {
      const at = box3(268, 0, 322, 54, 6, 54, { top: '#e8c89a', side: '#c9a26a', front: '#d8b58a' }, { seed: 573, yaw: 0.3 });
      poly([at(-27, 6, -27), at(27, 6, -27), at(27, 50, -44), at(-27, 50, -44)], lit('#e8c89a', at(0, 30, -30), [0, 1, 0]), { seed: 575, lw: ink(at(0, 30, -30), 0.8) });
      if (at.top) poly([at(-14, 6.5, -12), at(14, 6.5, -8), at(-4, 6.5, 16)], lit('#f0b84a', at(0, 6, 0), [0, 1, 0]), { seed: 574, lw: ink(at(0, 6, 0), 0.6) });
    }, 20);
  }
  // the armchair, turned to the TV
  if (!hide.has('chair')) {
    const part = (lx, lz, w, h, d, y0, col, seed) => { const [dx, dz] = turn(CHAIR.yaw, lx, lz); put([CHAIR.x + dx, y0 + h / 2, CHAIR.z + dz], () => box3(CHAIR.x + dx, y0, CHAIR.z + dz, w, h, d, col, { yaw: CHAIR.yaw, seed })); };
    part(0, -38, 92, 104, 22, 0, { top: '#5a8a6a', side: '#3f6a52', front: '#4a7a5e' }, 581);
    part(0, 6, 92, 42, 70, 0, { top: '#62967a', side: '#3f6a52', front: '#4a7a5e' }, 582);
    part(-52, 2, 18, 64, 82, 0, { top: '#4f8266', side: '#35604a', front: '#3f6a52' }, 583);
    part(52, 2, 18, 64, 82, 0, { top: '#4f8266', side: '#35604a', front: '#3f6a52' }, 584);
  }
  // the beanbag
  if (!hide.has('bag')) put([BAG.x, 20, BAG.z], () => { const q = P([BAG.x, 0, BAG.z]); if (!q) return; const k = q[2], sq = o.bagSquash == null ? 1 : o.bagSquash; wobPath(q[0], q[1] - 26 * k * sq, 62 * k / Math.sqrt(sq), 32 * k * sq, 585, 0.05, 16, (a) => 1 + Math.sin(a) * 0.12); fillStroke(lit('#8a5a9a', [BAG.x, 30, BAG.z], null), Math.max(2.5, 3.6 * k)); ctx.strokeStyle = 'rgba(42,22,12,.4)'; ctx.lineWidth = Math.max(1.5, 1.6 * k); ctx.beginPath(); ctx.moveTo(q[0] - 30 * k, q[1] - 44 * k * sq); ctx.quadraticCurveTo(q[0], q[1] - 30 * k * sq, q[0] + 34 * k, q[1] - 46 * k * sq); ctx.stroke(); });
  // the floor lamp in the back corner
  if (!hide.has('lamp')) put([LAMP.x, 120, LAMP.z], () => {
    const b = P([LAMP.x, 0, LAMP.z]), tp = P([LAMP.x, 232, LAMP.z]); if (!b || !tp) return;
    ctx.beginPath(); ctx.ellipse(b[0], b[1], 24 * b[2], 7 * b[2], 0, 0, 7); fillStroke(lit('#3a2a1e', [LAMP.x, 2, LAMP.z], [0, 1, 0]), Math.max(2, 2.6 * b[2]));
    line3([LAMP.x, 2, LAMP.z], [LAMP.x, 232, LAMP.z], ink([LAMP.x, 120, LAMP.z], 3.2));
    const k = tp[2], on = o.lamp || 0;
    if (on > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,130,${0.2 * on})`; ctx.beginPath(); ctx.moveTo(tp[0] - 30 * k, tp[1] + 4 * k); ctx.lineTo(tp[0] + 30 * k, tp[1] + 4 * k); ctx.lineTo(b[0] + 120 * b[2], b[1] + 6 * b[2]); ctx.lineTo(b[0] - 120 * b[2], b[1] + 6 * b[2]); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(tp[0] - 42 * k, tp[1] + 6 * k); ctx.lineTo(tp[0] + 42 * k, tp[1] + 6 * k); ctx.lineTo(tp[0] + 24 * k, tp[1] - 52 * k); ctx.lineTo(tp[0] - 24 * k, tp[1] - 52 * k); ctx.closePath();
    fillStroke(on > 0 ? '#ffe9b0' : lit('#c9b087', [LAMP.x, 240, LAMP.z], null), Math.max(2.5, 3.2 * k));
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, k); ctx.beginPath(); ctx.moveTo(tp[0] + 10 * k, tp[1] + 6 * k); ctx.lineTo(tp[0] + 10 * k, tp[1] + 30 * k); ctx.stroke(); ctx.beginPath(); ctx.arc(tp[0] + 10 * k, tp[1] + 32 * k, 2.5 * k, 0, 7); ctx.fillStyle = INK; ctx.fill();
  });
  // the bookshelf on the right wall
  if (!hide.has('shelf') && cam.p[0] < RW - 50) put([SHELF.x, 120, SHELF.z], () => { // not when the camera is out past that wall: it would be looking at the back of it
    const at = box3(SHELF.x, 0, SHELF.z, 210, 250, 40, { top: '#6a4426', side: '#5a3a22', front: '#3a2418' }, { yaw: -Math.PI / 2, seed: 591 });
    if (!at.front) return;
    for (let r = 0; r < 4; r++) {
      const y = 8 + r * 60; line3(at(-105, y + 52, 20.4), at(105, y + 52, 20.4), ink(at(0, y, 20), 2.2), '#6a4426');
      let x = -98; for (let i = 0; x < 86; i++) { const w = 9 + hash(r, i) * 12, h = 30 + hash(r, i, 2) * 18, lean = hash(r, i, 3) > 0.86 ? 8 : 0; if (hash(r, i, 4) > 0.2) poly([at(x, y, 20.6), at(x + w, y, 20.6), at(x + w + lean, y + h, 20.6), at(x + lean, y + h, 20.6)], lit(['#d9463b', '#4a6fd1', '#f0c22a', '#5bb04a', '#e8dcc0', '#8a5bd1'][Math.floor(hash(r, i, 5) * 6)], at(x, y, 30), [-1, 0, 0]), { seed: 600 + r * 20 + i, lw: ink(at(x, y, 20), 0.6), wob: 0.6 }); x += w + 2 + lean; }
    }
  });
  // a plant in the corner by the TV, doing better than anyone
  if (!hide.has('plant')) put([-418, 40, 650], () => {
    box3(-418, 0, 650, 42, 38, 42, { top: '#3a2418', side: '#a8502a', front: '#c0623a' }, { seed: 595 });
    const q = P([-418, 38, 650]); if (!q) return; const k = q[2];
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.42 + Math.sin(t * 0.8 + i) * 0.03, L = (70 + hash(i, 3) * 50) * k; ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(a + Math.PI / 2); wobPath(0, -L * 0.55, 13 * k, L * 0.55, 596 + i, 0.06, 12); fillStroke(lit(i % 2 ? '#3f8f4a' : '#2f7a3e', [-418, 100, 650], null), Math.max(2, 2.4 * k)); ctx.restore(); }
  });
  // two balloons that gave up, and one that has not yet
  if (!hide.has('balloons')) {
    for (const [x, z, c, s] of [[206, 600, '#e86fa8', 1], [-60, 590, '#f0c22a', 0.8]]) put([x, 8, z], () => { const q = P([x, 0, z]); if (!q) return; wobPath(q[0], q[1] - 9 * q[2] * s, 19 * q[2] * s, 10 * q[2] * s, 597 + x, 0.1, 10); fillStroke(lit(c, [x, 8, z], null), Math.max(2, 2.4 * q[2])); });
    put([120, 330, 210], () => { const q = P([120 + Math.sin(t * 0.6) * 5, 330, 210]), e = P([126, 150, 214]); if (!q || !e) return; ctx.strokeStyle = 'rgba(244,236,216,.7)'; ctx.lineWidth = Math.max(1.2, q[2]); ctx.beginPath(); ctx.moveTo(q[0], q[1] + 24 * q[2]); ctx.quadraticCurveTo(q[0] + 12 * q[2], (q[1] + e[1]) / 2, e[0], e[1]); ctx.stroke(); wobPath(q[0], q[1], 21 * q[2], 25 * q[2], 599, 0.04, 14); fillStroke(lit('#4a6fd1', [120, 330, 210], null), Math.max(2, 2.6 * q[2])); });
  }
  if (!hide.has('tv')) tvSet3(o.tv || {});
}
// The house of cards on the coffee table. k 0 = standing, 1 = flat.
function cardHouse(k) {
  const bx = CARDS.x, bz = CARDS.z, y = 41.8, card = (x0, y0, x1, y1, z, seed, red) => poly([[bx + z - 11, y + y0, bz + x0], [bx + z + 11, y + y0, bz + x0], [bx + z + 11, y + y1, bz + x1], [bx + z - 11, y + y1, bz + x1]], lit(red ? '#f0d8d0' : PAPER, [bx, y + 10, bz], [0, 0.6, 0.8]), { seed, lw: ink([bx, y, bz], 0.55), wob: 0.5 });
  if (k >= 1) { for (let i = 0; i < 7; i++) { const x = (hash(i, 71) - 0.5) * 30, z = (hash(i, 72) - 0.5) * 34, a = hash(i, 73) * 3; poly([[bx + x - 7 * Math.cos(a), y + 0.3 + i * 0.1, bz + z - 7 * Math.sin(a)], [bx + x + 5 * Math.sin(a), y + 0.3 + i * 0.1, bz + z - 5 * Math.cos(a)], [bx + x + 7 * Math.cos(a), y + 0.3 + i * 0.1, bz + z + 7 * Math.sin(a)], [bx + x - 5 * Math.sin(a), y + 0.3 + i * 0.1, bz + z + 5 * Math.cos(a)]], lit(i % 2 ? '#f0d8d0' : PAPER, [bx, y, bz], [0, 1, 0]), { seed: 620 + i, lw: ink([bx, y, bz], 0.55), wob: 0.5 }); } return; }
  const lean = k * 9, drop = 1 - k;
  for (const [x, lv] of [[-12, 0], [0, 0], [12, 0], [-6, 1], [6, 1], [0, 2]]) {
    const y0 = lv * 15 * drop, sp = 4.5 + lean * (1 + lv);
    card(x - sp, y0, x, y0 + 15 * drop, 0, 630 + x + lv * 9, lv % 2); card(x + sp, y0, x, y0 + 15 * drop, 0.4, 640 + x + lv * 9, !(lv % 2));
  }
  for (const [x, lv] of [[-6, 1], [6, 1], [0, 2]]) card(x - 7, lv * 15 * drop, x + 7, lv * 15 * drop, 0.2, 650 + x + lv, 0);
}

// ---------------------------------------------------------------- the TV set
// tv.on 0..1 (switching on), tv.show(k) draws the picture in a 400 x 300 box, tv.jolt = how hard it has just been knocked,
// tv.ears false = somebody is standing where the aerial goes
function tvSet3(tv) {
  put([TV.x, 90, TV.z], () => {
    const jolt = tv.jolt || 0, wobb = Math.sin(t * 46) * jolt;
    const J = (p) => [p[0] + wobb * 1.2, p[1] + Math.abs(wobb) * 0.8, p[2]];
    const A = (x, y, z) => J(tvAt(x, y, z));
    // legs
    for (const [x, z] of [[-70, -32], [70, -32], [-70, 32], [70, 32]]) { const a = tvAt(x, 2, z), b = tvAt(x * 1.16, -TV.y0, z * 1.25); line3(J(a), b, ink(a, 3.4), '#2a160c'); }
    // the aerial
    for (const [ex, ey, ez] of [[-58, 236 + Math.sin(t * 30) * jolt * 3, -6], [50, 246 - Math.sin(t * 30) * jolt * 3, -6]]) { const a = A(0, 128, 0), b = A(ex, ey, ez), q = P(b); line3(a, b, ink(a, 1.6)); if (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 4.6 * q[2], 0, 7); fillStroke(lit('#c9c9d6', b, null), Math.max(1.5, q[2] * 1.2)); } }
    // the cabinet
    const c = Math.cos(TV.yaw), s = Math.sin(TV.yaw), cx = TV.x + wobb * 1.2, y0 = TV.y0 + Math.abs(wobb) * 0.8;
    const at = box3(cx, y0, TV.z, TV.w, TV.h, TV.d, { top: '#9a6a3c', side: '#7a4f2e', front: '#8a5a32', back: '#5a3a22' }, { yaw: TV.yaw, seed: 542 });
    void c; void s;
    if (at.back) { for (let i = 0; i < 6; i++) line3(at(-50, 40 + i * 12, -46.4), at(50, 40 + i * 12, -46.4), ink(at(0, 60, -46), 1.3), 'rgba(255,214,170,.13)'); const p0 = at(40, 14, -46.5), q0 = P(p0); if (q0) { const e = P([TV.x - 40, 0, TV.z + 120]); if (e) { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, q0[2] * 2); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.quadraticCurveTo(q0[0], e[1], e[0], e[1]); ctx.stroke(); } } }
    if (at.side || at.left || at.right) { /* plain wood */ }
    if (!at.front) return;
    const z = 46.3;
    // wood grain, the knob panel, two knobs and the little light
    for (let y = 12; y < 124; y += 13) line3(at(-84, y, z), at(84, y + 1.5, z), ink(at(0, y, z), 0.5), 'rgba(0,0,0,.16)', { cap: 'butt' });
    poly([at(54, 12, z + 0.2), at(82, 12, z + 0.2), at(82, 116, z + 0.2), at(54, 116, z + 0.2)], lit('#6a4426', at(68, 60, z), TV_N), { seed: 544, lw: ink(at(68, 60, z), 0.7) });
    for (const ky of [94, 64]) { const q = P(at(68, ky, z + 2)); if (q) { wobPath(q[0], q[1], 9.5 * q[2], 9.5 * q[2], 545 + ky, 0.04, 12); fillStroke(lit('#e0c89a', at(68, ky, z), TV_N), Math.max(2, q[2] * 1.6)); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, q[2] * 1.2); const ka = ky === 94 ? (tv.knob || 0) : 0.6; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.sin(ka) * 8 * q[2], q[1] - Math.cos(ka) * 8 * q[2]); ctx.stroke(); } }
    for (let i = 0; i < 4; i++) line3(at(60, 40 - i * 6, z + 0.4), at(76, 40 - i * 6, z + 0.4), ink(at(68, 30, z), 0.6), 'rgba(20,10,6,.7)', { cap: 'butt' });
    const led = P(at(68, 18, z + 0.6)); if (led) { const onNow = (tv.on || 0) > 0.5; ctx.beginPath(); ctx.arc(led[0], led[1], 2.6 * led[2], 0, 7); ctx.fillStyle = onNow ? '#7cff6a' : (Math.sin(t * 3) > 0 ? '#ff3a2a' : '#6a1a14'); ctx.fill(); if (!onNow && Math.sin(t * 3) > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(led[0], led[1], 9 * led[2], 0, 7); ctx.fillStyle = 'rgba(255,60,40,.25)'; ctx.fill(); ctx.restore(); } }
    // the glass
    const o0 = at(-78, 112, z + 0.3), ux = sub(at(48, 112, z + 0.3), o0), vy = sub(at(-78, 18, z + 0.3), o0);
    const quad = [o0, add(o0, ux), add(add(o0, ux), vy), add(o0, vy)];
    poly(quad, '#0c1216', { seed: 543, lw: 0, wob: 0 });
    const on = tv.on || 0;
    onPlane(o0, ux, vy, 400, 300, (k) => {
      if (on > 0 && tv.show) {
        const open = on < 1 ? 1 - Math.pow(1 - clamp((on - 0.25) / 0.75), 3) : 1, lineK = Math.min(1, on * 4);
        ctx.save(); ctx.translate(200, 150); ctx.scale(1, Math.max(0.01, open)); ctx.translate(-200, -150);
        tv.show(k); ctx.restore();
        if (on < 1) { ctx.fillStyle = `rgba(255,255,255,${1 - open})`; ctx.fillRect(200 - 200 * lineK, 150 - 4 - 150 * open, 400 * lineK, 8 + 300 * open); ctx.fillStyle = '#0c1216'; ctx.fillRect(0, 0, 400, 150 - 150 * open - 4); ctx.fillRect(0, 150 + 150 * open + 4, 400, 150); }
        // scan lines, dark corners
        if (k > 0.5) { ctx.fillStyle = 'rgba(0,0,0,.13)'; const step = k > 1.6 ? 4 : 7; for (let y = 0; y < 300; y += step) ctx.fillRect(0, y, 400, step * 0.4); }
        const vg = ctx.createRadialGradient(200, 150, 110, 200, 150, 280); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, 400, 300);
      } else if (tv.dot > 0) { ctx.fillStyle = `rgba(255,255,255,${tv.dot})`; ctx.beginPath(); ctx.arc(200, 150, 5 + 12 * tv.dot, 0, 7); ctx.fill(); }
      // a streak of reflection across the glass
      ctx.fillStyle = `rgba(255,255,255,${on > 0 ? 0.06 : 0.09})`; ctx.beginPath(); ctx.moveTo(24, 14); ctx.lineTo(170, 14); ctx.lineTo(24, 170); ctx.closePath(); ctx.fill();
      if (tv.glass) tv.glass(k);
    });
    poly(quad, null, { seed: 543, lw: ink(TV_SCREEN, 2.4), wob: 0.8 });
  });
}

// ---------------------------------------------------------------- small things the blobs have with them
// A fly. (x, y) on the screen.
export function fly(x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; const f = Math.sin(t * 70) * 0.5;
  for (const d of [-1, 1]) { ctx.save(); ctx.rotate(d * (0.6 + f)); ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.22, s * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.fill(); ctx.restore();
}
// The snore of somebody who is not going to wake up: three z's drifting off. a = seconds.
export function zzz(x, y, s, a) { for (let i = 0; i < 3; i++) { const k = ((a * 0.5 + i / 3) % 1); txt('z', x + k * s * 0.6 + Math.sin(k * 6) * s * 0.08, y - k * s, s * (0.22 + k * 0.2), `rgba(255,244,214,${0.9 * (1 - k)})`, 'center'); } }
