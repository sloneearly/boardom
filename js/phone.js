// BOARDOM phone controller. Shows whatever "view" the TV sends and sends back taps.
import { joinRoom, cleanCode, LOCAL, LOCAL_CODE } from './net.js?v=11271725';

const $ = (id) => document.getElementById(id);
const main = $('main');
const params = new URLSearchParams(location.search);
const SLOT = params.get('slot') || '';             // debug page: keeps fake phones apart
const AUTO = params.get('auto');                   // debug page: join with this name right away
const K = (k) => 'boardom_' + SLOT + k;
const store = {
  get: (k) => { try { return localStorage.getItem(K(k)); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(K(k), v); } catch (e) {} },
  del: (k) => { try { localStorage.removeItem(K(k)); } catch (e) {} },
};

let link = null, code = '', wantName = '', joined = false, triedJoin = false, sawRoom = false;
let view = null, me = null, renderedKey = '';
let timerRAF = null, localTimers = [], cleanups = [];
let diceUI = null, lastCoins = null, lastSoups = null;

// ---------------------------------------------------------------- feedback: every touch makes a sound and a flash
// (iPhones cannot vibrate from a web page, so sound and motion carry it there.)
let AC = null;
function unlock() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } else if (AC.state === 'suspended') AC.resume(); }
document.addEventListener('pointerdown', unlock, true);
function tone(f, d, type = 'square', v = 0.06, slide = 0, delay = 0) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t0 + d);
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
const SND = {
  tap: () => tone(520, 0.05, 'triangle', 0.09, 260),
  ok: () => { tone(659, 0.07); tone(988, 0.12, 'square', 0.06, 0, 0.07); },
  no: () => tone(180, 0.18, 'square', 0.05),
  turn: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.06, 0, i * 0.08)),
  rattle: () => { for (let i = 0; i < 5; i++) tone(900 + Math.random() * 1200, 0.03, 'square', 0.03, 0, i * 0.05); },
  land: () => { tone(120, 0.2, 'sine', 0.25, -60); tone(784, 0.1, 'square', 0.06, 0, 0.05); tone(1175, 0.2, 'square', 0.06, 0, 0.13); },
  coin: () => { tone(988, 0.06); tone(1319, 0.16, 'square', 0.06, 0, 0.06); },
  lose: () => tone(300, 0.3, 'sawtooth', 0.05, -160),
  shout: () => tone(700, 0.08, 'triangle', 0.08, 300),
};
const snd = (n) => { if (SND[n]) SND[n](); };
const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
function flash(color) {
  const f = document.getElementById('flash'); if (!f) return;
  f.style.background = color || '#fff'; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}

// ---------------------------------------------------------------- connection
function connect(newCode, name) {
  if (link) link.close();
  code = newCode; wantName = name || ''; joined = false; triedJoin = false; sawRoom = false; view = null; renderedKey = '';
  link = joinRoom(code, {
    onOpen: () => { sawRoom = true; link.send({ type: 'hello', role: 'phone', pid: store.get('pid_' + code) }); },
    onMsg,
    onStatus: (s) => {
      $('banner').style.display = joined && s !== 'open' ? 'block' : 'none';
      if (!joined && s === 'noroom' && !sawRoom) showJoin(`Can't find room ${code}. Check the code on the TV. (${link.info()})`);
    },
  });
}
const send = (o) => link && link.send(o);
window.__via = () => (link ? link.via() + ' / ' + link.info() : ''); // for troubleshooting

function onMsg(m) {
  if (!m) return;
  if (m.type === 'joined') {
    joined = true;
    store.set('pid_' + code, m.pid); store.set('code', code); store.set('seen', String(Date.now()));
    $('banner').style.display = 'none';
  }
  if (m.type === 'need_join') {
    joined = false; store.del('pid_' + code); view = null; renderedKey = '';
    if (m.kicked) { wantName = ''; return showJoin('You were removed from the game. You can join again.'); }
    if (wantName && !triedJoin) { triedJoin = true; return send({ type: 'join', name: wantName }); }
    if (m.inProgress) return showInProgress();
    showJoin();
  }
  if (m.type === 'error') showJoin(m.msg);
  if (m.type === 'paused') $('paused').style.display = m.on ? 'flex' : 'none';
  if (m.type === 'view') {
    me = m.me; view = m.view;
    $('paused').style.display = m.paused ? 'flex' : 'none';
    store.set('seen', String(Date.now()));
    drawHeader(); render();
  }
}

