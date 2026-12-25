// How the third batch of big minigames looks on the TV. The rules are in biggames3.js.
import { LAVA, lavaAt, PYRO, PYRO_SPIRAL, cartSpot } from './biggames3.js?v=12250954';
import { ctx, t, INK, PAPER, wobRect, fillStroke, panel, txt, txtFit, wobText, charById, drawBlob, drawHosto, quiet, hash, still, puppet } from './draw.js?v=12250954';
import { gnow, SPEED } from './game.js?v=12250954';
import { actor, react, spark, pop, pow, ring, diff, rose, chg, born, steam, lift, shake, glow } from './show.js?v=12250954';

// What a grid cell was a frame ago, so the TV can throw splinters when one goes. was[key] is reset when the game is.
const cells = { key: '', was: [], at: 0 };
function cellWas(key, n) { if (cells.key !== key || t - cells.at > 1.2 || t < cells.at) { cells.key = key; cells.was = new Array(n).fill(null); } cells.at = t; return cells.was; }

const colorOf = (p) => charById(p.char).color;
// the scoreboard down the right of the stage: round, then one row per player
function board(d, ps, mark) {
  const rows = ps.map((p) => ({ p, v: (d.pts && d.pts[p.id]) || 0, s: d.pl && d.pl[p.id] })).sort((a, b) => b.v - a.v), step = Math.min(46, 340 / rows.length);
  panel(704, 136, 216, rows.length * step + 62, PAPER, 5);
  txt(d.lobby ? 'WARM UP' : `ROUND ${d.round || 1} / ${d.rounds || 3}`, 812, 160, 18, '#d9463b', 'center');
  rows.forEach((r, i) => {
    const y = 198 + i * step, out = r.s && r.s.out;
    ctx.globalAlpha = out ? 0.4 : 1; drawBlob(728, y + 12, Math.min(28, step * 0.6), r.p.char, { mood: out ? 'sad' : '' }); ctx.globalAlpha = 1;
    txtFit(r.p.name, 750, y, mark ? 92 : 118, 16, out ? '#9a7a60' : INK);
    if (mark && r.s && !out) quiet(() => mark(r.s, 852, y));
    if (!d.lobby) { if (diff('board' + r.p.id, r.v) > 0) spark('star', 896, y, 6, { speed: 200 }); txt(String(r.v), 906, y, 22, '#d9463b', 'right'); }
  });
}

