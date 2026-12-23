// Production batch 4, third part (tv_batch8c.js draws it, the cannon app in phone_apps2.js is the phone).
//   CRASH TEST BLOBS   everyone is fired out of the prop cannon at once. Stop the needle, steer, smash the set
// Each phone flies its own blob (crash_sim.js) and tells the TV where it is and what it hit:
//   { act: 'power', p }   { act: 'fly', x, y, z, v }   { act: 'hit', id }   { act: 'land' }
import { sleep, sfx, say, setView, onInput, SPEED } from './game.js?v=12221824';
import { tell, quip, labelsOf } from './biggames.js?v=12221824';
import { emitter, plural, clamp } from './kit.js?v=12221824';
import { play } from './arena.js?v=12221824';
import { voteNum } from './batch8a.js?v=12221824';
import { CRASH, PROPS, buildSet, launch, stepFlight } from './crash_sim.js?v=12221824';
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const crash = {
  id: 'crash', name: 'CRASH TEST BLOBS', tag: 'STUNT', color: '#f07a2a', min: 1, duel: true, big: true, ring: true,
  desc: ['You are the stunt double in the cannon. Tap to stop the power needle.', 'Then steer through the air on your phone and smash the set. TUCK dives. Big props are worth more.'],
  async run(d, ps, o) {
    const emit = emitter(d), pts = d.pts = zero(ps), smashed = zero(ps), P = d.pl = {};
    let shots = 1; if (!o.lobby && !o.practice) shots = await voteNum(d, ps, 'How many launches?', [[3, 'THREE'], [5, 'FIVE']], 3);
    Object.assign(d, { lobby: !!o.lobby, k: 0, shots, phase: 'aim', set: [], gone: {}, left: 0, duration: 1, now: 0, best: null });
    for (const p of ps) P[p.id] = { power: null, f: null, got: 0, bonk: {}, ai: p.bot ? { sk: 0.5 + Math.random() * 0.5, at: 1 + Math.random() * 4, tz: 0 } : null };
    const award = (p, id) => { const pr = d.set[id]; if (!pr || d.gone[id] || d.phase !== 'fly') return; d.gone[id] = p.id; const v = PROPS[pr.kind][3] * (d.k === shots - 1 && shots > 1 ? 2 : 1); if (!o.lobby) pts[p.id] += v; P[p.id].got += v; smashed[p.id]++; emit('smash', { id, pid: p.id, v }); sfx(pr.kind >= 4 ? 'crash' : 'smash'); tell(p, { h: { got: P[p.id].got }, buzz: pr.kind >= 4 ? [60, 30, 90] : 30 }); for (const q of ps) if (q !== p) tell(q, { gone: id }); };
    onInput((p, m) => { const s = P[p.id]; if (!s || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p);
      if (m.act === 'power' && d.phase === 'aim' && s.power == null) { s.power = clamp(Number(m.p) || 0, 0, 1); emit('set', { pid: p.id }); sfx('thunk'); }
      else if (m.act === 'fly' && s.f && d.phase === 'fly') { s.f.x = Number(m.x) || 0; s.f.y = Math.max(0, Number(m.y) || 0); s.f.z = clamp(Number(m.z) || 0, -CRASH.ZMAX, CRASH.ZMAX); s.f.vx = Number(m.v) || 0; s.f.air = s.f.y > 0; }
      else if (m.act === 'hit') award(p, m.id | 0); else if (m.act === 'land' && s.f) s.f.done = true; });
    for (let k = 0; k < (o.lobby ? 99 : shots) && !(o.lobby && o.done()); k++) {
      d.k = k; d.set = buildSet(o.lobby ? 0 : Math.min(k, 3)); d.gone = {}; d.phase = 'aim'; d.best = null; for (const p of ps) Object.assign(P[p.id], { power: null, f: null, got: 0, bonk: {} });
      for (const p of ps) setView(p, { screen: 'touch', app: 'cannon', title: 'CRASH TEST BLOBS', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, set: d.set.map((q) => [q.x, q.z, q.kind]), speed: SPEED, status: o.lobby ? '' : `Launch ${k + 1} of ${shots}${k === shots - 1 && shots > 1 ? '. DOUBLE POINTS' : ''}` });
      if (!o.lobby) say(k === 0 ? 'Into the cannon. The insurance is Zimblort\'s.' : k === shots - 1 ? 'Everything you break on this last launch counts double.' : 'They built a bigger set. Go through that one too.'); sfx('rattle');
      await play({ ...o, lobby: false }, o.lobby ? 5000 : CRASH.AIM, (dt, el) => { d.left = (o.lobby ? 5000 : CRASH.AIM) - el; d.duration = CRASH.AIM; for (const p of ps) { const s = P[p.id]; if (s.ai && s.power == null && el / 1000 > s.ai.at) { s.power = clamp(0.55 + s.ai.sk * 0.4 + (Math.random() - 0.5) * 0.3, 0.2, 1); emit('set', { pid: p.id }); } } return ps.every((p) => P[p.id].power != null) || (o.lobby && o.done()); });
      if (o.lobby && o.done()) break;
      for (const p of ps) if (P[p.id].power == null) P[p.id].power = 0.55;
      d.phase = 'count'; for (const p of ps) tell(p, { ph: 'count', msg: 'Hold on...' }); sfx('n3'); await sleep(o.lobby ? 900 : 1700, true);
      d.phase = 'fly'; ps.forEach((p, i) => { const z0 = clamp((i - (ps.length - 1) / 2) * 44, -110, 110); P[p.id].f = launch(P[p.id].power); P[p.id].f.z = z0; tell(p, { ph: 'go', p: P[p.id].power, z: z0, msg: 'Steer! TUCK to dive.' }); }); emit('boom'); sfx('boom'); if (!o.lobby) quip('Fire!');
      await play({ ...o, lobby: false }, CRASH.CAP, (dt, el) => {
        d.now = el; d.left = CRASH.CAP - el; d.duration = CRASH.CAP;
        for (const p of ps) { const s = P[p.id], f = s.f; if (!s.ai || f.done) continue;
          const next = d.set.filter((q) => !d.gone[q.id] && q.x > f.x + 60 && q.x < f.x + 700).sort((a, b) => PROPS[b.kind][3] / (b.x - f.x) - PROPS[a.kind][3] / (a.x - f.x))[0];
          if (next) s.ai.tz = next.z; const steer = clamp((s.ai.tz - f.z) / 40, -1, 1) * s.ai.sk, tuck = !!(next && f.air && f.y > PROPS[next.kind][2] + 60 && next.x - f.x < f.vx * 0.5);
          for (const id of stepFlight(f, { steer, tuck }, dt, d.set, d.gone)) award(p, id); }
        // two blobs meet in the air: the faster one takes two points
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = P[ps[i].id], b = P[ps[j].id]; if (!a.f || !b.f || a.f.done || b.f.done || a.bonk[ps[j].id]) continue; if (Math.hypot(a.f.x - b.f.x, a.f.y - b.f.y, a.f.z - b.f.z) < 30 && a.f.x > 420) { a.bonk[ps[j].id] = b.bonk[ps[i].id] = 1; const [w, l] = a.f.vx >= b.f.vx ? [ps[i], ps[j]] : [ps[j], ps[i]], v = Math.min(2, pts[l.id]); if (!o.lobby) { pts[w.id] += v; pts[l.id] -= v; } emit('bonk', { x: a.f.x, y: a.f.y, w: w.id, l: l.id }); sfx('hit'); tell(w, { msg: `You hit ${l.name}! +${v}`, buzz: 40 }); tell(l, { msg: `${w.name} hit you. -${v}`, buzz: [60, 40, 60], flash: '#d9463b' }); } }
        return ps.every((p) => P[p.id].f.done) || (o.lobby && o.done());
      });
      d.phase = 'tally'; const top = ps.slice().sort((a, b) => P[b.id].got - P[a.id].got)[0]; d.best = P[top.id].got > 0 ? top.id : null;
      for (const p of ps) tell(p, { ph: 'done', msg: `${P[p.id].got} this launch.` }); emit('tally', { pid: d.best }); sfx('whistle');
      if (!o.lobby) { say(d.best ? `Best crash: ${top.name}, ${P[top.id].got}.` : "You all missed. That's harder than hitting it."); await sleep(3200, true); } else await sleep(1200, true);
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(smashed[p.id], 'prop')} smashed`) };
  },
};
export const BATCH8C = [crash];
