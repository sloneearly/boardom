// A whole-screen canvas for minigames you play by touching drawn things: a dial, a face, a rod, a wall of holds.
// Each game is a small "app" (see phone_apps.js): it draws into a box and gets every touch.
//   init(st, v)                 once. st is the app's own state; v is the view the TV sent
//   draw(g, st, now, box)       every frame. box = { x, y, w, h } below the READY button and the status line
//   down / move / up(st, x, y, id)   touches, in canvas pixels
//   cast(st, m)                 anything the TV sends afterwards (also sets st fields from m.h)
//   key(st, k, down)            a laptop's keys
// st.send({ ... }) tells the TV something: it arrives as { type: 'g', ... }. The mouse is a finger.
import { outlined } from './phone_big5.js?v=12250954';
import { CHARACTERS } from './content.js?v=12250954';
const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
export const APPS = {};
export function touchScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, unlock } = env, app = APPS[v.app];
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight;
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv gpcv', 'aria-label': v.title || 'Game' }), g = cvs.getContext('2d');
  let ready = false, status = v.ready ? 'Try it out. Tap READY when set.' : v.status || '', off = false, raf = 0, glowAt = -9, glowCol = '#ffe08a';
  const rb = v.ready ? (land ? { x: cw - 176, y: 6, w: 170, h: 44 } : { x: cw / 2 - 116, y: 6, w: 232, h: 50 }) : null;
  const top = land ? 0 : (rb ? 64 : 0) + 26, box = land ? { x: 0, y: 26, w: rb ? cw - 184 : cw, h: ch - 26 } : { x: 0, y: top, w: cw, h: ch - top };
  const st = { v, box, cw, ch, land, snd, buzz, flash, send: (o) => send({ type: 'g', ...o }), me: env.me ? env.me() : null, myColor: env.myColor ? env.myColor() : '#e8553a', keys: {} };
  { const ch = st.me && CHARACTERS.find((c) => c.id === st.me.char); if (ch) st.myColor = ch.color; } // your blob's own colour
  if (app && app.init) app.init(st, v);
  if (env.probe) env.probe(() => ({ kind: 'touch', app: v.app, cw, ch, rb, ready, off, box, st: app && app.probe ? app.probe(st) : null }));
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const setReady = () => { if (!rb || ready) return; ready = true; status = 'Ready! Keep practicing.'; send({ type: 'g', rdy: 1 }); snd('ok'); buzz(30); };
  const safe = (fn, ...a) => { try { if (app && app[fn]) app[fn](st, ...a); } catch (e) { console.error(e); } };
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    if (rb && !ready && x > rb.x - 6 && x < rb.x + rb.w + 6 && y > rb.y - 6 && y < rb.y + rb.h + 8) { setReady(); return; }
    if (!off) safe('down', x, y, e.pointerId);
  });
  cvs.addEventListener('pointermove', (e) => { if (!off) { const [x, y] = pos(e); safe('move', x, y, e.pointerId); } });
  const up = (e) => { const [x, y] = pos(e); safe('up', x, y, e.pointerId); };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', (e) => { e.preventDefault(); safe('wheel', e.deltaY); }, { passive: false });
  const kd = (e) => { if (e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Enter') { setReady(); return; } st.keys[k] = true; if (!off) safe('key', k, true); };
  const ku = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; st.keys[k] = false; safe('key', k, false); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  onMg((m) => {
    if (m.off != null) off = !!m.off; if (m.msg != null) status = m.msg; if (m.buzz) buzz(m.buzz); if (m.flash) flash(m.flash); if (m.snd) snd(m.snd);
    if (m.glow) { glowAt = performance.now(); glowCol = m.glow; }
    if (m.h) Object.assign(st, m.h);
    safe('cast', m);
  });
  const loop = (now) => {
    g.clearRect(0, 0, cw, ch); g.textAlign = 'center'; g.lineJoin = 'round';
    const ga = Math.max(0, 1 - (now - glowAt) / 500); if (ga > 0) { g.fillStyle = glowCol; g.globalAlpha = ga * 0.35; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
    g.save(); g.globalAlpha = off ? 0.35 : 1; try { if (app && app.draw) app.draw(g, st, now, box); } catch (e) { if (!st.err) { st.err = 1; console.error(e); } } g.restore();
    g.textAlign = 'center';
    if (rb) {
      g.fillStyle = INK; rr(g, rb.x, rb.y + 5, rb.w, rb.h, 14); g.fill();
      g.fillStyle = ready ? '#5bb04a' : CREAM; g.strokeStyle = INK; g.lineWidth = 4; rr(g, rb.x, rb.y + (ready ? 3 : 0), rb.w, rb.h, 14); g.fill(); g.stroke();
      g.fillStyle = ready ? '#fff' : INK; g.font = (land ? 20 : 24) + 'px VCR, monospace'; g.fillText(ready ? 'READY!' : 'TAP: READY', rb.x + rb.w / 2, rb.y + rb.h * 0.66 + (ready ? 3 : 0));
    }
    if (status) { let size = status.length > 34 ? 12 : 15; g.font = size + 'px VCR, monospace'; const tw = g.measureText(status).width, room = (land && rb ? cw - 190 : cw) - 12; if (tw > room) size = Math.max(9, size * room / tw); outlined(g, status, land && rb ? (cw - 184) / 2 : cw / 2, land ? 18 : (rb ? 64 : 0) + 18, size, '#ffe08a', 'center', 4); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); });
  if (v.ready && v.lobbyMs) env.startTimerBar(v.lobbyMs);
  main.append(cvs);
}
