// First-person games of the production batches, on the Blob Ops engine (ops.js). tv_fp2.js draws them, phone_fp.js is the phone.
//   SHOPPING SPREE   find the three things Hosto calls and get them to the till. Ram a cart and it spills
//   ROOM SERVICE     carry a tray of glasses to the room on the ticket. Be rough and they slide off
//   STAGE CREW       carry something long from the truck to the set. The back end swings where you cannot see it
// Each phone moves its own body and reports where it is. The TV is the referee and runs the bots.
import { tick, sleep, sfx, say, setView, onInput, cast, SPEED, pick, shuffle, rand, did } from './game.js?v=12270115';
import * as OPS from './ops.js?v=12270115';
import { sliced, quip, labelsOf } from './biggames.js?v=12270115';
import { fpPlayers, fpInput, botWalk, fpRow, fpView } from './fpgames.js?v=12270115';
import { emitter, plural, clamp } from './kit.js?v=12270115';
import { voteNum } from './batch8a.js?v=12270115';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const tell = (p, d) => { if (!p.bot) cast(p, d); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const openNear = (x, y, r = 1.2) => { for (let i = 0; i < 20; i++) { const nx = x + (Math.random() - 0.5) * 2 * r, ny = y + (Math.random() - 0.5) * 2 * r; if (!OPS.blocked(nx, ny, 0.3)) return [nx, ny]; } return [x, y]; };
const farFrom = (pts, min, n) => shuffle(OPS.openCells).filter((c) => pts.every((q) => Math.hypot(q[0] - c[0] - 0.5, q[1] - c[1] - 0.5) >= min)).slice(0, n).map((c) => [c[0] + 0.5, c[1] + 0.5]);
// how fast a body is going, from the places its phone reports (cells a second)
const track = (s, now) => { const dt = Math.max(0.03, (now - (s.tAt || 0)) / 1000); if (now - (s.tAt || 0) > 60) { const vx = (s.x - (s.tx == null ? s.x : s.tx)) / dt, vy = (s.y - (s.ty == null ? s.y : s.ty)) / dt; s.dv = Math.hypot(vx - (s.vx || 0), vy - (s.vy || 0)); s.da = Math.abs(OPS.wrap(s.a - (s.ta == null ? s.a : s.ta))); s.vx = vx; s.vy = vy; s.tx = s.x; s.ty = s.y; s.ta = s.a; s.tAt = now; return true; } return false; };

// ---------------------------------------------------------------- SHOPPING SPREE
export const SHOP = { TILL: [1.5, 5.5], NAMES: { 1: 'LAMP', 2: 'CAN', 3: 'CRATE', 4: 'CONE', 5: 'PLANT', 6: 'BARREL', 7: 'HOSTO', 10: 'GOLD CAN' }, PTS: [5, 3, 2, 2, 1, 1, 1, 1], CALL: 36000 };
const shop = {
  id: 'shop', name: 'SHOPPING SPREE', tag: 'FIND IT', color: '#5bb04a', min: 1, duel: true, big: true, ring: true,
  desc: ['Hosto calls three things. Find them on the shelves, GRAB them, and get all three to the till.', 'There are not enough to go round. Ram a rival\'s cart and it spills. Anything on the floor is anyone\'s.'],
  async run(d, ps, o) {
    OPS.useMap('store');
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), served = zero(ps), { TILL, NAMES } = SHOP;
    let calls = 1; if (!o.lobby && !o.practice) calls = await voteNum(d, ps, 'How many calls?', [[3, 'THREE'], [5, 'FIVE']], 3);
    const P = fpPlayers(d, ps, (p, i) => OPS.SPAWNS[i % OPS.SPAWNS.length]);
    for (const p of ps) Object.assign(P[p.id], { cart: [], done: 0, bumpAt: -9999, grabAt: -9999 });
    Object.assign(d, { map: 'store', lobby: !!o.lobby, k: 0, calls, want: [], items: [], till: TILL, feed: [], left: SHOP.CALL, duration: SHOP.CALL, now: 0, phase: 'shop', placed: 0 });
    let now = 0, base = 0, lastCast = -999, placed = 0, uid = 0;
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const has = (s) => d.want.every((k) => s.cart.includes(k));
    const grab = (p, only) => { const s = P[p.id]; if (s.done || now - s.grabAt < 250) return; s.grabAt = now;
      const it = only && !only.held ? only : d.items.filter((q) => !q.held && dist(q, s) < 1.3).sort((a, b) => dist(a, s) - dist(b, s))[0];
      if (it && s.cart.length < 3) { it.held = p.id; s.cart.push(it.k); did(p, 'GRABBED ONE'); sfx('pick'); emit('grab', { pid: p.id }); tell(p, { ov: { items: s.cart }, bz: 20, sn: 'ok' }); }
      else if (it) tell(p, { bz: 50 });
      else if (s.cart.length) { const k = s.cart.pop(), q = d.items.find((z) => z.held === p.id && z.k === k); if (q) { const [x, y] = openNear(s.x + Math.cos(s.a) * 0.7, s.y + Math.sin(s.a) * 0.7, 0.3); q.held = null; q.x = x; q.y = y; } tell(p, { ov: { items: s.cart } }); } };
    const spill = (v, by) => { const s = P[v.id]; if (!s.cart.length || now - s.bumpAt < 2600) return; s.bumpAt = now; for (const q of d.items.filter((z) => z.held === v.id)) { const [x, y] = openNear(s.x, s.y, 1.3); q.held = null; q.x = x; q.y = y; } s.cart = []; emit('spill', { x: s.x, y: s.y, pid: v.id, by: by.id }); sfx('crash'); note(`${by.name} rammed ${v.name}`); tell(v, { ov: { items: [] }, bz: [80, 40, 120], fl: '#d9463b' }); tell(by, { bz: 40 }); if (!o.lobby) quip(`${by.name} rams ${v.name}. Clean up in aisle three.`); };
    fpInput(ps, P, o, (p, m, s) => { if (m.b1) grab(p); });
    ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'store', mode: 'hunt', btn: 'GRAB', score: 'CART', k0: 'empty', ov: 'cart', ov0: { items: [] }, duration: (o.lobby ? o.dur : SHOP.CALL * calls) * SPEED, ready: !!o.lobby })));
    sfx('opsstart');
    for (let k = 0; k < (o.lobby ? 1 : calls); k++) {
      const gold = !o.lobby && k === calls - 1 && calls > 1; d.k = k; d.gold = gold; d.want = gold ? [10] : shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, 3); placed = 0; d.placed = 0; d.phase = 'shop';
      const spots = farFrom([TILL], 3.5, 40), stock = gold ? [10] : [...d.want.flatMap((q) => Array(Math.max(1, Math.ceil(n / 2))).fill(q)), ...shuffle([1, 2, 3, 4, 5, 6, 7].filter((q) => !d.want.includes(q))).slice(0, 3).flatMap((q) => [q, q])];
      d.items = stock.map((q, i) => ({ id: uid++, k: q, x: spots[i % spots.length][0] + (Math.random() - 0.5) * 0.4, y: spots[i % spots.length][1] + (Math.random() - 0.5) * 0.4, held: null }));
      for (const p of ps) { Object.assign(P[p.id], { cart: [], done: 0 }); tell(p, { ov: { items: [] } }); }
      const text = gold ? 'THE GOLD CAN. THERE IS ONE.' : 'GET: ' + d.want.map((q) => NAMES[q]).join(', ');
      if (!o.lobby) say(gold ? "Last call is the golden can. There's only one in the store." : `Call ${k + 1}: ${d.want.map((q) => NAMES[q].toLowerCase()).join(', ')}. To the till!`); sfx('bell');
      const dur = o.lobby ? o.dur : SHOP.CALL;
      await tick(dur, (dt, el) => {
        now = base + el; d.now = now; d.left = dur - el;
        for (const p of ps) { const s = P[p.id]; track(s, now); if (s.done) continue;
          if (has(s) && Math.hypot(s.x - TILL[0], s.y - TILL[1]) < 1.4) { s.done = ++placed; d.placed = placed; served[p.id]++; did(p, 'MADE IT TO THE TILL'); const v = gold ? 8 : SHOP.PTS[placed - 1] || 1; if (!o.lobby) pts[p.id] += v; d.items = d.items.filter((q) => q.held !== p.id); s.cart = []; emit('till', { pid: p.id, v, place: placed }); sfx('coins'); note(`${p.name} is through the till`); tell(p, { ov: { items: [] }, bz: [40, 40, 120], fl: '#7dff8a' }); if (!o.lobby) quip(placed === 1 ? `${p.name} is first to the till!` : `${p.name} checks out.`); if (o.lobby) { s.done = 0; placed = 0; for (const q of d.want) { const [x, y] = spots[rand(spots.length)]; d.items.push({ id: uid++, k: q, x, y, held: null }); } } continue; }
          const ai = s.ai; if (!ai) continue; ai.t -= dt;
          const need = d.want.filter((q) => !s.cart.includes(q)), tg = need.length ? d.items.filter((q) => !q.held && need.includes(q.k)).sort((a, b) => dist(a, s) - dist(b, s))[0] : null, goal = !need.length ? TILL : tg ? [tg.x, tg.y] : null;
          if (goal) sliced(dt, (q) => botWalk(s, goal, q, 0.95)); if (tg && dist(tg, s) < 1.0 && ai.t <= 0) { ai.t = 0.6; grab(p, tg); } }
        // carts that meet: the faster one spills the slower one
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = P[ps[i].id], b = P[ps[j].id]; if (a.done || b.done || dist(a, b) > 0.62) continue; const va = Math.hypot(a.vx || 0, a.vy || 0), vb = Math.hypot(b.vx || 0, b.vy || 0); if (Math.abs(va - vb) < 0.5 || Math.max(va, vb) < 1.2) continue; if (va > vb) spill(ps[j], ps[i]); else spill(ps[i], ps[j]); }
        if (el - lastCast >= 130 || el < lastCast) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), tm = d.items.filter((q) => !q.held).map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), q.k]), f = d.feed.filter((x) => now - x.at < 4000 && now >= x.at).map((x) => x.text), l = Math.round((dur - el) * SPEED);
          for (const p of ps) { if (p.bot) continue; const s = P[p.id], ok = has(s); cast(p, { p: rows, k: s.done ? 'DONE' : s.cart.length ? s.cart.map((q) => NAMES[q]).join('+') : 'empty', l, t: tm, cmp: ok && !s.done ? [TILL[0], TILL[1], 'TILL'] : null, msg: s.done ? 'THROUGH THE TILL. Ram somebody.' : ok ? 'ALL THREE. TO THE TILL!' : text }); } }
        return (!o.lobby && (placed >= Math.max(1, Math.ceil(n / 2)) || (gold && placed >= 1))) || (o.lobby && o.done()); // there is only enough for half the shoppers
      });
      if (o.lobby) break;
      base = now + 1; lastCast = -999; d.phase = 'tally'; sfx('whistle'); await sleep(2200, true);
    }
    d.left = 0; onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(served[p.id], 'call')} filled`) };
  },
};

// ---------------------------------------------------------------- ROOM SERVICE
export const HOTEL = { KITCHEN: [1.5, 5], ROOMS: [[2, 1.5], [6, 1.5], [10, 1.5], [14, 1.5], [2, 8.5], [6, 8.5], [10, 8.5], [14, 8.5], [17.5, 1.5]], PENT: [17.5, 8.5], GLASSES: 5, DUR: 105000, WET: [[7.5, 4.5], [12.5, 5.5]] };
const roomNo = (i) => (i < 4 ? 101 + i : i < 8 ? 201 + i - 4 : 105);
const room = {
  id: 'room', name: 'ROOM SERVICE', tag: 'STEADY', color: '#3fb0a8', min: 1, duel: true, big: true, ring: true,
  desc: ['Carry a tray of five glasses to the room on your phone. Every glass that arrives is a point.', 'Start, stop or turn too hard and they slide off. Rivals can shoulder you. A gentle thumb wins.'],
  async run(d, ps, o) {
    OPS.useMap('hotel');
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), trips = zero(ps), { KITCHEN, ROOMS, PENT, GLASSES } = HOTEL, dur = o.lobby ? o.dur : HOTEL.DUR;
    const P = fpPlayers(d, ps, (p, i) => OPS.SPAWNS[i % OPS.SPAWNS.length]);
    for (const p of ps) Object.assign(P[p.id], { glasses: GLASSES, slosh: 0, to: rand(ROOMS.length), full: true, bumpAt: -9999, pent: false });
    Object.assign(d, { map: 'hotel', lobby: !!o.lobby, feed: [], left: dur, duration: dur, now: 0, kitchen: KITCHEN, rooms: ROOMS, pent: false, wet: HOTEL.WET });
    let now = 0, lastCast = -999;
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const goal = (s) => (!s.full ? KITCHEN : s.pent ? PENT : ROOMS[s.to]);
    const drop = (p, why) => { const s = P[p.id]; if (!s.full || s.glasses <= 0) return; s.glasses--; s.slosh = 0.3; emit('smash', { x: s.x, y: s.y, pid: p.id }); sfx('smash'); tell(p, { ov: { n: s.glasses, slosh: s.slosh }, bz: [60, 30, 60], fl: '#d9463b' });
      if (s.glasses <= 0) { s.full = false; note(`${p.name} lost the lot`); if (!o.lobby) quip(`${p.name} drops the whole tray. Back to the kitchen.`); } };
    fpInput(ps, P, o, (p, m, s) => { if (track(s, now) && s.full) { const wet = HOTEL.WET.some((w) => Math.hypot(w[0] - s.x, w[1] - s.y) < 1.1) ? 1.8 : 1; s.slosh += ((s.dv || 0) * 0.15 + (s.da || 0) * 0.34) * wet; if (s.slosh >= 1) drop(p); } });
    ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'hotel', mode: 'hunt', score: 'GLASSES', k0: GLASSES, ov: 'tray', ov0: { n: GLASSES, slosh: 0 }, duration: dur * SPEED, ready: !!o.lobby })));
    sfx('opsstart'); if (!o.lobby) say('Only the glasses that get there count.');
    await tick(dur, (dt, el) => {
      now = el; d.now = el; d.left = dur - el;
      if (!d.pent && !o.lobby && d.left < 28000) { d.pent = true; emit('pent'); sfx('bell'); say('The penthouse just called. They tip double.'); }
      for (const p of ps) { const s = P[p.id], g = goal(s); s.slosh = Math.max(0, s.slosh - dt * 0.6);
        if (Math.hypot(s.x - g[0], s.y - g[1]) < 1.15) {
          if (!s.full) { s.full = true; s.glasses = GLASSES; s.pent = d.pent; s.to = rand(ROOMS.length); s.slosh = 0; sfx('pick'); tell(p, { ov: { n: s.glasses, slosh: 0 }, bz: 20, sn: 'ok' }); }
          else { const v = s.glasses * (s.pent ? 2 : 1); if (!o.lobby) pts[p.id] += v; trips[p.id]++; did(p, 'DELIVERED A TRAY'); emit('serve', { pid: p.id, v, x: g[0], y: g[1] }); sfx('coins'); note(`${p.name} delivers ${plural(s.glasses, 'glass').replace('glasss', 'glasses')}`); tell(p, { ov: { n: 0, slosh: 0 }, bz: [40, 40, 100], fl: '#7dff8a' }); s.full = false; s.glasses = 0; } }
        const ai = s.ai; if (ai) { sliced(dt, (q) => botWalk(s, g, q, s.full ? 0.7 : 1.05)); if (s.full && Math.random() < dt * 0.1 * (1.3 - (ai.sk || (ai.sk = 0.4 + Math.random() * 0.6)))) drop(p); } }
      // shoulders in the corridor
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = P[ps[i].id], b = P[ps[j].id]; if (dist(a, b) > 0.6 || now - a.bumpAt < 1600 || now - b.bumpAt < 1600) continue; a.bumpAt = b.bumpAt = now; emit('bump', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); sfx('thud'); for (const [s, p] of [[a, ps[i]], [b, ps[j]]]) if (s.full) { s.slosh += 0.6; tell(p, { bz: 50 }); if (s.slosh >= 1) drop(p); } }
      if (el - lastCast >= 130) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), f = d.feed.filter((x) => now - x.at < 4000).map((x) => x.text), l = Math.round((dur - el) * SPEED);
        for (const p of ps) { if (p.bot) continue; const s = P[p.id], g = goal(s); cast(p, { p: rows, k: s.glasses, l, ov: { n: s.full ? s.glasses : 0, slosh: s.slosh }, cmp: [g[0], g[1], !s.full ? 'KITCHEN' : s.pent ? 'PENTHOUSE x2' : 'ROOM ' + roomNo(s.to)], msg: !s.full ? 'Back to the kitchen for a tray.' : s.slosh > 0.6 ? 'EASY! THEY ARE SLIDING' : '' }); } }
      return o.lobby && o.done();
    });
    d.left = 0; onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${pts[p.id]} glasses, ${plural(trips[p.id], 'trip')}`) };
  },
};

