// RALLY on the TV: a tennis court taped out on the asphalt of the Backlot at golden hour.
// The court runs left to right and the camera stands a little to one side, so the net has a face.
// Hosto is in the umpire's chair. Everyone not playing is in the stands, and they all watch the ball.
import { COURT, SHOTS } from './rally.js?v=12251415';
import { ctx, t, S, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, panel, still, puppet } from './draw.js?v=12251415';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, spectators, fan, cone, cstand, crate, marquee, shake, clamp, lerp, colorOf, scene, OX } from './show.js?v=12251415';

const { LX, LY, SVC, NET } = COURT;
const CX = 475, GY = 424, KX = 1.3, KY = 0.84, SKEW = 0.3;
const sc = (y) => 1 + y / 880;
const px = (x, y) => CX + x * KX * sc(y) + y * SKEW;
const py = (y, z = 0) => GY + y * KY - z * sc(y) * 0.95;
const TEAM = ['#d9463b', '#4a6fd1'], TEAM_NAME = ['RED', 'BLUE'];
const mems = new WeakMap();
const memOf = (d) => { let m = mems.get(d); if (!m) { m = { trail: [], marks: [], netAt: -9, callAt: -9, callSide: -1, callWhy: '', bubble: '', bubbleAt: -9, lastBall: 0, rallyShown: 0, fans: null, look: [CX, 380], won: -9 }; mems.set(d, m); } return m; };

function line(x0, y0, x1, y1, w = 5, seed = 1) { // a strip of white tape, laid by hand: two pieces that do not quite line up
  const mx = lerp(x0, x1, 0.5 + (hash(seed, 1) - 0.5) * 0.3), my = lerp(y0, y1, 0.5 + (hash(seed, 1) - 0.5) * 0.3), j = (hash(seed, 2) - 0.5) * 2.4;
  ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(42,22,12,.35)'; ctx.lineWidth = w + 2.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#fbf3e0'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(mx, my + j); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx, my - j * 0.4); ctx.lineTo(x1, y1); ctx.stroke();
}
const wline = (xa, ya, xb, yb, w, seed) => line(px(xa, ya), py(ya), px(xb, yb), py(yb), w, seed);

function backlot() {
  // the sky at golden hour, the sun low behind the stages
    scene('backlot', '', 0, 0, 1280, 720, () => {
  sky(0, 250, ['#4a2f7a', '#b9507c', '#ffa868', '#ffe3a6']);
  glow(980, 226, 260, '#fff3c0', 0.75); ctx.beginPath(); ctx.arc(980, 226, 46, 0, 7); ctx.fillStyle = '#fff6d0'; ctx.fill();
  for (let i = 0; i < 5; i++) { const x = ((i * 290 + t * 6) % 1500) - 110, y = 46 + (i * 37) % 80; ctx.fillStyle = 'rgba(255,214,170,.5)'; for (const [dx, dy, r] of [[0, 0, 26], [28, 4, 20], [-26, 6, 18], [8, -12, 20]]) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.5, r * 0.6, 0, 0, 7); ctx.fill(); } }
  // sound stages, a water tower, palms: all in shadow against the light
  const far = '#5a3482', near = '#3f2466';
  for (const [x, w, h, c] of [[-20, 250, 150, far], [250, 170, 110, far], [860, 210, 130, far], [1090, 220, 160, far], [150, 150, 190, near], [640, 250, 170, near], [960, 170, 120, near]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, 262); ctx.lineTo(x, 262 - h + 26); ctx.quadraticCurveTo(x + w / 2, 262 - h - 22, x + w, 262 - h + 26); ctx.lineTo(x + w, 262); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,.75)'; for (let q = 0; q < 3; q++) if (hash(x, q) > 0.35) ctx.fillRect(x + 22 + q * (w - 60) / 2, 262 - h * 0.5, 16, 10);
  }
  ctx.fillStyle = near; ctx.strokeStyle = near; ctx.lineWidth = 6; // the water tower
  ctx.beginPath(); ctx.moveTo(498, 262); ctx.lineTo(516, 150); ctx.moveTo(582, 262); ctx.lineTo(564, 150); ctx.moveTo(505, 215); ctx.lineTo(575, 190); ctx.moveTo(575, 215); ctx.lineTo(505, 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(498, 152); ctx.lineTo(498, 104); ctx.quadraticCurveTo(540, 74, 582, 104); ctx.lineTo(582, 152); ctx.closePath(); ctx.fill();
  ctx.font = '20px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffcf8a'; ctx.fillText('HOSTO', 540, 134);
  for (const [x, h, k] of [[70, 150, 1], [1210, 170, -1], [870, 120, 1]]) { // palms
    ctx.strokeStyle = near; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, 262); ctx.quadraticCurveTo(x + 14 * k, 262 - h / 2, x + 4 * k, 262 - h); ctx.stroke();
    ctx.lineWidth = 7; for (let q = 0; q < 6; q++) { const a = -2.9 + q * 0.55 + Math.sin(t * 0.9 + q + x) * 0.05; ctx.beginPath(); ctx.moveTo(x + 4 * k, 262 - h); ctx.quadraticCurveTo(x + 4 * k + Math.cos(a) * 34, 262 - h + Math.sin(a) * 30 - 12, x + 4 * k + Math.cos(a) * 62, 262 - h + Math.sin(a) * 44 + 8); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // the lot: warm asphalt, long shadows, a painted wall behind the stands
  sky(250, 720, ['#8d7a92', '#6c6182', '#514869']);
  ctx.fillStyle = 'rgba(255,226,170,.12)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 150, 250); ctx.lineTo(150 + i * 150, 250); ctx.lineTo(-180 + i * 150, 720); ctx.lineTo(-330 + i * 150, 720); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = 'rgba(42,22,12,.16)'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { const x = 90 + i * 190, y = 560 + (i % 3) * 44; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 24, y + 10); ctx.lineTo(x + 40, y + 4); ctx.stroke(); } // cracks
    });
}

