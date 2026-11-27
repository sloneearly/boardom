// THE BACKLOT: Hosto Mosto's messy TV studio lot. This file is only the map data.
// The rules that use it are in game.js, and the drawing is in tv_board.js.
//
// The map is a graph. Every space has an id, a position (x, y on the ground, z for height),
// a type, and a list of exits. Players always move forward along exits.
//
//   r0..r29  Main Street, the big outer loop. r0 is START.
//   m0..m6   Middle Street, the shortcut across the lot. The Spotlight sweeps it.
//   l0, l1   the ladder up to the Catwalk
//   c0..c5   the Catwalk (up high). Two places to jump off.

export const TYPES = {
  S: { name: 'Start',        color: '#f2f2f2', icon: 'GO' },
  B: { name: 'Blue',         color: '#4a6fd1', icon: '+' },
  R: { name: 'Red',          color: '#d9463b', icon: '-' },
  Q: { name: 'Event',        color: '#f0b429', icon: '?' },
  I: { name: 'Item',         color: '#3fb0a8', icon: 'i' },
  P: { name: 'Shop',         color: '#e86fa8', icon: '$' },
  Z: { name: 'Zimblort',     color: '#8a5bd1', icon: 'Z' },
  V: { name: 'Duel',         color: '#e8553a', icon: 'VS' },
  L: { name: 'Wheel',        color: '#c9b13a', icon: '*' },
  W: { name: 'Cannon',       color: '#55506a', icon: 'C' },
  T: { name: 'Trapdoor',     color: '#5a3a1e', icon: 'T' },
  K: { name: 'Bank',         color: '#5bb04a', icon: 'B' },
  D: { name: 'Director',     color: '#2a2a33', icon: 'D' },
  X: { name: 'Light switch', color: '#ffe08a', icon: '!' },
  G: { name: 'Gold',         color: '#f0c22a', icon: '++' },
  '-': { name: 'Ladder',     color: '#b08a5a', icon: '' },
};

const RING = 'S B B W R I B B Q B R B K T B P Q D X R V B I Q B L R B Q D'.split(' ');
const MID = 'B Q B Z B R B'.split(' ');
const CAT = 'G I G G G I'.split(' ');

// Main Street is a rounded rectangle. Spaces are spread evenly along it, starting at the
// bottom middle and going clockwise as seen on the TV (left side first).
const RING_XY = (() => {
  const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
  const at = (a) => [500 + 452 * f(Math.cos(a)), 300 + 272 * f(Math.sin(a))];
  const pts = []; let len = 0;
  for (let k = 0; k <= 3000; k++) { const p = at(Math.PI / 2 + (k / 3000) * Math.PI * 2); if (k) len += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); pts.push([...p, len]); }
  const out = []; let k = 0;
  for (let i = 0; i < 30; i++) { const want = (i / 30) * len; while (pts[k][2] < want) k++; out.push([Math.round(pts[k][0]), Math.round(pts[k][1])]); }
  return out;
})();
const ringPos = (i) => RING_XY[i];

export const NODES = {};
const add = (id, x, y, z, type, next, extra) => { NODES[id] = { id, x, y, z, type, next, ...extra }; };

for (let i = 0; i < 30; i++) { const [x, y] = ringPos(i); add('r' + i, x, y, 0, RING[i], [{ to: 'r' + ((i + 1) % 30) }]); }
for (let i = 0; i < 7; i++) add('m' + i, 170 + i * 110, 352 + Math.round(Math.sin(i * 1.1) * 10), 0, MID[i], [{ to: i < 6 ? 'm' + (i + 1) : 'r24' }]);
add('l0', 118, 214, 27, '-', [{ to: 'l1' }]);
add('l1', 184, 242, 54, '-', [{ to: 'c0' }]);
const CATXY = [[252, 262], [366, 256], [480, 262], [594, 256], [708, 262], [820, 268]];
for (let i = 0; i < 6; i++) add('c' + i, CATXY[i][0], CATXY[i][1], 80, CAT[i], [{ to: i < 5 ? 'c' + (i + 1) : 'r23' }]);

// Junctions. The first exit is the default if a player does not choose in time.
NODES.r6.next = [
  { to: 'r7', label: 'MAIN STREET (long way, safer)', branch: 'o' },
  { to: 'm0', label: 'MIDDLE STREET (shortcut, spotlight!)', branch: 'm' },
];
NODES.r9.next = [
  { to: 'r10', label: 'STAY ON THE GROUND' },
  { to: 'l0', label: 'CLIMB TO THE CATWALK (gold up there)' },
];
NODES.c2.next = [
  { to: 'c3', label: 'KEEP WALKING' },
  { to: 'm3', label: 'JUMP OFF! (lands on Middle Street)', jump: true },
];
NODES.c4.next = [
  { to: 'c5', label: 'KEEP WALKING' },
  { to: 'r27', label: 'JUMP OFF! (lands near Start)', jump: true },
];
NODES.c5.next = [{ to: 'r23', slide: true }];

export const START = 'r0';
export const JUNCTION_GATE = 'r6';                          // the Director can close one branch here
export const MIDDLE = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6']; // where the Spotlight hits
export const SOUP_SPOTS = ['r4', 'r11', 'r16', 'r21', 'r27', 'm4', 'c3'];
export const CANNON_TO = 'r16';
export const TRAP_EXITS = ['r2', 'r20', 'm1', 'c1', 'r26'];
export const LIGHT_START = 5;

export const ORDER = Object.keys(NODES); // stable order, used by the admin page
export const label = (id) => { const n = NODES[id]; return n ? `${id} ${TYPES[n.type].name}` : id; };

// Signs and props drawn on the lot. Pure decoration plus labels for the special spaces.
const near = (id, dx, dy) => ({ x: NODES[id].x + dx, y: NODES[id].y + dy });
export const PROPS = [
  { kind: 'shop', ...near('r15', 0, -64) },
  { kind: 'vault', ...near('r12', -34, -40) },
  { kind: 'cannon', ...near('r3', -40, 52) },
  { kind: 'wheel', ...near('r25', 62, 30) },
  { kind: 'spotlight', x: 556, y: 452 },
  { kind: 'flat', x: 300, y: 478, text: 'SOUP OPERA', color: '#e86fa8' },
  { kind: 'flat', x: 760, y: 478, text: 'WEATHER', color: '#3fb0a8' },
  { kind: 'crates', x: 136, y: 112 },
];

// Shortest number of steps from a to b following exits (for bots and the Soup Magnet).
export function stepsBetween(a, b) {
  const seen = new Set([a]); let frontier = [a], d = 0;
  while (frontier.length && d < 80) {
    if (frontier.includes(b)) return d;
    const next = [];
    for (const id of frontier) for (const e of NODES[id].next) if (!seen.has(e.to)) { seen.add(e.to); next.push(e.to); }
    frontier = next; d++;
  }
  return 99;
}
// The space you would be on k steps before reaching target (walking the default exits backwards).
export function before(target, k) {
  let cur = target;
  for (let i = 0; i < k; i++) {
    const prev = ORDER.find((id) => NODES[id].next[0].to === cur && !NODES[id].next[0].jump);
    if (!prev) break; cur = prev;
  }
  return cur;
}
