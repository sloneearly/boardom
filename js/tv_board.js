// Draws THE BACKLOT (a casino floor) on the TV: a tilted 2.5D view of the map in board.js.
// Ground positions are (x, y), height is z. A soft camera follows whoever is moving.
import * as B from './board.js?v=12271139';
import { ITEMS } from './content.js?v=12271139';
import { gnow, SPEED, opts } from './game.js?v=12271139';
import { play } from './audio.js?v=12271139';
import { drawStaff } from './cast.js?v=12271139';
import { burst } from './fx.js?v=12271139';
import { drawCake, drawFamous } from './fun_draw.js?v=12271139';
import { setView, stepLife, lifeItems, lifeOff, drawBank, bankRunner, drawTable, carlAt, patIsOut, bankBusy } from './tv_life.js?v=12271139';
import { FAMOUS_NAME } from './content.js?v=12271139';
import { ctx, t, S, INK, CREAM, PAPER, wobPath, wobRect, fillStroke, txt, txtFit, wobText, panel, font, drawBlob, drawSoup, drawZimblort, quiet, hash, boil, keep, keeping, still, posed, puppet } from './draw.js?v=12271139';

const VIEW = { x: 462, y: 322, w: 905, h: 590 }; // where the board sits on the TV
const KY = 0.68, KZ = 0.84;                       // how much the ground is squashed, how tall height looks
const FIT = { x: 500, y: 300, z: 0.8 }, WIDE = { x: 500, y: 300, z: 0.86 };
const cam = { ...FIT };
const P = (x, y, z = 0) => [VIEW.x + (x - cam.x) * cam.z, VIEW.y + ((y - cam.y) * KY - z * KZ) * cam.z];
const PN = (id, dz = 0) => { const n = B.NODES[id]; return P(n.x, n.y, n.z + dz); };

// ---------------------------------------------------------------- token animation
const anim = {}; // pid -> { from, to, k, kind }
const DUR = { walk: 0.32, jump: 0.66, slide: 0.46, fly: 1.5 };
const hops = {}, squashes = {};
// The cannon: the blob hops into the barrel, the fuse burns, then it flies across the floor.
const CAN = B.PROPS.find((q) => q.kind === 'cannon'), MOUTH = [CAN.x + 40, CAN.y - 8, 58];
const loads = {}; // pid -> seconds since the blob started climbing in
let boom = 0;
export function cannonFx(pid) { loads[pid] = 0; }
const LOAD_IN = 0.6;
export function hopToken(pid) { hops[pid] = 0; }
export function squashToken(pid) { squashes[pid] = 0; }
// Space Zero: the blob sinks into the floor. sinks[pid] runs 0 to 1, then the token is gone until the game puts it back
const sinks = {};
export function sinkToken(pid) { sinks[pid] = 0; }
function stepAnim(dt) {
  for (const p of S.players) {
    let a = anim[p.id];
    if (!a) a = anim[p.id] = { from: p.pos, to: p.pos, k: 1, kind: 'walk', pop: 1 };
    if (a.to !== p.pos) {
      const e = B.NODES[a.to] && B.NODES[a.to].next.find((x) => x.to === p.pos);
      if (e) anim[p.id] = a = { from: a.to, to: p.pos, k: 0, kind: e.jump ? 'jump' : e.slide ? 'slide' : 'walk', pop: 1 };
      else if (loads[p.id] != null) { delete loads[p.id]; boom = 1; anim[p.id] = a = { from: p.pos, to: p.pos, k: 0, kind: 'fly', pop: 1 }; const [bx, by] = P(...MOUTH); burst('dust', bx, by, 16, { w: 40, size: 14 }); burst('star', bx, by, 12, { speed: 480 }); }
      else anim[p.id] = a = { from: p.pos, to: p.pos, k: 1, kind: 'walk', pop: 0 }; // teleport: pop in
    }
    if (a.k < 1) {
      a.k = Math.min(1, a.k + dt / DUR[a.kind]);
      if (a.k >= 1) { const big = a.kind === 'jump' || a.kind === 'fly'; squashes[p.id] = a.kind === 'walk' ? 0.12 : 0; const [sx, sy] = P(...tokenWorld(p)); burst('dust', sx, sy + 4, big ? 14 : 3, { w: 30, size: big ? 12 : 7 }); }
    }
    if (loads[p.id] != null) loads[p.id] += dt;
    if (hops[p.id] != null) { hops[p.id] += dt; if (hops[p.id] > 0.7) delete hops[p.id]; }
    if (squashes[p.id] != null) { squashes[p.id] += dt; if (squashes[p.id] > 0.6) delete squashes[p.id]; }
    if (a.pop < 1) a.pop = Math.min(1, a.pop + dt * 3);
    if (sinks[p.id] != null) { sinks[p.id] += dt / 1.3; if (sinks[p.id] > 1 && !(S.odd && S.odd.zero)) delete sinks[p.id]; }
  }
}
const moving = (p) => anim[p.id] && anim[p.id].k < 1;
const flying = (p) => loads[p.id] != null || (anim[p.id] && anim[p.id].kind === 'fly' && anim[p.id].k < 1);
// World position of a token, including the hop between spaces and spreading out a crowd.
function tokenWorld(p) {
  const a = anim[p.id] || { from: p.pos, to: p.pos, k: 1, kind: 'walk' };
  const A = B.NODES[a.from] || B.NODES[B.START], Z = B.NODES[a.to] || B.NODES[B.START];
  const k = a.k, e = k * k * (3 - 2 * k);
  if (loads[p.id] != null) { // hopping up into the cannon
    const q = Math.min(1, loads[p.id] / LOAD_IN);
    return [Z.x + (MOUTH[0] - Z.x) * q, Z.y + (MOUTH[1] - Z.y) * q, MOUTH[2] * q + Math.sin(q * Math.PI) * 46];
  }
  if (a.kind === 'fly' && k < 1) return [MOUTH[0] + (Z.x - MOUTH[0]) * k, MOUTH[1] + (Z.y - MOUTH[1]) * k, MOUTH[2] * (1 - k) + Math.sin(k * Math.PI) * 250];
  let x = A.x + (Z.x - A.x) * e, y = A.y + (Z.y - A.y) * e, z = A.z + (Z.z - A.z) * e;
  if (k < 1) z += Math.sin(k * Math.PI) * (a.kind === 'jump' ? 120 : a.kind === 'slide' ? 8 : 22);
  if (hops[p.id] != null) z += Math.abs(Math.sin(hops[p.id] * 9)) * 26 * (1 - hops[p.id] / 0.7);
  else {
    const same = S.players.filter((q) => q.pos === p.pos && !moving(q));
    if (same.length > 1) { const i = same.indexOf(p), ang = (i / same.length) * Math.PI * 2 + 0.4, r = Math.max(22, same.length * 7); /* a full house on one space spreads out wide enough to tell the blobs apart */ x += Math.cos(ang) * r; y += Math.sin(ang) * r * 0.9; }
  }
  return [x, y, z];
}
// Where a player's token is on screen right now (used for the floating +coins text).
export function tokenScreen(p) { const [x, y, z] = tokenWorld(p); return P(x, y, z); }

// The camera that puts a point of the floor at (sx, sy) on screen, without ever showing past the edge of the carpet.
// Which side of the screen the turn card goes on: true is the right. A blob out on the right of the floor gets it on the left.
export const menuSide = (p) => (B.NODES[p.pos] || B.NODES[B.START]).x < (opts.calm ? 500 : 760);
export const camNow = () => ({ ...cam }); // tests
export const nodeScreen = (id) => PN(id);
function aim(x, y, h, z, sx, sy) {
  const cx = x - (sx - VIEW.x) / z, cy = y - ((sy - VIEW.y) / z + h * KZ) / KY;
  return { z, x: Math.max(VIEW.x / z + FLOOR.x0, Math.min(FLOOR.x1 - (925 - VIEW.x) / z, cx)), y: Math.max(FLOOR.y0 + (VIEW.y / z - WALL_H * KZ) / KY, Math.min(FLOOR.y1 + 40 - (596 - VIEW.y) / z / KY, cy)) };
}
function stepCamera(dt) {
  let target = FIT, rate = 2.6;
  const cur = S.players[S.cur];
  if (boom > 0) boom = Math.max(0, boom - dt * 2.5);
  if (S.phase === 'board' && cur && !S.wheel && !flying(cur)) {
    target = WIDE; // the whole floor: at a fork, on the map, between turns, and always in calm mode
    if (!opts.calm && !S.junction && !(S.menu && S.menu.look)) {
      if (S.focus && B.NODES[S.focus.id]) { const n = B.NODES[S.focus.id]; target = aim(n.x, n.y, n.z, S.focus.z || 1.8, 462, 380); rate = 3.4; }
      else if (S.stage === 'start') { const [x, y, z] = tokenWorld(cur); target = cur.bot ? aim(x, y, z, 1.5, 462, 380) : aim(x, y, z, 2.3, menuSide(cur) ? 250 : 680, 440); }
      else if (S.stage === 'go') { const [x, y, z] = tokenWorld(cur); target = aim(x, y, z, 1.35, 462, 372); }
    }
  }
  const k = Math.min(1, dt * rate);
  const was = `${cam.x}|${cam.y}|${cam.z}`;
  cam.x += (target.x - cam.x) * k; cam.y += (target.y - cam.y) * k; cam.z += (target.z - cam.z) * k;
  if (keeping() && Math.abs(target.x - cam.x) < 0.6 && Math.abs(target.y - cam.y) < 0.6 && Math.abs(target.z - cam.z) < 0.003) Object.assign(cam, { x: target.x, y: target.y, z: target.z }); // come to a real stop, so the kept pictures fit
  camKey = `${cam.x}|${cam.y}|${cam.z}`; camStill = camKey === was;
}

