// Phone screens for the newer big minigames.
//   padScreen     a thumb stick and up to four named buttons, with a strip of private information above them (HUDS)
// The TV runs every game. This page sends { type: 'g', x, y, b, n, k, q } (see wires in kit.js) and draws what it is told.
// A laptop works too: WASD or the arrows are the stick, J K L I (or 1 2 3 4) are the buttons, ENTER is READY.
import { drawBlob, useCtx, setFrame } from './draw.js?v=12171656';
import { CHARACTERS } from './content.js?v=12171656';
import { padKeys } from './phone_fp.js?v=12171656';
import { swordView } from './sword_view.js?v=12171656';
import { goodIcon, kindName } from './market_art.js?v=12171656';
import { bowlView } from './alley_view.js?v=12171656';

const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
export const outlined = (g, s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };

// Private strips: HUDS[name](g, box, state, now, view). state is everything the TV has sent in { h: {...} } so far.
export const HUDS = {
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
  const top = land ? 0 : Math.round(ch * (v.hud ? 0.46 : 0.4)), py = land ? ch * 0.58 : top + (ch - top) * 0.5;
  const sx = cw * (land ? 0.2 : 0.25), SR = Math.min(58, cw * 0.16);
  // where the buttons sit: one big one, two on a slant, three in a triangle, four in a diamond
  const bcx = hasStick ? cw * (land ? 0.8 : nb === 4 ? 0.735 : 0.73) : cw / 2, BR = nb === 1 ? Math.min(76, cw * 0.2) : nb === 2 ? Math.min(54, cw * 0.14) : Math.min(nb === 3 ? 46 : 40, cw * (hasStick ? (nb === 3 ? 0.108 : 0.098) : 0.13)), gap = BR * (nb === 4 ? 1.5 : 1.28);
  const spots = nb === 1 ? [[0, 0]] : nb === 2 ? [[-gap * 0.9, gap * 0.45], [gap * 0.9, -gap * 0.45]] : nb === 3 ? [[-gap, gap * 0.6], [gap, gap * 0.6], [0, -gap * 0.9]] : [[0, -gap], [gap, 0], [-gap, 0], [0, gap]];
  const B = btns.map((b, i) => ({ label: b[0], col: b[1] || '#e8553a', x: bcx + spots[i][0], y: py + spots[i][1], id: null, cdEnd: 0, cdLen: 1, dim: false }));
  setFrame(0, { characters: CHARACTERS, players: [] });
  const spr = document.createElement('canvas'); spr.width = 140; spr.height = 170;
  if (env.me && env.me() && env.me().char) { const old = useCtx(spr.getContext('2d')); try { drawBlob(70, 160, 104, env.me().char, {}); } catch (e) {} useCtx(old); }
  let stick = null, status = v.ready ? 'Try the controls. Tap READY when set.' : v.status || 'Watch the TV', ready = false, lastSent = 0, lx = 0, ly = 0, lb = 0, n = 0, q = [], raf = 0, dirty = false, off = false, tag = null, glowAt = -9, glowCol = '#ffe08a';
  const hud = { myColor: env.myColor ? env.myColor() : '#e8553a' };
  const rb = v.ready ? { x: cw / 2 - 116, y: land ? 8 : top - 70, w: 232, h: 56 } : null;
  if (env.probe) env.probe(() => ({ kind: 'pad', cw, ch, sx, py, SR, rb, ready, off, btns: B.map((b) => ({ x: b.x, y: b.y, r: BR, label: b.label })), hud }));
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const bits = () => B.reduce((a, b, i) => a | (b.id != null ? 1 << i : 0), 0);
  const KEYS = v.keys || ['i', 'l', 'j', 'k'], NUM = ['1', '2', '3', '4'];
  const press = (i, id) => { const b = B[i]; if (!b || b.id != null) return; b.id = id; n++; q.push(i); if (q.length > 4) q.shift(); buzz(12); snd('tap'); push(true); };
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
      if (v.hud && HUDS[v.hud]) { const bh = top - (rb ? 84 : 34); try { HUDS[v.hud](g, { x: 8, y: 6, w: cw - 16, h: bh }, hud, now, v, status); } catch (e) { console.error(e); } if (!rb) outlined(g, status, cw / 2, bh + 26, status.length > 30 ? 13 : 16, '#ffe08a', 'center', 4); }
      else {
        g.drawImage(spr, cw / 2 - 52, 8, 104, 126);
        outlined(g, v.title || '', cw / 2, 162, 26, CREAM, 'center', 6);
        outlined(g, status, cw / 2, 190, status.length > 30 ? 13 : 16, hud.serve ? '#7dff8a' : '#ffe08a', 'center', 4);
        if (v.sub && !rb) outlined(g, v.sub, cw / 2, 214, 13, '#cdb8ee', 'center', 3);
      }
    } else { if (v.hud && HUDS[v.hud]) { try { HUDS[v.hud](g, { x: cw * 0.34, y: 6, w: cw * 0.32, h: ch * 0.52 }, hud, now, v, status); } catch (e) { console.error(e); } } outlined(g, status, cw / 2, ch - 12, 15, '#ffe08a', 'center', 4); }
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
      g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = shade(b.col, 0.55); g.beginPath(); g.arc(b.x, b.y + 7, BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = dull ? shade(b.col, 0.72) : down ? shade(b.col, 1.25) : b.col; g.globalAlpha = (off ? 0.3 : 1) * (b.dim ? 0.55 : 1); g.beginPath(); g.arc(b.x, b.y + (down ? 5 : 0), BR, 0, 7); g.fill(); g.stroke();
      if (cool > 0) { g.fillStyle = 'rgba(42,22,12,.35)'; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, BR - 3, -Math.PI / 2, -Math.PI / 2 + cool * Math.PI * 2); g.closePath(); g.fill(); }
      const words = b.label.split(' '), fs = Math.max(11, Math.min(26, BR * (b.label.length > 7 ? 0.36 : b.label.length > 4 ? 0.44 : 0.56)));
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
