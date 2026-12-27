// The TV's close-ups: the card beside a blob while its player decides, and the counter scenes, where somebody from
// cast.js pops up to sell a thing. They cover the board (x 0 to 925, y 0 to 596) and nothing else.
import { ITEMS, CAST } from './content.js?v=12271139';
import { gnow, SPEED, opts } from './game.js?v=12271139';
import { bannerOn } from './fx.js?v=12271139';
import { menuSide } from './tv_board.js?v=12271139';
import { play } from './audio.js?v=12271139';
import { drawStaff, CAST_MID, CAST_TALL } from './cast.js?v=12271139';
import { sides, sideName, pairWith, mates, pairs } from './tv_pairs.js?v=12271139';
import { drawCarl } from './fun_draw.js?v=12271139';
import { ctx, t, S, INK, PAPER, wobRect, wobPath, fillStroke, txt, txtFit, wobText, panel, drawBlob, drawSoup, drawZimblort, quiet, box } from './draw.js?v=12271139';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const out = (k) => 1 - Math.pow(1 - k, 3), back = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
export const coin = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke('#f0c22a', Math.max(2, r * 0.22)); };

// ---------------------------------------------------------------- the turn card
// Seconds left on the turn menu, or null with no limit.
const secsLeft = () => (S.menu && S.menu.secs ? Math.max(0, Math.ceil((S.menu.end - gnow()) / SPEED / 1000)) : null);
let lastSec = null;
function stopwatch(x, y, r) {
  const n = secsLeft(); if (n == null) return;
  const hot = n <= 10, k = clamp((S.menu.end - gnow()) / SPEED / 1000 / S.menu.secs, 0, 1), p = hot && !opts.calm ? 1 + 0.08 * Math.abs(Math.sin(t * 6)) : 1;
  if (hot && n !== lastSec && !S.paused) play('tick'); lastSec = n;
  quiet(() => {
    ctx.save(); ctx.translate(x, y); ctx.scale(p, p);
    wobRect(-r * 0.16, -r * 1.32, r * 0.32, r * 0.3, 611, 0.6); fillStroke('#c9c9d6', 3);
    wobPath(0, 0, r, r, 612, 0.02, 22); fillStroke(hot ? '#ffd9d2' : PAPER, 5);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.84, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.closePath(); ctx.fillStyle = hot ? '#e8553a' : '#9fd08a'; ctx.fill();
    wobPath(0, 0, r * 0.6, r * 0.6, 613, 0.03, 18); fillStroke(hot ? '#ffd9d2' : PAPER, 0);
    ctx.restore();
  });
  txt(String(n), x, y + 2, Math.round(r * (n > 9 ? 0.72 : 0.86)), hot ? '#b8221a' : INK, 'center');
}
export function drawTurnCard(icons) {
  const m = S.menu; if (!m) { lastSec = null; return; }
  const p = S.players.find((q) => q.id === m.pid); if (!p) return;
  if (m.look) { stopwatch(866, 108, 34); return; } // the map is up: only the clock stays
  if (bannerOn()) return; // their name is still going by
  const x = menuSide(p) ? 486 : 24, y = 92, w = 414, h = 322; // on the side the blob is not on
  panel(x, y, w, h, PAPER, 620);
  txtFit(p.name, x + 24, y + 42, 250, 38, INK);
  if (S.players.some((q) => q.place !== 1)) txt(`#${p.place}`, x + 24, y + 80, 22, p.place === 1 ? '#d9463b' : '#8e4a24');
  const ox = S.players.some((q) => q.place !== 1) ? 74 : 24;
  quiet(() => { drawSoup(x + ox + 12, y + 80, 24, false); coin(x + ox + 92, y + 80, 11); });
  txt('x' + p.soups, x + ox + 28, y + 81, 22, INK); txt(String(p.coins), x + ox + 110, y + 81, 22, INK);
  stopwatch(x + w - 62, y + 58, 42);
  // how far the soup is, and whether they can pay for it
  wobRect(x + 20, y + 112, w - 40, 58, 621, 1.5); fillStroke('#ffe9a8', 3.5);
  quiet(() => drawSoup(x + 48, y + 142, 36, false));
  const d = p.toSoup, short = S.soupCost - p.coins;
  txtFit(d == null || d > 90 ? 'NO SOUP OUT' : `SOUP IN ${d} STEP${d === 1 ? '' : 'S'}`, x + 74, y + 131, w - 110, 24, INK);
  txtFit(short > 0 ? `${S.soupCost} coins, ${short} short` : `${S.soupCost} coins`, x + 74, y + 155, w - 110, 17, short > 0 ? '#b8221a' : '#2f7a3a');
  // the pocket, with names, so the table knows what is coming
  for (let i = 0; i < 2; i++) {
    const it = p.items[i], bx = x + 20 + i * ((w - 40) / 2 + 3), bw = (w - 46) / 2;
    wobRect(bx, y + 184, bw, 52, 622 + i, 1.5); fillStroke(it ? '#9af0e0' : '#efe2c4', 3);
    if (it) { quiet(() => { ctx.save(); ctx.translate(bx + 28, y + 210); ctx.scale(1.35, 1.35); if (icons[it]) icons[it](); ctx.restore(); }); txtFit(ITEMS[it].name, bx + 54, y + 211, bw - 64, 18, INK); }
    else txt('no item', bx + bw / 2, y + 211, 16, '#a08a68', 'center');
  }
  // what their phone lets them do before the roll, so the whole table learns it from everybody's turn
  const sys = S.b.sys || {}, bet = (S.b.bets || {})[p.id], n = S.players.length, plan = (S.b.plan || {})[p.id] || {};
  const can = [['MAP', true, false], ['ITEM', p.items.length > 0 || !!plan.item, !!plan.item], ['BET', !!sys.bets && n > 2, !!(bet && bet.stake)], ['DEALS', !!sys.deals && n > 1, false]];
  txt('BEFORE THE ROLL', x + 24, y + 256, 16, '#8e4a24');
  can.forEach(([word, on, done], i) => { const bw = (w - 40 - 18) / 4, bx = x + 20 + i * (bw + 6); wobRect(bx, y + 270, bw, 34, 626 + i, 1); fillStroke(done ? '#9fd08a' : on ? '#ffe08a' : '#e4d8bd', 3); txt(word, bx + bw / 2, y + 288, 17, on ? INK : '#b3a384', 'center'); });
}
// Where the next soup went, over the board while the camera is on it.
export function drawFocus(at) {
  const f = S.focus; if (!f || !f.label) return;
  const [x, y] = at(f.id), up = opts.calm ? 78 : 150, by = y - up + Math.sin(t * 6) * 6;
  quiet(() => { ctx.beginPath(); ctx.moveTo(x, by + 26); ctx.lineTo(x - 20, by); ctx.lineTo(x + 20, by); ctx.closePath(); fillStroke('#ffe08a', 5); }); // an arrow on the one that just came out
  txtFit(f.label, clamp(x, 210, 715), Math.max(92, y - up - 28), 620, 38, '#ffe08a', 'center', 9);
}

