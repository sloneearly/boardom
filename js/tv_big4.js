// How the fourth batch of big minigames looks on the TV. The rules are in biggames4.js.
import { FIELD } from './biggames2.js?v=12092250';
import { CHARTS, COPS, TANKS, TANK_MAZES, EXTRAS, BALLOON } from './biggames4.js?v=12092250';
import { colorOf, frame, clip, strip, streaks } from './tv_big2.js?v=12092250';
import { ctx, t, INK, PAPER, wobRect, fillStroke, panel, txt, wobText, drawBlob, quiet } from './draw.js?v=12092250';

const { X0, Y0, W, H } = FIELD;
const TEAM = ['#d9463b', '#4a6fd1'];
const byY = (ps, d) => ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
const warm = (d, col) => { if (d.lobby) { panel(X0 + 10, Y0 + 10, 150, 34, PAPER, 684); txt('WARM UP', X0 + 85, Y0 + 28, 17, col, 'center'); } };
const tag = (x, y, s, fill = PAPER, col = INK) => { wobRect(x - 15, y - 9, 30, 18, 683, 1); fillStroke(fill, 2.5); txt(s, x, y + 0.5, 13, col, 'center'); };
const blink = (on) => (on && Math.floor(t * 10) % 2 ? 0.5 : 1);

// ---------------------------------------------------------------- KING OF THE CHARTS: three steps, seen from above
function drawCharts(d, ps) {
  const { CX, CY, R } = CHARTS, tilt = d.tilt || [0, 0], top = d.top || R[2];
  quiet(() => {
    frame('#241a44', 700);
    clip(() => {
      // the higher the step, the further it leans away from the heavy side
      [[R[0], '#6a45b8'], [R[1], '#8c63d6'], [top, d.triple ? '#ffb02e' : '#ffd23f']].forEach(([r, col], i) => {
        const x = X0 + CX - tilt[0] * i * 16, y = Y0 + CY - tilt[1] * i * 16;
        ctx.beginPath(); ctx.arc(x, y + 7, r, 0, 7); fillStroke('rgba(10,4,24,.45)', 0);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke(col, 5);
      });
      const tl = Math.hypot(tilt[0], tilt[1]);
      if (tl > 0.06) { // an arrow on the floor: this is the way it is tipping
        const a = Math.atan2(tilt[1], tilt[0]), x = X0 + CX + Math.cos(a) * (R[0] - 26), y = Y0 + CY + Math.sin(a) * (R[0] - 26);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -13); ctx.lineTo(-10, 13); ctx.closePath(); fillStroke('#ff8a5a', 3); ctx.restore();
      }
      for (const [p, s] of byY(ps, d)) {
        if (s.out > 0) continue;
        const x = X0 + s.x, y = Y0 + s.y;
        if (s.shove > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        if (s.heavy) { ctx.beginPath(); ctx.ellipse(x, y + 15, 27, 11, 0, 0, 7); fillStroke('#17112a', 0); }
        ctx.globalAlpha = blink(s.safe > 0); drawBlob(x, y + 14, s.heavy ? 40 : 36, p.char, {}); ctx.globalAlpha = 1;
        if (d.king === p.id) { ctx.beginPath(); ctx.moveTo(x - 13, y - 30); ctx.lineTo(x - 15, y - 46); ctx.lineTo(x - 6, y - 38); ctx.lineTo(x, y - 49); ctx.lineTo(x + 6, y - 38); ctx.lineTo(x + 15, y - 46); ctx.lineTo(x + 13, y - 30); ctx.closePath(); fillStroke('#ffd23f', 3); }
      }
    });
  });
  if (d.triple) txt('CROWN x3', X0 + W - 90, Y0 + 28, 17, '#ffd23f', 'center');
  warm(d, '#6a45b8');
  strip(ps, (p) => Math.floor((d.pts && d.pts[p.id]) || 0));
}

