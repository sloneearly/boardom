// Production batch 3, second half (tv_batch7b.js draws these).
//   CATERING CHAOS        fetch, chop and serve what your tickets ask for. The tickets are on your phone only
//   DOGFIGHT OVER THE LOT paper biplanes. They never stop flying. Shoot rivals and the blimp. No tilt (Slone's note)
//   HOUSE BAND            a rhythm game on three lanes. The notes are on your phone and are judged there
import { sleep, sfx, say, shuffle, setView, onInput, SPEED, did } from './game.js?v=12271139';
import { tell, quip, labelsOf } from './biggames.js?v=12271139';
import { emitter, wrapPi, plural } from './kit.js?v=12271139';
import { AR, padsFor, push, keepIn, apart, dist, toward, play, jitter, clamp } from './arena.js?v=12271139';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const rnd = (n) => Math.floor(Math.random() * n);

// ---------------------------------------------------------------- CATERING CHAOS
// One button does the obvious thing where you stand: take from a crate, put down on a board, pick up what is
// chopped (yours or not), serve at Carl's window. Chopping is standing by your board for a second and a half.
export const CATER = { FOOD: ['BUN', 'TOMATO', 'CHEESE', 'FISH'], CRATES: [[150, 196], [370, 196], [580, 196], [800, 196]], BOARDS: [[170, 400], [350, 400], [530, 400], [710, 400]], PASS: [880, 400], HOLE: [40, 520], R: 20 };
const cater = {
  id: 'cater', name: 'CATERING CHAOS', tag: 'KITCHEN', color: '#5bb04a', min: 1, big: true,
  desc: ['Your phone shows a ticket. Take those things from the crates, chop them on a board, bring them to Carl.', 'One button does it all. To chop, stand still by the board. Anything on a board can be taken by anyone.'],
  async run(d, ps, o) {
    const { FOOD, CRATES, BOARDS, PASS, HOLE, R } = CATER, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), served = zero(ps), P = d.pl = {}, dur = 100000;
    const I = padsFor(ps, o, 'CATERING CHAOS', [['DO IT', '#5bb04a']], { stick: 'MOVE', hud: 'cater' });
    Object.assign(d, { lobby: !!o.lobby, crates: CRATES.map(() => 3), boards: BOARDS.map(() => null), rat: null, left: dur, duration: dur, now: 0, rush: false });
    const ticket = (len) => shuffle([0, 1, 2, 3, 0, 1, 2, 3]).slice(0, len).sort();
    const cast2 = (p) => { const s = P[p.id]; tell(p, { h: { need: s.ticket, tray: s.tray, raw: s.raw, n: served[p.id] } }); };
    ps.forEach((p, i) => { P[p.id] = { x: AR.X0 + 60 + (i + 0.5) * ((AR.W - 240) / n), y: 510, vx: 0, vy: 0, fx: 0, fy: -1, raw: null, tray: [], ticket: ticket(2), chop: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; cast2(p); });
    let now = 0, stockT = 4, ratT = 12;
    const missing = (s) => { const have = s.tray.slice(); return s.ticket.filter((k) => { const i = have.indexOf(k); if (i >= 0) { have.splice(i, 1); return false; } return true; }); };
    const act = (p, s) => { // the one button
      if (Math.hypot(s.x - PASS[0], s.y - PASS[1]) < 96) { if (!missing(s).length) { const val = (s.ticket.length === 2 ? 2 : 4) * (d.rush ? 2 : 1); if (!o.lobby) pts[p.id] += val; served[p.id]++; s.tray = []; s.ticket = ticket(served[p.id] >= 2 || now > 45000 ? 3 : 2); emit('serve', { pid: p.id, val }); did(p, 'SERVED A PLATE'); sfx('coin'); sfx('bell'); tell(p, { msg: `Served! +${val}. New ticket.`, buzz: [40, 40, 80], flash: '#5bb04a' }); } else tell(p, { msg: 'Carl wants everything on the ticket, chopped.' }); return cast2(p); }
      const bi = BOARDS.findIndex(([bx, by]) => Math.hypot(s.x - bx, s.y - by) < 74), b = bi >= 0 ? d.boards[bi] : null;
      if (bi >= 0) {
        if (b && b.done && s.tray.length < 3) { s.tray.push(b.k); d.boards[bi] = null; emit('take', { i: bi, pid: p.id, thief: b.by !== p.id }); sfx('pick'); if (b.by !== p.id) { const v = ps.find((q) => q.id === b.by); if (v) tell(v, { msg: `${p.name} took your ${FOOD[b.k]}!`, buzz: 80 }); } }
        else if (!b && s.raw != null) { d.boards[bi] = { k: s.raw, t: 0, done: false, by: p.id, age: 0 }; s.raw = null; sfx('thud'); tell(p, { msg: 'Stand still here to chop.' }); }
        return cast2(p);
      }
      const ci = CRATES.findIndex(([cx, cy]) => Math.abs(s.x - cx) < 64 && s.y < 300);
      if (ci >= 0 && s.raw == null) { if (d.crates[ci] > 0) { d.crates[ci]--; s.raw = ci; sfx('pick'); } else tell(p, { msg: `No ${FOOD[ci]} left. Wait, or steal some.` }); return cast2(p); }
      if (s.raw != null) { s.raw = null; cast2(p); }
    };
    await play(o, dur, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = dur - el;
      if (!d.rush && d.left < 20000 && !o.lobby) { d.rush = true; emit('rush'); sfx('bell'); quip('Plates count double for the last twenty seconds!'); }
      stockT -= dt; if (stockT <= 0) { stockT = Math.max(0.8, 5.5 / n); const low = Math.min(...d.crates), pick = shuffle([0, 1, 2, 3]).find((i) => d.crates[i] === low); d.crates[pick] = Math.min(3, d.crates[pick] + 1); if (low === 0) emit('stock', { i: pick }); }
      // the rat takes whatever has sat on a board too long
      ratT -= dt; const old = d.boards.findIndex((b) => b && b.done && b.age > 7); if (ratT <= 0 && old >= 0 && !d.rat) { d.rat = { i: old, x: HOLE[0], y: HOLE[1], got: false }; ratT = 9; }
      if (d.rat) { const r = d.rat, [bx, by] = BOARDS[r.i]; if (!r.got) { const [ax, ay, l] = toward(r, bx, by + 10); r.x += ax * 330 * dt; r.y += ay * 330 * dt; if (l < 44) { r.got = true; if (d.boards[r.i] && d.boards[r.i].done) { r.k = d.boards[r.i].k; d.boards[r.i] = null; emit('rat', { x: bx, y: by }); sfx('laugh'); } } } else { const [ax, ay, l] = toward(r, HOLE[0], HOLE[1]); r.x += ax * 400 * dt; r.y += ay * 400 * dt; if (l < 12) d.rat = null; } }
      for (const p of ps) {
        const s = P[p.id]; let ix = 0, iy = 0, press = false;
        if (s.ai) { const ai = s.ai; ai.c = (ai.c || 0) - dt; const need = missing(s); let tgt = null, want = false;
          const myB = d.boards.findIndex((b) => b && b.by === p.id), doneB = d.boards.findIndex((b) => b && b.done && need.includes(b.k));
          if (!need.length) { tgt = PASS; want = true; } else if (doneB >= 0 && s.tray.length < 3) { tgt = BOARDS[doneB]; want = true; } else if (myB >= 0) { tgt = BOARDS[myB]; } else if (s.raw != null) { const fb = d.boards.findIndex((b) => !b); if (fb >= 0) { tgt = BOARDS[fb]; want = true; } } else { tgt = CRATES[need[0]]; want = d.crates[need[0]] > 0; }
          if (tgt) { const gx = tgt === PASS ? tgt[0] - 62 : tgt[0] + s.ai.jx * 20, gy = tgt === PASS ? tgt[1] : CRATES.includes(tgt) ? 262 : tgt[1] + 58; jitter(s.ai, dt, 1.5, 1); const [ax, ay, l] = toward(s, gx, gy); if (l > 14) { ix = ax; iy = ay; } else if (want && ai.c <= 0) { ai.c = 0.5; press = true; } } }
        else { ix = I[p.id].x; iy = I[p.id].y; press = I.$hit(p) >= 0; }
        if (Math.hypot(ix, iy) > 0.2) { s.fx = ix; s.fy = iy; }
        push(s, ix, iy, 1300, 6.5, dt); keepIn(s, R, AR.X0, 236, 850, AR.Y1);
        for (const [bx, by] of BOARDS) { const dx = s.x - bx, dy = (s.y - by) * 1.5, dd = Math.hypot(dx, dy) || 1; if (dd < 62) { s.x = bx + (dx / dd) * 62; s.y = by + ((dy / dd) * 62) / 1.5; } } // the tables are solid
        if (press) act(p, s);
      }
      d.boards.forEach((b, i) => { if (!b) return; if (b.done) { b.age += dt; return; } const owner = ps.find((p) => p.id === b.by), s = owner && P[owner.id]; const near = s && Math.hypot(s.x - BOARDS[i][0], s.y - BOARDS[i][1]) < 80 && Math.hypot(s.vx, s.vy) < 40; if (near) { b.t += dt; s.chop = 0.2; if (b.t >= 1.5) { b.done = true; emit('chopped', { i }); sfx('pick'); tell(owner, { msg: 'Chopped. Tap to take it.', buzz: 20 }); } } });
      for (const p of ps) P[p.id].chop -= dt;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) apart(P[ps[i].id], P[ps[j].id], R);
      return false;
    });
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(served[p.id], 'plate')}`) };
  },
};

// ---------------------------------------------------------------- DOGFIGHT OVER THE LOT
// From above. The plane turns toward where the stick points. FIRE shoots straight ahead. Three hits and you spin
// down, then you are back. The Hosto blimp drifts across and pays for every hit. Storm clouds zap what flies into them.
export const DOGS = { R: 18, SPEED: 205 };
const dogs = {
  id: 'dogs', name: 'DOGFIGHT OVER THE LOT', tag: 'DOGFIGHT', color: '#4a8fd1', min: 2, big: true,
  desc: ['Paper biplanes. You never stop flying. Point the stick where you want to go.', 'FIRE shoots straight ahead. Three hits brings a plane down. Shoot the blimp for bonus points.'],
  async run(d, ps, o) {
    const { R, SPEED } = DOGS, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), downs = zero(ps), P = d.pl = {}, dur = 85000;
    const I = padsFor(ps, o, 'DOGFIGHT', [['FIRE', '#e8553a']], { stick: 'STEER' });
    Object.assign(d, { lobby: !!o.lobby, shots: [], blimp: null, clouds: [], left: dur, duration: dur, now: 0 });
    ps.forEach((p, i) => { const a = (i / n) * 6.283; P[p.id] = { x: AR.CX + Math.cos(a) * 300, y: AR.CY + Math.sin(a) * 150, h: a + Math.PI, hp: 3, cd: 0, down: 0, safe: 2, spin: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    let now = 0, blimpT = 8, cloudT = 22;
    const wrap = (s) => { if (s.x < AR.X0 - 30) s.x = AR.X1 + 30; if (s.x > AR.X1 + 30) s.x = AR.X0 - 30; if (s.y < AR.Y0 - 30) s.y = AR.Y1 + 30; if (s.y > AR.Y1 + 30) s.y = AR.Y0 - 30; };
    await play(o, dur, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = dur - el;
      blimpT -= dt; if (blimpT <= 0 && !d.blimp) { const dir = Math.random() < 0.5 ? 1 : -1; d.blimp = { x: dir > 0 ? AR.X0 - 90 : AR.X1 + 90, y: AR.Y0 + 70 + Math.random() * (AR.H - 140), dir, hp: 10 }; emit('blimp'); if (!o.lobby) quip("That's my blimp. It pays for every hit, so please don't."); }
      if (d.blimp) { const b = d.blimp; b.x += b.dir * 60 * dt; if (b.x < AR.X0 - 120 || b.x > AR.X1 + 120) { d.blimp = null; blimpT = 14; } }
      cloudT -= dt; if (cloudT <= 0 && !o.lobby) { cloudT = 16; d.clouds.push({ x: AR.X0 + 100 + Math.random() * (AR.W - 200), y: AR.Y0 + 60 + Math.random() * (AR.H - 120), r: 64, life: 14, zap: 1.5 }); emit('cloud'); sfx('ghost'); }
      for (const c of d.clouds) { c.life -= dt; c.zap -= dt; c.x += 14 * dt; if (c.zap <= 0) { c.zap = 1.6; for (const p of ps) { const s = P[p.id]; if (s.down <= 0 && s.safe <= 0 && Math.hypot(s.x - c.x, s.y - c.y) < c.r) { s.spin = 1; emit('zap', { x: s.x, y: s.y }); sfx('zap'); tell(p, { buzz: [40, 40, 40], msg: 'ZAPPED. Stay out of the storm.' }); } } } }
      d.clouds = d.clouds.filter((c) => c.life > 0);
      const live = ps.filter((p) => P[p.id].down <= 0);
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt; s.safe -= dt;
        if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.hp = 3; s.safe = 2; s.x = AR.X0 + 60 + Math.random() * (AR.W - 120); s.y = AR.Y0 + 40; s.h = 1.57; tell(p, { off: 0, msg: 'Back in the air.' }); } continue; }
        let ix = 0, iy = 0, fire = false;
        if (s.ai) { jitter(s.ai, dt, 0.8, 1); const foes = live.filter((q) => q !== p).map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s)), tg = d.blimp && dist(d.blimp, s) < 300 ? d.blimp : foes[0];
          let tx = AR.CX + s.ai.jx * 300, ty = AR.CY + s.ai.jy * 150; if (tg) { tx = tg.x + s.ai.jx * 50; ty = tg.y + s.ai.jy * 50; const dh = Math.abs(wrapPi(Math.atan2(tg.y - s.y, tg.x - s.x) - s.h)); fire = dh < 0.22 && dist(tg, s) < 300 && s.cd <= 0 && Math.random() < 0.5; }
          const [ax, ay] = toward(s, tx, ty); ix = ax; iy = ay; }
        else { ix = I[p.id].x; iy = I[p.id].y; fire = I.$hit(p) >= 0 || !!(I[p.id].b & 1); }
        if (s.spin > 0) { s.spin -= dt; s.h += 10 * dt; }
        else if (Math.hypot(ix, iy) > 0.25) s.h += clamp(wrapPi(Math.atan2(iy, ix) - s.h), -3.1 * dt, 3.1 * dt);
        s.x += Math.cos(s.h) * SPEED * dt; s.y += Math.sin(s.h) * SPEED * dt; wrap(s);
        if (fire && s.cd <= 0 && s.spin <= 0) { s.cd = 0.34; d.shots.push({ x: s.x + Math.cos(s.h) * 24, y: s.y + Math.sin(s.h) * 24, vx: Math.cos(s.h) * 520, vy: Math.sin(s.h) * 520, by: p.id, life: 0.62 }); sfx('shoot'); }
      }
      for (const q of d.shots) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; const by = ps.find((p) => p.id === q.by);
        for (const p of live) { const s = P[p.id]; if (p.id === q.by || q.life <= 0 || s.safe > 0 || s.down > 0 || dist(q, s) > R + 6) continue; q.life = 0; s.hp--; emit('hit', { x: s.x, y: s.y }); sfx('hit'); tell(p, { buzz: 60, flash: '#d9463b', msg: s.hp > 0 ? `Hit. ${s.hp} left.` : 'Shot down.' }); if (s.hp <= 0) { s.down = 3; if (!o.lobby) { pts[by.id] += 2; downs[by.id]++; } emit('down', { x: s.x, y: s.y, pid: p.id, h: s.h }); sfx('crash'); tell(p, { off: 1 }); tell(by, { msg: `You shot down ${p.name}! +2`, buzz: [30, 30, 60] }); } }
        if (d.blimp && q.life > 0 && Math.hypot(q.x - d.blimp.x, (q.y - d.blimp.y) * 1.8) < 62) { q.life = 0; d.blimp.hp--; if (!o.lobby) pts[by.id] += 1; emit('thump', { x: q.x, y: q.y }); sfx('thud'); if (d.blimp.hp <= 0) { if (!o.lobby) pts[by.id] += 4; emit('pop', { x: d.blimp.x, y: d.blimp.y }); sfx('boom'); d.blimp = null; blimpT = 16; tell(by, { msg: 'You popped the blimp! +5', buzz: [60, 40, 120] }); if (!o.lobby) quip(`${by.name} popped my blimp.`); } } }
      d.shots = d.shots.filter((q) => q.life > 0);
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = P[live[i].id], b = P[live[j].id]; if (apart(a, b, R) && a.spin <= 0 && b.spin <= 0) { a.spin = b.spin = 0.5; emit('bump', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); sfx('thud'); } }
      return false;
    });
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${downs[p.id]} shot down`) };
  },
};

