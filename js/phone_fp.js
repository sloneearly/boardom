// BOARDOM first-person phone screens for the games built on the Blob Ops engine (rules in fpgames.js):
//   fpScreen   your own view of the room. Left thumb moves, right thumb looks. What the buttons do depends on your role.
//   mapScreen  the room from above with a thumb stick, for the one player who gets to see everything.
// Each phone moves its own body and tells the TV where it is. The TV is the referee.
// A laptop can play too: WASD moves, the arrow keys (or Q and E) turn, SPACE is the red button, F the blue one.
import * as OPS from './ops.js?v=12211952';
import { drawBlob, useCtx, setFrame, setHats } from './draw.js?v=12211952';
import { CHARACTERS } from './content.js?v=12211952';
import { drawOverlay } from './fp_overlay.js?v=12211952';

const INK = '#2a160c', CREAM = '#fff4d6';
const WALL = { 1: ['#8a5bd1', '#7447ba'], 2: ['#e0b070', '#c9965a'], 3: ['#d9463b', '#bd3a30'], 4: ['#3fb0a8', '#34968f'], 5: ['#ff8f7a', '#e8735e'], 6: ['#7fa2f0', '#6587d6'], 7: ['#5aa84f', '#478f3f'], 9: ['#f0b429', '#cf9a1e'] };
export const TEAM_COL = ['#d9463b', '#4a6fd1'];
// The things a hider can be, and the junk lying around the warehouse. 10 and 11 are the red and the blue team's Golden Soup.
export const PROP_NAMES = { 1: 'LAMP', 2: 'SOUP CAN', 3: 'CRATE', 4: 'CONE', 5: 'PLANT', 6: 'BARREL', 7: 'CARDBOARD HOSTO' };
const PROP_H = { 1: 0.9, 2: 0.5, 3: 0.6, 4: 0.55, 5: 0.75, 6: 0.65, 7: 0.95, 10: 0.6, 11: 0.6, 12: 0.3, 13: 1.7, 14: 0.95, 15: 0.4, 16: 0.3 };

