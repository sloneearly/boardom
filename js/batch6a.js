// Production batch 2, first half (tv_batch6a.js draws these). The TV runs the game and every phone is a pad.
//   PAPARAZZI          one photographer, six frames of film, and Zimblort on the red carpet. Everyone else photobombs
//   RUNAWAY TRAM       on the roof of the studio tour tram. Jump the signs, duck the beams, shove. Cars break off
//   HOSTO'S TURNTABLE  two bars sweep a round stage: jump the red one, duck the blue one. Then the floor goes
import { sleep, sfx, say, shuffle, did } from './game.js?v=12270115';
import { tell, quip, labelsOf } from './biggames.js?v=12270115';
import { emitter, wrapPi, plural } from './kit.js?v=12270115';
import { AR, padsFor, push, keepIn, apart, dist, toward, play, jitter, clamp } from './arena.js?v=12270115';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));

// ---------------------------------------------------------------- PAPARAZZI
// Slone: "needs a different premise from Slaparazzi. Can keep getting into frame in time for something."
// So: one player holds the camera and wants Zimblort alone. Everyone else wants to be in the picture.
// The shutter takes a moment to fire and everybody sees it charging. Every photo is kept and shown at the end.
export const PAPZ = { FW: 230, FH: 156, R: 21, FILM: 6, CHARGE: 0.75 };
const papz = {
  id: 'papz', name: 'PAPARAZZI', tag: '1 VS ALL', color: '#e86fa8', min: 2, big: true,
  desc: ['One player is the photographer: get Zimblort in the picture, alone. Six photos.', 'Everyone else: be in the picture when the flash goes. Then somebody else takes the camera.'],
  async run(d, ps, o) {
    const { FW, FH, R, FILM, CHARGE } = PAPZ, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), P = d.pl = {};
    const order = shuffle(ps), rounds = o.lobby ? 99 : Math.min(n, n <= 3 ? n : 4), roundMs = 34000;
    const I = padsFor(ps, o, 'PAPARAZZI', [['GO', '#e86fa8']]);
    Object.assign(d, { lobby: !!o.lobby, round: 0, rounds: o.lobby ? 0 : rounds, cam: null, frame: { x: AR.CX, y: AR.CY, charge: 0, cool: 0 }, zim: { x: AR.CX, y: AR.CY, tx: AR.CX, ty: AR.CY, t: 0 }, film: FILM, photos: [], left: roundMs, duration: roundMs, flashAt: -9, now: 0, show: null });
    ps.forEach((p, i) => { P[p.id] = { x: AR.X0 + 80 + (i % 4) * 220, y: AR.Y0 + 80 + Math.floor(i / 4) * 240, vx: 0, vy: 0, fx: 1, fy: 0, cd: 0, dash: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    let now = 0;
    const inFrame = (s) => Math.abs(s.x - d.frame.x) < FW / 2 && Math.abs(s.y - d.frame.y) < FH / 2;
    for (let r = 0; r < rounds; r++) {
      const cam = order[r % n]; d.round = r + 1; d.cam = cam.id; d.film = FILM; Object.assign(d.frame, { x: AR.CX, y: AR.CY, charge: 0, cool: 1 }); d.left = roundMs;
      for (const p of ps) { I.$view(p, p === cam ? { btns: [['SNAP', '#e86fa8']], stick: 'MOVE THE CAMERA', status: 'You hold the camera. Zimblort alone = 3.' } : { btns: [['DASH', '#4a8fd1']], stick: 'MOVE', status: 'Be in the picture when it flashes.' }); tell(p, { tag: p === cam ? { text: 'YOU ARE THE PHOTOGRAPHER', c: '#e86fa8' } : { text: 'PHOTOBOMB', c: '#4a8fd1' } }); I.$clear(p); }
      emit('cam', { pid: cam.id }); if (!o.lobby) say(`${cam.name} gets six photos.`);
      let t0 = now;
      await play(o, roundMs + 4000, (dt) => {
        now += dt * 1000; d.now = now; d.left = roundMs - (now - t0); const F = d.frame, Z = d.zim;
        // Zimblort strolls about the carpet, and does not like a crowd
        Z.t -= dt; if (Z.t <= 0 || Math.hypot(Z.tx - Z.x, Z.ty - Z.y) < 12) { Z.t = 1.5 + Math.random() * 2.5; Z.tx = AR.X0 + 90 + Math.random() * (AR.W - 180); Z.ty = AR.Y0 + 70 + Math.random() * (AR.H - 140); }
        { const [ax, ay] = toward(Z, Z.tx, Z.ty); Z.x += ax * 105 * dt; Z.y += ay * 105 * dt; }
        // the camera
        F.cool -= dt;
        if (F.charge > 0) { F.charge += dt; if (F.charge >= CHARGE) { // FLASH
          const who = ps.filter((p) => p !== cam && inFrame(P[p.id])), zim = inFrame(Z), clean = zim && !who.length, add = clean ? 3 : zim ? 1 : 0;
          F.charge = 0; F.cool = 1.1; d.film--; d.flashAt = now;
          if (o.lobby) { for (const p of who) did(p, 'IN THE PICTURE'); if (zim) did(cam, 'GOT ZIMBLORT'); }
          if (!o.lobby) { pts[cam.id] += add; for (const p of who) pts[p.id] += zim ? 2 : 1; }
          const shot = { cam: cam.id, zim, who: who.map((p) => p.id), clean, fx: F.x, fy: F.y, zx: Z.x - F.x, zy: Z.y - F.y, at: who.map((p) => [P[p.id].x - F.x, P[p.id].y - F.y]) }; d.photos.push(shot); if (d.photos.length > 24) d.photos.shift();
          emit('flash', { clean, zim, n: who.length, x: F.x, y: F.y }); sfx('smash'); sfx(clean ? 'clap' : who.length ? 'laugh' : 'aww');
          tell(cam, { msg: clean ? 'CLEAN SHOT! +3' : zim ? 'Photobombed. +1' : 'No Zimblort. Nothing.', buzz: clean ? [40, 40, 80] : 60 });
          for (const p of who) tell(p, { msg: zim ? 'In the picture with the star! +2' : 'In the picture. +1', buzz: 30, flash: '#fff' });
        } }
        const cs = P[cam.id]; let cx = 0, cy = 0, snap = false;
        if (cs.ai) { const [ax, ay, l] = toward(F, Z.x, Z.y); cx = l > 20 ? ax : 0; cy = l > 20 ? ay : 0; const crowd = ps.filter((p) => p !== cam && inFrame(P[p.id])).length; snap = inFrame(Z) && F.cool <= 0 && Math.random() < dt * (crowd ? 0.7 : 3); }
        else { cx = I[cam.id].x; cy = I[cam.id].y; snap = I.$hit(cam) >= 0; }
        const fs = F.charge > 0 ? 110 : 300; F.x = clamp(F.x + cx * fs * dt, AR.X0 + FW / 2, AR.X1 - FW / 2); F.y = clamp(F.y + cy * fs * dt, AR.Y0 + FH / 2, AR.Y1 - FH / 2);
        if (snap && F.charge <= 0 && F.cool <= 0 && d.film > 0) { F.charge = 0.001; emit('charge'); sfx('tick'); tell(cam, { cd: CHARGE + 1.1 }); }
        cs.x = F.x; cs.y = F.y; // the photographer is the frame
        // the photobombers
        for (const p of ps) {
          if (p === cam) continue; const s = P[p.id]; s.cd -= dt; s.dash -= dt; let ix = 0, iy = 0, press = false;
          if (s.ai) { jitter(s.ai, dt); const rush = F.charge > 0, tgt = rush ? F : Z, [ax, ay, l] = toward(s, tgt.x + s.ai.jx * (rush ? 120 : 420), tgt.y + s.ai.jy * (rush ? 90 : 300)); ix = l > 26 ? ax * (rush ? 1 : 0.6) : 0; iy = l > 26 ? ay * (rush ? 1 : 0.6) : 0; press = F.charge > 0 && l > 120 && s.cd <= 0 && Math.random() < dt * 4; }
          else { ix = I[p.id].x; iy = I[p.id].y; press = I.$hit(p) >= 0; }
          if (press && s.cd <= 0) { s.vx += s.fx * 420; s.vy += s.fy * 420; s.cd = 2; s.dash = 0.3; sfx('whoosh'); tell(p, { cd: 2 }); }
          push(s, ix, iy, 1500, 6.5, dt); keepIn(s, R);
        }
        const bs = ps.filter((p) => p !== cam); for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) apart(P[bs[i].id], P[bs[j].id], R);
        return d.film <= 0 && F.cool <= 0.2 || now - t0 > roundMs;
      });
      if (o.lobby) break;
      await sleep(900);
    }
    if (!o.lobby) { // the contact sheet: the best of what was shot
      d.show = { at: now, list: d.photos.slice().sort((a, b) => (b.clean ? 3 : 0) + b.who.length - (a.clean ? 3 : 0) - a.who.length).slice(0, 8) }; emit('sheet'); sfx('fanfare'); say('The pictures are back from the lab.');
      for (const p of ps) tell(p, { off: 1, msg: 'Look at the photos on the TV.' });
      await sleep(5200);
    }
    return { scores: pts, labels: labelsOf(ps, (p) => plural(pts[p.id], 'pt')) };
  },
};

// ---------------------------------------------------------------- RUNAWAY TRAM
// Side view. The roof is one long strip. Signs come at roof height (JUMP), beams come at head height (hold the
// stick DOWN). A hit knocks you toward the back. The back car breaks off every few seconds. Out = a pigeon.
export const TRAM = { Y: 452, CAR: 236, GAP: 14, R: 20, X0: 110 };
const tram = {
  id: 'tram', name: 'RUNAWAY TRAM', tag: 'SURVIVE', color: '#f0803a', min: 2, big: true,
  desc: ['You are on the roof of a runaway tram. JUMP the signs. Hold the stick DOWN to duck the beams.', 'SHOVE rivals toward the back. The back car breaks off. Last one on the roof wins the round.'],
  async run(d, ps, o) {
    const { Y, CAR, GAP, R, X0 } = TRAM, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), P = d.pl = {}, rounds = o.lobby ? 1 : n <= 4 ? 3 : 2;
    const I = padsFor(ps, o, 'RUNAWAY TRAM', [['JUMP', '#f0803a'], ['SHOVE', '#4a8fd1']], { stick: 'RUN. DOWN = DUCK' });
    Object.assign(d, { lobby: !!o.lobby, round: 0, rounds, cars: 3, drop: 0, obs: [], speed: 380, now: 0, outs: [], warn: null, left: 1, duration: 1 });
    let now = 0;
    for (let r = 1; r <= rounds; r++) {
      Object.assign(d, { round: r, cars: 3, drop: 0, obs: [], speed: 380, outs: [], warn: null });
      ps.forEach((p, i) => { P[p.id] = { x: X0 + 120 + (i + 0.5) * ((CAR * 3 - 240) / n), y: 0, vy: 0, vx: 0, f: 1, duck: false, stun: 0, cd: 0, out: 0, bird: { x: 475, cd: 1 }, ai: p.bot ? { t: 0, jx: 0, jy: 0, sk: 0.72 + Math.random() * 0.22 } : null }; I.$view(p); tell(p, { off: 0, msg: 'Round ' + r }); });
      let rT = 0, nextObs = 2.2, nextDrop = o.lobby ? 1e9 : 11, alive = n, place = 0, lone = 0;
      const right = () => X0 + d.cars * CAR, left0 = () => X0 + (3 - d.cars) * 0; // cars are dropped from the back (the left): the roof starts further right each time
      const backEdge = () => X0 + (3 - d.cars) * CAR;
      const outNow = (p, s, why) => { s.out = 1; alive--; if (!o.lobby) pts[p.id] += place++; d.outs.push(p.id); emit('off', { pid: p.id, x: s.x, why }); sfx('aww'); tell(p, { buzz: 200, flash: '#d9463b', msg: 'Off the tram. You are a pigeon now.', lab: ['DROP', 'DROP'] }); };
      await play(o, 90000, (dt) => {
        now += dt * 1000; d.now = now; rT += dt; d.speed = 380 + Math.min(300, rT * 9);
        if (d.cars === 1 && !o.lobby) { lone += dt; d.gust = Math.max(0, lone - 6) * 60; } else d.gust = 0; // one car left: the wind picks up until somebody goes
        // what is coming down the line
        nextObs -= dt; if (nextObs <= 0) { const kind = Math.random() < 0.5 ? 'sign' : 'beam'; d.obs.push({ kind, x: 1150, hit: {} }); nextObs = Math.max(0.62, 2.0 - rT * 0.04) * (0.8 + Math.random() * 0.5); emit('warn', { kind }); }
        for (const ob of d.obs) ob.x -= d.speed * dt;
        d.obs = d.obs.filter((ob) => ob.x > -60);
        const nx = d.obs.filter((ob) => ob.x > right()).sort((a, b) => a.x - b.x)[0]; d.warn = nx ? nx.kind : null;
        // the back car lets go
        nextDrop -= dt; if (nextDrop <= 0 && d.cars > 1) { nextDrop = 10; d.drop = 1.6; emit('creak'); sfx('crash'); quip('The back car is going!'); }
        if (d.drop > 0) { d.drop -= dt; if (d.drop <= 0) { d.cars--; emit('snap', { x: backEdge() }); sfx('boom'); } }
        const bx = backEdge() + (d.drop > 0 ? 0 : 0), rx = X0 + 3 * CAR;
        for (const p of ps) {
          const s = P[p.id], inp = I[p.id]; s.cd -= dt; s.stun -= dt;
          if (s.out) { // a pigeon over the roof: drop something on them
            s.bird.cd -= dt; const ix = s.ai ? Math.sin(now / 700 + p.id.length) : inp.x; s.bird.x = clamp(s.bird.x + ix * 260 * dt, bx, rx);
            const press = s.ai ? Math.random() < dt * 0.4 : I.$hit(p) >= 0;
            if (press && s.bird.cd <= 0) { s.bird.cd = 3; emit('plop', { x: s.bird.x }); sfx('pop'); tell(p, { cd: 3 }); for (const q of ps) { const z = P[q.id]; if (!z.out && Math.abs(z.x - s.bird.x) < 30 && z.y < 30) { z.stun = 0.7; tell(q, { buzz: 60, msg: 'A pigeon got you.' }); } } }
            continue;
          }
          let ix = 0, iy = 0, jump = false, shove = false;
          if (s.ai) { jitter(s.ai, dt, 0.5, 1); const ob = d.obs.filter((q) => q.x > s.x - 10).sort((a, b) => a.x - b.x)[0], eta = ob ? (ob.x - s.x) / d.speed : 9, safe = (bx + rx) / 2 + (rx - bx) * 0.2;
            ix = clamp((safe + s.ai.jx * (rx - bx) * 0.3 - s.x) / 60, -1, 1); if (ob && ob.kind === 'beam' && eta < 0.45 && Math.random() < s.ai.sk + 0.2) iy = 1; if (ob && ob.kind === 'sign' && eta < 0.26 && eta > 0.1 && s.y <= 0 && Math.random() < s.ai.sk * 0.5) jump = true;
            const near = ps.map((q) => P[q.id]).find((q) => q !== s && !q.out && Math.abs(q.x - s.x) < 46 && q.x < s.x); if (near && s.cd <= 0 && Math.random() < dt * 2) { s.f = -1; shove = true; } }
          else { ix = inp.x; iy = inp.y; let h; while ((h = I.$hit(p)) >= 0) { if (h === 0) jump = true; else shove = true; } }
          s.duck = iy > 0.5 && s.y <= 0 && s.stun <= 0;
          if (Math.abs(ix) > 0.2) s.f = Math.sign(ix);
          if (s.stun <= 0) s.vx += ix * (s.duck ? 500 : 1500) * dt;
          s.vx -= (d.gust || 0) * dt * 7; s.vx *= Math.exp(-7 * dt); s.x += s.vx * dt;
          if (jump && s.y <= 0 && s.stun <= 0) { s.vy = 470; sfx('hop'); }
          if (s.y > 0 || s.vy > 0) { s.vy -= 1500 * dt; s.y += s.vy * dt; if (s.y <= 0) { s.y = 0; s.vy = 0; } }
          if (shove && s.cd <= 0 && s.stun <= 0) { s.cd = 1.2; s.shove = 0.25; tell(p, { cdb: [1, 1.2] }); sfx('whoosh'); for (const q of ps) { const z = P[q.id]; if (q !== p && !z.out && Math.abs(z.y - s.y) < 40 && (z.x - s.x) * s.f > 0 && Math.abs(z.x - s.x) < 62) { z.vx += s.f * 620; z.stun = 0.25; emit('shove', { x: z.x }); sfx('hit'); tell(q, { buzz: 40 }); } } }
          if (s.shove > 0) s.shove -= dt;
          // the signs and the beams
          for (const ob of d.obs) { if (ob.hit[p.id] || Math.abs(ob.x - s.x) > 16) continue; const hit = ob.kind === 'sign' ? s.y < 26 : !s.duck && s.y < 60; if (hit) { ob.hit[p.id] = 1; s.vx -= 560; s.stun = 0.55; emit('bonk', { x: s.x, kind: ob.kind, pid: p.id }); sfx('thud'); tell(p, { buzz: [60, 30, 60], msg: ob.kind === 'sign' ? 'JUMP the signs.' : 'DUCK the beams: stick down.' }); } else ob.hit[p.id] = 2; }
          if (s.x > rx - R) { s.x = rx - R; s.vx = 0; }
          if (s.x < bx + 4 && s.y <= 2) outNow(p, s, 'back');
        }
        const up = ps.filter((p) => !P[p.id].out); for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const a = P[up[i].id], b = P[up[j].id]; if (Math.abs(a.y - b.y) < 30 && Math.abs(a.x - b.x) < R * 1.7) { const k = (R * 1.7 - Math.abs(a.x - b.x)) / 2 * Math.sign(b.x - a.x || 1); a.x -= k; b.x += k; } }
        if (o.lobby) { for (const p of ps) { const s = P[p.id]; if (s.out) { s.out = 0; alive++; s.x = (bx + rx) / 2; s.y = 0; tell(p, { off: 0, lab: ['JUMP', 'SHOVE'], msg: 'Back on.' }); } } return false; }
        return alive <= 1;
      });
      if (o.lobby) break;
      const last = ps.find((p) => !P[p.id].out); if (last) { pts[last.id] += place + 1; emit('win', { pid: last.id }); sfx('fanfare'); say(`${last.name} is still on the roof.`); tell(last, { msg: 'LAST ONE ON! ', buzz: [60, 40, 120], flash: '#5bb04a' }); }
      d.winner = last ? last.id : null; await sleep(2600); d.winner = null;
    }
    return { scores: pts, labels: labelsOf(ps, (p) => plural(pts[p.id], 'pt')) };
  },
};

