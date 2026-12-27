// Production batch 4, first half (tv_batch8a.js draws these, phone_apps.js is what the phones show).
// These are played on the phone by touching drawn things, and watched on the TV.
//   SAFECRACKER          turn a dial, feel for three numbers, jam a rival
//   MAKEUP DEPARTMENT    put a face back together from memory
//   CLIMB THE BILLBOARD  pick your next hold. The ones you leave crumble
import { sleep, sfx, say, shuffle, pick, rand, setView, onInput, ask, SPEED, did } from './game.js?v=12270115';
import { tell, quip, labelsOf } from './biggames.js?v=12270115';
import { emitter, plural, clamp } from './kit.js?v=12270115';
import { play } from './arena.js?v=12270115';
import { FACES, homeOf, matchFace } from './face_art.js?v=12270115';
import { CHARACTERS } from './content.js?v=12270115';
const colOf = (p) => (CHARACTERS.find((c) => c.id === p.char) || { color: '#999' }).color;

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
// every phone becomes a touch screen running one app (phone_touch.js). more(p) adds what that app needs
export const touchFor = (ps, o, title, app, more) => ps.forEach((p) => setView(p, { screen: 'touch', app, title, ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, ...(more ? more(p) : {}) }));
// The room votes on how long the game is. The TV shows the count (drawVote in show.js). A tie is settled by luck.
export async function voteNum(d, ps, prompt, options, def) {
  const v = d.vote = { prompt, options: options.map(([val, label]) => ({ v: val, label, n: 0 })), pick: null };
  await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt, options: options.map(([val, label]) => ({ id: String(val), label })) }, 9000, String(def), () => ({ value: String(pick(options)[0]) }))
    .then((got) => { (v.options.find((x) => String(x.v) === String(got)) || v.options[0]).n++; sfx('pick'); })));
  const max = Math.max(...v.options.map((x) => x.n)), win = pick(v.options.filter((x) => x.n === max));
  v.pick = win.v; sfx('coin'); await sleep(1700, true); d.vote = null; return win.v;
}

