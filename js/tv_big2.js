// How the second batch of big minigames looks on the TV. The rules are in biggames2.js.
// Each draw function gets d (the game's live data) and ps (the players in it), in stage coordinates (950 wide).
import { FIELD, BRAWL, CARPET, PUTT, HEIST } from './biggames2.js?v=12212033';
import { ctx, t, S, INK, PAPER, wobRect, fillStroke, panel, txt, txtFit, wobText, charById, drawBlob, quiet, hash } from './draw.js?v=12212033';
import { googly } from './fun_draw.js?v=12212033';
import { actor, react, spark, pop, pow, ring, diff, rose, chg, bonk, steam, lift, shake, glow, vignette } from './show.js?v=12212033';

const { X0, Y0, W, H } = FIELD;
const colorOf = (p) => charById(p.char).color;
const frame = (fill, seed) => { lift(X0 - 5, Y0 - 5, W + 10, H + 10); wobRect(X0 - 5, Y0 - 5, W + 10, H + 10, seed, 2); fillStroke(fill, 5); };
const clip = (fn) => { ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, W, H); ctx.clip(); fn(); ctx.restore(); };
const stripAt = {};
// A row along the bottom: every player's blob, name and score. val(p) is the text, dim(p) greys them out.
function strip(ps, val, dim) {
  // one row for up to four players, two rows for more, so a long name and a score always fit
  const n = ps.length, rows = n > 4 ? 2 : 1, per = Math.ceil(n / rows), w = Math.min(290, (W + 6) / per), rh = rows > 1 ? 27 : 34, fs = rows > 1 ? 14 : 16;
  quiet(() => { wobRect(X0 - 3, 588, W + 6, rh * rows, 640, 1); fillStroke(PAPER, 4); });
  ps.forEach((p, i) => {
    const r = Math.floor(i / per), k = i - r * per, inRow = Math.min(per, n - r * per), x = X0 + (W - w * inRow) / 2 + k * w, y = 588 + rh * r + rh / 2, off = dim && dim(p), v = String(val(p));
    ctx.globalAlpha = off ? 0.4 : 1; quiet(() => drawBlob(x + 16, y + rh * 0.42, rh * 0.8, p.char, { mood: off ? 'sad' : '' })); ctx.globalAlpha = 1;
    txtFit(p.name, x + 34, y + 0.5, w - 48 - v.length * (fs * 0.72), fs, off ? '#9a7a60' : INK);
    const num = Number(v), up = !Number.isNaN(num) && v !== '' && diff('strip' + p.id, num) > 0; if (up) { stripAt[p.id] = t; spark('star', x + w - 14, y, 5, { speed: 170, size: 6 }); } // the number jumps when it goes up
    const age = t - (stripAt[p.id] == null || t < stripAt[p.id] ? -9 : stripAt[p.id]), sc = age < 0.4 ? 1 + 0.5 * Math.exp(-age * 9) * Math.abs(Math.cos(age * 18)) : 1;
    txt(v, x + w - 8, y + 0.5, (fs + 2) * sc, '#d9463b', 'right');
  });
}
const streaks = (x, y, fx, fy, col) => { // speed lines behind a dashing blob
  ctx.lineCap = 'round'; const px = -fy, py = fx;
  for (const [w, c] of [[9, INK], [5, col]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const o of [-11, 0, 11]) { const len = o ? 36 : 52; ctx.moveTo(x - fx * 20 + px * o, y - 16 - fy * 20 + py * o); ctx.lineTo(x - fx * len + px * o, y - 16 - fy * len + py * o); } ctx.stroke(); }
  ctx.lineCap = 'butt';
};

