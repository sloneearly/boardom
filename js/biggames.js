// BOARDOM big minigames: real-time games that last about a minute.
// The TV runs the whole game and draws it (tv_big.js). Every phone is a gamepad: one thumb stick and one button.
// In the ready-up lobby (o.lobby) the game runs with nothing at stake until o.done() says everyone is ready.
import { tick, sleep, sfx, say, setView, waitView, onInput, cast, SPEED } from './game.js?v=12221622';
import { TRACK, trackSpot } from './track.js?v=12221622';
export { TRACK };

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const labelsOf = (ps, fn) => Object.fromEntries(ps.map((p) => [p.id, fn(p)]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tell = (p, d) => { if (!p.bot) cast(p, d); };
// Call-outs take turns: pools of the same size share a counter, so the same wording never comes up twice running.
const turnOf = {};
const one = (a) => { const k = a.length; turnOf[k] = ((turnOf[k] ?? Math.floor(Math.random() * k)) + 1) % k; return a[turnOf[k]]; };
// A player who is out gets the heckle buttons instead of a dead gamepad.
const bench = (p, msg) => { if (!p.bot) setView(p, waitView(msg)); };
// The host chips in during a big game, but never more than once every few seconds.
let lastSaid = 0;
const quip = (line) => { const n = Date.now(); if (n - lastSaid < 3500) return; lastSaid = n; say(line); };
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

// Turns every phone into a gamepad and returns the live input for each player.
// hit is true once per button press (the game clears it when it has used it).
function pads(ps, view, o) {
  const I = {};
  for (const p of ps) I[p.id] = { x: 0, y: 0, a: false, hit: false };
  onInput((p, m) => {
    const s = I[p.id]; if (!s || m.type !== 'joy') return;
    if (m.rdy && o.ready) o.ready(p);
    const x = Number(m.x) || 0, y = Number(m.y) || 0, l = Math.hypot(x, y);
    s.x = l > 1 ? x / l : x; s.y = l > 1 ? y / l : y;
    if (m.a && !s.a) s.hit = true;
    s.a = !!m.a;
  });
  const v = { screen: 'gp', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, ...view };
  ps.forEach((p) => setView(p, v));
  I.$show = (p) => setView(p, v); // puts the gamepad back after a player was out
  return I;
}
// Runs step() in small slices so fast test speeds do not make blobs tunnel through things.
const sliced = (dt, step) => { for (let left = dt; left > 1e-6; left -= 0.02) step(Math.min(0.02, left)); };
const lenOf = (o, real, practice) => (o.lobby ? o.dur || 40000 : o.practice ? practice : real);

// ---------------------------------------------------------------- BUMPER BLOBS
export const BUMP = { CX: 380, CY: 372, R0: 205, R1: 92, RAD: 22, KY: 0.68 };
const bumper = {
  id: 'bumper', name: 'BUMPER BLOBS', tag: 'BRAWL', color: '#e8553a', min: 2, duel: true, big: true,
  desc: ['Shove everyone else off the plate. It shrinks.', 'The stick moves you. DASH hits hard. Last blob on it wins the round.'],
  async run(d, ps, o) {
    const { CX, CY, R0, R1, RAD } = BUMP, rounds = o.lobby || o.practice ? 1 : 3, roundMs = lenOf(o, 32000, 20000); // three rounds, not two (playtest 3)
    const I = pads(ps, { title: 'BUMPER BLOBS', btn: 'DASH' }, o), P = d.pl = {}, pts = d.pts = zero(ps), life = zero(ps); // life: time on the plate, breaks ties
    d.rounds = rounds; d.duration = roundMs; d.lobby = !!o.lobby;
    let lastHit = -999, now = 0;
    const place = (p, i, r) => { const a = (i / ps.length) * Math.PI * 2 + r * 0.7, q = R0 * 0.62; P[p.id] = { x: CX + Math.cos(a) * q, y: CY + Math.sin(a) * q, vx: 0, vy: 0, out: 0, cd: 0, dash: 0, fx: -Math.cos(a), fy: -Math.sin(a), ai: p.bot ? { t: 0, jx: 0, jy: 0, mean: 0.5 + Math.random() * 0.5 } : null }; };
    for (let r = 0; r < rounds; r++) {
      d.round = r + 1; d.R = R0; d.left = roundMs; let outN = 0, rEl = 0;
      ps.forEach((p, i) => { place(p, i, r); if (r > 0) I.$show(p); tell(p, { off: 0, msg: 'Round ' + (r + 1) }); });
      if (r > 0) { d.msg = 'ROUND ' + (r + 1); sfx('round'); await sleep(1700, true); d.msg = ''; }
      const step = (dt) => {
        for (const p of ps) {
          const s = P[p.id];
          if (s.out) { s.out += dt; if (o.lobby && s.out > 1.6) { place(p, ps.indexOf(p), Math.random() * 9); tell(p, { off: 0, msg: 'Back on the plate.' }); } continue; }
          let ix = 0, iy = 0, press = false;
          if (s.ai) {
            const ai = s.ai, dc = Math.hypot(s.x - CX, s.y - CY);
            ai.t -= dt; if (ai.t <= 0) { ai.t = 0.35; ai.jx = (Math.random() - 0.5) * 0.7; ai.jy = (Math.random() - 0.5) * 0.7; }
            // chase the nearest rival, but the closer to the rim, the harder the pull back to the middle
            const cl = dc || 1, pull = Math.pow(dc / d.R, 2) * 2.4; let tx = (CX - s.x) / cl * pull, ty = (CY - s.y) / cl * pull, best = null, bd = 1e9;
            for (const q of ps) { const t = P[q.id]; if (q === p || t.out) continue; const dd = Math.hypot(t.x - s.x, t.y - s.y); if (dd < bd) { bd = dd; best = t; } }
            if (best) { tx += (best.x - s.x) / (bd || 1); ty += (best.y - s.y) / (bd || 1); if (bd < 84 && dc < d.R * 0.6 && s.cd <= 0 && Math.random() < dt * 2.2 * ai.mean) press = true; }
            const l = Math.hypot(tx, ty) || 1; ix = clamp(tx / l + ai.jx, -1, 1) * 0.8; iy = clamp(ty / l + ai.jy, -1, 1) * 0.8;
          } else { const inp = I[p.id]; ix = inp.x; iy = inp.y; press = inp.hit; inp.hit = false; }
          const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
          s.vx += ix * 640 * dt; s.vy += iy * 640 * dt; s.cd -= dt; s.dash -= dt;
          if (press && s.cd <= 0) { s.vx += s.fx * 310; s.vy += s.fy * 310; s.cd = 1.5; s.dash = 0.35; sfx('whoosh'); tell(p, { cd: 1.5 }); }
          const f = Math.exp(-2.4 * dt); s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt;
        }
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const a = P[ps[i].id], b = P[ps[j].id]; if (a.out || b.out) continue;
          const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= RAD * 2 || dd < 0.01) continue;
          const nx = dx / dd, ny = dy / dd, push = (RAD * 2 - dd) / 2;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) { const k = rel * 1.05; a.vx -= nx * k; a.vy -= ny * k; b.vx += nx * k; b.vy += ny * k; }
          if (a.dash > 0) { b.vx += nx * 210; b.vy += ny * 210; } if (b.dash > 0) { a.vx -= nx * 210; a.vy -= ny * 210; }
          if (now - lastHit > 120 && rel > 60) { lastHit = now; sfx('hit'); tell(ps[i], { buzz: 30 }); tell(ps[j], { buzz: 30 }); }
        }
        for (const p of ps) {
          const s = P[p.id]; if (s.out || Math.hypot(s.x - CX, s.y - CY) <= d.R + 4) continue;
          s.out = 0.001; sfx('gulp'); tell(p, { off: 1, msg: o.lobby ? 'SPLASH! Back in a second.' : r < rounds - 1 ? 'SPLASH! Out until the next round.' : 'SPLASH! You are out.', buzz: [80, 40, 120], flash: '#e8553a' });
          if (!o.lobby) { pts[p.id] += outN++; life[p.id] += now; bench(p, r < rounds - 1 ? 'SPLASH! Heckle them until the next round.' : 'SPLASH! Heckle them.'); quip(one([`${p.name} is in the soup.`, `${p.name} slid right off.`, `That's ${p.name} off the plate.`])); }
        }
      };
      await tick(roundMs, (dt, el) => {
        now = el; d.left = roundMs - el;
        rEl = el; if (!o.lobby) d.R = R0 - (R0 - R1) * Math.min(1, el / (roundMs * 0.85));
        sliced(dt, step);
        return o.lobby ? o.done() : ps.filter((p) => !P[p.id].out).length <= 1;
      }, 16);
      if (!o.lobby) {
        // anyone still on the plate: the closer to the middle, the better
        const alive = ps.filter((p) => !P[p.id].out).sort((a, b) => Math.hypot(P[b.id].x - CX, P[b.id].y - CY) - Math.hypot(P[a.id].x - CX, P[a.id].y - CY));
        for (const p of alive) { pts[p.id] += outN++; life[p.id] += rEl; } // the time the round really ran, not its full length
        d.msg = alive.length === 1 ? alive[0].name + ' HOLDS THE PLATE' : 'TIME'; sfx('whistle'); await sleep(1500, true); d.msg = '';
      }
    }
    onInput(null);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id] * 1e6 + life[p.id]])), labels: labelsOf(ps, (p) => `${pts[p.id]} pt${pts[p.id] === 1 ? '' : 's'}, ${Math.round(life[p.id] / 1000)} s on the plate`) };
  },
};

