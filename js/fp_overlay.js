// What you are holding in a first-person game, drawn over the bottom of your own view (phone_fp.js calls this).
//   tray   ROOM SERVICE: glasses that slide when you are rough          plank   STAGE CREW: the front half of what you carry
//   cart   SHOPPING SPREE: your trolley and what is in it
const INK = '#2a160c';
export function drawOverlay(g, kind, o, cw, VH, now, pic) {
  if (!o) return; g.save(); g.lineJoin = 'round';
  if (kind === 'tray') {
    const n = o.n || 0, sl = Math.min(1, o.slosh || 0), cx = cw / 2 + Math.sin(now / 90) * sl * 14, y = VH - 34, w = Math.min(cw * 0.7, 300);
    g.beginPath(); g.ellipse(cx, y, w / 2, 22, 0, 0, 7); g.fillStyle = sl > 0.6 ? '#e0b0a8' : '#c2ccd4'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 5; i++) { if (i >= n) continue; const gx = cx + (i - 2) * (w / 6.4) + Math.sin(now / 70 + i * 2) * sl * 16, gy = y - 6 + (i % 2) * 6, tilt = Math.sin(now / 80 + i) * sl * 0.4;
      g.save(); g.translate(gx, gy); g.rotate(tilt); g.beginPath(); g.moveTo(-13, -44); g.lineTo(13, -44); g.lineTo(9, 0); g.lineTo(-9, 0); g.closePath(); g.fillStyle = 'rgba(200,236,255,.75)'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#f0a03a'; g.beginPath(); g.moveTo(-11.5, -30 + tilt * 20); g.lineTo(11.5, -30 - tilt * 20); g.lineTo(9, 0); g.lineTo(-9, 0); g.closePath(); g.fill(); g.restore(); }
  } else if (kind === 'plank') {
    if (o.on) { const w = 70 + (o.len || 2) * 18, sway = Math.sin(now / 240) * 6; g.beginPath(); g.moveTo(cw / 2 - w / 2, VH + 6); g.lineTo(cw / 2 + w / 2, VH + 6); g.lineTo(cw / 2 + w * 0.2 + sway, VH * 0.6); g.lineTo(cw / 2 - w * 0.2 + sway, VH * 0.6); g.closePath(); g.fillStyle = o.piano ? '#3a3050' : '#c98a4a'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.strokeStyle = 'rgba(42,22,12,.3)'; g.lineWidth = 3; for (const k of [-0.2, 0.15]) { g.beginPath(); g.moveTo(cw / 2 + w * k, VH); g.lineTo(cw / 2 + w * k * 0.4 + sway, VH * 0.62); g.stroke(); } }
  } else if (kind === 'cart') {
    const w = Math.min(cw * 0.62, 260), x0 = cw / 2 - w / 2, y0 = VH - 86, items = o.items || [];
    items.forEach((k, i) => { const im = pic && pic(k); if (im) g.drawImage(im, x0 + 14 + i * ((w - 28) / 3), y0 - 34, (w - 28) / 3 - 6, ((w - 28) / 3 - 6) * 1.2); });
    g.fillStyle = 'rgba(190,200,210,.55)'; g.fillRect(x0, y0, w, 90); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(x0, y0, w, 96); g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x0 + (i * w) / 6, y0); g.lineTo(x0 + (i * w) / 6, y0 + 96); g.stroke(); } g.beginPath(); g.moveTo(x0, y0 + 40); g.lineTo(x0 + w, y0 + 40); g.stroke();
    g.fillStyle = '#d9463b'; g.fillRect(x0 - 10, y0 - 8, w + 20, 12); g.strokeRect(x0 - 10, y0 - 8, w + 20, 12);
  }
  g.restore();
}
