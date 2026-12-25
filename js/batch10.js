// Production batch 7 (tv_batch10.js draws these). Two more races on Blob Derby's first-person racer (phone_kart.js):
//   OFFICE CHAIR DOWNHILL   everyone on an office chair, three laps, and a wrecking ball that rolls up behind the pack
//   GETAWAY                 crews of two. The driver drives from the driver's seat. The passenger looks out of the back
//                           window (phone_apps3.js, the "rear" app) and throws money bags at cops and rival cars
// Each driver's phone moves its own car and tells the TV where it is. The TV is the referee and runs the bots.
import { tick, sleep, sfx, say, setView, waitView, onInput, cast, shuffle, SPEED } from './game.js?v=12250822';
import { tell, quip, labelsOf } from './biggames.js?v=12250822';
import { TRACK, trackSpot } from './track.js?v=12250822';
import { clamp, emitter, ORD, plural } from './kit.js?v=12250822';

const { N, pts: TP } = TRACK, at = (i) => TP[((Math.round(i) % N) + N) % N];
// Put the racers on the grid, listen to the phones, and step the bots. Returns what both games need.
function grid(d, drivers, o) {
  const P = d.pl = {};
  drivers.forEach((p, i) => { const idx = N - 3 - Math.floor(i / 2) * 3, [x, y] = at(idx), [x2, y2] = at(idx + 1), h = Math.atan2(y2 - y, x2 - x), side = (i % 2 ? 1 : -1) * 17;
    P[p.id] = { x: x - Math.sin(h) * side, y: y + Math.cos(h) * side, h, v: 0, idx, prog: idx - N, lap: 0, boosts: 3, boost: 0, spin: 0, off: false, fin: 0, slow: 0, n: i, ai: p.bot ? { skill: 0.78 + Math.random() * 0.16, lane: (Math.random() - 0.5) * 34, t: 1 + Math.random() * 3 } : null }; });
  return P;
}
const lapOf = (s) => Math.floor(s.prog / N) + 1;
function botStep(s, dt, live) { // one bot racer, one small step
  const ai = s.ai, [x, y] = at(s.idx + 7), [x2, y2] = at(s.idx + 8), hh = Math.atan2(y2 - y, x2 - x), tx = x - Math.sin(hh) * ai.lane - s.x, ty = y + Math.cos(hh) * ai.lane - s.y, l = Math.hypot(tx, ty) || 1, ix = (tx / l) * ai.skill, iy = (ty / l) * ai.skill, m = live ? Math.min(1, Math.hypot(ix, iy)) : 0;
  ai.t -= dt; let press = false; if (ai.t <= 0) { ai.t = 2 + Math.random() * 4; press = s.boosts > 0 && !s.off; }
  s.boost -= dt; s.slow -= dt;
  if (s.spin > 0) { s.spin -= dt; s.h += 11 * dt; } else if (m > 0.2) { let dh = Math.atan2(iy, ix) - s.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; s.h += clamp(dh, -4.4 * dt, 4.4 * dt); }
  if (press && s.boost <= 0 && !s.fin) { s.boosts--; s.boost = 1.3; }
  const want = (s.fin ? 60 : 218 * (m > 0.2 ? m : 0)) * (s.boost > 0 ? 1.55 : 1) * (s.off ? 0.45 : 1) * (s.spin > 0 ? 0.5 : 1) * (s.slow > 0 ? 0.4 : 1);
  s.v += (want - s.v) * Math.min(1, dt * (want < s.v ? 3.5 : 2.2));
  s.x = clamp(s.x + Math.cos(s.h) * s.v * dt, 50, 900); s.y = clamp(s.y + Math.sin(s.h) * s.v * dt, 146, 578);
  const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4;
  if (!s.spin && !s.fin) for (const k of TRACK.slicks) { const [kx, ky] = at(k); if (Math.hypot(kx - s.x, ky - s.y) < 20) s.spin = 0.7; }
}
const rowsOf = (drivers, P) => drivers.map((p) => { const s = P[p.id]; return [Math.round(s.x * 10), Math.round(s.y * 10), Math.round(s.h * 100), (s.boost > 0 ? 1 : 0) | (s.spin > 0 ? 2 : 0) | (s.fin ? 4 : 0), s.lap]; });
const kartView = (p, i, drivers, P, extra) => ({ screen: 'kart', me: i, names: drivers.map((q) => q.name), chars: drivers.map((q) => q.char), hats: drivers.map((q) => q.hat || 'none'), spawn: [P[p.id].x, P[p.id].y, P[p.id].h, P[p.id].idx], ...extra });
const listen = (P, o, live, onLap, more) => onInput((p, m) => {
  if (m.rdy && o.ready) o.ready(p); const s = P[p.id];
  if (!s || m.type !== 'kart') { if (more) more(p, m); return; }
  if (s.fin || !Number.isFinite(m.x) || !Number.isFinite(m.y) || !live()) return;
  s.x = clamp(m.x, 50, 900); s.y = clamp(m.y, 146, 578); s.h = Number(m.h) || 0; s.v = clamp(Number(m.v) || 0, 0, 400); s.boost = m.b ? 0.3 : 0; s.spin = m.sp ? 0.3 : 0;
  const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4; onLap(p, s);
});
const bumps = (drivers, P, now) => { for (let i = 0; i < drivers.length; i++) for (let j = i + 1; j < drivers.length; j++) { const pa = drivers[i], pb = drivers[j], a = P[pa.id], b = P[pb.id], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= 30 || dd < 0.01) continue; const k = (30 - dd) / 2 / dd;
  for (const [q, s, sg] of [[pa, a, -1], [pb, b, 1]]) { if (q.bot) { s.x += dx * k * sg; s.y += dy * k * sg; } else if (now - (s.bumpAt || 0) > 120) { s.bumpAt = now; cast(q, { bx: dx * k * sg, by: dy * k * sg }); } } } };
