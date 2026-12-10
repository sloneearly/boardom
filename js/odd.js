// Things that should not be in this game. Nothing here is mentioned anywhere a player can read it.
//
// THE HIDDEN NUMBER. Like Undertale's "fun" value: a number from 1 to 100, rolled each time the main menu comes up
// and again each time a show starts. Some numbers make something wrong happen that time. Each event is 1 or 2 in
// 100, so most groups go four or five nights without seeing one, and a TV that hosts often will see them all.
//
//   show roll   13       THE NINTH SEAT   someone who is not here (a name this TV has seen before) gets a turn
//                                         banner, a 9th scoreboard row for one turn, and a gray blob on the board
//               44, 45   WRONG NUMBER     Hosto calls a turn for a crew name nobody has, waits, and carries on
//               66       THE OTHER PHONE  for a few seconds one person's phone shows the empty couch from the opening
//   menu roll   13       the lobby shows a box one past the last player for a single frame, now and then
//               7        free play has one more minigame at the bottom of the list. It has no name
//
// Not random, found only by knowing:
//   CANCELLED    the route. Three steps, kept on the TV between nights (see game.js and tv_front.js)
//   SPACE ZERO   the last turn, a roll of exactly 3, ending on the space straight across the board from Start
//   TAPE 0       every option on its rarest setting, then EXTRAS
//   THE TREE     open the Back Alley over and over
//
// Testing: /tv/?fun=13 or ?menufun=7 forces a roll (the same as editing Undertale's ini file).
const KEY = 'boardom_tv_odd';
const Q = new URLSearchParams(location.search);

// route: 0 nothing. 1, 2, 3 the steps done. 'last' the last show is under way. 'done' it happened.
// egg: 'none', 'held' (taken from the tree, waiting for a show), 'carried' (someone has it tonight), 'gone'
export const ODD = { route: 0, egg: 'none', names: [], treeSeen: false };
try { Object.assign(ODD, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* first night */ }
export function saveOdd() { try { localStorage.setItem(KEY, JSON.stringify(ODD)); } catch (e) { /* private window */ } }

export function roll(which) {
  const forced = Number(Q.get(which === 'menu' ? 'menufun' : 'fun'));
  return forced >= 1 && forced <= 100 ? Math.floor(forced) : 1 + Math.floor(Math.random() * 100);
}
const SHOW = { ninth: [13], wrong: [44, 45], phone: [66] };
const MENU = { flicker: [13], blank: [7] };
export const showHas = (n, ev) => SHOW[ev].includes(n);
export const menuHas = (n, ev) => MENU[ev].includes(n);

// Is the route past a given step? 'last' and 'done' count as past all three.
export const routeAt = () => (ODD.route === 'last' || ODD.route === 'done' ? 4 : ODD.route | 0);
export const routeDone = () => ODD.route === 'done';
