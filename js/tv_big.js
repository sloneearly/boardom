// How the big real-time minigames look on the TV. The rules are in biggames.js.
// Each draw function gets d (the game's live data) and ps (the players in it), in stage coordinates (950 wide).
import { BUMP, PAINT, TRACK, FLOOD, shelves } from './biggames.js?v=12251415';
import { puppet, still, ctx, t, S, INK, PAPER, wobRect, fillStroke, panel, txt, txtFit, wobText, charById, drawBlob, quiet, hash, keeping, useCtx } from './draw.js?v=12251415';
import { drawDuck } from './fun_draw.js?v=12251415';
import { actor, react, spark, pop, pow, ring, diff, rose, chg, bonk, steam, lift, shake, glow } from './show.js?v=12251415';

const colorOf = (p) => charById(p.char).color;

// ---------------------------------------------------------------- BUMPER BLOBS: a plate floating in a pot of soup
const SOUP = {
  bubble(s) { ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.strokeStyle = 'rgba(255,244,214,.6)'; ctx.lineWidth = 3; ctx.stroke(); },
  carrot() { ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, 7); fillStroke('#f8b04a', 2.5); ctx.beginPath(); ctx.ellipse(0, 0, 5, 3.5, 0, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 2; ctx.stroke(); },
  herb() { ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, 7); fillStroke('#7cc068', 2.5); },
  noodle() { ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-6, -9, 4, 9, 14, -2); ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt'; },
};
function piece(kind, x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (!puppet('soup ' + kind, s, -1.5, -1.5, 3, 3, SOUP[kind], { frames: 1 })) SOUP[kind](s); ctx.restore(); }
function drawBumper(d, ps) {
  const { CX, CY, KY, RAD } = BUMP, R = d.R || BUMP.R0, sy = (y) => CY + (y - CY) * KY;
  quiet(() => {
    lift(30, 136, 660, 450);
    still('soup pot', '', 20, 126, 680, 470, () => {
    wobRect(30, 136, 660, 450, 600, 2); fillStroke('#3a2166', 5);
    ctx.save(); ctx.beginPath(); ctx.rect(33, 139, 654, 444); ctx.clip();
    ctx.beginPath(); ctx.ellipse(CX, CY + 14, 318, 318 * KY, 0, 0, 7); fillStroke('#8e4a24', 6);
    ctx.beginPath(); ctx.ellipse(CX, CY + 4, 296, 296 * KY, 0, 0, 7); fillStroke('#f0902a', 5); ctx.restore();
    });
    ctx.save(); ctx.beginPath(); ctx.rect(33, 139, 654, 444); ctx.clip();
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.2, rr = 240 + hash(i, 4) * 40, s = 5 + ((t * 0.7 + i * 0.37) % 1) * 9; piece('bubble', CX + Math.cos(a) * rr, CY + 4 + Math.sin(a) * rr * KY, s, 0); }
    for (let i = 0; i < 8; i++) { // what is in the soup: carrot coins, herbs and a noodle or two, going round slowly
      const a = i * 0.83 + t * 0.1, rr = 262 + hash(i, 7) * 26, x = CX + Math.cos(a) * rr, y = CY + 6 + Math.sin(a) * rr * KY + Math.sin(t * 2 + i) * 2;
      if (i % 3 === 0) piece('carrot', x, y, 14, 0);
      else if (i % 3 === 1) piece('herb', x, y, 14, a);
      else piece('noodle', x, y, 14, 0);
    }
    ctx.beginPath(); ctx.ellipse(CX, CY + 24, R * 1.04, R * 1.04 * KY, 0, 0, 7); ctx.fillStyle = 'rgba(90,40,10,.28)'; ctx.fill(); // the plate's shadow in the soup
    // the plate: a side and a top
    ctx.beginPath(); ctx.ellipse(CX, CY + 15, R, R * KY, 0, 0, 7); fillStroke('#b8a37a', 5);
    ctx.beginPath(); ctx.ellipse(CX, CY, R, R * KY, 0, 0, 7); fillStroke('#fff4d6', 5);
    ctx.beginPath(); ctx.ellipse(CX, CY, R * 0.62, R * 0.62 * KY, 0, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.14)'; ctx.lineWidth = 5; ctx.stroke();
    if (!d.lobby && R < BUMP.R0 - 2 && Math.floor(t * 4) % 2) { ctx.beginPath(); ctx.ellipse(CX, CY, R - 5, (R - 5) * KY, 0, 0, 7); ctx.strokeStyle = 'rgba(217,70,59,.7)'; ctx.lineWidth = 5; ctx.stroke(); }
    const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
    bonk('bumper', list.filter((q) => !q[1].out).map(([p, s]) => [p.id, s.x, s.y]), RAD * 2 + 8, (mx, my, a, b) => { const y = sy(my) - 10; pow(mx, y, 66, '#fff4d6'); spark('star', mx, y, 5, { speed: 260 }); shake(0.1); react('bumper:' + a[0], 'shock', 0.35, false); react('bumper:' + b[0], 'shock', 0.35, false); });
    for (const [p, s] of list) {
      if (rose('bmo' + p.id, s.out > 0)) { const ex = s.x, ey = sy(s.y) + RAD * 0.5 + 24; spark('drop', ex, ey, 26, { color: '#f0902a', speed: 440, dir: -1.57, spread: 2.2, size: 11 }); ring(ex, ey, 80, '#fff4d6', KY); pop('SPLASH!', ex, ey - 56, { color: '#fff4d6', size: 26 }); shake(0.3); }
      const k = s.out ? Math.min(1, s.out / 0.6) : 0; if (k >= 1) continue;
      const x = s.x, y = sy(s.y) + RAD * 0.5 + k * 46;
      if (s.dash > 0) { // dash streaks: three speed lines in the blob's own color with a dark edge, so they show on the pale plate
        ctx.lineCap = 'round'; const px = -s.fy, py = s.fx;
        for (const [w, c] of [[11, INK], [6, colorOf(p)]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const o of [-13, 0, 13]) { const len = o ? 44 : 62; ctx.moveTo(x - s.fx * 22 + px * o, y - 20 - (s.fy * 22 - py * o) * KY); ctx.lineTo(x - s.fx * len + px * o, y - 20 - (s.fy * len - py * o) * KY); } ctx.stroke(); }
        ctx.lineCap = 'butt';
      }
      ctx.globalAlpha = 1 - k; actor('bumper:' + p.id, x, y, 50 * (1 - k * 0.5), p.char, { mood: s.out ? 'ko' : s.dash > 0 ? 'angry' : Math.hypot(s.x - CX, s.y - CY) > R - 30 ? 'scared' : '', rot: s.out ? k * 1.2 : 0 }); ctx.globalAlpha = 1;
      if (!s.out && s.cd <= 0) { ctx.beginPath(); ctx.arc(x + 22, y - 44, 5, 0, 7); fillStroke('#ffe08a', 2); } // dash is ready
    }
    ctx.restore();
  });
  steam(60, 190, 130, 3, 0.4); steam(520, 210, 140, 3, 0.4);
  const rows = ps.map((p) => ({ p, v: (d.pts && d.pts[p.id]) || 0, s: d.pl && d.pl[p.id] })).sort((a, b) => b.v - a.v), step = Math.min(46, 340 / rows.length);
  panel(704, 136, 216, rows.length * step + 62, PAPER, 5);
  txt(d.lobby ? 'WARM UP' : `ROUND ${d.round || 1} / ${d.rounds || 3}`, 812, 160, 18, '#d9463b', 'center');
  rows.forEach((r, i) => {
    const y = 198 + i * step, out = r.s && r.s.out;
    ctx.globalAlpha = out ? 0.4 : 1; drawBlob(728, y + 12, Math.min(28, step * 0.6), r.p.char, { mood: out ? 'sad' : '' }); ctx.globalAlpha = 1;
    txtFit(r.p.name, 750, y, 118, 16, out ? '#9a7a60' : INK);
    if (!d.lobby) { if (diff('bmpt' + r.p.id, r.v) > 0) spark('star', 896, y, 6, { speed: 200 }); txt(String(r.v), 906, y, 22, '#d9463b', 'right'); }
  });
  if (d.msg) wobText(d.msg, CX, 148, 38, '#d9463b', 9, 3, 620); // above the plate, under the timer: not across the blobs, not on the title
}