// ---------------------------------------------------------------- PAINT THE SET
export const PAINT = { COLS: 29, ROWS: 15, CELL: 30, X0: 40, Y0: 136 };
const paint = {
  id: 'paint', name: 'PAINT THE SET', tag: 'TURF WAR', color: '#3fb0a8', min: 2, duel: true, big: true,
  desc: ['Roll around and the floor turns your color. Most floor wins.', 'SPLAT paints a big circle and shoves rivals.'],
  async run(d, ps, o) {
    const { COLS, ROWS, CELL } = PAINT, W = COLS * CELL, H = ROWS * CELL, dur = lenOf(o, 50000, 20000);
    const I = pads(ps, { title: 'PAINT THE SET', btn: 'SPLAT' }, o), P = d.pl = {}, grid = d.grid = new Array(COLS * ROWS).fill(-1);
    d.duration = dur; d.left = dur; d.cans = []; d.count = ps.map(() => 0); d.splats = []; d.lobby = !!o.lobby;
    ps.forEach((p, i) => { const a = (i / ps.length) * Math.PI * 2; P[p.id] = { x: W / 2 + Math.cos(a) * W * 0.36, y: H / 2 + Math.sin(a) * H * 0.34, cd: 1.5, boost: 0, stun: 0, kx: 0, ky: 0, ai: p.bot ? { t: 0, tx: W / 2, ty: H / 2 } : null }; });
    const disc = (i, x, y, r) => { for (let cy = Math.max(0, Math.floor((y - r) / CELL)); cy <= Math.min(ROWS - 1, Math.floor((y + r) / CELL)); cy++) for (let cx = Math.max(0, Math.floor((x - r) / CELL)); cx <= Math.min(COLS - 1, Math.floor((x + r) / CELL)); cx++) if (Math.hypot((cx + 0.5) * CELL - x, (cy + 0.5) * CELL - y) <= r) grid[cy * COLS + cx] = i; };
    let canT = 3, cntT = 0, now = 0;
    const splat = (p, i, r) => {
      const s = P[p.id]; disc(i, s.x, s.y, r); d.splats.push({ x: s.x, y: s.y, r, i, at: now }); if (d.splats.length > 8) d.splats.shift(); sfx('bomb');
      for (const q of ps) { const t = P[q.id]; if (q === p) continue; const dd = Math.hypot(t.x - s.x, t.y - s.y); if (dd < r && dd > 0.01) { t.kx = (t.x - s.x) / dd * 420; t.ky = (t.y - s.y) / dd * 420; t.stun = 0.45; tell(q, { buzz: 60, msg: 'SPLATTED!' }); } }
    };
    const step = (dt) => {
      ps.forEach((p, i) => {
        const s = P[p.id]; let ix = 0, iy = 0, press = false;
        s.cd -= dt; s.boost -= dt; s.stun -= dt;
        if (s.ai) {
          const ai = s.ai; ai.t -= dt;
          if (ai.t <= 0 || Math.hypot(ai.tx - s.x, ai.ty - s.y) < 20) {
            ai.t = 0.9; let bd = 1e9;
            const can = d.cans.find((c) => Math.hypot(c.x - s.x, c.y - s.y) < 260);
            if (can) { ai.tx = can.x; ai.ty = can.y; }
            else for (let k = 0; k < 26; k++) { const c = Math.floor(Math.random() * grid.length); if (grid[c] === i) continue; const x = (c % COLS + 0.5) * CELL, y = (Math.floor(c / COLS) + 0.5) * CELL, dd = Math.hypot(x - s.x, y - s.y) * (grid[c] < 0 ? 1 : 0.8); if (dd < bd) { bd = dd; ai.tx = x; ai.ty = y; } }
          }
          const tx = ai.tx - s.x, ty = ai.ty - s.y, l = Math.hypot(tx, ty) || 1; ix = tx / l * 0.9; iy = ty / l * 0.9;
          if (s.cd <= 0 && Math.random() < dt * 0.9) press = true;
        } else { const inp = I[p.id]; ix = inp.x; iy = inp.y; press = inp.hit; inp.hit = false; }
        if (s.stun > 0) { ix = 0; iy = 0; }
        const sp = 235 * (s.boost > 0 ? 1.5 : 1), f = Math.exp(-6 * dt);
        s.x = clamp(s.x + (ix * sp + s.kx) * dt, 14, W - 14); s.y = clamp(s.y + (iy * sp + s.ky) * dt, 14, H - 14); s.kx *= f; s.ky *= f;
        disc(i, s.x, s.y, 21);
        if (press && s.cd <= 0 && s.stun <= 0) { s.cd = 5; splat(p, i, 92); tell(p, { cd: 5 }); }
        for (let k = d.cans.length - 1; k >= 0; k--) if (Math.hypot(d.cans[k].x - s.x, d.cans[k].y - s.y) < 30) { d.cans.splice(k, 1); s.boost = 2.5; splat(p, i, 128); sfx('coin'); tell(p, { msg: 'PAINT CAN!', buzz: 40 }); }
      });
      canT -= dt; if (canT <= 0 && d.cans.length < 3) { canT = 4.5; d.cans.push({ x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80) }); sfx('pick'); }
      cntT -= dt; if (cntT <= 0) { cntT = 0.2; const c = ps.map(() => 0); for (const g of grid) if (g >= 0) c[g]++; d.count = c; }
    };
    let warned = false;
    await tick(dur, (dt, el) => { now = el; d.now = el; d.left = dur - el; sliced(dt, step); if (!o.lobby && !warned && dur - el < 10000) { warned = true; sfx('tick'); quip('Ten seconds of paint left.'); } return o.lobby && o.done(); }, 16);
    onInput(null);
    const c = ps.map(() => 0); for (const g of grid) if (g >= 0) c[g]++;
    return { scores: Object.fromEntries(ps.map((p, i) => [p.id, c[i]])), labels: Object.fromEntries(ps.map((p, i) => [p.id, Math.round(c[i] / grid.length * 100) + '% of the floor'])) };
  },
};

