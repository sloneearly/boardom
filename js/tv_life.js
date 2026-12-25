// Life on the casino floor: everybody on the board who is not playing. Only the TV draws it, and none of it touches the rules.
//   the crowd      a few dusty-colored blobs who play the slots, queue, chat and wander round the edge of the carpet
//   the table      three of them lose to Zimblort, hand after hand. Out of chips means the trapdoor
//   the Bank       a real bank with LEONARD in the window and a heap that grows with the pot
//   the sign       WIN BIG, until it slips
//   the Intern     late for something
//   the heist      somebody runs for it with a bag of money and PAT runs after them
// Rules that keep it a background: the crowd is smaller and duller than the players and never stands on a space, only one
// chase or errand is on at a time, nothing makes a sound, and nothing new starts while the room is being asked something.
// tv_board.js owns the camera and the sorting. It calls setView once, stepLife every frame, and lifeItems for what to draw.
import * as B from './board.js?v=12250954';
import { opts } from './game.js?v=12250954';
import { drawStaff } from './cast.js?v=12250954';
import { drawIntern, drawCarl } from './fun_draw.js?v=12250954';
import { ctx, t, S, INK, PAPER, wobPath, wobRect, fillStroke, txt, font, drawBlob, drawZimblort, puppet } from './draw.js?v=12250954';

let P, cam, poly, bulbs, chipStack, stood;
export function setView(v) { ({ P, cam, poly, bulbs, chipStack, stood } = v); }

const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mixN = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
// Everybody in the crowd is mixed toward the color of the carpet, so the players stay the brightest blobs on the floor.
const dusty = (hex, k = 0.3) => '#' + [1, 3, 5].map((i) => Math.round(mixN(parseInt(hex.slice(i, i + 2), 16), parseInt('4a1838'.slice(i - 1, i + 1), 16), k)).toString(16).padStart(2, '0')).join('');
const LOOKS = [
  { color: '#d8b48a', shape: 'pear', eyes: 2, eye: 'sleepy', mouth: 'flat', hat: 'cap' },
  { color: '#9ab6c8', shape: 'tall', eyes: 2, eye: 'glasses', mouth: 'smirk', hat: 'none' },
  { color: '#c89aa8', shape: 'wide', eyes: 2, eye: 'round', mouth: 'teeth', hat: 'flower' },
  { color: '#a8b88a', shape: 'potato', eyes: 1, eye: 'squint', mouth: 'wavy', hat: 'none' },
  { color: '#c8a0c8', shape: 'bean', eyes: 2, eye: 'uneven', mouth: 'grin', hat: 'bow' },
  { color: '#c8c08a', shape: 'square', eyes: 2, eye: 'dot', mouth: 'flat', hat: 'top' },
  { color: '#88b8a8', shape: 'gumdrop', eyes: 3, eye: 'round', mouth: 'o', hat: 'none' },
  { color: '#d8a080', shape: 'round', eyes: 2, eye: 'wide', mouth: 'cat', hat: 'party' },
  { color: '#a8a0d0', shape: 'cloud', eyes: 2, eye: 'round', mouth: 'smirk', hat: 'none' },
  { color: '#b8c8c8', shape: 'drop', eyes: 1, eye: 'tall', mouth: 'fang', hat: 'none' },
  { color: '#d0a868', shape: 'pear', eyes: 2, eye: 'round', mouth: 'grin', hat: 'cone' },
  { color: '#90a8d0', shape: 'square', eyes: 1, eye: 'big', mouth: 'wavy', hat: 'flower' },
  { color: '#d09090', shape: 'tri', eyes: 2, eye: 'tall', mouth: 'o', hat: 'propeller' },
].map((l) => ({ ...l, color: dusty(l.color) }));
const THIEF = { color: dusty('#d0c4b0', 0.2), shape: 'round', eyes: 2, eye: 'round', mouth: 'flat', hat: 'beanie' };
const SIZE = 27;
// One of the crowd, feet at a point of the floor. i keeps the wobble of one blob different from the next.
function extra(i, look, x, y, z, o = {}) { const k = cam.z, [sx, sy] = P(x, y, z); drawBlob(sx, sy, (o.s || SIZE) * k, 'crowd' + String.fromCharCode(97 + i), { as: look, hat: look.hat, shiny: false, noPose: true, ...o }); }

