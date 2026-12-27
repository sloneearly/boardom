// BOARDOM first-person minigames built on the Blob Ops engine (ops.js). How they look on the TV is in tv_fp.js,
// and the phone side is phone_fp.js.
//   CAPTURE THE SOUP    two teams, each guarding a Golden Soup
//   PROPS DEPARTMENT    one seeker, everyone else is a prop
//   CATCH THE INTERN    one runner who sees the whole maze, hunters who only get a distance meter
// As in Blob Ops, each phone moves its own body and reports where it is. The TV is the referee and runs the bots.
import { tick, sleep, sfx, say, setView, waitView, onInput, cast, SPEED, pick, shuffle, did } from './game.js?v=12271139';
import * as OPS from './ops.js?v=12271139';
import { sliced } from './biggames.js?v=12271139';

const labelsOf = (ps, fn) => Object.fromEntries(ps.map((p) => [p.id, fn(p)]));
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const tell = (p, d) => { if (!p.bot) cast(p, d); };
let lastSaid = 0;
const quip = (line) => { const n = Date.now(); if (n - lastSaid < 3500) return; lastSaid = n; say(line); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const one3 = (a) => a[Math.floor(Math.random() * a.length)];

// One body per player. spawnOf gives [x, y, facing].
function fpPlayers(d, ps, spawnOf) {
  const P = d.pl = {};
  ps.forEach((p, i) => { const s = spawnOf(p, i); P[p.id] = { x: s[0], y: s[1], a: s[2] || 0, hp: 100, dead: 0, inv: 0, sp: 0, shots: 0, k: 0, shotAt: -9999, hurtAt: -9999, lastHit: -9999, look: 0, lock: false, hold: false, carry: 0, glow: 0, ai: p.bot ? { goal: null, see: 0, cool: 0, t: 0 } : null }; });
  return P;
}
// Phones report where they are. A body that is splatted, locked in place or held still stays where the TV has it.
function fpInput(ps, P, o, extra) {
  onInput((p, m) => {
    const s = P[p.id]; if (m.type !== 'ops' || !s) return;
    if (m.rdy && o.ready) o.ready(p);
    if (!s.dead && !s.hold && m.sp === s.sp && Number.isFinite(m.x) && Number.isFinite(m.y) && !OPS.solid(m.x, m.y)) { if (!s.lock) { s.x = m.x; s.y = m.y; } s.a = Number(m.a) || 0; }
    extra(p, m, s);
  });
}
// A bot takes one step along the shortest walk to a cell. True once it is standing in it.
function botWalk(s, goal, dt, speed = 1, face = true) {
  const gx = Math.floor(goal[0]), gy = Math.floor(goal[1]), [cx, cy] = OPS.nextStep(s.x, s.y, gx, gy), ang = Math.atan2(cy + 0.5 - s.y, cx + 0.5 - s.x), sp = OPS.MOVE * 0.72 * speed * dt;
  if (face) s.a += OPS.wrap(ang - s.a) * Math.min(1, dt * 6);
  const nx = s.x + Math.cos(ang) * sp, ny = s.y + Math.sin(ang) * sp;
  if (!OPS.blocked(nx, s.y)) s.x = nx; if (!OPS.blocked(s.x, ny)) s.y = ny;
  return Math.floor(s.x) === gx && Math.floor(s.y) === gy && Math.hypot(gx + 0.5 - s.x, gy + 0.5 - s.y) < 0.3;
}
// What every phone is told about every body: place, facing, health, a few flags, how often it was moved by the TV, its disguise.
const fpRow = (s, now) => [Math.round(s.x * 100), Math.round(s.y * 100), Math.round(s.a * 100), Math.round(s.hp), (s.dead > 0 ? 1 : 0) | (s.inv > 0 ? 2 : 0) | (now - s.shotAt < 200 ? 4 : 0) | (s.carry ? 8 : 0) | (s.lock ? 16 : 0) | (s.glow > 0 ? 32 : 0), s.sp, s.look || 0];
const fpView = (ps, p, P, extra) => { const s = P[p.id]; return { screen: 'fp', me: ps.indexOf(p), names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [s.x, s.y, s.a], sp: s.sp, ...extra }; };
// The open cell that is farthest from a set of bodies.
const farCell = (from) => { let best = OPS.openCells[0], bd = -1; for (const c of OPS.openCells) { const dd = Math.min(99, ...from.map((s) => Math.hypot(s.x - c[0] - 0.5, s.y - c[1] - 0.5))); if (dd > bd) { bd = dd; best = c; } } return best; };

// ---------------------------------------------------------------- CAPTURE THE SOUP
export const SOUPMAP = { HOME: [[1.5, 5.5], [19.5, 5.5]] };
const ctf = {
  id: 'ctf', name: 'CAPTURE THE SOUP', tag: 'TEAMS', color: '#f0b429', min: 2, format: 'teams', big: true,
  desc: ['Red against blue. Grab their Golden Soup and carry it home.', 'Carrying it you are slow and cannot shoot. Three hits and you drop it.'],
  async run(d, ps, o) {
    OPS.useMap('soup');
    const dur = o.lobby ? o.dur : o.practice ? 25000 : 75000, HOME = SOUPMAP.HOME, real = !o.lobby && !o.practice;
    const teams = o.teams || [ps.filter((_, i) => i % 2 === 0).map((p) => p.id), ps.filter((_, i) => i % 2).map((p) => p.id)];
    const side = (p) => (teams[0].includes(p.id) ? 0 : 1), spots = (k) => OPS.SPAWNS.filter((_, i) => i % 2 === k);
    const P = fpPlayers(d, ps, (p) => spots(side(p))[ps.filter((q) => side(q) === side(p)).indexOf(p) % 4]);
    const soup = d.soup = [0, 1].map((k) => ({ x: HOME[k][0], y: HOME[k][1], by: null, home: true, t: 0 }));
    Object.assign(d, { map: 'soup', teams, score: [0, 0], feed: [], duration: dur, left: dur, lobby: !!o.lobby, doors: false, sudden: false });
    ps.forEach((p) => { const s = P[p.id]; s.inv = OPS.SHIELD; if (s.ai) s.ai.role = ps.filter((q) => side(q) === side(p)).indexOf(p) % 2 ? 'def' : 'att'; });
    let now = 0, lastCast = -999, lastShotSfx = -999, over = false, leftMs = dur;
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const foes = (p) => ps.filter((q) => side(q) !== side(p) && !P[q.id].dead);
    const respawn = (p) => { // back at your own end, as far from the other team as it gets
      const s = P[p.id]; let best = spots(side(p))[0], bd = -1;
      for (const sp of spots(side(p))) { const dd = Math.min(99, ...foes(p).map((q) => Math.hypot(P[q.id].x - sp[0], P[q.id].y - sp[1]))); if (dd > bd) { bd = dd; best = sp; } }
      Object.assign(s, { dead: 0, x: best[0], y: best[1], a: best[2], hp: 100, inv: OPS.SHIELD, sp: s.sp + 1 }); if (s.ai) s.ai.goal = null;
    };
    const sendHome = (k) => { const S = soup[k]; if (S.by && P[S.by]) P[S.by].carry = 0; Object.assign(S, { x: HOME[k][0], y: HOME[k][1], by: null, home: true, t: 0 }); };
    const shot = (p) => { P[p.id].shotAt = now; if (now - lastShotSfx > 90) { lastShotSfx = now; sfx('shoot'); } };
    const damage = (att, vic) => {
      const a = P[att.id], v = P[vic.id];
      if (!a || !v || side(att) === side(vic) || a.dead || v.dead || v.inv > 0 || a.carry || now - a.lastHit < OPS.COOLDOWN * 0.6) return;
      if (dist(a, v) > OPS.RANGE + 2) return;
      a.lastHit = now; v.hp -= OPS.DMG; v.hurtAt = now;
      if (v.hp > 0) return sfx('hit');
      // the team in front waits longer to come back
      v.hp = 0; v.dead = OPS.RESPAWN + Math.max(0, d.score[side(vic)] - d.score[1 - side(vic)]) * 1200; a.k++;
      for (const k of [0, 1]) if (soup[k].by === vic.id) { v.carry = 0; soup[k].by = null; soup[k].t = 9; note(`${vic.name} dropped the soup`); }
      note(`${att.name} > ${vic.name}`); sfx('frag');
    };
    fpInput(ps, P, o, (p, m, s) => { if (m.sh > s.shots) { s.shots = m.sh; if (!s.carry) shot(p); } if (m.hit != null && ps[m.hit]) damage(p, ps[m.hit]); });
    ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'soup', mode: 'gun', team: ps.map(side), btn: 'FIRE', btn2: 'SCOPE', score: 'SOUPS', k0: '0 - 0', duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart');
    const bot = (p, s, dt) => {
      const ai = s.ai, sd = side(p), theirs = soup[1 - sd], mine = soup[sd];
      let tgt = null, td = 99;
      for (const q of foes(p)) { const t = P[q.id], dd = dist(t, s); if (dd < td && dd < 9 && t.inv <= 0 && OPS.los(s.x, s.y, t.x, t.y)) { td = dd; tgt = q; } }
      if (tgt && !s.carry) {
        const t = P[tgt.id], want = Math.atan2(t.y - s.y, t.x - s.x);
        s.a += OPS.wrap(want - s.a) * Math.min(1, dt * 5); ai.see += dt; ai.cool -= dt;
        if (ai.see > 0.55 && ai.cool <= 0 && Math.abs(OPS.wrap(want - s.a)) < 0.25) { ai.cool = 0.5 + Math.random() * 0.3; shot(p); if (Math.random() < 0.42 - td * 0.035) damage(p, tgt); }
      } else ai.see = 0;
      // home with the soup, after a thief, to a soup lying on the floor, or off to steal theirs. Defenders walk a beat near home.
      let goal = null;
      if (s.carry) goal = HOME[sd];
      else if (mine.by || (!mine.home && dist(s, mine) < 9)) goal = [mine.x, mine.y];
      else if (ai.role === 'att') goal = [theirs.x, theirs.y];
      else { if (!ai.goal || ai.t <= 0) { ai.goal = pick(OPS.openCells.filter((c) => Math.hypot(c[0] + 0.5 - HOME[sd][0], c[1] + 0.5 - HOME[sd][1]) < 6)); ai.t = 4; } ai.t -= dt; goal = [ai.goal[0] + 0.5, ai.goal[1] + 0.5]; }
      if (s.carry || !tgt || td > 3) { if (botWalk(s, goal, dt, s.carry ? 0.8 : 1, s.carry || !tgt) && ai.role === 'def') ai.t = 0; }
    };
    const step = (dt, el) => {
      now = el; d.now = el;
      if (real && !d.doors && !d.sudden && el > dur * 0.5) { d.doors = true; OPS.setDoors(true); sfx('slam'); quip('The shutter in the middle is open.'); }
      for (const p of ps) {
        const s = P[p.id];
        if (s.inv > 0) s.inv -= dt * 1000;
        if (s.dead > 0) { s.dead -= dt * 1000; if (s.dead <= 0) respawn(p); continue; }
        if (s.ai) bot(p, s, dt);
      }
      for (const k of [0, 1]) { // soup k belongs to team k. The other team carries it to their own home
        const S = soup[k];
        if (S.by) {
          const c = P[S.by], who = ps.find((p) => p.id === S.by); S.x = c.x; S.y = c.y;
          if (Math.hypot(c.x - HOME[1 - k][0], c.y - HOME[1 - k][1]) < 1.25) {
            d.score[1 - k]++; sendHome(k); did(who, 'BROUGHT IT HOME'); sfx('fanfare'); note(`${who.name} scored for ${k ? 'RED' : 'BLUE'}`); tell(who, { fl: '#ffe08a', bz: [60, 40, 120] });
            if (real) quip(`${who.name} brings it home. ${k ? 'Red' : 'Blue'} scores.`);
            if (d.sudden) over = true;
          }
          continue;
        }
        if (!S.home) { S.t -= dt; if (S.t <= 0) { sendHome(k); sfx('pop'); note(`The ${k ? 'blue' : 'red'} soup went home`); continue; } }
        for (const p of ps) {
          const s = P[p.id]; if (s.dead || s.carry || Math.hypot(s.x - S.x, s.y - S.y) > 0.75) continue;
          if (side(p) !== k) { S.by = p.id; S.home = false; s.carry = 1; s.inv = Math.max(s.inv, 1200); sfx('soup'); note(`${p.name} has the ${k ? 'blue' : 'red'} soup`); tell(p, { bz: [40, 40, 80] }); if (real) quip(`${p.name} has the ${k ? 'blue' : 'red'} soup!`); break; }
          if (!S.home) { sendHome(k); sfx('pop'); note(`${p.name} saved the soup`); break; }
        }
      }
      if (el - lastCast >= 130) {
        lastCast = el;
        const rows = ps.map((p) => fpRow(P[p.id], now)), t = soup.map((S, k) => (S.by ? null : [Math.round(S.x * 100), Math.round(S.y * 100), 10 + k])).filter(Boolean);
        const f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), k = `${d.score[0]} - ${d.score[1]}`;
        for (const p of ps) {
          if (p.bot) continue;
          const sd = side(p), s = P[p.id], theirs = soup[1 - sd], mine = soup[sd];
          const cmp = s.carry ? [HOME[sd][0], HOME[sd][1], 'HOME'] : mine.by ? [mine.x, mine.y, 'THIEF'] : theirs.by ? null : [theirs.x, theirs.y, 'SOUP'];
          cast(p, { p: rows, k, l: Math.round(leftMs * SPEED), f, t, cmp, dr: d.doors ? 1 : 0, msg: s.carry ? 'RUN IT HOME' : d.sudden ? 'NEXT SOUP WINS' : '' });
        }
      }
      return over;
    };
    const run = (dt, el) => { let end = false; sliced(dt, (h) => { if (step(h, el)) end = true; }); return end; }; // small slices, so a fast test clock does not walk bots through walls
    await tick(dur, (dt, el) => { leftMs = dur - el; d.left = leftMs; return run(dt, el) || (o.lobby && o.done()); });
    if (real && d.score[0] === d.score[1]) { // level at the whistle: twenty more seconds, and the next soup home wins it
      d.sudden = true; d.duration = 20000; sfx('whistle'); say('All square, so the next soup home wins.');
      if (!d.doors) { d.doors = true; OPS.setDoors(true); }
      const t1 = now;
      await tick(20000, (dt, el) => { leftMs = 20000 - el; d.left = leftMs; return run(dt, t1 + el); });
    }
    d.left = 0; onInput(null); OPS.setDoors(false);
    const [r, b] = d.score, splats = [0, 1].map((k) => ps.filter((p) => side(p) === k).reduce((n, p) => n + P[p.id].k, 0));
    const win = r !== b ? (r > b ? 0 : 1) : splats[0] !== splats[1] ? (splats[0] > splats[1] ? 0 : 1) : -1; // still level: the team with more splats takes it
    return { deltas: Object.fromEntries(ps.map((p) => [p.id, win < 0 ? 5 : side(p) === win ? 10 : 2])), labels: labelsOf(ps, (p) => `${side(p) ? 'blue' : 'red'} ${d.score[side(p)]} : ${d.score[1 - side(p)]}, ${plural(P[p.id].k, 'splat')}`) };
  },
};

