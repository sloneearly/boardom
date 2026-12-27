// BOARDOM big minigames, fourth batch (tv_big4.js draws them). The TV runs the game, every phone is a gamepad.
//   KING OF THE CHARTS          a stepped stage that tips toward the heavy side. Points on the top step
//   COPS AND ROBBERS            two teams. Robbers grab cash, cops tag them into jail, and they swap at half time
//   PROP TANKS                  toy tanks in a crate maze. Shots bounce off two walls
//   NIGHT OF THE LIVING EXTRAS  zombie extras in waves. Go down and stay down, and you join them
//   BALLOON BRAWL               three balloons each. Land on a rival's balloons to pop them
import { tick, sleep, sfx, say, onInput, shuffle, did } from './game.js?v=12271139';
import { pads, tell, quip, sliced, lenOf, clamp, one, zero, labelsOf } from './biggames.js?v=12271139';
import { FIELD, dist, aim, input } from './biggames2.js?v=12271139';

const { W, H } = FIELD;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const twoTeams = (ps, o) => o.teams || [ps.filter((_, i) => i % 2 === 0).map((p) => p.id), ps.filter((_, i) => i % 2).map((p) => p.id)];
// two blobs that overlap are pushed apart. Returns the direction from a to b, or null when they do not touch
const apart = (a, b, R) => { const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= R * 2 || dd < 0.01) return null; const nx = dx / dd, ny = dy / dd, push = (R * 2 - dd) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; return [nx, ny]; };

// ---------------------------------------------------------------- KING OF THE CHARTS
export const CHARTS = { CX: W / 2, CY: H / 2, R: [208, 132, 60], RAD: 19 };
const charts = {
  id: 'charts', name: 'KING OF THE CHARTS', tag: 'KING', color: '#d9a21b', min: 2, duel: true, big: true,
  desc: ['Whoever is nearest the middle of the top step wears the crown and scores.', 'Shove them off it. The stage tips toward the crowded side. Hold the button to dig in.'],
  async run(d, ps, o) {
    const { CX, CY, R, RAD } = CHARTS, dur = lenOf(o, 55000, 20000), real = !o.lobby && !o.practice;
    const I = pads(ps, { title: 'KING OF THE CHARTS', btn: 'SHOVE' }, o), P = d.pl = {}, pts = d.pts = zero(ps);
    Object.assign(d, { duration: dur, left: dur, lobby: !!o.lobby, top: R[2], tilt: [0, 0], triple: false, king: null });
    const spawn = (s, a) => Object.assign(s, { x: CX + Math.cos(a) * 172, y: CY + Math.sin(a) * 172, vx: 0, vy: 0, out: 0, safe: 1.2 });
    ps.forEach((p, i) => { const s = P[p.id] = { fx: 1, fy: 0, cd: 0, shove: 0, heavy: false, hold: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; spawn(s, (i / ps.length) * 6.283); });
    let now = 0, said = false;
    const step = (dt) => {
      d.top = o.lobby ? R[2] : R[2] - 20 * clamp(now / dur / 0.75, 0, 1); // the top step gets smaller
      d.triple = real && dur - now < 20000;
      if (d.triple && !said) { said = true; sfx('bell'); quip('The crown pays triple from here to the end.'); }
      // the stage tips toward where the weight is, and everybody on it slides that way
      let tx = 0, ty = 0, n = 0;
      for (const p of ps) { const s = P[p.id]; if (s.out > 0) continue; tx += (s.x - CX) / R[0]; ty += (s.y - CY) / R[0]; n++; }
      d.tilt = n ? [tx / n, ty / n] : [0, 0];
      // one crown: the blob on the top step that is nearest the middle
      const king = ps.filter((p) => P[p.id].out <= 0 && Math.hypot(P[p.id].x - CX, P[p.id].y - CY) < d.top).sort((a, b) => Math.hypot(P[a.id].x - CX, P[a.id].y - CY) - Math.hypot(P[b.id].x - CX, P[b.id].y - CY))[0] || null;
      if (king && d.king !== king.id) { did(king, 'WORE THE CROWN'); sfx('coin'); tell(king, { buzz: 30, flash: '#ffd23f', msg: 'You have the crown.' }); }
      d.king = king ? king.id : null; if (king) pts[king.id] += dt * (d.triple ? 3 : 1);
      const kg = king ? P[king.id] : null;
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt; s.shove -= dt; s.safe -= dt;
        if (s.out > 0) { s.out -= dt; if (s.out <= 0) { spawn(s, Math.random() * 6.283); tell(p, { off: 0, msg: 'Back on.' }); } continue; }
        const [ix, iy, press, held] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt; if (ai.t <= 0) { ai.t = 0.35; ai.jx = (Math.random() - 0.5) * 0.7; ai.jy = (Math.random() - 0.5) * 0.7; }
          const near = ps.map((q) => P[q.id]).filter((q) => q !== s && q.out <= 0).sort((a, b) => dist(a, s) - dist(b, s))[0], nd = near ? dist(near, s) : 999, onTop = Math.hypot(s.x - CX, s.y - CY) < d.top;
          let [ax, ay] = aim(s, CX, CY);
          if (kg === s) { if (near && nd < 70) [ax, ay] = aim(s, near.x, near.y); else if (Math.hypot(s.x - CX, s.y - CY) < 8) ax = ay = 0; } // the king faces whoever is coming
          else if (kg && dist(kg, s) < 150) [ax, ay] = aim(s, kg.x, kg.y); // everybody else goes for the king
          return [clamp(ax + ai.jx, -1, 1) * 0.9, clamp(ay + ai.jy, -1, 1) * 0.9, nd < 46 && s.cd <= 0 && Math.random() < dt * 7, onTop && nd < 60 && s.cd > 0.3 && Math.random() < 0.7];
        });
        s.hold = held ? s.hold + dt : 0; s.heavy = s.hold > 0.22;
        const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
        const k = s.heavy ? 0.4 : 1;
        s.vx += (ix * 820 * k + d.tilt[0] * 300 * k) * dt; s.vy += (iy * 820 * k + d.tilt[1] * 300 * k) * dt;
        if (press && s.cd <= 0) { s.vx += s.fx * 340; s.vy += s.fy * 340; s.cd = 1.1; s.shove = 0.28; sfx('whoosh'); tell(p, { cd: 1.1 }); }
        const f = Math.exp(-3.4 * dt); s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt;
        const r = Math.hypot(s.x - CX, s.y - CY);
        if (r > R[0] + 4) { s.out = 1.5; s.hold = 0; s.heavy = false; sfx('thud'); tell(p, { off: 1, buzz: 80, msg: 'Off the stage.' }); }
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = P[ps[i].id], b = P[ps[j].id]; if (a.out > 0 || b.out > 0) continue;
        const nrm = apart(a, b, RAD); if (!nrm) continue;
        for (const [hit, vic, pv, sgn] of [[a, b, ps[j], 1], [b, a, ps[i], -1]]) if (hit.shove > 0 && vic.safe <= 0) { const w = vic.heavy ? 0.3 : 1; vic.vx += nrm[0] * sgn * 520 * w; vic.vy += nrm[1] * sgn * 520 * w; hit.shove = 0; sfx('hit'); tell(pv, { buzz: 40 }); }
      }
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; sliced(dt, step); return o.lobby && o.done(); }, 16);
    onInput(null);
    const sc = Object.fromEntries(ps.map((p) => [p.id, Math.floor(pts[p.id])]));
    return { scores: sc, labels: labelsOf(ps, (p) => `${plural(sc[p.id], 'pt')} with the crown`) };
  },
};