// ---------------------------------------------------------------- STAGE CREW
// You carry the front of something long. Its back end trails behind you like a trailer, and the TV works out where it is.
// Swing it into a wall and you drop it. Swing it into a rival and they go flat and drop theirs.
export const CREW = { TRUCK: [1.5, 5.5], LEN: [1.6, 2.1, 2.6, 3.0, 3.2], NAMES: ['PLANK', 'LADDER', 'CARPET', 'POLE', 'PIANO'], PTS: [5, 3, 2, 1, 1, 1, 1, 1], CAP: 45000 };
const crew = {
  id: 'crew', name: 'STAGE CREW', tag: 'CARRY', color: '#c98a4a', min: 1, duel: true, big: true, ring: true,
  desc: ['Carry a prop from the truck to the set Hosto calls. You hold the front. The back swings behind you.', 'Hit a wall with it and you drop it. Hit a rival with it and they go flat. First to deliver scores most.'],
  async run(d, ps, o) {
    OPS.useMap('ops');
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), done = zero(ps), { TRUCK } = CREW;
    let jobs = 1; if (!o.lobby && !o.practice) jobs = await voteNum(d, ps, 'How many deliveries?', [[3, 'THREE'], [5, 'FIVE']], 3);
    const P = fpPlayers(d, ps, (p, i) => { const s = OPS.SPAWNS[[6, 0, 3, 4, 5, 7, 1, 2][i % 8]]; return [s[0], s[1], s[2]]; });
    for (const p of ps) Object.assign(P[p.id], { has: false, tail: null, flat: 0, done: 0, grabAt: -9999 });
    Object.assign(d, { map: 'ops', lobby: !!o.lobby, k: 0, jobs, set: [13.5, 5.5], len: CREW.LEN[0], name: CREW.NAMES[0], loose: [], truck: TRUCK, feed: [], left: CREW.CAP, duration: CREW.CAP, now: 0, piano: null, phase: 'carry' });
    let now = 0, base = 0, lastCast = -999, placed = 0;
    const note = (text) => { d.feed.push({ text, at: now }); if (d.feed.length > 4) d.feed.shift(); };
    const dropProp = (p, why) => { const s = P[p.id]; if (!s.has) return; s.has = false; const mid = s.tail ? [(s.x + s.tail[0]) / 2, (s.y + s.tail[1]) / 2] : [s.x, s.y], [x, y] = OPS.blocked(mid[0], mid[1], 0.2) ? [s.x, s.y] : mid; d.loose.push({ x, y }); s.tail = null; emit('drop', { x, y, why }); sfx('wood'); tell(p, { ov: { on: false }, bz: [60, 40, 60], fl: why === 'wall' ? '#d9463b' : null }); };
    const grab = (p) => { const s = P[p.id]; if (s.flat > 0 || s.done || d.piano || now - s.grabAt < 300) return; s.grabAt = now;
      if (s.has) { dropProp(p, 'put'); return; }
      const li = d.loose.findIndex((q) => dist(q, s) < 1.3), atTruck = Math.hypot(s.x - TRUCK[0], s.y - TRUCK[1]) < 1.5;
      if (li >= 0) d.loose.splice(li, 1); else if (!atTruck) { tell(p, { bz: 40 }); return; }
      s.has = true; s.tail = [s.x - Math.cos(s.a) * d.len, s.y - Math.sin(s.a) * d.len]; sfx('pick'); tell(p, { ov: { on: true, len: d.len }, bz: 20, sn: 'ok' }); };
    const flatten = (v, by) => { const s = P[v.id]; if (s.flat > 0 || s.inv > 0) return; s.flat = 2; s.hold = true; dropProp(v, 'hit'); emit('flat', { x: s.x, y: s.y, pid: v.id, by: by.id }); sfx('hit'); note(`${by.name} flattened ${v.name}`); tell(v, { bz: [100, 50, 150], fl: '#d9463b' }); tell(by, { bz: 40 }); if (!o.lobby) quip(`${by.name} clears ${v.name} out with the back end.`); };
    fpInput(ps, P, o, (p, m, s) => { if (m.b1) grab(p); });
    ps.forEach((p) => setView(p, fpView(ps, p, P, { map: 'ops', mode: 'hunt', btn: 'GRAB', score: 'DELIVERED', k0: 0, ov: 'plank', ov0: { on: false }, duration: (o.lobby ? o.dur : CREW.CAP * jobs) * SPEED, ready: !!o.lobby })));
    sfx('opsstart');
    for (let k = 0; k < (o.lobby ? 1 : jobs); k++) {
      const piano = !o.lobby && k === jobs - 1 && jobs > 1 && n >= 2, far = farFrom([TRUCK], 7, 12); d.k = k; d.set = pick(far.length ? far : [[13.5, 5.5]]); d.len = piano ? 0 : CREW.LEN[Math.min(k, 3)]; d.name = piano ? 'PIANO' : CREW.NAMES[Math.min(k, 3)]; d.loose = []; placed = 0; d.phase = 'carry';
      d.piano = piano ? { x: TRUCK[0] + 1, y: TRUCK[1], by: [] } : null;
      for (const p of ps) { Object.assign(P[p.id], { has: false, tail: null, done: 0, flat: 0, hold: false }); tell(p, { ov: { on: false } }); }
      if (!o.lobby) say(piano ? 'The last thing on the truck is a piano. It takes two of you.' : `Delivery ${k + 1}: a ${d.name.toLowerCase()} to the set. Mind the back end.`); sfx('bell');
      const dur = o.lobby ? o.dur : CREW.CAP;
      await tick(dur, (dt, el) => {
        now = base + el; d.now = now; d.left = dur - el;
        for (const p of ps) { const s = P[p.id]; if (s.inv > 0) s.inv -= dt * 1000; if (s.flat > 0) { s.flat -= dt; if (s.flat <= 0) { s.hold = false; s.inv = 1200; } }
          const ai = s.ai;
          if (d.piano) { if (ai && s.flat <= 0) sliced(dt, (q) => botWalk(s, [d.piano.x - 0.5 + (ps.indexOf(p) % 2), d.piano.y + (ps.indexOf(p) % 2 ? 0.6 : -0.6)], q, 1)); continue; }
          if (s.done) continue;
          if (s.has) { // the back end follows like a trailer
            const tx = s.tail[0] - s.x, ty = s.tail[1] - s.y, l = Math.hypot(tx, ty) || 1; s.tail = [s.x + (tx / l) * d.len, s.y + (ty / l) * d.len];
            let hitWall = false; for (const f of [0.55, 0.8, 1]) if (OPS.solid(s.x + (tx / l) * d.len * f, s.y + (ty / l) * d.len * f)) hitWall = true;
            if (hitWall && !ai && s.flat <= 0 && now - (s.snagAt || -9999) > 2200) { s.snagAt = now; s.flat = 0.6; s.hold = true; s.tail = [s.x - Math.cos(s.a) * d.len * 0.4, s.y - Math.sin(s.a) * d.len * 0.4]; emit('drop', { x: s.x + (tx / l) * d.len, y: s.y + (ty / l) * d.len, why: 'wall' }); sfx('wood'); tell(p, { bz: [50, 30, 50] }); continue; } // the back end caught on something: a moment to free it
            for (const q of ps) { if (q === p) continue; const r = P[q.id]; for (const f of [0.6, 1]) if (Math.hypot(s.x + (tx / l) * d.len * f - r.x, s.y + (ty / l) * d.len * f - r.y) < 0.5 && Math.hypot(s.vx || 0, s.vy || 0) + (s.da || 0) * 6 > 0.8) flatten(q, p); }
            if (Math.hypot(s.x - d.set[0], s.y - d.set[1]) < 1.3) { s.has = false; s.tail = null; s.done = ++placed; done[p.id]++; did(p, 'DELIVERED ONE'); const v = CREW.PTS[placed - 1] || 1; if (!o.lobby) pts[p.id] += v; emit('deliver', { pid: p.id, v, place: placed }); sfx('fanfare'); note(`${p.name} delivers`); tell(p, { ov: { on: false }, k: done[p.id], bz: [40, 40, 120], fl: '#7dff8a' }); if (!o.lobby) quip(placed === 1 ? `${p.name} is first on set!` : `${p.name} delivers.`); if (o.lobby) s.done = 0; } }
          track(s, now);
          if (ai && s.flat <= 0) { ai.t -= dt; const lo = d.loose.slice().sort((a, b) => dist(a, s) - dist(b, s))[0], goal = s.has ? d.set : lo && dist(lo, s) < 5 ? [lo.x, lo.y] : TRUCK; sliced(dt, (q) => botWalk(s, goal, q, s.has ? 0.8 : 1)); if (!s.has && ai.t <= 0 && Math.hypot(s.x - goal[0], s.y - goal[1]) < 1.1) { ai.t = 0.8; grab(p); } } }
        if (d.piano) { // the piano goes toward the set while two or more are on it
          const pn = d.piano, near = ps.filter((p) => P[p.id].flat <= 0 && Math.hypot(P[p.id].x - pn.x, P[p.id].y - pn.y) < 1.5); pn.by = near.map((p) => p.id);
          if (near.length >= 2) { const [cx, cy] = OPS.nextStep(pn.x, pn.y, Math.floor(d.set[0]), Math.floor(d.set[1])), a = Math.atan2(cy + 0.5 - pn.y, cx + 0.5 - pn.x), sp = (0.7 + near.length * 0.25) * dt; pn.x += Math.cos(a) * sp; pn.y += Math.sin(a) * sp;
            if (Math.hypot(pn.x - d.set[0], pn.y - d.set[1]) < 0.9) { const v = Math.max(2, Math.ceil(8 / near.length)); for (const p of near) { if (!o.lobby) pts[p.id] += v; done[p.id]++; tell(p, { bz: [40, 40, 120], fl: '#7dff8a' }); } emit('piano', { n: near.length, v }); sfx('fanfare'); quip(`The piano is in. ${near.map((p) => p.name).join(' and ')} split it.`); placed = n; } } }
        if (el - lastCast >= 130 || el < lastCast) { lastCast = el; const rows = ps.map((p) => fpRow(P[p.id], now)), f = d.feed.filter((x) => now - x.at < 4000 && now >= x.at).map((x) => x.text), l = Math.round((dur - el) * SPEED), tm = d.loose.map((q) => [Math.round(q.x * 100), Math.round(q.y * 100), 3]).concat(d.piano ? [[Math.round(d.piano.x * 100), Math.round(d.piano.y * 100), 6]] : []);
          for (const p of ps) { if (p.bot) continue; const s = P[p.id], g = d.piano ? [d.piano.x, d.piano.y, d.piano.by.includes(p.id) ? 'STAY ON IT' : 'PIANO'] : s.done ? null : s.has ? [d.set[0], d.set[1], 'THE SET'] : d.loose.length && dist(d.loose[0], s) < 4 ? [d.loose[0].x, d.loose[0].y, d.name] : [TRUCK[0], TRUCK[1], 'TRUCK'];
            cast(p, { p: rows, k: done[p.id], l, t: tm, fz: s.flat > 0 ? 1 : 0, cmp: g, msg: s.flat > 0 ? 'FLATTENED' : d.piano ? (d.piano.by.length >= 2 ? 'IT IS MOVING. STAY CLOSE' : 'TWO OF YOU TO MOVE IT') : s.done ? 'DELIVERED. Get in the way.' : s.has ? '' : 'GRAB a ' + d.name + ' at the truck' }); } }
        return (!o.lobby && placed >= n) || (o.lobby && o.done());
      });
      if (o.lobby) break;
      base = now + 1; lastCast = -999; d.phase = 'tally'; sfx('whistle'); await sleep(2200, true);
    }
    d.left = 0; onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(done[p.id], 'delivery').replace('deliverys', 'deliveries')}`) };
  },
};
export const FPGAMES2 = [shop, room, crew];
