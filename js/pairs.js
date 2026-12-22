// Doubles: two blobs, one wallet, one shelf of soup. The rules that do not need the rest of the game live here.
//
//   lobby    everybody taps the partner they want. Two people who tapped each other are a pair. Whoever is left over when
//            the show starts gets put together, and an odd one out gets a seat filler.
//   money    both blobs of a pair read and write the same coins and the same soups (share), so every rule in the game that
//            pays or charges a player pays or charges the pair.
//   a turn   both roll. The dice go into one pot and the two of them decide who walks how much of it. One can walk it all.
export const PAIR_COLORS = ['#e8553a', '#3f7fd9', '#3aa65a', '#b06ad6'];

// ps: the players in the room, each with .wish (a player id) and .bot. Returns [[a, b], ...] and whoever is on their own.
// A seat filler says yes to the first person who asks.
export function matched(ps) {
  const left = ps.slice(), pairs = [], take = (a, b) => { pairs.push([a, b]); left.splice(left.indexOf(a), 1); left.splice(left.indexOf(b), 1); };
  for (const a of ps) { const b = left.includes(a) && left.find((q) => q !== a && q.id === a.wish && q.wish === a.id); if (b) take(a, b); }
  for (const a of ps) { const b = left.includes(a) && !a.bot && left.find((q) => q.bot && q.id === a.wish); if (b) take(a, b); }
  return { pairs, left };
}
// Everybody gets a partner. People who did not pick go with people first.
export function pairUp(ps, shuffle) {
  const { pairs, left } = matched(ps), rest = [...shuffle(left.filter((p) => !p.bot)), ...shuffle(left.filter((p) => p.bot))];
  while (rest.length > 1) pairs.push([rest.shift(), rest.shift()]);
  return pairs;
}

// One wallet. Both players' coins and soups become the same two numbers.
export function share(ps, coins, soups) {
  const w = { coins, soups };
  for (const p of ps) for (const k of ['coins', 'soups']) Object.defineProperty(p, k, { get: () => w[k], set: (v) => { w[k] = v; }, enumerable: true, configurable: true });
}
export function unshare(p) { for (const k of ['coins', 'soups']) { const v = p[k]; Object.defineProperty(p, k, { value: v, writable: true, enumerable: true, configurable: true }); } }

// What a number of steps is worth to a blob, for seat fillers. spots: the kinds of space they could land on, toSoup: steps to
// the nearest can, or 99.
const WORTH = { B: 3, G: 8, R: -3, Q: 2, I: 4, U: 4, P: 3, L: 2, K: 2, C: 1, V: 0, W: 0, Z: 2, T: -4, D: 0, X: 1, M: 3, S: 0 };
export function worth(steps, types, toSoup, canPay) {
  if (!steps) return -1; const v = types.length ? types.reduce((s, ty) => s + (WORTH[ty] || 0), 0) / types.length : 0;
  return v + (canPay && toSoup <= steps ? 30 : 0);
}
// The best way to cut the pot. f(i, steps) is what that many steps is worth to blob i.
export function bestSplit(total, f) { let best = [0, -1e9]; for (let n = 0; n <= total; n++) { const v = f(0, n) + f(1, total - n) + Math.random() * 0.5; if (v > best[1]) best = [n, v]; } return best[0]; }
