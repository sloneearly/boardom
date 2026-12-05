// Draws THE BACKLOT on the TV: a tilted 2.5D view of the map in board.js.
// Ground positions are (x, y), height is z. A soft camera follows whoever is moving.
import * as B from './board.js?v=12051724';
import { ITEMS } from './content.js?v=12051724';
import { burst } from './fx.js?v=12051724';
import { ctx, t, S, INK, CREAM, PAPER, wobPath, wobRect, fillStroke, txt, txtFit, font, drawBlob, drawSoup, drawZimblort, quiet, hash, boil } from './draw.js?v=12051724';

const VIEW = { x: 462, y: 322, w: 905, h: 590 }; // where the board sits on the TV
const KY = 0.68, KZ = 0.84;                       // how much the ground is squashed, how tall height looks
const FIT = { x: 500, y: 300, z: 0.8 };
const cam = { ...FIT };
const P = (x, y, z = 0) => [VIEW.x + (x - cam.x) * cam.z, VIEW.y + ((y - cam.y) * KY - z * KZ) * cam.z];
const PN = (id, dz = 0) => { const n = B.NODES[id]; return P(n.x, n.y, n.z + dz); };

// ---------------------------------------------------------------- token animation
const anim = {}; // pid -> { from, to, k, kind }
const DUR = { walk: 0.26, jump: 0.62, slide: 0.42 };
const hops = {}, squashes = {};
export function hopToken(pid) { hops[pid] = 0; }
export function squashToken(pid) { squashes[pid] = 0; }
function stepAnim(dt) {
  for (const p of S.players) {
    let a = anim[p.id];
    if (!a) a = anim[p.id] = { from: p.pos, to: p.pos, k: 1, kind: 'walk', pop: 1 };
    if (a.to !== p.pos) {
      const e = B.NODES[a.to] && B.NODES[a.to].next.find((x) => x.to === p.pos);
      if (e) anim[p.id] = a = { from: a.to, to: p.pos, k: 0, kind: e.jump ? 'jump' : e.slide ? 'slide' : 'walk', pop: 1 };
      else anim[p.id] = a = { from: p.pos, to: p.pos, k: 1, kind: 'walk', pop: 0 }; // teleport: pop in
    }
    if (a.k < 1) {
      a.k = Math.min(1, a.k + dt / DUR[a.kind]);
      if (a.k >= 1) { squashes[p.id] = a.kind === 'walk' ? 0.12 : 0; const [sx, sy] = P(...tokenWorld(p)); burst('dust', sx, sy + 4, a.kind === 'jump' ? 12 : 3, { w: 30, size: a.kind === 'jump' ? 12 : 7 }); }
    }
    if (hops[p.id] != null) { hops[p.id] += dt; if (hops[p.id] > 0.7) delete hops[p.id]; }
    if (squashes[p.id] != null) { squashes[p.id] += dt; if (squashes[p.id] > 0.6) delete squashes[p.id]; }
    if (a.pop < 1) a.pop = Math.min(1, a.pop + dt * 3);
  }
}
const moving = (p) => anim[p.id] && anim[p.id].k < 1;
// World position of a token, including the hop between spaces and spreading out a crowd.
function tokenWorld(p) {
  const a = anim[p.id] || { from: p.pos, to: p.pos, k: 1, kind: 'walk' };
  const A = B.NODES[a.from] || B.NODES[B.START], Z = B.NODES[a.to] || B.NODES[B.START];
  const k = a.k, e = k * k * (3 - 2 * k);
  let x = A.x + (Z.x - A.x) * e, y = A.y + (Z.y - A.y) * e, z = A.z + (Z.z - A.z) * e;
  if (k < 1) z += Math.sin(k * Math.PI) * (a.kind === 'jump' ? 120 : a.kind === 'slide' ? 8 : 22);
  if (hops[p.id] != null) z += Math.abs(Math.sin(hops[p.id] * 9)) * 26 * (1 - hops[p.id] / 0.7);
  else {
    const same = S.players.filter((q) => q.pos === p.pos && !moving(q));
    if (same.length > 1) { const i = same.indexOf(p), ang = (i / same.length) * Math.PI * 2 + 0.4, r = same.length > 4 ? 30 : 22; x += Math.cos(ang) * r; y += Math.sin(ang) * r * 0.9; }
  }
  return [x, y, z];
}
// Where a player's token is on screen right now (used for the floating +coins text).
export function tokenScreen(p) { const [x, y, z] = tokenWorld(p); return P(x, y, z); }

