// Production batch 5, first part (tv_batch9a.js draws these; phone: HUDS.hitmap in phone_big5.js, scope and gallery in phone_apps3.js).
//   THE HIT                 one hitman with a scope against a red carpet of look-alikes. Three of them are your friends
//   STUDIO TOUR SHOOTOUT    everyone on one tram through a haunted set, shooting what pops up
import { sleep, sfx, say, shuffle, pick, rand, setView, onInput, SPEED, did } from './game.js?v=12270115';
import { tell, quip, labelsOf } from './biggames.js?v=12270115';
import { emitter, plural, clamp } from './kit.js?v=12270115';
import { AR, padsFor, play, toward } from './arena.js?v=12270115';
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));

// ---------------------------------------------------------------- THE HIT
// Everybody on the carpet looks the same on the TV. A hider's phone has a little map with only their own dot on it.
// Hiders touch the three gold marks: stand on one and WAVE. A wave makes the extras nearby wave too.
// The hitman's phone is a scope over the same carpet: { act: 'aim', x, y } as it moves, { act: 'fire' }.
export const HIT = { N: 40, SPEED: 58, DUR: 80000, MARK_R: 30, SHOT_R: 20, X0: 70, X1: 880, Y0: 250, Y1: 560 };
const hit = {
  id: 'hit', name: 'THE HIT', tag: '1 VS ALL', color: '#d9463b', min: 3, format: 'solo', big: true,
  desc: ['A red carpet of look-alikes. Most are extras. A few are players, and only their own phone shows which.', 'Hiders: stand on a gold star and WAVE to score. The hitman has a scope on their phone and a few shots.'],
  async run(d, ps, o) {
    const { X0, X1, Y0, Y1 } = HIT, emit = emitter(d), pts = d.pts = zero(ps), it = ps.find((p) => p.id === o.solo) || ps[0], hiders = ps.filter((p) => p !== it), P = d.pl = {};
    const dur = o.lobby ? o.dur || 40000 : HIT.DUR, shots0 = 3 + Math.floor((hiders.length - 1) / 2), rp = () => [X0 + 30 + Math.random() * (X1 - X0 - 60), Y0 + 20 + Math.random() * (Y1 - Y0 - 40)];
    const B = d.bodies = []; for (let i = 0; i < HIT.N; i++) { const [x, y] = rp(); B.push({ id: i, x, y, tx: x, ty: y, wait: Math.random() * 3, wave: 0, pid: null, gone: false, fall: 0, f: Math.random() < 0.5 ? 1 : -1 }); }
    shuffle(B).slice(0, hiders.length).forEach((b, i) => { b.pid = hiders[i].id; });
    d.marks = [0, 1, 2].map((i) => ({ x: X0 + (X1 - X0) * (0.2 + i * 0.3) + (Math.random() - 0.5) * 60, y: Y0 + 60 + Math.random() * (Y1 - Y0 - 120) }));
    Object.assign(d, { lobby: !!o.lobby, it: it.id, left: dur, duration: dur, now: 0, shots: shots0, shots0, scope: { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2 }, blind: 0, touched: 0, reveal: [], done: false });
    for (const p of hiders) P[p.id] = { b: B.find((q) => q.pid === p.id), marks: [false, false, false], out: false, flashAt: -99999, ai: p.bot ? { t: 2 + Math.random() * 6, goal: null, sk: Math.random() } : null };
    P[it.id] = { hitman: true, ai: it.bot ? { t: 6 + Math.random() * 6, sus: null, tx: 475, ty: 400 } : null };
    const I = padsFor(hiders, o, 'THE HIT', [['WAVE', '#f0c22a']], { stick: 'WALK', hud: 'hitmap', box: [X0, Y0, X1, Y1], marks: d.marks.map((m) => [Math.round(m.x), Math.round(m.y)]) });
    setView(it, { screen: 'touch', app: 'scope', title: 'THE HIT', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, box: [X0, Y0, X1, Y1], shots: shots0, marks: d.marks.map((m) => [Math.round(m.x), Math.round(m.y)]), status: '' });
    let now = 0, sendT = 0, thinT = 9;
    const wave = (b) => { b.wave = 1; for (const q of B) if (!q.gone && q !== b && q.pid == null && Math.hypot(q.x - b.x, q.y - b.y) < 130 && Math.random() < 0.7) q.wave = 0.9 + Math.random() * 0.4; };
    const hiderWave = (p) => { const s = P[p.id], b = s.b; if (s.out || b.wave > 0.2) return; wave(b); const mi = d.marks.findIndex((m, i) => !s.marks[i] && Math.hypot(m.x - b.x, m.y - b.y) < HIT.MARK_R);
      if (mi >= 0) { s.marks[mi] = true; d.touched++; if (!o.lobby) pts[p.id] += 3; emit('mark', { i: mi }); did(p, 'WAVED ON A STAR'); sfx('coin'); tell(p, { h: { got: s.marks }, msg: s.marks.every(Boolean) ? 'All three! Now stay alive.' : 'Star done. +3', buzz: [30, 30, 60] }); if (it.bot && P[it.id].ai && Math.random() < 0.6) P[it.id].ai.sus = b; if (o.lobby && s.marks.every(Boolean)) s.marks = [false, false, false]; } };
    const fire = () => { if (d.shots <= 0 || d.done || now < d.blind) return; d.shots--; const sc = d.scope, b = B.filter((q) => !q.gone).sort((a, c) => Math.hypot(a.x - sc.x, a.y - sc.y - 0) - Math.hypot(c.x - sc.x, c.y - sc.y))[0], ok = b && Math.hypot(b.x - sc.x, b.y - sc.y) < HIT.SHOT_R;
      sfx('shoot'); if (!ok) { emit('shot', { x: sc.x, y: sc.y, what: 'miss' }); tell(it, { h: { shots: d.shots }, msg: 'Missed everybody.' }); return; }
      b.gone = true; b.fall = now; const hp = b.pid && ps.find((q) => q.id === b.pid);
      if (hp) { P[hp.id].out = true; if (!o.lobby) pts[it.id] += 5; d.reveal.push({ pid: hp.id, x: b.x, y: b.y, at: now }); emit('shot', { x: b.x, y: b.y, what: 'hit', pid: hp.id }); did(it, 'FOUND ONE'); sfx('crash'); tell(it, { h: { shots: d.shots }, msg: `GOT ${hp.name}! +5`, buzz: [60, 40, 120], glow: '#7dff8a' }); tell(hp, { off: 0, lab: ['FLASH'], msg: 'You are out. FLASH blinds the scope.', buzz: [100, 50, 100], flash: '#d9463b' }); if (!o.lobby) quip(`${it.name} got ${hp.name}.`);
        if (o.lobby) { const nb = pick(B.filter((q) => !q.gone && q.pid == null)); if (nb) { nb.pid = hp.id; P[hp.id].b = nb; P[hp.id].out = false; tell(hp, { lab: ['WAVE'], msg: 'A new you. Find yourself on the map.' }); } d.shots = shots0; } }
      else { emit('shot', { x: b.x, y: b.y, what: 'extra' }); sfx('aww'); tell(it, { h: { shots: d.shots }, msg: 'Just an extra. A shot wasted.', buzz: 60 }); if (!o.lobby) quip('That one was an extra. He was on his first day.'); if (o.lobby && d.shots <= 0) d.shots = shots0; } };
    onInput((p, m) => { if (m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); const s = P[p.id]; if (!s) return;
      if (p === it) { if (m.act === 'aim') { d.scope.x = clamp(Number(m.x) || 0, X0, X1); d.scope.y = clamp(Number(m.y) || 0, Y0, Y1); } else if (m.act === 'fire') fire(); return; }
      const w = I[p.id]; if (!w) return; if (m.x != null) { w.x = clamp(Number(m.x) || 0, -1, 1); w.y = clamp(Number(m.y) || 0, -1, 1); } if (m.n > w.n) { w.n = m.n; if (s.out) { if (now - s.flashAt > 6000) { s.flashAt = now; d.blind = now + 1300; emit('flash', { pid: p.id }); sfx('draw'); tell(it, { blind: 1300 * SPEED }); tell(p, { cd: 6 }); } } else hiderWave(p); } });
    if (!o.lobby) say(`${it.name} has ${shots0} shots and doesn't know which of you is real.`);
    await play(o, dur, (dt, el) => {
      now = el; d.now = el; d.left = dur - el;
      thinT -= dt; if (thinT <= 0 && !o.lobby) { thinT = 8; const out = shuffle(B.filter((q) => !q.gone && q.pid == null && !q.leave)).slice(0, 2); for (const q of out) { q.leave = true; q.tx = q.x < 475 ? X0 - 80 : X1 + 80; q.ty = q.y; q.wait = 0; } }
      for (const b of B) { if (b.gone) continue; if (b.wave > 0) b.wave -= dt;
        const hp = b.pid && ps.find((q) => q.id === b.pid), s = hp && P[hp.id];
        if (hp && !hp.bot) { const w = I[hp.id], l = Math.hypot(w.x, w.y); if (l > 0.15) { b.x = clamp(b.x + (w.x / Math.max(1, l)) * HIT.SPEED * dt, X0 + 8, X1 - 8); b.y = clamp(b.y + (w.y / Math.max(1, l)) * HIT.SPEED * dt, Y0 + 8, Y1 - 8); if (Math.abs(w.x) > 0.2) b.f = w.x > 0 ? 1 : -1; } continue; }
        if (hp && s.ai) { const ai = s.ai; ai.t -= dt; if (ai.t <= 0 && !ai.goal) { const mi = s.marks.findIndex((q) => !q); if (mi >= 0) { ai.goal = mi; b.tx = d.marks[mi].x + (Math.random() - 0.5) * 20; b.ty = d.marks[mi].y + (Math.random() - 0.5) * 20; b.wait = 0; } ai.t = 5 + Math.random() * 8; }
          if (ai.goal != null && Math.hypot(b.tx - b.x, b.ty - b.y) < 6) { hiderWave(hp); ai.goal = null; ai.t = 3 + Math.random() * 7; } }
        if (b.wait > 0) { b.wait -= dt; if (b.pid == null && Math.random() < dt * 0.05) b.wave = 1; continue; }
        const [ax, ay, l] = toward(b, b.tx, b.ty); if (l < 4) { if (b.leave) { b.gone = true; b.left = true; continue; } const [nx, ny] = rp(); b.tx = nx; b.ty = ny; b.wait = 0.4 + Math.random() * 3.2; } else { b.x += ax * HIT.SPEED * 0.9 * dt; b.y += ay * HIT.SPEED * 0.9 * dt; b.f = ax > 0 ? 1 : -1; } }
      // a bot hitman drifts the scope about, then goes for whoever waved on a mark
      const ha = P[it.id].ai; if (ha) { ha.t -= dt; const tg = ha.sus && !ha.sus.gone ? ha.sus : null; if (tg) { ha.tx = tg.x; ha.ty = tg.y; } else if (Math.random() < dt * 0.4) { ha.tx = X0 + Math.random() * (X1 - X0); ha.ty = Y0 + Math.random() * (Y1 - Y0); } d.scope.x += (ha.tx - d.scope.x) * dt * 2.2; d.scope.y += (ha.ty - d.scope.y) * dt * 2.2; if (ha.t <= 0 && d.shots > 0 && now > d.blind) { if (tg && Math.hypot(tg.x - d.scope.x, tg.y - d.scope.y) < 12) { fire(); ha.sus = null; ha.t = 4 + Math.random() * 5; } else if (!tg && d.left < dur * 0.35) { const any = pick(B.filter((q) => !q.gone)); if (any) ha.sus = any; ha.t = 2; } } }
      sendT -= dt; if (sendT <= 0) { sendT = 0.12; if (!it.bot) tell(it, { cr: B.filter((q) => !q.gone).map((q) => [Math.round(q.x), Math.round(q.y), q.wave > 0 ? 1 : 0, q.f]) }); for (const p of hiders) if (!p.bot) { const b = P[p.id].b; tell(p, { h: { me: P[p.id].out ? null : [Math.round(b.x), Math.round(b.y)], scope: [Math.round(d.scope.x), Math.round(d.scope.y)], got: P[p.id].marks } }); } }
      if (!o.lobby && (d.shots <= 0 || hiders.every((p) => P[p.id].out))) { d.done = true; return true; }
      return false;
    });
    onInput(null);
    if (!o.lobby) { d.done = true; for (const p of hiders) if (!P[p.id].out) { pts[p.id] += 2; d.reveal.push({ pid: p.id, x: P[p.id].b.x, y: P[p.id].b.y, at: now, alive: true }); } emit('end'); sfx('fanfare'); const alive = hiders.filter((p) => !P[p.id].out).length; say(alive ? `${plural(alive, 'hider')} walked away. Here they are.` : `${it.name} got every one of them.`); await sleep(3800, true); }
    return { scores: pts, labels: labelsOf(ps, (p) => (p === it ? `${plural(pts[p.id], 'pt')}, ${plural(hiders.filter((q) => P[q.id].out).length, 'hit')}` : `${plural(pts[p.id], 'pt')}, ${plural(P[p.id].marks.filter(Boolean).length, 'mark')}${P[p.id].out ? ', shot' : ''}`)) };
  },
};

