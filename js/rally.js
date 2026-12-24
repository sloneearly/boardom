// RALLY: tennis on a court taped out in the Backlot. tv_rally.js draws it, the phone screen is in phone_big5.js.
// This one breaks the two-button rule on purpose (Slone's note): a stick to run and four shots.
//   TOPSPIN   safe. A high ball that dips in and kicks up off the ground
//   FLAT      fast and low. The winner. Also the one that hits the net or sails long when you are stretched
//   SLICE     slow and floaty. Skids low and nearly stops when it lands
//   DROP      a short ball just over the net that dies. For when they stand far back
// Two players (a duel, or a room of two): a tiebreak to 5, so 4-4 is sudden death.
// Four players: doubles. A tiebreak to 7, win by 2. Serves go round like a real tiebreak: one, then two each.
// The court runs left to right. Side 0 is the left half (x < 0). y is across the court, z is up.
import { tick, sfx, say, setView, SPEED, onInput } from './game.js?v=12242131';
import { tell, quip, sliced, labelsOf } from './biggames.js?v=12242131';
import { clamp, gauss, emitter, wires } from './kit.js?v=12242131';

export const COURT = { LX: 280, LY: 104, LYD: 134, SVC: 146, NET: 27, REACH: 46, RUN: 250 };
export const SHOTS = [
  { id: 'top', name: 'TOPSPIN', col: '#5bb04a', v: 470, depth: 0.76, g: 820, e: 0.8, f: 0.97, err: 17, clear: 22 },
  { id: 'flat', name: 'FLAT', col: '#e8553a', v: 640, depth: 0.8, g: 620, e: 0.7, f: 0.86, err: 33, clear: 7 },
  { id: 'slice', name: 'SLICE', col: '#4a8fd1', v: 430, depth: 0.68, g: 420, e: 0.5, f: 0.52, err: 19, clear: 10 },
  { id: 'drop', name: 'DROP', col: '#f0c22a', v: 300, depth: 0.2, g: 520, e: 0.4, f: 0.3, err: 20, clear: 9 },
];
// The match clock. When it runs out the point in play is finished and whoever leads has won. Level: the next point wins.
// (Two steady players could go to 15 all and past six minutes on win-by-two alone.)
const CLOCK = 75;
const CALLS = { out: 'OUT!', net: 'NET!', winner: 'WINNER!', ace: 'ACE!', fault: 'FAULT', long: 'LONG!', wide: 'WIDE!', miss: 'TWO BOUNCES!' };