// ---------------------------------------------------------------- MEATBRAWL: a table, two soup bowls, one meatball
function drawBrawl(d, ps) {
  const { BALL, GOAL } = BRAWL, T = ['#d9463b', '#4a6fd1'], b = d.ball || { x: W / 2, y: H / 2, spin: 0 };
  quiet(() => {
    frame('#f3e3c2', 650);
    clip(() => {
      // a checked tablecloth
      ctx.fillStyle = 'rgba(217,70,59,.1)'; for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 40 : 0; x < W; x += 80) ctx.fillRect(X0 + x, Y0 + y, 40, 40);
      ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X0 + W / 2, Y0); ctx.lineTo(X0 + W / 2, Y0 + H); ctx.stroke(); ctx.beginPath(); ctx.arc(X0 + W / 2, Y0 + H / 2, 70, 0, 7); ctx.stroke();
      // the table's corners are cut off: wooden wedges the meatball bounces off
      for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) { ctx.beginPath(); ctx.moveTo(X0 + cx, Y0 + cy); ctx.lineTo(X0 + cx + sx * BRAWL.CUT, Y0 + cy); ctx.lineTo(X0 + cx, Y0 + cy + sy * BRAWL.CUT); ctx.closePath(); fillStroke('#b5733c', 4); }
      // the bowls: red defends the left one, blue the right one
      for (const s of [0, 1]) {
        const gx = X0 + (s ? W : 0), gy = Y0 + H / 2;
        ctx.beginPath(); ctx.ellipse(gx, gy, 58, GOAL / 2 + 8, 0, 0, 7); fillStroke('#fff4d6', 5); ctx.beginPath(); ctx.ellipse(gx, gy, 44, GOAL / 2 - 6, 0, 0, 7); fillStroke('#f0902a', 3);
        ctx.beginPath(); ctx.ellipse(gx, gy, 58, GOAL / 2 + 8, 0, 0, 7); ctx.strokeStyle = T[s]; ctx.lineWidth = 6; ctx.setLineDash(s ? [14, 8] : []); ctx.stroke(); ctx.setLineDash([]);
      }
      const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]);
      { // the meatball gets hit, comes off a cushion, goes in
        const bx = X0 + b.x, by = Y0 + b.y, sp = Math.hypot(b.vx || 0, b.vy || 0), sc = d.score || [0, 0];
        bonk('ballhit', [['ball', bx, by], ...list.map(([p, s]) => [p.id, X0 + s.x, Y0 + s.y])].filter((q, i, all) => i === 0 || Math.hypot(q[1] - all[0][1], q[2] - all[0][2]) < 200), BALL + 30, (mx, my, a2, b2) => { if (a2[0] !== 'ball' && b2[0] !== 'ball') return; pow(mx, my, 50 + Math.min(40, sp * 0.08), '#fff4d6'); spark('other', mx, my, 5, { color: '#8e4a24', speed: 240, size: 6 }); if (sp > 320) shake(0.12); });
        if (sp > 120 && (chg('ballsx', Math.sign(b.vx || 0)) || chg('ballsy', Math.sign(b.vy || 0)))) spark('dust', bx, by, 5, { size: 8 });
        for (const k of [0, 1]) if (diff('ballsc' + k, sc[k]) > 0) { const gx = X0 + (k ? 0 : W), gy = Y0 + H / 2; spark('drop', gx + (k ? 30 : -30), gy, 30, { color: '#f0902a', speed: 520, size: 12, dir: k ? 0 : Math.PI, spread: 2 }); spark('confetti', X0 + W / 2, Y0 + H / 2 - 40, 40, { speed: 520, w: 300 }); ring(gx, gy, 130, '#fff4d6'); shake(0.45); for (const [p, s] of list) react('ball:' + p.id, s.team === k ? 'cheer' : 'sad', 1.8, s.team === k); }
        if (sp > 300) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(142,74,36,.35)'; ctx.lineWidth = BALL * 1.2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - b.vx * 0.07, by - b.vy * 0.07); ctx.stroke(); ctx.lineCap = 'butt'; }
      }
      list.push([null, b]); list.sort((a, c) => a[1].y - c[1].y);
      for (const [p, s] of list) {
        const x = X0 + s.x, y = Y0 + s.y;
        if (!p) { // the meatball
          ctx.fillStyle = 'rgba(20,8,30,.25)'; ctx.beginPath(); ctx.ellipse(x + 4, y + BALL * 0.75, BALL * 0.95, BALL * 0.4, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y, BALL, 0, 7); fillStroke('#8e4a24', 5);
          ctx.fillStyle = '#6b3418'; for (let i = 0; i < 6; i++) { const a = b.spin + i * 1.05, r = BALL * (0.3 + 0.35 * hash(i, 9)); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, 3.5 + hash(i, 3) * 3, 0, 7); ctx.fill(); }
          ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(x - BALL * 0.35, y - BALL * 0.4, BALL * 0.28, BALL * 0.16, -0.6, 0, 7); ctx.fill();
          if (S && S.mg && S.mg.fun && S.mg.fun.skin) googly(x, y - BALL * 0.15, BALL * 0.36, 3); // a rare night: the meatball has googly eyes
          continue;
        }
        // team ring under the blob: solid for red, dashed for blue, so the team is never only a color
        ctx.beginPath(); ctx.ellipse(x, y + 12, 25, 12, 0, 0, 7); ctx.fillStyle = T[s.team]; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.setLineDash(s.team ? [7, 5] : []); ctx.stroke(); ctx.setLineDash([]);
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        if (rose('balld' + p.id, s.dash > 0)) spark('dust', x, y + 12, 5, { size: 7 });
        actor('ball:' + p.id, x, y + 14, 40, p.char, { mood: s.dash > 0 ? 'angry' : '' });
        if (s.cd <= 0) { ctx.beginPath(); ctx.arc(x + 18, y - 28, 5, 0, 7); fillStroke('#ffe08a', 2); }
      }
    });
  });
  steam(X0 - 34, Y0 + H / 2 - 30, 60, 2, 0.5); steam(X0 + W - 26, Y0 + H / 2 - 30, 60, 2, 0.5);
  const sc = d.score || [0, 0];
  // the score sits above the pitch, where it cannot cover a player
  txt('RED', X0 + W / 2 - 60, Y0 - 10, 16, T[0], 'right', 4); txt('BLUE', X0 + W / 2 + 60, Y0 - 10, 16, T[1], 'left', 4);
  txt(d.lobby ? 'WARM UP' : `${sc[0]} : ${sc[1]}`, X0 + W / 2, Y0 - 10, d.lobby ? 14 : 18, '#fff4d6', 'center', 4);
  strip(ps, (p) => (d.pl && d.pl[p.id] && d.pl[p.id].team ? 'BLUE' : 'RED'));
  if (d.msg) wobText(d.msg, X0 + W / 2, Y0 + H / 2 - 20, 56, d.msg[0] === 'B' ? T[1] : T[0], 9, 3, 700);
}

