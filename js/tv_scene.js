// The TV's close-ups: the card beside a blob while its player decides, and the counter scenes, where somebody from
// cast.js pops up to sell a thing. They cover the board (x 0 to 925, y 0 to 596) and nothing else.
import * as B from './board.js?v=12211952';
import { ITEMS, CAST } from './content.js?v=12211952';
import { gnow, SPEED, opts } from './game.js?v=12211952';
import { bannerOn } from './fx.js?v=12211952';
import { menuSide } from './tv_board.js?v=12211952';
import { play } from './audio.js?v=12211952';
import { drawStaff, CAST_MID } from './cast.js?v=12211952';
import { ctx, t, S, INK, PAPER, wobRect, wobPath, fillStroke, txt, txtFit, wobText, panel, drawBlob, drawSoup, quiet } from './draw.js?v=12211952';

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
  const x = menuSide(p) ? 486 : 24, y = 92, w = 414, h = 300; // on the side the blob is not on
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
  txtFit(short > 0 ? `${S.soupCost} coins. ${short} short` : `${S.soupCost} coins. They have it`, x + 74, y + 155, w - 110, 17, short > 0 ? '#b8221a' : '#2f7a3a');
  // the pocket, with names, so the table knows what is coming
  for (let i = 0; i < 2; i++) {
    const it = p.items[i], bx = x + 20 + i * ((w - 40) / 2 + 3), bw = (w - 46) / 2;
    wobRect(bx, y + 184, bw, 52, 622 + i, 1.5); fillStroke(it ? '#9af0e0' : '#efe2c4', 3);
    if (it) { quiet(() => { ctx.save(); ctx.translate(bx + 28, y + 210); ctx.scale(1.35, 1.35); if (icons[it]) icons[it](); ctx.restore(); }); txtFit(ITEMS[it].name, bx + 54, y + 211, bw - 64, 18, INK); }
    else txt('empty', bx + bw / 2, y + 211, 16, '#a08a68', 'center');
  }
  const n = secsLeft(); txtFit(n != null && n <= 10 ? 'THE DICE ROLL WHEN THE CLOCK RUNS OUT' : 'ROLL, ITEMS, MAP, DEALS OR A BET', x + w / 2, y + 268, w - 40, 17, n != null && n <= 10 ? '#b8221a' : '#8e4a24', 'center');
}
// Where the next soup went, over the board while the camera is on it.
export function drawFocus(at) {
  const f = S.focus; if (!f || !f.label) return;
  const [x, y] = at(f.id), up = opts.calm ? 78 : 150, by = y - up + Math.sin(t * 6) * 6;
  quiet(() => { ctx.beginPath(); ctx.moveTo(x, by + 26); ctx.lineTo(x - 20, by); ctx.lineTo(x + 20, by); ctx.closePath(); fillStroke('#ffe08a', 5); }); // an arrow on the one that just came out
  txtFit(f.label, clamp(x, 210, 715), Math.max(92, y - up - 28), 620, 38, '#ffe08a', 'center', 9);
}

// ---------------------------------------------------------------- counters
// Who is behind it, their name on the front, and a cloth in their color.
function counter(who, o) {
  const c = CAST[who], x = 430, y = 408, w = 456, h = 96;
  drawStaff(who, 690, 326 + (CAST_MID[who] || 0.5) * 236, 236, o);
  quiet(() => {
    wobRect(x, y, w, h, 640, 2); fillStroke('#7a4a2a', 6);
    ctx.save(); wobRect(x + 5, y + 5, w - 10, h - 10, 641, 1); ctx.clip(); for (let i = 0; i < 12; i += 2) { ctx.fillStyle = c.color; ctx.fillRect(x + i * 40, y, 40, h); } ctx.fillStyle = 'rgba(20,8,30,.18)'; ctx.fillRect(x, y + h - 26, w, 26); ctx.restore();
    wobRect(x - 14, y - 14, w + 28, 26, 642, 2); fillStroke('#a86a3a', 5);
    const nw = Math.max(120, c.name.length * 16 + 34); wobRect(690 - nw / 2, y + 34, nw, 40, 643, 1.5); fillStroke(PAPER, 4);
  });
  txt(c.name, 690, y + 55, 24, INK, 'center');
}
const buyer = (o = {}) => { const p = S.players.find((q) => q.id === S.scene.pid); if (p) drawBlob(190, 512, 150, p.char, o); return p; };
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
    if (!got) { tag(c.two ? 530 : 486, 458, c.two ? `${c.cost}, 2 for ${c.cost2}` : c.cost, true, c.two ? 19 : 28); wobText('GOLDEN SOUP', 462, 66, 52, '#ffe08a', 10, 4); if (c.cost < c.full) txtFit(`OPENING PRICE. ${c.full} AFTER THIS ONE`, 462, 116, 700, 24, '#fff4d6', 'center', 6); }
    else if (b > 0.9) {
      wobText(k > 1 ? 'TWO GOLDEN SOUPS!' : 'GOLDEN SOUP!', 462, 66, 58 * back(seg(b, 0.9, 1.2)), '#ffe08a', 11, 4);
      if (p) txtFit(`${p.name} HAS ${c.had + k}`, 424, 190, 222, 36, '#fff4d6', 'center', 8);
    }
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
void B;
