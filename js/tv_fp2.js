// How the first-person games of the production batches look on the TV (rules in fpgames2.js). The room from above
// on the left, as in the other first-person games, with what matters beside it.
import * as OPS from './ops.js?v=12212144';
import { SHOP, HOTEL, CREW } from './fpgames2.js?v=12212144';
import { plan, body, prop, feedLine, glide } from './tv_fp.js?v=12212144';
import { ctx, t, INK, PAPER, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, panel, charById } from './draw.js?v=12212144';
import { events, spark, pop, pow, drawFx, slam, drawSlam, glow, shake, clamp, tagAt } from './show.js?v=12212144';
import { drawVote } from './tv_batch8a.js?v=12212144';
const col = (p) => charById(p.char).color;
const roster = (ps, title, y, val, hi) => { const step = Math.min(34, 250 / Math.max(1, ps.length)); panel(704, y, 216, ps.length * step + 44, PAPER, 6); txt(title, 812, y + 18, 16, '#8e4a24', 'center'); ps.forEach((p, i) => { const yy = y + 46 + i * step; quiet(() => drawBlob(726, yy + 10, Math.min(26, step * 0.7), p.char, {})); txtFit(p.name, 746, yy, 120, 15, hi && hi(p) ? '#2f8a2f' : INK); txt(String(val(p)), 908, yy, 18, '#8e4a24', 'right'); }); };

