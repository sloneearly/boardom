// More first-person games on the Blob Ops engine (ops.js). tv_fp3.js draws them, phone_fp.js is the phone
// (and the director's desk in phone_apps3.js).
//   ROLL CAMERA     two teams. One pushes the camera dolly down its track by standing next to it, the other stops them. Then they swap
//   MONSTER MOVIE   one player in the rubber suit sees the city from above and stomps. The army is at street level and has to get behind it
//   LIGHT FINGERS   a gala. Everyone lifts wallets. Anyone can call security on anyone
//   QUIET ON SET    one director cutting between four cameras. Everyone else sneaks to the script. Move in the live shot and you are fired
import { tick, sleep, sfx, say, setView, onInput, cast, ask, SPEED, pick, shuffle, rand, did } from './game.js?v=12270115';
import * as OPS from './ops.js?v=12270115';
import { sliced, quip, labelsOf } from './biggames.js?v=12270115';
import { fpPlayers, fpInput, botWalk, fpRow, fpView, farCell } from './fpgames.js?v=12270115';
import { emitter, plural, clamp } from './kit.js?v=12270115';
import { voteNum } from './batch8a.js?v=12270115';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const tell = (p, d) => { if (!p.bot) cast(p, d); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const noteOn = (d, clock) => (text) => { d.feed.push({ text, at: clock() }); if (d.feed.length > 4) d.feed.shift(); };

// ---------------------------------------------------------------- ROLL CAMERA
export const DOLLY = { Y: 4.5, X0: 2.5, X1: 18.5, HALF: 60000, CHECK: [1 / 3, 2 / 3], BONUS: 10000 };
const dolly = {
  id: 'dolly', name: 'ROLL CAMERA', tag: 'TEAMS', color: '#4a6fd1', min: 2, format: 'teams', big: true,
  desc: ['One team pushes the camera dolly down its track by standing next to it. The other team stops them.', 'More pushers, more speed. A defender next to it stops it dead. At half time you swap. The longer push wins.'],
  async run(d, ps, o) {
    OPS.useMap('soup'); OPS.setDoors(true);
    const { Y, X0, X1 } = DOLLY, LEN = X1 - X0, emit = emitter(d), real = !o.lobby && !o.practice;
    const teams = o.teams || [ps.filter((_, i) => i % 2 === 0).map((p) => p.id), ps.filter((_, i) => i % 2).map((p) => p.id)];
    const side = (p) => (teams[0].includes(p.id) ? 0 : 1), spots = (k) => OPS.SPAWNS.filter((_, i) => i % 2 === k), size = [0, 1].map((k) => ps.filter((p) => side(p) === k).length);
    const P = fpPlayers(d, ps, (p) => spots(side(p))[ps.filter((q) => side(q) === side(p)).indexOf(p) % 4]);
    Object.assign(d, { map: 'soup', teams, feed: [], lobby: !!o.lobby, half: 0, push: 0, prog: 0, best: [0, 0], time: [null, null], dx: X0, dy: Y, by: 0, blocked: false, over: false, left: DOLLY.HALF, duration: DOLLY.HALF, now: 0, doors: true, track: [X0, X1, Y], checks: 0 });
    let now = 0, base = 0, lastCast = -999, lastShotSfx = -999;
    const note = noteOn(d, () => now), foes = (p) => ps.filter((q) => side(q) !== side(p) && !P[q.id].dead);
    const respawn = (p) => { const s = P[p.id], sp = spots(side(p))[rand(4)]; Object.assign(s, { dead: 0, x: sp[0], y: sp[1], a: sp[2], hp: 100, inv: OPS.SHIELD, sp: s.sp + 1 }); if (s.ai) s.ai.goal = null; };
    const shot = (p) => { P[p.id].shotAt = now; if (now - lastShotSfx > 90) { lastShotSfx = now; sfx('shoot'); } };
    const damage = (att, vic) => { const a = P[att.id], v = P[vic.id]; if (!a || !v || side(att) === side(vic) || a.dead || v.dead || v.inv > 0 || now - a.lastHit < OPS.COOLDOWN * 0.6 || dist(a, v) > OPS.RANGE + 2) return;
      a.lastHit = now; v.hp -= OPS.DMG; v.hurtAt = now; if (v.hp > 0) return sfx('hit');
      v.hp = 0; v.dead = OPS.RESPAWN * (size[side(vic)] < size[1 - side(vic)] ? 0.6 : 1); a.k++; note(`${att.name} > ${vic.name}`); sfx('frag'); emit('splat', { x: v.x, y: v.y }); };
    fpInput(ps, P, o, (p, m, s) => { if (m.sh > s.shots) { s.shots = m.sh; shot(p); } if (m.hit != null && ps[m.hit]) damage(p, ps[m.hit]); });
    const views = () => ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'soup', mode: 'gun', team: ps.map(side), btn: 'FIRE', btn2: 'SCOPE', score: side(p) === d.push ? 'PUSH' : 'STOP IT', k0: '0%', duration: (o.lobby ? o.dur : DOLLY.HALF) * SPEED, ready: !!o.lobby })));
    const bot = (p, s, dt) => { const ai = s.ai; let tgt = null, td = 99;
      for (const q of foes(p)) { const t2 = P[q.id], dd = dist(t2, s); if (dd < td && dd < 9 && t2.inv <= 0 && OPS.los(s.x, s.y, t2.x, t2.y)) { td = dd; tgt = q; } }
      if (tgt) { const t2 = P[tgt.id], want = Math.atan2(t2.y - s.y, t2.x - s.x); s.a += OPS.wrap(want - s.a) * Math.min(1, dt * 5); ai.see += dt; ai.cool -= dt; if (ai.see > 0.55 && ai.cool <= 0 && Math.abs(OPS.wrap(want - s.a)) < 0.25) { ai.cool = 0.5 + Math.random() * 0.3; shot(p); if (Math.random() < 0.4 - td * 0.035) damage(p, tgt); } } else ai.see = 0;
      const off = ((ps.indexOf(p) % 3) - 1) * 0.7; botWalk(s, [d.dx + (side(p) === d.push ? -0.6 : 0.8) * (d.push ? -1 : 1), d.dy + off], dt, 1, !tgt); };
    for (let half = 0; half < (o.lobby ? 1 : 2); half++) {
      d.half = half; d.push = half; d.prog = 0; d.checks = 0; d.over = false; let extra = 0, done = false; const dir = half ? -1 : 1, start = half ? X1 : X0;
      ps.forEach((p) => respawn(p)); views();
      if (real) say(half === 0 ? 'Red has to get my camera down that track, and Blue has other ideas.' : 'Swap ends. Blue pushes this half.'); sfx('opsstart');
      const dur = o.lobby ? o.dur : DOLLY.HALF + DOLLY.BONUS * 2 + 30000;
      await tick(dur, (dt, el) => {
        let end = false;
        sliced(dt, (h) => { now = base + el; d.now = now; const limit = DOLLY.HALF + extra; d.left = Math.max(0, limit - el); d.duration = limit;
          for (const p of ps) { const s = P[p.id]; if (s.dead > 0) { s.dead -= h * 1000; if (s.dead <= 0) respawn(p); continue; } if (s.inv > 0) s.inv -= h * 1000; if (s.ai) bot(p, s, h); }
          d.dx = start + dir * d.prog * LEN; const near = ps.filter((p) => !P[p.id].dead && Math.hypot(P[p.id].x - d.dx, P[p.id].y - d.dy) < 1.5), push = near.filter((p) => side(p) === d.push).length, stop = near.filter((p) => side(p) !== d.push).length;
          d.by = push; d.blocked = stop > 0 && push > 0;
          if (push > 0 && stop === 0 && !done) { const sp = (0.32 + 0.2 * Math.min(3, push)) * Math.sqrt(size[1 - d.push] / Math.max(1, size[d.push])); d.prog = Math.min(1, d.prog + (sp * h) / LEN);
            while (d.checks < 2 && d.prog >= DOLLY.CHECK[d.checks]) { d.checks++; extra += DOLLY.BONUS; emit('check', { n: d.checks }); sfx('bell'); note('Checkpoint. Ten more seconds'); if (real) quip('Checkpoint! Ten more seconds.'); }
            if (d.prog >= 1) { done = true; d.time[half] = el; emit('home', { team: d.push }); sfx('fanfare'); if (real) quip(`${d.push ? 'Blue' : 'Red'} rolls it all the way in!`); if (o.lobby) { d.prog = 0; d.checks = 0; done = false; } } }
          if (!o.lobby) d.best[half] = d.prog;
          d.over = el > limit; if (!o.lobby && (done || (d.over && (push === 0 || el > limit + 20000)))) end = true; }); // overtime: it goes on while a pusher is touching it
        if (el - lastCast >= 130 || el < lastCast) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), f = d.feed.filter((x) => now - x.at < 4000 && now >= x.at).map((x) => x.text);
          for (const p of ps) { if (p.bot) continue; const s = P[p.id], mine = side(p) === d.push; cast(p, { p: rows, k: Math.round(d.prog * 100) + '%', l: Math.round(d.left * SPEED), f, t: [[Math.round(d.dx * 100), Math.round(d.dy * 100), 6]], cmp: [d.dx, d.dy, 'DOLLY'], dr: 1, msg: s.dead ? '' : d.over ? (mine ? 'OVERTIME. STAY ON IT' : 'OVERTIME. GET THEM OFF IT') : d.blocked ? 'BLOCKED' : mine ? (d.by ? 'PUSHING' : 'STAND NEXT TO IT') : 'STAND NEXT TO IT TO STOP IT' }); } }
        return end || (o.lobby && o.done());
      });
      if (o.lobby) break;
      base = now + 1; lastCast = -999; emit('half', { n: half }); sfx('whistle'); if (half === 0) await sleep(2600, true);
    }
    d.left = 0; onInput(null); OPS.setDoors(false);
    const a = d.best[0], b = d.best[1], win = o.lobby ? -1 : a > b + 0.001 ? 0 : b > a + 0.001 ? 1 : d.time[0] != null && d.time[1] != null ? (d.time[0] < d.time[1] ? 0 : d.time[1] < d.time[0] ? 1 : -1) : -1;
    d.win = win; if (real) { say(win < 0 ? 'Dead level, down to the inch.' : `${win ? 'Blue' : 'Red'} pushed it further.`); await sleep(2200, true); }
    return { deltas: Object.fromEntries(ps.map((p) => [p.id, win < 0 ? 5 : side(p) === win ? 10 : 2])), labels: labelsOf(ps, (p) => `${side(p) ? 'blue' : 'red'} ${Math.round(d.best[side(p)] * 100)}% : ${Math.round(d.best[1 - side(p)] * 100)}%, ${plural(P[p.id].k, 'splat')}`) };
  },
};

