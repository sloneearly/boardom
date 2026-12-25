// Drawings for the fun events (fun.js): the cast who only turn up now and then, and their props.
// All in the same thick wobbly ink as everything else. (x, y) is where the feet touch the ground unless it says otherwise.
import { ctx, t, S, INK, PAPER, hash, wobPath, wobRect, fillStroke, txt, txtFit, drawBlob, drawZimblort, useCtx, setFrame, puppet, part } from './draw.js?v=12250954';

const lw = (s) => Math.max(2, s * 0.055);

// Catering Carl: a round cook in a tall white hat and an apron, holding a ladle. He runs the snack bar on the board.
export function drawCarl(x, y, s, talking = false) {
  const bob = Math.sin(t * 2.4) * s * 0.03, open = talking ? Math.round((0.5 + 0.5 * Math.sin(t * 16)) * 4) / 4 : 0;
  ctx.save(); ctx.translate(x, y - bob);
  ctx.fillStyle = 'rgba(20,8,30,.28)'; ctx.beginPath(); ctx.ellipse(0, bob + 2, s * 0.42, s * 0.08, 0, 0, 7); ctx.fill();
  if (!puppet('carl' + open, s, -0.75, -1.65, 1.5, 1.85, (z) => carl(z, lw(z), open))) carl(s, lw(s), open);
  ctx.restore();
}
function carl(s, w, open) {
  for (const d of [-1, 1]) { wobPath(d * s * 0.2, -s * 0.04, s * 0.14, s * 0.08, 60 + d, 0.05, 10); fillStroke('#3a2a1e', w); }
  wobPath(0, -s * 0.48, s * 0.48, s * 0.44, 61, 0.03, 22); fillStroke('#f3d2a8', w); // body
  ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.62); ctx.lineTo(s * 0.3, -s * 0.62); ctx.lineTo(s * 0.36, -s * 0.12); ctx.quadraticCurveTo(0, -s * 0.02, -s * 0.36, -s * 0.12); ctx.closePath(); fillStroke(PAPER, w); // apron
  wobRect(-s * 0.1, -s * 0.42, s * 0.2, s * 0.12, 62, 1); fillStroke('#e8324a', w * 0.6); // pocket
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * s * 0.15, -s * 0.72, s * 0.045, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineCap = 'round';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.quadraticCurveTo(d * s * 0.16, -s * 0.52, d * s * 0.26, -s * 0.6); ctx.stroke(); } // mustache
  if (open > 0.2) { ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.05, s * 0.02 + s * 0.04 * open, 0, 0, 7); fillStroke('#7a1f2e', w * 0.5); }
  ctx.lineCap = 'butt';
  // the tall white hat: a band and a puff
  wobRect(-s * 0.24, -s * 1.02, s * 0.48, s * 0.14, 63, 1); fillStroke(PAPER, w);
  for (const [dx, dy, r] of [[-0.16, -1.12, 0.17], [0.16, -1.12, 0.17], [0, -1.22, 0.2]]) { wobPath(dx * s, dy * s, r * s, r * s, 64 + dx * 10, 0.05, 12); fillStroke(PAPER, w); }
  // the ladle
  ctx.save(); ctx.translate(s * 0.5, -s * 0.5 + Math.sin(t * 3) * s * 0.04); ctx.rotate(-0.5);
  ctx.strokeStyle = INK; ctx.lineWidth = w * 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.42); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, s * 0.04, s * 0.1, 0, Math.PI); fillStroke('#c9c9d6', w);
  ctx.restore();
}

