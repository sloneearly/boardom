// THE FIX IS IN: a horse race where nobody is only trying to win. tv_fix.js draws it as a race-day broadcast.
// It runs on Blob Derby's first-person racer (phone_kart.js, with horses): each phone rides its own horse and
// tells the TV where it is. Before the gate opens every jockey gets a secret order on their phone:
//   WIN THE RACE / FINISH LAST / FINISH EXACTLY 3RD / FINISH AHEAD OF somebody / FINISH BEHIND somebody
// Do what your order says and you score 10. WHIP is the boost, WHOA reins the horse in, and so does the grass.
// On the last lap anyone whose order is slipping away gets one more whip. Fifteen seconds after the first horse
// is home the stragglers are placed where they stand, so two people who both want to be last cannot wait for ever.
// Afterwards everyone guesses what one rival was up to (4 more points), and the stewards open every envelope.
import { tick, sleep, sfx, say, setView, waitView, onInput, cast, ask, shuffle, SPEED } from './game.js?v=12250822';
import { tell, labelsOf } from './biggames.js?v=12250822';
import { TRACK, trackSpot } from './track.js?v=12250822';
import { clamp, emitter, ORD } from './kit.js?v=12250822';

export const FIX = { LAPS: 3, GATE: 6500, TAIL: 15000 };
const textOf = (o, name) => (o.type === 'win' ? 'WIN THE RACE' : o.type === 'last' ? 'FINISH LAST' : o.type === 'notlast' ? 'DO NOT|FINISH LAST' : o.type === 'nth' ? `FINISH EXACTLY|${ORD[o.k - 1].toUpperCase()}` : o.type === 'beat' ? `FINISH AHEAD OF|${name(o.x)}` : `FINISH BEHIND|${name(o.x)}`);
const metBy = (o, place, n, pid) => (o.type === 'win' ? place[pid] === 1 : o.type === 'last' ? place[pid] === n : o.type === 'notlast' ? place[pid] < n : o.type === 'nth' ? place[pid] === o.k : o.type === 'beat' ? place[pid] < place[o.x] : place[pid] > place[o.x]);