// ---------------------------------------------------------------- BLOB DERBY
// Playtest 3: first person. Every phone is its own windshield (phone_kart.js) and drives its own car, the way the
// first-person games move their own bodies, so steering never waits on the network. The TV runs the bots, keeps
// the lap count from where each car says it is, and shows the race from above with the laps spelled out.
const derby = {
  id: 'derby', name: 'BLOB DERBY', tag: 'RACE', color: '#f0b429', min: 2, duel: true, big: true,
  desc: ['Five laps around the lot, from the driver\'s seat. Your phone is the windshield.', 'Drag to steer. You go by yourself. Three boosts a race. A lap counts when you cross the checkered line.'],
  async run(d, ps, o) {
    const { N, pts, LAPS } = TRACK, dur = lenOf(o, 100000, 30000), P = d.pl = {};
    d.duration = dur; d.left = dur; d.laps = LAPS; d.lobby = !!o.lobby; d.order = ps.map((p) => p.id); d.pops = []; d.msg = '';
    const at = (i) => pts[((i % N) + N) % N], real = !o.lobby && !o.practice;
    ps.forEach((p, i) => {
      const idx = N - 3 - Math.floor(i / 2) * 3, [x, y] = at(idx), [x2, y2] = at(idx + 1), h = Math.atan2(y2 - y, x2 - x), side = (i % 2 ? 1 : -1) * 17;
      P[p.id] = { x: x - Math.sin(h) * side, y: y + Math.cos(h) * side, h, v: 0, idx, prog: idx - N, lap: 0, boosts: 3, boost: 0, spin: 0, off: false, fin: 0, bumpAt: 0, ai: p.bot ? { skill: 0.8 + Math.random() * 0.16, lane: (Math.random() - 0.5) * 34, t: 0 } : null };
    });
    let firstFin = 0, now = 0, lastLap = false, lastCast = -999;
    const lapOf = (s) => Math.floor(s.prog / N) + 1; // lap 1 starts when you first cross the line
    const finish = (p, s) => { s.fin = now; if (!firstFin) { firstFin = now; quip(`${p.name} takes the flag!`); } sfx(firstFin === now ? 'fanfare' : 'coin'); tell(p, { fin: 1 + d.order.filter((id) => P[id].fin && id !== p.id).length, buzz: [60, 40, 120], flash: '#ffe08a' }); };
    // a car went over the line: a lap for everyone to see
    const crossed = (p, s) => {
      const lap = lapOf(s); if (lap <= s.lap) return; s.lap = lap;
      if (lap < 1) return;
      if (!o.lobby && !o.practice && lap > LAPS) return finish(p, s);
      d.pops.push({ pid: p.id, text: lap === LAPS && real ? 'FINAL LAP' : 'LAP ' + lap, at: now }); if (d.pops.length > 8) d.pops.shift();
      tell(p, { lap });
      if (real && lap === LAPS && !lastLap) { lastLap = true; sfx('round'); d.msg = 'FINAL LAP'; setTimeout(() => { if (d.msg === 'FINAL LAP') d.msg = ''; }, 1800); quip(`Final lap. ${p.name} leads.`); } else if (lap > 1) sfx('pick');
    };
    // where each phone says its car is
    onInput((p, m) => {
      const s = P[p.id]; if (!s || m.type !== 'kart') return;
      if (m.rdy && o.ready) o.ready(p);
      if (s.fin || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      s.x = clamp(m.x, 50, 900); s.y = clamp(m.y, 146, 578); s.h = Number(m.h) || 0; s.v = clamp(Number(m.v) || 0, 0, 400); s.boost = m.b ? 0.3 : 0; s.spin = m.sp ? 0.3 : 0;
      const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4;
      crossed(p, s);
    });
    ps.forEach((p, i) => setView(p, { screen: 'kart', me: i, names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [P[p.id].x, P[p.id].y, P[p.id].h, P[p.id].idx], laps: o.lobby ? 0 : o.practice ? 1 : LAPS, duration: dur * SPEED }));
    const step = (dt) => {
      for (const p of ps) {
        const s = P[p.id]; if (!s.ai) { s.boost -= dt; s.spin -= dt; continue; } // people drive on their phones
        const ai = s.ai, [x, y] = at(s.idx + 7), [x2, y2] = at(s.idx + 8), hh = Math.atan2(y2 - y, x2 - x);
        const tx = x - Math.sin(hh) * ai.lane - s.x, ty = y + Math.cos(hh) * ai.lane - s.y, l = Math.hypot(tx, ty) || 1, ix = tx / l * ai.skill, iy = ty / l * ai.skill;
        let press = false; ai.t -= dt; if (ai.t <= 0) { ai.t = 2 + Math.random() * 5; if (s.boosts > 0 && !s.off) press = true; }
        const m = Math.min(1, Math.hypot(ix, iy));
        s.boost -= dt;
        if (s.spin > 0) { s.spin -= dt; s.h += 11 * dt; }
        else if (m > 0.2) { let dh = Math.atan2(iy, ix) - s.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; s.h += clamp(dh, -4.4 * dt, 4.4 * dt); }
        if (press && s.boosts > 0 && s.boost <= 0 && !s.fin) { s.boosts--; s.boost = 1.3; sfx('whoosh'); }
        const want = (s.fin ? 60 : 218 * (m > 0.2 ? m : 0)) * (s.boost > 0 ? 1.55 : 1) * (s.off ? 0.45 : 1) * (s.spin > 0 ? 0.5 : 1);
        s.v += (want - s.v) * Math.min(1, dt * (want < s.v ? 3.5 : 2.2));
        s.x = clamp(s.x + Math.cos(s.h) * s.v * dt, 50, 900); s.y = clamp(s.y + Math.sin(s.h) * s.v * dt, 146, 578);
        const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4;
        if (!s.spin && !s.fin) for (const k of TRACK.slicks) { const [kx, ky] = at(k); if (Math.hypot(kx - s.x, ky - s.y) < 20) { s.spin = 0.7; sfx('bad'); } }
        if (s.boost <= 0.2 && !s.fin) for (const k of TRACK.pads) { const [kx, ky] = at(k); if (Math.hypot(kx - s.x, ky - s.y) < 26) { s.boost = 0.9; sfx('pick'); } }
        if (!s.fin) crossed(p, s);
      }
      // bumps: bots are shoved here. A person's phone is told and shoves its own car
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const pa = ps[i], pb = ps[j], a = P[pa.id], b = P[pb.id], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= 30 || dd < 0.01) continue;
        const k = (30 - dd) / 2 / dd;
        for (const [q, s2, sx, sy] of [[pa, a, -dx * k, -dy * k], [pb, b, dx * k, dy * k]]) {
          if (q.bot) { s2.x += sx; s2.y += sy; s2.v *= 0.985; }
          else if (now - s2.bumpAt > 160) { s2.bumpAt = now; tell(q, { bx: Math.round(sx * 10) / 10, by: Math.round(sy * 10) / 10 }); }
        }
      }
      d.order = ps.slice().sort((a, b) => (P[b.id].fin ? 1e9 - P[b.id].fin : P[b.id].prog) - (P[a.id].fin ? 1e9 - P[a.id].fin : P[a.id].prog)).map((p) => p.id);
    };
    await tick(dur, (dt, el) => {
      now = el; d.now = el; d.left = dur - el; sliced(dt, step);
      // every phone gets every car: place, heading, flags, lap. And its own place in the race
      if (el - lastCast >= 90) {
        lastCast = el;
        const rows = ps.map((p) => { const s = P[p.id]; return [Math.round(s.x * 10), Math.round(s.y * 10), Math.round(s.h * 100), (s.boost > 0 ? 1 : 0) | (s.spin > 0 ? 2 : 0) | (s.fin ? 4 : 0), s.lap]; });
        for (const p of ps) if (!p.bot) cast(p, { c: rows, r: d.order.indexOf(p.id) + 1, l: Math.round((dur - el) * SPEED) });
      }
      if (o.lobby) return o.done();
      return ps.every((p) => P[p.id].fin) || (firstFin && el - firstFin > 12000);
    }, 16);
    onInput(null);
    const lap = (s) => Math.min(LAPS, Math.max(1, lapOf(s)));
    return { scores: Object.fromEntries(ps.map((p) => [p.id, P[p.id].fin ? 1e7 - P[p.id].fin : P[p.id].prog])), labels: labelsOf(ps, (p) => (P[p.id].fin ? (P[p.id].fin / 1000).toFixed(1) + ' s' : 'lap ' + lap(P[p.id]))) };
  },
};

