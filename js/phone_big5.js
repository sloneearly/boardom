// Phone screens for the newer big minigames.
//   padScreen     a thumb stick and up to four named buttons, with a strip of private information above them (HUDS)
// The TV runs every game. This page sends { type: 'g', x, y, b, n, k, q } (see wires in kit.js) and draws what it is told.
// A laptop works too: WASD or the arrows are the stick, J K L I (or 1 2 3 4) are the buttons, ENTER is READY.
import { drawBlob, useCtx, setFrame } from './draw.js?v=12270115';
import { CHARACTERS } from './content.js?v=12270115';
import { padKeys } from './phone_fp.js?v=12270115';
import { swordView } from './sword_view.js?v=12270115';
import { goodIcon, kindName } from './market_art.js?v=12270115';
import { bowlView } from './alley_view.js?v=12270115';
import { FOOD, FOOD_COL, foodIcon } from './food_art.js?v=12270115';

const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
export const outlined = (g, s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };

// Private strips: HUDS[name](g, box, state, now, view). state is everything the TV has sent in { h: {...} } so far.
export const HUDS = {
  // THE HIT: the carpet from above with only your own dot on it. The TV shows everybody, all alike
  hitmap(g, box, st, now, v, status) {
    const { x, y, w, h } = box, [x0, y0, x1, y1] = v.box, k = Math.min((w - 8) / (x1 - x0), (h - 50) / (y1 - y0)), ox = x + (w - (x1 - x0) * k) / 2, oy = y + 8, X = (q) => ox + (q - x0) * k, Y = (q) => oy + (q - y0) * k;
    g.fillStyle = '#b02a2a'; g.fillRect(ox, oy, (x1 - x0) * k, (y1 - y0) * k); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(ox, oy, (x1 - x0) * k, (y1 - y0) * k);
    (v.marks || []).forEach((m, i) => { const got = st.got && st.got[i]; g.beginPath(); for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.283 - 1.57, r = q % 2 ? 5 : 11; g.lineTo(X(m[0]) + Math.cos(a) * r, Y(m[1]) + Math.sin(a) * r); } g.closePath(); g.fillStyle = got ? '#5bb04a' : '#ffd23a'; g.fill(); g.lineWidth = 2.5; g.stroke(); });
    if (st.scope) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(st.scope[0]), Y(st.scope[1]), 13, 0, 7); g.stroke(); }
    if (st.me) { const px = X(st.me[0]), py = Y(st.me[1]); g.beginPath(); g.arc(px, py, 7 + Math.sin(now / 160) * 1.5, 0, 7); g.fillStyle = CREAM; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); outlined(g, 'YOU', px, py - 12, 12, '#ffe08a', 'center', 3); }
    const left = (st.got || []).filter((q) => !q).length; g.fillStyle = CREAM; g.font = Math.max(11, Math.min(15, w / 26)) + 'px VCR, monospace'; g.textAlign = 'center';
    const on = st.me && (v.marks || []).some((m, i) => !(st.got && st.got[i]) && Math.hypot(m[0] - st.me[0], m[1] - st.me[1]) < 30);
    if (on) g.fillStyle = '#7dff8a'; g.fillText(st.me ? (on ? 'YOU ARE ON A STAR. WAVE!' : left ? `Walk to a gold star. ${left} to go.` : 'All three done. Blend in.') : 'OUT. FLASH blinds the scope.', x + w / 2, y + h - 10); if (v.ready) { g.fillStyle = '#ffe08a'; g.fillText(status || '', x + w / 2, y + h - 28); }
  },
  // CATERING CHAOS: your ticket, what is on your tray, what is in your hands. Nobody else sees this
  cater(g, box, st, now, v, status) {
    const { x, y, w, h } = box, need = st.need || [], tray = (st.tray || []).slice();
    g.fillStyle = '#fffaf0'; g.fillRect(x, y, w, h); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, y, w, h);
    g.fillStyle = '#d9463b'; g.fillRect(x, y, w, h * 0.16); g.fillStyle = CREAM; g.font = Math.max(13, h * 0.09) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText('TICKET ' + ((st.n || 0) + 1), x + w / 2, y + h * 0.115);
    const cw2 = Math.min(w / Math.max(1, need.length) - 6, h * 0.42);
    need.forEach((k, i) => { const cx = x + w / 2 + (i - (need.length - 1) / 2) * (cw2 + 10), cy = y + h * 0.42, j = tray.indexOf(k), got = j >= 0; if (got) tray.splice(j, 1);
      g.fillStyle = got ? '#c9f0b0' : '#efe2c2'; g.strokeStyle = INK; g.lineWidth = 3; rr(g, cx - cw2 / 2, cy - cw2 / 2, cw2, cw2, 8); g.fill(); g.stroke(); foodIcon(g, k, cx, cy - 4, cw2 * 0.6, got);
      g.fillStyle = INK; g.font = Math.max(9, cw2 * 0.16) + 'px VCR, monospace'; g.fillText(got ? 'GOT IT' : FOOD[k], cx, cy + cw2 / 2 - 5); });
    const fit = (s2, yy, size, c) => { g.font = size + 'px VCR, monospace'; const tw = g.measureText(s2).width; if (tw > w - 16) g.font = Math.max(9, size * (w - 16) / tw) + 'px VCR, monospace'; g.fillStyle = c; g.fillText(s2, x + w / 2, yy); };
    const next = tray.length >= 0 && need.find((k, i) => { const have = (st.tray || []).filter((q2) => q2 === k).length, want = need.filter((q2) => q2 === k).length; return have < want; });
    fit(st.raw != null ? 'Put the ' + FOOD[st.raw] + ' on a board. Stand still to chop.' : next == null ? 'ALL THERE. Take it to Carl!' : 'NEXT: get ' + FOOD[next] + ' from its crate.', y + h * 0.8, Math.max(12, h * 0.075), st.raw == null && next == null ? '#2f8a2f' : INK);
    if (v.ready) fit(status || '', y + h * 0.92, Math.max(10, h * 0.06), '#8e4a24');
    void now; void v; void FOOD_COL;
  },
  // HOUSE BAND: notes come down. This phone keeps the time and does the judging
  lanes: Object.assign((g, box, st, now, v) => {
    const { x, y, w, h } = box, sp = v.speed || 1;
    if (st.t0 == null) { st.t0 = now + (v.lead || 3000); st.i0 = 0; st.done = {}; st.msg = ''; st.msgAt = 0; st.combo = 0; }
    const tau = (now - st.t0) / sp, line = y + h * 0.86, look = 1500, swap = tau >= (v.swapAt || 1e9), col = (l) => (swap ? 2 - l : l), cx = (c) => x + w * (c + 0.5) / 3, COL = ['#e8553a', '#f0c22a', '#4a8fd1'];
    st.tau = tau; st.swap = swap;
    g.fillStyle = '#17121f'; g.fillRect(x, y, w, h); for (let c = 0; c < 3; c++) { g.fillStyle = c % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; g.fillRect(x + w * c / 3, y, w / 3, h); }
    g.fillStyle = CREAM; g.fillRect(x, line - 2, w, 4); for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(cx(c), line, 17, 0, 7); g.strokeStyle = COL[c]; g.lineWidth = 4; g.stroke(); }
    const ch = v.chart || [];
    while (st.i0 < ch.length && ch[st.i0][0] < tau - 150) { if (!st.done[st.i0]) { st.done[st.i0] = 1; if (st.send) st.send({ type: 'g', act: 'note', q: 0 }); st.msg = 'MISS'; st.msgAt = now; st.combo = 0; } st.i0++; }
    for (let i = st.i0; i < ch.length && ch[i][0] < tau + look; i++) { if (st.done[i]) continue; const yy = line - (ch[i][0] - tau) / look * (h * 0.86), c = col(ch[i][1]); g.beginPath(); g.arc(cx(c), yy, ch[i][2] ? 17 : 14, 0, 7); g.fillStyle = COL[c]; g.fill(); g.lineWidth = ch[i][2] ? 5 : 3; g.strokeStyle = ch[i][2] ? '#fff' : INK; g.stroke(); }
    if (tau < 0) outlined(g, tau < -1000 ? 'YOU PLAY ' + (v.inst || '') : 'GET READY', x + w / 2, y + h * 0.4, tau < -1000 ? 18 : 28, '#ffe08a', 'center', 5);
    else if (now - st.msgAt < 420) outlined(g, st.msg, x + w / 2, y + h * 0.3, 26, st.msg === 'PERFECT' ? '#7dff8a' : st.msg === 'GOOD' ? '#ffe08a' : '#ff9a8a', 'center', 5);
    if (st.combo >= 4) outlined(g, st.combo + ' IN A ROW', x + w / 2, y + h * 0.3 + 30, 15, '#9ad6ff', 'center', 3);
    if (swap && tau < (v.swapAt || 0) + 2500) outlined(g, 'LANES SWAPPED!', x + w / 2, y + h * 0.5, 20, '#ff9ad0', 'center', 4);
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  }, { press(i, st, now, send, v) {
    st.send = send; if (st.t0 == null || st.tau < -200) return; const ch = v.chart || [], tau = st.tau, col = (l) => (st.swap ? 2 - l : l);
    let best = -1, bd = 151; for (let k = st.i0; k < ch.length && ch[k][0] < tau + 160; k++) { if (st.done[k] || col(ch[k][1]) !== i) continue; const dd = Math.abs(ch[k][0] - tau); if (dd < bd) { bd = dd; best = k; } }
    if (best >= 0) { st.done[best] = 1; const q = bd < 65 ? 2 : 1; st.combo++; st.msg = q === 2 ? 'PERFECT' : 'GOOD'; st.msgAt = now; send({ type: 'g', act: 'note', q, s: ch[best][2] }); }
    else { st.combo = 0; st.msg = 'WRONG NOTE'; st.msgAt = now; send({ type: 'g', act: 'note', q: -1 }); }
  } }),
  // MOON LANDING: the only place your speed is shown. Three dials: how fast you are falling, fuel, lean
  lander(g, box, st, now, v, status) {
    const { x, y, w, h } = box, vy = st.v || 0, lean = st.a || 0, fuel = st.f == null ? 100 : st.f, okV = vy < 46, okA = Math.abs(lean) < 17, okX = Math.abs(st.vx || 0) < 44;
    g.fillStyle = '#11101f'; g.fillRect(x, y, w, h); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, y, w, h);
    const bar = (bx, label, k, good, txt2) => { const bw = w * 0.2, bh = h * 0.56, by = y + h * 0.2; g.fillStyle = '#2a2233'; g.fillRect(bx, by, bw, bh); g.fillStyle = good ? '#7dff8a' : '#ff5a3a'; g.fillRect(bx, by + bh * (1 - Math.max(0, Math.min(1, k))), bw, bh * Math.max(0, Math.min(1, k))); g.strokeStyle = CREAM; g.lineWidth = 3; g.strokeRect(bx, by, bw, bh); outlined(g, label, bx + bw / 2, by - 8, Math.max(10, h * 0.065), CREAM, 'center', 3); outlined(g, txt2, bx + bw / 2, by + bh + h * 0.1, Math.max(11, h * 0.075), good ? '#7dff8a' : '#ff9a8a', 'center', 3); };
    bar(x + w * 0.06, 'FALLING', vy / 110, okV, okV ? 'SAFE' : 'TOO FAST');
    { const bx = x + w * 0.06, bw = w * 0.2, by = y + h * 0.2 + h * 0.56 * (1 - 46 / 110); g.strokeStyle = '#ffe08a'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 5, by); g.lineTo(bx + bw + 5, by); g.stroke(); }
    bar(x + w * 0.74, 'FUEL', fuel / 100, fuel > 20, Math.round(fuel) + '%');
    // lean: a little lander that tips as you do
    const cx = x + w / 2, cy = y + h * 0.46; g.save(); g.translate(cx, cy); g.rotate(lean / 57); g.fillStyle = '#d6d2e0'; g.strokeStyle = INK; g.lineWidth = 4; g.fillRect(-26, -22, 52, 38); g.strokeRect(-26, -22, 52, 38); g.beginPath(); g.moveTo(-18, 16); g.lineTo(-32, 34); g.moveTo(18, 16); g.lineTo(32, 34); g.stroke(); g.restore();
    g.strokeStyle = okA ? '#7dff8a' : '#ff5a3a'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, Math.min(w * 0.2, h * 0.3), -Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3); g.stroke();
    outlined(g, okA ? 'STRAIGHT' : 'LEANING', cx, y + h * 0.2 - 8, Math.max(10, h * 0.065), okA ? '#7dff8a' : '#ff9a8a', 'center', 3);
    outlined(g, st.st === 'down' ? 'LANDED!' : st.st === 'crash' ? 'CRASHED' : st.st === 'tip' ? 'TIPPED OVER' : `${Math.max(0, st.alt || 0)} up` + (okX ? '' : '  SLIDING'), cx, y + h * 0.86, Math.max(12, h * 0.085), st.st === 'down' ? '#7dff8a' : st.st === 'fly' ? '#ffe08a' : '#ff9a8a', 'center', 4);
    void now; void v; void status;
  },
  // BLOB ALLEY: the lane from behind the ball
  bowl(g, box, st, now, v, status) { bowlView(g, box.x, box.y, box.w, box.h, st.pins ? st : null, now, { ballColor: st.myColor, idle: status }); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(box.x, box.y, box.w, box.h); },
  // PROP SWORD DUEL: the view from behind your sword
  sword(g, box, st, now, v, status) { const oc = CHARACTERS.find((c) => c.id === st.oc); swordView(g, box.x, box.y, box.w, box.h, st.me ? st : null, now, { myColor: st.myColor, opColor: oc ? oc.color : '#c9a35a', idle: status }); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(box.x, box.y, box.w, box.h); },
};