// Keep the screen awake during the game where the browser allows it.
let wake = null;
async function stayAwake() { try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
document.addEventListener('pointerdown', stayAwake);
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) stayAwake(); });

// ---------------------------------------------------------------- little DOM helpers
function drawHeader() {
  if (!me) return;
  $('hdr').style.display = 'flex';
  $('dot').style.background = me.color;
  $('nm').textContent = me.name + (me.vip ? ' (VIP)' : '');
  $('st').textContent = `SOUP ${me.soups}  $${me.coins}`;
  if (lastCoins != null && (me.coins !== lastCoins || me.soups !== lastSoups)) {
    const d = me.coins - lastCoins, up = me.soups > lastSoups || d > 0;
    const st = $('st'); st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump');
    if (d) { const f = el('div', { class: 'delta ' + (d > 0 ? 'up' : 'down'), text: (d > 0 ? '+' : '') + d }); document.body.appendChild(f); setTimeout(() => f.remove(), 900); }
    snd(up ? 'coin' : 'lose'); if (!up) buzz(80);
  }
  lastCoins = me.coins; lastSoups = me.soups;
}
function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v);
  }
  for (const k of [].concat(kids)) if (k) e.appendChild(k);
  return e;
}
// pointerdown feels much snappier than click on phones
function tapBtn(label, fn, cls = 'btn') {
  const b = el('button', { class: cls, text: label });
  let fired = false;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.disabled) return; unlock(); b.classList.add('down'); snd('tap'); buzz(8); fn(b); fired = true; });
  b.addEventListener('pointerup', () => b.classList.remove('down'));
  b.addEventListener('pointerleave', () => b.classList.remove('down'));
  b.addEventListener('click', () => { if (!fired && !b.disabled) fn(b); fired = false; });
  return b;
}
function answer(v) { send({ type: 'input', token: view.token, value: v }); snd('ok'); flash(me ? me.color : '#fff'); }
function clearScreen() {
  main.innerHTML = '';
  localTimers.forEach(clearInterval); localTimers = [];
  cleanups.forEach((f) => f()); cleanups = [];
  if (timerRAF) { cancelAnimationFrame(timerRAF); timerRAF = null; }
  $('timer').style.width = '0';
}
function startTimerBar(duration) {
  if (!duration) return;
  const start = performance.now(), bar = $('timer');
  const tick = () => {
    const k = Math.max(0, 1 - (performance.now() - start) / duration);
    bar.style.width = k * 100 + '%'; bar.style.background = k < 0.25 ? '#d9463b' : '#5bb04a';
    if (k > 0) timerRAF = requestAnimationFrame(tick);
  };
  tick();
}