// ---------------------------------------------------------------- HOUSE BAND
// Every phone gets its own chart: [ms, lane]. The phone draws the notes coming down and judges each tap itself, so
// the network cannot make you late. It tells the TV: perfect (2), good (1), a miss, or a wrong note (-1).
// Two lanes, then three. A solo goes round the band and pays double. Near the end the lanes swap sides.
export const BAND = { BEAT: 500, LEAD: 3000, INSTR: ['GUITAR', 'DRUMS', 'KEYS', 'SAX', 'BASS', 'TRUMPET', 'TAMBOURINE', 'TRIANGLE'] };
function chartFor(seed, lenMs, lobby, soloAt) {
  let s = seed * 9301 + 49297; const rr = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const out = [], B = BAND.BEAT;
  for (let tm = 0; tm < lenMs; tm += B / 2) {
    const k = tm / lenMs, half = (tm / (B / 2)) % 2 === 1, solo = !lobby && tm >= soloAt && tm < soloAt + B * 8, lanes = lobby || k < 0.33 ? 2 : 3;
    const p = solo ? (half ? 0.7 : 0.95) : half ? (k > 0.66 ? 0.34 : k > 0.33 ? 0.16 : 0) : 0.58;
    if (rr() < p) out.push([Math.round(tm), Math.floor(rr() * lanes), solo ? 1 : 0]);
  }
  return out;
}
const band = {
  id: 'band', name: 'HOUSE BAND', tag: 'RHYTHM', color: '#e86fa8', min: 1, big: true,
  desc: ['Notes come down three lanes on your phone. Tap a lane when its note reaches the line.', 'A tap with no note is a wrong note. Solos go round the band and pay double.'],
  async run(d, ps, o) {
    const { BEAT, LEAD, INSTR } = BAND, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), P = d.pl = {}, len = o.lobby ? 300000 : 58000, swapAt = o.lobby ? 1e9 : 46000;
    Object.assign(d, { lobby: !!o.lobby, now: 0, left: len, duration: len, meter: 0.5, solo: null, beat: 0, swap: false, started: false });
    const order = shuffle(ps);
    order.forEach((p, i) => { const soloAt = 10000 + i * (BEAT * 10) % 30000; P[p.id] = { inst: i % INSTR.length, hits: 0, perfect: 0, miss: 0, bad: 0, combo: 0, best: 0, pulse: -9, sour: -9, soloAt, chart: chartFor(i + 1 + rnd(50), len, !!o.lobby, soloAt), ci: 0, ai: p.bot ? { sk: 0.6 + Math.random() * 0.35 } : null }; });
    const score = (p, kind, solo) => { const s = P[p.id], k = solo ? 2 : 1; if (kind === 2) { s.perfect++; s.hits++; s.combo++; if (!o.lobby) pts[p.id] += 2 * k; s.pulse = d.now; } else if (kind === 1) { s.hits++; s.combo++; if (!o.lobby) pts[p.id] += 1 * k; s.pulse = d.now; } else if (kind === 0) { s.miss++; s.combo = 0; } else { s.bad++; s.combo = 0; if (!o.lobby) pts[p.id] = Math.max(0, pts[p.id] - 1); s.sour = d.now; emit('sour', { pid: p.id }); sfx('honk'); } s.best = Math.max(s.best, s.combo); d.meter = clamp(d.meter + (kind >= 1 ? 0.02 : -0.05), 0, 1); };
    onInput((p, m) => { const s = P[p.id]; if (!s || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); if (m.act === 'note' && d.started) score(p, m.q | 0, !!m.s); });
    for (const p of ps) setView(p, { screen: 'pad', title: 'HOUSE BAND', hud: 'lanes', tall: true, stick: null, row: true, btns: [['1', '#e8553a'], ['2', '#f0c22a'], ['3', '#4a8fd1']], keys: ['j', 'k', 'l'], ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, chart: P[p.id].chart, lead: LEAD * SPEED, speed: SPEED, swapAt, inst: INSTR[P[p.id].inst] });
    if (!o.lobby) say('I hired you as the band. Did nobody say?');
    let now = -LEAD;
    await play(o, len + LEAD + 1200, (dt) => {
      now += dt * 1000; d.now = now; d.left = len - now; d.started = now > -400; const b0 = d.beat; d.beat = Math.floor(now / BEAT); if (d.beat !== b0 && now > -2100 && now < len) sfx(d.beat % 2 ? 'clap' : 'tick'); d.swap = now >= swapAt;
      const so = order.find((p) => now >= P[p.id].soloAt && now < P[p.id].soloAt + BEAT * 8); if ((so ? so.id : null) !== d.solo) { d.solo = so ? so.id : null; if (so && !o.lobby) { emit('solo', { pid: so.id }); tell(so, { msg: 'YOUR SOLO! Double points.', buzz: [40, 40, 40], glow: '#ffe08a' }); } }
      if (d.swap && !d.swapSaid && !o.lobby) { d.swapSaid = true; emit('swap'); sfx('whistle'); quip('Key change! Your lanes just swapped sides.'); }
      for (const p of ps) { const s = P[p.id]; if (!s.ai) continue; while (s.ci < s.chart.length && s.chart[s.ci][0] <= now) { const r = Math.random(); score(p, r < s.ai.sk * 0.6 ? 2 : r < s.ai.sk ? 1 : 0, !!s.chart[s.ci][2]); s.ci++; } }
      return false;
    });
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, best run ${P[p.id].best}`) };
  },
};
export const BATCH7B = [cater, dogs, band];
