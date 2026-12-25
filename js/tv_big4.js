// How the fourth batch of big minigames looks on the TV. The rules are in biggames4.js.
import { FIELD } from './biggames2.js?v=12250954';
import { CHARTS, COPS, TANKS, TANK_MAZES, EXTRAS, BALLOON } from './biggames4.js?v=12250954';
import { colorOf, frame, clip, strip, streaks } from './tv_big2.js?v=12250954';
import { ctx, t, INK, PAPER, wobRect, fillStroke, panel, txt, wobText, drawBlob, quiet, still } from './draw.js?v=12250954';
import { actor, react, spark, pop, pow, ring, slam, diff, rose, chg, born, bonk, shake as jolt, glow, vignette } from './show.js?v=12250954';

const { X0, Y0, W, H } = FIELD;
const TEAM = ['#d9463b', '#4a6fd1'];
const byY = (ps, d) => ps.map((p) => [p, d.pl && d.pl[p.id]]).filter((x) => x[1]).sort((a, b) => a[1].y - b[1].y);
const warm = (d, col) => { if (d.lobby) { panel(X0 + 10, Y0 + 10, 150, 34, PAPER, 684); txt('WARM UP', X0 + 85, Y0 + 28, 17, col, 'center'); } };
const tag = (x, y, s, fill = PAPER, col = INK) => { wobRect(x - 15, y - 9, 30, 18, 683, 1); fillStroke(fill, 2.5); txt(s, x, y + 0.5, 13, col, 'center'); };
const blink = (on) => (on && Math.floor(t * 10) % 2 ? 0.5 : 1);