function stands(d, ps, m, look) {
  // a wall of flats, a banner on a rope, a scaffold of planks, and the crowd. In stage coordinates.
  const X0 = 214, X1 = 786, mid = px(0, -d.LYc - 16) - 4;
    scene('stands', '', X0 - 24, 70, X1 - X0 + 48, 250, () => {
  wobRect(X0 - 8, 148, X1 - X0 + 16, 122, 31, 2); fillStroke('#7a4a2a', 5);
  ctx.fillStyle = 'rgba(42,22,12,.16)'; for (let i = 1; i < 5; i++) ctx.fillRect(X0 - 8 + i * 117, 150, 3, 118);
  for (const x of [X0 - 14, X1 + 14]) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 306); ctx.lineTo(x, 100); ctx.stroke(); }
  // string lights along the top of the wall
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X0 - 14, 150); ctx.quadraticCurveTo(500, 196, X1 + 14, 150); ctx.stroke();
  for (let i = 1; i < 14; i++) { const k = i / 14, x = X0 - 14 + (X1 - X0 + 28) * k, y = 150 + 92 * k * (1 - k); ctx.beginPath(); ctx.arc(x, y + 5, 5, 0, 7); ctx.fillStyle = ['#ffe08a', '#ff9a8a', '#9ad6ff', '#b7f0a0'][i % 4]; ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3 + i * 1.3); ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  // the banner, tied between the poles. It moves a little in the wind
  { const sway = Math.sin(t * 1.3) * 2; ctx.beginPath(); ctx.moveTo(X0 + 60, 108); ctx.quadraticCurveTo(500, 102 + sway, X1 - 60, 108); ctx.lineTo(X1 - 64, 138); ctx.quadraticCurveTo(500, 133 + sway, X0 + 64, 138); ctx.closePath(); fillStroke('#fffaf0', 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X0 - 14, 104); ctx.lineTo(X0 + 60, 108); ctx.moveTo(X1 + 14, 104); ctx.lineTo(X1 - 60, 108); ctx.stroke();
    ctx.font = '24px VCR, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d9463b'; ctx.fillText('THE HOSTO OPEN', 590, 122 + sway * 0.5); ctx.textBaseline = 'alphabetic'; }
  // two rows of seats
  for (const [y, c] of [[250, '#a8703a'], [280, '#c08a4a']]) { wobRect(X0, y, X1 - X0, 12, y, 1.5); fillStroke(c, 4); }
    });
  if (!m.fans) m.fans = spectators(ps, 12);
  const cheer = t - m.callAt < 1.7 && (m.callWhy === 'winner' || m.callWhy === 'ace' || m.callWhy === 'match'), gasp = t - m.callAt < 1.1 && !cheer, tense = (d.rally || 0) >= 10 && d.phase === 'live';
  const seats = [];
  for (let i = 0; i < 6; i++) { const x = X0 + 50 + i * 94; if (Math.abs(x - mid) > 52) seats.push([x, 252, 42]); }
  for (let i = 0; i < 7; i++) { const x = X0 + 30 + i * 85; if (Math.abs(x - mid) > 58) seats.push([x, 283, 48]); }
  seats.forEach(([x, y, s], i) => { const f = m.fans[i % Math.max(1, m.fans.length)]; if (f) fan(i, x, y, s, f.char, look, cheer ? ((i + Math.max(0, m.callSide)) % 4 === 0 && m.callWhy !== 'match' ? 'sad' : 'cheer') : gasp || tense ? 'shock' : ''); });
  // the boards along the front
  const ads = ['GOLDEN SOUP', 'ZIMBLORT INSURANCE', 'TAX GHOST & SONS'];
  still('ads', '', X0 - 14, 274, X1 - X0 + 30, 42, () => { for (let i = 0; i < 3; i++) { const w = (X1 - X0 + 16) / 3, x = X0 - 8 + i * w; wobRect(x, 282, w - 4, 26, 40 + i, 1.5); fillStroke(['#2a1b52', '#fffaf0', '#3f8f66'][i], 4); txtFit(ads[i], x + w / 2 - 2, 296, w - 20, 14, i === 1 ? INK : '#fff4d6', 'center'); } });
}