// ---------------------------------------------------------------- COPS AND ROBBERS: a casino floor with a jail in the middle
function drawCops(d, ps) {
  const { JX, JY, JW, JH, DX, DY } = COPS, side = (p) => (d.teams && d.teams[0].includes(p.id) ? 0 : 1), cop = d.cop || 0;
  const shake = ps.some((p) => d.pl && d.pl[p.id] && d.pl[p.id].jail && d.pl[p.id].rattle > 0) ? Math.sin(t * 60) * 2.5 : 0;
  quiet(() => {
    frame('#2d6a4f', 710);
    clip(() => {
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(X0 + 120 + i * 160, Y0 + (i % 2 ? 110 : 330), 54, 30, 0, 0, 7); ctx.stroke(); }
      for (const b of d.bags || []) { const x = X0 + b.x, y = Y0 + b.y; ctx.beginPath(); ctx.arc(x, y + 2, 12, 0, 7); fillStroke('#c9a35a', 3); wobRect(x - 6, y - 14, 12, 7, 711, 1); fillStroke('#c9a35a', 2.5); txt('$', x, y + 3, 13, INK, 'center'); }
      // the jail: a floor, the people inside, then the bars over them
      const jx = X0 + JX + shake, jy = Y0 + JY;
      wobRect(jx, jy, JW, JH, 712, 1); fillStroke('#3a3550', 5);
      wobRect(X0 + DX - 20, Y0 + DY - 5, 40, 12, 713, 1); fillStroke(d.now - d.breakAt < 700 ? '#fff' : '#ffd23f', 3);
      const list = byY(ps, d);
      for (const [p, s] of list) if (s.jail) drawBlob(X0 + s.x + shake, Y0 + s.y + 12, 30, p.char, { mood: 'sad' });
      ctx.strokeStyle = '#b9bccb'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 12; x < JW; x += 14) { ctx.moveTo(jx + x, jy + 2); ctx.lineTo(jx + x, jy + JH - 2); } ctx.stroke();
      for (const [p, s] of list) {
        if (s.jail) continue;
        const x = X0 + s.x, y = Y0 + s.y, isCop = side(p) === cop;
        ctx.beginPath(); ctx.ellipse(x, y + 15, 21, 9, 0, 0, 7); fillStroke(TEAM[side(p)], 0);
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        ctx.globalAlpha = blink(s.safe > 0); drawBlob(x, y + 14, 36, p.char, {}); ctx.globalAlpha = 1;
        if (isCop) { wobRect(x - 14, y - 32, 28, 9, 714, 1); fillStroke('#2f4f9a', 2.5); ctx.beginPath(); ctx.arc(x, y - 28, 3.5, 0, 7); fillStroke('#ffd23f', 1.5); } // a cap with a badge
        else { ctx.beginPath(); ctx.arc(x + 15, y - 14, 8, 0, 7); fillStroke('#c9a35a', 2.5); txt('$', x + 15, y - 13.5, 9, INK, 'center'); } // a swag bag
      }
    });
  });
  const sc = d.score || [0, 0];
  panel(X0 + W / 2 - 150, Y0 + 8, 300, 34, PAPER, 715);
  txt(`RED ${sc[0]}`, X0 + W / 2 - 140, Y0 + 26, 17, TEAM[0]); txt(`${sc[1]} BLUE`, X0 + W / 2 + 140, Y0 + 26, 17, TEAM[1], 'right');
  txt(`${cop ? 'BLUE' : 'RED'} = COPS`, X0 + W / 2, Y0 + 26, 13, INK, 'center');
  if (d.hold > 0) wobText('SWAP SIDES!', X0 + W / 2, Y0 + H / 2 - 90, 60, '#ffd23f', 9);
  warm(d, '#2d6a4f');
  strip(ps, (p) => ((d.cash && d.cash[p.id]) || 0) + ((d.tags && d.tags[p.id]) || 0));
}

// ---------------------------------------------------------------- PROP TANKS: a sand table with crates
function drawTanks(d, ps) {
  const { COLS, ROWS, CELL, OX, OY } = TANKS, maze = TANK_MAZES[d.maze || 0];
  quiet(() => {
    frame('#d9c896', 720);
    clip(() => {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (maze[r][c] !== '#') continue; const x = X0 + OX + c * CELL, y = Y0 + OY + r * CELL;
        wobRect(x + 2, y + 2, CELL - 4, CELL - 4, 721 + r * COLS + c, 1); fillStroke('#b8834a', 4);
        ctx.strokeStyle = 'rgba(42,22,12,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 8, y + 8); ctx.lineTo(x + CELL - 8, y + CELL - 8); ctx.moveTo(x + CELL - 8, y + 8); ctx.lineTo(x + 8, y + CELL - 8); ctx.stroke();
      }
      for (const b of d.shells || []) { ctx.beginPath(); ctx.arc(X0 + b.x, Y0 + b.y, 5.5, 0, 7); fillStroke(b.n ? '#d9463b' : '#2a160c', 2); }
      for (const [p, s] of byY(ps, d)) {
        if (s.dead > 0) continue;
        const x = X0 + s.x, y = Y0 + s.y, col = colorOf(p);
        ctx.globalAlpha = blink(s.safe > 0);
        ctx.save(); ctx.translate(x, y); ctx.rotate(s.a);
        wobRect(-21, -19, 42, 9, 722, 1); fillStroke('#3a3028', 2.5); wobRect(-21, 10, 42, 9, 723, 1); fillStroke('#3a3028', 2.5); // treads
        wobRect(-17, -13, 34, 26, 724, 1); fillStroke(col, 3.5); wobRect(6, -4, 26, 8, 725, 1); fillStroke(col, 3);
        ctx.restore();
        drawBlob(x, y + 9, 25, p.char, {}); ctx.globalAlpha = 1;
      }
      for (const b of d.booms || []) { const a = ((d.now || 0) - b.at) / 400; if (a < 0 || a > 1) continue; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(X0 + b.x, Y0 + b.y, 8 + a * 34, 0, 7); fillStroke('#ffb02e', 4); ctx.globalAlpha = 1; }
    });
  });
  warm(d, '#6a8f3a');
  strip(ps, (p) => (d.kills && d.kills[p.id]) || 0, (p) => d.pl && d.pl[p.id] && d.pl[p.id].dead > 0);
}