// ---------------------------------------------------------------- kept pictures of the board (draw.js, keep)
// While the camera stands still a part is kept exactly as it looks on the screen. While it moves, one picture of the
// part, drawn from a fixed camera, is slid and stretched to fit: from above, the floor only ever moves and scales.
let camKey = '', camStill = false;
const PIN = { x: 500, y: 300, z: 1.3 };
function held(id, key, rect, draw, frames = 3) {
  if (!keeping()) return draw();
  if (camStill) return still(id, key + camKey, ...rect(), draw, frames);
  const c = { ...cam }; Object.assign(cam, PIN);
  const [x, y, w, h] = rect(); let pic;
  try { pic = keep('pin ' + id, key, x, y, w, h, draw, 1); } finally { Object.assign(cam, c); }
  const q = c.z / PIN.z, s = ctx.getTransform().a;
  ctx.drawImage(pic, VIEW.x + (PIN.x - c.x) * c.z + (x - VIEW.x) * q, VIEW.y + (PIN.y - c.y) * KY * c.z + (y - VIEW.y) * q, pic.width / s * q, pic.height / s * q);
}
// The whole floor when the camera is pinned, or just what is on the screen when it stands still.
const floorRect = () => { if (camStill) return [0, 0, VIEW.w + 22, VIEW.h + 8]; const [x0, y0] = P(FLOOR.x0, FLOOR.y0, WALL_H), [x1, y1] = P(FLOOR.x1, FLOOR.y1, -34); return [x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16]; };
const groundKey = () => JSON.stringify([S.b.twist, S.b.traps, S.b.light <= 2 ? S.b.light : 9]);
// A small tag at a spot on the screen, kept by its size. draw gets the zoom and paints around 0, 0.
function kept(look, x, y, [l, u, w, h], draw) { ctx.save(); ctx.translate(x, y); if (!puppet(look, 20 * cam.z, l / 20, u / 20, w / 20, h / 20, (s) => draw(s / 20))) draw(cam.z); ctx.restore(); }
// Something that stands at a place on the floor, kept as a picture by its size (draw.js, puppet). The camera can go anywhere
// and come back, and nothing is painted again. look: everything it depends on. The box is in floor units around the spot.
// draw paints it the usual way, with P and cam. The clock is held (posed), so what depends on it goes in the look.
export function stood(look, kin, [x, y, up = 0], [l, u, w, h], draw, frames = 3) {
  if (!keeping()) return draw();
  const z = cam.z, [sx, sy] = P(x, y, up);
  if (sx + (l + w) * z < -10 || sx + l * z > VIEW.w + 30 || sy + (u + h) * z < -10 || sy + u * z > VIEW.h + 16) return; // the camera cannot see it
  const paint = (s) => { const c = { ...cam }; cam.z = s / 50; cam.x = x + VIEW.x / cam.z; cam.y = y + (VIEW.y / cam.z - up * KZ) / KY; try { posed(draw); } finally { Object.assign(cam, c); } };
  ctx.save(); ctx.translate(sx, sy); const ok = puppet(look, 50 * z, l / 50, u / 50, w / 50, h / 50, paint, { kin, frames, hold: !camStill }); ctx.restore();
  if (!ok) draw();
}
const BOXES = { slots: [-72, -74, 146, 82], chips: [-46, -70, 92, 86], cards: [-46, -66, 92, 80], dice: [-40, -46, 88, 62], vault: [-74, -98, 150, 106], shop: [-58, -110, 120, 116], spotlight: [-52, -68, 104, 88], cannon: [-96, -78, 164, 94], booth: [-40, -76, 90, 82], machine: [-34, -76, 74, 82] };
// Each prop as one kept picture, except the ones with somebody moving in them. Their people are kept pictures already.
function heldProp(p) {
  const s = (S.b.slots || {})[p.at], owner = s && s.owner, out = p.kind === 'booth' && patIsOut(), n = S.b.bank || 0;
  const busy = p.kind === 'table' || p.kind === 'lurk' || (p.kind === 'cannon' && (boom > 0 || Object.keys(loads).length > 0)) || (p.kind === 'vault' && bankBusy());
  if (busy || !keeping()) return prop(p);
  const flick = p.kind === 'spotlight' ? `${S.b.light}|${S.b.light <= 2 && Math.sin(t * 10) > 0}` : out ? `out${Math.floor(t * 4) % 2}` : p.kind === 'vault' ? n : owner || '', now = t;
  if (p.kind === 'shop') carlAt(...P(p.x, p.y)); // he stands behind the counter
  const id = `prop|${p.kind}|${p.x}|${p.y}`; stood(`${id}|${flick}`, id, [p.x, p.y], BOXES[p.kind], () => prop(p, now));
}