// ---------------------------------------------------------------- PROPS DEPARTMENT
const KINDS = [1, 2, 3, 4, 5, 6, 7], KIND_NAME = { 1: 'lamp', 2: 'soup can', 3: 'crate', 4: 'cone', 5: 'plant', 6: 'barrel', 7: 'cardboard host' };
const props = {
  id: 'props', name: 'PROPS DEPARTMENT', tag: '1 VS ALL', color: '#c9965a', min: 2, format: 'solo', big: true,
  desc: ['One seeker. Everyone else is a prop in the warehouse. Up to three rounds, a new seeker each time.', 'Seeker: shoot the props that are people. A wrong shot jams the blaster and costs time. Props: LOCK to stand still.'],
  // Playtest 3: more rounds (a new seeker each round, up to three) and more to hide among.
  async run(d, ps, o) {
    const real = !o.lobby && !o.practice, first = ps.find((p) => p.id === o.solo) || ps[0];
    const order = [first, ...shuffle(ps.filter((p) => p !== first))].slice(0, real ? Math.min(3, ps.length) : 1);
    const total = zero(ps), seekLab = {}, hid = zero(ps), caught = zero(ps);
    d.rounds = order.length;
    for (let ri = 0; ri < order.length; ri++) {
      d.round = ri + 1;
      if (ri > 0) { onInput(null); d.phase = 'swap'; d.msg = 'ROUND ' + (ri + 1); for (const p of ps) if (!p.bot) setView(p, waitView(p === order[ri] ? 'You are the seeker this round.' : 'Round ' + (ri + 1) + '. Get ready to hide.')); say(`Round ${ri + 1}. ${order[ri].name} is the seeker.`); sfx('round'); await sleep(2600, true); d.msg = ''; }
      const r = await propsRound(d, ps, o, order[ri], order.length > 1);
      for (const p of ps) { total[p.id] += r.scores[p.id]; if (p === order[ri]) seekLab[p.id] = r.got + ' of ' + r.of; else if (r.found[p.id] == null) hid[p.id]++; else caught[p.id]++; }
    }
    return { scores: total, labels: labelsOf(ps, (p) => (order.length === 1 ? (p === order[0] ? `found ${seekLab[p.id]}` : hid[p.id] ? 'never found' : 'found') : `${seekLab[p.id] ? 'found ' + seekLab[p.id] + ', ' : ''}hid ${plural(hid[p.id], 'round')}`)) };
  },
};
// One round of PROPS DEPARTMENT with boss as the seeker.
async function propsRound(d, ps, o, boss, many) {
  {
    OPS.useMap('props');
    const real = !o.lobby && !o.practice, HIDE = o.lobby ? 0 : o.practice ? 5000 : 12000, HUNT = o.lobby ? o.dur : o.practice ? 22000 : many ? 50000 : 60000;
    const R = d.role = {};
    ps.forEach((p) => { R[p.id] = p === boss ? 'seek' : 'hide'; });
    // junk on the warehouse floor, a different heap every time
    const things = d.things = shuffle(OPS.openCells.filter(([x, y]) => Math.hypot(x - 8, y - 4) > 1.6)).slice(0, 34).map(([x, y]) => ({ x: x + 0.3 + Math.random() * 0.4, y: y + 0.3 + Math.random() * 0.4, k: pick(KINDS), gone: false }));
    const P = fpPlayers(d, ps, (p) => (p === boss ? OPS.SPAWNS[0] : OPS.SPAWNS[1 + ps.filter((q) => q !== boss).indexOf(p) % 7]));
    for (const p of ps) if (p !== boss) P[p.id].look = pick(KINDS);
    Object.assign(d, { map: 'props', seeker: boss.id, found: {}, finds: zero(ps), phase: HIDE ? 'hide' : 'hunt', duration: HUNT, left: HUNT, lobby: !!o.lobby, feed: [], cut: 0, hideLeft: HIDE, total: ps.length - 1 });
    let now = 0, lastCast = -999, hEl = 0, nextTaunt = 12000;
    const hiders = () => ps.filter((p) => R[p.id] === 'hide'), seekers = () => ps.filter((p) => R[p.id] === 'seek');
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const view = (p) => (R[p.id] === 'seek'
      ? fpView(ps, p, P, { map: 'props', things: things.map((t) => [t.x, t.y, t.k]), mode: 'gun', aim: 'props', btn: 'FIRE', btn2: 'SCOPE', score: 'FOUND', k0: d.finds[p.id], cd: p === boss ? OPS.COOLDOWN : 650, black: d.phase === 'hide', msg: d.phase === 'hide' ? 'NO PEEKING' : '', duration: (HIDE + HUNT) * SPEED, ready: !!o.lobby })
      : fpView(ps, p, P, { map: 'props', things: things.map((t) => [t.x, t.y, t.k]), mode: 'prop', btn: 'LOCK', btn2: 'SWAP', score: 'HIDDEN', k0: 0, look: P[p.id].look, duration: (HIDE + HUNT) * SPEED, ready: !!o.lobby }));
    const shot = (p) => { P[p.id].shotAt = now; sfx('shoot'); };
    const find = (by, vic) => {
      const v = P[vic.id]; if (R[vic.id] !== 'hide' || v.inv > 0) return;
      d.finds[by.id]++; sfx('frag'); note(`${by.name} found ${vic.name}`); tell(by, { fl: '#ffe08a' });
      if (o.lobby) { const c = pick(OPS.openCells); Object.assign(v, { x: c[0] + 0.5, y: c[1] + 0.5, sp: v.sp + 1, inv: 1500, lock: false, look: pick(KINDS) }); if (v.ai) v.ai.goal = null; return; }
      // found: now you hunt too, with a slower blaster
      d.found[vic.id] = Math.round(hEl); quip(`${vic.name} was the ${KIND_NAME[v.look]}.`);
      R[vic.id] = 'seek'; Object.assign(v, { look: 0, lock: false, shots: 0, glow: 0, foundAt: now }); if (v.ai) Object.assign(v.ai, { goal: null, cool: 1.5 });
      if (!vic.bot) setView(vic, view(vic));
    };
    const wrong = (p, i) => { things[i].gone = true; sfx('bad'); note('Just a ' + KIND_NAME[things[i].k]); tell(p, { jam: 1300, bz: 60 }); if (P[p.id].ai) P[p.id].ai.cool += 1.3; if (!o.lobby) d.cut += 3000; };
    fpInput(ps, P, o, (p, m, s) => {
      if (R[p.id] === 'seek') {
        if (d.phase !== 'hunt' || !(m.sh > s.shots)) return;
        s.shots = m.sh; shot(p);
        if (m.hit != null && ps[m.hit]) find(p, ps[m.hit]); else if (m.th != null && things[m.th] && !things[m.th].gone) wrong(p, m.th);
      } else {
        if (m.b1) s.lock = !s.lock;
        if (m.b2 > (s.b2 || 0)) { s.b2 = m.b2; if (now - (s.swapAt || -9999) > 700) { s.swapAt = now; s.look = KINDS[(KINDS.indexOf(s.look) + 1) % KINDS.length]; } }
      }
    });
    ps.forEach((p) => setView(p, view(p)));
    const bots = (dt) => {
      for (const p of ps) {
        const s = P[p.id], ai = s.ai; if (!ai) continue;
        if (R[p.id] === 'hide') { // walk to a spot beside some junk, lock, and now and then move while nobody is near
          if (s.lock) { ai.t -= dt; if (ai.t <= 0 && seekers().every((q) => dist(P[q.id], s) > 5)) { s.lock = false; ai.goal = null; } continue; }
          if (!ai.goal) { const th = pick(things.filter((t) => !t.gone)) || { x: 8, y: 4 }; ai.goal = [th.x, th.y]; }
          if (botWalk(s, ai.goal, dt)) { s.lock = true; ai.t = 9 + Math.random() * 12; }
        } else if (d.phase === 'hunt') { // wander, and every so often shoot something in view: a prop that just moved or made a noise looks guilty
          ai.cool -= dt;
          if (!ai.goal) ai.goal = pick(OPS.openCells);
          if (botWalk(s, ai.goal, dt)) ai.goal = null;
          if (ai.cool > 0) continue;
          ai.cool = 1.5 + Math.random() * 1.2;
          const inView = (t) => dist(t, s) < 7 && OPS.los(s.x, s.y, t.x, t.y), opts = [];
          for (const q of hiders()) { const t = P[q.id]; if (t.inv <= 0 && inView(t)) opts.push({ q, w: 0.8 + (t.glow > 0 ? 6 : 0) + (t.lock ? 0 : 3) }); }
          things.forEach((t, i) => { if (!t.gone && inView(t)) opts.push({ i, w: 1 }); });
          if (!opts.length) continue;
          let r = Math.random() * opts.reduce((n, x) => n + x.w, 0), ch = opts[0]; for (const x of opts) { r -= x.w; if (r <= 0) { ch = x; break; } }
          const t = ch.q ? P[ch.q.id] : things[ch.i]; s.a = Math.atan2(t.y - s.y, t.x - s.x); shot(p);
          if (ch.q) find(p, ch.q); else wrong(p, ch.i);
        }
      }
    };
    const send = (el, leftAll) => {
      if (el - lastCast < 130) return; lastCast = el;
      const rows = ps.map((p) => fpRow(P[p.id], now)), g = things.map((t, i) => (t.gone ? i : -1)).filter((i) => i >= 0), f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text);
      for (const p of ps) {
        if (p.bot) continue; const s = P[p.id], seek = R[p.id] === 'seek', hide = d.phase === 'hide';
        cast(p, { p: rows, k: seek ? d.finds[p.id] : Math.round(hEl / 1000) + ' s', l: Math.round(leftAll * SPEED), f, g, bl: seek && hide ? 1 : 0, fz: seek && hide ? 1 : 0,
          msg: hide ? (seek ? 'NO PEEKING' : 'HIDE! ' + Math.ceil(d.hideLeft / 1000)) : seek ? (s.foundAt != null && now - s.foundAt < 2500 ? 'FOUND! NOW YOU SEEK' : '') : s.glow > 0 ? 'YOU MADE A NOISE' : '' });
      }
    };
    if (HIDE) {
      P[boss.id].hold = true; say(`Eyes shut, ${boss.name}. Everybody else, be a lamp.`);
      await tick(HIDE, (dt, el) => { now = el; d.hideLeft = HIDE - el; for (const p of ps) { const s = P[p.id]; if (s.inv > 0) s.inv -= dt * 1000; } sliced(dt, bots); send(el, HIDE - el + HUNT); });
      P[boss.id].hold = false; d.phase = 'hunt'; d.hideLeft = 0; sfx('opsstart'); say('');
    }
    await tick(HUNT, (dt, el) => {
      hEl = el + d.cut; now = HIDE + el; d.left = Math.max(0, HUNT - hEl); d.now = now;
      for (const p of ps) { const s = P[p.id]; if (s.inv > 0) s.inv -= dt * 1000; if (s.glow > 0) s.glow -= dt; }
      // every prop that is a person has to make a noise now and then, more often as the clock runs down
      if (!o.lobby && hEl >= nextTaunt) { nextTaunt = hEl + (d.left > 35000 ? 13000 : d.left > 18000 ? 9000 : 6000); for (const p of hiders()) { P[p.id].glow = 1.3; tell(p, { bz: 80 }); } if (hiders().length) sfx('heckle'); d.tauntAt = now; }
      sliced(dt, bots); send(HIDE + el, d.left);
      return d.left <= 0 || (!o.lobby && !hiders().length) || (o.lobby && o.done());
    });
    onInput(null);
    const left = d.left; d.left = 0;
    const got = Object.keys(d.found).length, all = d.total > 0 && got >= d.total, scores = {};
    for (const p of ps) scores[p.id] = p === boss ? (d.total ? Math.round(60 * got / d.total) : 0) + (all ? 30 + Math.round(left / 1000) : 0) : d.found[p.id] == null ? 90 : Math.round(d.found[p.id] / 1000) + d.finds[p.id] * 8;
    return { scores, got, of: d.total, found: { ...d.found } };
  }
}

