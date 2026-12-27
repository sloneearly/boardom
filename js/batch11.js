// Production batch 7, the last one (tv_batch11.js draws it; the phones use the pad to run and the "builder" app in phone_apps3.js to build).
//   SET BUILDERS   everyone puts one trap on the obstacle course, on their phone. Then everyone runs it, on the TV.
//                  Traps stay, so every round is nastier. A trap that drops a rival pays its builder.
//                  Whoever is out, or already at the flag, goes up to the rafters and drops sandbags on the rest.
//                  If nobody reaches the flag, the trap that dropped the most runners is cut before the next round.
import { sleep, sfx, say, setView, onInput, SPEED, pick, did } from './game.js?v=12270115';
import { tell, quip, labelsOf } from './biggames.js?v=12270115';
import { emitter, plural, clamp, ORD } from './kit.js?v=12270115';
import { play } from './arena.js?v=12270115';
import { LEVEL, surfaceAt } from './sets_level.js?v=12270115';
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
export const SETS = { ROUNDS: 3, BUILD: 20000, RUN: 34000, SPEED: 195, G: 1500, JUMP: 570, FIN: [5, 4, 3, 2, 2, 1, 1, 1], CATCH: 2, WIND: 320, BAG_CD: 2.4, RAFT: 196 };
const sets = {
  id: 'sets', name: 'SET BUILDERS', tag: 'BUILD AND RUN', color: '#c98a4a', min: 2, big: true,
  desc: ['First, on your phone: put one trap on the obstacle course. Then everyone runs it on the TV.', 'Reach the flag to score. A trap that drops a rival pays whoever built it. The traps stay for the next round.'],
  async run(d, ps, o) {
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), caught = d.caught = zero(ps), fins = zero(ps), P = d.pl = {}, rounds = o.lobby ? 1 : n >= 6 ? SETS.ROUNDS - 1 : SETS.ROUNDS, rd = {}; // a full table builds twice: the course only has room for so many traps
    Object.assign(d, { lobby: !!o.lobby, round: 0, rounds, phase: 'build', traps: [], balls: [], bags: [], left: 0, duration: 1, now: 0, placedBy: {}, order: [], all: false });
    for (const p of ps) P[p.id] = { x: LEVEL.START, y: LEVEL.FLOOR, vx: 0, vy: 0, on: true, out: false, fin: 0, f: 1, stun: 0, safe: 0, by: null, byAt: -9, ix: 0, jump: false, jn: 0, raft: false, hx: 475, cd: 0, ai: p.bot ? { sk: 0.5 + Math.random() * 0.45, t: 0 } : null };
    let now = 0, uid = 0;
    const put = (kind, x, y, by) => d.traps.push({ id: uid++, kind, x: Math.round(x), y, by, t: Math.random() * 1.5, on: false, gone: false, round: d.round });
    if (o.lobby) { put(1, 250, 540, null); put(2, 470, 540, null); put(3, 600, 540, null); put(0, 790, 540, null); } // the warm-up has one of each, so you can see what they do
    const addTrap = (p, kind, x, y) => {
      if (d.placedBy[p.id] || d.phase !== 'build') return;
      const pl = surfaceAt(x, y), lo = pl && Math.max(LEVEL.START + 70, pl[0] + 14), hi = pl && Math.min(LEVEL.FINISH - 50, pl[2] - 14), free = (v) => v >= lo && v <= hi && !d.traps.some((q) => Math.abs(q.x - v) < 46 && q.y === pl[1]);
      let spot = null; if (pl) for (let k = 0; k < 60 && spot == null; k++) { const v = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 6; if (free(v)) spot = v; } // somebody else got there first this round: slide along to the nearest gap
      if (spot == null) { tell(p, { h: { nope: Date.now() }, msg: pl ? 'That platform is full. Try another.' : 'Put it on a platform.', buzz: 60 }); return; }
      x = spot; put(clamp(kind | 0, 0, 3), x, pl[1], p.id); d.placedBy[p.id] = true; emit('placed', { x, y: pl[1], pid: p.id }); sfx('wood'); tell(p, { h: { placed: true }, msg: 'Placed. Watch the TV.', buzz: 30 });
    };
    onInput((p, m) => {
      const s = P[p.id]; if (!s || m.type !== 'g') return;
      if (m.rdy) { rd[p.id] = true; if (o.ready) o.ready(p); }
      if (m.act === 'trap') { addTrap(p, m.kind, Number(m.x) || 0, Number(m.y) || 0); return; }
      if (m.x != null) s.ix = clamp(Number(m.x) || 0, -1, 1); if (m.n > s.jn) { s.jn = m.n; s.jump = true; }
    });
    const hurt = (s, tr) => { s.by = tr.by; s.byTr = tr; s.byAt = now; };
    const landOk = (x, y) => LEVEL.PLATS.some((q) => Math.abs(q[1] - y) < 2 && x > q[0] + 4 && x < q[2] - 4) && !d.traps.some((tr) => tr.y === y && ((tr.kind === 2 && tr.gone && Math.abs(tr.x - x) < 30) || (tr.kind === 1 && Math.abs(tr.x - x) < 26)));
    const toRaft = (p, s, why) => { s.raft = true; s.hx = clamp(s.x, 120, 830); s.cd = 1.2; s.ix = 0; s.jump = false; tell(p, { lab: ['DROP'], cdb: [0, 1.2], msg: why + ' Drop sandbags!' }); };
    for (let r = 0; r < rounds; r++) {
      // ---- build: everyone at once, in secret
      d.round = r; d.phase = 'build'; d.placedBy = {}; d.balls = []; d.bags = []; d.order = []; d.all = false; for (const tr of d.traps) { tr.gone = false; tr.on = false; tr.rn = 0; }
      ps.forEach((p, i) => { Object.assign(P[p.id], { x: LEVEL.START + (i % 4) * 12 - 12, y: LEVEL.FLOOR, vx: 0, vy: 0, on: true, out: false, fin: 0, stun: 0, safe: 0, by: null, ix: 0, jump: false, raft: false, f: 1 });
        setView(p, { screen: 'touch', app: 'builder', title: 'SET BUILDERS', ready: !!o.lobby && !rd[p.id], lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, traps: d.traps.map((q) => [q.kind, q.x, q.y, q.by === p.id ? 1 : 0]), ms: (o.lobby ? 10000 : SETS.BUILD) * SPEED, status: o.lobby ? (rd[p.id] ? 'Ready! Keep practicing.' : '') : `Round ${r + 1} of ${rounds}. One trap.` }); });
      if (!o.lobby) say(r === 0 ? 'Everybody builds one trap. You\'ll be running through it too.' : r === rounds - 1 ? 'One more trap each, and this is the last run.' : 'Add another one. The old traps stay up.'); sfx('rattle');
      const buildMs = o.lobby ? 10000 : SETS.BUILD;
      await play({ ...o, lobby: false }, buildMs, (dt, el) => { d.left = buildMs - el; d.duration = buildMs;
        for (const p of ps) { const ai = P[p.id].ai; if (ai && !d.placedBy[p.id] && el > 1500 + ai.sk * 5000) for (let k = 0; k < 30 && !d.placedBy[p.id]; k++) { const pl = pick(LEVEL.PLATS); addTrap(p, Math.floor(Math.random() * 4), pl[0] + 20 + Math.random() * (pl[2] - pl[0] - 40), pl[1]); } }
        return ps.every((p) => d.placedBy[p.id]) || (o.lobby && o.done()); });
      if (o.lobby && o.done()) break;
      // ---- the new traps come out from under their sheets, then the run
      d.phase = 'ready'; emit('reveal', { n: d.traps.filter((q) => q.round === r && q.by).length }); sfx('drum');
      for (const p of ps) setView(p, { screen: 'pad', title: 'SET BUILDERS', stick: 'MOVE', btns: [['JUMP', '#5bb04a']], ready: !!o.lobby && !rd[p.id], status: o.lobby && rd[p.id] ? 'Ready! Keep practicing.' : 'Get to the flag!' });
      await sleep(o.lobby ? 900 : 2200, true);
      d.phase = 'run'; let placed = 0; emit('go', {}); sfx('go'); const runMs = o.lobby ? 15000 : SETS.RUN;
      await play({ ...o, lobby: false }, runMs, (dt, el) => {
        now = el / 1000; d.now = now; d.left = runMs - el; d.duration = runMs;
        for (const tr of d.traps) { tr.t += dt;
          if (tr.kind === 3) { if (tr.t > 2.1) { tr.t = 0; tr.on = true; d.balls.push({ x: tr.x - 44, y: tr.y - 22, tr }); emit('boom', { x: tr.x - 40, y: tr.y - 24 }); sfx('thud'); } else if (tr.t > 0.2) tr.on = false; }
          if (tr.kind === 1 && tr.t > 0.3) tr.on = false;
          if (tr.kind === 2 && tr.on && !tr.gone && tr.t > 0.3) { tr.gone = true; emit('crack', { x: tr.x, y: tr.y }); sfx('wood'); } }
        for (const b of d.balls) b.x -= 330 * dt; d.balls = d.balls.filter((b) => b.x > LEVEL.X0 - 20 && !b.hit);
        const running = ps.filter((p) => !P[p.id].raft);
        for (const p of ps) { const s = P[p.id], ai = s.ai; s.cd -= dt;
          if (s.raft) { // up in the rafters: walk along, drop a sandbag
            if (ai) { const tg = running.reduce((a, q) => (!a || P[q.id].x > P[a.id].x ? q : a), null); if (tg) { const want = P[tg.id].x + 70; s.ix = clamp((want - s.hx) / 40, -1, 1); if (Math.abs(want - s.hx) < 26 && s.cd <= 0 && Math.random() < 0.06) s.jump = true; } else s.ix = 0; }
            s.hx = clamp(s.hx + s.ix * 420 * dt, 60, 890);
            if (s.jump && s.cd <= 0) { s.cd = SETS.BAG_CD; d.bags.push({ x: s.hx, y: SETS.RAFT + 14, vy: 120, by: p.id }); emit('drop', { x: s.hx, pid: p.id }); sfx('hop'); tell(p, { cdb: [0, SETS.BAG_CD] }); }
            s.jump = false; continue; }
          if (ai) { ai.t -= dt; s.ix = s.stun > 0 ? 0 : 1;
            const edge = LEVEL.PLATS.find((q) => s.on && Math.abs(s.y - q[1]) < 2 && s.x > q[2] - 24 && s.x <= q[2]),
              hole = d.traps.find((q) => q.gone && Math.abs(q.y - s.y) < 4 && q.x - s.x > 30 && q.x - s.x < 62),
              near = d.traps.find((q) => !q.gone && q.kind !== 0 && Math.abs(q.y - s.y) < 4 && q.x - s.x > 26 && q.x - s.x < 60),
              ball = d.balls.find((q) => Math.abs(q.y - (s.y - 22)) < 20 && q.x - s.x > 20 && q.x - s.x < 90);
            const late = near && near.x - s.x < 34, ok = Math.random() > ai.sk || landOk(s.x + 0.76 * Math.max(80, s.vx), s.y); // a careful bot looks where it will come down
            if (s.on && ai.t <= 0 && (edge || hole || (ball && Math.random() < ai.sk * 0.6) || (near && (ok || late) && Math.random() < ai.sk * 0.6))) { ai.t = 0.3; s.jump = Math.random() < 0.9 + ai.sk * 0.1; } }
          s.stun -= dt; const want = s.stun > 0 ? 0 : s.ix * SETS.SPEED; s.vx += (want - s.vx) * Math.min(1, dt * (s.on ? 12 : 5)); if (Math.abs(s.ix) > 0.2) s.f = s.ix > 0 ? 1 : -1;
          if (s.jump && s.on && s.stun <= 0) { s.vy = -SETS.JUMP; s.on = false; sfx('hop'); emit('jump', { x: s.x, y: s.y }); } s.jump = false;
          let wind = false;
          for (const tr of d.traps) { if (tr.gone) continue; const dx = s.x - tr.x; // what each trap does to somebody in reach
            if (tr.kind === 0 && !wind && dx < -10 && dx > -150 && s.y > tr.y - 100 && s.y <= tr.y + 2) { wind = true; s.vx -= SETS.WIND * dt; hurt(s, tr); }
            if (tr.kind === 1 && Math.abs(dx) < 22 && s.on && Math.abs(s.y - tr.y) < 3) { s.vy = -900; s.vx = -130; s.on = false; tr.on = true; tr.t = 0; hurt(s, tr); emit('boing', { x: tr.x, y: tr.y, pid: p.id }); sfx('hop'); tell(p, { buzz: 40 }); }
            if (tr.kind === 2 && Math.abs(dx) < 30 && s.on && Math.abs(s.y - tr.y) < 3 && !tr.on) { tr.on = true; tr.t = 0; emit('creak', { x: tr.x, y: tr.y }); } }
          for (const b of d.balls) if (!b.hit && Math.abs(b.x - s.x) < 20 && Math.abs(b.y - (s.y - 22)) < 28) { b.hit = true; s.vx = -300; s.vy = -260; s.on = false; s.stun = 0.5; hurt(s, b.tr); emit('hit', { x: s.x, y: s.y - 20, pid: p.id }); sfx('hit'); tell(p, { buzz: 60 }); }
          for (const b of d.bags) if (!b.hit && s.safe < now && Math.abs(b.x - s.x) < 24 && b.y > s.y - 58 && b.y < s.y) { b.hit = true; s.stun = 0.6; s.vx = 0; s.safe = now + 1.6; emit('bonk', { x: s.x, y: s.y - 50, pid: p.id, by: b.by }); sfx('thud'); tell(p, { buzz: 80, msg: 'Bonk. A sandbag.' }); }
          s.vy += SETS.G * dt; const py = s.y; s.x = clamp(s.x + s.vx * dt, LEVEL.X0 + 10, LEVEL.X1 - 10); s.y += s.vy * dt; s.on = false;
          for (const q of LEVEL.PLATS) { if (s.x < q[0] - 6 || s.x > q[2] + 6 || s.vy < 0 || py > q[1] + 1 || s.y < q[1]) continue;
            const hole = d.traps.find((tr) => tr.kind === 2 && tr.gone && tr.y === q[1] && Math.abs(s.x - tr.x) < 26); if (hole) { hurt(s, hole); continue; }
            s.y = q[1]; s.vy = 0; s.on = true; }
          if (s.y > LEVEL.DEEP) { // down the hole
            const fresh = now - s.byAt < 2.4, b = s.by != null && fresh ? ps.find((q) => q.id === s.by) : null, rival = b && b !== p; s.out = true; if (fresh && s.byTr) s.byTr.rn = (s.byTr.rn || 0) + 1;
            if (rival) { if (!o.lobby) pts[b.id] += SETS.CATCH; caught[b.id]++; tell(b, { msg: `Your trap got ${p.name}! +${SETS.CATCH}`, buzz: [40, 40, 80], glow: '#7dff8a' }); }
            emit('fell', { x: s.x, pid: p.id, by: rival ? b.id : null, own: !!(b && !rival) }); sfx('aww'); tell(p, { buzz: [100, 50, 150], flash: '#d9463b' });
            if (o.lobby) { Object.assign(s, { x: LEVEL.START, y: LEVEL.FLOOR, vx: 0, vy: 0, out: false, on: true, by: null }); tell(p, { msg: 'You fell. Back to the start.' }); }
            else { if (rival) quip(`${b.name}'s trap gets ${p.name}.`); toRaft(p, s, b ? (rival ? `${b.name}'s trap got you.` : 'Your own trap got you.') : 'You fell.'); } }
          else if (s.x >= LEVEL.FINISH && s.on) { // the flag
            s.fin = ++placed; d.order.push(p.id); fins[p.id]++; emit('flag', { pid: p.id, place: placed }); did(p, 'REACHED THE FLAG'); sfx('fanfare'); tell(p, { buzz: [40, 40, 120], glow: '#ffe08a' });
            if (o.lobby) { Object.assign(s, { x: LEVEL.START, y: LEVEL.FLOOR, vx: 0, fin: 0 }); placed = 0; tell(p, { msg: 'Flag! Go again.' }); } else toRaft(p, s, `At the flag, ${ORD[placed - 1]}!`); } }
        for (const b of d.bags) { b.vy += 1400 * dt; b.y += b.vy * dt; if (!b.hit) { const q = LEVEL.PLATS.find((q) => b.x > q[0] && b.x < q[2] && b.y >= q[1] && b.y - b.vy * dt < q[1]); if (q) { b.hit = true; emit('thud', { x: b.x, y: q[1] }); } } }
        d.bags = d.bags.filter((b) => !b.hit && b.y < LEVEL.DEEP);
        return ps.every((p) => P[p.id].out || P[p.id].fin) || (o.lobby && o.done());
      });
      if (o.lobby) { if (o.done()) break; r--; continue; }
      // ---- the round's result. If everybody got there, the course was too easy and the flag pays nothing
      const got = ps.filter((p) => P[p.id].fin), all = got.length === n; d.phase = 'tally'; d.all = all; d.bags = []; d.balls = [];
      if (!all) for (const p of got) pts[p.id] += SETS.FIN[P[p.id].fin - 1] || 1;
      for (const p of ps) tell(p, { off: 1, msg: P[p.id].fin ? (all ? 'Everybody made it. No points for the flag.' : `+${SETS.FIN[P[p.id].fin - 1] || 1} for the flag.`) : 'No flag this round.' });
      emit('tally', { all, n: got.length }); sfx(all ? 'aww' : 'whistle');
      const worst = Math.max(0, ...d.traps.map((q) => q.rn || 0)), cut = !got.length && r < rounds - 1 && worst > 0 ? d.traps.filter((q) => (q.rn || 0) === worst) : [];
      say(all ? "Everybody made it, so the flag's worth nothing." : got.length ? `${plural(got.length, 'runner')} made it.` : cut.length ? "Not one of you finished. I'm having the worst trap taken out." : 'Not one of you finished. Lovely building.'); await sleep(cut.length ? 2000 : 3400, true);
      if (cut.length) { d.traps = d.traps.filter((q) => !cut.includes(q)); for (const q of cut) emit('cut', { x: q.x, y: q.y }); sfx('crash'); await sleep(1800, true); } // nobody at the flag: the trap that dropped the most runners goes, so the course cannot stay impossible
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(fins[p.id], 'flag')}, trapped ${caught[p.id]}`) };
  },
};
export const BATCH11 = [sets];