function stepCamera(dt) {
  let target = FIT;
  const cur = S.players[S.cur];
  if (S.phase === 'board' && cur && !S.wheel) {
    const [x, y] = tokenWorld(cur);
    target = { x: Math.max(330, Math.min(670, x)), y: Math.max(200, Math.min(400, y)), z: 1.12 };
  }
  const k = Math.min(1, dt * 2.6);
  cam.x += (target.x - cam.x) * k; cam.y += (target.y - cam.y) * k; cam.z += (target.z - cam.z) * k;
}

// ---------------------------------------------------------------- pieces of the lot
function ground() {
  // asphalt
  const c = [P(-80, -130), P(1080, -130), P(1080, 660), P(-80, 660)];
  ctx.beginPath(); c.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  fillStroke('#3a2f66', 5);
  // painted parking lines, for texture
  ctx.strokeStyle = 'rgba(251,232,200,.10)'; ctx.lineWidth = 3 * cam.z;
  for (let i = 0; i < 7; i++) { const [x1, y1] = P(380 + i * 40, 420), [x2, y2] = P(368 + i * 40, 480); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  // Middle Street glows when the Spotlight is about to fire
  const light = S.b.light;
  if (light <= 2) {
    const [x1, y1] = PN('m0'), [x2, y2] = PN('m6');
    ctx.strokeStyle = light === 0 ? 'rgba(255,240,150,.85)' : `rgba(255,224,138,${0.18 + 0.12 * Math.sin(t * 8)})`;
    ctx.lineWidth = 74 * cam.z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
  }
}
function roads() {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    for (const n of Object.values(B.NODES)) for (const e of n.next) {
      const m = B.NODES[e.to];
      const [x1, y1] = P(n.x, n.y, n.z), [x2, y2] = P(m.x, m.y, m.z);
      const high = n.z > 0 || m.z > 0;
      if (e.jump) {
        if (pass === 0) continue;
        // dotted arc for a jump
        ctx.setLineDash([3 * cam.z, 9 * cam.z]); ctx.strokeStyle = 'rgba(255,224,138,.8)'; ctx.lineWidth = 3 * cam.z;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + 30 * cam.z, Math.min(y1, y2) - 30 * cam.z, x2, y2); ctx.stroke(); ctx.setLineDash([]);
        continue;
      }
      if (pass === 0) {
        ctx.strokeStyle = high ? '#6b4a2a' : '#54478a'; ctx.lineWidth = (high ? 13 : 24) * cam.z;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      } else if (!high) {
        ctx.setLineDash([8 * cam.z, 9 * cam.z]); ctx.strokeStyle = 'rgba(251,232,200,.45)'; ctx.lineWidth = 2.5 * cam.z;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      } else {
        // rungs on the ladder, planks on the catwalk
        ctx.strokeStyle = INK; ctx.lineWidth = 2 * cam.z;
        for (let k = 0.2; k < 1; k += 0.2) { const x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k; ctx.beginPath(); ctx.moveTo(x - 6 * cam.z, y - 3 * cam.z); ctx.lineTo(x + 6 * cam.z, y + 3 * cam.z); ctx.stroke(); }
      }
    }
    if (pass === 0) {
      // posts holding the catwalk up
      ctx.strokeStyle = '#3b2a1a'; ctx.lineWidth = 5 * cam.z;
      for (const id of ['c0', 'c1', 'c2', 'c3', 'c4', 'c5']) { const n = B.NODES[id]; const [x1, y1] = P(n.x, n.y, n.z), [x2, y2] = P(n.x, n.y, 0); ctx.beginPath(); ctx.moveTo(x1, y1 + 6 * cam.z); ctx.lineTo(x2, y2); ctx.stroke(); }
    }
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
function prop(p) {
  const z = cam.z, [x, y] = P(p.x, p.y);
  if (p.kind === 'spotlight') {
    // lamp tower with the countdown on it
    ctx.strokeStyle = INK; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.moveTo(x - 9 * z, y); ctx.lineTo(x, y - 34 * z); ctx.lineTo(x + 9 * z, y); ctx.stroke();
    const hot = S.b.light <= 2;
    ctx.beginPath(); ctx.arc(x, y - 44 * z, 17 * z, 0, 7); fillStroke(hot ? (Math.sin(t * 10) > 0 ? '#ffe08a' : '#ff8a4a') : '#c9c9d6', 3 * z);
    txt(String(S.b.light), x, y - 43 * z, 20 * z, INK, 'center');
    txt('SPOTLIGHT', x, y + 11 * z, 13 * z, hot ? '#ffe08a' : '#cdb8ee', 'center', 3);
  } else if (p.kind === 'shop') {
    sign(p.x - 40, p.y, 'SNACKS + ITEMS');
    // Catering Carl's snack table
    wobRect(x + 46 * z, y - 22 * z, 50 * z, 16 * z, 71, 1); fillStroke('#e86fa8', 3 * z);
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x + 51 * z, y - 6 * z); ctx.lineTo(x + 51 * z, y + 4 * z); ctx.moveTo(x + 91 * z, y - 6 * z); ctx.lineTo(x + 91 * z, y + 4 * z); ctx.stroke();
    for (const [dx, c] of [[56, '#f0c22a'], [70, '#5bb04a'], [84, '#e8553a']]) { ctx.beginPath(); ctx.arc(x + dx * z, y - 27 * z, 5 * z, 0, 7); fillStroke(c, 2 * z); }
  } else if (p.kind === 'flat') {
    // a painted stage flat, propped up from behind
    ctx.strokeStyle = '#3b2a1a'; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.moveTo(x - 40 * z, y - 40 * z); ctx.lineTo(x - 58 * z, y + 4 * z); ctx.moveTo(x + 40 * z, y - 40 * z); ctx.lineTo(x + 58 * z, y + 4 * z); ctx.stroke();
    wobRect(x - 56 * z, y - 62 * z, 112 * z, 60 * z, p.x, 2); fillStroke(p.color, 3.5 * z);
    wobRect(x - 48 * z, y - 54 * z, 96 * z, 26 * z, p.x + 1, 1); fillStroke(PAPER, 2.5 * z);
    txtFit(p.text, x, y - 40 * z, 88 * z, 14 * z, INK, 'center');
  } else if (p.kind === 'crates') {
    for (const [dx, dy, s] of [[0, 0, 26], [24, 2, 22], [10, -20, 20]]) { wobRect(x + (dx - 13) * z, y + (dy - s) * z, s * z, s * z, p.x + dx, 1); fillStroke('#c8803a', 3 * z); ctx.beginPath(); ctx.moveTo(x + (dx - 13) * z, y + (dy - s) * z); ctx.lineTo(x + (dx - 13 + s) * z, y + dy * z); ctx.strokeStyle = INK; ctx.lineWidth = 2 * z; ctx.stroke(); }
  } else if (p.kind === 'cannon') {
    ctx.save(); ctx.translate(x, y - 14 * z); ctx.rotate(-0.6);
    wobRect(-10 * z, -11 * z, 46 * z, 22 * z, 81, 1); fillStroke('#55506a', 3.5 * z); ctx.restore();
    ctx.beginPath(); ctx.arc(x - 2 * z, y - 4 * z, 12 * z, 0, 7); fillStroke('#8e4a24', 3 * z);
    txt('CANNON', x + 6 * z, y + 15 * z, 13 * z, '#cdb8ee', 'center', 3);
  } else if (p.kind === 'vault') {
    wobRect(x - 26 * z, y - 44 * z, 52 * z, 44 * z, 83, 1.5); fillStroke('#5bb04a', 3.5 * z);
    ctx.beginPath(); ctx.arc(x, y - 22 * z, 11 * z, 0, 7); fillStroke('#c9c9d6', 3 * z);
    txt('BANK', x, y - 53 * z, 14 * z, CREAM, 'center', 3);
    txt('$' + S.b.bank, x, y + 9 * z, 14 * z, '#ffe08a', 'center', 4);
  } else if (p.kind === 'wheel') {
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 30 * z); ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y - 34 * z); ctx.arc(x, y - 34 * z, 18 * z, i * Math.PI / 3 + t * 0.6, (i + 1) * Math.PI / 3 + t * 0.6); ctx.closePath(); fillStroke(['#d9463b', '#f0b429', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1'][i], 2 * z); }
  }
}
function barricade(id) {
  const z = cam.z, [x, y] = PN(id);
  for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x + d * 20 * z, y - 30 * z); ctx.lineTo(x + d * 24 * z, y + 2 * z); ctx.stroke(); }
  wobRect(x - 30 * z, y - 34 * z, 60 * z, 15 * z, 91, 1); fillStroke('#f0b429', 3 * z);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 28 * z, y - 33 * z, 56 * z, 13 * z); ctx.clip(); ctx.strokeStyle = INK; ctx.lineWidth = 5 * z;
  for (let i = -3; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 14 * z, y - 36 * z); ctx.lineTo(x + (i * 14 - 12) * z, y - 16 * z); ctx.stroke(); }
  ctx.restore();
  txt('CLOSED', x, y - 46 * z, 11 * z, '#ffe08a', 'center', 3);
}
function taxMan(id) {
  const z = cam.z, [x, y] = PN(id);
  const by = y - 20 * z + Math.sin(t * 2) * 2;
  wobPath(x + 26 * z, by, 12 * z, 16 * z, 93, 0.05, 14); fillStroke('#55506a', 3 * z);
  wobRect(x + 15 * z, by - 28 * z, 22 * z, 9 * z, 94, 1); fillStroke(INK, 2 * z); // hat
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 22 * z, by - 4 * z, 3 * z, 0, 7); ctx.arc(x + 30 * z, by - 4 * z, 3 * z, 0, 7); ctx.fill();
  txt('TAX', x + 26 * z, by + 8 * z, 8 * z, '#ffe08a', 'center');
}
// A small picture for every special space, so nobody has to learn what a letter means.
// Each one is drawn around 0,0 in a box about 26 wide and 18 tall.
const line = (pts, lw = 2.5, c = INK) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); };
const shape = (pts, fill, lw = 2) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); fillStroke(fill, lw); };
const dot = (x, y, r, fill, lw = 2) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke(fill, lw); };
const ICONS = {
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
};
function spaces() {
  const z = cam.z;
  for (const n of Object.values(B.NODES)) {
    const [x, y] = P(n.x, n.y, n.z), ty = B.TYPES[n.type];
    const rx = (n.type === 'S' ? 27 : 21) * z, ry = rx * 0.66;
    if (n.type === '-') { wobPath(x, y, 9 * z, 6 * z, n.x, 0.06, 10); fillStroke(ty.color, 2.5 * z); continue; }
    ctx.fillStyle = 'rgba(20,8,30,.45)'; ctx.beginPath(); ctx.ellipse(x + 2 * z, y + 4 * z, rx, ry, 0, 0, 7); ctx.fill();
    wobPath(x, y, rx, ry, n.x * 3 + n.y, 0.06, 16); fillStroke(ty.color, 3 * z);
    const dark = ['S', 'X', 'G', 'L'].includes(n.type);
    if (ICONS[n.type]) { ctx.save(); ctx.translate(x, y - 1 * z); ctx.scale(z, z); ctx.lineJoin = 'round'; ICONS[n.type](); ctx.restore(); }
    else if (ty.icon) txt(ty.icon, x, y + 1, (ty.icon.length > 1 ? 12 : 18) * z, dark ? INK : '#fff', 'center', dark ? 0 : 3.5);
    if (S.b.traps[n.id]) { // banana peel
      ctx.strokeStyle = INK; ctx.lineWidth = 5 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + 14 * z, y - 12 * z, 9 * z, 0.2, 2.4); ctx.stroke();
      ctx.strokeStyle = '#ffe24a'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(x + 14 * z, y - 12 * z, 9 * z, 0.2, 2.4); ctx.stroke(); ctx.lineCap = 'butt';
    }
  }
}
function arrows() {
  const j = S.junction; if (!j) return;
  const z = cam.z, n = B.NODES[j.node], [x, y] = P(n.x, n.y, n.z);
  j.opts.forEach((to, i) => {
    const m = B.NODES[to], [mx, my] = P(m.x, m.y, m.z);
    const a = Math.atan2(my - y, mx - x), d = (34 + Math.sin(t * 8 + i) * 5) * z;
    ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d - 8 * z); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(18 * z, 0); ctx.lineTo(-8 * z, -13 * z); ctx.lineTo(-8 * z, 13 * z); ctx.closePath(); fillStroke(i === 0 ? '#ffe08a' : '#ff9ad0', 3 * z);
    ctx.restore();
  });
}

