// How production batch 5, first part, looks on the TV. Rules in batch9a.js.
//   THE HIT: a premiere, a red carpet, forty of the same blob and a scope. STUDIO TOUR SHOOTOUT: the tram and the haunted set.
import { HIT, TOUR } from './batch9a.js?v=12251415';
import { tourTarget, TOUR_R } from './tour_art.js?v=12251415';
import { puppet, still, part, ctx, t, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById } from './draw.js?v=12251415';
import { strip, full, events, actor, react, spark, pop, pow, drawFx, slam, drawSlam, sky, glow, spot, vignette, marquee, tagAt, shake, clamp, lerp } from './show.js?v=12251415';
const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const clock = (d, x = 68, y = 126) => { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(x - 48, y - 18, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(clamp(s, 0, 999)), x, y, 20, s <= 10 ? '#ff9a8a' : '#ffe08a', 'center'); };

// ---------------------------------------------------------------- THE HIT
function extra(b, now) { // everybody on the carpet is this blob
  const x = b.x, y = b.y, s = 30, bob = b.wait > 0 ? 0 : Math.abs(Math.sin(t * 9 + b.id)) * 3;
  const shade = (s) => { ctx.fillStyle = 'rgba(20,8,10,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.14, 0, 0, 7); ctx.fill(); };
  ctx.save(); ctx.translate(x, y + 2); if (!puppet('extrashade', s, -0.5, -0.2, 1, 0.4, shade, { frames: 1 })) shade(s); ctx.restore();
  const body = (s) => { ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.42, s * 0.5, 0, 0, 7); fillStroke('#9a9aa6', 3.5);
    ctx.beginPath(); ctx.arc(b.f * s * 0.14, -s * 0.62, s * 0.14, 0, 7); fillStroke('#fffaf0', 2.5); ctx.beginPath(); ctx.arc(b.f * s * 0.18, -s * 0.62, s * 0.06, 0, 7); fillStroke(INK, 0); };
  ctx.save(); ctx.translate(x, y - bob); if (!puppet('extra' + part(b.f), s, -0.6, -1.15, 1.2, 1.3, body)) body(s); ctx.restore();
  if (b.wave > 0) { ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - b.f * s * 0.36, y - s * 0.6 - bob); ctx.lineTo(x - b.f * s * 0.62, y - s * (1.02 + Math.sin(t * 16 + b.id) * 0.1) - bob); ctx.stroke(); ctx.lineCap = 'butt'; }
}
function drawHit(d, ps) {
  if (!d.pl || !d.bodies) return;
  const { X0, X1, Y0, Y1 } = HIT, m = memOf(d, () => ({ falls: [], flashAt: -9, bang: -9, bx: 0, by: 0 })), it = ps.find((p) => p.id === d.it);
  events(d, {
    shot(e) { m.bang = t; m.bx = e.x; m.by = e.y; shake(0.5); pow(e.x, e.y - 20, 80, '#ffe08a', 'BANG'); if (e.what === 'extra') { pop('JUST AN EXTRA', e.x, e.y - 70, { size: 20, color: '#cdb8ee', life: 1.6 }); spark('dust', e.x, e.y, 8, { speed: 100, size: 7, life: 0.7 }); } else if (e.what === 'miss') pop('MISSED', e.x, e.y - 60, { size: 20, color: '#fff4d6', life: 1 }); else { const p = ps.find((q) => q.id === e.pid); slam('GOT ONE!', { size: 90, color: '#ff5a3a', y: 180, life: 1.6, sub: p ? 'It was ' + p.name : '' }); spark('confetti', e.x, e.y - 30, 30, { speed: 400, life: 1.2 }); } },
    mark(e) { const mk = d.marks[e.i]; spark('star', mk.x, mk.y, 6, { speed: 160, life: 0.5 }); },
    flash() { m.flashAt = t; },
    end() { slam(d.shots <= 0 ? 'OUT OF SHOTS' : "THAT'S A WRAP", { size: 70, color: '#ffe08a', y: 170, life: 2.4 }); },
  });
  full(() => { // a premiere at night: the theatre front, searchlights, the carpet, ropes, the press
    still('premiere', '', 0, 0, 1280, 720, () => { sky(0, 720, ['#0f0a24', '#2a1450', '#3a1a4a']);
      for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * hash(i)})`; ctx.fillRect(hash(i, 2) * 1280, hash(i, 3) * 200, 2, 2); } }, 1);
    for (const [sx, ph] of [[180, 0], [1100, 2]]) spot(sx, 240, sx + Math.sin(t * 0.6 + ph) * 260, -40, 30, 120, 'rgba(255,244,200,', 0.14);
    still('theatre', '', 0, 90, 1280, 630, () => {
      ctx.fillStyle = '#3a2166'; ctx.fillRect(330, 110, 620, 130); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(330, 110, 620, 130);
    wobRect(410, 126, 460, 66, 3, 2); fillStroke('#fffaf0', 5); ctx.font = '34px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#d9463b'; ctx.fillText('WORLD PREMIERE TONIGHT', 640, 170);
    ctx.fillStyle = '#241a3a'; ctx.fillRect(0, 236, 1280, 500);
    ctx.fillStyle = '#b02a2a'; ctx.fillRect(X0 + 165 - 10, Y0 - 10, X1 - X0 + 20, Y1 - Y0 + 20); for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fillRect(X0 + 165 + i * 60, Y0 - 10, 30, Y1 - Y0 + 20); } ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 5; ctx.strokeRect(X0 + 165 - 10, Y0 - 10, X1 - X0 + 20, Y1 - Y0 + 20);
      for (const side of [0, 1]) for (let i = 0; i < 6; i++) { const x = side ? 1190 + (i % 2) * 40 : 60 + (i % 2) * 40, y = 290 + i * 54; ctx.beginPath(); ctx.ellipse(x, y, 22, 26, 0, 0, 7); ctx.fillStyle = '#17121f'; ctx.fill(); ctx.fillRect(x + (side ? -30 : 14), y - 12, 16, 12); }
    });
    for (const on of [true, false]) { ctx.beginPath(); for (let i = 0; i < 16; i++) if (((i + Math.floor(t * 4)) % 2 === 1) === on) { ctx.moveTo(426 + i * 29.4, 200); ctx.arc(420 + i * 29.4, 200, 6, 0, 7); } ctx.fillStyle = on ? '#ffe08a' : '#8a6a2a'; ctx.fill(); }
    // the press along both sides, flashes going off
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) { const x = side ? 1190 + (i % 2) * 40 : 60 + (i % 2) * 40, y = 290 + i * 54; if (hash(i, side, Math.floor(t * 3)) > 0.86) glow(x + (side ? -22 : 22), y - 8, 60, 'rgba(255,255,255,.95)', 0.9); }
  });
  quiet(() => {
    for (const x of [X0 - 14, X1 + 14]) still('rope' + x, '', x - 14, Y0 - 40, 28, Y1 - Y0 + 90, () => { for (let y = Y0; y <= Y1; y += 62) { ctx.fillStyle = '#ffd23a'; ctx.fillRect(x - 3, y - 26, 6, 26); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 26, 6, 26); ctx.beginPath(); ctx.arc(x, y - 28, 5, 0, 7); fillStroke('#ffd23a', 2); if (y + 62 <= Y1) { ctx.strokeStyle = '#7a1f2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.quadraticCurveTo(x, y + 14, x, y + 38); ctx.stroke(); } } }, 1);
    d.marks.forEach((mk, i) => { glow(mk.x, mk.y, 50, 'rgba(255,220,90,.9)', 0.35 + 0.15 * Math.sin(t * 4 + i)); ctx.beginPath(); for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.283 - 1.57, r = q % 2 ? 9 : 20; ctx.lineTo(mk.x + Math.cos(a) * r, mk.y + Math.sin(a) * r * 0.6); } ctx.closePath(); fillStroke('#ffd23a', 3.5); });
    const live = d.bodies.filter((b) => !b.gone).sort((a, b) => a.y - b.y);
    for (const b of d.bodies) if (b.gone && !b.left && d.now - b.fall < 60000) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(1.5); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, -8, 12, 15, 0, 0, 7); fillStroke('#7a7a86', 3); ctx.restore(); ctx.globalAlpha = 1; }
    for (const b of live) extra(b, d.now);
    // whoever has been found out, or walked away at the end, shown as themselves
    for (const r of d.reveal) { const p = ps.find((q) => q.id === r.pid); if (!p) continue; actor('ht' + p.id, r.x, r.y - (r.alive ? 0 : 0), 44, p.char, { still: true, lean: 0, mood: r.alive ? 'cheer' : 'ko', rot: r.alive ? 0 : 1.4 }); tagAt(p.name, r.x, r.y - 54, 12, r.alive ? '#7dff8a' : '#ff9a8a'); }
    // the scope, for the whole room to watch
    const sc = d.scope, R = 38, blind = d.now < d.blind; ctx.strokeStyle = blind ? '#fff' : '#ff3a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sc.x, sc.y - 14, R, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sc.x - R - 10, sc.y - 14); ctx.lineTo(sc.x - 10, sc.y - 14); ctx.moveTo(sc.x + 10, sc.y - 14); ctx.lineTo(sc.x + R + 10, sc.y - 14); ctx.moveTo(sc.x, sc.y - 14 - R - 10); ctx.lineTo(sc.x, sc.y - 24); ctx.moveTo(sc.x, sc.y - 4); ctx.lineTo(sc.x, sc.y - 14 + R + 10); ctx.stroke();
    if (blind) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(sc.x, sc.y - 14, R, 0, 7); ctx.fill(); tagAt('BLINDED', sc.x, sc.y - 70, 13); }
    if (t - m.bang < 0.12) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(880, 100); ctx.lineTo(m.bx, m.by - 14); ctx.stroke(); }
    // the hitman, up on the roof
    if (it) { actor('ht' + it.id, 880, 108, 54, it.char, { still: true, lean: 0, mood: t - m.bang < 0.8 ? 'smug' : 'effort', look: [-0.6, 1] }); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(866, 92); ctx.lineTo(826, 116); ctx.stroke(); tagAt(it.name, 880, 44, 12, '#ff9a8a'); }
    for (let i = 0; i < d.shots0; i++) { wobRect(770 + i * 18 - d.shots0 * 9, 60, 11, 28, 80 + i, 1); fillStroke(i < d.shots ? '#ffd23a' : '#4a4660', 3); }
  });
  if (t - m.flashAt < 0.3) full(() => { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - m.flashAt) / 0.3)})`; ctx.fillRect(0, 0, 1280, 720); });
  drawFx(); marquee('THE HIT', '#ff9a8a');
  if (!d.lobby) clock(d, 60, 76); else tagAt('WARM UP', 66, 76, 15);
  txt(`MARKS TOUCHED ${d.touched}`, 150, 126, 15, '#ffe08a', 'center', 4);
  txt('HIDERS: YOUR PHONE SHOWS WHICH ONE IS YOU', 475, 596, 13, '#fff4d6', 'center', 3);
  strip(ps, (p) => d.pts[p.id] || 0, 612, d.it);
  drawSlam();
}