// ---------------------------------------------------------------- pictures
let ICON = {}; export const setIcons = (o) => { ICON = o; }; // the little item pictures live in tv.js
// Grumbo's machine. (x, y) is the floor under it, h how tall. syms: what the reels show, or null for spinning. p: whose it is.
export const SYMS = ['soup', 'cherry', 'seven', 'eye'];
function sym(k, x, y, r) {
  if (k === 0) drawSoup(x, y, r * 1.7, false);
  else if (k === 1) { ctx.strokeStyle = '#2f7a3a'; ctx.lineWidth = Math.max(2, r * 0.16); ctx.beginPath(); ctx.moveTo(x - r * 0.4, y + r * 0.2); ctx.quadraticCurveTo(x - r * 0.1, y - r * 0.6, x + r * 0.35, y - r * 0.85); ctx.moveTo(x + r * 0.45, y + r * 0.35); ctx.quadraticCurveTo(x + r * 0.4, y - r * 0.4, x + r * 0.35, y - r * 0.85); ctx.stroke(); for (const [dx, dy] of [[-0.42, 0.42], [0.46, 0.52]]) { wobPath(x + dx * r, y + dy * r, r * 0.4, r * 0.38, 660, 0.05, 10); fillStroke('#d9263b', Math.max(2, r * 0.13)); } }
  else if (k === 2) txt('7', x, y + r * 0.08, r * 2.1, '#d9463b', 'center', Math.max(3, r * 0.22));
  else { wobPath(x, y, r * 0.78, r * 0.78, 661, 0.04, 14); fillStroke('#fff', Math.max(3, r * 0.16)); wobPath(x - r * 0.16, y + r * 0.12, r * 0.32, r * 0.32, 662, 0.05, 10); fillStroke(INK, 0); ctx.strokeStyle = '#d9a92c'; ctx.lineWidth = Math.max(3, r * 0.22); ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, 7); ctx.stroke(); }
}
export function drawMachine(x, y, h, o = {}) {
  const w = h * 0.62, col = o.color || '#8a7a70', lw = Math.max(2, h * 0.022), sp = (i) => Math.floor(t * (9 + i * 2) + i * 1.7) % SYMS.length;
  // the lamp, the body, the window with three reels, the tray, the arm
  ctx.beginPath(); ctx.arc(x, y - h * 0.94, h * 0.07, Math.PI, 0); fillStroke(o.lit || Math.floor(t * 2) % 2 ? '#ffe08a' : '#ff8a4a', lw);
  wobRect(x - w / 2, y - h * 0.94, w, h * 0.94, 663, h * 0.008); fillStroke(col, lw * 1.4);
  wobRect(x - w * 0.42, y - h * 0.9, w * 0.84, h * 0.17, 664, 1); fillStroke(PAPER, lw); if (o.p) { txtFit(o.p.name, x, y - h * 0.81, w * 0.76, h * 0.1, INK, 'center'); } else txt('FOR SALE', x, y - h * 0.81, h * 0.085, '#b8221a', 'center');
  wobRect(x - w * 0.42, y - h * 0.68, w * 0.84, h * 0.32, 665, 1); fillStroke('#2a160c', lw);
  for (let i = 0; i < 3; i++) { const rx = x + (i - 1) * w * 0.27, still = o.syms && (o.stopped == null || i < o.stopped); ctx.fillStyle = '#fffaf0'; ctx.fillRect(rx - w * 0.12, y - h * 0.65, w * 0.24, h * 0.26); ctx.save(); ctx.beginPath(); ctx.rect(rx - w * 0.12, y - h * 0.65, w * 0.24, h * 0.26); ctx.clip(); const off = still || (o.idle && !o.syms) ? 0 : ((t * (5 + i)) % 1 - 0.5) * h * 0.2; sym(still ? o.syms[i] : o.idle ? (i * 2 + Math.round(x)) % 4 : sp(i), rx, y - h * 0.52 + off, h * 0.075); ctx.restore(); }
  wobRect(x - w * 0.3, y - h * 0.24, w * 0.6, h * 0.12, 666, 1); fillStroke('#3a2418', lw); if (o.pay) for (let i = 0; i < 5; i++) coin(x - w * 0.2 + i * w * 0.1, y - h * 0.18, h * 0.035);
  const pull = o.pulled ? h * 0.18 : 0; ctx.strokeStyle = INK; ctx.lineWidth = lw * 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y - h * 0.46); ctx.lineTo(x + w * 0.66, y - h * 0.64 + pull); ctx.stroke(); wobPath(x + w * 0.67, y - h * 0.68 + pull, h * 0.055, h * 0.055, 667, 0.04, 10); fillStroke('#d9463b', lw);
}
const PIC = { // the picture on an offer's card, about 80 wide around (x, y)
  coins: (x, y) => { for (const [dx, dy] of [[-20, 12], [20, 12], [0, -2], [0, -26]]) coin(x + dx, y + dy, 18); },
  flip: (x, y) => { const k = Math.abs(Math.cos(t * 4)); ctx.beginPath(); ctx.ellipse(x, y, 8 + 28 * k, 36, 0, 0, 7); fillStroke('#f0c22a', 5); if (k > 0.35) txt(Math.cos(t * 4) > 0 ? '+' : '-', x, y + 2, 46 * k, INK, 'center'); },
  rob: (x, y) => { wobPath(x, y, 40, 34, 671, 0.04, 16); fillStroke('#fff4d6', 5); wobRect(x - 40, y - 14, 80, 22, 672, 1); fillStroke(INK, 0); for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(x + d * 15, y - 3, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.beginPath(); ctx.arc(x, y + 12, 9, 0.2 * Math.PI, 0.8 * Math.PI); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); },
  steal: (x, y) => { drawSoup(x, y + 4, 66, true); ctx.save(); ctx.translate(x + 32, y - 20); ctx.rotate(-0.5); for (let i = 0; i < 4; i++) { wobRect(-16 + i * 9, -20, 9, 24, 673 + i, 0.6); fillStroke('#fffaf0', 3); } wobRect(-17, -2, 38, 24, 677, 1); fillStroke('#fffaf0', 4); ctx.restore(); },
  gold: (x, y) => { for (const [dx, c] of [[-26, '#d9463b'], [22, '#f0c22a']]) { wobPath(x + dx, y + 8, 24, 16, 684 + dx, 0.05, 14); fillStroke('#5a3a1e', 4); wobPath(x + dx, y, 24, 16, 685 + dx, 0.05, 14); fillStroke(c, 4); } txt('-', x - 26, y + 1, 26, '#fff', 'center', 3); const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 11; p.push([x + 22 + Math.cos(a) * r, y + Math.sin(a) * r * 0.8]); } ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); fillStroke('#fff4d6', 3); },
  box: (x, y) => { wobRect(x - 32, y - 32, 64, 64, 686, 1.5); fillStroke('#ffb03a', 5); txt('7', x, y + 2, 46, '#d9463b', 'center'); for (const [a, b] of [[-23, -23], [23, -23], [-23, 23], [23, 23]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 3.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); } },
  sale: (x, y) => { drawSoup(x - 12, y, 72, false); ctx.save(); ctx.translate(x + 28, y - 20); ctx.rotate(0.2); wobRect(-24, -16, 48, 32, 687, 1); fillStroke('#d9463b', 4); txt('10', 0, 1, 24, '#fff', 'center'); ctx.restore(); },
  cans: (x, y) => { drawSoup(x - 28, y + 4, 52, false); drawSoup(x + 28, y + 4, 52, false); drawSoup(x, y - 4, 60, false); },
  cannon: (x, y) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6); wobRect(-40, -22, 86, 44, 681, 1.5); fillStroke('#55506a', 5); wobRect(36, -27, 15, 54, 682, 1.5); fillStroke('#3a3650', 4); ctx.restore(); wobPath(x - 18, y + 26, 22, 22, 683, 0.04, 14); fillStroke('#8e4a24', 5); },
};
const picture = (k, x, y) => { if (PIC[k]) PIC[k](x, y); else if (ICON[k]) { ctx.save(); ctx.translate(x, y); ctx.scale(3.1, 3.1); ICON[k](); ctx.restore(); } };