// ---------------------------------------------------------------- where they walk
// Round the edge of the carpet, outside The Strip. The crowd passes in front of the counters, the runners behind them.
const X0 = 0, X1 = 1002, Y0 = -10, Y1 = 643, BACK = -102;
const PER = 2 * (X1 - X0) + 2 * (Y1 - Y0);
const lap = (d) => { d = ((d % PER) + PER) % PER; const w = X1 - X0, h = Y1 - Y0; return d < w ? [X0 + d, Y0] : d < w + h ? [X1, Y0 + d - w] : d < 2 * w + h ? [X1 - (d - w - h), Y1] : [X0, Y1 - (d - 2 * w - h)]; };
const onLap = (x, y) => { const w = X1 - X0, h = Y1 - Y0, c = [[Math.abs(y - Y0), x - X0], [Math.abs(x - X1), w + y - Y0], [Math.abs(y - Y1), w + h + X1 - x], [Math.abs(x - X0), 2 * w + h + Y1 - y]].sort((a, b) => a[0] - b[0])[0]; return clamp(c[1], 0, PER); };
const SPOTS = [
  ...[698, 742, 786].map((x) => ({ x, y: -28, act: 'slots' })),
  { x: 572, y: -22, act: 'counter' }, { x: 270, y: -14, act: 'counter' }, { x: 300, y: -12, act: 'queue' },
  { x: 2, y: 176, act: 'chat', look: [0.1, 0.9] }, { x: 2, y: 224, act: 'chat', look: [0.1, -0.9] },
  { x: 1000, y: 196, act: 'chat', look: [-0.1, 0.9] }, { x: 1000, y: 246, act: 'chat', look: [-0.1, -0.9] },
  { x: 628, y: 655, act: 'chat', look: [0.9, 0] }, { x: 664, y: 655, act: 'chat', look: [-0.9, 0] },
  { x: 926, y: 598, act: 'queue' },
];
const crowd = [];
function fillCrowd() { // eight of them, in place before anybody looks
  const free = [0, 2, 3, 5, 6, 7, 10, 11];
  LOOKS.slice(0, 8).forEach((look, i) => { const s = SPOTS[free[i]]; crowd.push({ i, look, spot: s, x: s.x, y: s.y, wait: rnd(9, 40), t: rnd(0, 6), act: '', walk: null }); });
}
function stepCrowd(dt, quietNow) {
  for (const c of crowd) {
    if (c.walk) {
      const w = c.walk, [tx, ty] = w.leg === 0 ? lap(w.from) : w.leg === 1 ? lap(w.at) : [c.spot.x, c.spot.y], v = 52 * dt;
      if (w.leg === 1) { w.at += Math.sign(w.to - w.at) * Math.min(Math.abs(w.to - w.at), v); [c.x, c.y] = lap(w.at); if (w.at === w.to) w.leg = 2; continue; }
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      if (d <= v) { c.x = tx; c.y = ty; if (w.leg === 0) w.leg = 1; else { c.walk = null; c.wait = rnd(16, 46); c.t = 0; c.act = ''; } } else { c.x += dx / d * v; c.y += dy / d * v; }
      continue;
    }
    c.t += dt; c.wait -= dt;
    if (c.spot.act === 'slots') { // mostly back to us. Turns round for the big moments
      if (!c.act && c.t > 5) { c.t = 0; c.act = Math.random() < 0.12 ? 'win' : Math.random() < 0.35 ? 'lose' : ''; if (c.act === 'win') for (let k = 0; k < 9; k++) drop('coin', c.x + rnd(-6, 6), c.y - 14, rnd(18, 34), rnd(-34, 34), rnd(-4, 26), rnd(60, 130)); }
      else if (c.act && c.t > 2.4) { c.t = 0; c.act = ''; }
    }
    if (c.wait <= 0 && !quietNow && crowd.filter((q) => q.walk).length < 2) {
      const open = SPOTS.filter((s) => !crowd.some((q) => q.spot === s)); if (!open.length) { c.wait = 5; continue; }
      c.spot = pick(open); const from = onLap(c.x, c.y); let to = onLap(c.spot.x, c.spot.y);
      if (to - from > PER / 2) to -= PER; else if (from - to > PER / 2) to += PER;
      c.walk = { leg: 0, from, at: from, to };
    }
  }
}
function crowdOf(c) {
  const o = {}, run = runner();
  if (c.walk) { o.walk = true; const w = c.walk, dir = w.leg === 1 ? lap(w.at + Math.sign(w.to - w.at) * 9) : [c.spot.x, c.spot.y]; o.look = [Math.sign(Math.round(dir[0] - c.x)) * 0.8, 0]; }
  else if (c.spot.act === 'slots') { if (c.act) { o.mood = c.act === 'win' ? 'cheer' : 'sad'; o.hop = c.act === 'win'; } else { o.back = true; o.rot = Math.sin(clamp(c.t - 3.2, 0, 1) * Math.PI) * 0.2; } } // leaning on the lever
  else if (c.spot.act === 'counter') o.look = [-0.7, -0.6];
  else if (c.spot.look) { o.look = c.spot.look; const turn = Math.floor((t + (c.spot.look[0] + c.spot.look[1] > 0 ? 0 : 2.6)) / 2.6) % 2; if (turn && crowd.some((q) => q !== c && !q.walk && Math.hypot(q.x - c.x, q.y - c.y) < 60)) o.mood = 'happy'; }
  if (run && Math.hypot(run[0] - c.x, run[1] - c.y) < 105) { o.back = false; o.mood = 'shock'; o.look = [Math.sign(run[0] - c.x), 0]; o.hop = !c.walk && !opts.calm; }
  extra(c.i, c.look, c.x, c.y, 0, o);
}