// slow a person's car for a moment: the racer on the phone loses a tenth of its speed for every nudge it is sent
const drag = (p, s, now) => { if (!p.bot && s.slow > 0 && now - (s.dragAt || 0) > 90) { s.dragAt = now; cast(p, { bx: 0, by: 0 }); } };

// ---------------------------------------------------------------- OFFICE CHAIR DOWNHILL
export const CHAIRS = { LAPS: 3, GATE: 3500, TAIL: 14000, PTS: [10, 7, 5, 4, 3, 2, 1, 1], BALL: 5.6, HEAD: 26 };
const chairs = {
  id: 'chairs', name: 'OFFICE CHAIR DOWNHILL', tag: 'RACE', color: '#4a8fd1', min: 2, duel: true, big: true, ring: true,
  desc: ['Race office chairs round the lot, three laps, from your own seat. Drag to steer. TUCK is a burst of speed.', 'A wrecking ball rolls up behind the pack. If it gets you, you spin, and then you get two free tucks to catch up.'],
  async run(d, ps, o) {
    const n = ps.length, emit = emitter(d), real = !o.lobby, dur = o.lobby ? o.dur || 40000 : 120000, P = grid(d, ps, o), pts = d.pts = Object.fromEntries(ps.map((p) => [p.id, 0])), hits = Object.fromEntries(ps.map((p) => [p.id, 0]));
    Object.assign(d, { lobby: !!o.lobby, laps: CHAIRS.LAPS, order: ps.map((p) => p.id), left: dur, duration: dur, now: 0, gate: real ? CHAIRS.GATE : 0, ball: null, tail: 0, phase: real ? 'gate' : 'race' });
    let now = 0, lastCast = -999, firstFin = 0, gateOpen = !real, ballProg = -CHAIRS.HEAD - 20, ballHold = 0;
    const running = () => ps.slice().sort((a, b) => (P[a.id].fin || 1e12) - (P[b.id].fin || 1e12) || P[b.id].prog - P[a.id].prog);
    const onLap = (p, s) => { const lap = lapOf(s); if (lap <= s.lap) return; s.lap = lap; if (lap < 1) return; if (real && lap > CHAIRS.LAPS) { s.fin = now; const nth = ps.filter((q) => P[q.id].fin).length; pts[p.id] = CHAIRS.PTS[nth - 1] || 1; if (!firstFin) { firstFin = now; emit('first', { pid: p.id }); sfx('fanfare'); quip(`${p.name} is down first!`); } else sfx('coin'); emit('home', { pid: p.id, nth }); tell(p, { fin: nth, buzz: [60, 40, 120], flash: '#ffe08a' }); return; } tell(p, { lap }); if (lap > 1) { s.boosts++; tell(p, { whip: 1 }); } };
    listen(P, o, () => gateOpen, onLap);
    ps.forEach((p, i) => setView(p, kartView(p, i, ps, P, { chair: 1, boostName: 'TUCK', gate: (real ? CHAIRS.GATE : 0) * SPEED, laps: o.lobby ? 0 : CHAIRS.LAPS, duration: dur * SPEED })));
    if (real) say("Three laps on office chairs. I've borrowed a wrecking ball.");
    await tick(dur + d.gate, (dt, el) => {
      now = el; d.now = el; if (!gateOpen) { d.gate = CHAIRS.GATE - el; if (el >= CHAIRS.GATE) { gateOpen = true; d.gate = 0; d.phase = 'race'; emit('off'); sfx('go'); } }
      d.left = dur - Math.max(0, el - (real ? CHAIRS.GATE : 0));
      for (let left = dt; left > 1e-6; left -= 0.02) { const h = Math.min(0.02, left);
        for (const p of ps) { const s = P[p.id]; if (s.ai) { botStep(s, h, gateOpen); if (!s.fin) onLap(p, s); } else { s.boost -= h; s.spin -= h; s.slow -= h; drag(p, s, now); } }
        if (gateOpen) bumps(ps, P, now);
        // the ball: it keeps a set distance behind the leader at most, so the back of the pack is always in its way
        if (gateOpen && real) { const racing = ps.filter((p) => !P[p.id].fin), lead = Math.max(...ps.map((p) => P[p.id].prog)); ballHold -= h;
          if (ballHold <= 0) ballProg = Math.max(ballProg + CHAIRS.BALL * h * (1 + el / 90000), lead - CHAIRS.HEAD - 30);
          const [bx, by] = at(ballProg); d.ball = { x: bx, y: by, prog: ballProg, hold: ballHold > 0 };
          for (const p of racing) { const s = P[p.id]; if (s.prog > ballProg + 4) s.passed = false; if (s.prog < ballProg + 1.5 && !s.passed && s.spin <= 0 && (s.safe || 0) < now) { s.passed = true; s.safe = now + 5000; s.spin = 0.9; s.slow = 0.9; s.boosts += 2; hits[p.id]++; ballHold = 2.2; ballProg -= 5; emit('ball', { x: s.x, y: s.y, pid: p.id }); sfx('crash'); tell(p, { whip: 2, buzz: [120, 60, 200], flash: '#d9463b' }); quip(`The ball gets ${p.name}. That's worth two free tucks.`); } } } }
      d.order = running().map((p) => p.id); if (firstFin) d.tail = Math.max(0, CHAIRS.TAIL - (el - firstFin));
      if (el - lastCast >= 90) { lastCast = el; const rows = rowsOf(ps, P); for (const p of ps) if (!p.bot) cast(p, { c: rows, r: d.order.indexOf(p.id) + 1, l: Math.round(d.left * SPEED) }); }
      if (o.lobby) return o.done();
      return ps.every((p) => P[p.id].fin) || (firstFin && el - firstFin > CHAIRS.TAIL);
    }, 16);
    onInput(null);
    if (o.lobby) return { scores: pts, labels: {} };
    const fin = running(); fin.forEach((p, i) => { if (!P[p.id].fin) pts[p.id] = Math.max(1, (CHAIRS.PTS[i] || 1) - 1); }); d.phase = 'end'; emit('end'); sfx('whistle');
    for (const p of ps) setView(p, waitView(`You came ${ORD[fin.indexOf(p)]}. Watch the TV.`)); await sleep(2600, true);
    return { scores: pts, labels: labelsOf(ps, (p) => `${ORD[fin.indexOf(p)]}${hits[p.id] ? ', hit by the ball ' + (hits[p.id] > 1 ? hits[p.id] + ' times' : 'once') : ''}`) };
  },
};

