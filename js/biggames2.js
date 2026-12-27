// BOARDOM big minigames, second batch. Same deal as biggames.js: the TV runs the game and draws it
// (tv_big2.js), every phone is a gamepad with one thumb stick and one button.
//   MEATBRAWL     two teams shove a giant meatball into the other team's bowl
//   RED CARPET    every blob unrolls a carpet behind it. Touch a carpet and you are out
//   PUTT LUCK     everybody plays the same mini golf hole at the same time
//   VAULT HEIST   grab chips off the vault floor without getting caught in a flashlight
import { tick, sleep, sfx, onInput, did } from './game.js?v=12270115';
import { pads, tell, bench, quip, sliced, lenOf, clamp, one, zero, labelsOf } from './biggames.js?v=12270115';
import { plural } from './kit.js?v=12270115';

// Every game in this file plays on the same field, in stage coordinates.
export const FIELD = { X0: 40, Y0: 140, W: 870, H: 440 };
const { W, H } = FIELD;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aim = (s, tx, ty) => { const d = Math.hypot(tx - s.x, ty - s.y) || 1; return [(tx - s.x) / d, (ty - s.y) / d]; };
// Reads a player's stick and button, or asks the bot. Returns [x, y, pressedNow, held].
const input = (I, p, s, bot) => { if (s.ai) return bot(); const i = I[p.id], hit = i.hit; i.hit = false; return [i.x, i.y, hit, i.a]; };