// ---------------------------------------------------------------- coins, bills and paper that end up on the carpet
const bits = [];
function drop(kind, x, y, z, vx = 0, vy = 0, vz = 0) { if (bits.length < 60) bits.push({ kind, x, y, z, vx, vy, vz, age: 0, rest: false, seed: Math.random() * 9 }); }
function stepBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.age += dt; if (b.age > 3.2) { bits.splice(i, 1); continue; } if (b.rest) continue;
    const air = b.kind === 'paper'; b.vz -= (air ? 90 : 340) * dt; if (air) b.vz = Math.max(b.vz, -26);
    b.x += (b.vx + (air ? Math.sin(b.age * 5 + b.seed) * 26 : 0)) * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; if (!air && b.vz < -60) { b.vz *= -0.4; b.vx *= 0.6; b.vy *= 0.6; } else b.rest = true; }
  }
}
function drawBit(b) {
  const z = cam.z, [x, y] = P(b.x, b.y, b.z), a = clamp((3.2 - b.age) / 0.8);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  if (b.kind === 'paper') { ctx.rotate(Math.sin(b.age * 4 + b.seed) * (b.rest ? 0.3 : 0.9)); ctx.beginPath(); ctx.rect(-5 * z, -3.5 * z, 10 * z, 7 * z); fillStroke(PAPER, 1.6 * z); } else { ctx.beginPath(); ctx.ellipse(0, -2 * z, 4.2 * z, (b.rest ? 2.6 : 2 + 2.2 * Math.abs(Math.sin(b.age * 12 + b.seed))) * z, 0, 0, 7); fillStroke('#e8b830', 1.6 * z); }
  ctx.restore();
}

// ---------------------------------------------------------------- the sign on the back wall
const sign = { word: 'WIN', t: 0, next: 16, buzz: 0, to: '', shake: 0 };
function flip(to) { if (sign.word !== to || sign.buzz > 0) { sign.to = to; sign.buzz = 0.7; } }
function stepSign(dt) {
  sign.shake = Math.max(0, sign.shake - dt * 4);
  if (sign.buzz > 0) { sign.buzz -= dt; if (sign.buzz <= 0) { sign.word = sign.to; sign.t = 0; sign.next = sign.word === 'WIN' ? rnd(14, 26) : rnd(2.4, 3.6); } return; }
  if (sign.word === 'LOSE' && job && job.kind === 'sign') return; // it waits for the Intern to hit it
  sign.t += dt; if (sign.t > sign.next) flip(sign.word === 'WIN' ? 'LOSE' : 'WIN');
}
const TUBE = { WIN: ['#ffd84a', 'rgba(255,200,60,'], LOSE: ['#ff4a5a', 'rgba(255,60,80,'], BIG: ['#ff7ac0', 'rgba(255,95,168,'] };
function drawSign(still) {
  const step = Math.floor(t * 3) % 3;
  if (sign.buzz > 0 || Math.abs(sign.shake) > 0.01) return signArt(still, step);
  stood(`neon|${still ? 'LOSE' : sign.word}|${step}`, 'neon', [392, -129, 47], [-94, -36, 188, 72], () => signArt(still, step), 1);
}
function signArt(still, step) {
  const z = cam.z, [x, y] = P(392, -129, 47), w = 158 * z, h = 42 * z, calm = opts.calm;
  const word = still ? 'LOSE' : sign.buzz > 0 ? (calm ? sign.word : [sign.to, sign.word, sign.to, sign.word][Math.floor((0.7 - sign.buzz) / 0.175)] || sign.to) : sign.word;
  const lit = still || calm || sign.buzz <= 0 ? 1 : 0.55, bad = word === 'LOSE';
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 40) * 0.03 * sign.shake);
  wobRect(-w / 2, -h / 2, w, h, 392, 1.5); fillStroke('#200b1c', 4 * z);
  ctx.beginPath(); ctx.rect(-w / 2 + 9 * z, -h / 2 + 9 * z, w - 18 * z, h - 18 * z); ctx.strokeStyle = 'rgba(255,224,138,.18)'; ctx.lineWidth = 1.5 * z; ctx.stroke();
  const n = 26, per = 2 * (w + h) - 40 * z;
  bulbs(n, (i) => { let d = (i / n) * per; const W2 = w - 10 * z, H2 = h - 10 * z; if (d < W2) return [-W2 / 2 + d, -H2 / 2]; d -= W2; if (d < H2) return [W2 / 2, -H2 / 2 + d]; d -= H2; if (d < W2) return [W2 / 2 - d, H2 / 2]; return [-W2 / 2, H2 / 2 - (d - W2)]; }, 2 * z, (i) => (bad ? true : (i + step) % 3 === 0), bad ? '#c03a48' : '#fff0c0', '#5a3a2a');
  const f = 25 * z; font(f); const gap = 10 * z, a = ctx.measureText(word).width, b = ctx.measureText('BIG').width, x0 = -(a + gap + b) / 2;
  for (const [s, sx] of [[word, x0], ['BIG', x0 + a + gap]]) { const [c, glow] = TUBE[s], k = s === 'BIG' ? 1 : lit; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; for (const [lw, al] of [[11, 0.13], [6, 0.24]]) { ctx.strokeStyle = glow + al * k + ')'; ctx.lineWidth = lw * z; ctx.strokeText(s, sx, 1 * z); } ctx.globalAlpha = k; txt(s, sx, 1 * z, f, c, 'left', 0); ctx.globalAlpha = 1; }
  ctx.restore();
}