// ---------------------------------------------------------------- the whole board
export function drawBoard(dt) {
  stepAnim(dt); stepCamera(dt);
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW.w + 20, VIEW.h + 6); ctx.clip();
    ground(); roads();
    for (const p of B.PROPS) prop(p);
    drawZimblort(...((([x, y]) => [x + 34 * cam.z, y + 4 * cam.z])(PN('m3'))), 46 * cam.z);
    spaces();
    if (S.b.gate) barricade(S.b.gate === 'm' ? 'm0' : 'r7');
    if (S.b.tax) taxMan(S.b.tax);
    for (const id of S.b.soups) { const [x, y] = PN(id); drawSoup(x, y - 44 * cam.z, 34 * cam.z); }
    arrows();
    // tokens, back to front
    const cur = S.players[S.cur];
    const list = S.players.map((p) => ({ p, w: tokenWorld(p) })).sort((a, b) => a.w[1] - b.w[1]);
    for (const { p, w } of list) {
      const [x, y] = P(w[0], w[1], w[2]), isCur = cur && cur.id === p.id;
      if (w[2] > 4) { const [gx, gy] = P(w[0], w[1], 0); ctx.fillStyle = 'rgba(20,8,30,.25)'; ctx.beginPath(); ctx.ellipse(gx, gy, 14 * cam.z, 6 * cam.z, 0, 0, 7); ctx.fill(); }
      if (isCur) { ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 30 * cam.z, 13 * cam.z, 0, 0, 7); ctx.fill(); }
      const a = anim[p.id];
      const sq = squashes[p.id], sk = sq == null ? 0 : 0.3 * Math.exp(-sq * 9) * Math.cos(sq * 22);
      ctx.save(); ctx.translate(x, y + 5 * cam.z); ctx.scale(1 + sk, 1 - sk);
      drawBlob(0, 0, (isCur ? 46 : 36) * cam.z * (a ? 0.4 + 0.6 * a.pop : 1), p.char, { walk: moving(p), alpha: (p.connected ? 1 : 0.45) * (a ? a.pop : 1) });
      ctx.restore();
    }
    ctx.restore();
  });
}