// ---------------------------------------------------------------- MEATBRAWL
export const BRAWL = { R: 19, BALL: 30, GOAL: 150, CUT: 96 }; // CUT: the table's corners are cut off, so the meatball cannot get stuck in one
const brawl = {
  id: 'ball', name: 'MEATBRAWL', tag: 'TEAMS', color: '#b5533c', min: 2, format: 'teams', big: true,
  desc: ['Red against blue, and one giant meatball.', 'Shove it into the other team\'s bowl. DASH hits it hard.'],
  async run(d, ps, o) {
    const { R, BALL, GOAL, CUT } = BRAWL, dur = lenOf(o, 60000, 20000), teams = o.teams || [ps.filter((_, i) => i % 2 === 0).map((p) => p.id), ps.filter((_, i) => i % 2).map((p) => p.id)];
    const side = (p) => (teams[0].includes(p.id) ? 0 : 1); // 0 = red, defends the left bowl
    const I = pads(ps, { title: 'MEATBRAWL', btn: 'DASH' }, o), P = d.pl = {}, ball = d.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, spin: 0 };
    d.duration = dur; d.left = dur; d.score = [0, 0]; d.lobby = !!o.lobby; d.teams = teams; d.msg = '';
    let now = 0, freeze = 0, lastHit = -999;
    const kickoff = () => {
      Object.assign(ball, { x: W / 2, y: H / 2, vx: 0, vy: 0 });
      for (const t of [0, 1]) { const mates = ps.filter((p) => side(p) === t); mates.forEach((p, i) => { const s = P[p.id] || (P[p.id] = { ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null, cd: 0, dash: 0, fx: t ? -1 : 1, fy: 0, team: t }); Object.assign(s, { x: t ? W * 0.76 : W * 0.24, y: H * (i + 1) / (mates.length + 1), vx: 0, vy: 0 }); }); }
    };
    kickoff();
    // the tag stays on the pad all game. The bowls are ringed in the colour of the team that guards them,
    // so "the blue bowl" is the one blue defends. AI playtest 1: a player camped the wrong one.
    ps.forEach((p) => tell(p, { msg: side(p) ? 'BLUE TEAM. Score on the left.' : 'RED TEAM. Score on the right.', tag: side(p) ? { text: '<<< BLUE: SCORE LEFT', c: '#4a6fd1' } : { text: 'RED: SCORE RIGHT >>>', c: '#d9463b' } }));
    const step = (dt) => {
      if (freeze > 0) { freeze -= dt; if (freeze <= 0) { kickoff(); d.msg = ''; } return; }
      for (const p of ps) {
        const s = P[p.id], t = s.team, gx = t ? 0 : W; // the bowl this player shoots at
        const [ix, iy, press] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt; if (ai.t <= 0) { ai.t = 0.3; ai.jx = (Math.random() - 0.5) * 0.5; ai.jy = (Math.random() - 0.5) * 0.5; }
          // the nearest bot on a team goes for the ball: get behind it, then push. The others hang back near their own bowl.
          const mates = ps.filter((q) => P[q.id].team === t), chaser = mates.slice().sort((a, b) => dist(P[a.id], ball) - dist(P[b.id], ball))[0] === p;
          let tx, ty, go = false;
          if (chaser) { const [ax, ay] = aim(ball, gx, H / 2), behind = (s.x - ball.x) * ax + (s.y - ball.y) * ay < -8; tx = behind ? ball.x : ball.x - ax * 62; ty = behind ? ball.y : ball.y - ay * 62 + (s.y > ball.y ? 30 : -30) * (behind ? 0 : 1); go = behind && dist(s, ball) < 70; }
          else { tx = (t ? W : 0) + (t ? -1 : 1) * W * 0.2; ty = clamp(ball.y, H * 0.3, H * 0.7); }
          const [ax, ay] = aim(s, tx, ty); return [clamp(ax + ai.jx, -1, 1) * 0.85, clamp(ay + ai.jy, -1, 1) * 0.85, go && s.cd <= 0 && Math.random() < dt * 3, false];
        });
        const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
        s.vx += ix * 860 * dt; s.vy += iy * 860 * dt; s.cd -= dt; s.dash -= dt;
        if (press && s.cd <= 0) { s.vx += s.fx * 330; s.vy += s.fy * 330; s.cd = 1.3; s.dash = 0.3; sfx('whoosh'); tell(p, { cd: 1.3 }); }
        const f = Math.exp(-3.2 * dt); s.vx *= f; s.vy *= f; s.x = clamp(s.x + s.vx * dt, R, W - R); s.y = clamp(s.y + s.vy * dt, R, H - R);
      }
      // blobs push each other apart
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = P[ps[i].id], b = P[ps[j].id], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= R * 2 || dd < 0.01) continue;
        const nx = dx / dd, ny = dy / dd, push = (R * 2 - dd) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel > 0) { a.vx -= nx * rel * 0.9; a.vy -= ny * rel * 0.9; b.vx += nx * rel * 0.9; b.vy += ny * rel * 0.9; }
        if (a.dash > 0) { b.vx += nx * 200; b.vy += ny * 200; } if (b.dash > 0) { a.vx -= nx * 200; a.vy -= ny * 200; }
      }
      // blobs shove the meatball. It is heavy, so it takes most of the push. A dash sends it flying.
      for (const p of ps) {
        const s = P[p.id], dx = ball.x - s.x, dy = ball.y - s.y, dd = Math.hypot(dx, dy); if (dd >= R + BALL || dd < 0.01) continue;
        const nx = dx / dd, ny = dy / dd, pen = R + BALL - dd; ball.x += nx * pen * 0.8; ball.y += ny * pen * 0.8; s.x -= nx * pen * 0.2; s.y -= ny * pen * 0.2;
        const rel = (s.vx - ball.vx) * nx + (s.vy - ball.vy) * ny;
        if (rel > 0) { const k = rel * (s.dash > 0 ? 1.9 : 1.15); ball.vx += nx * k; ball.vy += ny * k; s.vx -= nx * rel * 0.5; s.vy -= ny * rel * 0.5; if (now - lastHit > 140 && rel > 90) { lastHit = now; sfx(s.dash > 0 ? 'bomb' : 'hit'); tell(p, { buzz: 30 }); } }
      }
      const bf = Math.exp(-0.75 * dt); ball.vx *= bf; ball.vy *= bf; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.spin += (ball.vx * dt) / BALL;
      if (ball.y < BALL) { ball.y = BALL; ball.vy = Math.abs(ball.vy) * 0.8; } if (ball.y > H - BALL) { ball.y = H - BALL; ball.vy = -Math.abs(ball.vy) * 0.8; }
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { // the four cut corners: bounce off the diagonal
        const lx = sx > 0 ? ball.x : W - ball.x, ly = sy > 0 ? ball.y : H - ball.y, over = (CUT - lx - ly) / Math.SQRT2 + BALL; if (over <= 0) continue;
        const nx = sx / Math.SQRT2, ny = sy / Math.SQRT2; ball.x += nx * over; ball.y += ny * over; const vn = ball.vx * nx + ball.vy * ny; if (vn < 0) { ball.vx -= 1.8 * vn * nx; ball.vy -= 1.8 * vn * ny; }
      }
      const inGoal = Math.abs(ball.y - H / 2) < GOAL / 2 - 6;
      if (!inGoal) { if (ball.x < BALL) { ball.x = BALL; ball.vx = Math.abs(ball.vx) * 0.8; } if (ball.x > W - BALL) { ball.x = W - BALL; ball.vx = -Math.abs(ball.vx) * 0.8; } }
      else if (ball.x < -BALL * 0.4 || ball.x > W + BALL * 0.4) {
        const t = ball.x < 0 ? 1 : 0; if (!o.lobby) d.score[t]++;
        d.msg = (t ? 'BLUE' : 'RED') + ' SCORES!'; sfx('soup'); freeze = 1.6;
        for (const p of ps) tell(p, { buzz: [60, 40, 120], flash: t ? '#4a6fd1' : '#d9463b', msg: P[p.id].team === t ? 'GOAL!' : 'They scored.' });
        if (!o.lobby) quip(one([`${t ? 'Blue' : 'Red'} drops it in the bowl.`, `${d.score[0]} to ${d.score[1]}.`]));
      }
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; d.now = el; sliced(dt, step); return o.lobby && o.done(); }, 16);
    onInput(null);
    const [r, b2] = d.score, win = r === b2 ? -1 : r > b2 ? 0 : 1;
    return { deltas: Object.fromEntries(ps.map((p) => [p.id, win < 0 ? 5 : side(p) === win ? 10 : 2])), labels: labelsOf(ps, (p) => `${side(p) ? 'blue' : 'red'} ${side(p) ? b2 : r} : ${side(p) ? r : b2}`) };
  },
};