// ---------------------------------------------------------------- joining
function showJoin(err) {
  clearScreen(); $('hdr').style.display = 'none'; renderedKey = '';
  const codeIn = el('input', { type: 'text', class: 'code', maxlength: 4, placeholder: 'CODE', value: code || '', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Room code' });
  const nameIn = el('input', { type: 'text', maxlength: 12, placeholder: 'YOUR NAME', value: store.get('name') || '', autocomplete: 'off', 'aria-label': 'Your name' });
  codeIn.addEventListener('input', () => { codeIn.value = cleanCode(codeIn.value); if (codeIn.value.length === 4 && !nameIn.value) nameIn.focus(); });
  const go = () => {
    const c = cleanCode(codeIn.value), n = nameIn.value.trim();
    if (c.length !== 4) return codeIn.focus();
    if (!n) return nameIn.focus();
    store.set('name', n);
    showConnecting(c);
    connect(c, n);
  };
  nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  main.append(el('h1', { text: 'BOARDOM' }));
  if (err) main.append(el('p', { class: 'err', text: err }));
  main.append(el('p', { text: 'Room code from the TV:' }), codeIn, el('p', { text: 'Your name:' }), nameIn, tapBtn('JOIN', go));
}
function showConnecting(c) {
  clearScreen(); $('hdr').style.display = 'none';
  const info = el('p', { class: 'small', text: '' });
  // Shows what each route is doing, so a screenshot of a stuck phone tells us why.
  localTimers.push(setInterval(() => { info.textContent = link ? link.info() : ''; }, 400));
  main.append(el('h1', { text: 'BOARDOM' }), el('p', { text: `Looking for room ${c}...` }), info, tapBtn('Use a different code', () => { if (link) link.close(); link = null; showJoin(); }, 'btn small'));
}
function showInProgress() {
  clearScreen(); $('hdr').style.display = 'none';
  const nameIn = el('input', { type: 'text', maxlength: 12, placeholder: 'YOUR NAME', value: store.get('name') || '', 'aria-label': 'Your name' });
  main.append(
    el('h1', { text: 'BOARDOM' }),
    el('p', { text: `Room ${code} is in the middle of a game. Watch the TV and heckle.` }),
    el('p', { class: 'small', text: 'Were you in this game? Type the exact name you used to get your seat back.' }),
    nameIn,
    tapBtn('GET MY SEAT BACK', () => { const n = nameIn.value.trim(); if (!n) return nameIn.focus(); store.set('name', n); send({ type: 'join', name: n }); }),
    tapBtn('Use a different code', () => { if (link) link.close(); link = null; code = ''; showJoin(); }, 'btn small'),
  );
}

// ---------------------------------------------------------------- game screens
function render() {
  if (!view) return;
  const { duration, ...rest } = view;
  const key = JSON.stringify(rest);
  if (key === renderedKey) return;
  renderedKey = key;
  // the dice keep tumbling on screen until the TV sends back what they landed on
  if (view.screen === 'dice' && view.vals && diceUI && diceUI.alive) return diceUI.land(view.vals);
  clearScreen();
  if (view.vibrate) { buzz([60, 40, 60]); snd('turn'); flash('#ffe08a'); }
  if (view.flash) { snd('turn'); flash(me ? me.color : '#fff'); buzz([80, 50, 80]); }
  if (duration && view.token) startTimerBar(duration);
  (SCREENS[view.screen] || SCREENS.wait)(view);
}
function colorBig(b) { if (me) b.style.background = me.color; }

// Heckle buttons and the shout box. Shown on every waiting screen so no phone is ever dead.
function crowdTools(v) {
  if (!v.hk) return;
  const g = el('div', { class: 'heckles' });
  v.hk.forEach((h, i) => g.append(tapBtn(h, () => { send({ type: 'heckle', i }); snd('shout'); }, 'btn small')));
  const inp = el('input', { type: 'text', maxlength: 10, placeholder: 'SHOUT...', class: 'shout', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Shout up to 10 letters at the TV' });
  const go = () => { const s = inp.value.trim(); if (!s) return inp.focus(); send({ type: 'shout', text: s }); snd('shout'); flash(me ? me.color : '#fff'); inp.value = ''; };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  main.append(g, el('div', { class: 'shoutrow' }, [inp, tapBtn('!', go, 'btn small')]));
}

const SCREENS = {
  wait(v) {
    if (v.final) main.append(el('h2', { text: `You placed #${v.final}` }));
    main.append(el('p', { text: v.msg || 'Look at the TV.' }));
    if (v.canRepick) main.append(tapBtn('Change character', () => send({ type: 'pickchar', char: null })));
    crowdTools(v);
  },
  // one big word, plus the heckle buttons so there is always something to press
  big(v) {
    main.append(el('h1', { class: v.text.length > 9 ? 'mid' : '', text: v.text }));
    if (v.sub) main.append(el('p', { text: v.sub }));
    crowdTools(v);
  },
  ready(v) {
    main.append(el('h2', { text: v.name }), el('p', { class: 'how', text: v.how }));
    if (v.team) main.append(el('p', { class: 'team ' + (v.team[0] === 'R' ? 'red' : 'blue'), text: v.team }));
    const b = tapBtn('READY!', (btn) => { btn.disabled = true; answer('go'); }, 'btn big half'); colorBig(b);
    main.append(b);
    if (v.practice) main.append(tapBtn('practice first', () => answer('practice'), 'btn small'));
  },
  dice(v) {
    const n = v.n || 1, size = 150;
    const cvs = el('canvas', { width: n * 190, height: 230, class: 'dicecv', 'aria-label': 'Tap to roll the dice' });
    const g = cvs.getContext('2d'), label = el('h1', { text: 'TAP!' });
    const ui = diceUI = { alive: true, state: 'idle', t0: performance.now(), vals: null, landAt: 0, raf: 0, land(vals) { ui.vals = vals; if (ui.state === 'idle') { ui.state = 'tumble'; ui.t0 = performance.now(); snd('rattle'); } } };
    const roll = () => { if (ui.state !== 'idle') return; ui.state = 'tumble'; ui.t0 = performance.now(); snd('rattle'); buzz(30); label.textContent = '...'; answer(true); };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); roll(); });
    const face = (x, y, s, f, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = 'rgba(20,8,30,.35)'; g.fillRect(-s / 2 + 6, -s / 2 + 10, s, s);
      g.fillStyle = '#fffaf0'; g.strokeStyle = '#2a160c'; g.lineWidth = 8; g.beginPath(); g.roundRect ? g.roundRect(-s / 2, -s / 2, s, s, 22) : g.rect(-s / 2, -s / 2, s, s); g.fill(); g.stroke();
      const d = s * 0.27, r = s * 0.095, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[f];
      g.fillStyle = f === 1 ? '#d9463b' : '#2a160c';
      for (const [px, py] of P) { g.beginPath(); g.arc(px * d, py * d, f === 1 ? r * 1.5 : r, 0, 7); g.fill(); }
      g.restore();
    };
    const loop = (now) => {
      if (!ui.alive) return;
      const tt = (now - ui.t0) / 1000;
      if (ui.state === 'tumble' && ui.vals && tt > 0.85) { ui.state = 'landed'; ui.landAt = now; snd('land'); buzz([40, 30, 90]); flash('#fff'); label.textContent = String(ui.vals.reduce((a, b) => a + b, 0)); label.classList.add('pop'); }
      if (ui.state === 'tumble' && tt > 0.4 && Math.floor(tt * 4) !== Math.floor((tt - 0.017) * 4)) snd('rattle');
      g.clearRect(0, 0, cvs.width, cvs.height);
      for (let i = 0; i < n; i++) {
        const x = 95 + i * 190; let y = 120, rot = 0, f = 1 + ((Math.floor(now / 500) + i * 2) % 6), s = size;
        if (ui.state === 'idle') { y += Math.sin(now / 260 + i) * 9; rot = Math.sin(now / 420 + i * 2) * 0.12; }
        else if (ui.state === 'tumble') { y += -Math.abs(Math.sin(tt * 9 + i)) * 46; rot = tt * (13 + i * 4) * (i ? -1 : 1); f = 1 + Math.floor(Math.random() * 6); }
        else { const a = (now - ui.landAt) / 1000; f = ui.vals[i] || 1; s = size * (1 + 0.3 * Math.exp(-a * 9) * Math.cos(a * 24)); }
        face(x, y, s, f, rot);
      }
      ui.raf = requestAnimationFrame(loop);
    };
    ui.raf = requestAnimationFrame(loop);
    cleanups.push(() => { ui.alive = false; cancelAnimationFrame(ui.raf); if (diceUI === ui) diceUI = null; });
    main.append(cvs, label);
    if (v.vals) ui.land(v.vals); // the TV rolled for us (we were too slow)
  },
  pickchar(v) {
    const grid = el('div', { class: 'chars' });
    for (const c of v.chars) {
      const b = tapBtn('', () => { if (!c.taken) send({ type: 'pickchar', char: c.id }); }, 'btn char' + (c.taken ? ' taken' : ''));
      b.append(el('div', { class: 'blob', style: `background:${c.color}` }), el('span', { text: c.taken ? 'TAKEN' : c.name }));
      if (c.taken) b.disabled = true;
      grid.append(b);
    }
    main.append(el('h2', { text: 'Pick your blob' }), grid);
  },
  vip(v) {
    main.append(el('h2', { text: 'You are the VIP' }), el('p', { text: `${v.count} player${v.count === 1 ? '' : 's'} in${v.bots ? ` (${v.bots} bot${v.bots === 1 ? '' : 's'})` : ''}. ${v.allPicked ? 'Start when everyone is here.' : 'Waiting for everyone to pick a blob.'}` }));
    for (const [turns, label] of [[5, 'QUICK: 5 turns'], [10, 'NORMAL: 10 turns'], [15, 'LONG: 15 turns']]) {
      const b = tapBtn(label, () => send({ type: 'start', turns })); b.disabled = !v.allPicked; main.append(b);
    }
    const row = el('div', { class: 'row' });
    const add = tapBtn('+ BOT', () => send({ type: 'addbot' }), 'btn small'); add.disabled = v.count >= v.max;
    const rm = tapBtn('- BOT', () => send({ type: 'rmbot' }), 'btn small'); rm.disabled = !v.bots;
    row.append(add, rm);
    main.append(row, tapBtn('Change character', () => send({ type: 'pickchar', char: null }), 'btn small'));
  },
  button(v) {
    if (v.sub) main.append(el('p', { text: v.sub }));
    const b = tapBtn(v.label, (btn) => { btn.disabled = true; btn.classList.add('picked'); answer(true); }, 'btn' + (v.big ? ' big' : ''));
    if (v.big) colorBig(b);
    main.append(b);
  },
  choice(v) {
    main.append(el('h2', { text: v.prompt }));
    if (v.sub) main.append(el('p', { class: 'small', text: v.sub }));
    const box = el('div', { class: v.grid ? 'grid' + (v.options.length > 6 ? ' tight' : '') : 'list' });
    for (const o of v.options) {
      const b = tapBtn(o.label, (btn) => { box.querySelectorAll('button').forEach((x) => (x.disabled = true)); btn.classList.add('picked'); answer(o.id); });
      if (o.sub) b.append(el('small', { text: o.sub }));
      box.append(b);
    }
    main.append(box);
  },
  text(v) {
    const max = v.max || 60;
    const ta = el('textarea', { maxlength: max, placeholder: 'Be funny...' });
    const count = el('p', { class: 'small', text: `0 / ${max}` });
    ta.addEventListener('input', () => (count.textContent = `${ta.value.length} / ${max}`));
    main.append(el('h2', { text: v.prompt }), ta, count, tapBtn('SUBMIT', () => { if (!ta.value.trim()) return ta.focus(); answer(ta.value); }));
  },
  mash(v) {
    let n = 0; const num = el('div', { class: 'big-num', text: '0' });
    const dur = v.duration || 8000, start = performance.now();
    const b = el('button', { class: 'btn big', text: v.label || 'MASH!' }); colorBig(b);
    if (v.color) b.style.background = v.color;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (performance.now() - start > dur || $('paused').style.display === 'flex') return;
      n++; num.textContent = n; send({ type: 'tap' }); tone(300 + Math.min(900, n * 14), 0.04, 'triangle', 0.07); num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 50);
    });
    startTimerBar(dur);
    main.append(num, b);
  },
  tap(v) {
    const b = el('button', { class: 'btn big', text: v.label });
    b.style.background = v.color || '#7a4a2a';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); send({ type: 'tap' }); b.classList.add('down'); snd('ok'); flash('#fff'); buzz(20); });
    b.addEventListener('pointerup', () => b.classList.remove('down'));
    main.append(b);
  },
  whack(v) {
    let score = 0; const dur = v.duration || 15000, start = performance.now();
    const sc = el('div', { class: 'big-num', text: '0' });
    const grid = el('div', { class: 'whack' }); const holes = [];
    const clear = (h) => { h.dataset.kind = ''; h.innerHTML = ''; h.classList.remove('bomb'); };
    for (let i = 0; i < 9; i++) {
      const h = el('div', { class: 'hole' }); h.dataset.kind = '';
      h.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (performance.now() - start > dur) return;
        if (h.dataset.kind === 'z') { score++; if (navigator.vibrate) navigator.vibrate(15); }
        else if (h.dataset.kind === 'b') { score -= 2; if (navigator.vibrate) navigator.vibrate(200); }
        else return;
        clear(h);
        sc.textContent = score; send({ type: 'score', value: score });
      });
      holes.push(h); grid.append(h);
    }
    const spawn = () => {
      if (performance.now() - start > dur) { holes.forEach(clear); return; }
      const free = holes.filter((h) => !h.dataset.kind); if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      const bomb = Math.random() < 0.2;
      h.dataset.kind = bomb ? 'b' : 'z';
      if (bomb) { h.classList.add('bomb'); h.textContent = 'BOMB'; }
      else h.append(el('img', { src: 'assets/zimblort_icon.png', alt: 'Zimblort' }));
      setTimeout(() => { if (h.dataset.kind) clear(h); }, 650 + Math.random() * 500);
    };
    localTimers.push(setInterval(spawn, 380));
    startTimerBar(dur);
    main.append(sc, grid);
  },
  // Copy Blob: four colored pads
  pads(v) {
    const COLORS = ['#d9463b', '#4a6fd1', '#2faa4a', '#f0b429'];
    let n = 0; const count = el('p', { text: `0 / ${v.len}` });
    const grid = el('div', { class: 'pads' });
    COLORS.forEach((c, i) => {
      const b = el('button', { class: 'pad', 'aria-label': 'Pad ' + (i + 1) }); b.style.background = c;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (n >= v.len) return;
        n++; count.textContent = `${n} / ${v.len}`; send({ type: 'pad', i });
        b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 140);
      });
      grid.append(b);
    });
    main.append(el('h2', { text: 'Repeat the pattern' }), count, grid);
  },
  // Stack Attack: a can slides back and forth, tap to drop it on the tower
  stack(v) {
    const dur = v.duration || 20000, start = performance.now();
    const cw = Math.min(360, main.clientWidth - 8), ch = Math.min(430, Math.max(260, innerHeight - 250)), bh = 30;
    const cvs = el('canvas', { width: cw, height: ch, class: 'stackcv', 'aria-label': 'Tap to drop the can' });
    const g = cvs.getContext('2d');
    const sc = el('div', { class: 'big-num', text: '0' });
    let tower = [{ x: cw / 2 - 70, w: 140 }], cur = { x: 0, w: 140, dir: 1 }, speed = cw * 0.55, score = 0, dead = false, last = start, raf = 0;
    const drop = () => {
      if (dead || performance.now() - start > dur) return;
      const top = tower[tower.length - 1], x0 = Math.max(cur.x, top.x), x1 = Math.min(cur.x + cur.w, top.x + top.w);
      if (x1 - x0 < 4) { dead = true; if (navigator.vibrate) navigator.vibrate(200); return; }
      tower.push({ x: x0, w: x1 - x0 }); score++; sc.textContent = score; send({ type: 'score', value: score });
      if (navigator.vibrate) navigator.vibrate(12);
      speed *= 1.07; cur = { x: score % 2 ? cw - (x1 - x0) : 0, w: x1 - x0, dir: score % 2 ? -1 : 1 };
    };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const over = dead || now - start > dur;
      if (!over) { cur.x += cur.dir * speed * dt; if (cur.x < 0) { cur.x = 0; cur.dir = 1; } if (cur.x + cur.w > cw) { cur.x = cw - cur.w; cur.dir = -1; } }
      g.clearRect(0, 0, cw, ch);
      g.fillStyle = '#2a1b52'; g.fillRect(0, 0, cw, ch);
      const show = Math.floor((ch - 80) / bh), first = Math.max(0, tower.length - show);
      g.lineWidth = 3; g.strokeStyle = '#2a160c';
      tower.slice(first).forEach((b, i) => { const y = ch - (i + 1) * bh; g.fillStyle = (first + i) % 2 ? '#f0c22a' : '#e8553a'; g.fillRect(b.x, y, b.w, bh - 2); g.strokeRect(b.x, y, b.w, bh - 2); });
      if (!over) { const y = ch - (tower.length - first + 1) * bh - 14; g.fillStyle = '#fff4d6'; g.fillRect(cur.x, y, cur.w, bh - 2); g.strokeRect(cur.x, y, cur.w, bh - 2); }
      else { g.fillStyle = '#fff4d6'; g.font = '22px VCR, monospace'; g.textAlign = 'center'; g.fillText(dead ? 'MISSED! Tower done.' : 'TIME!', cw / 2, 40); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    startTimerBar(dur);
    main.append(sc, cvs, el('p', { class: 'small', text: 'Tap the box to drop the can.' }));
  },
  // Inebriated Steering: your own windshield. The controls answer late and the road sways.
  steer(v) {
    const LEN = v.len || 1000, dur = v.duration || 60000, seed = v.seed || 1;
    const cw = Math.min(520, Math.max(260, main.clientWidth - 4)), ch = Math.max(260, Math.min(innerHeight - 110, 620));
    const cvs = el('canvas', { width: cw, height: ch, class: 'steercv', 'aria-label': 'Drag left and right to steer' });
    const g = cvs.getContext('2d');
    const rnd = (i, s = 0) => { const q = Math.sin(i * 127.1 + seed * 0.013 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
    const curve = (z) => Math.sin(z * 0.011 + seed) * 0.9 + Math.sin(z * 0.027 + seed * 2) * 0.5;
    const obs = []; for (let i = 0, z = 90; z < LEN - 30; i++, z += 42 + rnd(i) * 36) obs.push({ z, x: [-0.62, 0, 0.62][Math.floor(rnd(i, 1) * 3)], kind: Math.floor(rnd(i, 2) * 3), hit: false });
    let z = 0, x = 0, speed = 0, lives = 3, input = 0, spin = 0, over = '', last = performance.now(), sent = 0, raf = 0;
    const start = last, hist = [];
    const setIn = (e) => { const r = cvs.getBoundingClientRect(); input = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.6)); };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); try { cvs.setPointerCapture(e.pointerId); } catch (err) {} setIn(e); });
    cvs.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setIn(e); });
    const report = (crash) => send({ type: 'score', d: Math.round(z), l: lives, crash: !!crash });
    const HALF = 0.44, hz = ch * 0.38, cxAt = (dz, k) => cw / 2 + curve(z + dz) * dz * dz * 0.02 - x * cw * HALF * k;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000), tt = (now - start) / 1000; last = now;
      if (!over && $('paused').style.display !== 'flex') {
        hist.push([now, input]); while (hist.length > 2 && hist[1][0] < now - 380) hist.shift();
        const late = hist[0][1], sway = Math.sin(tt * 1.1) * 0.45 + Math.sin(tt * 2.7) * 0.2;
        const top = Math.abs(x) > 1.05 ? 0.4 : 1; speed += ((spin > 0 ? 0.1 : top) - speed) * dt * (spin > 0 ? 4 : 0.9);
        z += speed * 30 * dt;
        x += (late * 1.6 + sway * 0.5) * dt * (0.4 + speed) - curve(z) * speed * dt * 0.5;
        x = Math.max(-1.7, Math.min(1.7, x));
        if (spin > 0) spin -= dt;
        for (const o of obs) if (!o.hit && o.z - z < 1.6 && o.z - z > -1 && Math.abs(o.x - x) < 0.27) { o.hit = true; lives--; spin = 0.9; snd('lose'); buzz(200); flash('#d9463b'); report(true); if (lives <= 0) over = 'WRECKED'; }
        if (z >= LEN) { z = LEN; over = 'FINISH!'; snd('land'); flash('#ffe08a'); report(); }
        if (now - start > dur) over = over || 'TIME!';
        if (now - sent > 200) { sent = now; report(); }
      }
      g.save(); g.clearRect(0, 0, cw, ch);
      g.translate(cw / 2, ch / 2); g.rotate(Math.sin(tt * 1.3) * 0.06 + (spin > 0 ? Math.sin(spin * 22) * 0.35 : 0)); g.scale(1.2, 1.2); g.translate(-cw / 2, -ch / 2);
      const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#ffb98a'); sky.addColorStop(1, '#ffe0b0'); g.fillStyle = sky; g.fillRect(-60, -60, cw + 120, hz + 62);
      g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(cw * 0.5 - curve(z) * 40, hz - 26, 34, 0, 7); g.fill();
      for (let y = ch + 60; y > hz; y -= 3) {
        const k = (y - hz) / (ch - hz), dz = 5 / k, wz = z + dz, band = Math.floor(wz / 5) % 2, cx = cxAt(dz, k), hw = cw * HALF * k;
        g.fillStyle = band ? '#7cc068' : '#6db45a'; g.fillRect(-60, y - 3, cw + 120, 3.6);
        g.fillStyle = band ? '#fffaf0' : '#d9463b'; g.fillRect(cx - hw * 1.12, y - 3, hw * 2.24, 3.6);
        g.fillStyle = band ? '#62626e' : '#5a5a66'; g.fillRect(cx - hw, y - 3, hw * 2, 3.6);
        if (band) { g.fillStyle = '#fffaf0'; g.fillRect(cx - hw * 0.03, y - 3, hw * 0.06, 3.6); }
      }
      const fz = LEN - z; if (fz > 1 && fz < 110) { const k = 5 / fz, y = hz + k * (ch - hz), cx = cxAt(fz, k), hw = cw * HALF * k, h = Math.max(4, 70 * k); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2a160c' : '#fff'; g.fillRect(cx - hw + i * hw / 5, y - h, hw / 5 + 1, h); } }
      for (let i = obs.length - 1; i >= 0; i--) {
        const o = obs[i], dz = o.z - z; if (o.hit || dz < 1 || dz > 110) continue;
        const k = 5 / dz, y = hz + k * (ch - hz), sx = cxAt(dz, k) + o.x * cw * HALF * k, s = Math.min(170, 150 * k);
        g.lineWidth = Math.max(1, s * 0.05); g.strokeStyle = '#2a160c';
        if (o.kind === 0) { g.fillStyle = '#f08a2a'; g.beginPath(); g.moveTo(sx - s * 0.3, y); g.lineTo(sx, y - s * 0.8); g.lineTo(sx + s * 0.3, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(sx - s * 0.14, y - s * 0.42, s * 0.28, s * 0.1); }
        else if (o.kind === 1) { g.fillStyle = '#d9463b'; g.fillRect(sx - s * 0.26, y - s * 0.7, s * 0.52, s * 0.7); g.strokeRect(sx - s * 0.26, y - s * 0.7, s * 0.52, s * 0.7); g.fillStyle = '#fff4d6'; g.fillRect(sx - s * 0.26, y - s * 0.45, s * 0.52, s * 0.14); }
        else { g.fillStyle = '#f0c22a'; g.fillRect(sx - s * 0.24, y - s * 0.62, s * 0.48, s * 0.62); g.strokeRect(sx - s * 0.24, y - s * 0.62, s * 0.48, s * 0.62); g.fillStyle = '#d9463b'; g.fillRect(sx - s * 0.24, y - s * 0.4, s * 0.48, s * 0.18); }
      }
      g.restore();
      g.globalAlpha = 0.3; g.drawImage(cvs, Math.sin(tt * 2.1) * 12, Math.cos(tt * 1.7) * 7); g.globalAlpha = 1; // seeing double
      // dashboard: your hands answer right away, the car does not
      g.fillStyle = me ? me.color : '#e8553a'; g.strokeStyle = '#2a160c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-10, ch + 10); g.lineTo(cw * 0.12, ch - 54); g.lineTo(cw * 0.88, ch - 54); g.lineTo(cw + 10, ch + 10); g.closePath(); g.fill(); g.stroke();
      g.save(); g.translate(cw / 2, ch - 40); g.rotate(input * 1.3); g.strokeStyle = '#2a160c'; g.lineWidth = 17; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); g.strokeStyle = '#fff4d6'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.moveTo(-46, 0); g.lineTo(46, 0); g.stroke(); g.restore();
      g.fillStyle = 'rgba(20,8,30,.55)'; g.fillRect(10, 10, cw - 20, 16); g.fillStyle = '#ffe08a'; g.fillRect(12, 12, (cw - 24) * (z / LEN), 12);
      for (let i = 0; i < 3; i++) { g.fillStyle = i < lives ? '#e8324a' : 'rgba(20,8,30,.4)'; g.beginPath(); g.arc(24 + i * 26, 46, 9, 0, 7); g.fill(); }
      if (over) { g.fillStyle = 'rgba(20,8,30,.6)'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff4d6'; g.font = '44px VCR, monospace'; g.textAlign = 'center'; g.fillText(over, cw / 2, ch / 2); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    startTimerBar(dur);
    main.append(cvs);
  },
  again(v) {
    main.append(el('h1', { text: `#${v.place}` }), el('p', { text: 'Game over! Same crew, one more round?' }), tapBtn('PLAY AGAIN', () => send({ type: 'again' })));
  },
};

// ---------------------------------------------------------------- start
(function start() {
  const urlCode = cleanCode(params.get('c') || location.hash.slice(1) || (location.search.match(/^\?([A-Za-z]{4})$/) || [])[1] || '');
  if (LOCAL) { code = LOCAL_CODE; if (AUTO) { store.set('name', AUTO); showConnecting(code); return connect(code, AUTO); } }
  const savedCode = store.get('code'), fresh = Date.now() - Number(store.get('seen') || 0) < 6 * 3600e3;
  const tryCode = urlCode || (fresh ? savedCode : '') || (LOCAL ? LOCAL_CODE : '');
  if (tryCode && store.get('pid_' + tryCode)) { showConnecting(tryCode); return connect(tryCode, store.get('name') || ''); }
  code = urlCode || (LOCAL ? LOCAL_CODE : '');
  showJoin();
})();