// The Intern: a thin nervous blob with a headset, a clipboard and a lanyard. The only drawing of him: the item counter,
// the board, the cutscenes and the opening all use it. o.talk moves the mouth, o.mood is '' | 'glad' | 'cross'. hat: 'tiny' gives him Hosto's hat in a size that does not fit
export function drawIntern(x, y, s, o = {}) {
  const step = o.walk ? Math.sin(t * 14) : 0, wave = o.wave ? Math.sin(t * 9) : 0, open = o.talk ? 0.5 + 0.5 * Math.sin(t * 16) : 0;
  ctx.save(); ctx.translate(x + Math.sin(t * 13) * s * 0.01, y); if (o.flip) ctx.scale(-1, 1);
  const q = [part(step, 2), part(wave, 2), part(open, 2)]; // on a slow machine he is a set of kept pictures
  if (!puppet(`intern|${q}|${o.mood || ''}|${o.hat || ''}|${!!o.noShadow}`, s, -0.62, -1.3, 1.24, 1.42, (k) => internArt(k, o, ...q), { kin: 'intern', frames: o.walk ? 1 : 3 })) internArt(s, o, step, wave, open);
  ctx.restore();
}
function internArt(s, o, step, wave, open) {
  const w = lw(s);
  if (!o.noShadow) { ctx.fillStyle = 'rgba(20,8,30,.28)'; ctx.beginPath(); ctx.ellipse(0, 2, s * 0.26, s * 0.06, 0, 0, 7); ctx.fill(); }
  for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(d * s * 0.1, -s * 0.3); ctx.lineTo(d * s * 0.12 + step * d * s * 0.08, -s * 0.02); ctx.stroke(); }
  wobPath(0, -s * 0.62, s * 0.26, s * 0.38, 70, 0.04, 18); fillStroke('#b7d16a', w); // body
  ctx.strokeStyle = '#4a6fd1'; ctx.lineWidth = w * 0.8; ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.86); ctx.lineTo(0, -s * 0.6); ctx.lineTo(s * 0.12, -s * 0.86); ctx.stroke(); // lanyard
  wobRect(-s * 0.07, -s * 0.62, s * 0.14, s * 0.12, 71, 0.5); fillStroke(PAPER, w * 0.6);
  for (const d of [-1, 1]) { wobPath(d * s * 0.09, -s * 0.8, s * 0.06, s * 0.07, 72 + d, 0.08, 9); fillStroke('#fff', w * 0.6); ctx.beginPath(); ctx.arc(d * s * 0.09 + s * 0.015, -s * 0.8, s * 0.025, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  if (open > 0.2) { wobPath(0, -s * 0.675, s * 0.035, s * (0.012 + 0.026 * open), 77, 0.05, 10); fillStroke('#4a1020', w * 0.5); }
  else { ctx.beginPath(); ctx.moveTo(-s * 0.06, -s * 0.68); ctx.quadraticCurveTo(0, -s * (o.mood === 'glad' ? 0.63 : o.mood === 'cross' ? 0.71 : 0.66), s * 0.06, -s * 0.69); ctx.strokeStyle = INK; ctx.lineWidth = w * 0.6; ctx.stroke(); } // a worried mouth
  // headset
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.8; ctx.beginPath(); ctx.ellipse(0, -s * 0.8, s * 0.245, s * 0.225, 0, Math.PI, 0); ctx.stroke(); // the band sits on his head
  for (const d of [-1, 1]) { wobPath(d * s * 0.24, -s * 0.78, s * 0.045, s * 0.07, 78 + d, 0.05, 10); fillStroke('#3a3650', w * 0.6); }
  ctx.strokeStyle = INK; ctx.lineWidth = w * 0.8;
  ctx.beginPath(); ctx.moveTo(-s * 0.24, -s * 0.84); ctx.quadraticCurveTo(-s * 0.22, -s * 0.66, -s * 0.06, -s * 0.66); ctx.stroke();
  // clipboard
  ctx.save(); ctx.translate(s * 0.3, -s * 0.5); ctx.rotate(0.15 + wave * 0.4); wobRect(-s * 0.1, -s * 0.14, s * 0.2, s * 0.26, 73, 0.6); fillStroke('#c9a26a', w * 0.7); wobRect(-s * 0.07, -s * 0.1, s * 0.14, s * 0.18, 74, 0.4); fillStroke(PAPER, w * 0.4); ctx.restore();
  if (o.hat === 'tiny') { ctx.save(); ctx.translate(s * 0.02, -s * 0.98); ctx.rotate(0.3); wobRect(-s * 0.06, -s * 0.14, s * 0.12, s * 0.13, 75, 0.4); fillStroke('#2b2140', w * 0.7); wobRect(-s * 0.1, -s * 0.02, s * 0.2, s * 0.035, 76, 0.4); fillStroke('#2b2140', w * 0.7); ctx.restore(); }
}

// Zamblort, Zimblort's cousin: the same lump with a fake mustache and a little sales hat
export function drawZamblort(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); drawZimblort(0, 0, s); ctx.restore();
  const w = lw(s);
  ctx.strokeStyle = INK; ctx.lineWidth = w * 1.3; ctx.lineCap = 'round';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y - s * 0.52); ctx.quadraticCurveTo(x + d * s * 0.12, y - s * 0.44, x + d * s * 0.24, y - s * 0.54); ctx.stroke(); }
  ctx.lineCap = 'butt';
  wobRect(x - s * 0.2, y - s * 1.02, s * 0.4, s * 0.12, 81, 1); fillStroke('#d9463b', w);
  wobRect(x - s * 0.28, y - s * 0.92, s * 0.56, s * 0.05, 82, 0.6); fillStroke('#d9463b', w);
}