function chair(d, m, look) {
  // the umpire's chair: a ladder, a plank, a director's chair, and Hosto
  const x = px(0, -d.LYc - 16) - 4, y = 310;
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x - 16, y - 78); ctx.moveTo(x + 26, y); ctx.lineTo(x + 16, y - 78); ctx.stroke();
  ctx.lineWidth = 4; for (let i = 1; i < 5; i++) { const k = i / 5; ctx.beginPath(); ctx.moveTo(x - 26 + 10 * k, y - 78 * k); ctx.lineTo(x + 26 - 10 * k, y - 78 * k); ctx.stroke(); }
  ctx.lineCap = 'butt';
  wobRect(x - 30, y - 86, 60, 10, 51, 1); fillStroke('#c98a4a', 4);
  const talk = t - m.bubbleAt < 1.4, lean = clamp((look[0] - x) / 420, -1, 1);
  ctx.save(); ctx.translate(x, y - 90); ctx.rotate(lean * 0.13); ctx.translate(lean * 5, 0); drawHosto(0, -38, 42, talk); ctx.restore();
  wobRect(x - 28, y - 98, 56, 14, 52, 1); fillStroke('#d9463b', 4);
  if (talk && m.bubble) { // what he calls, in a bubble
    const k = Math.min(1, (t - m.bubbleAt) / 0.12), bw = Math.max(70, m.bubble.length * 15 + 26), bx = x + 36, by = y - 176;
    ctx.save(); ctx.translate(bx, by + 20); ctx.scale(k, k); ctx.translate(-bx, -by - 20);
    wobRect(bx, by, bw, 40, 53, 2); fillStroke(PAPER, 4); ctx.beginPath(); ctx.moveTo(bx + 8, by + 38); ctx.lineTo(bx - 10, by + 56); ctx.lineTo(bx + 30, by + 38); ctx.closePath(); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx + 8, by + 39); ctx.lineTo(bx - 10, by + 56); ctx.lineTo(bx + 30, by + 39); ctx.stroke();
    ctx.restore(); if (k >= 1) txt(m.bubble, bx + bw / 2, by + 21, 22, INK, 'center');
  }
}