// ---------------------------------------------------------------- RED CARPET
// Playtest 3: the walls now wrap (roll off one side, come back on the other), it turns faster, starts slower and
// tops out lower, and HOP carries you over a wider carpet.
export const CARPET = { CELL: 6, SPEED: 116, TOP: 190, AIR: 0.85, TURN: 6.6 };
const carpet = {
  id: 'cycles', name: 'RED CARPET', tag: 'NERVE', color: '#a8243a', min: 2, duel: true, big: true,
  desc: ['You never stop rolling, and you unroll a carpet behind you.', 'Touch a carpet and you are out. Roll off one side and you come back on the other. HOP jumps a carpet.'],
  async run(d, ps, o) {
    const { CELL, SPEED: V0, TOP, AIR, TURN } = CARPET, COLS = Math.ceil(W / CELL), ROWS = Math.ceil(H / CELL), rounds = o.lobby || o.practice ? 1 : 3, roundMs = lenOf(o, 40000, 20000);
    const I = pads(ps, { title: 'RED CARPET', btn: 'HOP', stick: 'STEER' }, o), P = d.pl = {}, pts = d.pts = zero(ps), life = zero(ps);
    d.rounds = rounds; d.duration = roundMs; d.lobby = !!o.lobby; d.msg = '';
    let grid, stamp, now = 0;
    const wx = (x) => ((x % W) + W) % W, wy = (y) => ((y % H) + H) % H; // the field wraps round at every edge
    const cellAt = (x, y) => Math.min(ROWS - 1, Math.floor(wy(y) / CELL)) * COLS + Math.min(COLS - 1, Math.floor(wx(x) / CELL));
    const taken = (x, y, k) => { const c = cellAt(x, y); return grid[c] >= 0 && !(grid[c] === k && now - stamp[c] < 420); };
    const spawn = (p, i, n, r) => { const a = (i / n) * Math.PI * 2 + r * 0.9, x = W / 2 + Math.cos(a) * W * 0.34, y = H / 2 + Math.sin(a) * H * 0.32; P[p.id] = { x, y, a: a + Math.PI, out: 0, air: 0, cd: 0, trail: [[x, y]], ai: p.bot ? { t: 0, turn: 0 } : null }; };
    const wipe = (k) => { for (let c = 0; c < grid.length; c++) if (grid[c] === k) grid[c] = -1; };
    for (let r = 0; r < rounds; r++) {
      grid = new Int8Array(COLS * ROWS).fill(-1); stamp = new Float64Array(COLS * ROWS); d.round = r + 1; d.left = roundMs; let outN = 0, t0 = now;
      ps.forEach((p, i) => { spawn(p, i, ps.length, r); if (r > 0) I.$show(p); tell(p, { off: 0, msg: r ? 'Round ' + (r + 1) : 'Steer with the stick.' }); });
      if (r > 0) { d.msg = 'ROUND ' + (r + 1); sfx('round'); await sleep(1700, true); d.msg = ''; }
      const step = (dt) => {
        const v = o.lobby ? V0 : Math.min(TOP, V0 + (now - t0) / 1000 * 2);
        ps.forEach((p, k) => {
          const s = P[p.id];
          if (s.out) { s.out += dt; if (o.lobby && s.out > 1.5) { wipe(k); spawn(p, k, ps.length, Math.random() * 7); tell(p, { off: 0, msg: 'Rolling again.' }); } return; }
          const [ix, iy, press] = input(I, p, s, () => {
            // bots feel ahead for carpet and turn toward whichever side has more room
            const ai = s.ai, room = (da) => { for (let q = 14; q < 170; q += 10) if (taken(s.x + Math.cos(s.a + da) * q, s.y + Math.sin(s.a + da) * q, -2)) return q; return 170; };
            ai.t -= dt; if (ai.t <= 0) { ai.t = 0.08 + Math.random() * 0.08; const f = Math.min(room(0), room(0.25), room(-0.25)), l = Math.max(room(-0.8), room(-1.4)), rr = Math.max(room(0.8), room(1.4)); ai.turn = f > 120 ? (Math.random() < 0.06 ? (Math.random() - 0.5) * 1.4 : ai.turn * 0.5) : l > rr ? -1 : 1; ai.hop = f < 30 && l < 44 && rr < 44; }
            const a = s.a + ai.turn * 1.3; return [Math.cos(a), Math.sin(a), ai.hop && s.cd <= 0, false];
          });
          if (Math.hypot(ix, iy) > 0.3) { let da = Math.atan2(iy, ix) - s.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; s.a += clamp(da, -TURN * dt, TURN * dt); }
          s.cd -= dt; s.air -= dt;
          if (press && s.cd <= 0) { s.air = AIR; s.cd = 3; sfx('hop'); tell(p, { cd: 3 }); }
          s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt;
          // off one edge, on at the other. The trail gets a break (null) so the TV does not draw a line across the field
          if (s.x < 0 || s.x >= W || s.y < 0 || s.y >= H) { s.x = wx(s.x); s.y = wy(s.y); s.trail.push(null, [s.x, s.y]); if (!s.ai) sfx('whoosh'); }
          if (s.air <= 0 && taken(s.x, s.y, k)) {
            s.out = 0.001; sfx('crash'); tell(p, { off: 1, buzz: [80, 40, 120], flash: '#a8243a', msg: o.lobby ? 'Tripped! Back in a second.' : r < rounds - 1 ? 'Tripped! Out until the next round.' : 'Tripped! You are out.' });
            if (!o.lobby) { pts[p.id] += outN++; life[p.id] += now; bench(p, r < rounds - 1 ? 'You tripped. Heckle them until the next round.' : 'You tripped. Heckle them.'); quip(one([`${p.name} trips on the carpet.`, `${p.name} is rolled up.`, `Down goes ${p.name}.`])); }
            return;
          }
          // lay carpet under the blob: a fat dot of cells, plus a point for the TV to draw the line through
          for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) { const c = cellAt(s.x + cx * CELL, s.y + cy * CELL); if (grid[c] < 0 || grid[c] === k) { grid[c] = k; stamp[c] = now; } }
          const last = s.trail[s.trail.length - 1]; if (!last || Math.hypot(s.x - last[0], s.y - last[1]) > 7) s.trail.push([s.x, s.y]);
        });
      };
      await tick(roundMs, (dt, el) => { now = t0 + el; d.left = roundMs - el; d.now = now; sliced(dt, step); return o.lobby ? o.done() : ps.filter((p) => !P[p.id].out).length <= 1; }, 16);
      if (!o.lobby) {
        const alive = ps.filter((p) => !P[p.id].out);
        for (const p of alive) { pts[p.id] += outN; life[p.id] += now; } // anyone still rolling shares the top spot
        d.msg = alive.length === 1 ? alive[0].name + ' ROLLS ON' : 'TIME'; sfx('whistle'); await sleep(1500, true); d.msg = '';
      }
    }
    onInput(null);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id] * 1e7 + life[p.id]])), labels: labelsOf(ps, (p) => `${pts[p.id]} pt${pts[p.id] === 1 ? '' : 's'}`) };
  },
};