// ---------------------------------------------------------------- HOSTO'S TURNTABLE
// A round stage, seen from above. Two bars turn about the middle. The RED bar is low: JUMP it. The BLUE bar is
// high: hold DUCK under it. A bar that hits you knocks you toward the rim. Off the rim costs a life. Three lives.
export const TURN = { R: 236, KY: 0.62, CX: 475, CY: 376, RAD: 19 };
const turn = {
  id: 'turn', name: "HOSTO'S TURNTABLE", tag: 'SURVIVE', color: '#8a5bd1', min: 1, big: true,
  desc: ['Two bars sweep a round stage. JUMP the red bar. Hold DUCK under the blue bar.', 'Get hit and you slide toward the edge. Three lives. Later the floor starts to go.'],
  async run(d, ps, o) {
    const { R, CX, CY, RAD } = TURN, n = ps.length, emit = emitter(d), P = d.pl = {}, dur = 75000, lives = d.lives = zero(ps, 3), outAt = {};
    const I = padsFor(ps, o, "HOSTO'S TURNTABLE", [['JUMP', '#d9463b'], ['DUCK', '#4a6fd1']], { stick: 'MOVE' });
    Object.assign(d, { lobby: !!o.lobby, bars: [{ a: 0, kind: 'low' }, { a: Math.PI, kind: 'high' }], w: 1.0, dir: 1, holes: [], now: 0, left: dur, duration: dur, phase: 1 });
    ps.forEach((p, i) => { const a = (i / n) * 6.283 + 0.5; P[p.id] = { x: Math.cos(a) * 130, y: Math.sin(a) * 130, vx: 0, vy: 0, fx: 1, fy: 0, z: 0, vz: 0, duck: false, stun: 0, safe: 2, gone: 0, dead: false, lever: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0, sk: 0.7 + Math.random() * 0.25 } : null }; });
    let now = 0, nextFlip = 14, nextHole = 34;
    const alive = () => ps.filter((p) => !P[p.id].dead);
    await play(o, dur, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = dur - el; const tsec = now / 1000;
      d.w = o.lobby ? 1.0 : 1.0 + Math.min(1.3, tsec * 0.022);
      nextFlip -= dt; if (nextFlip <= 0 && !o.lobby) { nextFlip = 9 + Math.random() * 6; d.dir = -d.dir; emit('flip'); sfx('whistle'); quip('Other way!'); }
      nextHole -= dt; if (nextHole <= 0 && !o.lobby) { nextHole = 7; const k = Math.floor(Math.random() * 8); if (!d.holes.some((h) => h.k === k)) { d.holes.push({ k, warn: 1.6, open: 6 }); emit('hole', { k }); sfx('tick'); } }
      for (const h of d.holes) { if (h.warn > 0) { h.warn -= dt; if (h.warn <= 0) sfx('thud'); } else h.open -= dt; } d.holes = d.holes.filter((h) => h.open > 0);
      const prev = d.bars.map((b) => b.a); for (const b of d.bars) b.a = wrapPi(b.a + d.w * d.dir * dt * (b.kind === 'high' ? 0.8 : 1));
      for (const p of ps) {
        const s = P[p.id], inp = I[p.id]; s.stun -= dt; s.safe -= dt;
        if (s.dead) { s.lever -= dt; const press = s.ai ? Math.random() < dt * 0.1 : I.$hit(p) >= 0; if (press && s.lever <= 0 && !o.lobby) { s.lever = 8; d.dir = -d.dir; emit('flip', { by: p.id }); sfx('whistle'); tell(p, { cd: 8, msg: 'You threw the lever.' }); } continue; }
        if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) { s.x = 0; s.y = 0; s.vx = s.vy = 0; s.safe = 1.6; s.z = 0; tell(p, { off: 0, msg: `Back on. ${plural(lives[p.id], 'life').replace('lifes', 'lives')} left.` }); } continue; }
        let ix = 0, iy = 0, jump = false, duck = false; const r = Math.hypot(s.x, s.y), phi = Math.atan2(s.y, s.x);
        if (s.ai) { jitter(s.ai, dt, 0.5, 0.8); const [ax, ay] = toward(s, s.ai.jx * 90, s.ai.jy * 90); ix = ax * 0.6; iy = ay * 0.6;
          for (const b of d.bars) for (const arm of [0, Math.PI]) { const gap = wrapPi(phi - (b.a + arm)) * d.dir; if (gap > 0 && gap < d.w * 0.34 && Math.random() < s.ai.sk) { if (b.kind === 'low') { if (gap < d.w * 0.2 && s.z <= 0) jump = true; } else duck = true; } } }
        else { ix = inp.x; iy = inp.y; let h; while ((h = I.$hit(p)) >= 0) if (h === 0) jump = true; duck = !!(inp.b & 2); }
        s.duck = duck && s.z <= 0 && s.stun <= 0;
        if (s.stun <= 0) push(s, ix, iy, s.duck ? 380 : 1150, 6, dt); else push(s, 0, 0, 0, 2.2, dt);
        if (jump && s.z <= 0 && s.stun <= 0 && !s.duck) { s.vz = 430; sfx('hop'); }
        if (s.z > 0 || s.vz > 0) { s.vz -= 1500 * dt; s.z += s.vz * dt; if (s.z <= 0) { s.z = 0; s.vz = 0; } }
        // a bar came past
        if (r > 14 && r < R && s.safe <= 0) d.bars.forEach((b, bi) => { for (const arm of [0, Math.PI]) { const g0 = wrapPi(phi - (prev[bi] + arm)), g1 = wrapPi(phi - (b.a + arm)); if (g0 * g1 < 0 && Math.abs(g0) < 0.5 && Math.abs(g1) < 0.5) { const ok = b.kind === 'low' ? s.z > 16 : s.duck; if (!ok) { const k = 300 + d.w * 90; s.vx += Math.cos(phi) * k - Math.sin(phi) * d.dir * 160; s.vy += Math.sin(phi) * k + Math.cos(phi) * d.dir * 160; s.stun = 0.6; s.safe = 0.5; emit('bonk', { x: s.x, y: s.y, kind: b.kind, pid: p.id }); sfx('hit'); tell(p, { buzz: [60, 30, 60], msg: b.kind === 'low' ? 'RED bar: JUMP it.' : 'BLUE bar: hold DUCK.' }); } else emit('clear', { x: s.x, y: s.y }); } } });
        const r2 = Math.hypot(s.x, s.y), seg = Math.floor(((Math.atan2(s.y, s.x) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)), hole = s.z <= 0 && r2 > 40 && d.holes.some((h) => h.warn <= 0 && h.k === seg);
        if (r2 > R + 4 || hole) { s.gone = 1.6; if (!o.lobby) lives[p.id]--; emit('fall', { x: s.x, y: s.y, pid: p.id, hole }); sfx('aww'); tell(p, { off: 1, buzz: 160, flash: '#d9463b', msg: 'Off the stage.' }); if (lives[p.id] <= 0) { s.dead = true; s.gone = 0; outAt[p.id] = el; tell(p, { off: 0, lab: ['LEVER', 'LEVER'], msg: 'Out. Your button turns the bars round.' }); } }
      }
      const up = ps.filter((p) => !P[p.id].dead && P[p.id].gone <= 0); for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) if (Math.abs(P[up[i].id].z - P[up[j].id].z) < 20) apart(P[up[i].id], P[up[j].id], RAD);
      return !o.lobby && alive().length <= (n > 1 ? 1 : 0);
    });
    const sc = Object.fromEntries(ps.map((p) => [p.id, lives[p.id] * 1000 + Math.round((outAt[p.id] ?? dur + 1000) / 100)]));
    return { scores: sc, labels: labelsOf(ps, (p) => (lives[p.id] > 0 ? `${lives[p.id]} ${lives[p.id] === 1 ? 'life' : 'lives'} left` : `out at ${Math.round(outAt[p.id] / 1000)} s`)) };
  },
};
export const BATCH6A = [papz, tram, turn];
