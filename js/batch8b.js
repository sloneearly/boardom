// Production batch 4, second half (tv_batch8b.js draws these, phone_apps2.js is what the phones show).
//   CATCH OF THE DAY   fishing in the studio tank. Cast, reel, ease off when the line goes red. Lines can cut lines
//   LIVE ON AIR        every phone is a control desk. Your order is for a control on somebody else's. Say it out loud
import { sleep, sfx, say, shuffle, pick, rand, setView, onInput, SPEED, did } from './game.js?v=12271139';
import { tell, quip, labelsOf } from './biggames.js?v=12271139';
import { emitter, plural, clamp } from './kit.js?v=12271139';
import { play } from './arena.js?v=12271139';
import { touchFor } from './batch8a.js?v=12271139';
import { CHARACTERS } from './content.js?v=12271139';
const colOf = (p) => (CHARACTERS.find((c) => c.id === p.char) || { color: '#999' }).color;
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));

// ---------------------------------------------------------------- CATCH OF THE DAY
// The tank is 870 wide and 300 deep. A boat each along the top. The phone sends
//   { act: 'cast', dx, dy }   where to drop the hook, from your boat          { act: 'reel', on }   holding REEL or not
// and gets { fi: { st, hook, tension, pull, blips, lines } } a few times a second: what is under your own boat.
export const TANK = { W: 870, D: 300, RANGE: 190, DUR: 115000, SHARK: 30000 };
export const FISH = [{ name: 'MINNOW', pts: 1, r: 11, sp: 62, pull: 0.65 }, { name: 'BASS', pts: 2, r: 15, sp: 46, pull: 0.95 }, { name: 'TUNA', pts: 3, r: 20, sp: 36, pull: 1.3 }, { name: 'OLD BOOT', pts: 0, r: 13, sp: 12, pull: 0.4 }, { name: 'THE SHARK', pts: 5, r: 36, sp: 52, pull: 1.75 }];
const cross = (a, b, c, e) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, e) && o(c, e, a) !== o(c, e, b); };
const fish = {
  id: 'fish', name: 'CATCH OF THE DAY', tag: 'FISHING', color: '#3fb0a8', min: 1, duel: true, big: true, ring: true,
  desc: ['Drag in the water on your phone to cast. When a fish bites, hold REEL.', 'When the line goes red, let go or it snaps. Cast across a rival\'s line to cut it. A shark comes at the end.'],
  async run(d, ps, o) {
    const { W, D, RANGE, DUR } = TANK, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), caught = zero(ps), P = d.pl = {};
    const F = d.fish = [], spawn = (k, loose) => { const dir = Math.random() < 0.5 ? 1 : -1, f = { id: F.length ? Math.max(...F.map((q) => q.id)) + 1 : 0, k, x: loose ? loose[0] : dir > 0 ? -30 : W + 30, y: loose ? loose[1] : 60 + Math.random() * (D - 90), dir, by: null, ph: Math.random() * 6, pull: false, pt: 1 + Math.random(), loose: loose ? 5 : 0 }; F.push(f); return f; };
    Object.assign(d, { lobby: !!o.lobby, left: DUR, duration: DUR, now: 0, shark: false });
    ps.forEach((p, i) => { P[p.id] = { bx: (W * (i + 0.5)) / n, hook: null, st: 'idle', fish: null, tension: 0, reel: false, snapAt: -9, ai: p.bot ? { t: 1 + Math.random() * 2, sk: 0.5 + Math.random() * 0.5, lag: 0 } : null }; });
    for (let i = 0; i < 7 + n * 2; i++) { const f = spawn(i % 9 === 8 ? 3 : i % 3 === 2 ? 2 : i % 3); f.x = Math.random() * W; }
    touchFor(ps, o, 'CATCH OF THE DAY', 'rod', (p) => ({ range: RANGE, depth: D, kinds: FISH.map((k) => [k.name, k.r, k.pts]), status: o.lobby ? '' : 'Drag in the water to cast.' }));
    onInput((p, m) => { const s = P[p.id]; if (!s || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p);
      if (m.act === 'cast' && s.st === 'idle') cast(p, clamp(Number(m.dx) || 0, -RANGE, RANGE), clamp(Number(m.dy) || 100, 30, D - 10)); else if (m.act === 'reel') s.reel = !!m.on; });
    const cast = (p, dx, dy) => { const s = P[p.id]; s.hook = { x: s.bx, y: 0, tx: clamp(s.bx + dx, 8, W - 8), ty: dy }; s.st = 'sink'; s.tension = 0; emit('cast', { pid: p.id }); sfx('swish'); };
    const lose = (p, why) => { const s = P[p.id], f = F.find((q) => q.id === s.fish); if (f) { f.by = null; if (why === 'cut') { f.loose = 5; } } s.st = 'idle'; s.hook = null; s.fish = null; s.tension = 0; s.snapAt = d.now; };
    const land = (p) => { const s = P[p.id], f = F.find((q) => q.id === s.fish); if (!f) { s.st = 'idle'; s.hook = null; return; } const K = FISH[f.k], v = K.pts + (f.wasLoose ? 1 : 0); if (!o.lobby) pts[p.id] += v; caught[p.id]++; emit('catch', { pid: p.id, k: f.k, v }); did(p, 'CAUGHT ONE'); sfx(f.k === 3 ? 'aww' : 'coin'); if (f.k === 4) { sfx('fanfare'); if (!o.lobby) quip(`${p.name} landed the shark!`); }
      tell(p, { msg: f.k === 3 ? 'An old boot. Nothing.' : `${K.name}! +${v}`, buzz: [40, 40, 80], glow: '#7dff8a' }); F.splice(F.indexOf(f), 1); if (f.k < 4) spawn(rand(10) === 0 ? 3 : rand(3)); s.st = 'idle'; s.hook = null; s.fish = null; s.tension = 0; };
    let now = 0, sendT = 0, shark = null;
    await play(o, DUR, (dt, el) => {
      now = el; d.now = el; d.left = DUR - el;
      if (!shark && !o.lobby && d.left < TANK.SHARK) { shark = spawn(4); shark.y = 170; d.shark = true; emit('shark'); sfx('haunt'); say('The prop shark got loose again. It likes slow reelers.'); }
      for (const f of F) { const K = FISH[f.k]; f.ph += dt; if (f.loose > 0) { f.loose -= dt; f.wasLoose = true; if (f.loose <= 0) f.wasLoose = false; }
        if (f.by == null) { f.x += f.dir * K.sp * (f.loose > 0 ? 0.25 : 1) * dt; f.y = clamp(f.y + Math.sin(f.ph * 1.3) * 12 * dt, 40, D - 16); if (f.x < -40) f.dir = 1; if (f.x > W + 40) f.dir = -1; }
        else { f.pt -= dt; if (f.pt <= 0) { f.pull = !f.pull; f.pt = f.pull ? 0.7 + Math.random() * 0.7 : 1.1 + Math.random() * 1.4; const owner = ps.find((p) => p.id === f.by); if (owner && f.pull) tell(owner, { buzz: 25 }); } } }
      // the shark eats hooked fish that are still far down
      if (shark && shark.by == null) for (const p of ps) { const s = P[p.id]; if (s.st !== 'fight' || s.fish === shark.id) continue; if (Math.hypot(s.hook.x - shark.x, s.hook.y - shark.y) < 44) { const f = F.find((q) => q.id === s.fish); if (f) { F.splice(F.indexOf(f), 1); spawn(rand(3)); } emit('eaten', { x: s.hook.x, y: s.hook.y, pid: p.id }); sfx('gulp'); tell(p, { msg: 'The shark ate it!', buzz: [80, 40, 80], flash: '#d9463b' }); s.fish = null; lose(p, 'eaten'); } }
      for (const p of ps) {
        const s = P[p.id], h = s.hook, ai = s.ai;
        if (ai) { ai.t -= dt; if (s.st === 'idle' && ai.t <= 0) { const near = F.filter((f) => f.by == null && Math.abs(f.x - s.bx) < RANGE - 20).sort((a, b) => FISH[b.k].pts - FISH[a.k].pts + (Math.random() - 0.5) * 2)[0]; if (near) cast(p, near.x + near.dir * 30 - s.bx + (Math.random() - 0.5) * 40 * (1.2 - ai.sk), near.y); ai.t = 1 + Math.random() * 2; }
          if (s.st === 'wait') { s.reel = ai.t <= -4; if (s.reel) ai.t = 0.5; } if (s.st === 'fight') { const f = F.find((q) => q.id === s.fish); ai.lag -= dt; if (f && ai.lag <= 0) { const want = !f.pull || Math.random() > ai.sk; if (want !== s.reel) { s.reel = want; ai.lag = 0.18 + (1 - ai.sk) * 0.45; } } } }
        if (!h) continue;
        if (s.st === 'sink') { const dx = h.tx - h.x, dy = h.ty - h.y, l = Math.hypot(dx, dy), step = 300 * dt; if (l <= step) { h.x = h.tx; h.y = h.ty; s.st = 'wait'; if (ai) ai.t = 0;
              for (const q of ps) { const r = P[q.id]; if (q === p || r.st !== 'fight' || !r.hook) continue; if (cross([s.bx, 0], [h.x, h.y], [r.bx, 0], [r.hook.x, r.hook.y])) { const f = F.find((z) => z.id === r.fish); emit('cut', { x: (h.x + r.hook.x) / 2, y: (h.y + r.hook.y) / 2, from: p.id, to: q.id }); sfx('slam'); lose(q, 'cut'); if (f) { f.loose = 5; f.wasLoose = true; } tell(q, { msg: `${p.name} cut your line!`, buzz: [80, 40, 80], flash: '#d9463b' }); tell(p, { msg: `You cut ${q.name}'s line. Their fish is loose.` }); } } }
          else { h.x += (dx / l) * step; h.y += (dy / l) * step; } }
        else if (s.st === 'wait') { if (s.reel) { h.y -= 230 * dt; h.x += (s.bx - h.x) * dt * 2; if (h.y <= 6) { s.st = 'idle'; s.hook = null; } }
          else { const f = F.find((q) => q.by == null && Math.hypot(q.x - h.x, q.y - h.y) < FISH[q.k].r + 13); if (f && Math.random() < dt * (f.k === 4 ? 1.5 : 4)) { f.by = p.id; f.pull = false; f.pt = 0.9 + Math.random(); s.st = 'fight'; s.fish = f.id; s.tension = 0.15; emit('bite', { pid: p.id }); sfx('pop'); tell(p, { msg: 'BITE! Hold REEL.', buzz: [40, 30, 40], glow: '#ffe08a' }); } } }
        else if (s.st === 'fight') { const f = F.find((q) => q.id === s.fish); if (!f) { s.st = 'idle'; s.hook = null; continue; } const K = FISH[f.k];
          if (s.reel) { if (f.pull) s.tension += 0.95 * K.pull * dt; else { s.tension = Math.max(0, s.tension - 0.25 * dt); h.y -= (95 / K.pull) * dt; h.x += (s.bx - h.x) * dt * 0.8; } }
          else { s.tension = Math.max(0, s.tension - 0.7 * dt); if (f.pull) { h.y = Math.min(D - 14, h.y + 34 * K.pull * dt); h.x = clamp(h.x + f.dir * 30 * dt, 8, W - 8); } }
          f.x = h.x; f.y = h.y;
          if (s.tension >= 1) { emit('snap', { pid: p.id, x: h.x, y: h.y }); sfx('bad'); tell(p, { msg: 'SNAP! Ease off when it goes red.', buzz: [100, 40, 100], flash: '#d9463b' }); lose(p, 'snap'); }
          else if (h.y <= 10) land(p); }
      }
      sendT -= dt; if (sendT <= 0) { sendT = 0.13; for (const p of ps) { if (p.bot) continue; const s = P[p.id], f = s.fish != null ? F.find((q) => q.id === s.fish) : null;
        tell(p, { fi: { st: s.st, hook: s.hook ? [Math.round(s.hook.x - s.bx), Math.round(s.hook.y)] : null, tension: Math.round(s.tension * 100) / 100, pull: !!(f && f.pull), k: f ? f.k : -1,
          blips: F.filter((q) => Math.abs(q.x - s.bx) < RANGE + 30 && q.id !== s.fish).map((q) => [Math.round(q.x - s.bx), Math.round(q.y), q.k, q.dir, q.by != null ? 1 : q.loose > 0 ? 2 : 0]),
          lines: ps.filter((q) => q !== p && P[q.id].hook && Math.abs(P[q.id].hook.x - s.bx) < RANGE + 60).map((q) => [Math.round(P[q.id].bx - s.bx), Math.round(P[q.id].hook.x - s.bx), Math.round(P[q.id].hook.y), colOf(q), P[q.id].st === 'fight' ? 1 : 0]) } }); } }
      return false;
    });
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(caught[p.id], 'catch').replace('catchs', 'catches')}`) };
  },
};

// ---------------------------------------------------------------- LIVE ON AIR
// Every phone is a desk with a few controls. Every player has an order for a control on some desk.
// The phone sends { act: 'set', i, v }. A finished order pays the caller 2 and the doer 1.
// A bot calls its orders in a speech bubble on the TV, so a person can still do them.
export const AIR = { SEG: 36000, SEGS: 3, TIME: [13000, 10500, 8500], UP: 3, DOWN: 10, START: 60 };
export const CONTROLS = [
  ['KEY LIGHT', 'lights', 'tog'], ['SPOTLIGHT', 'lights', 'tog'], ['FOG', 'lights', 'lvl'], ['DISCO BALL', 'lights', 'tog'], ['CONFETTI', 'lights', 'btn'], ['HOUSE LIGHTS', 'lights', 'lvl'], ['NEON SIGN', 'lights', 'tog'], ['STROBE', 'lights', 'dial'],
  ['MIC GAIN', 'sound', 'lvl'], ['LAUGH TRACK', 'sound', 'btn'], ['APPLAUSE', 'sound', 'btn'], ['REVERB', 'sound', 'lvl'], ['DRUM ROLL', 'sound', 'btn'], ['THEME TUNE', 'sound', 'tog'], ['BLEEP', 'sound', 'btn'], ['AIR HORN', 'sound', 'btn'],
  ['CAMERA', 'camera', 'dial'], ['ZOOM', 'camera', 'lvl'], ['TILT', 'camera', 'lvl'], ['FOCUS', 'camera', 'lvl'], ['CRANE', 'camera', 'tog'], ['CLOSE-UP', 'camera', 'btn'], ['WIDE SHOT', 'camera', 'btn'], ['DOLLY', 'camera', 'dial'],
  ['PROMPTER', 'words', 'lvl'], ['CUE CARDS', 'words', 'btn'], ['SUBTITLES', 'words', 'tog'], ['CREDITS', 'words', 'tog'], ['TICKER', 'words', 'dial'], ['SPONSOR', 'words', 'btn'], ['WEATHER MAP', 'words', 'tog'], ['LOWER THIRD', 'words', 'tog'],
];
const orderText = (c, v) => (c.type === 'tog' ? `TURN ${v ? 'ON' : 'OFF'} THE ${c.name}` : c.type === 'btn' ? `HIT ${c.name}` : c.type === 'dial' ? `SWITCH ${c.name} TO ${v}` : `SET ${c.name} TO ${v}`);
const air = {
  id: 'air', name: 'LIVE ON AIR', tag: 'TALK', color: '#d9463b', min: 2, big: true,
  desc: ['Hosto is live. Your phone is a control desk. An order appears for a control on somebody else\'s desk.', 'SAY IT OUT LOUD. Do what you hear. Miss too many and the show is cancelled.'],
  async run(d, ps, o) {
    const n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), done = zero(ps), P = d.pl = {}, per = n <= 3 ? 6 : 4;
    Object.assign(d, { lobby: !!o.lobby, seg: 0, segs: AIR.SEGS, left: AIR.SEG, duration: AIR.SEG, now: 0, ratings: AIR.START, hist: [AIR.START], fault: {}, cancelled: false, phase: 'air', C: [] });
    for (const p of ps) P[p.id] = { ord: null, wait: 0.5 + Math.random() * 2, bot: !!p.bot };
    let C = [], now = 0, histT = 0, seg = 0;
    const deal = () => { const pool = shuffle(CONTROLS).slice(0, per * n); C = d.C = pool.map(([name, cat, type], i) => ({ name, cat, type, v: type === 'tog' ? rand(2) : type === 'btn' ? 0 : type === 'dial' ? 1 + rand(3) : 1 + rand(5), owner: ps[i % n].id, slot: Math.floor(i / n), pressAt: -9 }));
      for (const p of ps) { P[p.id].ord = null; P[p.id].wait = 0.6 + Math.random() * 1.6; setView(p, { screen: 'touch', app: 'desk', title: 'LIVE ON AIR', ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, ctrls: C.filter((c) => c.owner === p.id).map((c) => [c.name, c.type, c.v, c.cat]), status: '' }); } };
    const newOrder = (p) => { const s = P[p.id], busy = new Set(ps.map((q) => P[q.id].ord && P[q.id].ord.c)), mine = C.filter((c) => c.owner === p.id), others = C.filter((c) => c.owner !== p.id && !busy.has(c));
      const c = n > 1 && others.length && Math.random() < 0.85 ? pick(others) : pick(mine.filter((q) => !busy.has(q)).concat(others)); if (!c) return;
      const v = c.type === 'tog' ? 1 - c.v : c.type === 'btn' ? 1 : c.type === 'dial' ? pick([1, 2, 3].filter((q) => q !== c.v)) : pick([1, 2, 3, 4, 5].filter((q) => q !== c.v)), ms = (o.lobby ? 20000 : AIR.TIME[seg]) + (n >= 6 ? 1500 : 0);
      s.ord = { c, v, text: orderText(c, v), at: now, ms, botAt: null }; const owner = ps.find((q) => q.id === c.owner); if (owner && owner.bot) s.ord.botAt = now + 1800 + Math.random() * 3200;
      tell(p, { ord: { text: s.ord.text, ms: ms * SPEED } }); emit('call', { pid: p.id }); };
    const finish = (p, doer) => { const s = P[p.id], c = s.ord.c; if (!o.lobby) { pts[p.id] += 2; if (doer !== p) pts[doer.id] += 1; d.ratings = Math.min(100, d.ratings + AIR.UP); } done[p.id]++; emit('done', { from: p.id, to: doer.id, cat: c.cat, name: c.name }); did(p, 'CALLED ONE OUT'); if (doer !== p) did(doer, 'HEARD ONE'); sfx('coin');
      tell(p, { ord: null, ok: 1, msg: doer === p ? 'Done. +2' : `${doer.name} did it. +2`, buzz: 30 }); if (doer !== p) tell(doer, { ok: 1, msg: `That was for ${p.name}. +1`, buzz: 20 }); s.ord = null; s.wait = 0.9 + Math.random() * 1.2; };
    const setCtl = (doer, c, v) => { c.v = c.type === 'btn' ? 0 : v; c.pressAt = now; emit('set', { cat: c.cat, pid: doer.id }); for (const p of ps) { const q = P[p.id].ord; if (q && q.c === c && (c.type === 'btn' || q.v === v)) finish(p, doer); } };
    onInput((p, m) => { if (!P[p.id] || m.type !== 'g') return; if (m.rdy && o.ready) o.ready(p); if (m.act === 'set' && d.phase === 'air') { const c = C.filter((q) => q.owner === p.id)[m.i | 0]; if (c) setCtl(p, c, c.type === 'tog' ? (m.v ? 1 : 0) : c.type === 'btn' ? 1 : clamp(m.v | 0, 1, c.type === 'dial' ? 3 : 5)); } });
    for (seg = 0; seg < (o.lobby ? 1 : AIR.SEGS); seg++) {
      d.seg = seg; d.phase = 'air'; deal(); now = 0;
      if (!o.lobby) say(seg === 0 ? "We're live! Read your order out loud, somebody else has the switch." : seg === 1 ? "We're back, and they want it faster." : 'Just hold it together for one more segment.');
      await play(o, AIR.SEG, (dt, el) => {
        now = el; d.now = el; d.left = AIR.SEG - el;
        histT -= dt; if (histT <= 0) { histT = 1; d.hist.push(d.ratings); if (d.hist.length > 120) d.hist.shift(); }
        for (const p of ps) { const s = P[p.id];
          if (!s.ord) { s.wait -= dt; if (s.wait <= 0) newOrder(p); continue; }
          const q = s.ord; if (q.botAt != null && now >= q.botAt) { const owner = ps.find((z) => z.id === q.c.owner); if (owner) { setCtl(owner, q.c, q.v); continue; } }
          if (now - q.at > q.ms) { if (!o.lobby) { d.ratings = Math.max(0, d.ratings - AIR.DOWN); d.fault[q.c.cat] = now + 6000; } emit('miss', { pid: p.id, cat: q.c.cat, name: q.c.name }); sfx('bad'); tell(p, { ord: null, bad: 1, msg: 'Too slow. The show slips.', buzz: [60, 40, 60] }); s.ord = null; s.wait = 0.8 + Math.random(); } }
        if (!o.lobby && d.ratings <= 0) { d.cancelled = true; return true; }
        return false;
      });
      if (o.lobby || d.cancelled) break;
      d.phase = 'break'; for (const p of ps) { tell(p, { ord: null, off: 1, msg: 'Commercial break.' }); P[p.id].ord = null; } sfx('whistle'); if (seg < AIR.SEGS - 1) { say('Clear! Everybody swap desks while the ads run.'); await sleep(3200, true); }
    }
    if (d.cancelled) { d.phase = 'cancelled'; for (const p of ps) { pts[p.id] = Math.floor(pts[p.id] / 2); tell(p, { ord: null, off: 1, msg: 'CANCELLED. Scores halved.' }); } emit('cancel'); sfx('sad'); say("Zero viewers. We're cancelled, and so is half your score."); await sleep(3800, true); }
    else if (!o.lobby) { d.phase = 'wrap'; emit('wrap'); sfx('fanfare'); say(d.ratings > 70 ? 'They loved it! I can\'t think why.' : 'I think we got away with that.'); await sleep(2600, true); }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(done[p.id], 'order')} called`) };
  },
};
export const BATCH8B = [fish, air];