const fix = {
  id: 'fix', name: 'THE FIX IS IN', tag: 'RACE', color: '#5bb04a', min: 3, big: true,
  desc: ['A horse race. Your phone gives you a secret order: win, lose, or finish in an exact place.', 'Do what it says to score. WHIP to go, WHOA to slow down. Then guess what a rival was up to.'],
  async run(d, ps, o) {
    const { N, pts } = TRACK, LAPS = FIX.LAPS, n = ps.length, dur = o.lobby ? o.dur || 40000 : 125000, P = d.pl = {}, emit = emitter(d);
    const at = (i) => pts[((i % N) + N) % N], real = !o.lobby, nameOf = (id) => (ps.find((p) => p.id === id) || {}).name || '?';
    Object.assign(d, { duration: dur, left: dur, laps: LAPS, lobby: !!o.lobby, order: ps.map((p) => p.id), phase: real ? 'brief' : 'race', line: '', lineAt: 0, orders: null, gate: 0, tail: 0, place: null, rev: null, guess: null, final: false, now: 0 });
    ps.forEach((p, i) => {
      const idx = N - 3 - Math.floor(i / 2) * 3, [x, y] = at(idx), [x2, y2] = at(idx + 1), h = Math.atan2(y2 - y, x2 - x), side = (i % 2 ? 1 : -1) * 17;
      P[p.id] = { x: x - Math.sin(h) * side, y: y + Math.cos(h) * side, h, v: 0, idx, prog: idx - N, lap: 0, boosts: 3, boost: 0, spin: 0, off: false, fin: 0, br: 0, n: i, ai: p.bot ? { skill: 0.8 + Math.random() * 0.14, lane: (Math.random() - 0.5) * 34, t: 1 + Math.random() * 3, pace: 0.9 } : null };
    });
    // ---- deal the orders so that some of them cannot all come true
    const orders = {};
    if (real) {
      const sh = shuffle(ps), mid = () => 2 + Math.floor(Math.random() * Math.max(1, n - 2));
      const deal = n === 3 ? [{ type: 'win' }, { type: 'beat', x: sh[0].id }, { type: 'notlast' }]
        : [{ type: 'win' }, { type: 'beat', x: sh[0].id }, { type: 'nth', k: mid() }, { type: 'last' }, { type: 'behind', x: sh[2].id }, { type: 'nth', k: mid() }, { type: 'beat', x: sh[1].id }, { type: 'behind', x: sh[0].id }];
      sh.forEach((p, i) => { orders[p.id] = { ...deal[i] }; orders[p.id].text = textOf(orders[p.id], nameOf); });
      d.orders = orders;
    }
    let firstFin = 0, now = 0, lastCast = -999, lead = null, said = 0, finalLap = false, gateOpen = !real;
    const lapOf = (s) => Math.floor(s.prog / N) + 1;
    const talk = (line) => { d.line = line; d.lineAt = now; };
    const running = () => ps.slice().sort((a, b) => { const A = P[a.id], B = P[b.id]; return (A.fin || 1e12) - (B.fin || 1e12) || B.prog - A.prog; });
    const places = () => { const pl = {}; running().forEach((p, i) => { pl[p.id] = i + 1; }); return pl; };
    const finish = (p, s) => { s.fin = now; const nth = ps.filter((q) => P[q.id].fin).length; if (!firstFin) { firstFin = now; d.tail = FIX.TAIL; talk(`${p.name} IS HOME FIRST!`); emit('first', { pid: p.id }); sfx('fanfare'); } else sfx('coin'); emit('home', { pid: p.id, nth }); tell(p, { fin: nth, buzz: [60, 40, 120], flash: '#ffe08a' }); };
    const crossed = (p, s) => {
      const lap = lapOf(s); if (lap <= s.lap) return; s.lap = lap; if (lap < 1) return;
      if (real && lap > LAPS) return finish(p, s);
      tell(p, { lap });
      if (real && lap === LAPS && !finalLap) { // the last lap: a whip for everyone whose order is slipping
        finalLap = true; d.final = true; sfx('bell'); emit('final'); talk('THE BELL! FINAL LAP!');
        const pl = places(); for (const q of ps) if (!metBy(orders[q.id], pl, n, q.id)) { P[q.id].boosts++; tell(q, { whip: 1 }); }
      }
    };
    onInput((p, m) => {
      const s = P[p.id]; if (!s || m.type !== 'kart') return;
      if (m.rdy && o.ready) o.ready(p);
      if (s.fin || !Number.isFinite(m.x) || !Number.isFinite(m.y) || !gateOpen) return;
      s.x = clamp(m.x, 50, 900); s.y = clamp(m.y, 146, 578); s.h = Number(m.h) || 0; s.v = clamp(Number(m.v) || 0, 0, 400);
      if (m.b && s.boost <= 0) { emit('whip', { pid: p.id }); if (now - said > 2500) { said = now; talk(`${p.name} GOES TO THE WHIP`); } }
      s.boost = m.b ? 0.3 : 0; s.spin = m.sp ? 0.3 : 0;
      if (m.br && !s.br && now - said > 3000 && real) { said = now; talk(`${p.name} IS PULLING UP. ODD.`); } s.br = m.br ? 1 : 0;
      const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4;
      crossed(p, s);
    });
    const gateMs = real ? FIX.GATE : 0;
    ps.forEach((p, i) => setView(p, { screen: 'kart', horse: 1, brake: 1, boostName: 'WHIP', gate: gateMs * SPEED, note: real ? orders[p.id].text : null, me: i, names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [P[p.id].x, P[p.id].y, P[p.id].h, P[p.id].idx], laps: o.lobby ? 0 : LAPS, duration: dur * SPEED }));
    if (real) { say('There\'s a secret order on your phone. Keep a straight face.'); sfx('rattle'); d.gate = gateMs; }

    const step = (dt) => {
      const pl = real && gateOpen ? places() : null;
      for (const p of ps) {
        const s = P[p.id]; if (!s.ai) { s.boost -= dt; s.spin -= dt; continue; }
        const ai = s.ai, [x, y] = at(s.idx + 7), [x2, y2] = at(s.idx + 8), hh = Math.atan2(y2 - y, x2 - x);
        const tx = x - Math.sin(hh) * ai.lane - s.x, ty = y + Math.cos(hh) * ai.lane - s.y, l = Math.hypot(tx, ty) || 1, ix = tx / l * ai.skill, iy = ty / l * ai.skill;
        let press = false; ai.t -= dt;
        if (pl && ai.t <= 0) { // a bot rides to its order: hold back, sit still or push on
          ai.t = 0.6 + Math.random() * 0.8; const od = orders[p.id], me = pl[p.id], want = od.type === 'win' ? 1 : od.type === 'last' ? n : od.type === 'nth' ? od.k : od.type === 'notlast' ? Math.min(me, n - 1) : od.type === 'beat' ? Math.min(me, pl[od.x] - 0.5) : Math.max(me, pl[od.x] + 0.5);
          ai.pace = me < want - 0.2 ? 0.6 : me > want + 0.2 ? 1 : 0.86; s.br = ai.pace < 0.7 ? 1 : 0;
          if (me > want + 0.2 && s.boosts > 0 && !s.off && Math.random() < 0.5) press = true;
        } else if (!pl && ai.t <= 0) { ai.t = 2 + Math.random() * 4; press = s.boosts > 0 && !s.off; }
        const m = gateOpen ? Math.min(1, Math.hypot(ix, iy)) : 0;
        s.boost -= dt;
        if (s.spin > 0) { s.spin -= dt; s.h += 11 * dt; }
        else if (m > 0.2) { let dh = Math.atan2(iy, ix) - s.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; s.h += clamp(dh, -4.4 * dt, 4.4 * dt); }
        if (press && s.boosts > 0 && s.boost <= 0 && !s.fin) { s.boosts--; s.boost = 1.3; sfx('whoosh'); emit('whip', { pid: p.id }); }
        const want = (s.fin ? 60 : 218 * (m > 0.2 ? m : 0) * (s.boost > 0 ? 1 : ai.pace)) * (s.boost > 0 ? 1.55 : 1) * (s.off ? 0.45 : 1) * (s.spin > 0 ? 0.5 : 1);
        s.v += (want - s.v) * Math.min(1, dt * (want < s.v ? 3.5 : 2.2));
        s.x = clamp(s.x + Math.cos(s.h) * s.v * dt, 50, 900); s.y = clamp(s.y + Math.sin(s.h) * s.v * dt, 146, 578);
        const sp = trackSpot(s.idx, s.x, s.y); s.prog += sp.moved; s.idx = sp.idx; s.off = sp.off > TRACK.HW + 4;
        if (!s.spin && !s.fin) for (const k of TRACK.slicks) { const [kx, ky] = at(k); if (Math.hypot(kx - s.x, ky - s.y) < 20) { s.spin = 0.7; sfx('bad'); emit('mud', { pid: p.id }); } }
        if (!s.fin) crossed(p, s);
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { // horses bump
        const pa = ps[i], pb = ps[j], a = P[pa.id], b = P[pb.id], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= 30 || dd < 0.01 || !gateOpen) continue;
        const k = (30 - dd) / 2 / dd;
        for (const [q, s, sg] of [[pa, a, -1], [pb, b, 1]]) { if (q.bot) { s.x += dx * k * sg; s.y += dy * k * sg; } else if (now - (s.bumpAt || 0) > 120) { s.bumpAt = now; cast(q, { bx: dx * k * sg, by: dy * k * sg }); } }
      }
      const run = running(); d.order = run.map((p) => p.id);
      if (real && gateOpen && run[0] && run[0].id !== lead && !P[run[0].id].fin) { if (lead && now - said > 1800) { said = now; talk(`${run[0].name} TAKES THE LEAD`); emit('lead', { pid: run[0].id }); } lead = run[0].id; }
    };
    await tick(dur + gateMs, (dt, el) => {
      now = el; d.now = el;
      if (!gateOpen) { d.gate = gateMs - el; if (el >= gateMs) { gateOpen = true; d.phase = 'race'; d.gate = 0; emit('off'); sfx('bell'); sfx('go'); talk('AND THEY ARE OFF!'); say(''); } }
      d.left = dur - Math.max(0, el - gateMs);
      for (let left = dt; left > 1e-6; left -= 0.02) step(Math.min(0.02, left));
      if (firstFin) d.tail = Math.max(0, FIX.TAIL - (el - firstFin));
      if (el - lastCast >= 90) {
        lastCast = el;
        const rows = ps.map((p) => { const s = P[p.id]; return [Math.round(s.x * 10), Math.round(s.y * 10), Math.round(s.h * 100), (s.boost > 0 ? 1 : 0) | (s.spin > 0 ? 2 : 0) | (s.fin ? 4 : 0), s.lap]; });
        const pl = real && gateOpen ? places() : null;
        for (const p of ps) if (!p.bot) cast(p, { c: rows, r: d.order.indexOf(p.id) + 1, l: Math.round((dur + gateMs - el) * SPEED), ...(pl ? { ok: metBy(orders[p.id], pl, n, p.id) } : {}) });
      }
      if (o.lobby) return o.done();
      return ps.every((p) => P[p.id].fin) || (firstFin && el - firstFin > FIX.TAIL);
    }, 16);
    onInput(null);
    if (o.lobby) return { scores: Object.fromEntries(ps.map((p) => [p.id, 0])), labels: {} };

    // ---- the result, the guesses, and the stewards
    const place = places(), fin = running(); d.place = place; d.phase = 'photo'; emit('photo'); sfx('whistle'); talk('PHOTO FINISH!');
    for (const p of ps) setView(p, waitView(`You finished ${ORD[place[p.id] - 1]}. Watch the TV.`));
    await sleep(3400);
    d.phase = 'guess'; d.guess = { ms: 11000, at: Date.now(), n: 0 }; say('So who was cheating, and how? Guess on your phone.'); sfx('event');
    const got = {}, target = {}, sh2 = shuffle(ps);
    await Promise.all(sh2.map((p, i) => {
      const q = sh2[(i + 1) % n]; target[p.id] = q.id;
      const truth = orders[q.id], decoys = shuffle([{ type: 'win' }, { type: 'last' }, { type: 'nth', k: 2 }, { type: 'nth', k: Math.max(3, n - 1) }, { type: 'beat', x: p.id }, { type: 'behind', x: p.id }, { type: 'notlast' }].filter((c) => c.type !== truth.type || c.k !== truth.k || c.x !== truth.x).map((c) => textOf(c, nameOf)).filter((tx) => tx !== truth.text)).slice(0, 3);
      const options = shuffle([truth.text, ...decoys]).map((tx) => ({ id: tx, label: tx.replace('|', ' ') }));
      return ask(p, { screen: 'choice', prompt: `${q.name} finished ${ORD[place[q.id] - 1]}. What was their order?`, options }, 11000, null, () => ({ delay: 1200 + Math.random() * 5000, value: options[Math.floor(Math.random() * options.length)].id }))
        .then((v) => { got[p.id] = v === truth.text; d.guess.n++; sfx('pick'); setView(p, waitView('Guess locked in. Watch the TV.')); }).catch(() => {});
    }));
    const score = {}, done = {};
    d.phase = 'inquiry'; say(''); sfx('round');
    await sleep(1400);
    for (const p of fin) {
      done[p.id] = metBy(orders[p.id], place, n, p.id);
      const spotters = ps.filter((q) => target[q.id] === p.id && got[q.id]).map((q) => q.id);
      d.rev = { pid: p.id, text: orders[p.id].text, done: done[p.id], place: place[p.id], spotters, stamp: false };
      emit('open', { pid: p.id }); sfx('rattle'); await sleep(1500);
      d.rev.stamp = true; emit('stamp', { pid: p.id, done: done[p.id] }); sfx(done[p.id] ? 'slam' : 'bad'); sfx(done[p.id] ? 'clap' : 'aww');
      tell(p, { buzz: done[p.id] ? [40, 40, 80] : 200 });
      await sleep(spotters.length ? 2000 : 1500);
    }
    for (const p of ps) score[p.id] = (done[p.id] ? 10 : 0) + (got[p.id] ? 4 : 0);
    d.rev = null; d.phase = 'tally'; d.tally = ps.map((p) => ({ pid: p.id, done: done[p.id], got: !!got[p.id], pts: score[p.id] })).sort((a, b) => b.pts - a.pts); emit('tally'); sfx('fanfare');
    await sleep(3600);
    // ties go to whoever finished further up the field
    return { scores: Object.fromEntries(ps.map((p) => [p.id, score[p.id] * 100 + (n - place[p.id])])), labels: labelsOf(ps, (p) => `${ORD[place[p.id] - 1]}. Order ${done[p.id] ? 'done' : 'botched'}${got[p.id] ? ', guessed right' : ''}`) };
  },
};
export const FIX_GAMES = [fix];
