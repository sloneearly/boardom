// PROP SWORD DUEL: foam swords from the props department. tv_swords.js draws it, sword_view.js is the view from
// behind the sword (the phones show it, and so do the two old TV sets beside the arena).
// There are three lines: HIGH, MID and LOW. The stick holds your guard on one of them. STRIKE swings at the line
// you are on. A swing takes half a second to wind up, and everybody can see where it is going.
//   your guard is on that line      BLOCKED. The attacker is stunned, and wide open
//   your guard is somewhere else    HIT. You lose a heart
//   you move the stick mid wind-up  a FEINT: the swing changes line, once
// Two players: one bout, first to 3 hits. Three or more: a knock-out bracket, drawn at random on the TV, one bout at a
// time. Everyone who is not fighting bets on each bout (Slone's note). It runs longer than other games, on purpose.
import { tick, sleep, sfx, say, setView, waitView, onInput, cast, ask, shuffle, SPEED } from './game.js?v=12250954';
import { tell, labelsOf } from './biggames.js?v=12250954';
import { clamp, emitter, wires } from './kit.js?v=12250954';

export const SWORD = { WIND: 0.52, STRIKE: 0.2, STUN: 0.9, HURT: 0.75, LINES: ['HIGH', 'MID', 'LOW'] };
const PAY = [10, 6, 3, 3, 1, 1, 1, 1], STAKES = [1, 2, 3];
const ROUND_NAMES = { 8: ['QUARTER FINAL', 'SEMI FINAL', 'THE FINAL'], 4: ['SEMI FINAL', 'THE FINAL'], 2: ['THE FINAL'] };
const DUMMY = { id: '$dummy', name: 'THE DUMMY', char: null, bot: true, dummy: true };