// The famous guest: a big glossy blob in sunglasses with a gold star on his chest
export function drawFamous(x, y, s) {
  drawBlob(x, y, s, 'wobbles', { hat: 'crown', shiny: false });
  const w = lw(s);
  ctx.save(); ctx.translate(x, y - s * 0.6);
  for (const d of [-1, 1]) { wobRect(d * s * 0.2 - s * 0.15, -s * 0.12, s * 0.3, s * 0.16, 90 + d, 0.6); fillStroke('#141018', w * 0.7); }
  ctx.strokeStyle = INK; ctx.lineWidth = w * 0.7; ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.06); ctx.lineTo(s * 0.05, -s * 0.06); ctx.stroke();
  ctx.restore();
  star(x + s * 0.18, y - s * 0.2, s * 0.12, '#f0c22a');
}
export function star(x, y, r, fill) { ctx.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? r * 0.45 : r, a = -Math.PI / 2 + q * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); fillStroke(fill, Math.max(1.5, r * 0.18)); }

// A pigeon, side on. up: 0 sitting, 1 flying
export function drawPigeon(x, y, s, up = 0, carry = '') {
  const w = lw(s);
  ctx.save(); ctx.translate(x, y);
  if (carry) { ctx.strokeStyle = INK; ctx.lineWidth = w * 0.6; ctx.beginPath(); ctx.moveTo(s * 0.1, s * 0.1); ctx.lineTo(s * 0.1, s * 0.5); ctx.stroke(); txt(carry, s * 0.1, s * 0.85, s * 0.9, '#7cff6a', 'center', Math.round(s * 0.08)); }
  wobPath(0, 0, s * 0.42, s * 0.26, 100, 0.05, 14); fillStroke('#8a8fa0', w);
  wobPath(s * 0.34, -s * 0.22, s * 0.17, s * 0.16, 101, 0.06, 10); fillStroke('#9aa0b3', w);
  ctx.fillStyle = '#5bd1a8'; ctx.beginPath(); ctx.arc(s * 0.27, -s * 0.08, s * 0.08, 0, 7); ctx.fill(); // the shiny neck
  ctx.beginPath(); ctx.moveTo(s * 0.49, -s * 0.24); ctx.lineTo(s * 0.62, -s * 0.2); ctx.lineTo(s * 0.49, -s * 0.16); ctx.closePath(); fillStroke('#e8a24a', w * 0.6);
  ctx.beginPath(); ctx.arc(s * 0.38, -s * 0.25, s * 0.035, 0, 7); ctx.fillStyle = INK; ctx.fill();
  const flap = up ? Math.sin(t * 22) : 0.2;
  ctx.save(); ctx.translate(-s * 0.05, -s * 0.08); ctx.rotate(-0.3 - flap * 0.9); wobPath(-s * 0.18, 0, s * 0.28, s * 0.12, 102, 0.06, 10); fillStroke('#6f7486', w); ctx.restore();
  if (!up) for (const d of [-1, 1]) { ctx.strokeStyle = '#e8a24a'; ctx.lineWidth = w * 0.7; ctx.beginPath(); ctx.moveTo(d * s * 0.08, s * 0.22); ctx.lineTo(d * s * 0.08, s * 0.34); ctx.stroke(); }
  ctx.restore();
}

// A birthday cake with candles. (x, y) is the middle of the bottom
export function drawCake(x, y, s) {
  const w = lw(s);
  wobRect(x - s * 0.5, y - s * 0.36, s, s * 0.36, 110, 1); fillStroke('#f3a8c8', w);
  wobRect(x - s * 0.36, y - s * 0.64, s * 0.72, s * 0.3, 111, 1); fillStroke('#fff4d6', w);
  ctx.strokeStyle = '#d9463b'; ctx.lineWidth = w * 0.8; ctx.beginPath(); for (let i = 0; i <= 10; i++) ctx.lineTo(x - s * 0.5 + i * s * 0.1, y - s * 0.3 + (i % 2) * s * 0.06); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const cx = x - s * 0.2 + i * s * 0.2; wobRect(cx - s * 0.03, y - s * 0.86, s * 0.06, s * 0.22, 112 + i, 0.5); fillStroke(['#7fd1ff', '#ffe08a', '#8fd14a'][i], w * 0.5);
    const fl = 1 + Math.sin(t * 17 + i) * 0.15; ctx.beginPath(); ctx.ellipse(cx, y - s * 0.93, s * 0.035, s * 0.07 * fl, 0, 0, 7); ctx.fillStyle = '#ffb02a'; ctx.fill();
  }
}

