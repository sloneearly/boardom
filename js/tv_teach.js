// The screens that teach, on the TV. The words are in howto.js and the rules for when they come up are in game.js.
//   drawTeach      before a minigame somebody has not played: how to win, then the crew plays it while the steps come up
//   drawLesson     what the board is about, for somebody new: how to win, a turn, bets, deals
//   drawCall       everybody bets now: who is in, who is still thinking
//   drawBetChip    BETS 2/4, beside the round, while bets are open
//   drawSign       what the space somebody just landed on is, and what it does
//   drawGoalChip   MOST SOUP WINS, under the round, for the whole show
import { SPEED, gnow } from './game.js?v=12271139';
import { ease, seg } from './fx.js?v=12271139';
import { OX, drawSet, setOf, drawCast, phonePic, ctlOf } from './scenes.js?v=12271139';
import { drawMg } from './tv_mg.js?v=12271139';
import { spaceChip } from './tv_board.js?v=12271139';
import { PICS, colorOf } from './howto.js?v=12271139';
import { drawStepPic, drawKeycap, lessonPic } from './lesson_art.js?v=12271139';
import { ctx, t, S, W, INK, CREAM, PAPER, wobRect, fillStroke, panel, txt, txtFit, txtMid, wobText, playerById, drawBlob, drawSoup, quiet } from './draw.js?v=12271139';