// ---------------------------------------------------------------- NIGHT OF THE LIVING EXTRAS: a horror set at night
function zombie(x, y, big, hit) {
  const r = big ? 34 : 15;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r, r * 0.4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = big ? 7 : 4.5; ctx.lineCap = 'round'; ctx.beginPath(); // arms out in front
  ctx.moveTo(x - r * 0.7, y); ctx.lineTo(x - r * 1.3, y - r * 0.2 + Math.sin(t * 5 + x) * 3); ctx.moveTo(x + r * 0.7, y); ctx.lineTo(x + r * 1.3, y - r * 0.2 + Math.cos(t * 5 + x) * 3); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke(hit > 0 ? '#fff' : big ? '#6f9a5a' : '#9bb88a', big ? 5 : 3.5);
  ctx.strokeStyle = INK; ctx.lineWidth = big ? 4 : 2.5; ctx.beginPath();
  for (const ex of [-r * 0.38, r * 0.38]) { const e = r * 0.16; ctx.moveTo(x + ex - e, y - r * 0.25 - e); ctx.lineTo(x + ex + e, y - r * 0.25 + e); ctx.moveTo(x + ex + e, y - r * 0.25 - e); ctx.lineTo(x + ex - e, y - r * 0.25 + e); }
  ctx.moveTo(x - r * 0.35, y + r * 0.4); ctx.lineTo(x + r * 0.35, y + r * 0.4); ctx.stroke();
}
function drawExtras(d, ps) {
  quiet(() => {
    frame('#2b2542', 730);
    clip(() => {
      ctx.beginPath(); ctx.arc(X0 + W - 90, Y0 + 70, 38, 0, 7); fillStroke('rgba(255,244,214,.16)', 0); // a prop moon
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 3; for (const [gx, gy] of [[120, 90], [300, 330], [520, 120], [700, 310], [420, 240]]) { ctx.beginPath(); ctx.arc(X0 + gx, Y0 + gy, 16, Math.PI, 0); ctx.lineTo(X0 + gx + 16, Y0 + gy + 20); ctx.lineTo(X0 + gx - 16, Y0 + gy + 20); ctx.closePath(); ctx.stroke(); }
      for (const s of d.shots || []) { const a = ((d.now || 0) - s.at) / 130; if (a < 0 || a > 1) continue; ctx.globalAlpha = 1 - a; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0 + s.x1, Y0 + s.y1 - 6); ctx.lineTo(X0 + s.x2, Y0 + s.y2); ctx.stroke(); ctx.globalAlpha = 1; }
      const list = byY(ps, d).map(([p, s]) => ({ p, s, y: s.y })); for (const z of d.z || []) list.push({ z, y: z.y }); list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        if (it.z) { zombie(X0 + it.z.x, Y0 + it.z.y, it.z.big, it.z.hit); continue; }
        const { p, s } = it, x = X0 + s.x, y = Y0 + s.y;
        if (s.st === 'down') { // flat on the floor, with a clock running out and a ring that fills while a friend helps
          ctx.save(); ctx.translate(x, y + 8); ctx.rotate(1.45); drawBlob(0, 14, 32, p.char, { mood: 'sad' }); ctx.restore();
          ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + Math.max(0, s.t / 8) * 6.283); ctx.stroke();
          if (s.rev > 0) { ctx.strokeStyle = '#8bd16a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 33, -Math.PI / 2, -Math.PI / 2 + Math.min(1, s.rev / 1.1) * 6.283); ctx.stroke(); }
          continue;
        }
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        ctx.globalAlpha = blink(s.safe > 0); drawBlob(x, y + 14, 36, p.char, {}); ctx.globalAlpha = 1;
        if (s.st === 'zed') { ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(x, y - 4, 20, 0, 7); fillStroke('#6fbf4a', 0); ctx.globalAlpha = 1; tag(x, y - 36, 'ZED', '#6fbf4a'); }
      }
    });
  });
  panel(X0 + W - 150, Y0 + 10, 140, 34, PAPER, 731); txt(d.lobby ? 'WARM UP' : `WAVE ${d.wave || 1}`, X0 + W - 80, Y0 + 28, 17, '#5c8a4a', 'center');
  strip(ps, (p) => (d.pts && d.pts[p.id]) || 0, (p) => d.pl && d.pl[p.id] && d.pl[p.id].st !== 'up');
}

