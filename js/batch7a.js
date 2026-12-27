// Production batch 3, first half (tv_batch7a.js draws these). The TV runs the game and every phone is a pad.
//   DEADLY QUIZ SHOW      watch a clip, then stand on A, B, C or D. The wrong tiles drop. You can shove
//   MECHA ZIMBLORT        everyone against a walking slot machine. Stop a reel on your own secret symbol
//   MOON LANDING, TAKE 3  land soft on a small pad. Only your phone knows how fast you are coming down
import { sleep, sfx, say, shuffle, did } from './game.js?v=12271139';
import { tell, quip, labelsOf } from './biggames.js?v=12271139';
import { emitter, plural } from './kit.js?v=12271139';
import { AR, padsFor, push, keepIn, apart, dist, toward, play, jitter, clamp } from './arena.js?v=12271139';
import { GOODS } from './market_art.js?v=12271139';

const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const rnd = (n) => Math.floor(Math.random() * n);

// ---------------------------------------------------------------- DEADLY QUIZ SHOW
// Each question starts with a five second clip: things go past on the big screen. Then a question about what went
// past. Every phone gets a private hint ("NOT C"). Once a game one of those hints is from Zimblort, and is a lie.
export const QUIZ = { TY: 372, TH: 170, R: 18, ANS: 9000 };
const tileX = (i, w) => AR.X0 + 20 + (AR.W - 40) / 4 * (i + 0.5) - w / 2;
function makeQuestion(ps) {
  const n = 5 + rnd(3), seq = Array.from({ length: n }, () => rnd(6)), cnt = (k) => seq.filter((x) => x === k).length, kinds = [...new Set(seq)], type = ['count', 'nth', 'missing', 'last', 'most'][rnd(5)];
  let text, right, wrong;
  if (type === 'count') { const k = kinds[rnd(kinds.length)]; text = `HOW MANY ${GOODS[k]} WENT PAST?`; right = String(cnt(k)); wrong = shuffle([1, 2, 3, 4, 5, 0].map(String).filter((x) => x !== right)).slice(0, 3); }
  else if (type === 'nth') { const i = 1 + rnd(Math.min(3, n - 1)); text = `WHAT WAS ${['FIRST', 'SECOND', 'THIRD', 'FOURTH'][i]}?`; right = GOODS[seq[i]]; wrong = shuffle([0, 1, 2, 3, 4, 5].filter((k) => k !== seq[i]).map((k) => GOODS[k])).slice(0, 3); }
  else if (type === 'last') { text = 'WHAT WAS LAST?'; right = GOODS[seq[n - 1]]; wrong = shuffle([0, 1, 2, 3, 4, 5].filter((k) => k !== seq[n - 1]).map((k) => GOODS[k])).slice(0, 3); }
  else if (type === 'most' && kinds.filter((k) => cnt(k) === Math.max(...kinds.map(cnt))).length === 1) { const top = kinds.slice().sort((a, b) => cnt(b) - cnt(a))[0]; text = 'WHICH WAS THERE MOST?'; right = GOODS[top]; wrong = shuffle([0, 1, 2, 3, 4, 5].filter((k) => k !== top).map((k) => GOODS[k])).slice(0, 3); }
  else { const miss = [0, 1, 2, 3, 4, 5].filter((k) => !kinds.includes(k)); if (miss.length) { text = 'WHICH DID NOT GO PAST?'; right = GOODS[miss[rnd(miss.length)]]; wrong = shuffle(kinds.map((k) => GOODS[k])).slice(0, 3); } else { text = 'WHAT WAS FIRST?'; right = GOODS[seq[0]]; wrong = shuffle([0, 1, 2, 3, 4, 5].filter((k) => k !== seq[0]).map((k) => GOODS[k])).slice(0, 3); } }
  while (wrong.length < 3) wrong.push(String(7 + wrong.length));
  const opts = shuffle([right, ...wrong.slice(0, 3)]);
  void ps; return { seq, text, opts, right: opts.indexOf(right) };
}
const quiz = {
  id: 'quiz', name: 'DEADLY QUIZ SHOW', tag: 'QUIZ BRAWL', color: '#4a8fd1', min: 1, big: true,
  desc: ['Watch what goes past on the big screen. Then stand on the tile with the right answer: A, B, C or D.', 'Wrong tiles drop. SHOVE people off the right one. Your phone has a hint. Five questions, the last one counts triple.'],
  async run(d, ps, o) {
    const { TY, TH, R, ANS } = QUIZ, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), P = d.pl = {}, Q = o.lobby ? 99 : 5;
    const I = padsFor(ps, o, 'DEADLY QUIZ SHOW', [['SHOVE', '#4a8fd1']], { stick: 'MOVE' });
    Object.assign(d, { lobby: !!o.lobby, q: 0, qs: o.lobby ? 0 : Q, phase: 'clip', clipT: 0, text: '', opts: [], seq: [], right: -1, tw: 200, left: ANS, drop: null, now: 0 });
    ps.forEach((p, i) => { P[p.id] = { x: AR.X0 + 80 + (i + 0.5) * ((AR.W - 160) / n), y: TY + TH / 2, vx: 0, vy: 0, fx: 1, fy: 0, cd: 0, shove: 0, fall: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0, pick: 0, smart: Math.random() < 0.6 } : null }; });
    let now = 0; const liar = o.lobby ? null : ps[rnd(n)].id, lieAt = 1 + rnd(3);
    const onTile = (s) => { for (let i = 0; i < 4; i++) { const x = tileX(i, d.tw); if (s.x > x && s.x < x + d.tw && s.y > TY && s.y < TY + TH) return i; } return -1; };
    for (let q = 1; q <= Q; q++) {
      const qq = makeQuestion(ps), triple = q === 5 && !o.lobby;
      Object.assign(d, { q, phase: 'clip', clipT: 0, text: qq.text, opts: qq.opts, seq: qq.seq, right: -1, tw: Math.max(112, 200 - (q - 1) * 22), drop: null, triple });
      for (const p of ps) { P[p.id].fall = 0; tell(p, { off: 0, msg: 'Watch the big screen.', tag: null }); }
      emit('clip'); sfx('event'); if (!o.lobby && triple) say('This last one counts triple.');
      await play(o, 5200, (dt) => { now += dt * 1000; d.now = now; d.clipT += dt; for (const p of ps) { const s = P[p.id]; push(s, I[p.id].x, I[p.id].y, s.ai ? 0 : 1200, 6, dt); keepIn(s, R, AR.X0, TY - 30, AR.X1, TY + TH + 30); I.$hit(p); } return d.clipT > 5; });
      if (o.lobby && o.done()) break;
      // the question: everybody gets a hint that rules one answer out
      d.phase = 'ask'; d.left = ANS; emit('ask'); sfx('question');
      for (const p of ps) { const lie = p.id === liar && q === lieAt, wrongs = [0, 1, 2, 3].filter((i) => i !== qq.right), not = lie ? qq.right : wrongs[rnd(3)]; tell(p, { msg: `HINT: NOT ${'ABCD'[not]}`, tag: { text: `HINT: IT IS NOT ${'ABCD'[not]}`, c: '#8a5bd1' }, buzz: 30 }); const ai = P[p.id].ai; if (ai) ai.pick = ai.smart && Math.random() < 0.75 ? qq.right : rnd(4); }
      const t0 = now;
      await play(o, ANS + 500, (dt) => {
        now += dt * 1000; d.now = now; d.left = ANS - (now - t0);
        for (const p of ps) {
          const s = P[p.id]; s.cd -= dt; s.shove -= dt; let ix = 0, iy = 0, press = false;
          if (s.ai) { jitter(s.ai, dt, 0.6, 1); const tx = tileX(s.ai.pick, d.tw) + d.tw / 2 + s.ai.jx * d.tw * 0.3, [ax, ay, l] = toward(s, tx, TY + TH / 2 + s.ai.jy * TH * 0.3); ix = l > 14 ? ax : 0; iy = l > 14 ? ay : 0; const near = ps.map((z) => P[z.id]).find((z) => z !== s && dist(z, s) < 44); press = !!near && s.cd <= 0 && d.left < 3500 && Math.random() < dt * 2; if (near) { const [fx, fy] = toward(s, near.x, near.y); if (press) { s.fx = fx; s.fy = fy; } } }
          else { ix = I[p.id].x; iy = I[p.id].y; press = I.$hit(p) >= 0; }
          push(s, ix, iy, 1300, 6, dt); keepIn(s, R, AR.X0, TY - 30, AR.X1, TY + TH + 30);
          if (press && s.cd <= 0) { s.cd = 1.1; s.shove = 0.25; s.vx += s.fx * 200; s.vy += s.fy * 200; tell(p, { cd: 1.1 }); sfx('whoosh'); for (const z of ps) { const w = P[z.id]; if (z !== p && dist(w, s) < 52 && (w.x - s.x) * s.fx + (w.y - s.y) * s.fy > 0) { w.vx += s.fx * 560; w.vy += s.fy * 560; emit('shove', { x: w.x, y: w.y }); sfx('hit'); tell(z, { buzz: 40 }); } } }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) apart(P[ps[i].id], P[ps[j].id], R);
        return d.left <= 0;
      });
      if (o.lobby && o.done()) break;
      // the buzzer: three tiles go
      d.phase = 'drop'; d.right = qq.right; d.drop = { at: now }; emit('buzz', { right: qq.right }); sfx('bell'); sfx('thud');
      let rightN = 0;
      for (const p of ps) { const s = P[p.id], on = onTile(s); if (on === qq.right) { rightN++; did(p, 'GOT IT RIGHT'); if (!o.lobby) pts[p.id] += triple ? 6 : 2; emit('right', { x: s.x, y: s.y }); tell(p, { msg: `RIGHT! +${triple ? 6 : 2}`, buzz: [40, 40, 80], flash: '#5bb04a' }); } else { s.fall = 0.01; emit('fall', { x: s.x, y: s.y }); tell(p, { off: 1, msg: on < 0 ? 'You were not on a tile.' : `WRONG. It was ${'ABCD'[qq.right]}.`, buzz: 200, flash: '#d9463b' }); } }
      sfx(rightN ? 'clap' : 'aww'); if (!o.lobby) quip(rightN ? `It was ${'ABCD'[qq.right]}, and ${plural(rightN, 'blob')} knew it.` : `It was ${'ABCD'[qq.right]}. You all just swam.`);
      await play(o, 3200, (dt) => { now += dt * 1000; d.now = now; for (const p of ps) { const s = P[p.id]; if (s.fall > 0) s.fall += dt; } return false; });
      ps.forEach((p, i) => { const s = P[p.id]; if (s.fall > 0) { s.fall = 0; s.x = AR.X0 + 80 + (i + 0.5) * ((AR.W - 160) / n); s.y = TY + TH / 2; s.vx = s.vy = 0; } });
    }
    return { scores: pts, labels: labelsOf(ps, (p) => plural(pts[p.id], 'pt')) };
  },
};

