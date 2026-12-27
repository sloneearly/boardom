// Minigame worlds. Every minigame is filmed on its own set in Hosto's backlot:
//   SETS      painted backdrops (full screen, light colors so the game stays readable)
//   drawCut   the short cutscene when a minigame begins (title slam, players run in, a silly demo)
//   drawHow   the how-to card: one line and a little animated phone
import { keeping, puppet, still, posed, ctx, W, H, t, S, INK, hash, wobRect, wobPath, fillStroke, txt, txtFit, txtMid, wobText, quiet, drawBlob, drawHosto, drawSoup, drawZimblort, charById, panel, PAPER } from './draw.js?v=12270115';
import { ease, seg, burst, shake, drawDie } from './fx.js?v=12270115';
import { play, crowd } from './audio.js?v=12270115';
import { drawIntern } from './fun_draw.js?v=12270115';
import { cardsOf } from './howto.js?v=12270115';

export const OX = 165;          // minigame drawings are 950 wide, centered on the 1280 screen

// set = backdrop, ctl = which phone picture to show, tune = music (show, sly, action, drive or spooky: see MUSIC in sounds.js)
export const META = {
  mash: { set: 'gym', ctl: 'mash', tune: 'show' }, waiting: { set: 'class', ctl: 'tap', tune: 'sly' }, quickdraw: { set: 'western', ctl: 'tap', tune: 'sly' },
  boxes: { set: 'vault', ctl: 'pick', tune: 'sly' }, greed: { set: 'vault', ctl: 'pick', tune: 'sly' }, quip: { set: 'club', ctl: 'type', tune: 'sly' },
  janken: { set: 'throne', ctl: 'pick', tune: 'show' }, math: { set: 'class', ctl: 'pick', tune: 'show' }, swat: { set: 'yard', ctl: 'mash', tune: 'show' },
  stools: { set: 'club', ctl: 'tap', tune: 'show' }, tug: { set: 'gym', ctl: 'mash', tune: 'show' }, copy: { set: 'club', ctl: 'pads', tune: 'show' },
  colors: { set: 'class', ctl: 'pick', tune: 'show' }, stack: { set: 'site', ctl: 'tap', tune: 'show' }, hotsoup: { set: 'kitchen', ctl: 'pick', tune: 'show' },
  favorite: { set: 'throne', ctl: 'pick', tune: 'sly' }, trapdoor: { set: 'dungeon', ctl: 'pick', tune: 'spooky' }, rigged: { set: 'vault', ctl: 'pick', tune: 'sly' },
  landing: { set: 'sky', ctl: 'tap', tune: 'show' }, orderup: { set: 'kitchen', ctl: 'pick', tune: 'show' }, steer: { set: 'road', ctl: 'steer', tune: 'drive' }, ops: { set: 'arena', ctl: 'twin', tune: 'action' },
  bumper: { set: 'kitchen', ctl: 'twin', tune: 'action' }, paint: { set: 'club', ctl: 'twin', tune: 'action' }, derby: { set: 'road', ctl: 'steer', tune: 'drive' }, ball: { set: 'kitchen', ctl: 'twin', tune: 'action' }, cycles: { set: 'club', ctl: 'twin', tune: 'action' }, putt: { set: 'yard', ctl: 'twin', tune: 'show' }, heist: { set: 'vault', ctl: 'twin', tune: 'sly' },
  flood: { set: 'kitchen', ctl: 'twin', tune: 'action' },
  ctf: { set: 'arena', ctl: 'twin', tune: 'action' }, props: { set: 'arena', ctl: 'twin', tune: 'sly' }, intern: { set: 'yard', ctl: 'twin', tune: 'sly' },
  ghost: { set: 'dungeon', ctl: 'twin', tune: 'spooky' }, charts: { set: 'club', ctl: 'twin', tune: 'action' }, cops: { set: 'vault', ctl: 'twin', tune: 'sly' }, tanks: { set: 'site', ctl: 'twin', tune: 'action' }, extras: { set: 'dungeon', ctl: 'twin', tune: 'spooky' }, balloons: { set: 'sky', ctl: 'twin', tune: 'action' },
  lava: { set: 'dungeon', ctl: 'twin', tune: 'spooky' }, pyro: { set: 'site', ctl: 'twin', tune: 'action' }, standoff: { set: 'western', ctl: 'tap', tune: 'sly' },
  rally: { set: 'yard', ctl: 'twin', tune: 'action' }, swords: { set: 'throne', ctl: 'twin', tune: 'action' }, fix: { set: 'road', ctl: 'steer', tune: 'sly' }, market: { set: 'vault', ctl: 'pick', tune: 'sly' }, alley: { set: 'club', ctl: 'twin', tune: 'show' },
  papz: { set: 'club', ctl: 'twin', tune: 'sly' }, tram: { set: 'road', ctl: 'twin', tune: 'drive' }, turn: { set: 'club', ctl: 'twin', tune: 'show' },
  pies: { set: 'kitchen', ctl: 'twin', tune: 'action' }, storm: { set: 'kitchen', ctl: 'twin', tune: 'action' }, demo: { set: 'road', ctl: 'twin', tune: 'drive' },
  cater: { set: 'kitchen', ctl: 'twin', tune: 'action' }, dogs: { set: 'sky', ctl: 'twin', tune: 'action' }, band: { set: 'club', ctl: 'tap', tune: 'show' },
  safe: { set: 'vault', ctl: 'pick', tune: 'sly' }, makeup: { set: 'club', ctl: 'pick', tune: 'show' }, climb: { set: 'sky', ctl: 'tap', tune: 'action' },
  chairs: { set: 'road', ctl: 'steer', tune: 'drive' }, getaway: { set: 'road', ctl: 'steer', tune: 'drive' }, sets: { set: 'site', ctl: 'twin', tune: 'action' },
  rat: { set: 'vault', ctl: 'twin', tune: 'spooky' }, dolly: { set: 'arena', ctl: 'twin', tune: 'action' }, monster: { set: 'site', ctl: 'twin', tune: 'action' }, fingers: { set: 'club', ctl: 'twin', tune: 'sly' }, quiet: { set: 'class', ctl: 'twin', tune: 'sly' },
  shop: { set: 'kitchen', ctl: 'twin', tune: 'action' }, room: { set: 'club', ctl: 'twin', tune: 'sly' }, crew: { set: 'site', ctl: 'twin', tune: 'action' },
  hit: { set: 'club', ctl: 'twin', tune: 'sly' }, tour: { set: 'dungeon', ctl: 'tap', tune: 'spooky' },
  crash: { set: 'site', ctl: 'tap', tune: 'action' }, fish: { set: 'sky', ctl: 'pick', tune: 'sly' }, air: { set: 'club', ctl: 'pick', tune: 'action' },
  quiz: { set: 'class', ctl: 'twin', tune: 'sly' }, mecha: { set: 'vault', ctl: 'twin', tune: 'action' }, moon: { set: 'sky', ctl: 'twin', tune: 'spooky' },
};
const metaOf = (id) => META[id] || { set: 'club', ctl: 'tap', tune: 'show' };