// ---------------------------------------------------------------- LAVA LAMP FLOOR: three floors seen from above
const FLOOR = ['#fff4d6', '#f0b429', '#c0603c'];
function drawLava(d, ps) {
  const { COLS, ROWS, TW, TH, X0, Y0, LAYERS } = LAVA, W = COLS * TW + TW / 2, H = ROWS * TH, T = d.T || [], N = COLS * ROWS;
  const pl = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]);
  quiet(() => {
    lift(X0 - 8, Y0 - 8, W + 16, H + 16);
    wobRect(X0 - 8, Y0 - 8, W + 16, H + 16, 620, 2); fillStroke('#e8553a', 5);
    for (let i = 0; i < 4; i++) glow(X0 + W * (0.15 + i * 0.23) + Math.sin(t * 0.7 + i * 2) * 40, Y0 + H * (0.3 + 0.4 * (i % 2)) + Math.cos(t * 0.5 + i) * 30, 150, '#ffd23f', 0.28 + 0.1 * Math.sin(t * 2 + i)); // the lava moves under everything
    const lw = cellWas('lava' + (d.round || 0) + (d.lobby ? 'l' : ''), N * LAYERS);
    for (let i = 0; i < 12; i++) { const k = (t * 0.5 + i * 0.29) % 1; ctx.beginPath(); ctx.arc(X0 + hash(i, 7) * W, Y0 + hash(i, 3) * H, 6 + k * 16, 0, 7); ctx.strokeStyle = `rgba(255,224,138,${0.8 - k * 0.8})`; ctx.lineWidth = 4; ctx.stroke(); }
    for (let L = LAYERS - 1; L >= 0; L--) {
      // a tile over somebody on a lower floor goes see-through, so nobody is lost under the floor above
      const under = pl.map((x) => x[1]).filter((s) => !s.out && s.L > L), row = T[L] || [];
      for (let i = 0; i < N; i++) {
        const v = row[i], k0 = L * N + i, v0 = lw[k0]; lw[k0] = v;
        if (v === -1 && v0 != null && v0 !== -1) { const [gx, gy] = lavaAt(i); spark('other', gx, gy, 5, { color: FLOOR[L], speed: 150, size: 9, life: 0.6 }); spark('smoke', gx, gy, 2, { size: 9 }); }
        if (v === -1 || v == null) continue;
        const [cx, cy] = lavaAt(i), going = v > 0, jx = going ? (hash(i, Math.floor(t * 30)) - 0.5) * 4 : 0;
        ctx.globalAlpha = under.some((s) => Math.abs(s.x - cx) < TW * 0.85 && Math.abs(s.y - cy) < TH * 0.9) ? 0.22 : 1;
        const slab = (k) => { const h = k * TH / TW; ctx.fillStyle = hot ? '#ff8a70' : FLOOR[L]; ctx.fillRect(-k / 2 + 2, -h / 2 + 2, k - 4, h - 4); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-k / 2 + 2, -h / 2 + 2, k - 4, h - 4); };
        const hot = going && Math.floor(t * 12) % 2; ctx.translate(cx + jx, cy); if (!puppet(`lava|${L}|${hot}`, TW, -0.52, -0.52 * TH / TW, 1.04, 1.04 * TH / TW, slab, { frames: 1 })) slab(TW); ctx.translate(-cx - jx, -cy);
      }
      ctx.globalAlpha = 1;
      for (const [p, s] of pl.filter((x) => !x[1].out && x[1].L === L).sort((a, b) => a[1].y - b[1].y)) {
        const k = s.fall > 0 ? 1 - s.fall / 0.28 : 0, lift = s.hop > 0 ? Math.sin((1 - s.hop / 0.42) * Math.PI) * 26 : 0, sz = 46 * (1 - L * 0.12) * (1 - k * 0.14);
        if (lift > 0) { ctx.beginPath(); ctx.ellipse(s.x, s.y + 14, sz * 0.4, sz * 0.14, 0, 0, 7); ctx.fillStyle = 'rgba(42,22,12,.25)'; ctx.fill(); }
        if (rose('lvf' + p.id, s.fall > 0)) { spark('dust', s.x, s.y + 12, 6, { size: 8 }); pop(L >= LAYERS - 1 ? 'SSSS!' : 'WHOA', s.x, s.y - 46, { color: '#fff4d6', size: 18, life: 0.8 }); }
        if (rose('lvh' + p.id, s.hop > 0)) spark('dust', s.x, s.y + 14, 4, { size: 6 });
        ctx.globalAlpha = 1 - k * 0.5; actor('lava:' + p.id, s.x, s.y + 16 - lift, sz, p.char, { mood: s.fall > 0 ? 'scared' : lift > 0 ? 'effort' : L >= LAYERS - 1 ? 'worry' : '', sy: lift > 0 ? 1.1 : 1 - k * 0.2 }); ctx.globalAlpha = 1;
      }
    }
    for (const [p, s] of pl) if (rose('lvo' + p.id, !!s.out) && !d.lobby) { pow(s.x, s.y, 96, '#ffd23f'); spark('drop', s.x, s.y, 22, { color: '#f0902a', speed: 420, size: 11 }); spark('smoke', s.x, s.y, 8, { size: 14 }); shake(0.3); }
    for (const b of d.bub || []) if (rose('lvb' + b.pid + ':' + Math.round(b.x) + ':' + Math.round(b.y), b.t < 0.08)) { ring(b.x, b.y, 44, '#a0dcff'); spark('drop', b.x, b.y, 8, { color: '#a0dcff', speed: 220 }); }
    // bubbles the players who are out drop on the floor, and the rings they steer them with
    for (const b of d.bub || []) { const k = 1 - b.t / 0.8; ctx.beginPath(); ctx.arc(b.x, b.y - (1 - k) * 80, 16, 0, 7); ctx.fillStyle = 'rgba(160,220,255,.7)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(b.x, b.y, 6 + k * 14, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.5)'; ctx.stroke(); }
    if (!d.lobby) for (const [p, s] of pl) if (s.out) { ctx.strokeStyle = colorOf(p); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(s.bx, s.by, 15, 0, 7); ctx.moveTo(s.bx - 22, s.by); ctx.lineTo(s.bx + 22, s.by); ctx.moveTo(s.bx, s.by - 22); ctx.lineTo(s.bx, s.by + 22); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.bx, s.by, 18, 0, 7); ctx.stroke(); }
  });
  // three pips beside each name: which floor they are standing on
  board(d, ps, (s, x, y) => { for (let L = 0; L < LAYERS; L++) { ctx.fillStyle = L === s.L ? FLOOR[L] : 'rgba(42,22,12,.12)'; ctx.fillRect(x, y - 10 + L * 7, 16, 5); if (L === s.L) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x, y - 10 + L * 7, 16, 5); } } });
  if (d.msg) wobText(d.msg, X0 + W / 2, 148, 38, '#d9463b', 9, 3, 620);
}

