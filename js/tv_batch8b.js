// How production batch 4, second half, looks on the TV. Rules in batch8b.js.
//   CATCH OF THE DAY: the studio water tank from the side. LIVE ON AIR: Hosto's show going out, and going wrong.
import { TANK, FISH, AIR } from './batch8b.js?v=12221636';
import { ctx, t, S, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, drawZimblort, quiet, charById } from './draw.js?v=12221636';
import { full, events, actor, react, spark, pop, pow, drawFx, slam, drawSlam, sky, glow, spot, vignette, marquee, tagAt, shake, clamp, lerp } from './show.js?v=12221636';

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const strip = (ps, val, y = 612, hi = null) => { const n = ps.length, bw = Math.min(112, 900 / n), sx = 475 - (n * bw) / 2; ps.forEach((p, i) => { const x = sx + i * bw; quiet(() => { wobRect(x + 2, y, bw - 4, 40, 40 + i, 1.5); fillStroke(p.id === hi ? '#ffe08a' : PAPER, 3.5); drawBlob(x + 19, y + 37, 28, p.char, {}); }); txtFit(p.name, x + 36, y + 13, bw - 42, 11, INK); txt(String(val(p)), x + bw - 10, y + 27, 17, INK, 'right'); }); };
const clock = (d, x = 68, y = 126) => { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(x - 48, y - 18, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(clamp(s, 0, 999)), x, y, 20, s <= 10 ? '#ff9a8a' : '#ffe08a', 'center'); };