// Draws one prop on a 140 x 170 picture, standing on the bottom edge.
export function paintProp(g, k) {
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
  if (k === 1) { // floor lamp
    box(64, 60, 12, 96, '#8e4a24'); box(40, 150, 60, 14, '#5a3a1e');
    g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(42, 12); g.lineTo(98, 12); g.lineTo(116, 66); g.lineTo(24, 66); g.closePath(); g.fill(); g.stroke();
  } else if (k === 2) { // a tin of soup
    box(36, 86, 68, 78, '#e8553a'); box(36, 108, 68, 30, CREAM);
    g.fillStyle = '#c9c0b0'; g.beginPath(); g.ellipse(70, 86, 34, 10, 0, 0, 7); g.fill(); g.stroke();
  } else if (k === 3) { // crate
    box(22, 70, 96, 94, '#c9965a'); g.beginPath(); g.moveTo(22, 70); g.lineTo(118, 164); g.moveTo(118, 70); g.lineTo(22, 164); g.stroke();
  } else if (k === 4) { // traffic cone
    box(26, 150, 88, 14, '#f08a2a');
    g.fillStyle = '#f08a2a'; g.beginPath(); g.moveTo(58, 78); g.lineTo(82, 78); g.lineTo(104, 150); g.lineTo(36, 150); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = CREAM; g.fillRect(50, 106, 40, 14);
  } else if (k === 5) { // a plant in a pot
    g.fillStyle = '#5aa84f'; for (const [x, y, r] of [[70, 50, 30], [44, 76, 24], [98, 78, 24], [70, 88, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#b5533c'; g.beginPath(); g.moveTo(40, 112); g.lineTo(100, 112); g.lineTo(90, 164); g.lineTo(50, 164); g.closePath(); g.fill(); g.stroke();
  } else if (k === 6) { // barrel
    g.fillStyle = '#4a6fd1'; g.beginPath(); g.ellipse(70, 110, 40, 54, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(32, 92); g.lineTo(108, 92); g.moveTo(32, 128); g.lineTo(108, 128); g.stroke();
  } else if (k === 7) { // a cardboard cutout of the host: top hat, round head, a stand
    box(60, 120, 20, 44, '#c9965a'); box(46, 8, 48, 46, '#2a1b52'); box(32, 50, 76, 10, '#2a1b52');
    g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(70, 90, 34, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(58, 84, 5, 0, 7); g.arc(82, 84, 5, 0, 7); g.fill();
    g.lineWidth = 5; g.beginPath(); g.moveTo(52, 100); g.quadraticCurveTo(70, 114, 88, 100); g.stroke();
  } else if (k === 13) { // MONSTER MOVIE: the rubber suit, with a zip up the front that does not quite close
    g.fillStyle = '#5aa84f'; g.beginPath(); g.moveTo(26, 166); g.quadraticCurveTo(10, 90, 36, 44); g.quadraticCurveTo(70, 2, 104, 44); g.quadraticCurveTo(130, 90, 114, 166); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3f8a3a'; for (const [x, y] of [[40, 30], [70, 8], [100, 30]]) { g.beginPath(); g.moveTo(x - 10, y + 12); g.lineTo(x, y - 8); g.lineTo(x + 10, y + 12); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = '#fffaf0'; for (const x of [52, 88]) { g.beginPath(); g.arc(x, 58, 12, 0, 7); g.fill(); g.stroke(); } g.fillStyle = INK; for (const x of [54, 86]) { g.beginPath(); g.arc(x, 60, 5, 0, 7); g.fill(); }
    g.fillStyle = '#7a1f2a'; g.beginPath(); g.moveTo(44, 84); g.lineTo(96, 84); g.lineTo(88, 104); g.lineTo(52, 104); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fffaf0'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(48 + i * 12, 84); g.lineTo(54 + i * 12, 94); g.lineTo(60 + i * 12, 84); g.closePath(); g.fill(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(70, 108); g.lineTo(70, 164); g.stroke(); for (let y = 114; y < 164; y += 10) { g.beginPath(); g.moveTo(64, y); g.lineTo(76, y); g.stroke(); } g.lineWidth = 6;
  } else if (k === 14) { // LIGHT FINGERS: a guest at the gala. Everybody wears the same mask
    g.fillStyle = '#3a3050'; g.beginPath(); g.ellipse(70, 112, 40, 52, 0, 0, 7); g.fill(); g.stroke();
    box(50, 28, 40, 34, '#17121f'); box(38, 58, 64, 10, '#17121f'); g.fillStyle = '#d9463b'; g.fillRect(50, 50, 40, 8);
    g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(40, 92); g.quadraticCurveTo(70, 76, 100, 92); g.quadraticCurveTo(96, 112, 70, 104); g.quadraticCurveTo(44, 112, 40, 92); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; for (const x of [56, 84]) { g.beginPath(); g.ellipse(x, 94, 6, 4, 0, 0, 7); g.fill(); }
    g.fillStyle = '#d9463b'; g.beginPath(); g.moveTo(70, 128); g.lineTo(56, 120); g.lineTo(56, 136); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(70, 128); g.lineTo(84, 120); g.lineTo(84, 136); g.closePath(); g.fill(); g.stroke();
  } else if (k === 15) { // RAT IN THE CASINO: a stack of chips
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#d9463b', '#fffaf0', '#4a8fd1', '#fffaf0', '#f0c22a'][i]; g.beginPath(); g.ellipse(70, 156 - i * 14, 40, 13, 0, 0, 7); g.fill(); g.stroke(); }
  } else if (k === 16) { // somebody who has been tagged, flat on the floor
    g.fillStyle = '#9a9aa6'; g.beginPath(); g.ellipse(70, 148, 62, 20, 0, 0, 7); g.fill(); g.stroke(); g.lineWidth = 5; for (const x of [50, 86]) { g.beginPath(); g.moveTo(x - 7, 138); g.lineTo(x + 7, 152); g.moveTo(x + 7, 138); g.lineTo(x - 7, 152); g.stroke(); } g.lineWidth = 6;
  } else if (k === 12) { // a scrap of a cue card, dropped by the Intern
    g.save(); g.translate(70, 150); g.rotate(-0.25); box(-46, -22, 92, 40, CREAM); g.lineWidth = 4; g.beginPath(); g.moveTo(-34, -8); g.lineTo(30, -8); g.moveTo(-34, 4); g.lineTo(12, 4); g.stroke();
    g.strokeStyle = '#d9463b'; g.beginPath(); g.moveTo(-34, 14); g.lineTo(20, 14); g.stroke(); g.restore();
  } else { // Golden Soup on a team-colored stand
    box(30, 140, 80, 24, TEAM_COL[k === 11 ? 1 : 0]);
    g.fillStyle = 'rgba(255,224,138,.5)'; g.beginPath(); g.arc(70, 96, 62, 0, 7); g.fill();
    box(40, 70, 60, 70, '#f0c22a'); box(40, 90, 60, 26, CREAM);
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(70, 70, 30, 9, 0, 0, 7); g.fill(); g.stroke();
  }
}

// GHOST IN THE MACHINE ROOM's scares (playtest 3: "make getting got by the ghost scary"). A face that fills the
// screen, and a pale shape for the half second the ghost lets you see it. g is any 2D canvas context.
export function drawScary(g, cx, cy, r, t) {
  const j = (k) => Math.sin(t * 37 + k * 2.3) * r * 0.03;
  g.save(); g.translate(cx + j(1), cy + j(2));
  g.fillStyle = '#e9e4f2'; g.strokeStyle = '#120a1e'; g.lineWidth = Math.max(3, r * 0.04);
  g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, w = 1 + Math.sin(a * 5 + t * 9) * 0.04 + (Math.sin(a) > 0.2 ? 0.18 * Math.sin(a) : 0); const x = Math.cos(a) * r * 0.78 * w, y = Math.sin(a) * r * w; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#120a1e';
  for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * r * 0.3 + j(3 + d), -r * 0.22, r * 0.17, r * 0.26, d * 0.25, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(j(6), r * 0.42, r * 0.2, r * 0.42 + Math.sin(t * 23) * r * 0.05, 0, 0, 7); g.fill(); // the mouth, much too long
  g.fillStyle = '#ff2a2a'; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * r * 0.3 + j(7 + d), -r * 0.2, r * 0.035, 0, 7); g.fill(); }
  g.restore();
}
let sheetPic = null;
export function ghostSheet() {
  if (sheetPic) return sheetPic;
  const c = document.createElement('canvas'); c.width = 140; c.height = 170; const g = c.getContext('2d');
  g.fillStyle = 'rgba(233,228,242,.92)'; g.strokeStyle = '#120a1e'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(22, 168); g.lineTo(22, 70); g.bezierCurveTo(22, 4, 118, 4, 118, 70); g.lineTo(118, 168); for (let i = 0; i < 5; i++) g.lineTo(118 - (i + 0.5) * 19.2, 150 + (i % 2) * 18); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#120a1e'; g.beginPath(); g.ellipse(52, 64, 11, 17, 0, 0, 7); g.ellipse(88, 64, 11, 17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(70, 104, 10, 18, 0, 0, 7); g.fill();
  sheetPic = c; return c;
}

// Keys held on a keyboard, for anyone playing from a laptop.
function keyboard(cleanups, onDown) {
  const held = {};
  const dn = (e) => { if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!held[k]) { held[k] = true; if (onDown) onDown(k); } if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault(); };
  const up = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; held[k] = false; };
  addEventListener('keydown', dn); addEventListener('keyup', up);
  cleanups.push(() => { removeEventListener('keydown', dn); removeEventListener('keyup', up); });
  return held;
}
export const padKeys = keyboard;

export function fpScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, startTimerBar, isPaused, unlock, myColor } = env, synth = env.synth || (() => {});
  OPS.useMap(v.map);
  const ME = v.me, dur = v.duration || 80000, gun = v.mode === 'gun', prop = v.mode === 'prop', team = v.team || null, horror = !!v.horror;
  let prints = [], scareT = 0, flickT = 0, nextBeat = 0, nextWhisper = performance.now() + 9000, glimpse = -1;
  if (/[?&](bench|local)\b/.test(location.search)) window.__fp = { scare: () => scareT, prints: () => prints.length, glimpse: () => glimpse, cmp: () => cmp, dyn: () => dyn.length }; // test hooks
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight;
  if (v.chars && v.hats) setHats(Object.fromEntries(v.chars.map((c, i) => [c, v.hats[i]])));
  const VH = land ? ch : Math.round(ch * 0.6), COLW = 3, NC = Math.ceil(cw / COLW), zb = new Float32Array(NC), PK = Math.tan(OPS.FOV / 2);
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv', 'aria-label': 'Left side moves, right side looks' + (v.btn ? ', the red button is ' + v.btn : '') });
  const g = cvs.getContext('2d');
  setFrame(0, { characters: CHARACTERS, players: [] });
  const pic = (fn) => { const c = document.createElement('canvas'); c.width = 140; c.height = 170; fn(c.getContext('2d')); return c; };
  const spr = v.chars.map((cid) => pic((c) => { const old = useCtx(c); try { drawBlob(70, 160, 104, cid, {}); } catch (e) {} useCtx(old); }));
  const propSpr = {}; const propOf = (k) => propSpr[k] || (propSpr[k] = pic((c) => paintProp(c, k)));
  const st = { x: v.spawn[0], y: v.spawn[1], a: v.spawn[2] || 0, hp: 100, dead: 0, sp: v.sp || 0, inv: 0, carry: 0, look: v.look || 0 };
  const oth = v.names.map(() => ({ x: 0, y: 0, tx: 0, ty: 0, hp: 100, dead: 1, inv: 0, seen: false, fire: 0, look: 0, carry: 0, glow: 0 }));
  const things = (v.things || []).map((a) => ({ x: a[0], y: a[1], k: a[2], gone: false }));
  let ovData = v.ov0 || null;
  let dyn = [], score = v.k0 == null ? 0 : v.k0, left = dur, feed = [], msg = v.msg || '', cmp = null, meter = null, black = !!v.black, frozen = false, lockOn = false, jamUntil = 0;
  let hitT = 0, hurt = 0, flashT = 0, lastFire = 0, sent = 0, hit = -1, hitThing = -1, shots = 0, b2n = 0, last = performance.now(), raf = 0, onTarget = false, walk = 0, deadFor = 0, lastBuzz = 0;
  const touch = { move: null, look: null, fire: null }, KEYS = ['move', 'look', 'fire'];
  const py = land ? ch - 70 : VH + (ch - VH) / 2, fireX = cw * (land ? 0.84 : 0.75), FIRE_R = 50;
  const scX = land ? fireX - 104 : cw * 0.5, scY = land ? py + 10 : py - Math.min(62, (ch - VH) / 2 - 34), SC_R = 30, ZOOM = 2.3, COOL = v.cd || OPS.COOLDOWN;
  let wantFire = false, scoped = false, zk = 0;
  const rb = v.ready ? { x: cw / 2 - 84, y: 34, w: 168, h: 40 } : null; let rdy = false;
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const report = (extra) => { sent = performance.now(); send({ type: 'ops', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, a: Math.round(st.a * 100) / 100, sp: st.sp, sh: shots, hit: hit < 0 ? undefined : hit, th: hitThing < 0 ? undefined : hitThing, b2: b2n, ...(extra || {}) }); hit = -1; hitThing = -1; };
  const press2 = () => { if (!v.btn2) return; if (v.btn2 === 'SCOPE') { scoped = !scoped; snd('tap'); buzz(15); } else { b2n++; snd('tap'); buzz(20); report(); } };
  const pressMain = () => { if (!v.btn) return; if (gun) wantFire = true; else { snd('tap'); buzz(20); report({ b1: 1 }); } };
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    if (rb && !rdy && x > rb.x && x < rb.x + rb.w && y > rb.y - 6 && y < rb.y + rb.h + 6) { rdy = true; snd('ok'); buzz(30); report({ rdy: 1 }); return; }
    if (v.btn2 && Math.hypot(x - scX, y - scY) < SC_R + 8) return press2();
    let side = x < cw / 2 ? 'move' : 'look';
    if (side === 'look' && v.btn && Math.hypot(x - fireX, y - py) < FIRE_R + 12) { side = 'fire'; pressMain(); }
    if (!touch[side]) touch[side] = { id: e.pointerId, x0: x, y0: y, x, y, px: x };
  });
  cvs.addEventListener('pointermove', (e) => { const [x, y] = pos(e); for (const k of KEYS) if (touch[k] && touch[k].id === e.pointerId) { touch[k].x = x; touch[k].y = y; } });
  const up = (e) => { for (const k of KEYS) if (touch[k] && touch[k].id === e.pointerId) touch[k] = null; };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  const held = keyboard(cleanups, (k) => { if (k === ' ') pressMain(); if (k === 'f' || k === 'Shift') press2(); if (k === 'Enter' && rb && !rdy) { rdy = true; snd('ok'); report({ rdy: 1 }); } });

  onMg((m) => {
    if (m.p) m.p.forEach((a, i) => {
      const x = a[0] / 100, y = a[1] / 100, hp = a[3], fl = a[4];
      if (i === ME) {
        if (hp < st.hp) { hurt = 1; snd('hurt'); buzz(60); }
        if ((fl & 1) && !st.dead) { deadFor = 0; snd('crash'); buzz([120, 60, 200]); }
        if (a[5] !== st.sp) { st.sp = a[5]; st.x = x; st.y = y; st.a = a[2] / 100; snd('respawn'); }
        st.hp = hp; st.dead = fl & 1; st.inv = fl & 2; st.carry = fl & 8; lockOn = !!(fl & 16); st.look = a[6] || 0;
      } else { const o = oth[i]; o.tx = x; o.ty = y; o.hp = hp; o.dead = fl & 1; o.inv = fl & 2; o.carry = fl & 8; o.glow = fl & 32; o.look = a[6] || 0; if (fl & 4) o.fire = 1; if (!o.seen || o.dead || Math.hypot(o.x - x, o.y - y) > 3) { o.x = x; o.y = y; o.seen = true; } }
    });
    if (m.k !== undefined) { if (typeof m.k === 'number' && m.k > score) { snd('frag'); flash('#ffe08a'); } score = m.k; }
    if (m.l != null) left = m.l;
    if (m.p) { feed = m.f || []; msg = m.msg || ''; cmp = m.cmp || null; meter = m.mt == null ? null : m.mt; black = !!m.bl; frozen = !!m.fz; dyn = m.t || []; prints = m.fp || []; glimpse = m.gl == null ? -1 : m.gl; } // only a full update carries these
    if (m.scare) { scareT = 1.6; synth('scream'); buzz([300, 60, 400]); flash('#d9463b'); }
    if (m.g) for (const i of m.g) if (things[i]) things[i].gone = true;
    if (m.dr != null && !!m.dr !== OPS.doorsOpen()) { OPS.setDoors(m.dr); snd('land'); }
    if (m.jam) jamUntil = performance.now() + m.jam;
    if (m.ov !== undefined) ovData = m.ov;
    if (m.bz) buzz(m.bz); if (m.fl) flash(m.fl); if (m.sn) snd(m.sn);
  });

  const text = (s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const halt = isPaused() || left <= 0;
    let moving = false;
    if (!st.dead && !halt) {
      for (const k of ['look', 'fire']) if (touch[k]) { st.a += (touch[k].x - touch[k].px) * 0.0085 / (1 + (ZOOM - 1) * zk); touch[k].px = touch[k].x; }
      st.a += ((held.ArrowRight || held.e ? 1 : 0) - (held.ArrowLeft || held.q ? 1 : 0)) * 2.6 * dt / (1 + (ZOOM - 1) * zk);
      let fx = (held.d ? 1 : 0) - (held.a ? 1 : 0), fy = (held.s || held.ArrowDown ? 1 : 0) - (held.w || held.ArrowUp ? 1 : 0);
      if (touch.move) { fx = Math.max(-1, Math.min(1, (touch.move.x - touch.move.x0) / 46)); fy = Math.max(-1, Math.min(1, (touch.move.y - touch.move.y0) / 46)); }
      if ((fx || fy) && !frozen && !lockOn) {
        const fwd = -fy, c = Math.cos(st.a), s = Math.sin(st.a), sp = OPS.MOVE * (v.speed || 1) * dt * (scoped ? 0.55 : 1) * (st.carry ? 0.8 : 1);
        const nx = st.x + (c * fwd - s * fx) * sp, ny = st.y + (s * fwd + c * fx) * sp;
        if (!OPS.blocked(nx, st.y)) st.x = nx; if (!OPS.blocked(st.x, ny)) st.y = ny;
        moving = Math.abs(fx) + Math.abs(fy) > 0.15; if (moving) walk += dt * 11;
      }
      // the crosshair goes red on something you can shoot. FIRE shoots, and a held button keeps shooting
      let best = -1, bestThing = -1, bd = 99;
      if (gun && !st.carry) {
        oth.forEach((o, i) => { if (i === ME || !o.seen || o.dead || o.inv) return; if (team ? team[i] === team[ME] : v.aim === 'props' && !o.look) return; const d = OPS.aimedAt(st, o); if (d && d < bd) { bd = d; best = i; } });
        if (v.aim === 'props') things.forEach((th, i) => { if (th.gone) return; const d = OPS.aimedAt(st, th); if (d && d < bd) { bd = d; bestThing = i; best = -1; } });
      }
      onTarget = best >= 0 || bestThing >= 0;
      if (gun && !st.carry && !frozen && (touch.fire || held[' '] || wantFire) && now - lastFire > COOL && now > jamUntil) { lastFire = now; flashT = 1; shots++; hit = best; hitThing = bestThing; snd(v.skin ? 'squeak' : 'shoot', 0.95 + Math.random() * 0.1, 0.7); buzz(onTarget ? 25 : 10); if (onTarget) hitT = 1; wantFire = false; report(); }
      if (!gun || st.carry || now < jamUntil) wantFire = false;
    }
    if (st.dead) { deadFor += dt; wantFire = false; scoped = false; }
    zk += ((scoped ? 1 : 0) - zk) * Math.min(1, dt * 12); if (Math.abs((scoped ? 1 : 0) - zk) < 0.004) zk = scoped ? 1 : 0;
    const zm = 1 + (ZOOM - 1) * zk, pk = PK / zm;
    if (now - sent > 140 && !halt) report();
    for (const o of oth) { o.x += (o.tx - o.x) * Math.min(1, dt * 11); o.y += (o.ty - o.y) * Math.min(1, dt * 11); if (o.fire > 0) o.fire -= dt * 5; }
    // ---- the room
    const mid = VH / 2 + (moving ? Math.sin(walk) * 3 : 0), outdoors = v.map === 'maze';
    g.fillStyle = outdoors ? '#8fd0f0' : '#3a2166'; g.fillRect(0, 0, cw, mid); g.fillStyle = outdoors ? '#d8c690' : '#e9d9b4'; g.fillRect(0, mid, cw, VH - mid);
    g.fillStyle = 'rgba(42,22,12,.13)'; for (let i = 1; i < 6; i++) g.fillRect(0, mid + (VH - mid) * (1 - i / 6) * 0.5, cw, 2);
    for (let c = 0; c < NC; c++) {
      const ang = st.a + Math.atan(((c + 0.5) / NC * 2 - 1) * pk), r = OPS.ray(st.x, st.y, ang), dist = Math.max(0.05, r.d * Math.cos(ang - st.a));
      zb[c] = dist;
      const h = Math.min(VH * 6, VH / dist * 0.95 * zm), y0 = mid - h / 2, edge = r.frac < 0.035 || r.frac > 0.965, lw = Math.max(2, h * 0.02), col = WALL[r.type] || WALL[1];
      g.fillStyle = edge ? INK : col[r.side]; g.fillRect(c * COLW, y0, COLW, h);
      if (!edge && r.type === 2 && Math.abs(r.frac - 0.5) < 0.03) { g.fillStyle = INK; g.fillRect(c * COLW, y0, COLW, h); }
      if (!edge && (r.type === 3 || r.type === 9) && Math.floor(r.frac * 8) % 2) { g.fillStyle = r.type === 9 ? 'rgba(42,22,12,.55)' : 'rgba(60,5,15,.25)'; g.fillRect(c * COLW, y0, COLW, h); }
      if (!edge && r.type === 7 && Math.floor(r.frac * 6 + r.side) % 2) { g.fillStyle = 'rgba(20,60,20,.2)'; g.fillRect(c * COLW, y0, COLW, h); }
      g.fillStyle = INK; g.fillRect(c * COLW, y0, COLW, lw); g.fillRect(c * COLW, y0 + h - lw, COLW, lw);
    }
    // ---- footprints on the floor (CATCH THE INTERN): darker the fresher, gone after nine seconds
    for (const q of prints) {
      const dx = q[0] / 100 - st.x, dy = q[1] / 100 - st.y, depth = dx * Math.cos(st.a) + dy * Math.sin(st.a); if (depth < 0.25) continue;
      const lat = -dx * Math.sin(st.a) + dy * Math.cos(st.a), sx = cw / 2 + lat / depth * (cw / 2) / pk, cc = Math.floor(sx / COLW); if (cc < 0 || cc >= NC || depth >= zb[cc]) continue;
      const fy = mid + VH / depth * 0.475 * zm, sz = Math.max(2, VH / depth * 0.06 * zm), fade = Math.max(0, 1 - q[3] / 90);
      g.fillStyle = `rgba(60,34,12,${0.25 + 0.6 * fade})`; g.beginPath(); g.ellipse(sx, fy, sz, sz * 0.4, 0, 0, 7); g.fill();
      if (q[3] < 15) { g.strokeStyle = 'rgba(255,224,138,.8)'; g.lineWidth = 2; g.stroke(); }
    }
    // ---- everything standing in the room, far things first
    const vis = [], see = (x, y, o) => { const dx = x - st.x, dy = y - st.y, depth = dx * Math.cos(st.a) + dy * Math.sin(st.a); if (depth > 0.15) vis.push([depth, -dx * Math.sin(st.a) + dy * Math.cos(st.a), o]); };
    oth.forEach((o, i) => { if (i !== ME && o.seen && !o.dead) see(o.x, o.y, { img: o.look ? propOf(o.look) : spr[i], hk: o.look ? PROP_H[o.look] : 1, pl: o, i }); });
    if (horror && glimpse >= 0 && oth[glimpse] && Math.random() < 0.7) see(oth[glimpse].tx, oth[glimpse].ty, { img: ghostSheet(), hk: 1.1 }); // the ghost lets you see it, for a moment
    things.forEach((th) => { if (!th.gone) see(th.x, th.y, { img: propOf(th.k), hk: PROP_H[th.k] || 0.6 }); });
    for (const a of dyn) see(a[0] / 100, a[1] / 100, { img: propOf(a[2]), hk: PROP_H[a[2]] || 0.6, shine: true });
    vis.sort((a, b) => b[0] - a[0]);
    for (const [depth, lat, o] of vis) {
      const sx = cw / 2 + lat / depth * (cw / 2) / pk, full = VH / depth * 0.74 * zm, sh = full * o.hk, sw = sh * 140 / 170, x0 = sx - sw / 2, y0 = mid + VH / depth * 0.475 * zm - sh, pl = o.pl;
      const wig = pl && pl.glow ? Math.sin(now / 40) * sw * 0.08 : 0;
      let shown = false;
      g.globalAlpha = pl && pl.inv ? 0.45 + 0.3 * Math.sin(now / 60) : 1;
      for (let c = Math.max(0, Math.floor(x0 / COLW)); c < Math.min(NC, Math.ceil((x0 + sw) / COLW)); c++) {
        if (depth >= zb[c]) continue;
        const u = (c * COLW - x0) / sw; if (u < 0 || u >= 1) continue;
        g.drawImage(o.img, u * 140, 0, Math.max(1, COLW / sw * 140), 170, c * COLW + wig, y0, COLW, sh); shown = true;
      }
      g.globalAlpha = 1;
      const cc = Math.floor(sx / COLW);
      if (!shown || cc < 0 || cc >= NC || depth >= zb[cc]) continue;
      if (o.shine || (pl && pl.glow)) { g.strokeStyle = '#ffe08a'; g.lineWidth = 3; for (let q = 0; q < 4; q++) { const an = now / 300 + q * 1.57, rr = sw * 0.75; g.beginPath(); g.moveTo(sx + Math.cos(an) * rr, y0 + sh / 2 + Math.sin(an) * rr); g.lineTo(sx + Math.cos(an) * rr * 1.25, y0 + sh / 2 + Math.sin(an) * rr * 1.25); g.stroke(); } }
      if (!pl || pl.look) continue;
      if (pl.fire > 0) { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(sx, y0 + sh * 0.55, sh * 0.16 * pl.fire, 0, 7); g.fill(); }
      if (pl.carry) { const s2 = Math.max(16, sh * 0.34); g.drawImage(propOf(team ? 10 + (1 - team[o.i]) : 10), sx - s2 * 0.41, y0 - s2 - 16, s2 * 0.82, s2); }
      text(v.names[o.i], sx, y0 - 10, Math.max(9, Math.min(15, sh * 0.16)), team ? (team[o.i] ? '#a9c0ff' : '#ffb0a0') : CREAM, 'center', 3);
      if (gun) { const bw = Math.max(18, sw * 0.7); g.fillStyle = INK; g.fillRect(sx - bw / 2 - 1, y0 - 7, bw + 2, 5); g.fillStyle = pl.hp > 40 ? '#5bb04a' : '#d9463b'; g.fillRect(sx - bw / 2, y0 - 6, bw * pl.hp / 100, 3); }
    }
    // ---- what you are holding
    const kick = flashT * 14; if (flashT > 0) flashT = Math.max(0, flashT - dt * 6);
    if (!st.dead && gun && !st.carry) {
      const gx = cw / 2 + cw * 0.2 * (1 - zk) + (moving ? Math.cos(walk * 0.5) * 5 : 0), gy = VH + 22 + kick + (moving ? Math.abs(Math.sin(walk * 0.5)) * 6 : 0);
      const tx = cw / 2, ty = VH / 2, far = Math.hypot(tx - gx, ty - gy), L = VH * (0.3 - 0.06 * zk);
      g.save(); g.beginPath(); g.rect(0, 0, cw, VH); g.clip();
      g.translate(gx, gy); g.rotate(Math.atan2(ty - gy, tx - gx) + Math.PI / 2);
      if (flashT > 0.3) { g.strokeStyle = '#ffe08a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -L - 10); g.lineTo(0, -far); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -L - 14, 16 * flashT, 0, 7); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      if (v.skin) { // a rare night: a rubber chicken. It shoots exactly the same
        const sq = flashT > 0.3 ? 0.85 : 1;
        g.fillStyle = '#ffd83a'; g.beginPath(); g.ellipse(0, -L * 0.45, 26, L * 0.55 * sq, 0, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, -L * 0.98, 15, 18, 0, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#e8553a'; g.beginPath(); g.moveTo(-6, -L * 0.98 - 16); g.lineTo(0, -L * 0.98 - 30); g.lineTo(6, -L * 0.98 - 16); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(-6, -L - 12); g.lineTo(0, -L - 26 - (flashT > 0.3 ? 8 : 0)); g.lineTo(6, -L - 12); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(-6, -L * 0.98 - 3, 3, 0, 7); g.arc(6, -L * 0.98 - 3, 3, 0, 7); g.fill();
      } else {
      g.fillStyle = now < jamUntil ? '#8a8a96' : myColor();
      g.beginPath(); g.moveTo(-36, 16); g.lineTo(-13, -L); g.lineTo(13, -L); g.lineTo(36, 16); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = CREAM; g.fillRect(-9, -L - 14, 18, 16); g.strokeRect(-9, -L - 14, 18, 16);
      }
      g.restore();
      if (zk > 0.02) {
        const R = Math.min(cw, VH) * 0.46;
        g.fillStyle = `rgba(20,8,30,${0.86 * zk})`; g.beginPath(); g.rect(0, 0, cw, VH); g.arc(cw / 2, VH / 2, R, 0, Math.PI * 2, true); g.fill('evenodd');
        g.globalAlpha = zk; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(cw / 2, VH / 2, R, 0, 7); g.stroke(); g.globalAlpha = 1;
      }
      g.strokeStyle = onTarget ? '#ff5a4a' : CREAM; g.lineWidth = onTarget ? 4 : 2.5; g.beginPath(); g.arc(cw / 2, VH / 2, onTarget ? 13 : 9, 0, 7); g.moveTo(cw / 2 - 18, VH / 2); g.lineTo(cw / 2 - 6, VH / 2); g.moveTo(cw / 2 + 6, VH / 2); g.lineTo(cw / 2 + 18, VH / 2); g.stroke();
      if (now < jamUntil) text('JAMMED', cw / 2, VH / 2 + 44, 18, '#ff9a8a');
    }
    if (st.carry && !st.dead) { const s2 = VH * 0.3; g.drawImage(propOf(team ? 10 + (1 - team[ME]) : 10), cw / 2 - s2 * 0.41, VH - s2 * 0.8 + (moving ? Math.abs(Math.sin(walk * 0.5)) * 6 : 0), s2 * 0.82, s2); }
    if (prop && st.look && !st.dead) { // a hider sees which prop they are, small, in the corner
      const s2 = Math.min(120, VH * 0.3); g.fillStyle = 'rgba(20,8,30,.55)'; g.fillRect(cw - s2 - 14, VH - s2 - 34, s2 + 8, s2 + 28);
      g.drawImage(propOf(st.look), cw - s2 - 10 + s2 * 0.09, VH - s2 - 30, s2 * 0.82, s2);
      text(lockOn ? 'LOCKED' : 'YOU', cw - s2 / 2 - 10, VH - 12, 14, lockOn ? '#ffe08a' : CREAM);
    }
    if (hitT > 0) { const r = 14 + (1 - hitT) * 10; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(cw / 2 + a * r, VH / 2 + b * r); g.lineTo(cw / 2 + a * (r + 9), VH / 2 + b * (r + 9)); } g.stroke(); hitT = Math.max(0, hitT - dt * 5); }
    if (hurt > 0) { g.fillStyle = `rgba(217,70,59,${0.45 * hurt})`; g.fillRect(0, 0, cw, VH); hurt = Math.max(0, hurt - dt * 2.5); }
    if (horror) { // the machine room with the lights half dead: a torch in the middle, dark at the edges, flickers, a heartbeat
      const near = meter != null && meter < 10;
      const vg = g.createRadialGradient(cw / 2, VH * 0.55, Math.min(cw, VH) * 0.12, cw / 2, VH * 0.55, Math.max(cw, VH) * 0.62); vg.addColorStop(0, 'rgba(8,4,20,.15)'); vg.addColorStop(1, 'rgba(8,4,20,.93)'); g.fillStyle = vg; g.fillRect(0, 0, cw, VH);
      if (flickT <= 0 && !(env.isCalm && env.isCalm()) && Math.random() < (near ? 0.03 : 0.004)) { flickT = 0.06 + Math.random() * (near ? 0.25 : 0.12); if (near) synth('buzz'); }
      if (flickT > 0) { flickT -= dt; g.fillStyle = 'rgba(4,2,10,.92)'; g.fillRect(0, 0, cw, VH); }
      if (near) { g.fillStyle = `rgba(120,0,20,${0.08 + 0.12 * Math.max(0, 1 - meter / 10)})`; g.fillRect(0, 0, cw, VH); for (let q = 0; q < 40; q++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; g.fillRect(Math.random() * cw, Math.random() * VH, 2 + Math.random() * 30, 2); } }
      if (near && now > nextBeat && !halt) { nextBeat = now + 260 + meter * 75; synth('heart'); buzz(20); }
      if (now > nextWhisper && !halt) { nextWhisper = now + 11000 + Math.random() * 12000; synth('whisper'); }
    }
    if (black) { g.fillStyle = '#160c2b'; g.fillRect(0, 0, cw, VH); }
    if (v.ov && !st.dead && !black) drawOverlay(g, v.ov, ovData, cw, VH, now, propOf); // what you are carrying
    // ---- HUD: score, clock, where to go, how close
    if (team) { g.fillStyle = TEAM_COL[team[ME]]; g.fillRect(0, 0, cw, 6); }
    text(`${v.score || 'SCORE'} ${score}`, 10, 26, 18, CREAM, 'left');
    text(String(Math.max(0, Math.ceil(left / 1000))), cw - 10, 26, 18, CREAM, 'right');
    feed.slice(-2).forEach((f, i) => text(f, cw / 2, (rb ? rb.y + rb.h + 16 : 20) + i * 15, 12, CREAM, 'center', 3)); // under the READY box while it is up
    if (cmp && !st.dead && !black) { // an arrow that points at where you should be going
      const rel = OPS.wrap(Math.atan2(cmp[1] - st.y, cmp[0] - st.x) - st.a), cy = rb ? 134 : 64;
      g.save(); g.translate(cw / 2, cy); g.rotate(rel); g.fillStyle = '#ffe08a'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -20); g.lineTo(14, 12); g.lineTo(0, 5); g.lineTo(-14, 12); g.closePath(); g.fill(); g.stroke(); g.restore();
      text(`${cmp[2] || ''} ${Math.round(Math.hypot(cmp[0] - st.x, cmp[1] - st.y) * 2)} m`, cw / 2, cy + 34, 14, '#ffe08a');
    }
    if (meter != null && !st.dead && !black) {
      const hot = meter < 6, cy = (rb ? 146 : 76) + (cmp ? 74 : 0); // under the arrow and its words when there is one
      text(meter + ' m', cw / 2, cy, 40, hot ? '#ff7a5a' : meter < 14 ? '#ffe08a' : '#a9c0ff', 'center', 7);
      if (hot && now - lastBuzz > 500) { lastBuzz = now; buzz(30); }
    }
    if (msg) text(msg, cw / 2, black ? VH * 0.5 : meter != null && !st.dead ? Math.max(VH * 0.34, (rb ? 146 : 76) + (cmp ? 74 : 0) + 38) : VH * 0.34, black ? 24 : 20, '#ffe08a', 'center', 5);
    if (scareT > 0) {
      const a = 1.6 - scareT; scareT -= dt;
      g.fillStyle = '#05020a'; g.fillRect(0, 0, cw, VH);
      if (a < 0.9) { const k = Math.min(1, a / 0.18), R = Math.min(cw, VH) * (0.15 + 0.75 * k); drawScary(g, cw / 2, VH / 2, R, now / 1000); }
      else { for (let q = 0; q < 160; q++) { g.fillStyle = `rgba(${150 + Math.random() * 105},${Math.random() * 40},${Math.random() * 40},${Math.random()})`; g.fillRect(Math.random() * cw, Math.random() * VH, 3 + Math.random() * 60, 2 + Math.random() * 3); } text('TAXED', cw / 2, VH / 2, 44, '#ff5a4a', 'center', 7); text('back to the door', cw / 2, VH / 2 + 34, 16, CREAM); }
    }
    if (gun) { g.fillStyle = INK; g.fillRect(10, VH - 24, 124, 14); g.fillStyle = st.hp > 40 ? '#5bb04a' : '#d9463b'; g.fillRect(12, VH - 22, 120 * st.hp / 100, 10); }
    if (rb) { g.fillStyle = rdy ? '#5bb04a' : CREAM; g.strokeStyle = INK; g.lineWidth = 4; g.fillRect(rb.x, rb.y, rb.w, rb.h); g.strokeRect(rb.x, rb.y, rb.w, rb.h); g.fillStyle = rdy ? '#fff' : INK; g.font = '20px VCR, monospace'; g.textAlign = 'center'; g.fillText(rdy ? 'READY!' : 'TAP: READY', cw / 2, rb.y + 27); }
    if (st.dead || left <= 0) {
      g.fillStyle = 'rgba(20,8,30,.7)'; g.fillRect(0, 0, cw, VH);
      text(left <= 0 ? 'TIME!' : 'SPLAT!', cw / 2, VH / 2 - 6, 40);
      if (left > 0) text('back in a moment', cw / 2, VH / 2 + 26, 16);
    }
    // ---- thumbs
    if (!land) { g.fillStyle = '#2a1b52'; g.fillRect(0, VH, cw, ch - VH); g.fillStyle = INK; g.fillRect(0, VH - 2, cw, 5); }
    { // the move stick
      const t = touch.move; g.globalAlpha = land ? 0.45 : 1; g.strokeStyle = CREAM; g.lineWidth = 4; g.fillStyle = 'rgba(255,244,214,.12)';
      g.beginPath(); g.arc(cw * 0.25, py, 48, 0, 7); g.fill(); g.stroke();
      const kx = t ? Math.max(-40, Math.min(40, t.x - t.x0)) : 0, ky = t ? Math.max(-40, Math.min(40, t.y - t.y0)) : 0;
      g.fillStyle = lockOn || frozen ? '#8a8a96' : t ? '#ffe08a' : CREAM; g.beginPath(); g.arc(cw * 0.25 + kx, py + ky, 22, 0, 7); g.fill(); g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('MOVE', cw * 0.25, py + 72 > ch - 4 ? py - 58 : py + 72); g.globalAlpha = 1;
    }
    g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('< DRAG TO LOOK >', cw * 0.75, py + 80 > ch - 4 ? py - 64 : py + 80);
    if (v.btn) { // the red button: FIRE for anyone with a blaster, LOCK for a hider
      const t = touch.fire, on = gun ? !!t || now - lastFire < 90 : lockOn, kx = t ? Math.max(-14, Math.min(14, (t.x - t.x0) * 0.3)) : 0, dull = gun && (st.carry || now < jamUntil);
      g.globalAlpha = land ? 0.7 : 1; g.lineWidth = 5; g.strokeStyle = INK;
      g.fillStyle = '#8f2b22'; g.beginPath(); g.arc(fireX + kx, py + 6, FIRE_R, 0, 7); g.fill(); g.stroke();
      g.fillStyle = dull ? '#a8736a' : on ? '#ff8a70' : '#e8553a'; g.beginPath(); g.arc(fireX + kx, py + (on ? 4 : 0), FIRE_R, 0, 7); g.fill(); g.stroke();
      g.fillStyle = CREAM; g.font = '20px VCR, monospace'; g.fillText(prop ? (lockOn ? 'UNLOCK' : 'LOCK') : v.btn, fireX + kx, py + (on ? 11 : 7)); g.globalAlpha = 1;
    }
    if (v.btn2) { // the blue button
      g.globalAlpha = land ? 0.7 : 1; g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = scoped ? '#ffe08a' : '#4a6fd1'; g.beginPath(); g.arc(scX, scY, SC_R, 0, 7); g.fill(); g.stroke();
      g.fillStyle = scoped ? INK : CREAM; g.font = '11px VCR, monospace'; g.fillText(v.btn2, scX, scY + 4); g.globalAlpha = 1;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(raf));
  startTimerBar(dur);
  main.append(cvs);
}