// ---------------------------------------------------------------- the Bank
const vault = { was: null, bump: 0, fly: [], empty: 0 };
const BANK = B.PROPS.find((p) => p.kind === 'vault'), BSPACE = B.NODES.r12;
function stepBank(dt) {
  const n = S.b.bank || 0; if (vault.was === null) vault.was = n;
  if (n > vault.was) for (let i = 0; i < Math.min(7, n - vault.was); i++) vault.fly.push(-i * 0.11);
  if (n < vault.was) vault.empty = 6;
  vault.was = n; vault.bump = Math.max(0, vault.bump - dt * 3); vault.empty = Math.max(0, vault.empty - dt);
  for (let i = vault.fly.length - 1; i >= 0; i--) { vault.fly[i] += dt / 0.7; if (vault.fly[i] >= 1) { vault.fly.splice(i, 1); vault.bump = 1; } }
}
// The green runner from the front doors to the Bank space, painted on the carpet: that space belongs to that building.
export function bankRunner() {
  const z = cam.z, x = BANK.x, y0 = BANK.y, y1 = BSPACE.y - 12;
  poly([P(x - 25, y0), P(x + 25, y0), P(BSPACE.x + 23, y1), P(BSPACE.x - 23, y1)], '#2f7a34', 3 * z);
  poly([P(x - 19, y0), P(x + 19, y0), P(BSPACE.x + 17, y1), P(BSPACE.x - 17, y1)], '#5bb04a');
}
export const bankBusy = () => vault.bump > 0;
export function drawBank(p) {
  const z = cam.z, [x, y] = P(p.x, p.y), n = S.b.bank || 0;
  const R = (dx, dy, w, h, fill, lw = 3, seed = 7) => { wobRect(x + dx * z, y + dy * z, w * z, h * z, p.x + seed, 0.8); fillStroke(fill, lw * z); };
  poly([[x + 58 * z, y - 56 * z], [x + 70 * z, y - 63 * z], [x + 70 * z, y - 8 * z], [x + 58 * z, y]], '#2f6a2c', 3 * z);
  R(-58, -56, 116, 56, '#4a9a3e', 3.5);
  // two windows: Leonard at his counter, and the vault with the pot in it
  R(-46, -48, 38, 40, '#1c2a1a', 2.5, 1); R(8, -48, 38, 40, '#1c2a1a', 2.5, 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 45 * z, y - 47 * z, 36 * z, 38 * z); ctx.clip();
  drawStaff('bank', x - 27 * z, y + 2 * z, 37 * z, { noShadow: true, mood: vault.bump > 0 || n > 25 ? 'glad' : '' });
  ctx.restore();
  R(-48, -16, 42, 9, '#8e4a24', 2.5, 3); // the counter
  ctx.strokeStyle = '#d9a92c'; ctx.lineWidth = 1.6 * z; ctx.beginPath(); for (const dx of [-40, -14]) { ctx.moveTo(x + dx * z, y - 47 * z); ctx.lineTo(x + dx * z, y - 16 * z); } ctx.stroke(); // two bars, clear of his face
  const heap = n > 0 ? Math.min(15, 1 + Math.floor(n / 3)) : 0, up = Math.sin(vault.bump * Math.PI) * 2.5;
  for (let i = 0, row = 0, k = 0; i < heap; i++) { const wide = 5 - row; ctx.beginPath(); ctx.ellipse(x + (27 + (k - (wide - 1) / 2) * 7) * z, y - (12 + row * 6 + up * (row + 1) * 0.5) * z, 5 * z, 3.6 * z, 0, 0, 7); fillStroke('#f0c22a', 1.8 * z); if (++k >= wide) { k = 0; row++; } }
  if (!heap) { const a = t * 1.7, mx = x + (27 + Math.sin(a) * 10) * z, my = y - (30 + Math.sin(a * 2.3) * 7) * z, f = Math.abs(Math.sin(t * 9)) * 3.4 + 1; ctx.fillStyle = '#c9c0a8'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mx + d * f * 0.8 * z, my, f * z, 2.6 * z, d * 0.5, 0, 7); ctx.fill(); } } // a moth lives there when the pot is empty
  // columns, steps, and the front of a building that wants you to trust it
  for (const dx of [-57, -5.5, 46]) { R(dx, -56, 11, 56, '#efe3c4', 2.5, dx); ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.moveTo(x + (dx + 5.5) * z, y - 52 * z); ctx.lineTo(x + (dx + 5.5) * z, y - 4 * z); ctx.stroke(); }
  R(-66, -4, 132, 7, '#d8caa4', 3, 5);
  poly([[x - 68 * z, y - 74 * z], [x, y - 92 * z], [x + 68 * z, y - 74 * z]], '#5bb04a', 3.5 * z);
  ctx.beginPath(); ctx.arc(x, y - 82 * z, 6.5 * z, 0, 7); fillStroke('#f0c22a', 2.2 * z); txt('$', x, y - 81.5 * z, 10 * z, INK, 'center');
  R(-66, -77, 132, 22, '#efe3c4', 3, 6);
  txt('BANK', x - 60 * z, y - 65.5 * z, 18 * z, INK);
  const g = vault.bump > 0 ? 1 + 0.12 * Math.sin(vault.bump * Math.PI) : 1; // the pot, on a lit plate
  R(3, -74, 58, 16, '#2a160c', 0, 8); txt('$' + n, x + 32 * z, y - 65.5 * z, (n > 999 ? 13 : 16) * z * g, '#ffe08a', 'center');
}
function drawFlying(k) { // coins going from the Bank space up the runner and in
  const e = smooth(k), z = cam.z, [x, y] = P(mixN(BSPACE.x, BANK.x + 27, e), mixN(BSPACE.y, BANK.y, e), 12 * e + Math.sin(e * Math.PI) * 46);
  ctx.beginPath(); ctx.ellipse(x, y, 5 * z, (1.5 + 3.5 * Math.abs(Math.sin(k * 14))) * z, 0, 0, 7); fillStroke('#f0c22a', 2 * z);
}