function court(d) {
  const W2 = d.LYc, dbl = d.dbl;
  // paint, rolled on by hand: the edge is not straight and the coats do not match
  const poly = (x0, y0, x1, y1, grow) => { ctx.beginPath(); ctx.moveTo(px(x0, y0) - grow, py(y0) - grow * 0.6); ctx.lineTo(px(x1, y0) + grow, py(y0) - grow * 0.6); ctx.lineTo(px(x1, y1) + grow * 1.2, py(y1) + grow * 0.7); ctx.lineTo(px(x0, y1) - grow * 1.2, py(y1) + grow * 0.7); ctx.closePath(); };
    still('court', `${W2}|${dbl}`, -OX, 240, 1280, 480, () => {
  poly(-LX, -W2, LX, W2, 26); ctx.fillStyle = 'rgba(30,14,40,.22)'; ctx.fill();
  poly(-LX, -W2, LX, W2, 20); fillStroke('#3d8a62', 0);
  ctx.save(); poly(-LX, -W2, LX, W2, 20); ctx.clip();
  for (let i = 0; i < 14; i++) { const x = -LX - 30 + i * 46; ctx.fillStyle = i % 2 ? 'rgba(110,200,140,.16)' : 'rgba(20,60,40,.1)'; ctx.beginPath(); ctx.moveTo(px(x, -W2 - 30), py(-W2 - 30)); ctx.lineTo(px(x + 40, -W2 - 30), py(-W2 - 30)); ctx.lineTo(px(x + 40, W2 + 30), py(W2 + 30)); ctx.lineTo(px(x, W2 + 30), py(W2 + 30)); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the lines are white tape
  wline(-LX, -W2, LX, -W2, 5, 1); wline(-LX, W2, LX, W2, 6, 2);
  wline(-LX, -W2, -LX, W2, 6, 3); wline(LX, -W2, LX, W2, 6, 4);
  if (dbl) { wline(-LX, -LY, LX, -LY, 4, 5); wline(-LX, LY, LX, LY, 5, 6); }
  wline(-SVC, -LY, -SVC, LY, 5, 7); wline(SVC, -LY, SVC, LY, 5, 8); wline(-SVC, 0, SVC, 0, 4.5, 9);
  for (const sx of [-1, 1]) wline(sx * LX, 0, sx * (LX - 12), 0, 4, 10 + sx);
    });
  // the service box the next serve has to land in
  if ((d.phase === 'ready' || d.phase === 'toss') && d.server && d.pl[d.server]) {
    const side = d.pl[d.server].side, dir = side ? -1 : 1, by = -(d.half || 1), a = 0.2 + 0.12 * Math.sin(t * 6);
    ctx.fillStyle = `rgba(255,240,150,${a})`; ctx.beginPath(); ctx.moveTo(px(0, 0), py(0)); ctx.lineTo(px(dir * SVC, 0), py(0)); ctx.lineTo(px(dir * SVC, by * LY), py(by * LY)); ctx.lineTo(px(0, by * LY), py(by * LY)); ctx.closePath(); ctx.fill();
  }
}

function net(d, m) {
  const y0 = -d.LYc - 16, y1 = d.LYc + 16, sh = t - m.netAt < 0.5 ? Math.sin((t - m.netAt) * 50) * 5 * (1 - (t - m.netAt) / 0.5) : 0;
  const bx0 = px(0, y0), by0 = py(y0), bx1 = px(0, y1), by1 = py(y1), h0 = NET * sc(y0) * 0.95 + 4, h1 = NET * sc(y1) * 0.95 + 4;
  ctx.fillStyle = 'rgba(30,14,40,.25)'; ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(bx1, by1); ctx.lineTo(bx1 - 26, by1 + 4); ctx.lineTo(bx0 - 22, by0 + 3); ctx.closePath(); ctx.fill(); // its shadow
  ctx.save(); ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(bx1, by1); ctx.lineTo(bx1 + sh, by1 - h1); ctx.lineTo(bx0 + sh, by0 - h0); ctx.closePath(); ctx.fillStyle = 'rgba(255,250,240,.2)'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,250,240,.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26, x = lerp(bx0, bx1, k), y = lerp(by0, by1, k), h = lerp(h0, h1, k); ctx.moveTo(x, y); ctx.lineTo(x + sh * 1, y - h); } ctx.stroke();
  for (const q of [0.33, 0.66]) { ctx.beginPath(); ctx.moveTo(bx0 + sh * q, by0 - h0 * q); ctx.lineTo(bx1 + sh * q, by1 - h1 * q); ctx.stroke(); }
  ctx.restore();
  // the top is a rope with a strip of gaffer tape folded over it, and somebody's socks
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx0 + sh, by0 - h0); ctx.quadraticCurveTo((bx0 + bx1) / 2 + sh * 1.6, (by0 - h0 + by1 - h1) / 2 + 5, bx1 + sh, by1 - h1); ctx.stroke();
  ctx.strokeStyle = '#fbf3e0'; ctx.lineWidth = 4; ctx.stroke(); ctx.lineCap = 'butt';
  for (const [k, c] of [[0.22, '#e86fa8'], [0.78, '#f0c22a']]) { const x = lerp(bx0, bx1, k) + sh, y = lerp(by0 - h0, by1 - h1, k) + 4; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 5, y + 13); ctx.lineTo(x + 5, y + 15); ctx.lineTo(x + 4, y); ctx.closePath(); fillStroke(c, 2.5); }
  // posts: light stands with sandbags
  for (const [x, y, h] of [[bx0, by0, h0], [bx1, by1, h1]]) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - h - 6); ctx.moveTo(x, y - 4); ctx.lineTo(x - 13, y + 5); ctx.moveTo(x, y - 4); ctx.lineTo(x + 13, y + 5); ctx.stroke(); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(x + 9, y + 5, 11, 6, 0.2, 0, 7); fillStroke('#8a6a3a', 3); }
}