// ---------------------------------------------------------------- COPS AND ROBBERS
export const COPS = { R: 18, JX: W / 2 - 56, JY: H / 2 - 44, JW: 112, JH: 88, DX: W / 2, DY: H / 2 + 44 };
const cops = {
  id: 'cops', name: 'COPS AND ROBBERS', tag: 'TEAMS', color: '#3f6fd1', min: 2, format: 'teams', big: true,
  desc: ['Robbers grab the cash. Cops tag robbers into jail.', 'A free robber at the jail door lets the crew out. The teams swap at half time.'],
  async run(d, ps, o) {
    const { R, JX, JY, JW, JH, DX, DY } = COPS, dur = lenOf(o, 76000, 24000), teams = twoTeams(ps, o), side = (p) => (teams[0].includes(p.id) ? 0 : 1);
    const I = pads(ps, { title: 'COPS AND ROBBERS', btn: 'DASH' }, o), P = d.pl = {}, bags = d.bags = [];
    Object.assign(d, { teams, score: [0, 0], cash: zero(ps), tags: zero(ps), cop: 0, duration: dur, left: dur, lobby: !!o.lobby, hold: 0, breakAt: -9 });
    const isCop = (p) => side(p) === d.cop, inJail = (x, y, pad = 0) => x > JX - pad && x < JX + JW + pad && y > JY - pad && y < JY + JH + pad;
    const corners = [[60, 50], [W - 60, H - 50], [W - 60, 50], [60, H - 50], [W / 2, 40], [W / 2, H - 40], [60, H / 2], [W - 60, H / 2]];
    const place = () => { // cops by the jail, robbers out at the edges
      let c = 0, r = 0;
      for (const p of ps) { const s = P[p.id]; Object.assign(s, { vx: 0, vy: 0, jail: false, safe: 1.5, dash: 0 }); if (isCop(p)) { const a = (c++ / 4) * 6.283 + 0.6; s.x = DX + Math.cos(a) * 110; s.y = H / 2 + Math.sin(a) * 100; } else { const q = corners[r++ % corners.length]; s.x = q[0]; s.y = q[1]; } }
      for (const p of ps) tell(p, { off: 0, flash: isCop(p) ? '#9ab8ff' : '#ffd23f', msg: isCop(p) ? 'You are a COP. Tag them.' : 'You are a ROBBER. Grab the cash.' });
    };
    const bag = () => { for (let i = 0; i < 30; i++) { const x = 40 + Math.random() * (W - 80), y = 36 + Math.random() * (H - 72); if (!inJail(x, y, 46)) { bags.push({ x, y }); return; } } };
    ps.forEach((p) => { P[p.id] = { x: 0, y: 0, fx: 1, fy: 0, cd: 0, rattle: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    place(); for (let i = 0; i < 4; i++) bag();
    let now = 0, swaps = 0, bagT = 2;
    const halves = o.lobby ? 20000 : dur / 2;
    const freeAll = (to) => { let k = 0; for (const p of ps) { const s = P[p.id]; if (!s.jail) continue; s.jail = false; s.safe = to ? 2.6 : 1.8; if (to) { const q = corners[k++ % corners.length]; s.x = q[0]; s.y = q[1]; } else { s.x = DX - 30 + (k++ % 4) * 20; s.y = DY + 30; } tell(p, { off: 0, buzz: [40, 40, 40], msg: 'You are out. Run.' }); } };
    const step = (dt) => {
      if (d.hold > 0) { d.hold -= dt; return; }
      if (Math.floor(now / halves) > swaps) { // half time: cops become robbers
        swaps++; d.cop = 1 - d.cop; d.hold = 1.4; d.swapAt = now; place(); sfx('whistle'); if (!o.lobby) say(`Swap sides. ${d.cop ? 'Blue' : 'Red'} are the cops now.`); return;
      }
      bagT -= dt; if (bagT <= 0 && bags.length < 5) { bagT = 2.4; bag(); }
      const robbers = ps.filter((p) => !isCop(p)), free = robbers.filter((p) => !P[p.id].jail), copsNow = ps.filter(isCop);
      for (const p of ps) {
        const s = P[p.id], cop = isCop(p); s.cd -= dt; s.dash -= dt; s.safe -= dt; s.rattle -= dt;
        const [ix, iy, press] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt; if (ai.t <= 0) { ai.t = 0.3; ai.jx = (Math.random() - 0.5) * 0.4; ai.jy = (Math.random() - 0.5) * 0.4; }
          let tx = W / 2, ty = H / 2, go = false;
          if (s.jail) return [ai.jx, ai.jy, Math.random() < dt * 0.8, false];
          if (cop) {
            const tgt = free.map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0], guard = copsNow[0] === p && robbers.some((q) => P[q.id].jail) && copsNow.length > 1;
            if (tgt && (!guard || dist(tgt, { x: DX, y: DY }) < 150)) { tx = tgt.x + tgt.vx * 0.25; ty = tgt.y + tgt.vy * 0.25; go = dist(tgt, s) < 100; } else { tx = DX + Math.sin(now / 700) * 60; ty = DY + 46; }
          } else {
            const near = copsNow.map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0], nd = near ? dist(near, s) : 999;
            const rescue = robbers.some((q) => P[q.id].jail) && free.slice().sort((a, b) => dist(P[a.id], { x: DX, y: DY }) - dist(P[b.id], { x: DX, y: DY }))[0] === p;
            const b = bags.slice().sort((a, c) => dist(a, s) - dist(c, s))[0];
            if (rescue) { tx = DX; ty = DY + 14; } else if (b) { tx = b.x; ty = b.y; }
            if (nd < 135 && !(rescue && dist(s, { x: DX, y: DY }) < 70)) { const [ax, ay] = aim(near, s.x, s.y), [bx, by] = aim(s, tx, ty); return [clamp(ax * 0.8 + bx * 0.35 + ai.jx, -1, 1), clamp(ay * 0.8 + by * 0.35 + ai.jy, -1, 1), nd < 60 && s.cd <= 0, false]; }
          }
          const [ax, ay] = aim(s, tx, ty);
          return [clamp(ax + ai.jx, -1, 1) * 0.92, clamp(ay + ai.jy, -1, 1) * 0.92, go && s.cd <= 0 && Math.random() < dt * 5, false];
        });
        const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
        if (s.jail) { // behind bars: pace about, and rattle them
          s.x = clamp(s.x + ix * 70 * dt, JX + 16, JX + JW - 16); s.y = clamp(s.y + iy * 70 * dt, JY + 18, JY + JH - 12);
          if (press && s.rattle <= 0) { s.rattle = 0.5; sfx('rattle'); tell(p, { buzz: 30 }); }
          continue;
        }
        const acc = cop ? 800 : 900; // robbers are a little quicker. Cops need the DASH, or a friend
        s.vx += ix * acc * dt; s.vy += iy * acc * dt;
        if (press && s.cd <= 0) { s.vx += s.fx * 330; s.vy += s.fy * 330; s.cd = cop ? 2.6 : 2; s.dash = 0.3; sfx('whoosh'); tell(p, { cd: s.cd }); }
        const f = Math.exp(-3.6 * dt); s.vx *= f; s.vy *= f; s.x = clamp(s.x + s.vx * dt, R, W - R); s.y = clamp(s.y + s.vy * dt, R, H - R);
        if (inJail(s.x, s.y, R - 4)) { // the jail is a solid box to everyone outside it
          const out = [[s.x - (JX - R + 4), -1, 0], [JX + JW + R - 4 - s.x, 1, 0], [s.y - (JY - R + 4), 0, -1], [JY + JH + R - 4 - s.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
          s.x += out[1] * out[0]; s.y += out[2] * out[0]; if (out[1]) s.vx = 0; else s.vy = 0;
        }
        if (!cop) {
          for (let i = bags.length - 1; i >= 0; i--) if (Math.hypot(bags[i].x - s.x, bags[i].y - s.y) < R + 12) { bags.splice(i, 1); d.cash[p.id]++; d.score[side(p)]++; did(p, 'STOLE SOME CASH'); sfx('coin'); tell(p, { buzz: 15, msg: `${d.cash[p.id]} cash` }); }
          if (robbers.some((q) => P[q.id].jail) && Math.hypot(s.x - DX, s.y - DY) < R + 12) { freeAll(false); d.breakAt = now; sfx('fanfare'); if (!o.lobby) quip(`${p.name} opens the jail!`); }
        }
      }
      // a cop touching a robber sends the robber to jail
      for (const c of copsNow) for (const r of free) {
        const a = P[c.id], b = P[r.id]; if (b.jail || b.safe > 0 || dist(a, b) > R * 2) continue;
        b.jail = true; b.vx = b.vy = 0; b.x = JX + 22 + Math.random() * (JW - 44); b.y = JY + 24 + Math.random() * (JH - 40);
        d.tags[c.id]++; d.score[side(c)]++; sfx('slam'); tell(r, { off: 1, buzz: [80, 40, 80], flash: '#9ab8ff', msg: 'JAIL. Tap to rattle the bars.' }); tell(c, { buzz: 30, msg: `${d.tags[c.id]} tagged` });
        if (!o.lobby) quip(one([`${c.name} books ${r.name}.`, `${r.name} is in the cooler.`, `${c.name} gets ${r.name}.`]));
      }
      if (robbers.length && robbers.every((p) => P[p.id].jail)) { d.score[d.cop] += 2; d.breakAt = now; freeAll(true); sfx('bell'); if (!o.lobby) quip("The jail's full. Two for the cops, and everybody out."); }
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; d.now = el; sliced(dt, step); return o.lobby && o.done(); }, 16);
    onInput(null);
    const [r, b] = d.score, win = r === b ? -1 : r > b ? 0 : 1;
    return { deltas: Object.fromEntries(ps.map((p) => [p.id, win < 0 ? 5 : side(p) === win ? 10 : 2])), labels: labelsOf(ps, (p) => `${side(p) ? 'blue' : 'red'} ${d.score[side(p)]} : ${d.score[1 - side(p)]}, ${d.cash[p.id]} cash, ${plural(d.tags[p.id], 'tag')}`) };
  },
};