const age = (at) => (gnow() - at) / SPEED / 1000;
// One step: its picture or button, then the words. k: 0 while it is on its way in, 1 when it is there.
function stepRow([pic, text], id, x, y, w, h, size, k, now) {
  if (k <= 0) return; const inX = (1 - ease.outCubic(k)) * 60, iw = 104;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); ctx.translate(inX, 0);
  if (now) quiet(() => { wobRect(x + 8, y + 3, w - 16, h - 6, 760, 1); fillStroke('#fff0b8', 3); }); // the one being explained
  if (PICS.includes(pic)) { const s = Math.min(1.5, h / 52); ctx.save(); ctx.translate(x + 14 + iw / 2, y + h / 2); ctx.scale(s, s); drawStepPic(pic, 0, 0, t); ctx.restore(); }
  else drawKeycap(pic, x + 14 + iw / 2, y + h / 2 - 2, iw - 6, Math.min(44, h - 14), colorOf(id, pic), now && Math.sin(t * 5) > 0.6);
  txtMid(text, x + iw + 28, y + h / 2, w - iw - 46, size, 3, INK);
  ctx.restore();
}
export function drawTeach() {
  const m = S.mg, T = m.teach, ps = (m.people || m.pids).map(playerById).filter(Boolean), two = T.cards.length > 1, a = age(T.at);
  const lead = (m.lead || []).map(playerById).filter(Boolean), whoIs = (c, k) => (k === 0 && lead.length === 1 ? lead[0].name : k === 0 ? lead.map((p) => p.name).join(' + ') : lead.length === 1 ? 'EVERYBODY ELSE' : ps.filter((p) => !lead.includes(p)).map((p) => p.name).join(' + '));
  if (!T.shown) { // the goal, on its own, big
    drawSet(setOf(m.id), 0.25); drawCast();
    wobText(m.name, W / 2, 74, 44, m.color, 8, 4, 900);
    if (!two) {
      const k = ease.outBack(seg(a, 0.1, 0.45)); if (k <= 0) return;
      ctx.save(); ctx.translate(W / 2, 246); ctx.scale(k, k); ctx.translate(-W / 2, -246);
      panel(150, 146, 980, 210, PAPER, 750); panel(W / 2 - 130, 126, 260, 42, '#d9463b', 751); txt('HOW TO WIN', W / 2, 148, 26, '#fff', 'center');
      txtMid(T.cards[0].goal, W / 2, 262, 900, 60, 2, INK, 'center'); ctx.restore();
    } else T.cards.forEach((c, i) => {
      const k = ease.outBack(seg(a, 0.1 + i * 0.9, 0.45 + i * 0.9)); if (k <= 0) return; const x = i ? 660 : 60, w = 560, cx = x + w / 2;
      ctx.save(); ctx.translate(cx, 250); ctx.scale(k, k); ctx.translate(-cx, -250);
      panel(x, 136, w, 250, i ? '#dfe9ff' : '#ffe3dc', 752 + i); panel(x + 24, 116, w - 48, 46, i ? '#4a6fd1' : '#d9463b', 754 + i); txtFit(whoIs(c, i), cx, 140, w - 80, 26, '#fff', 'center');
      txtFit(c.who, cx, 190, w - 40, 22, i ? '#2f4f9a' : '#a8281c', 'center'); txtMid(c.goal, cx, 292, w - 50, 42, 3, INK, 'center'); ctx.restore();
    });
    return;
  }
  // the crew at work on the left, the steps on the right
  const fx = 36, fw = 730, k = fw / 950, fh = Math.round(570 * k), fy = 136, rx = 796, rw = 452;
  drawSet(setOf(m.id), 0.55);
  if (two) wobText(m.name, fx + fw / 2, 84, 50, m.color, 8, 4, 700);
  else { panel(fx, 54, fw, 64, PAPER, 750); quiet(() => { panel(fx + 12, 66, 128, 38, '#d9463b', 751); }); txt('TO WIN', fx + 76, 86, 22, '#fff', 'center'); txtFit(T.cards[0].goal, fx + 156, 87, fw - 176, 34, INK); }
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); ctx.translate(fx, fy); ctx.scale(k, k); ctx.translate(0, -86);
    ctx.save(); ctx.translate(-OX, 0); drawSet(setOf(m.id), 0.2); ctx.restore();
    if (m.demo && m.data && Object.keys(m.data).length) drawMg(); else { ctx.save(); ctx.translate(-OX, 0); drawCast(); phonePic(ctlOf(m.id), W / 2, 290, 1.15); ctx.restore(); } // nothing to act out: the phone shows the move
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.strokeRect(fx, fy, fw, fh);
  });
  if (m.demo) { panel(fx + fw / 2 - 170, fy + fh - 6, 340, 34, '#8a5bd1', 756); txt('THE CREW SHOWS YOU', fx + fw / 2, fy + fh + 12, 20, '#fff', 'center'); }
  let n = 0; const top = 54, all = 510;
  T.cards.forEach((c, i) => {
    const h = two ? all / 2 - 6 : all, y0 = top + i * (all / 2 + 6), head = two ? 58 : 14, rh = Math.min(two ? 62 : 150, (h - head - 10) / c.steps.length);
    panel(rx, y0, rw, h, two ? (i ? '#dfe9ff' : '#ffe3dc') : PAPER, 757 + i);
    if (two) { txtFit(lead.length === 1 ? `${whoIs(c, i)}: ${c.who}` : c.who, rx + 18, y0 + 20, rw - 36, 20, i ? '#2f4f9a' : '#a8281c'); txtFit(c.goal, rx + 18, y0 + 43, rw - 36, 21, INK); }
    c.steps.forEach((st, j) => { const at = n++; stepRow(st, m.id, rx, y0 + head + j * rh, rw, rh, two ? 19 : 27, at < T.step ? 1 : at === T.step ? seg(age(T.stepAt), 0, 0.3) : 0, at === T.step); });
  });
  // who is happy with it
  const gap = Math.min(70, (rw - 20) / ps.length); quiet(() => ps.forEach((p, i) => { const x = rx + rw / 2 + (i - (ps.length - 1) / 2) * gap, ok = p.bot || T.got.includes(p.id); drawBlob(x, 616, 32, p.char, { alpha: ok ? 1 : 0.5, hop: ok && !p.bot }); if (ok) for (const [lw, col] of [[9, INK], [5, '#7dff8a']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 2, 606); ctx.lineTo(x + 9, 614); ctx.lineTo(x + 22, 596); ctx.stroke(); ctx.lineCap = 'butt'; } }));
  txt('TAP "GOT IT" ON YOUR PHONE', rx + rw / 2, 634, 18, '#8e4a24', 'center', 5);
}

