// BOARDOM big minigames, third batch (tv_big3.js draws them). The TV runs the game, every phone is a gamepad.
//   LAVA LAMP FLOOR   three floors of tiles that drop a moment after you step on them
//   PYROTECHNICS      fireworks in a grid of crates. Blow up the crates, do not stand in the blast
//   STANDOFF          a duel. Thumb on the holster until the host says DRAW
import { tick, sleep, sfx, say, setView, onInput, ask, gnow, pick, shuffle, rand } from './game.js?v=12221622';
import { HOUSE_FAKE_DRAWS } from './slone.js?v=12221622';
import { pads, tell, bench, quip, sliced, lenOf, clamp, one, zero, labelsOf } from './biggames.js?v=12221622';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- LAVA LAMP FLOOR
// Rows are staggered like bricks. A tile is 0 (whole), a number above 0 (seconds until it drops) or -1 (gone).
export const LAVA = { COLS: 12, ROWS: 8, TW: 50, TH: 46, X0: 44, Y0: 172, LAYERS: 3 };
export const lavaTile = (x, y) => { const { COLS, ROWS, TW, TH, X0, Y0 } = LAVA, r = Math.floor((y - Y0) / TH); if (r < 0 || r >= ROWS) return -1; const c = Math.floor((x - X0 - (r % 2 ? TW / 2 : 0)) / TW); return c < 0 || c >= COLS ? -1 : r * COLS + c; };
export const lavaAt = (i) => { const { COLS, TW, TH, X0, Y0 } = LAVA, r = Math.floor(i / COLS), c = i % COLS; return [X0 + (r % 2 ? TW / 2 : 0) + (c + 0.5) * TW, Y0 + (r + 0.5) * TH]; };
const lava = {
  id: 'lava', name: 'LAVA LAMP FLOOR', tag: 'SURVIVAL', color: '#e86fa8', min: 2, duel: true, big: true,
  desc: ['Three floors of tiles. A tile drops a moment after anyone steps on it.', 'Keep moving. HOP clears a gap. Fall through all three floors and you are out.'],
  async run(d, ps, o) {
    const { COLS, ROWS, TW, TH, X0, Y0, LAYERS } = LAVA, N = COLS * ROWS, rounds = o.lobby || o.practice ? 1 : 3, roundMs = lenOf(o, 42000, 20000); // three shorter rounds, not two (playtest 3)
    const I = pads(ps, { title: 'LAVA LAMP FLOOR', btn: 'HOP' }, o), P = d.pl = {}, pts = d.pts = zero(ps), life = zero(ps), T = d.T = [];
    const XA = X0 + 12, XB = X0 + COLS * TW + TW / 2 - 12, YA = Y0 + 10, YB = Y0 + ROWS * TH - 10;
    Object.assign(d, { rounds, duration: roundMs, lobby: !!o.lobby, bub: [], msg: '' });
    const fresh = () => { for (let L = 0; L < LAYERS; L++) T[L] = new Array(N).fill(0); };
    const place = (p, i) => { const a = (i / ps.length) * Math.PI * 2, [x, y] = [X0 + COLS * TW / 2 + Math.cos(a) * 190, Y0 + ROWS * TH / 2 + Math.sin(a) * 110]; P[p.id] = { x, y, L: 0, fall: 0, hop: 0, cd: 0, out: 0, bx: x, by: y, bcd: 1.5, ai: p.bot ? { t: 0, dx: 0, dy: 0 } : null }; };
    let now = 0, lastPop = -999;
    for (let r = 0; r < rounds; r++) {
      d.round = r + 1; d.left = roundMs; d.bub = []; fresh(); let outN = 0, rEl = 0, auto = 0, grace = 1.2;
      ps.forEach((p, i) => { place(p, i); if (r > 0) I.$show(p); tell(p, { off: 0, msg: 'Round ' + (r + 1) }); });
      if (r > 0) { d.msg = 'ROUND ' + (r + 1); sfx('round'); await sleep(1700, true); d.msg = ''; }
      const drop = (L, i, wait) => { const v = T[L][i]; if (v === 0 || v > wait) T[L][i] = wait; };
      const step = (dt) => {
        const delay = o.lobby ? 1 : Math.max(0.45, 1 - rEl / 1000 * 0.016); grace -= dt; // how long a tile lasts once it is stepped on
        for (let L = 0; L < LAYERS; L++) for (let i = 0; i < N; i++) if (T[L][i] > 0) { T[L][i] -= dt; if (T[L][i] <= 0) { T[L][i] = -1; if (now - lastPop > 70) { lastPop = now; sfx('pop'); } } }
        // after a while the floor starts to go by itself, faster and faster
        if (!o.lobby && rEl > 18000) { auto -= dt; if (auto <= 0) { auto = Math.max(0.16, 0.6 - (rEl - 18000) / 60000); for (let L = 0; L < LAYERS; L++) { const whole = []; for (let i = 0; i < N; i++) if (T[L][i] === 0) whole.push(i); if (whole.length) { drop(L, pick(whole), 0.9); break; } } } }
        if (o.lobby && T[0].filter((v) => v === 0).length < N * 0.4) fresh();
        for (const p of ps) {
          const s = P[p.id];
          let ix = 0, iy = 0, press = false;
          if (s.ai) {
            const ai = s.ai; ai.t -= dt;
            if (s.out) { // out bots float a bubble over somebody still standing
              const tg = ps.map((q) => P[q.id]).filter((q) => !q.out)[0]; if (tg) { const l = Math.hypot(tg.x - s.bx, tg.y - s.by) || 1; ix = (tg.x - s.bx) / l; iy = (tg.y - s.by) / l; press = l < 60 && Math.random() < dt * 2; }
            } else {
              const cur = lavaTile(s.x, s.y), cv = cur < 0 ? -1 : T[s.L][cur], [tcx, tcy] = cur < 0 ? [s.x, s.y] : lavaAt(cur);
              if (cv === 0 || cv > 0.3) { ai.dx = (tcx - s.x) / 30; ai.dy = (tcy - s.y) / 30; ai.t = 0; } // a good tile is stood on until it is about to go
              else if (ai.t <= 0) { // then head for the nearest whole tile, and hop if there is a gap on the way
                ai.t = 0.12; let best = null, bd = 1e9;
                for (let i = 0; i < N; i++) { if (T[s.L][i] !== 0) continue; const [tx, ty] = lavaAt(i), dd = Math.hypot(tx - s.x, ty - s.y) + Math.random() * 16; if (dd < bd) { bd = dd; best = [tx, ty]; } }
                if (best) { const l = Math.hypot(best[0] - s.x, best[1] - s.y) || 1; ai.dx = (best[0] - s.x) / l; ai.dy = (best[1] - s.y) / l; press = l > 64 && l < 135; }
              }
              ix = ai.dx; iy = ai.dy;
            }
          } else { const inp = I[p.id]; ix = inp.x; iy = inp.y; press = inp.hit; inp.hit = false; }
          if (s.out) { // out of the round: steer a bubble and drop it on a tile somebody needs
            s.out += dt;
            if (o.lobby) { if (s.out > 1.4) { place(p, ps.indexOf(p)); tell(p, { off: 0, msg: 'Back on top.' }); } continue; }
            s.bx = clamp(s.bx + ix * 300 * dt, XA, XB); s.by = clamp(s.by + iy * 300 * dt, YA, YB); s.bcd -= dt;
            if (press && s.bcd <= 0) { s.bcd = 2.4; d.bub.push({ x: s.bx, y: s.by, t: 0.8, pid: p.id }); sfx('swish'); tell(p, { cd: 2.4 }); }
            continue;
          }
          const sp = (s.hop > 0 ? 215 : 172) * dt; s.x = clamp(s.x + ix * sp, XA, XB); s.y = clamp(s.y + iy * sp, YA, YB); s.cd -= dt;
          if (s.hop > 0) { s.hop -= dt; continue; }
          if (s.fall > 0) { s.fall -= dt; if (s.fall <= 0) { s.L++; if (s.L >= LAYERS) { s.out = 0.001; s.L = LAYERS - 1; sfx('gulp'); tell(p, { msg: o.lobby ? 'Into the lava. Back in a second.' : 'Into the lava. Drop bubbles on them!', buzz: [80, 40, 120], flash: '#e8553a' }); if (!o.lobby) { pts[p.id] += outN++; life[p.id] += now; quip(one([`${p.name} is in the lava.`, `${p.name} ran out of floor.`, `No more floors for ${p.name}.`])); } } else sfx('land'); } continue; }
          if (press && s.cd <= 0) { s.hop = 0.42; s.cd = 1.0; sfx('hop'); tell(p, { cd: 1.0 }); continue; }
          if (grace > 0) continue;
          const i = lavaTile(s.x, s.y), v = i < 0 ? -1 : T[s.L][i];
          if (v === -1) { s.fall = 0.28; sfx('whoosh'); tell(p, { buzz: 40 }); } else if (v === 0) T[s.L][i] = delay;
        }
        for (const b of d.bub) { b.t -= dt; if (b.t <= 0) { const i = lavaTile(b.x, b.y); if (i >= 0) for (let L = 0; L < LAYERS; L++) if (T[L][i] !== -1) { drop(L, i, 0.12); break; } } }
        d.bub = d.bub.filter((b) => b.t > 0);
      };
      await tick(roundMs, (dt, el) => {
        now = el; rEl = el; d.left = roundMs - el;
        sliced(dt, step);
        return o.lobby ? o.done() : ps.filter((p) => !P[p.id].out).length <= (ps.length > 1 ? 1 : 0);
      }, 16);
      if (!o.lobby) {
        // anyone still standing: the higher the floor, the better
        const alive = ps.filter((p) => !P[p.id].out).sort((a, b) => P[b.id].L - P[a.id].L);
        for (const p of alive) { pts[p.id] += outN++; life[p.id] += rEl; }
        d.msg = alive.length === 1 ? alive[0].name + ' IS STILL UP' : alive.length ? 'TIME' : 'ALL GONE'; sfx('whistle'); await sleep(1500, true); d.msg = '';
      }
    }
    onInput(null);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id] * 1e6 + life[p.id]])), labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${Math.round(life[p.id] / 1000)} s dry`) };
  },
};

// ---------------------------------------------------------------- PYROTECHNICS
// The floor is a grid. 0 = open, 1 = a pillar, 2 = a crate, 3 = a block that closed in. Players stand at cell centres.
export const PYRO = { COLS: 13, ROWS: 9, CELL: 46, X0: 64, Y0: 174 };
// Where a cart is on the track around the floor, as a spot just outside the grid. u runs clockwise from the top left.
export const cartSpot = (u) => { const { COLS, ROWS } = PYRO, L = 2 * (COLS + ROWS); u = ((u % L) + L) % L; if (u < COLS) return [u - 0.5, -1, 1, 0]; if (u < COLS + ROWS) return [COLS, u - COLS - 0.5, 0, 1]; if (u < 2 * COLS + ROWS) return [COLS - (u - COLS - ROWS) - 0.5, ROWS, -1, 0]; return [-1, ROWS - (u - 2 * COLS - ROWS) - 0.5, 0, -1]; };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// the order the walls close in: round the outside and inward
export const PYRO_SPIRAL = (() => { const { COLS, ROWS } = PYRO, out = [], at = (c, r) => r * COLS + c; let a = 0, b = 0, c2 = COLS - 1, r2 = ROWS - 1; while (a <= c2 && b <= r2) { for (let c = a; c <= c2; c++) out.push(at(c, b)); for (let r = b + 1; r <= r2; r++) out.push(at(c2, r)); if (r2 > b) for (let c = c2 - 1; c >= a; c--) out.push(at(c, r2)); if (c2 > a) for (let r = r2 - 1; r > b; r--) out.push(at(a, r)); a++; b++; c2--; r2--; } return out; })();
const pyro = {
  id: 'pyro', name: 'PYROTECHNICS', tag: 'BLAST', color: '#f0902a', min: 2, duel: true, big: true,
  desc: ['Fireworks in a room full of crates. LIGHT drops one where you stand.', 'It blows in a cross. Blast the crates and each other. Do not be standing in it.'],
  async run(d, ps, o) {
    const { COLS, ROWS } = PYRO, N = COLS * ROWS, rounds = o.lobby || o.practice ? 1 : 3, roundMs = lenOf(o, 60000, 20000), CLOSE_AT = 28000; // three shorter rounds (playtest 3)
    const I = pads(ps, { title: 'PYROTECHNICS', btn: 'LIGHT' }, o), P = d.pl = {}, pts = d.pts = zero(ps), life = zero(ps), revenge = zero(ps);
    const SP = [[0, 0], [12, 8], [12, 0], [0, 8], [6, 0], [6, 8], [0, 4], [12, 4]], at = (c, r) => r * COLS + c, inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
    const spiral = PYRO_SPIRAL;
    let grid = [], bombs = [], flames = [], pw = [], bid = 0, now = 0;
    Object.assign(d, { rounds, duration: roundMs, lobby: !!o.lobby, msg: '' });
    const crates = () => { grid = d.grid = new Array(N).fill(0); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (c % 2 && r % 2) grid[at(c, r)] = 1; else if (!SP.some(([x, y]) => Math.abs(x - c) + Math.abs(y - r) <= 1) && Math.random() < 0.7) grid[at(c, r)] = 2; } };
    const place = (p, i) => { const [c, r] = SP[i % 8]; P[p.id] = { x: c, y: r, out: 0, cap: 1, range: 2, spd: 3.6, pass: 0, u: 0, lcd: 2, ai: p.bot ? { t: 0, to: null } : null }; };
    const passable = (c, r, s) => inside(c, r) && grid[at(c, r)] === 0 && !bombs.some((b) => b.c === c && b.r === r && b.id !== s.pass);
    // the cells a firework at (c, r) reaches, not counting its own cell. A crate stops the blast and burns
    const blast = (c, r, range) => { const out = []; for (const [a, b] of DIRS) for (let k = 1; k <= range; k++) { const x = c + a * k, y = r + b * k; if (!inside(x, y)) break; const g = grid[at(x, y)]; if (g === 1 || g === 3) break; out.push(at(x, y)); if (g === 2) break; } return out; };
    const explode = (b) => {
      bombs = d.bombs = bombs.filter((x) => x !== b);
      const cells = [at(b.c, b.r), ...blast(b.c, b.r, b.range)], old = pw.slice();
      for (const i of cells) {
        if (grid[i] === 2) { grid[i] = 0; if (Math.random() < 0.34) pw.push({ c: i % COLS, r: Math.floor(i / COLS), k: pick(['b', 'r', 'r', 's']) }); }
        for (const x of bombs) if (at(x.c, x.r) === i) x.t = Math.min(x.t, 0.08); // one sets off the next
      }
      pw = d.pw = pw.filter((x) => !old.includes(x) || !cells.includes(at(x.c, x.r)));
      flames.push({ cells, t: 0.42, pid: b.pid }); sfx('boom');
    };
    // Walk along a lane. Off the middle of a lane you slide onto it first, which is what gets you round corners.
    const moveAxis = (s, ax, dir, dst) => {
      const o2 = ax === 'x' ? 'y' : 'x', c0 = Math.round(s[ax]), free = (lane) => (ax === 'x' ? passable(c0 + dir, lane, s) : passable(lane, c0 + dir, s));
      let lane = Math.round(s[o2]); const off = s[o2] - lane, before = s[ax];
      if (Math.abs(off) > 0.02) {
        if (!free(lane)) { const l2 = lane + Math.sign(off); if (!free(l2)) return 0; lane = l2; }
        const gap = lane - s[o2], m = Math.min(dst, Math.abs(gap)); s[o2] += Math.sign(gap) * m; return m;
      }
      s[o2] = lane; const lim = free(lane) ? dir * 1e9 : c0, nv = s[ax] + dir * dst;
      s[ax] = dir > 0 ? Math.max(before, Math.min(nv, lim)) : Math.min(before, Math.max(nv, lim));
      return Math.abs(s[ax] - before);
    };
    const light = (p, s) => { const c = Math.round(s.x), r = Math.round(s.y); if (bombs.some((b) => b.c === c && b.r === r) || bombs.filter((b) => b.pid === p.id && !b.fw).length >= s.cap) return false; const b = { id: ++bid, c, r, t: 2.2, range: s.range, pid: p.id }; bombs.push(b); d.bombs = bombs; s.pass = b.id; sfx('thunk'); return true; };
    for (let rd = 0; rd < rounds; rd++) {
      d.round = rd + 1; d.left = roundMs; crates(); bombs = d.bombs = []; flames = d.fl = []; pw = d.pw = []; d.closed = 0;
      let outN = 0, rEl = 0, closeT = 0, closeI = 0;
      ps.forEach((p, i) => { place(p, i); if (rd > 0) I.$show(p); tell(p, { off: 0, msg: 'Round ' + (rd + 1) }); });
      if (rd > 0) { d.msg = 'ROUND ' + (rd + 1); sfx('round'); await sleep(1700, true); d.msg = ''; }
      const kill = (p, by) => {
        const s = P[p.id]; if (s.out) return;
        s.out = 0.001; sfx('frag'); tell(p, { msg: o.lobby ? 'BOOM. Back in a second.' : 'BOOM. Ride the cart: LIGHT lobs a firework in.', buzz: [80, 40, 120], flash: '#e8553a' });
        if (o.lobby) return;
        pts[p.id] += outN++; life[p.id] += now;
        const [c, r] = [Math.round(s.x), Math.round(s.y)]; s.u = r <= 0 ? c + 0.5 : c >= COLS - 1 ? COLS + r + 0.5 : r >= ROWS - 1 ? COLS + ROWS + (COLS - 1 - c) + 0.5 : 2 * COLS + ROWS + (ROWS - 1 - r) + 0.5; s.lcd = 2.5;
        const killer = by != null && ps.find((q) => q.id === by);
        if (killer && killer !== p && P[killer.id].out) { revenge[killer.id]++; quip(`${killer.name} got ${p.name} from the cart.`); } else quip(one([`${p.name} stood in the wrong place.`, `That was ${p.name}.`, killer && killer !== p ? `${killer.name} got ${p.name}.` : `${p.name} lit that one.`]));
      };
      // bots: get out of any blast line first. Otherwise light a firework where it does some good and there is a way out, or go looking for a crate
      const think = (p, s) => {
        const D = new Float32Array(N).fill(99), c0 = Math.round(s.x), r0 = Math.round(s.y), here = at(c0, r0);
        for (const b of bombs) for (const i of [at(b.c, b.r), ...blast(b.c, b.r, b.range)]) D[i] = Math.min(D[i], b.t);
        for (const f of flames) for (const i of f.cells) D[i] = 0;
        if (closeI > 0 || rEl > CLOSE_AT - 1500) for (let k = 0; k < 4; k++) if (spiral[closeI + k] != null) D[spiral[closeI + k]] = Math.min(D[spiral[closeI + k]], 0.4 + k * 0.3);
        const bfs = (ok, goal, far) => {
          const prev = new Map([[here, -1]]), q = [[c0, r0, 0]];
          while (q.length) {
            const [c, r, dd] = q.shift(), i = at(c, r);
            if (dd > 0 && goal(c, r, i)) { let k = i; while (prev.get(k) !== here) k = prev.get(k); return [k % COLS, Math.floor(k / COLS)]; }
            if (dd >= far) continue;
            for (const [a, b] of DIRS) { const nc = c + a, nr = r + b, ni = at(nc, nr); if (!inside(nc, nr) || prev.has(ni) || !passable(nc, nr, s) || !ok(ni, dd + 1)) continue; prev.set(ni, i); q.push([nc, nr, dd + 1]); }
          }
          return null;
        };
        const calm = (i) => D[i] >= 99;
        if (!calm(here)) { s.ai.to = bfs((i, dd) => calm(i) || D[i] > dd * 0.3 + 0.3, (c, r, i) => calm(i), 8); return; }
        const others = ps.filter((q) => q !== p && !P[q.id].out).map((q) => [Math.round(P[q.id].x), Math.round(P[q.id].y)]);
        if (bombs.filter((b) => b.pid === p.id && !b.fw).length < s.cap && !bombs.some((b) => b.c === c0 && b.r === r0)) {
          const cells = blast(c0, r0, s.range);
          if ((cells.some((i) => grid[i] === 2) || others.some(([x, y]) => cells.includes(at(x, y)))) && Math.random() < 0.75) {
            const B = new Set([here, ...cells]), esc = bfs(calm, (c, r, i) => !B.has(i) && calm(i), 5);
            if (esc) { light(p, s); s.ai.to = esc; return; }
          }
        }
        const near = (c, r) => DIRS.some(([a, b]) => inside(c + a, r + b) && grid[at(c + a, r + b)] === 2);
        s.ai.to = bfs(calm, (c, r) => pw.some((x) => x.c === c && x.r === r), 6) || bfs(calm, (c, r) => near(c, r) || others.some(([x, y]) => Math.abs(x - c) + Math.abs(y - r) <= 1), 16)
          || (() => { const n = shuffle(DIRS).find(([a, b]) => passable(c0 + a, r0 + b, s) && calm(at(c0 + a, r0 + b))); return n ? [c0 + n[0], r0 + n[1]] : null; })();
      };
      const step = (dt) => {
        for (const b of bombs.slice()) { b.t -= dt; if (b.t <= 0 && bombs.includes(b)) explode(b); }
        for (const f of flames) f.t -= dt; flames = d.fl = flames.filter((f) => f.t > 0);
        // the walls close in, one cell at a time, round the outside and inward
        if (!o.lobby && rEl > CLOSE_AT && closeI < spiral.length) { closeT -= dt; if (closeT <= 0) { closeT = 0.3; const i = spiral[closeI++]; d.closed = closeI; if (grid[i] !== 1) { grid[i] = 3; sfx('thud'); } bombs = d.bombs = bombs.filter((b) => at(b.c, b.r) !== i); pw = d.pw = pw.filter((x) => at(x.c, x.r) !== i); for (const p of ps) { const s = P[p.id]; if (!s.out && at(Math.round(s.x), Math.round(s.y)) === i) kill(p, null); } } }
        for (const p of ps) {
          const s = P[p.id]; let ix = 0, iy = 0, press = false;
          if (s.out) {
            s.out += dt;
            if (o.lobby) { if (s.out > 2) { const i = ps.indexOf(p), [c, r] = SP[i % 8]; for (const [a, b] of [[0, 0], ...DIRS]) if (inside(c + a, r + b) && grid[at(c + a, r + b)] !== 1) grid[at(c + a, r + b)] = 0; place(p, i); tell(p, { off: 0, msg: 'Back in.' }); } continue; }
            // on the cart: round the outside of the floor, lobbing fireworks three cells in
            const [cx, cy, tx, ty] = cartSpot(s.u); s.lcd -= dt;
            if (s.ai) { const tg = ps.map((q) => P[q.id]).find((q) => !q.out); if (tg) { ix = Math.sign(tg.x - cx) * (tx ? 1 : 0); iy = Math.sign(tg.y - cy) * (ty ? 1 : 0); if (!ix && !iy) { ix = tx; iy = ty; } press = Math.random() < dt * 0.8; } }
            else { const inp = I[p.id]; ix = inp.x; iy = inp.y; press = inp.hit; inp.hit = false; }
            s.u += (ix * tx + iy * ty) * 7 * dt;
            if (press && s.lcd <= 0) { const c = clamp(Math.round(cx - ty * 3), 0, COLS - 1), r = clamp(Math.round(cy + tx * 3), 0, ROWS - 1); s.lcd = 3.5; tell(p, { cd: 3.5 }); if (grid[at(c, r)] === 0 && !bombs.some((b) => b.c === c && b.r === r)) { bombs.push({ id: ++bid, c, r, t: 1.0, range: 1, pid: p.id, fw: true }); d.bombs = bombs; sfx('swish'); } }
            continue;
          }
          if (s.ai) {
            const ai = s.ai; ai.t -= dt;
            if (ai.t <= 0 || (ai.to && Math.abs(ai.to[0] - s.x) + Math.abs(ai.to[1] - s.y) < 0.06)) { ai.t = 0.16; think(p, s); }
            if (ai.to) { const dx = ai.to[0] - s.x, dy = ai.to[1] - s.y; if (Math.abs(dx) > Math.abs(dy)) ix = Math.sign(dx); else if (Math.abs(dy) > 0.01) iy = Math.sign(dy); }
          } else { const inp = I[p.id]; ix = inp.x; iy = inp.y; press = inp.hit; inp.hit = false; }
          if (press) light(p, s);
          const ax = Math.abs(ix), ay = Math.abs(iy), dst = s.spd * dt;
          if (ax > 0.25 || ay > 0.25) {
            const first = ax >= ay ? ['x', Math.sign(ix)] : ['y', Math.sign(iy)], second = ax >= ay ? ['y', Math.sign(iy), ay] : ['x', Math.sign(ix), ax];
            if (moveAxis(s, first[0], first[1], dst) < 1e-4 && second[2] > 0.25) moveAxis(s, second[0], second[1], dst);
          }
          const c = Math.round(s.x), r = Math.round(s.y);
          if (s.pass && !bombs.some((b) => b.id === s.pass && b.c === c && b.r === r)) s.pass = 0;
          const got = pw.find((x) => x.c === c && x.r === r);
          if (got) { pw = d.pw = pw.filter((x) => x !== got); sfx('sparkle'); if (got.k === 'b') s.cap = Math.min(3, s.cap + 1); else if (got.k === 'r') s.range = Math.min(5, s.range + 1); else s.spd = Math.min(5.4, s.spd + 0.5); tell(p, { msg: got.k === 'b' ? 'One more firework' : got.k === 'r' ? 'Bigger blast' : 'Faster' }); }
          const f = flames.find((x) => x.cells.includes(at(c, r))); if (f) kill(p, f.pid);
        }
      };
      await tick(roundMs, (dt, el) => {
        now = el; rEl = el; d.left = roundMs - el; d.closing = !o.lobby && el > CLOSE_AT - 4000;
        sliced(dt, step);
        return o.lobby ? o.done() : ps.filter((p) => !P[p.id].out).length <= (ps.length > 1 ? 1 : 0);
      }, 16);
      if (!o.lobby) {
        const alive = ps.filter((p) => !P[p.id].out);
        for (const p of alive) { pts[p.id] += outN++; life[p.id] += rEl; }
        d.msg = alive.length === 1 ? alive[0].name + ' IS LEFT' : alive.length ? 'TIME' : 'NOBODY IS LEFT'; sfx('whistle'); await sleep(1500, true); d.msg = '';
      }
    }
    onInput(null);
    for (const p of ps) pts[p.id] += Math.min(rounds, revenge[p.id]); // a hit from the cart is worth a point, one a round at most
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id] * 1e6 + life[p.id]])), labels: labelsOf(ps, (p) => plural(pts[p.id], 'pt') + (revenge[p.id] ? `, ${revenge[p.id]} from the cart` : '')) };
  },
};

// ---------------------------------------------------------------- STANDOFF
// A duel on the phone: your rival stands down the street. Each phone times its own draw, so a slow link costs nobody a round.
// Both players pick how long the duel is. If they pick differently, a coin on the TV decides between the two.
// Slone's own words (slone.js) are mixed in. A word that is DRAW itself would be unfair, so it is left out.
const FAKES = [...HOUSE_FAKE_DRAWS.map((w) => String(w).toUpperCase().slice(0, 12)).filter((w) => w.trim() && w.trim() !== 'DRAW'), 'DRAPES', 'DRAWER', 'DRAGON', 'DRAMA', 'DRAIN', 'DRUM', 'DROP', 'DRIZZLE', 'DRAWBRIDGE', 'DRY CLEANING'];
const standoff = {
  id: 'standoff', name: 'STANDOFF', tag: 'DUEL', color: '#b5533c', min: 2, max: 2, duel: true,
  desc: ['Keep a thumb on the holster until the host says DRAW. Then drag up to your rival and let go.', 'He says other words first. Let go early and you lose the round.'],
  async run(d, ps, o) {
    const [a, b] = ps, other = (p) => (p === a ? b : a);
    Object.assign(d, { wins: zero(ps), state: 'vote', votes: {}, bo: 1, need: 1, round: 0, word: '', hold: {}, res: null, coin: null, best: {} });
    if (ps.length < 2) { await sleep(1500, true); return { scores: zero(ps, 1), labels: labelsOf(ps, () => 'nobody to duel') }; }
    let bo = 1;
    if (!o.practice) {
      const opts = [{ id: '1', label: 'ONE ROUND' }, { id: '3', label: 'BEST OF 3' }, { id: '5', label: 'BEST OF 5' }];
      await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'How long a duel?', options: opts }, 10000, '3', () => ({ value: pick(['1', '3', '3', '5']) })).then((v) => { d.votes[p.id] = Number(v) || 3; sfx('pick'); })));
      const va = d.votes[a.id], vb = d.votes[b.id];
      if (va === vb) { bo = va; d.state = 'agreed'; d.bo = bo; await sleep(1500, true); }
      else { // they want different things, so a coin picks between the two, where everyone can see it
        const k = rand(2); bo = k ? vb : va;
        d.coin = { opts: [va, vb], names: [a.name, b.name], pick: k, at: gnow(), done: false }; d.state = 'coin'; sfx('rattle'); say(`${a.name} and ${b.name} cannot agree. Coin flip.`);
        await sleep(2400, true); d.coin.done = true; d.bo = bo; sfx('coin'); await sleep(1700, true); say('');
      }
    }
    const need = d.need = Math.ceil(bo / 2); d.bo = bo;
    for (let round = 1; Math.max(d.wins[a.id], d.wins[b.id]) < need && round <= bo + 3; round++) {
      Object.assign(d, { round, state: 'hold', word: '', res: null, hold: {} });
      const sway = o.practice ? 0 : Math.min(1, (round - 1) * 0.4), rep = {};
      let armed = false, drawn = false, foul = null;
      onInput((p, m) => {
        if (m.type !== 'score' || !ps.includes(p)) return;
        if (m.hold != null) d.hold[p.id] = !!m.hold;
        if (m.foul && armed && !drawn && !foul) foul = p;
        if (m.ms != null && drawn && rep[p.id] == null) rep[p.id] = clamp(Number(m.ms) || 5000, 80, 5000);
      });
      ps.forEach((p) => { setView(p, { screen: 'standoff', rival: other(p).char, rivalHat: other(p).hat || 'none', rivalName: other(p).name, sway, line: o.practice ? 'PRACTICE' : `ROUND ${round}    YOU ${d.wins[p.id]} - ${d.wins[other(p).id]}`, n: round + (o.practice ? Math.random() : 0) }); if (p.bot) d.hold[p.id] = true; });
      await tick(7000, () => ps.every((p) => d.hold[p.id])); // both thumbs down, or we go anyway
      await sleep(600, true);
      armed = true; d.state = 'words'; for (const p of ps) tell(p, { arm: 1 });
      for (const w of shuffle(FAKES).slice(0, o.practice ? 1 : rand(4))) { // a few words that are not DRAW. A bot may flinch
        await tick(900 + Math.random() * 1300, () => !!foul); if (foul) break;
        d.word = w; d.wordAt = gnow(); sfx('pop'); for (const p of ps) { tell(p, { w }); if (p.bot && !foul && Math.random() < 0.04) foul = p; }
      }
      if (!foul) await tick(900 + Math.random() * 1700, () => !!foul);
      let winner = null;
      if (foul) { winner = other(foul); d.res = { winner: winner.id, foul: foul.id }; d.state = 'shot'; sfx('bad'); if (!o.practice) say(`${foul.name} drew early.`); tell(winner, { res: 'THEY DREW EARLY', sub: 'The round is yours.', good: 1 }); }
      else {
        drawn = true; d.state = 'draw'; d.word = 'DRAW!'; d.wordAt = gnow(); sfx('draw'); for (const p of ps) tell(p, { w: 'DRAW!', go: 1 });
        const botAt = {}; for (const p of ps) if (p.bot) botAt[p.id] = 380 + Math.random() * 520 + sway * 160;
        await tick(3600, (dt, el) => { // wait for both shots, but not for one that can no longer win
          for (const p of ps) if (botAt[p.id] != null && el >= botAt[p.id] && rep[p.id] == null) rep[p.id] = Math.round(botAt[p.id]);
          const got = ps.filter((p) => rep[p.id] != null).map((p) => rep[p.id]);
          return got.length === ps.length || (got.length > 0 && el > Math.min(...got) + 700);
        });
        const ra = rep[a.id], rb = rep[b.id];
        if (ra == null && rb == null) { d.res = { winner: null }; d.state = 'shot'; if (!o.practice) say('You both just stood there. Again!'); for (const p of ps) tell(p, { res: 'NOBODY DREW', sub: 'Again.' }); }
        else {
          winner = rb == null || (ra != null && ra <= rb) ? a : b; d.res = { winner: winner.id, ms: { ...rep } }; d.state = 'shot'; sfx('shoot');
          for (const p of ps) { if (rep[p.id] != null) d.best[p.id] = Math.min(d.best[p.id] || 9999, rep[p.id]); tell(p, p === winner ? { res: 'GOT THEM', sub: (rep[p.id] / 1000).toFixed(3) + ' s', good: 1 } : { res: 'TOO SLOW', sub: rep[p.id] != null ? (rep[p.id] / 1000).toFixed(3) + ' s' : 'You never fired.' }); }
        }
      }
      onInput(null);
      if (winner) { d.wins[winner.id]++; await sleep(500, true); sfx('frag'); }
      await sleep(2300, true);
      if (o.practice) break;
    }
    d.state = 'over';
    return { scores: Object.fromEntries(ps.map((p) => [p.id, d.wins[p.id] * 10000 + 5000 - (d.best[p.id] || 5000)])), labels: labelsOf(ps, (p) => plural(d.wins[p.id], 'round') + (d.best[p.id] ? `, best ${(d.best[p.id] / 1000).toFixed(3)} s` : '')) };
  },
};
void bench;

export const BIG3 = [lava, pyro, standoff];