// ---------------------------------------------------------------- KITCHEN FLOOD (was Soup's Up)
// Shelves are in rows, ROW apart. Which shelves a row has depends only on its number, so the TV can draw them too.
export const FLOOD = { W: 870, ROW: 74, TOP: 6 };
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export function shelves(r, lobby) {
  if (r <= 0) return r === 0 ? [[0, FLOOD.W]] : [];
  if (lobby && r > FLOOD.TOP) return [];
  // Even rows have three shelves, one in each third. Odd rows have two, in the gaps between them, like bricks.
  // (Playtest 3: four and three made a ladder, so holding JUMP straight up climbed it.) The next shelf up is always
  // within one jump to the side, but never straight above you: you have to aim.
  const odd = r % 2 === 1, n = odd ? 2 : 3, out = [];
  for (let i = 0; i < n; i++) { const w = 104 + rnd(r, 20 + i) * 46, c = FLOOD.W * (odd ? (i + 1) / 3 : (2 * i + 1) / 6) + (rnd(r, 30 + i) - 0.5) * 60; out.push([c - w / 2, c + w / 2]); }
  return out;
}
const flood = {
  id: 'flood', name: 'KITCHEN FLOOD', tag: 'SURVIVAL', color: '#f0902a', min: 2, duel: true, big: true,
  desc: ['The kitchen is flooding. Jump from shelf to shelf to stay dry.', 'Land on a rival to bonk them. Last dry blob wins.'],
  async run(d, ps, o) {
    const { W, ROW } = FLOOD, dur = lenOf(o, 75000, 20000), still = !!o.lobby;
    const I = pads(ps, { title: 'KITCHEN FLOOD', btn: 'JUMP' }, o), P = d.pl = {};
    d.duration = dur; d.left = dur; d.soup = -110; d.cam = -50; d.lobby = still;
    ps.forEach((p, i) => { P[p.id] = { x: W * (i + 0.5) / ps.length, h: 0, vh: 0, ground: true, out: 0, stun: 0, face: 1, ai: p.bot ? { wait: 0.4 + Math.random(), lag: 0.5 + Math.random() * 0.8, tx: null, air: null } : null }; });
    let now = 0;
    const step = (dt) => {
      const alive = ps.filter((p) => !P[p.id].out), lead = Math.max(0, ...alive.map((p) => P[p.id].h));
      // the soup speeds up the whole time, and hurries a little when the leader gets far ahead
      if (!still) d.soup += (14 + now / 1000 + clamp((lead - d.soup - 330) * 0.5, 0, 20)) * dt;
      { const low = alive.length ? Math.min(...alive.map((p) => P[p.id].h)) : 0; d.cam += (Math.max(-50, d.soup - 36, Math.min(lead - 310, low - 60)) - d.cam) * Math.min(1, dt * 4); } // up with the leader, but never past the last one still climbing
      for (const p of alive) {
        const s = P[p.id]; let ix = 0, press = false;
        s.stun -= dt;
        if (s.ai) {
          // bots: stand at the spot on this shelf nearest a shelf above, jump, and steer onto it in the air
          const ai = s.ai, row = Math.round(s.h / ROW);
          if (s.ground) {
            ai.air = null;
            const up = shelves(row + 1, still), cur = shelves(row, still).find(([a, b]) => s.x >= a - 10 && s.x <= b + 10) || [0, W];
            if (ai.tx == null && up.length) {
              const gap = (t) => Math.max(0, t[0] + 18 - cur[1], cur[0] - (t[1] - 18));
              const t = up.slice().sort((a, b) => gap(a) - gap(b) || Math.abs((a[0] + a[1]) / 2 - s.x) - Math.abs((b[0] + b[1]) / 2 - s.x))[0];
              ai.goal = [t[0] + 20, t[1] - 20]; ai.tx = clamp(clamp(s.x, ai.goal[0], ai.goal[1]), cur[0] + 8, cur[1] - 8); ai.wait = ai.lag * (0.4 + Math.random());
            }
            if (ai.tx != null) { const dx = ai.tx - s.x; ix = clamp(dx / 30, -1, 1); ai.wait -= dt; if (Math.abs(dx) < 8 && ai.wait <= 0) { press = true; ai.air = ai.goal; ai.tx = null; } }
            else if (still) ix = Math.sin(now / 700 + s.x) * 0.6;
          } else if (ai.air) ix = clamp((clamp(s.x, ai.air[0], ai.air[1]) - s.x) / 20, -1, 1);
        } else { const inp = I[p.id]; ix = inp.x; press = inp.hit; inp.hit = false; } // only a fresh press of JUMP jumps. Holding it down bunny-hopped up the shelves (playtest 3)
        if (s.stun > 0) { ix *= 0.3; press = false; }
        if (Math.abs(ix) > 0.15) s.face = ix > 0 ? 1 : -1;
        s.x = clamp(s.x + ix * 245 * dt, 16, W - 16);
        s.land = Math.max(0, (s.land || 0) - dt);
        if (press && s.ground && s.land <= 0) { s.vh = 640; s.ground = false; sfx('step'); }
        if (!s.ground || !shelves(Math.round(s.h / ROW), still).some(([a, b]) => s.x >= a - 10 && s.x <= b + 10)) {
          s.ground = false; s.vh -= 1500 * dt; const nh = s.h + s.vh * dt;
          if (s.vh <= 0) for (let r = Math.floor(s.h / ROW); r >= Math.max(0, Math.ceil(nh / ROW)); r--) { if (shelves(r, still).some(([a, b]) => s.x >= a - 10 && s.x <= b + 10)) { s.h = r * ROW; s.vh = 0; s.ground = true; s.land = 0.12; break; } } // a short landing: mashing JUMP is not faster than timing it
          if (!s.ground) s.h = nh;
        }
        if (s.h < d.soup - 4) { s.out = now || 1; sfx('gulp'); tell(p, { off: 1, msg: 'SPLASH! You are out.', buzz: [80, 40, 160], flash: '#f0902a' }); if (!still) { bench(p, 'SPLASH! Heckle the dry ones.'); const left = alive.filter((q) => !P[q.id].out).length; quip(left === 2 ? `${p.name} is under. Two blobs left.` : one([`${p.name} went under.`, `${p.name} went for a swim.`, `${p.name} is out. ${left} still dry.`])); } }
      }
      // bonk: land on a rival's head and they get squashed for a moment
      for (const p of alive) for (const q of alive) {
        const a = P[p.id], b = P[q.id]; if (p === q || a.out || b.out || a.vh >= 0 || a.ground) continue;
        if (Math.abs(a.x - b.x) < 24 && a.h > b.h + 16 && a.h < b.h + 40) { a.vh = 520; b.stun = 0.6; if (!b.ground) b.vh = Math.min(b.vh, -220); sfx('hit'); tell(q, { msg: 'BONKED!', buzz: 70 }); }
      }
    };
    await tick(dur, (dt, el) => {
      now = el; d.now = el; d.left = dur - el; sliced(dt, step);
      if (still) return o.done();
      return ps.filter((p) => !P[p.id].out).length <= (o.practice ? 0 : 1);
    }, 16);
    onInput(null);
    const dry = ps.filter((p) => !P[p.id].out);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, P[p.id].out ? P[p.id].out : 1e7 + P[p.id].h])), labels: labelsOf(ps, (p) => (P[p.id].out ? 'lasted ' + Math.round(P[p.id].out / 1000) + ' s' : dry.length === 1 ? 'the last dry blob' : 'still dry')) };
  },
};

export const BIG = [bumper, paint, derby, flood];
// shared with the second batch of big games (biggames2.js)
export { pads, tell, bench, quip, sliced, lenOf, clamp, one, zero, labelsOf, ORD };
