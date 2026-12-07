// BOARDOM admin page. Connects to the TV like a phone does, but with the admin PIN,
// and can fix things while the game is running.
import { joinRoom, cleanCode, LOCAL, LOCAL_CODE } from './net.js?v=12062238';

const $ = (id) => document.getElementById(id);
let link = null, st = null, authed = false;
const editing = () => document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName) && $('panel').contains(document.activeElement);

function connect(code, pin) {
  if (link) link.close();
  authed = false;
  $('err').textContent = 'Connecting...';
  link = joinRoom(code, {
    onOpen: () => link.send({ type: 'hello', role: 'admin', pin }),
    onMsg: (m) => {
      if (m.type === 'admin_bad') { $('err').textContent = 'Wrong PIN.'; link.close(); link = null; }
      if (m.type === 'admin_ok') { authed = true; try { sessionStorage.setItem('boardom_admin', JSON.stringify({ code, pin })); } catch (e) {} $('login').style.display = 'none'; $('panel').style.display = 'block'; }
      if (m.type === 'admin_state') { st = m; update(); }
    },
    onStatus: (s) => { if (!authed && s === 'noroom') $('err').textContent = `Can't find room ${code}.`; if (authed) { const c = $('conn'); if (c) c.textContent = s === 'open' ? '' : ' (reconnecting...)'; } },
  });
}
const cmd = (c, extra) => link && link.send({ type: 'admin', cmd: c, ...extra });

$('go').onclick = () => { const c = cleanCode($('code').value), p = $('pin').value.trim(); if (c.length === 4 && p) connect(c, p); };
$('pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('go').onclick(); });

function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of [].concat(kids)) if (k) e.appendChild(k);
  return e;
}
const btn = (label, fn, cls, disabled) => el('button', { text: label, onclick: fn, class: cls || '', disabled: !!disabled });
// Two-tap confirm, no pop-up dialogs. The "armed" state lives outside the DOM so it
// survives the panel redrawing while the game is running.
const armed = {};
function sure(label, fn, cls, disabled, key = label) {
  const isArmed = () => armed[key] > Date.now();
  const b = btn(isArmed() ? 'Tap again: ' + label : label, () => {
    if (isArmed()) { delete armed[key]; b.textContent = label; fn(); }
    else { armed[key] = Date.now() + 3000; b.textContent = 'Tap again: ' + label; setTimeout(() => { if (!isArmed() && b.isConnected) b.textContent = label; }, 3100); }
  }, cls, disabled);
  return b;
}
// Only rebuild the panel when its structure changes. Numbers and status update in place,
// so buttons stay put under your finger while coins tick up on the TV.
let lastKey = '', dirty = false;
function structKey() {
  const ended = st.step && st.step.kind === 'end';
  return JSON.stringify([st.phase, st.paused, st.step && st.step.kind, ended, st.forcedMg, st.undo > 0, st.players.length, st.players.some((p) => p.waiting),
    st.players.map((p) => [p.id, p.name, p.bot, p.connected, p.via, p.vip, st.cur === p.id, p.waiting, p.items.join()]), st.soups.join()]);
}
function update() {
  const key = structKey();
  if (key !== lastKey) {
    if (editing()) { dirty = true; renderStatusOnly(); return; }
    lastKey = key; dirty = false; render(); return;
  }
  renderStatusOnly();
  for (const inp of document.querySelectorAll('.stepper input')) {
    if (inp === document.activeElement) continue;
    const pl = st.players.find((p) => p.id === inp.dataset.pid);
    if (pl && String(pl[inp.dataset.field]) !== inp.value) inp.value = pl[inp.dataset.field];
  }
  for (const sel of document.querySelectorAll('select[data-field=pos]')) {
    if (sel === document.activeElement) continue;
    const pl = st.players.find((p) => p.id === sel.dataset.pid);
    if (pl && sel.value !== pl.pos) sel.value = pl.pos;
  }
}
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && st && !editing()) { lastKey = ''; update(); } }, 50));
const soupHint = () => 'Someone locked out mid-game? Add a bot, rename it to their name, and have them join with that exact name.';
function stepText() {
  const s = st.step;
  if (st.phase === 'lobby') return 'Lobby';
  if (st.phase === 'resume') return 'Waiting to resume';
  if (!s) return st.phase;
  const cur = st.players.find((p) => p.id === st.cur);
  if (s.kind === 'roll') return `Turn ${s.turn} of ${st.maxTurns}: everybody is rolling`;
  if (s.kind === 'turn') return `Turn ${s.turn} of ${st.maxTurns}: ${cur ? cur.name : '?'} is moving`;
  if (s.kind === 'mg') return `Turn ${s.turn} of ${st.maxTurns}: minigame${st.mg ? ' (' + st.mg + ')' : ''}`;
  return { intro: 'Intro', awards: 'Bonus soups', end: 'Final results' }[s.kind] || s.kind;
}
function statusNode() {
  const waiting = st.players.filter((p) => p.waiting).map((p) => p.name);
  return el('div', { class: 'status', id: 'status' }, [
    el('div', {}, [document.createTextNode('Room '), el('b', { text: st.code }), el('span', { id: 'conn' }), document.createTextNode(st.paused ? '   PAUSED' : '')]),
    el('div', { text: stepText() }),
    el('div', { text: waiting.length ? 'Waiting on: ' + waiting.join(', ') : 'Waiting on: nobody' }),
    el('div', { class: 'hint', text: 'Host says: ' + (st.say || '') }),
  ]);
}
function renderStatusOnly() { const old = $('status'); if (old) old.replaceWith(statusNode()); }