// ---------------------------------------------------------------- Wheel of Whatever overlay
export function drawWheel() {
  const w = S.wheel; if (!w) return;
  const cx = 462, cy = 318, R = 170, n = w.labels.length, slice = (Math.PI * 2) / n;
  const COL = ['#d9463b', '#f0b429', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1', '#3fb0a8', '#e8853a'];
  ctx.fillStyle = 'rgba(20,8,30,.6)'; ctx.fillRect(0, 0, 925, 596);
  // spins fast, then settles with the winning slice under the pointer at the top
  const rot = w.idx == null ? t * 9 : -Math.PI / 2 - (w.idx + 0.5) * slice;
  quiet(() => {
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, rot + i * slice, rot + (i + 1) * slice); ctx.closePath(); fillStroke(COL[i % COL.length], 4);
      const a = rot + (i + 0.5) * slice;
      ctx.save(); ctx.translate(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62); ctx.rotate(a + Math.PI / 2);
      txt(w.labels[i], 0, 0, 19, '#fff', 'center', 4); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); fillStroke(PAPER, 4);
    ctx.beginPath(); ctx.moveTo(cx, cy - R + 16); ctx.lineTo(cx - 16, cy - R - 18); ctx.lineTo(cx + 16, cy - R - 18); ctx.closePath(); fillStroke('#fff4d6', 4);
  });
  txt('WHEEL OF WHATEVER', cx, 92, 34, '#fff4d6', 'center', 7);
  if (w.idx != null) txt(w.labels[w.idx], cx, 540, 44, '#ffe08a', 'center', 8);
}

export const itemCode = (id) => (ITEMS[id] ? ITEMS[id].code : '?');
void hash; void boil; void CREAM;