// ---------------------------------------------------------------- RED CARPET: a ballroom floor filling up with carpet
function drawCarpet(d, ps) {
  quiet(() => {
    frame('#2a1b3a', 660);
    clip(() => {
      ctx.strokeStyle = 'rgba(255,224,138,.07)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= W; x += 58) { ctx.moveTo(X0 + x, Y0); ctx.lineTo(X0 + x, Y0 + H); } for (let y = 0; y <= H; y += 58) { ctx.moveTo(X0, Y0 + y); ctx.lineTo(X0 + W, Y0 + y); } ctx.stroke();
      const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]);
      for (let i = 0; i < 3; i++) glow(X0 + W / 2 + Math.sin(t * 0.3 + i * 2.1) * W * 0.36, Y0 + H / 2 + Math.cos(t * 0.37 + i * 1.7) * H * 0.3, 190, '#ffe08a', 0.07); // the chandeliers
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // every carpet: a dark edge, the blob's own color, and a pale stripe down the middle
      for (const [w, pick] of [[15, () => INK], [10, (p) => colorOf(p)], [2.5, () => 'rgba(255,244,214,.55)']]) for (const [p, s] of list) {
        // a carpet left by a blob that is out still trips you: it stays bright, and its stripe turns into dashes
        const dead = s.out > 0.9 && !d.lobby; ctx.setLineDash(dead && w < 5 ? [12, 12] : []);
        ctx.strokeStyle = dead && w < 5 ? '#fff4d6' : pick(p); ctx.lineWidth = dead && w < 5 ? 4 : w; ctx.beginPath(); let gap = true; for (const pt of s.trail) { if (!pt) { gap = true; continue; } if (gap) ctx.moveTo(X0 + pt[0], Y0 + pt[1]); else ctx.lineTo(X0 + pt[0], Y0 + pt[1]); gap = false; } if (!s.out && !gap) ctx.lineTo(X0 + s.x, Y0 + s.y); ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]);
      }
      ctx.lineCap = 'butt';
      // the edges wrap round (playtest 3): a dashed gold edge with little arrows says "keep going"
      ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = 'rgba(255,224,138,.55)'; ctx.lineWidth = 4; ctx.strokeRect(X0 + 3, Y0 + 3, W - 6, H - 6); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = 'rgba(255,224,138,.45)';
      for (const [ax, ay, rot] of [[X0 + 14, Y0 + H / 2, Math.PI], [X0 + W - 14, Y0 + H / 2, 0], [X0 + W / 2, Y0 + 14, -Math.PI / 2], [X0 + W / 2, Y0 + H - 14, Math.PI / 2]]) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.restore(); }
      for (const [p, s] of list.sort((a, b) => a[1].y - b[1].y)) {
        const k = s.out ? Math.min(1, s.out / 0.5) : 0; if (k >= 1) continue;
        const x = X0 + s.x, y = Y0 + s.y, up = s.air > 0 ? Math.sin((1 - s.air / CARPET.AIR) * Math.PI) * 34 : 0;
        if (up > 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 15, 7, 0, 0, 7); ctx.fill(); }
        if (rose('rco' + p.id, s.out > 0)) { pow(x, y - 6, 84, colorOf(p), 'TRIP'); spark('other', x, y, 14, { color: colorOf(p), speed: 320 }); spark('star', x, y - 20, 6, { speed: 260 }); shake(0.25); }
        if (rose('rca' + p.id, s.air > 0)) { ring(x, y + 8, 34, '#fff4d6', 0.5); spark('dust', x, y + 10, 4, { size: 6 }); }
        if (rose('rcl' + p.id, !(s.air > 0)) && !s.out) spark('dust', x, y + 10, 5, { size: 7 });
        ctx.globalAlpha = 1 - k; actor('carpet:' + p.id, x, y + 12 - up, 34 * (1 + up / 90), p.char, { mood: s.out ? 'ko' : up > 0 ? 'cheer' : '', rot: k * 1.4, still: true, lean: 0, sy: up > 0 ? 1.1 : 1 }); ctx.globalAlpha = 1;
        if (!s.out && s.cd <= 0) { ctx.beginPath(); ctx.arc(x + 16, y - 26 - up, 5, 0, 7); fillStroke('#ffe08a', 2); }
      }
    });
  });
  panel(X0 + 10, Y0 + 10, 190, 34, PAPER, 661); txt(d.lobby ? 'WARM UP' : `ROUND ${d.round || 1} / ${d.rounds || 3}`, X0 + 105, Y0 + 28, 17, '#a8243a', 'center');
  strip(ps, (p) => (d.lobby ? '' : (d.pts && d.pts[p.id]) || 0), (p) => d.pl && d.pl[p.id] && d.pl[p.id].out);
  if (d.msg) wobText(d.msg, X0 + W / 2, Y0 + H / 2, 50, '#ffe08a', 9, 3, 700);
}