// ---------------------------------------------------------------- PUTT LUCK
// Seven holes, three of them picked at random each time (playtest 3: the same three every time got old).
// walls: [x, y, w, h]. bumps: [x, y, r] round rubber posts. mill: a wall that slides up and down.
// way: the stops a bot aims for when a wall is between it and the cup, in order. Keep every cup out of the
// bottom right corner: the hole's name sits there.
export const HOLES = [
  { name: 'THE BRICK', tee: [90, 220], cup: [770, 220], walls: [[400, 130, 60, 180]], bumps: [], way: [[430, 70]] },
  { name: 'THE DOGLEG', tee: [90, 350], cup: [770, 90], walls: [[0, 205, 600, 26], [600, 205, 26, 90]], bumps: [[730, 300, 26]], way: [[720, 380], [770, 250]] },
  { name: 'THE WINDMILL', tee: [90, 220], cup: [780, 220], walls: [[250, 0, 26, 150], [250, 290, 26, 150]], bumps: [[620, 120, 28], [620, 320, 28]], mill: { x: 440, w: 26, h: 150 }, way: [] },
  { name: 'THE ZIGZAG', tee: [90, 120], cup: [780, 330], walls: [[260, 0, 26, 300], [520, 140, 26, 300]], bumps: [], way: [[273, 382], [533, 66]] },
  { name: 'THE PINBALL', tee: [90, 220], cup: [790, 220], walls: [], bumps: [[300, 118, 26], [300, 322, 26], [455, 220, 32], [610, 112, 26], [610, 328, 26], [700, 220, 18]], way: [] },
  { name: 'THE ISLAND', tee: [90, 220], cup: [700, 230], walls: [[620, 130, 140, 22], [620, 310, 140, 22], [620, 130, 22, 202]], bumps: [[400, 220, 30]], way: [[700, 70], [840, 70], [840, 230]] },
  { name: 'THE U-TURN', tee: [90, 110], cup: [170, 345], walls: [[0, 210, 640, 24]], bumps: [], way: [[760, 110], [740, 340]] },
];
export const PUTT = { R: 11, CUP: 17, MAX: 640, CHARGE: 1.1 };
const putt = {
  id: 'putt', name: 'PUTT LUCK', tag: 'PRECISION', color: '#3fa34d', min: 2, duel: true, big: true,
  desc: ['Mini golf, everybody at once on the same hole. First in scores most.', 'Aim with the stick. Hold the button for power, let go to hit.'],
  async run(d, ps, o) {
    const { R, CUP, MAX, CHARGE } = PUTT, holeMs = lenOf(o, 20000, 20000), holes = o.lobby || o.practice ? [HOLES[0]] : [...HOLES].sort(() => Math.random() - 0.5).slice(0, 3);
    const I = pads(ps, { title: 'PUTT LUCK', btn: 'HIT', stick: 'AIM' }, o), P = d.pl = {}, pts = d.pts = zero(ps), strokes = zero(ps), PAY = [5, 3, 2, 1];
    d.duration = holeMs; d.lobby = !!o.lobby; d.msg = ''; d.holes = holes.length;
    let now = 0, lastClack = -999;
    const millY = (hl) => H / 2 + Math.sin(now / 1000 * 1.5) * (H / 2 - hl.mill.h / 2 - 8) - hl.mill.h / 2;
    for (let hi = 0; hi < holes.length; hi++) {
      const hl = holes[hi]; d.hole = hi; d.h = hl; d.left = holeMs; let sunk = 0, t0 = now;
      const tee = (p, i) => { P[p.id] = { x: hl.tee[0], y: clamp(hl.tee[1] + (i - (ps.length - 1) / 2) * 26, R + 6, H - R - 6), vx: 0, vy: 0, ax: 1, ay: 0, pow: 0, held: false, in: 0, n: 0, ai: p.bot ? { wait: 0.6 + Math.random() * 1.4, hold: 0, want: 0 } : null }; };
      ps.forEach((p, i) => { tee(p, i); if (hi > 0) I.$show(p); tell(p, { off: 0, msg: hi ? 'Hole ' + (hi + 1) : 'Aim, hold, let go.' }); });
      if (hi > 0) { d.msg = 'HOLE ' + (hi + 1); sfx('round'); await sleep(1600, true); d.msg = ''; }
      const rects = () => (hl.mill ? [...hl.walls, [hl.mill.x, millY(hl), hl.mill.w, hl.mill.h]] : hl.walls);
      const step = (dt) => {
        const walls = rects();
        ps.forEach((p, i) => {
          const s = P[p.id];
          if (s.in) { if (o.lobby && now - s.in > 1300) { tee(p, i); tell(p, { off: 0, msg: 'Again.' }); } return; }
          const still = Math.hypot(s.vx, s.vy) < 10;
          const [ix, iy, , held] = input(I, p, s, () => {
            const ai = s.ai; if (!still) { ai.wait = 0.5 + Math.random() * 1.2; return [s.ax, s.ay, false, false]; }
            if (ai.hold > 0) { ai.hold -= dt; return [s.ax, s.ay, false, ai.hold > 0]; }
            ai.wait -= dt; if (ai.wait > 0) return [s.ax, s.ay, false, false];
            // aim at the cup, or at the next way point if a wall is in the way. Never quite straight.
            const clear = (tx, ty) => { for (let q = 0.05; q < 1; q += 0.05) { const x = s.x + (tx - s.x) * q, y = s.y + (ty - s.y) * q; if (walls.some(([wx, wy, ww, wh]) => x > wx - R && x < wx + ww + R && y > wy - R && y < wy + wh + R)) return false; } return true; };
            let t = hl.cup; if (!clear(t[0], t[1])) t = hl.way.slice().reverse().find((w2) => clear(w2[0], w2[1])) || hl.way[0] || [s.x + 200, H / 2 + (Math.random() - 0.5) * 300];
            const a = Math.atan2(t[1] - s.y, t[0] - s.x) + (Math.random() - 0.5) * 0.3, far = Math.hypot(t[0] - s.x, t[1] - s.y);
            ai.hold = clamp(Math.sqrt(far / 560) * (0.75 + Math.random() * 0.45), 0.15, 1) * CHARGE; return [Math.cos(a), Math.sin(a), false, true];
          });
          if (Math.hypot(ix, iy) > 0.3) { const l = Math.hypot(ix, iy); s.ax = ix / l; s.ay = iy / l; }
          if (still) {
            if (held) { if (!s.held) s.pow = 0; s.pow = Math.min(1, s.pow + dt / CHARGE); }
            else if (s.held && s.pow > 0.04) { const v = (0.14 + 0.86 * s.pow) * MAX; s.vx = s.ax * v; s.vy = s.ay * v; s.pow = 0; s.n++; strokes[p.id]++; sfx('thunk'); tell(p, { buzz: 25, msg: 'Stroke ' + s.n }); }
            else s.pow = 0;
          } else s.pow = 0;
          s.held = held;
          const f = Math.exp(-1.15 * dt); s.vx *= f; s.vy *= f; if (Math.hypot(s.vx, s.vy) < 9) { s.vx = 0; s.vy = 0; }
          s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.x < R) { s.x = R; s.vx = Math.abs(s.vx) * 0.75; } if (s.x > W - R) { s.x = W - R; s.vx = -Math.abs(s.vx) * 0.75; }
          if (s.y < R) { s.y = R; s.vy = Math.abs(s.vy) * 0.75; } if (s.y > H - R) { s.y = H - R; s.vy = -Math.abs(s.vy) * 0.75; }
          for (const [wx, wy, ww, wh] of walls) {
            const qx = clamp(s.x, wx, wx + ww), qy = clamp(s.y, wy, wy + wh), dx = s.x - qx, dy = s.y - qy, dd = Math.hypot(dx, dy); if (dd >= R) continue;
            let nx, ny; if (dd > 0.01) { nx = dx / dd; ny = dy / dd; } else { const l = s.x - wx, r2 = wx + ww - s.x, u = s.y - wy, b = wy + wh - s.y, m = Math.min(l, r2, u, b); nx = m === l ? -1 : m === r2 ? 1 : 0; ny = m === u ? -1 : m === b ? 1 : 0; }
            s.x = qx + nx * (R + 0.5); s.y = qy + ny * (R + 0.5); const vn = s.vx * nx + s.vy * ny; if (vn < 0) { s.vx -= 1.75 * vn * nx; s.vy -= 1.75 * vn * ny; if (now - lastClack > 80) { lastClack = now; sfx('wood'); } }
          }
          for (const [bx, by, br] of hl.bumps) { const dx = s.x - bx, dy = s.y - by, dd = Math.hypot(dx, dy); if (dd >= R + br || dd < 0.01) continue; const nx = dx / dd, ny = dy / dd; s.x = bx + nx * (R + br + 0.5); s.y = by + ny * (R + br + 0.5); const vn = s.vx * nx + s.vy * ny; if (vn < 0) { s.vx -= 2.15 * vn * nx; s.vy -= 2.15 * vn * ny; sfx('pop'); } }
          // the cup: a ball going too fast rolls right over it
          if (Math.hypot(s.x - hl.cup[0], s.y - hl.cup[1]) < CUP && Math.hypot(s.vx, s.vy) < 330) {
            s.in = now; s.vx = s.vy = 0; s.x = hl.cup[0]; s.y = hl.cup[1]; sfx('soup');
            const place = sunk++; if (!o.lobby) { pts[p.id] += PAY[Math.min(place, PAY.length - 1)]; bench(p, 'In the cup! Heckle the rest.'); quip(one([`${p.name} sinks it.`, `${p.name} in ${s.n}.`, `Cup. ${p.name}.`])); }
            tell(p, { off: 1, buzz: [40, 30, 90], flash: '#ffe08a', msg: o.lobby ? 'In the cup!' : `In the cup. +${PAY[Math.min(place, PAY.length - 1)]}` });
          }
        });
        // balls knock each other around
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const a = P[ps[i].id], b = P[ps[j].id]; if (a.in || b.in) continue; const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= R * 2 || dd < 0.01) continue;
          const nx = dx / dd, ny = dy / dd, push = (R * 2 - dd) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel > 0) { a.vx -= nx * rel * 0.95; a.vy -= ny * rel * 0.95; b.vx += nx * rel * 0.95; b.vy += ny * rel * 0.95; if (rel > 60 && now - lastClack > 80) { lastClack = now; sfx('hit'); } }
        }
      };
      await tick(holeMs, (dt, el) => { now = t0 + el; d.left = holeMs - el; d.now = now; for (let left = dt; left > 1e-6; left -= 0.008) step(Math.min(0.008, left)); return o.lobby ? o.done() : ps.every((p) => P[p.id].in); }, 16);
      if (!o.lobby) { d.msg = sunk === ps.length ? 'ALL IN' : 'TIME'; sfx('whistle'); await sleep(1400, true); d.msg = ''; }
    }
    onInput(null);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id] * 1000 - strokes[p.id]])), labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(strokes[p.id], 'stroke')}`) };
  },
};

// ---------------------------------------------------------------- VAULT HEIST
export const HEIST = { R: 17, RANGE: 170, HALF: 0.42 };
const heist = {
  id: 'heist', name: 'VAULT HEIST', tag: 'STEALTH', color: '#2f4f9a', min: 2, duel: true, big: true,
  desc: ['Grab chips off the vault floor. Most chips wins.', 'A flashlight on you makes you drop half. DASH knocks chips out of a rival.'],
  async run(d, ps, o) {
    const { R, RANGE, HALF } = HEIST, dur = lenOf(o, 50000, 20000);
    const I = pads(ps, { title: 'VAULT HEIST', btn: 'DASH' }, o), P = d.pl = {}, chips = d.chips = [], bag = d.bag = zero(ps);
    d.duration = dur; d.left = dur; d.lobby = !!o.lobby; d.msg = '';
    // guards walk a loop of way points and sweep their light from side to side
    const loops = [[[120, 100], [750, 100], [750, 340], [120, 340]], [[435, 60], [435, 380]], [[250, 220], [620, 220]]];
    const guards = d.guards = loops.slice(0, ps.length > 5 ? 3 : 2).map((path, i) => ({ path, k: 0, x: path[0][0], y: path[0][1], a: 0, face: 0, ph: i * 2.1, hot: 0 }));
    ps.forEach((p, i) => { const a = (i / ps.length) * Math.PI * 2; P[p.id] = { x: W / 2 + Math.cos(a) * W * 0.42, y: H / 2 + Math.sin(a) * H * 0.4, vx: 0, vy: 0, fx: 1, fy: 0, cd: 0, dash: 0, stun: 0, safe: 0, ai: p.bot ? { t: 0, tx: W / 2, ty: H / 2, jx: 0, jy: 0 } : null }; });
    let now = 0, chipT = 0, goldT = 9;
    // is this spot inside a flashlight beam? pad widens the beam a little (bots use it to keep their distance)
    const lit = (x, y, pad = 0) => guards.some((g) => { const dx = x - g.x, dy = y - g.y, dd = Math.hypot(dx, dy); if (dd > RANGE + pad) return false; if (dd < 14) return true; let da = Math.atan2(dy, dx) - g.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; return Math.abs(da) < HALF + pad / Math.max(40, dd); });
    const drop = (x, y, v) => chips.push({ x: clamp(x, 24, W - 24), y: clamp(y, 24, H - 24), v, at: now });
    const scatter = (s, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 36 + Math.random() * 44; drop(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 1); } };
    for (let i = 0; i < 14; i++) drop(40 + Math.random() * (W - 80), 40 + Math.random() * (H - 80), 1);
    const step = (dt) => {
      for (const g of guards) {
        const to = g.path[(g.k + 1) % g.path.length], dd = Math.hypot(to[0] - g.x, to[1] - g.y);
        if (dd < 4) g.k = (g.k + 1) % g.path.length; else { g.x += (to[0] - g.x) / dd * 62 * dt; g.y += (to[1] - g.y) / dd * 62 * dt; let da = Math.atan2(to[1] - g.y, to[0] - g.x) - g.face; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; g.face += clamp(da, -2.4 * dt, 2.4 * dt); }
        g.a = g.face + Math.sin(now / 1000 * 1.25 + g.ph) * 0.95; g.hot = Math.max(0, g.hot - dt);
      }
      chipT -= dt; if (chipT <= 0 && chips.filter((c) => c.v === 1).length < 16) { chipT = 0.7; drop(40 + Math.random() * (W - 80), 40 + Math.random() * (H - 80), 1); }
      goldT -= dt; if (goldT <= 0) { goldT = 11; drop(W / 2 + (Math.random() - 0.5) * 240, H / 2 + (Math.random() - 0.5) * 160, 5); sfx('sparkle'); }
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt; s.dash -= dt; s.safe -= dt;
        if (s.stun > 0) { s.stun -= dt; s.vx = s.vy = 0; if (s.stun <= 0) tell(p, { off: 0, msg: 'Go. Quietly.' }); continue; }
        const [ix, iy, press] = input(I, p, s, () => {
          const ai = s.ai; ai.t -= dt;
          if (ai.t <= 0) { ai.t = 0.3; ai.jx = (Math.random() - 0.5) * 0.4; ai.jy = (Math.random() - 0.5) * 0.4; const ok = chips.filter((c) => !lit(c.x, c.y, 34)).sort((a, b) => (dist(a, s) - a.v * 40) - (dist(b, s) - b.v * 40))[0]; if (ok) { ai.tx = ok.x; ai.ty = ok.y; } }
          let [ax, ay] = aim(s, ai.tx, ai.ty); let run = false;
          if (lit(s.x + ax * 34, s.y + ay * 34, 26) || lit(s.x, s.y, 30)) { const g = guards.slice().sort((a, b) => dist(a, s) - dist(b, s))[0]; [ax, ay] = aim(g, s.x, s.y); run = true; } // back out of the light
          return [clamp(ax + ai.jx, -1, 1) * 0.8, clamp(ay + ai.jy, -1, 1) * 0.8, run && s.cd <= 0 && Math.random() < dt * 4, false];
        });
        const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
        s.vx += ix * 900 * dt; s.vy += iy * 900 * dt;
        if (press && s.cd <= 0) { s.vx += s.fx * 360; s.vy += s.fy * 360; s.cd = 2.2; s.dash = 0.3; sfx('whoosh'); tell(p, { cd: 2.2 }); }
        const f = Math.exp(-3.6 * dt); s.vx *= f; s.vy *= f; s.x = clamp(s.x + s.vx * dt, R, W - R); s.y = clamp(s.y + s.vy * dt, R, H - R);
        for (let i = chips.length - 1; i >= 0; i--) { const c = chips[i]; if (now - c.at > 350 && Math.hypot(c.x - s.x, c.y - s.y) < R + 12) { chips.splice(i, 1); bag[p.id] += c.v; did(p, 'GRABBED CHIPS'); sfx('coin'); tell(p, { buzz: 15, msg: `${bag[p.id]} chips` }); } }
        if (s.safe <= 0 && lit(s.x, s.y)) {
          const lose = Math.ceil(bag[p.id] / 2); bag[p.id] -= lose; scatter(s, Math.min(lose, 8)); s.stun = 1.3; s.safe = 3.2; sfx('denied');
          const g = guards.slice().sort((a, b) => dist(a, s) - dist(b, s))[0]; g.hot = 0.8;
          tell(p, { off: 1, buzz: [100, 50, 100], flash: '#ffe08a', msg: lose ? `FREEZE! Dropped ${lose}.` : 'FREEZE!' });
          if (!o.lobby && lose >= 3) quip(one([`${p.name} is caught in the light.`, `Freeze, ${p.name}.`, `${p.name} drops the bag.`]));
        }
      }
      // a dashing blob knocks chips out of whoever it hits
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = P[ps[i].id], b = P[ps[j].id], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= R * 2 || dd < 0.01) continue;
        const nx = dx / dd, ny = dy / dd, push = (R * 2 - dd) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        for (const [hit, vic, pv, sgn] of [[a, b, ps[j], 1], [b, a, ps[i], -1]]) if (hit.dash > 0 && vic.safe <= 0) { vic.vx += nx * sgn * 300; vic.vy += ny * sgn * 300; const n = Math.min(2, bag[pv.id]); if (n) { bag[pv.id] -= n; scatter(vic, n); } vic.safe = 1.2; hit.dash = 0; sfx('hit'); tell(pv, { buzz: 50, msg: n ? `Mugged! Dropped ${n}.` : 'Shoved!' }); }
      }
    };
    await tick(dur, (dt, el) => { now = el; d.left = dur - el; d.now = el; sliced(dt, step); return o.lobby && o.done(); }, 16);
    onInput(null);
    return { scores: { ...bag }, labels: labelsOf(ps, (p) => `${bag[p.id]} chip${bag[p.id] === 1 ? '' : 's'}`) };
  },
};

export const BIG2 = [brawl, carpet, putt, heist];
export { dist, aim, input };
