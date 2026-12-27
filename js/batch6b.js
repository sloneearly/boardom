// Production batch 2, second half (tv_batch6b.js draws these). The TV runs the game and every phone is a pad.
//   PIE FIGHT          three pies each. A hit puts you out of the round. CATCH one at the right moment and it is yours
//   SOUP STORM         a battle royale on the lot. Silly weapons in crates, and the soup closes in
//   DEMOLITION DERBY   your car always drives. Hit them in the side or the back. The ring of fire closes
import { sleep, sfx, say, shuffle, did } from './game.js?v=12271139';
import { tell, quip, labelsOf } from './biggames.js?v=12271139';
import { emitter, wrapPi, plural } from './kit.js?v=12271139';
import { AR, padsFor, push, keepIn, apart, dist, toward, play, jitter, clamp } from './arena.js?v=12271139';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));

// ---------------------------------------------------------------- PIE FIGHT
// Top down, in the studio canteen. THROW goes the way you face. CATCH opens your arms for a third of a second.
// Racks in the corners hand out fresh pies. Out players throw spare pies in from the side lines.
export const PIES = { R: 20, SPEED: 540, RACKS: [[AR.X0 + 46, AR.Y0 + 44], [AR.X1 - 46, AR.Y0 + 44], [AR.X0 + 46, AR.Y1 - 44], [AR.X1 - 46, AR.Y1 - 44]] };
const pies = {
  id: 'pies', name: 'PIE FIGHT', tag: 'BRAWL', color: '#f0c22a', min: 2, big: true,
  desc: ['Three cream pies each. THROW goes the way you face. A hit puts you out of the round.', 'CATCH at the right moment and the pie is yours. Racks in the corners have more. Three rounds.'],
  async run(d, ps, o) {
    const { R, SPEED, RACKS } = PIES, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), hits = zero(ps), P = d.pl = {}, rounds = o.lobby ? 1 : 3;
    const I = padsFor(ps, o, 'PIE FIGHT', [['THROW', '#f0c22a'], ['CATCH', '#4a8fd1']], { stick: 'MOVE + AIM' });
    Object.assign(d, { lobby: !!o.lobby, round: 0, rounds, pies: [], racks: RACKS.map(() => 2), belts: [], now: 0, winner: null });
    let now = 0;
    for (let r = 1; r <= rounds; r++) {
      d.round = r; d.pies = []; d.racks = RACKS.map(() => 2); d.winner = null;
      d.belts = r === 1 || o.lobby ? [] : r === 2 ? [{ y: AR.CY - 36, h: 72, v: 90 }] : [{ y: AR.Y0 + 70, h: 64, v: 110 }, { y: AR.Y1 - 134, h: 64, v: -110 }];
      ps.forEach((p, i) => { const a = (i / n) * 6.283 + r; P[p.id] = { x: AR.CX + Math.cos(a) * 300, y: AR.CY + Math.sin(a) * 150, vx: 0, vy: 0, fx: -Math.cos(a), fy: -Math.sin(a), ammo: 3, cd: 0, catchT: 0, ccd: 0, out: 0, safe: 1.5, side: { cd: 2 }, ai: p.bot ? { t: 0, jx: 0, jy: 0, aim: 0.5 + Math.random() * 0.4 } : null }; tell(p, { off: 0, msg: 'Round ' + r, lab: ['THROW', 'CATCH'] }); });
      emit('round', { r }); if (!o.lobby && r > 1) say(r === 2 ? 'Somebody turned the belt on.' : 'Both belts are running for the last round.');
      let rackT = 4, alive = n;
      const rT0 = now;
      await play(o, 60000, (dt) => {
        now += dt * 1000; d.now = now;
        rackT -= dt; if (rackT <= 0) { rackT = 4; d.racks = d.racks.map((c) => Math.min(3, c + 1)); }
        const live = ps.filter((p) => !P[p.id].out);
        for (const p of ps) {
          const s = P[p.id], inp = I[p.id]; s.cd -= dt; s.ccd -= dt; s.catchT -= dt; s.safe -= dt;
          if (s.out) { // on the side line: lob a spare pie in every few seconds
            s.side.cd -= dt; const press = s.ai ? Math.random() < dt * 0.5 : I.$hit(p) >= 0;
            if (press && s.side.cd <= 0 && live.length) { s.side.cd = 3.5; const tg = live[Math.floor(Math.random() * live.length)], z = P[tg.id], sx = s.x < AR.CX ? AR.X0 - 30 : AR.X1 + 30, sy = clamp(s.y, AR.Y0, AR.Y1), [ax, ay] = toward({ x: sx, y: sy }, z.x + (Math.random() - 0.5) * 120, z.y + (Math.random() - 0.5) * 120); d.pies.push({ x: sx, y: sy, vx: ax * SPEED * 0.8, vy: ay * SPEED * 0.8, by: p.id, life: 1.6, spare: true }); sfx('whoosh'); tell(p, { cd: 3.5 }); }
            continue;
          }
          let ix = 0, iy = 0, thr = false, cat = false;
          if (s.ai) { jitter(s.ai, dt, 0.45, 1);
            const foe = live.filter((q) => q !== p).map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0], inc = d.pies.find((q) => q.by !== p.id && dist(q, s) < 110 && (q.vx * (s.x - q.x) + q.vy * (s.y - q.y)) > 0);
            if (s.ammo <= 0) { const k = d.racks.map((c, i) => [c, i]).filter((x) => x[0] > 0).sort((a, b) => Math.hypot(RACKS[a[1]][0] - s.x, RACKS[a[1]][1] - s.y) - Math.hypot(RACKS[b[1]][0] - s.x, RACKS[b[1]][1] - s.y))[0]; const [ax, ay] = k ? toward(s, RACKS[k[1]][0], RACKS[k[1]][1]) : [s.ai.jx, s.ai.jy]; ix = ax; iy = ay; }
            else if (foe) { const dd = dist(foe, s), [ax, ay] = toward(s, foe.x, foe.y); const side = dd < 230 ? 0.9 : 0.2; ix = ax * (dd > 300 ? 0.8 : -0.1) - ay * side * Math.sign(s.ai.jx || 1) + s.ai.jx * 0.3; iy = ay * (dd > 300 ? 0.8 : -0.1) + ax * side * Math.sign(s.ai.jx || 1) + s.ai.jy * 0.3; if (dd < 340 && s.cd <= 0 && Math.random() < dt * 1.3) { s.fx = ax + (Math.random() - 0.5) * (1 - s.ai.aim); s.fy = ay + (Math.random() - 0.5) * (1 - s.ai.aim); const l = Math.hypot(s.fx, s.fy) || 1; s.fx /= l; s.fy /= l; thr = true; ix = iy = 0; } }
            if (inc) { const px = -inc.vy, py = inc.vx, l = Math.hypot(px, py) || 1; ix = px / l; iy = py / l; if (dist(inc, s) < 60 && s.ccd <= 0 && Math.random() < 0.25) cat = true; }
          } else { ix = inp.x; iy = inp.y; let h; while ((h = I.$hit(p)) >= 0) { if (h === 0) thr = true; else cat = true; } }
          push(s, ix, iy, s.catchT > 0 ? 500 : 1400, 6.5, dt);
          for (const b of d.belts) if (s.y > b.y && s.y < b.y + b.h) s.x += b.v * dt;
          keepIn(s, R);
          if (thr && s.cd <= 0 && s.ammo > 0) { s.ammo--; s.cd = 0.55; d.pies.push({ x: s.x + s.fx * 26, y: s.y + s.fy * 26, vx: s.fx * SPEED, vy: s.fy * SPEED, by: p.id, life: 1.1 }); emit('throw', { pid: p.id }); sfx('whoosh'); tell(p, { cdb: [0, 0.55], msg: s.ammo ? plural(s.ammo, 'pie') + ' left' : 'No pies. Go to a rack.' }); }
          else if (thr && s.ammo <= 0) tell(p, { msg: 'No pies. Go to a rack in a corner.' });
          if (cat && s.ccd <= 0) { s.catchT = 0.34; s.ccd = 1.3; tell(p, { cdb: [1, 1.3] }); sfx('swish'); }
          RACKS.forEach(([rx, ry], i) => { if (d.racks[i] > 0 && s.ammo < 3 && Math.hypot(rx - s.x, ry - s.y) < 44) { d.racks[i]--; s.ammo++; sfx('pick'); tell(p, { msg: plural(s.ammo, 'pie'), buzz: 15 }); } });
        }
        for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) apart(P[live[i].id], P[live[j].id], R);
        for (const q of d.pies) { // pies fly, and land on somebody
          q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
          for (const p of live) { const s = P[p.id]; if (p.id === q.by || s.out || q.life <= 0 || dist(q, s) > R + 12 || s.safe > 0) continue;
            if (s.catchT > 0) { q.life = -99; s.ammo = Math.min(3, s.ammo + 1); emit('catch', { x: s.x, y: s.y, pid: p.id }); did(p, 'CAUGHT A PIE'); sfx('coin'); tell(p, { msg: 'CAUGHT IT!', buzz: [30, 30, 30], flash: '#5bb04a' }); if (!o.lobby) pts[p.id] += 1; }
            else { q.life = -99; emit('splat', { x: s.x, y: s.y, pid: p.id, by: q.by }); sfx('smash'); if (o.lobby) { s.safe = 1.5; tell(p, { buzz: 80, msg: 'Splat. In the real game you are out.' }); } else { s.out = 1; alive--; const by = ps.find((z) => z.id === q.by); if (by && !q.spare) { pts[by.id] += 2; hits[by.id]++; tell(by, { msg: `Got ${p.name}! +2`, buzz: 30 }); } tell(p, { buzz: 200, flash: '#fffaf0', msg: 'CREAMED. Your button lobs spare pies in.', lab: ['LOB A PIE', 'LOB A PIE'] }); } } }
        }
        d.pies = d.pies.filter((q) => { if (q.life > 0 && q.x > AR.X0 - 40 && q.x < AR.X1 + 40 && q.y > AR.Y0 - 40 && q.y < AR.Y1 + 40) return true; if (q.life < -50) return false; emit('floor', { x: clamp(q.x, AR.X0, AR.X1), y: clamp(q.y, AR.Y0, AR.Y1) }); return false; });
        return alive <= 1 || now - rT0 > 55000;
      });
      if (o.lobby) break;
      const last = ps.filter((p) => !P[p.id].out); if (last.length === 1) { pts[last[0].id] += 3; d.winner = last[0].id; emit('win', { pid: last[0].id }); sfx('fanfare'); say(`${last[0].name} is the last one clean.`); tell(last[0], { msg: 'LAST ONE CLEAN! +3', buzz: [60, 40, 120] }); }
      await sleep(2600);
    }
    return { scores: pts, labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}, ${plural(hits[p.id], 'hit')}`) };
  },
};

// ---------------------------------------------------------------- SOUP STORM
// One life. Crates hold a rubber chicken (a swing with a long reach), plungers (thrown, and they slow you) or a
// banana launcher (peels that make people slide). The soup comes in from the edges. In it, you cook.
export const STORM = { R: 18, WEAPONS: { slap: { name: 'SLAP', uses: 99 }, chicken: { name: 'CHICKEN', uses: 5 }, plunger: { name: 'PLUNGER', uses: 4 }, banana: { name: 'BANANA', uses: 3 } } };
const storm = {
  id: 'storm', name: 'SOUP STORM', tag: 'LAST BLOB', color: '#f0902a', min: 2, big: true,
  desc: ['One life. Open crates for a rubber chicken, plungers or bananas. USE hits whoever you face.', 'The soup closes in from the edges, and it burns. Last blob standing wins.'],
  async run(d, ps, o) {
    const { R } = STORM, n = ps.length, emit = emitter(d), P = d.pl = {}, kills = zero(ps), outAt = {}, dur = 80000;
    const I = padsFor(ps, o, 'SOUP STORM', [['USE', '#f0902a']], { stick: 'MOVE' });
    Object.assign(d, { lobby: !!o.lobby, safe: { x: AR.CX, y: AR.CY, r: 520 }, crates: [], shots: [], peels: [], now: 0, left: dur, duration: dur, alive: n });
    ps.forEach((p, i) => { const a = (i / n) * 6.283; P[p.id] = { x: AR.CX + Math.cos(a) * 330, y: AR.CY + Math.sin(a) * 160, vx: 0, vy: 0, fx: -Math.cos(a), fy: -Math.sin(a), hp: 100, w: 'slap', uses: 0, cd: 0, slow: 0, slide: 0, swing: 0, out: false, ghost: { cd: 0 }, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    const crate = () => { const S = d.safe, a = Math.random() * 6.283, rr = Math.random() * Math.max(40, S.r - 60); d.crates.push({ x: clamp(S.x + Math.cos(a) * rr, AR.X0 + 30, AR.X1 - 30), y: clamp(S.y + Math.sin(a) * rr * 0.6, AR.Y0 + 30, AR.Y1 - 30), w: ['chicken', 'plunger', 'banana'][Math.floor(Math.random() * 3)] }); };
    for (let i = 0; i < Math.min(6, n + 1); i++) crate();
    let now = 0, crateT = 5, tgt = { x: AR.CX + (Math.random() - 0.5) * 300, y: AR.CY + (Math.random() - 0.5) * 120 };
    const hurt = (p, s, dmg, by, kx, ky) => { if (s.out) return; s.hp -= dmg; s.vx += kx; s.vy += ky; emit('hurt', { x: s.x, y: s.y, pid: p.id, dmg }); tell(p, { buzz: 50, flash: '#d9463b', h: { hp: Math.max(0, Math.round(s.hp)) } }); if (s.hp <= 0) { if (o.lobby) { s.hp = 100; return; } s.out = true; d.alive--; outAt[p.id] = now; if (by) kills[by.id]++; emit('out', { x: s.x, y: s.y, pid: p.id, by: by ? by.id : null }); sfx('aww'); tell(p, { buzz: 200, msg: 'Out. You are a soup bubble: bump into people.', lab: ['BUMP'] }); if (by) tell(by, { msg: `You got ${p.name}.`, buzz: 30 }); } };
    await play(o, dur + 20000, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = Math.max(0, dur - el); const S = d.safe;
      if (!o.lobby) { S.r = Math.max(46, 520 - el / 1000 * 6.8); S.x += (tgt.x - S.x) * dt * 0.05; S.y += (tgt.y - S.y) * dt * 0.05; }
      crateT -= dt; if (crateT <= 0 && d.crates.length < 5) { crateT = 6; crate(); emit('crate'); }
      const live = ps.filter((p) => !P[p.id].out);
      for (const p of ps) {
        const s = P[p.id], inp = I[p.id]; s.cd -= dt; s.slow -= dt; s.slide -= dt; s.swing -= dt;
        let ix = 0, iy = 0, use = false;
        if (s.ai) { jitter(s.ai, dt, 0.5, 0.8); const foe = live.filter((q) => q !== p).map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0], out = Math.hypot((s.x - S.x), (s.y - S.y) / 0.6) > S.r - 40, cr = d.crates.slice().sort((a, b) => dist(a, s) - dist(b, s))[0];
          let tx = S.x, ty = S.y; if (!out && s.w === 'slap' && cr && !s.out) { tx = cr.x; ty = cr.y; } else if (!out && foe && (s.w !== 'slap' || S.r < 200)) { tx = foe.x; ty = foe.y; } else if (!out) { tx = s.x + s.ai.jx * 200; ty = s.y + s.ai.jy * 200; }
          const [ax, ay, l] = toward(s, tx, ty); ix = ax + s.ai.jx * 0.5; iy = ay + s.ai.jy * 0.5; if (foe && !s.out) { const dd = dist(foe, s), [fx, fy] = toward(s, foe.x, foe.y); if (dd < (s.w === 'chicken' ? 70 : s.w === 'slap' ? 46 : 260) && s.cd <= 0 && Math.random() < dt * 0.7) { const er = (Math.random() - 0.5) * 0.8, c2 = Math.cos(er), s2 = Math.sin(er); s.fx = fx * c2 - fy * s2; s.fy = fx * s2 + fy * c2; use = true; } } if (s.out) use = Math.random() < dt; void l; }
        else { ix = inp.x; iy = inp.y; use = I.$hit(p) >= 0; }
        if (s.out) { // a bubble in the soup: it can go anywhere, and it shoves
          s.ghost.cd -= dt; push(s, ix, iy, 700, 4, dt); keepIn(s, R);
          if (use && s.ghost.cd <= 0) { s.ghost.cd = 2.5; tell(p, { cd: 2.5 }); emit('bump', { x: s.x, y: s.y }); sfx('pop'); for (const q of live) { const z = P[q.id], dd = dist(z, s); if (dd < 80) { const [ax, ay] = toward(s, z.x, z.y); z.vx += ax * 420; z.vy += ay * 420; tell(q, { buzz: 40 }); } } }
          continue;
        }
        if (s.slide > 0) push(s, 0, 0, 0, 0.6, dt); else push(s, ix, iy, s.slow > 0 ? 600 : 1300, 6, dt);
        keepIn(s, R);
        if (use && s.cd <= 0) {
          const w = s.w;
          if (w === 'slap' || w === 'chicken') { const reach = w === 'chicken' ? 84 : 50, dmg = w === 'chicken' ? 17 : 7; s.cd = w === 'chicken' ? 0.6 : 0.45; s.swing = 0.25; sfx('swish'); emit('swing', { pid: p.id, w }); for (const q of live) { if (q === p) continue; const z = P[q.id], dd = dist(z, s); if (dd < reach && (z.x - s.x) * s.fx + (z.y - s.y) * s.fy > -10) { hurt(q, z, dmg, p, s.fx * (w === 'chicken' ? 520 : 260), s.fy * (w === 'chicken' ? 520 : 260)); sfx('hit'); } } }
          else { s.cd = 0.7; d.shots.push({ x: s.x + s.fx * 24, y: s.y + s.fy * 24, vx: s.fx * (w === 'plunger' ? 560 : 330), vy: s.fy * (w === 'plunger' ? 560 : 330), by: p.id, w, life: w === 'plunger' ? 0.9 : 0.6 }); sfx('whoosh'); emit('shoot', { pid: p.id, w }); }
          if (w !== 'slap') { s.uses--; if (s.uses <= 0) { s.w = 'slap'; tell(p, { lab: ['SLAP'], msg: 'Empty. Back to slapping.' }); } else tell(p, { msg: `${STORM.WEAPONS[w].name}: ${s.uses} left` }); }
          tell(p, { cd: s.cd });
        }
        for (let i = d.crates.length - 1; i >= 0; i--) if (dist(d.crates[i], s) < 34) { const c = d.crates.splice(i, 1)[0]; s.w = c.w; s.uses = STORM.WEAPONS[c.w].uses; emit('open', { x: c.x, y: c.y, w: c.w }); did(p, 'GOT A WEAPON'); sfx('coin'); tell(p, { lab: [STORM.WEAPONS[c.w].name], msg: 'You got the ' + STORM.WEAPONS[c.w].name + '!', buzz: 30 }); }
        for (let i = d.peels.length - 1; i >= 0; i--) if (d.peels[i].by !== p.id && dist(d.peels[i], s) < 26 && s.slide <= 0) { const pe = d.peels.splice(i, 1)[0]; s.slide = 1.1; const l = Math.hypot(s.vx, s.vy) || 1; s.vx = s.vx / l * 430; s.vy = s.vy / l * 430; hurt(p, s, 10, ps.find((q) => q.id === pe.by), 0, 0); emit('slip', { x: s.x, y: s.y }); sfx('whoosh'); tell(p, { msg: 'BANANA!' }); }
        if (Math.hypot(s.x - S.x, (s.y - S.y) / 0.6) > S.r) { hurt(p, s, 18 * dt, null, 0, 0); s.inSoup = true; } else s.inSoup = false;
      }
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) apart(P[live[i].id], P[live[j].id], R);
      for (const q of d.shots) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
        if (q.w === 'banana' && q.life <= 0) { d.peels.push({ x: q.x, y: q.y, by: q.by }); if (d.peels.length > 10) d.peels.shift(); continue; }
        if (q.w === 'plunger') for (const p of live) { const z = P[p.id]; if (p.id !== q.by && q.life > 0 && dist(q, z) < R + 10) { q.life = 0; z.slow = 1.6; hurt(p, z, 11, ps.find((x) => x.id === q.by), q.vx * 0.5, q.vy * 0.5); sfx('thud'); } } }
      d.shots = d.shots.filter((q) => q.life > 0);
      return d.alive <= 1;
    });
    const last = ps.find((p) => !P[p.id].out); if (last && !o.lobby) { emit('win', { pid: last.id }); sfx('fanfare'); say(`${last.name} wins the storm.`); d.winner = last.id; await sleep(2600); }
    const sc = Object.fromEntries(ps.map((p) => [p.id, (P[p.id].out ? Math.round(outAt[p.id] / 100) : 100000) + kills[p.id] * 50]));
    return { scores: sc, labels: labelsOf(ps, (p) => (P[p.id].out ? `out at ${Math.round(outAt[p.id] / 1000)} s` : 'last blob') + (kills[p.id] ? `, got ${kills[p.id]}` : '')) };
  },
};

// ---------------------------------------------------------------- DEMOLITION DERBY
// From above, in a dirt bowl. The car turns toward where the stick points and never stops. Hold REVERSE to back up.
// The nose of a car is armoured: ram a side or a tail and they take the damage. Smoke, then fire, then a wreck.
// Wrecked drivers go up in the blimp and drop oil.
export const DEMO = { R: 22, CX: AR.CX, CY: AR.CY + 6, RX: 430, RY: 208 };
const demo = {
  id: 'demo', name: 'DEMOLITION DERBY', tag: 'CRASH', color: '#d9463b', min: 2, big: true,
  desc: ['Your car never stops. Point the stick where you want to go. Hold REVERSE to back up.', 'Ram a side or a tail to hurt them. Head on hurts you both a little. The ring of fire closes. Last car wins.'],
  async run(d, ps, o) {
    const { R, CX, CY, RX, RY } = DEMO, n = ps.length, emit = emitter(d), P = d.pl = {}, dealt = zero(ps), outAt = {}, dur = 90000;
    const I = padsFor(ps, o, 'DEMOLITION DERBY', [['REVERSE', '#d9463b']], { stick: 'STEER' });
    Object.assign(d, { lobby: !!o.lobby, k: 1, oil: [], now: 0, left: dur, duration: dur, alive: n });
    ps.forEach((p, i) => { const a = (i / n) * 6.283; P[p.id] = { x: CX + Math.cos(a) * RX * 0.72, y: CY + Math.sin(a) * RY * 0.72, h: a + Math.PI, v: 0, kx: 0, ky: 0, hp: 100, spin: 0, out: false, hitAt: -9, blimp: { x: CX, y: CY, cd: 2 }, ai: p.bot ? { t: 0, jx: 0, jy: 0, mode: 0 } : null }; });
    let now = 0;
    const wreck = (p, s, by) => { if (o.lobby) { s.hp = 100; return; } s.out = true; d.alive--; outAt[p.id] = now; emit('wreck', { x: s.x, y: s.y, pid: p.id }); sfx('boom'); tell(p, { buzz: 250, flash: '#d9463b', msg: 'WRECKED. You are in the blimp: drop oil.', lab: ['DROP OIL'] }); if (by) tell(by, { msg: `You wrecked ${p.name}!`, buzz: [40, 40, 80] }); };
    await play(o, dur + 30000, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = Math.max(0, dur - el);
      d.k = o.lobby ? 1 : el < 30000 ? 1 : Math.max(0.25, 1 - (el - 30000) / 60000); // the ring of fire
      const live = ps.filter((p) => !P[p.id].out);
      for (const p of ps) {
        const s = P[p.id], inp = I[p.id]; let ix = 0, iy = 0, rev = false;
        if (s.out) { const b = s.blimp; b.cd -= dt; if (s.ai) { const t2 = live[0] ? P[live[0].id] : { x: CX, y: CY }; const [ax, ay] = toward(b, t2.x, t2.y); ix = ax; iy = ay; } else { ix = inp.x; iy = inp.y; } b.x = clamp(b.x + ix * 240 * dt, AR.X0, AR.X1); b.y = clamp(b.y + iy * 200 * dt, AR.Y0, AR.Y1); const press = s.ai ? Math.random() < dt * 0.3 : I.$hit(p) >= 0; if (press && b.cd <= 0) { b.cd = 4; d.oil.push({ x: b.x, y: b.y, life: 9 }); if (d.oil.length > 8) d.oil.shift(); emit('oil', { x: b.x, y: b.y }); sfx('pop'); tell(p, { cd: 4 }); } continue; }
        if (s.ai) { jitter(s.ai, dt, 0.8, 1); const foe = live.filter((q) => q !== p).map((q) => P[q.id]).sort((a, b) => dist(a, s) - dist(b, s))[0], rr = Math.hypot((s.x - CX) / (RX * d.k), (s.y - CY) / (RY * d.k));
          let tx = CX + s.ai.jx * 200, ty = CY + s.ai.jy * 100; if (rr < 0.8 && foe) { tx = foe.x - Math.cos(foe.h) * 30 + s.ai.jx * 60; ty = foe.y - Math.sin(foe.h) * 30 + s.ai.jy * 60; } const [ax, ay] = toward(s, tx, ty); ix = ax; iy = ay; }
        else { ix = inp.x; iy = inp.y; rev = !!(inp.b & 1); I.$hit(p); }
        if (s.spin > 0) { s.spin -= dt; s.h += 9 * dt; }
        else if (Math.hypot(ix, iy) > 0.25) { const want = Math.atan2(iy, ix) + (rev ? Math.PI : 0), dh = wrapPi(want - s.h); s.h += clamp(dh, -3.4 * dt, 3.4 * dt); }
        const top = (rev ? -120 : 205) * (s.hp < 30 ? 0.8 : 1); s.v += (top - s.v) * Math.min(1, dt * 2.6);
        s.kx *= Math.exp(-3 * dt); s.ky *= Math.exp(-3 * dt);
        s.x += (Math.cos(s.h) * s.v + s.kx) * dt; s.y += (Math.sin(s.h) * s.v + s.ky) * dt;
        // the tyre wall, and the fire inside it
        const ex = (s.x - CX) / RX, ey = (s.y - CY) / RY, rr = Math.hypot(ex, ey);
        if (rr > 1) { s.x = CX + ex / rr * RX; s.y = CY + ey / rr * RY; s.v *= 0.5; s.kx -= ex / rr * 160; s.ky -= ey / rr * 160; }
        if (d.k < 1 && Math.min(1, rr) > d.k) { s.hp -= 13 * dt; s.burn = true; if (s.hp <= 0) wreck(p, s, null); } else s.burn = false;
        for (const ol of d.oil) if (dist(ol, s) < 30 && s.spin <= 0) { s.spin = 0.9; sfx('bad'); tell(p, { buzz: [40, 40, 40], msg: 'OIL!' }); }
      }
      for (const ol of d.oil) ol.life -= dt; d.oil = d.oil.filter((x) => x.life > 0);
      // car against car: who took it on the nose, and who took it in the door
      const cars = ps; // wrecks stay where they died, and you can still hit them
      for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
        const pa = cars[i], pb = cars[j], a = P[pa.id], b = P[pb.id], nrm = apart(a, b, R); if (!nrm) continue;
        const va = [Math.cos(a.h) * a.v + a.kx, Math.sin(a.h) * a.v + a.ky], vb = [Math.cos(b.h) * b.v + b.kx, Math.sin(b.h) * b.v + b.ky], rel = (va[0] - vb[0]) * nrm[0] + (va[1] - vb[1]) * nrm[1];
        if (rel < 40) continue;
        const noseA = Math.cos(a.h) * nrm[0] + Math.sin(a.h) * nrm[1] > 0.6, noseB = -(Math.cos(b.h) * nrm[0] + Math.sin(b.h) * nrm[1]) > 0.6, dmg = rel / 17;
        for (const [q, s, nose, other, sg] of [[pa, a, noseA, pb, -1], [pb, b, noseB, pa, 1]]) { s.kx += nrm[0] * sg * rel * 0.7; s.ky += nrm[1] * sg * rel * 0.7; s.v *= 0.55; if (s.out || now - s.hitAt < 350) continue; s.hitAt = now; const take = dmg * (nose ? 0.25 : 1); s.hp -= take; if (!nose && !P[other.id].out) dealt[other.id] += take; tell(q, { buzz: nose ? 30 : [70, 30, 70], flash: nose ? undefined : '#d9463b', h: { hp: Math.max(0, Math.round(s.hp)) } }); if (s.hp <= 0) wreck(q, s, P[other.id].out ? null : other); }
        emit('crash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, big: rel > 220 }); sfx(rel > 220 ? 'crash' : 'thud');
      }
      return d.alive <= 1;
    });
    const last = ps.find((p) => !P[p.id].out); if (last && !o.lobby) { emit('win', { pid: last.id }); sfx('fanfare'); say(`${last.name} is the last car running.`); d.winner = last.id; await sleep(2600); }
    const sc = Object.fromEntries(ps.map((p) => [p.id, (P[p.id].out ? Math.round(outAt[p.id] / 100) : 100000) + Math.round(dealt[p.id])]));
    return { scores: sc, labels: labelsOf(ps, (p) => (P[p.id].out ? `wrecked at ${Math.round(outAt[p.id] / 1000)} s` : 'last car running') + `, ${Math.round(dealt[p.id])} damage`) };
  },
};
export const BATCH6B = [pies, storm, demo];