// ---------------------------------------------------------------- backdrop kit
const GY = 462; // where the floor starts
function wall(a, b) { const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, a); g.addColorStop(1, b || a); ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY + 4); }
function floor(c, line = INK) {
  ctx.fillStyle = c; ctx.fillRect(0, GY, W, H - GY);
  ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.beginPath();
  for (let x = 0; x <= W; x += 40) { const y = GY + (hash(x, 5) - 0.5) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
}
const ink = (lw = 4) => { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); };
function rect(x, y, w, h, fill, seed = 1, lw = 4) { wobRect(x, y, w, h, seed, 2); fillStroke(fill, lw); }
function cloud(x, y, s) { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.1, 0.8], [-0.9, 0.15, 0.7], [0.3, -0.5, 0.75]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s * 0.6, 0, 7); ctx.fill(); } }
function lamps() { // the lighting rig that hangs over every set
  ctx.fillStyle = '#2a1b52'; ctx.fillRect(0, 0, W, 14);
  for (let i = 0; i < 9; i++) { const x = 70 + i * 142; ctx.fillStyle = '#2a160c'; ctx.fillRect(x - 3, 10, 6, 14); ctx.beginPath(); ctx.moveTo(x - 13, 22); ctx.lineTo(x + 13, 22); ctx.lineTo(x + 18, 40); ctx.lineTo(x - 18, 40); ctx.closePath(); ctx.fillStyle = '#3a2166'; ctx.fill(); ink(3); ctx.fillStyle = (i + Math.floor(t * 1.5)) % 4 ? '#fff3a8' : '#ffd23f'; ctx.fillRect(x - 15, 38, 30, 5); }
}
function stageLip() {
  ctx.fillStyle = '#2a1b52'; ctx.fillRect(0, 648, W, 80); ctx.fillStyle = INK; ctx.fillRect(0, 644, W, 6);
  for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(40 + i * 80, 652, 9, Math.PI, 0); ctx.fillStyle = (i + Math.floor(t * 2)) % 3 ? '#8a6a3a' : '#ffe08a'; ctx.fill(); }
}
const lane = () => { ctx.fillStyle = '#fffaf0'; for (let x = -((t * 300) % 160); x < W; x += 160) ctx.fillRect(x, 580, 90, 12); }; // the dashes rush by on the road set
const SETS = {
  gym() {
    wall('#f8e6cc', '#f3d6b0'); ctx.strokeStyle = 'rgba(140,90,40,.18)'; ctx.lineWidth = 3;
    for (let y = 70; y < GY; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let i = 0; i < 12; i++) { const sw = Math.sin(t * 1.4 + i * 0.9) * 9; ctx.beginPath(); ctx.moveTo(40 + i * 110, 52); ctx.lineTo(95 + i * 110, 52); ctx.lineTo(67 + i * 110 + sw, 104); ctx.closePath(); ctx.fillStyle = ['#e8553a', '#f0c22a', '#4a6fd1'][i % 3]; ctx.fill(); ink(3); }
    floor('#ecc078'); ctx.strokeStyle = 'rgba(140,90,40,.25)'; for (let x = -200; x < W + 200; x += 130) { ctx.beginPath(); ctx.moveTo(x, GY + 6); ctx.lineTo(x - 90, H); ctx.stroke(); }
    for (const x of [56, 1224]) { rect(x - 34, 190, 68, 272, '#c98a4a', x); for (let y = 215; y < 450; y += 34) { ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.lineTo(x + 34, y); ink(4); } }
  },
  class() {
    wall('#dff0e0', '#cfe6d2'); floor('#ead7b4');
    ctx.strokeStyle = 'rgba(120,90,50,.22)'; ctx.lineWidth = 3; for (let x = 0; x < W; x += 92) { ctx.beginPath(); ctx.moveTo(x, GY + 6); ctx.lineTo(x - 60, H); ctx.stroke(); }
    rect(28, 150, 138, 190, '#3f6b55', 3); { const c = CHALK[S.mg && S.mg.id] || CHALK.any; txt(c[0], 97, 210, 24, '#e8f4e6', 'center'); txt(c[1], 97, 262, 24, '#e8f4e6', 'center'); } rect(28, 336, 138, 12, '#c98a4a', 4);
    ctx.beginPath(); ctx.arc(1196, 150, 46, 0, 7); fillStroke('#fffaf0', 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1196, 150); ctx.lineTo(1196 + Math.cos(t * 0.8) * 30, 150 + Math.sin(t * 0.8) * 30); ctx.moveTo(1196, 150); ctx.lineTo(1196 + Math.cos(t * 0.07) * 20, 150 + Math.sin(t * 0.07) * 20); ctx.stroke();
    rect(1128, 300, 130, 162, '#e0b070', 6); rect(1140, 318, 106, 44, '#c98a4a', 7); rect(1140, 376, 106, 44, '#c98a4a', 8);
  },
  western() {
    wall('#fde9b0', '#f9c98e'); ctx.beginPath(); ctx.arc(1050, 150, 62, 0, 7); ctx.fillStyle = '#fff3c0'; ctx.fill();
    ctx.fillStyle = '#eba878'; ctx.beginPath(); ctx.moveTo(0, GY); ctx.lineTo(0, 350); ctx.lineTo(120, 350); ctx.lineTo(150, 300); ctx.lineTo(300, 300); ctx.lineTo(340, 380); ctx.lineTo(820, 400); ctx.lineTo(860, 330); ctx.lineTo(1010, 330); ctx.lineTo(1040, 390); ctx.lineTo(W, 380); ctx.lineTo(W, GY); ctx.fill();
    floor('#f4dba6');
    for (const [x, s] of [[70, 1], [1210, 1.2]]) { ctx.fillStyle = '#6fae5a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; wobRect(x - 13 * s, GY - 120 * s, 26 * s, 124 * s, x, 2); fillStroke('#6fae5a', 4); wobRect(x - 44 * s, GY - 84 * s, 22 * s, 44 * s, x + 1, 2); fillStroke('#6fae5a', 4); wobRect(x + 22 * s, GY - 100 * s, 22 * s, 50 * s, x + 2, 2); fillStroke('#6fae5a', 4); }
    rect(1100, 250, 160, 212, '#c98a4a', 11); rect(1088, 232, 184, 30, '#a86a34', 12); txt('SALOON', 1180, 248, 18, '#fff4d6', 'center'); rect(1150, 360, 60, 102, '#6a3f20', 13);
  },
  vault() {
    wall('#e4ebf2', '#d3dde8'); ctx.fillStyle = 'rgba(80,100,130,.25)'; for (let x = 40; x < W; x += 120) for (let y = 70; y < GY; y += 100) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    floor('#cfd8e2');
    ctx.beginPath(); ctx.arc(70, 300, 130, 0, 7); fillStroke('#aab6c6', 6); ctx.beginPath(); ctx.arc(70, 300, 92, 0, 7); fillStroke('#c7d1de', 5);
    ctx.save(); ctx.translate(70, 300); ctx.rotate(t * 0.3); ctx.strokeStyle = INK; ctx.lineWidth = 9; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-56, 0); ctx.lineTo(56, 0); ctx.stroke(); } ctx.restore();
    for (let i = 0; i < 16; i++) { const x = 1130 + (i % 4) * 34 + (Math.floor(i / 4) % 2) * 15, y = GY - 8 - Math.floor(i / 4) * 15; ctx.beginPath(); ctx.ellipse(x, y, 20, 8, 0, 0, 7); fillStroke('#f0c22a', 3); }
  },
  club() {
    wall('#efe0f7', '#e3cff0'); floor('#dcc7ec');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { ctx.fillStyle = 'rgba(138,91,209,.14)'; ctx.beginPath(); const y0 = GY + 6 + j * 46, y1 = y0 + 46; ctx.moveTo(i * 150 - j * 20, y0); ctx.lineTo(i * 150 + 150 - j * 20, y0); ctx.lineTo(i * 150 + 130 - j * 20, y1); ctx.lineTo(i * 150 - 20 - j * 20, y1); ctx.fill(); }
    ctx.fillStyle = '#a81f2c'; for (const x of [0, W]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x ? x - 100 : 100, 0); ctx.quadraticCurveTo(x ? x - 40 : 40, 240, x ? x - 86 : 86, GY); ctx.lineTo(x, GY); ctx.fill(); ink(4); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1150, 14); ctx.lineTo(1150, 78); ctx.stroke();
    ctx.beginPath(); ctx.arc(1150, 112, 36, 0, 7); fillStroke('#dfe6ee', 4); for (let i = 0; i < 9; i++) { ctx.fillStyle = hash(i, Math.floor(t * 4)) > 0.5 ? '#fff' : '#9ab0c8'; ctx.fillRect(1128 + (i % 3) * 16, 92 + Math.floor(i / 3) * 15, 11, 10); }
  },
  throne() {
    wall('#fbe6ea', '#f6d3da'); floor('#f2cbd3');
    ctx.fillStyle = '#d9463b'; ctx.beginPath(); ctx.moveTo(540, GY + 4); ctx.lineTo(740, GY + 4); ctx.lineTo(860, H); ctx.lineTo(420, H); ctx.fill();
    for (const x of [70, 200, 1080, 1210]) { rect(x - 24, 120, 48, 342, '#fffaf0', x); rect(x - 36, 100, 72, 26, '#f0c22a', x + 1); rect(x - 36, 440, 72, 24, '#f0c22a', x + 2); }
    for (const x of [135, 1145]) { ctx.beginPath(); ctx.moveTo(x - 34, 150); ctx.lineTo(x + 34, 150); ctx.lineTo(x + 34, 250); ctx.lineTo(x, 280); ctx.lineTo(x - 34, 250); ctx.closePath(); fillStroke('#8a5bd1', 4); txt('H', x, 205, 34, '#ffe08a', 'center'); }
  },
  yard() {
    wall('#cfeaf8', '#e6f5fb'); cloud(220 + Math.sin(t * 0.1) * 30, 120, 60); cloud(900 - Math.sin(t * 0.13) * 30, 170, 46); cloud(1120, 90, 40);
    for (let x = 0; x < W; x += 54) { rect(x + 4, 360, 46, 106, '#fffaf0', x, 3); ctx.beginPath(); ctx.moveTo(x + 4, 362); ctx.lineTo(x + 27, 338); ctx.lineTo(x + 50, 362); ctx.closePath(); fillStroke('#fffaf0', 3); }
    floor('#c4e6a4'); ctx.strokeStyle = '#8cc46e'; ctx.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = hash(i, 9) * W, y = GY + 20 + hash(i, 8) * 160; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 12); ctx.moveTo(x + 8, y); ctx.lineTo(x + 6, y - 10); ctx.stroke(); }
    rect(46, 300, 30, 164, '#a86a34', 2); wobPath(60, 250, 90, 78, 3, 0.07, 18); fillStroke('#7cc068', 5);
  },
  site() {
    wall('#d9eef7', '#eef8fb'); cloud(300, 130, 50); cloud(760, 100, 62);
    floor('#e8d9ba');
    ctx.strokeStyle = INK; ctx.lineWidth = 6; rect(1190, 120, 30, 344, '#f0c22a', 4); rect(1096, 106, 200, 24, '#f0c22a', 5); // the arm points off the set, clear of the clock
    ctx.lineWidth = 3; ctx.strokeStyle = INK; for (let x = 1104; x < 1280; x += 28) { ctx.beginPath(); ctx.moveTo(x, 108); ctx.lineTo(x + 14, 128); ctx.lineTo(x + 28, 108); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(1130, 130); ctx.lineTo(1130, 190 + Math.sin(t * 1.2) * 8); ctx.stroke(); rect(1116, 190 + Math.sin(t * 1.2) * 8, 28, 22, '#8e9aa8', 6, 3);
    for (const x of [50, 120]) { ctx.beginPath(); ctx.moveTo(x - 20, GY + 2); ctx.lineTo(x, GY - 54); ctx.lineTo(x + 20, GY + 2); ctx.closePath(); fillStroke('#e8553a', 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 10, GY - 28, 20, 8); }
    rect(30, 250, 150, 20, '#b0b8c4', 7); rect(40, 270, 16, 190, '#b0b8c4', 8); rect(154, 270, 16, 190, '#b0b8c4', 9);
  },
  kitchen() {
    wall('#f6f2e6'); ctx.strokeStyle = 'rgba(120,110,90,.16)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GY); ctx.stroke(); } for (let y = 50; y < GY; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    floor('#eadfca');
    rect(20, 176, 170, 14, '#a86a34', 2); for (const [x, c] of [[50, '#d9463b'], [100, '#8e9aa8'], [150, '#f0c22a']]) { rect(x - 20, 146, 40, 30, c, x, 3); ctx.beginPath(); ctx.moveTo(x + 20, 156); ctx.lineTo(x + 40, 150); ink(4); }
    rect(1090, 110, 170, 60, '#b8c2cf', 5); ctx.beginPath(); ctx.moveTo(1110, 170); ctx.lineTo(1240, 170); ctx.lineTo(1262, 214); ctx.lineTo(1088, 214); ctx.closePath(); fillStroke('#cfd8e2', 4);
    rect(1080, 330, 190, 134, '#fffaf0', 6); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(1130 + i * 90, 352, 14, 0, 7); fillStroke('#2a160c', 2); }
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(160,160,170,.5)'; ctx.lineWidth = 4; ctx.beginPath(); const x = 1140 + i * 30, y0 = 300 - ((t * 30 + i * 22) % 60); ctx.moveTo(x, y0 + 30); ctx.quadraticCurveTo(x + 10, y0 + 15, x, y0); ctx.stroke(); }
  },
  dungeon() {
    wall('#dcd6e6', '#cfc8dc'); ctx.strokeStyle = 'rgba(70,60,100,.2)'; ctx.lineWidth = 3;
    for (let y = 60; y < GY; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); for (let x = (y / 50) % 2 ? 50 : 0; x < W; x += 100) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 50); ctx.stroke(); } }
    floor('#c9c2d8');
    for (const x of [90, 1190]) { rect(x - 8, 200, 16, 70, '#a86a34', x); ctx.beginPath(); ctx.moveTo(x - 20, 200); ctx.quadraticCurveTo(x + Math.sin(t * 9 + x) * 6, 130 + Math.sin(t * 13) * 8, x + 20, 200); ctx.closePath(); fillStroke('#f08a2a', 4); ctx.beginPath(); ctx.arc(x, 196, 60, 0, 7); ctx.fillStyle = 'rgba(255,200,90,.16)'; ctx.fill(); }
    for (const x of [1100, 180]) { for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x, 320 + i * 24, 9, 13, 0, 0, 7); ink(4); } }
  },
  sky() {
    wall('#bfe4fb', '#eaf7ff'); ctx.fillStyle = '#eaf7ff'; ctx.fillRect(0, GY, W, 60); for (let i = 0; i < 6; i++) cloud(((i * 260 + t * (12 + i * 5)) % (W + 300)) - 150, 110 + (i * 97) % 300, 40 + (i * 13) % 30);
    ctx.fillStyle = '#c4e6a4'; ctx.fillRect(0, 508, W, H - 508); ctx.fillStyle = '#9fd17c'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(i * 170 + 40, 720, 150, Math.PI, 0); ctx.fill(); }
  },
  arena() {
    wall('#d9efe9', '#c8e4dc'); ctx.strokeStyle = 'rgba(40,110,100,.18)'; ctx.lineWidth = 3; for (let x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, GY); ctx.stroke(); }
    floor('#cfe0d4');
    for (const [x, y, s2, c] of [[40, 340, 120, '#e0b070'], [150, 392, 70, '#c9965a'], [1130, 330, 130, '#e0b070'], [1070, 398, 64, '#c9965a'], [64, 262, 78, '#c9965a']]) { rect(x, y, s2, GY - y, c, x); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s2, GY); ctx.moveTo(x + s2, y); ctx.lineTo(x, GY); ink(3); }
    for (const x of [1180, 96]) { for (const [r, c] of [[40, '#fffaf0'], [27, '#d9463b'], [13, '#fffaf0']]) { ctx.beginPath(); ctx.arc(x, 160, r, 0, 7); fillStroke(c, 4); } }
  },
  road() { // a town street at dusk
    wall('#3a2166', '#f09a70'); ctx.beginPath(); ctx.arc(1010, 120, 46, 0, 7); ctx.fillStyle = '#fff0c0'; ctx.fill();
    ctx.fillStyle = '#4a2c7a'; for (let i = 0; i < 18; i++) { const h = 150 + hash(i, 4) * 170; ctx.fillRect(i * 74, GY - h, 70, h); }
    const cols = ['#b5533c', '#d9a25f', '#3f8f8a', '#8a5bd1', '#c96f8e', '#6f7fb5', '#e0c9a0'], signs = ['SOUP', 'BAR', 'PAWN', 'HATS', 'TAXES', 'EGGS', 'WIGS', 'VHS'];
    for (let i = 0, x = -20; x < W; i++) {
      const w = 130 + Math.floor(hash(i, 7) * 3) * 34, h = 170 + Math.floor(hash(i, 8) * 3) * 52;
      rect(x, GY - h, w, h, cols[i % cols.length], 20 + i, 4);
      for (let wy = GY - h + 22; wy < GY - 120; wy += 48) for (let wx = x + 18; wx < x + w - 34; wx += 42) { ctx.fillStyle = hash(i, wx, wy + Math.floor(t * 0.3)) > 0.4 ? '#ffe08a' : '#3a2f5a'; ctx.fillRect(wx, wy, 22, 28); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, 22, 28); }
      ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x + 14, GY - 70, w - 28, 62); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x + 14, GY - 70, w - 28, 62);
      rect(x + 6, GY - 96, w - 12, 24, ['#e8553a', '#fff4d6', '#3fa34d', '#f0c22a', '#4a6fd1'][i % 5], 40 + i, 3);
      ctx.fillStyle = INK; ctx.font = '17px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillText(signs[i % signs.length], x + w / 2, GY - 79);
      x += w + 4;
    }
    floor('#4f4d63'); ctx.fillStyle = '#b3adc2'; ctx.fillRect(0, GY, W, 22); ctx.fillStyle = INK; ctx.fillRect(0, GY + 20, W, 4);
    for (const x of [150, 640, 1130]) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, GY + 20); ctx.lineTo(x, GY - 150); ctx.lineTo(x + 34, GY - 150); ctx.stroke(); ctx.fillStyle = 'rgba(255,224,138,.25)'; ctx.beginPath(); ctx.arc(x + 34, GY - 144, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.arc(x + 34, GY - 146, 8, 0, 7); ctx.fill(); }
  },
};
// ---------------------------------------------------------------- set life
// Every set has something alive in it: light, weather, a creature going about its day. All of it stays in the backdrop
// (above the floor line or at the edges), and none of it means anything to the game in front.
const cyc = (period, off = 0) => (((t + off) % period) + period) % period / period;
function motes(n, col = '255,255,255', seed = 1, y0 = 60, y1 = GY - 20) {
  for (let i = 0; i < n; i++) { const x = (hash(i, seed) * W + t * (5 + hash(i, seed + 2) * 12)) % W, y = y0 + hash(i, seed + 1) * (y1 - y0) + Math.sin(t * 0.7 + i) * 12; ctx.fillStyle = `rgba(${col},${(0.18 + 0.2 * Math.sin(t * 1.3 + i * 2.1) ** 2).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y, 1.6 + hash(i, seed + 3) * 2.2, 0, 7); ctx.fill(); }
}
function shaft(x, w, a = 0.16, col = '255,248,210', lean = 120) {
  const k = a * (0.8 + 0.2 * Math.sin(t * 0.6 + x)), g = ctx.createLinearGradient(0, 40, 0, GY); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + w, 40); ctx.lineTo(x + w + lean + 40, GY); ctx.lineTo(x + lean - 40, GY); ctx.closePath(); ctx.fill();
}
function bird(x, y, s = 10, ph = 0, col = INK) { const f = Math.sin(t * 9 + ph) * s * 0.55; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - f); ctx.stroke(); ctx.lineCap = 'butt'; }
function flock(period, y, n = 3, dir = 1, off = 0) { const k = cyc(period, off); if (k > 0.5) return; const x = dir > 0 ? -80 + k * 2 * (W + 160) : W + 80 - k * 2 * (W + 160); for (let i = 0; i < n; i++) bird(x - dir * i * 26, y + Math.abs(i - (n - 1) / 2) * 14 + Math.sin(t * 2 + i) * 4, 9, i * 1.3); }
function glint(x, y, s) { const k = Math.max(0, Math.sin(t * 2.2 + x * 0.05 + y * 0.03)) ** 6; if (k < 0.05) return; ctx.fillStyle = '#fffdf0'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const r = (q % 2 ? 0.22 : 1) * s * k, a2 = q * Math.PI / 4; ctx.lineTo(x + Math.cos(a2) * r, y + Math.sin(a2) * r); } ctx.closePath(); ctx.fill(); }
function flutter(i, x0, y0, col) { // a butterfly
  const x = x0 + Math.sin(t * 0.5 + i * 2) * 110 + Math.sin(t * 1.7 + i) * 20, y = y0 + Math.sin(t * 0.8 + i * 3) * 34, f = Math.abs(Math.sin(t * 11 + i)) * 7 + 2;
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 2; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * f * 0.6, y, f, 7, d * 0.5, 0, 7); ctx.fill(); ctx.stroke(); }
}
const LIFE = {
  gym() { shaft(300, 130); shaft(760, 130, 0.13); motes(16, '255,244,200', 3); },
  class() {
    motes(10, '255,255,255', 5); const k = cyc(17); // a paper plane somebody threw
    if (k < 0.4) { const u = k / 0.4, x = -40 + u * (W + 80), y = 190 + Math.sin(u * 9) * 26 - u * 30; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(u * 9) * 0.25); ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-16, -9); ctx.lineTo(-8, 0); ctx.lineTo(-16, 8); ctx.closePath(); fillStroke('#fffaf0', 3); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const u = cyc(3.2, i * 0.8); ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - u)})`; ctx.beginPath(); ctx.arc(60 + i * 26, 350 + u * 40, 2.5, 0, 7); ctx.fill(); } // chalk dust
  },
  western() {
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = 340; x <= 820; x += keeping() ? 60 : 20) { const y = 416 + i * 12 + Math.sin(x * 0.03 + t * 2 + i) * 3; x === 340 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); } // heat
    { const a = t * 0.5; bird(1050 + Math.cos(a) * 70, 120 + Math.sin(a) * 22, 13, 0); } // a vulture with time on its hands
    const k = cyc(12); if (k < 0.6) { const u = k / 0.6, x = -50 + u * (W + 100), y = GY + 10 - Math.abs(Math.sin(u * 14)) * 22; ctx.save(); ctx.translate(x, y); ctx.rotate(u * 26); ctx.strokeStyle = '#8e5a2a'; ctx.lineWidth = 3; const weed = (r) => { ctx.strokeStyle = '#8e5a2a'; ctx.lineWidth = 3; for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.6 + q * 0.1), q * 0.63, 0, 7); ctx.stroke(); } }; if (!puppet('weed', 20, -1.2, -1.2, 2.4, 2.4, weed, { frames: 1 })) weed(20); ctx.restore(); } // tumbleweed
  },
  vault() {
    motes(10, '255,255,255', 7); for (let i = 0; i < 5; i++) glint(1132 + i * 28, GY - 14 - (i % 3) * 14, 13);
    ctx.save(); ctx.translate(1206, 78); rect(-8, -26, 16, 22, '#8e9aa8', 31, 3); ctx.rotate(Math.sin(t * 0.7) * 0.5 + 0.5); rect(-30, -10, 52, 24, '#5a6475', 32, 4); ctx.beginPath(); ctx.arc(-30, 2, 9, 0, 7); fillStroke('#17121f', 3); ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff4a3a' : '#5a1a1a'; ctx.beginPath(); ctx.arc(14, -3, 3.5, 0, 7); ctx.fill(); ctx.restore(); // the camera never blinks. The light does
  },
  club() {
    for (let i = 0; i < 16; i++) { const a = t * 0.35 + i * 0.39, x = 640 + Math.cos(a) * 560, y = 250 + Math.sin(a * 1.7 + i) * 170; ctx.fillStyle = `rgba(255,255,255,${0.1 + 0.12 * Math.sin(a * 3 + i) ** 2})`; ctx.beginPath(); ctx.ellipse(x, y, 13, 9, a, 0, 7); ctx.fill(); } // the mirror ball
    for (const [x, ph, col] of [[354, 0, '255,224,138'], [922, 2, '232,111,168']]) { const tx = x + Math.sin(t * 0.6 + ph) * 190; ctx.fillStyle = `rgba(${col},.13)`; ctx.beginPath(); ctx.moveTo(x - 10, 42); ctx.lineTo(x + 10, 42); ctx.lineTo(tx + 90, GY); ctx.lineTo(tx - 90, GY); ctx.closePath(); ctx.fill(); }
  },
  throne() { shaft(380, 110, 0.14, '255,236,200', 60); shaft(800, 110, 0.14, '255,236,200', -60); motes(12, '255,236,170', 9); for (const x of [70, 200, 1080, 1210]) glint(x + 20, 112, 16); },
  yard() {
    flutter(0, 260, 300, '#f0c22a'); flutter(1, 980, 280, '#e86fa8'); flutter(2, 660, 250, '#fffaf0');
    { const k = cyc(9), x = 1150 + Math.floor(k * 4) * 18, hop = Math.abs(Math.sin(k * 4 * Math.PI)) * 9; ctx.beginPath(); ctx.ellipse(x, 328 - hop, 11, 9, 0, 0, 7); fillStroke('#d9463b', 3); ctx.beginPath(); ctx.moveTo(x + 10, 326 - hop); ctx.lineTo(x + 18, 329 - hop); ctx.lineTo(x + 10, 331 - hop); ctx.closePath(); fillStroke('#f0c22a', 2); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 5, 325 - hop, 1.8, 0, 7); ctx.fill(); } // a bird on the fence
  },
  site() {
    cloud(((t * 9) % (W + 260)) - 130, 210, 34); flock(19, 170, 3, -1);
    const k = cyc(5.5); if (k < 0.16) for (let i = 0; i < 6; i++) { const a = -1.6 + (hash(i, Math.floor(t / 5.5)) - 0.5) * 2.2, r = k / 0.16 * (18 + hash(i, 3) * 26); ctx.strokeStyle = i % 2 ? '#ffd23f' : '#fff3a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(105 + Math.cos(a) * r * 0.5, 252 + Math.sin(a) * r * 0.5 + r * r * 0.012); ctx.lineTo(105 + Math.cos(a) * r, 252 + Math.sin(a) * r + r * r * 0.02); ctx.stroke(); } // somebody is welding up there
  },
  kitchen() {
    for (let i = 0; i < 3; i++) { const x = 46 + i * 52, a = Math.sin(t * 1.6 + i * 1.3) * 0.16; ctx.save(); ctx.translate(x, 190); ctx.rotate(a); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 44); ctx.stroke(); ctx.beginPath(); i === 1 ? ctx.rect(-8, 44, 16, 26) : ctx.ellipse(0, 56, 11, 14, 0, 0, 7); fillStroke(i === 1 ? '#b8c2cf' : '#c98a4a', 3); ctx.restore(); } // ladles on hooks
    { const a = t * 2.3, x = 250 + Math.sin(a) * 90 + Math.sin(a * 2.7) * 22, y = 120 + Math.cos(a * 1.3) * 40; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(42,22,12,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x - 3, y - 4, 5, 2.5, -0.6 + Math.sin(t * 40) * 0.4, 0, 7); ctx.stroke(); } // one fly
  },
  dungeon() {
    for (const x of [90, 1190]) { const g = ctx.createRadialGradient(x, 170, 0, x, 170, 150); g.addColorStop(0, `rgba(255,170,70,${0.26 + 0.06 * Math.sin(t * 11 + x)})`); g.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = g; ctx.fillRect(x - 150, 20, 300, 300); }
    const k = cyc(13); if (k < 0.45) { const u = k / 0.45, x = W + 40 - u * (W + 80), y = 110 + Math.sin(u * 16) * 30; bird(x, y, 15, 0, '#3a2f5a'); ctx.fillStyle = '#3a2f5a'; ctx.beginPath(); ctx.arc(x, y + 1, 4.5, 0, 7); ctx.fill(); } // a bat
    { const y = 60 + (0.5 + 0.5 * Math.sin(t * 0.5)) * 70; ctx.strokeStyle = 'rgba(42,22,12,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1040, 14); ctx.lineTo(1040, y); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1040, y + 5, 6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let q = 0; q < 4; q++) for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(1040, y + 5); ctx.lineTo(1040 + d * (9 + q), y - 1 + q * 4 + Math.sin(t * 6 + q) * 1.5); ctx.stroke(); } } // a spider with nowhere to be
    { const u = cyc(2.4); ctx.fillStyle = `rgba(120,170,220,${0.8 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(300, 60 + u * u * 400, 3, 5, 0, 0, 7); ctx.fill(); }
  },
  sky() { flock(23, 150, 5, 1); flock(31, 260, 3, -1, 9); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const u = cyc(2.6, i * 0.7), x = W - u * (W + 200) + i * 60, y = 90 + i * 76; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y); ctx.stroke(); } ctx.globalAlpha = 1; },
  arena() {
    motes(14, '255,255,255', 11); for (const [x, ph] of [[1180, 0], [96, 1.6]]) { const u = cyc(4, ph); ctx.strokeStyle = `rgba(217,70,59,${0.5 * (1 - u)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, 160, 42 + u * 22, 0, 7); ctx.stroke(); }
    { const tx = 640 + Math.sin(t * 0.5) * 420; ctx.fillStyle = 'rgba(255,250,220,.12)'; ctx.beginPath(); ctx.moveTo(630, 42); ctx.lineTo(650, 42); ctx.lineTo(tx + 110, GY); ctx.lineTo(tx - 110, GY); ctx.closePath(); ctx.fill(); }
  },
  road() {
    for (const x of [150, 640, 1130]) for (let i = 0; i < 3; i++) { const a = t * (2.4 + i * 0.7) + i * 2 + x; ctx.fillStyle = 'rgba(255,244,214,.85)'; ctx.beginPath(); ctx.arc(x + 34 + Math.cos(a) * (14 + i * 5), GY - 144 + Math.sin(a * 1.3) * 12, 2.2, 0, 7); ctx.fill(); } // moths
    const k = cyc(9); if (k < 0.07) { const u = k / 0.07, x = 300 + hash(Math.floor(t / 9), 1) * 500 + u * 200, y = 60 + u * 60; ctx.strokeStyle = `rgba(255,255,255,${1 - u})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 60, y - 18); ctx.stroke(); }
    for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.sin(t * 1.5 + i * 2.3) ** 2})`; ctx.fillRect(60 + hash(i, 21) * 1100, 30 + hash(i, 22) * 90, 3, 3); } // stars
  },
};
export function drawSet(name, dim = 0) {
  quiet(() => {
    const k = SETS[name] ? name : 'club';
    // On a slow machine the set and its lamps are a kept picture that only boils. What lives on it still moves
    const paint = () => { SETS[k](); stageLip(); lamps(); };
    if (keeping()) { still('set', k + (k === 'class' ? S.mg && S.mg.id : ''), 0, 0, W, H, () => posed(paint)); if (k === 'road') lane(); } else { SETS[k](); if (k === 'road') lane(); }
    if (LIFE[k]) { ctx.save(); try { LIFE[k](); } finally { ctx.restore(); } }
    if (!keeping()) { stageLip(); lamps(); }
    if (dim) { ctx.fillStyle = `rgba(255,250,240,${dim})`; ctx.fillRect(0, 44, W, 604); }
    const vg = ctx.createRadialGradient(W / 2, 340, 330, W / 2, 340, 800); vg.addColorStop(0, 'rgba(30,12,50,0)'); vg.addColorStop(1, 'rgba(30,12,50,.2)'); ctx.fillStyle = vg; ctx.fillRect(0, 14, W, 630); // the edges fall away from the lights
  });
}
export const setOf = (id) => metaOf(id).set;
export const tuneOf = (id) => metaOf(id).tune;

// ---------------------------------------------------------------- cutscene gags
// Each one is a few seconds of a prop or an NPC showing off the idea of the game. g = seconds since it began.
const pop = (g, at, d = 0.25) => ease.outBack(seg(g, at, at + d));
function hand(x, y, s = 26) { ctx.beginPath(); ctx.arc(x, y, s, 0, 7); fillStroke('#fff', 4); }
const CARDCOL = ['#e8553a', '#f0c22a', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1'];
// the blob of the i-th player in this game, so the gag stars the people about to play it
const who = (i) => { const ps = parts(); return ps.length ? ps[i % ps.length].char : null; };
const GAGS = {
  mash(g) {
    const hit = Math.max(0, Math.sin(g * 16)), press = g > 0.4 && g < 2.8 ? hit : 0;
    rect(560, 400, 160, 50, '#8e9aa8', 2); ctx.beginPath(); ctx.ellipse(640, 398 + press * 14, 70, 34 - press * 12, 0, Math.PI, 0); ctx.closePath(); fillStroke('#e8324a', 5);
    drawHosto(430, 370, 62, g > 0.4); hand(640, 300 - (1 - press) * 70, 28);
    if (g > 0.4) wobText(String(Math.min(99, Math.floor((g - 0.4) * 16))), 860, 300, 90, '#e8553a', 10);
  },
  waiting(g) {
    ctx.beginPath(); ctx.arc(640, 300, 96, 0, 7); fillStroke('#fffaf0', 7); rect(622, 184, 36, 26, '#8e9aa8', 3);
    ctx.strokeStyle = '#d9463b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(640, 300); ctx.lineTo(640 + Math.sin(g * 2.6) * 74, 300 - Math.cos(g * 2.6) * 74); ctx.stroke();
    const drop = ease.outBounce(seg(g, 1.7, 2.3));
    if (drop > 0) { rect(520, -260 + drop * 440, 240, 250, '#8a5bd1', 4); wobText('?', 640, -130 + drop * 440, 120, '#fff4d6', 10); }
  },
  quickdraw(g) {
    const x = 240 + g * 300; ctx.save(); ctx.translate(x, 420 - Math.abs(Math.sin(g * 6)) * 30); ctx.rotate(g * 5); ctx.strokeStyle = '#a8763a'; ctx.lineWidth = 4; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 34, 14 + i * 3, i * 0.9, 0, 7); ctx.stroke(); } ctx.restore();
    const k = pop(g, 2.0); if (k > 0) { ctx.save(); ctx.translate(640, 270); ctx.scale(k, k); ctx.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 110 : 170, a = i * Math.PI / 12; ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8); } ctx.closePath(); fillStroke('#ffe08a', 6); wobText('DRAW!', 0, 6, 88, '#d9463b', 10); ctx.restore(); }
  },
  boxes(g) {
    [0, 1, 2].forEach((i) => {
      const x = 470 + i * 170, open = pop(g, 0.6 + i * 0.6);
      rect(x - 56, 330, 112, 96, CARDCOL[i + 1], i + 3); ctx.save(); ctx.translate(x - 56, 330); ctx.rotate(-open * 1.2); rect(0, -22, 112, 24, CARDCOL[i + 1], i + 9); ctx.restore();
      if (open > 0) { const y = 320 - open * 90; if (i < 2) { ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); fillStroke('#f0c22a', 4); txt('$', x, y + 2, 28, INK, 'center'); } else { ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); fillStroke('#2a160c', 3); ctx.strokeStyle = '#f08a2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 14, y - 26); ctx.lineTo(x + 26 + Math.sin(g * 30) * 4, y - 46); ctx.stroke(); } }
    });
  },
  greed(g) {
    [3, 5, 5, 4].forEach((n, i) => {
      const x = 430 + i * 140, up = pop(g, 0.3 + i * 0.25), clash = n === 5 ? seg(g, 1.9, 2.3) : 0;
      const xx = x + (n === 5 ? (i === 1 ? 1 : -1) * clash * 50 : 0);
      if (clash < 1) { ctx.globalAlpha = 1 - clash * 0.9; ctx.beginPath(); ctx.arc(xx, 440 - up * 130, 46, 0, 7); fillStroke(CARDCOL[i + 1], 5); wobText(String(n), xx, 444 - up * 130, 50, '#fff4d6', 7, i); ctx.globalAlpha = 1; }
      if (n === 4 && g > 2.4) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, 310, 58 + Math.sin(g * 10) * 4, 0, 7); ctx.stroke(); }
    });
    if (g > 2.0 && g < 2.9) wobText('X', 640, 310, 90, '#d9463b', 10);
  },
  quip(g) {
    ctx.fillStyle = 'rgba(255,240,150,.4)'; ctx.beginPath(); ctx.moveTo(600, 44); ctx.lineTo(680, 44); ctx.lineTo(790, 462); ctx.lineTo(490, 462); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(640, 460); ctx.lineTo(640, 300); ctx.stroke(); rect(600, 452, 80, 12, '#2a160c', 2); ctx.beginPath(); ctx.ellipse(640, 280, 22, 30, 0, 0, 7); fillStroke('#8e9aa8', 5);
    ['HA', 'HA', 'HA!'].forEach((s, i) => { const k = pop(g, 1 + i * 0.4); if (k > 0) wobText(s, 420 + i * 220, 250 - i * 30 - (g - 1 - i * 0.4) * 20, 50 * k, CARDCOL[i * 2], 8, i); });
  },
  janken(g) {
    drawHosto(640, 400, 72, true);
    const k = Math.floor(g / 0.6) % 3, x = 860, y = 290 + Math.sin(g * 10.5) * 16;
    ctx.save(); ctx.translate(x, y);
    if (k === 0) hand(0, 0, 44);
    if (k === 1) { rect(-36, -52, 72, 104, '#fff', 4); }
    if (k === 2) { hand(0, 20, 30); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-30, -60); ctx.moveTo(6, 0); ctx.lineTo(30, -60); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 17, -6); ctx.lineTo(sx * 41, -62); ctx.stroke(); } ctx.lineCap = 'butt'; }
    ctx.restore();
    wobText(['ROCK', 'PAPER', 'SCISSORS'][k], 420, 280, 44, '#8a5bd1', 8);
  },
  math(g) {
    rect(440, 190, 400, 230, '#3f6b55', 3, 6); rect(440, 414, 400, 16, '#c98a4a', 4);
    txt('2 + 2 =', 590, 300, 56, '#e8f4e6', 'center');
    if (g > 0.8 && g < 2.6) txt('5', 760, 300, 56, '#e8f4e6', 'center');
    if (g > 1.5 && g < 2.6) { ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(730, 265); ctx.lineTo(790, 335); ctx.moveTo(790, 265); ctx.lineTo(730, 335); ctx.stroke(); }
    if (g >= 2.6) wobText('4', 760, 302, 64, '#ffe08a', 6);
  },
  swat(g) {
    [0, 1, 2].forEach((i) => {
      const x = 470 + i * 170, up = Math.max(0, Math.sin(g * 2.4 + i * 2.1));
      ctx.save(); ctx.beginPath(); ctx.rect(x - 70, 200, 140, 232); ctx.clip(); drawZimblort(x, 440 - up * 70 + 80 * (1 - up), 96); ctx.restore();
      ctx.beginPath(); ctx.ellipse(x, 432, 64, 18, 0, 0, 7); fillStroke('#5a3a22', 5);
    });
    const sw = Math.max(0, Math.sin(g * 4.8)); ctx.save(); ctx.translate(900, 330); ctx.rotate(-0.4 - sw * 1.1); rect(-12, -130, 24, 140, '#a86a34', 5); rect(-48, -180, 96, 56, '#8e9aa8', 6); ctx.restore();
  },
  stools(g) {
    [0, 1, 2].forEach((i) => { const x = 500 + i * 140; rect(x - 34, 380, 68, 16, '#e8553a', i + 2); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 24, 396); ctx.lineTo(x - 32, 458); ctx.moveTo(x + 24, 396); ctx.lineTo(x + 32, 458); ctx.stroke(); });
    if (g < 2.2) for (let i = 0; i < 5; i++) { const x = 440 + i * 100, y = 260 + Math.sin(g * 5 + i) * 26; ctx.fillStyle = '#8a5bd1'; ctx.beginPath(); ctx.ellipse(x, y, 13, 10, -0.4, 0, 7); ctx.fill(); ctx.fillRect(x + 10, y - 44, 4, 44); }
    else wobText('SIT!', 640, 260, 90 * pop(g, 2.2), '#d9463b', 10);
  },
  tug(g) {
    const dx = Math.sin(g * 3) * 90;
    ctx.strokeStyle = '#a8763a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(260, 380); ctx.lineTo(1020, 380); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; for (let x = 270 + (dx % 26); x < 1010; x += 26) { ctx.beginPath(); ctx.moveTo(x, 375); ctx.lineTo(x + 8, 385); ctx.stroke(); }
    drawSoup(640 + dx, 372, 74, true);
    txt('RED', 330, 320, 30, '#d9463b', 'center', 5); txt('BLUE', 950, 320, 30, '#4a6fd1', 'center', 5);
  },
  copy(g) {
    const on = Math.floor(g / 0.45) % 4, lit = g % 0.45 < 0.3;
    [['#d9463b', 0, 0], ['#4a6fd1', 1, 0], ['#2faa4a', 0, 1], ['#f0b429', 1, 1]].forEach(([c, i, j], k) => { ctx.globalAlpha = k === on && lit ? 1 : 0.35; rect(520 + i * 130, 200 + j * 120, 112, 104, c, k + 2, 5); ctx.globalAlpha = 1; });
  },
  colors(g) {
    const W2 = [['BLUE', '#d9463b'], ['RED', '#2faa4a'], ['GREEN', '#8a5bd1']], k = Math.min(2, Math.floor(g / 1.1));
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(420 + hash(i, 3) * 440, 220 + hash(i, 4) * 180, 26 + hash(i, 5) * 30, 0, 7); ctx.fillStyle = CARDCOL[i] + '55'; ctx.fill(); }
    wobText(W2[k][0], 640, 310, 110 * pop(g % 1.1, 0, 0.2), W2[k][1], 12, k);
  },
  stack(g) {
    for (let i = 0; i < 5; i++) { const fall = ease.outBounce(seg(g, 0.2 + i * 0.5, 0.65 + i * 0.5)); if (fall <= 0) continue; const y = 60 + (430 - i * 44 - 60) * fall, x = 640 + Math.sin(i * 2.3) * 16; rect(x - 46, y - 40, 92, 40, i % 2 ? '#f0c22a' : '#e8553a', i + 2, 5); rect(x - 46, y - 28, 92, 14, '#fff4d6', i + 9, 2); }
  },
  hotsoup(g) {
    const k = (g * 0.9) % 2, dir = k < 1 ? k : 2 - k, x = 440 + dir * 400, y = 360 - Math.sin((k % 1) * Math.PI) * 150;
    rect(x - 50, y - 30, 100, 60, '#e8553a', 3, 5); rect(x - 62, y - 40, 124, 16, '#c8372d', 4, 4);
    ctx.strokeStyle = 'rgba(120,120,130,.7)'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 24 + i * 24, y - 48); ctx.quadraticCurveTo(x - 12 + i * 24 + Math.sin(g * 8 + i) * 8, y - 70, x - 24 + i * 24, y - 92); ctx.stroke(); }
  },
  favorite(g) {
    rect(560, 230, 160, 230, '#8a5bd1', 3, 6); rect(540, 200, 200, 40, '#f0c22a', 4, 5); drawHosto(640, 390, 70, true);
    for (let i = 0; i < 5; i++) { const y = 330 - ((g * 70 + i * 60) % 260), x = 420 + i * 110; ctx.fillStyle = '#e8324a'; ctx.beginPath(); ctx.arc(x - 9, y, 11, 0, 7); ctx.arc(x + 9, y, 11, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 19, y + 4); ctx.lineTo(x, y + 26); ctx.lineTo(x + 19, y + 4); ctx.fill(); }
  },
  trapdoor(g) {
    [0, 1, 2, 3, 4].forEach((i) => { const open = i === 2 ? seg(g, 1.3, 1.6) : 0; rect(380 + i * 106, 400, 96, 26, open ? '#1c1228' : '#c98a4a', i + 2, 5); if (open) { ctx.save(); ctx.translate(380 + i * 106, 400); ctx.rotate(open * 1.3); rect(0, 0, 96, 12, '#a86a34', 20); ctx.restore(); } });
    const fall = seg(g, 1.3, 2.3); if (fall < 1) wobText(fall > 0 ? 'AAAH' : '?', 640, 330 + fall * 260, 46, '#d9463b', 8);
  },
  rigged(g) {
    const a = 14 * (1 - Math.exp(-g * 0.9));
    ctx.save(); ctx.translate(640, 300); ctx.rotate(a);
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 130, i * Math.PI / 3, (i + 1) * Math.PI / 3); ctx.closePath(); fillStroke(CARDCOL[i], 4); }
    ctx.restore(); ctx.beginPath(); ctx.arc(640, 300, 20, 0, 7); fillStroke('#fffaf0', 5); ctx.beginPath(); ctx.moveTo(620, 150); ctx.lineTo(660, 150); ctx.lineTo(640, 188); ctx.closePath(); fillStroke('#fff4d6', 5);
  },
  landing(g) {
    const px = -120 + g * 420; ctx.save(); ctx.translate(px, 150);
    ctx.beginPath(); ctx.ellipse(0, 0, 90, 26, 0, 0, 7); fillStroke('#e8553a', 5); rect(-30, -8, 70, 14, '#fffaf0', 3, 3); ctx.beginPath(); ctx.moveTo(-70, -8); ctx.lineTo(-104, -48); ctx.lineTo(-58, -20); ctx.closePath(); fillStroke('#e8553a', 4); ctx.restore();
    for (let i = 0; i < 3; i++) { const dropAt = 0.6 + i * 0.6; if (g < dropAt) continue; const x = -120 + dropAt * 420, y = 170 + (g - dropAt) * 110; if (y > 470) continue; ctx.beginPath(); ctx.arc(x, y - 30, 30, Math.PI, 0); ctx.closePath(); fillStroke(CARDCOL[i + 2], 4); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x, y + 4); ctx.lineTo(x + 30, y - 30); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y + 12, 12, 0, 7); fillStroke(CARDCOL[i], 3); }
  },
  orderup(g) {
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(380, 210); ctx.lineTo(900, 210); ctx.stroke();
    ['EGG', 'PIE', 'SOUP', 'TACO'].forEach((s, i) => { const x = 440 + i * 134, show = pop(g, 0.3 + i * 0.35), hide = g > 2.5; if (show <= 0) return; ctx.save(); ctx.translate(x, 214); ctx.rotate(Math.sin(g * 2 + i) * 0.05); ctx.scale(1, show); rect(-52, 0, 104, 130, hide ? '#e8d3b0' : '#fff3a8', i + 2, 5); txtFit(hide ? '?' : s, 0, 70, 90, hide ? 50 : 28, hide ? '#b09a7a' : INK, 'center'); ctx.restore(); });
  },
  ops(g) {
    const fall = seg(g, 2.3, 2.8);
    ctx.save(); ctx.translate(640, 300 + fall * 260); ctx.rotate(fall * 1.4);
    for (const [r, c] of [[110, '#fffaf0'], [78, '#d9463b'], [46, '#fffaf0'], [18, '#d9463b']]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fillStroke(c, 5); }
    [[-30, -20, 0.7], [26, 34, 1.2], [4, -4, 1.7]].forEach(([hx, hy, at]) => { if (g > at) { ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7); fillStroke('#2a160c', 0); } });
    ctx.restore();
    [0.7, 1.2, 1.7].forEach((at, i) => { const k = seg(g, at - 0.12, at); if (k > 0 && k < 1) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(200 + i * 30, 470); ctx.lineTo(200 + i * 30 + (440 - i * 30) * k, 470 - 180 * k); ctx.stroke(); } });
    const cx = 640 + Math.sin(g * 3) * 60 * (1 - seg(g, 0, 0.6)), cy = 300 + Math.cos(g * 4) * 40 * (1 - seg(g, 0, 0.6));
    if (fall <= 0) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.moveTo(cx - 54, cy); ctx.lineTo(cx - 14, cy); ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 54, cy); ctx.moveTo(cx, cy - 54); ctx.lineTo(cx, cy - 14); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 54); ctx.stroke(); }
  },
  steer(g) {
    const bx = 480, tilt = Math.min(1, g * 0.8);
    ctx.save(); ctx.translate(bx, 340); ctx.rotate(-tilt * 1.9); rect(-24, -60, 48, 110, '#5bb04a', 3, 5); rect(-11, -98, 22, 40, '#5bb04a', 4, 5); rect(-24, -20, 48, 34, '#fff4d6', 5, 3); ctx.restore();
    const cx = 760 + Math.sin(g * 5) * 70 * tilt, cy = 400;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.cos(g * 5) * 0.25 * tilt); rect(-70, -34, 140, 44, '#e8553a', 6, 5); rect(-40, -66, 76, 36, '#9ad0ff', 7, 5); for (const wx of [-42, 42]) { ctx.beginPath(); ctx.arc(wx, 14, 19, 0, 7); fillStroke('#2a160c', 3); } ctx.restore();
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx - 20 + i * 16, cy - 96 - ((g * 40 + i * 20) % 70), 6 + i, 0, 7); ctx.strokeStyle = '#4a6fd1'; ctx.lineWidth = 3; ctx.stroke(); }
  },
  ctf(g) {
    // a hand lifts the soup off the far plinth and runs it home
    const go = ease.inOutCubic ? ease.inOutCubic(seg(g, 0.9, 2.5)) : seg(g, 0.9, 2.5), x = 900 - go * 520, lift = Math.min(1, seg(g, 0.4, 0.9));
    rect(340, 430, 90, 40, '#4a6fd1', 2); rect(850, 430, 90, 40, '#d9463b', 3);
    ctx.save(); ctx.translate(x, 400 - lift * 60 - Math.abs(Math.sin(g * 9)) * 14 * (go > 0 && go < 1 ? 1 : 0)); drawSoup(0, 0, 44); ctx.restore();
    hand(x + 44, 380 - lift * 60, 22);
    if (go >= 1) wobText('+1', 385, 330, 60, '#4a6fd1', 8);
  },
  props(g) {
    // three crates. One of them is not a crate.
    [0, 1, 2].forEach((i) => { const x = 470 + i * 170, me = i === 1, wig = me && g > 1.5 ? Math.sin(g * 30) * 5 * (1 - seg(g, 1.5, 2.1)) : 0; ctx.save(); ctx.translate(x + wig, 400); rect(-56, -50, 112, 100, '#c9975a', i + 2); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-56, -50); ctx.lineTo(56, 50); ctx.moveTo(56, -50); ctx.lineTo(-56, 50); ctx.stroke();
      if (me && g > 1.5) { for (const ex of [-18, 18]) { ctx.beginPath(); ctx.arc(ex, -8, 12, 0, 7); fillStroke('#fff', 3); ctx.beginPath(); ctx.arc(ex + Math.sin(g * 4) * 4, -8, 5, 0, 7); fillStroke(INK, 0); } } ctx.restore(); });
    const k = pop(g, 1.5); if (k > 0) { ctx.save(); ctx.translate(640, 290); ctx.scale(k, k); wobText('!', 0, 0, 90, '#d9463b', 10); ctx.restore(); }
  },
  intern(g) {
    // the Intern legs it with a stack of cue cards, dropping them as he goes
    const x = 300 + g * 230, hop = Math.abs(Math.sin(g * 11)) * 22;
    for (let i = 0; i < 3; i++) { const at = 0.7 + i * 0.6; if (g < at) continue; const k = Math.min(1, (g - at) / 0.5); ctx.save(); ctx.translate(300 + at * 230 - 30, 380 + k * 80); ctx.rotate(k * (i % 2 ? 1 : -1) * 0.9); rect(-26, -17, 52, 34, '#fff3a8', i + 4, 3); ctx.restore(); }
    drawIntern(x, 480 - hop, 150, { walk: true, noShadow: true });
    for (let i = 0; i < 4 - Math.min(3, Math.max(0, Math.floor((g - 0.1) / 0.6))); i++) rect(x + 24, 408 - hop - i * 8 + Math.sin(g * 11 + i) * 2, 50, 12, '#fff3a8', 9 + i, 3); // what is left of the stack
  },
  lava(g) {
    // the floor goes, one tile at a time
    for (let i = 0; i < 6; i++) { const at = 0.5 + i * 0.36, k = seg(g, at, at + 0.45), x = 400 + i * 82; if (k >= 1) continue; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x, 420 + k * k * 160); ctx.rotate(k * (i % 2 ? 0.5 : -0.5)); rect(-36, -14, 72, 28, CARDCOL[i % CARDCOL.length], i + 1); ctx.restore(); }
    for (let i = 0; i < 5; i++) { const y = 520 - ((g * 60 + i * 37) % 130); ctx.beginPath(); ctx.arc(430 + i * 100, y, 10 + (i % 3) * 5, 0, 7); ctx.strokeStyle = '#e86fa8'; ctx.lineWidth = 4; ctx.stroke(); }
  },
  pyro(g) {
    // a firework with a short fuse
    const bang = pop(g, 2.2, 0.3), fuse = Math.max(0, 1 - g / 2.2);
    if (bang <= 0) { rect(606, 330, 68, 120, '#d9463b', 2, 5); rect(606, 366, 68, 22, '#fff4d6', 3, 3); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(640, 330); ctx.quadraticCurveTo(660, 300, 640 + fuse * 60, 330 - fuse * 70); ctx.stroke(); ctx.beginPath(); ctx.arc(640 + fuse * 60, 330 - fuse * 70, 8 + Math.sin(g * 40) * 3, 0, 7); fillStroke('#ffd23f', 3); }
    else { ctx.save(); ctx.translate(640, 330); ctx.scale(bang, bang); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.strokeStyle = CARDCOL[i % CARDCOL.length]; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); ctx.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); fillStroke('#ffe08a', 5); ctx.restore(); }
  },
  standoff(g) {
    // two hands hover. The word comes. One is faster.
    const twitch = g < 2 ? Math.sin(g * 20) * 3 : 0, shot = seg(g, 2.0, 2.15);
    hand(400 + twitch + shot * 60, 400 - shot * 40, 30); hand(880 - twitch, 400, 30);
    const k = pop(g, 2.0); if (k > 0) { ctx.save(); ctx.translate(640, 280); ctx.scale(k, k); wobText('DRAW!', 0, 0, 84, '#d9463b', 10); ctx.restore(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(470, 360); ctx.lineTo(470 + 380 * Math.min(1, shot * 1.2), 372); ctx.stroke(); }
    else if (g > 0.6) txt(g > 1.3 ? 'DRAPES!' : 'DRAWER!', 640, 280, 40, '#8a6a4a', 'center');
  },
  // ---- the big games below had no gag: they opened with the title and the cast only. Each one stars the players in it.
  bumper(g) {
    // one of the cast dashes and the other goes into the soup
    ctx.beginPath(); ctx.ellipse(640, 432, 300, 66, 0, 0, 7); fillStroke('#e8a23a', 0);
    ctx.beginPath(); ctx.ellipse(640, 420, 190, 50, 0, 0, 7); fillStroke('#fffaf0', 5);
    const dash = seg(g, 0.9, 1.15), fly = seg(g, 1.12, 2.0), ax = 500 + ease.outCubic(dash) * 120 - seg(g, 1.3, 1.7) * 40;
    if (dash > 0 && dash < 1) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); for (const dy of [-18, 0, 18]) { ctx.moveTo(ax - 90, 392 + dy); ctx.lineTo(ax - 45, 392 + dy); } ctx.stroke(); }
    drawBlob(ax, 420, 70, who(0));
    if (fly < 1) { ctx.save(); ctx.translate(700 + fly * 250, 420 - Math.sin(fly * Math.PI) * 110 + fly * fly * 40); ctx.rotate(fly * 5); drawBlob(0, 0, 70, who(1), { mood: fly > 0 ? 'sad' : '' }); ctx.restore(); }
    else { const k = seg(g, 2.0, 2.7); ctx.strokeStyle = `rgba(255,250,240,${1 - k})`; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(950, 438, 20 + k * 60 + i * 18, 7 + k * 12 + i * 4, 0, 0, 7); ctx.stroke(); } }
  },
  paint(g) {
    // a roller paints a stripe, then somebody else splats right through it
    const C0 = charById(who(0)).color, C1 = charById(who(1)).color, x0 = 430, y0 = 330, cs = 70, roll = x0 - 30 + seg(g, 0.3, 2.0) * 470, splat = seg(g, 2.3, 2.5);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      const cx = x0 + c * cs, mine = r === 1 && roll > cx + cs * 0.5, theirs = splat > 0 && Math.hypot(c - 4, r - 0.6) < 1.7 * splat;
      rect(cx, y0 + r * cs, cs, cs, theirs ? C1 : mine ? C0 : '#efe2c2', r * 6 + c + 3, 3);
    }
    if (g < 2.2) { ctx.save(); ctx.translate(Math.min(roll, x0 + 6 * cs + 10), y0 + cs * 1.5); rect(-16, -34, 32, 68, C0, 7, 4); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-40, -90); ctx.stroke(); ctx.restore(); }
    const k = pop(g, 2.3); if (k > 0) { ctx.save(); ctx.translate(735, 290); ctx.scale(k, k); wobText('SPLAT!', 0, 0, 56, C1, 8); ctx.restore(); }
  },
  derby(g) {
    // two cars lap a little oval. The one that started behind wins it.
    ctx.beginPath(); ctx.ellipse(640, 380, 260, 100, 0, 0, 7); fillStroke('#8e8aa0', 5);
    ctx.beginPath(); ctx.ellipse(640, 380, 170, 46, 0, 0, 7); fillStroke('#5bb04a', 5);
    ctx.setLineDash([16, 14]); ctx.beginPath(); ctx.ellipse(640, 380, 215, 73, 0, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    [[who(0), 2.3, 0], [who(1), 2.9, -0.5]].forEach(([cid, sp, a0]) => {
      const a = a0 + g * sp, x = 640 + Math.cos(a) * 215, y = 380 + Math.sin(a) * 73;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); rect(-26, -14, 52, 28, charById(cid).color, 9, 4); rect(-8, -10, 18, 20, '#9ad0ff', 3, 3); ctx.restore();
    });
    const k = pop(g, 2.4); if (k > 0) { ctx.save(); ctx.translate(640, 252); ctx.scale(k, k); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? INK : '#fffaf0'; ctx.fillRect(-60 + i * 20, -16, 20, 16); ctx.fillStyle = i % 2 ? '#fffaf0' : INK; ctx.fillRect(-60 + i * 20, 0, 20, 16); } ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-60, -16, 120, 32); ctx.restore(); }
  },
  flood(g) {
    // the kitchen fills up, and somebody climbs the shelves to stay dry
    const shelves = [[470, 440], [640, 360], [810, 280]], lvl = 490 - seg(g, 0.2, 3.2) * 150;
    shelves.forEach(([x, y], i) => rect(x - 70, y, 140, 16, '#c98a4a', i + 2, 4));
    const step = Math.min(2, Math.floor(Math.max(0, g - 0.6) / 0.8)), k = (Math.max(0, g - 0.6) % 0.8) / 0.8, from = shelves[step], to = shelves[Math.min(2, step + 1)];
    const moving = g > 0.6 && step < 2, bx = moving ? from[0] + (to[0] - from[0]) * k : from[0], by = (moving ? from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * 70 : from[1]) - 2;
    drawBlob(bx, by, 62, who(0), { mood: lvl < by + 30 ? 'sad' : '' });
    ctx.fillStyle = 'rgba(232,162,58,.82)'; ctx.beginPath(); ctx.moveTo(330, 500); for (let x = 330; x <= 950; x += 20) ctx.lineTo(x, lvl + Math.sin(x * 0.05 + g * 5) * 6); ctx.lineTo(950, 500); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  },
  ball(g) {
    // a meatball the size of a car, shoved into the red bowl
    rect(340, 410, 110, 60, '#4a6fd1', 2); rect(830, 410, 110, 60, '#d9463b', 3);
    const push = seg(g, 0.5, 2.0), x = 640 + ease.outCubic(push) * 245, y = 370 + seg(g, 1.85, 2.05) * 40, r = 62;
    ctx.save(); ctx.translate(x, y); ctx.rotate(push * 6);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fillStroke('#8e4a24', 6);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 9 + (i % 3) * 3, 0, 7); fillStroke('#6b3418', 0); }
    ctx.restore();
    if (push < 1) drawBlob(x - r - 38, 410, 62, who(0));
    const k = pop(g, 2.1); if (k > 0) { ctx.save(); ctx.translate(885, 300); ctx.scale(k, k); wobText('+1', 0, 0, 62, '#d9463b', 8); ctx.restore(); }
  },
  cycles(g) {
    // two carpets roll out. One of them runs into the other.
    const C0 = charById(who(0)).color, C1 = charById(who(1)).color, a = seg(g, 0.3, 1.6), b = seg(g, 0.9, 2.0) / 0.88;
    const pathA = [[380, 440], [700, 440], [700, 230]], pathB = [[930, 330], [692, 330]];
    const run = (pts, k) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let left = tot * k; const out = [pts[0]]; for (let i = 1; i < pts.length && left > 0; i++) { const f = Math.min(1, left / L[i - 1]); out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]); left -= L[i - 1]; } return out; };
    const draw = (pts, col) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [w, c] of [[24, INK], [16, col]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); } return pts[pts.length - 1]; };
    const ha = draw(run(pathA, a), C0), crashed = g > 2.0, hb = draw(run(pathB, crashed ? 0.88 : Math.min(0.88, b)), C1);
    drawBlob(ha[0], ha[1] + 18, 44, who(0));
    if (!crashed) drawBlob(hb[0], hb[1] + 18, 44, who(1));
    else { const k = pop(g, 2.0); ctx.save(); ctx.translate(hb[0], hb[1]); ctx.scale(k, k); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 16, Math.sin(an) * 16); ctx.lineTo(Math.cos(an) * 46, Math.sin(an) * 46); ctx.stroke(); } ctx.restore(); }
  },
  putt(g) {
    // a putt that goes the long way round and still drops
    ctx.beginPath(); ctx.ellipse(640, 430, 300, 56, 0, 0, 7); fillStroke('#5bb04a', 5);
    ctx.beginPath(); ctx.ellipse(850, 430, 20, 8, 0, 0, 7); fillStroke(INK, 0);
    const wav = Math.sin(g * 6) * 0.15; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(850, 430); ctx.lineTo(850, 300); ctx.stroke(); ctx.beginPath(); ctx.moveTo(850, 300); ctx.quadraticCurveTo(890, 310 + wav * 40, 920, 318); ctx.lineTo(850, 340); ctx.closePath(); fillStroke('#d9463b', 3);
    const k = seg(g, 0.3, 2.2), bx = 420 + k * 430, by = 430 - Math.abs(Math.sin(k * Math.PI * 3)) * 60 * (1 - k) - Math.sin(k * Math.PI) * 30;
    if (k < 1) { ctx.beginPath(); ctx.arc(bx, by - 8, 10, 0, 7); fillStroke('#fffaf0', 3); }
    if (g < 0.5) { ctx.save(); ctx.translate(395, 430); ctx.rotate(-0.6 + seg(g, 0, 0.3) * 0.8); rect(-4, -120, 8, 120, '#c9975a', 3, 3); rect(-6, -4, 26, 12, '#8e9aa8', 5, 3); ctx.restore(); }
    const p = pop(g, 2.3); if (p > 0) { ctx.save(); ctx.translate(780, 260); ctx.scale(p, p); wobText('IN!', 0, 0, 60, '#5bb04a', 8); ctx.restore(); }
  },
  heist(g) {
    // a hand goes for the chips. The guard's flashlight gets there first.
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3 + (i % 2); j++) { ctx.beginPath(); ctx.ellipse(560 + i * 40, 440 - j * 12, 18, 7, 0, 0, 7); fillStroke(CARDCOL[(i + j) % CARDCOL.length], 3); }
    const sweep = -0.1 + seg(g, 0.2, 1.6) * 0.6, caught = g > 1.6, reach = caught ? 1 : seg(g, 0.3, 1.5);
    ctx.save(); ctx.translate(360, 262); ctx.rotate(sweep); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(470, -70); ctx.lineTo(470, 70); ctx.closePath(); ctx.fillStyle = 'rgba(255,240,170,.42)'; ctx.fill(); rect(-30, -16, 44, 32, '#2a1b52', 4, 3); ctx.restore();
    ctx.save(); if (caught) ctx.translate(Math.sin(g * 50) * 3 * (1 - seg(g, 1.6, 2.4)), 0);
    hand(900 - reach * 180, 390, 26); if (caught) { ctx.beginPath(); ctx.arc(900 - reach * 180, 390, 32, 0, 7); ctx.strokeStyle = '#9ad0ff'; ctx.lineWidth = 6; ctx.stroke(); }
    ctx.restore();
    const k = pop(g, 1.7); if (k > 0) { ctx.save(); ctx.translate(720, 300); ctx.scale(k, k); wobText('FREEZE!', 0, 0, 52, '#4a6fd1', 8); ctx.restore(); }
  },
  ghost(g) {
    // a machine winds up. Something invisible drains it. A flash shows who.
    const fill = seg(g, 0.2, 1.3) - seg(g, 1.5, 2.3) * 0.8, flash = seg(g, 2.4, 2.45) - seg(g, 2.55, 3.0), seen = g > 2.4;
    rect(560, 300, 160, 160, '#8e9aa8', 4); rect(580, 320, 120, 24, '#2a160c', 5, 3); ctx.fillStyle = fill > 0.6 ? '#5bb04a' : '#e8a23a'; ctx.fillRect(584, 324, 112 * Math.max(0, fill), 16);
    ctx.beginPath(); ctx.arc(640, 400, 30, 0, 7); fillStroke('#fffaf0', 4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(640, 400); ctx.lineTo(640 + Math.cos(g * 4) * 22, 400 + Math.sin(g * 4) * 22); ctx.stroke();
    const gx = 860 - seg(g, 1.3, 1.9) * 120;
    if (g > 1.3) { ctx.save(); ctx.globalAlpha = seen ? 1 : 0.12; ctx.translate(gx, 360 + Math.sin(g * 3) * 10); ctx.beginPath(); ctx.moveTo(-40, 50); ctx.quadraticCurveTo(-46, -60, 0, -62); ctx.quadraticCurveTo(46, -60, 40, 50); for (let i = 0; i < 4; i++) ctx.lineTo(40 - (i + 0.5) * 20, 50 + (i % 2 ? -12 : 0)); ctx.closePath(); fillStroke('#fffaf0', 5); for (const ex of [-14, 14]) { ctx.beginPath(); ctx.ellipse(ex, -18, 6, seen ? 12 : 8, 0, 0, 7); fillStroke(INK, 0); } ctx.restore(); }
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.85})`; ctx.fillRect(300, 200, 680, 300); }
    if (g > 2.2) hand(440, 330, 24);
  },
  charts(g) {
    // three steps. The crown goes to whoever stands on top, and does not stay there.
    rect(470, 400, 110, 60, '#e86fa8', 2); rect(580, 340, 120, 120, '#f0c22a', 3); rect(700, 400, 110, 60, '#4a6fd1', 4);
    const shove = seg(g, 1.4, 1.7), a0 = shove >= 1, ax = 640 + shove * 140, ay = 340 - Math.sin(shove * Math.PI) * 60 + (shove >= 1 ? 60 : 0);
    const bx = 520 + seg(g, 1.0, 1.4) * 120, by = (g < 1.0 ? 400 : 340) - Math.sin(seg(g, 1.0, 1.4) * Math.PI) * 50;
    drawBlob(ax, ay, 60, who(0), { mood: a0 ? 'sad' : '' }); drawBlob(bx, by, 60, who(1));
    const cx = a0 ? bx : ax, cy = (a0 ? by : ay) - 76 - Math.abs(Math.sin(g * 4)) * 8;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 12); ctx.lineTo(cx - 24, cy - 10); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 24, cy - 10); ctx.lineTo(cx + 22, cy + 12); ctx.closePath(); fillStroke('#ffd23f', 4);
  },
  cops(g) {
    // a cash bag makes a run for it. The jail door wins.
    const run = seg(g, 0.2, 2.0), x = 380 + run * 260, hop = Math.abs(Math.sin(g * 12)) * 16 * (run < 1 ? 1 : 0);
    ctx.save(); ctx.translate(x, 420 - hop); ctx.beginPath(); ctx.moveTo(-34, 36); ctx.quadraticCurveTo(-46, -10, -12, -28); ctx.lineTo(12, -28); ctx.quadraticCurveTo(46, -10, 34, 36); ctx.closePath(); fillStroke('#c9b07a', 5);
    txt('$', 0, 8, 34, INK, 'center'); for (const lx of [-14, 14]) { ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(lx, 36); ctx.lineTo(lx + Math.sin(g * 12 + lx) * 8, 54); ctx.stroke(); } ctx.restore();
    const on = Math.floor(g * 6) % 2; ctx.beginPath(); ctx.arc(860 - run * 90, 330, 18, 0, 7); fillStroke(on ? '#d9463b' : '#4a6fd1', 4); rect(828 - run * 90, 344, 64, 30, '#2a1b52', 6, 3);
    const drop = ease.outBounce(seg(g, 2.0, 2.5)); if (drop > 0) { ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i < 6; i++) { const bx = 570 + i * 28; ctx.moveTo(bx, 236); ctx.lineTo(bx, 236 + drop * 244); } ctx.moveTo(556, 236 + drop * 244); ctx.lineTo(724, 236 + drop * 244); ctx.stroke(); }
  },
  tanks(g) {
    // a toy tank fires. The shot bounces twice and comes home.
    rect(330, 230, 620, 16, '#c9975a', 2, 4); rect(934, 230, 16, 240, '#c9975a', 3, 4);
    const hit = g > 2.3, spin = hit ? seg(g, 2.3, 2.9) * 6 : 0;
    ctx.save(); ctx.translate(430, 420); ctx.rotate(spin); rect(-46, -24, 92, 48, charById(who(0)).color, 4, 5); ctx.beginPath(); ctx.arc(0, -6, 18, 0, 7); fillStroke('#8e9aa8', 4); rect(0, -12, 56, 12, '#8e9aa8', 5, 4); ctx.restore();
    const legs = [[[490, 414], [930, 340]], [[930, 340], [760, 250]], [[760, 250], [440, 410]]], times = [[0.5, 1.3], [1.3, 1.8], [1.8, 2.3]];
    if (g > 0.5 && !hit) { const i = g < 1.3 ? 0 : g < 1.8 ? 1 : 2, k = seg(g, times[i][0], times[i][1]), [[x0, y0], [x1, y1]] = legs[i]; ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 10, 0, 7); fillStroke('#ffd23f', 3); }
    const k = pop(g, 2.4); if (k > 0) { ctx.save(); ctx.translate(560, 330); ctx.scale(k, k); wobText('OOPS', 0, 0, 56, '#d9463b', 8); ctx.restore(); }
  },
  extras(g) {
    // the extras shuffle in. The prop gun is not impressed.
    for (let i = 0; i < 3; i++) {
      const fall = seg(g, 0.75 + i * 0.6, 1.05 + i * 0.6), x = 900 - g * 70 + i * 70, y = 430;
      ctx.save(); ctx.translate(x, y); ctx.rotate(fall * 1.5); ctx.globalAlpha = 1 - seg(g, 1.4 + i * 0.6, 1.8 + i * 0.6);
      rect(-24, -90, 48, 90, '#8fae8a', i + 3, 4); ctx.beginPath(); ctx.arc(0, -108, 22, 0, 7); fillStroke('#a8c4a0', 4);
      for (const ex of [-8, 8]) { ctx.beginPath(); ctx.arc(ex, -112, 4, 0, 7); fillStroke(INK, 0); }
      ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-20, -70); ctx.lineTo(-62, -72 + Math.sin(g * 6 + i) * 6); ctx.moveTo(-18, -54); ctx.lineTo(-60, -52 + Math.cos(g * 6 + i) * 6); ctx.stroke();
      ctx.restore();
    }
    rect(380, 380, 80, 30, '#5bb04a', 9, 4); rect(450, 386, 40, 12, '#8e9aa8', 8, 3);
    [0.6, 1.2, 1.8].forEach((at, i) => { const k = seg(g, at, at + 0.15); if (k > 0 && k < 1) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(490, 392); ctx.lineTo(490 + (840 - at * 70 + i * 70 - 490) * k, 392 - 40 * k); ctx.stroke(); } });
    drawBlob(340, 430, 56, who(0));
  },
  balloons(g) {
    // three balloons. Then two. Then one.
    const pops = [1.2, 2.0], left = 3 - pops.filter((p) => g > p).length, sink = (3 - left) * 34, bx = 640 + Math.sin(g * 2) * 30, by = 400 + sink + Math.sin(g * 5) * 6;
    ctx.fillStyle = 'rgba(74,111,209,.5)'; ctx.fillRect(330, 446, 620, 26);
    for (let i = 0; i < 3; i++) {
      const hx = bx + (i - 1) * 46, hy = by - 150 - (i === 1 ? 22 : 0);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by - 40); ctx.lineTo(hx, hy + 30); ctx.stroke();
      if (i < left) { ctx.beginPath(); ctx.ellipse(hx, hy, 24, 30, 0, 0, 7); fillStroke(CARDCOL[i * 2 % CARDCOL.length], 4); }
      else { const k = seg(g, pops[2 - i], pops[2 - i] + 0.3); if (k < 1) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; for (let q = 0; q < 6; q++) { const a = q * 1.05; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * 14, hy + Math.sin(a) * 14); ctx.lineTo(hx + Math.cos(a) * (24 + k * 26), hy + Math.sin(a) * (24 + k * 26)); ctx.stroke(); } } }
    }
    drawBlob(bx, by, 64, who(0), { mood: left < 3 ? 'sad' : '' });
    pops.forEach((at, i) => { const k = seg(g, at - 0.3, at); if (k > 0 && k < 1) { const hx = bx + (1 - i) * 46, hy = by - 150 - (i === 1 ? 0 : 0); ctx.save(); ctx.translate(950 - (950 - hx) * k, hy + (1 - k) * 40); rect(-22, -3, 44, 6, '#8e9aa8', 6, 2); ctx.restore(); } });
  },
};
// sound cues for the cutscene: [seconds since the gag began, sound]. Things that drop with outBounce first hit the floor
// 1 / 2.75 of the way through the drop: the thud goes there (waiting, stack and cops thudded on the last little bounce).
// The swatter hits at the bottom of its swing and the pot hops when it leaves the floor, not at the top of the arc
const CUES = {
  mash: [[0.5, 'pop'], [0.9, 'pop'], [1.3, 'pop'], [1.7, 'pop'], [2.1, 'pop']], waiting: [[0.4, 'tick'], [1.0, 'tick'], [1.7, 'swish'], [1.92, 'thunk']], quickdraw: [[2.0, 'draw']],
  boxes: [[0.6, 'coin'], [1.2, 'coin'], [1.8, 'bomb']], greed: [[1.9, 'bad'], [2.4, 'sparkle']], quip: [[1.0, 'laugh'], [1.9, 'laugh']], janken: [[0.6, 'pop'], [1.2, 'pop'], [1.8, 'pop']],
  math: [[0.8, 'pop'], [1.5, 'denied'], [2.6, 'sparkle']], swat: [[0.33, 'thunk'], [1.64, 'thunk']], stools: [[0.2, 'note'], [0.7, 'note'], [1.2, 'note'], [1.7, 'note'], [2.2, 'slam']],
  tug: [[0.5, 'swish'], [1.5, 'swish'], [2.5, 'swish']], copy: [[0, 'pad0'], [0.45, 'pad1'], [0.9, 'pad2'], [1.35, 'pad3'], [1.8, 'pad0'], [2.25, 'pad1']], colors: [[0, 'pop'], [1.1, 'pop'], [2.2, 'pop']],
  stack: [[0.36, 'thunk'], [0.86, 'thunk'], [1.36, 'thunk'], [1.86, 'thunk'], [2.36, 'thunk']], hotsoup: [[0.02, 'hop'], [1.11, 'hop'], [2.22, 'hop']], favorite: [[0.5, 'sparkle'], [1.8, 'sparkle']],
  trapdoor: [[1.3, 'bomb'], [1.5, 'whoosh']], rigged: [[0, 'rattle'], [0.6, 'rattle'], [1.4, 'rattle']], landing: [[0, 'whoosh'], [0.6, 'pop'], [1.2, 'pop'], [1.8, 'pop']], orderup: [[0.3, 'pop'], [0.65, 'pop'], [1.0, 'pop'], [1.35, 'pop'], [2.5, 'swish']],
  steer: [[0.2, 'gulp'], [0.7, 'gulp'], [1.4, 'honk'], [2.6, 'crash']],
  ops: [[0.7, 'shoot'], [1.2, 'shoot'], [1.7, 'shoot'], [2.3, 'frag']],
  ctf: [[0.5, 'pop'], [1.0, 'step'], [1.5, 'step'], [2.0, 'step'], [2.5, 'sparkle']], props: [[1.5, 'pop'], [2.3, 'laugh']], intern: [[0.7, 'swish'], [1.3, 'swish'], [1.9, 'swish']],
  lava: [[0.5, 'pop'], [0.86, 'pop'], [1.22, 'pop'], [1.58, 'pop'], [1.94, 'pop'], [2.3, 'pop']], pyro: [[0.2, 'tick'], [0.9, 'tick'], [1.6, 'tick'], [2.2, 'boom']], standoff: [[2.0, 'draw']],
  bumper: [[0.9, 'whoosh'], [1.12, 'thud'], [2.0, 'gulp'], [2.3, 'laugh']], paint: [[0.3, 'swish'], [1.2, 'swish'], [2.3, 'pop']], derby: [[0.2, 'honk'], [1.3, 'whoosh'], [2.4, 'bell']],
  flood: [[0.6, 'hop'], [1.4, 'hop'], [2.2, 'hop'], [3.0, 'gulp']], ball: [[0.6, 'step'], [1.2, 'step'], [1.95, 'thud'], [2.1, 'sparkle']], cycles: [[0.4, 'swish'], [1.3, 'swish'], [2.0, 'smash']],
  putt: [[0.3, 'pop'], [2.2, 'land'], [2.3, 'sparkle']], heist: [[0.5, 'coin'], [1.6, 'zap'], [2.1, 'bad']], ghost: [[0.3, 'tick'], [1.4, 'haunt'], [2.4, 'zap'], [2.6, 'gasp']],
  charts: [[1.0, 'hop'], [1.45, 'thud'], [1.75, 'sparkle']], cops: [[0.4, 'step'], [0.9, 'step'], [1.4, 'step'], [2.18, 'slam']],
  tanks: [[0.5, 'shoot'], [1.3, 'pop'], [1.8, 'pop'], [2.3, 'bomb'], [2.5, 'laugh']], extras: [[0.6, 'shoot'], [1.2, 'shoot'], [1.8, 'shoot'], [2.1, 'thud']], balloons: [[1.2, 'pop'], [2.0, 'pop'], [2.4, 'gasp']],
};

const parts = () => (S.mg && S.mg.pids ? S.mg.pids.map((id) => S.players.find((p) => p.id === id)).filter(Boolean) : S.players);
// what is chalked on the board in the classroom set
const CHALK = { colors: ['READ THE', 'INK'], quiet: ['NO', 'TALKING'], math: ['2+2', '= 5?'], waiting: ['BACK IN', '10'], any: ['SEE ME', 'AFTER'] };
const castW = (n) => Math.min(1160, n * 158), castS = (n) => Math.min(82, castW(n) / n * 0.55); // the same line the row games use, so nobody jumps when the 3-2-1 ends
const colX = (i, n) => OX + 475 + (i + 0.5 - n / 2) * (castW(n) / n);
let lastCut = { id: null, age: 0 };
// age = seconds since the cutscene started
export function drawCut(age) {
  const m = S.mg, ps = parts(), n = ps.length, G0 = 1.15, g = age - G0;
  if (lastCut.id !== m.id || age < lastCut.age) lastCut = { id: m.id, age: -1 };
  const was = lastCut.age; lastCut.age = age;
  const cue = (at, fn) => { if (was < at && age >= at) fn(); };
  drawSet(metaOf(m.id).set);
  cue(0.3, () => { play('slam'); shake(0.45); burst('star', W / 2, 120, 16, { speed: 520 }); });
  cue(3.9, () => { crowd('clap'); });
  for (const [at, s] of CUES[m.id] || []) cue(G0 + at, () => (s === 'laugh' ? crowd('laugh') : play(s)));
  quiet(() => {
    if (g > 0 && GAGS[m.id]) { ctx.save(); const k = ease.outBack(seg(g, 0, 0.3)); ctx.translate(W / 2, 320); ctx.scale(k, k); ctx.translate(-W / 2, -320); GAGS[m.id](g); ctx.restore(); }
    // the cast runs in from the wings
    ps.forEach((p, i) => {
      const tx = colX(i, n), arrive = 0.5 + (n - 1 - i) * 0.12 + 0.9, k = seg(age, 0.4 + (n - 1 - i) * 0.12, arrive), x = -70 + (tx + 70) * ease.outCubic(k);
      if (was < arrive && age >= arrive) { burst('dust', tx, 570, 5, { w: 30 }); if (i % 2 === 0) play('step'); }
      drawBlob(x, 578, castS(n), p.char, { walk: k < 1, hop: age > 3.9 });
    });
    // title slam. Now and then it goes up upside down and the Intern climbs up to turn it round (fun.js)
    const tk = seg(age, 0.12, 0.34), up = m.fun && m.fun.upside, flip = up ? Math.PI * (1 - ease.outBack(seg(age, 1.45, 1.8))) : 0;
    if (tk > 0) { const s = 3.2 - 2.2 * ease.outCubic(tk); ctx.save(); ctx.translate(W / 2, 112); ctx.scale(s, s); ctx.rotate(flip); ctx.globalAlpha = Math.min(1, tk * 2); wobText(m.name, 0, 0, 78, m.color, 11, 4, 900); ctx.restore(); ctx.globalAlpha = 1; }
    if (up && age > 0.4 && age < 2.4) {
      const climb = ease.outCubic(seg(age, 0.45, 1.35)), down = ease.inCubic(seg(age, 1.85, 2.3)), x = W / 2 + 470 - climb * 60, y = 600 - climb * 420 + down * 420;
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); for (const d of [-26, 26]) { ctx.moveTo(W / 2 + 410 + d, 600); ctx.lineTo(W / 2 + 410 + d * 0.6, 150); } for (let r = 190; r < 600; r += 50) { ctx.moveTo(W / 2 + 386 + (600 - r) * 0.025, r); ctx.lineTo(W / 2 + 434 - (600 - r) * 0.025, r); } ctx.stroke();
      if (age > 1.45 && age < 1.5) play('swish');
      drawIntern(x, y, 110, { flip: true, walk: climb < 1 || down > 0, wave: age > 1.45 && age < 1.85 });
    }
    if (m.duel && age > 0.8) txtFit(`DUEL  ${m.duel.pot} COINS`, W / 2, 176, 500, 30, '#d9463b', 'center', 6);
    else if (m.teams && age > 0.8) txt('TEAM GAME', W / 2, 176, 30, '#4a6fd1', 'center', 6);
    else if (m.solo && age > 0.8) { const one = S.players.find((p) => p.id === m.solo); if (one) txtFit(one.name + ' vs EVERYONE', W / 2, 176, 700, 30, '#8a5bd1', 'center', 6); }
  });
}

// The cast lined up on the set, for the 3-2-1 before a game.
export function drawCast() {
  const ps = parts(), n = ps.length;
  const c = S.mg ? S.mg.countdown : null, go = c === 0, wind = c > 0 ? (4 - c) * 0.035 : 0; // they crouch a little lower on every number, and jump on GO
  quiet(() => ps.forEach((p, i) => drawBlob(colX(i, n), 578, castS(n), p.char, go ? { hop: true, mood: 'cheer' } : { mood: 'effort', sx: 1 + wind, sy: 1 - wind * 1.4, rot: Math.sin(t * 30 + i) * wind * 0.25 })));
}

// ---------------------------------------------------------------- how-to card
export const ctlOf = (id) => metaOf(id).ctl;
export function phonePic(ctl, x, y, s) {
  const w = 150 * s, h = 250 * s;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.5) * 0.03);
  wobRect(-w / 2, -h / 2, w, h, 61, 2); fillStroke('#2a160c', 0); wobRect(-w / 2 + 8 * s, -h / 2 + 14 * s, w - 16 * s, h - 34 * s, 62, 1); fillStroke('#1f5b45', 0); // the phone's green felt
  let fx = 0, fy = 30 * s, down = false, hand = true;
  if (ctl === 'mash' || ctl === 'tap') {
    down = ctl === 'mash' ? Math.sin(t * 22) > 0 : (t % 1.6) < 0.25;
    ctx.beginPath(); ctx.ellipse(0, 10 * s + (down ? 5 : 0), 52 * s, (down ? 44 : 50) * s, 0, 0, 7); fillStroke('#e8553a', 4);
    if (ctl === 'tap' && (t % 1.6) < 0.5) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 10 * s, (56 + (t % 1.6) * 80) * s, 0, 7); ctx.stroke(); }
    fy = 20 * s;
  } else if (ctl === 'pick') {
    const sel = Math.floor(t / 1.1) % 4; down = (t % 1.1) > 0.7;
    for (let i = 0; i < 4; i++) { const bx = (i % 2 ? 1 : -1) * 32 * s, by = (i < 2 ? -24 : 44) * s; wobRect(bx - 28 * s, by - 26 * s, 56 * s, 52 * s, 63 + i, 1); fillStroke(i === sel && down ? '#ffe08a' : '#fff4d6', 3); if (i === sel) { fx = bx; fy = by + 6 * s; } }
  } else if (ctl === 'pads') {
    const sel = Math.floor(t / 0.5) % 4; down = true;
    ['#d9463b', '#4a6fd1', '#2faa4a', '#f0b429'].forEach((c, i) => { const bx = (i % 2 ? 1 : -1) * 32 * s, by = (i < 2 ? -24 : 44) * s; ctx.globalAlpha = i === sel ? 1 : 0.4; wobRect(bx - 28 * s, by - 26 * s, 56 * s, 52 * s, 63 + i, 1); fillStroke(c, 3); ctx.globalAlpha = 1; if (i === sel) { fx = bx; fy = by + 6 * s; } });
  } else if (ctl === 'type') {
    wobRect(-56 * s, -70 * s, 112 * s, 60 * s, 64, 1); fillStroke('#fff', 3);
    const n = Math.floor(t * 5) % 9; ctx.fillStyle = INK; for (let i = 0; i < n; i++) ctx.fillRect((-46 + (i % 5) * 19) * s, (-56 + Math.floor(i / 5) * 20) * s, 13 * s, 9 * s);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i === n ? '#ffe08a' : '#fff4d6'; ctx.fillRect((-54 + (i % 4) * 28) * s, (10 + Math.floor(i / 4) * 24) * s, 23 * s, 19 * s); }
    fx = (-42 + (n % 4) * 28) * s; fy = (26 + Math.floor((n % 12) / 4) * 24) * s; down = true;
  } else if (ctl === 'twin') {
    for (const [sx, look] of [[-34, 0], [34, 1]]) {
      ctx.beginPath(); ctx.arc(sx * s, 46 * s, 26 * s, 0, 7); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 4; ctx.stroke();
      const kx = look ? Math.sin(t * 3) * 14 : Math.cos(t * 2) * 10, ky = look ? 0 : Math.sin(t * 2) * 10;
      if (look) { ctx.beginPath(); ctx.arc(sx * s, 46 * s, (Math.sin(t * 6) > 0 ? 20 : 23) * s, 0, 7); fillStroke(Math.sin(t * 6) > 0 ? '#ff8a70' : '#e8553a', 3); }
      else { ctx.beginPath(); ctx.arc((sx + kx) * s, (46 + ky) * s, 12 * s, 0, 7); fillStroke('#ffe08a', 3); }
    }
    wobRect(-56 * s, -84 * s, 112 * s, 84 * s, 64, 1); fillStroke('#3a2166', 3);
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -42 * s, 10 * s, 0, 7); ctx.stroke();
    hand = false; // two thumbs on a gamepad: no pointing finger
  } else if (ctl === 'steer') {
    ctx.save(); ctx.translate(0, 10 * s); ctx.rotate(Math.sin(t * 2.4) * 0.7); ctx.beginPath(); ctx.arc(0, 0, 48 * s, 0, 7); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 13 * s; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff4d6'; ctx.fillRect(-48 * s, -6 * s, 96 * s, 12 * s); ctx.restore();
    fx = Math.sin(t * 2.4) * 40 * s; fy = 16 * s; down = true;
  }
  // the finger
  if (hand) { ctx.beginPath(); ctx.ellipse(fx + 14 * s, fy + (down ? 34 : 46) * s, 15 * s, 26 * s, -0.25, 0, 7); fillStroke('#ffd9b0', 4); }
  ctx.restore();
}
export function drawHow() {
  const m = S.mg, ps = parts(), n = ps.length;
  drawSet(metaOf(m.id).set, 0.55);
  quiet(() => phonePic(metaOf(m.id).ctl, W / 2 - 250, 300, 1.05));
  wobText(m.name, W / 2, 96, 54, m.color, 9, 4, 900);
  panel(W / 2 - 160, 196, 520, m.practice || m.teams || m.duel || m.known ? 184 : 144, PAPER, 77); // the one line you need, on a card so no set can hide it
  { const cs = cardsOf(m); if (cs.length > 1) cs.forEach((c, i) => txtMid(`${c.who}: ${c.goal}`, W / 2 + 100, 236 + i * 58, 480, 22, 2, i ? '#2f4f9a' : '#a8281c', 'center')); else txtMid(cs[0].goal, W / 2 + 100, 262, 480, 40, 3, INK, 'center'); }
  if (m.practice) txt('PRACTICE', W / 2 + 100, 340, 26, '#d9463b', 'center');
  else if (m.teams) txt(m.known ? 'YOU KNOW THIS ONE. RED vs BLUE' : 'RED vs BLUE', W / 2 + 100, 340, 26, '#4a6fd1', 'center');
  else if (m.known) txt('YOU ALL KNOW THIS ONE', W / 2 + 100, 340, 22, '#2f8f5a', 'center');
  else if (m.duel) txtFit(`WINNER TAKES ${m.duel.pot}`, W / 2 + 100, 340, 420, 26, '#d9463b', 'center');
  ps.forEach((p, i) => {
    const x = W / 2 + (i - (n - 1) / 2) * Math.min(120, 900 / n);
    if (m.teams) { ctx.beginPath(); ctx.ellipse(x, 560, 34, 11, 0, 0, 7); ctx.fillStyle = m.teams[0].includes(p.id) ? '#d9463b' : '#4a6fd1'; ctx.fill(); }
    drawBlob(x, 556, 50, p.char, { hop: p.ready, alpha: p.ready ? 1 : 0.4 });
    if (p.ready) quiet(() => { ctx.strokeStyle = '#2faa4a'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 14, 454); ctx.lineTo(x - 3, 466); ctx.lineTo(x + 16, 442); ctx.stroke(); ctx.lineCap = 'butt'; });
  });
}
void H; void charById; void drawDie;