// ---------------------------------------------------------------- PYROTECHNICS: a grid of crates, seen from above
function drawPyro(d, ps) {
  const { COLS, ROWS, CELL, X0, Y0 } = PYRO, W = COLS * CELL, H = ROWS * CELL, g = d.grid || [], cx = (c) => X0 + (c + 0.5) * CELL, cy = (r) => Y0 + (r + 0.5) * CELL;
  quiet(() => {
    lift(X0 - 30, Y0 - 30, W + 60, H + 60);
    wobRect(X0 - 30, Y0 - 30, W + 60, H + 60, 640, 2); fillStroke('#8e6a4a', 5); // the cart track round the outside
    const gw = cellWas('pyro' + (d.round || 0) + (d.lobby ? 'l' : ''), g.length);
    for (let i = 0; i < g.length; i++) {
      const c = i % COLS, r = Math.floor(i / COLS), x = X0 + c * CELL, y = Y0 + r * CELL, g0 = gw[i]; gw[i] = g[i];
      if (g0 === 2 && g[i] === 0) spark('other', x + CELL / 2, y + CELL / 2, 7, { color: '#c9965a', speed: 260, size: 10 }); // a crate goes up
      if (g0 != null && g0 !== 3 && g[i] === 3) { spark('dust', x + CELL / 2, y + CELL / 2, 4, { size: 9 }); if (i % 3 === 0) shake(0.05); } // a wall comes down
    }
    still('pyro grid', g.join(''), X0, Y0, W, H, () => {
      ctx.fillStyle = '#efe2c2'; ctx.fillRect(X0, Y0, W, H);
      for (let i = 0; i < g.length; i++) {
        const x = X0 + (i % COLS) * CELL, y = Y0 + Math.floor(i / COLS) * CELL;
        if (g[i] === 1 || g[i] === 3) { ctx.fillStyle = g[i] === 1 ? '#8e9aa8' : '#3a2166'; ctx.fillRect(x, y, CELL, CELL); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2); }
        else if (g[i] === 2) { ctx.fillStyle = '#c9965a'; ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6); ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + CELL - 3, y + CELL - 3); ctx.moveTo(x + CELL - 3, y + 3); ctx.lineTo(x + 3, y + CELL - 3); ctx.stroke(); }
      }
    }, 1);
    // the next cells to close flash, so nobody is crushed without warning
    if (d.closing && !d.lobby) for (let k = 0; k < 4; k++) { const i = PYRO_SPIRAL[(d.closed || 0) + k]; if (i == null || g[i] === 3) continue; ctx.fillStyle = `rgba(217,70,59,${(0.55 - k * 0.1) * (0.6 + 0.4 * Math.sin(t * 14))})`; ctx.fillRect(X0 + (i % COLS) * CELL, Y0 + Math.floor(i / COLS) * CELL, CELL, CELL); }
    for (const x of d.pw || []) { // pick-ups: one more firework (red), a bigger blast (yellow star), faster (blue arrows)
      const px = cx(x.c), py = cy(x.r) + Math.sin(t * 5 + x.c) * 2;
      ctx.beginPath(); ctx.arc(px, py, 15, 0, 7); fillStroke(x.k === 'b' ? '#e8553a' : x.k === 'r' ? '#ffe08a' : '#4a6fd1', 3);
      ctx.strokeStyle = x.k === 'r' ? INK : '#fff4d6'; ctx.lineWidth = 3; ctx.beginPath();
      if (x.k === 'b') { ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py); ctx.moveTo(px, py - 7); ctx.lineTo(px, py + 7); }
      else if (x.k === 'r') { for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); } }
      else { ctx.moveTo(px - 7, py - 5); ctx.lineTo(px, py); ctx.lineTo(px - 7, py + 5); ctx.moveTo(px, py - 5); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 5); }
      ctx.stroke();
    }
    for (const b of d.bombs || []) { // a rocket standing on its tail, fuse fizzing
      const px = cx(b.c), py = cy(b.r), pulse = 1 + Math.sin(t * (b.t < 0.7 ? 30 : 12)) * 0.08;
      ctx.save(); ctx.translate(px, py); ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(9, -6); ctx.lineTo(9, 12); ctx.lineTo(-9, 12); ctx.lineTo(-9, -6); ctx.closePath(); fillStroke(b.fw ? '#8a5bd1' : '#d9463b', 3);
      ctx.fillStyle = '#fff4d6'; ctx.fillRect(-9, -1, 18, 5);
      ctx.beginPath(); ctx.arc(0, 18, 3 + (Math.floor(t * 20) % 2) * 2, 0, 7); ctx.fillStyle = '#ffe08a'; ctx.fill();
      ctx.restore();
      if (Math.random() < 0.35) spark('line', px, py + 18, 1, { color: '#ffe08a', speed: 120, size: 4, life: 0.25, g: 300 }); // the fuse spits
    }
    for (const f of d.fl || []) if (f.cells.length && born('pfl' + f.pid + ':' + f.cells[0])) { const FW = ['#ff5ab4', '#ffe08a', '#7fd1ff', '#8fd14a', '#ff8a3a']; shake(0.16); f.cells.forEach((i, q) => { const fx = X0 + (i % COLS + 0.5) * CELL, fy = Y0 + (Math.floor(i / COLS) + 0.5) * CELL; if (q === 0) pow(fx, fy, CELL * 1.7, '#ffe08a'); spark('star', fx, fy, q === 0 ? 8 : 2, { color: FW[(q + f.cells.length) % FW.length], speed: 260, size: 8, g: 200 }); }); }
    for (const f of d.fl || []) { const k = f.t / 0.42; for (const i of f.cells) { const x = X0 + (i % COLS) * CELL, y = Y0 + Math.floor(i / COLS) * CELL; ctx.fillStyle = `rgba(240,144,42,${0.9 * k})`; ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4); ctx.fillStyle = `rgba(255,244,214,${k})`; ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, CELL * 0.3 * k + 4, 0, 7); ctx.fill(); } }
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(X0, Y0, W, H);
    const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
    for (const [p, s] of list) {
      { const bx = cx(s.x), by = cy(s.y);
        if (rose('pyo' + p.id, !!s.out) && !d.lobby) { pow(bx, by, 100, '#ff8a3a', 'BOOM'); spark('smoke', bx, by, 10, { size: 15 }); shake(0.3); }
        if (!s.out) { for (const [k, word, col] of [['cap', '+1 ROCKET', '#e8553a'], ['range', 'BIGGER BANG', '#c9a21b'], ['spd', 'FASTER', '#4a6fd1']]) if (diff('pyu' + k + p.id, s[k] || 0) > 0) { ring(bx, by, 40, col); pop(word, bx, by - 44, { color: col, size: 16, life: 1 }); react('pyro:' + p.id, 'cheer', 0.7); } }
        if (!s.out) { const hot = (d.bombs || []).some((b) => Math.abs(b.c - s.x) + Math.abs(b.r - s.y) < 2.2 && b.t < 0.8); actor('pyro:' + p.id, bx, by + 15, 40, p.char, { mood: hot ? 'scared' : '' }); continue; } }
      if (d.lobby) continue;
      const [ux, uy] = cartSpot(s.u), px = cx(ux) + (ux < 0 ? 8 : ux >= COLS ? -8 : 0), py = cy(uy) + (uy < 0 ? 8 : uy >= ROWS ? -8 : 0); // out: riding the cart round the outside
      wobRect(px - 16, py - 2, 32, 14, 650, 1); fillStroke(colorOf(p), 3);
      actor('pyrocart:' + p.id, px, py + 4, 26, p.char, { still: true, mood: s.lcd <= 0 ? 'smug' : '' });
      if (s.lcd <= 0) { ctx.beginPath(); ctx.arc(px + 14, py - 22, 5, 0, 7); fillStroke('#ffe08a', 2); }
    }
  });
  board(d, ps);
  if (d.msg) wobText(d.msg, X0 + W / 2, 148, 38, '#d9463b', 9, 3, 620);
  else if (d.closing && !d.lobby && !(d.closed > 0)) wobText('THE WALLS ARE COMING', X0 + W / 2, 148, 30, '#d9463b', 8, 3, 620);
}