// v: title, btns [[label, color, small]], stick ('RUN' or null), ready, lobbyMs, hud (a name in HUDS), keys
export function padScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, startTimerBar, unlock } = env;
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight;
  const btns = (v.btns || [['GO', '#e8553a']]).slice(0, 4), nb = btns.length, hasStick = v.stick !== null && v.stick !== false;
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv gpcv', 'aria-label': (hasStick ? 'Left side: thumb stick. ' : '') + 'Buttons: ' + btns.map((b) => b[0]).join(', ') });
  const g = cvs.getContext('2d');
  const top = land ? 0 : Math.round(ch * (v.tall ? 0.74 : v.hud ? 0.46 : 0.4)), RBH = 56, TAGH = 34;
  const plain = !land && !v.tall && !(v.hud && HUDS[v.hud]); // the blob, title and status layout
  const sx = cw * (land ? 0.2 : 0.25), SR = Math.min(58, cw * 0.16);
  // where the buttons sit: one big one, two on a slant, three in a triangle, four in a diamond
  const bcx = hasStick ? cw * (land ? 0.8 : nb === 4 ? 0.735 : 0.73) : cw / 2, BR = nb === 1 ? Math.min(76, cw * 0.2) : nb === 2 ? Math.min(54, cw * 0.14) : Math.min(nb === 3 ? 46 : 40, cw * (hasStick ? (nb === 3 ? 0.108 : 0.098) : 0.13)), gap = BR * (nb === 4 ? 1.5 : 1.28);
  const spots = nb === 1 ? [[0, 0]] : nb === 2 ? [[-gap * 0.9, gap * 0.45], [gap * 0.9, -gap * 0.45]] : nb === 3 ? [[-gap, gap * 0.6], [gap, gap * 0.6], [0, -gap * 0.9]] : [[0, -gap], [gap, 0], [-gap, 0], [0, gap]];
  if (v.row) spots.forEach((sp2, i) => { sp2[0] = cw * (i + 0.5) / nb - bcx; sp2[1] = 0; }); // buttons side by side, under the lanes
  const BRr = v.row ? Math.min(BR * 1.2, (cw / nb) * 0.42, land ? ch * 0.15 : (ch - top) * 0.36) : BR;
  // The plain layout goes top to bottom so nothing lands on anything else on any phone height: blob, title,
  // two lines of status, the READY slot, then the stick and the buttons, with the team band kept clear at the bottom.
  // The READY slot is kept in the real game too, so the controls sit where they were in the warm-up. Short phones get a smaller blob, or none.
  const upY = Math.max(hasStick ? SR : 0, ...spots.map((p) => BRr - p[1])), downY = Math.max(hasStick ? SR + 32 : 0, ...spots.map((p) => p[1] + BRr + 9));
  const ctrlH = upY + downY + 8, slotH = 6 + RBH + 6 + 12, textH = 82;
  const fitH = Math.min(126, ch - TAGH - ctrlH - slotH - textH - 8), spH = !plain || fitH < 48 ? 0 : fitH;
  const titleY = 8 + spH + 30, stY = titleY + 26, textBot = 8 + spH + textH, ctrlTop = textBot + slotH;
  const py = land ? ch * (v.tall ? 0.8 : 0.58) : !plain ? top + (ch - top) * 0.5 : ctrlTop + upY + 4 + Math.max(0, ch - TAGH - ctrlTop - ctrlH) / 2;
  // Text that has to fit the phone's width: shrink it, and let the status take a second line.
  const fitPx = (t, px, min) => { for (; px > min; px -= 2) { g.font = px + 'px VCR, monospace'; if (g.measureText(t).width <= cw - 20) break; } return px; };
  const wrap = (t) => {
    let out = [], px = 16;
    for (; px >= 12; px -= 2) {
      g.font = px + 'px VCR, monospace'; out = []; let line = '';
      for (const w of String(t).split(' ')) { const next = line ? line + ' ' + w : w; if (line && g.measureText(next).width > cw - 24) { out.push(line); line = w; } else line = next; }
      if (line) out.push(line);
      if (out.length <= 2 && out.every((l) => g.measureText(l).width <= cw - 24)) break;
    }
    return { px: Math.max(12, px), lines: out.slice(0, 2) };
  };
  const B = btns.map((b, i) => ({ label: b[0], col: b[1] || '#e8553a', x: bcx + spots[i][0], y: py + spots[i][1], id: null, cdEnd: 0, cdLen: 1, dim: false }));
  setFrame(0, { characters: CHARACTERS, players: [] });
  const spr = document.createElement('canvas'); spr.width = 140; spr.height = 170;
  if (env.me && env.me() && env.me().char) { const old = useCtx(spr.getContext('2d')); try { drawBlob(70, 160, 104, env.me().char, {}); } catch (e) {} useCtx(old); }
  let stick = null, status = v.ready ? 'Try the controls. Tap READY when set.' : v.status || 'Watch the TV', ready = false, lastSent = 0, lx = 0, ly = 0, lb = 0, n = 0, q = [], raf = 0, dirty = false, off = false, tag = null, glowAt = -9, glowCol = '#ffe08a';
  const hud = { myColor: env.myColor ? env.myColor() : '#e8553a' };
  const rb = v.ready ? { x: cw / 2 - 116, y: land ? 8 : plain ? textBot + 6 : top - 70, w: 232, h: RBH } : null;
  if (env.probe) env.probe(() => ({ kind: 'pad', cw, ch, sx, py, SR, rb, ready, off, btns: B.map((b) => ({ x: b.x, y: b.y, r: BRr, label: b.label })), hud }));
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const bits = () => B.reduce((a, b, i) => a | (b.id != null ? 1 << i : 0), 0);
  const KEYS = v.keys || ['i', 'l', 'j', 'k'], NUM = ['1', '2', '3', '4'];
  const hk = v.hud && HUDS[v.hud] && HUDS[v.hud].press;
  if (hk) hud.send = send;
  const press = (i, id) => { const b = B[i]; if (!b || b.id != null) return; b.id = id; n++; q.push(i); if (q.length > 4) q.shift(); buzz(12); snd('tap'); if (hk) hk(i, hud, performance.now(), send, v); push(true); };
  const release = (i) => { const b = B[i]; if (b && b.id != null) { b.id = null; push(true); } };
  const setReady = () => { if (!rb || ready) return; ready = true; status = 'Ready! Keep practicing.'; send({ type: 'g', x: lx, y: ly, b: lb, n, rdy: 1 }); snd('ok'); buzz(30); };
  const held = padKeys(cleanups, (k) => {
    const one = nb === 1 && k === ' ' ? 0 : KEYS.indexOf(k) >= 0 ? KEYS.indexOf(k) : NUM.indexOf(k) >= 0 ? NUM.indexOf(k) : k === ' ' ? (nb === 4 ? 1 : 0) : -1;
    if (one >= 0 && one < nb) press(one, 'k' + k); if (k === 'Enter') setReady();
  });
  const keyVec = () => { let x = (held.d || held.ArrowRight ? 1 : 0) - (held.a || held.ArrowLeft ? 1 : 0), y = (held.s || held.ArrowDown ? 1 : 0) - (held.w || held.ArrowUp ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y]; };
  const vec = () => { if (!hasStick) return [0, 0]; if (!stick) return keyVec(); let dx = (stick.x - stick.x0) / (SR * 0.8), dy = (stick.y - stick.y0) / (SR * 0.8); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } return [dx, dy]; };
  function push(force) {
    const [x, y] = vec(), b = bits(), now = performance.now();
    if (!force && Math.abs(x - lx) < 0.04 && Math.abs(y - ly) < 0.04 && b === lb) { dirty = false; return; }
    if (!force && now - lastSent < 55) { dirty = true; return; }
    lastSent = now; lx = x; ly = y; lb = b; dirty = false;
    send({ type: 'g', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, b, n, q: q.slice() });
  }
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    if (rb && !ready && x > rb.x && x < rb.x + rb.w && y > rb.y - 8 && y < rb.y + rb.h + 8) { setReady(); return; }
    // the nearest button, if the thumb landed on or near one
    let best = -1, bd = 1e9; B.forEach((b, i) => { const dd = Math.hypot(x - b.x, y - b.y); if (dd < bd) { bd = dd; best = i; } });
    if (v.row && y > (rb && !ready ? rb.y + rb.h + 10 : ch * 0.3)) { press(Math.max(0, Math.min(nb - 1, Math.floor(x / (cw / nb)))), e.pointerId); return; } // a whole column is its button
    if (best >= 0 && bd < BR * (nb === 1 ? 1.5 : 1.18) && (!hasStick || x > cw * 0.42 || bd < BR)) { press(best, e.pointerId); return; }
    if (hasStick && x < cw * 0.5 && !stick) stick = { id: e.pointerId, x0: x, y0: y, x, y };
    else if (!hasStick && nb === 1) press(0, e.pointerId);
  });
  cvs.addEventListener('pointermove', (e) => { if (stick && stick.id === e.pointerId) { const [x, y] = pos(e); stick.x = x; stick.y = y; push(false); } });
  const up = (e) => { if (stick && stick.id === e.pointerId) { stick = null; push(true); } B.forEach((b, i) => { if (b.id === e.pointerId) release(i); }); };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  onMg((m) => {
    if (m.tag !== undefined) tag = m.tag; if (m.off != null) off = !!m.off; if (m.msg != null) status = m.msg; if (m.buzz) buzz(m.buzz); if (m.flash) flash(m.flash);
    if (m.cd) for (const b of B) { b.cdLen = m.cd * 1000; b.cdEnd = performance.now() + b.cdLen; }
    if (m.cdb) { const b = B[m.cdb[0]]; if (b) { b.cdLen = m.cdb[1] * 1000; b.cdEnd = performance.now() + b.cdLen; } }
    if (m.dim) B.forEach((b, i) => { b.dim = !!m.dim[i]; });
    if (m.lab) B.forEach((b, i) => { if (m.lab[i]) b.label = m.lab[i]; });
    if (m.glow) { glowAt = performance.now(); glowCol = m.glow; }
    if (m.serve != null) hud.serve = m.serve;
    if (m.h) { Object.assign(hud, m.h); hud.rx = performance.now(); }
    if (m.snd) snd(m.snd);
  });
  const loop = (now) => {
    for (let i = 0; i < nb; i++) { const b = B[i]; if (typeof b.id === 'string' && !held[b.id.slice(1)]) release(i); }
    if (dirty || (hasStick && !stick)) push(false);
    g.clearRect(0, 0, cw, ch); g.textAlign = 'center'; g.lineJoin = 'round';
    const ga = Math.max(0, 1 - (now - glowAt) / 500); if (ga > 0) { g.fillStyle = glowCol; g.globalAlpha = ga * 0.35; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
    if (!land) {
      if (v.hud && HUDS[v.hud]) { const bh = top - (rb ? 84 : v.tall ? 8 : 34); try { HUDS[v.hud](g, v.tall ? { x: 0, y: 6, w: cw, h: bh } : { x: 8, y: 6, w: cw - 16, h: bh }, hud, now, v, status); } catch (e) { console.error(e); } if (!rb && !v.tall) outlined(g, status, cw / 2, bh + 26, status.length > 30 ? 13 : 16, '#ffe08a', 'center', 4); }
      else {
        if (spH) g.drawImage(spr, cw / 2 - spH * 52 / 126, 8, spH * 104 / 126, spH);
        outlined(g, v.title || '', cw / 2, titleY, fitPx(v.title || '', 26, 16), CREAM, 'center', 6);
        const st = wrap(status); st.lines.forEach((l, i) => outlined(g, l, cw / 2, stY + i * 20, st.px, hud.serve ? '#7dff8a' : '#ffe08a', 'center', 4));
        if (v.sub && !rb) outlined(g, v.sub, cw / 2, textBot + 24, fitPx(v.sub, 13, 11), '#cdb8ee', 'center', 3); // in the READY slot once there is no READY
      }
    } else { if (v.hud && HUDS[v.hud]) { try { HUDS[v.hud](g, v.tall ? { x: 0, y: rb && !ready ? 70 : 4, w: cw, h: ch * 0.62 - (rb && !ready ? 70 : 4) } : { x: cw * 0.34, y: 6, w: cw * 0.32, h: ch * 0.52 }, hud, now, v, status); } catch (e) { console.error(e); } } if (!v.tall) outlined(g, status, cw / 2, ch - 12, 15, '#ffe08a', 'center', 4); }
    if (rb) {
      g.fillStyle = INK; rr(g, rb.x, rb.y + 6, rb.w, rb.h, 16); g.fill();
      g.fillStyle = ready ? '#5bb04a' : CREAM; g.strokeStyle = INK; g.lineWidth = 4; rr(g, rb.x, rb.y + (ready ? 4 : 0), rb.w, rb.h, 16); g.fill(); g.stroke();
      g.fillStyle = ready ? '#fff' : INK; g.font = '26px VCR, monospace'; g.fillText(ready ? 'READY!' : 'TAP: READY', cw / 2, rb.y + 37 + (ready ? 4 : 0));
    }
    g.globalAlpha = off ? 0.3 : 1;
    if (hasStick) {
      const bxs = stick ? stick.x0 : sx, bys = stick ? stick.y0 : py, [vx, vy] = vec();
      g.strokeStyle = CREAM; g.lineWidth = 5; g.fillStyle = 'rgba(255,244,214,.12)'; g.beginPath(); g.arc(bxs, bys, SR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = stick ? '#ffe08a' : CREAM; g.strokeStyle = INK; g.beginPath(); g.arc(bxs + vx * SR * 0.8, bys + vy * SR * 0.8, SR * 0.46, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#e9dcff'; g.font = '15px VCR, monospace'; { const lab = v.stick || 'MOVE', lw2 = g.measureText(lab).width / 2 + 6; g.fillText(lab, Math.max(lw2, Math.min(cw - lw2, bxs)), Math.min(ch - (tag ? 42 : 8), bys + SR + 28)); }
    }
    B.forEach((b) => {
      const down = b.id != null, cool = Math.max(0, (b.cdEnd - now) / b.cdLen), dull = cool > 0 || b.dim;
      g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = shade(b.col, 0.55); g.beginPath(); g.arc(b.x, b.y + 7, BRr, 0, 7); g.fill(); g.stroke();
      g.fillStyle = dull ? shade(b.col, 0.72) : down ? shade(b.col, 1.25) : b.col; g.globalAlpha = (off ? 0.3 : 1) * (b.dim ? 0.55 : 1); g.beginPath(); g.arc(b.x, b.y + (down ? 5 : 0), BRr, 0, 7); g.fill(); g.stroke();
      if (cool > 0) { g.fillStyle = 'rgba(42,22,12,.35)'; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, BRr - 3, -Math.PI / 2, -Math.PI / 2 + cool * Math.PI * 2); g.closePath(); g.fill(); }
      const words = b.label.split(' '), fs = Math.max(11, Math.min(26, BRr * (b.label.length > 7 ? 0.36 : b.label.length > 4 ? 0.44 : 0.56)));
      g.fillStyle = CREAM; g.font = fs + 'px VCR, monospace'; g.lineWidth = 3; g.strokeStyle = INK;
      if (words.length > 1 && b.label.length > 7) { g.strokeText(words[0], b.x, b.y - fs * 0.15 + (down ? 5 : 0)); g.fillText(words[0], b.x, b.y - fs * 0.15 + (down ? 5 : 0)); const rest = words.slice(1).join(' '); g.strokeText(rest, b.x, b.y + fs * 0.95 + (down ? 5 : 0)); g.fillText(rest, b.x, b.y + fs * 0.95 + (down ? 5 : 0)); }
      else { g.strokeText(b.label, b.x, b.y + fs * 0.36 + (down ? 5 : 0)); g.fillText(b.label, b.x, b.y + fs * 0.36 + (down ? 5 : 0)); }
      g.globalAlpha = off ? 0.3 : 1;
    });
    g.globalAlpha = 1;
    if (tag) { g.fillStyle = tag.c || INK; g.fillRect(0, ch - 34, cw, 34); g.fillStyle = CREAM; g.font = (tag.text.length > 26 ? 15 : 20) + 'px VCR, monospace'; g.fillText(tag.text, cw / 2, ch - 10); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(raf));
  if (v.ready && v.lobbyMs) startTimerBar(v.lobbyMs);
  main.append(cvs);
}

// ---------------------------------------------------------------- BLACK MARKET: your hand, your offer, and the floor
// The TV sends { mk: { hand, offer, kinds, vals, others: [[id, name, char, their number]], bell, live, msg } }.
// This page sends { type: 'g', act: 'offer', kind, k } / 'cancel' / 'take', pid / 'bell'.
export function marketScreen(v, env) {
  const { main, el, send, snd, buzz, flash, onMg, unlock } = env;
  let st = null, sel = null, msg = 'The cards are being dealt.';
  const wrap = el('div', { class: 'mkt' }); main.append(wrap);
  const icon = (kind, size = 34) => { const c = el('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px;flex:none` }); goodIcon(c.getContext('2d'), kind, size, size, size * 1.8); return c; };
  const btn = (label, fn, cls = 'btn small', kids = []) => { const b = el('button', { class: cls, text: label }, kids); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.disabled) return; unlock(); snd('tap'); buzz(8); fn(b); }); return b; };
  const face = (cid) => { const c = el('canvas', { width: 64, height: 64, style: 'width:30px;height:30px;flex:none' }); if (cid) { const old = useCtx(c.getContext('2d')); try { drawBlob(32, 60, 54, cid, {}); } catch (e) {} useCtx(old); } return c; };
  setFrame(0, { characters: CHARACTERS, players: [] });
  const draw = () => {
    wrap.innerHTML = '';
    if (!st) { wrap.append(el('h2', { text: 'BLACK MARKET' }), el('p', { class: 'mkmsg', text: msg })); return; }
    const hand = st.hand || {}, keys = [...st.kinds.filter((k) => hand[k] > 0), ...['Z', 'T'].filter((k) => hand[k] > 0)];
    wrap.append(el('p', { class: 'mkmsg', text: msg }));
    // the hand: a tile for every kind held. Tap one to choose what to get rid of
    const tiles = el('div', { class: 'mktiles' });
    for (const k of keys) {
      const bad = k === 'Z' || k === 'T', best = st.best && st.best[0] === k;
      const b = btn('', () => { sel = sel === k ? null : k; draw(); }, 'mktile' + (sel === k ? ' sel' : '') + (best ? ' best' : '') + (bad ? ' bad' : ''), [icon(k, 30), el('b', { text: 'x' + hand[k] }), el('small', { text: bad ? (k === 'Z' ? 'ZIMBLORT -3' : 'TAX GHOST -4') : `${kindName(k)} ${st.vals[k] || ''}` })]);
      b.setAttribute('aria-label', `${kindName(k)}, ${hand[k]} cards`); b.disabled = !st.live || !!st.offer; tiles.append(b);
    }
    wrap.append(tiles);
    if (st.bell) wrap.append(btn('RING THE BELL!', () => { send({ type: 'g', act: 'bell' }); snd('ok'); buzz([40, 40, 80]); }, 'btn mkbell'));
    else if (st.offer) {
      wrap.append(el('div', { class: 'mkrow' }, [el('span', { class: 'mkoffer', text: `YOUR OFFER: ${st.offer} card${st.offer === 1 ? '' : 's'}` }), btn('TAKE IT BACK', () => send({ type: 'g', act: 'cancel' }))]));
    } else if (sel != null && hand[sel] > 0) {
      const row = el('div', { class: 'mkrow' }, [el('span', { class: 'mkoffer', text: 'OFFER HOW MANY?' })]);
      for (let k = 1; k <= Math.min(4, hand[sel]); k++) row.append(btn(String(k), () => { send({ type: 'g', act: 'offer', kind: sel, k }); sel = null; snd('ok'); }, 'btn small mknum'));
      wrap.append(row);
    } else wrap.append(el('p', { class: 'mkhint', text: st.live ? 'Tap a pile you do not want.' : 'Wait for the bell to open the market.' }));
    // the floor: everyone else, and the number each is offering
    const floor = el('div', { class: 'mkfloor' });
    for (const [id, name, cid, k] of st.others || []) {
      const match = st.offer && k === st.offer;
      const b = btn('', () => { if (match) { send({ type: 'g', act: 'take', pid: id }); snd('ok'); } else { msg = k ? (st.offer ? `They offer ${k}. You offer ${st.offer}. The numbers must match.` : `Offer ${k} yourself first, then tap them.`) : `${name} is not offering anything yet.`; draw(); } }, 'mkwho' + (match ? ' match' : '') + (k ? '' : ' none'), [face(cid), el('span', { text: name }), el('b', { text: k ? String(k) : '-' }), el('small', { text: match ? 'TAP: SWAP' : '' })]);
      b.setAttribute('aria-label', `${name} offers ${k || 'nothing'}`); floor.append(b);
    }
    wrap.append(floor);
  };
  onMg((m) => { if (m.mk) { st = m.mk; if (st.msg) msg = st.msg; else if (st.live && /dealt|Round over|RANG|Wait/.test(msg)) msg = 'Collect 9 of one kind.'; if (sel != null && !(st.hand[sel] > 0)) sel = null; draw(); } if (m.buzz) buzz(m.buzz); if (m.flash) flash(m.flash); });
  draw();
}