function racket(x, y, s, face, swing, shot, team) {
  // swing runs 0.36 down to 0: back, through, and round
  const k = swing > 0 ? 1 - swing / 0.36 : 1, a = swing > 0 ? lerp(-2.5, 1.5, Math.min(1, k * 1.25)) : -0.9 + Math.sin(t * 3 + x) * 0.06;
  ctx.save(); ctx.translate(x + face * s * 0.36, y - s * 0.5); ctx.scale(face, 1); ctx.rotate(a);
  if (swing > 0.08 && swing < 0.3) { ctx.strokeStyle = SHOTS[shot].col; ctx.globalAlpha = 0.5; ctx.lineWidth = s * 0.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, s * 0.62, -1.9, -0.3); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }
  if (!puppet('racket|' + team, s, -0.35, -1.1, 0.7, 1.25, (z) => racketArt(z, team), { frames: 1 })) racketArt(s, team);
  ctx.restore();
}
function racketArt(s, team) { // the handle at 0, 0, the head straight up
  ctx.strokeStyle = INK; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.42); ctx.stroke();
  ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(0, -s * 0.02); ctx.lineTo(0, -s * 0.2); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.66, s * 0.22, s * 0.28, 0, 0, 7); ctx.fillStyle = 'rgba(255,250,240,.55)'; ctx.fill(); ctx.lineWidth = s * 0.075; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = s * 0.04; ctx.strokeStyle = team; ctx.stroke();
  ctx.strokeStyle = 'rgba(42,22,12,.5)'; ctx.lineWidth = 1.2; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.09, -s * 0.9); ctx.lineTo(i * s * 0.09, -s * 0.42); ctx.moveTo(-s * 0.2, -s * 0.66 + i * s * 0.1); ctx.lineTo(s * 0.2, -s * 0.66 + i * s * 0.1); ctx.stroke(); }
}

function player(d, p, m, look) {
  const s = d.pl[p.id]; if (!s) return;
  const x = px(s.x, s.y), y = py(s.y), k = sc(s.y), size = 58 * k, face = s.side ? -1 : 1, team = TEAM[s.side], key = 'rally' + p.id;
  ctx.beginPath(); ctx.ellipse(x, y + 2, size * 0.52, size * 0.17, 0, 0, 7); ctx.fillStyle = team; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  const serving = d.server === p.id && (d.phase === 'ready' || d.phase === 'toss');
  const won = d.won != null, mood = won ? (d.won === s.side ? 'cheer' : 'sad') : s.swing > 0.05 ? 'effort' : '';
  const lk = serving && d.phase === 'toss' ? [0, -1] : [clamp((look[0] - x) / 200, -1, 1), clamp((look[1] - (y - size * 0.6)) / 160, -1, 1)];
  if (face < 0) racket(x, y, size, face, s.swing, s.shot, team);
  actor(key, x, y, size, p.char, { mood, look: lk, hop: won && d.won === s.side, sx: s.swing > 0.1 ? 1.08 : 1, sy: s.swing > 0.1 ? 0.94 : 1 });
  if (face > 0) racket(x, y, size, face, s.swing, s.shot, team);
  if (serving && d.phase === 'ready' && !s.auto) { const by = y - size * 1.25 - Math.abs(Math.sin(t * 5)) * 8; wobRect(x - 34, by - 12, 68, 22, 61, 1); fillStroke('#ffe08a', 3); txt('SERVE', x, by, 15, INK, 'center'); }
  txtFit(p.name, x, y + 16 * k, 120, 13, '#fff4d6', 'center', 4);
}