// ---------------------------------------------------------------- CATCH THE INTERN
// Playtest 3: everyone just watched the TV, which showed the Intern now and then. Now the TV never shows where the
// Intern is. The clues are on the hunters' phones: footprints in the grass, cue-card scraps the Intern drops (step
// on one and your phone points the way for a few seconds), and a ping now and then that points everyone the way.
const intern = {
  id: 'intern', name: 'CATCH THE INTERN', tag: '1 VS ALL', color: '#5aa84f', min: 2, format: 'solo', big: true,
  desc: ['The Intern ran into the hedge maze with three cue cards, and can see the whole maze. The TV cannot.', 'Hunters: follow the footprints on your phone. Step on a dropped scrap and your phone points the way. Touch the Intern to take a card.'],
  async run(d, ps, o) {
    OPS.useMap('maze');
    const dur = o.lobby ? o.dur : o.practice ? 22000 : 60000, it = ps.find((p) => p.id === o.solo) || ps[0], hunters = ps.filter((p) => p !== it), CARDS = 3;
    const speed = Math.min(1.24, 0.98 + 0.035 * hunters.length); // the more hunters, the faster the Intern
    const P = fpPlayers(d, ps, (p) => (p === it ? OPS.SPAWNS[4] : OPS.SPAWNS[[0, 1, 2, 3, 7, 6, 5][hunters.indexOf(p) % 7]]));
    Object.assign(d, { map: 'maze', it: it.id, cards: CARDS, tags: zero(ps), reveal: 0, decoys: 2, fake: null, freeze: 2, feed: [], duration: dur, left: dur, lobby: !!o.lobby, nextReveal: 9000, prints: [], scraps: [], tagAt: -9999 });
    const I = P[it.id]; I.inv = 2500;
    let now = 0, lastCast = -999, over = false, lastPrint = { x: I.x, y: I.y, at: 0 }, nextScrap = 7000, scrapId = 0;
    const point = {}; // hunter id -> until when their phone points at the Intern (after stepping on a scrap)
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const decoy = () => { if (d.decoys <= 0 || d.fake) return; const far = OPS.openCells.filter((c) => Math.hypot(c[0] + 0.5 - I.x, c[1] + 0.5 - I.y) > 6); if (!far.length) return; const c = pick(far); d.decoys--; d.fake = { x: c[0] + 0.5, y: c[1] + 0.5, t: 5 }; tell(it, { sn: 'ok' }); };
    const tag = (h) => {
      d.tags[h.id]++; if (!o.lobby) d.cards--; d.tagAt = now; sfx('frag'); note(`${h.name} took a card`); tell(h, { fl: '#ffe08a', bz: [60, 40, 120] }); tell(it, { fl: '#d9463b', bz: 200 });
      if (!o.lobby) quip(d.cards > 0 ? `${h.name} takes a cue card. ${plural(d.cards, 'card')} left.` : `${h.name} takes the last card!`);
      if (!o.lobby && d.cards <= 0) { over = true; return; }
      const c = farCell(hunters.map((q) => P[q.id])); Object.assign(I, { x: c[0] + 0.5, y: c[1] + 0.5, sp: I.sp + 1, inv: 2500 }); if (I.ai) I.ai.goal = null;
      d.freeze = 1.6; d.fake = null; d.prints = []; d.scraps = []; lastPrint = { x: I.x, y: I.y, at: now };
    };
    fpInput(ps, P, o, (p, m, s) => { if (p === it && m.b2 > (s.b2 || 0)) { s.b2 = m.b2; decoy(); } });
    ps.forEach((p) => setView(p, p === it
      ? { screen: 'fpmap', map: 'maze', me: ps.indexOf(p), names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [I.x, I.y], sp: I.sp, speed, btn: 'DECOY', uses: d.decoys, score: 'CARDS', k0: CARDS, msg: 'RUN!', duration: dur * SPEED, ready: !!o.lobby }
      : fpView(ps, p, P, { map: 'maze', mode: 'hunt', score: 'TAGS', k0: 0, prints: true, duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart');
    await tick(dur, (dt, el) => {
      now = el; d.left = dur - el; d.now = el;
      if (I.inv > 0) I.inv -= dt * 1000;
      if (d.freeze > 0) d.freeze -= dt;
      for (const h of hunters) P[h.id].hold = d.freeze > 0;
      if (d.fake) { d.fake.t -= dt; if (d.fake.t <= 0) d.fake = null; }
      // the Intern leaves footprints, and drops a cue-card scrap now and then
      if (Math.hypot(I.x - lastPrint.x, I.y - lastPrint.y) > 0.45) { d.prints.push({ x: I.x, y: I.y, a: Math.atan2(I.y - lastPrint.y, I.x - lastPrint.x), at: el }); lastPrint = { x: I.x, y: I.y, at: el }; if (d.prints.length > 60) d.prints.shift(); }
      while (d.prints.length && el - d.prints[0].at > 9000) d.prints.shift();
      if (el >= nextScrap && d.scraps.length < 3 && I.inv <= 0) { d.scraps.push({ x: I.x, y: I.y, id: scrapId++ }); nextScrap = el + 8000 + Math.random() * 4000; tell(it, { sn: 'tap' }); }
      for (const h of hunters) { const s = P[h.id]; const k = d.scraps.findIndex((q) => dist(q, s) < 0.6); if (k >= 0) { d.scraps.splice(k, 1); point[h.id] = el + 4500; sfx('pick'); tell(h, { fl: '#fff4d6', bz: [30, 30, 30], sn: 'ok' }); note(`${h.name} found a scrap`); } }
      // a ping: every hunter's phone points at the Intern for a moment. More often as time runs down
      if (d.reveal > 0) d.reveal -= dt;
      if (el >= d.nextReveal) { d.reveal = 2.5; d.nextReveal = el + (el < dur * 0.4 ? 13000 : el < dur * 0.75 ? 10000 : 7000); sfx('sparkle'); for (const h of hunters) tell(h, { bz: [40, 30, 40] }); }
      // bots: the Intern runs for whichever nearby spot is farthest from the hunters. Hunters half know where to go
      if (I.ai) {
        const ai = I.ai; ai.t -= dt;
        if (ai.t <= 0 || !ai.goal) { ai.t = 0.5; let bs = -1e9; for (const c of shuffle(OPS.openCells).slice(0, 16)) { const cx = c[0] + 0.5, cy = c[1] + 0.5, sc = Math.min(99, ...hunters.map((q) => Math.hypot(P[q.id].x - cx, P[q.id].y - cy))) - 0.25 * Math.hypot(cx - I.x, cy - I.y); if (sc > bs) { bs = sc; ai.goal = c; } } }
        if (ai.goal) sliced(dt, (h) => botWalk(I, [ai.goal[0] + 0.5, ai.goal[1] + 0.5], h, speed * 1.2));
        if (d.decoys > 0 && !d.fake && Math.random() < dt * 0.05) decoy();
      }
      const lure = d.fake || I;
      for (const h of hunters) {
        const s = P[h.id], ai = s.ai; if (!ai || d.freeze > 0) continue;
        ai.t -= dt;
        if (ai.t <= 0 || !ai.goal) { ai.t = 0.9 + Math.random() * 0.9; ai.goal = dist(s, lure) < 4 || Math.random() < 0.5 ? [lure.x, lure.y] : (() => { const c = pick(OPS.openCells.filter((q) => Math.hypot(q[0] + 0.5 - lure.x, q[1] + 0.5 - lure.y) < 6)) || pick(OPS.openCells); return [c[0] + 0.5, c[1] + 0.5]; })(); }
        let there = false; sliced(dt, (h) => { if (!there && botWalk(s, ai.goal, h, 1.12)) there = true; }); if (there) ai.goal = null;
      }
      if (d.freeze <= 0 && I.inv <= 0) for (const h of hunters) if (dist(P[h.id], I) < 0.7 && !over) { tag(h); break; }
      if (el - lastCast >= 130) {
        lastCast = el;
        const rows = ps.map((p) => fpRow(P[p.id], now)), f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), l = Math.round((dur - el) * SPEED);
        const scrapRows = d.scraps.map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), 12]);
        for (const p of ps) {
          if (p.bot) continue;
          if (p === it) { cast(p, { p: rows, k: d.cards, l, u: d.decoys, fk: d.fake ? [d.fake.x, d.fake.y] : null, msg: I.inv > 0 ? 'RUN!' : d.reveal > 0 ? 'PING! THEY KNOW WHERE YOU ARE' : '' }); continue; }
          const s = P[p.id], pointing = d.reveal > 0 || (point[p.id] || 0) > el;
          const near = d.prints.filter((q) => dist(q, s) < 9).map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), Math.round(q.a * 100), Math.round((el - q.at) / 100)]);
          cast(p, { p: rows, k: d.tags[p.id], l, f, mt: Math.round(dist(s, lure) * 2), t: scrapRows, fp: near, cmp: pointing ? [lure.x, lure.y, 'INTERN'] : null, fz: d.freeze > 0 ? 1 : 0, msg: d.freeze > 0 ? 'WAIT...' : d.reveal > 1.5 ? 'PING!' : (point[p.id] || 0) > el && (point[p.id] - el) > 3000 ? 'A SCRAP! FOLLOW THE ARROW' : '' });
        }
      }
      return over || (o.lobby && o.done());
    });
    d.left = 0; onInput(null);
    const scores = {}; for (const p of ps) scores[p.id] = p === it ? d.cards * 40 : d.tags[p.id] * 45;
    return { scores, labels: labelsOf(ps, (p) => (p === it ? `kept ${d.cards} of ${CARDS} cards` : plural(d.tags[p.id], 'tag'))) };
  },
};

