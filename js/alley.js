// BLOB ALLEY (it was Human Bowling): one player bowls, everyone else is a pin. tv_alley.js draws it,
// alley_view.js is the lane from behind the ball (the bowler's phone, and the monitor over the lane).
//   the bowler   stick left and right to line up. Hold THROW for power and let go. Then the stick bends the ball
//   the pins     waddle about the pin deck with the stick. HOP jumps over the ball, once a ball
// Wooden pins fill the rest of the triangle. Anything knocked over can knock its neighbours over.
// The bowler scores 2 a pin, and 4 more for a strike. A blob that is still standing when the ball is gone scores 1.
// Everyone bowls one frame: two balls, or one ball when six or more play, so nobody waits long.
import { tick, sleep, sfx, say, setView, onInput, shuffle, SPEED } from './game.js?v=12221634';
import { tell, labelsOf } from './biggames.js?v=12221634';
import { clamp, emitter, wires, plural } from './kit.js?v=12221634';

export const ALLEY = { X0: 120, X1: 868, CY: 404, HW: 96, DX0: 600, DX1: 846, BR: 22, PR: 17, FOUL: 150 };
const SPOTS = [[0, 0], [1, -0.5], [1, 0.5], [2, -1], [2, 0], [2, 1], [3, -1.5], [3, -0.5], [3, 0.5], [3, 1.5]];