function ball(d, m) {
  const b = d.ball; if (!b) return;
  const x = px(b.x, b.y), gy = py(b.y), y = py(b.y, b.z), k = sc(b.y), r = 8 * k, col = SHOTS[b.spin] ? SHOTS[b.spin].col : '#fff';
  if (b.id !== m.lastBall) { m.lastBall = b.id; m.trail.length = 0; }
  if (b.live) { m.trail.push([x, y, t]); if (m.trail.length > 14) m.trail.shift(); } else if (m.trail.length) m.trail.shift();
  ctx.beginPath(); ctx.ellipse(x, gy + 1, r * (1.1 + Math.min(1, b.z / 160)), r * 0.42, 0, 0, 7); ctx.fillStyle = `rgba(20,8,30,${clamp(0.42 - b.z / 500, 0.12, 0.42)})`; ctx.fill();
  // the trail is the color of the shot: green topspin, red flat, blue slice, yellow drop
  ctx.lineCap = 'round';
  for (let i = 1; i < m.trail.length; i++) { const a = m.trail[i - 1], c = m.trail[i], q = i / m.trail.length; ctx.strokeStyle = col; ctx.globalAlpha = q * 0.75; ctx.lineWidth = r * 1.7 * q; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  if (b.toss) { // the toss: hit it when the ring closes
    const q = Math.abs(b.vz) / 300, good = Math.abs(b.vz) < 52; ctx.beginPath(); ctx.arc(x, y, r + 5 + q * 26, 0, 7); ctx.strokeStyle = good ? '#7dff8a' : '#fff4d6'; ctx.lineWidth = good ? 6 : 3.5; ctx.stroke(); if (good) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke('#e6f03a', 3);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x - r * 0.9, y, r * 1.1, -0.7 + t * 9, 0.7 + t * 9); ctx.stroke();
}

function board(d, ps) {
  // the scoreboard: plywood on an easel, numbers on cards
  const x = 12, y = 128, w = 196, rows = [0, 1].map((sd) => ({ sd, who: ps.filter((p) => d.pl[p.id] && d.pl[p.id].side === sd) }));
  quiet(() => { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 30, y + 100); ctx.lineTo(x + 12, y + 164); ctx.moveTo(x + w - 30, y + 100); ctx.lineTo(x + w - 12, y + 164); ctx.stroke(); ctx.lineCap = 'butt'; wobRect(x, y, w, 106, 70, 2); fillStroke('#2f5d46', 5); wobRect(x + 5, y + 5, w - 10, 96, 71, 1); ctx.strokeStyle = 'rgba(255,250,240,.35)'; ctx.lineWidth = 2; ctx.stroke(); });
  rows.forEach(({ sd, who }, i) => {
    const ry = y + 30 + i * 46, serving = who.some((p) => p.id === d.server);
    quiet(() => { ctx.beginPath(); ctx.arc(x + 20, ry, 9, 0, 7); fillStroke(TEAM[sd], 3); if (serving && !d.lobby) { ctx.beginPath(); ctx.arc(x + 20, ry, 4, 0, 7); fillStroke('#e6f03a', 1.5); } wobRect(x + w - 54, ry - 19, 42, 38, 72 + i, 1); fillStroke(PAPER, 3); });
    if (who.length > 1) { txtFit(who[0].name, x + 36, ry - 9, w - 100, 14, '#fff4d6'); txtFit(who[1].name, x + 36, ry + 9, w - 100, 14, '#fff4d6'); } else if (who[0]) txtFit(who[0].name, x + 36, ry, w - 100, 17, '#fff4d6');
    txt(d.lobby ? '-' : String(d.score[sd]), x + w - 33, ry + 1, 30, INK, 'center');
  });
  const late = !d.lobby && d.clock != null && d.clock <= 15;
  quiet(() => { wobRect(x + 22, y + 104, w - 44, 22, 74, 1); fillStroke(late ? '#ff8f8f' : '#ffe08a', 3); }); txt(d.lobby ? 'WARM UP' : late ? (d.clock > 0 ? `TIME LEFT: ${d.clock}` : 'LAST POINT') : d.dbl ? 'TO 7, WIN BY 2' : 'FIRST TO 5', x + w / 2, y + 116, 14, INK, 'center');
  // which color is which shot, on a clapperboard
  const lx = 790, ly = 128;
  quiet(() => { wobRect(lx, ly, 150, 108, 75, 2); fillStroke('#2a2233', 5); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2a2233' : PAPER; ctx.beginPath(); ctx.moveTo(lx + 3 + i * 24, ly + 3); ctx.lineTo(lx + 27 + i * 24, ly + 3); ctx.lineTo(lx + 19 + i * 24, ly + 17); ctx.lineTo(lx - 5 + i * 24, ly + 17); ctx.closePath(); ctx.fill(); } });
  SHOTS.forEach((sh, i) => { const yy = ly + 34 + i * 19, on = d.shot && d.shot.i === i && d.now - d.shot.at < 900; quiet(() => { ctx.beginPath(); ctx.arc(lx + 18, yy, on ? 8 : 6, 0, 7); fillStroke(sh.col, 2.5); }); txt(sh.name, lx + 34, yy + 1, on ? 16 : 14, on ? '#fff' : '#cdb8ee'); });
}

export function drawRally(d, ps) {
  if (!d.pl || !d.LYc) return;
  const m = memOf(d), b = d.ball;
  if (b && (b.live || b.toss)) m.look = [px(b.x, b.y), py(b.y, b.z)];
  const look = m.look;
  events(d, {
    hit(e) { const x = px(e.x, e.y), y = py(e.y, e.z), sh = SHOTS[e.shot]; pow(x, y, e.smash ? 64 : e.perfect ? 58 : 30, e.smash || e.perfect ? '#ffe08a' : '#fffbe6'); spark('line', x, y, e.smash ? 10 : 5, { color: sh.col, speed: 300, life: 0.25, g: 0, size: 9 }); pop(e.smash ? 'SMASH!' : e.perfect ? 'PERFECT!' : sh.name, x, y - 34, { color: sh.col, size: e.smash || e.perfect ? 26 : 15, life: 0.7 }); if (e.smash || e.perfect) shake(0.3); },
    bounce(e) { const x = px(e.x, e.y), y = py(e.y); spark('dust', x, y, 5, { speed: 90, size: 5, life: 0.5 }); ring(x, y, 22, e.good ? '#fbf3e0' : '#ff6a5a', 0.42); m.marks.push({ x, y, good: e.good, at: t }); if (m.marks.length > 6) m.marks.shift(); },
    net(e) { m.netAt = t; spark('dust', px(0, e.y), py(e.y, e.z || 14), 6, { speed: 120, size: 4, life: 0.4 }); shake(0.15); },
    cord(e) { m.netAt = t - 0.3; pop('NET CORD', px(0, e.y), py(e.y, 60), { size: 14, color: '#fff4d6', life: 0.7 }); },
    call(e) {
      m.callAt = t; m.callSide = e.side; m.callWhy = e.why; m.bubble = { out: 'OUT!', long: 'LONG!', wide: 'WIDE!', net: 'NET!', fault: 'FAULT!', ace: 'ACE!', winner: d.lobby ? 'NICE!' : `${d.score[0]} - ${d.score[1]}` }[e.why] || ''; m.bubbleAt = t;
      if (e.why === 'ace') slam('ACE!', { color: '#ffe08a', y: 360 }); else if (e.why === 'winner') slam('WINNER!', { color: '#7dff8a', size: 70, y: 360, life: 1 });
      for (const p of ps) { const s = d.pl[p.id]; if (s && e.side >= 0) react('rally' + p.id, s.side === e.side ? 'cheer' : 'sad', 2.2); }
      if (e.side >= 0 && (e.why === 'ace' || e.why === 'winner')) spark('confetti', 475, 300, 26, { speed: 420, dir: -1.57, spread: 2.6, life: 0.9 });
    },
    slam(e) { slam(e.text, { sub: e.sub, color: '#ffb02e', y: 330, life: 1.8, size: 76 }); },
    match(e) { m.won = t; m.callAt = t + 1.5; m.callWhy = 'match'; m.callSide = -1; slam('GAME, SET, MATCH', { size: 66, color: '#ffe08a', y: 330, life: 3, sub: d.dbl ? TEAM_NAME[e.side] + ' TEAM' : (ps.find((p) => d.pl[p.id].side === e.side) || {}).name }); },
  });
  if (m.won > 0 && t - m.won < 3 && Math.random() < 0.5) spark('confetti', 100 + Math.random() * 750, 110, 2, { speed: 120, dir: 1.57, spread: 1.4, life: 1.6 });
  full(() => backlot());
  quiet(() => {
    stands(d, ps, m, look);
    cone(px(-LX - 60, -d.LYc - 4), py(-d.LYc - 4), 0.8); cone(px(LX + 60, d.LYc + 30), py(d.LYc + 30), 1.1); cone(px(-LX - 70, d.LYc + 34), py(d.LYc + 34), 1.1);
    crate(px(LX + 96, -d.LYc - 6) - 26, py(-d.LYc - 6) - 38, 52, 38, '#c98a4a', 3);
    court(d);
    for (const k of m.marks) { const a = 1 - (t - k.at) / 2.5; if (a <= 0) continue; ctx.globalAlpha = a; if (k.good) { ctx.beginPath(); ctx.ellipse(k.x, k.y, 8, 3.5, 0, 0, 7); ctx.fillStyle = 'rgba(255,250,240,.8)'; ctx.fill(); } else { ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(k.x - 10, k.y - 5); ctx.lineTo(k.x + 10, k.y + 5); ctx.moveTo(k.x + 10, k.y - 5); ctx.lineTo(k.x - 10, k.y + 5); ctx.stroke(); ctx.lineCap = 'butt'; } ctx.globalAlpha = 1; }
    chair(d, m, look);
    // the camera stands to the right of the net, so the left half is behind it
    const byY = (side) => ps.filter((p) => d.pl[p.id] && d.pl[p.id].side === side).sort((a, c) => d.pl[a.id].y - d.pl[c.id].y);
    const behind = b && b.x < 0 && b.z < NET;
    for (const p of byY(0)) player(d, p, m, look);
    if (behind) ball(d, m);
    net(d, m);
    for (const p of byY(1)) player(d, p, m, look);
    if (!behind) ball(d, m);
  });
  full(() => { // in front of everything: the camera that is filming this
    const x = 1160, y = 720; ctx.fillStyle = '#1d1330'; ctx.strokeStyle = '#1d1330'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - 120); ctx.lineTo(x - 60, y + 10); ctx.moveTo(x, y - 120); ctx.lineTo(x + 70, y + 10); ctx.moveTo(x, y - 120); ctx.lineTo(x + 6, y + 10); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.save(); ctx.translate(x, y - 130); ctx.rotate(-0.12 + Math.sin(t * 0.7) * 0.02); ctx.fillRect(-70, -44, 130, 62); ctx.fillRect(-118, -30, 52, 34); ctx.beginPath(); ctx.arc(-20, -62, 30, 0, 7); ctx.arc(34, -58, 24, 0, 7); ctx.fill(); ctx.fillRect(56, -20, 40, 12);
    if (Math.floor(t * 1.5) % 2) { ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(44, -30, 6, 0, 7); ctx.fill(); } ctx.restore();
  });
  marquee('RALLY', '#7dff8a');
  board(d, ps);
  if (!d.lobby && (d.rally || 0) >= 4 && d.phase === 'live') { const n = d.rally; if (n !== m.rallyShown) { m.rallyShown = n; m.rallyAt = t; } const k = 1 + 0.3 * Math.exp(-(t - m.rallyAt) * 9); wobText('RALLY ' + n, 475, 140, Math.min(34, 20 + n) * k, n >= 10 ? '#ff8a5a' : '#ffe08a', 6, 2); }
  drawFx(); drawSlam();
}
export const RALLYDRAW = { rally: drawRally };