// ---------------------------------------------------------------- pieces of the casino floor
const poly = (pts, fill, lw = 0) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (lw) fillStroke(fill, lw); else { ctx.fillStyle = fill; ctx.fill(); } };
const shade = (hex, k = 0.62) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const FLOOR = { x0: -80, x1: 1080, y0: -130, y1: 660 }, WALL_H = 100;
function floor() {
  const z = cam.z, F = FLOOR;
  // back wall: a velvet curtain with a gold rail of bulbs
  poly([P(F.x0, F.y0, 0), P(F.x1, F.y0, 0), P(F.x1, F.y0, WALL_H), P(F.x0, F.y0, WALL_H)], '#6a1a34', 5);
  ctx.strokeStyle = 'rgba(20,8,30,.35)'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); for (let x = F.x0 + 30; x < F.x1; x += 58) { const [a, b] = P(x, F.y0, 4), [c, d] = P(x + Math.sin(x) * 6, F.y0, WALL_H - 14); ctx.moveTo(a, b); ctx.lineTo(c, d); } ctx.stroke();
  poly([P(F.x0, F.y0, WALL_H - 14), P(F.x1, F.y0, WALL_H - 14), P(F.x1, F.y0, WALL_H), P(F.x0, F.y0, WALL_H)], '#c9972a', 3);
  bulbs(30, (i) => P(F.x0 + 20 + i * 39.3, F.y0, WALL_H - 7), 3.2 * z, (i) => (i + Math.floor(t * 3)) % 3 === 0, '#fff4d6', '#7a5a1a');
  // carpet with a diamond pattern
  const rim = [P(F.x0, F.y0), P(F.x1, F.y0), P(F.x1, F.y1), P(F.x0, F.y1)];
  poly(rim, '#4a1838', 5);
  ctx.save(); poly(rim, '#4a1838'); ctx.clip();
  ctx.strokeStyle = 'rgba(240,194,42,.09)'; ctx.lineWidth = 2 * z;
  ctx.beginPath(); for (let i = -9; i < 14; i++) for (const d of [1, -1]) { const [a, b] = P(i * 90 + (d < 0 ? 790 : 0), F.y0), [c, e] = P(i * 90 + (d < 0 ? 0 : 790), F.y1); ctx.moveTo(a, b); ctx.lineTo(c, e); } ctx.stroke();
  ctx.restore();
  // the front lip of the stage, with chaser bulbs
  poly([P(F.x0, F.y1, 0), P(F.x1, F.y1, 0), P(F.x1, F.y1, -34), P(F.x0, F.y1, -34)], '#2a0f22', 5);
  bulbs(30, (i) => P(F.x0 + 20 + i * 39.3, F.y1, -17), 3.6 * z, (i) => (i + Math.floor(t * 2)) % 2 === 0, '#ffe08a', '#7a5a1a');
  // the felt: one giant gaming table inside The Strip
  const felt = (k) => { ctx.beginPath(); for (let i = 0; i < B.RING_N; i++) { const n = B.NODES['r' + i], [x, y] = P(500 + (n.x - 500) * k, 300 + (n.y - 300) * k); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); };
  felt(0.94); fillStroke('#174f38', 4 * z); felt(0.9); ctx.fillStyle = '#1f6a4a'; ctx.fill();
  felt(0.855); ctx.strokeStyle = 'rgba(240,194,42,.45)'; ctx.lineWidth = 2 * z; ctx.stroke();
  // faint table markings
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 2 * z;
  for (const [x0, x1] of [[150, 440], [560, 850]]) { ctx.beginPath(); for (const y of [498, 540]) { const [a, b] = P(x0, y), [c, d] = P(x1, y); ctx.moveTo(a, b); ctx.lineTo(c, d); } ctx.stroke(); }
  // the road names, painted on the floor, so a fork on the phone can be matched to the TV
  ctx.globalAlpha = 0.85;
  for (const [x, y, s] of [[424, 152, 'THE ALLEY'], [500, 622, 'THE STRIP']]) { const [a, b] = P(x, y); txt(s, a, b, 14 * z, '#ffe08a', 'center', 0); }
  ctx.globalAlpha = 1;
  // the shadow the VIP Balcony throws on the felt, so it reads as a deck you walk under
  { const c0 = B.NODES.c0, c5 = B.NODES.c5; ctx.strokeStyle = 'rgba(10,30,22,.4)'; ctx.lineWidth = 30 * z; ctx.lineCap = 'round'; const a = P(c0.x - 6, c0.y + 6), b = P(c5.x + 6, c5.y + 6); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.lineCap = 'butt'; }
  // High Roller Row glows when the Spotlight is about to fire
  const light = S.b.light;
  if (light <= 2) {
    const [x1, y1] = PN('w0'), [x2, y2] = PN('e3');
    ctx.strokeStyle = light === 0 ? 'rgba(255,240,150,.85)' : `rgba(255,224,138,${0.2 + 0.14 * Math.sin(t * 8)})`;
    ctx.lineWidth = 78 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
  }
}
// The roulette table in the middle of the floor. The hub space sits on its centre.
function rouletteSide() { const z = cam.z, [x, y] = P(500, 300); ctx.save(); ctx.translate(x, y + 8 * z); ctx.scale(1, KY); ctx.beginPath(); ctx.arc(0, 0, 67 * z, 0, 7); fillStroke('#3b2a1a', 4 * z); ctx.restore(); }
function roulette() {
  const z = cam.z, [x, y] = P(500, 300), R = 60 * z, COL = ['#d9463b', '#2a2a33'];
  ctx.save(); ctx.translate(x, y); ctx.scale(1, KY);
  ctx.rotate(S.wheel ? t * 5 : t * 0.25);
  const slices = (r) => { const u = r / 60; ctx.beginPath(); ctx.arc(0, 0, r + 7 * u, 0, 7); fillStroke('#8e4a24', 4 * u); for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * Math.PI / 8, (i + 1) * Math.PI / 8); ctx.closePath(); fillStroke(i === 0 ? '#2faa6a' : COL[i % 2], 1.5 * u); } ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, 7); fillStroke('#c9972a', 3 * u); };
  if (!puppet('roulette', R, -1.2, -1.2, 2.4, 2.4, slices)) slices(R);
  ctx.restore();
}
// Many lines of the same width and color go out as one path and one stroke. The TV draws the board 60 times a second,
// and a few hundred separate strokes a frame were most of its work.
const segs = (list, w, color, dy = 0) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); for (const [a, b] of list) { ctx.moveTo(a[0], a[1] + dy); ctx.lineTo(b[0], b[1] + dy); } ctx.stroke(); };
function bulbs(n, at, r, lit, on, off) {
  for (const want of [true, false]) { ctx.beginPath(); for (let i = 0; i < n; i++) if (lit(i) === want) { const [x, y] = at(i); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } ctx.fillStyle = want ? on : off; ctx.fill(); }
}
const seg = (a, b, w, color, dy = 0) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1] + dy); ctx.lineTo(b[0], b[1] + dy); ctx.stroke(); };
// Walkways. Floor paths are raised stone slabs. The balcony is a red carpet deck on posts.
function roads(high) {
  const z = cam.z, edges = [];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const n of Object.values(B.NODES)) for (const e of n.next) { const m = B.NODES[e.to]; if ((n.z > 0 || m.z > 0) === high) edges.push([P(n.x, n.y, n.z), P(m.x, m.y, m.z), e, n, m]); }
  if (!high) {
    segs(edges, 35 * z, INK, 7 * z);
    segs(edges, 35 * z, INK);
    segs(edges, 28 * z, '#d8c69a');
    ctx.setLineDash([7 * z, 10 * z]); segs(edges, 2.5 * z, 'rgba(42,22,12,.3)'); ctx.setLineDash([]);
  } else {
    // posts first, so the deck sits on top of them
    for (const id of B.BALCONY) { const n = B.NODES[id]; ctx.lineCap = 'butt'; seg(P(n.x, n.y, n.z - 6), P(n.x, n.y, 0), 9 * z, INK); seg(P(n.x, n.y, n.z - 6), P(n.x, n.y, 2), 5 * z, '#c9972a'); ctx.lineCap = 'round'; }
    for (const [a, b, e, n, m] of edges) {
      if (e.jump) { ctx.setLineDash([3 * z, 9 * z]); ctx.strokeStyle = 'rgba(255,224,138,.85)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + 30 * z, Math.min(a[1], b[1]) - 30 * z, b[0], b[1]); ctx.stroke(); ctx.setLineDash([]); continue; }
      // the slide stops short of the space below it and the stairs start past theirs, so they never lie across somebody's face
      if (e.slide) { b[0] = a[0] + (b[0] - a[0]) * 0.8; b[1] = a[1] + (b[1] - a[1]) * 0.8; } else if (n.id === 'r10') { a[0] += (b[0] - a[0]) * 0.3; a[1] += (b[1] - a[1]) * 0.3; }
      const deck = n.type !== '-' && m.type !== '-' && !e.slide && n.z === m.z;
      seg(a, b, (deck ? 24 : 17) * z, INK, deck ? 6 * z : 0); seg(a, b, (deck ? 24 : 17) * z, INK);
      seg(a, b, (deck ? 18 : 11) * z, e.slide ? '#c9972a' : deck ? '#a8243a' : '#b08a5a');
      if (!deck && !e.slide) { ctx.strokeStyle = INK; ctx.lineWidth = 2 * z; for (let k = 0.2; k < 1; k += 0.2) { const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; ctx.beginPath(); ctx.moveTo(x - 6 * z, y - 3 * z); ctx.lineTo(x + 6 * z, y + 3 * z); ctx.stroke(); } }
    }
    for (const [u, v] of [['c0', 'c1'], ['c3', 'c4']]) { const a = PN(u), b = PN(v); txt('VIP', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1, 12 * z, '#ffe08a', 'center', 0); }
    // gold rail along the back of the deck
    const c0 = B.NODES.c0, c5 = B.NODES.c5;
    seg(P(c0.x - 22, c0.y - 14, c0.z + 20), P(c5.x + 22, c5.y - 14, c5.z + 20), 5 * z, INK); seg(P(c0.x - 22, c0.y - 14, c0.z + 20), P(c5.x + 22, c5.y - 14, c5.z + 20), 2.5 * z, '#f0c22a');
    for (let x = c0.x - 22; x <= c5.x + 22; x += 58) seg(P(x, c0.y - 14, c0.z + 20), P(x, c0.y - 14, c0.z + 2), 2.5 * z, INK);
  }
  ctx.lineCap = 'butt';
}
function sign(x, y, text, sub, fill = PAPER, color = INK) {
  const z = cam.z, [sx, sy] = P(x, y);
  font(13 * z); const w = Math.max(ctx.measureText(text).width, sub ? ctx.measureText(sub).width * 0.8 : 0) + 18 * z, h = (sub ? 34 : 22) * z;
  ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 26 * z); ctx.stroke();
  wobRect(sx - w / 2, sy - 26 * z - h, w, h, x + y, 1.5); fillStroke(fill, 3 * z);
  txt(text, sx, sy - 26 * z - h + (sub ? 11 : 11.5) * z, (sub ? 13 : 14) * z, color, 'center');
  if (sub) txt(sub, sx, sy - 26 * z - 9 * z, 10 * z, '#8e4a24', 'center');
}
// One stack of giant casino chips.
function chipStack(x, y, n, colors, r, th = 6) {
  if (n < 1) return;
  const pile = (z) => chips(0, 0, n, colors, r, th, z); ctx.save(); ctx.translate(x, y);
  if (!puppet(`chips|${n}|${colors}|${r}|${th}`, cam.z * 20, -(r + 3) / 20, -((n - 1) * th + r * 0.42 + 3) / 20, (r + 3) / 10, ((n - 1) * th + r * 0.84 + 6) / 20, (s) => pile(s / 20))) pile(cam.z);
  ctx.restore();
}
function chips(x, y, n, colors, r, th, z) {
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.ellipse(x, y - i * th * z, r * z, r * 0.42 * z, 0, 0, 7); fillStroke(colors[i % colors.length], (r > 10 ? 2.5 : 1.6) * z); }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; if (r < 10) return; ctx.lineWidth = 2.5 * z; const ty = y - (n - 1) * th * z;
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.7 * z, ty + Math.sin(a) * r * 0.3 * z); ctx.lineTo(x + Math.cos(a) * r * 0.95 * z, ty + Math.sin(a) * r * 0.4 * z); ctx.stroke(); }
}
function prop(p, now = null) { // now: it is being kept, at this time
  const z = cam.z, [x, y] = P(p.x, p.y);
  const R = (dx, dy, w, h, fill, lw = 3, seed = 7) => { wobRect(x + dx * z, y + dy * z, w * z, h * z, p.x + seed, 1); fillStroke(fill, lw * z); };
  if (p.kind === 'spotlight') {
    // lamp tower with the countdown on it
    ctx.strokeStyle = INK; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.moveTo(x - 9 * z, y); ctx.lineTo(x, y - 34 * z); ctx.lineTo(x + 9 * z, y); ctx.stroke();
    const hot = S.b.light <= 2, at = now == null ? t : now;
    ctx.beginPath(); ctx.arc(x, y - 44 * z, 17 * z, 0, 7); fillStroke(hot ? (Math.sin(at * 10) > 0 ? '#ffe08a' : '#ff8a4a') : '#c9c9d6', 3 * z);
    txt(String(S.b.light), x, y - 43 * z, 20 * z, INK, 'center');
    txt('SPOTLIGHT', x, y + 11 * z, 13 * z, hot ? '#ffe08a' : '#cdb8ee', 'center', 3);
  } else if (p.kind === 'shop') {
    // Catering Carl's snack bar: counter, striped awning, sign on top, and Carl
    if (now == null) carlAt(x, y);
    R(-44, -30, 88, 30, '#e86fa8'); poly([[x + 44 * z, y - 30 * z], [x + 56 * z, y - 38 * z], [x + 56 * z, y - 8 * z], [x + 44 * z, y]], '#b04a7a', 3 * z);
    for (const [dx, c] of [[-28, '#f0c22a'], [-8, '#5bb04a'], [12, '#e8553a'], [30, '#3fb0a8']]) { ctx.beginPath(); ctx.arc(x + dx * z, y - 36 * z, 6 * z, 0, 7); fillStroke(c, 2 * z); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; for (const dx of [-42, 42]) { ctx.beginPath(); ctx.moveTo(x + dx * z, y - 30 * z); ctx.lineTo(x + dx * z, y - 70 * z); ctx.stroke(); }
    for (let i = 0; i < 6; i++) poly([[x + (-48 + i * 16) * z, y - 84 * z], [x + (-32 + i * 16) * z, y - 84 * z], [x + (-30 + i * 16) * z, y - 66 * z], [x + (-50 + i * 16) * z, y - 66 * z]], i % 2 ? '#fff4d6' : '#e8553a', 2.5 * z);
    R(-50, -104, 100, 19, PAPER, 3, 3); txt('SNACKS + ITEMS', x, y - 94 * z, 11.5 * z, INK, 'center');
  } else if (p.kind === 'vault') { drawBank(p);
  } else if (p.kind === 'slots') {
    // three one-armed bandits against the back wall
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 44;
      R(dx - 17, -58, 34, 58, ['#d9463b', '#8a5bd1', '#3fb0a8'][i], 3, i);
      R(dx - 12, -46, 24, 16, '#fff4d6', 2, i + 3);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + (dx - 7 + k * 7) * z, y - 38 * z, 2.6 * z, 0, 7); ctx.fillStyle = ['#d9463b', '#f0c22a', '#5bb04a', '#4a6fd1'][Math.floor(t * (3 + i) + k * 1.7 + i) % 4]; ctx.fill(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * z; ctx.beginPath(); ctx.moveTo(x + (dx + 17) * z, y - 30 * z); ctx.lineTo(x + (dx + 23) * z, y - 44 * z); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + (dx + 23) * z, y - 46 * z, 3.5 * z, 0, 7); fillStroke('#f0c22a', 2 * z);
      ctx.beginPath(); ctx.arc(x + dx * z, y - 62 * z, 5 * z, Math.PI, 0); fillStroke(Math.floor(t * 2 + i) % 2 ? '#ffe08a' : '#ff8a4a', 2 * z);
    }
  } else if (p.kind === 'lurk') { ctx.beginPath(); ctx.ellipse(x, y + 1 * z, 25 * z, 9 * z, 0, 0, 7); fillStroke('#0a0510', 3 * z); ctx.save(); ctx.beginPath(); ctx.rect(x - 60 * z, y - 90 * z, 120 * z, 92 * z); ctx.clip(); drawZimblort(x, y + (13 + 4 * Math.sin(t * 1.1)) * z, 42 * z); ctx.restore(); // a hole in the felt, and half of him
  } else if (p.kind === 'machine') { // one of Grumbo's. The owner's color, their face on top, and what it costs now
    const s = (S.b.slots || {})[p.at], owner = s && S.players.find((q) => q.id === s.owner), c = owner ? (S.characters.find((q) => q.id === owner.char) || {}).color : '#8a7a70';
    miniMachine(x, y, 46 * z, c); if (owner) drawBlob(x, y - 45 * z, 21 * z, owner.char, { noShadow: true });
    else { R(-19, -62, 38, 15, '#d9463b', 2.5, 9); txt('10', x, y - 54 * z, 11 * z, '#fff', 'center'); }
  } else if (p.kind === 'chips') {
    const C1 = ['#d9463b', '#fff4d6'], C2 = ['#4a6fd1', '#fff4d6'], C3 = ['#2a2a33', '#f0c22a'];
    chipStack(x - 22 * z, y - 4 * z, 5, C2, 17); chipStack(x + 22 * z, y - 6 * z, p.n ? 4 : 8, C3, 17); chipStack(x, y + 8 * z, p.n ? 2 : 3, C1, 17);
  } else if (p.kind === 'cards') {
    for (const [rot, dx, c, suit] of [[-0.28, -14, '#d9463b', 0], [0.2, 14, INK, 1]]) {
      ctx.save(); ctx.translate(x + dx * z, y - 26 * z); ctx.rotate(rot);
      wobRect(-17 * z, -26 * z, 34 * z, 52 * z, p.x + dx, 1); fillStroke('#fff4d6', 3 * z);
      ctx.fillStyle = c; ctx.beginPath();
      if (suit === 0) { ctx.moveTo(0, -13 * z); ctx.lineTo(9 * z, 0); ctx.lineTo(0, 13 * z); ctx.lineTo(-9 * z, 0); }
      else { ctx.moveTo(0, -13 * z); ctx.bezierCurveTo(16 * z, 2 * z, 6 * z, 12 * z, 0, 5 * z); ctx.bezierCurveTo(-6 * z, 12 * z, -16 * z, 2 * z, 0, -13 * z); ctx.rect(-2 * z, 4 * z, 4 * z, 9 * z); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  } else if (p.kind === 'dice') {
    for (const [dx, dy, s, f] of [[-16, 0, 30, 5], [16, 6, 24, 2]]) {
      const bx = x + dx * z, by = y + dy * z, q = s * z;
      poly([[bx - q / 2, by - q], [bx - q / 2 + q * 0.3, by - q * 1.3], [bx + q / 2 + q * 0.3, by - q * 1.3], [bx + q / 2, by - q]], '#fff4d6', 2.5 * z);
      poly([[bx + q / 2, by - q], [bx + q / 2 + q * 0.3, by - q * 1.3], [bx + q / 2 + q * 0.3, by - q * 0.3], [bx + q / 2, by]], '#cdb892', 2.5 * z);
      wobRect(bx - q / 2, by - q, q, q, p.x + dx, 1); fillStroke('#fffaf0', 3 * z);
      ctx.fillStyle = INK; const pips = f === 5 ? [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] : [[-1, -1], [1, 1]];
      for (const [px, py] of pips) { ctx.beginPath(); ctx.arc(bx + px * q * 0.27, by - q / 2 + py * q * 0.27, q * 0.09, 0, 7); ctx.fill(); }
    }
  } else if (p.kind === 'cannon') {
    // wheels, a fat barrel aimed across the floor. It swells while a blob is inside, and kicks when it fires.
    const loaded = Object.values(loads).some((v) => v > LOAD_IN), kick = boom * 12, sw = loaded ? 1 + 0.07 * Math.sin(t * 30) : 1;
    ctx.save(); ctx.translate(x - kick * z, y - 16 * z + kick * 0.5 * z); ctx.rotate(-0.72); ctx.scale(1, sw);
    wobRect(-16 * z, -15 * z, 68 * z, 30 * z, 81, 1); fillStroke('#55506a', 3.5 * z);
    wobRect(44 * z, -18 * z, 12 * z, 36 * z, 82, 1); fillStroke('#3a3650', 3 * z);
    wobRect(-22 * z, -11 * z, 10 * z, 22 * z, 83, 1); fillStroke('#3a3650', 3 * z);
    ctx.restore();
    for (const dx of [-14, 12]) { ctx.beginPath(); ctx.arc(x + dx * z - kick * z, y - 5 * z, 13 * z, 0, 7); fillStroke('#8e4a24', 3 * z); ctx.beginPath(); ctx.arc(x + dx * z - kick * z, y - 5 * z, 4 * z, 0, 7); fillStroke('#c9972a', 2 * z); }
    if (loaded) { const [mx, my] = P(...MOUTH); ctx.beginPath(); ctx.arc(mx - 62 * z, my + 44 * z, (4 + 3 * Math.sin(t * 40)) * z, 0, 7); ctx.fillStyle = '#ffe08a'; ctx.fill(); }
    txt('CANNON', x - 32 * z, y - 4 * z, 13 * z, '#fff4d6', 'right', 3.5); // beside it. Under it is the edge of the stage
  } else if (p.kind === 'booth') {
    // Security: a guard booth with a flashing light on the roof
    poly([[x + 28 * z, y - 52 * z], [x + 40 * z, y - 60 * z], [x + 40 * z, y - 8 * z], [x + 28 * z, y]], '#1f3668', 3 * z);
    R(-28, -52, 56, 52, '#2f4f9a', 3.5);
    R(-20, -44, 40, 22, '#bfe3ff', 2.5, 2);
    const out = patIsOut();
    if (!out) { ctx.beginPath(); ctx.arc(x, y - 26 * z, 9 * z, Math.PI, 0); fillStroke('#55506a', 2 * z); R(-11, -37, 22, 5, INK, 0, 4); } // the guard, mostly hat, unless there is somebody to run after
    poly([[x - 34 * z, y - 52 * z], [x - 20 * z, y - 62 * z], [x + 44 * z, y - 62 * z], [x + 32 * z, y - 52 * z]], '#fff4d6', 3 * z);
    const red = out && Math.floor((now == null ? t : now) * 4) % 2; // the light only goes round when somebody is getting away with something
    ctx.beginPath(); ctx.arc(x + 4 * z, y - 63 * z, 7 * z, Math.PI, 0); fillStroke(red ? '#ff5a4a' : out ? '#5a8aff' : '#3a4a7a', 2.5 * z);
    R(-26, -18, 52, 14, '#fff4d6', 2, 6); txt('SECURITY', x, y - 10.5 * z, 9.5 * z, INK, 'center');
  } else if (p.kind === 'table') {
    // Zimblort deals at a card table. Most nights there are three people losing at it (tv_life.js)
    if (!lifeOff()) { drawTable(x, y); return; }
    drawZimblort(x, y - 22 * z, 46 * z);
    ctx.strokeStyle = INK; ctx.lineWidth = 5 * z; for (const dx of [-34, 34]) { ctx.beginPath(); ctx.moveTo(x + dx * z, y - 12 * z); ctx.lineTo(x + dx * z, y + 6 * z); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, y - 8 * z, 54 * z, 17 * z, 0, 0, 7); fillStroke('#8e4a24', 3.5 * z);
    ctx.beginPath(); ctx.ellipse(x, y - 12 * z, 54 * z, 17 * z, 0, 0, 7); fillStroke('#8e4a24', 3.5 * z);
    ctx.beginPath(); ctx.ellipse(x, y - 12 * z, 46 * z, 12.5 * z, 0, 0, 7); fillStroke('#2faa6a', 2.5 * z);
    for (const [dx, r] of [[-16, -0.3], [-4, 0], [8, 0.3]]) { ctx.save(); ctx.translate(x + dx * z, y - 13 * z); ctx.rotate(r); ctx.scale(1, 0.6); wobRect(-6 * z, -8 * z, 12 * z, 16 * z, dx, 0.6); fillStroke('#fff4d6', 2 * z); ctx.restore(); }
    chipStack(x + 30 * z, y - 12 * z, 3, ['#d9463b', '#fff4d6'], 8);
  }
}
function barricade() {
  const z = cam.z, [x, y] = PN(B.GATE_AT[S.b.gate]);
  for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x + d * 20 * z, y - 30 * z); ctx.lineTo(x + d * 24 * z, y + 2 * z); ctx.stroke(); }
  wobRect(x - 30 * z, y - 34 * z, 60 * z, 15 * z, 91, 1); fillStroke('#f0b429', 3 * z);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 28 * z, y - 33 * z, 56 * z, 13 * z); ctx.clip(); ctx.strokeStyle = INK; ctx.lineWidth = 5 * z;
  for (let i = -3; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 14 * z, y - 36 * z); ctx.lineTo(x + (i * 14 - 12) * z, y - 16 * z); ctx.stroke(); }
  ctx.restore();
  txt('CLOSED', x, y - 46 * z, 11 * z, '#ffe08a', 'center', 3);
}
// The Tax Ghost. It glides from space to space, and when it has taken somebody's coins it sinks into the
// floor and rises somewhere else. Pale, see-through, hollow eyes that follow whoever is moving.
const gh = { id: null, x: 0, y: 0, z: 0, fade: 1, to: null, scare: 0, victim: null };
export function ghostFx(pid) { gh.scare = 1.5; gh.victim = pid; }
function stepGhost(dt) {
  const id = S.b.tax, n = id && B.NODES[id];
  if (gh.scare > 0) gh.scare = Math.max(0, gh.scare - dt);
  if (!n) { gh.id = null; return; }
  if (gh.id === null) { gh.id = id; gh.x = n.x; gh.y = n.y; gh.z = n.z; gh.fade = 0; }
  if (gh.id !== id && gh.to !== id) {
    const o = B.NODES[gh.id], near = o && (o.next.some((e) => e.to === id && !e.jump && !e.slide) || Math.hypot(o.x - n.x, o.y - n.y) < 130);
    if (near) gh.id = id; else gh.to = id; // far away: sink here, rise there
  }
  if (gh.to) { gh.fade -= dt * 3.2; if (gh.fade <= 0) { const m = B.NODES[gh.to]; gh.id = gh.to; gh.to = null; gh.x = m.x; gh.y = m.y; gh.z = m.z; gh.fade = 0; } }
  else { const m = B.NODES[gh.id], k = Math.min(1, dt * 7); gh.x += (m.x - gh.x) * k; gh.y += (m.y - gh.y) * k; gh.z += (m.z - gh.z) * k; gh.fade = Math.min(1, gh.fade + dt * 2.2); }
}
// x, y: where the hem touches down. s: how tall. look: where the eyes point (-1..1 each way). open: 0..1 mouth.
export function drawGhost(x, y, s, o = {}) {
  const glitch = hash(Math.floor(t * 9), 7) > 0.92, open = o.open || 0, eyes = (o.look || [0, 0]).map((v) => (keeping() ? Math.round(v * 2) / 2 : v));
  ctx.save(); ctx.globalAlpha = (o.alpha == null ? 1 : o.alpha) * (glitch ? 0.45 : 0.86);
  if (glitch) ctx.translate((hash(Math.floor(t * 9), 8) - 0.5) * s * 0.16, 0);
  ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.06);
  if (open > 0.05 || !puppet('tax ghost|' + eyes, s, -0.5, -1.35, 1, 1.45, (k) => posed(() => ghostArt(k, eyes, 0)), { kin: 'tax ghost' })) ghostArt(s, eyes, open);
  ctx.restore();
}
function ghostArt(s, eyes, open) {
  const x = 0, y = 0, w = s * 0.66, top = y - s, lw = Math.max(2, s * 0.05), lx = eyes[0] * s * 0.03, ly = eyes[1] * s * 0.03;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y - s * 0.1);
  ctx.bezierCurveTo(x - w / 2, top + s * 0.08, x - w * 0.32, top, x, top); ctx.bezierCurveTo(x + w * 0.32, top, x + w / 2, top + s * 0.08, x + w / 2, y - s * 0.1);
  for (let i = 0; i <= 6; i++) ctx.lineTo(x + w / 2 - (i / 6) * w, y - s * 0.1 + (i % 2 ? s * 0.13 : 0) + Math.sin(t * 5 + i * 1.7) * s * 0.03); // a ragged hem that never sits still
  ctx.closePath(); fillStroke('#dbe6f4', lw, '#2a2440');
  ctx.fillStyle = 'rgba(90,110,160,.28)'; ctx.beginPath(); ctx.ellipse(x + w * 0.16, y - s * 0.38, w * 0.2, s * 0.3, 0.1, 0, 7); ctx.fill();
  // hollow eyes, one a little bigger, each with a pinprick of red
  for (const [dx, r] of [[-0.17, 0.115], [0.17, 0.095]]) {
    ctx.fillStyle = '#17112a'; ctx.beginPath(); ctx.ellipse(x + dx * s, top + s * 0.36, r * s * (1 + open * 0.3), r * s * (1.35 + open * 0.5), 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff3a2a'; ctx.beginPath(); ctx.arc(x + dx * s + lx, top + s * 0.37 + ly, Math.max(1.2, s * 0.022), 0, 7); ctx.fill();
  }
  // the mouth: a stitched line, or a long dark hole when it feeds
  if (open > 0.05) { ctx.fillStyle = '#17112a'; ctx.beginPath(); ctx.ellipse(x, top + s * 0.62, s * 0.09, s * (0.05 + open * 0.16), 0, 0, 7); ctx.fill(); }
  else { ctx.strokeStyle = '#17112a'; ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(x - s * 0.1, top + s * 0.6); ctx.lineTo(x + s * 0.1, top + s * 0.6); for (const d of [-0.06, 0, 0.06]) { ctx.moveTo(x + d * s, top + s * 0.57); ctx.lineTo(x + d * s, top + s * 0.63); } ctx.stroke(); }
  // what is left of the Tax Man: a crushed hat and a thin black tie
  ctx.save(); ctx.translate(x - s * 0.03, top + s * 0.03); ctx.rotate(-0.22);
  wobRect(-s * 0.2, -s * 0.2, s * 0.4, s * 0.2, 94, 1); fillStroke('#17112a', lw * 0.7, '#2a2440'); wobRect(-s * 0.3, -s * 0.02, s * 0.6, s * 0.06, 95, 1); fillStroke('#17112a', lw * 0.7, '#2a2440');
  ctx.restore();
  ctx.fillStyle = '#17112a'; ctx.beginPath(); ctx.moveTo(x - s * 0.035, top + s * 0.7); ctx.lineTo(x + s * 0.035, top + s * 0.7); ctx.lineTo(x + s * 0.05, top + s * 0.86); ctx.lineTo(x, top + s * 0.92); ctx.lineTo(x - s * 0.05, top + s * 0.86); ctx.closePath(); ctx.fill();
}
function ghost() {
  const z = cam.z, [x, y] = P(gh.x, gh.y, gh.z), cur = S.players[S.cur], k = Math.max(0, gh.fade);
  let look = [0, 0.3];
  if (cur) { const [cx, cy] = tokenWorld(cur), d = Math.hypot(cx - gh.x, cy - gh.y) || 1; look = [(cx - gh.x) / d, (cy - gh.y) / d * 0.6]; }
  // a cold patch on the floor under it
  ctx.fillStyle = `rgba(150,190,255,${0.2 * k})`; ctx.beginPath(); ctx.ellipse(x, y + 2 * z, 30 * z, 13 * z, 0, 0, 7); ctx.fill();
  const bob = Math.sin(t * 1.7) * 4 * z, s = 62 * z;
  drawGhost(x, y - (8 + (1 - k) * -30) * z + bob, s * (0.5 + 0.5 * k), { alpha: k, look });
  if (k > 0.6 && gh.scare <= 0) { const ty = y - 8 * z + bob - s - 15 * z; kept('ghost name', x, ty, [-48, -13, 96, 26], (z) => { wobRect(-44 * z, -10 * z, 88 * z, 20 * z, 96, 1); fillStroke('#17112a', 0); txt('TAX GHOST', 0, 0.5, 12 * z, '#cfe0ff', 'center'); }); }
}
// The moment it takes somebody's coins: the floor goes dark and it looms over them.
function ghostScare() {
  if (gh.scare <= 0) return;
  const v = S.players.find((p) => p.id === gh.victim); if (!v) return;
  const z = cam.z, u = 1.5 - gh.scare, k = Math.min(1, u / 0.25) * Math.min(1, gh.scare / 0.3), [x, y] = P(...tokenWorld(v));
  ctx.fillStyle = `rgba(8,4,20,${0.72 * k})`; ctx.fillRect(0, 0, VIEW.w + 20, VIEW.h + 6);
  token(v, tokenWorld(v), false);
  drawGhost(x + 34 * z, y - 6 * z + Math.sin(t * 30) * 2 * k, (90 + 150 * k) * z, { alpha: k, look: [-0.8, 0.9], open: k });
}
// A small picture for every special space, so nobody has to learn what a letter means.
// Each one is drawn around 0,0 in a box about 26 wide and 18 tall.
const line = (pts, lw = 2.5, c = INK) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); };
const shape = (pts, fill, lw = 2) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); fillStroke(fill, lw); };
const dot = (x, y, r, fill, lw = 2) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke(fill, lw); };
const ICONS = {
  M() { shape([[-10, -7], [10, -7], [10, 7], [-10, 7]], '#fff4d6'); for (const x of [-6, 0, 6]) txt('7', x, 1, 10, '#d9463b', 'center'); },
  I() { shape([[-8, -4], [8, -4], [8, 7], [-8, 7]], '#fff4d6'); shape([[-9, -8], [9, -8], [9, -4], [-9, -4]], '#fff4d6'); line([[0, -8], [0, 7]], 3, '#d9463b'); dot(-3, -10, 2.5, '#d9463b', 1.5); dot(3, -10, 2.5, '#d9463b', 1.5); },          // gift box: item
  P() { shape([[-8, -4], [8, -4], [9, 8], [-9, 8]], '#fff4d6'); ctx.beginPath(); ctx.arc(0, -4, 5, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); txt('$', 0, 3, 11, '#2faa4a', 'center'); },                                        // shopping bag: shop
  Z() { line([[-4, -5], [-7, -11]], 2); line([[4, -5], [7, -11]], 2); dot(-7, -11, 1.8, '#ffe08a', 1); dot(7, -11, 1.8, '#ffe08a', 1); dot(0, 1, 8, '#b6f08a'); dot(0, 0, 3.6, '#fff', 1.5); dot(0, 0, 1.6, INK, 0); },                                     // Zimblort
  V() { line([[-9, 7], [8, -8]], 4.5); line([[9, 7], [-8, -8]], 4.5); line([[-9, 7], [8, -8]], 2, '#fff4d6'); line([[9, 7], [-8, -8]], 2, '#fff4d6'); line([[-9, 1], [-3, 7]], 2.5); line([[9, 1], [3, 7]], 2.5); },                                         // crossed swords: duel
  L() { ['#d9463b', '#4a6fd1', '#5bb04a', '#fff4d6', '#e86fa8', '#3fb0a8'].forEach((c, i) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 10, i * 1.047, (i + 1) * 1.047); ctx.closePath(); fillStroke(c, 1.2); }); dot(0, 0, 2, INK, 0); },                 // wheel
  W() { ctx.save(); ctx.rotate(-0.5); shape([[-6, -4], [11, -3], [11, 3], [-6, 4]], '#c9c9d6'); ctx.restore(); dot(-3, 5, 5, '#8a5a2a'); dot(-3, 5, 1.5, INK, 0); },                                                                                         // cannon
  T() { shape([[-10, -7], [10, -7], [10, 7], [-10, 7]], '#1a0f0a'); shape([[-10, -7], [10, -7], [6, -1], [-6, -1]], '#c8803a'); line([[-4, 2], [0, 6], [4, 2]], 2.5, '#ffe08a'); },                                                                        // open hatch: trapdoor
  K() { for (const y of [6, 1, -4]) { ctx.beginPath(); ctx.ellipse(0, y, 9, 4, 0, 0, 7); fillStroke('#ffd23f', 2); } },                                                                                                                                 // coin stack: bank
  D() { shape([[-10, -2], [10, -2], [10, 8], [-10, 8]], '#fff4d6'); shape([[-10, -9], [10, -9], [10, -3], [-10, -3]], '#fff4d6'); for (const x of [-7, -1, 5]) shape([[x, -9], [x + 3, -9], [x + 1, -3], [x - 2, -3]], INK, 0); },                             // clapperboard: director
  X() { dot(0, -2, 7, '#fff', 2); shape([[-3.5, 4], [3.5, 4], [3, 9], [-3, 9]], '#8a8a96'); line([[-2, -1], [0, -4], [2, -1]], 1.5); },                                                                                                                 // light bulb: light switch
  G() { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.5 : 10.5; pts.push([Math.cos(a) * r, Math.sin(a) * r + 1]); } shape(pts, '#fff4d6'); },                                                       // star: gold
  C() { shape([[-8, -8], [8, -8], [8, 1], [0, 9], [-8, 1]], '#f0c22a'); const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2 : 5; pts.push([Math.cos(a) * r, Math.sin(a) * r - 1]); } shape(pts, '#fff4d6', 1.2); }, // badge: Security
  U() { shape([[-9, -8], [9, -8], [9, 8], [-9, 8]], '#ffe08a'); txt('7', 0, 1, 15, '#d9463b', 'center'); for (const [x, y] of [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5]]) dot(x, y, 1, INK, 0); },                                                 // lucky box
};
// What each space does, in two rows under the board. Shown while the host has nothing to say.
const LEGEND = ['B', 'R', 'G', 'Q', 'U', 'I', 'P', 'V', 'L', 'W', 'K', 'C', 'M', 'Z', 'T', 'D', 'X'].map((ty) => [ty, B.SHORT[ty]]);
// One space as a chip, on its own: the key under the board (s = 1) and the sign when somebody lands on it.
export function spaceChip(ty, x, y, s = 1) {
  if (!B.TYPES[ty]) { drawGhostChip(ty, x, y, s); return; }
  const T = B.TYPES[ty], pale = ['S', 'X', 'G', 'U'].includes(ty);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, 7); fillStroke(T.color, 3);
  if (ICONS[ty]) { ctx.save(); ctx.translate(0, -1); ctx.scale(0.8, 0.8); ctx.lineJoin = 'round'; ICONS[ty](); ctx.restore(); }
  else if (T.icon) txt(T.icon, 0, 1, T.icon.length > 1 ? 10 : 15, pale ? INK : '#fff', 'center', pale ? 0 : 3);
  ctx.restore();
}
const drawGhostChip = (ty, x, y, s) => (ty === 'tax' ? drawGhost(x, y + 16 * s, 34 * s, {}) : drawZimblort(x, y + 16 * s, 32 * s));
export function drawLegend(x0, y0, w) {
  const cols = 6, cw = w / cols;
  LEGEND.forEach(([ty, label], i) => {
    const x = x0 + (i % cols) * cw + 20, y = y0 + 16 + Math.floor(i / cols) * 34;
    quiet(() => spaceChip(ty, x, y));
    txtFit(label, x + 25, y + 1, cw - 48, 16, '#e9dcff', 'left', 3);
  });
}
// Every space is a fat casino chip: a side, a top, and marks around the rim.
function spaces(high) {
  const z = cam.z;
  for (const n of Object.values(B.NODES)) {
    if ((n.z > 0) !== high) continue;
    const nt = B.typeAt(n.id, S.b.twist), [x, y] = P(n.x, n.y, n.z), ty = B.TYPES[nt];
    const rx = (n.type === 'S' || n.id === 'hub' ? 26 : 21) * z, ry = rx * 0.66, th = 6 * z;
    if (n.type === '-') { wobRect(x - 12 * z, y - 5 * z, 24 * z, 10 * z, n.x, 0.6); fillStroke(ty.color, 2.5 * z); continue; }
    ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.beginPath(); ctx.ellipse(x + 3 * z, y + th + 4 * z, rx, ry, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + th, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y); ctx.lineTo(x + rx, y); ctx.closePath(); fillStroke(shade(ty.color), 3 * z);
    wobPath(x, y, rx, ry, n.x * 3 + n.y, 0.05, 16); fillStroke(ty.color, 3 * z);
    const pale = ['S', 'X', 'G', 'U'].includes(nt);
    ctx.strokeStyle = pale ? 'rgba(42,22,12,.3)' : 'rgba(255,255,255,.75)'; ctx.lineWidth = 3.5 * z;
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.52; ctx.moveTo(x + Math.cos(a) * rx * 0.8, y + Math.sin(a) * ry * 0.8); ctx.lineTo(x + Math.cos(a) * rx * 0.96, y + Math.sin(a) * ry * 0.96); } ctx.stroke();
    if (ICONS[nt]) { ctx.save(); ctx.translate(x, y - 1 * z); ctx.scale(z, z); ctx.lineJoin = 'round'; ICONS[nt](); ctx.restore(); }
    else if (ty.icon) txt(ty.icon, x, y + 1, (ty.icon.length > 1 ? 12 : 18) * z, pale ? INK : '#fff', 'center', pale ? 0 : 3.5);
    if (S.b.traps[n.id]) { // banana peel
      ctx.strokeStyle = INK; ctx.lineWidth = 5 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + 14 * z, y - 12 * z, 9 * z, 0.2, 2.4); ctx.stroke();
      ctx.strokeStyle = '#ffe24a'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(x + 14 * z, y - 12 * z, 9 * z, 0.2, 2.4); ctx.stroke(); ctx.lineCap = 'butt';
    }
  }
}
// The roads out of a fork: a fat arrow for each, with its name and how many steps down it the nearest soup is, right beside it.
function arrows() {
  const j = S.junction; if (!j) return;
  const z = cam.z, n = B.NODES[j.node], [x, y] = P(n.x, n.y, n.z), col = ['#ffe08a', '#ff9ad0'], signs = [];
  j.opts.forEach((to, i) => {
    const m = B.NODES[to], [mx, my] = P(m.x, m.y, m.z), a = Math.atan2(my - y, mx - x), d = (34 + Math.sin(t * 8 + i) * 5) * z;
    ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d - 8 * z); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(22 * z, 0); ctx.lineTo(-10 * z, -16 * z); ctx.lineTo(-10 * z, 16 * z); ctx.closePath(); fillStroke(col[i], 3.5 * z);
    ctx.restore();
    const name = (j.names || [])[i] || '', far = (j.far || [])[i]; font(18); const w1 = ctx.measureText(name).width; font(22); const sub = far > 0 && far < 90 ? `SOUP IN ${far}` : '', w = Math.max(w1, ctx.measureText(sub).width) + 30, h = sub ? 58 : 34;
    signs.push({ i, name, sub, w, h, hot: far <= j.left, x: x + Math.cos(a) * (62 * z + (Math.abs(Math.cos(a)) > 0.4 ? w / 2 : 0)), y: y - 8 * z + Math.sin(a) * (54 * z + h / 2) });
  });
  for (const s of signs) { s.x = Math.max(s.w / 2 + 10, Math.min(914 - s.w / 2, s.x)); s.y = Math.max(s.h / 2 + 58, Math.min(584 - s.h / 2, s.y)); }
  if (signs.length > 1) { const [a, b] = signs[0].y <= signs[1].y ? signs : [signs[1], signs[0]], need = (a.h + b.h) / 2 + 8, gap = b.y - a.y; if (gap < need && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 8) { a.y -= (need - gap) / 2; b.y += (need - gap) / 2; if (a.y < a.h / 2 + 58) { b.y += a.h / 2 + 58 - a.y; a.y = a.h / 2 + 58; } } }
  for (const s of signs) { wobRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 740 + s.i, 1.5); fillStroke('#2a0f22', 5, col[s.i]); txt(s.name, s.x, s.y - (s.sub ? 13 : 0), 18, col[s.i], 'center', 0); if (s.sub) txt(s.sub, s.x, s.y + 13, 22, s.hot ? '#9ff0a0' : '#fff', 'center', 0); }
}
// Over the blob whose turn it is: a little can and how many steps away it is. Gone while they walk (the steps card is up).
function soupTag(p, w, size) {
  if (p.toSoup == null || p.toSoup > 90 || flying(p) || moving(p) || S.wheel || S.show || S.junction || (S.menu && !S.menu.look)) return;
  const z = cam.z, [x, y] = P(w[0], w[1], w[2]), s = String(p.toSoup), ty = y - size * 1.22 - 12 * z;
  kept('to soup|' + s, x, ty, [-32, -15, 64, 30], (z) => {
    const w2 = (s.length > 1 ? 27 : 22) * z; quiet(() => { wobRect(-w2, -11 * z, w2 * 2, 22 * z, 98, 1); fillStroke(PAPER, 2.5 * z); drawSoup(-w2 + 12 * z, 1 * z, 13 * z, false); });
    txt(s, 8 * z, 0.5 * z, 16 * z, INK, 'center');
  });
}
// A slot machine small enough for the board and the scoreboard. (x, y) is the floor under it.
export function miniMachine(x, y, h, color) {
  const w = h * 0.7, lw = Math.max(1.5, h * 0.06); wobRect(x - w / 2, y - h, w, h, 670, h * 0.02); fillStroke(color, lw); wobRect(x - w * 0.36, y - h * 0.78, w * 0.72, h * 0.36, 671, 0.5); fillStroke('#fff4d6', lw * 0.8);
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + (k - 1) * w * 0.22, y - h * 0.6, h * 0.055, 0, 7); ctx.fillStyle = ['#d9463b', '#f0c22a', '#5bb04a', '#4a6fd1'][Math.floor(t * 2 + k * 1.7 + x) % 4]; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x + w / 2, y - h * 0.5); ctx.lineTo(x + w * 0.68, y - h * 0.74); ctx.stroke(); ctx.beginPath(); ctx.arc(x + w * 0.69, y - h * 0.78, h * 0.07, 0, 7); fillStroke('#f0c22a', lw * 0.8);
}
// The map page is open on somebody's phone: every space they could land on gets the number that lands there.
function mapMarks() {
  const m = S.menu; if (!m || !m.look) return;
  const p = S.players.find((q) => q.id === (m.looker || m.pid)), z = cam.z, nums = {};
  m.ahead.forEach((ids, i) => ids.forEach((id) => { (nums[id] = nums[id] || []).push(i + 1); }));
  const col = (S.characters.find((c) => c.id === (p || {}).char) || {}).color || '#f0c22a';
  for (const [id, list] of Object.entries(nums)) {
    const [x, y] = PN(id), s = list.join(' '), w = 13 + s.length * 6, by = y - 27 * z + Math.sin(t * 4 + list[0]) * 2;
    ctx.beginPath(); ctx.moveTo(x, y - 6 * z); ctx.lineTo(x - 6, by + 8); ctx.lineTo(x + 6, by + 8); ctx.closePath(); fillStroke(PAPER, 3);
    wobRect(x - w, by - 13, w * 2, 26, 700 + list[0], 1); fillStroke(PAPER, 3, col); txt(s, x, by + 1, 20, INK, 'center');
  }
}
function token(p, w, isCur) {
  const z = cam.z, a = anim[p.id], [x, y] = P(w[0], w[1], w[2]);
  const ld = loads[p.id];
  if (ld != null && ld >= LOAD_IN) return; // inside the cannon
  if (S.odd && S.odd.gone === p.id) return; // under the floor
  const sink = sinks[p.id] != null ? Math.min(1, sinks[p.id]) : 0;
  if (sink >= 1) return;
  if (w[2] > 4) { const [gx, gy] = P(w[0], w[1], 0); ctx.fillStyle = 'rgba(20,8,30,.25)'; ctx.beginPath(); ctx.ellipse(gx, gy, 14 * z, 6 * z, 0, 0, 7); ctx.fill(); }
  if (isCur && !flying(p)) { ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 30 * z, 13 * z, 0, 0, 7); ctx.fill(); }
  const sq = squashes[p.id], sk = sq == null ? 0 : 0.3 * Math.exp(-sq * 9) * Math.cos(sq * 22);
  const size = (isCur ? 46 : 36) * z * (a ? 0.4 + 0.6 * a.pop : 1) * (ld != null ? 1 - 0.45 * ld / LOAD_IN : 1) * (1 - sink);
  ctx.save(); ctx.translate(x, y + 5 * z);
  if (a && a.kind === 'fly' && a.k < 1) { ctx.translate(0, -size * 0.5); ctx.rotate(a.k * 14); ctx.translate(0, size * 0.5); }
  ctx.scale(1 + sk, 1 - sk);
  drawBlob(0, 0, size, p.char, { walk: moving(p) && !flying(p), alpha: (p.connected ? 1 : 0.45) * (a ? a.pop : 1) });
  ctx.restore();
  if (isCur && ld == null) soupTag(p, w, size);
  if (p.sidekick && !flying(p) && ld == null) { // a tiny copy that tags along a step behind and hops when they hop
    const h = hops[p.id] != null ? Math.abs(Math.sin(Math.max(0, hops[p.id] - 0.12) * 9)) * 18 * z : 0;
    drawBlob(x - size * 0.62, y + 6 * z - h, size * 0.42, p.char, { walk: moving(p), alpha: p.connected ? 1 : 0.45 });
  }
}