// An umbrella held over a host's head
export function drawUmbrella(x, y, s, color = '#d9463b') {
  const w = lw(s);
  ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + s * 0.9); ctx.arc(x - s * 0.08, y + s * 0.9, s * 0.08, 0, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.6, y + s * 0.12); ctx.quadraticCurveTo(x, y - s * 0.55, x + s * 0.6, y + s * 0.12);
  for (let i = 3; i >= 0; i--) ctx.quadraticCurveTo(x - s * 0.6 + (i + 0.5) * s * 0.3, y, x - s * 0.6 + i * s * 0.3, y + s * 0.12);
  ctx.closePath(); fillStroke(color, w);
}

// A cow, side on, walking
export function drawCow(x, y, s) {
  const w = lw(s), step = Math.sin(t * 8);
  ctx.save(); ctx.translate(x, y);
  for (const [dx, k] of [[-0.3, 1], [-0.18, -1], [0.18, 1], [0.3, -1]]) { ctx.strokeStyle = INK; ctx.lineWidth = w * 1.4; ctx.beginPath(); ctx.moveTo(dx * s, -s * 0.3); ctx.lineTo(dx * s + step * k * s * 0.04, 0); ctx.stroke(); }
  wobPath(0, -s * 0.42, s * 0.42, s * 0.2, 120, 0.04, 16); fillStroke('#fff', w);
  for (const [dx, dy, r] of [[-0.18, -0.45, 0.1], [0.1, -0.38, 0.08], [0.25, -0.5, 0.06]]) { wobPath(dx * s, dy * s, r * s, r * s * 0.8, 121 + dx * 10, 0.1, 8); ctx.fillStyle = INK; ctx.fill(); }
  wobPath(s * 0.48, -s * 0.52, s * 0.15, s * 0.12, 122, 0.06, 10); fillStroke('#fff', w);
  wobPath(s * 0.58, -s * 0.48, s * 0.07, s * 0.06, 123, 0.06, 8); fillStroke('#f3a8c8', w * 0.6);
  ctx.beginPath(); ctx.arc(s * 0.46, -s * 0.56, s * 0.025, 0, 7); ctx.fillStyle = INK; ctx.fill();
  ctx.restore();
}

// A rubber duck, from above or the side. (x, y) is its middle
export function drawDuck(x, y, s, ang = 0) {
  const w = lw(s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  wobPath(0, 0, s * 0.5, s * 0.34, 130, 0.05, 14); fillStroke('#ffd83a', w);
  wobPath(s * 0.34, 0, s * 0.22, s * 0.2, 131, 0.06, 10); fillStroke('#ffd83a', w);
  ctx.beginPath(); ctx.moveTo(s * 0.52, -s * 0.06); ctx.lineTo(s * 0.7, 0); ctx.lineTo(s * 0.52, s * 0.06); ctx.closePath(); fillStroke('#ff8a2a', w * 0.6);
  ctx.beginPath(); ctx.arc(s * 0.38, -s * 0.08, s * 0.04, 0, 7); ctx.fillStyle = INK; ctx.fill();
  ctx.restore();
}

// Googly eyes: big whites, pupils that roll around with gravity and a bit of a wobble
export function googly(x, y, r, seed = 0) {
  for (const d of [-1, 1]) {
    const ex = x + d * r * 1.05; wobPath(ex, y, r, r, 140 + seed + d, 0.04, 12); fillStroke('#fff', Math.max(1.5, r * 0.14));
    const a = Math.sin(t * 7 + seed + d) * 1.3 + Math.PI / 2; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.46, 0, 7); ctx.fillStyle = INK; ctx.fill();
  }
}

// A commentary booth: a little window with Zimblort in a headset. (x, y) is the bottom left
export function drawBooth(x, y, w, h) {
  wobRect(x, y - h, w, h, 150, 2); fillStroke('#3a2a4a', 4);
  wobRect(x + 10, y - h + 12, w - 20, h - 34, 151, 1.5); fillStroke('#1c1428', 3);
  drawZimblort(x + w / 2, y - 26, h * 0.62);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + w / 2, y - 26 - h * 0.5, h * 0.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  wobRect(x - 6, y - 24, w + 12, 24, 152, 1); fillStroke('#7a3a2a', 4);
  txtFit('LIVE', x + w / 2, y - 12, w - 20, 13, Math.floor(t * 2) % 2 ? '#ff6a5a' : '#8a3a3a', 'center');
}