// ---------------------------------------------------------------- GETAWAY
// The passenger's phone gets { rv: { cars: [[kind, id, how far behind, across, flag]], bags, lap, place } } and sends { act: 'throw', kind, id }.
export const GETAWAY = { LAPS: 3, GATE: 4000, TAIL: 14000, PTS: [10, 6, 3, 1], RANGE: 16, COP: 5.2 };
const getaway = {
  id: 'getaway', name: 'GETAWAY', tag: 'CREWS OF 2', color: '#2f8a2f', min: 4, max: 8, sizes: [4, 6, 8], big: true,
  desc: ['Crews of two flee the casino. One drives, from the driver\'s seat. One looks out of the back window.', 'Passengers: tap a cop or a rival car to throw a money bag at it. Cops that catch you slow you down. Three laps to the docks.'],
  async run(d, ps, o) {
    const n = ps.length, emit = emitter(d), real = !o.lobby, dur = o.lobby ? o.dur || 40000 : 125000, crewN = n / 2;
    const order = (o.teams && o.teams.length === crewN && o.teams.every((t2) => t2.length === 2) ? o.teams.flat().map((id) => ps.find((p) => p.id === id)) : shuffle(ps)), crews = d.crews = Array.from({ length: crewN }, (_, i) => ({ i, drv: order[i * 2], pas: order[i * 2 + 1], bags: 0, hits: 0, bust: 0, place: 0 }));
    const drivers = crews.map((c) => c.drv), P = grid(d, drivers, o), crewOf = (p) => crews.find((c) => c.drv === p || c.pas === p);
    const cops = d.cops = []; let now = 0, lastCast = -999, firstFin = 0, gateOpen = !real, copT = 6, copId = 0;
    Object.assign(d, { lobby: !!o.lobby, laps: GETAWAY.LAPS, order: drivers.map((p) => p.id), left: dur, duration: dur, now: 0, gate: real ? GETAWAY.GATE : 0, tail: 0, phase: real ? 'gate' : 'race', bags: [] });
    const running = () => crews.slice().sort((a, b) => (P[a.drv.id].fin || 1e12) - (P[b.drv.id].fin || 1e12) || P[b.drv.id].prog - P[a.drv.id].prog);
    const onLap = (p, s) => { const lap = lapOf(s); if (lap <= s.lap) return; s.lap = lap; if (lap < 1) return; const c = crewOf(p); if (real && lap > GETAWAY.LAPS) { s.fin = now; c.place = crews.filter((q) => P[q.drv.id].fin).length; if (!firstFin) { firstFin = now; emit('first', { crew: c.i }); sfx('fanfare'); quip(`${c.drv.name} and ${c.pas.name} reach the docks!`); } else sfx('coin'); tell(p, { fin: c.place, buzz: [60, 40, 120], flash: '#ffe08a' }); tell(c.pas, { glow: '#ffe08a', buzz: [60, 40, 120] }); return; } tell(p, { lap }); };
    const throwAt = (pas, kind, id) => { const c = crewOf(pas); if (!c || c.pas !== pas || !gateOpen || now - (c.thrAt || -9999) < 700) return; const me = P[c.drv.id]; if (me.fin) return; c.thrAt = now; c.bags++;
      if (kind === 0) { const cop = cops.find((q) => q.id === id); if (!cop || cop.stun > 0 || me.prog - cop.prog > GETAWAY.RANGE || me.prog - cop.prog < -2) { emit('bag', { from: [me.x, me.y], to: at(me.prog - 6), hit: false }); return; } cop.stun = 4.5; cop.prog -= 4; c.hits++; emit('bag', { from: [me.x, me.y], to: at(cop.prog), hit: true }); sfx('hit'); tell(pas, { buzz: 30 }); }
      else { const rc = crews[id]; if (!rc || rc === c) return; const r = P[rc.drv.id], gap = me.prog - r.prog; if (r.fin || gap > GETAWAY.RANGE || gap < -2 || (r.safe || 0) > now) { emit('bag', { from: [me.x, me.y], to: at(me.prog - 6), hit: false }); return; } r.slow = 1.4; r.safe = now + 3500; c.hits++; emit('bag', { from: [me.x, me.y], to: [r.x, r.y], hit: true }); sfx('hit'); tell(pas, { buzz: 30 }); tell(rc.drv, { buzz: [60, 40, 60], flash: '#d9463b' }); tell(rc.pas, { buzz: 40 }); } };
    listen(P, o, () => gateOpen, onLap, (p, m) => { if (m.type === 'g' && m.act === 'throw') throwAt(p, m.kind | 0, m.id | 0); });
    crews.forEach((c, i) => { setView(c.drv, kartView(c.drv, i, drivers, P, { boostName: 'NITRO', gate: (real ? GETAWAY.GATE : 0) * SPEED, laps: o.lobby ? 0 : GETAWAY.LAPS, duration: dur * SPEED, note: `DRIVE. ${c.pas.name}|HAS THE BACK WINDOW` }));
      setView(c.pas, { screen: 'touch', app: 'rear', title: 'GETAWAY', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, range: GETAWAY.RANGE, driver: c.drv.name, status: '' }); });
    if (real) say('Whoever isn\'t driving gets the back window and a bag of money for the cops.');
    await tick(dur + d.gate, (dt, el) => {
      now = el; d.now = el; if (!gateOpen) { d.gate = GETAWAY.GATE - el; if (el >= GETAWAY.GATE) { gateOpen = true; d.gate = 0; d.phase = 'race'; emit('off'); sfx('go'); } }
      d.left = dur - Math.max(0, el - (real ? GETAWAY.GATE : 0));
      for (let left = dt; left > 1e-6; left -= 0.02) { const h = Math.min(0.02, left);
        for (const p of drivers) { const s = P[p.id]; if (s.ai) { botStep(s, h, gateOpen); if (!s.fin) onLap(p, s); } else { s.boost -= h; s.spin -= h; s.slow -= h; drag(p, s, now); } }
        if (!gateOpen) continue; bumps(drivers, P, now);
        // cops: one more every so often. They chase the car in front of them and slow whoever they catch
        copT -= h; const cap = o.lobby ? 2 : Math.min(2 + crewN, 2 + Math.floor(el / 28000)); if (copT <= 0 && cops.length < cap) { copT = o.lobby ? 5 : 7; const back = Math.min(...drivers.map((p) => P[p.id].prog)); cops.push({ id: copId++, prog: back - 18, lane: (Math.random() - 0.5) * 40, stun: 0, hitT: 0 }); emit('cop'); sfx('whistle'); }
        for (const cop of cops) { cop.hitT -= h; if (cop.stun > 0) { cop.stun -= h; continue; } const ahead = drivers.map((p) => P[p.id]).filter((s) => !s.fin && s.prog > cop.prog - 1).sort((a, b) => a.prog - b.prog)[0]; cop.prog += GETAWAY.COP * h * (ahead && ahead.prog - cop.prog > 30 ? 1.6 : 1);
          if (ahead && ahead.prog - cop.prog < 1.6 && cop.hitT <= 0) { const pd = drivers.find((p) => P[p.id] === ahead), c = crewOf(pd); ahead.slow = 1.6; cop.hitT = 3.5; cop.prog -= 3; c.bust++; emit('bust', { x: ahead.x, y: ahead.y, crew: c.i }); sfx('crash'); tell(pd, { buzz: [100, 50, 150], flash: '#4a6fd1' }); tell(c.pas, { buzz: [100, 50, 150], flash: '#4a6fd1' }); if (real) quip(`The cops catch ${pd.name}.`); }
          const [x, y] = at(cop.prog), [x2, y2] = at(cop.prog + 1), hh = Math.atan2(y2 - y, x2 - x); cop.x = x - Math.sin(hh) * cop.lane; cop.y = y + Math.cos(hh) * cop.lane; cop.h = hh; }
        // a bot in the back seat throws at whatever is closest behind
        for (const c of crews) { if (!c.pas.bot) continue; c.botT = (c.botT || 1) - h; if (c.botT > 0) continue; c.botT = 1.2 + Math.random() * 1.6; const me = P[c.drv.id], cop = cops.filter((q) => q.stun <= 0 && me.prog - q.prog < GETAWAY.RANGE && me.prog - q.prog > -1).sort((a, b) => b.prog - a.prog)[0], rc = crews.filter((q) => q !== c && me.prog - P[q.drv.id].prog < GETAWAY.RANGE && me.prog - P[q.drv.id].prog > 0)[0]; if (cop && Math.random() < 0.6) throwAt(c.pas, 0, cop.id); else if (rc && Math.random() < 0.35) throwAt(c.pas, 1, rc.i); } }
      const run = running(); d.order = run.map((c) => c.drv.id); if (firstFin) d.tail = Math.max(0, GETAWAY.TAIL - (el - firstFin));
      if (el - lastCast >= 90) { lastCast = el; const rows = rowsOf(drivers, P);
        for (const c of crews) { const me = P[c.drv.id], place = run.indexOf(c) + 1; if (!c.drv.bot) cast(c.drv, { c: rows, r: place, l: Math.round(d.left * SPEED) });
          if (!c.pas.bot) { const [ax, ay] = at(me.idx), [ax2, ay2] = at(me.idx + 1), hh = Math.atan2(ay2 - ay, ax2 - ax), across = (x, y) => Math.round(-(x - me.x) * Math.sin(hh) + (y - me.y) * Math.cos(hh));
            const cars = cops.filter((q) => me.prog - q.prog < GETAWAY.RANGE + 6 && me.prog - q.prog > -1).map((q) => [0, q.id, Math.round((me.prog - q.prog) * 10) / 10, across(q.x || me.x, q.y || me.y), q.stun > 0 ? 1 : 0]).concat(crews.filter((q) => q !== c && me.prog - P[q.drv.id].prog < GETAWAY.RANGE + 6 && me.prog - P[q.drv.id].prog > -1).map((q) => [1, q.i, Math.round((me.prog - P[q.drv.id].prog) * 10) / 10, across(P[q.drv.id].x, P[q.drv.id].y), P[q.drv.id].slow > 0 ? 1 : 0, q.drv.char]));
            cast(c.pas, { rv: { cars, lap: clamp(me.lap, 1, GETAWAY.LAPS), place, slow: me.slow > 0 ? 1 : 0, fin: me.fin ? 1 : 0, hits: c.hits } }); } } }
      if (o.lobby) return o.done();
      return crews.every((c) => P[c.drv.id].fin) || (firstFin && el - firstFin > GETAWAY.TAIL);
    }, 16);
    onInput(null);
    if (o.lobby) return { scores: Object.fromEntries(ps.map((p) => [p.id, 0])), labels: {} };
    const fin = running(); fin.forEach((c, i) => { c.place = i + 1; }); d.phase = 'end'; emit('end'); sfx('whistle'); for (const p of ps) setView(p, waitView(`Your crew came ${ORD[crewOf(p).place - 1]}. Watch the TV.`)); await sleep(2800, true);
    return { deltas: Object.fromEntries(ps.map((p) => [p.id, GETAWAY.PTS[crewOf(p).place - 1] || 1])), labels: labelsOf(ps, (p) => { const c = crewOf(p); return `${ORD[c.place - 1]} with ${(c.drv === p ? c.pas : c.drv).name}, ${plural(c.hits, 'bag')} on target`; }) };
  },
};
export const BATCH10 = [chairs, getaway];