const alley = {
  id: 'alley', name: 'BLOB ALLEY', tag: '1 VS ALL', color: '#e86fa8', min: 2, big: true,
  desc: ['One player bowls. Everyone else is a pin on the lane, and can waddle and hop.', 'Bowler: 2 a pin. Pins: 1 for every ball you are still standing after. Everyone bowls once.'],
  async run(d, ps, o) {
    const { X0, X1, CY, HW, DX0, DX1, BR, PR, FOUL } = ALLEY, n = ps.length, emit = emitter(d), I = wires(ps, onInput, o);
    const balls = n >= 6 ? 1 : 2, order = shuffle(ps), frames = o.lobby ? 99 : n, pts = d.pts = Object.fromEntries(ps.map((p) => [p.id, 0])), downBy = Object.fromEntries(ps.map((p) => [p.id, 0])), stood = Object.fromEntries(ps.map((p) => [p.id, 0]));
    Object.assign(d, { lobby: !!o.lobby, frame: 0, frames: o.lobby ? 0 : n, ballNo: 1, balls, phase: 'aim', bowler: null, ball: null, pins: [], aim: { y: CY, pow: 0, hold: false, t: 0 }, now: 0, last: null });
    let now = 0;
    const padFor = (p, bowler) => setView(p, bowler
      ? { screen: 'pad', title: 'BLOB ALLEY', hud: 'bowl', stick: 'AIM, THEN BEND IT', btns: [['THROW', '#e86fa8']], ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, status: 'You bowl. Hold THROW, let go.' }
      : { screen: 'pad', title: 'BLOB ALLEY', stick: 'WADDLE', btns: [['HOP', '#4a8fd1']], ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, status: 'You are a pin. Dodge the ball.', sub: 'HOP jumps the ball. Once a ball.' });
    const rack = (bowler) => { // a fresh triangle: the blobs take spots at random, wood fills the rest
      const size = n - 1 > 6 ? 10 : 6, spots = shuffle(SPOTS.slice(0, size)), blobs = ps.filter((p) => p !== bowler);
      d.pins = spots.map(([r, c], i) => ({ id: blobs[i] ? blobs[i].id : null, x: DX0 + 60 + r * 46, y: CY + c * 50, down: false, vx: 0, vy: 0, hop: 0, hopped: false, fly: 0, rot: 0, k: i, ai: blobs[i] && blobs[i].bot ? { t: 0, jx: 0, jy: 0, hopAt: Math.random() } : null }));
    };
    const cast2 = (bowler) => { if (!bowler.bot) tell(bowler, { h: { ph: d.phase, aim: Math.round(d.aim.y - CY), pow: Math.round(d.aim.pow * 100), ball: d.ball ? [Math.round(d.ball.x), Math.round(d.ball.y - CY)] : null, pins: d.pins.map((q) => [Math.round(q.x), Math.round(q.y - CY), q.down ? 1 : 0, q.id ? ps.findIndex((z) => z.id === q.id) : -1, q.hop > 0 ? 1 : 0]), chars: ps.map((z) => z.char), no: d.ballNo, of: balls } }); };

    for (let f = 0; f < frames; f++) {
      const bowler = order[f % n]; d.frame = f + 1; d.bowler = bowler.id; rack(bowler);
      for (const p of ps) { padFor(p, p === bowler); I.$clear(p); tell(p, { off: 0, tag: p === bowler ? { text: 'YOU BOWL', c: '#e86fa8' } : { text: 'YOU ARE A PIN', c: '#4a8fd1' } }); }
      if (!o.lobby) say(`${bowler.name} bowls.`);
      emit('frame', { pid: bowler.id });
      for (let b = 1; b <= balls; b++) {
        Object.assign(d, { ballNo: b, phase: 'aim', ball: null }); d.aim = { y: CY, pow: 0, hold: false, t: 0 };
        for (const q of d.pins) { q.hopped = false; q.hop = 0; }
        for (const p of ps) if (p !== bowler) { const q = d.pins.find((z) => z.id === p.id); tell(p, { off: q && q.down ? 1 : 0, msg: q && q.down ? 'You are down. Next ball you are back.' : 'Dodge the ball.', dim: [0] }); }
        const ai = bowler.bot ? { t: 1.2 + Math.random() * 1.5, y: 0, pw: 0.55 + Math.random() * 0.4, bend: (Math.random() - 0.5) * 1.6 } : null;
        if (ai) { const up = d.pins.filter((q) => !q.down); ai.y = (up.length ? up[Math.floor(Math.random() * up.length)].y : CY) + (Math.random() - 0.5) * 50; }
        let done = false, settle = 0, lastCast = -1, hits = 0;
        const knock = (q, vx, vy, by, depth) => {
          if (q.down) return; q.down = true; q.vx = vx; q.vy = vy; q.fly = 0.9; hits++;
          emit('pin', { x: q.x, y: q.y, id: q.id, depth }); sfx(depth ? 'thud' : 'smash');
          if (q.id) { const p = ps.find((z) => z.id === q.id); tell(p, { off: 1, buzz: [80, 40, 80], flash: '#d9463b', msg: 'KNOCKED DOWN!' }); }
          if (!o.lobby) { pts[by.id] += 2; downBy[by.id]++; }
        };
        const step = (dt) => {
          now += dt * 1000; d.now = now; const A = d.aim, B = d.ball, inp = I[bowler.id];
          // ---- the bowler
          if (d.phase === 'aim') {
            A.t += dt; let ix = 0, hold = false;
            if (ai) { ai.t -= dt; ix = clamp((ai.y - A.y) / 30, -1, 1); hold = ai.t < 0.9 && ai.t > 0.9 - ai.pw * 1.1; if (ai.t <= 0.9 - ai.pw * 1.1 - 0.02) hold = false; }
            else { ix = inp.x; hold = !!(inp.b & 1); I.$hit(bowler); }
            A.y = clamp(A.y + ix * 150 * dt, CY - HW + BR, CY + HW - BR);
            if (hold) { A.hold = true; A.pow = Math.min(1, A.pow + dt * 0.9); }
            const let2 = A.hold && !hold, late = A.t > 7;
            if (let2 || late || (A.hold && A.pow >= 1)) { // away it goes
              const pw = late && !A.hold ? 0.5 : Math.max(0.25, A.pow), sp = 330 + pw * 300;
              d.ball = { x: FOUL, y: A.y, vx: sp, vy: 0, rot: 0, gutter: false, bend: 0 }; d.phase = 'roll'; emit('throw', { pw }); sfx('whoosh'); sfx('roll');
              tell(bowler, { msg: 'Now bend it with the stick.', buzz: 30 });
              for (const p of ps) if (p !== bowler) tell(p, { dim: [0] });
            }
          } else if (d.phase === 'roll' && B) {
            const ix = ai ? ai.bend * (B.x > 300 ? 1 : 0) : inp.x;
            if (!B.gutter) { B.vy += ix * 260 * dt; B.bend = ix; }
            B.x += B.vx * dt; B.y += B.vy * dt; B.rot += B.vx * dt / BR;
            if (!B.gutter && Math.abs(B.y - CY) > HW - 4) { B.gutter = true; B.vy = 0; B.y = CY + Math.sign(B.y - CY) * (HW + 10); emit('gutter', { x: B.x, y: B.y }); sfx('bad'); tell(bowler, { msg: 'In the gutter.', buzz: 120 }); }
            if (!B.gutter) for (const q of d.pins) { if (q.down || q.hop > 0.08) continue; const dx = q.x - B.x, dy = q.y - B.y, dd = Math.hypot(dx, dy); if (dd < BR + PR) { knock(q, B.vx * 0.7 + dx / dd * 140, dy / dd * 260 + B.vy * 0.5, bowler, 0); B.vx *= 0.93; B.vy -= dy / dd * 40; } }
            if (B.x > X1 + 40) { d.phase = 'settle'; settle = 1.5; d.ball = null; emit('gone'); }
          } else if (d.phase === 'settle') { settle -= dt; if (settle <= 0) done = true; }
          // ---- the pins
          for (const q of d.pins) {
            if (q.down) { if (q.fly > 0) { q.fly -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 14; q.vx *= Math.exp(-2.4 * dt); q.vy *= Math.exp(-2.4 * dt); for (const r of d.pins) if (!r.down && r.hop <= 0.08 && Math.hypot(r.x - q.x, r.y - q.y) < PR * 1.9 && q.fly > 0.3) knock(r, q.vx * 0.7, q.vy * 0.7 + (r.y - q.y) * 3, bowler, 1); } continue; }
            if (!q.id) continue;
            const p = ps.find((z) => z.id === q.id); let ix = 0, iy = 0, press = false;
            if (q.ai) { const a2 = q.ai; a2.t -= dt; if (a2.t <= 0) { a2.t = 0.4 + Math.random() * 0.5; a2.jx = Math.random() - 0.5; a2.jy = Math.random() - 0.5; } ix = a2.jx; iy = a2.jy; if (B && !B.gutter) { const eta = (q.x - B.x) / Math.max(60, B.vx), py = B.y + B.vy * eta; if (eta > 0 && eta < 1.2 && Math.abs(py - q.y) < 60) iy = q.y >= py ? 1 : -1; if (eta > 0 && eta < 0.2 && Math.abs(py - q.y) < 36 && !q.hopped && a2.hopAt < 0.45) press = true; } }
            else { const inp2 = I[p.id]; ix = inp2.x; iy = inp2.y; press = I.$hit(p) >= 0; }
            if (press && !q.hopped && q.hop <= 0) { q.hop = 0.6; q.hopped = true; sfx('hop'); emit('hop', { x: q.x, y: q.y }); tell(p, { dim: [1], buzz: 20, msg: 'Hopped. That was your one.' }); }
            if (q.hop > 0) q.hop -= dt;
            const sp = q.hop > 0 ? 30 : 62; q.x = clamp(q.x + ix * sp * dt, DX0 + PR, DX1 - PR); q.y = clamp(q.y + iy * sp * dt, CY - HW + PR, CY + HW - PR);
          }
          for (let i = 0; i < d.pins.length; i++) for (let j = i + 1; j < d.pins.length; j++) { const a = d.pins[i], c = d.pins[j]; if (a.down || c.down) continue; const dx = c.x - a.x, dy = c.y - a.y, dd = Math.hypot(dx, dy); if (dd < PR * 2 && dd > 0.01) { const k = (PR * 2 - dd) / 2 / dd; if (a.id) { a.x -= dx * k; a.y -= dy * k; } if (c.id) { c.x += dx * k; c.y += dy * k; } } }
          if (now - lastCast > 80) { lastCast = now; cast2(bowler); }
        };
        await tick(30000, (dt) => { for (let left = dt; left > 1e-6; left -= 0.02) step(Math.min(0.02, left)); return done || (o.lobby && o.done()); }, 16);
        if (o.lobby && o.done()) { onInput(null); return { scores: pts, labels: {} }; }
        // ---- who is still up
        const up = d.pins.filter((q) => !q.down), strike = !up.length;
        for (const q of up) if (q.id && !o.lobby) { pts[q.id] += 1; stood[q.id]++; const p = ps.find((z) => z.id === q.id); tell(p, { buzz: 30, flash: '#5bb04a', msg: 'Still standing. +1' }); }
        if (strike && !o.lobby) pts[bowler.id] += 4;
        d.last = { hits, strike, gutter: hits === 0 }; emit('count', { hits, strike }); sfx(strike ? 'fanfare' : hits ? 'clap' : 'aww');
        if (!o.lobby) say(strike ? `STRIKE! ${bowler.name} clears the deck.` : hits ? `${hits} down.` : 'Nothing. The pins say thank you.');
        tell(bowler, { msg: strike ? 'STRIKE! +4' : `${hits} down. +${hits * 2}`, buzz: strike ? [60, 40, 120] : 30 });
        await sleep(strike ? 2600 : 1700);
        if (strike) break;
      }
    }
    onInput(null);
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}: ${downBy[p.id]} knocked down, stood ${stood[p.id]}`) };
  },
};
export const ALLEY_GAMES = [alley];
