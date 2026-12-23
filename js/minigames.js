// BOARDOM minigames: the rules. How each one is drawn on the TV is in tv_mg.js.
//
// Every minigame is an object:
//   id, name, tag, color   what the how-to card shows
//   desc                   one or two plain lines of rules. No joke line: the game is the joke
//   min, max               how many players it works with (default 1 to 8)
//   format                 'ffa' (default) or 'teams' (two teams)
//   duel                   true if it also works as a 2-player duel
//   practice               false to skip the practice offer (pure luck games)
//   run(d, ps, o)          plays it. d is a blank object the TV can read, ps are the players,
//                          o.practice is true for the practice round, o.teams = [redIds, blueIds].
//                          Returns { scores, higher } to be ranked, or { deltas } in coins. Plus labels.
import * as C from './content.js?v=12230740';
import { ask, sleep, tick, say, sfx, setView, waitView, onInput, cast, gnow, SPEED, rand, pick, shuffle, gauss, clean, safeText } from './game.js?v=12230740';
import { BIG } from './biggames.js?v=12230740';
import { makeRoad, readTape, botTape, CLIP, CLIP_MS } from './drive.js?v=12230740';
import { HOUSE_PROMPTS, HOUSE_CRASHES } from './slone.js?v=12230740';
import { BIG2 } from './biggames2.js?v=12230740';
import * as OPS from './ops.js?v=12230740';
import { FPGAMES } from './fpgames.js?v=12230740';
import { FPGAMES2 } from './fpgames2.js?v=12230740';
import { FPGAMES3 } from './fpgames3.js?v=12230740';
import { BIG3 } from './biggames3.js?v=12230740';
import { BIG4 } from './biggames4.js?v=12230740';
import { BIG5 } from './biggames5.js?v=12230740';

const labelsOf = (ps, fn) => Object.fromEntries(ps.map((p) => [p.id, fn(p)]));
const zero = (ps, v = 0) => Object.fromEntries(ps.map((p) => [p.id, v]));
const all = (ps, view) => { for (const p of ps) setView(p, typeof view === 'function' ? view(p) : view); };