// ---------------------------------------------------------------- counters
// Who is behind it, their name on the front, and a cloth in their color.
const OLD_HANDS = { carl: { name: 'CATERING CARL', color: '#e8324a' }, zim: { name: 'ZIMBLORT', color: '#8a5bd1' } }; // they were here first (fun_draw.js, draw.js)
function counter(who, o, x0 = 430) {
  const c = CAST[who] || OLD_HANDS[who], x = x0, y = 408, w = 886 - x0, h = 96, mid = who === 'zim' || who === 'carl' ? 700 : 690;
  const size = S.scene.cards && who === 'dir' ? 180 : 236, feet = size < 236 ? 484 : 326 + (CAST_MID[who] || 0.5) * 236; // a tall one ducks under the cards
  quiet(() => (who === 'carl' ? drawCarl(mid, 470, 190, o.talking) : who === 'zim' ? drawZimblort(mid, 438, 230) : drawStaff(who, mid, feet, size, o)));
  box('gfx', mid - 130, who === 'carl' ? 240 : who === 'zim' ? 250 : feet - (CAST_TALL[who] || 1.2) * size, mid + 130, 394, who); // only what shows above the counter
  quiet(() => {
    wobRect(x, y, w, h, 640, 2); fillStroke('#7a4a2a', 6);
    ctx.save(); wobRect(x + 5, y + 5, w - 10, h - 10, 641, 1); ctx.clip(); for (let i = 0; i < 24; i += 2) { ctx.fillStyle = c.color; ctx.fillRect(x + i * 40, y, 40, h); } ctx.fillStyle = 'rgba(20,8,30,.18)'; ctx.fillRect(x, y + h - 26, w, 26); ctx.restore();
    wobRect(x - 14, y - 14, w + 28, 26, 642, 2); fillStroke('#a86a3a', 5);
    const nw = Math.max(120, c.name.length * 15 + 34); wobRect(mid - nw / 2, y + 34, nw, 40, 643, 1.5); fillStroke(PAPER, 4);
  });
  txt(c.name, mid, y + 55, 23, INK, 'center');
}
const who = (id) => S.players.find((q) => q.id === id);
const colorOf = (p) => (p && (S.characters.find((c) => c.id === p.char) || {}).color) || '#8a7a70';
const buyer = (o = {}, x = 190, s = 150) => { const p = who(S.scene.pid); if (p) drawBlob(x, 512, s, p.char, o); return p; };
function backdrop(a) {
  ctx.fillStyle = `rgba(20,8,30,${0.86 * out(seg(a, 0, 0.35))})`; ctx.fillRect(0, 0, 925, 596);
  quiet(() => { // two follow spots
    for (const [x, w] of [[190, 150], [690, 260]]) { ctx.beginPath(); ctx.moveTo(x - 16, -10); ctx.lineTo(x + 16, -10); ctx.lineTo(x + w, 516); ctx.lineTo(x - w, 516); ctx.closePath(); ctx.fillStyle = 'rgba(255,240,190,.09)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(x, 512, w, 34, 0, 0, 7); ctx.fillStyle = 'rgba(255,240,190,.13)'; ctx.fill(); }
  });
}
// A price on a string tag.
export function tag(x, y, text, on = true, size = 26) {
  quiet(() => { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06); const w = Math.max(54, String(text).length * size * 0.62 + 24); wobRect(-w / 2, -size * 0.8, w, size * 1.6, 650, 1.5); fillStroke(on ? '#d9463b' : '#8a7a70', 4); txt(text, 0, 1, size, '#fff', 'center'); ctx.restore(); });
}
const rays = (x, y, r, k) => { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.5); ctx.fillStyle = `rgba(255,224,138,${0.34 * k})`; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.16, -r); ctx.lineTo(r * 0.16, -r); ctx.closePath(); ctx.fill(); } ctx.restore(); };