// The room from above, for the player everyone else is hunting. A thumb stick anywhere on the screen, and one button.
export function mapScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, startTimerBar, isPaused, unlock } = env;
  OPS.useMap(v.map);
  const ME = v.me, dur = v.duration || 80000;
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight;
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv', 'aria-label': 'A map of the maze. Drag anywhere to run' + (v.btn ? '. The red button is ' + v.btn : '') });
  const g = cvs.getContext('2d');
  setFrame(0, { characters: CHARACTERS, players: [] });
  if (v.chars && v.hats) setHats(Object.fromEntries(v.chars.map((c, i) => [c, v.hats[i]])));
  const spr = v.chars.map((cid) => { const c = document.createElement('canvas'); c.width = 140; c.height = 170; const old = useCtx(c.getContext('2d')); try { drawBlob(70, 160, 104, cid, {}); } catch (e) {} useCtx(old); return c; });
  const mapH = land ? ch - 8 : Math.round(ch * 0.58), mapW = land ? cw * 0.62 : cw, cs = Math.min(mapW / OPS.MW, (mapH - 34) / OPS.MH), mx = (mapW - cs * OPS.MW) / 2, my = 34 + (mapH - 34 - cs * OPS.MH) / 2;
  const st = { x: v.spawn[0], y: v.spawn[1], a: 0, sp: v.sp || 0, inv: 0 };
  const oth = v.names.map(() => ({ x: 0, y: 0, tx: 0, ty: 0, seen: false }));
  const bx = land ? cw * 0.82 : cw * 0.76, by = land ? ch * 0.62 : mapH + (ch - mapH) * 0.52, BR = Math.min(62, cw * 0.17);
  let stick = null, score = v.k0 == null ? '' : v.k0, left = dur, msg = v.msg || '', frozen = false, uses = v.uses == null ? 0 : v.uses, b2n = 0, sent = 0, last = performance.now(), raf = 0, rdy = false, fake = null; let marks = [];
  const rb = v.ready ? { x: cw / 2 - 84, y: 2, w: 168, h: 30 } : null;
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const report = (extra) => { sent = performance.now(); send({ type: 'ops', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, a: Math.round(st.a * 100) / 100, sp: st.sp, b2: b2n, ...(extra || {}) }); };
  const press = () => { if (!v.btn || uses <= 0) return; b2n++; snd('tap'); buzz(25); report(); };
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    if (rb && !rdy && x > rb.x && x < rb.x + rb.w && y < rb.y + rb.h + 8) { rdy = true; snd('ok'); buzz(30); report({ rdy: 1 }); return; }
    if (v.btn && Math.hypot(x - bx, y - by) < BR + 10) return press();
    if (!stick) stick = { id: e.pointerId, x0: x, y0: y, x, y };
  });
  cvs.addEventListener('pointermove', (e) => { if (stick && stick.id === e.pointerId) { const [x, y] = pos(e); stick.x = x; stick.y = y; } });
  const up = (e) => { if (stick && stick.id === e.pointerId) stick = null; };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  const held = keyboard(cleanups, (k) => { if (k === ' ') press(); if (k === 'Enter' && rb && !rdy) { rdy = true; report({ rdy: 1 }); } });
  onMg((m) => {
    if (m.p) m.p.forEach((a, i) => {
      const x = a[0] / 100, y = a[1] / 100;
      if (i === ME) { if (a[5] !== st.sp) { st.sp = a[5]; st.x = x; st.y = y; snd('respawn'); flash('#ffe08a'); } st.inv = a[4] & 2; }
      else { const o = oth[i]; o.tx = x; o.ty = y; if (!o.seen) { o.x = x; o.y = y; o.seen = true; } }
    });
    if (m.k !== undefined) score = m.k;
    if (m.l != null) left = m.l;
    if (m.p) { msg = m.msg || ''; frozen = !!m.fz; fake = m.fk || null; marks = m.mk || []; } if (m.u != null) uses = m.u;
    if (m.bz) buzz(m.bz); if (m.fl) flash(m.fl); if (m.sn) snd(m.sn);
  });
  const text = (s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let vx = (held.d || held.ArrowRight ? 1 : 0) - (held.a || held.ArrowLeft ? 1 : 0), vy = (held.s || held.ArrowDown ? 1 : 0) - (held.w || held.ArrowUp ? 1 : 0);
    if (stick) { vx = (stick.x - stick.x0) / 40; vy = (stick.y - stick.y0) / 40; }
    const l = Math.hypot(vx, vy); if (l > 1) { vx /= l; vy /= l; }
    if (l > 0.15 && !frozen && !isPaused() && left > 0) {
      const sp = OPS.MOVE * (v.speed || 1) * dt, nx = st.x + vx * sp, ny = st.y + vy * sp;
      if (!OPS.blocked(nx, st.y)) st.x = nx; if (!OPS.blocked(st.x, ny)) st.y = ny; st.a = Math.atan2(vy, vx);
    }
    if (now - sent > 140 && left > 0) report();
    for (const o of oth) { o.x += (o.tx - o.x) * Math.min(1, dt * 11); o.y += (o.ty - o.y) * Math.min(1, dt * 11); }
    g.fillStyle = '#2a1b52'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#d8c690'; g.fillRect(mx, my, cs * OPS.MW, cs * OPS.MH);
    for (let y = 0; y < OPS.MH; y++) for (let x = 0; x < OPS.MW; x++) { const c = OPS.cell(x, y); if (!c) continue; g.fillStyle = (WALL[c] || WALL[1])[0]; g.fillRect(mx + x * cs, my + y * cs, cs + 0.5, cs + 0.5); g.strokeStyle = 'rgba(42,22,12,.35)'; g.lineWidth = 1; g.strokeRect(mx + x * cs, my + y * cs, cs, cs); }
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(mx, my, cs * OPS.MW, cs * OPS.MH);
    const bs = Math.max(18, cs * 1.25);
    for (const a of marks) { // things on the floor: [x, y, done, how far along]
      const x = mx + a[0] / 100 * cs, y = my + a[1] / 100 * cs, r = cs * 0.36; g.fillStyle = a[2] ? '#8bd16a' : '#8e9aa8'; g.strokeStyle = INK; g.lineWidth = 2.5; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeRect(x - r, y - r, r * 2, r * 2);
      if (!a[2] && a[3] > 0) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + a[3] / 100 * 6.283); g.stroke(); }
    }
    if (fake) { g.globalAlpha = 0.5 + 0.3 * Math.sin(now / 90); g.drawImage(spr[ME], mx + fake[0] * cs - bs * 0.41, my + fake[1] * cs - bs * 0.8, bs * 0.82, bs); g.globalAlpha = 1; }
    oth.forEach((o, i) => { if (i === ME || !o.seen) return; g.fillStyle = '#d9463b'; g.beginPath(); g.arc(mx + o.x * cs, my + o.y * cs, cs * 0.5, 0, 7); g.fill(); g.drawImage(spr[i], mx + o.x * cs - bs * 0.41, my + o.y * cs - bs * 0.8, bs * 0.82, bs); });
    g.strokeStyle = '#ffe08a'; g.lineWidth = 3; g.beginPath(); g.arc(mx + st.x * cs, my + st.y * cs, cs * 0.62 + Math.sin(now / 150) * 2, 0, 7); g.stroke();
    g.globalAlpha = st.inv ? 0.5 + 0.3 * Math.sin(now / 60) : 1; g.drawImage(spr[ME], mx + st.x * cs - bs * 0.41, my + st.y * cs - bs * 0.8, bs * 0.82, bs); g.globalAlpha = 1;
    if (!rb || rdy) { text(`${v.score || ''} ${score}`, 10, 24, 18, CREAM, 'left'); text(String(Math.max(0, Math.ceil(left / 1000))), cw - 10, 24, 18, CREAM, 'right'); }
    if (rb) { g.fillStyle = rdy ? '#5bb04a' : CREAM; g.strokeStyle = INK; g.lineWidth = 3; g.fillRect(rb.x, rb.y, rb.w, rb.h); g.strokeRect(rb.x, rb.y, rb.w, rb.h); g.fillStyle = rdy ? '#fff' : INK; g.font = '18px VCR, monospace'; g.textAlign = 'center'; g.fillText(rdy ? 'READY!' : 'TAP: READY', cw / 2, rb.y + 22); }
    if (msg) text(msg, mx + cs * OPS.MW / 2, v.msgTop && my > 60 ? my - 14 : my + cs * OPS.MH / 2, 20, '#ffe08a', 'center', 5);
    if (left <= 0) text('TIME!', mx + cs * OPS.MW / 2, my + cs * OPS.MH / 2, 40);
    // stick and button
    const sx0 = stick ? stick.x0 : land ? cw * 0.82 : cw * 0.27, sy0 = stick ? stick.y0 : land ? ch * 0.3 : by, SR = Math.min(54, cw * 0.15);
    g.strokeStyle = CREAM; g.lineWidth = 4; g.fillStyle = 'rgba(255,244,214,.12)'; g.beginPath(); g.arc(sx0, sy0, SR, 0, 7); g.fill(); g.stroke();
    g.fillStyle = frozen ? '#8a8a96' : stick ? '#ffe08a' : CREAM; g.strokeStyle = INK; g.beginPath(); g.arc(sx0 + vx * SR * 0.8, sy0 + vy * SR * 0.8, SR * 0.44, 0, 7); g.fill(); g.stroke();
    if (!stick) { g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('RUN', sx0, Math.min(ch - 6, sy0 + SR + 22)); }
    if (v.btn) {
      g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#8f2b22'; g.beginPath(); g.arc(bx, by + 7, BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = uses > 0 ? '#e8553a' : '#a8736a'; g.beginPath(); g.arc(bx, by, BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = CREAM; g.font = '20px VCR, monospace'; g.textAlign = 'center'; g.fillText(v.btn, bx, by + 2); g.font = '14px VCR, monospace'; g.fillText(uses + ' left', bx, by + 22);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(raf));
  startTimerBar(dur);
  main.append(cvs);
}