// ---------------------------------------------------------------- PUTT LUCK: one green, everybody on it
function drawPutt(d, ps) {
  const { R, CUP, CHARGE } = PUTT, hl = d.h; if (!hl) return;
  const mill = hl.mill ? [hl.mill.x, H / 2 + Math.sin((d.now || 0) / 1000 * 1.5) * (H / 2 - hl.mill.h / 2 - 8) - hl.mill.h / 2, hl.mill.w, hl.mill.h] : null;
  quiet(() => {
    frame('#3f9a52', 670);
    clip(() => {
      ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < W; x += 116) ctx.fillRect(X0 + x, Y0, 58, H); // mown stripes
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(X0 + hl.tee[0] - 16, Y0 + 12, 4, H - 24); // the tee line
      // the cup and its flag
      const cx = X0 + hl.cup[0], cy = Y0 + hl.cup[1];
      ctx.beginPath(); ctx.ellipse(cx, cy, CUP, CUP * 0.8, 0, 0, 7); fillStroke('#17112a', 4);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - 62); ctx.lineTo(cx + 34 + Math.sin(t * 5) * 3, cy - 51); ctx.lineTo(cx, cy - 40); ctx.closePath(); fillStroke('#d9463b', 3);
      for (const [x, y, w, h] of hl.walls) { wobRect(X0 + x, Y0 + y + 7, w, h, 671 + x, 1); fillStroke('#5a3418', 0); wobRect(X0 + x, Y0 + y, w, h, 671 + x, 1); fillStroke('#b5733c', 4); }
      if (mill) { const [x, y, w, h] = mill; wobRect(X0 + x, Y0 + y + 7, w, h, 679, 1); fillStroke('#7a1a28', 0); wobRect(X0 + x, Y0 + y, w, h, 679, 1); fillStroke('#e8553a', 4); ctx.fillStyle = '#fff4d6'; for (let q = 14; q < h - 8; q += 28) ctx.fillRect(X0 + x + 4, Y0 + y + q, w - 8, 9); }
      for (const [x, y, r] of hl.bumps) { ctx.beginPath(); ctx.arc(X0 + x, Y0 + y + 6, r, 0, 7); fillStroke('#7a5a1a', 0); ctx.beginPath(); ctx.arc(X0 + x, Y0 + y, r, 0, 7); fillStroke('#f0c22a', 4); ctx.beginPath(); ctx.arc(X0 + x, Y0 + y, r * 0.45, 0, 7); fillStroke('#fff4d6', 3); }
      for (const p of ps) { const s = d.pl && d.pl[p.id]; if (s && rose('pti' + p.id, !!s.in)) { spark('confetti', cx, cy - 30, 26, { speed: 380 }); ring(cx, cy, 60, '#ffe08a', 0.8); pop('IN!', cx + 44, Math.max(Y0 + 40, cy - 20), { color: '#fff4d6', size: 26, life: 1.3, vy: -20 }); } }
      const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1] && !x[1].in).sort((a, b) => a[1].y - b[1].y);
      for (const [p, s] of list) {
        const x = X0 + s.x, y = Y0 + s.y, col = colorOf(p), still = !s.vx && !s.vy;
        if (still) { // the aim line, and how hard the shot will be
          const len = 34 + s.pow * 120;
          ctx.setLineDash([6, 7]); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + s.ax * 16, y + s.ay * 16); ctx.lineTo(x + s.ax * 150, y + s.ay * 150); ctx.stroke(); ctx.setLineDash([]);
          if (s.pow > 0) { ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + s.ax * 16, y + s.ay * 16); ctx.lineTo(x + s.ax * len, y + s.ay * len); ctx.stroke(); ctx.strokeStyle = s.pow > 0.8 ? '#ff5a4a' : '#ffe08a'; ctx.lineWidth = 7; ctx.stroke(); ctx.lineCap = 'butt'; }
        }
        if (rose('ptm' + p.id, !still)) { pow(x, y, 44, '#fff4d6'); spark('dust', x, y + 4, 5, { size: 6 }); react('putt:' + p.id, 'cheer', 0.5); }
        if (!still && Math.hypot(s.vx, s.vy) > 90 && (chg('ptx' + p.id, Math.sign(s.vx)) || chg('pty' + p.id, Math.sign(s.vy)))) { spark('star', x, y, 3, { speed: 200, size: 6 }); ring(x, y, 24, '#fff4d6'); }
        actor('putt:' + p.id, Math.max(X0 + 16, Math.min(X0 + W - 16, x - s.ax * 22)), Math.max(Y0 + 34, Math.min(Y0 + H - 2, y - s.ay * 22 + 12)), 30, p.char, { mood: still && s.pow > 0.8 ? 'angry' : still && s.pow > 0 ? 'effort' : '', still: true, lean: 0, sy: still && s.pow > 0 ? 1 - s.pow * 0.12 : 1, sx: still && s.pow > 0 ? 1 + s.pow * 0.1 : 1 }); // the golfer stays on the green even when the ball is against a wall. They crouch as the shot charges
        ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(x + 2, y + R * 0.7, R, R * 0.45, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, R + 3, 0, 7); fillStroke('#fff4d6', 3); ctx.beginPath(); ctx.arc(x, y, R - 1, 0, 7); fillStroke(col, 2.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - 3, y - 4, 3.2, 0, 7); ctx.fill();
      }
    });
  });
  // the hole's name sits in the bottom right corner, clear of the tee and of every cup
  panel(X0 + W - 404, Y0 + H - 46, 394, 36, PAPER, 672); txtFit(d.lobby ? 'WARM UP. FIRST IN THE CUP SCORES MOST' : `HOLE ${(d.hole || 0) + 1} / ${d.holes || 3}  ${hl.name}  FIRST IN: 5 3 2 1`, X0 + W - 207, Y0 + H - 27, 374, 17, '#2a7a3a', 'center');
  strip(ps, (p) => (d.lobby ? '' : (d.pts && d.pts[p.id]) || 0), (p) => !d.lobby && d.pl && d.pl[p.id] && d.pl[p.id].in);
  if (d.msg) wobText(d.msg, X0 + W / 2, Y0 + H / 2, 54, '#ffe08a', 9, 3, 700);
  void CHARGE;
}