const SCENES = {
  // The Golden Soup. She sells it, they lift it, the count goes up where everybody can read it.
  soup(c, a, talk) {
    const got = c.stage === 'buy', b = got ? (gnow() - c.at) / SPEED / 1000 : 0, k = got ? c.k : 0;
    counter('soup', { talking: talk, mood: got ? 'glad' : '' });
    const lift = out(seg(b, 0.35, 1.05)), px = 190, py = 262;
    if (got && b > 0.9) quiet(() => rays(px, py, 250, seg(b, 0.9, 1.3)));
    const p = buyer({ hop: got && b > 0.9, mood: got && b > 0.9 ? 'cheer' : '', look: [0.8, -0.1] });
    quiet(() => {
      const cans = c.two ? 2 : 1;
      for (let i = 0; i < cans; i++) { const mine = i < k, x0 = 486 + i * 74, y0 = 352, q = mine ? lift : 0, x = x0 + (px + (k > 1 ? (i ? 46 : -46) : 0) - x0) * q, y = y0 + (py - y0) * q - Math.sin(q * Math.PI) * 70; drawSoup(x, y, 76 + q * 46, true); }
      if (got) for (let i = 0; i < 9; i++) { const q = seg(b, i * 0.05, 0.4 + i * 0.05); if (q > 0 && q < 1) coin(px + 40 + (560 - px) * q, 430 - Math.sin(q * Math.PI) * 150 + (i % 3) * 10, 13); }
    });
    if (!got) { tag(c.two ? 530 : 486, 458, c.two ? `${c.cost}, 2 for ${c.cost2}` : c.cost, true, c.two ? 19 : 28); wobText('GOLDEN SOUP', 462, 66, 52, '#ffe08a', 10, 4); if (c.cost < c.full) txtFit(`FIRST CAN HALF PRICE. ${c.full} AFTER THIS`, 462, 116, 700, 24, '#fff4d6', 'center', 6); }
    else if (b > 0.9) {
      wobText(k > 1 ? 'TWO GOLDEN SOUPS!' : 'GOLDEN SOUP!', 462, 66, 58 * back(seg(b, 0.9, 1.2)), '#ffe08a', 11, 4);
      if (p) txtFit(`${p.name} HAS ${c.had + k}`, 424, 190, 222, 36, '#fff4d6', 'center', 8);
    }
  },
  // An offer: a title, and up to three cards over the counter. The one they take jumps, the others fade.
  offer(c, a, talk) {
    counter(c.who, { talking: talk, mood: c.pick != null ? 'glad' : '' }); buyer({ hop: c.pick != null, mood: c.pick != null ? 'happy' : '', look: [0.7, -0.4] });
    txtFit(c.title, 462, c.cards ? 40 : 66, 760, c.cards ? 36 : 50, '#ffe08a', 'center', 9);
    if (!c.cards) { quiet(() => { wobRect(286, 118, 172, 150, 690, 2); fillStroke(PAPER, 5); picture(c.pic, 372, 188); }); tag(466, 258, c.price); txtFit(c.note || '', 366, 304, 330, 21, '#fff4d6', 'center', 6); return; }
    const n = c.cards.length, w = n > 3 ? 208 : n > 2 ? 262 : 300, gap = n > 3 ? 13 : 18, x0 = 462 - (n * w + (n - 1) * gap) / 2;
    c.cards.forEach((d, i) => {
      const k = back(seg(a, 0.1 + i * 0.12, 0.42 + i * 0.12)), mine = c.pick === i, other = c.pick != null && !mine, x = x0 + i * (w + gap) + w / 2, y = 76 + (1 - k) * -220 - (mine ? 6 + Math.abs(Math.sin(t * 7)) * 8 : 0);
      ctx.globalAlpha = other ? 0.3 : d.off ? 0.62 : 1;
      quiet(() => { wobRect(x - w / 2, y, w, 158, 691 + i, 2); fillStroke(mine ? '#ffe9a8' : PAPER, 5); ctx.save(); ctx.translate(x - w / 2 + 58, y + 56); ctx.scale(0.86, 0.86); ctx.translate(-(x - w / 2 + 58), -(y + 56)); picture(d.pic, x - w / 2 + 58, y + 56); ctx.restore(); });
      if (k > 0.98) { txtFit(d.label.toUpperCase(), x - w / 2 + 16, y + 116, w - 32, 24, INK); txtFit(d.sub, x - w / 2 + 16, y + 140, w - 32, 16, '#8e4a24'); if (d.price !== '') quiet(() => tag(x + w / 2 - 46, y + 38, d.price, !d.off, n > 3 ? 20 : 24)); }
      ctx.globalAlpha = 1;
    });
  },
  // Grumbo and one machine.
  slot(c, a, talk) {
    const sold = c.stage === 'sold', b = sold ? (gnow() - c.at) / SPEED / 1000 : 0, p = who(c.pid), owner = who(c.owner), mine = sold ? p : owner, k = sold ? seg(b, 0, 0.5) : 0;
    counter('slot', { talking: talk, mood: sold ? 'glad' : '' });
    buyer({ hop: sold, mood: sold ? 'cheer' : '', look: [0.7, -0.2] });
    if (sold) quiet(() => rays(424, 300, 210, k));
    quiet(() => drawMachine(424, 506, 268, { color: colorOf(mine), p: mine, idle: true, lit: sold }));
    if (owner && !sold) quiet(() => drawBlob(548, 396, 62, owner.char, { mood: 'worry', look: [-0.8, 0] }));
    wobText(sold ? `${p ? p.name : ''} OWNS IT` : owner ? `${owner.name}'S MACHINE` : 'A SLOT MACHINE', 462, 60, 46, '#ffe08a', 10, 4, 820);
    txtFit(sold ? '1 SOUP AT THE END' : '1 SOUP AT THE END. RIVALS PAY YOU', 462, 112, 840, 22, '#fff4d6', 'center', 6);
    if (!sold) tag(322, 214, c.cost, true, 34); else if (owner) txtFit(`${owner.name} GETS ${c.cost}`, 176, 262, 270, 26, '#ffe08a', 'center', 7);
  },
  // One pull. The reels stop left to right.
  reels(c, a) {
    const ms = a * 1000, stopped = c.stops.filter((q) => ms >= q).length, done = c.n != null;
    buyer({ look: [0.7, -0.2], mood: done ? (c.n ? 'cheer' : 'sad') : '', hop: done && c.n > 3 });
    quiet(() => { if (done && c.n > 10) rays(520, 280, 300, 1); drawMachine(520, 548, 430, { color: colorOf(who((S.b.slots[(who(c.pid) || {}).pos] || {}).owner)), p: who((S.b.slots[(who(c.pid) || {}).pos] || {}).owner), syms: c.syms, stopped, pulled: ms < 500, pay: done && c.n > 0, lit: done }); });
    if (done) wobText(c.n ? `+${c.n}` : 'NOTHING', 790, 270, 58 * back(seg((gnow() - c.at) / SPEED / 1000, 0, 0.3)), c.n ? '#ffe08a' : '#c9b8e0', 10, 3, 220);
  },
  // The Bank empties itself into one pocket.
  bank(c, a, talk) {
    const go = c.at ? (gnow() - c.at) / SPEED / 1000 : 0; counter('bank', { talking: talk, mood: '' });
    buyer({ hop: !!c.at, mood: c.at ? 'cheer' : '', look: [0.8, -0.1] }); const N = Math.min(40, 6 + Math.round(c.n * 0.8));
    quiet(() => { for (let i = 0; i < N; i++) { const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), col = i - row * (row + 1) / 2, x0 = 516 - row * 0, q = out(seg(go, i * 0.02, 0.55 + i * 0.02)), bx = x0 + ((i * 37) % 11 - 5) * 9, by = 384 - Math.floor(i / 8) * 13; void col; coin(bx + (190 - bx) * q, by + (360 - by) * q - Math.sin(q * Math.PI) * 130, 13); } });
    wobText('THE BANK', 462, 66, 50, '#ffe08a', 10, 4); txtFit(c.at ? `${(who(c.pid) || {}).name} TAKES ALL ${c.n}` : `${c.n} COINS IN THE VAULT`, 462, 122, 760, 30, '#fff4d6', 'center', 7);
  },
  // A robbery. The thief's cursor walks along everybody who has a can, then Zimblort does the rest.
  steal(c, a, talk) {
    const b = c.at ? (gnow() - c.at) / SPEED / 1000 : 0, p = who(c.pid), n = c.list.length, take = c.stage === 'take', block = c.stage === 'block';
    wobText(take ? 'STOLEN!' : block ? 'BLOCKED!' : 'WHOSE SOUP?', 462, 60, 54, take ? '#ff8f7a' : '#ffe08a', 11, 4);
    const px = 190, vx = take || block ? 640 : 0, k = take ? out(seg(b, 0.35, 0.95)) : 0;
    if (take && b > 0.9) quiet(() => rays(px, 232, 230, seg(b, 0.9, 1.2)));
    if (p) drawBlob(px, 512, 150, p.char, { mood: take && b > 0.6 ? 'cheer' : block ? 'sad' : 'smug', hop: take && b > 0.9, look: [1, 0] });
    quiet(() => drawZimblort(330 + (take ? Math.sin(seg(b, 0, 0.9) * Math.PI) * 240 : 0), 520, 110));
    if (vx) {
      const v = who(c.aim); if (v) { drawBlob(vx, 512, 170, v.char, { mood: block ? 'smug' : b < 0.9 ? 'shock' : 'sad' }); txtFit(v.name, vx, 552, 260, 28, '#fff4d6', 'center', 6); }
      if (take) quiet(() => drawSoup(vx + (px - vx) * k, 250 + -14 * k - Math.sin(k * Math.PI) * 110, 96, true)); else quiet(() => { const sx = vx - 96, sy = 370 + Math.sin(t * 5) * 4; ctx.beginPath(); ctx.moveTo(sx - 60, sy); ctx.lineTo(sx + 60, sy); ctx.lineTo(sx + 56, sy + 80); ctx.lineTo(sx, sy + 132); ctx.lineTo(sx - 56, sy + 80); ctx.closePath(); fillStroke('#4a6fd1', 7); });
      if (p) txtFit(p.name, px, 552, 260, 28, '#fff4d6', 'center', 6);
      return;
    }
    const cols = n > 4 ? 4 : n, rows = Math.ceil(n / cols), w = 118;
    c.list.forEach((id, i) => { // everybody with a can, in one or two rows. The hand is over the one the phone points at
      const v = who(id), r = Math.floor(i / cols), x = 666 - ((Math.min(cols, n - r * cols) - 1) * w) / 2 + (i % cols) * w, y = (rows > 1 ? 330 : 420) + r * 180, on = id === c.aim; if (!v) return;
      quiet(() => { if (on) { ctx.beginPath(); ctx.ellipse(x, y + 2, 52, 16, 0, 0, 7); ctx.fillStyle = 'rgba(255,224,138,.6)'; ctx.fill(); } drawBlob(x, y, on ? 82 : 66, v.char, { mood: on ? 'scared' : 'worry' }); for (let q = 0; q < Math.min(4, v.soups); q++) drawSoup(x - (Math.min(4, v.soups) - 1) * 10 + q * 20, y - 116, 28, false); });
      txtFit(v.name, x, y + 24, w - 10, 17, on ? '#ffe08a' : '#cdb8ee', 'center', 4);
      if (on) quiet(() => { const hy = y - 150 + Math.sin(t * 7) * 6; ctx.beginPath(); ctx.moveTo(x, hy + 20); ctx.lineTo(x - 16, hy - 4); ctx.lineTo(x + 16, hy - 4); ctx.closePath(); fillStroke('#ff8f7a', 5); });
    });
    void talk;
  },
  // Three reels as tall as the room: who loses, what, who gets it.
  swap(c, a) {
    wobText('THE BIG SWAP', 462, 56, 50, '#ffe08a', 10, 4); const b = (gnow() - c.at) / SPEED / 1000, heads = ['LOSES', 'THIS', 'GAINS'];
    [168, 462, 756].forEach((x, i) => {
      const still = c.stop > i, fresh = c.stop === i + 1 && b < 0.5, id = i === 0 ? c.from : i === 2 ? c.to : null, w = 264, y = 118, h = 330;
      quiet(() => { wobRect(x - w / 2, y, w, h, 710 + i, 2); fillStroke('#2a160c', 6); ctx.fillStyle = fresh ? '#ffe9a8' : '#fffaf0'; ctx.fillRect(x - w / 2 + 12, y + 12, w - 24, h - 24); });
      ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 + 12, y + 12, w - 24, h - 24); ctx.clip();
      if (i === 1) { const words = ['5 COINS', 'A GOLDEN SOUP', 'HALF THE COINS', '15 COINS', 'ALL THE COINS', 'A SLOT MACHINE']; if (still) { quiet(() => { if (/SOUP/.test(c.what)) drawSoup(x, y + 128, 110, true); else if (/SLOT/.test(c.what)) drawMachine(x, y + 208, 170, { idle: true }); else for (const [dx, dy] of [[-34, 20], [34, 20], [0, 0], [0, -40], [-20, -20], [22, -22]]) coin(x + dx, y + 140 + dy, 26); }); txtFit(c.what, x, y + 268, w - 40, 34, '#b8221a', 'center'); } else quiet(() => { const o = (t * 7 + i) % words.length; for (let k = -1; k < 3; k++) txtFit(words[(Math.floor(o) + k + words.length) % words.length], x, y + 95 + (k + 1 - (o % 1)) * 96, w - 44, 28, '#8e4a24', 'center'); }); }
      else { const list = S.players; if (still) { const v = who(id); if (v) { quiet(() => drawBlob(x, y + 236, 140, v.char, { mood: i === 0 ? (c.done ? 'sad' : 'scared') : c.done ? 'cheer' : 'happy', hop: i === 2 && c.done })); txtFit(v.name, x, y + 278, w - 40, 32, INK, 'center'); } } else quiet(() => { const o = (t * (8 + i) + i * 2.3) % list.length; for (let k = -1; k < 3; k++) { const v = list[(Math.floor(o) + k + list.length) % list.length]; drawBlob(x, y + 130 + (k + 1 - (o % 1)) * 128, 86, v.char, { noShadow: true }); } }); }
      ctx.restore(); txt(heads[i], x, y + h + 34, 28, still ? '#ffe08a' : '#9a86c8', 'center', 6);
    });
    quiet(() => { for (const x of [315, 609]) { ctx.beginPath(); ctx.moveTo(x - 9, 268); ctx.lineTo(x + 9, 283); ctx.lineTo(x - 9, 298); ctx.closePath(); fillStroke('#f0c22a', 4); } }); void a;
  },
  // The whole show as lines. Everybody's blob rides the end of their own.
  graph(c, a) {
    const R = c.rounds, last = R.length - 1, k = clamp(a * 1000 / c.dur, 0, 1) * last, x0 = 96, x1 = 838, y0 = 500, y1 = 150, top = Math.max(2, ...R.flatMap((r) => Object.values(r.s))), row = sides(S.players), n = row.length;
    const X = (i) => x0 + (x1 - x0) * i / Math.max(1, last), Y = (v, j) => y0 - (y0 - y1) * v / top + (j - (n - 1) / 2) * Math.min(7, 34 / n);
    wobText('GOLDEN SOUP, ROUND BY ROUND', 462, 58, 40, '#ffe08a', 9, 4, 820);
    quiet(() => { panel(28, 96, 868, 450, PAPER, 720); for (let v = 0; v <= top; v++) { const y = Y(v, (n - 1) / 2); ctx.strokeStyle = 'rgba(42,22,12,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 12, y); ctx.lineTo(x1 + 20, y); ctx.stroke(); txt(String(v), 62, y, 22, '#8e4a24', 'center'); } R.forEach((r, i) => { if (!i || last <= 10 || i % 2 === 0 || i === last) txt(i ? String(r.t) : 'GO', X(i), 526, 17, '#8e4a24', 'center'); }); });
    quiet(() => { row.forEach((p, j) => {
      const at = Math.floor(k), f = k - at, V = (i) => (R[Math.min(last, i)].s[p.id] || 0), pts = []; for (let i = 0; i <= at; i++) pts.push([X(i), Y(V(i), j)]);
      const e = f < 0.4 ? 0 : out((f - 0.4) / 0.6), hx = X(at) + (X(Math.min(last, at + 1)) - X(at)) * f, hy = Y(V(at), j) + (Y(V(at + 1), j) - Y(V(at), j)) * e; pts.push([hx, hy]);
      for (const [w, col] of [[9, INK], [5, colorOf(p)]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); } ctx.lineCap = 'butt';
      const drop = V(at + 1) < V(at) && f > 0.4; p.$h = [hx, hy, drop];
    }); row.forEach((p) => { const [x, y, drop] = p.$h; (pairs() ? mates(pairWith(p.id)) : [p]).slice().reverse().forEach((q, i, all) => drawBlob(x + 14 + (all.length - 1 - i) * 24, y + 20, 38, q.char, { noShadow: true, mood: drop ? 'shock' : '' })); }); });
  },
  // Trapdoors. Everybody in a row, the ones who did not win go through the floor, last place first.
  reveal(c, a) {
    const n = c.line.length, two = n > 4, per = two ? Math.ceil(n / 2) : n, gap = Math.min(200, 820 / per), gone = Object.fromEntries(c.out.map((o) => [o.pid, o]));
    wobText(c.won ? `${sides(c.line.filter((id) => !gone[id]).map(who).filter(Boolean)).map(sideName).join(' AND ')} WIN${c.line.length - c.out.length > 1 ? '' : 'S'}!` : c.last ? 'LAST DOOR' : 'WHO WON?', 462, 62, 58, '#ffe08a', 11, 4, 840);
    c.line.forEach((id, i) => {
      const p = who(id), r = two && i >= per ? 1 : 0, m = r ? n - per : per, x = 462 + ((i - r * per) - (m - 1) / 2) * gap, y = two ? 300 + r * 200 : 420, s = two ? 86 : 124, o = gone[id], q = o ? (gnow() - o.at) / SPEED / 1000 : 0; if (!p) return;
      const win = c.won && !o;
      quiet(() => {
        if (win) rays(x, y - s * 0.7, s * 2.1, 1);
        ctx.beginPath(); ctx.ellipse(x, y + 4, s * 0.62, s * 0.2, 0, 0, 7); fillStroke(o ? '#0a0510' : '#7a4a2a', 5); if (!o) { ctx.beginPath(); ctx.moveTo(x, y + 4 - s * 0.19); ctx.lineTo(x, y + 4 + s * 0.19); ctx.lineWidth = 4; ctx.stroke(); }
        if (!o) drawBlob(x, y, s, p.char, { mood: win ? 'cheer' : c.last ? 'scared' : 'worry', hop: win });
        else if (q < 0.7) { ctx.save(); ctx.beginPath(); ctx.rect(x - s, y - s * 4, s * 2, s * 4 + 4); ctx.clip(); drawBlob(x, y - Math.sin(Math.min(1, q * 5) * Math.PI) * 18 + Math.max(0, q - 0.2) * s * 5.5, s, p.char, { mood: 'shock', noShadow: true }); ctx.restore(); }
      });
      if (o && q > 0.35) { txt('#' + o.place, x, y - s * 0.62, two ? 34 : 46, '#fff4d6', 'center', 7); txtFit(p.name, x, y - s * 0.24, gap - 14, 20, '#cdb8ee', 'center', 5); txtFit(`${p.soups} soup, ${p.coins} coins`, x, y + s * 0.36, gap - 14, 17, '#cdb8ee', 'center', 4); }
      else if (!o) txtFit(p.name, x, y + s * 0.4, gap - 14, win ? 28 : 20, '#fff4d6', 'center', 5);
    }); void a;
  },
  // The end of the show: every machine with an owner gives up a can.
  payout(c, a, talk) {
    const n = c.list.length, gap = 215, x0 = 462 - (n - 1) * gap / 2, b = c.at ? (gnow() - c.at) / SPEED / 1000 : 0;
    wobText('THE MACHINES PAY OUT', 462, 58, 46, '#ffe08a', 10, 4, 840);
    c.list.forEach((pid, i) => { const p = who(pid), x = x0 + i * gap, open = i < c.shown, k = i === c.shown - 1 ? out(seg(b, 0.1, 0.7)) : open ? 1 : 0; quiet(() => { if (open) rays(x, 200, 120, k); drawMachine(x, 520, 250, { color: colorOf(p), p, idle: !open, syms: open ? [0, 0, 0] : null, lit: open, pulled: i === c.shown - 1 && b < 0.4 }); if (open) drawSoup(x, 470 - 280 * k, 40 + 36 * k, true); if (p) drawBlob(x + 88, 536, 62, p.char, { hop: open, mood: open ? 'cheer' : '' }); }); });
    void talk; void a;
  },
};
let was = null;
export function drawScene(talking) {
  const c = S.scene; if (!c) { was = null; return; }
  const a = (gnow() - c.t0) / SPEED / 1000; if (was !== c.t0) was = c.t0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 925, 596); ctx.clip();
  backdrop(a);
  if (!opts.calm) { const z = 1.06 - 0.06 * out(seg(a, 0, 0.6)) + Math.min(0.03, a * 0.002); ctx.translate(462, 330); ctx.scale(z, z); ctx.translate(-462, -330); }
  (SCENES[c.kind] || SCENES.soup)(c, a, talking);
  ctx.restore();
}