function stepper(label, value, onSet, lo, hi, steps, pid, field) {
  const input = el('input', { type: 'number', value, 'aria-label': label, 'data-pid': pid, 'data-field': field });
  const commit = () => onSet(Math.max(lo, Math.min(hi, Math.round(Number(input.value) || 0))));
  input.onchange = commit;
  const bump = (d) => () => { input.value = Math.max(lo, Math.min(hi, (Number(input.value) || 0) + d)); commit(); };
  return el('div', { class: 'field' }, [el('label', { text: label }), el('div', { class: 'stepper' }, [btn('-' + steps, bump(-steps)), input, btn('+' + steps, bump(steps))])]);
}

function pickSpace(pl) {
  const sel = el('select', { 'aria-label': 'Board space', 'data-pid': pl.id, 'data-field': 'pos' }, st.spaces.map((s) => el('option', { value: s.id, text: s.label + (st.soups.includes(s.id) ? ' (SOUP)' : ''), selected: s.id === pl.pos })));
  sel.onchange = () => cmd('set', { pid: pl.id, pos: sel.value });
  return el('div', { class: 'field' }, [el('label', { text: 'Space' }), sel]);
}
function pickItem(pl) {
  const sel = el('select', { 'aria-label': 'Give item' }, [el('option', { value: '', text: (pl.items.length ? pl.items.join(', ') : 'no items') + ' ...' }), ...st.items.map((i) => el('option', { value: i.id, text: 'Give ' + i.name })), el('option', { value: '-', text: 'Take all items away' })]);
  sel.onchange = () => { if (sel.value === '-') cmd('set', { pid: pl.id, clearItems: true }); else if (sel.value) cmd('set', { pid: pl.id, give: sel.value }); sel.value = ''; };
  return el('div', { class: 'field' }, [el('label', { text: 'Items' }), sel]);
}
function render() {
  const p = $('panel'); p.innerHTML = '';
  const inGame = !['lobby', 'resume'].includes(st.phase);
  const ended = st.step && st.step.kind === 'end';

  p.append(el('section', {}, [el('h1', { text: 'BOARDOM admin' }), statusNode()]));
  // Pause is the one button a host needs in a hurry, so it is big, at the top, and works at any point in a game.
  if (st.phase !== 'lobby' && st.phase !== 'resume') { const pb = btn(st.paused ? 'RESUME THE SHOW' : 'PAUSE THE SHOW', () => cmd('pause', { on: !st.paused }), st.paused ? 'on' : 'warn'); pb.style.cssText = 'width:100%;font-size:22px;padding:16px;position:sticky;top:6px;z-index:2'; p.append(pb); }

  // show control
  const show = el('section', {}, [el('h2', { text: 'The show' })]);
  const b1 = el('div', { class: 'btns' });
  if (st.phase === 'lobby') {
    b1.append(btn('Start: 5 turns', () => cmd('start', { turns: 5 })), btn('Start: 10 turns', () => cmd('start', { turns: 10 })), btn('Start: 15 turns', () => cmd('start', { turns: 15 })), btn('Add bot', () => cmd('addbot'), '', st.players.length >= 8));
  } else {
    b1.append(
      btn('Skip the wait', () => cmd('skipwait'), '', !st.players.some((x) => x.waiting)),
      sure('Skip this step', () => cmd('skipstep'), 'warn', !inGame || ended),
      sure('Redo this step', () => cmd('redo'), 'warn', !inGame || ended),
      sure('Undo last step', () => cmd('undo'), 'warn', !inGame || st.undo < 1),
      btn('Add bot', () => cmd('addbot'), '', st.players.length >= 8),
      sure('End game now', () => cmd('endgame'), 'danger', !inGame || ended),
      sure('Back to lobby', () => cmd('lobby'), 'danger'),
    );
  }
  show.append(b1);
  if (inGame) show.append(el('div', { class: 'hint', text: 'Pause also works from the VIP\'s phone (the II button) and with SPACE on the TV. Skip the wait: answers for anyone who is taking too long. Skip this step: jumps past the current turn or minigame. Redo: replays it from its start. Undo: goes back one more step. A step is the group roll, one player moving, or one minigame.' }));
  p.append(show);

  // minigames
  if (st.phase !== 'resume') {
    const sel = el('select', { 'aria-label': 'Minigame' }, [el('option', { value: '', text: 'Random (normal)' }), ...st.minigames.map((m) => el('option', { value: m.id, text: m.name, selected: st.forcedMg === m.id }))]);
    sel.onchange = () => cmd('nextmg', { id: sel.value || null });
    p.append(el('section', {}, [el('h2', { text: 'Next minigame' }), el('div', { class: 'rowline' }, [sel, sure('Play it right now', () => cmd('mgnow', { id: sel.value || null }), 'warn', !inGame || ended)])]));
  }

  // room settings
  if (st.phase !== 'resume' && st.opts) {
    const o = st.opts, set = (k, v) => cmd('opt', { k, v });
    const talk = el('select', { 'aria-label': 'Typed text' }, [['open', 'Anything goes'], ['mod', 'Block hateful words'], ['strict', 'Block hateful words and swearing'], ['off', 'No shouts at all']].map(([v, text]) => el('option', { value: v, text, selected: o.talk === v })));
    talk.onchange = () => set('talk', talk.value);
    const games = el('div', { class: 'checks' }, st.minigames.map((m) => {
      const c = el('input', { type: 'checkbox', checked: !o.off.includes(m.id) ? '' : null, 'aria-label': m.name });
      c.checked = !o.off.includes(m.id);
      c.onchange = () => set('off', c.checked ? o.off.filter((id) => id !== m.id) : [...o.off, m.id]);
      return el('label', { class: 'check' }, [c, el('span', { text: m.name })]);
    }));
    p.append(el('section', {}, [el('h2', { text: 'Room settings' }),
      el('div', { class: 'btns' }, [btn(o.hide ? 'Room code: HIDDEN on TV' : 'Room code: shown on TV', () => set('hide', !o.hide), o.hide ? 'on' : ''), btn(o.calm ? 'Calm mode: ON' : 'Calm mode: off', () => set('calm', !o.calm), o.calm ? 'on' : ''), btn(o.slow ? 'Long timers: ON' : 'Long timers: off', () => set('slow', !o.slow), o.slow ? 'on' : ''), btn(o.lock ? 'Room: LOCKED' : 'Room: open', () => set('lock', !o.lock), o.lock ? 'on' : '')]),
      el('div', { class: 'rowline' }, [el('label', { text: 'Names, shouts and written answers' }), talk]),
      el('div', { class: 'hint', text: 'Calm mode turns off screen shake, flashes, confetti and the sway in Inebriated Steering, on the TV and every phone. Long timers give everyone more time to answer and slow the Lucky Box bar and the lie detector needle. Lock the room once your people are in and nobody new can join. Untick a minigame and it will not be picked.' }),
      games]));
  }

  // players
  const ps = el('section', {}, [el('h2', { text: `Players (${st.players.length})` })]);
  for (const pl of st.players) {
    const name = el('input', { type: 'text', value: pl.name, maxlength: 12, 'aria-label': 'Name', style: 'width:150px;text-transform:uppercase' });
    name.onchange = () => cmd('set', { pid: pl.id, name: name.value });
    ps.append(el('div', { class: 'player' }, [
      el('div', { class: 'phead' }, [
        name,
        pl.bot ? el('span', { class: 'tag', text: 'BOT' }) : el('span', { class: 'tag ' + (pl.connected ? 'good' : 'bad'), text: pl.connected ? 'connected' + (pl.via && pl.via !== 'local' ? ' (' + pl.via + ')' : '') : 'disconnected' }),
        pl.vip ? el('span', { class: 'tag', text: 'VIP' }) : null,
        st.cur === pl.id ? el('span', { class: 'tag turn', text: 'their turn' }) : null,
        pl.waiting ? el('span', { class: 'tag turn', text: 'waiting on them' }) : null,
        pl.dirty ? el('span', { class: 'tag bad', text: 'dirty $' + pl.dirty }) : null,
      ]),
      el('div', { class: 'fields' }, [
        stepper('Coins', pl.coins, (v) => cmd('set', { pid: pl.id, coins: v }), 0, 9999, 5, pl.id, 'coins'),
        stepper('Soups', pl.soups, (v) => cmd('set', { pid: pl.id, soups: v }), 0, 99, 1, pl.id, 'soups'),
        pickSpace(pl), pickItem(pl),
      ]),
      el('div', { class: 'btns' }, [
        btn(pl.bot ? 'Give seat back to a human' : 'Replace with bot', () => cmd('bot', { pid: pl.id })),
        sure('Kick', () => cmd('kick', { pid: pl.id }), 'danger', false, 'kick' + pl.id),
      ]),
    ]));
  }
  if (!st.players.length) ps.append(el('div', { class: 'hint', text: 'Nobody has joined yet.' }));
  ps.append(el('div', { class: 'hint', id: 'souphint', text: soupHint() }));
  p.append(ps);

  // host speech
  const say = el('input', { type: 'text', maxlength: 140, placeholder: 'Make Hosto Mosto say something', 'aria-label': 'Host line', id: 'sayline' });
  const sayGo = () => { if (say.value.trim()) { cmd('say', { text: say.value }); say.value = ''; } };
  say.addEventListener('keydown', (e) => { if (e.key === 'Enter') sayGo(); });
  p.append(el('section', {}, [el('h2', { text: 'Host microphone' }), el('div', { class: 'rowline' }, [say, btn('Say it', sayGo)])]));
}

// start: local debug mode logs in by itself; otherwise reuse this tab's last login
if (LOCAL) connect(LOCAL_CODE, 'local');
else {
  try { const s = JSON.parse(sessionStorage.getItem('boardom_admin')); if (s) { $('code').value = s.code; $('pin').value = s.pin; connect(s.code, s.pin); } } catch (e) {}
  const u = new URLSearchParams(location.search).get('c'); if (u) $('code').value = cleanCode(u);
}