// ---------------------------------------------------------------- Zimblort's table
// A hand takes nine seconds: deal, stare, lose. He nearly always wins. A seat with no chips left drops through the floor,
// and somebody new comes up through the same hole.
const SEATS = [{ x: -52, y: -16, px: -26, py: -15 }, { x: 52, y: -16, px: 26, py: -15 }, { x: -24, y: 30, px: -14, py: -7 }]; // where each one stands, and where their chips sit on the felt
const HAND = 9;
const game = { t: 2, pot: 3, won: -1, seats: [8, 9, 10].map((l, i) => ({ look: l, chips: 2 + i, fall: 0, rise: 1 })) };
function stepTable(dt) {
  const was = game.t; game.t += dt;
  const hit = (at) => was < at && game.t >= at;
  if (hit(4.2)) game.won = Math.random() < 0.14 ? Math.floor(Math.random() * 3) : -1;
  if (hit(5.2)) game.seats.forEach((s, i) => { if (s.fall || s.rise < 1) return; if (game.won === i) { s.chips = Math.min(6, s.chips + 2); game.pot = Math.max(1, game.pot - 2); } else if (s.chips) { s.chips--; game.pot++; } });
  for (const s of game.seats) {
    if (!s.chips && !s.fall && game.t > 7) s.fall = 0.001;
    if (s.fall) { s.fall += dt; if (s.fall > 3.4) { s.fall = 0; s.rise = 0; s.chips = 3 + Math.floor(Math.random() * 3); const used = game.seats.map((q) => q.look).concat(crowd.map((c) => c.i)); s.look = pick(LOOKS.map((_, i) => i).filter((i) => !used.includes(i))); } }
    else if (s.rise < 1) s.rise = Math.min(1, s.rise + dt / 0.6);
  }
  if (game.t >= HAND) { game.t = 0; game.won = -1; if (game.pot > 11) game.pot = 2; } // into his pocket, wherever that is
}
function seat(s, i, x, y) {
  const z = cam.z, q = SEATS[i], sx = x + q.x * z, sy = y + q.y * z, T = game.t, back = i === 2;
  const gone = s.fall ? clamp((s.fall - 0.35) / 0.4) : 1 - smooth(s.rise), hole = s.fall ? Math.min(1, s.fall * 5) * clamp((1.6 - s.fall) * 4) : s.rise < 1 ? 1 : 0;
  if (hole > 0) { ctx.beginPath(); ctx.ellipse(sx, sy, 17 * z * hole, 7 * z * hole, 0, 0, 7); fillStroke('#0a0510', 2.5 * z); }
  if (gone >= 1) return;
  const over = T > 5.2 && T < 8, o = { back, look: [-Math.sign(q.x) * 0.7, 0.4], noShadow: gone > 0 };
  if (s.fall || s.rise < 1) { o.back = false; o.mood = s.fall ? 'shock' : ''; } else if (over) { o.mood = game.won === i ? 'cheer' : 'sad'; o.hop = game.won === i; o.back = back && game.won !== i; } else if (T > 1.4 && T < 4.2 && s.chips < 2) o.mood = 'worry';
  ctx.save(); if (gone > 0) { ctx.beginPath(); ctx.rect(sx - 40 * z, sy - 90 * z, 80 * z, 92 * z); ctx.clip(); }
  drawBlob(sx, sy + gone * 48 * z, SIZE * z, 'seat' + i, { as: LOOKS[s.look], hat: LOOKS[s.look].hat, shiny: false, noPose: true, ...o });
  ctx.restore();
}
const felt = (z) => {
  ctx.strokeStyle = INK; ctx.lineWidth = 5 * z; for (const dx of [-34, 34]) { ctx.beginPath(); ctx.moveTo(dx * z, -12 * z); ctx.lineTo(dx * z, 6 * z); ctx.stroke(); }
  for (const [dy, rx, ry, c, lw] of [[-8, 54, 17, '#8e4a24', 3.5], [-12, 54, 17, '#8e4a24', 3.5], [-12, 46, 12.5, '#2faa6a', 2.5]]) { ctx.beginPath(); ctx.ellipse(0, dy * z, rx * z, ry * z, 0, 0, 7); fillStroke(c, lw * z); }
};
export function drawTable(x, y) {
  const z = cam.z, T = game.t;
  seat(game.seats[0], 0, x, y); seat(game.seats[1], 1, x, y);
  drawZimblort(x, y - 22 * z, 46 * z);
  ctx.save(); ctx.translate(x, y); if (!puppet('felt', 50 * z, -1.24, -0.68, 2.48, 0.9, (k) => felt(k / 50), { frames: 1 })) felt(z); ctx.restore();
  // his pile, and everybody else's while it lasts
  const slide = T > 4.6 && T < 5.2 ? smooth((T - 4.6) / 0.6) : 0;
  chipStack(x - 11 * z, y - 18 * z, Math.min(7, game.pot), ['#d9463b', '#fff4d6'], 7, 3.4);
  game.seats.forEach((s, i) => { const q = SEATS[i]; if (s.chips && !s.fall && s.rise >= 1) chipStack(x + q.px * z, y + q.py * z, s.chips - (slide && game.won !== i ? 1 : 0), ['#4a6fd1', '#fff4d6'], 5.5, 3.2); if (slide && s.chips && game.won !== i) chipStack(x + mixN(q.px, -11, slide) * z, y + mixN(q.py, -18, slide) * z, 1, ['#4a6fd1', '#fff4d6'], 5.5, 3.2); });
  // one card each: face down until he turns them over
  if (T < 8.2) game.seats.forEach((s, i) => {
    if (s.fall || s.rise < 1) return; const q = SEATS[i], k = smooth((T - 0.2 - i * 0.3) / 0.4), up = T > 4.2; if (k <= 0) return;
    ctx.save(); ctx.translate(x + mixN(0, q.px * 0.62, k) * z, y + (mixN(-24, q.py + 5, k) - Math.sin(k * Math.PI) * 8) * z); ctx.rotate((1 - k) * 4 + q.x * 0.003); ctx.scale(1, 0.62);
    wobRect(-4.5 * z, -6.5 * z, 9 * z, 13 * z, 300 + i, 0.4); fillStroke(up ? '#fff4d6' : '#a8243a', 1.8 * z); if (up) { ctx.fillStyle = i % 2 ? '#d9463b' : INK; ctx.fillRect(-1.8 * z, -2.5 * z, 3.6 * z, 5 * z); } ctx.restore();
  });
  seat(game.seats[2], 2, x, y);
}

