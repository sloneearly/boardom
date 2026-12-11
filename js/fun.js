// The friendly side of the hidden number. Small surprises that make one night a bit different from the last.
// Each event has its own roll, so the creepy ones in odd.js keep their odds. None of these change the rules,
// except the Golden Soop (1 coin, if you are daft enough to buy it).
//
// How often:  C about 1 in 8   U about 1 in 25   R about 1 in 100
//
//   menu    rolled each time the main menu comes up (and once for the opening when the page loads)
//   show    rolled once when a show starts
//   round   rolled at the start of every round
//   roll    rolled for every dice roll
//   mg      rolled for every minigame
//   player  rolled for each player when they join
//
// The end of the show (silly awards, the group photo, the blooper reel) is not rolled. It is in every show.
// The scrapbook in Extras keeps a sticker for each event the first time it is seen on this TV.
//
// Testing: /tv/?funon=guest,audience turns on just those, every time. /tv/?funoff=1 turns them all off.
const SEEN_KEY = 'boardom_tv_fun_seen';
const Q = new URLSearchParams(location.search);
const C = 1 / 8, U = 1 / 25, R = 1 / 100;

// id, when it is rolled, how often, and what the scrapbook calls it. The order here is the scrapbook's order.
export const FUN = [
  { id: 'grab', at: 'menu', p: C, name: 'Wrong Grab' },
  { id: 'street', at: 'menu', p: C, name: 'Rainy Street' },
  { id: 'intern', at: 'menu', p: U, name: 'The Intern Opens' },
  { id: 'pigeon', at: 'menu', p: C, name: 'Pigeon' },
  { id: 'stand', at: 'menu', p: U, name: "Zimblort's Stand" },
  { id: 'guest', at: 'show', p: R, name: 'Guest Host' },
  { id: 'audience', at: 'show', p: C, name: 'Live Audience' },
  { id: 'birthday', at: 'show', p: U, name: "Hosto's Birthday" },
  { id: 'ad', at: 'show', p: U, name: 'Commercial Break' },
  { id: 'sandwich', at: 'show', p: U, name: 'Golden Sandwich' },
  { id: 'weather', at: 'show', p: C, name: 'Weather' },
  { id: 'laugh', at: 'show', p: U, name: 'Laugh Track' },
  { id: 'famous', at: 'show', p: U, name: 'Famous Guest' },
  { id: 'edge', at: 'roll', p: 1 / 300, name: 'Edge Roll' },
  { id: 'golddie', at: 'show', p: U, name: 'Golden Die' }, // rolled for each player in the show
  { id: 'sneeze', at: 'show', p: U, name: 'Hat Sneeze' },
  { id: 'cameo', at: 'round', p: C, name: 'Cameo Run' },
  { id: 'zam', at: 'show', p: U, name: 'Zamblort' },
  { id: 'fav', at: 'show', p: C, name: "Hosto's Favorite" },
  { id: 'replay', at: 'mg', p: C, name: 'Instant Replay' },
  { id: 'booth', at: 'mg', p: U, name: 'Zimblort on Commentary' },
  { id: 'skin', at: 'mg', p: U, name: 'Rare Skins' },
  { id: 'practice', at: 'mg', p: U, name: 'Hosto Practices' },
  { id: 'upside', at: 'mg', p: C, name: 'Upside Down Title' },
  { id: 'shiny', at: 'player', p: R, name: 'Shiny Blob' },
  { id: 'fan', at: 'player', p: U, name: 'Biggest Fan' },
  { id: 'sidekick', at: 'player', p: U, name: 'Sidekick' },
  { id: 'hat', at: 'player', p: R, name: 'Rare Hat' },
  { id: 'gold', at: 'player', p: U, name: 'Gold Phone' },
  { id: 'heckle', at: 'player', p: C, name: 'Secret Heckle' },
];
const BY = Object.fromEntries(FUN.map((f) => [f.id, f]));

const forced = Q.has('funon') ? new Set(Q.get('funon').split(',').map((s) => s.trim()).filter(Boolean)) : null;
const none = Q.get('funoff') === '1';
// Did this event come up this time? A forced list decides on its own: what is on it happens, nothing else does.
export function hit(id) {
  if (none) return false;
  if (forced) return forced.has(id);
  const f = BY[id]; return !!f && Math.random() < f.p;
}
// Every event of one kind that came up, as a set of ids.
export function rollAt(at) { return new Set(FUN.filter((f) => f.at === at && hit(f.id)).map((f) => f.id)); }

// The scrapbook: which events this TV has seen.
let seen = new Set();
try { seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY)) || []); } catch (e) { /* first night */ }
export function markSeen(id) {
  if (!BY[id] || seen.has(id)) return;
  seen.add(id);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch (e) { /* private window */ }
}
export const wasSeen = (id) => seen.has(id);
export const seenCount = () => FUN.filter((f) => seen.has(f.id)).length;

// The hats nobody can pick from the closet, and the extra heckle buttons.
export const RARE_HATS = ['soupcan', 'traffic', 'minihosto'];
export const SECRET_HECKLES = ['KAZOO', 'AIR HORN', 'SLOW CLAP'];
export const PARTY_HORN = 'TOOT!';