const swords = {
  id: 'swords', name: 'PROP SWORD DUEL', tag: 'FENCING', color: '#d9463b', min: 2, max: 8, duel: true, big: true, ring: true,
  desc: ['Hold your guard HIGH, MID or LOW with the stick. STRIKE swings where your guard is.', 'Block a swing and they are stunned. Three or more players: a bracket, and the rest bet on every bout.'],
  async run(d, ps, o) {
    const emit = emitter(d), F = d.f = {}, I = wires(ps, onInput, o);
    const fresh = (p, hp) => (F[p.id] = { line: 1, st: 'guard', tt: 0, wl: 1, feint: false, hp, max: hp, cd: 0.6, hits: 0, blocks: 0, ai: p.bot ? { t: 0.8 + Math.random(), see: 0, want: 1, skill: p.dummy ? 0.25 : 0.45 + Math.random() * 0.25, rip: 0 } : null });
    const padView = (p, sub) => setView(p, { screen: 'pad', title: 'PROP SWORD DUEL', hud: 'sword', stick: 'GUARD: UP / MID / DOWN', btns: [['STRIKE', '#d9463b']], ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, status: sub || '' });
    Object.assign(d, { lobby: !!o.lobby, stage: 'fight', a: null, b: null, boutT: 0, br: null, bets: {}, betTotal: [0, 0], cur: null, text: '', sd: false, champ: null, pays: null });

    // ---- one bout between a and b. Returns the winner. spar: nobody can lose, hearts come back
    const mkBout = (a, b, hp, spar) => {
      const A = fresh(a, hp), B = fresh(b, hp), bt = { a, b, t: 0, lock: 1.2, winner: null, lastCast: -1, sd: false };
      const other = (p) => (p === a ? b : a);
      const push = (text) => { // tell both phones how things stand, right now
        for (const p of [a, b]) { if (p.bot) continue; const me = F[p.id], op = F[other(p).id], q = other(p); cast(p, { h: { me: [me.line, me.st, Math.round(me.tt * 1000), me.hp, me.wl], op: [op.line, op.st, Math.round(op.tt * 1000), op.hp, op.wl], oc: q.char, on: q.name, max: me.max, txt: text && text[p.id] ? text[p.id] : undefined, at: Date.now() } }); }
        bt.lastCast = bt.t;
      };
      const land = (att, def) => { // att's swing arrives
        const X = F[att.id], Y = F[def.id];
        X.feint = false;
        if (Y.st === 'wind' && Y.tt < 0.09) { // both swings arrive together
          if (Y.wl === X.wl) { X.st = Y.st = 'stun'; X.tt = Y.tt = 0.55; emit('clash', { line: X.wl }); sfx('slam'); for (const p of [att, def]) tell(p, { buzz: 60 }); push({ [att.id]: 'CLASH!', [def.id]: 'CLASH!' }); return; }
          Y.tt = 0; // the other swing lands too, in its own turn
        }
        if (Y.st === 'guard' && Y.line === X.wl) {
          X.st = 'stun'; X.tt = SWORD.STUN; Y.blocks++; Y.cd = 0; emit('block', { by: def.id, line: X.wl }); sfx('slam');
          tell(att, { buzz: [40, 30, 40], flash: '#8a8aa0' }); tell(def, { buzz: 25, flash: '#ffe08a' });
          push({ [att.id]: 'BLOCKED! You are stunned.', [def.id]: 'BLOCKED! Hit back now!' }); return;
        }
        if (Y.st === 'hurt') { X.st = 'strike'; X.tt = SWORD.STRIKE; return; } // already reeling: no double hits
        Y.hp = Math.max(0, Y.hp - 1); X.hits++; Y.st = 'hurt'; Y.tt = SWORD.HURT; X.st = 'strike'; X.tt = 0.32; X.cd = 0.5; bt.lock = SWORD.HURT + 0.15;
        emit('hit', { by: att.id, on: def.id, line: X.wl, hp: Y.hp }); sfx('hit'); sfx(Y.hp ? 'gasp' : 'clap');
        tell(att, { buzz: 30, flash: '#5bb04a' }); tell(def, { buzz: [80, 40, 80], flash: '#d9463b' });
        push({ [att.id]: 'HIT!', [def.id]: 'OUCH!' });
        if (Y.hp <= 0) { if (spar) { Y.hp = Y.max; emit('respawn', { pid: def.id }); } else bt.winner = att; }
      };
      bt.step = (dt) => {
        if (bt.winner) return;
        bt.t += dt; bt.lock -= dt;
        for (const p of [a, b]) {
          const X = F[p.id], q = other(p), Y = F[q.id]; X.cd -= dt;
          let want = 1, press = false;
          if (X.ai) { // bots: read the wind-up some of the time, swing now and then, sometimes change their mind halfway
            const ai = X.ai; ai.t -= dt;
            if (Y.st === 'wind') { ai.see += dt; if (ai.see > 0.2 + (1 - ai.skill) * 0.22 && ai.decided !== Y.wl + '' + Y.feint) { ai.decided = Y.wl + '' + Y.feint; ai.want = Math.random() < ai.skill ? Y.wl : Math.floor(Math.random() * 3); } } else { ai.see = 0; ai.decided = null; }
            if (Y.st === 'stun' && X.st === 'guard' && X.cd <= 0 && bt.lock <= 0 && Math.random() < dt * (p.dummy ? 1 : 6)) { ai.want = (Y.line + 1 + Math.floor(Math.random() * 2)) % 3; press = true; }
            else if (ai.t <= 0 && X.st === 'guard' && Y.st !== 'wind') { ai.t = (p.dummy ? 2.4 : 1.1) + Math.random() * 1.8; ai.want = Math.floor(Math.random() * 3); press = true; ai.fk = Math.random() < 0.3 ? 0.2 + Math.random() * 0.1 : 0; }
            if (X.st === 'wind' && ai.fk && SWORD.WIND - X.tt > ai.fk && !X.feint) { ai.want = (X.wl + 1 + Math.floor(Math.random() * 2)) % 3; ai.fk = 0; }
            want = ai.want;
          } else { const inp = I[p.id]; want = inp.y < -0.45 ? 0 : inp.y > 0.45 ? 2 : 1; press = I.$hit(p) >= 0; }
          if (X.st === 'guard') {
            X.line = want;
            if (press && X.cd <= 0 && bt.lock <= 0) { X.st = 'wind'; X.tt = SWORD.WIND; X.wl = X.line; X.feint = false; emit('wind', { by: p.id, line: X.wl }); sfx('swish'); tell(p, { cd: SWORD.WIND + 0.3 }); push(); }
          } else if (X.st === 'wind') {
            if (want !== X.wl && !X.feint && X.tt > SWORD.WIND * 0.4) { X.wl = want; X.line = want; X.feint = true; X.tt += 0.1; emit('feint', { by: p.id, line: want }); sfx('whoosh'); push({ [p.id]: 'FEINT!' }); }
            X.tt -= dt; if (X.tt <= 0) land(p, q);
          } else { X.tt -= dt; if (X.tt <= 0) { X.st = 'guard'; X.tt = 0; X.line = want; if (bt.t - bt.lastCast > 0.05) push(); } }
        }
        if (!spar && !bt.sd && bt.t > 45) { bt.sd = true; d.sd = true; for (const p of [a, b]) { F[p.id].hp = 1; } emit('slam', { text: 'SUDDEN DEATH', sub: 'Next hit wins' }); sfx('bell'); push(); }
        if (!spar && bt.t > 80 && !bt.winner) bt.winner = Math.random() < 0.5 ? a : b;
        if (bt.t - bt.lastCast > 0.085) push();
      };
      push();
      return bt;
    };

    // ---- the warm-up: everybody spars at once, in pairs. The TV shows the first pair
    if (o.lobby) {
      const sh = shuffle(ps), pairs = []; for (let i = 0; i < sh.length; i += 2) pairs.push([sh[i], sh[i + 1] || DUMMY]);
      d.stage = 'spar'; d.a = pairs[0][0].id; d.b = pairs[0][1].id; d.dummy = pairs.some((q) => q[1] === DUMMY);
      for (const p of ps) padView(p);
      const bouts = pairs.map(([a, b]) => mkBout(a, b, 3, true));
      for (const [a, b] of pairs) { tell(a, { msg: 'Sparring with ' + b.name }); tell(b, { msg: 'Sparring with ' + a.name }); }
      await tick(o.dur || 40000, (dt) => { for (let left = dt; left > 1e-6; left -= 0.02) for (const bt of bouts) bt.step(Math.min(0.02, left)); d.boutT = bouts[0].t; return o.done(); }, 16);
      onInput(null); return { scores: Object.fromEntries(ps.map((p) => [p.id, 0])), labels: {} };
    }

    const fight = async (a, b, hp, title) => {
      Object.assign(d, { stage: 'fight', a: a.id, b: b.id, boutT: 0, sd: false, text: title });
      for (const p of [a, b]) { padView(p, 'vs ' + (p === a ? b : a).name); tell(p, { msg: 'FIGHT! vs ' + (p === a ? b : a).name, buzz: [60, 40, 60], tag: { text: title, c: '#d9463b' } }); I.$clear(p); }
      const bt = mkBout(a, b, hp, false);
      emit('fight', { title }); sfx('bell');
      await tick(100000, (dt) => { for (let left = dt; left > 1e-6; left -= 0.02) bt.step(Math.min(0.02, left)); d.boutT = bt.t; return !!bt.winner; }, 16);
      const w = bt.winner, l = w === a ? b : a;
      d.stage = 'ko'; d.ko = { w: w.id, l: l.id }; emit('ko', { w: w.id, l: l.id }); sfx('fanfare');
      tell(w, { msg: 'YOU WIN THE BOUT!', buzz: [60, 40, 120], flash: '#5bb04a' }); tell(l, { msg: 'Knocked out.', buzz: 200, flash: '#d9463b', off: 1 });
      return [w, l];
    };

    // ---- two players: one bout
    if (ps.length === 2) {
      say('First to three hits.');
      const [w] = await fight(ps[0], ps[1], 3, 'FIRST TO 3 HITS');
      d.champ = w.id; await sleep(2600);
      onInput(null);
      return { scores: Object.fromEntries(ps.map((p) => [p.id, F[p.id].hits + (p === w ? 10 : 0)])), labels: labelsOf(ps, (p) => (p === w ? 'won' : 'lost') + ` ${F[p.id].hits} to ${F[ps.find((q) => q !== p).id].hits}`) };
    }

    // ---- three or more: the bracket
    const n = ps.length, size = n <= 4 ? 4 : 8, seeds = shuffle(ps), order = size === 8 ? [0, 7, 3, 4, 1, 6, 2, 5] : [0, 3, 1, 2];
    const slots = order.map((s) => (seeds[s] ? seeds[s].id : null)), byId = (id) => ps.find((p) => p.id === id);
    const rounds = []; for (let m = size / 2, r = 0; m >= 1; m /= 2, r++) rounds.push(Array.from({ length: m }, (_, i) => ({ a: r === 0 ? slots[i * 2] : null, b: r === 0 ? slots[i * 2 + 1] : null, w: null, bye: false })));
    const names = ROUND_NAMES[size], place = {}, betNet = Object.fromEntries(ps.map((p) => [p.id, 0]));
    d.br = { size, rounds, names, shown: 0, cur: null }; d.stage = 'draw';
    for (const p of ps) setView(p, waitView('The bracket is being drawn. Watch the TV.'));
    say("It's a knockout. I'm drawing the bracket."); sfx('rattle');
    // the draw: one name drops into the bracket at a time
    const filled = slots.map((id, i) => (id ? i : -1)).filter((i) => i >= 0);
    await sleep(1500);
    for (let k = 0; k < filled.length; k++) { d.br.shown = k + 1; d.br.last = filled[k]; emit('drop', { slot: filled[k] }); sfx('thunk'); const p = byId(slots[filled[k]]); tell(p, { buzz: 40 }); await sleep(620); }
    d.br.shown = 99; await sleep(900);
    // byes walk through
    for (let i = 0; i < rounds[0].length; i++) { const m = rounds[0][i]; if (m.a && !m.b) { m.w = m.a; m.bye = true; } else if (m.b && !m.a) { m.w = m.b; m.bye = true; } else if (!m.a && !m.b) m.bye = true; }
    const advance = (r, i) => { const m = rounds[r][i]; if (r + 1 < rounds.length) { const nx = rounds[r + 1][Math.floor(i / 2)]; if (i % 2 === 0) nx.a = m.w; else nx.b = m.w; } };
    rounds[0].forEach((m, i) => { if (m.bye) advance(0, i); });
    if (rounds[0].some((m) => m.bye && m.w)) { emit('bye'); say('Some of you got lucky and skip a round.'); await sleep(1600); }

    for (let r = 0; r < rounds.length; r++) {
      for (let i = 0; i < rounds[r].length; i++) {
        const m = rounds[r][i];
        if (m.w) continue;
        if (!m.a || !m.b) { m.w = m.a || m.b; m.bye = true; if (m.w) advance(r, i); continue; } // a later-round bye (five or six players)
        const a = byId(m.a), b = byId(m.b), final = r === rounds.length - 1, hp = final ? 3 : 2, title = names[r] + (rounds[r].length > 1 ? ' ' + (i + 1) : '');
        // ---- bets
        Object.assign(d, { stage: 'bets', a: a.id, b: b.id, bets: {}, betTotal: [0, 0], betN: [0, 0], text: title, betMs: 11000, betAt: Date.now() }); d.br.cur = [r, i];
        emit('vs', { title }); sfx('round'); say(`${title}. Place your bets.`);
        for (const p of [a, b]) { padView(p, 'You are up next'); tell(p, { msg: `YOU ARE UP: ${title}`, tag: { text: `vs ${(p === a ? b : a).name}. First to ${hp} hits`, c: '#d9463b' }, buzz: [50, 50, 50] }); }
        const crowd = ps.filter((p) => p !== a && p !== b), opts = [a, b].map((q) => ({ id: q.id, label: q.name, char: q.char, hat: q.hat }));
        await Promise.all(crowd.map((p) => {
          const room = Math.max(0, (p.coins || 0) + Math.min(0, betNet[p.id])), stakes = STAKES.filter((s) => s <= room), free = !stakes.length;
          const view = free ? { screen: 'choice', prompt: `WHO WINS? ${title}`, options: opts.map((q) => ({ ...q, sub: 'free guess: +1 coin' })) } : { screen: 'bet', prompt: `BET: ${title}`, options: opts, stakes, self: '-', x: 1, sx: 1 };
          return ask(p, view, 11000, null, () => ({ delay: 900 + Math.random() * 5000, value: Math.random() < 0.8 ? (free ? (Math.random() < 0.5 ? a.id : b.id) : { on: Math.random() < 0.5 ? a.id : b.id, stake: stakes[Math.floor(Math.random() * stakes.length)] }) : null }), true).then((v) => {
            const on = free ? v : v && v.on, stake = free ? 0 : Number(v && v.stake) || 0;
            if (on !== a.id && on !== b.id) { setView(p, waitView('No bet. Watch the TV.')); return; }
            if (!free && !stakes.includes(stake)) return;
            d.bets[p.id] = { on, stake }; const k = on === a.id ? 0 : 1; d.betTotal[k] += stake; d.betN[k]++; emit('bet', { side: k }); sfx('coin');
            setView(p, waitView(free ? `Your guess: ${byId(on).name}.` : `Your bet: ${stake} on ${byId(on).name}.`));
          }).catch(() => {});
        }));
        for (const p of crowd) if (!d.bets[p.id]) setView(p, waitView('No bet. Watch the TV.'));
        // ---- the bout
        const [w, l] = await fight(a, b, hp, title);
        m.w = w.id; F[l.id].out = true; place[l.id] = rounds.length - r; // lost in the final = 1 round from the end
        // ---- pay the bets
        const lines = [];
        for (const [pid, bet] of Object.entries(d.bets)) { const p = byId(pid), won = bet.on === w.id, amt = bet.stake ? (won ? bet.stake : -bet.stake) : won ? 1 : 0; betNet[pid] += amt; if (amt) lines.push([pid, amt]); if (p) { tell(p, { buzz: won ? [40, 40, 40] : 120 }); setView(p, waitView(won ? `Your bet won. +${amt || 0} when this is over.` : bet.stake ? `Your bet lost. -${bet.stake}.` : 'Wrong guess.')); } }
        d.pays = lines; d.br.cur = null;
        await sleep(2900);
        setView(l, waitView('You are out. You can still bet.'));
        advance(r, i); d.stage = 'bracket'; d.pays = null; emit('adv', { r, i }); sfx('whoosh');
        if (!final) await sleep(2400);
      }
    }
    const champ = byId(rounds[rounds.length - 1][0].w); d.champ = champ.id; d.stage = 'champ'; place[champ.id] = 0; emit('champ', { pid: champ.id }); sfx('fanfare'); say(`${champ.name} wins the tournament.`);
    for (const p of ps) setView(p, waitView(p === champ ? 'CHAMPION!' : 'It is over.'));
    await sleep(3600);
    onInput(null);
    // place 0 = champion, 1 = lost the final, 2 = lost a semi final, 3 = lost a quarter final
    const rankPay = (pl) => (pl === 0 ? PAY[0] : pl === 1 ? PAY[1] : pl === 2 ? PAY[2] : PAY[4]);
    const deltas = Object.fromEntries(ps.map((p) => [p.id, Math.max(-(p.coins || 0), rankPay(place[p.id] ?? 3) + betNet[p.id])]));
    const what = ['champion', 'lost the final', 'lost a semi final', 'lost a quarter final'];
    return { deltas, labels: labelsOf(ps, (p) => what[place[p.id] ?? 3] + (betNet[p.id] ? `, bets ${betNet[p.id] > 0 ? '+' : ''}${betNet[p.id]}` : '')) };
  },
};
export const SWORD_GAMES = [swords];