// ---------------------------------------------------------------- STUDIO TOUR SHOOTOUT
const VW = { x: 60, y: 120, w: 830, h: 330 };
function drawTour(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ pops: [], thud: -9 })), n = ps.length, sc = d.now * 0.06, seatX = (i) => 475 + (i - (n - 1) / 2) * Math.min(88, 640 / n), X = (fx) => VW.x + fx * VW.w, Y = (fy) => VW.y + fy * VW.h;
  events(d, {
    hit(e) { const good = e.v > 0; pow(X(e.x), Y(e.y), good ? 50 + e.v * 8 : 60, good ? '#ffe08a' : '#ff5a3a', good ? '' : 'OOPS'); pop((good ? '+' : '') + e.v, X(e.x), Y(e.y) - 30, { size: 20 + Math.abs(e.v) * 2, color: good ? '#7dff8a' : '#ff9a8a', life: 0.9 }); react('tr' + e.pid, good ? 'happy' : 'shock', 0.8); if (!good) shake(0.2); },
    vote(e) { spark('star', X(e.k ? 0.75 : 0.25), Y(0.45), 4, { speed: 160, life: 0.4 }); },
    route(e) { slam(d.fork ? d.fork.names[e.r] : '', { size: 70, color: '#ffe08a', y: 250, life: 1.2 }); shake(0.3); },
    thud() { m.thud = t; },
    trainDown(e) { const p = ps.find((q) => q.id === e.pid); slam('GHOST TRAIN DOWN', { size: 76, color: '#7dff8a', y: 230, life: 2, sub: p ? 'Last shot: ' + p.name : '' }); spark('confetti', 475, 280, 60, { speed: 520, life: 1.5 }); shake(0.8); },
    end() { },
  });
  // a thing on the ground at x, 470, kept as one picture while it slides by. The box is from its foot
  const layer = (id, x, l, u, w, h, draw) => { ctx.save(); ctx.translate(x, 470); if (!puppet(id, 100, l / 100, u / 100, w / 100, h / 100, (k) => { ctx.scale(k / 100, k / 100); ctx.translate(0, -470); draw(0); }, { frames: 1 })) { ctx.translate(0, -470); draw(0); } ctx.restore(); };
  full(() => { // inside the haunted set: purple dark, a moon on a wire, cobweb corners
    sky(0, 720, ['#120a24', '#2a1a4a', '#1c1238']);
    // a house on the hill with somebody home, dead trees, gravestones, lanterns: each layer slides at its own speed
    { const hx = (((300 - sc * 0.15) % 1900) + 1900) % 1900 - 300; ctx.fillStyle = '#1a1036'; ctx.fillRect(hx, 250, 260, 220); ctx.beginPath(); ctx.moveTo(hx - 20, 250); ctx.lineTo(hx + 130, 150); ctx.lineTo(hx + 280, 250); ctx.closePath(); ctx.fill(); ctx.fillRect(hx + 180, 130, 50, 130); ctx.beginPath(); ctx.moveTo(hx + 170, 130); ctx.lineTo(hx + 205, 80); ctx.lineTo(hx + 240, 130); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 6; i++) { const on = hash(i, Math.floor(t * 0.8)) > 0.35; ctx.fillStyle = on ? 'rgba(255,214,90,.85)' : 'rgba(255,214,90,.12)'; ctx.fillRect(hx + 30 + (i % 3) * 78, 290 + Math.floor(i / 3) * 80, 34, 46); } }
    for (let i = 0; i < 7; i++) { const x = (((i * 290 - sc * 0.3) % 2000) + 2000) % 2000 - 300; layer('tree', x, -70, -220, 150, 230, (x) => { ctx.strokeStyle = '#1a1036'; ctx.lineCap = 'round'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x + 10, 330); ctx.stroke(); ctx.lineWidth = 7; for (const [dx, dy] of [[-50, -70], [46, -90], [-24, -120], [60, -40]]) { ctx.beginPath(); ctx.moveTo(x + 8, 380 + dy * 0.3); ctx.lineTo(x + 8 + dx, 380 + dy); ctx.stroke(); } ctx.lineCap = 'butt'; }); }
    for (let i = 0; i < 12; i++) { const x = (((i * 140 - sc * 0.55) % 1700) + 1700) % 1700 - 200, h = 50 + hash(i) * 70; layer('grave' + i, x, -34, -160, 68, 164, (x) => { ctx.beginPath(); ctx.moveTo(x - 30, 470); ctx.lineTo(x - 30, 470 - h); ctx.arc(x, 470 - h, 30, Math.PI, 0); ctx.lineTo(x + 30, 470); ctx.closePath(); ctx.fillStyle = '#3a2c66'; ctx.fill(); ctx.strokeStyle = '#5a4a8a'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#5a4a8a'; ctx.font = '16px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillText('RIP', x, 470 - h + 6); }); }
    for (let i = 0; i < 5; i++) { const x = (((i * 330 - sc * 1.1) % 1700) + 1700) % 1700 - 200; ctx.fillStyle = '#17102a'; ctx.fillRect(x - 4, 380, 8, 100); glow(x, 372, 90, 'rgba(255,190,90,.9)', 0.35 + 0.1 * Math.sin(t * 7 + i)); ctx.beginPath(); ctx.arc(x, 372, 11, 0, 7); ctx.fillStyle = '#ffd98a'; ctx.fill(); ctx.strokeStyle = '#17102a'; ctx.lineWidth = 3; ctx.stroke(); }
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(200,190,255,.07)'; ctx.beginPath(); ctx.ellipse((((i * 210 + t * 22) % 1700) + 1700) % 1700 - 200, 450 + (i % 3) * 14, 190, 26, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1050, 0); ctx.lineTo(1050, 150); ctx.stroke(); ctx.beginPath(); ctx.arc(1050, 190, 40, 0, 7); ctx.fillStyle = '#fff4d6'; ctx.fill(); glow(1050, 190, 160, 'rgba(255,244,200,.9)', 0.25);
    ctx.fillStyle = '#1a1230'; ctx.fillRect(0, 470, 1280, 250);
    // the rails, sliding by
    ctx.strokeStyle = '#6a5a8a'; ctx.lineWidth = 6; for (const y of [560, 584]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); } for (let i = 0; i < 30; i++) { const x = (((i * 50 - sc * 3) % 1400) + 1400) % 1400 - 60; ctx.fillStyle = '#3a2a5a'; ctx.fillRect(x, 552, 12, 40); }
    vignette(0.5);
  });
  quiet(() => {
    // what is popping up, as the whole tram sees it
    for (const tg of d.T) { if (d.now < tg[1] - 100 || d.now > tg[1] + tg[2] + 200) continue; const all = d.gone[tg[0]], k = tg[5]; if (all && k === 2) continue; if (all && k < 5 && Object.keys(all).length >= n) continue;
      const up = Math.min(clamp((d.now - tg[1]) / 220), clamp((tg[1] + tg[2] - d.now) / 220)), x = X(tg[3]), y = Y(tg[4]) + (1 - up) * 60, r = TOUR_R[k] * (k === 7 ? 1.5 : 1.05);
      ctx.globalAlpha = up * (tg[6] >= 0 ? 0.55 : 1); tourTarget(ctx, k, x + (k === 7 && t - m.thud < 0.1 ? (Math.random() - 0.5) * 10 : 0), y + Math.sin(t * 3 + tg[0]) * 5, r, t * 1000, tg[0]); ctx.globalAlpha = 1;
      if (tg[6] >= 0 && ps[tg[6]]) tagAt('ONLY ' + ps[tg[6]].name, x, y - r - 10, 11);
      if (k === 5 || k === 6) { const f = d.fork; if (f) { tagAt(f.names[k - 5], x, y - r - 14, 15, k === 5 ? '#cfe8ff' : '#ffd0e6'); txt(String(f.vote[k - 5]), x, y + r + 34, 34, '#ffe08a', 'center', 6); } } }
    if (d.train) { const k = clamp(d.train.hp / d.train.max); wobRect(275, 132, 400, 22, 90, 1.5); fillStroke('#17121f', 4); ctx.fillStyle = '#7dff8a'; ctx.fillRect(279, 136, 392 * k, 14); }
    // shots: a line from the seat that fired
    for (const s of d.shots) { const age = (d.now - s.at) / 120; if (age > 1 || age < 0) continue; const p = ps[s.seat]; ctx.strokeStyle = p ? col(p) : '#ffe08a'; ctx.lineWidth = 4; ctx.globalAlpha = 1 - age; ctx.beginPath(); ctx.moveTo(seatX(s.seat), 500); ctx.lineTo(X(s.x), Y(s.y)); ctx.stroke(); ctx.globalAlpha = 1; }
    // the tram, with everyone in it
    const bob = Math.sin(t * 9) * 2, tw = Math.min(720, n * 88 + 80), tx = 475 - tw / 2;
    wobRect(tx, 500 + bob, tw, 58, 30, 2); fillStroke('#d9463b', 6); ctx.fillStyle = '#ffd23a'; ctx.fillRect(tx + 6, 538 + bob, tw - 12, 8); for (let i = 0; i < Math.ceil(tw / 150); i++) { const wx = tx + 50 + i * ((tw - 100) / Math.max(1, Math.ceil(tw / 150) - 1)); ctx.save(); ctx.translate(wx, 566 + bob); ctx.rotate(sc * 0.2); ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); fillStroke('#17121f', 4); ctx.strokeStyle = '#6a5a8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke(); ctx.restore(); }
    ctx.font = '18px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d6'; ctx.fillText('STUDIO TOUR', 475, 534 + bob);
    ps.forEach((p, i) => actor('tr' + p.id, seatX(i), 506 + bob, Math.min(54, 560 / n), p.char, { still: true, lean: 0, look: [0, -1] }));
    drawHosto(tx - 30, 560 + bob, 54, false);
  });
  drawFx(); marquee('STUDIO TOUR SHOOTOUT', '#cdb8ee');
  if (!d.lobby) { clock(d, 60, 76); txt(d.phase === 'fork' ? 'SHOOT A SIGN' : d.phase === 'train' ? 'THE GHOST TRAIN' : `SECTION ${d.k + 1} OF 3`, 800, 66, 15, '#fff4d6', 'center', 4); } else tagAt('WARM UP', 66, 76, 15);
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}
export const DRAW9A = { hit: drawHit, tour: drawTour };