// ---------------------------------------------------------------- VAULT HEIST: a dark vault, chips on the floor, guards with flashlights
function drawHeist(d, ps) {
  const { RANGE, HALF } = HEIST;
  quiet(() => {
    frame('#1f2a4a', 680);
    clip(() => {
      ctx.strokeStyle = 'rgba(190,210,255,.07)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= W; x += 62) { ctx.moveTo(X0 + x, Y0); ctx.lineTo(X0 + x, Y0 + H); } for (let y = 0; y <= H; y += 62) { ctx.moveTo(X0, Y0 + y); ctx.lineTo(X0 + W, Y0 + y); } ctx.stroke();
      // the vault door on the back wall
      ctx.beginPath(); ctx.arc(X0 + W / 2, Y0 - 34, 96, 0, Math.PI); fillStroke('#55607a', 5); ctx.beginPath(); ctx.arc(X0 + W / 2, Y0 - 34, 60, 0, Math.PI); ctx.strokeStyle = 'rgba(20,8,30,.4)'; ctx.lineWidth = 5; ctx.stroke();
      // flashlight beams: yellow, and red for a moment when they catch somebody
      for (const g of d.guards || []) {
        const x = X0 + g.x, y = Y0 + g.y;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, RANGE, g.a - HALF, g.a + HALF); ctx.closePath();
        ctx.fillStyle = g.hot > 0 ? 'rgba(255,90,74,.5)' : 'rgba(255,236,150,.3)'; ctx.fill(); ctx.strokeStyle = g.hot > 0 ? '#ff5a4a' : 'rgba(255,236,150,.75)'; ctx.lineWidth = 3; ctx.stroke();
      }
      for (const c of d.chips || []) {
        const x = X0 + c.x, y = Y0 + c.y, gold = c.v > 1, r = gold ? 15 : 10;
        ctx.beginPath(); ctx.ellipse(x, y + 3, r, r * 0.62, 0, 0, 7); fillStroke(gold ? '#a8801a' : '#8a1f2a', 0);
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, 7); fillStroke(gold ? '#ffd23f' : '#e8553a', 3);
        if (gold) txt('5', x, y + 0.5, 13, INK, 'center'); else { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r * 0.5, r * 0.3, 0, 0, 7); ctx.stroke(); }
      }
      (d.guards || []).forEach((g, gi) => { if (rose('hsg' + gi, g.hot > 0)) pop('!', X0 + g.x, Y0 + g.y - 62, { color: '#ff5a4a', size: 34, life: 0.9 }); });
      for (const c of d.chips || []) if (c.v > 1) { const k = Math.max(0, Math.sin(t * 3 + c.x)) ** 8; if (k > 0.05) { ctx.fillStyle = '#fffdf0'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const r = (q % 2 ? 0.25 : 1) * 12 * k, a = q * Math.PI / 4; ctx.lineTo(X0 + c.x + 6 + Math.cos(a) * r, Y0 + c.y - 6 + Math.sin(a) * r); } ctx.fill(); } }
      const list = ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]); for (const g of d.guards || []) list.push([null, g]); list.sort((a, b) => a[1].y - b[1].y);
      for (const [p, s] of list) {
        const x = X0 + s.x, y = Y0 + s.y;
        if (!p) { // a guard: dark coat, cap, torch in hand
          ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 16, 19, 8, 0, 0, 7); ctx.fill();
          wobRect(x - 15, y - 22, 30, 38, 681, 1); fillStroke('#2f4f9a', 4); ctx.beginPath(); ctx.arc(x, y - 28, 13, 0, 7); fillStroke('#e9c9a0', 3.5);
          wobRect(x - 16, y - 42, 32, 10, 682, 1); fillStroke('#17112a', 3); ctx.beginPath(); ctx.arc(x, y - 6, 4, 0, 7); fillStroke('#f0c22a', 2);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + Math.cos(s.a) * 10, y - 8 + Math.sin(s.a) * 10); ctx.lineTo(x + Math.cos(s.a) * 26, y - 8 + Math.sin(s.a) * 26); ctx.stroke(); ctx.lineCap = 'butt';
          continue;
        }
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        ctx.globalAlpha = s.safe > 0 && s.stun <= 0 && Math.floor(t * 10) % 2 ? 0.5 : 1;
        const n = (d.bag && d.bag[p.id]) || 0, dn = diff('hsb' + p.id, n);
        if (rose('hss' + p.id, s.stun > 0)) { pow(x, y - 6, 80, '#ff5a4a', 'CAUGHT'); spark('coin', x, y - 10, 10, { speed: 320 }); shake(0.3); }
        else if (dn > 0) { spark('coin', x, y - 34, Math.min(5, dn), { speed: 160, dir: -1.57, spread: 1.2 }); pop('+' + dn, x + 24, y - 50, { color: '#ffd23f', size: 15, life: 0.7 }); react('heist:' + p.id, 'cheer', 0.4, false); }
        actor('heist:' + p.id, x + (s.stun > 0 ? Math.sin(t * 50) * 2 : 0), y + 14, 36, p.char, { mood: s.stun > 0 ? 'dizzy' : s.dash > 0 ? 'effort' : '' }); ctx.globalAlpha = 1;
        wobRect(x - 15, y - 44, 30, 18, 683, 1); fillStroke(s.stun > 0 ? '#ff5a4a' : PAPER, 2.5); txt(s.stun > 0 ? '!' : String(n), x, y - 34.5, 13, s.stun > 0 ? '#fff' : INK, 'center');
        if (s.stun <= 0 && s.cd <= 0) { ctx.beginPath(); ctx.arc(x + 20, y - 22, 5, 0, 7); fillStroke('#ffe08a', 2); }
      }
    });
  });
  quiet(() => vignette(0.5, X0, Y0, W, H)); // it is dark in here apart from the torches
  if (d.lobby) { panel(X0 + 10, Y0 + 10, 150, 34, PAPER, 684); txt('WARM UP', X0 + 85, Y0 + 28, 17, '#2f4f9a', 'center'); }
  strip(ps, (p) => (d.bag && d.bag[p.id]) || 0);
}

export { colorOf, frame, clip, strip, streaks };
export const BIGDRAW2 = { ball: drawBrawl, cycles: drawCarpet, putt: drawPutt, heist: drawHeist };
void CARPET;