// ---------------------------------------------------------------- STANDOFF: two blobs, one street, and a host who will not get to the point
function drawStandoff(d, ps) {
  const [a, b] = ps, st = d.state || 'vote', res = d.res || {}, wins = d.wins || {};
  if (!a || !b) return;
  const shot = st === 'shot' && res.winner, ax = 170, bx = 780, gy = 540;
  quiet(() => {
    [[a, ax, 1], [b, bx, -1]].forEach(([p, x, dir]) => {
      const lost = shot && res.winner !== p.id, won = shot && res.winner === p.id;
      const tense = st === 'hold' || st === 'words', other = p === a ? b : a;
      if (rose('sow' + p.id, !!won)) { if (!res.foul) { pow(x + dir * 74, gy - 50, 110, '#ffe08a', 'BANG'); spark('smoke', x + dir * 74, gy - 50, 10, { size: 13 }); } spark('confetti', x, gy - 120, 22, { speed: 360 }); shake(0.4); }
      if (rose('sol' + p.id, !!lost)) { if (res.foul === p.id) pow(x, gy - 120, 100, '#d9463b', 'EARLY'); else { pow(x, gy - 50, 120, '#fff4d6'); spark('star', x, gy - 70, 10, { speed: 320 }); } }
      if (diff('sop' + p.id, wins[p.id] || 0) > 0) spark('star', x - ((d.need || 1) - 1) * 13 + ((wins[p.id] || 1) - 1) * 26, gy + 38, 8, { speed: 220 });
      ctx.save(); ctx.translate(x + (tense ? Math.sin(t * 32 + dir) * 1.5 : 0), gy); if (lost) { ctx.translate(-dir * 40, -6); ctx.rotate(-dir * 1.2); }
      actor('standoff:' + p.id, 0, 0, 96, p.char, { hop: won, still: true, lean: 0, mood: lost ? 'ko' : won ? 'cheer' : st === 'draw' ? 'shock' : tense ? (d.hold && d.hold[other.id] ? 'angry' : 'effort') : '', look: lost || won ? null : [dir, 0], sy: tense ? 0.95 : 1, sx: tense ? 1.04 : 1 }); ctx.restore();
      if (won && !res.foul) { const k = Math.min(1, ((gnow() - (d.wordAt || 0)) / SPEED) / 200); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + dir * 50, gy - 50); ctx.lineTo(x + dir * (50 + 520 * k), gy - 50); ctx.stroke(); }
      if (d.hold && d.hold[p.id] && (st === 'hold' || st === 'words')) { ctx.beginPath(); ctx.arc(x + dir * 44, gy - 26, 12, 0, 7); fillStroke('#5a3a1e', 3); } // hand on the holster
      for (let i = 0; i < (d.need || 1); i++) { ctx.beginPath(); ctx.arc(x - ((d.need || 1) - 1) * 13 + i * 26, gy + 38, 9, 0, 7); fillStroke(i < (wins[p.id] || 0) ? '#ffe08a' : '#c9b9a0', 3); }
    });
    if (chg('soword', d.word || '') && d.word) ring(475, 176, 220, '#8e4a24', 0.3);
    if (rose('sodraw', st === 'draw')) { ring(475, 176, 420, '#d9463b', 0.35); ring(475, 176, 260, '#fff4d6', 0.35); }
    if (st === 'coin' && d.coin && rose('socoin', !!d.coin.done)) { ring(475, 430, 110, '#ffe08a'); spark('star', 475, 430, 10, { speed: 300 }); }
    if (st !== 'coin') drawHosto(475, 300, 54, st === 'words' || st === 'draw'); // the coin gets the middle of the stage to itself
  });
  txtFit(a.name, ax, gy + 70, 220, 20, INK, 'center'); txtFit(b.name, bx, gy + 70, 220, 20, INK, 'center');
  const head = (s, size, color) => wobText(s, 475, 176, size, color, 9, 3, 800);
  if (st === 'vote') { head('HOW LONG A DUEL?', 44, '#b5533c'); ps.forEach((p, i) => txt(d.votes && d.votes[p.id] ? 'PICKED' : 'picking...', i ? bx : ax, gy - 148, 18, '#8e4a24', 'center')); }
  else if (st === 'agreed') head(d.bo === 1 ? 'ONE ROUND' : 'BEST OF ' + d.bo, 54, '#b5533c');
  else if (st === 'coin' && d.coin) {
    // they picked differently: a coin with one pick on each face, flipped where everyone can see
    const c = d.coin, age = (gnow() - c.at) / SPEED / 1000, face = (k) => (c.opts[k] === 1 ? '1' : String(c.opts[k]));
    ps.forEach((p, i) => txt((c.opts[i] === 1 ? 'ONE ROUND' : 'BEST OF ' + c.opts[i]), i ? bx : ax, gy - 148, 18, i === c.pick && c.done ? '#2faa4a' : '#8e4a24', 'center'));
    if (!c.done) {
      const up = Math.sin(Math.min(1, age / 2.4) * Math.PI) * 150, spin = age * 16, sy = Math.cos(spin), k = sy >= 0 ? 0 : 1;
      quiet(() => { ctx.save(); ctx.translate(475, 430 - up); ctx.scale(1, Math.max(0.08, Math.abs(sy))); ctx.beginPath(); ctx.arc(0, 0, 54, 0, 7); fillStroke(k ? '#e9b949' : '#ffe08a', 6); ctx.restore(); });
      if (Math.abs(sy) > 0.5) txt(face(k), 475, 430 - up, 40, INK, 'center');
      head('COIN FLIP', 54, '#b5533c');
    } else {
      quiet(() => { ctx.beginPath(); ctx.arc(475, 430, 54, 0, 7); fillStroke('#ffe08a', 6); }); txt(face(c.pick), 475, 430, 40, INK, 'center');
      head(c.opts[c.pick] === 1 ? 'ONE ROUND' : 'BEST OF ' + c.opts[c.pick], 54, '#2faa4a');
    }
  }
  else if (st === 'hold') head('HANDS ON HOLSTERS', 44, '#b5533c');
  else if (st === 'words') { if (d.word) head(d.word, 76, '#8e4a24'); else head('WAIT FOR IT', 40, '#b5533c'); }
  else if (st === 'draw') head('DRAW!', 110, '#d9463b');
  else if (st === 'shot') {
    const w = ps.find((p) => p.id === res.winner), f = ps.find((p) => p.id === res.foul);
    head(f ? f.name + ' DREW EARLY' : w ? w.name + ' GETS IT' : 'NOBODY DREW', 46, '#d9463b');
    if (res.ms) ps.forEach((p, i) => txt(res.ms[p.id] != null ? (res.ms[p.id] / 1000).toFixed(3) + ' s' : 'no shot', i ? bx : ax, gy - 148, 20, p.id === res.winner ? '#2faa4a' : '#8e4a24', 'center'));
  }
  if (d.round && st !== 'vote' && st !== 'coin' && st !== 'agreed') { panel(60, 80, 150, 34, PAPER, 660); txt('ROUND ' + d.round, 135, 98, 17, INK, 'center'); panel(736, 80, 160, 34, PAPER, 661); txt('FIRST TO ' + (d.need || 1), 816, 98, 17, INK, 'center'); }
}

export const BIGDRAW3 = { lava: drawLava, pyro: drawPyro };
export const MGDRAW3 = { standoff: drawStandoff };