// ---------------------------------------------------------------- MECHA ZIMBLORT
// The robot is a slot machine on legs. Its three reels keep turning. Pick up chips, stand under a reel and THROW.
// The reel stops on whatever it shows when the chip arrives. Your own symbol (on your phone) hurts it most.
// All three reels stopped on the same symbol is a JACKPOT. It stomps, then it deals cards along the floor.
export const MECHA = { SYM: [0, 1, 3, 4, 5], RX: [300, 475, 650], RY: 250, R: 18, FY0: 330 };
const mecha = {
  id: 'mecha', name: 'MECHA ZIMBLORT', tag: 'BOSS', color: '#7dff8a', min: 1, big: true,
  desc: ['Zimblort built a walking slot machine. Grab chips, stand under a reel and THROW to stop it.', 'Stop a reel on YOUR symbol (it is on your phone) for big damage. Three the same is a jackpot. Beat it before time runs out.'],
  async run(d, ps, o) {
    const { SYM, RX, R, FY0 } = MECHA, n = ps.length, emit = emitter(d), dmg = d.pts = zero(ps), P = d.pl = {}, dur = 110000, maxHp = 60 + n * 42;
    const I = padsFor(ps, o, 'MECHA ZIMBLORT', [['THROW', '#7dff8a']], { stick: 'MOVE' });
    Object.assign(d, { lobby: !!o.lobby, hp: maxHp, maxHp, phase: 1, reels: [0, 1, 2].map((i) => ({ pos: i * 1.7, stop: 0, sym: 0, by: null })), chips: [], shots: [], stomp: null, cards: [], coins: [], left: dur, duration: dur, now: 0, won: null, hurtAt: -9 });
    const deal = () => { const sy = shuffle(SYM); ps.forEach((p, i) => { P[p.id].sym = sy[i % sy.length]; tell(p, { tag: { text: 'YOUR SYMBOL: ' + GOODS[P[p.id].sym], c: '#2f5d46' }, msg: 'Stop a reel on ' + GOODS[P[p.id].sym], buzz: 30 }); }); };
    ps.forEach((p, i) => { P[p.id] = { x: AR.X0 + 80 + (i + 0.5) * ((AR.W - 160) / n), y: 500, vx: 0, vy: 0, fx: 0, fy: -1, chips: 1, cd: 0, flat: 0, sym: 0, ai: p.bot ? { t: 0, jx: 0, jy: 0 } : null }; });
    deal();
    let now = 0, chipT = 1, stompT = 4, cardT = 3;
    const hit = (amount, by) => { d.hp = Math.max(0, d.hp - amount); d.hurtAt = now; if (by && !o.lobby) dmg[by.id] += amount; if (o.lobby && d.hp <= 0) d.hp = maxHp; };
    await play(o, dur, (dt, el) => {
      now += dt * 1000; d.now = now; d.left = dur - el;
      const ph = d.hp > maxHp * 0.66 ? 1 : d.hp > maxHp * 0.33 ? 2 : 3; if (ph !== d.phase && !o.lobby) { d.phase = ph; emit('phase', { ph }); sfx('round'); deal(); quip(ph === 2 ? "It's dealing cards now, and your symbols just changed." : "Now it's angry. Check your phone, your symbol changed."); }
      // the reels
      for (const r of d.reels) { if (r.stop > 0) { r.stop -= dt; if (r.stop <= 0) r.by = null; } else r.pos = (r.pos + dt * (1.5 + d.phase * 0.35)) % SYM.length; }
      chipT -= dt; if (chipT <= 0 && d.chips.length < 4 + n) { chipT = 1.1; d.chips.push({ x: AR.X0 + 40 + Math.random() * (AR.W - 80), y: FY0 + 40 + Math.random() * (AR.Y1 - FY0 - 70) }); }
      // it stomps where somebody stands. A shadow first
      stompT -= dt; if (stompT <= 0 && !d.stomp) { const live = ps.filter((p) => P[p.id].flat <= 0); stompT = Math.max(2.2, 5.5 - d.phase - n * 0.15); if (live.length) { const z = P[live[rnd(live.length)].id]; d.stomp = { x: z.x, y: z.y, t: 1.25, r: 74 }; emit('shadow'); } }
      if (d.stomp) { d.stomp.t -= dt; if (d.stomp.t <= 0) { emit('stomp', { x: d.stomp.x, y: d.stomp.y }); sfx('slam'); for (const p of ps) { const s = P[p.id]; if (s.flat <= 0 && Math.hypot(s.x - d.stomp.x, (s.y - d.stomp.y) * 1.5) < d.stomp.r) { s.flat = 3.2; s.chips = 0; emit('flat', { x: s.x, y: s.y }); tell(p, { off: 1, buzz: 250, flash: '#d9463b', msg: 'FLATTENED. Back in a moment.' }); } } d.stomp = null; } }
      // from phase 2 it deals cards: a row slides across the floor with one gap in it
      if (d.phase >= 2) { cardT -= dt; if (cardT <= 0) { cardT = d.phase === 3 ? 3.2 : 4.6; const dir = Math.random() < 0.5 ? 1 : -1; d.cards.push({ x: dir > 0 ? AR.X0 - 30 : AR.X1 + 30, dir, gap: FY0 + 30 + Math.random() * (AR.Y1 - FY0 - 110), hit: {} }); sfx('swish'); } }
      for (const c of d.cards) { c.x += c.dir * 300 * dt; for (const p of ps) { const s = P[p.id]; if (!c.hit[p.id] && s.flat <= 0 && Math.abs(s.x - c.x) < 16 && !(s.y > c.gap && s.y < c.gap + 84)) { c.hit[p.id] = 1; s.vx += c.dir * 520; s.chips = Math.max(0, s.chips - 1); emit('sliced', { x: s.x, y: s.y }); sfx('hit'); tell(p, { buzz: 90, msg: 'Sliced. Find the gap in the cards.' }); } } }
      d.cards = d.cards.filter((c) => c.x > AR.X0 - 60 && c.x < AR.X1 + 60);
      for (const p of ps) {
        const s = P[p.id]; s.cd -= dt;
        if (s.flat > 0) { s.flat -= dt; if (s.flat <= 0) tell(p, { off: 0, msg: 'Back up.' }); continue; }
        let ix = 0, iy = 0, thr = false;
        if (s.ai) { jitter(s.ai, dt, 0.5, 1); let tx, ty; const ch = d.chips.slice().sort((a, b) => dist(a, s) - dist(b, s))[0];
          if (d.stomp && Math.hypot(s.x - d.stomp.x, s.y - d.stomp.y) < 110) { tx = s.x + (s.x - d.stomp.x) * 3; ty = s.y + (s.y - d.stomp.y) * 3; } else if (s.chips <= 0 && ch) { tx = ch.x; ty = ch.y; } else { const k = Math.abs(Math.round(s.ai.jx * 2)) % 3; tx = RX[k] + s.ai.jx * 40; ty = FY0 + 50; const r = d.reels[k]; if (Math.abs(s.x - RX[k]) < 60 && s.y < FY0 + 90 && r.stop <= 0 && s.cd <= 0 && SYM[Math.floor((r.pos + 0.45 * (1.5 + d.phase * 0.35)) % SYM.length)] === s.sym && Math.random() < 0.6) thr = true; }
          const [ax, ay, l] = toward(s, tx, ty); ix = l > 10 ? ax : 0; iy = l > 10 ? ay : 0; }
        else { ix = I[p.id].x; iy = I[p.id].y; thr = I.$hit(p) >= 0; }
        push(s, ix, iy, 1350, 6, dt); keepIn(s, R, AR.X0, FY0, AR.X1, AR.Y1);
        for (let i = d.chips.length - 1; i >= 0; i--) if (s.chips < 3 && dist(d.chips[i], s) < 30) { d.chips.splice(i, 1); s.chips++; sfx('pick'); tell(p, { msg: plural(s.chips, 'chip'), buzz: 10 }); }
        for (let i = d.coins.length - 1; i >= 0; i--) if (dist(d.coins[i], s) < 28) { d.coins.splice(i, 1); if (!o.lobby) dmg[p.id] += 3; sfx('coin'); emit('coin', { x: s.x, y: s.y }); }
        if (thr && s.cd <= 0) { if (s.chips <= 0) { tell(p, { msg: 'No chips. Pick some up off the floor.' }); continue; } const k = RX.map((x, i) => [Math.abs(x - s.x), i]).sort((a, b) => a[0] - b[0])[0][1]; s.chips--; s.cd = 0.5; d.shots.push({ x: s.x, y: s.y - 20, k, t: 0, by: p.id, x0: s.x, y0: s.y - 20 }); sfx('whoosh'); tell(p, { cd: 0.5, msg: plural(s.chips, 'chip') + ' left' }); }
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (P[ps[i].id].flat <= 0 && P[ps[j].id].flat <= 0) apart(P[ps[i].id], P[ps[j].id], R);
      for (const q of d.shots) { q.t += dt / 0.45; q.x = q.x0 + (RX[q.k] - q.x0) * q.t; q.y = q.y0 + (MECHA.RY - q.y0) * q.t - Math.sin(q.t * Math.PI) * 60;
        if (q.t >= 1) { const r = d.reels[q.k], by = ps.find((p) => p.id === q.by); if (r.stop <= 0) { r.sym = SYM[Math.floor(r.pos) % SYM.length]; r.stop = 3.2; r.by = q.by; const mine = by && P[by.id].sym === r.sym; hit(mine ? 12 : 3, by); emit('reel', { k: q.k, mine, sym: r.sym }); did(by, mine ? 'HIT THEIR SYMBOL' : 'STOPPED A REEL'); sfx(mine ? 'coin' : 'tick'); if (by) tell(by, { msg: mine ? 'YOUR SYMBOL! Big hit.' : `It stopped on ${GOODS[r.sym]}. Not yours.`, buzz: mine ? [30, 30, 60] : 20 });
            if (d.reels.every((z) => z.stop > 0 && z.sym === r.sym)) { hit(40, by); emit('jackpot'); sfx('fanfare'); for (let c = 0; c < 10; c++) d.coins.push({ x: AR.X0 + 60 + Math.random() * (AR.W - 120), y: FY0 + 30 + Math.random() * (AR.Y1 - FY0 - 60) }); quip('JACKPOT!'); for (const z of d.reels) z.stop = 1.2; } } } }
      d.shots = d.shots.filter((q) => q.t < 1);
      if (d.hp <= 0 && !o.lobby) { d.won = true; return true; }
      return false;
    });
    if (!o.lobby) { if (d.won) { emit('dead'); sfx('boom'); sfx('fanfare'); say('It pays out! I have never seen one do that.'); } else { d.won = false; emit('lost'); sfx('sad'); say('It outlasted you. The house keeps half your points.'); for (const p of ps) dmg[p.id] = Math.floor(dmg[p.id] / 2); } await sleep(3200); }
    return { scores: dmg, labels: labelsOf(ps, (p) => `${dmg[p.id]} damage`) };
  },
};

// ---------------------------------------------------------------- MOON LANDING, TAKE 3
// Hosto is faking it, on a set, with wires. Side view. Lean with the stick, hold THRUST. Fuel is short.
// The phone shows speed, fuel and lean. The TV does not. Smaller pads pay more, and a pad holds one lander.
// HANG: how high the crew leaves a wreck hanging. RIG: the beam the wires run along
export const MOON = { G: 48, GROUND: 548, W: 30, HANG: 250, RIG: 104 };
const moon = {
  id: 'moon', name: 'MOON LANDING, TAKE 3', tag: 'LAND IT', color: '#cdb8ee', min: 1, big: true,
  desc: ['Land soft, and straight, on a pad. Lean with the stick. Hold THRUST to slow down. Fuel is short.', 'Small pads pay more. One lander a pad. Your phone shows your speed. Three takes.'],
  async run(d, ps, o) {
    const { G, GROUND, W, HANG } = MOON, n = ps.length, emit = emitter(d), pts = d.pts = zero(ps), P = d.pl = {}, takes = o.lobby ? 1 : 3;
    const I = padsFor(ps, o, 'MOON LANDING, TAKE 3', [['THRUST', '#f0803a']], { stick: 'LEAN', hud: 'lander' });
    Object.assign(d, { lobby: !!o.lobby, take: 0, takes, pads: [], lights: [], now: 0, left: 1, duration: 1 });
    let now = 0;
    // A crash stays where it happened: the lander lies there a moment, then its own wire hauls it straight up and it
    // swings. s.x and s.y are always where it is drawn, so what bumps you is what you see. up: 0 on the ground, 1 at the top.
    const wreck = (s) => { s.st = 'crash'; s.up = 0; s.dn = 0; s.wire = s.fx = s.x; s.fy = s.y; s.sw = 0; s.swv = clamp(s.vx * 0.012, -1.1, 1.1) || 0.6; s.vx = s.vy = 0; s.thrust = false; };
    const relaunch = (s) => { s.st = 'fly'; s.vx = s.vy = 0; s.a = 0; s.fuel = 100; };
    for (let tk = 1; tk <= takes; tk++) {
      const np = Math.max(2, Math.min(5, n >= 6 ? n - 2 : n)), widths = shuffle([76, 96, 96, 126, 126, 160]).slice(0, np).sort(() => Math.random() - 0.5), slot = (AR.W - 60) / np;
      d.take = tk; d.pads = widths.map((w, i) => ({ x: AR.X0 + 30 + slot * (i + 0.5) + (Math.random() - 0.5) * (slot - w - 20), w, val: w <= 76 ? 5 : w <= 96 ? 3 : w <= 126 ? 2 : 1, by: null, vx: tk === 3 && i === 0 ? 50 : 0 })); d.lights = [];
      const fuel0 = tk === 2 ? 70 : 100;
      ps.forEach((p, i) => { P[p.id] = { x: AR.X0 + 60 + (i + 0.5) * ((AR.W - 120) / n), y: 176, vx: (Math.random() - 0.5) * 30, vy: 0, a: 0, fuel: fuel0, thrust: false, st: 'fly', sw: 0, swv: 0, score: 0, wire: AR.X0 + 60 + (i + 0.5) * ((AR.W - 120) / n), ai: p.bot ? { pad: null, t: Math.random() * 1.5, sk: 0.6 + Math.random() * 0.35 } : null }; tell(p, { off: 0, msg: 'Take ' + tk, h: { v: 0, f: fuel0, a: 0, alt: 300, st: 'fly' } }); });
      emit('take', { tk }); sfx('clap'); if (!o.lobby) say(tk === 1 ? 'Nice and gentle on the first take.' : tk === 2 ? "There's less fuel in the budget for take two." : "For take three a pad moves, and some of the lights aren't screwed in.");
      let lastCast = 0, lightT = 5, tT = 0, over = 0;
      await play(o, 42000, (dt) => {
        now += dt * 1000; d.now = now; tT += dt;
        for (const pd of d.pads) if (pd.vx) { pd.x += pd.vx * dt; let lo = AR.X0 + pd.w / 2, hi = AR.X1 - pd.w / 2; for (const q of d.pads) if (q !== pd) { const room = (q.w + pd.w) / 2 + 16; if (q.x < pd.x) lo = Math.max(lo, q.x + room); else hi = Math.min(hi, q.x - room); } if (pd.x < lo) pd.vx = Math.abs(pd.vx); else if (pd.x > hi) pd.vx = -Math.abs(pd.vx); for (const p of ps) { const s = P[p.id]; if (s.st === 'down' && pd.by === p.id) s.x += pd.vx * dt; } }
        if (tk === 3) { lightT -= dt; if (lightT <= 0) { lightT = 3.2; d.lights.push({ x: AR.X0 + 60 + Math.random() * (AR.W - 120), y: 120, vy: 0 }); emit('light'); sfx('tick'); } }
        for (const L of d.lights) { L.vy += 260 * dt; L.y += L.vy * dt; for (const p of ps) { const s = P[p.id]; if (s.st === 'fly' && Math.hypot(s.x - L.x, s.y - L.y) < 44 && !L.hit) { L.hit = 1; s.vy += 70; s.vx += (s.x - L.x) * 3; s.a += 0.6 * (Math.sign(s.x - L.x) || 1); emit('bonk', { x: s.x, y: s.y }); sfx('thud'); tell(p, { buzz: 80 }); } } }
        d.lights = d.lights.filter((L) => L.y < GROUND);
        let flying = 0;
        for (const p of ps) {
          const s = P[p.id], inp = I[p.id];
          if (s.st === 'crash') {
            s.dn += dt; if (s.dn > 0.45) s.up = Math.min(1, s.up + dt / 1.1);
            const k = s.up * s.up * (3 - 2 * s.up); s.swv += (-s.sw * 6 - s.swv * 0.6) * dt; s.sw += s.swv * dt * k;
            for (const q of ps) { const z = P[q.id], gap = s.wire - z.wire; if (z !== s && z.st === 'crash' && Math.abs(gap) < 76) s.wire = clamp(s.wire + (gap || (q.id < p.id ? 1 : -1)) / Math.abs(gap || 1) * 90 * k * dt, AR.X0 + 60, AR.X1 - 60); } // two wrecks in one place: their wires slide apart along the rig
            s.x = s.wire + Math.sin(s.sw) * 60 * k; s.y = s.fy + (HANG - s.fy) * k;
            for (const q of ps) { const z = P[q.id]; if (z.st === 'fly' && now > (z.bumpT || 0) && Math.hypot(z.x - s.x, z.y - s.y) < 40) { z.bumpT = now + 700; z.vx += (Math.sign(z.x - s.x) || 1) * 70; z.a += (Math.sign(z.x - s.x) || 1) * 0.25; emit('bonk', { x: (z.x + s.x) / 2, y: (z.y + s.y) / 2 }); sfx('thud'); tell(q, { buzz: 60 }); } } // one knock, not one every step
            if (o.lobby && s.up >= 1 && s.dn > 2.2) { relaunch(s); tell(p, { off: 0 }); }
            continue;
          }
          s.wire += (s.x - s.wire) * Math.min(1, dt * 4); // the wire rides along the rig over whoever is on it
          if (s.st === 'tip') { s.x += (s.roll - s.x) * Math.min(1, dt * 5); s.wire = s.x; } // knocked over the edge of the pad
          if (s.st !== 'fly') continue; flying++;
          let lean = 0, th = false;
          if (s.ai) { const ai = s.ai; ai.t -= dt; if (!ai.pad || (ai.pad.by && ai.pad.by !== p.id) || ai.t <= 0) { ai.t = 2; ai.pad = d.pads.filter((q) => !q.by).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x) - (b.val - a.val) * 30)[0] || d.pads[0]; }
            const dx = ai.pad.x - s.x, wantVx = clamp(dx * 0.9, -60, 60), wantA = clamp((wantVx - s.vx) * 0.02, -0.5, 0.5), alt = GROUND - s.y; lean = clamp((wantA - s.a) * 3, -1, 1);
            const wantVy = alt > 140 ? 70 : alt > 50 ? 38 : 16 + (1 - ai.sk) * 30; th = s.vy > wantVy; }
          else { lean = inp.x; th = !!(inp.b & 1); I.$hit(p); }
          s.a = clamp(s.a + lean * 2.2 * dt, -1.2, 1.2);
          s.thrust = th && s.fuel > 0;
          if (s.thrust) { s.fuel = Math.max(0, s.fuel - 13 * dt); s.vx += Math.sin(s.a) * 150 * dt; s.vy -= Math.cos(s.a) * 150 * dt; }
          s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.x < AR.X0 + W) { s.x = AR.X0 + W; s.vx = Math.abs(s.vx) * 0.4; } if (s.x > AR.X1 - W) { s.x = AR.X1 - W; s.vx = -Math.abs(s.vx) * 0.4; } if (s.y < 150) { s.y = 150; s.vy = Math.abs(s.vy) * 0.3; }
          if (s.y >= GROUND - 28) { // touch down
            const pd = d.pads.find((q) => Math.abs(q.x - s.x) < q.w / 2), soft = s.vy < 46 && Math.abs(s.a) < 0.3 && Math.abs(s.vx) < 44;
            s.y = GROUND - 28;
            if (pd && soft && !pd.by) { pd.by = p.id; s.st = 'down'; s.thrust = false; s.a = 0; s.vx = s.vy = 0; const add = pd.val + (s.vy < 22 ? 1 : 0); s.score = add; if (!o.lobby) pts[p.id] += add; emit('land', { x: s.x, y: s.y, val: add, pid: p.id }); did(p, 'LANDED IT'); sfx('fanfare'); tell(p, { msg: `LANDED! +${add}`, buzz: [40, 40, 100], flash: '#5bb04a' }); }
            else if (pd && soft && pd.by) { const other = ps.find((q) => q.id === pd.by), z = P[other.id]; z.st = 'tip'; z.roll = pd.x + (Math.sign(z.x - s.x) || 1) * (pd.w / 2 + 34); if (!o.lobby) pts[other.id] -= z.score; pd.by = null; s.vy = -70; s.y -= 6; emit('tip', { x: z.x, y: z.y, pid: other.id }); sfx('crash'); tell(other, { msg: `${p.name} landed on you. You tipped over.`, buzz: 200, flash: '#d9463b' }); tell(p, { msg: 'You knocked them over. Land again.' }); }
            else { const vx = s.vx, vy = s.vy, a = s.a; wreck(s); emit('crash', { x: s.x, y: GROUND - 28, pid: p.id }); sfx('crash'); tell(p, { off: 1, msg: !pd ? 'Missed the pad.' : vy >= 46 ? 'Too fast.' : Math.abs(a) >= 0.3 ? 'Not straight.' : Math.abs(vx) >= 44 ? 'Sliding sideways.' : 'Too rough.', buzz: 200, flash: '#d9463b' }); }
          }
        }
        if (now - lastCast > 90) { lastCast = now; for (const p of ps) { const s = P[p.id]; tell(p, { h: { v: Math.round(s.vy), f: Math.round(s.fuel), a: Math.round(s.a * 57), alt: Math.round(GROUND - 28 - s.y), st: s.st, vx: Math.round(s.vx) } }); } }
        if (o.lobby) { for (const pd of d.pads) if (pd.by && Math.random() < dt * 0.3) { const q = ps.find((z) => z.id === pd.by); pd.by = null; const s = P[q.id]; s.y -= 40; relaunch(s); s.vy = -190; } return false; } // practice: it takes off again from its pad
        if (!flying) over += dt; return over > 2 && tT > 1.5; // the last wreck still gets hauled up
      });
      if (o.lobby) break;
      await sleep(500);
    }
    return { scores: pts, labels: labelsOf(ps, (p) => plural(pts[p.id], 'pt')) };
  },
};
export const BATCH7A = [quiz, mecha, moon];
