// BLACK MARKET: the trading-pit card game, in an alley behind the studio. tv_market.js draws it. The hand is on the
// phone (marketScreen in phone_big5.js). The rules, as the warm-up screen spells them out (RULES in content.js):
//   1  Collect 9 cards of ONE kind.
//   2  Pick up to 4 cards of one kind you do not want. That is your OFFER.
//   3  Everyone sees the NUMBER of cards in your offer. Nobody sees what kind they are.
//   4  Tap a player who offers the SAME number. You swap, blind.
//   5  Nine of a kind: RING THE BELL. You win the round and score what your goods are worth.
//   6  The ZIMBLORT card: whoever holds it at the bell loses 3. From round 2 there is a TAX GHOST card too: minus 4.
// Nobody else scores much: a point for every card past five in their best set. Three rounds. A talking game.
import { tick, sleep, sfx, say, setView, onInput, cast, shuffle, SPEED, did } from './game.js?v=12271139';
import { tell, labelsOf } from './biggames.js?v=12271139';
import { emitter, plural } from './kit.js?v=12271139';
import { GOODS } from './market_art.js?v=12271139';

export const MARKET = { SET: 9, ROUND: 60000, ZIM: 3, TAX: 4 };

const market = {
  id: 'market', name: 'BLACK MARKET', tag: 'TRADING', color: '#f0c22a', min: 3, big: true,
  desc: ['Collect 9 cards of one kind. Offer up to 4 cards of one kind: everyone sees how many, nobody sees what.', 'Tap a player offering the same number to swap blind. Nine of a kind: ring the bell. Do not hold the Zimblort.'],
  async run(d, ps, o) {
    const n = ps.length, SET = MARKET.SET, rounds = o.lobby ? 1 : 3, emit = emitter(d), H = {}, pts = d.pts = Object.fromEntries(ps.map((p) => [p.id, 0])), wins = Object.fromEntries(ps.map((p) => [p.id, 0]));
    const kinds = shuffle(GOODS.map((_, i) => i)).slice(0, n);
    Object.assign(d, { lobby: !!o.lobby, round: 0, rounds, phase: 'deal', pl: {}, kinds, vals: {}, offers: {}, left: MARKET.ROUND, duration: MARKET.ROUND, bell: null, now: 0, trades: 0 });
    for (const p of ps) d.pl[p.id] = { best: 0, n: 0, ai: p.bot ? { t: 1 + Math.random() * 2, goal: null } : null };
    let now = 0, live = false, belled = null;
    const count = (hand) => { const c = {}; for (const k of hand) c[k] = (c[k] || 0) + 1; return c; };
    const bestOf = (hand) => { const c = count(hand); let bk = null, bn = 0; for (const k of kinds) if ((c[k] || 0) > bn) { bn = c[k]; bk = k; } return [bk, bn]; };
    const sync = (p, msg) => {
      const hand = H[p.id], c = count(hand), [bk, bn] = bestOf(hand); d.pl[p.id].best = bn; d.pl[p.id].n = hand.length;
      if (p.bot) return;
      cast(p, { mk: { hand: c, offer: d.offers[p.id] ? d.offers[p.id].k : 0, of: d.offers[p.id] ? d.offers[p.id].kind : null, kinds, vals: d.vals, round: d.round, rounds, live, bell: bn >= SET, best: [bk, bn], others: ps.filter((q) => q !== p).map((q) => [q.id, q.name, q.char, d.offers[q.id] ? d.offers[q.id].k : 0]), msg: msg || undefined, tax: d.round >= 2 } });
    };
    const syncAll = () => { for (const p of ps) sync(p); };
    const post = (p, kind, k) => { // put k cards of one kind on offer
      const c = count(H[p.id]); k = Math.max(1, Math.min(4, k | 0));
      if (!live || !(c[kind] >= k)) return;
      d.offers[p.id] = { kind, k, at: now }; emit('offer', { pid: p.id, k }); sfx('pick'); syncAll();
    };
    const take = (p, q) => { // p takes q's offer: both must be offering the same number
      const a = d.offers[p.id], b = d.offers[q.id];
      if (!live || !a || !b || a.k !== b.k || p === q) return false;
      const give = (from, to, of) => { for (let i = 0; i < of.k; i++) { const j = H[from.id].indexOf(of.kind); if (j >= 0) { H[from.id].splice(j, 1); H[to.id].push(of.kind); } } };
      give(p, q, a); give(q, p, b); delete d.offers[p.id]; delete d.offers[q.id]; d.trades++;
      emit('trade', { a: p.id, b: q.id, k: a.k }); did(p, 'MADE A SWAP'); did(q, 'MADE A SWAP'); sfx('swish'); sfx('coin');
      const got = (kind, k) => `You got ${k} ${kind === 'Z' ? 'ZIMBLORT. Oh no' : kind === 'T' ? 'TAX GHOST. Oh no' : GOODS[kind]}.`;
      for (const [x, of] of [[p, b], [q, a]]) { tell(x, { buzz: of.kind === 'Z' || of.kind === 'T' ? [80, 40, 80] : 25, flash: of.kind === 'Z' || of.kind === 'T' ? '#d9463b' : '#5bb04a' }); sync(x, got(of.kind, of.k)); }
      syncAll(); return true;
    };
    const ring = (p) => { const [bk, bn] = bestOf(H[p.id]); if (!live || bn < SET || belled) return; belled = { p, kind: bk }; };
    onInput((p, m) => {
      if (m.type !== 'g' || !H[p.id]) return;
      if (m.rdy && o.ready) o.ready(p);
      if (m.act === 'offer') post(p, m.kind === 'Z' || m.kind === 'T' ? m.kind : Number(m.kind), m.k);
      else if (m.act === 'cancel') { delete d.offers[p.id]; syncAll(); }
      else if (m.act === 'take') { const q = ps.find((z) => z.id === m.pid); if (q && !take(p, q)) sync(p, d.offers[p.id] ? 'They are not offering that number any more.' : 'Offer the same number first.'); }
      else if (m.act === 'bell') ring(p);
    });
    for (const p of ps) setView(p, { screen: 'market', title: 'BLACK MARKET' });

    for (let r = 1; r <= rounds; r++) {
      // ---- deal: nine of each kind, plus the bad cards, shuffled and shared out as evenly as it goes
      const deck = []; for (const k of kinds) for (let i = 0; i < SET; i++) deck.push(k);
      deck.push('Z'); if (r >= 2 && !o.lobby) deck.push('T');
      const sh = shuffle(deck), order = shuffle(ps); for (const p of ps) H[p.id] = [];
      sh.forEach((c, i) => H[order[i % n].id].push(c));
      const worth = shuffle([8, 9, 10, 11, 12, 13, 14, 15]).slice(0, n); d.vals = Object.fromEntries(kinds.map((k, i) => [k, worth[i]]));
      Object.assign(d, { round: r, phase: 'deal', offers: {}, bell: null, left: MARKET.ROUND }); belled = null; live = false;
      emit('deal', { r }); sfx('rattle'); syncAll();
      if (!o.lobby) say(r === 1 ? 'Trade until you have nine the same, then ring that bell.' : r === 2 ? 'Somebody shuffled the Tax Ghost into this deck.' : 'Last round.');
      await sleep(o.lobby ? 1200 : 2600);
      d.phase = 'trade'; live = true; emit('open'); sfx('bell'); syncAll();
      const t0 = now;
      await tick(o.lobby ? (o.dur || 40000) : MARKET.ROUND, (dt, el) => {
        now = t0 + el; d.now = now; d.left = MARKET.ROUND - el;
        for (const p of ps) { // bots: keep the kind they hold most of, put the smallest other pile on offer, take any offer that matches
          const ai = d.pl[p.id].ai; if (!ai) continue; ai.t -= dt; if (ai.t > 0) continue; ai.t = 0.7 + Math.random() * 1.6;
          const hand = H[p.id], c = count(hand), [bk, bn] = bestOf(hand);
          if (bn >= SET) { ring(p); continue; }
          const mine = d.offers[p.id], match = mine && ps.find((q) => q !== p && d.offers[q.id] && d.offers[q.id].k === mine.k);
          if (match) { take(p, match); continue; }
          if (mine && now - mine.at < 5000) continue;
          const piles = Object.keys(c).map((k) => (k === 'Z' || k === 'T' ? k : Number(k))).filter((k) => k !== bk).sort((a, b) => (a === 'Z' || a === 'T' ? -1 : b === 'Z' || b === 'T' ? 1 : c[a] - c[b]));
          if (!piles.length) continue;
          // match a number that is already on the floor when it can
          const want = ps.filter((q) => q !== p && d.offers[q.id]).map((q) => d.offers[q.id].k), pile = piles.find((k) => want.includes(Math.min(4, c[k]))) || piles[Math.floor(Math.random() * Math.min(2, piles.length))];
          const k = want.find((w) => w <= c[pile]) || Math.min(4, c[pile]);
          post(p, pile, k);
        }
        if (o.lobby && belled) { const b = belled; belled = null; emit('bell', { pid: b.p.id }); sfx('bell'); tell(b.p, { buzz: [60, 40, 60] }); sync(b.p, 'That is the bell. In the real game you would win the round.'); }
        return o.lobby ? o.done() : !!belled;
      }, 60);
      if (o.lobby) break;
      // ---- the bell, or the clock: show every hand and settle up
      live = false; d.phase = 'bell'; d.offers = {};
      const res = {}; let zim = null, tax = null;
      for (const p of ps) { const [bk, bn] = bestOf(H[p.id]), c = count(H[p.id]); let add = belled && belled.p === p ? d.vals[bk] : Math.max(0, bn - 5); if (c.Z) { add -= MARKET.ZIM; zim = p.id; } if (c.T) { add -= MARKET.TAX; tax = p.id; } res[p.id] = { kind: bk, n: bn, add, z: !!c.Z, t: !!c.T }; pts[p.id] += add; }
      if (belled) wins[belled.p.id]++;
      d.bell = { pid: belled ? belled.p.id : null, kind: belled ? belled.kind : null, res, zim, tax };
      emit('bell', { pid: d.bell.pid }); sfx(belled ? 'bell' : 'whistle'); if (belled) sfx('fanfare');
      say(belled ? `${belled.p.name} rings the bell with nine ${GOODS[belled.kind]}!` : 'Not one of you rang my bell.');
      for (const p of ps) { const x = res[p.id]; tell(p, { buzz: belled && belled.p === p ? [60, 40, 120] : x.add < 0 ? 200 : 30 }); sync(p, belled && belled.p === p ? `YOU RANG THE BELL! +${x.add}` : `Round over. ${x.add >= 0 ? '+' : ''}${x.add}${x.z ? ' (Zimblort)' : ''}${x.t ? ' (Tax Ghost)' : ''}`); }
      await sleep(5200);
    }
    onInput(null);
    return { scores: Object.fromEntries(ps.map((p) => [p.id, pts[p.id]])), labels: labelsOf(ps, (p) => `${plural(pts[p.id], 'pt')}${wins[p.id] ? ', ' + wins[p.id] + (wins[p.id] === 1 ? ' bell' : ' bells') : ''}`) };
  },
};
export const MARKET_GAMES = [market];
