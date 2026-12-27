// What this TV remembers from one show to the next. All of it stays in this browser (localStorage), nothing is sent anywhere.
//
//   known    which minigames each person (by the name they type in) has played here. A game that everybody in the room
//            knows gets a three-second card instead of a warm-up.
//   cycle    the minigames that have already come up in shows. A show draws from the rest until every game that fits
//            the room has had its turn, then starts over.
//   last     when each game was last on, as a counter. Used when repeats cannot be avoided (duels draw from a short list).
//   met      which people have played a whole show here before.
//   recs     the house record of every game that has a number to beat: who, and what it said.
//   night    the last show that was played to the end: who won, who stole from whom, who was there.
//   rate     thumbs from phones after each minigame. Duels are counted apart (admin page).
const KEY = 'boardom_memory';
const MAX_NAMES = 60; // the least recently seen names drop off
const fresh = () => ({ v: 1, taught: 0, n: 0, known: {}, cycle: [], last: {}, met: {}, recs: {}, night: null, rate: {} });
let M = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) M = { ...fresh(), ...s }; } catch (e) {}
// Before the fourth playtest nothing in the game explained itself, so having played it then does not count as knowing it.
// Once per TV: everybody gets the lessons again. Records, the cycle and last night stay.
if (M.taught !== 1) { M.known = {}; M.met = {}; M.taught = 1; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} };

const who = (p) => (p && !p.bot ? p.name : null);
const entry = (name) => { const e = M.known[name] || (M.known[name] = { t: 0, g: [] }); e.t = Date.now(); return e; };

// Has every person in this list played this game here before? Bots do not count. A room of only bots knows nothing.
export function allKnow(ps, id) { const names = ps.map(who).filter(Boolean); return names.length > 0 && names.every((n) => M.known[n] && M.known[n].g.includes(id)); }
// How many minigames the least experienced person here has played on this TV. A room of only bots has nobody to confuse.
export function leastPlayed(ps) { const names = ps.map(who).filter(Boolean); return names.length ? Math.min(...names.map((n) => (M.known[n] ? M.known[n].g.length : 0))) : 99; }
export function learn(ps, id) {
  for (const n of ps.map(who).filter(Boolean)) { const e = entry(n); if (!e.g.includes(id)) e.g.push(id); }
  const all = Object.entries(M.known); if (all.length > MAX_NAMES) for (const [n] of all.sort((a, b) => a[1].t - b[1].t).slice(0, all.length - MAX_NAMES)) delete M.known[n];
  save();
}

// The round's minigame: ids that have not come up yet, out of the ones that fit. When they have all been on, the cycle
// starts over, but the last few stay out so the first game of the new cycle is not the last one of the old.
export function unplayed(ids) {
  let left = ids.filter((id) => !M.cycle.includes(id));
  if (!left.length) {
    const keep = ids.slice().sort((a, b) => (M.last[b] || 0) - (M.last[a] || 0)).slice(0, Math.min(7, Math.floor(ids.length / 2)));
    M.cycle = M.cycle.filter((id) => !ids.includes(id) || keep.includes(id)); save();
    left = ids.filter((id) => !M.cycle.includes(id));
  }
  return left.length ? left : ids;
}
// A duel draws from a short list, so it cannot always find a new one. It never starts the cycle over: it takes the
// games that have not been on, or else the half that has been off the longest.
export function freshest(ids) {
  const left = ids.filter((id) => !M.cycle.includes(id)); if (left.length) return left;
  return ids.slice().sort((a, b) => (M.last[a] || 0) - (M.last[b] || 0)).slice(0, Math.max(1, Math.ceil(ids.length / 2)));
}
export function played(id) { M.n++; M.last[id] = M.n; if (!M.cycle.includes(id)) M.cycle.push(id); save(); }
export const cycleLeft = (ids) => ids.filter((id) => !M.cycle.includes(id)).length;

export function meet(ps) { for (const n of ps.map(who).filter(Boolean)) M.met[n] = (M.met[n] || 0) + 1; const all = Object.keys(M.met); if (all.length > MAX_NAMES) delete M.met[all[0]]; save(); }
export function newcomers(ps) { return ps.filter((p) => who(p) && !M.met[who(p)]); }

// ---- house records. A label like "42 taps" or "17.3 s" has a number to beat. For times and for "off by", less is better.
export function numberIn(label) {
  const off = /off by (\d+(?:\.\d+)?)/.exec(label || ''); if (off) return { v: Number(off[1]), low: true };
  const time = /^(\d+(?:\.\d+)?) s$/.exec(label || ''); if (time) return { v: Number(time[1]), low: true };
  const m = /^(\d+(?:\.\d+)?)(%| pts?\b| taps\b| swats\b| cans?\b| splats?\b| hits?\b| chips?\b| damage\b| flags?\b| pops?\b)/.exec(label || ''); return m ? { v: Number(m[1]), low: false } : null;
}
export const record = (id) => M.recs[id] || null;
// results: [{ name, bot, label }]. Returns the new record if somebody just set one. The first time a game is played only sets the mark.
export function tryRecord(id, results) {
  let best = null; for (const r of results) { const n = !r.bot && numberIn(r.label); if (n && n.v > 0 && (!best || (n.low ? n.v < best.v : n.v > best.v))) best = { ...n, who: r.name, label: r.label.split(',')[n.low && /off by/.test(r.label) ? 1 : 0].trim() }; }
  if (!best) return null; const old = M.recs[id]; if (old && (old.low !== best.low || (best.low ? best.v >= old.v : best.v <= old.v))) return null;
  M.recs[id] = { ...best, t: Date.now() }; save(); if (results.some((r) => { const n = r.bot && numberIn(r.label); return n && (best.low ? n.v > 0 && n.v < best.v : n.v > best.v); })) return null; // a bot did better in the same round: the mark counts, but nobody makes a fuss
  return old ? { ...best, old } : null;
}
// ---- last night
export function keepNight(n) { M.night = { ...n, t: Date.now() }; save(); }
export const lastNight = () => M.night;
// ---- thumbs
export function rate(id, up, duel) { const r = M.rate[id] || (M.rate[id] = { up: 0, down: 0, dup: 0, ddown: 0 }); r[(duel ? 'd' : '') + (up ? 'up' : 'down')]++; save(); }
export const ratings = () => M.rate;

export function forget() { M = { ...fresh(), taught: 1 }; save(); }
export const peek = () => JSON.parse(JSON.stringify(M)); // tests
