// Minigame free play on the TV: the list on the left, the picked game on the right, painted on its own set.
// The VIP's phone is the remote (game.js, freeCmd). The TV's keys and mouse work too.
import { ctx, W, H, t, S, INK, PAPER, wobRect, fillStroke, txt, txtFit, txtWrap, wobText, quiet, panel, drawBlob, drawHosto } from './draw.js?v=12212144';
import { drawSet, setOf, phonePic, ctlOf } from './scenes.js?v=12212144';
import { HOW } from './content.js?v=12212144';
import * as Game from './game.js?v=12212144';

const LX = 30, LW = 380, ROW0 = 150, RH = 44, SHOWN = 10;
const SIZE = { big: 'BIG GAME', mid: 'MINIGAME', small: 'QUICK GAME' };
const FORMAT = { teams: 'TEAMS', solo: 'ONE VS EVERYONE' };
let list = [], start = 0;

function rowsTop() { const n = list.length, sel = S.freeSel || 0; start = Math.max(0, Math.min(sel - Math.floor(SHOWN / 2), n - SHOWN)); return start; }
export function freeCastXY(pid) {
  const ps = S.players, i = ps.findIndex((p) => p.id === pid), n = ps.length;
  return [castX(i, n), 600];
}
const JOIN_URL = (location.host + location.pathname.replace(/\/tv\/?(index\.html)?$/, '')).replace(/\/$/, '');
const castX = (i, n) => 470 + (i + 0.5) * Math.min(96, 780 / Math.max(1, n));

export function drawFree(sayText, talking) {
  list = Game.freeList();
  const sel = Math.min(S.freeSel || 0, list.length - 1), m = list[sel];
  if (!m) return;
  const blank = m.id === 'void'; // the one with no name (odd.js)
  if (blank) { ctx.fillStyle = '#070608'; ctx.fillRect(0, 0, W, H); } else drawSet(setOf(m.id));
  ctx.fillStyle = 'rgba(20,12,30,.38)'; ctx.fillRect(0, 0, W, H);

  // the list
  panel(LX, 60, LW, 610, PAPER, 801);
  txt('MINIGAMES', LX + LW / 2, 96, 26, '#4a6fd1', 'center');
  const top = rowsTop();
  list.slice(top, top + SHOWN).forEach((g, k) => {
    const i = top + k, y = ROW0 + k * RH, on = i === sel;
    if (on) { wobRect(LX + 14, y - 4, LW - 28, RH - 6, 810 + i, 2); fillStroke(g.color, 3); }
    txtFit(g.name, LX + 34, y + RH / 2 - 5, LW - 70, 19, on ? '#fff' : INK, 'left', on ? 3 : 0);
  });
  if (top > 0) txt('MORE', LX + LW / 2, 132, 12, '#8e4a24', 'center');
  if (top + SHOWN < list.length) txt('MORE', LX + LW / 2, ROW0 + SHOWN * RH + 6, 12, '#8e4a24', 'center');
  txt(`${sel + 1} / ${list.length}`, LX + LW / 2, 646, 15, '#8e4a24', 'center');

  // how to get in, always on screen (playtest 3: the room code was hard to find in free play)
  const hidden = S.opts && S.opts.hide;
  panel(440, 6, 810, 46, '#fff3a8', 804);
  txtFit(hidden ? 'JOIN: ' + JOIN_URL + '   ROOM CODE HIDDEN (H SHOWS IT)' : 'JOIN: ' + JOIN_URL, 462, 30, hidden ? 770 : 560, 18, '#4a6fd1');
  if (!hidden) { txt('ROOM', 1060, 30, 16, '#8e4a24'); wobText(S.code || '----', 1180, 29, 34, '#d9463b', 6, 2, 130); }

  // the picked game
  const n = S.players.length, min = m.min || 1, max = m.max || S.maxPlayers;
  if (blank) { panel(440, 60, 810, 420, '#141216', 802); return castRow(sayText, talking, n); }
  panel(440, 60, 810, 420, PAPER, 802);
  wobText(m.name, 845, 118, 50, m.color, 9, 2, 760);
  const fmt = FORMAT[m.format] || (m.duel && max === 2 ? 'DUEL' : 'FREE FOR ALL');
  txtFit(`${SIZE[Game.sizeOf(m)]}   ${fmt}   ${min === max ? min : `${min} TO ${max}`} PLAYERS`, 845, 168, 760, 17, '#8e4a24', 'center');
  txtFit(HOW[m.id] || '', 470, 222, 560, 28, INK);
  txtWrap((m.desc || []).join(' '), 470, 270, 560, 19, '#3a2a1e');
  quiet(() => phonePic(ctlOf(m.id), 1150, 300, 0.68));
  const note = n < min ? `${min - n} STAND-IN BOT${min - n === 1 ? '' : 'S'} WILL JOIN` : n > max ? `${max} PLAY, THE REST WATCH` : 'EVERYONE PLAYS';
  txt(note, 470, 448, 18, n < min || n > max ? '#d9463b' : '#3f8f3a');

  castRow(sayText, talking, n);
}
// what Hosto says, and everyone in the room
function castRow(sayText, talking, n) {
  if (sayText) {
    panel(440, 498, 810, 52, PAPER, 803);
    txtFit(sayText, 520, 524, 710, 19, INK);
    quiet(() => drawHosto(470, 540, 34, talking));
  }
  quiet(() => S.players.forEach((p, i) => drawBlob(castX(i, n), 652, 50, p.char, { hop: false })));
  S.players.forEach((p, i) => txtFit(p.name, castX(i, n), 680, Math.min(92, 780 / Math.max(1, n)) - 4, 13, '#fff4d6', 'center', 3));
  const vip = S.players.find((p) => p.vip);
  txtFit(vip ? `${vip.name}'s phone is the remote. ESC: lobby` : 'ARROWS, ENTER. ESC: lobby', LX + LW / 2, 698, LW, 14, '#fff4d6', 'center', 3);
  void t;
}
// Mouse: click a game to pick it, click the picked one to play it. The wheel scrolls.
export function freePoint(x, y, click) {
  if (x < LX || x > LX + LW || y < ROW0 - 4 || y > ROW0 + SHOWN * RH) return;
  const i = start + Math.floor((y - ROW0 + 4) / RH);
  if (i < 0 || i >= list.length) return;
  if (!click) return;
  if (i === S.freeSel) Game.freeKey('play'); else Game.freeKey('sel', i);
}