// ---------------------------------------------------------------- PAINT THE SET: the floor is a grid of tiles
// Eight small marks, one per player: bar, ring, cross, plus, upright bar, slash, box, vee. Adds to the current path.
function mark(k, x, y) {
  const s = 5;
  if (k === 0) { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); }
  else if (k === 1) { ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, Math.PI * 2); }
  else if (k === 2) { ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); }
  else if (k === 3) { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
  else if (k === 4) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
  else if (k === 5) { ctx.moveTo(x - s, y + s); ctx.lineTo(x + s, y - s); }
  else if (k === 6) { ctx.rect(x - s + 1, y - s + 1, s * 2 - 2, s * 2 - 2); }
  else { ctx.moveTo(x - s, y - s + 1); ctx.lineTo(x, y + s - 1); ctx.lineTo(x + s, y - s + 1); }
}
// A whole row of one player's tiles with their marks, to stamp as many of as are needed (TV boxes). Not a pattern fill:
// on the Streamer those took the game to 8 frames a second.
const rowOf = new Map();
function tileRow(color, k, cell, cols, z) {
  const key = `${color}|${k}|${cell}|${z}`; if (rowOf.has(key)) return rowOf.get(key);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = (cols + 1) * cell * z; c.height = (cell + 1) * z;
  const old = useCtx(g); g.scale(z, z); g.fillStyle = color; g.fillRect(0, 0, (cols + 1) * cell, cell + 1);
  g.strokeStyle = 'rgba(42,22,12,.3)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < cols; i++) mark(k, (i + 0.5) * cell, cell / 2); g.stroke(); useCtx(old);
  rowOf.set(key, c); return c;
}
const seenSplat = new Set();
function drawPaint(d, ps) {
  const { COLS, ROWS, CELL, X0, Y0 } = PAINT, W = COLS * CELL, H = ROWS * CELL, cols = ps.map(colorOf), g = d.grid || [];
  quiet(() => {
    lift(X0 - 5, Y0 - 5, W + 10, H + 10);
    wobRect(X0 - 5, Y0 - 5, W + 10, H + 10, 610, 2); fillStroke('#efe2c2', 5);
    // every player's tiles also carry their own small mark, so color is never the only clue
    const z = Math.max(1, Math.round(ctx.getTransform().a)), rows = keeping() ? cols.map((c, k) => tileRow(c, k, CELL, COLS, z)) : null;
    ctx.save(); ctx.translate(X0, Y0);
    for (let i = 0, n = 1; i < g.length; i += n) { n = 1; if (g[i] < 0) continue; while ((i + n) % COLS && g[i + n] === g[i]) n++; const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL, w = CELL * n + 0.5, h = CELL + 0.5; if (rows) ctx.drawImage(rows[g[i]], 0, 0, w * z, h * z, x, y, w, h); else { ctx.fillStyle = cols[g[i]]; ctx.fillRect(x, y, w, h); } } // a run of one color is one box
    if (!rows) { ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 2; ps.forEach((p, k) => { ctx.beginPath(); for (let i = 0; i < g.length; i++) if (g[i] === k) mark(k, (i % COLS + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL); ctx.stroke(); }); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(42,22,12,.1)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 1; x < COLS; x++) { ctx.moveTo(X0 + x * CELL, Y0); ctx.lineTo(X0 + x * CELL, Y0 + H); } for (let y = 1; y < ROWS; y++) { ctx.moveTo(X0, Y0 + y * CELL); ctx.lineTo(X0 + W, Y0 + y * CELL); }
    ctx.stroke();
    for (const s of d.splats || []) if (!seenSplat.has(s.at + ':' + s.i)) { seenSplat.add(s.at + ':' + s.i); if (seenSplat.size > 200) seenSplat.clear(); if ((d.now || 0) - s.at < 300) { spark('drop', X0 + s.x, Y0 + s.y, 22, { color: cols[s.i], speed: 400, size: 10 }); shake(0.14); } }
    for (const s of d.splats || []) { const k = ((d.now || 0) - s.at) / 420; if (k < 0 || k > 1) continue; ctx.beginPath(); ctx.arc(X0 + s.x, Y0 + s.y, s.r * (0.4 + 0.6 * k), 0, 7); ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 8; ctx.stroke(); }
    for (const c of d.cans || []) { // a paint can, bobbing
      const x = X0 + c.x, y = Y0 + c.y + Math.sin(t * 5 + c.x) * 3;
      wobRect(x - 13, y - 14, 26, 28, 620, 1); fillStroke('#c9c9d6', 3.5); ctx.fillStyle = '#e8327a'; ctx.fillRect(x - 11, y - 4, 22, 9);
      ctx.beginPath(); ctx.arc(x, y - 14, 11, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    }
    const list = ps.map((p, i) => [p, d.pl && d.pl[p.id], i]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
    for (const [p, s] of list) {
      const x = X0 + s.x, y = Y0 + s.y;
      ctx.beginPath(); ctx.ellipse(x, y + 10, 22, 11, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      if (rose('pst' + p.id, s.stun > 0)) { pow(x, y - 8, 70, '#fff4d6'); spark('star', x, y - 20, 6, { speed: 240 }); shake(0.12); }
      if (rose('pbo' + p.id, s.boost > 0)) { ring(x, y, 70, '#e8327a'); pop('BIG BRUSH!', x, y - 50, { color: '#e8327a', size: 18 }); spark('drop', x, y, 12, { color: '#e8327a', speed: 300 }); }
      const m = actor('paint:' + p.id, x, y + 13, s.boost > 0 ? 42 : 36, p.char, { mood: s.stun > 0 ? 'dizzy' : s.boost > 0 ? 'cheer' : '' });
      if (Math.hypot(m.vx, m.vy) > 70 && Math.random() < 0.3) spark('drop', x - m.vx * 0.05, y + 12 - m.vy * 0.05, 1, { color: colorOf(p), speed: 80, size: 7, life: 0.45, g: 260 }); // paint coming off the feet
      if (s.cd <= 0) { ctx.beginPath(); ctx.arc(x + 17, y - 26, 5, 0, 7); fillStroke('#ffe08a', 2); }
    }
  });
  // who owns how much, as one bar along the bottom
  const total = Math.max(1, g.length), cnt = d.count || []; let x = X0;
  quiet(() => { wobRect(X0 - 3, 591, W + 6, 20, 630, 1); fillStroke('#efe2c2', 4); });
  ps.forEach((p, i) => {
    const w = W * (cnt[i] || 0) / total; if (w < 1) return;
    ctx.fillStyle = cols[i]; ctx.fillRect(x, 593, w, 16);
    if (w > 26) quiet(() => drawBlob(x + Math.min(16, w / 2), 608, 22, p.char, {}));
    if (w > 70) quiet(() => txt(Math.round((cnt[i] || 0) / total * 100) + '%', x + w / 2 + 12, 601.5, 16, '#fff', 'center', 4));
    x += w;
  });
}

// ---------------------------------------------------------------- BLOB DERBY: a top-down race track
function drawDerby(d, ps) {
  const { N, pts, HW } = TRACK, at = (i) => pts[((i % N) + N) % N];
  const road = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  quiet(() => {
    still('derby track', '', 14, 116, 930, 500, () => {
    lift(34, 136, 882, 450);
    wobRect(34, 136, 882, 450, 640, 2); fillStroke('#5bb04a', 5);
    ctx.save(); ctx.beginPath(); ctx.rect(37, 139, 876, 444); ctx.clip();
    ctx.fillStyle = 'rgba(42,22,12,.07)'; for (let i = 0; i < 12; i += 2) ctx.fillRect(34 + i * 74, 136, 74, 450);
    ctx.lineJoin = 'round';
    road(); ctx.strokeStyle = INK; ctx.lineWidth = HW * 2 + 12; ctx.stroke();
    road(); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = HW * 2 + 2; ctx.setLineDash([16, 16]); ctx.stroke(); ctx.setLineDash([]);
    road(); ctx.strokeStyle = '#6a6480'; ctx.lineWidth = HW * 2 - 8; ctx.stroke();
    road(); ctx.strokeStyle = 'rgba(255,244,214,.5)'; ctx.lineWidth = 3; ctx.setLineDash([14, 18]); ctx.stroke(); ctx.setLineDash([]);
    { // start line
      const [x, y] = at(0), [x2, y2] = at(1), h = Math.atan2(y2 - y, x2 - x);
      ctx.save(); ctx.translate(x, y); ctx.rotate(h);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? INK : '#fff4d6'; ctx.fillRect(-12 + j * 8, -HW + i * HW * 2 / 10, 8, HW * 2 / 10); }
      ctx.restore();
      // the lap line has a sign, so nobody has to guess where a lap ends (playtest 3)
      wobRect(x - 52, y + HW + 12, 104, 26, 655, 1); fillStroke('#d9463b', 3); txt('LAP LINE', x, y + HW + 25, 14, '#fff4d6', 'center');
    }
    for (const k of TRACK.slicks) { const [x, y] = at(k); ctx.beginPath(); ctx.ellipse(x, y, 19, 12, 0.3, 0, 7); fillStroke('#2a2033', 3); ctx.beginPath(); ctx.ellipse(x - 5, y - 3, 6, 3, 0.3, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(); }
    ctx.restore(); });
    ctx.save(); ctx.beginPath(); ctx.rect(37, 139, 876, 444); ctx.clip(); ctx.lineJoin = 'round';
    for (const k of TRACK.pads) { const [x, y] = at(k), [x2, y2] = at(k + 1); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y2 - y, x2 - x)); for (const dx of [-10, 2]) { ctx.beginPath(); ctx.moveTo(dx, -13); ctx.lineTo(dx + 12, 0); ctx.lineTo(dx, 13); ctx.strokeStyle = Math.floor(t * 6) % 2 ? '#ffe08a' : '#ff8a3a'; ctx.lineWidth = 6; ctx.stroke(); } ctx.restore(); }
    const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
    bonk('derby', list.filter((q) => !q[1].fin).map(([p, s]) => [p.id, s.x, s.y]), 30, (mx, my) => { pow(mx, my, 46, '#fff4d6'); spark('star', mx, my, 4, { speed: 220 }); });
    for (const [p, s] of list) {
      if (!s.fin && Math.abs(s.v || 0) > 60 && Math.random() < 0.22) spark('smoke', s.x - Math.cos(s.h) * 18, s.y - Math.sin(s.h) * 18, 1, { size: 6, life: 0.5, color: 'rgba(250,244,230,' });
      if (s.off && Math.abs(s.v || 0) > 40 && Math.random() < 0.4) spark('dust', s.x, s.y + 6, 1, { size: 7, life: 0.5, color: 'rgba(120,96,50,' });
      if (rose('dsp' + p.id, s.spin > 0)) { pow(s.x, s.y - 6, 60, '#2a2033'); spark('star', s.x, s.y - 16, 6, { speed: 240 }); react('derby:' + p.id, 'dizzy', 0.2); }
      if (rose('dbo' + p.id, s.boost > 0)) { ring(s.x, s.y, 46, '#ff8a3a'); spark('line', s.x, s.y, 8, { color: '#ffe08a', speed: 300, g: 0, life: 0.3, dir: s.h + Math.PI, spread: 0.8 }); }
      if (rose('dfi' + p.id, !!s.fin)) { spark('confetti', s.x, s.y - 10, 26, { speed: 360 }); pop('FINISHED!', s.x, Math.max(190, s.y - 40), { color: '#ffe08a', size: 20, life: 1.4, vy: -14 }); }
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.h);
      if (s.boost > 0) { ctx.beginPath(); ctx.moveTo(-15, -7); ctx.lineTo(-30 - Math.random() * 12, 0); ctx.lineTo(-15, 7); ctx.closePath(); fillStroke('#ff8a3a', 2.5); }
      wobRect(-16, -11, 32, 22, 650, 1); fillStroke(colorOf(p), 3.5);
      ctx.fillStyle = INK; for (const [wx, wy] of [[-11, -14], [7, -14], [-11, 9], [7, 9]]) ctx.fillRect(wx, wy, 8, 5);
      ctx.restore();
      actor('derby:' + p.id, s.x, s.y + 6, 27, p.char, { mood: s.spin > 0 ? 'dizzy' : s.fin ? 'cheer' : s.boost > 0 ? 'happy' : '', still: true, lean: 0, hop: !!s.fin });
    }
    // LAP 2, LAP 3, FINAL LAP over a car as it crosses the line
    for (const q of d.pops || []) {
      const age = ((d.now || 0) - q.at) / 1000, s = d.pl && d.pl[q.pid]; if (age > 1.6 || !s) continue;
      const k = Math.min(1, age * 6), y = s.y - 34 - age * 26;
      ctx.globalAlpha = Math.max(0, Math.min(1, (1.6 - age) * 3)); ctx.save(); ctx.translate(s.x, y); ctx.scale(k, k);
      wobRect(-50, -14, 100, 28, 657, 1); fillStroke(q.text === 'FINAL LAP' ? '#d9463b' : '#ffe08a', 3); txt(q.text, 0, 1, 15, q.text === 'FINAL LAP' ? '#fff4d6' : INK, 'center');
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (S && S.mg && S.mg.fun && S.mg.fun.skin) { // a rare night: a rubber duck has entered the race. It is not in the results
      const u = (t * 5.2) % N, i = Math.floor(u), f = u - i, [x1, y1] = at(i), [x2, y2] = at(i + 1);
      drawDuck(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 30, Math.atan2(y2 - y1, x2 - x1));
    }
    ctx.restore();
  });
  // the running order sits on the infield
  const order = (d.order || []).map((id) => ps.find((p) => p.id === id)).filter(Boolean), rowsN = Math.ceil(order.length / 2), rh = Math.min(28, 110 / Math.max(1, rowsN));
  panel(255, 292, 440, rowsN * rh + 22, PAPER, 660);
  order.forEach((p, i) => {
    const s = d.pl[p.id], col = i < rowsN ? 0 : 1, x = 272 + col * 216, y = 314 + (i - col * rowsN) * rh;
    txt(String(i + 1), x, y, 17, '#d9463b');
    txtFit(p.name, x + 22, y, 104, 15, INK);
    txt(s.fin ? 'DONE' : d.lobby ? '' : `LAP ${Math.min(TRACK.LAPS, Math.max(1, Math.floor(s.prog / N) + 1))}/${TRACK.LAPS}`, x + 196, y, 14, s.fin ? '#2faa4a' : '#8e4a24', 'right');
  });
  if (d.msg) wobText(d.msg, 475, 236, 54, '#d9463b', 9, 3, 600);
}

// ---------------------------------------------------------------- SOUP'S UP: climb the shelves, the soup rises
function drawFlood(d, ps) {
  const X0 = 40, Y0 = 136, HH = 448, BASE = Y0 + HH, { W, ROW } = FLOOD, cam = d.cam || 0, ys = (h) => BASE - (h - cam);
  let lead = 0, dry = 0;
  lift(X0, Y0, W, HH);
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, W, HH); ctx.clip();
    ctx.fillStyle = '#d6ece4'; ctx.fillRect(X0, Y0, W, HH);
    ctx.strokeStyle = 'rgba(42,22,12,.08)'; ctx.lineWidth = 2; ctx.beginPath();
    const r0 = Math.floor(cam / ROW);
    for (let r = r0; r < r0 + 8; r++) { const y = ys(r * ROW) + 20; ctx.moveTo(X0, y); ctx.lineTo(X0 + W, y); }
    for (let x = 0; x <= W; x += 87) { ctx.moveTo(X0 + x, Y0); ctx.lineTo(X0 + x, BASE); }
    ctx.stroke();
    for (let r = Math.max(0, r0); r < r0 + 8; r++) for (const [a, b] of shelves(r, d.lobby)) {
      const y = ys(r * ROW);
      if (r > 0) { ctx.fillStyle = INK; ctx.fillRect(X0 + a + 12, y + 10, 5, 12); ctx.fillRect(X0 + b - 17, y + 10, 5, 12); }
      wobRect(X0 + a, y, b - a, r === 0 ? 60 : 13, r * 7 + a, 1); fillStroke(r === 0 ? '#8e4a24' : '#c8803a', 3.5);
    }
    for (const p of ps) {
      const s = d.pl && d.pl[p.id]; if (!s) continue;
      if (rose('flo' + p.id, !!s.out)) { const ex = X0 + s.x, ey = ys(d.soup == null ? 0 : d.soup); spark('drop', ex, ey, 26, { color: '#f0902a', speed: 440, dir: -1.57, spread: 1.8, size: 11 }); pop('GLUG', ex, ey - 40, { color: '#fff4d6', size: 24 }); shake(0.25); }
      if (s.out) continue;
      dry++; lead = Math.max(lead, s.h);
      const x = X0 + s.x, y = ys(s.h) + 1, sq = s.stun > 0 ? 0.7 : 1;
      const wet = d.soup != null && s.h - d.soup < 70;
      if (rose('flg' + p.id, !!s.ground)) spark('dust', x, y, 5, { w: 30, size: 6 });
      if (rose('fls' + p.id, s.stun > 0)) { pow(x, y - 20, 64, '#fff4d6'); spark('star', x, y - 30, 5, { speed: 220 }); }
      actor('flood:' + p.id, x, y, 40, p.char, { mood: s.stun > 0 ? 'ko' : wet ? 'scared' : s.ground ? '' : 'effort', sx: 1 / sq, sy: sq, vz: s.ground ? 0 : s.vh, lean: 0.6 });
      if (y < Y0 + 8) { ctx.beginPath(); ctx.moveTo(x, Y0 + 6); ctx.lineTo(x - 12, Y0 + 24); ctx.lineTo(x + 12, Y0 + 24); ctx.closePath(); fillStroke(colorOf(p), 3); } // above the screen: an arrow shows where
    }
    // the soup
    const sy = ys(d.soup == null ? -110 : d.soup);
    ctx.beginPath(); ctx.moveTo(X0, BASE + 4);
    for (let x = 0; x <= W; x += 29) ctx.lineTo(X0 + x, sy + Math.sin(x * 0.03 + t * 3) * 4);
    ctx.lineTo(X0 + W, BASE + 4); ctx.closePath(); ctx.fillStyle = 'rgba(240,144,42,.93)'; ctx.fill();
    { const hg = ctx.createLinearGradient(0, sy - 90, 0, sy); hg.addColorStop(0, 'rgba(240,144,42,0)'); hg.addColorStop(1, 'rgba(240,144,42,.3)'); ctx.fillStyle = hg; ctx.fillRect(X0, sy - 90, W, 90); steam(X0 + 20, sy - 4, W - 40, 6, 0.55); } // the heat coming off it
    ctx.beginPath(); for (let x = 0; x <= W; x += 29) { const y = sy + Math.sin(x * 0.03 + t * 3) * 4; x ? ctx.lineTo(X0 + x, y) : ctx.moveTo(X0 + x, y); } ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 10; i++) { const k = (t * 0.6 + i * 0.31) % 1; ctx.beginPath(); ctx.arc(X0 + hash(i, 9) * W, sy + 26 + hash(i, 5) * 60 - k * 18, 4 + k * 6, 0, 7); ctx.strokeStyle = 'rgba(255,244,214,.7)'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(X0, Y0, W, HH);
  });
  for (const [k, name, v] of [[0, 'STILL DRY', dry], [1, 'SHELVES UP', Math.round(lead / ROW)]]) { const x = X0 + (k ? W + 76 : -76); quiet(() => { wobRect(x - 62, Y0 + 230, 124, 88, 670 + k, 2); fillStroke(PAPER, 5); }); txt(name, x, Y0 + 250, 16, '#8e4a24', 'center'); txt(d.lobby ? '-' : String(v), x, Y0 + 288, 42, INK, 'center'); } // in the wings, so the arrows over the top edge stay in view
}

import { BIGDRAW2 } from './tv_big2.js?v=12251415';
import { FPDRAW } from './tv_fp.js?v=12251415';
import { FPDRAW2 } from './tv_fp2.js?v=12251415';
import { FPDRAW3 } from './tv_fp3.js?v=12251415';
import { BIGDRAW3, MGDRAW3 } from './tv_big3.js?v=12251415';
import { BIGDRAW4 } from './tv_big4.js?v=12251415';
import { BIGDRAW5, OWN_STAGE } from './tv_big5.js?v=12251415';
export { OWN_STAGE };
export const SELF_FX = new Set([...OWN_STAGE, ...Object.keys(FPDRAW2), ...Object.keys(FPDRAW3)]); // these draw their own sparks and shouts
export const BIGDRAW = { bumper: drawBumper, paint: drawPaint, derby: drawDerby, flood: drawFlood, ...BIGDRAW2, ...FPDRAW, ...FPDRAW2, ...FPDRAW3, ...BIGDRAW3, ...BIGDRAW4, ...BIGDRAW5 };
// games that are drawn here but are not big ones with a clock (no time bar)
export const MGDRAW = { ...MGDRAW3 };