// ---------------------------------------------------------------- CATCH OF THE DAY
const TK = { X0: 40, Y0: 250 }, FCOL = ['#9ad6ff', '#7dff8a', '#ffb05a', '#b08a6a', '#c9c9d6'];
function fishTV(f, x, y) {
  const K = FISH[f.k], r = K.r, wig = Math.sin(t * 8 + f.id) * 0.25;
  ctx.save(); ctx.translate(x, y); ctx.scale(f.dir < 0 ? -1 : 1, 1); if (f.by != null) ctx.rotate(Math.sin(t * 22) * 0.4);
  if (f.k === 4) { // the prop shark: plywood grey, a seam, a wind-up key
    ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.quadraticCurveTo(0, -r * 0.8, r * 1.5, 0); ctx.quadraticCurveTo(0, r * 0.7, -r * 1.3, 0); fillStroke('#aab4c0', 5);
    ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.36); ctx.lineTo(r * 0.1, -r * 1.05); ctx.lineTo(r * 0.5, -r * 0.3); ctx.closePath(); fillStroke('#aab4c0', 5);
    ctx.save(); ctx.translate(-r * 1.3, 0); ctx.rotate(wig); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.7, -r * 0.6); ctx.lineTo(-r * 0.7, r * 0.6); ctx.closePath(); fillStroke('#aab4c0', 5); ctx.restore();
    ctx.strokeStyle = 'rgba(42,22,12,.4)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.45); ctx.lineTo(-r * 0.3, r * 0.4); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.12); ctx.lineTo(r * 1.4, r * 0.05); ctx.lineTo(r * 0.7, r * 0.34); ctx.closePath(); fillStroke('#fffaf0', 3); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * (0.78 + i * 0.14), r * 0.12); ctx.lineTo(r * (0.85 + i * 0.14), r * 0.24); ctx.lineTo(r * (0.92 + i * 0.14), r * 0.11); ctx.fillStyle = INK; ctx.fill(); }
    ctx.beginPath(); ctx.arc(r * 0.8, -r * 0.14, 4, 0, 7); fillStroke(INK, 0);
    ctx.save(); ctx.translate(-r * 0.5, -r * 0.5); ctx.rotate(t * 5); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -22, 9, 6, 0, 0, 7); fillStroke('#f0c22a', 3); ctx.restore();
  } else if (f.k === 3) { ctx.beginPath(); ctx.moveTo(-r, -r * 0.9); ctx.lineTo(-r * 0.2, -r * 0.9); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(r, 0.1 * r); ctx.lineTo(r, r * 0.6); ctx.lineTo(-r, r * 0.6); ctx.closePath(); fillStroke('#8a5a3a', 4); }
  else { ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.6, 0, 0, 7); fillStroke(f.loose > 0 ? '#ffe08a' : FCOL[f.k], 4); ctx.save(); ctx.translate(-r * 0.85, 0); ctx.rotate(wig); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.7, -r * 0.6); ctx.lineTo(-r * 0.7, r * 0.6); ctx.closePath(); fillStroke(f.loose > 0 ? '#ffe08a' : FCOL[f.k], 4); ctx.restore(); ctx.beginPath(); ctx.arc(r * 0.5, -r * 0.12, r * 0.2, 0, 7); fillStroke('#fffaf0', 2); ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.12, r * 0.09, 0, 7); fillStroke(INK, 0); if (f.k === 2) { ctx.strokeStyle = 'rgba(42,22,12,.35)'; ctx.lineWidth = 2.5; for (const sx of [-0.2, 0.15]) { ctx.beginPath(); ctx.moveTo(r * sx, -r * 0.5); ctx.lineTo(r * sx, r * 0.5); ctx.stroke(); } } }
  ctx.restore();
}
function drawFish(d, ps) {
  if (!d.pl) return;
  const { W, D } = TANK, m = memOf(d, () => ({ fly: [], sharkAt: -99 })), X = (x) => TK.X0 + x, Y = (y) => TK.Y0 + y;
  events(d, {
    cast(e) { react('fs' + e.pid, 'effort', 0.5); },
    bite(e) { const s = d.pl[e.pid]; pop('BITE!', X(s.bx), TK.Y0 - 92, { size: 20, color: '#ffe08a', life: 0.7 }); react('fs' + e.pid, 'shock', 0.6); },
    catch(e) { const s = d.pl[e.pid]; m.fly.push({ x: X(s.bx), at: t, k: e.k }); spark('drop', X(s.bx), TK.Y0, 16, { speed: 300, life: 0.7, color: '#bfe6f2' }); pop(e.v ? '+' + e.v : 'A BOOT', X(s.bx), TK.Y0 - 100, { size: e.k === 4 ? 40 : 26, color: e.v ? '#7dff8a' : '#cdb8ee', life: 1.2 }); react('fs' + e.pid, e.v ? 'cheer' : 'sad', 1.6); if (e.k === 4) { slam('LANDED THE SHARK!', { size: 72, color: '#ffe08a', y: 180, life: 1.6 }); spark('confetti', X(s.bx), TK.Y0 - 60, 50, { speed: 500, life: 1.4 }); shake(0.6); } },
    snap(e) { pow(X(e.x), Y(e.y) - 30, 60, '#ff5a3a', 'SNAP'); react('fs' + e.pid, 'shock', 1.4); shake(0.2); },
    cut(e) { pow(X(e.x), Y(e.y), 70, '#ffe08a', 'CUT!'); react('fs' + e.to, 'angry', 1.6); react('fs' + e.from, 'smug', 1.6); shake(0.25); },
    eaten(e) { pow(X(e.x), Y(e.y), 90, '#d9463b', 'CHOMP'); react('fs' + e.pid, 'scared', 1.6); shake(0.4); },
    shark() { m.sharkAt = t; slam('SHARK!', { size: 110, color: '#ff5a3a', y: 200, life: 1.6, sub: 'Worth 5. Eats slow catches.' }); },
  });
  full(() => { // a soundstage with a painted sky and a great glass tank in the middle of it
    sky(0, 720, ['#2a2233', '#3a3050', '#2a2233']);
    for (let i = 0; i < 9; i++) { ctx.strokeStyle = '#17121f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(i * 170 - 40, 0); ctx.lineTo(i * 170 + 60, 110); ctx.stroke(); }
    ctx.fillStyle = '#17121f'; ctx.fillRect(0, 100, 1280, 12);
    for (let i = 0; i < 6; i++) { const x = 130 + i * 205; ctx.fillStyle = '#17121f'; ctx.fillRect(x - 16, 108, 32, 26); spot(x, 130, x + Math.sin(t * 0.5 + i) * 40, 250, 110, 40, 'rgba(255,244,200,', 0.16); }
    // painted backdrop: sky and a cardboard sun
    ctx.fillStyle = '#7ec8e8'; ctx.fillRect(190, 140, 900, 112); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(190, 140, 900, 112); ctx.beginPath(); ctx.arc(940, 200, 34, 0, 7); fillStroke('#ffd23a', 4);
    for (const [cx2, cy2] of [[330, 180], [560, 166], [760, 196]]) { ctx.fillStyle = '#fffaf0'; for (const [dx, r] of [[0, 20], [24, 15], [-24, 14]]) { ctx.beginPath(); ctx.ellipse(cx2 + dx + Math.sin(t * 0.3 + cx2) * 6, cy2, r * 1.4, r * 0.8, 0, 0, 7); ctx.fill(); } }
    // the tank
    const x0 = TK.X0 + 165, g = ctx.createLinearGradient(0, TK.Y0, 0, TK.Y0 + D + 20); g.addColorStop(0, '#3fb8c8'); g.addColorStop(1, '#0f4a6a'); ctx.fillStyle = g; ctx.fillRect(x0, TK.Y0, W, D + 18);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.moveTo(x0 + 60 + i * 150, TK.Y0); ctx.lineTo(x0 + 120 + i * 150, TK.Y0); ctx.lineTo(x0 + 30 + i * 150 + Math.sin(t * 0.7 + i) * 30, TK.Y0 + D + 18); ctx.lineTo(x0 - 50 + i * 150 + Math.sin(t * 0.7 + i) * 30, TK.Y0 + D + 18); ctx.closePath(); ctx.fill(); }
    if (d.shark) { ctx.fillStyle = `rgba(217,70,59,${0.08 + 0.05 * Math.sin(t * 5)})`; ctx.fillRect(x0, TK.Y0, W, D + 18); }
    // on the bottom: sand, a chest, card coral, a clapperboard somebody dropped
    ctx.fillStyle = '#d9c08a'; ctx.beginPath(); ctx.moveTo(x0, TK.Y0 + D + 18); for (let i = 0; i <= 12; i++) ctx.lineTo(x0 + (i * W) / 12, TK.Y0 + D - 4 + Math.sin(i * 1.7) * 6); ctx.lineTo(x0 + W, TK.Y0 + D + 18); ctx.closePath(); ctx.fill();
    for (const [cx2, c] of [[120, '#e86fa8'], [430, '#f07a2a'], [700, '#e86fa8']]) for (let k = -1; k <= 1; k++) { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + cx2 + k * 14, TK.Y0 + D); ctx.lineTo(x0 + cx2 + k * 22 + Math.sin(t + k) * 3, TK.Y0 + D - 34 - (k === 0 ? 16 : 0)); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.stroke(); ctx.lineCap = 'butt'; }
    wobRect(x0 + 560, TK.Y0 + D - 30, 54, 30, 4, 1); fillStroke('#8a5a3a', 4); ctx.fillStyle = '#ffd23a'; ctx.fillRect(x0 + 582, TK.Y0 + D - 20, 10, 10);
    for (let i = 0; i < 14; i++) { const k = (t * 0.12 + hash(i)) % 1; ctx.beginPath(); ctx.arc(x0 + hash(i, 2) * W + Math.sin(t * 2 + i) * 6, TK.Y0 + D - k * D, 2 + hash(i, 3) * 4, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke(); }
    // the glass and its frame
    ctx.strokeStyle = '#17121f'; ctx.lineWidth = 12; ctx.strokeRect(x0 - 6, TK.Y0 - 30, W + 12, D + 54); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x0 + 20, TK.Y0, 26, D); ctx.fillRect(x0 + 60, TK.Y0, 8, D);
    ctx.fillStyle = '#2a2233'; ctx.fillRect(0, TK.Y0 + D + 30, 1280, 200);
  });
  quiet(() => {
    for (const f of d.fish) { fishTV(f, X(f.x), Y(f.y)); if (f.loose > 0 && f.by == null) tagAt('LOOSE +1', X(f.x), Y(f.y) - FISH[f.k].r - 14, 11, '#ffe08a'); }
    // water line with a little chop, boats on top of it
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(X(x), TK.Y0 + Math.sin(t * 2 + x * 0.05) * 3); ctx.stroke();
    ps.forEach((p, i) => { const s = d.pl[p.id], bx = X(s.bx), by = TK.Y0 + Math.sin(t * 2 + s.bx * 0.05) * 3, bw = Math.min(50, 380 / ps.length), tipX = bx + bw * 0.7, tipY = by - 74 + (s.st === 'fight' ? 14 + Math.sin(t * 30) * 3 : 0);
      // the line and the hook
      if (s.hook) { const hx = X(s.hook.x), hy = Y(s.hook.y), f = s.fish != null ? d.fish.find((q) => q.id === s.fish) : null, red = f && f.pull; ctx.strokeStyle = red ? '#ff5a3a' : '#fffaf0'; ctx.lineWidth = red ? 4 : 2.5; ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(hx, hy); ctx.stroke(); if (!f) { ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy + 4, 4.5, -0.5, Math.PI); ctx.stroke(); } }
      ctx.beginPath(); ctx.moveTo(bx - bw, by - 14); ctx.lineTo(bx + bw, by - 14); ctx.lineTo(bx + bw * 0.74, by + 10); ctx.lineTo(bx - bw * 0.74, by + 10); ctx.closePath(); fillStroke(col(p), 5); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx - bw * 0.8, by - 10, bw * 1.6, 4);
      actor('fs' + p.id, bx - 6, by - 10, Math.min(50, bw * 1.1), p.char, { still: true, lean: 0, mood: s.st === 'fight' ? 'effort' : '', look: [0.4, 0.6] });
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + 6, by - 26); ctx.quadraticCurveTo(bx + bw * 0.5, by - 66, tipX, tipY); ctx.stroke(); ctx.lineCap = 'butt';
      if (s.st === 'fight') { const k = clamp(s.tension); ctx.fillStyle = INK; ctx.fillRect(bx - 26, by - 96, 52, 10); ctx.fillStyle = k > 0.75 ? '#ff5a3a' : k > 0.45 ? '#f0c22a' : '#7dff8a'; ctx.fillRect(bx - 24, by - 94, 48 * k, 6); }
    });
    // a catch on its way into the boat
    for (const f of m.fly) { const k = (t - f.at) / 0.6; if (k > 1) continue; fishTV({ k: f.k, id: 0, dir: 1, by: 1, loose: 0 }, f.x + 10, TK.Y0 - 20 - Math.sin(k * Math.PI) * 90); }
    m.fly = m.fly.filter((f) => t - f.at < 0.6);
  });
  ps.forEach((p) => { const s = d.pl[p.id]; if (ps.length <= 5) txtFit(p.name, X(s.bx), TK.Y0 + 30, 150, 12, '#fff4d6', 'center', 3); });
  drawFx(); marquee('CATCH OF THE DAY', '#7dfff0');
  if (!d.lobby) clock(d); else tagAt('WARM UP', 76, 126, 15);
  quiet(() => { wobRect(770, 108, 170, 30, 61, 1.5); fillStroke('#17121f', 4); }); [0, 1, 2].forEach((k, i) => { quiet(() => fishTV({ k, id: i, dir: 1, by: null, loose: 0 }, 795 + i * 54, 123)); txt(String(FISH[k].pts), 815 + i * 54, 123, 14, '#ffe08a', 'left'); });
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- LIVE ON AIR
const HOSTO_LINES = ['Welcome back to the show.', 'My next guest needs no introduction.', 'We have a great show tonight.', 'Zimblort, tell them about the soup.', 'Do not touch that dial.', 'This is going very well.', 'A big hand for the crew.'];
const CATCOL = { lights: '#f0c22a', sound: '#5bb04a', camera: '#4a8fd1', words: '#e86fa8' };
function drawAir(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ bolt: [], flash: {}, line: 0, lineAt: 0, wrap: false })), n = ps.length, F = (c) => d.fault[c] && d.now < d.fault[c];
  const px = (i) => 475 + (i - (n - 1) / 2) * Math.min(112, 860 / n);
  events(d, {
    done(e) { const i = ps.findIndex((p) => p.id === e.from), j = ps.findIndex((p) => p.id === e.to); m.bolt.push({ a: px(i), b: px(j), at: t, c: CATCOL[e.cat] }); react('ar' + e.from, 'cheer', 0.9); react('ar' + e.to, 'happy', 0.9); pop('OK', px(j), 548, { size: 15, color: '#7dff8a', life: 0.7 }); },
    miss(e) { const i = ps.findIndex((p) => p.id === e.pid); react('ar' + e.pid, 'shock', 1.2); pop('MISSED', px(i), 548, { size: 15, color: '#ff9a8a', life: 1.2 }); shake(0.25); },
    set(e) { m.flash[e.pid] = t; },
    call(e) { react('ar' + e.pid, 'worry', 0.5); },
    cancel() { slam('CANCELLED', { size: 110, color: '#ff5a3a', y: 300, life: 3.4, sub: 'Scores halved' }); shake(0.8); },
    wrap() { m.wrap = true; slam("THAT'S A WRAP", { size: 84, color: '#ffe08a', y: 200, life: 2.2 }); spark('confetti', 475, 200, 60, { speed: 520, life: 1.6 }); },
  });
  if (t - m.lineAt > 4) { m.lineAt = t; m.line = (m.line + 1) % HOSTO_LINES.length; }
  const SX = 110, SY = 112, SW = 730, SH = 300; // the picture going out
  full(() => { // the control room: dark, banks of monitors, the big picture in the middle
    sky(0, 720, ['#17121f', '#221a33', '#17121f']);
    for (let i = 0; i < 10; i++) for (let r = 0; r < 2; r++) { const x = 16 + i * 128 + (r ? 0 : 0), y = 14 + r * 0, on = hash(i, r, Math.floor(t * 1.5)) > 0.2; if (i > 1 && i < 9) continue; /* the 9th column stood half behind the RATINGS meter */ for (let q = 0; q < 5; q++) { ctx.fillStyle = on && hash(i, q) > 0.3 ? ['#2a6fb0', '#3f8a5a', '#8a5bd1', '#b0502a'][(i + q) % 4] : '#0a0614'; ctx.fillRect(x, 120 + q * 78, 104, 62); ctx.strokeStyle = '#3a3050'; ctx.lineWidth = 4; ctx.strokeRect(x, 120 + q * 78, 104, 62); } }
    ctx.fillStyle = '#2a2233'; ctx.fillRect(0, 520, 1280, 200); ctx.fillStyle = '#3a3050'; ctx.fillRect(0, 516, 1280, 8);
  });
  quiet(() => {
    // ---- the broadcast picture. Faults bend it
    ctx.save(); ctx.beginPath(); ctx.rect(SX, SY, SW, SH); ctx.clip();
    ctx.translate(SX + SW / 2, SY + SH / 2); if (F('camera')) { ctx.rotate(0.32 + Math.sin(t * 2) * 0.04); ctx.translate(60, -150); ctx.scale(1.5, 1.5); } ctx.translate(-SW / 2, -SH / 2);
    const g = ctx.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#5a2a8a'); g.addColorStop(1, '#2a1450'); ctx.fillStyle = g; ctx.fillRect(-200, -200, SW + 400, SH + 400);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; ctx.fillRect(i * 90 - 40, -200, 90, SH + 200); }
    ctx.fillStyle = '#3a2166'; ctx.fillRect(-200, SH - 80, SW + 400, 300); ctx.fillStyle = '#ffe08a'; ctx.fillRect(-200, SH - 84, SW + 400, 5);
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(40 + i * 60, 22, 7, 0, 7); ctx.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#ffe08a' : '#8a6a2a'; ctx.fill(); }
    ctx.font = '40px VCR, monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.fillStyle = '#ff9ad0'; ctx.font = '30px VCR, monospace'; ctx.strokeText('HOSTO TONIGHT', SW * 0.72, 70); ctx.fillText('HOSTO TONIGHT', SW * 0.72, 70);
    // desk, Hosto, the guest on the couch
    wobRect(150, SH - 130, 210, 80, 3, 1.5); fillStroke('#8a5a3a', 5); drawHosto(254, SH - 124, 96, !F('sound') || Math.sin(t * 20) > 0);
    wobRect(430, SH - 120, 220, 70, 4, 2); fillStroke('#d9463b', 5); wobRect(420, SH - 150, 240, 40, 5, 2); fillStroke('#b83a26', 5); drawZimblort(540, SH - 96, 84);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(SW + 40, 40); ctx.lineTo(330, 110 + Math.sin(t) * 6); ctx.stroke(); ctx.beginPath(); ctx.ellipse(322, 114 + Math.sin(t) * 6, 20, 10, 0.3, 0, 7); fillStroke('#4a4a5a', 4);
    // Hosto's words. Sound trouble makes them squeak
    const say2 = F('sound') ? 'eeeEEEeee eee EEE!' : F('words') ? 'Wlecome bakc to teh shwo.' : HOSTO_LINES[m.line];
    ctx.save(); ctx.translate(200, 62); if (F('sound')) ctx.rotate(Math.sin(t * 30) * 0.03); wobRect(-180, -24, 360, 44, 8, 2); fillStroke('#fffaf0', 4); let fsz = F('sound') ? 17 + Math.sin(t * 25) * 3 : 15; ctx.font = `${fsz}px VCR, monospace`; const tw = ctx.measureText(say2).width; if (tw > 340) { fsz *= 340 / tw; ctx.font = `${fsz}px VCR, monospace`; } ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(say2, 0, 5); ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(40, 44); ctx.lineTo(56, 20); ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.restore();
    // lights trouble: the stage goes dark, or the wrong colour
    if (F('lights')) { ctx.fillStyle = Math.floor(t * 6) % 3 ? 'rgba(5,2,12,.82)' : 'rgba(40,220,90,.4)'; ctx.fillRect(-300, -300, SW + 600, SH + 600); for (const [ex, ey] of [[240, SH - 196], [268, SH - 196], [526, SH - 150], [554, SH - 150]]) { ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fillStyle = '#fffaf0'; ctx.fill(); } }
    // the lower third
    ctx.fillStyle = '#d9463b'; ctx.fillRect(0, SH - 44, SW, 34); ctx.fillStyle = '#fffaf0'; ctx.font = '20px VCR, monospace'; ctx.textAlign = 'left'; ctx.fillText(F('words') ? 'BRAEKING: HSOTO TOINGHT. LIEV. #@!%' : 'HOSTO TONIGHT. LIVE. WITH SPECIAL GUEST ZIMBLORT', 16 - ((t * 60) % 40), SH - 20);
    ctx.restore();
    ctx.strokeStyle = '#0a0614'; ctx.lineWidth = 12; ctx.strokeRect(SX, SY, SW, SH); ctx.strokeStyle = '#3a3050'; ctx.lineWidth = 4; ctx.strokeRect(SX - 8, SY - 8, SW + 16, SH + 16);
    // what is broken, in lamps under the picture
    ['lights', 'sound', 'camera', 'words'].forEach((c, i) => { const x = SX + 60 + i * 150, bad = F(c); wobRect(x - 56, SY + SH + 14, 112, 26, 30 + i, 1); fillStroke(bad ? (Math.floor(t * 6) % 2 ? '#ff5a3a' : '#7a1f1f') : '#2a3a34', 3.5); ctx.font = '13px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = bad ? '#fff' : CATCOL[c]; ctx.fillText(c.toUpperCase() + (bad ? '!' : ' OK'), x, SY + SH + 32); });
    // ON AIR, and the ratings
    const on = d.phase === 'air'; wobRect(SX + SW - 126, SY + SH + 12, 126, 30, 41, 1.5); fillStroke(on && Math.floor(t * 2) % 2 ? '#ff3a3a' : '#5a1a1a', 4); ctx.font = '18px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fffaf0'; ctx.fillText(on ? 'ON AIR' : d.phase === 'break' ? 'BREAK' : 'OFF AIR', SX + SW - 63, SY + SH + 33);
    const rx = 862, ry = 124, rw = 70, rh = 290, k = clamp(d.ratings / 100); wobRect(rx, ry, rw, rh, 50, 2); fillStroke('#0a0614', 5); ctx.fillStyle = k > 0.6 ? '#7dff8a' : k > 0.3 ? '#f0c22a' : '#ff5a3a'; ctx.fillRect(rx + 6, ry + 6 + (rh - 12) * (1 - k), rw - 12, (rh - 12) * k);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); d.hist.slice(-40).forEach((v, i, a) => ctx.lineTo(rx + 6 + (i / Math.max(1, a.length - 1)) * (rw - 12), ry + 6 + (rh - 12) * (1 - v / 100))); ctx.stroke();
    if (k < 0.3 && !d.lobby) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 6; ctx.strokeRect(rx - 4, ry - 4, rw + 8, rh + 8); ctx.globalAlpha = 1; }
    // the crew at their desks. A bot says its order out loud, here
    for (const bq of m.bolt) { const kk = (t - bq.at) / 0.35; if (kk > 1) continue; ctx.strokeStyle = bq.c; ctx.lineWidth = 5; ctx.globalAlpha = 1 - kk; ctx.beginPath(); ctx.moveTo(bq.a, 540); ctx.quadraticCurveTo((bq.a + bq.b) / 2, 470, lerp(bq.a, bq.b, clamp(kk * 1.6)), 540); ctx.stroke(); ctx.globalAlpha = 1; }
    m.bolt = m.bolt.filter((bq) => t - bq.at < 0.4);
    ps.forEach((p, i) => { const s = d.pl[p.id], x = px(i), lit = t - (m.flash[p.id] || -9) < 0.2, w = Math.min(96, 760 / n);
      actor('ar' + p.id, x, 574, Math.min(56, w * 0.6), p.char, { still: true, lean: 0, mood: s.ord && d.now - s.ord.at > s.ord.ms * 0.7 ? 'scared' : s.ord ? 'worry' : '', look: [0, -1] });
      wobRect(x - w / 2, 566, w, 40, 60 + i, 1.5); fillStroke('#4a5560', 4); for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(x - w * 0.3 + q * w * 0.2, 580, 4, 0, 7); ctx.fillStyle = lit ? '#fffaf0' : ['#f0c22a', '#5bb04a', '#4a8fd1', '#e86fa8'][q]; ctx.fill(); }
      if (s.ord) { const kk = clamp(1 - (d.now - s.ord.at) / s.ord.ms); ctx.fillStyle = INK; ctx.fillRect(x - w * 0.4, 596, w * 0.8, 7); ctx.fillStyle = kk < 0.3 ? '#ff5a3a' : '#7dff8a'; ctx.fillRect(x - w * 0.4 + 1, 597, (w * 0.8 - 2) * kk, 5); }
    });
  });
  // a bot's order, out loud. Only two at a time so they can be read
  const bots = ps.map((p, i) => [p, i]).filter(([p]) => p.bot && d.pl[p.id].ord).sort((a, b) => d.pl[a[0].id].ord.at - d.pl[b[0].id].ord.at).slice(0, 2);
  bots.forEach(([p, i], q) => { const x = clamp(px(i), 170, 780), y = 468 + q * 32; quiet(() => { wobRect(x - 160, y - 16, 320, 30, 90 + i, 1.5); fillStroke('#fffaf0', 4); ctx.beginPath(); ctx.moveTo(px(i) - 8, y + 12); ctx.lineTo(px(i), y + 28 + (q ? 0 : 20)); ctx.lineTo(px(i) + 8, y + 12); ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill(); }); txtFit(d.pl[p.id].ord.text + '!', x, y, 300, 15, INK, 'center'); });
  ps.forEach((p, i) => txtFit(p.name, px(i), 622, Math.min(100, 780 / n), 11, '#fff4d6', 'center'));
  txt('RATINGS', 897, 104, 13, '#fff4d6', 'center');
  drawFx(); marquee('LIVE ON AIR', '#ff9a8a');
  if (!d.lobby) { clock(d, 60, 76); txt(`SEGMENT ${d.seg + 1} OF ${d.segs}`, 800, 66, 15, '#fff4d6', 'center', 4); } else tagAt('WARM UP', 66, 76, 15);
  strip(ps, (p) => d.pts[p.id] || 0, 640);
  drawSlam();
}
export const DRAW8B = { fish: drawFish, air: drawAir };