// ---------------------------------------------------------------- runs: the Intern's errands and the heist
let job = null, wait = 7, last = '';
const lenOf = (pts) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return at; };
function along(r, d) { const { pts, at } = r; d = clamp(d, 0, at[at.length - 1]); let i = 1; while (i < pts.length - 1 && at[i] < d) i++; const k = (d - at[i - 1]) / (at[i] - at[i - 1] || 1); return [mixN(pts[i - 1][0], pts[i][0], k), mixN(pts[i - 1][1], pts[i][1], k), Math.sign(pts[i][0] - pts[i - 1][0])]; }
const route = (pts) => { const at = lenOf(pts); return { pts, at, len: at[at.length - 1] }; };
const OUT_L = -130, OUT_R = 1130, SIGN_X = 392;
const ERRANDS = [
  [[OUT_R, Y1], [OUT_L, Y1]], [[OUT_L, BACK], [OUT_R, BACK]],
  [[OUT_L, BACK], [X0, BACK], [X0, Y1], [OUT_R, Y1]], [[OUT_R, BACK], [X1, BACK], [X1, Y1], [OUT_L, Y1]],
];
// Start points sit a little way in, so PAT has somewhere to come running from: behind the slots, or behind the snack bar.
const HEISTS = [
  { from: 172, pts: [[742, BACK], [842, BACK], [842, -30], [X1, -30], [X1, Y1], [OUT_L, Y1]] },
  { from: 130, pts: [[597, BACK], [540, BACK], [480, -62], [420, BACK], [X0, BACK], [X0, Y1], [OUT_R, Y1]] },
];
function begin(kind) {
  last = kind;
  if (kind === 'intern') { const pts = pick(ERRANDS), r = route(Math.random() < 0.5 ? pts : [...pts].reverse()); job = { kind, r, d: 0, load: pick(['boxes', 'paper', 'coffee']), stop: r.len * rnd(0.35, 0.6), panic: 0, back: Math.random() < 0.5 ? 170 : 0, t: 0, face: 1, tick: 0 }; }
  else if (kind === 'sign') job = { kind, r: route([[OUT_L, BACK], [SIGN_X - 72, BACK - 8]]), d: 0, t: 0, at: 0, face: 1, hits: 0 };
  else { const h = pick(HEISTS), r = route(h.pts); job = { kind: 'heist', r, d: h.from, pat: 0, t: 0, stage: 'sneak', caught: Math.random() < 0.6, stop: r.len - rnd(430, 700), tick: 0, st: 0 }; }
}
function stepJob(dt, quietNow) {
  if (!job) {
    if (sign.word === 'LOSE' && sign.buzz <= 0 && sign.t < 0.2 && !quietNow && last !== 'sign') { begin('sign'); return; }
    if (!quietNow) wait -= dt; if (wait <= 0) begin(last === 'intern' || last === 'sign' ? (Math.random() < 0.7 ? 'heist' : 'intern') : 'intern');
    return;
  }
  const j = job; j.t += dt;
  const end = () => { job = null; wait = rnd(9, 17); };
  if (j.kind === 'intern') {
    if (j.panic > 0) { j.panic -= dt; j.face = Math.floor(j.t * 5) % 2 ? 1 : -1; return; }
    const v = 200 * dt;
    if (j.turned) { j.d -= v; j.turned -= v; if (j.turned <= 0) { j.turned = 0; j.panic = 0.7; } }
    else { j.d += v; if (j.stop && j.d > j.stop) { j.stop = 0; j.panic = 1.1; j.turned = j.back; for (let k = 0; k < 4; k++) loose(j); } }
    const [, , dx] = along(j.r, j.d); if (dx) j.face = j.turned ? -dx : dx;
    if (j.load === 'paper' && (j.tick += dt) > 0.3) { j.tick = 0; loose(j); }
    if (j.d >= j.r.len) end();
  } else if (j.kind === 'sign') {
    if (!j.at && !j.leave) { j.d += 230 * dt; if (j.d >= j.r.len) j.at = 0.001; return; }
    if (j.at) { // up the ladder, three whacks, down again
      const was = j.at; j.at += dt; for (const h of [1.1, 1.55, 2]) if (was < h && j.at >= h) { sign.shake = 1; if (h === 2) flip('WIN'); }
      if (j.at > 3.5) { j.at = 0; j.leave = true; j.face = -1; } return;
    }
    j.d -= 190 * dt; if (j.d <= 0) end();
  } else {
    if (j.stage === 'sneak') { if (j.t > 2) j.stage = 'run'; return; }
    if (j.stage === 'run') {
      j.d += 170 * dt; const gap = mixN(170, 50, clamp((j.t - 2) / 7)); if (j.d - gap > j.pat) j.pat = j.d - gap;
      if ((j.tick += dt) > 0.34) { j.tick = 0; const [x, y] = along(j.r, j.d); drop('coin', x, y - 1, 16, rnd(-20, 20), rnd(-8, 8), 50); }
      if (j.caught && j.d >= j.stop) { j.stage = 'tackle'; j.st = 0; } else if (!j.caught && j.pat >= j.stop + 150) { j.stage = 'away'; j.st = 0; }
    } else if (j.stage === 'tackle') { j.st += dt; j.pat = Math.min(j.d, j.pat + 260 * dt); if (j.st > 1.8) { j.stage = 'escort'; j.st = 0; for (let k = 0; k < 6; k++) { const [x, y] = along(j.r, j.d); drop('coin', x, y, 20, rnd(-50, 50), rnd(-14, 14), rnd(60, 110)); } } }
    else if (j.stage === 'escort') { j.st += dt; j.d += 66 * dt; j.pat = j.d - 40; if (j.d >= j.r.len - 10) end(); }
    else { j.st += dt; j.d += 170 * dt; if (j.st > 2.4) j.pat += 70 * dt; if (j.pat >= j.r.len - 20) end(); } // got away. PAT gets their breath back
  }
}
function loose(j) { const [x, y] = along(j.r, j.d); if (j.load !== 'coffee') drop('paper', x, y - 1, 44, rnd(-46, 46), rnd(-6, 6), rnd(20, 60)); }
// Whoever is running flat out right now, so the crowd can get out of the way.
function runner() { if (!job) return null; if (job.kind === 'heist' && job.stage === 'sneak') return null; return along(job.r, job.d); }
export const patIsOut = () => !!job && job.kind === 'heist' && job.stage !== 'sneak';