// ---------------------------------------------------------------- GHOST IN THE MACHINE ROOM
// The twist on the hidden-ghost game: nobody hunts the ghost. The crew has machines to restart and the ghost has taxes to collect.
// A camera flash does not hurt it. It catches it on film: stunned, and on the TV for everyone to see.
const ghost = {
  id: 'ghost', name: 'GHOST IN THE MACHINE ROOM', tag: '1 VS ALL', color: '#7a5bd1', min: 2, format: 'solo', big: true,
  desc: ['The Tax Ghost is invisible and sees the whole room. Everyone else has machines to restart, in the dark.', 'Stand by a machine to start it. FLASH catches the ghost on film and stuns it. The meter and your heartbeat say how close it is.'],
  async run(d, ps, o) {
    OPS.useMap('props');
    const dur = o.lobby ? o.dur : o.practice ? 24000 : 75000, it = ps.find((p) => p.id === o.solo) || ps[0], crew = ps.filter((p) => p !== it), real = !o.lobby && !o.practice;
    // Playtest 3: one ghost against two was too hard on the two. A small crew gets fewer machines, quicker ones, a
    // slower ghost, a faster camera, and loses less when taxed. Seven still have a fair fight on their hands.
    const k = crew.length, small = k <= 2, N = k <= 2 ? 2 : k === 3 ? 3 : k <= 5 ? 4 : 5, WORK = 5 + 2.5 * k, speed = Math.min(1.3, 0.9 + 0.055 * k), FLASH_CD = small ? 3500 : 5000, TAX_LOSS = small ? 0.1 : 0.2;
    const P = fpPlayers(d, ps, (p) => (p === it ? OPS.SPAWNS[4] : OPS.SPAWNS[[0, 1, 2, 3, 7, 6, 5][crew.indexOf(p) % 7]]));
    const G = P[it.id];
    // machines: spread out as far from each other, and from where people start, as the room allows
    const machines = d.machines = [], taken = ps.map((p) => ({ x: P[p.id].x, y: P[p.id].y }));
    for (let i = 0; i < N; i++) { const c = farCell(taken); machines.push({ x: c[0] + 0.5, y: c[1] + 0.5, prog: 0, on: false, at: -9999 }); taken.push({ x: c[0] + 0.5, y: c[1] + 0.5 }); }
    Object.assign(d, { map: 'props', it: it.id, N, on: 0, taxes: 0, seen: 0, stun: 0, surge: 0, surges: 2, feed: [], duration: dur, left: dur, lobby: !!o.lobby, work: zero(ps), stuns: zero(ps), taxed: zero(ps), flashes: zero(ps) });
    const flashAt = zero(ps, -9999);
    let now = 0, lastCast = -999, over = false, hot = null;
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const surge = () => { if (d.surges <= 0 || d.surge > 0 || d.stun > 0) return; d.surges--; d.surge = 3; sfx('zap'); note('The lights are out'); tell(it, { sn: 'ok' }); if (real) quip('The ghost pulled a fuse.'); };
    const flash = (h) => { // a hit needs the ghost close, in view, and in front of the camera
      const s = P[h.id]; if (now - flashAt[h.id] < FLASH_CD || s.hold || d.surge > 0) return;
      flashAt[h.id] = now; d.flashes[h.id]++; sfx('draw'); tell(h, { fl: '#ffffff', bz: 30 });
      const dd = dist(s, G), ang = Math.abs(OPS.wrap(Math.atan2(G.y - s.y, G.x - s.x) - s.a));
      if (d.stun > 0 || dd > 3.4 || ang > 0.6 || !OPS.los(s.x, s.y, G.x, G.y)) return;
      d.stun = 2.4; d.seen = 2.4; d.stuns[h.id]++; sfx('frag'); note(`${h.name} caught the ghost on film`); tell(it, { fl: '#ffffff', bz: [80, 40, 160] });
      if (!o.lobby) quip(one3([`${h.name} gets the ghost on film.`, `Say cheese. ${h.name} stuns it.`, `There it is. ${h.name} has the photo.`]));
    };
    const tax = (h) => {
      const s = P[h.id], far = OPS.SPAWNS.slice().sort((a, b) => Math.hypot(b[0] - G.x, b[1] - G.y) - Math.hypot(a[0] - G.x, a[1] - G.y)), sp = pick(far.filter((q) => Math.hypot(q[0] - G.x, q[1] - G.y) > 5).slice(0, 4)) || far[0]; // back to a door that is not next to the ghost
      const near = machines.find((mc) => !mc.on && dist(s, mc) < 1.6); if (near) near.prog = Math.max(0, near.prog - TAX_LOSS); // taxed at a machine: it loses some of its charge
      d.taxes++; d.taxed[h.id]++; d.seen = Math.max(d.seen, 1.2); Object.assign(s, { x: sp[0], y: sp[1], a: sp[2] || 0, sp: s.sp + 1, inv: 2500 }); if (s.ai) s.ai.goal = null;
      sfx('ghost'); sfx('scream'); d.scareAt = now; d.scareWho = h.id; note(`The ghost got ${h.name}`); tell(h, { scare: 1 }); tell(it, { bz: 40 }); // a scare on their phone, and on the TV
      if (!o.lobby) quip(one3([`The ghost taxes ${h.name}. Back to the door.`, `${h.name} pays up.`, `Audited. ${h.name} starts again.`]));
    };
    fpInput(ps, P, o, (p, m, s) => { if (p === it) { if (m.b2 > (s.b2 || 0)) { s.b2 = m.b2; surge(); } } else if (m.b1) flash(p); });
    ps.forEach((p) => setView(p, p === it
      ? { screen: 'fpmap', map: 'props', me: ps.indexOf(p), names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: [G.x, G.y], sp: G.sp, speed, btn: 'LIGHTS', uses: d.surges, score: 'TAXED', k0: 0, msg: 'TOUCH THEM', msgTop: true, duration: dur * SPEED, ready: !!o.lobby }
      : fpView(ps, p, P, { map: 'props', mode: 'hunt', btn: 'FLASH', score: 'ON', k0: `0/${N}`, horror: true, duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart');
    await tick(dur, (dt, el) => {
      now = el; d.left = dur - el; d.now = el;
      for (const p of ps) if (P[p.id].inv > 0) P[p.id].inv -= dt * 1000;
      if (d.stun > 0) d.stun -= dt; if (d.seen > 0) d.seen -= dt; if (d.surge > 0) d.surge -= dt;
      G.hold = d.stun > 0; G.glow = d.seen;
      // standing by a machine starts it. Two people start it twice as fast
      for (const mc of machines) {
        if (mc.on) continue;
        for (const h of crew) { const s = P[h.id]; if (s.inv > 0 || dist(s, mc) > 1.15) continue; mc.prog += dt / WORK; mc.at = now; d.work[h.id] += dt; hot = mc; }
        if (mc.prog >= 1) {
          mc.on = true; mc.prog = 1; d.on++; sfx('fanfare'); note(`Machine ${d.on} of ${N} is running`);
          if (!o.lobby) quip(d.on < N ? `Machine ${d.on} is running. ${plural(N - d.on, 'more')} to go.` : 'All the machines are running!');
          if (d.on >= N) { if (o.lobby) { for (const q of machines) { q.on = false; q.prog = 0; } d.on = 0; } else over = true; }
        }
      }
      // bots. The crew walks to the nearest machine that is off and snaps a photo when the ghost gets close. The ghost goes for whoever is working
      for (const h of crew) {
        const s = P[h.id], ai = s.ai; if (!ai) continue;
        const mc = machines.filter((q) => !q.on).sort((a, b) => dist(a, s) - dist(b, s))[0];
        if (mc && dist(s, mc) > 0.8) sliced(dt, (q) => botWalk(s, [mc.x, mc.y], q, 1.05));
        if (dist(s, G) < 3 && now - flashAt[h.id] >= FLASH_CD && d.stun <= 0 && OPS.los(s.x, s.y, G.x, G.y) && Math.random() < dt * 1.2) { if (Math.random() < 0.3) s.a = Math.atan2(G.y - s.y, G.x - s.x); flash(h); }
      }
      if (G.ai && d.stun <= 0) {
        const ai = G.ai; ai.t -= dt;
        if (ai.t <= 0 || !ai.goal) { ai.t = 0.6; const tg = crew.map((q) => P[q.id]).filter((q) => q.inv <= 0).sort((a, b) => (dist(a, G) - (machines.some((mc) => !mc.on && dist(a, mc) < 1.2) ? 4 : 0)) - (dist(b, G) - (machines.some((mc) => !mc.on && dist(b, mc) < 1.2) ? 4 : 0)))[0]; ai.goal = tg ? [tg.x, tg.y] : null; }
        if (ai.goal) sliced(dt, (q) => botWalk(G, ai.goal, q, speed * 1.15));
        if (d.surges > 0 && d.surge <= 0 && Math.random() < dt * 0.04) surge();
      }
      if (d.stun <= 0) for (const h of crew) if (P[h.id].inv <= 0 && dist(P[h.id], G) < 0.75 && !over) { tax(h); break; }
      if (el - lastCast >= 130) {
        lastCast = el;
        const rows = ps.map((p) => fpRow(P[p.id], now)), gi = ps.indexOf(it), hid = d.seen > 0 ? rows : rows.map((r, i) => (i === gi ? [r[0], r[1], r[2], r[3], r[4] | 1, r[5], r[6]] : r));
        const f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), l = Math.round((dur - el) * SPEED), tm = machines.map((mc) => [Math.round(mc.x * 100), Math.round(mc.y * 100), mc.on ? 1 : 6]);
        const busy = hot && !hot.on && now - hot.at < 1500 ? [hot.x, hot.y] : null;
        for (const p of ps) {
          if (p.bot) continue;
          if (p === it) { cast(p, { p: rows, k: d.taxes, l, u: d.surges, mk: machines.map((mc) => [Math.round(mc.x * 100), Math.round(mc.y * 100), mc.on ? 1 : 0, Math.round(mc.prog * 100)]), fz: d.stun > 0 ? 1 : 0, msg: d.stun > 0 ? 'CAUGHT ON FILM' : busy ? 'A MACHINE IS STARTING' : '' }); continue; }
          const s = P[p.id], mc = machines.filter((q) => !q.on).sort((a, b) => dist(a, s) - dist(b, s))[0], at = mc && dist(s, mc) <= 1.15;
          // now and then, close up, the ghost lets you see it for a moment (gl: which body to draw as a pale shape)
          const gl = d.seen <= 0 && dist(s, G) < 3.2 && Math.random() < 0.14 ? gi : null;
          cast(p, { p: hid, k: `${d.on}/${N}`, l, f, t: tm, mt: Math.round(dist(s, G) * 2), gl, cmp: mc && !at ? [mc.x, mc.y, 'MACHINE'] : null, bl: d.surge > 0 ? 1 : 0, msg: d.surge > 0 ? 'LIGHTS OUT' : at ? `STARTING ${Math.round(mc.prog * 100)}%` : now - flashAt[p.id] < FLASH_CD ? '' : 'FLASH READY' });
        }
      }
      return over || (o.lobby && o.done());
    });
    d.left = 0; onInput(null);
    // whoever did the job comes first: the whole crew if every machine is running, the ghost if not
    const won = d.on >= N, scores = {}; for (const p of ps) scores[p.id] = p === it ? (won ? 0 : 1000) + d.taxes * 5 + (N - d.on) * 30 : (won ? 1000 : 0) + Math.max(0, Math.round(d.work[p.id]) * 3 + d.stuns[p.id] * 12 - d.taxed[p.id] * 4);
    return { scores, labels: labelsOf(ps, (p) => (p === it ? (won ? `taxed ${d.taxes}, but every machine is running` : `taxed ${d.taxes}, kept ${plural(N - d.on, 'machine')} off`) : `${Math.round(d.work[p.id])} s at the machines, ${plural(d.stuns[p.id], 'photo')}`)) };
  },
};

export const FPGAMES = [ctf, props, intern, ghost];
export { fpPlayers, fpInput, botWalk, fpRow, fpView, farCell };