// ---------------------------------------------------------------- the board
export function drawGoalChip(x, y) {
  quiet(() => drawSoup(x + 14, y, 19, false)); txt('MOST SOUP WINS', x + 30, y + 1, 17, '#8e4a24');
}
export function drawLesson() {
  const L = S.lesson; if (!L || L.k < 0) return;
  ctx.fillStyle = 'rgba(20,8,30,.72)'; ctx.fillRect(0, 0, 925, 596);
  const n = L.cards.length, w = 206, gap = 16, x0 = (925 - w * n - gap * (n - 1)) / 2;
  if (L.title) { panel(462 - 290, 78, 580, 50, '#d9463b', 769); txtFit(L.title, 462, 104, 540, 30, '#fff', 'center'); }
  L.cards.forEach((c, i) => {
    if (i > L.k) return; const k = i === L.k ? ease.outBack(seg(age(L.at), 0.05, 0.4)) : 1, now = i === L.k; if (k <= 0) return; const x = x0 + i * (w + gap), cx = x + w / 2, cy = 290;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    panel(x, 140, w, 300, i === 0 ? '#ffe08a' : now ? '#fffaf0' : CREAM, 770 + i);
    lessonPic(c.pic, cx, 222 + (now ? Math.sin(t * 5) * 5 : 0), 50);
    txtMid(c.big, cx, 340, w - 20, 28, 3, INK, 'center'); if (c.small) txtMid(c.small, cx, 407, w - 20, 17, 2, '#8e4a24', 'center');
    ctx.restore();
  });
}
// Who has a bet in. On whom stays on their phone.
const betIn = (p) => { const b = (S.b.bets || {})[p.id]; return b ? (b.stake ? 'in' : 'no') : ''; };
export function drawBetChip() {
  if (S.phase !== 'board' || S.cur < 0 || S.call || S.lesson || S.sign || S.focus || !S.b.sys || !S.b.sys.bets || S.players.length < 3) return;
  const y = S.frenzy ? 56 : 12, n = S.players.filter((p) => betIn(p) === 'in').length;
  panel(236, y, 178, 38, '#dff0d2', 6); txt(`BETS IN ${n}/${S.players.length}`, 325, y + 20, 18, '#2f5d46', 'center');
}
export function drawCall() {
  const c = S.call; if (!c) return; const k = ease.outBack(seg(age(c.t0), 0, 0.3)), ps = S.players, secs = Math.max(0, Math.ceil((c.end - gnow()) / SPEED / 1000));
  ctx.fillStyle = 'rgba(20,8,30,.72)'; ctx.fillRect(0, 0, 925, 596); if (k <= 0) return;
  ctx.save(); ctx.translate(462, 290); ctx.scale(k, k); ctx.translate(-462, -290);
  panel(50, 116, 824, 356, PAPER, 795); panel(112, 90, 700, 54, '#2f5d46', 796); txtFit(c.title, 462, 118, 650, 32, '#ffe08a', 'center');
  txt('WHO WINS THE NEXT MINIGAME?', 462, 178, 28, INK, 'center'); txt('BET ON YOUR PHONE', 462, 210, 20, '#8e4a24', 'center');
  const cols = ps.length > 4 ? Math.ceil(ps.length / 2) : ps.length, rows = Math.ceil(ps.length / cols), cw = 780 / cols, rh = rows > 1 ? 112 : 180;
  ps.forEach((p, i) => {
    const r = Math.floor(i / cols), here = r === rows - 1 ? ps.length - r * cols : cols, x = 462 + (i % cols - (here - 1) / 2) * cw, y = (rows > 1 ? 240 : 270) + r * rh, st = betIn(p), size = rows > 1 ? 46 : 92;
    quiet(() => drawBlob(x, y + size + 4, size, p.char, { alpha: st === 'in' ? 1 : 0.6, hop: st === 'in' && rows < 2 }));
    txtFit(p.name, x, y + size + 20, cw - 14, 18, INK, 'center');
    const word = st === 'in' ? 'BET IN' : st === 'no' || p.bot || secs <= 0 ? 'NO BET' : p.coins < 2 && S.b.freeTurn !== S.turn ? 'NO COINS' : 'THINKING'; txtFit(word, x, y + size + 40, cw - 14, 17, st === 'in' ? '#2f7a3a' : '#a08a68', 'center');
  });
  if (secs > 0) txt(String(secs), 826, 186, 40, secs <= 5 ? '#b8221a' : INK, 'center');
  ctx.restore();
}
// Over the blob that landed: the space's own chip, its name, and one line about what it does.
export function drawSign(at) {
  const g = S.sign, p = S.players[S.cur]; if (!g || S.scene || S.show || S.wheel) return;
  const a = age(g.t0), k = ease.outBack(seg(a, 0, 0.22)) * (1 - seg(a, g.ms / SPEED / 1000 - 0.12, g.ms / SPEED / 1000)); if (k <= 0) return;
  const [bx, by] = p ? at(p) : [462, 300], w = 560, h = 116, x = Math.max(14, Math.min(925 - w - 14, bx - w / 2)), y = by > 270 ? Math.max(66, by - 250) : Math.min(460, by + 40), cx = x + w / 2, cy = y + h / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
  panel(x, y, w, h, PAPER, 780); quiet(() => spaceChip(g.type, x + 62, y + h / 2, 2.6));
  txtFit(g.title, x + 122, y + 34, w - 140, 34, INK); txtMid(g.line, x + 122, y + 78, w - 140, 22, 2, '#8e4a24');
  ctx.restore();
}