// ---------------------------------------------------------------- STUDIO TOUR SHOOTOUT
// One list of targets for the whole tram: [id, appears ms, stays ms, x 0..1, y 0..1, kind, seat or -1].
// Every phone draws them from its own seat and reports { act: 'hit', id } or { act: 'shot', x, y } for a miss.
// kinds: 0 ghost +1, 1 bat +2, 2 gold +5 (first hit only), 3 stagehand -3, 4 Zimblort -3, 5 and 6 the LEFT and RIGHT signs at a fork, 7 the ghost train.
export const TOUR = { SEC: [24000, 24000, 20000], FORK: 5500, TRAIN: 14000, PTS: [1, 2, 5, -3, -3, 0, 0, 0], AMMO: 6 };
function section(t0, len, k, route, n, id0) {
  const out = [], gap = [900, 700, 560][k] * (n >= 5 ? 0.8 : 1); let id = id0;
  for (let t = t0 + 800; t < t0 + len - 1200; t += gap * (0.6 + Math.random() * 0.8)) { const r = Math.random(), kind = r < (route ? 0.12 : 0.07) ? 2 : r < 0.22 + k * 0.04 + (route ? 0.06 : 0) ? (Math.random() < 0.5 ? 3 : 4) : r < 0.5 ? 1 : 0;
    out.push([id++, Math.round(t), kind === 1 ? 1300 : kind === 2 ? 1500 : 2300 - k * 250, 0.08 + Math.random() * 0.84, 0.2 + Math.random() * 0.56, kind, Math.random() < 0.22 ? rand(n) : -1]); }
  return out;
}
const tour = {
  id: 'tour', name: 'STUDIO TOUR SHOOTOUT', tag: 'GALLERY', color: '#8a5bd1', min: 1, duel: true, big: true, ring: true,
  desc: ['The studio tour rolls through a haunted set. Tap what pops up on your phone to shoot it.', 'Six shots, then tap RELOAD. Stagehands and Zimblort cost points. At a fork, shoot the sign for the way you want to go.'],
  async run(d, ps, o) {
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), hits = zero(ps), P = d.pl = {};
    Object.assign(d, { lobby: !!o.lobby, T: [], gone: {}, now: 0, left: 0, duration: 1, phase: 'ride', k: 0, route: 0, fork: null, train: null, shots: [] });
    ps.forEach((p, i) => { P[p.id] = { seat: i, ai: p.bot ? { sk: 0.4 + Math.random() * 0.5, next: 0 } : null }; });
    const total = o.lobby ? 3600000 : TOUR.SEC.reduce((a, b) => a + b, 0) + TOUR.FORK * 2 + TOUR.TRAIN;
    let now = 0, id0 = 0, vote = [0, 0];
    const add = (list) => { d.T.push(...list); id0 += list.length; for (const p of ps) tell(p, { more: list, now }); };
    const award = (p, id) => { const tg = d.T.find((q) => q[0] === id); if (!tg || now < tg[1] - 250 || now > tg[1] + tg[2] + 400) return; const k = tg[5];
      if (k === 5 || k === 6) { vote[k - 5]++; emit('vote', { k: k - 5, pid: p.id }); sfx('thunk'); return; }
      if (k === 7) { if (!d.train || d.train.hp <= 0) return; d.train.hp--; d.train.last = p.id; d.train.by[p.id] = (d.train.by[p.id] || 0) + 1; emit('thud', { pid: p.id }); sfx('thud'); if (d.train.hp <= 0) { if (!o.lobby) pts[p.id] += 5; emit('trainDown', { pid: p.id }); sfx('boom'); tell(p, { msg: 'You finished the ghost train! +5', buzz: [60, 40, 120], glow: '#ffe08a' }); } return; }
      if (d.gone[id] && (k === 2 || d.gone[id][p.id])) return; (d.gone[id] = d.gone[id] || {})[p.id] = 1; const v = TOUR.PTS[k]; if (!o.lobby) pts[p.id] = Math.max(0, pts[p.id] + v); if (v > 0) hits[p.id]++; emit('hit', { id, pid: p.id, v, x: tg[3], y: tg[4] }); sfx(v > 0 ? (k === 2 ? 'coins' : 'pop') : 'bad');
      tell(p, { h: { score: pts[p.id] }, msg: v > 0 ? (k === 2 ? 'GOLD! +5' : '') : k === 3 ? 'That was a stagehand. -3' : 'That was Zimblort. -3', buzz: v > 0 ? 20 : [80, 40, 80], flash: v > 0 ? null : '#d9463b' }); if (k === 2) for (const q of ps) if (q !== p) tell(q, { gone: id }); };
    onInput((p, m) => { if (!P[p.id] || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); if (m.act === 'hit') award(p, m.id | 0); if (m.act === 'hit' || m.act === 'shot') { d.shots.push({ seat: P[p.id].seat, x: Number(m.x) || 0.5, y: Number(m.y) || 0.5, at: now }); if (d.shots.length > 40) d.shots.shift(); sfx('shoot'); } });
    for (const p of ps) setView(p, { screen: 'touch', app: 'gallery', title: 'STUDIO TOUR', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, seat: P[p.id].seat, seats: n, speed: SPEED, ammo: TOUR.AMMO, lead: 1500 * SPEED, status: '' });
    const bots = (dt) => { for (const p of ps) { const ai = P[p.id].ai; if (!ai) continue; ai.next -= dt; if (ai.next > 0) continue; ai.next = 0.5 + Math.random() * 0.9 / ai.sk;
      const live = d.T.filter((q) => now > q[1] + 350 && now < q[1] + q[2] && (q[6] < 0 || q[6] === P[p.id].seat) && !(d.gone[q[0]] && (q[5] === 2 || d.gone[q[0]][p.id]))), good = live.filter((q) => TOUR.PTS[q[5]] > 0 || q[5] >= 5), tg = Math.random() < ai.sk ? pick(good.length ? good : []) : pick(live);
      if (tg && Math.random() < 0.5 + ai.sk * 0.4) { award(p, tg[0]); d.shots.push({ seat: P[p.id].seat, x: tg[3], y: tg[4], at: now }); } } };
    const ride = async (ms, label) => { d.duration = ms; const t0 = now; await play(o, ms, (dt, el) => { now = t0 + el; d.now = now; d.left = ms - el; bots(dt); return false; }); now = t0 + ms; };
    if (!o.lobby) say('Shoot what pops up on the tour, but not my staff.');
    if (o.lobby) { add(section(1500, 600000, 0, 0, n, id0)); d.phase = 'ride'; await ride(600000); }
    else for (let k = 0; k < 3; k++) {
      d.k = k; d.phase = 'ride'; add(section(now + (k ? 0 : 1500), TOUR.SEC[k] + (k ? 0 : 1500), k, d.route, n, id0)); await ride(TOUR.SEC[k] + (k ? 0 : 1500));
      if (k < 2) { vote = [0, 0]; d.phase = 'fork'; d.fork = { at: now, vote, names: k === 0 ? ['THE CRYPT', 'THE LAB'] : ['THE ATTIC', 'THE VAULT'] }; add([[id0, now + 400, TOUR.FORK - 800, 0.25, 0.45, 5, -1], [id0 + 1, now + 400, TOUR.FORK - 800, 0.75, 0.45, 6, -1]]); sfx('whistle'); say(`Shoot a sign to pick the way: ${d.fork.names[0]} or ${d.fork.names[1]}.`); await ride(TOUR.FORK);
        d.route = vote[1] > vote[0] ? 1 : vote[1] === vote[0] ? rand(2) : 0; d.fork.pick = d.route; emit('route', { r: d.route }); sfx('rattle'); quip(`${d.fork.names[d.route]} it is.${d.route ? ' More gold, more Zimblort.' : ''}`); await sleep(1300, true); d.fork = null; } }
    if (!o.lobby) { d.phase = 'train'; d.train = { hp: 14 + n * 9, max: 14 + n * 9, by: {}, last: null, at: now }; add([[id0, now + 600, TOUR.TRAIN - 900, 0.5, 0.45, 7, -1]]); sfx('haunt'); say('The ghost train! Everybody fire!'); await ride(TOUR.TRAIN);
      for (const p of ps) { const v = Math.floor((d.train.by[p.id] || 0) / 3); pts[p.id] += v; hits[p.id] += d.train.by[p.id] || 0; }
      d.phase = 'end'; emit('end'); for (const p of ps) tell(p, { off: 1, msg: 'End of the line.' }); sfx('fanfare'); say(d.train.hp <= 0 ? 'That was a real train, you know.' : 'It got away. It always does.'); await sleep(2600, true); }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(hits[p.id], 'hit')}`) };
  },
};
export const BATCH9A = [hit, tour];