setView({ P, cam, poly, bulbs, chipStack, stood });

// ---------------------------------------------------------------- the whole board
export function drawBoard(dt) {
  stepAnim(dt); stepCamera(dt); stepGhost(dt); stepLife(dt);
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW.w + 20, VIEW.h + 6); ctx.clip();
    const key = groundKey();
    held('floor', key, floorRect, () => { floor(); bankRunner(); rouletteSide(); }, S.b.light <= 2 ? 3 : 1); roulette(); held('ground', key, floorRect, () => { roads(false); spaces(false); });
    if (S.fun && S.fun.birthday) { const [cx, cy] = P(500, 300); drawCake(cx, cy + 4 * cam.z, 70 * cam.z); } // Hosto's birthday: a cake on the roulette table
    // everything that stands up is drawn back to front, so nothing ends up under a tile or a path
    const cur = S.players[S.cur], items = [], up = [], top = [];
    for (const p of B.PROPS) items.push({ y: p.y, fn: () => heldProp(p) });
    for (const [x, y] of [[172, 266], [852, 266]]) items.push({ y: B.NODES.c0.y + 35, fn: () => stood('row sign' + x, 'row sign', [x, y], [-86, -56, 172, 62], () => sign(x, y, 'HIGH ROLLER ROW', '', '#2a0f22', '#ffe08a')) }); // street signs at both ends of the Row. They stand nearer than the balcony, so they go on after its posts
    if (S.b.gate) items.push({ y: B.NODES[B.GATE_AT[S.b.gate]].y + 1, fn: barricade });
    if (S.b.tax && gh.id) (gh.z > 10 ? up : items).push({ y: gh.y + 0.5, x: gh.x, fn: ghost });
    for (const id of S.b.soups) { const n = B.NODES[id], fn = () => { const [x, y] = PN(id), z = cam.z; drawSoup(x, y - 44 * z, 34 * z); kept(`price|${S.soupCost}`, x + 29 * z, y - 66.5 * z, [-22, -14, 44, 28], (z) => { wobRect(-17 * z, -9.5 * z, 34 * z, 19 * z, 97, 1); fillStroke('#d9463b', 2.5 * z); txt(String(S.soupCost), 0, 0.5 * z, 13 * z, '#fff', 'center'); }); }; (n.z > 0 ? up : items).push({ y: n.y - 1, x: n.x - 1, fn }); }
    // Space Zero's hole, while someone is down there. The Ninth Seat's gray blob, once it has had a turn
    if (S.odd && S.odd.zero) { const id = S.odd.zeroAt; items.push({ y: B.NODES[id].y - 2, fn: () => { const [x, y] = PN(id), z = cam.z; ctx.fillStyle = '#050307'; ctx.beginPath(); ctx.ellipse(x, y + 2 * z, 24 * z, 10 * z, 0, 0, 7); ctx.fill(); } }); }
    if (S.odd && S.odd.ninthSpace) { const id = S.odd.ninthSpace; items.push({ y: B.NODES[id].y + 0.5, fn: () => { const [x, y] = PN(id), z = cam.z; drawBlob(x + 14 * z, y + 5 * z, 34 * z, 'nobody', { alpha: 0.85 }); } }); }
    if (S.fun && S.fun.famous) { const id = S.fun.famous, n = B.NODES[id]; (n.z > 0 ? up : items).push({ y: n.y - 2, x: n.x - 30, fn: () => { const [x, y] = PN(id), z = cam.z; wobRect(x - 66 * z, y - 70 * z, 44 * z, 64 * z, 171, 1.5); fillStroke('#5a1f2a', 3 * z); drawFamous(x - 44 * z, y - 8 * z, 40 * z); txtFit(FAMOUS_NAME, x - 44 * z, y - 80 * z, 110 * z, 11 * z, '#ffe08a', 'center', 3); } }); } // the famous guest's booth on the balcony
    for (const p of S.players) {
      const w = tokenWorld(p), isCur = !!cur && cur.id === p.id, fn = () => token(p, w, isCur);
      const a = anim[p.id], A = a && B.NODES[a.from], Z = a && B.NODES[a.to], high = !!a && ((Z && Z.z > 0) || (a.k < 1 && A && A.z > 0));
      if (flying(p) || (high && a.kind === 'jump' && a.k < 1)) top.push({ fn }); else if (high) up.push({ y: w[1], x: w[0], fn }); else items.push({ y: w[1], fn });
    }
    lifeItems(items);
    items.push({ y: B.NODES.c0.y + 34, fn: () => { held('deck', key, floorRect, () => { roads(true); spaces(true); }); up.sort((a, b) => a.y - b.y || a.x - b.x); for (const it of up) it.fn(); } });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.fn();
    mapMarks();
    for (const it of top) it.fn();
    ghostScare(); arrows();
    ctx.restore();
  });
}