function load(j, x, y, s, z) { // what the Intern is carrying, held out in front
  ctx.save(); ctx.translate(x + j.face * s * 0.26, y - s * 0.44); const sway = Math.sin(t * 9) * 0.07 + (j.panic > 0 ? Math.sin(t * 17) * 0.1 : 0);
  if (j.load === 'coffee') { wobRect(-9 * z, 0, 18 * z, 4 * z, 201, 0.4); fillStroke('#8a8f9a', 1.8 * z); for (const d of [-1, 0, 1]) { wobRect((d * 5.6 - 2.4) * z, (-7 + Math.abs(Math.sin(t * 9 + d)) * -2) * z, 5 * z, 7 * z, 202 + d, 0.3); fillStroke('#fff4d6', 1.6 * z); } }
  else { ctx.rotate(sway * j.face); const n = j.load === 'boxes' ? 3 : 5, h = j.load === 'boxes' ? 10 : 4; for (let i = 0; i < n; i++) { const w = (j.load === 'boxes' ? 19 - i * 2 : 14) * z; wobRect(-w / 2 + Math.sin(t * 9 + i) * i * 0.7 * z, -i * h * z, w, h * z, 210 + i, 0.5); fillStroke(j.load === 'boxes' ? ['#c9955a', '#b8804a', '#d8aa70'][i] : PAPER, 1.8 * z); } }
  ctx.restore();
}
function sack(x, y, s) { const lw = Math.max(1.5, s * 0.1); wobPath(x, y, s * 0.55, s * 0.5, 230, 0.05, 12, (a) => 1 + 0.12 * Math.sin(a)); fillStroke('#cbb48a', lw); ctx.beginPath(); ctx.moveTo(x - s * 0.18, y - s * 0.44); ctx.lineTo(x - s * 0.26, y - s * 0.74); ctx.lineTo(x + s * 0.26, y - s * 0.74); ctx.lineTo(x + s * 0.18, y - s * 0.44); ctx.closePath(); fillStroke('#cbb48a', lw); txt('$', x, y + s * 0.05, s * 0.72, '#3d7a32', 'center'); }
function drawJob(items) {
  const j = job, z = cam.z; if (!j) return;
  const at = (d, fn) => { const [wx, wy, dx] = along(j.r, d), [x, y] = P(wx, wy); items.push({ y: wy, fn: () => fn(x, y, dx) }); };
  if (j.kind === 'intern') at(j.d, (x, y) => { const s = 38 * z; drawIntern(x, y, s, { walk: j.panic <= 0, flip: j.face < 0 }); load(j, x, y, s, z); if (j.panic > 0) txt('!', x, y - s * 1.32, 18 * z, '#ffe08a', 'center', 3.5 * z); });
  else if (j.kind === 'sign') at(j.d, (x, y) => {
    const s = 38 * z, c = j.at ? smooth(Math.min(j.at / 0.9, (3.5 - j.at) / 0.8)) : 0, up = c * 21 * z, L = 52 * z;
    ctx.save(); ctx.translate(j.at ? x + 4 * z : x, j.at ? y : y - s * 0.5); ctx.rotate(j.at ? 0.1 : Math.PI / 2 + 0.08 * Math.sin(t * 13)); if (!j.at) ctx.translate(0, L / 2);
    ctx.lineCap = 'round'; for (const [w, col] of [[5 * z, INK], [2.4 * z, '#c9955a']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (const d of [-7, 7]) { ctx.moveTo(d * z, 0); ctx.lineTo(d * z, -L); } for (let q = 8; q < 52; q += 10) { ctx.moveTo(-7 * z, -q * z); ctx.lineTo(7 * z, -q * z); } ctx.stroke(); } ctx.lineCap = 'butt'; ctx.restore();
    drawIntern(x, y - up, s, { walk: !j.at || c < 1, wave: c >= 1 && j.at < 2.1, flip: j.face < 0 });
  });
  else {
    const s = SIZE * 1.1 * z, fight = j.stage === 'tackle' && j.st > 0.35, led = j.stage === 'escort';
    at(j.d, (x, y, dx) => {
      if (fight) { // a cloud with bits of both of them in it
        for (let i = 0; i < 7; i++) { const a = t * 5 + i * 0.9, r = (10 + 5 * Math.sin(t * 9 + i * 2)) * z; wobPath(x - 10 * z + Math.cos(a) * r * 1.3, y - 15 * z + Math.sin(a) * r * 0.7, 13 * z, 11 * z, 240 + i, 0.1, 10); fillStroke('#d8ccc0', 2 * z); }
        const k = Math.floor(t * 7) % 4, q = [[-24, -34], [22, -30], [-28, -10], [20, -6]][k]; if (k % 2) { wobRect(x + (q[0] - 7) * z, y + (q[1] - 4) * z, 14 * z, 8 * z, 250, 0.5); fillStroke('#26365f', 2 * z); } else sack(x + q[0] * z, y + q[1] * z, 11 * z); return;
      }
      const sneak = j.stage === 'sneak', o = { as: THIEF, hat: 'beanie', mask: true, shiny: false, noPose: true };
      if (sneak) { o.look = [j.t < 0.7 ? -1 : j.t < 1.4 ? 1 : 0, 0.1]; } else if (led) { o.walk = true; o.mood = 'sad'; } else { o.walk = true; o.look = [dx || 0, 0]; o.mood = 'effort'; }
      if (!led && (!sneak || j.t > 1.2)) sack(x - (dx || 1) * 13 * z, y - (17 + (sneak ? 0 : Math.abs(Math.sin(t * 11)) * 4)) * z, 15 * z);
      drawBlob(x, y, s, 'thief', o);
    });
    if (j.stage !== 'sneak' && !fight) at(j.pat, (x, y, dx) => {
      const tired = j.stage === 'away' && j.st < 2.4, runs = !tired && !led, hop = runs ? Math.abs(Math.sin(t * 11)) * 4 * z : 0;
      ctx.save(); ctx.translate(x, y - hop); ctx.rotate(runs ? (dx || 1) * 0.13 + Math.sin(t * 11) * 0.06 : 0); if (tired) ctx.scale(1.05, 0.93 + Math.sin(t * 8) * 0.04);
      drawStaff('sec', 0, 0, 32 * z, { mood: led ? 'glad' : 'cross', talking: tired }); ctx.restore();
      if (led) sack(x - (dx || 1) * 24 * z, y - 14 * z, 14 * z);
    });
  }
}

// ---------------------------------------------------------------- the whole lot
// The last show has no crowd and no staff, and the surprise cameo brings its own Intern and Security.
export const lifeOff = () => !!(S.odd && S.odd.last);
export const lifeOn = () => !lifeOff();
export function stepLife(dt) {
  if (!S.b || lifeOff()) return;
  if (!crowd.length) fillCrowd();
  stepBank(dt);
  if (S.paused || S.wheel || S.show || S.scene) return; // something is drawn over the floor: hold everything until people can see it
  const cameo = !!(S.fun && S.fun.cameo) && cameoOn(S.fun.cameo);
  const quietNow = S.phase !== 'board' || !!S.junction || !!S.focus || cameo;
  if (cameo && job) { job = null; wait = 9; }
  stepBits(dt); stepCrowd(dt, quietNow); stepTable(dt); stepJob(dt, quietNow); stepSign(dt);
}
let cameoId = null, cameoFrom = -99;
function cameoOn(c) { if (c.id !== cameoId) { cameoId = c.id; cameoFrom = t; } return t - cameoFrom < 8; }
export function lifeItems(items) {
  items.push({ y: -129, fn: () => drawSign(lifeOff()) });
  if (lifeOff()) return;
  const near = (o) => { const [x, y] = P(o.x, o.y); return x > -40 * cam.z && x < 925 + 40 * cam.z && y > -10 && y < 600 + 60 * cam.z; }; // nobody draws people the camera cannot see
  for (const c of crowd) if (near(c)) items.push({ y: c.y, fn: () => crowdOf(c) });
  for (const b of bits) if (near(b)) items.push({ y: b.y - 3, fn: () => drawBit(b) });
  for (const k of vault.fly) if (k > 0) items.push({ y: BANK.y + 1, fn: () => drawFlying(k) });
  drawJob(items);
}
export function carlAt(x, y) { if (lifeOn()) drawCarl(x, y - 20 * cam.z, 42 * cam.z); }
// Tests put a scene on instead of waiting for it (test/life.py).
if (new URLSearchParams(location.search).has('local')) window.__life = { begin: (k) => { last = ''; begin(k); return job; }, job: () => job, sign, flip, game, crowd, vault, bits, heist: (caught) => { last = ''; begin('heist'); job.caught = caught; } };