const rally = {
  id: 'rally', name: 'RALLY', tag: 'TENNIS', color: '#5bb04a', min: 2, max: 4, sizes: [2, 4], seats: (n) => (n >= 4 ? 4 : 2), format: (n) => (n >= 4 ? 'teams' : 'ffa'), duel: true, big: true, ring: true,
  desc: ['Tennis. Run with the stick and pick a shot: topspin, flat, slice or drop.', 'Two players: first to 5. Four players: doubles to 7, win by 2. When the clock runs out, whoever leads wins.'],
  async run(d, ps, o) {
    const { LX, LY, LYD, SVC, NET, REACH, RUN } = COURT, dbl = ps.length >= 4, LYc = dbl ? LYD : LY, target = dbl ? 7 : 5;
    const teams = dbl && o.teams ? o.teams : [ps.filter((_, i) => i % 2 === 0).map((p) => p.id), ps.filter((_, i) => i % 2).map((p) => p.id)];
    const sideOf = (p) => (teams[0].includes(p.id) ? 0 : 1), emit = emitter(d), P = d.pl = {};
    const order = dbl ? [0, 0, 1, 1].map((k, i) => ps.find((p) => p.id === teams[i % 2][k])) : [ps[0], ps[1]]; // who serves, in turn
    Object.assign(d, { dbl, teams, score: [0, 0], target, lobby: !!o.lobby, phase: 'ready', server: null, second: false, ball: null, rally: 0, call: null, won: null, LYc, pt: 0, now: 0, shot: null });
    const I = wires(ps, onInput, o);
    ps.forEach((p, i) => {
      const side = sideOf(p), mate = teams[side].indexOf(p.id);
      P[p.id] = { x: (side ? 1 : -1) * 210, y: dbl ? (mate ? 60 : -60) : 0, side, mate, swing: 0, cd: 0, shot: 0, done: true, auto: null, lock: false, vx: 0, vy: 0, hits: 0, wins: 0, ai: p.bot ? { skill: 0.66 + Math.random() * 0.22, tgt: null, seen: -1, wait: 0, jx: 0, jy: 0, shot: 0, pressAt: 0, toss: 0, let: false } : null };
      setView(p, { screen: 'pad', title: 'RALLY', stick: 'RUN + AIM', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, btns: SHOTS.map((s) => [s.name, s.col]), sub: 'Tap a shot when the ball is close.' });
      tell(p, { tag: dbl ? { text: side ? 'BLUE TEAM. RIGHT SIDE' : 'RED TEAM. LEFT SIDE', c: side ? '#4a6fd1' : '#d9463b' } : { text: side ? 'YOU ARE ON THE RIGHT' : 'YOU ARE ON THE LEFT', c: side ? '#4a6fd1' : '#d9463b' } });
    });
    let now = 0, tPh = 0, ballId = 0, serverP = null, recvP = null, half = 1, over = false, endAt = 0, lobbyPt = 0, tossT = 0, lastHitter = null, touched = false;
    const B = () => d.ball;
    const pointNo = () => (o.lobby ? lobbyPt : d.score[0] + d.score[1]);
    const say2 = (line) => { if (!o.lobby) quip(line); };

    // ---- a new point: everybody walks to their mark
    const setUp = (second) => {
      const n = pointNo(), si = n === 0 ? 0 : Math.floor((n + 1) / 2) % order.length;
      serverP = order[si]; const ss = P[serverP.id], sdir = ss.side ? 1 : -1;
      half = n % 2 ? -1 : 1; if (ss.side) half = -half; // deuce court first, from the server's own point of view
      const others = ps.filter((p) => P[p.id].side !== ss.side);
      recvP = dbl ? others[Math.floor(n / 2) % 2 === 0 ? 0 : 1] : others[0];
      for (const p of ps) { const s = P[p.id]; s.lock = false; s.swing = 0; s.cd = 0.3; I.$clear(p); }
      ss.auto = { x: sdir * (LX + 16), y: half * LYc * 0.42 }; ss.lock = true;
      P[recvP.id].auto = { x: -sdir * (LX - 6), y: -half * LYc * 0.5 };
      if (dbl) {
        const mate = ps.find((p) => p !== serverP && P[p.id].side === ss.side), rm = others.find((p) => p !== recvP);
        P[mate.id].auto = { x: sdir * 86, y: -half * LYc * 0.5 }; P[rm.id].auto = { x: -sdir * 118, y: half * LYc * 0.5 };
      }
      Object.assign(d, { phase: 'ready', server: serverP.id, recv: recvP.id, second: !!second, ball: null, rally: 0, half, shot: null });
      tPh = 0; touched = false; lastHitter = null;
      for (const p of ps) tell(p, { off: 0, msg: p === serverP ? (second ? 'SECOND SERVE. Tap a shot to toss.' : 'YOUR SERVE. Tap a shot to toss.') : p === recvP ? 'You receive.' : 'Get ready.', serve: p === serverP ? 1 : 0 });
      const ai = ss.ai; if (ai) { ai.pressAt = 0.9 + Math.random() * 0.8; ai.toss = 0.27 + Math.random() * 0.14; }
    };

    // ---- send the ball from where it is to (tx, ty) so that it clears the net by `need` (or does not, when net is set)
    const launch = (b, tx, ty, sh, v, need, into) => {
      const dist = Math.hypot(tx - b.x, ty - b.y) || 1; let T = dist / v, vz = 0;
      for (let i = 0; i < 60; i++) {
        vz = (0.5 * sh.g * T * T - b.z) / T;
        const vx = (tx - b.x) / T, tn = (0 - b.x) / (vx || 1e-6), zn = b.z + vz * tn - 0.5 * sh.g * tn * tn;
        if (into || tn <= 0 || tn >= T || zn >= need) break;
        T += 0.025;
      }
      if (into) { // a ball meant for the tape: flatten it until it does hit
        for (let i = 0; i < 40; i++) { const vx = (tx - b.x) / T, tn = (0 - b.x) / (vx || 1e-6), zn = b.z + vz * tn - 0.5 * sh.g * tn * tn; if (zn < NET - 5) break; vz -= 14; }
      }
      b.vx = (tx - b.x) / T; b.vy = (ty - b.y) / T; b.vz = vz; b.g = sh.g; b.e = sh.e; b.f = sh.f; b.tx = tx; b.ty = ty;
    };

    const serveHit = (q, shotIdx) => {
      const s = P[serverP.id], b = B(), sh = SHOTS[shotIdx] || SHOTS[1], dir = s.side ? -1 : 1, inp = I[serverP.id];
      const perfect = q > 0.82, second = d.second;
      // a flat first serve hit badly goes into the net. A second serve is always a safe one.
      const fault = !second && !o.lobby && sh.id === 'flat' && q < 0.3 && Math.random() < 0.7;
      const v = second ? 400 : sh.id === 'flat' ? 500 + q * 300 : sh.id === 'top' ? 440 + q * 150 : sh.id === 'slice' ? 420 + q * 140 : 300;
      const aim = s.ai ? (Math.random() - 0.5) * 1.4 : clamp(inp.y, -1, 1);
      const boxY = -half; // the box across the court from where the server stands
      const ty = boxY * (LY * 0.5 + aim * boxY * LY * 0.34), tx = dir * (SVC * (sh.id === 'drop' ? 0.45 : 0.78) + gauss() * 6);
      b.z = Math.max(b.z, 58); b.live = true; b.toss = false; b.serve = true; b.last = s.side; b.bounces = 0; b.spin = shotIdx; b.id = ++ballId; b.boxY = boxY; b.hitAt = now;
      launch(b, tx, clamp(ty, -LY + 8, LY - 8), { ...sh, g: 900, e: sh.id === 'top' ? 0.78 : 0.62, f: 0.86 }, v, NET + 8, fault);
      s.swing = 0.34; s.shot = shotIdx; s.done = true; s.cd = 0.5; s.lock = false; lastHitter = serverP;
      d.phase = 'live'; d.shot = { i: shotIdx, pid: serverP.id, at: now };
      emit('hit', { x: b.x, y: b.y, z: b.z, shot: shotIdx, pid: serverP.id, serve: 1, perfect }); sfx(perfect ? 'smash' : 'hit');
      tell(serverP, { buzz: perfect ? [30, 30, 30] : 20, msg: perfect ? 'PERFECT SERVE!' : second ? 'Second serve.' : 'Served.', serve: 0 });
    };

    const hit = (p, s, shotIdx, bd) => {
      const b = B(), sh = SHOTS[shotIdx], dir = s.side ? -1 : 1, inp = I[p.id], stretch = clamp((bd - 14) / (REACH - 14)), smash = b.z > 62 && sh.id === 'flat', low = b.z < 12;
      let ax, ay, hasAim;
      if (s.ai) { ax = s.ai.ax; ay = s.ai.ay; hasAim = true; } else { ax = inp.x; ay = inp.y; hasAim = Math.abs(ay) > 0.25; }
      let depth = sh.id === 'drop' ? 0.2 + Math.max(0, ax * dir) * 0.1 : sh.depth + clamp(ax * dir, -1, 1) * 0.13;
      let tx = dir * LX * depth, ty = hasAim ? clamp(ay, -1, 1) * LYc * 0.84 : clamp(b.y * 0.3 + gauss() * 22, -LYc * 0.6, LYc * 0.6);
      const err = sh.err * (0.3 + stretch * 1.3) * (smash ? 0.7 : 1);
      tx += gauss() * err * 1.15; ty += gauss() * err;
      // the risky shots can find the tape: a flat ball dug out low or at full stretch, a drop shot from way back
      const risk = o.lobby ? 0 : sh.id === 'flat' ? 0.02 + stretch * 0.16 + (low ? 0.07 : 0) : sh.id === 'drop' ? 0.02 + clamp((Math.abs(b.x) - 150) / 130) * 0.2 + stretch * 0.1 : stretch > 0.9 ? 0.04 : 0;
      const into = Math.random() < risk, v = sh.v * (smash ? 1.3 : 1) * (1 - stretch * 0.12);
      b.z = Math.max(b.z, 9); launch(b, tx, ty, sh, v, NET + sh.clear + (low ? 3 : 0), into);
      b.live = true; b.serve = false; b.last = s.side; b.bounces = 0; b.spin = shotIdx; b.id = ++ballId; b.hitAt = now;
      s.done = true; s.hits++; d.rally++; lastHitter = p; touched = true;
      d.shot = { i: shotIdx, pid: p.id, at: now };
      emit('hit', { x: b.x, y: b.y, z: b.z, shot: shotIdx, pid: p.id, smash, stretch }); sfx(smash ? 'smash' : 'hit');
      tell(p, { buzz: smash ? [20, 20, 40] : 15, msg: sh.name + (smash ? ' SMASH!' : '') });
      if (d.rally === 8) say2('Eight shots. Somebody miss.'); if (d.rally === 16) say2('Sixteen. I am getting dizzy.');
    };

    // ---- the point is over
    const award = (side, why) => {
      if (d.phase === 'over') return;
      const b = B(); if (b) b.live = false;
      d.phase = 'over'; tPh = 0;
      if (why === 'fault') { d.call = { text: CALLS.fault, side: -1, why, at: now }; emit('call', { why, side: -1 }); sfx('whistle'); for (const p of ps) tell(p, { msg: p === serverP ? 'Fault. Second serve.' : 'Fault.' }); return; }
      if (!o.lobby) d.score[side]++; else lobbyPt++;
      const text = CALLS[why] || 'POINT';
      d.call = { text, side, why, at: now, by: lastHitter ? lastHitter.id : null };
      emit('call', { why, side, x: b ? b.x : 0, y: b ? b.y : 0 });
      sfx(why === 'winner' || why === 'ace' || why === 'miss' ? 'clap' : 'aww'); if (why === 'ace') sfx('fanfare');
      for (const p of ps) { const mine = P[p.id].side === side; if (mine) P[p.id].wins++; tell(p, { msg: mine ? 'YOUR POINT. ' + text : text + ' Their point.', buzz: mine ? [40, 40, 40] : 90, flash: mine ? '#5bb04a' : '#d9463b' }); }
      if (o.lobby) return;
      const [a, c] = d.score, lead = Math.abs(a - c), top = Math.max(a, c);
      const late = now >= CLOCK;
      if ((top >= target && (!dbl || lead >= 2)) || (late && lead)) { d.won = a > c ? 0 : 1; over = true; endAt = now + 3200; emit('match', { side: d.won }); sfx('fanfare'); say(''); return; }
      const names = (sd) => (dbl ? (sd ? 'Blue' : 'Red') : ps.find((p) => P[p.id].side === sd).name);
      if (late) { emit('slam', { text: 'TIME!', sub: 'Next point wins' }); say(`${a} all and the clock is out. Next point wins.`); }
      else if (!dbl && a === 4 && c === 4) { emit('slam', { text: 'SUDDEN DEATH', sub: 'Next point wins' }); say('Four all. Next point wins.'); }
      else if (dbl && a === c && a >= 6) { emit('slam', { text: `${a} ALL`, sub: 'Win by two' }); say2(`${a} all. Somebody has to win by two.`); }
      else if (top >= target - 1 && (!dbl || lead >= 1) && a !== c) { emit('slam', { text: 'MATCH POINT', sub: names(a > c ? 0 : 1) }); say2(`Match point, ${names(a > c ? 0 : 1)}.`); }
      else say2(why === 'ace' ? 'Ace. Nobody touched it.' : why === 'net' ? 'Net.' : why === 'out' || why === 'long' || why === 'wide' ? 'Out.' : `${a}, ${c}.`);
    };

    // ---- where a bot should stand to meet the ball: a little after its first bounce on the bot's side
    const predict = (side) => {
      const b = B(); if (!b || !b.live) return null;
      let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz, n = b.bounces, tB = -1; const h = 1 / 60;
      for (let tt = 0; tt < 3; tt += h) {
        vz -= b.g * h; x += vx * h; y += vy * h; z += vz * h;
        if (z <= 0) { z = 0; vz = -vz * b.e; vx *= b.f; vy *= b.f; n++; if (n === 1) { tB = tt; const mine = side ? x > 0 : x < 0, inn = Math.abs(x) <= LX + 6 && Math.abs(y) <= LYc + 6 && (!b.serve || Math.abs(x) <= SVC + 6); if (!mine) return null; if (!inn && b.bounces === 0) return { x, y, out: true }; } else return { x, y, late: true }; }
        if (tB >= 0 && tt - tB > (b.spin === 3 ? 0.1 : b.spin === 2 ? 0.16 : 0.24)) return { x, y };
      }
      return { x, y };
    };

    const step = (dt) => {
      now += dt * 1000; d.now = now; tPh += dt;
      const b = B();
      // ---- players
      for (const p of ps) {
        const s = P[p.id], dir = s.side ? -1 : 1, inp = I[p.id]; s.swing -= dt; s.cd -= dt;
        let ix = 0, iy = 0, press = -1;
        if (s.ai) {
          const ai = s.ai; ai.wait -= dt;
          if (d.phase === 'live' && b && b.live && b.last !== s.side) {
            if (ai.seen !== b.id) { ai.seen = b.id; ai.wait = 0.14 + Math.random() * 0.5 * (1.1 - ai.skill); ai.tgt = null; ai.let = false; ai.jx = gauss() * 12 * (1.3 - ai.skill); ai.jy = gauss() * 12 * (1.3 - ai.skill); }
            if (ai.wait <= 0 && !ai.tgt) {
              const pr = predict(s.side);
              if (pr && pr.out && Math.random() < 0.75) ai.let = true; // that one is going out. Leave it
              // doubles: the ball belongs to whoever is nearer to where it will be
              const mate = dbl ? ps.find((q) => q !== p && P[q.id].side === s.side) : null, mine = !pr || !mate || Math.hypot(pr.x - s.x, pr.y - s.y) <= Math.hypot(pr.x - P[mate.id].x, pr.y - P[mate.id].y) + (P[mate.id].ai ? 0 : 30);
              ai.tgt = pr && mine ? { x: pr.x + ai.jx - dir * 8, y: pr.y + ai.jy } : { x: s.x, y: s.y, idle: true };
              const opp = ps.filter((q) => P[q.id].side !== s.side).map((q) => P[q.id]), far = opp.every((q) => Math.abs(q.x) > 190);
              const r = Math.random(); ai.shot = far && r < 0.22 ? 3 : r < 0.5 ? 0 : r < 0.78 ? 1 : 2;
              const oy = opp.reduce((a, q) => a + q.y, 0) / opp.length; ai.ay = clamp((oy > 0 ? -1 : 1) * (0.35 + Math.random() * 0.55) + gauss() * 0.15, -1, 1); ai.ax = dir * (Math.random() - 0.3) * 0.8;
            }
            if (ai.tgt && !ai.tgt.idle) {
              const dx = ai.tgt.x - s.x, dy = ai.tgt.y - s.y, l = Math.hypot(dx, dy); if (l > 5) { ix = dx / l * ai.skill; iy = dy / l * ai.skill; }
              const bd = Math.hypot(b.x - s.x, b.y - s.y);
              if (!ai.let && s.cd <= 0 && bd < REACH * 0.8 && b.z < 86 && (b.bounces >= 1 || (Math.abs(s.x) < 130 && b.z > 16 && !b.serve)) && Math.random() < 0.3 + ai.skill * 0.6) press = ai.shot;
            }
          } else if (d.phase === 'live' || d.phase === 'over') { // go home: the middle of the back of your own patch
            const hx = -dir * (dbl && s.mate ? 120 : 215), hy = dbl ? (s.mate ? 1 : -1) * 58 * (s.side ? -1 : 1) : 0, dx = hx - s.x, dy = hy - s.y, l = Math.hypot(dx, dy); if (l > 12 && !s.auto) { ix = dx / l * 0.7; iy = dy / l * 0.7; }
          }
          if (p === serverP && d.phase === 'ready' && !s.auto && tPh > ai.pressAt) press = Math.random() < 0.55 ? 1 : Math.random() < 0.6 ? 0 : 2;
          if (p === serverP && d.phase === 'toss' && tossT >= ai.toss) press = ai.shot = Math.random() < 0.6 ? 1 : 0;
        } else { ix = inp.x; iy = inp.y; press = I.$hit(p); }
        // walking to a mark before the serve
        if (s.auto) { const dx = s.auto.x - s.x, dy = s.auto.y - s.y, l = Math.hypot(dx, dy); if (l < 7) { s.x = s.auto.x; s.y = s.auto.y; s.auto = null; ix = iy = 0; } else { ix = dx / l * 1.5; iy = dy / l * 1.5; } }
        else if (s.lock) ix = iy = 0;
        const sp = RUN * (s.swing > 0.06 ? 0.55 : 1);
        s.vx += (ix * sp - s.vx) * Math.min(1, dt * 14); s.vy += (iy * sp * 0.86 - s.vy) * Math.min(1, dt * 14);
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (!s.auto) { s.x = s.side ? clamp(s.x, 14, LX + 78) : clamp(s.x, -LX - 78, -14); s.y = clamp(s.y, -LYc - 46, LYc + 46); }
        // the buttons
        if (press >= 0 && press < 4 && !s.auto) {
          if (p === serverP && d.phase === 'ready') { if (tPh > 0.25) { d.phase = 'toss'; tossT = 0; d.ball = { x: s.x + dir * 12, y: s.y, z: 44, vx: 0, vy: 0, vz: 300, g: 900, e: 0.5, f: 0.6, live: false, toss: true, last: s.side, bounces: 0, spin: press, id: ++ballId, serve: true }; sfx('swish'); tell(p, { msg: 'Tap again at the TOP of the toss.' }); emit('toss', { pid: p.id }); } }
          else if (p === serverP && d.phase === 'toss') { if (tossT > 0.08) serveHit(clamp(1 - Math.abs(tossT - 0.333) / 0.3), press); }
          else if (s.cd <= 0 && d.phase !== 'ready' && d.phase !== 'toss') { s.swing = 0.36; s.cd = 0.62; s.shot = press; s.done = false; s.best = 999; sfx('swish'); tell(p, { cd: 0.62 }); emit('swing', { pid: p.id }); }
        }
        // a swing meets the ball if the ball is in reach while the racket is moving
        if (!s.done && s.swing > 0.05 && b && b.live && d.phase === 'live' && b.last !== s.side && (s.side ? b.x > -8 : b.x < 8) && !(b.serve && b.bounces === 0) && b.z < 96) {
          // the racket meets the ball where the ball passes closest, so standing in the right place is what makes a clean shot
          const bd = Math.hypot(b.x - s.x, b.y - s.y);
          if (bd < REACH) { if (bd < s.best - 0.5 && s.swing > 0.09) s.best = bd; else hit(p, s, s.shot, Math.min(bd, s.best)); }
        }
        if (s.swing <= 0 && !s.done) { s.done = true; if (!s.ai && d.phase === 'live') tell(p, { msg: 'Missed. Get closer to the ball.' }); }
      }
      // ---- the serve
      if (d.phase === 'ready' && !P[serverP.id].auto && tPh > 8) { const s = P[serverP.id], dir = s.side ? -1 : 1; d.phase = 'toss'; tossT = 0; d.ball = { x: s.x + dir * 12, y: s.y, z: 44, vx: 0, vy: 0, vz: 300, g: 900, e: 0.5, f: 0.6, live: false, toss: true, last: s.side, bounces: 0, spin: 0, id: ++ballId, serve: true }; }
      if (d.phase === 'toss') { const tb = B(); tossT += dt; tb.vz -= tb.g * dt; tb.z += tb.vz * dt; if (tb.z < 40 && tb.vz < 0) serveHit(0.15, tb.spin === 1 ? 0 : tb.spin); return; }
      // ---- the ball
      if (b && (d.phase === 'live' || d.phase === 'over')) {
        const px = b.x; b.vz -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.live && px * b.x <= 0 && px !== b.x && Math.abs(b.y) < LYc + 26) { // crossing the net
          const k = px / (px - b.x), zn = b.z - b.vz * dt * (1 - k);
          if (zn < NET) { b.x = px < 0 ? -3 : 3; b.vx *= -0.12; b.vy *= 0.25; b.vz = Math.min(b.vz, 40); b.e = 0.3; emit('net', { y: b.y, z: zn }); sfx('thud'); const serve = b.serve; b.live = false; award(1 - b.last, serve && !d.second ? 'fault' : 'net'); }
          else if (zn < NET + 5) { b.vx *= 0.8; b.vz += 60; emit('cord', { y: b.y }); sfx('tick'); } // clips the tape and drops over
        }
        if (b.z <= 0 && b.vz < 0) {
          b.z = 0; b.vz = -b.vz * b.e; b.vx *= b.f; b.vy *= b.f; b.e *= 0.85; b.bounces++;
          if (Math.abs(b.vz) < 40) b.vz = 0;
          if (b.live) {
            const opp = b.last ? b.x < 0 : b.x > 0, long = Math.abs(b.x) > LX + 3, wide = Math.abs(b.y) > (b.serve ? LY : LYc) + 3, short = b.serve && (Math.abs(b.x) > SVC + 3 || Math.sign(b.y) !== b.boxY);
            if (b.bounces === 1) {
              const good = opp && !long && !wide && !short;
              emit('bounce', { x: b.x, y: b.y, good, spin: b.spin }); sfx(good ? 'roll' : 'thud');
              if (!good) { const serve = b.serve; b.live = false; award(1 - b.last, serve && !d.second ? 'fault' : !opp ? 'net' : long ? 'long' : wide ? 'wide' : 'out'); }
            } else if (b.bounces === 2) { b.live = false; emit('bounce', { x: b.x, y: b.y, good: true, spin: b.spin, second: 1 }); award(b.last, b.serve ? 'ace' : 'winner'); }
          }
        }
        // a ball that landed in and got past everyone is a winner as soon as it is out of reach. One that never landed is out
        if (b.live && b.bounces >= 1 && (Math.abs(b.x) > LX + 120 || Math.abs(b.y) > LYc + 90)) { b.live = false; award(b.last, b.serve ? 'ace' : 'winner'); }
        if (b.live && (Math.abs(b.x) > LX + 330 || Math.abs(b.y) > LYc + 260)) { b.live = false; award(1 - b.last, 'out'); }
        if (!b.live && !b.toss) { const fr = Math.exp(-(b.z <= 0.5 ? 3 : 0.8) * dt); b.vx *= fr; b.vy *= fr; if (b.y < -LYc - 34 && b.vy < 0) { b.vy = -b.vy * 0.4; b.vx *= 0.5; } } // a dead ball slows down, and comes back off the boards
      }
      if (d.phase === 'over' && !over) { const wait = d.call && d.call.why === 'fault' ? 1.3 : o.lobby ? 1.5 : 2.5; if (tPh > wait) { const second = d.call && d.call.why === 'fault'; d.call = null; setUp(second); } }
    };

    setUp(false);
    if (!o.lobby) say(dbl ? 'First team to seven, and you have to win by two.' : "First to five. I'll be in the chair.");
    await tick(o.lobby ? (o.dur || 40000) : 180000, (dt, el) => { sliced(dt, step); d.left = 1; d.duration = 1; d.clock = Math.max(0, Math.ceil(CLOCK - now)); if (o.lobby) return o.done(); return over && now >= endAt; }, 16);
    onInput(null);
    if (d.won == null) d.won = d.score[0] === d.score[1] ? null : d.score[0] > d.score[1] ? 0 : 1; // the long stop: whoever leads
    const sc = Object.fromEntries(ps.map((p) => [p.id, d.score[P[p.id].side] * 10 + (d.won === P[p.id].side ? 500 : 0)]));
    return { scores: sc, labels: labelsOf(ps, (p) => { const s = P[p.id].side; return `${d.won === s ? 'won' : 'lost'} ${d.score[s]} to ${d.score[1 - s]}`; }) };
  },
};
export const RALLY_GAMES = [rally];