// ---------------------------------------------------------------- Wheel of Whatever overlay
export function drawWheel() {
  const w = S.wheel; if (!w) return;
  const cx = 340, cy = 318, R = 170, n = w.labels.length, slice = (Math.PI * 2) / n;
  const COL = ['#d9463b', '#f0b429', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1', '#3fb0a8', '#e8853a'];
  ctx.fillStyle = 'rgba(20,8,30,.8)'; ctx.fillRect(0, 0, 925, 596);
  // spins fast, then settles with the winning slice under the pointer at the top
  const rot = w.ask ? t * 0.25 : w.idx == null ? t * 9 : -Math.PI / 2 - (w.idx + 0.5) * slice;
  quiet(() => {
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, rot + i * slice, rot + (i + 1) * slice); ctx.closePath(); fillStroke(COL[i % COL.length], 4);
      const a = rot + (i + 0.5) * slice;
      txtFit(w.labels[i], cx + Math.cos(a) * R * 0.64, cy + Math.sin(a) * R * 0.64, 92, 18, '#fff', 'center', 4); // upright, so it reads at any angle
    }
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); fillStroke(PAPER, 4);
    ctx.beginPath(); ctx.moveTo(cx, cy - R + 16); ctx.lineTo(cx - 16, cy - R - 18); ctx.lineTo(cx + 16, cy - R - 18); ctx.closePath(); fillStroke('#fff4d6', 4);
  });
  txt('WHEEL OF WHATEVER', cx, 92, 34, '#fff4d6', 'center', 7);
  drawStaff('wheel', 758, 500, 218, { talking: S.sayWho === 'wheel' && gnow() - S.sayAt < S.say.length * 30 * SPEED, mood: w.bribe ? 'glad' : '' });
  if (w.bribe) txtFit(`${w.bribe} COINS, NO QUESTIONS`, 758, 536, 280, 20, '#ffe08a', 'center', 5);
  if (w.idx != null) txt(w.labels[w.idx], cx, 540, 44, '#ffe08a', 'center', 8);
}