// ---------------------------------------------------------------- KING OF THE CHARTS: three steps, seen from above
let kingAt = -9, breakWordAt = -9;
function drawCharts(d, ps) {
  if (t < kingAt) kingAt = -9;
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
      { const kx = X0 + CX - tilt[0] * 32, ky = Y0 + CY - tilt[1] * 32; glow(kx, ky, top * 1.9, '#fff3a8', 0.3 + 0.08 * Math.sin(t * 3)); for (let i = 0; i < 6; i++) { const a = t * 0.8 + i * 1.047, r = top + 10 + Math.sin(t * 2 + i) * 4, kk = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const rr = (q % 2 ? 0.3 : 1) * (3 + 5 * kk), aa = q * Math.PI / 4; ctx.lineTo(kx + Math.cos(a) * r + Math.cos(aa) * rr, ky + Math.sin(a) * r + Math.sin(aa) * rr); } ctx.fill(); } } // the top spot shines
      if (rose('chtrip', !!d.triple)) { slam('CROWN x3', { size: 70, color: '#ffb02e', y: Y0 + H / 2 - 110, life: 1.1 }); ring(X0 + CX, Y0 + CY, 240, '#ffb02e'); }
      bonk('charts', byY(ps, d).filter((q) => !(q[1].out > 0)).map(([p, s]) => [p.id, X0 + s.x, Y0 + s.y]), 40, (mx, my, a, b) => { const sa = d.pl[a[0]], sb = d.pl[b[0]]; if (!(sa.shove > 0 || sb.shove > 0)) return; pow(mx, my, 62, '#fff4d6'); spark('star', mx, my, 5, { speed: 260 }); jolt(0.1); react('charts:' + (sa.shove > 0 ? b[0] : a[0]), 'shock', 0.4, false); });
      const tl = Math.hypot(tilt[0], tilt[1]);
      if (tl > 0.06) { // an arrow on the floor: this is the way it is tipping
        const a = Math.atan2(tilt[1], tilt[0]), x = X0 + CX + Math.cos(a) * (R[0] - 26), y = Y0 + CY + Math.sin(a) * (R[0] - 26);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -13); ctx.lineTo(-10, 13); ctx.closePath(); fillStroke('#ff8a5a', 3); ctx.restore();
      }
      for (const [p, s] of byY(ps, d)) {
        if (rose('cho' + p.id, s.out > 0)) { const ox = X0 + s.x, oy = Y0 + s.y; pow(ox, oy, 70, colorOf(p)); spark('dust', ox, oy, 8, { size: 9 }); }
        if (s.out > 0) continue;
        const x = X0 + s.x, y = Y0 + s.y;
        if (rose('chk' + p.id, d.king === p.id) && t - kingAt > 1.6) { kingAt = t; pop('NEW KING!', x, y - 66, { color: '#ffd23f', size: 20, life: 1.1 }); spark('star', x, y - 40, 8, { speed: 260 }); ring(x, y, 50, '#ffd23f'); }
        if (rose('chh' + p.id, !!s.heavy)) { ring(x, y + 14, 44, '#17112a', 0.45); spark('dust', x, y + 14, 6, { size: 8 }); }
        if (s.shove > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        if (s.heavy) { ctx.beginPath(); ctx.ellipse(x, y + 15, 27, 11, 0, 0, 7); fillStroke('#17112a', 0); }
        ctx.globalAlpha = blink(s.safe > 0); actor('charts:' + p.id, x, y + 14, s.heavy ? 40 : 36, p.char, { mood: s.shove > 0 ? 'angry' : d.king === p.id ? 'smug' : s.heavy ? 'effort' : '', sy: s.heavy ? 0.9 : 1, sx: s.heavy ? 1.1 : 1 }); ctx.globalAlpha = 1;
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
      // two breaks a second apart stacked two JAILBREAK! words on top of each other: the word only comes back once the last has gone
      if (rose('cpbreak', d.now - d.breakAt < 400)) { ring(X0 + DX, Y0 + DY, 120, '#ffd23f'); if (t - breakWordAt > 1.2) { breakWordAt = t; pop('JAILBREAK!', X0 + JX + JW / 2, Y0 + JY - 30, { color: '#ffd23f', size: 26, life: 1.2 }); } spark('star', X0 + DX, Y0 + DY, 12, { speed: 340 }); jolt(0.3); }
      if (rose('cpswap', d.hold > 0)) { ring(X0 + W / 2, Y0 + H / 2, 380, '#ffd23f', 0.6); ring(X0 + W / 2, Y0 + H / 2, 220, '#fff4d6', 0.6); jolt(0.3); }
      for (const [p, s] of list) {
        // BUSTED! goes under the jail: JAILBREAK! goes over it
        if (rose('cpj' + p.id, !!s.jail)) { pop('BUSTED!', X0 + s.x, Y0 + JY + JH + 16, { color: '#ff5a4a', size: 20, life: 1.1 }); pow(X0 + s.x, Y0 + s.y, 60, '#b9bccb'); jolt(0.2); }
        const dc = diff('cpc' + p.id, (d.cash && d.cash[p.id]) || 0), dt2 = diff('cpt' + p.id, (d.tags && d.tags[p.id]) || 0);
        if (dc > 0 && !s.jail) { spark('coin', X0 + s.x, Y0 + s.y - 20, 5, { speed: 200, dir: -1.57, spread: 1.4 }); pop('+' + dc, X0 + s.x + 22, Y0 + s.y - 46, { color: '#ffd23f', size: 16, life: 0.8 }); react('cops:' + p.id, 'cheer', 0.6, false); }
        if (dt2 > 0) { pow(X0 + s.x, Y0 + s.y - 10, 60, '#7fa8ff', 'TAG'); react('cops:' + p.id, 'cheer', 0.8); }
      }
      for (const [p, s] of list) if (s.jail) actor('cops:' + p.id, X0 + s.x + shake, Y0 + s.y + 12, 30, p.char, { mood: s.rattle > 0 ? 'angry' : 'sad', still: true });
      ctx.strokeStyle = '#b9bccb'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 12; x < JW; x += 14) { ctx.moveTo(jx + x, jy + 2); ctx.lineTo(jx + x, jy + JH - 2); } ctx.stroke();
      for (const [p, s] of list) {
        if (s.jail) continue;
        const x = X0 + s.x, y = Y0 + s.y, isCop = side(p) === cop;
        ctx.beginPath(); ctx.ellipse(x, y + 15, 21, 9, 0, 0, 7); fillStroke(TEAM[side(p)], 0);
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        if (isCop) glow(x, y - 30, 30, Math.floor(t * 5) % 2 ? '#ff5a4a' : '#5a8aff', 0.55); // the light on the cap
        ctx.globalAlpha = blink(s.safe > 0); actor('cops:' + p.id, x, y + 14, 36, p.char, { mood: s.dash > 0 ? (isCop ? 'angry' : 'scared') : '' }); ctx.globalAlpha = 1;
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
      still('tank crates', d.maze || 0, X0, Y0, W, H, () => {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (maze[r][c] !== '#') continue; const x = X0 + OX + c * CELL, y = Y0 + OY + r * CELL;
        wobRect(x + 2, y + 2, CELL - 4, CELL - 4, 721 + r * COLS + c, 1); fillStroke('#b8834a', 4);
        ctx.strokeStyle = 'rgba(42,22,12,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 8, y + 8); ctx.lineTo(x + CELL - 8, y + CELL - 8); ctx.moveTo(x + CELL - 8, y + 8); ctx.lineTo(x + 8, y + CELL - 8); ctx.stroke();
      }
      });
      for (const b of d.shells || []) { ctx.beginPath(); ctx.arc(X0 + b.x, Y0 + b.y, 5.5, 0, 7); fillStroke(b.n ? '#d9463b' : '#2a160c', 2); }
      for (const [p, s] of byY(ps, d)) {
        const x = X0 + s.x, y = Y0 + s.y, col = colorOf(p);
        if (rose('tkd' + p.id, s.dead > 0)) { pow(x, y, 110, '#ffb02e', 'BOOM'); spark('smoke', x, y, 12, { size: 16 }); spark('other', x, y, 12, { color: col, speed: 340, size: 10 }); jolt(0.35); }
        if (s.dead > 0) continue;
        if (rose('tkf' + p.id, (d.shells || []).some((b) => b.by === p.id && b.age < 0.12))) { const mx = x + Math.cos(s.a) * 34, my = y + Math.sin(s.a) * 34; pow(mx, my, 34, '#ffe08a'); spark('smoke', mx, my, 3, { size: 8 }); }
        if (Math.abs(diff('tkx' + p.id, s.x)) + Math.abs(diff('tky' + p.id, s.y)) > 0.5 && Math.random() < 0.35) spark('dust', x - Math.cos(s.a) * 20, y - Math.sin(s.a) * 20, 1, { size: 7, color: 'rgba(160,130,80,' }); // the treads kick up sand
        ctx.globalAlpha = blink(s.safe > 0);
        ctx.save(); ctx.translate(x, y); ctx.rotate(s.a);
        wobRect(-21, -19, 42, 9, 722, 1); fillStroke('#3a3028', 2.5); wobRect(-21, 10, 42, 9, 723, 1); fillStroke('#3a3028', 2.5); // treads
        wobRect(-17, -13, 34, 26, 724, 1); fillStroke(col, 3.5); wobRect(6, -4, 26, 8, 725, 1); fillStroke(col, 3);
        ctx.restore();
        actor('tanks:' + p.id, x, y + 9, 25, p.char, { still: true, lean: 0, mood: s.cd > 0.5 ? 'angry' : '' }); ctx.globalAlpha = 1;
      }
      for (const b of d.booms || []) if (born('tkb' + b.at)) spark('star', X0 + b.x, Y0 + b.y, 5, { speed: 240, color: '#ffb02e' });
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
const zWas = { list: [], at: 0 };
function drawExtras(d, ps) {
  quiet(() => {
    frame('#2b2542', 730);
    clip(() => {
      glow(X0 + W - 90, Y0 + 70, 150, '#fff4d6', 0.16);
      ctx.beginPath(); ctx.arc(X0 + W - 90, Y0 + 70, 38, 0, 7); fillStroke('rgba(255,244,214,.16)', 0); // a prop moon
      for (let i = 0; i < 5; i++) { const fx = ((i * 190 + t * (10 + i * 3)) % (W + 300)) - 150; ctx.fillStyle = 'rgba(220,225,255,.07)'; ctx.beginPath(); ctx.ellipse(X0 + fx, Y0 + 70 + i * 74, 150, 26, 0, 0, 7); ctx.fill(); } // ground fog
      { // an extra that was here a moment ago and is not now has been dealt with
        const now = d.z || [], fresh = t - zWas.at < 0.5 && t >= zWas.at; let gone = 0;
        if (fresh) for (const o of zWas.list) if (!now.some((z) => Math.abs(z.x - o.x) < 34 && Math.abs(z.y - o.y) < 34) && gone++ < 6) { spark('drop', X0 + o.x, Y0 + o.y, o.big ? 30 : 9, { color: '#9bb88a', speed: o.big ? 460 : 240, size: o.big ? 14 : 8 }); if (o.big) { pow(X0 + o.x, Y0 + o.y, 150, '#8bd16a'); jolt(0.5); } }
        zWas.list = now.map((z) => ({ x: z.x, y: z.y, big: z.big })); zWas.at = t;
      }
      if (rose('exboss', !!d.boss)) { slam('THE BIG EXTRA', { size: 64, color: '#8bd16a', y: Y0 + H / 2 - 60, life: 1.3 }); }
      else if (chg('exwave', d.wave || 1) && !d.lobby && (d.wave || 1) > 1) slam('WAVE ' + d.wave, { size: 70, color: '#fff4d6', y: Y0 + H / 2 - 60, life: 0.9, shake: 0.2 });
      for (const s of d.shots || []) if (born('exs' + s.at + s.by)) spark('drop', X0 + s.x2, Y0 + s.y2, 3, { color: '#c8e8b0', speed: 160, size: 6, life: 0.3 });
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 3; for (const [gx, gy] of [[120, 90], [300, 330], [520, 120], [700, 310], [420, 240]]) { ctx.beginPath(); ctx.arc(X0 + gx, Y0 + gy, 16, Math.PI, 0); ctx.lineTo(X0 + gx + 16, Y0 + gy + 20); ctx.lineTo(X0 + gx - 16, Y0 + gy + 20); ctx.closePath(); ctx.stroke(); }
      for (const s of d.shots || []) { const a = ((d.now || 0) - s.at) / 130; if (a < 0 || a > 1) continue; ctx.globalAlpha = 1 - a; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0 + s.x1, Y0 + s.y1 - 6); ctx.lineTo(X0 + s.x2, Y0 + s.y2); ctx.stroke(); ctx.globalAlpha = 1; }
      const list = byY(ps, d).map(([p, s]) => ({ p, s, y: s.y })); for (const z of d.z || []) list.push({ z, y: z.y }); list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        if (it.z) { zombie(X0 + it.z.x, Y0 + it.z.y, it.z.big, it.z.hit); continue; }
        const { p, s } = it, x = X0 + s.x, y = Y0 + s.y;
        if (rose('exd' + p.id, s.st === 'down')) { pow(x, y, 80, '#ff5a4a'); pop('DOWN!', x, y - 50, { color: '#ff5a4a', size: 20 }); jolt(0.25); }
        if (rose('exu' + p.id, s.st === 'up')) { ring(x, y, 60, '#8bd16a'); spark('star', x, y - 20, 8, { speed: 260, color: '#8bd16a' }); pop('UP!', x, y - 50, { color: '#8bd16a', size: 20 }); }
        if (rose('exz' + p.id, s.st === 'zed')) { ring(x, y, 70, '#6fbf4a'); spark('smoke', x, y, 8, { size: 12, color: 'rgba(111,191,74,' }); }
        if (s.st === 'down') { // flat on the floor, with a clock running out and a ring that fills while a friend helps
          ctx.save(); ctx.translate(x, y + 8); ctx.rotate(1.45); drawBlob(0, 14, 32, p.char, { mood: 'ko' }); ctx.restore();
          ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + Math.max(0, s.t / 8) * 6.283); ctx.stroke();
          if (s.rev > 0) { ctx.strokeStyle = '#8bd16a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 33, -Math.PI / 2, -Math.PI / 2 + Math.min(1, s.rev / 1.1) * 6.283); ctx.stroke(); }
          continue;
        }
        if (s.dash > 0) streaks(x, y, s.fx, s.fy, colorOf(p));
        ctx.globalAlpha = blink(s.safe > 0); actor('extras:' + p.id, x, y + 14, 36, p.char, { mood: s.st === 'zed' ? 'dizzy' : (d.z || []).some((z) => Math.hypot(z.x - s.x, z.y - s.y) < (z.big ? 110 : 64)) ? 'scared' : s.dash > 0 ? 'effort' : '' }); ctx.globalAlpha = 1;
        if (s.st === 'zed') { ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(x, y - 4, 20, 0, 7); fillStroke('#6fbf4a', 0); ctx.globalAlpha = 1; tag(x, y - 36, 'ZED', '#6fbf4a'); }
      }
    });
  });
  quiet(() => vignette(0.55, X0, Y0, W, H));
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
      glow(X0 + W - 110, Y0 + 60, 170, '#fff3a8', 0.5); ctx.beginPath(); ctx.arc(X0 + W - 110, Y0 + 60, 34, 0, 7); ctx.fillStyle = '#fff6c8'; ctx.fill(); // the sun
      if (f && rose('blfish', f.t <= 0)) { spark('drop', X0 + f.x, Y0 + wy, 18, { color: '#7fb8f0', speed: 360, dir: -1.57, spread: 1.4, size: 9 }); ring(X0 + f.x, Y0 + wy + 4, 60, '#fff', 0.3); }
      const one = (p, s, x) => { // a flyer: balloons on strings, then the blob
        const y = Y0 + s.y, col = colorOf(p);
        ctx.globalAlpha = blink(s.safe > 0);
        for (let i = 0; i < s.b; i++) { const bx = x + (i - (s.b - 1) / 2) * 17, by = y - 44 - (i % 2) * 7 + Math.sin(t * 3 + i + s.x * 0.01) * 2; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(bx, by + 12); ctx.stroke(); ctx.beginPath(); ctx.ellipse(bx, by, 10, 13, 0, 0, 7); fillStroke(col, 3); }
        actor('bal:' + p.id + ':' + Math.round((x - X0 - s.x) / W), x, y + 14, 32, p.char, { mood: s.b <= 0 ? 'scared' : s.b === 1 ? 'worry' : '', still: true, lean: 0.8, sy: s.b <= 0 ? 1.12 : 1 }); ctx.globalAlpha = 1;
      };
      for (const [p, s] of byY(ps, d)) {
        const x = X0 + s.x, y = Y0 + s.y;
        if (diff('blb' + p.id, s.b || 0) < 0 && !s.out) { pow(x, y - 46, 56, colorOf(p), 'POP'); spark('other', x, y - 46, 8, { color: colorOf(p), speed: 300, size: 7 }); react('bal:' + p.id + ':0', 'shock', 0.6); jolt(0.12); }
        if (rose('blo' + p.id, !!s.out)) { spark('drop', x, Y0 + wy, 24, { color: '#7fb8f0', speed: 420, dir: -1.57, spread: 1.6, size: 10 }); ring(x, Y0 + wy + 4, 70, '#fff', 0.3); pop('SPLASH!', x, Y0 + wy - 44, { color: '#fff', size: 22 }); jolt(0.2); }
      }
      for (const [p, s] of byY(ps, d)) { if (s.out) continue; one(p, s, X0 + s.x); if (s.x < 40) one(p, s, X0 + s.x + W); if (s.x > W - 40) one(p, s, X0 + s.x - W); }
      // the water, then whoever is standing in it
      ctx.fillStyle = '#3f7fd1'; ctx.beginPath(); ctx.moveTo(X0, Y0 + H); ctx.lineTo(X0, Y0 + wy); for (let x = 0; x <= W; x += 29) ctx.lineTo(X0 + x, Y0 + wy + Math.sin(t * 2.4 + x * 0.05) * 4); ctx.lineTo(X0 + W, Y0 + H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 29) ctx.lineTo(X0 + x, Y0 + wy + Math.sin(t * 2.4 + x * 0.05) * 4); ctx.stroke();
      if (f && f.t > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (const r of [14, 26]) { ctx.beginPath(); ctx.ellipse(X0 + f.x, Y0 + wy + 6, r + Math.sin(t * 14) * 3, r * 0.3, 0, 0, 7); ctx.stroke(); } txt('!', X0 + f.x, Y0 + wy - 16, 22, '#d9463b', 'center'); }
      for (const [p, s] of byY(ps, d)) if (s.out) { const x = X0 + s.x; wobRect(x - 22, Y0 + wy + 2, 44, 10, 741, 1); fillStroke('#a8763a', 3); actor('balraft:' + p.id, x, Y0 + wy + 4 + Math.sin(t * 2.4 + x * 0.05) * 3, 28, p.char, { still: true, lean: 0, mood: 'sad' }); }
    });
  });
  panel(X0 + 10, Y0 + 10, 150, 34, PAPER, 742); txt(d.lobby ? 'WARM UP' : `ROUND ${d.round || 1} / ${d.rounds || 3}`, X0 + 85, Y0 + 28, 17, '#e86fa8', 'center');
  strip(ps, (p) => (d.pts && d.pts[p.id]) || 0, (p) => d.pl && d.pl[p.id] && d.pl[p.id].out);
}

export const BIGDRAW4 = { charts: drawCharts, cops: drawCops, tanks: drawTanks, extras: drawExtras, balloons: drawBalloons };