// ---------------------------------------------------------------- SAFECRACKER
// The phone knows its own three numbers, so the dial can go stiff the instant you are close. It tells the TV:
//   { act: 'dial', a }   where the dial is, a few times a second          { act: 'num' }   a number found
//   { act: 'jam', pid }  spend a jam on a rival                            { act: 'fake' }  fell for the fake tick
export const SAFE = { N: 40, NEED: 3, CAP: 50000, AFTER: 14000, FIRST: [4, 2, 1] };
const combo = () => { const out = []; while (out.length < 3) { const v = rand(SAFE.N); if (out.every((q) => Math.min(Math.abs(q - v), SAFE.N - Math.abs(q - v)) >= 7)) out.push(v); } return out; };
const farFrom = (v) => (v + 9 + rand(SAFE.N - 18)) % SAFE.N;
const safe = {
  id: 'safe', name: 'SAFECRACKER', tag: 'STEADY HAND', color: '#c9a227', min: 2, duel: true, big: true, ring: true,
  desc: ['Drag round the dial on your phone. Near a right number it goes stiff and ticks. Stop there and hold still.', 'Three numbers open the safe. Each number you find lets you jam a rival. Spin fast and you go straight past.'],
  async run(d, ps, o) {
    const emit = emitter(d), pts = d.pts = zero(ps), opened = zero(ps), P = d.pl = {};
    let safes = 1; if (!o.lobby && !o.practice) safes = await voteNum(d, ps, 'How many safes?', [[1, 'ONE SAFE'], [3, 'THREE SAFES'], [5, 'FIVE SAFES']], 3);
    Object.assign(d, { lobby: !!o.lobby, k: 0, safes, phase: 'crack', left: SAFE.CAP, duration: SAFE.CAP, now: 0 });
    for (const p of ps) P[p.id] = { a: 0, found: 0, open: false, openAt: -9, jams: 0, jamAt: -9, place: 0, nums: [], ai: p.bot ? { t: 3 + Math.random() * 4, sk: 0.6 + Math.random() * 0.8, jt: 0 } : null };
    let now = 0, placed = 0, k = 0;
    const deal = (p) => { const s = P[p.id]; Object.assign(s, { found: 0, open: false, place: 0, jams: 0, nums: combo() }); if (s.ai) s.ai.t = 3 + Math.random() * 4;
      setView(p, { screen: 'touch', app: 'dial', title: 'SAFECRACKER', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, n: SAFE.N, combo: s.nums, fake: k >= 1 ? s.nums.map(farFrom) : null, drift: k >= 2, rivals: ps.filter((q) => q !== p).map((q) => [q.id, q.name, q.char]), k, of: safes, lobby: !!o.lobby, status: o.lobby ? '' : `Safe ${k + 1} of ${safes}` }); };
    const found = (p) => { const s = P[p.id]; if (s.open || d.phase !== 'crack') return; s.found++; s.jams++; if (!o.lobby) pts[p.id]++; emit('num', { pid: p.id, i: s.found }); sfx('thunk'); tell(p, { h: { jams: s.jams } });
      if (s.found >= SAFE.NEED) { s.open = true; s.openAt = now; s.place = ++placed; opened[p.id]++; const bonus = SAFE.FIRST[placed - 1] || 0; if (!o.lobby) pts[p.id] += bonus; emit('open', { pid: p.id, place: placed, bonus }); sfx('coins'); sfx('bell'); if (!o.lobby) quip(placed === 1 ? `${p.name} is in!` : `${p.name} cracks it.`); tell(p, { msg: o.lobby ? 'OPEN! Here is another.' : placed === 1 ? `OPEN! First in. +${bonus}` : 'OPEN!', buzz: [60, 40, 120], glow: '#ffe08a' }); if (o.lobby) setTimeout(() => { if (d.pl === P && !o.done()) deal(p); }, 1400); } };
    const jam = (p, to) => { const s = P[p.id], q = to && P[to.id]; if (!q || s.jams < 1 || q.open || to === p) return; s.jams--; q.jamAt = now; emit('jam', { from: p.id, to: to.id }); sfx('zap'); tell(p, { h: { jams: s.jams }, msg: `You jammed ${to.name}.` }); tell(to, { jam: 1300 * SPEED, msg: `JAMMED by ${p.name}!`, buzz: [80, 40, 80], flash: '#d9463b' }); if (q.ai) q.ai.t += 1.3; };
    onInput((p, m) => { const s = P[p.id]; if (!s || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p);
      if (m.act === 'dial') s.a = Number(m.a) || 0; else if (m.act === 'num') found(p); else if (m.act === 'jam') jam(p, ps.find((q) => q.id === m.pid)); else if (m.act === 'fake') { emit('fake', { pid: p.id }); sfx('bad'); } });
    for (k = 0; k < safes; k++) {
      d.k = k; d.phase = 'crack'; placed = 0; now = 0; let firstAt = null; ps.forEach(deal);
      if (!o.lobby) say(k === 0 ? 'You feel a number before you see it.' : k === 1 ? 'One of the ticks in this safe is a lie.' : k === 2 ? 'This one moves its numbers if you spin too fast.' : 'Next safe.');
      await play(o, SAFE.CAP, (dt, el) => {
        now = el; d.now = now; d.left = firstAt == null ? SAFE.CAP - el : Math.min(SAFE.CAP - el, firstAt + SAFE.AFTER - el);
        for (const p of ps) { const s = P[p.id], ai = s.ai; if (!ai) continue; if (s.open) { if (o.lobby && now - s.openAt > 1500) deal(p); continue; }
          s.a = (s.a + (Math.sin(now / 300 + ai.sk * 9) > 0 ? 9 : -6) * dt * (now - s.jamAt < 1300 ? 0 : 1) + SAFE.N) % SAFE.N; ai.t -= dt;
          if (ai.t <= 0) { ai.t = (3.5 + Math.random() * 5) / ai.sk + (k >= 1 && Math.random() < 0.3 ? 2.5 : 0); s.a = s.nums[s.found]; found(p); }
          if (s.jams > 0 && Math.random() < dt * 0.22) { const lead = ps.filter((q) => q !== p && !P[q.id].open).sort((a, b) => P[b.id].found - P[a.id].found)[0]; if (lead) jam(p, lead); } }
        if (firstAt == null && placed > 0 && !o.lobby) { firstAt = el; if (ps.length > 2) quip('Fourteen seconds for the rest.'); }
        return !o.lobby && (placed >= ps.length || (firstAt != null && el - firstAt > SAFE.AFTER));
      });
      if (o.lobby) break;
      d.phase = 'done'; for (const p of ps) tell(p, { off: 1, msg: P[p.id].open ? 'Open.' : 'Time. The safe stays shut.' }); sfx('whistle'); await sleep(2600, true);
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(opened[p.id], 'safe')} open`) };
  },
};

// ---------------------------------------------------------------- MAKEUP DEPARTMENT
// The phone sends { act: 'face', f: [[x, y, s] or null, ...] } as you move things. The TV shows every table.
export const MAKEUP = { LOOK: [5000, 5000, 2000], WORK: [20000, 22000, 24000] };
const quirk = (parts) => homeOf(parts).map(([x, y]) => [Math.round((x + (Math.random() - 0.5) * 0.3) * 100) / 100, Math.round((y + (Math.random() - 0.5) * 0.24) * 100) / 100, Math.round((0.75 + Math.random() * 0.6) * 100) / 100]);
const makeup = {
  id: 'makeup', name: 'MAKEUP DEPARTMENT', tag: 'FROM MEMORY', color: '#e86fa8', min: 1, duel: true, big: true, ring: true,
  desc: ['The TV shows a face for five seconds. Then it is gone.', 'Drag the parts onto the face on your phone and size them with the slider. Closest to the photo wins.'],
  async run(d, ps, o) {
    const emit = emitter(d), pts = d.pts = zero(ps), best = zero(ps), P = d.pl = {};
    for (const p of ps) P[p.id] = { f: [], score: null, shown: 0, ai: p.bot ? { sk: 0.3 + Math.random() * 0.6 } : null };
    Object.assign(d, { lobby: !!o.lobby, k: 0, phase: 'photo', face: null, want: null, left: 0, duration: 1, now: 0, model: null });
    onInput((p, m) => { const s = P[p.id]; if (!s || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); if (m.act === 'face' && d.phase === 'work' && Array.isArray(m.f)) s.f = m.f.slice(0, 8).map((q) => (Array.isArray(q) ? [clamp(Number(q[0]) || 0, -1.6, 1.6), clamp(Number(q[1]) || 0, -1.6, 1.6), clamp(Number(q[2]) || 1, 0.4, 1.8)] : null)); });
    const rounds = o.lobby ? 1 : 3, models = shuffle(ps);
    for (let k = 0; k < rounds; k++) {
      const model = models[0], base = FACES[['hosto', 'blob', 'zim'][k]], face = k === 1 ? { ...base, name: model.name, color: colOf(model), char: model.char } : base;
      const want = o.lobby ? homeOf(face.parts) : quirk(face.parts), look = MAKEUP.LOOK[k], work = o.lobby ? 3600000 : MAKEUP.WORK[k];
      Object.assign(d, { k, face, want, phase: 'photo', model: k === 1 ? model.id : null }); for (const p of ps) Object.assign(P[p.id], { f: face.parts.map(() => null), score: null, shown: 0 });
      touchFor(ps, o, 'MAKEUP', 'face', () => ({ face, look: !o.lobby, lobby: !!o.lobby, status: o.lobby ? 'Copy the face on the TV.' : 'LOOK AT THE TV. Remember it.' }));
      if (!o.lobby) { say(k === 0 ? 'You get five seconds with this face.' : k === 1 ? `Five seconds to learn ${model.name}'s face.` : 'You only get two seconds with the last one.'); sfx('curtain');
        await play(o, look, (dt, el) => { d.left = look - el; d.duration = look; return false; }); sfx('cloth'); }
      d.phase = 'work'; for (const p of ps) tell(p, { ph: 'work', ms: work * SPEED, msg: o.lobby ? 'Copy the face on the TV.' : 'From memory. Drag the parts on.' });
      await play(o, work, (dt, el) => {
        d.left = work - el; d.duration = work; d.now = el;
        for (const p of ps) { const s = P[p.id]; if (!s.ai) continue; const n = Math.min(face.parts.length, Math.floor(el / (o.lobby ? 3000 : 2600) * (0.6 + s.ai.sk))); for (let i = 0; i < n; i++) if (!s.f[i]) { const e = (1.25 - s.ai.sk) * 0.8; s.f[i] = [want[i][0] + (Math.random() - 0.5) * e, want[i][1] + (Math.random() - 0.5) * e, clamp(want[i][2] + (Math.random() - 0.5) * e, 0.5, 1.6)]; } }
        return false;
      });
      if (o.lobby) break;
      d.phase = 'reveal'; sfx('whistle'); for (const p of ps) { tell(p, { ph: 'done', off: 1, msg: 'Brushes down. Look at the TV.' }); P[p.id].score = matchFace(face, want, P[p.id].f); }
      say("Brushes down. Let's see the damage."); await sleep(1500, true);
      const order = ps.slice().sort((a, b) => P[a.id].score - P[b.id].score);
      for (const p of order) { P[p.id].shown = 1; emit('score', { pid: p.id, v: P[p.id].score }); sfx(P[p.id].score > 0.7 ? 'sparkle' : P[p.id].score < 0.35 ? 'aww' : 'pop'); await sleep(ps.length > 5 ? 700 : 1000, true); }
      const top = order[order.length - 1], low = order[0];
      for (const p of ps) { const v = Math.round(P[p.id].score * 10) + (p === top ? 2 : 0); pts[p.id] += v; best[p.id] = Math.max(best[p.id], P[p.id].score); tell(p, { msg: `${Math.round(P[p.id].score * 100)}% match. +${v}` }); }
      emit('best', { pid: top.id, low: ps.length > 1 ? low.id : null }); sfx('fanfare'); say(ps.length > 1 ? `${top.name} has the touch. ${low.name}, what is that?` : `${Math.round(P[top.id].score * 100)} percent.`);
      await sleep(3200, true);
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, best ${Math.round(best[p.id] * 100)}%`) };
  },
};

// ---------------------------------------------------------------- CLIMB THE BILLBOARD
// A wall of holds. You may grab a hold within REACH of the one you are on. Further is a slip.
// A hold you leave crumbles and comes back later. A loose hold goes while you are still on it.
// The phone gets the wall once, then { cl: { st: { holdId: state }, pos: { pid: holdId }, bucket, me } } whenever something changes.
export const CLIMB = { COLS: 9, ROWS: 14, REACH: 2.0, PTS: [6, 4, 3, 2, 1, 1, 1, 1], CAP: 55000, AFTER: 15000 };
export function makeWall(n, loose) {
  const { COLS, ROWS } = CLIMB, H = [];
  for (let c = 0; c < COLS; c++) H.push({ id: H.length, c, r: 0, kind: 0 }); // the ledge everyone starts on
  for (let r = 1; r < ROWS; r++) { const cols = shuffle([...Array(COLS).keys()]).slice(0, 6 + rand(2)); for (const c of cols) H.push({ id: H.length, c: c + (Math.random() - 0.5) * 0.4, r: r + (Math.random() - 0.5) * 0.3, kind: Math.random() < loose ? 1 : 0 }); }
  const tops = Math.max(1, Math.min(COLS, n - 1)), at = shuffle([1, 3, 5, 7, 0, 2, 4, 6, 8]).slice(0, tops); for (const c of at) H.push({ id: H.length, c, r: ROWS, kind: 2 });
  return H;
}
const climb = {
  id: 'climb', name: 'CLIMB THE BILLBOARD', tag: 'CLIMB', color: '#4a8fd1', min: 1, duel: true, big: true, ring: true,
  desc: ['Race up the billboard. Your phone shows the holds near you. Tap the one you want.', 'Reach too far and you slip. The hold you leave crumbles. The top has one hold fewer than there are climbers.'],
  async run(d, ps, o) {
    const { ROWS, REACH, PTS } = CLIMB, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), tops = zero(ps), P = d.pl = {};
    Object.assign(d, { lobby: !!o.lobby, k: 0, of: 3, holds: [], st: {}, bucket: null, poster: null, left: CLIMB.CAP, duration: CLIMB.CAP, now: 0, phase: 'climb' });
    for (const p of ps) P[p.id] = { at: 0, cd: 0, stun: 0, done: 0, paint: null, moveAt: -9, from: 0, ai: p.bot ? { t: 1 + Math.random(), sk: 0.55 + Math.random() * 0.45 } : null };
    let H = [], now = 0, placed = 0, dirty = true;
    const ok = (h) => !d.st[h.id] || d.st[h.id] === 1, send = () => { dirty = false; const pos = {}; for (const p of ps) pos[p.id] = P[p.id].at; for (const p of ps) tell(p, { cl: { st: d.st, pos, bucket: d.bucket && d.bucket.col, poster: d.poster && d.poster.rows } }); };
    const slip = (p, why) => { const s = P[p.id], h = H[s.at]; let to = null; for (let r = Math.floor(h.r) - 1; r >= 0 && !to; r--) to = H.filter((q) => Math.round(q.r) === r && ok(q) && Math.abs(q.c - h.c) < 2.6).sort((a, b) => Math.abs(a.c - h.c) - Math.abs(b.c - h.c))[0] || null;
      if (!to) to = H[clamp(Math.round(h.c), 0, 8)]; s.from = s.at; s.at = to.id; s.moveAt = now; s.stun = 0.9; emit('slip', { pid: p.id, why }); sfx('aww'); tell(p, { buzz: [60, 40, 60], flash: '#d9463b', msg: why === 'far' ? 'Too far. You slipped.' : why === 'paint' ? 'PAINT! You slipped.' : why === 'poster' ? 'Pasted over. You slipped.' : 'It gave way.' }); dirty = true; };
    const grab = (p, id) => { const s = P[p.id], h = H[s.at], to = H[id]; if (!to || s.done || s.cd > 0 || s.stun > 0 || id === s.at || d.phase !== 'climb') return;
      if (!ok(to) || (to.kind === 2 && to.taken)) { tell(p, { msg: 'That one is gone.' }); return; }
      if (Math.hypot(to.c - h.c, to.r - h.r) > REACH) { slip(p, 'far'); return; }
      if (h.r > 0.5 && h.kind !== 2) { d.st[h.id] = 2; h.back = now + 5; emit('crumble', { id: h.id }); }
      s.from = s.at; s.at = id; s.moveAt = now; s.cd = 0.28; sfx('hop'); dirty = true;
      if (to.kind === 1 && !d.st[id]) { d.st[id] = 1; to.goAt = now + 1.6; emit('wobble', { id }); tell(p, { msg: 'LOOSE! Move on.', buzz: 30 }); }
      if (to.kind === 2) { to.taken = true; s.done = ++placed; tops[p.id]++; const v = PTS[placed - 1] || 1; if (!o.lobby) pts[p.id] += v; emit('top', { pid: p.id, place: placed }); did(p, 'REACHED THE TOP'); sfx('fanfare'); tell(p, { msg: o.lobby ? 'TOP! Go again.' : `TOP! +${v}`, buzz: [60, 40, 120], glow: '#ffe08a' }); if (!o.lobby) quip(placed === 1 ? `${p.name} is up!` : `${p.name} makes it.`); } };
    onInput((p, m) => { if (!P[p.id] || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); if (m.act === 'grab') grab(p, m.id | 0); });
    const boards = o.lobby ? 1 : 3;
    for (let k = 0; k < boards; k++) {
      H = d.holds = makeWall(o.lobby ? 2 : n, 0.1 + k * 0.07); d.st = {}; d.k = k; d.of = boards; d.bucket = null; d.poster = null; d.phase = 'climb'; placed = 0; now = 0; let firstAt = null, bucketT = 7, posterT = 16;
      const starts = shuffle([...Array(9).keys()]); ps.forEach((p, i) => Object.assign(P[p.id], { at: starts[i % 9], from: starts[i % 9], cd: 0, stun: 0, done: 0, paint: null, moveAt: -9 }));
      touchFor(ps, o, 'CLIMB', 'climb', (p) => ({ holds: H.map((h) => [Math.round(h.c * 100) / 100, Math.round(h.r * 100) / 100, h.kind]), at: P[p.id].at, reach: REACH, rows: ROWS, who: Object.fromEntries(ps.map((q) => [q.id, colOf(q)])), me: p.id, status: o.lobby ? '' : `Billboard ${k + 1} of ${boards}` }));
      if (!o.lobby) say(k === 0 ? 'Some of those holds are painted on.' : k === 1 ? 'I had a few more bolts taken out of this one.' : "Last billboard, and it's the tall one.");
      const tall = H.filter((h) => h.kind === 2).length;
      await play(o, CLIMB.CAP, (dt, el) => {
        now = el / 1000; d.now = now; d.left = firstAt == null ? CLIMB.CAP - el : Math.min(CLIMB.CAP - el, firstAt + CLIMB.AFTER - el);
        for (const h of H) { if (d.st[h.id] === 2 && h.back && now > h.back) { delete d.st[h.id]; h.back = 0; dirty = true; } if (d.st[h.id] === 1 && now > h.goAt) { d.st[h.id] = 2; h.back = now + 5; emit('crumble', { id: h.id }); dirty = true; for (const p of ps) if (P[p.id].at === h.id && !P[p.id].done) slip(p, 'loose'); } }
        // a paint bucket down one lane, with a warning
        bucketT -= dt; if (bucketT <= 0 && !d.bucket) { const up = ps.filter((p) => !P[p.id].done).sort((a, b) => H[P[b.id].at].r - H[P[a.id].at].r), t2 = up[rand(Math.min(2, up.length))]; if (t2) { d.bucket = { col: Math.round(H[P[t2.id].at].c), at: now + 1.5 }; emit('bucket', { col: d.bucket.col }); sfx('whistle'); dirty = true; for (const p of ps) if (Math.abs(H[P[p.id].at].c - d.bucket.col) < 0.8) tell(p, { msg: 'BUCKET above you! Move sideways.', buzz: [40, 40, 40] }); } bucketT = (o.lobby ? 9 : 6.5 - k) + Math.random() * 2; }
        if (d.bucket && now > d.bucket.at) { for (const p of ps) { const s = P[p.id]; if (!s.done && H[s.at].r > 0.5 && Math.abs(H[s.at].c - d.bucket.col) < 0.8) { s.paint = d.bucket.col; slip(p, 'paint'); } } emit('splash', { col: d.bucket.col }); sfx('gulp'); d.bucket = null; dirty = true; }
        // Hosto pastes a new poster over a strip. Those holds are no use until it peels
        posterT -= dt; if (posterT <= 0 && !d.poster && !o.lobby) { const lead = Math.max(...ps.map((p) => H[P[p.id].at].r)), r0 = clamp(Math.round(lead) + 2, 3, ROWS - 2); d.poster = { rows: [r0, r0 + 1], at: now + 2, end: now + 10, on: false }; emit('poster', { r0 }); quip('Watch your fingers, the new poster is going up.'); posterT = 22; dirty = true; }
        if (d.poster) { const q = d.poster; if (!q.on && now > q.at) { q.on = true; for (const h of H) if (h.kind !== 2 && h.r > q.rows[0] - 0.5 && h.r < q.rows[1] + 0.5) { d.st[h.id] = 3; h.back = 0; } for (const p of ps) if (d.st[P[p.id].at] === 3 && !P[p.id].done) slip(p, 'poster'); sfx('cloth'); dirty = true; } if (now > q.end) { for (const h of H) if (d.st[h.id] === 3) delete d.st[h.id]; d.poster = null; dirty = true; } }
        for (const p of ps) { const s = P[p.id]; s.cd -= dt; s.stun -= dt; const ai = s.ai; if (!ai || s.done || s.stun > 0) { if (o.lobby && s.done && now - s.moveAt > 2) { const c0 = rand(9); Object.assign(s, { at: c0, from: c0, done: 0, moveAt: now }); for (const h of H) if (h.kind === 2) h.taken = false; placed = 0; dirty = true; } continue; }
          ai.t -= dt; if (ai.t > 0) continue; ai.t = (0.9 + Math.random() * 0.9) / ai.sk; const h = H[s.at];
          const near = H.filter((q) => q.id !== s.at && ok(q) && !(q.kind === 2 && q.taken) && Math.hypot(q.c - h.c, q.r - h.r) <= REACH && !(d.bucket && Math.abs(q.c - d.bucket.col) < 0.8 && Math.random() < ai.sk)).sort((a, b) => b.r - a.r);
          if (Math.random() < 0.05 * (1.2 - ai.sk)) slip(p, 'far'); else if (near[0] && (near[0].r > h.r || (d.bucket && Math.abs(h.c - d.bucket.col) < 0.8))) grab(p, near[Math.random() < 0.75 ? 0 : Math.min(1, near.length - 1)].id); else if (near.length) { const goal = H.filter((q) => q.kind === 2 && !q.taken).sort((a, b) => Math.abs(a.c - h.c) - Math.abs(b.c - h.c))[0], side = near.filter((q) => q.r >= h.r - 0.6); grab(p, (goal && side.length && Math.random() < 0.8 ? side.sort((a, b) => Math.abs(a.c - goal.c) - Math.abs(b.c - goal.c))[0] : pick(near)).id); } }
        if (dirty) send();
        if (firstAt == null && placed > 0 && !o.lobby) { firstAt = el; if (n > 2) quip('Fifteen seconds for the rest.'); }
        return !o.lobby && (placed >= tall || placed >= n || (firstAt != null && el - firstAt > CLIMB.AFTER));
      });
      if (o.lobby) break;
      // whoever did not reach the top is ranked by height, for less
      ps.filter((p) => !P[p.id].done).sort((a, b) => H[P[b.id].at].r - H[P[a.id].at].r).forEach((p, i) => { const v = H[P[p.id].at].r >= 3 ? Math.max(0, (PTS[placed + i] || 1) - 2) : 0; pts[p.id] += v; P[p.id].late = v; });
      d.phase = 'done'; for (const p of ps) tell(p, { off: 1, msg: P[p.id].done ? `You were ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][P[p.id].done - 1]} up.` : P[p.id].late ? `Not the top. +${P[p.id].late} for height.` : 'Not this time.' }); sfx('whistle'); await sleep(2800, true);
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(tops[p.id], 'top')}`) };
  },
};
export const BATCH8A = [safe, makeup, climb];