// ---------------------------------------------------------------- SHOPPING SPREE
function drawShop(d, ps) {
  if (drawVote(d) || !d.pl) return; let M;
  quiet(() => {
    M = plan('#e9f4f0'); const list = [];
    // the till, with Hosto on it
    const tx = M.X(d.till[0]), ty = M.Y(d.till[1]); glow(tx, ty, M.CS * 1.6, 'rgba(125,255,138,.9)', 0.3 + 0.15 * Math.sin(t * 5)); wobRect(tx - M.CS * 0.5, ty - M.CS * 0.36, M.CS, M.CS * 0.72, 700, 1); fillStroke('#5bb04a', 4); drawHosto(tx - M.CS * 0.1, ty + M.CS * 0.1, M.CS * 0.9, false); tagAt('TILL', tx, ty - M.CS * 0.8, 12);
    for (const it of d.items) if (!it.held) list.push([it.y, () => { if (d.want.includes(it.k)) glow(M.X(it.x), M.Y(it.y), M.CS * 0.7, 'rgba(255,224,90,.9)', 0.35); prop(it.k, M.X(it.x), M.Y(it.y) + M.CS * 0.3, M.CS * 0.8); }]);
    ps.forEach((p) => { const s = d.pl[p.id]; list.push([s.y, () => { const [x, y] = body(p, s, M, { ring: s.done ? '#7dff8a' : '#fff4d6' }); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x + Math.cos(s.a) * M.CS * 0.5 - 8, y + Math.sin(s.a) * M.CS * 0.5 - 6, 16, 12); s.cart.forEach((k, i) => prop(k, x - 14 + i * 14, y - M.CS * 0.62, M.CS * 0.5)); if (s.done) tagAt(['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][s.done - 1], x, y - M.CS, 11, '#7dff8a'); }]); });
    list.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
  });
  events(d, {
    spill(e) { pow(M.X(e.x), M.Y(e.y), 70, '#ff8a3a', 'CRASH'); spark('line', M.X(e.x), M.Y(e.y), 10, { speed: 260, life: 0.5, color: '#c2ccd4' }); shake(0.35); },
    till(e) { const x = M.X(d.till[0]), y = M.Y(d.till[1]); spark('coin', x, y, 14, { speed: 300, life: 0.9 }); pop('+' + e.v, x, y - 40, { size: 26, color: '#7dff8a' }); if (e.place === 1 && !d.lobby) slam(d.gold ? 'THE GOLD CAN!' : 'FIRST TO THE TILL', { size: 54, color: '#ffe08a', y: 180, life: 1.3 }); },
    grab() { },
  });
  panel(704, 136, 216, 142, PAPER, 5); txt(d.lobby ? 'WARM UP' : d.gold ? 'LAST CALL' : `CALL ${d.k + 1} OF ${d.calls}`, 812, 154, 16, '#8e4a24', 'center');
  quiet(() => d.want.forEach((k, i) => { const x = 812 + (i - (d.want.length - 1) / 2) * 66; wobRect(x - 28, 170, 56, 64, 710 + i, 1); fillStroke('#fff4d6', 3); prop(k, x, 228, 52); }));
  d.want.forEach((k, i) => txtFit(SHOP.NAMES[k], 812 + (i - (d.want.length - 1) / 2) * 66, 256, 62, 12, INK, 'center'));
  roster(ps, 'SHOPPERS', 290, (p) => d.pts[p.id] || 0, (p) => d.pl[p.id].done);
  drawFx(); feedLine(d); drawSlam();
}

// ---------------------------------------------------------------- ROOM SERVICE
function drawRoom(d, ps) {
  if (!d.pl) return; let M;
  quiet(() => {
    M = plan('#f3e6c8');
    for (const w of d.wet) { ctx.fillStyle = 'rgba(90,170,220,.45)'; ctx.beginPath(); ctx.ellipse(M.X(w[0]), M.Y(w[1]), M.CS * 0.9, M.CS * 0.5, 0, 0, 7); ctx.fill(); tagAt('WET', M.X(w[0]), M.Y(w[1]), 10, '#ffe08a'); }
    const kx = M.X(d.kitchen[0]), ky = M.Y(d.kitchen[1]); wobRect(kx - M.CS * 0.45, ky - M.CS * 0.8, M.CS * 0.9, M.CS * 1.6, 720, 1); fillStroke('#c2ccd4', 4); tagAt('KITCHEN', kx + 6, ky - M.CS * 1.1, 11);
    d.rooms.forEach((r, i) => { const wanted = ps.some((p) => d.pl[p.id].full && !d.pl[p.id].pent && d.pl[p.id].to === i); if (wanted) glow(M.X(r[0]), M.Y(r[1]), M.CS, 'rgba(255,224,90,.9)', 0.4); ctx.font = '13px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = wanted ? '#8e4a24' : 'rgba(42,22,12,.4)'; ctx.fillText(String(i < 4 ? 101 + i : i < 8 ? 201 + i - 4 : 105), M.X(r[0]), M.Y(r[1]) + 5); });
    if (d.pent) { const px = M.X(HOTEL.PENT[0]), py = M.Y(HOTEL.PENT[1]); glow(px, py, M.CS * 1.4, 'rgba(255,210,58,.95)', 0.5 + 0.2 * Math.sin(t * 6)); tagAt('PENTHOUSE x2', px - 20, py, 11, '#ffd23a'); }
    ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y).forEach((p) => { const s = d.pl[p.id], [x, y] = body(p, s, M, { ring: s.slosh > 0.6 ? '#ff9a8a' : '#fff4d6' });
      if (s.full) { const tx = x + Math.cos(s.a) * M.CS * 0.45, ty = y + Math.sin(s.a) * M.CS * 0.45; ctx.beginPath(); ctx.ellipse(tx, ty, 13, 8, 0, 0, 7); fillStroke('#c2ccd4', 2.5); for (let i = 0; i < s.glasses; i++) { ctx.fillStyle = '#f0a03a'; ctx.fillRect(tx - 10 + i * 4.4 + Math.sin(t * 20 + i) * s.slosh * 3, ty - 9, 3.4, 7); } }
      else tagAt('EMPTY', x, y - M.CS * 0.9, 10, '#cdb8ee'); });
  });
  events(d, {
    smash(e) { pow(M.X(e.x), M.Y(e.y), 40, '#bfe6f2', ''); spark('drop', M.X(e.x), M.Y(e.y), 8, { speed: 180, life: 0.5, color: '#f0a03a' }); },
    serve(e) { spark('coin', M.X(e.x), M.Y(e.y), 10, { speed: 260, life: 0.8 }); pop('+' + e.v, M.X(e.x), M.Y(e.y) - 30, { size: 24, color: '#7dff8a' }); },
    bump(e) { pow(M.X(e.x), M.Y(e.y), 44, '#fff4d6', 'OOF'); },
    pent() { slam('THE PENTHOUSE', { size: 60, color: '#ffd23a', y: 180, life: 1.6, sub: 'Double for every glass' }); },
  });
  panel(704, 136, 216, 74, PAPER, 5); txt(d.lobby ? 'WARM UP' : 'ROOM SERVICE', 812, 154, 16, '#8e4a24', 'center'); txtFit('A glass that arrives is a point', 812, 184, 200, 12, INK, 'center');
  roster(ps, 'GLASSES SERVED', 222, (p) => d.pts[p.id] || 0, (p) => d.pl[p.id].full && d.pl[p.id].glasses >= 5);
  drawFx(); feedLine(d); drawSlam();
}

// ---------------------------------------------------------------- STAGE CREW
function drawCrew(d, ps) {
  if (drawVote(d) || !d.pl) return; let M;
  quiet(() => {
    M = plan('#e8dcc0');
    const tx = M.X(d.truck[0]), ty = M.Y(d.truck[1]); wobRect(tx - M.CS * 0.5, ty - M.CS * 0.9, M.CS, M.CS * 1.8, 730, 1); fillStroke('#4a8fd1', 4); tagAt('TRUCK', tx + 8, ty - M.CS * 1.2, 11);
    const sx = M.X(d.set[0]), sy = M.Y(d.set[1]); glow(sx, sy, M.CS * 1.5, 'rgba(255,224,90,.9)', 0.35 + 0.15 * Math.sin(t * 5)); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#d9463b'; ctx.lineWidth = 4; ctx.strokeRect(sx - M.CS * 0.7, sy - M.CS * 0.7, M.CS * 1.4, M.CS * 1.4); ctx.setLineDash([]); tagAt('THE SET', sx, sy - M.CS, 12, '#ffe08a');
    for (const q of d.loose) { ctx.save(); ctx.translate(M.X(q.x), M.Y(q.y)); ctx.rotate(0.5); ctx.fillStyle = '#c98a4a'; ctx.fillRect(-M.CS * 0.5, -4, M.CS, 8); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-M.CS * 0.5, -4, M.CS, 8); ctx.restore(); }
    if (d.piano) { const px = M.X(d.piano.x), py = M.Y(d.piano.y); wobRect(px - M.CS * 0.6, py - M.CS * 0.4, M.CS * 1.2, M.CS * 0.8, 740, 1); fillStroke('#3a3050', 4); ctx.fillStyle = '#fff4d6'; ctx.fillRect(px - M.CS * 0.5, py + M.CS * 0.1, M.CS, M.CS * 0.18); tagAt(d.piano.by.length >= 2 ? 'MOVING' : `${d.piano.by.length} OF 2`, px, py - M.CS * 0.7, 11, d.piano.by.length >= 2 ? '#7dff8a' : '#ffe08a'); }
    ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y).forEach((p) => { const s = d.pl[p.id], g = glide(p.id, s);
      if (s.has && s.tail) { ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(M.X(g.x + Math.cos(s.a) * 0.5), M.Y(g.y + Math.sin(s.a) * 0.5)); ctx.lineTo(M.X(s.tail[0]), M.Y(s.tail[1])); ctx.stroke(); ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 6; ctx.stroke(); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(M.X(s.tail[0]), M.Y(s.tail[1]), 6, 0, 7); fillStroke('#d9463b', 2.5); }
      if (s.flat > 0) { ctx.save(); ctx.translate(M.X(g.x), M.Y(g.y)); ctx.scale(1.3, 0.4); drawBlob(0, 14, M.CS * 0.8, p.char, { mood: 'dizzy' }); ctx.restore(); }
      else { const [x, y] = body(p, s, M, { ring: s.done ? '#7dff8a' : '#fff4d6' }); if (s.done) tagAt(['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][s.done - 1], x, y - M.CS, 11, '#7dff8a'); } });
  });
  events(d, {
    drop(e) { if (e.why === 'wall') { pow(M.X(e.x), M.Y(e.y), 50, '#fff4d6', 'CLUNK'); shake(0.15); } },
    flat(e) { pow(M.X(e.x), M.Y(e.y), 70, '#ff8a3a', 'WHACK'); shake(0.35); },
    deliver(e) { const x = M.X(d.set[0]), y = M.Y(d.set[1]); spark('confetti', x, y, 16, { speed: 320, life: 0.9 }); pop('+' + e.v, x, y - 40, { size: 26, color: '#7dff8a' }); if (e.place === 1 && !d.lobby) slam('FIRST ON SET', { size: 56, color: '#ffe08a', y: 180, life: 1.2 }); },
    piano(e) { slam('THE PIANO IS IN', { size: 56, color: '#ffe08a', y: 180, life: 1.8, sub: `+${e.v} each` }); spark('confetti', M.X(d.set[0]), M.Y(d.set[1]), 40, { speed: 440, life: 1.3 }); },
  });
  panel(704, 136, 216, 96, PAPER, 5); txt(d.lobby ? 'WARM UP' : `DELIVERY ${d.k + 1} OF ${d.jobs}`, 812, 154, 16, '#8e4a24', 'center'); txtFit(d.name, 812, 188, 190, 26, '#d9463b', 'center'); txtFit(d.piano ? 'Needs two of you' : 'The back end swings', 812, 214, 196, 12, INK, 'center');
  roster(ps, 'CREW', 244, (p) => d.pts[p.id] || 0, (p) => d.pl[p.id].done);
  drawFx(); feedLine(d); drawSlam();
}
export const FPDRAW2 = { shop: drawShop, room: drawRoom, crew: drawCrew };