const byName = (ps, id) => (ps.find((p) => p.id === id) || { name: 'Somebody' }).name;
export const MINIGAMES = [
  {
    id: 'mash', name: 'MASHTERPIECE', tag: 'SIMPLE', color: '#e8553a', duel: true,
    desc: ['Tap the button as fast as you can.', 'Most taps wins.'],
    async run(d, ps, o) {
      const dur = o.practice ? 3000 : 8000, rate = {}, acc = {};
      d.taps = zero(ps); d.duration = dur; d.left = dur;
      for (const p of ps) { rate[p.id] = 5 + Math.random() * 4.5; acc[p.id] = 0; }
      let live = true;
      onInput((p, m) => { if (m.type === 'tap' && live && d.taps[p.id] != null) d.taps[p.id]++; });
      all(ps, { screen: 'mash', label: 'MASH!', duration: dur * SPEED });
      await tick(dur, (dt, el) => {
        d.left = dur - el;
        for (const p of ps) if (p.bot) { acc[p.id] += rate[p.id] * dt; const k = Math.floor(acc[p.id]); acc[p.id] -= k; d.taps[p.id] += k; }
      });
      d.left = 0;
      await sleep(250); live = false; onInput(null);
      all(ps, waitView('Time. Thumbs down.'));
      return { scores: d.taps, labels: labelsOf(ps, (p) => d.taps[p.id] + ' taps') };
    },
  },
  {
    id: 'waiting', name: 'THE WAITING GAME', tag: 'SKILL', color: '#3f7fd1', duel: true,
    desc: ['A timer starts, then it disappears.', 'Tap STOP when you think it has reached the target. Closest wins.'],
    async run(d, ps, o) {
      const target = o.practice ? 5000 : 10000;
      d.start = gnow(); d.hideAfter = o.practice ? 2000 : 3000; d.target = target; d.stops = {}; d.revealed = false;
      const vals = await Promise.all(ps.map((p) => ask(p, { screen: 'button', label: 'STOP', sub: `Tap at exactly ${(target / 1000).toFixed(2)} seconds`, big: true }, target * 2, null,
        () => ({ delay: Math.max(target * 0.4, target + gauss() * target * 0.13), value: true })).then((v) => {
        const t = v === null ? target * 2 : (gnow() - d.start) / SPEED; d.stops[p.id] = t; return t;
      })));
      d.revealed = true;
      const scores = {}; ps.forEach((p, i) => { scores[p.id] = Math.abs(vals[i] - target); });
      await sleep(2500);
      return { scores, higher: false, labels: labelsOf(ps, (p) => `${(d.stops[p.id] / 1000).toFixed(2)}s, off by ${(Math.abs(d.stops[p.id] - target) / 1000).toFixed(2)}`) };
    },
  },
  {
    id: 'quickdraw', name: 'QUICK DRAW', tag: 'REFLEX', color: '#c9802a', min: 2, duel: true,
    desc: ['Wait for the TV to say DRAW. First to tap wins the round.', 'Tap early and you sit that round out. Three rounds.'],
    async run(d, ps, o) {
      const rounds = o.practice ? 1 : 3;
      d.points = zero(ps); d.rounds = rounds;
      for (let r = 1; r <= rounds; r++) {
        d.round = r; d.state = 'wait'; d.winner = null; d.fouls = []; d.reaction = 0;
        const fouled = new Set();
        const tapBy = (p) => {
          if (d.state === 'wait') { if (!fouled.has(p.id)) { fouled.add(p.id); d.fouls = [...fouled]; setView(p, waitView('Too early. You sit this round out.')); sfx('bad'); } }
          else if (d.state === 'draw' && !fouled.has(p.id) && !d.winner) { d.winner = p.id; d.reaction = Math.round((gnow() - d.drawAt) / SPEED); }
        };
        all(ps, { screen: 'tap', label: 'WAIT...', color: '#7a4a2a' });
        onInput((p, m) => { if (m.type === 'tap' && ps.includes(p)) tapBy(p); });
        const waitMs = 1800 + Math.random() * 3500;
        const botFoul = {}; for (const p of ps) if (p.bot && Math.random() < 0.08) botFoul[p.id] = Math.random() * waitMs;
        await tick(waitMs, (dt, el) => { for (const p of ps) if (botFoul[p.id] != null && el >= botFoul[p.id]) { delete botFoul[p.id]; tapBy(p); } });
        d.state = 'draw'; d.drawAt = gnow(); sfx('draw');
        for (const p of ps) if (!fouled.has(p.id)) setView(p, { screen: 'tap', label: 'TAP!!!', color: '#2faa4a' });
        const bots = ps.filter((p) => p.bot).map((p) => ({ p, at: 230 + Math.random() * 420 })).sort((a, b) => a.at - b.at);
        await tick(3000, (dt, el) => { for (const b of bots) if (!d.winner && el >= b.at) tapBy(b.p); return !!d.winner; });
        onInput(null); d.state = 'done';
        if (d.winner) { d.points[d.winner]++; sfx('coin'); }
        all(ps, (p) => waitView(d.winner === p.id ? 'You won the round!' : 'Next round soon...'));
        await sleep(2200);
      }
      return { scores: d.points, labels: labelsOf(ps, (p) => d.points[p.id] + (d.points[p.id] === 1 ? ' win' : ' wins')) };
    },
  },
  {
    id: 'boxes', name: 'PICK A BOX', tag: 'LUCK', color: '#8a5bd1', practice: false,
    desc: ['Pick a box on your phone. Some have coins. One has a bomb.', 'Two people can pick the same box.'],
    async run(d, ps) {
      const n = Math.max(4, Math.min(6, ps.length + 1));
      const pool = shuffle([12, 6, -6, 3, 0, 1]).slice(0, n);
      if (!pool.includes(-6)) pool[0] = -6;
      if (!pool.includes(12)) pool[1] = 12;
      d.count = n; d.values = null; d.picks = {}; d.open = [];
      const opts = Array.from({ length: n }, (_, i) => ({ id: String(i), label: 'BOX ' + (i + 1) }));
      await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'Pick a box!', options: opts, grid: true }, 20000, () => String(rand(n))).then((v) => {
        d.picks[p.id] = Math.max(0, Math.min(n - 1, Number(v) || 0));
      })));
      say('Opening the boxes.');
      d.values = pool;
      for (const i of shuffle([...Array(n).keys()])) { d.open.push(i); sfx(pool[i] < 0 ? 'bomb' : pool[i] > 0 ? 'coin' : 'sad'); await sleep(1000); }
      await sleep(1100);
      return { deltas: labelsOf(ps, (p) => pool[d.picks[p.id]]), labels: labelsOf(ps, (p) => 'Box ' + (d.picks[p.id] + 1)) };
    },
  },
  {
    id: 'greed', name: 'GREED MACHINE', tag: 'MIND GAMES', color: '#2faa6a', min: 2, practice: false,
    desc: ['Secretly pick a number from 1 to 10. You get that many coins.', 'If anyone else picks the same number, you both get nothing.'],
    async run(d, ps) {
      d.picks = {}; d.revealed = false;
      const opts = Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
      await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'Pick a number, 1 to 10', options: opts, grid: true }, 20000, () => String(1 + rand(10))).then((v) => {
        d.picks[p.id] = Math.max(1, Math.min(10, Number(v) || 1));
      })));
      d.revealed = true; sfx('drum'); await sleep(3200);
      const counts = {}; for (const v of Object.values(d.picks)) counts[v] = (counts[v] || 0) + 1;
      return { deltas: labelsOf(ps, (p) => (counts[d.picks[p.id]] === 1 ? d.picks[p.id] : 0)), labels: labelsOf(ps, (p) => 'picked ' + d.picks[p.id] + (counts[d.picks[p.id]] > 1 ? ' (CLASH)' : '')) };
    },
  },
  {
    id: 'quip', name: 'OPEN MIC', tag: 'FUNNY', color: '#e86fa8', min: 3, practice: false,
    desc: ['Answer the prompt on your phone. Then everyone votes.', '3 coins per vote. Most votes gets a bonus.'],
    async run(d, ps) {
      // Slone's house prompts come up first (most of the time), then the built-in ones. {p} is somebody in the room.
      const house = HOUSE_PROMPTS.filter((q) => typeof q === 'string' && q.trim()).map((q) => ({ q, bots: [] }));
      const pr = house.length && Math.random() < 0.7 ? pick(house) : pick(C.QUIP_PROMPTS), who = pick(ps).name, named = (t) => String(t).replace(/\{p\}/g, who);
      d.prompt = named(pr.q); d.stage = 'write'; d.answers = null; d.written = 0;
      say(d.prompt + '...');
      const answers = {}, botLines = [...shuffle((pr.bots || []).map(named)), ...shuffle(C.BOT_QUIPS.slice())]; // a bot answers this prompt if it can, and never repeats another bot
      await Promise.all(ps.map((p, i) => ask(p, { screen: 'text', prompt: d.prompt, max: 60 }, 60000, '', () => ({ delay: 2500 + Math.random() * 6000, value: botLines[i % botLines.length] })).then((v) => {
        answers[p.id] = safeText(clean(v, 60), '[bleeped by the network]') || pick(C.EMPTY_QUIP); d.written++;
      })));
      const order = shuffle(ps.map((p) => p.id));
      d.answers = order.map((id) => ({ text: answers[id] }));
      // read out one at a time, so the room laughs at each one. Nobody can vote before the last one is up
      d.stage = 'read'; d.votes = order.map(() => 0); d.voted = 0; d.shown = 0; say('Pens down.'); await sleep(700);
      for (let i = 0; i < order.length; i++) { d.shown = i + 1; d.at = gnow(); sfx('pop'); await sleep(1300 + Math.min(1300, d.answers[i].text.length * 28)); }
      d.stage = 'vote';
      say('Vote for your favorite!');
      await Promise.all(ps.map((p) => {
        const opts = order.map((id, i) => ({ id: String(i), label: d.answers[i].text })).filter((_, i) => order[i] !== p.id);
        return ask(p, { screen: 'choice', prompt: 'Which one is funniest?', options: opts }, 30000, null, () => ({ delay: 1500 + Math.random() * 3000, value: pick(opts).id })).then((v) => {
          const i = Number(v); if (v !== null && order[i] && order[i] !== p.id) d.votes[i]++; d.voted++;
        });
      }));
      d.stage = 'reveal'; d.authors = order; sfx('drum');
      await sleep(4500);
      const max = Math.max(...d.votes);
      const deltas = {}, labels = {};
      order.forEach((id, i) => { deltas[id] = d.votes[i] * 3 + (max > 0 && d.votes[i] === max ? 4 : 0); const tx = d.answers[i].text; labels[id] = `${d.votes[i]} ${d.votes[i] === 1 ? 'vote' : 'votes'}: "${tx.length > 22 ? tx.slice(0, 21) + '...' : tx}"`; });
      return { deltas, labels };
    },
  },
  {
    id: 'janken', name: 'JANKEN GAUNTLET', tag: 'LUCK', color: '#d9463b', min: 2, practice: false,
    desc: ['Rock paper scissors against Hosto Mosto. Everyone plays him at once.', 'First you vote: one round, best of 3 or best of 5. Beat him to win your match.'],
    async run(d, ps) {
      // Playtest 3: everyone votes on the length first, like Standoff. Then each player has their own match
      // against Hosto. He throws one hand for everybody. A tie counts for nobody.
      Object.assign(d, { state: 'vote', votes: {}, bo: 3, need: 2, round: 0, throws: {}, zthrow: null, out: {}, done: {}, wins: zero(ps), hw: zero(ps) });
      const vopts = [{ id: '1', label: 'ONE ROUND' }, { id: '3', label: 'BEST OF 3' }, { id: '5', label: 'BEST OF 5' }];
      say('How long a match? Vote on your phone.');
      await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'How long a match against Hosto?', options: vopts }, 10000, '3', () => ({ delay: 600 + rand(2000), value: pick(['1', '3', '3', '5']) })).then((v) => { d.votes[p.id] = [1, 3, 5].includes(Number(v)) ? Number(v) : 3; sfx('pick'); })));
      const tally = { 1: 0, 3: 0, 5: 0 }; for (const v of Object.values(d.votes)) tally[v]++;
      const most = Math.max(tally[1], tally[3], tally[5]), top = [1, 3, 5].filter((k) => tally[k] === most);
      const bo = top.length === 1 ? top[0] : pick(top);
      d.bo = bo; d.need = Math.ceil(bo / 2); d.state = 'agreed'; sfx('drum');
      say(top.length > 1 ? `A tie in the vote. I pick ${bo === 1 ? 'one round' : 'best of ' + bo}.` : bo === 1 ? 'Just the one round, then.' : `Best of ${bo}. First to ${d.need}.`);
      await sleep(2400);
      d.state = 'play';
      const opts = [{ id: 'rock', label: 'ROCK' }, { id: 'paper', label: 'PAPER' }, { id: 'scissors', label: 'SCISSORS' }];
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      const playing = () => ps.filter((p) => d.done[p.id] == null);
      for (let r = 1; r <= bo * 3 + 3 && playing().length; r++) {
        d.round = r; d.throws = {}; d.zthrow = null;
        const now = playing();
        for (const p of ps) if (d.done[p.id] != null) setView(p, waitView(d.done[p.id] > 0 ? 'You beat Hosto. Watch the rest.' : 'Hosto beat you. Heckle the rest.'));
        await Promise.all(now.map((p) => ask(p, { screen: 'choice', prompt: bo === 1 ? 'Throw!' : `You ${d.wins[p.id]} - ${d.hw[p.id]} Hosto. Throw!`, options: opts, grid: true }, 12000, () => pick(opts).id).then((v) => {
          d.throws[p.id] = beats[v] ? v : 'rock';
        })));
        d.zthrow = pick(Object.keys(beats)); sfx('drum'); await sleep(1500);
        let lost = 0, won = 0;
        for (const p of now) {
          const me2 = d.throws[p.id];
          if (beats[me2] === d.zthrow) { d.wins[p.id]++; won++; } else if (beats[d.zthrow] === me2) { d.hw[p.id]++; lost++; }
          if (d.wins[p.id] >= d.need) d.done[p.id] = r; else if (d.hw[p.id] >= d.need) { d.done[p.id] = -r; d.out[p.id] = r; }
        }
        sfx(won >= lost ? 'coin' : 'bad');
        if (won && !lost) say('You got me.'); else if (lost && !won) say(lost === now.length ? 'I beat all of you at once.' : 'Read you like a book.');
        await sleep(2200);
      }
      // still level after all that (a run of ties): whoever is ahead takes it
      for (const p of ps) if (d.done[p.id] == null) d.done[p.id] = d.wins[p.id] > d.hw[p.id] ? 99 : -99;
      const scores = labelsOf(ps, (p) => (d.done[p.id] > 0 ? 1000 - d.done[p.id] * 10 : 0) + d.wins[p.id] * 3 - d.hw[p.id]);
      return { scores, labels: labelsOf(ps, (p) => `${d.done[p.id] > 0 ? 'beat Hosto' : 'lost'} ${d.wins[p.id]}-${d.hw[p.id]}`) };
    },
  },
  {
    id: 'math', name: 'CLASH OF CALCULATIONS', tag: 'BRAINS', color: '#3fb0a8', duel: true,
    desc: ['Math questions. Fastest right answer gets 3 points, other right answers get 2.', 'A wrong answer loses a point.'],
    async run(d, ps, o) {
      const total = o.practice ? 1 : 4;
      d.points = zero(ps); d.total = total;
      for (let q = 1; q <= total; q++) {
        const a = 2 + rand(12), b = 2 + rand(12);
        const op = pick(['+', '-', 'x']);
        const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
        const set = new Set([ans]);
        while (set.size < 4) set.add(ans + (rand(2) ? 1 : -1) * (1 + rand(op === 'x' ? 12 : 6)));
        const opts = shuffle([...set]).map((v) => ({ id: String(v), label: String(v) }));
        d.q = q; d.question = `${a} ${op} ${b}`; d.answer = null; d.correct = [];
        const order = [];
        await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: `${a} ${op} ${b} = ?`, options: opts, grid: true }, 8000, null,
          () => ({ delay: 1500 + Math.random() * 3800, value: Math.random() < 0.7 ? String(ans) : pick(opts).id })).then((v) => {
          if (v !== null) order.push({ id: p.id, ok: Number(v) === ans });
        })));
        let first = true;
        for (const x of order) { if (x.ok) { d.points[x.id] += first ? 3 : 2; d.correct.push(x.id); first = false; } else d.points[x.id] -= 1; }
        d.answer = ans; sfx('coin'); await sleep(1800);
      }
      return { scores: d.points, labels: labelsOf(ps, (p) => d.points[p.id] + ' pts') };
    },
  },
  {
    id: 'swat', name: 'SWAT THE ZIMBLORTS', tag: 'SKILL', color: '#4a6fd1', duel: true,
    desc: ['Little Zimblorts pop up on your phone. Tap them.', 'Do not tap the red bombs.'],
    async run(d, ps, o) {
      const dur = o.practice ? 5000 : 15000, rate = {}, acc = {};
      d.scores = zero(ps); d.duration = dur; d.left = dur;
      for (const p of ps) { rate[p.id] = 0.8 + Math.random() * 0.9; acc[p.id] = 0; }
      onInput((p, m) => { if (m.type === 'score' && d.scores[p.id] != null) d.scores[p.id] = Math.max(-99, Math.min(999, Number(m.value) || 0)); });
      all(ps, { screen: 'whack', duration: dur * SPEED });
      await tick(dur, (dt, el) => {
        d.left = dur - el;
        for (const p of ps) if (p.bot) { acc[p.id] += rate[p.id] * dt; if (acc[p.id] >= 1) { acc[p.id] -= 1; d.scores[p.id] += Math.random() < 0.1 ? -2 : 1; } }
      });
      d.left = 0;
      await sleep(1200); onInput(null);
      all(ps, waitView('Time. Hands off the Zimblorts.'));
      return { scores: d.scores, labels: labelsOf(ps, (p) => d.scores[p.id] + ' swats') };
    },
  },

  // ------------------------------------------------------------ new in milestone 2
  {
    id: 'stools', name: 'MUSICAL STOOLS', tag: 'REFLEX', color: '#e86fa8', min: 3,
    desc: ['When the music stops, tap SIT. There are never enough stools.', 'Sit while it is still playing and you are out. Listen.'],
    async run(d, ps, o) {
      d.alive = ps.map((p) => p.id); d.out = {}; d.round = 0; d.sat = []; d.state = 'music'; d.stools = 0;
      const survived = zero(ps);
      const maxRounds = o.practice ? 1 : 6;
      for (let r = 1; r <= maxRounds && d.alive.length > 1; r++) {
        const alive = ps.filter((p) => d.alive.includes(p.id));
        const cut = o.practice ? 0 : Math.max(1, Math.floor(alive.length / 3));
        d.round = r; d.state = 'music'; d.sat = []; d.early = []; d.stools = alive.length - cut;
        const early = new Set();
        const tapBy = (p) => {
          if (!d.alive.includes(p.id) || early.has(p.id) || d.sat.includes(p.id)) return;
          if (d.state === 'music') { early.add(p.id); d.early = [...early]; sfx('bad'); setView(p, waitView('Sat too soon. Out!')); if (!o.practice) say(`${p.name} sat down too soon.`); }
          else if (d.state === 'stop') { d.sat.push(p.id); sfx('pick'); setView(p, waitView(d.sat.length <= d.stools ? 'You got a stool!' : 'No stool left...')); }
        };
        onInput((p, m) => { if (m.type === 'tap') tapBy(p); });
        // One SIT button the whole time, the same color before and after the music stops (playtest 3: DANCE...
        // read as a different button). The phone gives nothing away: listen to the TV.
        for (const p of alive) setView(p, { screen: 'tap', label: 'SIT', color: '#c8803a', sub: 'Tap when the music stops' });
        const musicMs = 2500 + Math.random() * 4000;
        const botEarly = {}; for (const p of alive) if (p.bot && Math.random() < 0.05) botEarly[p.id] = Math.random() * musicMs;
        let beat = 0;
        await tick(musicMs, (dt, el) => {
          if (el / 320 > beat) { beat++; sfx('note'); }
          for (const p of alive) if (botEarly[p.id] != null && el >= botEarly[p.id]) { delete botEarly[p.id]; tapBy(p); }
        });
        d.state = 'stop'; sfx('draw');
        // the button stays as it was: no new screen when the music stops
        const bots = alive.filter((p) => p.bot && !early.has(p.id)).map((p) => ({ p, at: 260 + Math.random() * 650 }));
        await tick(3000, (dt, el) => {
          for (const b of bots) if (el >= b.at && !d.sat.includes(b.p.id)) tapBy(b.p);
          return d.sat.length + early.size >= alive.length;
        });
        onInput(null); d.state = 'done';
        const safe = d.sat.slice(0, d.stools);
        const outNow = alive.filter((p) => !safe.includes(p.id));
        // Never wipe out everyone at once: if nobody sat, the round is a do-over.
        if (!o.practice && safe.length) { for (const p of outNow) d.out[p.id] = r; d.alive = safe.slice(); }
        for (const id of d.alive) survived[id] = r;
        if (outNow.length && safe.length) sfx('sad');
        for (const p of ps) setView(p, waitView(d.alive.includes(p.id) ? 'Safe. For now.' : 'You are out. Heckle the survivors.'));
        await sleep(2200);
      }
      for (const id of d.alive) survived[id] += 1;
      return { scores: survived, labels: labelsOf(ps, (p) => (d.alive.includes(p.id) ? 'LAST ONE SITTING' : 'out round ' + d.out[p.id])) };
    },
  },
  {
    id: 'tug', name: 'TUG OF WAR', tag: 'TEAMS', color: '#d9463b', min: 4, format: 'teams',
    desc: ['Two teams and one giant pot.', 'Everybody mash to pull it to your side.'],
    async run(d, ps, o) {
      const dur = o.practice ? 3500 : 10000, [red, blue] = o.teams, rate = {}, acc = {};
      d.taps = zero(ps); d.pos = 0; d.duration = dur; d.left = dur; d.winner = null;
      for (const p of ps) { rate[p.id] = 5 + Math.random() * 4; acc[p.id] = 0; }
      let live = true;
      onInput((p, m) => { if (m.type === 'tap' && live && d.taps[p.id] != null) d.taps[p.id]++; });
      all(ps, (p) => ({ screen: 'mash', label: 'PULL!', sub: red.includes(p.id) ? 'RED TEAM. Pull it left.' : 'BLUE TEAM. Pull it right.', duration: dur * SPEED, color: red.includes(p.id) ? '#d9463b' : '#4a6fd1' }));
      const pull = (ids) => ids.reduce((s, id) => s + d.taps[id], 0) / Math.max(1, ids.length);
      await tick(dur, (dt, el) => {
        d.left = dur - el;
        for (const p of ps) if (p.bot) { acc[p.id] += rate[p.id] * dt; const k = Math.floor(acc[p.id]); acc[p.id] -= k; d.taps[p.id] += k; }
        d.pos = Math.max(-1, Math.min(1, (pull(blue) - pull(red)) / 14)); // -1 = red wins, +1 = blue wins
        return Math.abs(d.pos) >= 1;
      });
      live = false; onInput(null); d.left = 0;
      d.winner = d.pos < 0 ? 'red' : d.pos > 0 ? 'blue' : 'tie';
      sfx(d.winner === 'tie' ? 'sad' : 'win');
      all(ps, (p) => waitView(d.winner === 'tie' ? 'A tie.' : (d.winner === 'red') === red.includes(p.id) ? 'YOUR TEAM WON!' : 'Your team lost.'));
      await sleep(2600);
      const win = d.winner === 'red' ? red : d.winner === 'blue' ? blue : [];
      return { deltas: labelsOf(ps, (p) => (d.winner === 'tie' ? 4 : win.includes(p.id) ? 10 : 2)), labels: labelsOf(ps, (p) => (red.includes(p.id) ? 'RED' : 'BLUE') + ', ' + d.taps[p.id] + ' taps') };
    },
  },
  {
    id: 'copy', name: 'COPY BLOB', tag: 'MEMORY', color: '#3fb0a8', duel: true,
    desc: ['The TV flashes pads in order. Repeat the pattern on your phone.', 'It gets longer every round. One mistake and you are out.'],
    async run(d, ps, o) {
      d.alive = ps.map((p) => p.id); d.out = {}; d.round = 0; d.seq = []; d.lit = -1; d.state = 'show'; d.prog = {};
      const survived = zero(ps);
      const rounds = o.practice ? 1 : 4; // 3, 4, 5 and 6 pads. Longer than that and the people who are out sit too long
      let seq = [rand(4), rand(4)];
      for (let r = 1; r <= rounds && d.alive.length > (ps.length > 1 ? 1 : 0); r++) {
        seq = [...seq, rand(4)]; d.seq = seq; d.round = r; d.state = 'show'; d.prog = {}; d.failed = [];
        const alive = ps.filter((p) => d.alive.includes(p.id));
        for (const p of alive) setView(p, waitView('Watch the TV. Memorize the pattern.'));
        await sleep(700);
        for (let i = 0; i < seq.length; i++) { d.lit = seq[i]; sfx('pad' + seq[i]); await sleep(520); d.lit = -1; await sleep(160); }
        d.state = 'input';
        const prog = {}, failed = new Set(), done = new Set();
        for (const p of alive) prog[p.id] = 0;
        d.prog = prog;
        const press = (p, i) => {
          if (prog[p.id] == null || failed.has(p.id) || done.has(p.id)) return;
          if (seq[prog[p.id]] === i) { prog[p.id]++; if (prog[p.id] >= seq.length) { done.add(p.id); sfx('pick'); setView(p, waitView('Perfect.')); } }
          else { failed.add(p.id); d.failed = [...failed]; sfx('bad'); setView(p, waitView('Wrong pad! Out.')); }
        };
        onInput((p, m) => { if (m.type === 'pad') press(p, Number(m.i)); });
        for (const p of alive) setView(p, { screen: 'pads', round: r, len: seq.length });
        const bots = alive.filter((p) => p.bot).map((p) => ({ p, next: 500 + rand(500), wrongAt: Math.random() < 0.12 + r * 0.08 ? rand(seq.length) : -1 }));
        const limit = 3000 + seq.length * 1100;
        d.left = limit; d.duration = limit;
        await tick(limit, (dt, el) => {
          d.left = limit - el;
          for (const b of bots) if (el >= b.next && !failed.has(b.p.id) && !done.has(b.p.id)) { const k = prog[b.p.id]; press(b.p, k === b.wrongAt ? (seq[k] + 1) % 4 : seq[k]); b.next = el + 380 + rand(350); }
          return failed.size + done.size >= alive.length;
        });
        onInput(null); d.state = 'done';
        const outNow = alive.filter((p) => !done.has(p.id));
        const stay = alive.filter((p) => done.has(p.id));
        if (!o.practice && stay.length) { for (const p of outNow) d.out[p.id] = r; d.alive = stay.map((p) => p.id); }
        else if (!o.practice && !stay.length) { for (const id of d.alive) survived[id] = r - 1; say('You all got that one wrong, so we stop there.'); await sleep(2000); break; }
        for (const id of d.alive) survived[id] = r;
        for (const p of ps) setView(p, waitView(d.alive.includes(p.id) ? 'Still in. Next pattern is longer.' : 'You are out.'));
        await sleep(1700);
      }
      return { scores: survived, labels: labelsOf(ps, (p) => 'round ' + survived[p.id]) };
    },
  },
  {
    id: 'colors', name: 'COLOR PANIC', tag: 'BRAINS', color: '#f0b429', duel: true,
    desc: ['A color word appears on the TV.', 'Tap the color the word is PRINTED in. Sometimes the word is honest.', 'Fastest right answer gets 3. Wrong answers lose a point.'],
    async run(d, ps, o) {
      // Playtest 3: the shapes beside the word and on the buttons made it too easy (you matched the shape, not the
      // ink), so they are gone. And now and then the word is printed in its own color, so nobody can tap the
      // "other one" on autopilot.
      const COLORS = [['RED', '#d9463b'], ['BLUE', '#4a6fd1'], ['GREEN', '#2faa4a'], ['PURPLE', '#8a5bd1'], ['ORANGE', '#e8853a'], ['PINK', '#e86fa8']];
      const total = o.practice ? 2 : 6;
      // one or two honest words in a real game, never the first question, never two in a row
      const honest = new Set(); if (!o.practice) { const k = 1 + (Math.random() < 0.5 ? 1 : 0); for (const q of shuffle([2, 3, 4, 5, 6]).slice(0, k)) honest.add(q); for (const q of [...honest]) if (honest.has(q + 1)) honest.delete(q + 1); }
      d.points = zero(ps); d.total = total;
      for (let q = 1; q <= total; q++) {
        const [word, other] = shuffle(COLORS).slice(0, 2), ink = honest.has(q) ? word : other;
        const opts = shuffle([...new Set([word, ink, ...shuffle(COLORS.filter((c) => c !== word && c !== ink)).slice(0, honest.has(q) ? 3 : 2)])]).map((c) => ({ id: c[0], label: c[0] }));
        d.q = q; d.word = word[0]; d.ink = ink[1]; d.answer = null; d.correct = []; d.honest = false;
        const order = [];
        await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'What COLOR is the word printed in?', options: opts, grid: true }, 6000, null,
          () => ({ delay: 900 + Math.random() * 2600, value: Math.random() < 0.72 ? ink[0] : pick(opts).id })).then((v) => { if (v !== null) order.push({ id: p.id, ok: v === ink[0] }); })));
        let first = true;
        for (const x of order) { if (x.ok) { d.points[x.id] += first ? 3 : 2; d.correct.push(x.id); first = false; } else d.points[x.id] -= 1; }
        d.answer = ink[0]; d.honest = ink === word; sfx('coin');
        if (d.honest) say(`It was just ${ink[0]}. No trick.`);
        await sleep(1500);
      }
      return { scores: d.points, labels: labelsOf(ps, (p) => d.points[p.id] + ' pts') };
    },
  },
  {
    id: 'stack', name: 'STACK ATTACK', tag: 'SKILL', color: '#c9802a', duel: true,
    desc: ['A can slides back and forth on your phone. Tap to drop it on the stack.', 'Sloppy drops make the tower thinner. Miss and it is over. Tallest wins.'],
    async run(d, ps, o) {
      const dur = o.practice ? 8000 : 22000, bots = {};
      d.scores = zero(ps); d.duration = dur; d.left = dur;
      for (const p of ps) if (p.bot) bots[p.id] = { next: 900 + rand(600), dead: false };
      onInput((p, m) => { if (m.type === 'score' && d.scores[p.id] != null) d.scores[p.id] = Math.max(0, Math.min(99, Number(m.value) || 0)); });
      all(ps, { screen: 'stack', duration: dur * SPEED });
      await tick(dur, (dt, el) => {
        d.left = dur - el;
        for (const p of ps) { const b = bots[p.id]; if (b && !b.dead && el >= b.next) { if (Math.random() < 0.09 + d.scores[p.id] * 0.012) b.dead = true; else { d.scores[p.id]++; b.next = el + 800 + rand(700); } } }
      });
      d.left = 0;
      await sleep(900); onInput(null);
      all(ps, waitView('Time. Step away from the tower.'));
      return { scores: d.scores, labels: labelsOf(ps, (p) => d.scores[p.id] + (d.scores[p.id] === 1 ? ' can' : ' cans')) };
    },
  },
  {
    id: 'hotsoup', name: 'HOT POT', tag: 'LUCK', color: '#e8553a', min: 3, practice: false,
    desc: ['One of you is holding a boiling pot. Pass it to someone else, fast.', 'It boils over at a random moment. Do not be holding it.'],
    async run(d, ps) {
      d.alive = ps.map((p) => p.id); d.out = {}; d.round = 0; d.holder = null; d.boom = null; d.heat = 0; d.passes = 0;
      const survived = zero(ps, 9);
      const rounds = Math.min(3, ps.length - 1);
      for (let r = 1; r <= rounds; r++) {
        const alive = () => ps.filter((p) => d.alive.includes(p.id));
        d.round = r; d.boom = null; d.heat = 0; d.passes = 0;
        let holder = pick(alive()); d.holder = holder.id;
        const fuse = 4500 + Math.random() * 6500;
        say(r === 1 ? "That pot's been on since this morning." : 'Carl made a fresh pot, and this one is hotter.');
        // Everyone still in has the pass buttons the whole time, holding the pot or not (playtest 3), so the moment
        // it lands on you your thumb is already over a name. A tap only counts while you hold it.
        const showAll = () => { for (const p of alive()) setView(p, { screen: 'pot', hold: p === holder, names: alive().filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name, char: q.char, hat: q.hat })) }); };
        showAll();
        let botAt = gnow() / SPEED + 450 + rand(900), passedAt = -9999;
        const passTo = (to) => {
          const next = alive().find((x) => x.id === to && x !== holder); if (!next) return;
          const was = holder; holder = next; d.holder = holder.id; d.passes++; passedAt = gnow() / SPEED; sfx('step');
          cast(was, { hold: 0 }); cast(holder, { hold: 1 });
          if (holder.bot) botAt = gnow() / SPEED + 450 + rand(900);
        };
        onInput((p, m) => {
          if (m.type !== 'pad' || p !== holder || d.boom) return;
          if (gnow() / SPEED - passedAt < 180) return; // a double tap cannot send it straight back by accident
          const opts = alive().filter((q) => q !== p), t = opts[Number(m.i)]; if (t) passTo(t.id);
        });
        await tick(fuse, (dt, el) => {
          d.heat = Math.min(1, el / 11000);
          if (holder.bot && gnow() / SPEED >= botAt) passTo(pick(alive().filter((q) => q !== holder)).id);
        });
        onInput(null);
        d.boom = holder.id; d.heat = 1; sfx('bomb');
        d.out[holder.id] = r; d.alive = d.alive.filter((id) => id !== holder.id); survived[holder.id] = r;
        say(`SPLASH! ${holder.name} was holding it${d.passes ? ` after ${d.passes} pass${d.passes === 1 ? '' : 'es'}` : ' the whole time'}.`);
        for (const p of ps) setView(p, waitView(p === holder ? 'It boiled over on you. Out!' : d.alive.includes(p.id) ? 'Not you. This time.' : 'Heckle the ones still in.'));
        await sleep(2600);
      }
      return { scores: survived, labels: labelsOf(ps, (p) => (d.out[p.id] ? 'out in round ' + d.out[p.id] : 'DRY')) };
    },
  },
  {
    id: 'favorite', name: "HOSTO'S FAVORITE", tag: 'READ THE ROOM', color: '#8a5bd1', min: 2, practice: false,
    desc: ['Hosto Mosto drops a hint about his mood. Give him what he wants.', 'Three hints. A right answer scores. The first right answer scores more.'],
    async run(d, ps) {
      // What you pick is what counts: read the hint, be right, be quick.
      const ACTS = ['WAVE', 'BOW', 'DANCE', 'DO NOTHING'], rounds = 3, pts = zero(ps), hints = shuffle(C.HOST_HINTS.slice()).slice(0, rounds);
      d.rounds = rounds; d.pts = pts;
      for (let r = 0; r < rounds; r++) {
        const [text, want] = hints[r], order = [];
        d.round = r + 1; d.acts = {}; d.winners = null; d.want = null; d.rule = text; say(text); sfx('drum');
        await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: text, options: ACTS.map((a) => ({ id: a, label: a })), grid: true }, 9000, () => 'DO NOTHING',
          () => ({ delay: 900 + Math.random() * 2800, value: Math.random() < 0.68 ? want : pick(ACTS) })).then((v) => { d.acts[p.id] = ACTS.includes(v) ? v : 'DO NOTHING'; order.push(p.id); })));
        const right = order.filter((id) => d.acts[id] === want);
        right.forEach((id, i) => { pts[id] += i === 0 ? 4 : 3; });
        d.want = want; d.winners = right; sfx(right.length ? 'win' : 'sad');
        say(right.length ? `${want}. ${byName(ps, right[0])} got there first.` : `I wanted ${String(want).toLowerCase()}. None of you know me at all.`);
        await sleep(2800);
      }
      return { scores: pts, labels: labelsOf(ps, (p) => `${pts[p.id]} pt${pts[p.id] === 1 ? '' : 's'}`) };
    },
  },
  {
    id: 'trapdoor', name: 'TRAPDOOR TANGO', tag: 'LUCK', color: '#5a3a1e', min: 2, practice: false,
    desc: ['Pick a tile to stand on. Some of them drop away, more every round.', 'Last blob standing wins.'],
    async run(d, ps) {
      const TILES = 6;
      d.tiles = TILES; d.alive = ps.map((p) => p.id); d.out = {}; d.round = 0; d.picks = {}; d.dropped = null;
      const survived = zero(ps);
      const opts = Array.from({ length: TILES }, (_, i) => ({ id: String(i), label: 'TILE ' + (i + 1) }));
      for (let r = 1; r <= 4 && d.alive.length > 1; r++) {
        d.round = r; d.picks = {}; d.dropped = null;
        const alive = ps.filter((p) => d.alive.includes(p.id));
        await Promise.all(alive.map((p) => ask(p, { screen: 'choice', prompt: `Round ${r}: pick a tile`, options: opts, grid: true }, 10000, () => String(rand(TILES))).then((v) => { d.picks[p.id] = Math.max(0, Math.min(TILES - 1, Number(v) || 0)); })));
        sfx('drum'); await sleep(1500);
        d.dropped = shuffle([...Array(TILES).keys()]).slice(0, Math.min(TILES - 1, r + 1)); sfx('bomb');
        const fell = alive.filter((p) => d.dropped.includes(d.picks[p.id]));
        if (fell.length === alive.length) say('Everybody fell at once. You all stay in.');
        else { for (const p of fell) d.out[p.id] = r; d.alive = d.alive.filter((id) => !fell.some((f) => f.id === id)); }
        for (const id of d.alive) survived[id] = r;
        for (const p of ps) setView(p, waitView(d.alive.includes(p.id) ? 'Still standing.' : 'You fell. Out!'));
        await sleep(2600);
      }
      for (const id of d.alive) survived[id] += 1;
      return { scores: survived, labels: labelsOf(ps, (p) => (d.alive.includes(p.id) ? 'STILL STANDING' : 'fell in round ' + d.out[p.id])) };
    },
  },
  {
    id: 'rigged', name: 'RIGGED WHEEL', tag: 'MIND GAMES', color: '#c9b13a', min: 3, practice: false,
    desc: ['Bet on a slice of the wheel.', 'The wheel is rigged: the slice with the fewest bets wins.'],
    async run(d, ps) {
      const N = 6;
      d.slices = N; d.picks = {}; d.revealed = false; d.win = null;
      const opts = Array.from({ length: N }, (_, i) => ({ id: String(i), label: 'SLICE ' + (i + 1) }));
      await Promise.all(ps.map((p) => ask(p, { screen: 'choice', prompt: 'Bet on a slice. Fewest bets wins.', options: opts, grid: true }, 15000, () => String(rand(N))).then((v) => { d.picks[p.id] = Math.max(0, Math.min(N - 1, Number(v) || 0)); })));
      d.revealed = true; sfx('drum'); await sleep(2600);
      const count = (i) => ps.filter((p) => d.picks[p.id] === i).length;
      const used = [...Array(N).keys()].filter((i) => count(i) > 0);
      const least = Math.min(...used.map(count));
      let win = used.filter((i) => count(i) === least);
      if (win.length === used.length && used.length > 1) { win = [pick(used)]; say('A perfect tie, so I picked one myself.'); }
      d.win = win; sfx('win'); await sleep(2800);
      return { deltas: labelsOf(ps, (p) => (win.includes(d.picks[p.id]) ? 10 : 1)), labels: labelsOf(ps, (p) => 'slice ' + (d.picks[p.id] + 1)) };
    },
  },
  {
    id: 'landing', name: 'SAFE LANDING', tag: 'NERVE', color: '#4a6fd1', duel: true,
    desc: ['Everyone is falling. Tap to open your parachute.', 'The lower you open it, the better. Too late and you hit the ground.'],
    async run(d, ps, o) {
      const drops = o.practice ? 1 : 3; // three drops, not two (playtest 3: no best of 2)
      const total = zero(ps);
      d.drops = drops; d.totals = total;
      for (let k = 1; k <= drops; k++) {
        const dur = 4200 + Math.random() * 2600; // nobody can count it out
        d.drop = k; d.start = gnow(); d.dur = dur; d.opened = {}; d.done = false;
        await Promise.all(ps.map((p) => ask(p, { screen: 'button', label: 'OPEN!', sub: 'Open your parachute as LATE as you dare', big: true }, dur, null,
          () => (Math.random() < 0.08 ? { delay: dur + 500, value: true } : { delay: dur * (1 - (50 + Math.random() * 300) / 1000), value: true })).then((v) => {
          const alt = v === null ? 0 : Math.max(0, Math.round(1000 * (1 - (gnow() - d.start) / SPEED / dur)));
          d.opened[p.id] = alt; if (alt > 0) sfx('pick');
        })));
        d.done = true; sfx(ps.some((p) => d.opened[p.id] === 0) ? 'bomb' : 'coin');
        for (const p of ps) { total[p.id] += d.opened[p.id] === 0 ? 1200 : d.opened[p.id]; setView(p, waitView(d.opened[p.id] === 0 ? 'SPLAT. You never opened it.' : `Opened at ${d.opened[p.id]} m.`)); }
        await sleep(2800);
      }
      return { scores: total, higher: false, labels: labelsOf(ps, (p) => (drops === 1 ? (d.opened[p.id] === 0 ? 'SPLAT' : d.opened[p.id] + ' m') : total[p.id] >= 1200 ? 'went splat' : total[p.id] + ' m total')) };
    },
  },
  {
    id: 'orderup', name: 'ORDER UP', tag: 'MEMORY', color: '#2faa6a', duel: true,
    desc: ['The TV shows a food order. Memorize it.', 'Tap the items on your phone in the same order. One wrong item ends it.'],
    async run(d, ps, o) {
      const FOODS = ['SOUP', 'TACO', 'PIE', 'EGG', 'FRIES', 'CAKE', 'CORN', 'HAM'];
      const len = o.practice ? 3 : 5;
      const menu = shuffle(FOODS).slice(0, 6);
      const order = Array.from({ length: len }, () => pick(menu));
      d.order = order; d.state = 'show'; d.prog = zero(ps); d.failed = []; d.finished = []; d.len = len;
      all(ps, waitView('Watch the TV. Memorize the order.'));
      await sleep(1200 + len * 1100);
      d.state = 'input';
      const opts = menu.map((f) => ({ id: f, label: f }));
      await Promise.all(ps.map(async (p) => {
        for (let i = 0; i < len; i++) {
          const v = await ask(p, { screen: 'choice', prompt: `Item ${i + 1} of ${len}?`, options: opts, grid: true }, 7000, null, () => ({ delay: 600 + rand(900), value: Math.random() < 0.86 ? order[i] : pick(menu) }));
          if (v !== order[i]) { d.failed.push(p.id); sfx('bad'); setView(p, waitView('Wrong item. Order ruined.')); return; }
          d.prog[p.id] = i + 1;
        }
        d.finished.push(p.id); sfx('pick'); setView(p, waitView('Order perfect.'));
      }));
      d.state = 'reveal'; sfx('coin');
      await sleep(2800);
      const scores = labelsOf(ps, (p) => d.prog[p.id] * 10 + (d.finished[0] === p.id ? 5 : d.finished.includes(p.id) ? 2 : 0));
      return { scores, labels: labelsOf(ps, (p) => (d.finished.includes(p.id) ? 'PERFECT' : d.prog[p.id] + ' of ' + len + ' right')) };
    },
  },
  {
    id: 'steer', name: 'INEBRIATED STEERING', tag: 'OVER THE TOP', color: '#e8553a', duel: true,
    desc: ['Everybody chugs a drink and drives home. Your phone is the windshield.', 'The steering answers late. Three crashes and you are wrecked.'],
    async run(d, ps, o) {
      const LEN = o.practice ? 330 : 1000, dur = o.practice ? 20000 : 62000, seed = 1 + rand(99999), bots = {};
      d.len = LEN; d.prog = zero(ps); d.lives = zero(ps, 3); d.done = {}; d.duration = dur; d.left = dur; d.seed = seed; d.cam = null;
      let now = 0, lastCall = -9999;
      // the host calls the crashes, so the room knows what the phones are swerving around
      // The crash cam: the TV replays a crash from the driver's seat. One at a time, with a look at the race in between. A crash that
      // happens during a replay waits its turn for a moment, and a wreck goes first.
      const road = o.practice ? null : makeRoad({ seed, len: LEN, cw: 10, ch: 10 }); let next = null;
      const camFree = () => !d.cam || now - d.cam.at > CLIP_MS + CLIP.gap;
      const play = (c) => { d.cam = { ...c, id: (d.cam ? d.cam.id : 0) + 1, at: now }; };
      const crashed = (p, tape) => {
        sfx('crash'); if (o.practice) return;
        const out = d.lives[p.id] <= 0, clip = tape && { p: ps.indexOf(p), lives: d.lives[p.id], since: now, ...tape }, shown = !!clip && camFree();
        if (shown) { play(clip); next = null; } else if (clip && (!next || out || next.lives > 0)) next = clip;
        if (now - lastCall > 2600) { lastCall = now; say(out ? `${p.name} is wrecked.` : `${p.name} hit ${pick(shown ? [...C.CRASHES_SEEN[road.obs[clip.h].kind], ...HOUSE_CRASHES] : C.CRASHES)}.`); }
      };
      const finish = (p, how) => { if (d.done[p.id] != null) return; d.done[p.id] = how; sfx(how > 0 ? 'soup' : 'bomb'); if (how > 0 && !o.practice) { lastCall = now; say(`${p.name} made it home.`); } };
      for (const p of ps) if (p.bot) bots[p.id] = { v: 16 + Math.random() * 7, stall: 0 };
      onInput((p, m) => {
        if (m.type !== 'score' || d.prog[p.id] == null || d.done[p.id] != null) return;
        d.prog[p.id] = Math.max(d.prog[p.id], Math.min(LEN, Number(m.d) || 0));
        const l = Math.max(0, Math.min(3, Number(m.l)));
        if (l < d.lives[p.id]) { d.lives[p.id] = l; crashed(p, road && readTape(m.clip, road, LEN)); }
        if (d.prog[p.id] >= LEN) finish(p, now + 1); else if (l <= 0) finish(p, -1);
      });
      all(ps, { screen: 'steer', seed, len: LEN, duration: dur * SPEED });
      sfx('honk');
      await tick(dur, (dt, el) => {
        d.left = dur - el; now = el;
        if (next && camFree()) { if (now - next.since < 5000) play(next); next = null; }
        for (const p of ps) {
          const b = bots[p.id]; if (!b || d.done[p.id] != null) continue;
          if (b.stall > 0) { b.stall -= dt; continue; }
          d.prog[p.id] = Math.min(LEN, d.prog[p.id] + b.v * dt);
          if (Math.random() < dt * 0.04) { d.lives[p.id]--; b.stall = 1.1; crashed(p, road && botTape(road, d.prog[p.id], b.v, el / 1000)); if (d.lives[p.id] <= 0) finish(p, -1); }
          if (d.prog[p.id] >= LEN) finish(p, el + 1);
        }
        return ps.every((p) => d.done[p.id] != null);
      });
      d.left = 0; onInput(null);
      if (next && next.lives <= 0) play(next); // the last wreck gets its replay before FINISH
      if (d.cam && now - d.cam.at < CLIP_MS) await sleep(CLIP_MS - (now - d.cam.at));
      const scores = {};
      for (const p of ps) scores[p.id] = d.done[p.id] > 0 ? 1e6 - d.done[p.id] : d.prog[p.id];
      const pct = (p) => Math.round(d.prog[p.id] / LEN * 100) + '%';
      return { scores, labels: labelsOf(ps, (p) => (d.done[p.id] > 0 ? (d.done[p.id] / 1000).toFixed(1) + ' s' : d.done[p.id] === -1 ? 'wrecked at ' + pct(p) : 'out of time at ' + pct(p))) }; // a bare 35% read like a score
    },
  },
  {
    id: 'ops', name: 'BLOB OPS', tag: 'OVER THE TOP', color: '#3fa34d', min: 2, duel: true, big: true,
    desc: ['A first-person shootout in the prop warehouse. Most splats wins.', 'Left thumb moves. Right thumb looks. FIRE shoots.'],
    // Each phone runs its own movement and sends where it is. The TV is the referee: it checks hits,
    // tracks health and splats, runs the bots, and tells every phone where everybody is.
    async run(d, ps, o) {
      OPS.useMap('ops');
      const dur = o.lobby ? o.dur : o.practice ? 25000 : 62000, P = d.pl = {}, feed = d.feed = [];
      d.lobby = !!o.lobby;
      d.duration = dur; d.left = dur; d.order = ps.map((p) => p.id);
      const others = (p) => ps.filter((q) => q !== p && !P[q.id].dead);
      const spawnFor = (p) => { // the spot farthest from anyone alive
        let best = OPS.SPAWNS[0], bd = -1;
        for (const s of shuffle(OPS.SPAWNS.slice())) { const dd = Math.min(99, ...others(p).map((q) => Math.hypot(P[q.id].x - s[0], P[q.id].y - s[1]))); if (dd > bd) { bd = dd; best = s; } }
        return best;
      };
      ps.forEach((p, i) => { const s = OPS.SPAWNS[i % OPS.SPAWNS.length]; P[p.id] = { x: s[0], y: s[1], a: s[2], hp: 100, dead: 0, inv: OPS.SHIELD, k: 0, dth: 0, streak: 0, sp: 0, shotAt: -9999, hurtAt: -9999, lastHit: -9999, shots: 0, ai: p.bot ? { goal: null, see: 0, cool: 0 } : null }; });
      let now = 0, lastShotSfx = -999, lastCast = 0;
      // Kill cam: the last couple of seconds of where everybody stood. When somebody gets two splats in a row
      // without being splatted, the TV replays the shot through their eyes.
      const tape = []; d.cam = null;
      const damage = (att, vic) => {
        const a = P[att.id], v = P[vic.id];
        if (!a || !v || att === vic || a.dead || v.dead || v.inv > 0 || now - a.lastHit < OPS.COOLDOWN * 0.6) return;
        if (Math.hypot(a.x - v.x, a.y - v.y) > OPS.RANGE + 2) return;
        a.lastHit = now; v.hp -= OPS.DMG; v.hurtAt = now;
        if (v.hp > 0) return sfx('hit');
        v.hp = 0; v.dead = OPS.RESPAWN; v.dth++; v.streak = 0; a.k++; a.streak++;
        feed.push({ a: att.name, b: vic.name, at: now }); if (feed.length > 4) feed.shift();
        sfx(a.streak === 3 ? 'multi' : 'frag');
        if (a.streak >= 2 && (!d.cam || now - d.cam.at > 5200)) d.cam = { id: (d.cam ? d.cam.id : 0) + 1, at: now, k: ps.indexOf(att), v: ps.indexOf(vic), streak: a.streak, frames: tape.filter((f) => f.t > now - 2000).concat([{ t: now, s: ps.map((q) => { const z = P[q.id]; return [z.x, z.y, z.a, q === vic ? 0 : z.dead > 0 ? 1 : 0]; }) }]) };
      };
      const shot = (p) => { P[p.id].shotAt = now; if (now - lastShotSfx > 90) { lastShotSfx = now; sfx('shoot'); } };
      onInput((p, m) => {
        const s = P[p.id]; if (m.type !== 'ops' || !s) return;
        if (m.rdy && o.ready) o.ready(p);
        if (!s.dead && m.sp === s.sp && Number.isFinite(m.x) && Number.isFinite(m.y) && !OPS.solid(m.x, m.y)) { s.x = m.x; s.y = m.y; s.a = Number(m.a) || 0; }
        if (m.sh > s.shots) { s.shots = m.sh; shot(p); }
        if (m.hit != null && ps[m.hit]) damage(p, ps[m.hit]);
      });
      ps.forEach((p, i) => setView(p, { screen: 'ops', me: i, names: ps.map((q) => q.name), chars: ps.map((q) => q.char), hats: ps.map((q) => q.hat || 'none'), spawn: OPS.SPAWNS[i % OPS.SPAWNS.length], duration: dur * SPEED, ready: !!o.lobby }));
      sfx('opsstart');
      await tick(dur, (dt, el) => {
        now = el; d.left = dur - el; d.now = el;
        tape.push({ t: el, s: ps.map((p) => { const s = P[p.id]; return [s.x, s.y, s.a, s.dead > 0 ? 1 : 0]; }) }); while (tape.length && tape[0].t < el - 2400) tape.shift();
        for (const p of ps) {
          const s = P[p.id];
          if (s.inv > 0) s.inv -= dt * 1000;
          if (s.dead > 0) {
            s.dead -= dt * 1000;
            if (s.dead <= 0) { const sp = spawnFor(p); s.dead = 0; s.x = sp[0]; s.y = sp[1]; s.a = sp[2]; s.hp = 100; s.inv = OPS.SHIELD; s.sp++; if (s.ai) s.ai.goal = null; }
            continue;
          }
          const ai = s.ai; if (!ai) continue;
          // bots: wander the halls, turn toward anyone they can see, and shoot after a beat
          let tgt = null, td = 99;
          for (const q of others(p)) { const t = P[q.id], dd = Math.hypot(t.x - s.x, t.y - s.y); if (dd < td && dd < 9 && t.inv <= 0 && OPS.los(s.x, s.y, t.x, t.y)) { td = dd; tgt = q; } }
          if (tgt) {
            const t = P[tgt.id], want = Math.atan2(t.y - s.y, t.x - s.x);
            s.a += OPS.wrap(want - s.a) * Math.min(1, dt * 5); ai.see += dt; ai.cool -= dt;
            if (ai.see > 0.55 && ai.cool <= 0 && Math.abs(OPS.wrap(want - s.a)) < 0.25) { ai.cool = 0.5 + Math.random() * 0.3; shot(p); if (Math.random() < 0.62 - td * 0.04) damage(p, tgt); }
          } else ai.see = 0;
          if (!ai.goal || (Math.floor(s.x) === ai.goal[0] && Math.floor(s.y) === ai.goal[1])) ai.goal = pick(OPS.openCells);
          if (!tgt || td > 3.5) {
            const [cx, cy] = OPS.nextStep(s.x, s.y, ai.goal[0], ai.goal[1]), ang = Math.atan2(cy + 0.5 - s.y, cx + 0.5 - s.x), sp = OPS.MOVE * 0.72 * dt;
            if (!tgt) s.a += OPS.wrap(ang - s.a) * Math.min(1, dt * 6);
            const nx = s.x + Math.cos(ang) * sp, ny = s.y + Math.sin(ang) * sp;
            if (!OPS.blocked(nx, s.y)) s.x = nx; if (!OPS.blocked(s.x, ny)) s.y = ny;
          }
        }
        if (el - lastCast >= 130) { // tell every phone where everybody is
          lastCast = el;
          const arr = ps.map((p) => { const s = P[p.id]; return [Math.round(s.x * 100), Math.round(s.y * 100), Math.round(s.a * 100), s.hp, (s.dead > 0 ? 1 : 0) | (s.inv > 0 ? 2 : 0) | (now - s.shotAt < 200 ? 4 : 0), s.sp]; });
          const f = feed.filter((x) => now - x.at < 4000).map((x) => x.a + ' > ' + x.b);
          ps.forEach((p) => { if (!p.bot) cast(p, { p: arr, k: P[p.id].k, l: Math.round((dur - el) * SPEED), f }); });
        }
        return o.lobby && o.done();
      });
      d.left = 0; onInput(null);
      const scores = {};
      for (const p of ps) scores[p.id] = P[p.id].k * 100 - P[p.id].dth;
      return { scores, labels: labelsOf(ps, (p) => `${P[p.id].k} splat${P[p.id].k === 1 ? '' : 's'}`) };
    },
  },
];
MINIGAMES.push(...BIG, ...BIG2, ...FPGAMES, ...FPGAMES2, ...FPGAMES3, ...BIG3, ...BIG4, ...BIG5);