// ---------------------------------------------------------------- BALLOON BRAWL: sky, water, a fish
function drawBalloons(d, ps) {
  const wy = d.water || H - 26;
  quiet(() => {
    frame('#bfe3ff', 740);
    clip(() => {
      ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const [cx, cy, r] of [[120, 80, 30], [160, 70, 38], [205, 84, 28], [600, 140, 30], [645, 128, 40], [694, 144, 28]]) { ctx.beginPath(); ctx.arc(X0 + ((cx + t * 6) % (W + 80)) - 40, Y0 + cy, r, 0, 7); ctx.fill(); }
      const f = d.fish;
      if (f && f.t <= 0) { // the fish, out of the water and back
        const k = Math.sin(Math.min(1, 1 - f.up / 0.6) * Math.PI), x = X0 + f.x, y = Y0 + wy - k * 118;
        ctx.beginPath(); ctx.ellipse(x, y, 20, 30, 0, 0, 7); fillStroke('#f0902a', 4); ctx.beginPath(); ctx.moveTo(x - 14, y + 26); ctx.lineTo(x, y + 46); ctx.lineTo(x + 14, y + 26); ctx.closePath(); fillStroke('#f0902a', 3.5);
        ctx.beginPath(); ctx.arc(x - 7, y - 12, 4, 0, 7); fillStroke('#fff', 2); ctx.beginPath(); ctx.arc(x + 7, y - 12, 4, 0, 7); fillStroke('#fff', 2);
      }
      for (const k of d.darts || []) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X0 + k.x, Y0 + k.y); ctx.lineTo(X0 + k.x, Y0 + k.y + 16); ctx.stroke(); ctx.beginPath(); ctx.arc(X0 + k.x, Y0 + k.y, 3.5, 0, 7); fillStroke('#d9463b', 1.5); }
      const one = (p, s, x) => { // a flyer: balloons on strings, then the blob
        const y = Y0 + s.y, col = colorOf(p);
        ctx.globalAlpha = blink(s.safe > 0);
        for (let i = 0; i < s.b; i++) { const bx = x + (i - (s.b - 1) / 2) * 17, by = y - 44 - (i % 2) * 7 + Math.sin(t * 3 + i + s.x * 0.01) * 2; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(bx, by + 12); ctx.stroke(); ctx.beginPath(); ctx.ellipse(bx, by, 10, 13, 0, 0, 7); fillStroke(col, 3); }
        drawBlob(x, y + 14, 32, p.char, { mood: s.b <= 0 ? 'sad' : '' }); ctx.globalAlpha = 1;
      };
      for (const [p, s] of byY(ps, d)) { if (s.out) continue; one(p, s, X0 + s.x); if (s.x < 40) one(p, s, X0 + s.x + W); if (s.x > W - 40) one(p, s, X0 + s.x - W); }
      // the water, then whoever is standing in it
      ctx.fillStyle = '#3f7fd1'; ctx.beginPath(); ctx.moveTo(X0, Y0 + H); ctx.lineTo(X0, Y0 + wy); for (let x = 0; x <= W; x += 29) ctx.lineTo(X0 + x, Y0 + wy + Math.sin(t * 2.4 + x * 0.05) * 4); ctx.lineTo(X0 + W, Y0 + H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 29) ctx.lineTo(X0 + x, Y0 + wy + Math.sin(t * 2.4 + x * 0.05) * 4); ctx.stroke();
      if (f && f.t > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (const r of [14, 26]) { ctx.beginPath(); ctx.ellipse(X0 + f.x, Y0 + wy + 6, r + Math.sin(t * 14) * 3, r * 0.3, 0, 0, 7); ctx.stroke(); } txt('!', X0 + f.x, Y0 + wy - 16, 22, '#d9463b', 'center'); }
      for (const [p, s] of byY(ps, d)) if (s.out) { const x = X0 + s.x; wobRect(x - 22, Y0 + wy + 2, 44, 10, 741, 1); fillStroke('#a8763a', 3); drawBlob(x, Y0 + wy + 4, 28, p.char, {}); }
    });
  });
  panel(X0 + 10, Y0 + 10, 150, 34, PAPER, 742); txt(d.lobby ? 'WARM UP' : `ROUND ${d.round || 1} / ${d.rounds || 2}`, X0 + 85, Y0 + 28, 17, '#e86fa8', 'center');
  strip(ps, (p) => (d.pts && d.pts[p.id]) || 0, (p) => d.pl && d.pl[p.id] && d.pl[p.id].out);
}

export const BIGDRAW4 = { charts: drawCharts, cops: drawCops, tanks: drawTanks, extras: drawExtras, balloons: drawBalloons };