// STANDOFF: your rival stands down the street. Keep a thumb on the holster. When the TV says DRAW,
// drag up to your rival and let go on them. Let go early and you lose the round.
// The phone times the draw itself, so a slow connection costs nobody a round.
export function standoffScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, isPaused, unlock, myColor } = env;
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76 - (v.warm ? 56 : 0));
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv', 'aria-label': 'Hold the holster at the bottom. On DRAW, drag up to your rival and let go' });
  const g = cvs.getContext('2d');
  setFrame(0, { characters: CHARACTERS, players: [] });
  if (v.rival && v.rivalHat) setHats({ [v.rival]: v.rivalHat });
  const spr = document.createElement('canvas'); spr.width = 140; spr.height = 170;
  { const old = useCtx(spr.getContext('2d')); try { drawBlob(70, 160, 104, v.rival, {}); } catch (e) {} useCtx(old); }
  const hz = ch * 0.4, hx = cw / 2, hy = ch - 78, HR = Math.min(58, cw * 0.16), TS = Math.min(120, cw * 0.3), ty = hz + TS * 0.1;
  let state = 'hold', ptr = null, holding = false, armed = false, t0 = 0, word = 'HOLD THE HOLSTER', wordAt = 0, result = '', sub = '', raf = 0, missAt = -9999;
  if (new URLSearchParams(location.search).has('bench')) window.__probe = () => { const now = performance.now(); return { kind: 'standoff', state, holding, armed, word, cw, ch, hx, hy, HR, tx: tx(now), ty: ty + TS * 0.45 }; }; // AI playtest bench only
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const tx = (now) => cw / 2 + Math.sin(now / 520) * cw * 0.26 * (v.sway || 0);
  const foul = () => { if (state !== 'hold' || !armed) return; state = 'foul'; result = 'TOO EARLY'; sub = 'You lose this round.'; snd('no'); buzz([60, 40, 60]); flash('#d9463b'); send({ type: 'score', foul: 1 }); };
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); if (ptr) return; const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    ptr = { id: e.pointerId, x, y };
    if (state === 'hold' && Math.hypot(x - hx, y - hy) < HR * 1.25) { holding = true; snd('tap'); buzz(15); send({ type: 'score', hold: 1 }); }
  });
  cvs.addEventListener('pointermove', (e) => {
    if (!ptr || ptr.id !== e.pointerId) return; const [x, y] = pos(e); ptr.x = x; ptr.y = y;
    if (state === 'hold' && holding && Math.hypot(x - hx, y - hy) > HR * 1.7) { holding = false; if (armed) foul(); else send({ type: 'score', hold: 0 }); }
  });
  const up = (e) => {
    if (!ptr || ptr.id !== e.pointerId) return; const { x, y } = ptr; ptr = null;
    if (state === 'hold' && holding) { holding = false; if (armed) foul(); else send({ type: 'score', hold: 0 }); }
    else if (state === 'draw') {
      const now = performance.now();
      if (Math.hypot(x - tx(now), y - (ty + TS * 0.45)) < TS * 0.55) { state = 'fired'; const ms = Math.round(now - t0); result = (ms / 1000).toFixed(3) + ' s'; sub = 'Shot away.'; snd('shoot'); buzz(40); flash('#ffe08a'); send({ type: 'score', ms }); }
      else { missAt = now; snd('no'); buzz(20); }
    }
  };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  onMg((m) => {
    if (m.arm) { armed = true; if (state === 'hold') { word = 'WAIT FOR IT...'; wordAt = performance.now(); } if (!holding && state === 'hold') foul(); }
    if (m.w) { word = m.w; wordAt = performance.now(); if (m.go && state === 'hold') { state = 'draw'; t0 = performance.now(); snd('turn'); buzz(80); } else if (!m.go) snd('tap'); }
    if (m.res) { state = 'done'; result = m.res; sub = m.sub || ''; if (m.good) { snd('coin'); flash('#ffe08a'); } }
  });
  const text = (s, x, y, size, color = CREAM, lw = 5) => { g.font = size + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = color; if (lw > 0) { g.lineWidth = lw; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillText(s, x, y); };
  const loop = (now) => {
    // a dusty street at noon
    g.fillStyle = '#f6c56a'; g.fillRect(0, 0, cw, hz); g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(cw * 0.78, hz * 0.3, 22, 0, 7); g.fill();
    g.fillStyle = '#d9a25a'; g.fillRect(0, hz, cw, ch - hz);
    g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28, w = cw * 0.24 * k, h = hz * 0.62 * k, x = cw / 2 + s * (cw * 0.5 - i * cw * 0.13) - (s > 0 ? w : 0); g.fillStyle = ['#b5533c', '#8e4a24', '#c9965a'][i]; g.fillRect(x, hz - h, w, h + 2 + i * 6); g.strokeRect(x, hz - h, w, h + 2 + i * 6); }
    g.fillStyle = 'rgba(42,22,12,.2)'; g.beginPath(); g.ellipse(tx(now), ty + TS, TS * 0.4, TS * 0.1, 0, 0, 7); g.fill();
    g.drawImage(spr, tx(now) - TS * 0.41, ty, TS * 0.82, TS);
    text(v.rivalName || '', tx(now), ty - 8, 16, CREAM, 4);
    // the word
    const k = Math.min(1, (now - wordAt) / 160), big = state === 'draw';
    text(word, cw / 2, hz * 0.36, Math.min(big ? 64 : 34, cw / Math.max(6, word.length) * 1.5) * (0.7 + 0.3 * k), big ? '#ff5a4a' : CREAM, 7);
    if (v.line) text(v.line, cw / 2, 24, 15, CREAM, 4);
    // holster and the draw
    g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(hx, hy + 6, HR, 0, 7); g.fill(); g.stroke();
    g.fillStyle = state === 'foul' ? '#8a8a96' : holding ? '#ffe08a' : myColor(); g.beginPath(); g.arc(hx, hy + (holding ? 4 : 0), HR, 0, 7); g.fill(); g.stroke();
    text(state === 'hold' ? (holding ? 'STEADY...' : 'HOLD') : state === 'draw' ? 'DRAG UP!' : '', hx, hy + 8, 18, holding ? INK : CREAM, holding ? 0 : 4);
    if (ptr && state === 'draw') { g.strokeStyle = 'rgba(42,22,12,.5)'; g.lineWidth = 4; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(hx, hy); g.lineTo(ptr.x, ptr.y); g.stroke(); g.setLineDash([]); g.strokeStyle = '#ff5a4a'; g.lineWidth = 4; g.beginPath(); g.arc(ptr.x, ptr.y - 30, 16, 0, 7); g.moveTo(ptr.x - 24, ptr.y - 30); g.lineTo(ptr.x + 24, ptr.y - 30); g.moveTo(ptr.x, ptr.y - 54); g.lineTo(ptr.x, ptr.y - 6); g.stroke(); }
    if (now - missAt < 500) text('MISS', cw / 2, hz + 60, 30, '#ff9a8a');
    if (result) { g.fillStyle = 'rgba(20,8,30,.55)'; g.fillRect(0, ch * 0.42, cw, 96); text(result, cw / 2, ch * 0.42 + 44, 34, '#ffe08a'); if (sub) text(sub, cw / 2, ch * 0.42 + 76, 16); }
    if (isPaused()) holding = holding && !!ptr;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(raf));
  main.append(cvs);
}