// ---------------------------------------------------------------- PROP TANKS
export const TANKS = { COLS: 14, ROWS: 7, CELL: 62, OX: 1, OY: 3, R: 18 };
export const TANK_MAZES = [
  ['..............', '..#....##...#.', '..#.........#.', '.....#..#.....', '.#.........#..', '.#...##....#..', '..............'],
  ['..............', '.##..#..#..##.', '..............', '...#..##..#...', '..............', '.##..#..#..##.', '..............'],
  ['......##......', '.#..........#.', '.#..##..##..#.', '..............', '.#..##..##..#.', '.#..........#.', '......##......'],
];
const TANK_SPOTS = [[0, 0], [13, 6], [13, 0], [0, 6], [0, 3], [13, 3], [4, 0], [9, 6]];
const tanks = {
  id: 'tanks', name: 'PROP TANKS', tag: 'TANKS', color: '#6a8f3a', min: 2, duel: true, big: true,
  desc: ['Toy tanks in a crate maze. Shoot the others.', 'A shot bounces off two walls, and it can come back for you.'],
  async run(d, ps, o) {
    const { COLS, ROWS, CELL, OX, OY, R } = TANKS, dur = lenOf(o, 64000, 22000), real = !o.lobby && !o.practice;
    const I = pads(ps, { title: 'PROP TANKS', btn: 'FIRE' }, o), P = d.pl = {}, kills = d.kills = zero(ps), shells = d.shells = [];
    const order = shuffle([0, 1, 2]);
    Object.assign(d, { duration: dur, left: dur, lobby: !!o.lobby, maze: order[0], booms: [] });
    const wall = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || TANK_MAZES[d.maze][r][c] === '#';
    const wallAt = (x, y) => wall(Math.floor((x - OX) / CELL), Math.floor((y - OY) / CELL));
    const mid = (c, r) => [OX + (c + 0.5) * CELL, OY + (r + 0.5) * CELL];
    const clear = (a, b) => { const n = Math.ceil(dist(a, b) / 12); for (let i = 1; i < n; i++) if (wallAt(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
    const alive = (p) => P[p.id].dead <= 0;
    const spawn = (p, i) => { // as far from the other tanks as it gets
      const s = P[p.id]; let best = TANK_SPOTS[i ?? 0], bd = -1;
      if (i == null) for (const sp of TANK_SPOTS) { const [x, y] = mid(...sp), dd = Math.min(999, ...ps.filter((q) => q !== p && alive(q)).map((q) => Math.hypot(P[q.id].x - x, P[q.id].y - y))); if (dd > bd) { bd = dd; best = sp; } }
      const [x, y] = mid(...best); Object.assign(s, { x, y, a: Math.atan2(H / 2 - y, W / 2 - x), dead: 0, safe: 2.2 }); if (s.ai) s.ai.path = null;
    };
    ps.forEach((p, i) => { P[p.id] = { cd: 0, dead: 0, ai: p.bot ? { t: 0, path: null, jx: 0 } : null }; spawn(p, i % TANK_SPOTS.length); });
    // the next cell on the shortest way from one cell to another
    const route = (c0, r0, c1, r1) => {
      const prev = new Map(), key = (c, r) => r * COLS + c, q = [[c1, r1]]; prev.set(key(c1, r1), null);
      while (q.length) { const [c, r] = q.shift(); if (c === c0 && r === r0) break; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (wall(nc, nr) || prev.has(key(nc, nr))) continue; prev.set(key(nc, nr), [c, r]); q.push([nc, nr]); } }
      return prev.get(key(c0, r0)) || null;
    };
    const boom = (x, y) => { d.booms.push({ x, y, at: now }); if (d.booms.length > 6) d.booms.shift(); };
    let now = 0, half = false;
    const step = (dt) => {
      if (real && !half && now > dur / 2) { // half time: a new maze
        half = true; d.maze = order[1]; shells.length = 0; ps.forEach((p, i) => spawn(p, i % TANK_SPOTS.length)); sfx('slam'); quip('New maze, same grudges.');
      }
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt; s.safe -= dt;
        if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) { spawn(p); tell(p, { off: 0, msg: 'Back in.' }); } continue; }
        const [ix, iy, press] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt;
          const foe = ps.filter((q) => q !== p && alive(q)).map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0];
          if (!foe) return [0, 0, false, false];
          if (ai.t <= 0) { ai.t = 0.35; ai.jx = (Math.random() - 0.5) * 0.3; const c = Math.floor((s.x - OX) / CELL), r = Math.floor((s.y - OY) / CELL); ai.path = route(c, r, Math.floor((foe.x - OX) / CELL), Math.floor((foe.y - OY) / CELL)); }
          const see = clear(s, foe), dd = dist(s, foe);
          const [tx, ty] = see || !ai.path ? [foe.x, foe.y] : mid(...ai.path), [ax, ay] = aim(s, tx, ty);
          const lined = Math.abs(Math.atan2(Math.sin(Math.atan2(foe.y - s.y, foe.x - s.x) - s.a), Math.cos(Math.atan2(foe.y - s.y, foe.x - s.x) - s.a))) < 0.3;
          const k = see && dd < 150 ? 0.25 : 0.85; // close enough: hold the line and shoot
          return [ax * k + ai.jx * (see ? 0 : 1), ay * k, see && lined && s.cd <= 0 && Math.random() < dt * 1.5, false];
        });
        const l = Math.hypot(ix, iy);
        if (l > 0.15) {
          const want = Math.atan2(iy, ix); s.a += clamp(Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)), -5.5 * dt, 5.5 * dt);
          s.x += ix * 150 * dt; s.y += iy * 150 * dt;
        }
        s.x = clamp(s.x, OX + R, OX + COLS * CELL - R); s.y = clamp(s.y, OY + R, OY + ROWS * CELL - R);
        const c0 = Math.floor((s.x - OX) / CELL), r0 = Math.floor((s.y - OY) / CELL); // push out of crates
        for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
          if (!wall(c, r) || c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
          const x0 = OX + c * CELL, y0 = OY + r * CELL, px = clamp(s.x, x0, x0 + CELL), py = clamp(s.y, y0, y0 + CELL), dx = s.x - px, dy = s.y - py, dd = Math.hypot(dx, dy);
          if (dd < R && dd > 0.01) { s.x = px + dx / dd * R; s.y = py + dy / dd * R; }
        }
        if (press && s.cd <= 0 && shells.filter((b) => b.by === p.id).length < 3) {
          const sa = s.a + (s.ai ? (Math.random() - 0.5) * 0.34 : 0); // a bot's aim wanders a little
          s.cd = 0.9; shells.push({ x: s.x + Math.cos(s.a) * (R + 6), y: s.y + Math.sin(s.a) * (R + 6), vx: Math.cos(sa) * 300, vy: Math.sin(sa) * 300, n: 0, by: p.id, age: 0 }); sfx('shoot'); tell(p, { cd: 0.9 });
        }
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = P[ps[i].id], b = P[ps[j].id]; if (a.dead <= 0 && b.dead <= 0) apart(a, b, R); }
      for (let i = shells.length - 1; i >= 0; i--) {
        const b = shells[i]; b.age += dt;
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, out = (x, y) => x < OX || y < OY || x > OX + COLS * CELL || y > OY + ROWS * CELL || wallAt(x, y);
        if (out(nx, ny)) { // bounce: turn back on whichever axis ran into the crate
          const hx = out(nx, b.y), hy = out(b.x, ny); if (hx || !hy) b.vx = -b.vx; if (hy || !hx) b.vy = -b.vy;
          if (++b.n > 2) { boom(b.x, b.y); shells.splice(i, 1); continue; } sfx('wood');
        } else { b.x = nx; b.y = ny; }
        for (const p of ps) {
          const s = P[p.id]; if (s.dead > 0 || s.safe > 0 || Math.hypot(s.x - b.x, s.y - b.y) > R + 5 || (b.by === p.id && b.n === 0 && b.age < 0.4)) continue;
          const by = ps.find((q) => q.id === b.by); s.dead = 2; boom(s.x, s.y); shells.splice(i, 1); sfx('boom');
          if (by && by !== p) { kills[by.id]++; tell(by, { buzz: 30, msg: `${kills[by.id]} hits` }); } else kills[p.id] = Math.max(0, kills[p.id] - 1);
          tell(p, { off: 1, buzz: [90, 40, 90], flash: '#ff8a5a', msg: by === p ? 'Your own shot.' : `${by ? by.name : 'Somebody'} got you.` });
          if (!o.lobby) quip(by === p ? `${p.name} shoots ${p.name}.` : one([`${by.name} pops ${p.name}.`, `${p.name} is scrap.`, `Off the wall and into ${p.name}.`]));
          break;
        }
      }
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; d.now = el; sliced(dt, step); return o.lobby && o.done(); }, 16);
    onInput(null);
    return { scores: { ...kills }, labels: labelsOf(ps, (p) => plural(kills[p.id], 'hit')) };
  },
};

