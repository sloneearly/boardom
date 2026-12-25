// Inebriated Steering's crash cam: the TV cuts to the last second before a crash, from the driver's seat.
// The street is the one the phone drew (drive.js). The mirror shows who was driving.
// It sits under the lanes when there is room, or on the side away from the car, so the crash and the replay are both in view.
import { ctx, t, INK, PAPER, panel, txt, txtFit, wobText, drawBlob, charById, quiet, S, useCtx, hash } from './draw.js?v=12251415';
import { drawCow } from './fun_draw.js?v=12251415';
import { crt, calm, clamp } from './show.js?v=12251415';
import { makeRoad, atTape, setRoad, CLIP, TAPE } from './drive.js?v=12251415';

const SC = 1.5; // the clip is drawn a little bigger than it shows, so it stays sharp on a 1080p TV
const cam = { id: 0, d: null, t0: 0, box: null, road: null, cv: null, drawn: 0 };
const PLAY = TAPE / 1000 / CLIP.slow, END = CLIP.in + PLAY + CLIP.hold + CLIP.in;

// Where the set stands for this clip, or null when nothing is playing. at(i) is where car i is, bottom is the end of the lanes, step is how tall one is.
export function crashBox(d, ps, at, bottom, step) {
  const c = d.cam; if (!c || !ps[c.p]) return null;
  if (cam.id !== c.id || cam.d !== d) {
    const [x, y] = at(c.p), below = ps.length <= 3, h = below ? Math.min(270, 578 - bottom) : 250, w = Math.round(h * 1.8);
    cam.box = below ? { x: 475 - w / 2, y: bottom + 24, w, h } : { x: x < 570 ? 640 : -145, y: 162 + step * clamp(Math.round((y - h / 2 - 162) / step), 0, Math.floor(190 / step)), w, h }; // its top edge falls between two lanes, so no name is cut in half
    cam.id = c.id; cam.d = d; cam.t0 = t;
    cam.road = makeRoad({ seed: d.seed, len: d.len, cw: w, ch: h, scale: SC });
    cam.cv = cam.cv || document.createElement('canvas'); cam.cv.width = Math.round(w * SC); cam.cv.height = Math.round(h * SC); cam.drawn = -1;
  }
  return t - cam.t0 < END ? cam.box : null;
}
export const under = (b, x, y) => !!b && x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 38; // is this spot behind the set?

function mirror(w, p, mood) { // the rear-view mirror, with the driver in it
  const mw = 104, mh = 40, x = w / 2 - mw / 2;
  ctx.fillStyle = INK; ctx.fillRect(w / 2 - 4, -4, 8, 14);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, 8, mw, mh, 12); ctx.fillStyle = '#5a4a7a'; ctx.fill(); ctx.clip();
  drawBlob(w / 2 + (mood === 'dizzy' ? Math.sin(t * 3) * 5 : 0), 68, 62, p.char, { mood, noShadow: true, noTrack: true });
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, 8, mw, mh, 12); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
}
function cracks(x, y, k, seed) { // the windshield, from where it was hit
  for (const [col, lw] of [['rgba(42,22,12,.55)', 4.5], ['#f4f7ff', 2]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      let a = i * 0.7 + hash(seed, i) * 0.5, px = x, py = y; ctx.moveTo(px, py);
      for (let j = 0; j < 4; j++) { const r = (16 + hash(seed, i, j) * 34) * k; a += (hash(seed, j, i) - 0.5) * 0.7; px += Math.cos(a) * r; py += Math.sin(a) * r; ctx.lineTo(px, py); }
    }
    ctx.stroke();
  }
}
function scene(c, p, w, h, el) {
  const ms = Math.max(0, TAPE - Math.max(0, el - CLIP.in) * CLIP.slow * 1000), hit = ms <= 0, u = hit ? el - CLIP.in - PLAY : 0, still = calm();
  const at = atTape(c, ms), o = cam.road.obs[c.h], g = cam.cv.getContext('2d');
  if (t - cam.drawn > 0.03 || t < cam.drawn) { // 30 pictures a second is plenty for an old tape, and it is the heaviest thing on this screen
    cam.drawn = t; setRoad(cam.road, c, ms, hit);
    const old = useCtx(g);
    try {
      g.setTransform(SC, 0, 0, SC, 0, 0); g.globalAlpha = 1;
      cam.road.draw(g, { ...at, tt: Math.max(0, c.tt - ms / 1000 + u), spin: hit ? Math.max(0, 0.9 - u) : 0, calm: still, color: charById(p.char).color, cow: S.mg && S.mg.fun && S.mg.fun.skin ? (x, y, s) => drawCow(x, y, s) : null });
      if (hit) { // it goes over the roof
        const [x, y, s] = cam.road.spot(o, Math.max(1.6, c.hz - at.z)), side = o.x - at.x < 0 ? -1 : 1, k = 1 + u * 0.7;
        g.save(); g.translate(x + side * u * w * 0.5, y - s * 0.3 - u * h * 1.5 + u * u * h * 0.7); if (!still) g.rotate(side * u * 5); g.scale(k, k); cam.road.thing(g, o, 0, s * 0.3, s, c.tt); g.restore();
        cracks(clamp(x, w * 0.25, w * 0.75), h * 0.46, Math.min(1, u / 0.12), c.id);
      }
      mirror(w, p, hit ? (c.lives <= 0 ? 'ko' : 'shock') : 'dizzy');
      if (hit && u < 0.16 && !still) { g.fillStyle = `rgba(255,255,255,${0.75 * (1 - u / 0.16)})`; g.fillRect(0, 0, w, h); }
    } finally { useCtx(old); }
  }
  ctx.drawImage(cam.cv, 0, 0, w, h);
  if (el < CLIP.in || el > END - CLIP.in) for (let k = 0; k < 40; k++) { ctx.fillStyle = hash(k, Math.floor(t * 30)) > 0.5 ? 'rgba(255,255,255,.6)' : 'rgba(20,8,30,.65)'; ctx.fillRect(0, hash(k, Math.floor(t * 30), 3) * h, w, 3 + hash(k, 5) * 9); }
  return hit;
}
export function drawCrashCam(d, ps, b) {
  if (!b) return;
  const c = d.cam, p = ps[c.p], el = t - cam.t0, { x, y, w, h } = b; let hit = false;
  crt(x, y, w, h, () => { hit = scene(c, p, w, h, el); }, { seed: 7, antenna: false });
  panel(x - 8, y - 22, 150, 32, '#d9463b', 431); txt('CRASH CAM', x + 78, y - 7, 19, '#fff', 'center');
  quiet(() => { if (Math.floor(t * 2) % 2) { ctx.beginPath(); ctx.arc(x + 11, y - 6, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); } });
  // whose car it is and what is left of it. The dot goes out when the crash lands, not before
  panel(x - 2, y + h + 5, w - 44, 30, PAPER, 432); txtFit(p.name, x + 12, y + h + 19, w - 130, 20, INK);
  quiet(() => { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + w - 102 + i * 20, y + h + 20, 7, 0, 7); ctx.fillStyle = i < c.lives + (hit ? 0 : 1) ? '#e8324a' : '#c9b9a0'; ctx.fill(); } });
  if (hit) wobText(c.lives <= 0 ? 'WRECKED!' : 'CRASH!', x + w / 2, y + h * 0.42, 46, c.lives <= 0 ? '#ff6a5a' : '#ffe08a', 8, 5);
}