// ---------------------------------------------------------------- slot list, lucky box, Security check
let slotAt = -1;
export function drawShow() {
  const w = S.show; if (!w) return;
  const pl = S.players.find((p) => p.id === w.pid), cx = 462, el = (gnow() - w.t0) / SPEED;
  ctx.fillStyle = 'rgba(20,8,30,.82)'; ctx.fillRect(0, 0, 925, 596);
  if (w.kind === 'slot') {
    // The pink bar runs down the list, slows, and stops on what really happens.
    const n = w.opts.length, rh = 62, top = 322 - (n * rh) / 2, k = Math.min(1, el / w.dur), total = n * 4 + w.idx;
    const hi = w.done ? w.idx : Math.floor(total * (1 - Math.pow(1 - k, 2.4))) % n;
    if (hi !== slotAt) { slotAt = hi; if (!w.done) play('tick'); }
    txt(w.title, cx + 60, top - 34, 30, '#fff4d6', 'center', 7);
    w.opts.forEach((o, i) => {
      const y = top + i * rh, on = i === hi, grow = on && w.done ? 1 + 0.06 * Math.sin(t * 9) : 1;
      quiet(() => { ctx.save(); ctx.translate(cx + 60, y + rh / 2 - 4); ctx.scale(grow, grow); wobRect(-290, -25, 580, 50, 500 + i, 1.5); fillStroke(on ? '#e8327a' : 'rgba(34,16,40,.95)', on ? 5 : 0); ctx.restore(); });
      txtFit(o, cx + 60, y + rh / 2 - 3, 540, 24, on ? '#fff' : '#e9dcff', 'center');
    });
    if (pl) quiet(() => drawBlob(cx - 300, w.who ? 500 : 400, 110, pl.char, { hop: !w.done }));
    if (w.who) drawStaff(w.who, cx - 300, 290, 150, { flip: w.who === 'intern' }); // his clipboard hangs off the side away from the list
  } else if (w.kind === 'lucky') {
    const open = w.val != null, bob = open ? 0 : Math.abs(Math.sin(el / 1000 * 3.3)) * 34;
    txt('LUCKY BOX', cx, 96, 38, '#ffe08a', 'center', 8);
    quiet(() => {
      if (pl) drawBlob(cx - 250, 430 - bob, 110, pl.char, { hop: false });
      const y = 232 - (open ? 0 : Math.max(0, bob - 26) * 0.6), s = open ? 1.18 : 1;
      ctx.save(); ctx.translate(cx, y); ctx.scale(s, s); ctx.rotate(open ? 0 : Math.sin(t * 3) * 0.05);
      wobRect(-56, -56, 112, 112, 520, 2); fillStroke(open ? '#fff4d6' : '#ffb03a', 6);
      for (const [x, yy] of [[-42, -42], [42, -42], [-42, 42], [42, 42]]) { ctx.beginPath(); ctx.arc(x, yy, 5, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
      ctx.restore();
    });
    if (open) { wobText('+' + w.val, cx, 236, 64, '#d9463b', 8); }
    else {
      txt('7', cx, 238, 76, '#d9463b', 'center', 0);
      // the same bar the phone shows, so the room can watch the timing
      const lv = 1 - Math.abs(((el / (w.period || 950)) % 2) - 1);
      quiet(() => { wobRect(cx - 170, 318, 340, 30, 530, 1); fillStroke('#2a160c', 4); wobRect(cx - 166, 322, 332 * lv, 22, 531, 0.5); fillStroke(lv > 0.94 ? '#ffe08a' : '#5bb04a', 0); });
      txt('TAP YOUR PHONE WHEN IT IS FULL', cx, 392, 20, '#fff4d6', 'center', 5);
    }
  } else if (w.kind === 'check') {
    panel(cx - 320, 84, 640, 424, PAPER, 540);
    txt('SECURITY CHECK', cx, 118, 32, '#2f4f9a', 'center');
    quiet(() => {
      const red = Math.floor(t * 4) % 2;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + d * 252, 120, 15, Math.PI, 0); fillStroke((d > 0) === !!red ? '#ff5a4a' : '#5a8aff', 4); }
      if (pl) drawBlob(cx - 176, 410, 116, pl.char, { hop: false, mood: w.res && !['CLEAN', 'PASSED'].includes(w.res) ? 'sad' : '' });
      // The same bar the phone shows, moving in step with the phone's needle. The safe zone is hatched as well as
      // green, and it shrinks with every question.
      const bx = cx - 40, bw = 320, by = 318, bh = 46, zn = w.zone || [0.38, 0.62], per = w.period || 820;
      const pos = w.stop != null ? w.stop : w.q ? 1 - Math.abs(((el / per) % 2) - 1) : 0.5;
      wobRect(bx - 6, by - 6, bw + 12, bh + 12, 546, 1); fillStroke(INK, 0);
      ctx.fillStyle = '#fff4d6'; ctx.fillRect(bx, by, bw, bh);
      const zx = bx + bw * zn[0], zw = bw * (zn[1] - zn[0]);
      ctx.fillStyle = '#5bb04a'; ctx.fillRect(zx, by, zw, bh);
      ctx.save(); ctx.beginPath(); ctx.rect(zx, by, zw, bh); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4; for (let q = -bh; q < zw + bh; q += 13) { ctx.beginPath(); ctx.moveTo(zx + q, by + bh); ctx.lineTo(zx + q + bh, by); ctx.stroke(); } ctx.restore();
      txt('SAFE', zx + zw / 2, by - 20, 15, '#2a7a3a', 'center');
      const nx = bx + bw * pos; ctx.beginPath(); ctx.moveTo(nx, by + bh + 12); ctx.lineTo(nx - 15, by - 8); ctx.lineTo(nx + 15, by - 8); ctx.closePath(); fillStroke('#d9463b', 4);
      const gx = bx + bw / 2, gy = by + 44;
      // one lamp for each question
      for (let i = 0; i < w.n; i++) { const lx = gx + (i - (w.n - 1) / 2) * 44; ctx.beginPath(); ctx.arc(lx, gy + 40, 13, 0, 7); fillStroke(w.marks[i] == null ? (i === w.k && w.q && !w.res ? '#ffe08a' : '#cdbfa6') : w.marks[i] ? '#5bb04a' : '#d9463b', 4); if (w.marks[i] != null) txt(w.marks[i] ? 'OK' : 'X', lx, gy + 41, w.marks[i] ? 11 : 15, '#fff', 'center', 0); }
    });
    if (pl) txtFit(pl.name, cx - 176, 440, 220, 22, INK, 'center');
    drawStaff('sec', 846, 560, 120, { mood: w.res === 'BUSTED' ? 'glad' : '' }); // leaning on the machine
    if (w.q) { quiet(() => { wobRect(cx - 290, 148, 580, 50, 545, 1.5); fillStroke('#2f4f9a', 4); }); txtFit('"' + w.q + '"', cx, 174, 548, 24, '#fff4d6', 'center'); }
    txtFit(w.res ? '' : w.n > 1 ? 'KEEP CALM. STOP THE NEEDLE IN THE SAFE ZONE. THREE TIMES.' : 'KEEP CALM. STOP THE NEEDLE IN THE SAFE ZONE.', cx, 482, 580, 17, '#8e4a24', 'center');
    if (w.res) { quiet(() => { ctx.save(); ctx.translate(cx - 60, 286); ctx.rotate(-0.12); wobRect(-150, -40, 300, 80, 550, 2); fillStroke('#fff4d6', 7); ctx.restore(); }); ctx.save(); ctx.translate(cx - 60, 286); ctx.rotate(-0.12); txt(w.res, 0, 2, w.res.length > 6 ? 46 : 54, (w.res === 'CLEAN' || w.res === 'PASSED') ? '#2faa4a' : '#d9463b', 'center'); ctx.restore(); }
  }
}

export const itemCode = (id) => (ITEMS[id] ? ITEMS[id].code : '?');
void hash; void boil; void CREAM;