// An audience blob seen from behind, a bit darker than the stage. sign: the name on a card held up
export function fanBlob(x, y, s, char, o = {}) {
  ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  drawBlob(x, y, s, char, { hop: !!o.hop });
  ctx.restore();
  if (o.sign) {
    const k = o.hop ? Math.abs(Math.sin(t * 7 + hash(x, 3) * 6)) * s * 0.3 : 0, sy = y - s * 1.45 - k;
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, sy + 16); ctx.lineTo(x, y - s * 0.7 - k); ctx.stroke();
    ctx.font = '15px VCR, monospace'; const tw = Math.min(160, ctx.measureText(o.sign).width + 18);
    // o.clamp = [left, right]: a long name's card slides along the stick to stay on screen
    const sx = o.clamp ? Math.max(o.clamp[0] + tw / 2 + 8, Math.min(o.clamp[1] - tw / 2 - 8, x)) : x;
    ctx.save(); ctx.translate(sx, sy + 2); ctx.rotate(o.tilt || 0);
    wobRect(-tw / 2, -15, tw, 30, 160 + (hash(x, 9) * 50 | 0), 1.5); fillStroke(PAPER, 3);
    txtFit(o.sign, 0, 0, tw - 10, 15, o.color || '#d9463b', 'center');
    ctx.restore();
  }
}

// The group photo at the end of every show. Drawn on the TV and again on each phone, from the same small list,
// so nobody has to send a picture over the network. live: the blobs still move (before the click)
export function drawPhoto(c, x, y, w, h, photo, o = {}) {
  const old = c === ctx ? null : useCtx(c), realT = t, realS = S;
  if (!o.live) setFrame(1.7 + (photo.seed % 13) * 0.37, realS); // the moment the shutter went: everything holds still
  try {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#3a2366'); g.addColorStop(1, '#7a3a9a'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.moveTo(x + w / 2, y + h * 0.9); c.arc(x + w / 2, y + h * 0.9, w, a, a + 0.25); c.closePath(); } c.fill();
    for (let i = 0; i < 26; i++) { c.fillStyle = ['#ffe08a', '#ff5ab4', '#7fd1ff', '#8fd14a'][i % 4]; c.save(); c.translate(x + hash(photo.seed, i) * w, y + hash(i, photo.seed) * h * 0.8); c.rotate(hash(i, 3) * 6); c.fillRect(-5, -2, 10, 4); c.restore(); }
    c.fillStyle = 'rgba(20,8,30,.35)'; c.fillRect(x, y + h * 0.84, w, h * 0.16);
    const ps = photo.people || [], n = ps.length, two = n > 5, front = two ? Math.ceil(n / 2) : n;
    const place = (i) => { const back = two && i >= front, row = back ? n - front : front, k = back ? i - front : i; return { back, x: x + w * (k + 0.5) / row, y: y + h * (back ? 0.62 : 0.9), s: Math.min(back ? 0.24 : 0.3, 0.85 / row) * w * (back ? 0.85 : 1) }; };
    const order = ps.map((p, i) => i).sort((a, b) => (place(b).back ? 1 : 0) - (place(a).back ? 1 : 0)); // back row first
    for (const i of order) {
      const p = ps[i], q = place(i), r = hash(photo.seed, i * 7), pose = Math.floor(hash(i, photo.seed) * 4);
      c.save(); c.translate(q.x, q.y); c.rotate((r - 0.5) * 0.5); if (pose === 2) c.scale(1.15, 0.85);
      drawBlob(0, 0, q.s, p.char, { hat: p.hat, shiny: p.shiny, hop: !!o.live, mood: pose === 1 ? 'sad' : undefined });
      c.restore();
      if (pose === 3 && n > 1) { // bunny ears behind the next blob over
        const nb = place((i + 1) % n); c.save(); c.translate(nb.x + nb.s * 0.25, nb.y - nb.s * 1.05); c.rotate(0.2);
        for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * nb.s * 0.07, -nb.s * 0.12, nb.s * 0.05, nb.s * 0.16, d * 0.25, 0, 7); fillStroke(PAPER, Math.max(2, nb.s * 0.04)); }
        c.restore();
      }
      txtFit(p.name, q.x, q.y + (q.back ? q.s * 0.2 : -q.s * 0.02) + 14, w / Math.max(front, 1) - 8, Math.max(11, Math.min(18, q.s * 0.16)), '#fff4d6', 'center', 3);
    }
    c.restore();
  } finally { if (!o.live) setFrame(realT, realS); if (old) useCtx(old); }
}