// ---------------------------------------------------------------- NIGHT OF THE LIVING EXTRAS
export const EXTRAS = { R: 17, RANGE: 205 };
const extras = {
  id: 'extras', name: 'NIGHT OF THE LIVING EXTRAS', tag: 'HORDE', color: '#5c8a4a', min: 1, big: true,
  desc: ['Zombie extras walk on in waves. You shoot by yourself. Stay out of reach.', 'Stand on a fallen friend to pick them up. Stay down and you join the extras.'],
  async run(d, ps, o) {
    const { R, RANGE } = EXTRAS, dur = lenOf(o, 72000, 22000), real = !o.lobby && !o.practice;
    const I = pads(ps, { title: 'LIVING EXTRAS', btn: 'DASH' }, o), P = d.pl = {}, pts = d.pts = zero(ps), Z = d.z = [], shots = d.shots = [];
    Object.assign(d, { duration: dur, left: dur, lobby: !!o.lobby, wave: 1, boss: false });
    ps.forEach((p, i) => { const a = (i / ps.length) * 6.283; P[p.id] = { x: W / 2 + Math.cos(a) * 70, y: H / 2 + Math.sin(a) * 60, vx: 0, vy: 0, fx: 1, fy: 0, st: 'up', t: 0, rev: 0, cd: 0, dash: 0, fire: Math.random() * 0.4, safe: 2, bite: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    const up = () => ps.filter((p) => P[p.id].st === 'up');
    const edge = () => { const k = Math.floor(Math.random() * 4), u = Math.random(); return k === 0 ? [u * W, -20] : k === 1 ? [u * W, H + 20] : k === 2 ? [-20, u * H] : [W + 20, u * H]; };
    const down = (p, by) => { const s = P[p.id]; s.st = 'down'; s.t = o.lobby ? 3 : 8; s.rev = 0; s.vx = s.vy = 0; sfx('thud'); tell(p, { off: 1, buzz: [90, 50, 90], flash: '#8bd16a', msg: 'DOWN. A friend can pick you up.' }); if (!o.lobby) quip(by ? `${by.name} bites ${p.name}.` : one([`${p.name} is down.`, `They got ${p.name}.`, `Somebody help ${p.name}.`])); };
    let now = 0, spawnT = 1, over = false;
    const step = (dt) => {
      const wave = d.wave = Math.min(6, 1 + Math.floor(now / 12000));
      if (real && wave >= 5 && !d.boss) { d.boss = true; const [x, y] = edge(); Z.push({ x, y, hp: 22 + ps.length * 5, big: true, hit: 0 }); sfx('haunt'); say('Here comes the big extra.'); }
      spawnT -= dt;
      if (spawnT <= 0 && Z.length < 46) { spawnT = Math.max(0.2, (0.9 - wave * 0.11)) / (0.45 + ps.length * 0.26) * (o.lobby ? 1.8 : 1); const [x, y] = edge(); Z.push({ x, y, hp: wave >= 4 ? 4 : 3, big: false, hit: 0 }); }
      const live = up();
      for (const z of Z) { // every extra shuffles at the nearest living player
        z.hit -= dt; const tgt = live.map((p) => P[p.id]).sort((a, b) => dist(a, z) - dist(b, z))[0]; if (!tgt) continue;
        const [ax, ay] = aim(z, tgt.x, tgt.y), sp = z.big ? 42 : 50 + wave * 6; z.x += ax * sp * dt; z.y += ay * sp * dt;
      }
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt; s.dash -= dt; s.safe -= dt; s.bite -= dt;
        if (s.st === 'down') {
          const helper = live.find((q) => dist(P[q.id], s) < 44);
          s.rev = helper ? s.rev + dt : Math.max(0, s.rev - dt); s.t -= dt;
          if (s.rev >= 1.1 || (o.lobby && s.t <= 0)) { s.st = 'up'; s.safe = 2; if (helper) { pts[helper.id] += 3; tell(helper, { buzz: 30, msg: `Picked up ${p.name}. +3` }); } sfx('respawn'); tell(p, { off: 0, msg: 'Back up.' }); }
          else if (s.t <= 0) { s.st = 'zed'; s.bite = 1; sfx('ghost'); tell(p, { off: 0, flash: '#8bd16a', msg: 'You are an extra now. Bite them. +3 each.' }); }
          continue;
        }
        const zed = s.st === 'zed';
        const [ix, iy, press] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt; if (ai.t <= 0) { ai.t = 0.3; ai.jx = (Math.random() - 0.5) * 0.5; ai.jy = (Math.random() - 0.5) * 0.5; }
          if (zed) { const tgt = live.map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0]; if (!tgt) return [0, 0, false, false]; const [ax, ay] = aim(s, tgt.x, tgt.y); return [ax, ay, dist(tgt, s) < 90 && s.cd <= 0, false]; }
          const hi = ps.indexOf(p), hx = W / 2 + Math.cos(hi * 2.4) * 150, hy = H / 2 + Math.sin(hi * 2.4) * 90; // each bot has its own patch
          let fx = (hx - s.x) / W * 1.6, fy = (hy - s.y) / H * 1.6, close = 999;
          for (const z of Z) { const dd = dist(z, s); if (dd < 150) { fx += (s.x - z.x) / dd * (150 - dd) / 50; fy += (s.y - z.y) / dd * (150 - dd) / 50; } close = Math.min(close, dd); }
          const pal = ps.map((q) => P[q.id]).filter((q) => q.st === 'down' && dist(q, s) < 230).sort((a, b) => dist(a, s) - dist(b, s))[0];
          if (pal && close > 60) { const [ax, ay] = aim(s, pal.x, pal.y); fx += ax * 1.6; fy += ay * 1.6; }
          const l = Math.hypot(fx, fy) || 1;
          return [clamp(fx / l + ai.jx, -1, 1), clamp(fy / l + ai.jy, -1, 1), close < 42 && s.cd <= 0, false];
        });
        const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
        const acc = zed ? 620 : 880; s.vx += ix * acc * dt; s.vy += iy * acc * dt;
        if (press && s.cd <= 0) { s.vx += s.fx * (zed ? 280 : 340); s.vy += s.fy * (zed ? 280 : 340); s.cd = zed ? 2.6 : 2; s.dash = 0.3; sfx('whoosh'); tell(p, { cd: s.cd }); }
        const f = Math.exp(-3.6 * dt); s.vx *= f; s.vy *= f; s.x = clamp(s.x + s.vx * dt, R, W - R); s.y = clamp(s.y + s.vy * dt, R, H - R);
        if (zed) { // one of them now: a touch puts a living player down
          if (s.bite <= 0) for (const q of live) { const v = P[q.id]; if (v.st === 'up' && v.safe <= 0 && dist(v, s) < R * 2) { down(q, p); pts[p.id] += 3; s.bite = 1.5; tell(p, { buzz: 40, msg: `Bit ${q.name}. +3` }); break; } }
          continue;
        }
        s.fire -= dt;
        if (s.fire <= 0) { // the prop gun fires by itself at whatever is closest
          const z = Z.filter((q) => dist(q, s) < RANGE).sort((a, b) => dist(a, s) - dist(b, s))[0];
          if (z) {
            s.fire = 0.5; z.hp--; z.hit = 0.12; shots.push({ x1: s.x, y1: s.y, x2: z.x, y2: z.y, at: now, by: p.id }); if (shots.length > 24) shots.shift();
            if (z.hp <= 0) { Z.splice(Z.indexOf(z), 1); pts[p.id] += z.big ? 8 : 1; sfx(z.big ? 'boom' : 'pop'); if (z.big && !o.lobby) quip(`${p.name} drops the big one.`); }
          }
        }
        if (s.safe <= 0) for (const z of Z) if (dist(z, s) < R + (z.big ? 30 : 14)) { down(p); break; }
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = P[ps[i].id], b = P[ps[j].id]; if (a.st === 'up' && b.st === 'up') apart(a, b, R); }
      if (real && !up().length) over = true;
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; d.now = el; sliced(dt, step); return over || (o.lobby && o.done()); }, 16);
    onInput(null);
    if (real) for (const p of up()) pts[p.id] += 5; // still standing when the director yells cut
    return { scores: { ...pts }, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}${P[p.id].st === 'up' ? ', alive' : P[p.id].st === 'zed' ? ', an extra' : ''}`) };
  },
};

// ---------------------------------------------------------------- BALLOON BRAWL
export const BALLOON = { R: 16, TOP: 72 };
const balloons = {
  id: 'balloons', name: 'BALLOON BRAWL', tag: 'FLAP', color: '#e86fa8', min: 2, duel: true, big: true,
  desc: ['Three balloons each. FLAP to rise. Land on a rival to pop one of theirs.', 'No balloons, and you are in the drink. From the shore you throw darts.'],
  async run(d, ps, o) {
    const { R, TOP } = BALLOON, rounds = o.lobby || o.practice ? 1 : 3, len = lenOf(o, 42000, 22000), real = !o.lobby && !o.practice;
    const I = pads(ps, { title: 'BALLOON BRAWL', btn: 'FLAP' }, o), P = d.pl = {}, pts = d.pts = zero(ps), pops = d.pops = zero(ps), darts = d.darts = [];
    Object.assign(d, { duration: len, left: len, lobby: !!o.lobby, round: 1, rounds, water: H - 26, fish: null });
    const wrapDx = (a, b) => { let dx = b - a; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; return dx; };
    ps.forEach((p) => { P[p.id] = { ai: p.bot ? { t: 0, jx: 0, ty: H * 0.4 } : null }; });
    for (let round = 1; round <= rounds; round++) {
      d.round = round; d.fish = null; darts.length = 0;
      ps.forEach((p, i) => { Object.assign(P[p.id], { x: (i + 0.5) * W / ps.length, y: 120 + (i % 2) * 70, vx: 0, vy: 0, b: 3, out: false, safe: 1.5, cd: 0, dart: 0 }); tell(p, { off: 0, msg: round > 1 ? 'Round 2. Three new balloons.' : '' }); });
      let now = 0, fishT = 5, end = false;
      const flyers = () => ps.filter((p) => !P[p.id].out);
      const pop = (p, by) => { // one balloon gone. The last one drops you in the water
        const s = P[p.id]; if (s.safe > 0 || s.out) return false;
        s.b--; s.safe = 2; sfx('pop'); if (by) { pops[by.id]++; pts[by.id]++; tell(by, { buzz: 20, msg: `${pops[by.id]} popped` }); }
        tell(p, { buzz: 60, flash: '#ffd0e0', msg: s.b > 0 ? `${plural(s.b, 'balloon')} left` : 'No balloons!' });
        if (s.b <= 0 && !o.lobby) quip(by ? `${by.name} pops ${p.name}'s last one.` : `${p.name} is out of balloons.`);
        return true;
      };
      const step = (dt) => {
        d.water = H - 26 - (o.lobby ? 0 : 70 * clamp(now / len, 0, 1)); // the water comes up
        const fl = flyers();
        fishT -= dt;
        if (!d.fish && fishT <= 0 && !o.lobby) { const low = fl.map((p) => P[p.id]).filter((s) => s.y > d.water - 130).sort((a, b) => b.y - a.y)[0]; if (low) { d.fish = { x: low.x, t: 0.9, up: 0 }; sfx('tick'); } fishT = 4.5; }
        if (d.fish) { const f = d.fish; if (f.t > 0) { f.t -= dt; if (f.t <= 0) { f.up = 0.6; sfx('whoosh'); for (const p of fl) { const s = P[p.id]; if (Math.abs(wrapDx(f.x, s.x)) < 36 && s.y > d.water - 125 && pop(p)) s.vy = -260; } } } else { f.up -= dt; if (f.up <= 0) d.fish = null; } }
        for (const p of ps) {
          const s = P[p.id]; s.cd -= dt; s.safe -= dt; s.dart -= dt;
          const [ix, , press] = input(I, p, s, () => {
            const ai = s.ai; ai.t -= dt; if (ai.t <= 0) { ai.t = 0.3; ai.jx = (Math.random() - 0.5) * 0.5; }
            const foe = fl.map((q) => P[q.id]).filter((q) => q !== s).sort((a, b) => Math.abs(wrapDx(s.x, a.x)) - Math.abs(wrapDx(s.x, b.x)))[0];
            if (s.out) { if (!foe) return [0, 0, false, false]; const dx = wrapDx(s.x, foe.x); return [clamp(dx / 40, -1, 1), 0, Math.abs(dx) < 22 && s.dart <= 0, false]; }
            let ty = H * 0.32, mx = ai.jx; // get above the nearest rival, then drop on them
            if (foe) { const dx = wrapDx(s.x, foe.x), hunt = s.safe <= 0 && foe.safe <= 0; mx += hunt ? clamp(dx / 70, -1, 1) : -clamp(dx / 70, -1, 1) * 0.7; if (hunt && Math.abs(dx) < 160) ty = foe.y - 46; } // a bot that was just popped backs off
            ty = clamp(ty, TOP + 30, d.water - 110);
            return [clamp(mx, -1, 1), 0, (s.y > ty || s.vy > 150) && s.cd <= 0 && Math.random() < dt * 14, false];
          });
          if (s.out) { // on the shore: walk along the bottom and throw darts up
            s.x = (s.x + ix * 190 * dt + W) % W; s.y = d.water + 8;
            if (press && s.dart <= 0) { s.dart = 3; darts.push({ x: s.x, y: d.water - 6, vy: -560, by: p.id }); sfx('swish'); tell(p, { cd: 3 }); }
            continue;
          }
          s.vx += ix * 720 * dt; s.vx *= Math.exp(-2.2 * dt);
          s.vy += 520 * (1 + (3 - s.b) * 0.22) * dt;
          if (press && s.cd <= 0 && s.b > 0) { s.vy = Math.max(-300, Math.min(s.vy, 40) - 235); s.cd = 0.16; sfx('hop'); }
          s.x = (s.x + s.vx * dt + W) % W; s.y += s.vy * dt;
          if (s.y < TOP) { s.y = TOP; s.vy = Math.abs(s.vy) * 0.4; }
          if (s.y > d.water - 6) { // splash
            if (o.lobby) { s.b = 3; s.y = d.water - 8; s.vy = -330; s.safe = 1; sfx('land'); }
            else if (s.b > 0) { s.safe = 0; pop(p); s.y = d.water - 8; s.vy = -330; }
            if (s.b <= 0 && !o.lobby) { s.out = true; sfx('thud'); tell(p, { off: 0, buzz: [90, 40, 90], msg: 'On the shore. Throw darts at them.' }); }
          }
        }
        // land on somebody's balloons and one of them pops
        for (let i = 0; i < ps.length; i++) for (let j = 0; j < ps.length; j++) {
          if (i === j) continue; const a = P[ps[i].id], b = P[ps[j].id]; if (a.out || b.out) continue;
          const dx = wrapDx(a.x, b.x), dy = b.y - a.y; if (Math.abs(dx) > 30) continue;
          if (dy > 14 && dy < 50 && a.vy > -40) { if (pop(ps[j], ps[i])) { a.vy = -230; b.vy = Math.max(b.vy, 120); b.vx += (dx >= 0 ? 1 : -1) * 220; } }
          else if (i < j && Math.abs(dy) <= 14) { const sg = dx >= 0 ? 1 : -1; a.vx -= sg * 120; b.vx += sg * 120; }
        }
        for (let i = darts.length - 1; i >= 0; i--) {
          const k = darts[i]; k.vy += 420 * dt; k.y += k.vy * dt;
          const hit = fl.find((p) => Math.abs(wrapDx(k.x, P[p.id].x)) < 20 && Math.abs(P[p.id].y - 18 - k.y) < 24);
          if (hit && pop(hit, ps.find((q) => q.id === k.by))) { darts.splice(i, 1); continue; }
          if (k.y > d.water + 10 || k.y < 0) darts.splice(i, 1);
        }
        if (!o.lobby && flyers().length <= (ps.length > 1 ? 1 : 0)) end = true;
      };
      await tick(len, (dt, el) => { now = el; d.left = len - el; d.now = el; sliced(dt, step); return end || (o.lobby && o.done()); }, 16);
      for (const p of flyers()) if (!o.lobby) { pts[p.id] += 3; tell(p, { msg: 'Still up. +3' }); } // still in the air at the end of the round
      if (round < rounds) { sfx('bell'); say('Round two. Everybody gets three new balloons.'); await sleep(2200); say(''); }
    }
    onInput(null);
    return { scores: { ...pts }, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(pops[p.id], 'pop')}`) };
  },
};

export const BIG4 = [charts, cops, tanks, extras, balloons];
