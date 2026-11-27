// BOARDOM phone controller. Shows whatever "view" the TV sends and sends back taps.
import { joinRoom, cleanCode, LOCAL, LOCAL_CODE } from './net.js?v=11271511';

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
let timerRAF = null, localTimers = [];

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
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.disabled) return; b.classList.add('down'); fn(b); fired = true; });
  b.addEventListener('pointerup', () => b.classList.remove('down'));
  b.addEventListener('pointerleave', () => b.classList.remove('down'));
  b.addEventListener('click', () => { if (!fired && !b.disabled) fn(b); fired = false; });
  return b;
}
function answer(v) { send({ type: 'input', token: view.token, value: v }); }
function clearScreen() {
  main.innerHTML = '';
  localTimers.forEach(clearInterval); localTimers = [];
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
  clearScreen();
  if (view.vibrate && navigator.vibrate) navigator.vibrate([60, 40, 60]);
  if (duration && view.token) startTimerBar(duration);
  (SCREENS[view.screen] || SCREENS.wait)(view);
}
function colorBig(b) { if (me) b.style.background = me.color; }

const SCREENS = {
  wait(v) {
    if (v.final) main.append(el('h2', { text: `You placed #${v.final}` }));
    main.append(el('p', { text: v.msg || 'Look at the TV.' }));
    if (v.canRepick) main.append(tapBtn('Change character', () => send({ type: 'pickchar', char: null })));
    if (v.hk) {
      const g = el('div', { class: 'heckles' });
      v.hk.forEach((h, i) => g.append(tapBtn(h, () => send({ type: 'heckle', i }), 'btn small')));
      main.append(el('p', { class: 'small', text: 'Bored? Heckle. It shows up on the TV.' }), g);
    }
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
    const b = tapBtn(v.label, (btn) => { btn.disabled = true; answer(true); }, 'btn' + (v.big ? ' big' : ''));
    if (v.big) colorBig(b);
    main.append(b);
  },
  choice(v) {
    main.append(el('h2', { text: v.prompt }));
    const box = el('div', { class: v.grid ? 'grid' + (v.options.length > 6 ? ' tight' : '') : 'list' });
    for (const o of v.options) box.append(tapBtn(o.label, () => { box.querySelectorAll('button').forEach((b) => (b.disabled = true)); answer(o.id); }));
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
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (performance.now() - start > dur || $('paused').style.display === 'flex') return;
      n++; num.textContent = n; send({ type: 'tap' });
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 50);
    });
    startTimerBar(dur);
    main.append(num, b);
  },
  tap(v) {
    const b = el('button', { class: 'btn big', text: v.label });
    b.style.background = v.color || '#7a4a2a';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); send({ type: 'tap' }); b.classList.add('down'); });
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