// ---------------------------------------------------------------- MONSTER MOVIE
// The suit has three weak spots. A shot only counts from behind the monster. Stomp flattens everyone near.
export const MONSTER = { DUR: 95000, STOMP_R: 2.05, WIND: 700, CD: 3800, SPOTS: ['ZIPPER', 'TAIL', 'AIR HOSE'], LOOK: 13 };
const monster = {
  id: 'monster', name: 'MONSTER MOVIE', tag: '1 VS ALL', color: '#5aa84f', min: 2, format: 'solo', big: true,
  desc: ['One player is in the rubber monster suit and sees the city from above. STOMP flattens whoever is near.', 'Everyone else is the army, at street level. Shots only count from behind the monster. Break three weak spots.'],
  async run(d, ps, o) {
    OPS.useMap('props');
    const dur = o.lobby ? o.dur : MONSTER.DUR, it = ps.find((p) => p.id === o.solo) || ps[0], army = ps.filter((p) => p !== it), k = army.length, real = !o.lobby && !o.practice, emit = emitter(d);
    const HITS = 2 + k, BACK = 3500 + k * 250, speed0 = 0.72;
    const P = fpPlayers(d, ps, (p) => (p === it ? OPS.SPAWNS[0] : OPS.SPAWNS[1 + (army.indexOf(p) % 7)])), G = P[it.id]; G.look = MONSTER.LOOK;
    Object.assign(d, { map: 'props', it: it.id, lobby: !!o.lobby, feed: [], spots: [HITS, HITS, HITS], HITS, broken: 0, stomp: null, stompAt: -9999, breath: 0, left: dur, duration: dur, now: 0, flats: 0, hits: zero(ps), flat: zero(ps) });
    const fireAt = zero(ps, -9999); let now = 0, lastCast = -999, over = false, heat = 0;
    const note = noteOn(d, () => now);
    const cd = () => MONSTER.CD * (d.broken >= 2 ? 0.55 : 1); // cornered, it stomps faster
    const stomp = () => { if (d.stomp || now - d.stompAt < cd() || d.breath > 0) return; d.stomp = { x: G.x, y: G.y, at: now + MONSTER.WIND }; d.stompAt = now; emit('wind', { x: G.x, y: G.y }); sfx('whoosh'); tell(it, { bz: 30 }); for (const p of army) if (dist(P[p.id], G) < MONSTER.STOMP_R + 0.6) tell(p, { bz: [40, 40, 40], fl: '#ffe08a' }); };
    const fire = (p) => { const s = P[p.id]; if (s.dead || now - fireAt[p.id] < 800) return; fireAt[p.id] = now; s.shotAt = now; sfx('shoot');
      const dd = dist(s, G), ang = Math.abs(OPS.wrap(Math.atan2(G.y - s.y, G.x - s.x) - s.a)); if (dd > 8 || ang > Math.atan2(0.7, dd) + 0.04 || !OPS.los(s.x, s.y, G.x, G.y)) return;
      const behind = Math.cos(OPS.wrap(Math.atan2(s.y - G.y, s.x - G.x) - G.a)) < -0.5; // the shooter is behind where the monster faces
      if (!behind) { emit('clang', { x: G.x, y: G.y }); sfx('thunk'); tell(p, { bz: 20 }); if (G.ai) G.ai.alert = p; return; }
      const i = d.spots.findIndex((q) => q > 0); if (i < 0) return; d.spots[i]--; did(p, 'HIT IT FROM BEHIND'); d.hits[p.id]++; emit('weak', { x: G.x, y: G.y, i }); sfx('hit'); tell(p, { bz: 40, fl: '#7dff8a' }); tell(it, { bz: [60, 30, 60], fl: '#d9463b' });
      if (d.spots[i] <= 0) { d.broken++; emit('broke', { i }); sfx('crash'); note(`${p.name} broke the ${MONSTER.SPOTS[i].toLowerCase()}`); if (real) quip(d.broken >= 3 ? 'The suit is coming apart!' : `${p.name} gets the ${MONSTER.SPOTS[i].toLowerCase()}. ${plural(3 - d.broken, 'weak spot')} left.`); if (d.broken >= 3) { if (o.lobby) { d.spots = [HITS, HITS, HITS]; d.broken = 0; } else over = true; } } };
    fpInput(ps, P, o, (p, m, s) => { if (p === it) { if (m.b2 > (s.b2 || 0)) { s.b2 = m.b2; stomp(); } } else if (m.b1) fire(p); });
    ps.forEach((p) => setView(p, p === it
      ? { screen: 'fpmap', map: 'props', me: ps.indexOf(p), names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [G.x, G.y], sp: G.sp, speed: speed0, btn: 'STOMP', uses: 1, score: 'FLATTENED', k0: 0, msg: 'STOMP THEM. KEEP YOUR BACK TO A WALL', msgTop: true, duration: dur * SPEED, ready: !!o.lobby }
      : fpView(ps, p, P, { map: 'props', mode: 'hunt', btn: 'FIRE', score: 'HITS', k0: 0, duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart'); if (real) say(`${it.name} is in the suit, and it's only soft from behind.`);
    await tick(dur, (dt, el) => {
      sliced(dt, (h) => { now = el; d.now = el; d.left = dur - el;
        // with one weak spot left the monster runs hot: faster, but it has to stop for breath
        if (d.broken >= 2 && !o.lobby) { heat += h; if (d.breath <= 0 && heat > 7) { d.breath = 2.4; heat = 0; emit('breath'); note('The monster stops for breath'); } }
        if (d.breath > 0) d.breath -= h; G.hold = d.breath > 0;
        if (d.stomp && now >= d.stomp.at) { const q = d.stomp; d.stomp = null; emit('stomp', { x: q.x, y: q.y }); sfx('boom');
          for (const p of army) { const s = P[p.id]; if (s.dead || s.inv > 0 || Math.hypot(s.x - q.x, s.y - q.y) > MONSTER.STOMP_R) continue; s.dead = BACK; d.flats++; d.flat[p.id]++; did(it, 'FLATTENED ONE'); note(`${p.name} is flat`); tell(p, { bz: [120, 60, 200] }); } }
        for (const p of army) { const s = P[p.id]; if (s.inv > 0) s.inv -= h * 1000;
          if (s.dead > 0) { s.dead -= h * 1000; if (s.dead <= 0) { const sp = OPS.SPAWNS.slice(1).sort((a, b) => Math.hypot(b[0] - G.x, b[1] - G.y) - Math.hypot(a[0] - G.x, a[1] - G.y))[rand(3)]; Object.assign(s, { dead: 0, x: sp[0], y: sp[1], a: sp[2], sp: s.sp + 1, inv: 1500 }); if (s.ai) s.ai.goal = null; } continue; }
          const ai = s.ai; if (!ai) continue; // a soldier bot circles to the back of the monster, then fires
          const bx = G.x - Math.cos(G.a) * 2.2, by = G.y - Math.sin(G.a) * 2.2, gx = OPS.blocked(bx, by) ? G.x : bx, gy = OPS.blocked(bx, by) ? G.y : by;
          if (d.stomp && dist(s, d.stomp) < MONSTER.STOMP_R + 0.5 && (ai.sk == null ? (ai.sk = Math.random()) : ai.sk) > 0.45) { const a = Math.atan2(s.y - d.stomp.y, s.x - d.stomp.x), nx = s.x + Math.cos(a) * OPS.MOVE * 0.8 * h, ny = s.y + Math.sin(a) * OPS.MOVE * 0.8 * h; if (!OPS.blocked(nx, s.y)) s.x = nx; if (!OPS.blocked(s.x, ny)) s.y = ny; }
          else if (Math.hypot(s.x - gx, s.y - gy) > 0.9) botWalk(s, [gx, gy], h, 0.95);
          if (dist(s, G) < 6 && OPS.los(s.x, s.y, G.x, G.y) && Math.random() < h * 0.5) { s.a = Math.atan2(G.y - s.y, G.x - s.x) + (Math.random() - 0.5) * 0.5; fire(p); } }
        if (G.ai && d.breath <= 0) { const ai = G.ai; ai.t -= h; if (ai.t <= 0 || !ai.goal) { ai.t = 0.7; const tg = army.map((q) => P[q.id]).filter((q) => !q.dead).sort((a, b) => dist(a, G) - dist(b, G))[0]; ai.goal = tg ? [tg.x, tg.y] : null; }
          if (ai.goal && Math.hypot(ai.goal[0] - G.x, ai.goal[1] - G.y) > 0.8) botWalk(G, ai.goal, h, speed0 * (d.broken >= 2 ? 1.3 : 1) * 1.3); if (ai.alert && !P[ai.alert.id].dead && Math.random() < h * 2) { G.a += OPS.wrap(Math.atan2(P[ai.alert.id].y - G.y, P[ai.alert.id].x - G.x) - G.a) * 0.5; } if (army.some((q) => !P[q.id].dead && dist(P[q.id], G) < MONSTER.STOMP_R - 0.2)) stomp(); }
      });
      if (el - lastCast >= 130) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), l = Math.round((dur - el) * SPEED), ready = !d.stomp && now - d.stompAt >= cd() && d.breath <= 0;
        for (const p of ps) { if (p.bot) continue;
          if (p === it) { cast(p, { p: rows, k: d.flats, l, u: ready ? 1 : 0, fz: d.breath > 0 ? 1 : 0, msg: d.breath > 0 ? 'OUT OF BREATH' : d.stomp ? 'STOMPING' : `WEAK SPOTS LEFT: ${3 - d.broken}` }); continue; }
          const s = P[p.id], behind = Math.cos(OPS.wrap(Math.atan2(s.y - G.y, s.x - G.x) - G.a)) < -0.5, close = d.stomp && Math.hypot(s.x - d.stomp.x, s.y - d.stomp.y) < MONSTER.STOMP_R + 0.4;
          cast(p, { p: rows, k: d.hits[p.id], l, f, cmp: [G.x, G.y, behind ? 'ITS BACK' : 'MONSTER'], msg: s.dead ? 'FLATTENED' : close ? 'IT IS STOMPING. RUN!' : behind ? 'YOU ARE BEHIND IT. FIRE!' : 'GET BEHIND IT' }); } }
      return over || (o.lobby && o.done());
    });
    d.left = 0; onInput(null); const won = d.broken >= 3; d.won = won;
    if (real) { emit('end', { won }); say(won ? 'Cut! That suit was a rental.' : `${it.name} flattened the whole city.`); await sleep(2600, true); }
    const scores = {}; for (const p of ps) scores[p.id] = p === it ? (won ? 0 : 1000) + d.flats * 6 + (3 - d.broken) * 20 : (won ? 1000 : 0) + d.hits[p.id] * 10 - d.flat[p.id] * 3;
    return { scores, labels: labelsOf(ps, (p) => (p === it ? `flattened ${d.flats}, ${won ? 'lost the suit' : `${plural(3 - d.broken, 'weak spot')} left`}` : `${plural(d.hits[p.id], 'hit')} from behind, flat ${plural(d.flat[p.id], 'time')}`)) };
  },
};

// ---------------------------------------------------------------- LIGHT FINGERS
export const FINGERS = { DUR: 100000, LIFT: 1100, TELL: 2600, CUFF: 3000, GUESTS: 11, LOOK: 14 };
const fingers = {
  id: 'fingers', name: 'LIGHT FINGERS', tag: 'SNEAK', color: '#8a5bd1', min: 2, duel: true, big: true, ring: true,
  desc: ['A casino gala. Walk up to a guest or a rival and press STEAL to take a wallet. It takes a second.', 'A thief gets a red "!" over their hat. Look at them and press CATCH: you get half of what they have. Guess wrong and it costs you two.'],
  async run(d, ps, o) {
    OPS.useMap('props');
    const n = ps.length, dur = o.lobby ? o.dur : FINGERS.DUR, emit = emitter(d), real = !o.lobby && !o.practice, pts = d.pts = zero(ps), calls = zero(ps);
    const P = fpPlayers(d, ps, (p, i) => OPS.SPAWNS[(i + 1) % 8]);
    for (const p of ps) Object.assign(P[p.id], { lift: null, liftedAt: -99999, cuff: 0, look: FINGERS.LOOK }); // everybody wears the same mask
    const cells = () => { const c = pick(OPS.openCells); return [c[0] + 0.5, c[1] + 0.5]; };
    const guests = d.guests = Array.from({ length: FINGERS.GUESTS }, (_, i) => { const [x, y] = cells(); return { id: i, x, y, a: 0, goal: cells(), wait: Math.random() * 4, wallet: true, gone: false }; });
    const guards = d.guards = [];
    Object.assign(d, { map: 'props', lobby: !!o.lobby, feed: [], left: dur, duration: dur, now: 0, dim: false, caught: [] });
    let now = 0, lastCast = -999, thinT = 14, theftT = 1;
    const note = noteOn(d, () => now);
    const bust = (v, by, how) => { const s = P[v.id]; if (s.cuff > 0) return; const had = Math.ceil(pts[v.id] / 2), cut = by ? had : 0; if (!o.lobby) { pts[v.id] -= had; if (by) pts[by.id] += cut; } s.lift = null; s.cuff = FINGERS.CUFF / 1000; s.hold = true; s.carry = 0; s.glow = 0; d.caught.push({ pid: v.id, at: now }); emit('bust', { x: s.x, y: s.y, pid: v.id, by: by ? by.id : null, had }); sfx('whistle'); did(by, 'CAUGHT A THIEF'); note(by ? `${by.name} caught ${v.name} stealing` : `A guard caught ${v.name}`); tell(v, { bz: [120, 60, 200], fl: '#d9463b' }); if (by) tell(by, { bz: [40, 40, 100], fl: '#7dff8a' }); if (real) quip(by ? `${by.name} calls it. ${v.name} drops ${plural(had, 'wallet')}.` : `Security has ${v.name}.`); };
    const lift = (p) => { const s = P[p.id]; if (s.cuff > 0 || s.lift) return; const g = guests.filter((q) => !q.gone && q.wallet && dist(q, s) < 1.15).sort((a, b) => dist(a, s) - dist(b, s))[0], r = ps.filter((q) => q !== p && P[q.id].cuff <= 0 && pts[q.id] > 0 && dist(P[q.id], s) < 1.1).sort((a, b) => pts[b.id] - pts[a.id])[0];
      if (!g && !r) { tell(p, { bz: 30 }); return; } s.lift = { at: now, g: r ? null : g, r: r || null }; s.carry = 1; s.liftedAt = now; };
    const security = (p) => { const s = P[p.id]; if (s.cuff > 0) return; calls[p.id]++; sfx('draw');
      const tg = ps.filter((q) => q !== p && P[q.id].cuff <= 0 && dist(P[q.id], s) < 8 && Math.abs(OPS.wrap(Math.atan2(P[q.id].y - s.y, P[q.id].x - s.x) - s.a)) < 0.35 && OPS.los(s.x, s.y, P[q.id].x, P[q.id].y)).sort((a, b) => dist(P[a.id], s) - dist(P[b.id], s))[0];
      if (tg && now - P[tg.id].liftedAt < FINGERS.TELL) { bust(tg, p); return; }
      if (o.lobby && guests.some((g) => !g.gone && now < (g.tellTill || 0) && dist(g, s) < 8 && Math.abs(OPS.wrap(Math.atan2(g.y - s.y, g.x - s.x) - s.a)) < 0.35 && OPS.los(s.x, s.y, g.x, g.y))) { did(p, 'CAUGHT A THIEF'); sfx('whistle'); tell(p, { bz: [40, 40, 100], fl: '#7dff8a' }); return; }
      if (!o.lobby) pts[p.id] = Math.max(0, pts[p.id] - 2); s.cuff = 1.5; s.hold = true; emit('wrong', { x: s.x, y: s.y, pid: p.id }); sfx('bad'); note(`${p.name} cried wolf`); tell(p, { bz: [80, 40, 80], fl: '#d9463b' }); };
    // What the phone says while nothing is going on: press this, or an arrow to the nearest full pocket.
    const nudge = (p, s) => {
      const inView = (q) => dist(q, s) < 8 && Math.abs(OPS.wrap(Math.atan2(q.y - s.y, q.x - s.x) - s.a)) < 0.35 && OPS.los(s.x, s.y, q.x, q.y);
      if (ps.some((q) => q !== p && P[q.id].cuff <= 0 && (P[q.id].lift || P[q.id].glow > 0) && inView(P[q.id])) || (o.lobby && guests.some((g) => !g.gone && now < (g.tellTill || 0) && inView(g)))) return { msg: 'THIEF! PRESS CATCH' };
      const full = guests.filter((q) => !q.gone && q.wallet).sort((a, b) => dist(a, s) - dist(b, s))[0];
      if ((full && dist(full, s) < 1.15) || ps.some((q) => q !== p && P[q.id].cuff <= 0 && pts[q.id] > 0 && dist(P[q.id], s) < 1.1)) return { msg: 'PRESS STEAL' };
      return { msg: '', ...(full ? { cmp: [Math.round(full.x * 10) / 10, Math.round(full.y * 10) / 10, 'WALLET'] } : {}) };
    };
    fpInput(ps, P, o, (p, m, s) => { if (m.b1) lift(p); if (m.b2 > (s.b2 || 0)) { s.b2 = m.b2; security(p); } });
    ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'props', mode: 'hunt', btn: 'STEAL', btn2: 'CATCH', tell: true, score: 'WALLETS', k0: 0, duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart'); if (real) say('Rob anybody you like, and watch for the red mark on a thief.');
    await tick(dur, (dt, el) => {
      sliced(dt, (h) => { now = el; d.now = el; d.left = dur - el;
        if (real && !d.dim && d.left < 20000) { d.dim = true; emit('dim'); sfx('zap'); say('They\'re dimming the lights. You have twenty seconds.'); }
        if (real && guards.length < 2 && el > 35000 + guards.length * 20000) { const [x, y] = cells(); guards.push({ x, y, a: 0, goal: cells() }); emit('guard'); note('A guard is walking the floor'); quip('Security is on the floor.'); }
        thinT -= h; if (thinT <= 0 && real) { thinT = 13; const g = pick(guests.filter((q) => !q.gone)); if (g && guests.filter((q) => !q.gone).length > 5) g.gone = true; }
        for (const g of guests) { if (g.gone) continue; if (g.wait > 0) { g.wait -= h; continue; } if (botWalk(g, g.goal, h, 0.45)) { g.goal = cells(); g.wait = 1 + Math.random() * 4; if (!g.wallet && Math.random() < 0.3) g.wallet = true; } }
        for (const g of guards) { if (botWalk(g, g.goal, h, 0.6)) g.goal = cells(); for (const p of ps) { const s = P[p.id]; if (s.lift && dist(s, g) < 2.6 && Math.abs(OPS.wrap(Math.atan2(s.y - g.y, s.x - g.x) - g.a)) < 0.8 && OPS.los(g.x, g.y, s.x, s.y)) bust(p, null); } }
        if (o.lobby) { theftT -= h; if (theftT <= 0) { theftT = 2.2; const g = pick(guests.filter((q) => !q.gone)); if (g) g.tellTill = now + 4500; } } // in the warm-up the guests steal too, so there is always a thief to catch
        for (const p of ps) { const s = P[p.id]; if (s.glow > 0) s.glow -= h;
          if (s.cuff > 0) { s.cuff -= h; if (s.cuff <= 0) s.hold = false; continue; }
          if (s.lift) { const q = s.lift, tgt = q.r ? P[q.r.id] : q.g; if (dist(tgt, s) > 1.5 || (q.g && q.g.gone)) { s.lift = null; s.carry = 0; } else if (now - q.at >= FINGERS.LIFT) { const v = q.r ? Math.min(3, pts[q.r.id]) : 1; if (!o.lobby) { pts[p.id] += v; if (q.r) pts[q.r.id] -= v; } else pts[p.id] += 0; if (q.g) q.g.wallet = false; s.lift = null; s.carry = 0; s.liftedAt = now; s.glow = FINGERS.TELL / 1000; did(p, 'STOLE A WALLET'); emit('lift', { x: s.x, y: s.y, v }); sfx('pick'); tell(p, { bz: 30, sn: 'ok' }); if (q.r) tell(q.r, { bz: [60, 40, 60], fl: '#d9463b' }); } }
          const ai = s.ai; if (!ai) continue; ai.t -= h; // a bot drifts between guests, lifts now and then, and calls security when it sees a lift
          if (!ai.goal || ai.t <= 0) { const g = pick(guests.filter((q) => !q.gone && q.wallet)); ai.goal = g ? g : null; ai.t = 6 + Math.random() * 6; }
          if (ai.goal && !s.lift) { if (dist(ai.goal, s) > 0.9) botWalk(s, [ai.goal.x, ai.goal.y], h, 0.8); else if (Math.random() < h * 0.9) lift(p); }
          const seen = ps.find((q) => q !== p && P[q.id].lift && dist(P[q.id], s) < 5 && OPS.los(s.x, s.y, P[q.id].x, P[q.id].y)); if (seen && Math.random() < h * 0.06) { s.a = Math.atan2(P[seen.id].y - s.y, P[seen.id].x - s.x); security(p); } }
      });
      if (el - lastCast >= 130) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), l = Math.round((dur - el) * SPEED), tm = guests.filter((q) => !q.gone).map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), FINGERS.LOOK, now < (q.tellTill || 0) ? 1 : 0]).concat(guards.map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), 7]));
        for (const p of ps) { if (p.bot) continue; const s = P[p.id]; cast(p, { p: rows, k: pts[p.id], l, t: tm, fz: s.cuff > 0 ? 1 : 0, ...(s.cuff > 0 ? { msg: 'IN CUFFS' } : s.lift ? { msg: 'STEALING... STAY CLOSE' } : nudge(p, s)) }); } }
      return o.lobby && o.done();
    });
    d.left = 0; onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'wallet')}, ${plural(calls[p.id], 'call')} to security`) };
  },
};

// ---------------------------------------------------------------- QUIET ON SET
// Four cameras, one for each quarter of the set. The director picks which is live. A camera's red light is on for a
// moment before it goes live. An extra who is moving in the live quarter is fired back to the door.
export const QUIET = { ROUND: 60000, DOOR: [1.5, 5.5], DESK: [13.5, 5.5] };
const zoneOf = (x, y) => (x < OPS.MW / 2 ? 0 : 1) + (y < OPS.MH / 2 ? 0 : 2);
const quiet = {
  id: 'quiet', name: 'QUIET ON SET', tag: '1 VS ALL', color: '#d9463b', min: 2, format: 'solo', big: true,
  desc: ['One player is the director, cutting between four cameras. Everyone else sneaks from the door to the script.', 'A camera shows a red light before it goes live. Move in the live shot and you are fired back to the door.'],
  async run(d, ps, o) {
    OPS.useMap('ops');
    const n = ps.length, emit = emitter(d), real = !o.lobby && !o.practice, pts = d.pts = zero(ps), fired = zero(ps), rounds = o.lobby ? 1 : Math.min(3, n), first = ps.find((p) => p.id === o.solo) || ps[0], order = [first, ...ps.filter((p) => p !== first)];
    const P = fpPlayers(d, ps, (p, i) => [QUIET.DOOR[0] + (i % 2) * 0.8, QUIET.DOOR[1] - 1.5 + (i % 4) * 0.9, 0]);
    Object.assign(d, { map: 'ops', lobby: !!o.lobby, feed: [], round: 0, rounds, it: first.id, live: 0, warm: null, warmAt: 0, noise: [0, 0, 0, 0], desk: QUIET.DESK, door: QUIET.DOOR, left: QUIET.ROUND, duration: QUIET.ROUND, now: 0, winner: null });
    let now = 0, base = 0, lastCast = -999, it = first, extras = [], WARN = 1500, got = false;
    const note = noteOn(d, () => now);
    const cut = (z) => { if (z === d.live || d.warm === z || z < 0 || z > 3) return; d.warm = z; d.warmAt = now + WARN; emit('warm', { z }); sfx('tick'); };
    const fire = (p) => { const s = P[p.id]; fired[p.id]++; if (!o.lobby) pts[it.id] += 1; Object.assign(s, { x: QUIET.DOOR[0], y: QUIET.DOOR[1] - 1 + Math.random() * 2, a: 0, sp: s.sp + 1, inv: 2200 }); if (s.ai) s.ai.goal = null; emit('fired', { pid: p.id }); did(it, 'CAUGHT ONE'); sfx('bad'); note(`${p.name} is fired`); tell(p, { bz: [120, 60, 200], fl: '#d9463b' }); tell(it, { ok: 1, bz: 40 }); if (real) quip(`You're fired, ${p.name}. Come back in and try again.`); };
    onInput((p, m) => { if (m.rdy && o.ready) o.ready(p); const s = P[p.id]; if (!s) return;
      if (p === it) { if (m.type === 'g' && m.act === 'cam') cut(m.z | 0); return; }
      if (m.type === 'ops' && m.sp === s.sp && Number.isFinite(m.x) && Number.isFinite(m.y) && !OPS.solid(m.x, m.y)) { const dx = m.x - s.x, dy = m.y - s.y; s.mv = Math.hypot(dx, dy) > 0.012 ? now : s.mv; s.x = m.x; s.y = m.y; s.a = Number(m.a) || 0; } });
    for (let r = 0; r < rounds; r++) {
      it = order[r % order.length]; extras = ps.filter((p) => p !== it); const k = extras.length; WARN = Math.max(650, 2300 - k * 260); d.round = r; d.it = it.id; d.live = 0; d.warm = null; d.winner = null; got = false; lastCast = -999;
      extras.forEach((p, i) => Object.assign(P[p.id], { x: QUIET.DOOR[0] + (i % 2) * 0.8, y: QUIET.DOOR[1] - 1.5 + (i % 4) * 0.9, a: 0, sp: P[p.id].sp + 1, inv: 0, mv: -9999, hold: false })); for (const p of ps) P[p.id].dead = 0; Object.assign(P[it.id], { x: 7.5, y: 1.5, hold: true, dead: 9e9 }); // the director is up in the gallery, not on the set
      for (const p of ps) setView(p, p === it
        ? { screen: 'touch', app: 'director', title: 'QUIET ON SET', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, warn: WARN * SPEED, status: '' }
        : fpView(ps, p, P, { map: 'ops', mode: 'hunt', score: 'FIRED', k0: 0, duration: (o.lobby ? o.dur : QUIET.ROUND) * SPEED, ready: !!o.lobby }));
      if (real) say(r === 0 ? `${it.name} is directing. Freeze if your camera goes live.` : `New director: ${it.name}.`); sfx('opsstart');
      const dur = o.lobby ? o.dur : QUIET.ROUND; let botCut = 2;
      await tick(dur, (dt, el) => {
        sliced(dt, (h) => { now = base + el; d.now = now; d.left = dur - el;
          if (d.warm != null && now >= d.warmAt) { d.live = d.warm; d.warm = null; emit('live', { z: d.live }); sfx('thunk'); }
          const noise = [0, 0, 0, 0];
          for (const p of extras) { const s = P[p.id]; if (s.inv > 0) s.inv -= h * 1000; const z = zoneOf(s.x, s.y), ai = s.ai;
            if (ai) { const danger = z === d.live || z === d.warm, brave = ai.br == null ? (ai.br = 0.02 + Math.random() * 0.1) : ai.br; if (!danger || Math.random() < h * brave) { if (botWalk(s, QUIET.DESK, h, 0.9)) {} s.mv = now; } }
            const moving = now - s.mv < 260; if (moving) noise[z] += 1;
            if (moving && z === d.live && s.inv <= 0 && !got) fire(p);
            if (!got && Math.hypot(s.x - QUIET.DESK[0], s.y - QUIET.DESK[1]) < 1.0) { got = true; d.winner = p.id; if (!o.lobby) pts[p.id] += 8; emit('script', { pid: p.id }); did(p, 'GOT THE SCRIPT'); sfx('fanfare'); note(`${p.name} has the script`); tell(p, { bz: [40, 40, 120], fl: '#7dff8a' }); if (real) quip(`${p.name} has the script!`); if (o.lobby) { got = false; Object.assign(s, { x: QUIET.DOOR[0], y: QUIET.DOOR[1], sp: s.sp + 1 }); } } }
          for (let i = 0; i < 4; i++) d.noise[i] += (noise[i] - d.noise[i]) * Math.min(1, h * 6);
          if (it.bot) { botCut -= h; if (botCut <= 0) { botCut = 1.6 + Math.random() * 2.4; const loud = d.noise.map((v, i) => [v + Math.random() * 0.4, i]).sort((a, b) => b[0] - a[0])[0][1]; cut(loud === d.live ? rand(4) : loud); } } });
        if (el - lastCast >= 130 || el < lastCast) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), l = Math.round((dur - el) * SPEED);
          for (const p of ps) { if (p.bot) continue;
            if (p === it) { cast(p, { h: { live: d.live, warm: d.warm, noise: d.noise.map((v) => Math.round(v * 10) / 10), fired: pts[it.id], left: l } }); continue; }
            const s = P[p.id], z = zoneOf(s.x, s.y); cast(p, { p: rows, k: fired[p.id], l, cmp: [QUIET.DESK[0], QUIET.DESK[1], 'SCRIPT'], msg: z === d.live ? 'LIVE! FREEZE!' : z === d.warm ? 'RED LIGHT. STOP!' : `CAMERA ${d.live + 1} IS LIVE. YOU ARE IN ${z + 1}` }); } }
        return (!o.lobby && got) || (o.lobby && o.done());
      });
      if (o.lobby) break;
      if (!got) { pts[it.id] += 5; emit('kept'); if (real) quip(`Nobody got the script. ${it.name} keeps it.`); }
      base = now + 1; sfx('whistle'); await sleep(2600, true);
    }
    d.left = 0; onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, fired ${plural(fired[p.id], 'time')}`) };
  },
};
// ---------------------------------------------------------------- RAT IN THE CASINO
// Everyone picks up chips for the house. One or two players are Rats and only their own phone says so.
// A Rat can TAG somebody out when no other player can see it. Find a body, REPORT it, and the room votes somebody out.
export const RAT = { DUR: 150000, PER: 10, TAG_CD: 11000, ADD: 15000, VOTE: 18000 };
const rat = {
  id: 'rat', name: 'RAT IN THE CASINO', tag: 'HIDDEN ROLES', color: '#8a8296', min: 5, big: true,
  desc: ['Pick up chips for the house. One or two of you are Rats, and only your own phone says so.', 'A Rat tags people out when nobody is looking. Find a body, press REPORT, and vote somebody out.'],
  async run(d, ps, o) {
    OPS.useMap('props');
    const n = ps.length, emit = emitter(d), real = !o.lobby && !o.practice, rats = real ? shuffle(ps).slice(0, n >= 7 ? 2 : 1) : [], isRat = (p) => rats.includes(p), target = RAT.PER * (n - rats.length);
    const P = fpPlayers(d, ps, (p, i) => OPS.SPAWNS[i % 8]);
    for (const p of ps) Object.assign(P[p.id], { out: null, got: 0, tagAt: -99999, tags: 0, rattleAt: -99999, pn: 0 });
    const spot = () => { const c = pick(OPS.openCells); return { x: c[0] + 0.5, y: c[1] + 0.5 }; };
    Object.assign(d, { map: 'props', lobby: !!o.lobby, feed: [], chips: Array.from({ length: 9 }, spot), bank: 0, target, bodies: [], left: RAT.DUR, duration: RAT.DUR, now: 0, meet: null, outs: {}, rattles: [], ratsN: rats.length, end: null, meetings: 0 });
    let now = 0, base = 0, lastCast = -999, clock = o.lobby ? o.dur : RAT.DUR, result = null, call = null, chipT = 0;
    const note = noteOn(d, () => now), alive = () => ps.filter((p) => !P[p.id].out);
    const check = () => { if (!real || result) return; const ra = alive().filter(isRat).length, ca = alive().length - ra; if (ra === 0) result = 'house'; else if (ra >= ca) result = 'rats'; else if (d.bank >= target) result = 'house'; };
    const ghost = (p) => setView(p, { screen: 'pad', title: 'RAT IN THE CASINO', stick: null, btns: [['RATTLE', '#8a8296']], status: 'You are out. Rattle a slot machine.' });
    const view = (p) => setView(p, fpView(ps, p, P, { map: 'props', mode: 'hunt', btn: isRat(p) ? 'TAG' : null, btn2: 'REPORT', score: 'CHIPS', k0: `${d.bank}/${target}`, duration: clock * SPEED, ready: !!o.lobby }));
    const tag = (p) => { const s = P[p.id]; if (!isRat(p) || s.out || now - s.tagAt < RAT.TAG_CD) return; const v = alive().filter((q) => q !== p && !isRat(q) && dist(P[q.id], s) < 1.2).sort((a, b) => dist(P[a.id], s) - dist(P[b.id], s))[0]; if (!v) { tell(p, { bz: 30 }); return; }
      const seen = alive().some((q) => q !== p && q !== v && !isRat(q) && dist(P[q.id], s) < 9 && OPS.los(P[q.id].x, P[q.id].y, s.x, s.y)); if (seen) { tell(p, { bz: [30, 30, 30], msg: 'SOMEBODY CAN SEE YOU' }); s.warnAt = now; return; }
      const z = P[v.id]; s.tagAt = now; s.tags++; z.out = 'tag'; z.dead = 9e9; d.bodies.push({ x: z.x, y: z.y, pid: v.id, found: false }); clock += RAT.ADD; emit('tag'); sfx('thud'); tell(v, { scare: 1 }); tell(p, { bz: 40 }); setTimeout(() => { if (d.pl === P && z.out) ghost(v); }, 1700 * SPEED); check(); };
    const report = (p) => { const s = P[p.id]; if (s.out || call || d.meet) return; const b = d.bodies.find((q) => !q.found && Math.hypot(q.x - s.x, q.y - s.y) < 1.7); if (!b) { tell(p, { bz: 30 }); return; } b.found = true; call = { by: p, body: b }; };
    const rattle = (p) => { const s = P[p.id]; if (!s.out || now - s.rattleAt < 8000) return; s.rattleAt = now; const c = spot(); d.rattles.push({ x: c.x, y: c.y, at: now }); if (d.rattles.length > 6) d.rattles.shift(); emit('rattle', c); sfx('rattle'); note('A slot machine rattles'); tell(p, { cd: 8 }); };
    onInput((p, m) => { const s = P[p.id]; if (!s) return; if (m.rdy && o.ready) o.ready(p);
      if (m.type === 'g') { if (m.n > s.pn) { s.pn = m.n; rattle(p); } return; }
      if (m.type !== 'ops' || s.out || d.meet) return;
      if (m.sp === s.sp && Number.isFinite(m.x) && Number.isFinite(m.y) && !OPS.solid(m.x, m.y)) { s.x = m.x; s.y = m.y; s.a = Number(m.a) || 0; }
      if (m.b1) tag(p); if (m.b2 > (s.b2 || 0)) { s.b2 = m.b2; report(p); } });
    ps.forEach(view); sfx('opsstart');
    if (real) { say(`${rats.length > 1 ? 'Two of you are Rats' : 'One of you is a Rat'}, and your phone just told you.`); for (const p of rats) tell(p, { fl: '#8a8296', bz: [60, 60, 60] }); }
    const meeting = async ({ by, body }) => {
      const dead = ps.find((p) => p.id === body.pid), voters = alive(), mt = d.meet = { by: by.id, body: body.pid, votes: {}, n: 0, of: voters.length, out: null, wasRat: null, phase: 'vote' }; d.meetings++; emit('meeting'); sfx('whistle'); say(`${by.name} found ${dead ? dead.name : 'a body'}. Who did it? Vote on your phone.`);
      await Promise.all(voters.map((p) => ask(p, { screen: 'choice', prompt: 'Who is the Rat?', options: [...voters.filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name, char: q.char })), { id: 'skip', label: 'NOT SURE. SKIP' }], grid: voters.length > 5 }, RAT.VOTE, 'skip',
        () => ({ value: Math.random() < 0.4 ? 'skip' : pick(voters.filter((q) => q !== p && !(isRat(p) && isRat(q)))).id })).then((v) => { mt.votes[p.id] = v; mt.n++; sfx('pick'); })));
      const tally = {}; for (const v of Object.values(mt.votes)) tally[v] = (tally[v] || 0) + 1; const top = Object.entries(tally).sort((a, b) => b[1] - a[1]); mt.tally = tally;
      const outId = top.length && top[0][0] !== 'skip' && (top.length === 1 || top[0][1] > top[1][1]) ? top[0][0] : null, outP = outId && ps.find((p) => p.id === outId);
      mt.phase = 'result'; if (outP) { P[outP.id].out = 'vote'; P[outP.id].dead = 9e9; mt.out = outP.id; mt.wasRat = isRat(outP); d.outs[outP.id] = isRat(outP) ? 'rat' : 'clean'; sfx(isRat(outP) ? 'fanfare' : 'aww'); say(`${outP.name} is thrown out. ${outP.name} ${isRat(outP) ? 'WAS a Rat.' : 'was not a Rat.'}`); } else { sfx('bad'); say("You can't agree, so back to the floor."); }
      d.outs[body.pid] = 'tagged'; await sleep(4200, true);
      d.bodies = []; d.meet = null; alive().forEach((p, i) => { const sp = OPS.SPAWNS[i % 8]; Object.assign(P[p.id], { x: sp[0], y: sp[1], a: sp[2], sp: P[p.id].sp + 1 }); if (P[p.id].ai) P[p.id].ai.goal = null; });
      for (const p of ps) (P[p.id].out ? ghost : view)(p); check();
    };
    while (!result) {
      const t0 = now; call = null;
      await tick(Math.max(1000, clock - (now - base)), (dt, el) => {
        sliced(dt, (h) => { now = t0 + el; d.now = now; d.left = Math.max(0, clock - (now - base)); d.duration = clock;
          chipT -= h; if (chipT <= 0 && d.chips.length < 9) { chipT = 1.3; d.chips.push(spot()); }
          for (const p of alive()) { const s = P[p.id];
            for (let i = d.chips.length - 1; i >= 0; i--) if (Math.hypot(d.chips[i].x - s.x, d.chips[i].y - s.y) < 0.65) { d.chips.splice(i, 1); s.got++; if (!isRat(p)) d.bank++; did(p, 'BANKED A CHIP'); sfx('coin'); tell(p, { bz: 15 }); if (o.lobby) d.bank = d.bank % (target || 20); }
            const ai = s.ai; if (!ai) continue; ai.t -= h;
            if (isRat(p) && now - s.tagAt >= RAT.TAG_CD) { const v = alive().filter((q) => q !== p && !isRat(q)).sort((a, b) => dist(P[a.id], s) - dist(P[b.id], s))[0]; if (v) { botWalk(s, [P[v.id].x, P[v.id].y], h, 1.02); if (dist(P[v.id], s) < 1.1 && Math.random() < h * 2) tag(p); continue; } }
            const body = d.bodies.find((q) => !q.found && Math.hypot(q.x - s.x, q.y - s.y) < 2.5 && OPS.los(s.x, s.y, q.x, q.y)); if (body && !isRat(p)) { if (Math.hypot(body.x - s.x, body.y - s.y) > 1.2) botWalk(s, [body.x, body.y], h, 1); else report(p); continue; }
            if (!ai.goal || ai.t <= 0 || !d.chips.includes(ai.goal)) { ai.goal = d.chips.slice().sort((a, b) => dist(a, s) - dist(b, s))[rand(3)] || null; ai.t = 6; } if (ai.goal) botWalk(s, [ai.goal.x, ai.goal.y], h, 0.9); }
          check(); });
        if (el - lastCast >= 130 || el < lastCast) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), l = Math.round(d.left * SPEED), f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), tm = d.chips.map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), 15]).concat(d.bodies.map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), 16]));
          for (const p of ps) { if (p.bot || P[p.id].out) continue; const s = P[p.id], cdl = Math.ceil((RAT.TAG_CD - (now - s.tagAt)) / 1000), body = d.bodies.some((q) => !q.found && Math.hypot(q.x - s.x, q.y - s.y) < 1.7);
            cast(p, { p: rows, k: `${d.bank}/${target}`, l, f, t: tm, msg: body ? 'A BODY! PRESS REPORT' : isRat(p) ? (now - (s.warnAt || -9999) < 1500 ? 'SOMEBODY CAN SEE YOU' : cdl > 0 ? `YOU ARE A RAT. TAG IN ${cdl}` : 'YOU ARE A RAT. TAG WHEN ALONE') : o.lobby ? 'WALK OVER CHIPS' : '' }); } }
        return !!result || !!call || (o.lobby && o.done());
      });
      if (o.lobby) break;
      if (call && !result) await meeting(call); else if (!result && clock - (now - base) < 400) result = 'house'; // the clock ran out: the house is still standing
    }
    d.left = 0; onInput(null); d.end = { win: result, rats: rats.map((p) => p.id) };
    if (real) { emit('end'); sfx('fanfare'); say(result === 'rats' ? `The Rats win. It was ${rats.map((p) => p.name).join(' and ')}.` : `The house wins. The ${rats.length > 1 ? 'Rats were' : 'Rat was'} ${rats.map((p) => p.name).join(' and ')}.`); await sleep(4200, true); }
    const scores = {}; for (const p of ps) scores[p.id] = isRat(p) ? (result === 'rats' ? 1000 : 0) + P[p.id].tags * 10 : (result === 'house' ? 1000 : 0) + P[p.id].got * 2 + (P[p.id].out ? 0 : 5);
    return { scores, labels: labelsOf(ps, (p) => (isRat(p) ? `a Rat. Tagged ${P[p.id].tags}` : `${plural(P[p.id].got, 'chip')}${P[p.id].out === 'tag' ? ', tagged' : P[p.id].out === 'vote' ? ', thrown out' : ''}`)) };
  },
};
export const FPGAMES3 = [dolly, monster, fingers, quiet, rat];
