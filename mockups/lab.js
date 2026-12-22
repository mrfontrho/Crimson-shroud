'use strict';
// ---- Crimson Shroud mockup lab: live scenes built on the game's own sprite and terrain code ----
// Not part of the game. Each scene is a small scripted demo of one proposal.
{
const W = 270, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SP = buildSprites();
const FONT = '8px "Press Start 2P", monospace';

// ---------- new sprites, drawn in the game's style ----------
const NS = {
  golem: [0, 1].map(f => spr(30, 30, P => {
    P.m(5, 6 + f, 5, 9, PAL.irD); P.m(6, 7 + f, 3, 7, PAL.ir);
    P.e(15, 13, 9, 9, PAL.cu); P.e(15, 12, 7, 7, PAL.cuL); P.e(15, 13, 4, 4, PAL.cuD); P.e(15, 13, 1.6, 1.6, PAL.redL);
    P.r(9, 4, 12, 3, PAL.irD); P.m(11, 3, 2, 2, PAL.glowL);
  }, { tex: true })),
  shield: spr(36, 12, P => { P.g.lineWidth = 4; P.g.strokeStyle = PAL.br; P.g.beginPath(); P.g.arc(18, -10, 19, 0.35, Math.PI - 0.35); P.g.stroke(); P.g.lineWidth = 1.5; P.g.strokeStyle = PAL.brH; P.g.beginPath(); P.g.arc(18, -10, 18, 0.5, Math.PI - 0.5); P.g.stroke(); }, { bevel: false }),
  lancer: [0, 1].map(f => spr(36, 33, P => dragonArt(P, ['#0c2a30', '#1e6a70', '#7ad8c8', '#ffe040'], f), { tex: true }, 1.38)),
  whelp: [1.6, 1.15, 0.8].map(s => [0, 1].map(f => spr(Math.round(26 * s), Math.round(24 * s), P => dragonArt(P, ['#10301c', '#3a7a3a', '#c0e070', '#ff4a3a'], f), { tex: true }, s))),
  crawler: [0, 1].map(f => spr(26, 22, P => {
    const a = f ? 1.5 : 0;
    for (const y of [6, 11, 16]) P.mln(8, y, 2, y + (y === 11 ? a : -a) + 1, PAL.irD, 1.6);
    P.e(13, 12, 7, 7, PAL.irD); P.e(13, 11, 5.5, 5.5, PAL.ir); P.r(11, 2, 4, 7, PAL.irD); P.r(12, 1, 2, 3, '#0a0606'); P.m(9, 13, 1, 1, PAL.redL);
  }, { tex: true })),
  mine: [0, 1].map(f => spr(15, 15, P => {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.ln(7.5, 7.5, 7.5 + Math.cos(a) * 7, 7.5 + Math.sin(a) * 7, PAL.irL, 1.4); }
    P.e(7.5, 7.5, 4.6, 4.6, PAL.irD); P.e(6.5, 6.5, 2, 2, PAL.ir); P.e(7.5, 7.5, 1.4, 1.4, f ? PAL.redL : '#5a0a0a');
  })),
  carrier: spr(64, 92, P => {
    P.e(32, 46, 22, 44, '#5a4a3c'); P.e(32, 46, 16, 42, '#7a6650'); P.e(32, 46, 7, 40, '#94806a');
    for (let y = 8; y < 86; y += 7) { const hw = 22 * Math.sqrt(Math.max(0, 1 - ((y - 46) / 44) ** 2)); P.r(32 - hw, y, hw * 2, 1, '#3a2e26'); }
    P.r(22, 30, 20, 34, PAL.ir); P.r(24, 32, 16, 30, PAL.irD);
    P.mpoly([14, 70, 2, 84, 4, 90, 18, 78], '#4a3a2e'); P.m(2, 40, 8, 4, PAL.ir); P.m(2, 56, 8, 4, PAL.ir);
  }, { tex: true }),
  bay: [0, 1, 2].map(f => spr(18, 16, P => { P.r(1, 1, 16, 14, '#140c0a'); const o = f * 3; P.r(1, 1, 8 - o, 14, PAL.br); P.r(9 + o, 1, 8 - o, 14, PAL.br); P.r(1, 7, 16, 1, PAL.brD); if (f) P.r(8 - o + 1, 4, o * 2 - 1, 8, PAL.glow); }, { bevel: false })),
  leech: [0, 1].map(f => spr(12, 15, P => { P.e(6, 8, 3.5 + f * 0.5, 6 - f * 0.5, PAL.pur); P.e(6, 7, 2, 4, PAL.purL); P.e(6, 13, 2, 1.5, '#ff7ad0'); P.m(3, 4, 1, 1, '#ffffff'); })),
  loco: spr(24, 44, P => { P.r(3, 4, 18, 38, '#2a2a34'); P.r(5, 6, 14, 22, PAL.ir); P.e(12, 10, 5, 5, PAL.irD); P.e(12, 10, 2, 2, PAL.glow); P.r(5, 30, 14, 10, PAL.red); P.r(4, 1, 16, 4, PAL.br); P.m(1, 14, 3, 5, PAL.irL); P.m(1, 28, 3, 5, PAL.irL); }, { tex: true }),
  car: spr(22, 36, P => { P.r(2, 2, 18, 32, '#3a2a22'); P.r(4, 4, 14, 28, '#5a4232'); for (let y = 6; y < 32; y += 5) P.r(4, y, 14, 1, '#2a1e18'); P.m(0, 8, 2, 5, PAL.irL); P.m(0, 24, 2, 5, PAL.irL); }, { tex: true }),
  turret: spr(12, 12, P => { P.e(6, 6, 5, 5, PAL.irD); P.e(6, 6, 3.6, 3.6, PAL.ir); P.e(5, 5, 1.4, 1.4, PAL.irH); }),
  harpoon: spr(7, 12, P => { P.poly([3.5, 0.5, 6.5, 5, 3.5, 4, 0.5, 5], PAL.irH); P.r(3, 4, 1, 7, PAL.ir); P.r(2, 10, 3, 2, PAL.br); }, { bevel: false }),
  saw: [0, 1].map(f => spr(17, 17, P => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + f * 0.3; P.poly([8.5 + Math.cos(a) * 5, 8.5 + Math.sin(a) * 5, 8.5 + Math.cos(a + 0.2) * 8.2, 8.5 + Math.sin(a + 0.2) * 8.2, 8.5 + Math.cos(a + 0.5) * 5, 8.5 + Math.sin(a + 0.5) * 5], PAL.irH); } P.e(8.5, 8.5, 5.4, 5.4, PAL.irL); P.e(8.5, 8.5, 2.4, 2.4, PAL.br); P.e(8.5, 8.5, 1, 1, PAL.irD); })),
  shell: spr(8, 8, P => { P.e(4, 4, 3, 3, '#2a2a34'); P.e(3, 3, 1.2, 1.2, PAL.irL); P.r(3, 0.5, 2, 1.5, PAL.glowL); }),
  pmine: [0, 1].map(f => spr(11, 11, P => { P.e(5.5, 5.5, 4, 4, '#1a3a4a'); P.e(5.5, 5.5, 2.6, 2.6, f ? '#bff0ff' : '#3aa8d8'); P.m(1, 5, 2, 1, PAL.irL); P.r(5, 1, 1, 2, PAL.irL); P.r(5, 8, 1, 2, PAL.irL); })),
  kite: spr(13, 15, P => { P.poly([6.5, 0.5, 12.5, 6, 6.5, 14.5, 0.5, 6], '#c8d0dc'); P.poly([6.5, 2.5, 10, 6, 6.5, 12, 3, 6], '#eef6ff'); P.ln(6.5, 1, 6.5, 14, '#8a94a4', 0.8); P.ln(1, 6, 12, 6, '#8a94a4', 0.8); }),
  gold: [0, 1].map(f => spr(20, 20, P => { P.e(10, 10, 6, 6, '#ffd84a'); P.e(10, 10, 4, 4, '#b08a10'); P.e(10, 11, 1.6, 1.6, '#ffffff'); if (f === 0) { P.ln(2, 10, 18, 10, '#fff4b0'); P.ln(10, 2, 10, 18, '#fff4b0'); } else { P.ln(4, 4, 16, 16, '#fff4b0'); P.ln(16, 4, 4, 16, '#fff4b0'); } })),
  plate: spr(36, 32, P => { P.m(3, 8, 6, 16, PAL.irL); P.m(4, 9, 4, 14, PAL.ir); P.r(12, 1, 12, 5, PAL.irL); P.r(13, 2, 10, 3, PAL.ir); P.m(5, 11, 1, 1, PAL.irH); P.m(5, 19, 1, 1, PAL.irH); }, { bevel: false }),
  crate: spr(12, 12, P => { P.r(1, 1, 10, 10, PAL.br); P.r(2, 2, 8, 8, PAL.brD); P.ln(2, 2, 10, 10, PAL.br, 1.2); P.ln(10, 2, 2, 10, PAL.br, 1.2); }),
};
// Iron Leviathan parts
const LEV = {
  hull: spr(120, 80, P => {
    P.poly([60, 2, 96, 14, 112, 40, 96, 70, 60, 78, 24, 70, 8, 40, 24, 14], '#3a3a46');
    P.poly([60, 6, 92, 17, 106, 40, 92, 66, 60, 74, 28, 66, 14, 40, 28, 17], PAL.ir);
    for (let y = 14; y < 72; y += 6) P.r(20, y, 80, 1, PAL.irD);
    P.e(60, 40, 16, 16, PAL.irD); P.r(56, 4, 8, 10, PAL.br);
  }, { tex: true }),
  core: [0, 1].map(f => spr(22, 22, P => { P.e(11, 11, 10, 10, PAL.br); P.e(11, 11, 7, 7, '#5a0a0a'); P.e(11, 11, f ? 5 : 4, f ? 5 : 4, PAL.redL); P.e(10, 10, 1.6, 1.6, '#ffffff'); })),
  eng: [0, 1].map(f => spr(20, 26, P => { P.e(10, 12, 8, 11, PAL.irD); P.e(10, 11, 6, 9, PAL.ir); P.r(f ? 2 : 4, 1, f ? 16 : 12, 2, '#c8ccd4'); P.r(6, 21, 8, 4, PAL.glow); })),
};

// ---------- tiny engine ----------
const SHIPS = {};
function ship(cfg) { const k = JSON.stringify(cfg); return SHIPS[k] || (SHIPS[k] = buildShip(cfg)); }
const BASECFG = { tier: 3, main: 'repeater', wing: 'gatling', armor: 'brass', engine: 'twin', mainLv: 3 };

function ds(g, s, x, y, white) { g.drawImage(white ? s.white : s.img, Math.round(x - s.w / 2), Math.round(y - s.h / 2)); }
function dsr(g, s, x, y, a) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); g.drawImage(s.img || s, -s.w / 2, -s.h / 2); g.restore(); }
function shadow(g, s, x, y, k) { g.globalAlpha = 0.3; g.drawImage(s.shadow, Math.round(x - s.w / 2 + k * 0.6), Math.round(y - s.h / 2 + k)); g.globalAlpha = 1; }
function txt(g, s, x, y, col = '#ffe8b0', al = 'center', size = 8) {
  g.font = size === 8 ? FONT : size + 'px "Press Start 2P", monospace'; g.textAlign = al; g.textBaseline = 'top';
  g.fillStyle = '#140c0a'; for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.fillText(s, x + a, y + b);
  g.fillStyle = col; g.fillText(s, x, y);
}
const wyOf = (sc, y) => sc.scroll + (sc.H - y), syOf = (sc, wy) => sc.H - (wy - sc.scroll);

function P_(sc, o) { sc.parts.push(Object.assign({ vx: 0, vy: 0, life: 0.5, drag: 0, grav: 0, t: 0 }, o, { max: o.life || 0.5 })); }
function sparks(sc, x, y, n, col, sp = 120, add) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(sp * 0.3, sp); P_(sc, { k: 'sp', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.2, 0.5), col, drag: 3, add }); } }
function puff(sc, x, y, r, col, vy = 0, life = 0.7, vx = 0) { P_(sc, { k: 'pf', x, y, r, vx: vx + rnd(-6, 6), vy, life, col, grow: 5 }); }
function glow(sc, x, y, r, col, life = 0.25) { P_(sc, { k: 'gl', x, y, r, col, life, add: 1 }); }

function updParts(sc, dt) {
  for (const p of sc.parts) {
    p.t += dt; p.life -= dt;
    if (p.drag) { const k = Math.pow(0.5, p.drag * dt * 3); p.vx *= k; p.vy *= k; }
    p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.ground) p.y += 26 * dt;
    if (p.grow) p.r += p.grow * dt;
    if (p.trail && Math.random() < 0.5) puff(sc, p.x, p.y, 1.4, '#3a3436', 26, 0.5);
    if (p.k === 'ex') p.f += 24 * dt;
  }
  sc.parts = sc.parts.filter(p => p.life > 0 && !(p.k === 'ex' && p.f >= SP.exp.length));
  if (sc.parts.length > 700) sc.parts.splice(0, sc.parts.length - 700);
}
function drawParts(sc, g, layer) {
  for (const p of sc.parts) {
    if ((layer === 'add') !== !!p.add || (layer === 'low') !== !!p.low) continue;
    const f = Math.max(0, p.life / p.max);
    if (p.k === 'sp') { g.globalAlpha = Math.min(1, f * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.sz || 1, p.sz || 1); }
    else if (p.k === 'pf') { g.globalAlpha = f * (p.a || 0.75); g.fillStyle = p.col; const r = Math.round(p.r); g.fillRect(Math.round(p.x - r), Math.round(p.y - r), r * 2, r * 2); }
    else if (p.k === 'gl') { g.globalAlpha = f * (p.a || 0.8); const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); gr.addColorStop(0, p.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    else if (p.k === 'ring') { g.globalAlpha = f; g.strokeStyle = p.col; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, (1 - f) * p.R + 3, 0, TAU); g.stroke(); }
    else if (p.k === 'ex') { if (p.f < 0) continue; const fr = SP.exp[Math.min(SP.exp.length - 1, p.f | 0)], z = Math.round(40 * p.s); g.globalAlpha = 1; g.drawImage(fr, Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z); }
    else if (p.k === 'db') { g.globalAlpha = 1; g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.z, p.z); }
    else if (p.k === 'flash') { g.globalAlpha = f; g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.2 - f * 0.2), 0, TAU); g.fill(); }
    else if (p.k === 'txt') { g.globalAlpha = Math.min(1, f * 2); txt(g, p.s, p.x, p.y, p.col); }
  }
  g.globalAlpha = 1;
}
function boomOld(sc, x, y, s = 1) { P_(sc, { k: 'ex', x, y, f: 0, s, life: 9 }); sparks(sc, x, y, 7, '#ffb040'); sc.shake = Math.max(sc.shake, 2 * s); }
// proposed: flash, fireball, shockwave, smoke column, burning debris, light pool, scorch decal, hit-stop
function boomNew(sc, x, y, s = 1, decal = true) {
  P_(sc, { k: 'flash', x, y, r: 12 * s, life: 0.09 });
  P_(sc, { k: 'ex', x, y, f: 0, s: s * 1.15, life: 9 });
  P_(sc, { k: 'ring', x, y, R: 34 * s, col: '#fff0c0', life: 0.35 });
  glow(sc, x, y, 60 * s, 'rgba(255,150,60,1)', 0.45);
  for (let i = 0; i < 5 + s * 3; i++) P_(sc, { k: 'pf', x: x + rnd(-8, 8) * s, y: y + rnd(-6, 6) * s, r: rnd(2, 4) * s, vx: rnd(-14, 14), vy: rnd(-22, 4), life: rnd(0.6, 1.1), col: pick(['#3a3436', '#4a4044', '#2a2426']), grow: 5, a: 0.5 });
  for (let i = 0; i < 6 * s; i++) { const a = rnd(0, TAU), v = rnd(50, 140); P_(sc, { k: 'db', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.5, 1), col: pick(['#4a4a56', '#7a5020', '#2a2a30']), z: rnd(1, 3) | 0, drag: 1.5, trail: 1 }); }
  sparks(sc, x, y, 12 * s, '#ffd070', 170, 1);
  if (decal) sc.decals.push({ x, wy: wyOf(sc, y), r: 7 * s, t: 0 });
  sc.shake = Math.max(sc.shake, (s >= 1.3 ? 5 : 2) * s);
  if (s >= 1.3 && sc.t - (sc.stopAt ?? -9) > 0.5) { sc.stop = 0.05 * s; sc.stopAt = sc.t; }
}

function later(sc, t, f) { (sc.later = sc.later || []).push({ t, f }); }
// scene object
function makeScene(cv, d) {
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const sc = { cv, g, H: cv.height, d, t: 0, scroll: d.scroll || 300, theme: d.theme || 0, parts: [], decals: [], shake: 0, stop: 0, on: cv.dataset.demo[0] === 'V' || !!d.startOn, vis: false };
  sc.ter = new Terrain(d.seed || 1000 + Math.floor(Math.random() * 900), THEMES[sc.theme]);
  sc.setTheme = i => { sc.theme = i; sc.ter = new Terrain(sc.ter.seed, THEMES[i]); };
  d.init(sc);
  return sc;
}
function frameScene(sc, dt) {
  if (sc.stop > 0) sc.stop -= dt;
  else {
    sc.dt = dt; sc.t += dt; sc.scroll += (sc.d.speed ?? 26) * dt; sc.ter.prep(sc.scroll, sc.H);
    sc.d.step(sc, dt); updParts(sc, dt);
    if (sc.later) { for (const l of sc.later) { l.t -= dt; if (l.t <= 0) { l.f(); l.dead = 1; } } sc.later = sc.later.filter(l => !l.dead); }
    if (sc.ctl && sc.p) for (const b of sc.eshots || []) if (!b.dead && !b.ref && Math.hypot(b.x - sc.p.x, b.y - sc.p.y) < 9) { b.dead = 1; sc.hits = (sc.hits || 0) + 1; sc.shake = 4; sparks(sc, sc.p.x, sc.p.y, 8, '#ff8040'); }
    for (const dc of sc.decals) dc.t += dt;
    sc.decals = sc.decals.filter(dc => syOf(sc, dc.wy) < sc.H + 20 && dc.t < 12);
    sc.shake = Math.max(0, sc.shake - dt * 20);
  }
  const g = sc.g;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (sc.shake > 0.5) g.translate(Math.round(rnd(-sc.shake, sc.shake) * 0.5), Math.round(rnd(-sc.shake, sc.shake) * 0.5));
  sc.ter.draw(g, sc.scroll, sc.H);
  for (const dc of sc.decals) { const y = syOf(sc, dc.wy); g.globalAlpha = 0.55 * Math.min(1, (12 - dc.t) / 3); g.fillStyle = '#1a1210'; for (let i = 0; i < 5; i++) { const a = i * 1.3; g.beginPath(); g.ellipse(dc.x + Math.cos(a) * dc.r * 0.5, y + Math.sin(a) * dc.r * 0.35, dc.r * 0.7, dc.r * 0.45, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  sc.d.draw(sc, g);
  if (sc.ctl) { const s = 'KILLS ' + (sc.kills || 0) + '  HITS ' + (sc.hits || 0); g.fillStyle = 'rgba(20,12,10,0.72)'; g.fillRect(0, sc.H - 34, W, 15); txt(g, s, W / 2, sc.H - 31, '#8fd08a'); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// autopilot ship with banking and contrails
function newPilot(sc, cfg = BASECFG) { return { x: W / 2, y: sc.H - 60, px: W / 2, vx: 0, fr: ship(cfg), trail: [], fire: 0 }; }
function movePilot(sc, p, x, y, dt) {
  if (sc.ctl) { x = sc.ctl.x; y = sc.ctl.y; dt = sc.dt; p.px = p.x; p.x += (x - p.x) * Math.min(1, dt * 16); p.y += (y - p.y) * Math.min(1, dt * 16); p.vx = dt > 0 ? p.vx * 0.7 + 0.3 * (p.x - p.px) / dt : 0; p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 26) p.trail.pop(); return; } p.px = p.x; p.x += (x - p.x) * Math.min(1, dt * 4); p.y += (y - p.y) * Math.min(1, dt * 4); p.vx = dt > 0 ? (p.x - p.px) / dt : 0; p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 26) p.trail.pop(); }
function drawPilot(sc, g, p, bank, glowOn) {
  const s = p.fr[Math.floor(sc.t * 24) % 2];
  shadow(g, s, p.x, p.y, 14);
  if (bank) {
    // contrails from the wingtips
    for (const side of [-1, 1]) {
      g.strokeStyle = 'rgba(240,244,250,0.5)'; g.lineWidth = 1; g.beginPath();
      p.trail.forEach((q, i) => { const x = q.x + side * s.w * 0.42, y = q.y + 4 + i * 2.6; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    }
    const k = clamp(p.vx / 190, -1, 1);
    g.save(); g.translate(Math.round(p.x), Math.round(p.y)); g.transform(1 - Math.abs(k) * 0.3, k * 0.2, 0, 1, 0, 0);
    g.drawImage(s.img, Math.round(-s.w / 2), Math.round(-s.h / 2));
    if (Math.abs(k) > 0.15) { // the dipping wing falls into shade
      g.globalAlpha = Math.abs(k) * 0.4; const h = Math.round(s.w / 2);
      if (k > 0) g.drawImage(s.shadow, h, 0, s.w - h, s.h, 0, Math.round(-s.h / 2), s.w - h, s.h); else g.drawImage(s.shadow, 0, 0, h, s.h, -h, Math.round(-s.h / 2), h, s.h);
    }
    g.restore(); g.globalAlpha = 1;
    // afterburn flicker
    g.fillStyle = Math.floor(sc.t * 30) % 2 ? '#ffe870' : '#ff9a20'; g.fillRect(Math.round(p.x - 1), Math.round(p.y + s.tail.y + 1), 2, 3);
  } else ds(g, s, p.x, p.y);
  if (glowOn) glowAt(g, p.x, p.y + s.tail.y + 3, 10, 'rgba(255,190,80,0.8)');
}
function glowAt(g, x, y, r, col) { if (!isFinite(x + y + r)) return; const op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = op; }

// shared foe helpers
const FOE = { gyro: { hp: 8, rx: 7, ry: 7, spr: () => SP.gyro, rate: 20 }, wyrm: { hp: 18, rx: 10, ry: 9, spr: () => SP.wyrm, rate: 5 }, drake: { hp: 70, rx: 17, ry: 14, spr: () => SP.drake, rate: 5 }, gunship: { hp: 50, rx: 14, ry: 12, spr: () => SP.gunship, rate: 10 } };
function foe(sc, type, x, y, o = {}) { const d = FOE[type]; const e = Object.assign({ type, x, y, x0: x, t: 0, hp: d.hp, max: d.hp, rx: d.rx, ry: d.ry, vy: 40, wa: 20, wf: 2, ph: rnd(0, 6), flash: 0, smokeT: 0 }, o); sc.foes.push(e); return e; }
function foeFrame(sc, e) { const fr = e.sprs || FOE[e.type].spr(); return fr[Math.floor(e.t * (FOE[e.type]?.rate || 5)) % fr.length]; }
function hitFoe(sc, e, dmg, boom, x, y) {
  dmg *= sc.power || 1;
  if (e.hp <= 0) return false;
  e.hp -= dmg; e.flash = 0.06;
  if (sc.flags?.damage && x != null) { sparks(sc, x, y, 2, '#ffffff', 90); if (Math.random() < 0.3) sparks(sc, x, y, 1, '#ffd070', 60, 1); }
  if (e.hp <= 0) { (boom || boomOld)(sc, e.x, e.y, e.rx > 12 ? 1.5 : 1); sc.kills = (sc.kills || 0) + 1; sc.onKill && sc.onKill(e); return true; }
  return false;
}
function stepFoes(sc, dt) {
  for (const e of sc.foes) {
    e.t += dt; e.flash -= dt;
    if (e.move) e.move(e, dt); else { e.y += e.vy * dt; e.x = e.x0 + Math.sin(e.t * e.wf + e.ph) * e.wa; }
    if (sc.flags?.damage && e.hp > 0 && e.hp < e.max * 0.55) { e.smokeT -= dt; if (e.smokeT <= 0) { e.smokeT = 0.06; puff(sc, e.x + rnd(-4, 4), e.y + rnd(-2, 4), 2, pick(['#3a3436', '#4a4044']), 26 + 30, 0.8); if (Math.random() < 0.25) sparks(sc, e.x, e.y, 1, '#ffb040', 50, 1); } }
  }
  sc.foes = sc.foes.filter(e => e.hp > 0 && e.y < sc.H + 40 && e.y > -120 && e.x > -200 && e.x < W + 200);
}
function drawFoes(sc, g, deep) {
  for (const e of sc.foes) { const s = foeFrame(sc, e); shadow(g, s, e.x, e.y, deep ? 20 : 10); }
  for (const e of sc.foes) { const s = foeFrame(sc, e); ds(g, s, e.x, e.y, e.flash > 0); if (e.over) e.over(g, e); }
}
function inE(e, x, y, r = 2) { return ((x - e.x) / (e.rx + r)) ** 2 + ((y - e.y) / (e.ry + r)) ** 2 < 1; }
// player slugs
function fireSlugs(sc, p, dt, rate = 0.1) {
  p.fire -= dt; if (p.fire > 0) return;
  p.fire = rate; const n = p.fr[0].nose;
  for (const o of [-3, 3]) sc.shots.push({ x: p.x + n.x + o, y: p.y + n.y, vx: o * 3, vy: -400, k: 'slug' });
  sc.muzzle = 0.05;
}
function stepShots(sc, dt, boom) {
  for (const b of sc.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < -10) { b.dead = 1; continue; }
    for (const e of sc.foes) if (e.hp > 0 && !e.immune && inE(e, b.x, b.y)) { b.dead = 1; if (!(e.block && e.block(b))) hitFoe(sc, e, 1, boom, b.x, b.y); break; }
  }
  sc.shots = sc.shots.filter(b => !b.dead);
}
function drawShots(sc, g, light) { for (const b of sc.shots) { ds(g, SP[b.k] || SP.slug, b.x, b.y); } if (light) for (const b of sc.shots) glowAt(g, b.x, b.y, 6, 'rgba(255,210,120,0.5)'); }
// enemy shots
function eshot(sc, x, y, vx, vy, k = 'orb') { sc.eshots.push({ x, y, vx, vy, k, t: 0, ph: rnd(0, 6) }); }
function stepE(sc, dt) { for (const b of sc.eshots) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; } sc.eshots = sc.eshots.filter(b => !b.dead && b.y < sc.H + 10 && b.y > -20 && b.x > -10 && b.x < W + 10); }
const HALO = { orb: '#ffb040', fire: '#ff6020', bolt: '#c07aff', big: '#ff5040', ember: '#ff9030', rivet: '#ffe0a0', cog: '#ffd060' };
function drawE(sc, g, light) {
  for (const b of sc.eshots) { g.globalAlpha = 0.28; g.fillStyle = b.ref ? '#6ad8ff' : HALO[b.k]; g.beginPath(); g.arc(Math.round(b.x), Math.round(b.y), 6 + (Math.floor(sc.t * 10 + b.ph) % 2), 0, TAU); g.fill(); g.globalAlpha = 1; }
  for (const b of sc.eshots) { const s = SP['e_' + b.k]; const f = Array.isArray(s) ? s[Math.floor(b.t * 12) % s.length] : s; if (b.ref) { g.fillStyle = '#eafaff'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 4, 3, 8); g.fillStyle = '#3aa8d8'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) + 3, 3, 3); } else ds(g, f, b.x, b.y); }
  if (light) for (const b of sc.eshots) glowAt(g, b.x, b.y, 12, b.k === 'bolt' ? 'rgba(190,120,255,0.7)' : 'rgba(255,140,40,0.7)');
}
function hud(sc, g, label) { if (label) { g.fillStyle = 'rgba(20,12,10,0.72)'; g.fillRect(0, sc.H - 18, W, 18); txt(g, label, W / 2, sc.H - 13, '#e6b44c'); } }

// ---------- the battle scene: one scene, every visual upgrade as a flag ----------
function battle(opts) {
  return {
    h: opts.h || 300, theme: opts.theme || 0, seed: opts.seed, startOn: opts.startOn,
    init(sc) {
      sc.foes = []; sc.shots = []; sc.eshots = []; sc.p = newPilot(sc); sc.spawnT = 0.5; sc.chain = 0; sc.chainT = 0; sc.best = 0; sc.scrap = 12480; sc.coins = []; sc.hpF = 1;
      sc.clouds = []; sc.weather = []; sc.flags = {}; sc.power = 2.4;
      sc.onKill = e => {
        sc.chain++; sc.chainT = 1.6;
        for (let i = 0; i < (e.rx > 12 ? 5 : 2); i++) sc.coins.push({ x: e.x + rnd(-6, 6), y: e.y + rnd(-6, 6), vx: rnd(-60, 60), vy: rnd(-80, 0), t: 0 });
        if (sc.flags.hud) P_(sc, { k: 'txt', s: '+' + (e.rx > 12 ? 40 : 8) * Math.max(1, Math.floor(sc.chain / 5)), x: e.x, y: e.y - 10, vy: -24, life: 0.8, col: '#ffe870' });
      };
      if (opts.cycle) sc.cycleT = 0;
    },
    step(sc, dt) {
      const F = sc.flags = opts.flags(sc.on, sc), p = sc.p;
      if (opts.cycle) { sc.cycleT += dt; if (sc.cycleT > 7) { sc.cycleT = 0; sc.setTheme((sc.theme + 1) % 4); sc.weather = []; } }
      // autopilot: weave, sometimes hold a line
      const mark = sc.foes.filter(e => e.y > 5 && e.y < p.y - 40).sort((a, b) => (b.y - Math.abs(b.x - p.x) * 0.8) - (a.y - Math.abs(a.x - p.x) * 0.8))[0];
      let tx = mark ? mark.x + Math.sin(sc.t * 3) * 6 : W / 2 + Math.sin(sc.t * 0.8) * 80, ty = sc.H - 70 + Math.sin(sc.t * 0.6) * 22;
      for (const b of sc.eshots) { const k = (p.y - b.y) / Math.max(30, b.vy); if (k > 0 && k < 0.55) { const bx = b.x + b.vx * k; if (Math.abs(bx - p.x) < 20) { tx = p.x + (bx > p.x ? -34 : 34); if (tx < 26) tx = p.x + 40; if (tx > W - 26) tx = p.x - 40; break; } } }
      tx = clamp(tx, 26, W - 26);
      movePilot(sc, p, tx, ty, dt); fireSlugs(sc, p, dt);
      sc.muzzle = Math.max(0, (sc.muzzle || 0) - dt);
      // waves
      sc.spawnT -= dt;
      if (sc.spawnT <= 0) {
        sc.spawnT = rnd(1.4, 2.2); const r = Math.random(), cx = rnd(70, W - 70);
        if (r < 0.4) for (let i = -2; i <= 2; i++) foe(sc, 'gyro', cx + i * 18, -12 - Math.abs(i) * 14, { vy: 55, wa: 10 });
        else if (r < 0.65) for (let i = 0; i < 3; i++) foe(sc, 'wyrm', cx, -14 - i * 28, { vy: 48, wa: 40, ph: i * 0.7 });
        else if (r < 0.85) foe(sc, 'gunship', cx, -20, { vy: 30, wa: 30, wf: 0.8, fireT: 1 });
        else foe(sc, 'drake', cx, -24, { vy: 22, wa: 50, wf: 0.6, fireT: 1 });
      }
      stepFoes(sc, dt);
      for (const e of sc.foes) {
        e.fireT = (e.fireT ?? rnd(0.8, 2.5)) - dt;
        if (e.fireT <= 0 && e.y > 10 && e.y < sc.H - 120) {
          e.fireT = rnd(1.4, 2.6); const a = Math.atan2(p.y - e.y, p.x - e.x);
          if (e.type === 'drake') for (let k = -2; k <= 2; k++) eshot(sc, e.x, e.y + 10, Math.cos(a + k * 0.22) * 100, Math.sin(a + k * 0.22) * 100, 'fire');
          else eshot(sc, e.x, e.y, Math.cos(a) * 95, Math.sin(a) * 95, e.type === 'wyrm' ? 'fire' : 'orb');
        }
      }
      stepShots(sc, dt, F.boom ? boomNew : boomOld); stepE(sc, dt);
      // near misses chip the demo shield so the HUD can show low-shield effects
      for (const b of sc.eshots) if (Math.hypot(b.x - p.x, b.y - p.y) < 10) { b.dead = 1; sc.hits = (sc.hits || 0) + 1; sc.hpF = Math.max(0.12, sc.hpF - 0.09); sparks(sc, p.x, p.y, 6, '#ff8040'); if (F.hud) sc.hitFlash = 0.25; }
      sc.hpF = Math.min(1, sc.hpF + dt * 0.012); sc.hitFlash = Math.max(0, (sc.hitFlash || 0) - dt);
      // chain
      sc.chainT -= dt; if (sc.chainT <= 0) sc.chain = 0; sc.best = Math.max(sc.best, sc.chain);
      // scrap coins: fly to the counter when the HUD upgrade is on
      for (const c of sc.coins) {
        c.t += dt;
        if (F.hud && c.t > 0.35) { const dx = W / 2 - 30 - c.x, dy = 10 - c.y, d = Math.hypot(dx, dy) || 1; c.vx += (dx / d * 520 - c.vx) * dt * 5; c.vy += (dy / d * 520 - c.vy) * dt * 5; if (d < 8) { c.dead = 1; sc.scrap += 8; sc.bump = 0.15; } }
        else { c.vx *= Math.pow(0.1, dt); c.vy += (60 - c.vy) * dt * 2; }
        c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > sc.H + 10 || c.t > 4) c.dead = 1;
      }
      sc.coins = sc.coins.filter(c => !c.dead); sc.bump = Math.max(0, (sc.bump || 0) - dt);
      // depth layers
      if (F.depth) { // two decks at different heights, both under the fight
        if (Math.random() < dt * 0.45 && sc.clouds.filter(c => !c.hi).length < 4) sc.clouds.push({ x: rnd(-40, W - 20), y: -40, v: rnd(34, 42), s: pick(SP.clouds), z: 0.7, a: 0.3, sh: 8 });
        if (Math.random() < dt * 0.3 && sc.clouds.filter(c => c.hi).length < 3) sc.clouds.push({ x: rnd(-60, W - 40), y: -80, v: rnd(80, 100), s: pick(SP.clouds), z: 1.7, a: 0.36, sh: 30, hi: 1 });
      } else if (Math.random() < dt * 0.25 && sc.clouds.length < 4) sc.clouds.push({ x: rnd(-30, W - 20), y: -40, v: rnd(55, 80), s: pick(SP.clouds), z: 1, a: 0.42, sh: 0 }); // as in the live game
      for (const c of sc.clouds) c.y += c.v * dt;
      sc.clouds = sc.clouds.filter(c => c.y < sc.H + 90);
      // water life
      if (F.water) {
        const lava = THEMES[sc.theme].name === 'Ember Peaks';
        for (let i = 0; i < 26; i++) {
          const x = rnd(0, W), y = rnd(0, sc.H), h = sc.ter.h(x, wyOf(sc, y));
          if (h < 0.46 && Math.random() < 0.25) P_(sc, lava ? { k: 'gl', x, y, r: rnd(3, 7), col: 'rgba(255,220,80,1)', life: rnd(0.4, 0.9), add: 1, ground: 1, low: 0 } : { k: 'sp', x, y, sz: pick([1, 1, 2, 3]), col: pick(['#e8fbff', '#bff0ff']), life: rnd(0.25, 0.6), ground: 1, low: 1 });
          else if (h > 0.49 && h < 0.515) P_(sc, { k: 'sp', x, y, sz: 1, col: lava ? '#ffb030' : '#ffffff', life: rnd(0.3, 0.7), ground: 1, low: 1 });
        }
      }
      // weather
      if (F.weather) {
        const th = THEMES[sc.theme].name, add = (o) => sc.weather.push(Object.assign({ t: 0 }, o));
        if (th === 'Rustlands' && Math.random() < dt * 30) add({ k: 'dust', x: rnd(-20, W), y: rnd(-10, sc.H), vx: rnd(18, 30), vy: rnd(10, 20), life: rnd(2, 4) });
        if (th === 'Ember Peaks') { if (Math.random() < dt * 30) add({ k: 'ash', x: rnd(0, W), y: -4, vx: rnd(-8, 8), vy: rnd(30, 55), life: 9 }); if (Math.random() < dt * 14) add({ k: 'ember', x: rnd(0, W), y: sc.H + 4, vx: rnd(-10, 10), vy: rnd(-60, -30), life: 9 }); }
        if (th === 'Frostspire' && Math.random() < dt * 40) { const z = Math.random() < 0.15; add({ k: 'snow', x: rnd(-20, W), y: -4, vx: rnd(4, 14), vy: z ? rnd(90, 120) : rnd(30, 50), life: 12, z }); }
        if (th === 'Verdant Mire') { if (Math.random() < dt * 0.7) add({ k: 'fog', x: rnd(-60, W - 40), y: -50, vx: rnd(-4, 4), vy: 34, life: 20, r: rnd(40, 70) }); if (Math.random() < dt * 4) add({ k: 'fly', x: rnd(0, W), y: rnd(0, sc.H), vx: rnd(-10, 10), vy: rnd(-10, 10), life: rnd(2, 4) }); }
      }
      for (const w of sc.weather) { w.t += dt; w.x += (w.vx + (w.k === 'snow' ? Math.sin(w.t * 2 + w.y) * 10 : 0)) * dt; w.y += w.vy * dt; }
      sc.weather = sc.weather.filter(w => w.t < w.life && w.y < sc.H + 80 && w.y > -90);
    },
    draw(sc, g) {
      const F = sc.flags, p = sc.p;
      drawParts(sc, g, 'low');
if (F.depth) { g.fillStyle = 'rgba(190,214,232,0.08)'; g.fillRect(0, 0, W, sc.H); }
      for (const c of sc.clouds) if (c.sh) { g.globalAlpha = 0.24; g.drawImage(c.s.shadow, Math.round(c.x + c.sh * 0.6), Math.round(c.y + c.sh), Math.round(c.s.w * c.z), Math.round(c.s.h * c.z)); }
      for (const c of sc.clouds) { g.globalAlpha = c.a; g.drawImage(c.s.img, Math.round(c.x), Math.round(c.y), Math.round(c.s.w * c.z), Math.round(c.s.h * c.z)); }
      g.globalAlpha = 1;
      if (F.weather && THEMES[sc.theme].name === 'Rustlands') { g.globalAlpha = 0.07; g.fillStyle = '#fff0c0'; for (let i = 0; i < 2; i++) { const x = ((sc.t * 12 + i * 160) % 420) - 120; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 50, 0); g.lineTo(x + 170, sc.H); g.lineTo(x + 90, sc.H); g.fill(); } g.globalAlpha = 1; }
      drawFoes(sc, g, F.depth);
      drawShots(sc, g, F.light);
      drawPilot(sc, g, p, F.bank, F.light);
      for (const c of sc.coins) ds(g, SP.gear[Math.floor(c.t * 10) % 3], c.x, c.y);
      drawParts(sc, g, 'norm');
      // weather above the action
      if (F.weather) for (const w of sc.weather) {
        if (w.k === 'dust') { g.globalAlpha = 0.5 * Math.sin(Math.PI * w.t / w.life); g.fillStyle = '#f0d8a8'; g.fillRect(Math.round(w.x), Math.round(w.y), 1, 1); }
        if (w.k === 'ash') { g.globalAlpha = 0.7; g.fillStyle = '#5a5458'; g.fillRect(Math.round(w.x), Math.round(w.y), 2, 1); }
        if (w.k === 'snow') { g.globalAlpha = w.z ? 0.95 : 0.75; g.fillStyle = '#ffffff'; const s = w.z ? 3 : 1; g.fillRect(Math.round(w.x), Math.round(w.y), s, s); }
        if (w.k === 'fog') { g.globalAlpha = 0.16 * Math.min(1, w.t); const gr = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r); gr.addColorStop(0, '#d8e8d0'); gr.addColorStop(1, 'rgba(216,232,208,0)'); g.fillStyle = gr; g.fillRect(w.x - w.r, w.y - w.r, w.r * 2, w.r * 2); }
      }
      g.globalAlpha = 1;
      // dusk lighting: dim the world, then add light
      if (F.light) {
        g.fillStyle = 'rgba(24,12,44,0.42)'; g.fillRect(0, 0, W, sc.H);
        for (const b of sc.shots) glowAt(g, b.x, b.y, 7, 'rgba(255,220,130,0.55)');
        if (sc.muzzle > 0) glowAt(g, p.x, p.y + p.fr[0].nose.y, 18, 'rgba(255,230,150,0.9)');
        glowAt(g, p.x, p.y + 10, 16, 'rgba(255,170,70,0.45)');
      }
      drawParts(sc, g, 'add'); if (F.light) drawE(sc, g, true);
      if (F.weather) { g.globalCompositeOperation = 'lighter'; for (const w of sc.weather) { if (w.k === 'ember') { g.globalAlpha = 0.9; g.fillStyle = Math.floor(w.t * 8) % 2 ? '#ffb040' : '#ff6020'; g.fillRect(Math.round(w.x), Math.round(w.y), 1, 2); } if (w.k === 'fly') { g.globalAlpha = Math.max(0, Math.sin(w.t * 5)); g.fillStyle = '#c8ff70'; g.fillRect(Math.round(w.x), Math.round(w.y), 1, 1); glowAt(g, w.x, w.y, 4, 'rgba(200,255,110,0.5)'); } } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (!F.light) drawE(sc, g, false); // enemy fire always on top
      // HUD
      const sx = W / 2, bump = sc.bump > 0 ? 1 : 0;
      ds(g, SP.gear[0], sx - 40, 10);
      txt(g, String(sc.scrap).padStart(8, '0'), sx + 4, 6 - bump, F.hud && bump ? '#ffffff' : '#ffb040');
      const bx = W - 8, by = 22, bh = sc.H - 44, segs = Math.floor(bh / 4);
      g.fillStyle = '#140c0a'; g.fillRect(bx - 1, by - 1, 8, bh + 2);
      for (let i = 0; i < segs; i++) { const on = i / segs < sc.hpF; g.fillStyle = on ? (sc.hpF < 0.3 ? '#ff3020' : i % 2 ? '#e8582a' : '#c83a18') : '#3a1a14'; g.fillRect(bx, by + bh - (i + 1) * 4 + 1, 6, 3); }
      if (F.hud) {
        if (sc.chain >= 2) {
          const c = sc.chain, sz = c >= 20 ? 16 : 8, col = c >= 20 ? '#ff6a4a' : c >= 10 ? '#ffb040' : '#ffe8b0';
          txt(g, 'CHAIN', 8, 28, '#e8c890', 'left'); txt(g, 'x' + c, 8, 40, col, 'left', sz);
          g.fillStyle = '#140c0a'; g.fillRect(7, 40 + sz + 4, 52, 4); g.fillStyle = col; g.fillRect(8, 41 + sz + 4, Math.round(50 * sc.chainT / 1.6), 2);
        }
        if (sc.hpF < 0.35 || sc.hitFlash > 0) {
          const a = sc.hitFlash > 0 ? 0.55 : 0.35 + 0.2 * Math.sin(sc.t * 8);
          const gr = g.createRadialGradient(W / 2, sc.H / 2, sc.H * 0.28, W / 2, sc.H / 2, sc.H * 0.75); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, `rgba(200,10,10,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, sc.H);
        }
      }
      if (opts.cycle) txt(g, THEMES[sc.theme].name.toUpperCase(), W / 2, 22, '#e8d8b0');
    },
  };
}
const ALL = on => ({ depth: on, water: on, light: false, boom: on, damage: on, weather: on, bank: on, hud: on });

// ---------- boss entrance ----------
const bossIntro = {
  h: 300, theme: 1, seed: 1088,
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.k = 0; },
  step(sc, dt) {
    sc.k += dt; if (sc.k > 8) sc.k = 0;
    movePilot(sc, sc.p, W / 2 + Math.sin(sc.t) * 30, sc.H - 60, dt);
    if (sc.on && sc.k > 1.6 && sc.k < 3.6) sc.shake = Math.max(sc.shake, 3);
    if (sc.on && Math.abs(sc.k - 3.6) < dt) { sc.shake = 9; P_(sc, { k: 'ring', x: W / 2, y: 90, R: 160, col: '#ffd070', life: 0.6 }); }
  },
  draw(sc, g) {
    const k = sc.k, s = SP.elder[Math.floor(sc.t * 4) % 2];
    let by = k < 3.6 ? -60 + (k / 3.6) * 150 : 90 + Math.sin((k - 3.6) * 1.2) * 4;
    if (sc.on) {
      // a vast shadow passes over first, then the boss drops in
      if (k < 2.6) { g.globalAlpha = 0.45; g.drawImage(s.shadow, W / 2 - s.w * 1.4 + Math.sin(k) * 10, -120 + k * 160, s.w * 2.8, s.h * 2.8); g.globalAlpha = 1; by = -200; }
      else by = k < 3.6 ? -60 + ((k - 2.6) / 1) * 150 : by;
    }
    shadow(g, s, W / 2, by, 26); ds(g, s, W / 2, by);
    drawPilot(sc, g, sc.p, sc.on, false);
    drawParts(sc, g, 'norm');
    if (sc.on) {
      const bar = Math.min(1, k / 0.5) * (k > 6 ? Math.max(0, 1 - (k - 6) * 2) : 1) * 26;
      g.fillStyle = '#0a0606'; g.fillRect(0, 0, W, bar); g.fillRect(0, sc.H - bar, W, bar);
      if (k > 3.7 && k < 6.5) {
        const x = W / 2 + Math.max(0, (4.1 - k)) * 600, a = Math.min(1, (6.5 - k) * 2);
        g.globalAlpha = a; g.fillStyle = 'rgba(20,8,10,0.85)'; g.fillRect(0, sc.H * 0.56, W, 38); g.fillStyle = '#b02020'; g.fillRect(0, sc.H * 0.56, W, 2); g.fillRect(0, sc.H * 0.56 + 36, W, 2);
        txt(g, 'ELDER WYRM', x, sc.H * 0.56 + 8, '#ff6a4a', 'center', 16); txt(g, 'TYRANT OF THE EMBER PEAKS', x, sc.H * 0.56 + 26, '#e8c890'); g.globalAlpha = 1;
      }
      if (k > 0.3 && k < 2.6 && Math.floor(k * 4) % 2) txt(g, 'WARNING', W / 2, sc.H * 0.4, '#ff4a3a', 'center', 16);
    } else if (k < 3.6 && Math.floor(k * 6) % 2) txt(g, 'WARNING', W / 2, sc.H * 0.36, '#ff4a3a', 'center', 16);
  },
};

// ---------- weapons ----------
function arena(seed, theme, h = 300) { return { h, theme, seed }; }
function gyroStream(sc, dt, rate = 0.5, o = {}) { sc.spT = (sc.spT || 0) - dt; if (sc.spT <= 0) { sc.spT = rnd(rate * 0.7, rate * 1.3); foe(sc, o.type || 'gyro', rnd(30, W - 30), -12, Object.assign({ vy: rnd(40, 60), wa: rnd(5, 25) }, o)); } }

const W1 = Object.assign(arena(2101, 0), { // Harpoon winch
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, main: 'cannon' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.hp = null; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p, still = sc.ctl ? Math.abs(p.vx) < 18 : Math.sin(sc.t * 0.7) > 0.55;
    movePilot(sc, p, still ? p.x : W / 2 + Math.sin(sc.t * 1.6) * 95, sc.H - 60, dt);
    if (!sc.foes.some(e => e.type === 'drake')) foe(sc, 'drake', rnd(80, W - 80), -24, { move: (e, dt) => { e.y += (70 - e.y) * dt; e.x += Math.sin(e.t * 0.7) * 20 * dt; }, hp: 60, max: 60 });
    gyroStream(sc, dt, 0.35, { move: (e, dt) => { e.y += 50 * dt; e.x = e.x0 + Math.sin(e.t * 2 + e.ph) * 12; } });
    const tgt = sc.foes.find(e => e.type === 'drake' && e.hp > 0);
    if (!sc.hp && tgt) sc.hp = { x: p.x, y: p.y - 10, vx: 0, vy: -420, st: 0 };
    if (sc.hp) {
      const h = sc.hp;
      if (!h.e) { h.x += h.vx * dt; h.y += h.vy * dt; if (tgt && inE(tgt, h.x, h.y, 4)) { h.e = tgt; h.ox = h.x - tgt.x; h.oy = h.y - tgt.y; sparks(sc, h.x, h.y, 8, '#ffffff'); } if (h.y < -20) sc.hp = null; }
      else {
        if (h.e.hp <= 0) { sc.hp = null; }
        else {
          h.x = h.e.x + h.ox; h.y = h.e.y + h.oy;
          // the chain cuts whatever it sweeps through
          const ax = p.x, ay = p.y - 12, bx = h.x, by = h.y, L2 = (bx - ax) ** 2 + (by - ay) ** 2;
          for (const e of sc.foes) if (e !== h.e && e.hp > 0) { const t = clamp(((e.x - ax) * (bx - ax) + (e.y - ay) * (by - ay)) / L2, 0, 1), dx = ax + t * (bx - ax) - e.x, dy = ay + t * (by - ay) - e.y; if (dx * dx + dy * dy < (e.rx + 2) ** 2) { hitFoe(sc, e, 0.6, boomNew, e.x, e.y); sparks(sc, e.x, e.y, 2, '#bff0ff', 80, 1); } }
          h.st += dt; if (h.st > 0.25) { h.st = 0; hitFoe(sc, h.e, 1.5, boomNew); }
          if (still) { h.e.y += 30 * dt; sc.reel = 1; } else sc.reel = 0;
        }
      }
    }
    stepFoes(sc, dt);
  },
  draw(sc, g) {
    drawFoes(sc, g); const p = sc.p, h = sc.hp;
    if (h) {
      const ax = p.x, ay = p.y - 12, n = Math.max(2, Math.hypot(h.x - ax, h.y - ay) / 5 | 0), sag = h.e ? Math.sin(sc.t * 6) * 3 : 0;
      for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (h.x - ax) * t + Math.sin(t * Math.PI) * sag, y = ay + (h.y - ay) * t; g.fillStyle = '#140c0a'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); g.fillStyle = i % 2 ? PAL.brH : PAL.br; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
      dsr(g, NS.harpoon, h.x, h.y, 0);
      if (h.e) glowAt(g, h.x, h.y, sc.reel ? 20 : 10, sc.reel ? 'rgba(255,190,80,0.9)' : 'rgba(160,230,255,0.7)');
    }
    drawPilot(sc, g, p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    hud(sc, g, sc.reel ? 'HOLD STILL: REEL IT IN' : 'SWING THE CHAIN THROUGH FOES');
  },
});

const W2 = Object.assign(arena(2202, 3), { // Gyro sawblade
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.saw = null; sc.after = []; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 1.3) * 100, sc.H - 60 + Math.cos(sc.t * 0.9) * 20, dt);
    gyroStream(sc, dt, 0.28, { type: Math.random() < 0.25 ? 'wyrm' : 'gyro' });
    if (!sc.saw) sc.saw = { x: p.x, y: p.y - 14, vx: 0, vy: -330, out: 1, hit: new Map() };
    const s = sc.saw;
    if (s.out) { s.vy += 420 * dt; if (s.vy > -20) s.out = 0; }
    else { const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy); s.vx += (dx / d * 380 - s.vx) * dt * 4; s.vy += (dy / d * 380 - s.vy) * dt * 4; if (d < 12) sc.saw = null; }
    s.x += s.vx * dt; s.y += s.vy * dt; sc.after.unshift({ x: s.x, y: s.y }); if (sc.after.length > 6) sc.after.pop();
    for (const e of sc.foes) if (e.hp > 0 && inE(e, s.x, s.y, 6) && !((s.hit.get(e) || 0) > sc.t)) { s.hit.set(e, sc.t + 0.15); hitFoe(sc, e, 4, boomNew, s.x, s.y); sparks(sc, s.x, s.y, 4, '#ffffff', 140, 1); }
    stepFoes(sc, dt);
  },
  draw(sc, g) {
    drawFoes(sc, g);
    sc.after.forEach((q, i) => { g.globalAlpha = 0.35 - i * 0.05; dsr(g, NS.saw[0], q.x, q.y, sc.t * 20); }); g.globalAlpha = 1;
    if (sc.saw) { dsr(g, NS.saw[Math.floor(sc.t * 20) % 2], sc.saw.x, sc.saw.y, sc.t * 20); if (!sc.saw.out) { g.strokeStyle = 'rgba(255,255,255,0.25)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(sc.saw.x, sc.saw.y); g.lineTo(sc.p.x, sc.p.y); g.stroke(); g.setLineDash([]); } }
    drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    hud(sc, g, 'IT RETURNS TO YOU: STEER ITS PATH');
  },
});

const W3 = Object.assign(arena(2303, 3), { // Dragonbreath bellows
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, main: 'scatter' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.fl = []; sc.burn = []; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 1.1) * 90, sc.H - 70, dt);
    gyroStream(sc, dt, 0.4, { type: 'wyrm', vy: 40 });
    const n = p.fr[0].nose;
    for (let i = 0; i < 4; i++) sc.fl.push({ x: p.x + n.x + rnd(-2, 2), y: p.y + n.y, vx: -p.vx * 0.55 + rnd(-18, 18), vy: rnd(-230, -190), t: 0, life: rnd(0.45, 0.6) });
    for (const f of sc.fl) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy *= Math.pow(0.4, dt);
      const r = 2 + f.t * 14;
      for (const e of sc.foes) if (e.hp > 0 && inE(e, f.x, f.y, r * 0.5) && Math.random() < 0.3) hitFoe(sc, e, 0.25, boomNew, e.x, e.y);
      if (f.t > f.life && sc.ter.isLand(f.x, wyOf(sc, f.y)) && Math.random() < 0.02) sc.burn.push({ x: f.x, wy: wyOf(sc, f.y), t: 0 });
    }
    sc.fl = sc.fl.filter(f => f.t < f.life);
    for (const b of sc.burn) { b.t += dt; if (Math.random() < dt * 8) puff(sc, b.x + rnd(-3, 3), syOf(sc, b.wy), 1.5, '#4a4044', -10, 0.8); }
    sc.burn = sc.burn.filter(b => b.t < 3);
    stepFoes(sc, dt);
  },
  draw(sc, g) {
    for (const b of sc.burn) { const y = syOf(sc, b.wy); g.fillStyle = '#1a1210'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(b.x, y, 6, 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = Math.floor(sc.t * 12 + b.x) % 2 ? '#ffb040' : '#ff5a10'; g.fillRect(Math.round(b.x - 1), Math.round(y - 3), 2, 3); glowAt(g, b.x, y, 8, 'rgba(255,120,30,0.6)'); }
    drawParts(sc, g, 'norm');
    drawFoes(sc, g); drawPilot(sc, g, sc.p, true, false);
    g.globalCompositeOperation = 'lighter';
    for (const f of sc.fl) { const k = f.t / f.life, r = 2 + f.t * 14; g.globalAlpha = 0.5 * (1 - k); g.fillStyle = k < 0.2 ? '#fff6c0' : k < 0.45 ? '#ffc040' : k < 0.75 ? '#ff6a18' : '#a02a10'; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    drawParts(sc, g, 'add');
    hud(sc, g, 'THE FLAME BENDS AS YOU MOVE');
  },
});

const W4 = Object.assign(arena(2404, 0), { // Mortar battery
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, main: 'cannon', mainLv: 5 }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.sh = []; sc.cd = 0; sc.flags = { damage: 1 }; sc.gT = 0; },
  step(sc, dt) {
    const p = sc.p, py = sc.H - 60 - (Math.sin(sc.t * 0.8) * 0.5 + 0.5) * 120; movePilot(sc, p, W / 2 + Math.sin(sc.t * 0.55) * 70, py, dt);
    sc.gT -= dt; if (sc.gT <= 0) { sc.gT = 0.8; for (let k = 0; k < 20; k++) { const x = rnd(20, W - 20); if (sc.ter.isLand(x, wyOf(sc, -10))) { const wy = wyOf(sc, -10); foe(sc, 'gyro', x, -10, { sprs: Math.random() < 0.5 ? SP.strider : SP.bunker, hp: 6, max: 6, rx: 9, ry: 9, move: e => { e.y = syOf(sc, wy); }, ground: 1 }); break; } } }
    eshotsRain(sc, dt);
    const reach = 80 + (sc.H - 60 - p.y) * 0.9;
    sc.ret = { x: p.x, y: p.y - 70 - reach * 0.6 };
    sc.cd -= dt; if (sc.cd <= 0) { sc.cd = 0.75; sc.sh.push({ x0: p.x, y0: p.y - 10, x1: sc.ret.x, y1: sc.ret.y, t: 0, T: 0.7 }); }
    for (const s of sc.sh) { s.t += dt; if (s.t >= s.T && !s.done) { s.done = 1; boomNew(sc, s.x1, s.y1, 1.3); for (const e of sc.foes) if (Math.hypot(e.x - s.x1, e.y - s.y1) < 26) hitFoe(sc, e, 99, boomNew); for (const b of sc.eshots) if (Math.hypot(b.x - s.x1, b.y - s.y1) < 26) { b.dead = 1; sparks(sc, b.x, b.y, 3, '#ffe870'); } } }
    sc.sh = sc.sh.filter(s => !s.done); stepFoes(sc, dt); stepE(sc, dt);
  },
  draw(sc, g) {
    for (const e of sc.foes) ds(g, foeFrame(sc, e), e.x, e.y, e.flash > 0);
    const r = sc.ret; if (r) { g.strokeStyle = '#ffe870'; g.lineWidth = 1; g.beginPath(); g.arc(r.x, r.y, 9 + Math.sin(sc.t * 8), 0, TAU); g.stroke(); g.fillStyle = '#ffe870'; for (const [a, b] of [[-14, 0], [10, 0], [0, -14], [0, 10]]) g.fillRect(r.x + a, r.y + b, a ? 4 : 1, b ? 4 : 1); }
    for (const s of sc.sh) { const k = s.t / s.T, x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k, h = Math.sin(k * Math.PI) * 40; g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y, 3, 2, 0, 0, TAU); g.fill(); g.globalAlpha = 1; const z = 1 + h / 40; g.drawImage(NS.shell.img, Math.round(x - 4 * z), Math.round(y - h - 4 * z), 8 * z, 8 * z); }
    drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g);
    hud(sc, g, 'FLY FORWARD TO LOB FARTHER');
  },
});
function eshotsRain(sc, dt) { sc.erT = (sc.erT || 0) - dt; if (sc.erT <= 0) { sc.erT = 0.3; eshot(sc, rnd(20, W - 20), -6, rnd(-15, 15), rnd(70, 100), pick(['orb', 'rivet'])); } }

const W5 = Object.assign(arena(2505, 2), { // Aether mines
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, wing: 'flak' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.mines = []; sc.mt = 0; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 2.1) * 100, sc.H - 80 + Math.sin(sc.t * 0.7) * 30, dt);
    gyroStream(sc, dt, 0.32); fireSlugs(sc, p, dt, 0.16);
    sc.mt -= dt; if (sc.mt <= 0 && Math.abs(p.vx) > 40) { sc.mt = 0.22; for (const w of p.fr[0].wings) sc.mines.push({ x: p.x + w.x, y: p.y + w.y + 6, t: 0 }); }
    for (const m of sc.mines) {
      m.t += dt; m.y -= 18 * dt;
      for (const e of sc.foes) if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < 16 && m.t > 0.3) { m.dead = 1; P_(sc, { k: 'ring', x: m.x, y: m.y, R: 26, col: '#6ad8ff', life: 0.35 }); glow(sc, m.x, m.y, 30, 'rgba(100,210,255,1)', 0.3); sparks(sc, m.x, m.y, 10, '#bff0ff', 140, 1); for (const o of sc.foes) if (Math.hypot(o.x - m.x, o.y - m.y) < 26) hitFoe(sc, o, 20, boomNew); break; }
    }
    sc.mines = sc.mines.filter(m => !m.dead && m.t < 6 && m.y > -10);
    stepShots(sc, dt, boomNew); stepFoes(sc, dt);
  },
  draw(sc, g) {
    for (const m of sc.mines) { ds(g, NS.pmine[Math.floor(m.t * 4) % 2], m.x, m.y); glowAt(g, m.x, m.y, 7, 'rgba(110,215,255,0.5)'); }
    drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    hud(sc, g, 'WEAVE TO SOW A MINEFIELD');
  },
});

const W6 = Object.assign(arena(2606, 1), { // Mirror kites
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.kites = [{ x: W / 2 - 30, y: sc.H - 90, vx: 0, vy: 0, s: -1 }, { x: W / 2 + 30, y: sc.H - 90, vx: 0, vy: 0, s: 1 }]; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 1.7) * 62, sc.H - 60, dt);
    if (sc.foes.filter(e => e.type === 'gunship').length < 2) foe(sc, 'gunship', rnd(50, W - 50), -20, { move: (e, dt) => { e.y += (60 - e.y) * dt; e.x = e.x0 + Math.sin(e.t * 0.6) * 40; }, hp: 30, max: 30, fireT: 1 });
    for (const e of sc.foes) { e.fireT -= dt; if (e.fireT <= 0 && e.y > 30) { e.fireT = 0.35; const a = Math.atan2(p.y - e.y, p.x - e.x) + rnd(-0.12, 0.12); eshot(sc, e.x, e.y + 10, Math.cos(a) * 130, Math.sin(a) * 130, 'rivet'); } }
    for (const k of sc.kites) { const tx = p.x + k.s * 34, ty = p.y - 30; k.vx += ((tx - k.x) * 30 - k.vx * 3.2) * dt; k.vy += ((ty - k.y) * 30 - k.vy * 3.2) * dt; k.x += k.vx * dt; k.y += k.vy * dt; }
    for (const b of sc.eshots) { if (!b.ref) for (const k of sc.kites) if (Math.hypot(b.x - k.x, b.y - k.y) < 10) { b.ref = 1; b.vy = -Math.abs(b.vy) * 1.3; b.vx *= -0.6; sparks(sc, b.x, b.y, 5, '#ffffff', 120, 1); } if (b.ref) for (const e of sc.foes) if (e.hp > 0 && inE(e, b.x, b.y)) { b.dead = 1; hitFoe(sc, e, 3, boomNew, b.x, b.y); } if (!b.ref && Math.hypot(b.x - p.x, b.y - p.y) < 9) { b.dead = 1; sc.hits = (sc.hits || 0) + 1; sparks(sc, p.x, p.y, 4, '#ff8040'); } }
    stepE(sc, dt); stepFoes(sc, dt);
  },
  draw(sc, g) {
    drawFoes(sc, g); const p = sc.p;
    for (const k of sc.kites) { g.strokeStyle = 'rgba(230,230,240,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x + k.s * 12, p.y); g.quadraticCurveTo(p.x + k.s * 30, p.y - 4, k.x, k.y); g.stroke(); dsr(g, NS.kite, k.x, k.y, k.vx * 0.003); }
    drawPilot(sc, g, p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g);
    hud(sc, g, 'SWING THE KITES INTO THEIR FIRE');
  },
});

const W7 = Object.assign(arena(2707, 2), { // Storm dynamo: move to load, stop to fire
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, main: 'tesla', engine: 'aether' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.ch = 0; sc.zap = []; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p, ph = sc.t % 3.4;
    if (ph < 2.4) sc.hold = null; else sc.hold ??= p.x;
    movePilot(sc, p, sc.hold ?? W / 2 + Math.sin(sc.t * 3.4) * 95, sc.H - 62, dt);
    gyroStream(sc, dt, 0.36, { type: Math.random() < 0.3 ? 'wyrm' : 'gyro', vy: 34 });
    if (Math.abs(p.vx) > 70) { sc.ch = Math.min(1, sc.ch + dt * 0.6); sc.st = 0; }
    else if (Math.abs(p.vx) < 25 && sc.ch > 0.2) {
      sc.st = (sc.st || 0) + dt;
      if (sc.st > 0.12) { // discharge: jumps from the nose through 2 to 8 foes, nearest first
        let x = p.x, y = p.y - 16, n = Math.round(2 + sc.ch * 6); const pool = sc.foes.filter(e => e.hp > 0 && e.y > 0 && e.y < p.y - 10);
        while (n-- > 0 && pool.length) { pool.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); const e = pool.shift(); if (Math.hypot(e.x - x, e.y - y) > 130) break; sc.zap.push({ x0: x, y0: y, x1: e.x, y1: e.y, t: 0 }); x = e.x; y = e.y; hitFoe(sc, e, 18, boomNew, x, y); }
        P_(sc, { k: 'ring', x: p.x, y: p.y - 10, R: 40 * sc.ch, col: '#bff0ff', life: 0.3 }); sc.shake = 5 * sc.ch; sc.ch = 0; sc.st = 0;
      }
    }
    for (const z of sc.zap) z.t += dt; sc.zap = sc.zap.filter(z => z.t < 0.28); stepFoes(sc, dt);
  },
  draw(sc, g) {
    drawFoes(sc, g); const p = sc.p, c = sc.ch;
    if (c > 0.1) { glowAt(g, p.x, p.y, 14 + c * 26, `rgba(90,190,255,${0.25 + c * 0.5})`); g.strokeStyle = '#d8f6ff'; g.lineWidth = 1; for (let i = 0; i < c * 5; i++) { const a = rnd(0, TAU), r = 12 + c * 10; g.beginPath(); g.moveTo(p.x + Math.cos(a) * 8, p.y + Math.sin(a) * 8); g.lineTo(p.x + Math.cos(a + 0.4) * r * 0.8, p.y + Math.sin(a + 0.4) * r * 0.8); g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.stroke(); } }
    drawPilot(sc, g, p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    g.globalCompositeOperation = 'lighter';
    for (const z of sc.zap) for (const [w, col] of [[5, 'rgba(60,150,255,0.45)'], [2, '#e8fbff']]) { g.globalAlpha = 1 - z.t / 0.28; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(z.x0, z.y0); for (let i = 1; i < 6; i++) { const k = i / 6; g.lineTo(z.x0 + (z.x1 - z.x0) * k + rnd(-6, 6), z.y0 + (z.y1 - z.y0) * k + rnd(-6, 6)); } g.lineTo(z.x1, z.y1); g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#140c0a'; g.fillRect(8, 8, 62, 6); g.fillStyle = c > 0.95 ? '#ffffff' : '#6ad8ff'; g.fillRect(9, 9, Math.round(60 * c), 4); txt(g, 'CHARGE', 8, 18, '#6ad8ff', 'left');
    hud(sc, g, 'MOVE TO CHARGE, STOP TO STRIKE');
  },
});

// ---------- enemies ----------
const E1 = Object.assign(arena(3101, 0), { // Shield golem: pull the shield aside, then cut back underneath
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.k = 0; },
  step(sc, dt) {
    const p = sc.p; let e = sc.foes[0];
    if (!e) {
      sc.k = 0;
      e = foe(sc, 'gyro', W / 2, -20, { sprs: NS.golem, hp: 34, max: 34, rx: 12, ry: 12, face: Math.PI / 2, move: (e, dt) => { e.y += (88 - e.y) * dt * 1.6; const want = Math.atan2(p.y - e.y, p.x - e.x), da = Math.atan2(Math.sin(want - e.face), Math.cos(want - e.face)); e.face += clamp(da, -0.75 * dt, 0.75 * dt); }, over: (g, e) => { dsr(g, NS.shield, e.x + Math.cos(e.face) * 9, e.y + Math.sin(e.face) * 9, e.face - Math.PI / 2); g.fillStyle = '#140c0a'; g.fillRect(e.x - 16, e.y - 24, 32, 4); g.fillStyle = '#e88a2a'; g.fillRect(e.x - 15, e.y - 23, Math.round(30 * e.hp / e.max), 2); } });
      e.block = b => { const d = Math.abs(Math.atan2(Math.sin(Math.PI / 2 - e.face), Math.cos(Math.PI / 2 - e.face))); if (d < 0.5) { sparks(sc, b.x, b.y, 3, '#fff0a0', 110); return true; } sc.open = 0.2; return false; };
    }
    sc.k += dt; sc.open = Math.max(0, (sc.open || 0) - dt);
    const c = sc.k % 3.6, side = Math.floor(sc.k / 3.6) % 2 ? -1 : 1;
    movePilot(sc, p, c < 2.2 ? W / 2 + side * 100 : W / 2, c < 2.2 ? 140 : sc.H - 90, dt * (c < 2.2 ? 1 : 2.2));
    fireSlugs(sc, p, dt, 0.09); stepShots(sc, dt, boomNew); stepFoes(sc, dt);
  },
  draw(sc, g) { drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); hud(sc, g, sc.open > 0 ? 'NOW! THE SHIELD IS OUT OF PLACE' : 'LURE THE SHIELD, THEN CUT BACK'); },
});

const E2 = Object.assign(arena(3202, 1), { // Lancer wyvern
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.L = null; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p;
    if (!sc.L) sc.L = { x: -30, y: 80, st: 'in', t: 0 };
    const L = sc.L; L.t += dt;
    if (L.st === 'in') { L.x += (60 - L.x) * dt * 2; if (L.t > 1.2) { L.st = 'aim'; L.t = 0; } }
    if (L.st === 'aim') { L.ax = p.x; L.ay = p.y; L.a = Math.atan2(L.ay - L.y, L.ax - L.x); if (L.t > 1.1) { L.st = 'dash'; L.t = 0; } }
    if (L.st === 'dash') { L.x += Math.cos(L.a) * 420 * dt; L.y += Math.sin(L.a) * 420 * dt; P_(sc, { k: 'gl', x: L.x, y: L.y, r: 10, col: 'rgba(255,120,40,1)', life: 0.5, add: 1 }); if (Math.random() < 0.6) eshot(sc, L.x, L.y, rnd(-10, 10), rnd(-10, 10), 'ember'); if (!L.hit && Math.hypot(L.x - p.x, L.y - p.y) < 16) { L.hit = 1; sc.hits = (sc.hits || 0) + 1; sc.shake = 7; sparks(sc, p.x, p.y, 10, '#ff8040'); } if (L.y > sc.H + 40 || L.x > W + 40 || L.x < -40) sc.L = null; }
    // the pilot sidesteps once the line is drawn
    const dodge = L.st === 'aim' && L.t > 0.5 ? (L.ax < W / 2 ? 1 : -1) * 70 : 0;
    movePilot(sc, p, L.st === 'aim' ? (sc.dx ??= L.ax) + dodge : W / 2 + Math.sin(sc.t * 0.7) * 40, sc.H - 70, dt); if (L.st !== 'aim') sc.dx = null;
    for (const b of sc.eshots) if (b.t > 1.2) b.dead = 1;
    stepE(sc, dt);
  },
  draw(sc, g) {
    const L = sc.L;
    if (L && L.st === 'aim' && Math.floor(L.t * 10) % 2) { g.strokeStyle = 'rgba(255,60,40,0.85)'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L.x, L.y); g.lineTo(L.x + Math.cos(L.a) * 500, L.y + Math.sin(L.a) * 500); g.stroke(); g.setLineDash([]); }
    drawE(sc, g);
    if (L) { const s = NS.lancer[Math.floor(sc.t * 6) % 2]; shadow(g, s, L.x, L.y, 14); g.save(); g.translate(L.x, L.y); g.rotate((L.st === 'dash' || L.st === 'aim' ? L.a : Math.PI / 2) - Math.PI / 2); g.drawImage(s.img, -s.w / 2, -s.h / 2); g.fillStyle = PAL.irH; g.fillRect(-1, s.h / 2 - 2, 2, 12); g.fillStyle = PAL.redL; g.fillRect(-1, -2, 2, 3); g.restore(); }
    drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    hud(sc, g, L && L.st === 'aim' ? 'TELEGRAPHED LANCE CHARGE' : 'LANCER WYVERN');
  },
});

const E3 = Object.assign(arena(3303, 3), { // Hydra whelp splitter
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 };
    sc.onKill = e => { if (e.gen < 2) for (const s of [-1, 1]) this.spawn(sc, e.x, e.y, e.gen + 1, s); else for (let i = 0; i < 4; i++) eshot(sc, e.x, e.y, Math.cos(i * 1.57 + 0.78) * 60, Math.sin(i * 1.57 + 0.78) * 60, 'ember'); }; },
  spawn(sc, x, y, gen, side = 0) { const s = [1.6, 1.15, 0.8][gen]; foe(sc, 'wyrm', x, y, { sprs: NS.whelp[gen], gen, hp: [14, 6, 3][gen], max: [14, 6, 3][gen], rx: 10 * s, ry: 9 * s, vx: side * 70, move: (e, dt) => { e.x = clamp(e.x + e.vx * dt, 15, W - 15); e.vx *= Math.pow(0.3, dt); e.y += (e.y < 70 ? 40 : 14) * dt; } }); },
  step(sc, dt) {
    const p = sc.p; if (!sc.foes.length) this.spawn(sc, W / 2, -20, 0);
    const t = sc.foes[0]; movePilot(sc, p, t ? t.x : W / 2, sc.H - 60, dt); fireSlugs(sc, p, dt, 0.12);
    stepShots(sc, dt, boomNew); stepFoes(sc, dt); stepE(sc, dt);
  },
  draw(sc, g) { drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g); hud(sc, g, 'SPLITS IN TWO, THEN TWO AGAIN'); },
});

const E4 = Object.assign(arena(3404, 0), { // Mortar crawler
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.lobs = []; sc.lt = 1; sc.flags = { damage: 1 }; sc.cr = null; },
  step(sc, dt) {
    const p = sc.p;
    if (!sc.cr || syOf(sc, sc.cr.wy) > sc.H + 20) { for (let k = 0; k < 40; k++) { const x = rnd(30, W - 30), wy = wyOf(sc, 40); if (sc.ter.isLand(x, wy)) { sc.cr = { x, wy }; break; } } if (!sc.cr) sc.cr = { x: W / 2, wy: wyOf(sc, 40) }; }
    sc.lt -= dt; if (sc.lt <= 0) { sc.lt = 1.6; sc.lobs.push({ x0: sc.cr.x, y0: syOf(sc, sc.cr.wy), x1: p.x, y1: p.y, t: 0, T: 1.3 }); }
    let dodge = 0; for (const l of sc.lobs) if (l.t > 0.35 && Math.abs(l.x1 - sc.dX) < 30) dodge = 1;
    sc.dX = sc.dX ?? W / 2; if (dodge) sc.dX = sc.dX < W / 2 ? sc.dX + 70 : sc.dX - 70; sc.dX = clamp(sc.dX + Math.sin(sc.t) * 0.4, 40, W - 40);
    movePilot(sc, p, sc.dX, sc.H - 70, dt);
    for (const l of sc.lobs) { l.t += dt; l.y1 += 26 * dt; if (l.t >= l.T && !l.done) { l.done = 1; boomNew(sc, l.x1, l.y1, 1.1); for (let i = 0; i < 6; i++) eshot(sc, l.x1, l.y1, Math.cos(i * 1.05) * 70, Math.sin(i * 1.05) * 70, 'ember'); } }
    sc.lobs = sc.lobs.filter(l => !l.done); for (const b of sc.eshots) if (b.t > 0.7) b.dead = 1; stepE(sc, dt);
  },
  draw(sc, g) {
    if (sc.cr) { const y = syOf(sc, sc.cr.wy); ds(g, NS.crawler[Math.floor(sc.t * 3) % 2], sc.cr.x, y); }
    for (const l of sc.lobs) { const k = l.t / l.T, r = 22 * (1 - k * 0.4); g.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * (Math.floor(l.t * 10) % 2)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(l.x1, l.y1, r, 0, TAU); g.stroke(); g.globalAlpha = 0.18; g.fillStyle = '#ff3020'; g.beginPath(); g.arc(l.x1, l.y1, 22 * k, 0, TAU); g.fill(); g.globalAlpha = 1; const x = l.x0 + (l.x1 - l.x0) * k, y = l.y0 + (l.y1 - l.y0) * k - Math.sin(k * Math.PI) * 90; ds(g, NS.shell, x, y); }
    drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g);
    hud(sc, g, 'MARKED GROUND: MOVE OUT');
  },
});

const E5 = Object.assign(arena(3505, 2), { // Sky mine cluster
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.n = 0; sc.onKill = e => { if (e.armed) for (let i = 0; i < 6; i++) eshot(sc, e.x, e.y, Math.cos(i * TAU / 6 + e.ph) * 75, Math.sin(i * TAU / 6 + e.ph) * 75, 'orb'); else { sc.combo = (sc.combo || 0) + 1; P_(sc, { k: 'txt', s: 'x' + sc.combo, x: e.x, y: e.y - 6, vy: -26, life: 0.9, col: '#ffe870' }); } for (const o of sc.foes) if (o !== e && o.hp > 0 && !e.armed && Math.hypot(o.x - e.x, o.y - e.y) < 46) o.fuse ??= 0.16; }; },
  step(sc, dt) {
    const p = sc.p;
    if (!sc.foes.length) { sc.wait = (sc.wait || 0) + dt; if (sc.wait > 1) { sc.wait = 0; sc.combo = 0; sc.n++; for (let i = 0; i < 7; i++) foe(sc, 'gyro', W / 2 + (i ? Math.cos(i * 1.05) * 36 : 0), -40 + (i ? Math.sin(i * 1.05) * 30 : 0), { sprs: NS.mine, hp: 4, max: 4, rx: 6, ry: 6, move: (e, dt) => { e.y += 34 * dt; e.immune = e.y < 26 && e.fuse == null; if (e.y > 150 && !e.armed && e.fuse == null) { e.armed = 1; e.fuse = 0.9 + rnd(0, 0.8); } if (e.fuse != null && (e.fuse -= dt) <= 0) hitFoe(sc, e, 99, boomNew); } }); } }
    const skip = sc.n % 2 === 0; movePilot(sc, p, skip ? 40 : W / 2 + Math.sin(sc.t * 2) * 8, sc.H - 56, dt); fireSlugs(sc, p, dt, 0.25);
    stepShots(sc, dt, boomNew); stepFoes(sc, dt); stepE(sc, dt);
  },
  draw(sc, g) { for (const e of sc.foes) glowAt(g, e.x, e.y, e.armed ? 15 : 8, `rgba(255,60,40,${e.armed ? 0.8 * (Math.floor(sc.t * 12) % 2) : 0.3})`); drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g); hud(sc, g, sc.foes.some(e => e.armed) ? 'TOO LATE: THEY ARM THEMSELVES' : 'POP ONE EARLY, CHAIN THE REST'); },
});

const E6 = Object.assign(arena(3606, 0), { // Clockwork carrier
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.c = null; },
  step(sc, dt) {
    const p = sc.p;
    if (!sc.c) { sc.c = { y: -60, hp: 34, open: 0, lt: 2, t: 0 }; }
    const c = sc.c; c.t += dt; c.y += (70 - c.y) * dt * 0.8;
    c.lt -= dt; if (c.lt <= 0) { c.lt = 3; c.open = 1.5; }
    if (c.open > 0) { c.open -= dt; if (Math.abs(c.open - 0.6) < dt) for (let i = -1; i <= 1; i++) foe(sc, 'gyro', W / 2, c.y + 10, { move: (e, dt) => { e.x += i * 50 * dt; e.y += 60 * dt; } }); }
    movePilot(sc, p, c.open > 0 || c.lt < 0.5 ? W / 2 : W / 2 + Math.sin(sc.t * 1.6) * 70, sc.H - 60, dt); fireSlugs(sc, p, dt, 0.08);
    for (const b of sc.shots) if (!b.dead && Math.abs(b.x - W / 2) < 10 && b.y < c.y + 22 && b.y > c.y - 10) { b.dead = 1; if (c.open > 0) { c.hp -= 1; sparks(sc, b.x, b.y, 2, '#ffd070', 80, 1); if (c.hp <= 0) { for (let i = 0; i < 6; i++) later(sc, i * 0.12, () => boomNew(sc, W / 2 + rnd(-20, 20), c.y + rnd(-40, 40), 1.6)); sc.kills = (sc.kills || 0) + 1; sc.c = null; break; } } else sparks(sc, b.x, b.y, 1, '#c8ccd8', 60); }
    stepShots(sc, dt, boomNew); stepFoes(sc, dt);
  },
  draw(sc, g) {
    const c = sc.c; if (c) { shadow(g, NS.carrier, W / 2, c.y, 24); ds(g, NS.carrier, W / 2, c.y); const f = c.open > 0 ? (c.open > 0.9 || c.open < 0.3 ? 1 : 2) : 0; ds(g, NS.bay[f], W / 2, c.y + 14); if (c.open > 0) glowAt(g, W / 2, c.y + 14, 16, 'rgba(255,190,80,0.7)'); g.fillStyle = '#140c0a'; g.fillRect(W / 2 - 25, c.y - 52, 50, 4); g.fillStyle = '#e88a2a'; g.fillRect(W / 2 - 24, c.y - 51, Math.round(48 * c.hp / 34), 2); }
    drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    hud(sc, g, 'HIT THE BAY WHILE IT LAUNCHES');
  },
});

const E7 = Object.assign(arena(3707, 3), { // Aether leech
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.L = []; sc.k = 0; sc.flags = {}; },
  step(sc, dt) {
    const p = sc.p; sc.k += dt; if (sc.k > 7) sc.k = 0;
    if (sc.k < dt * 1.5 && !sc.L.length) for (let i = 0; i < 3; i++) sc.L.push({ x: rnd(30, W - 30), y: -10 - i * 20, on: null, t: 0 });
    const latched = sc.L.filter(l => l.on).length, shake = sc.ctl ? Math.abs(p.vx) > 130 : latched >= 1 && sc.k > 3.8;
    movePilot(sc, p, shake ? W / 2 + Math.sin(sc.t * 7) * 90 : W / 2 + Math.sin(sc.t * 0.8) * (latched ? 15 : 60), sc.H - 70, latched ? dt * (shake ? 2 : 0.4) : dt);
    for (const l of sc.L) {
      l.t += dt;
      if (!l.on) { const dx = p.x - l.x, dy = p.y - l.y, d = Math.hypot(dx, dy); l.x += dx / d * 110 * dt; l.y += dy / d * 110 * dt; if (d < 12) { l.on = { ox: rnd(-10, 10), oy: rnd(-6, 8) }; sparks(sc, l.x, l.y, 4, '#c07aff'); } }
      else { l.x = p.x + l.on.ox; l.y = p.y + l.on.oy; if (Math.random() < dt * 6) P_(sc, { k: 'sp', x: l.x, y: l.y, vx: rnd(-20, 20), vy: rnd(-40, -10), life: 0.4, col: '#ff7ad0' }); if (shake && Math.random() < dt * 3) { l.dead = 1; boomNew(sc, l.x, l.y, 0.6, false); } }
    }
    sc.L = sc.L.filter(l => !l.dead);
  },
  draw(sc, g) {
    const p = sc.p, lt = sc.L.filter(l => l.on).length;
    drawPilot(sc, g, p, true, false);
    if (lt) { glowAt(g, p.x, p.y, 26, 'rgba(190,100,255,0.45)'); }
    for (const l of sc.L) ds(g, NS.leech[Math.floor(sc.t * 6) % 2], l.x, l.y);
    drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    if (lt >= 2) txt(g, sc.k > 3.8 ? 'SHAKE IT OFF!' : 'DRAINED + SLOWED', W / 2, sc.H * 0.45, sc.k > 3.8 ? '#ffe870' : '#ff7ad0');
    hud(sc, g, 'FLY FAST TO THROW THEM OFF');
  },
});

const E8 = Object.assign(arena(3808, 0), { // Armoured train: races beside you, peel it from the back
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.tr = null; sc.loot = []; sc.wrk = []; },
  step(sc, dt) {
    const p = sc.p, X = W / 2;
    if (!sc.tr) sc.tr = { y: -190, t: 0, ft: 1, cars: [{ s: NS.loco, hp: 26, h: 44 }, { s: NS.car, hp: 14, h: 36, crate: 1 }, { s: NS.car, hp: 16, h: 36, tur: 1 }, { s: NS.car, hp: 16, h: 36, tur: 1 }] };
    const tr = sc.tr; tr.t += dt; tr.ft -= dt; tr.y += tr.t > 15 ? -90 * dt : (24 - tr.y) * dt * 1.4;
    let y = tr.y; for (const c of tr.cars) { c.y = y + c.h / 2; y += c.h + 2; }
    let dodge = 0; for (const b of sc.eshots) if (b.y < p.y && p.y - b.y < 60 && Math.abs(b.x - p.x) < 16) dodge = b.x > p.x ? -34 : 34;
    movePilot(sc, p, X + dodge, sc.H - 46, dt * 1.4); fireSlugs(sc, p, dt, 0.1);
    if (tr.ft <= 0) { tr.ft = 1.1; for (const c of tr.cars) if (c.tur && c.y > 0) { const a = Math.atan2(p.y - c.y, p.x - X); eshot(sc, X, c.y, Math.cos(a) * 95, Math.sin(a) * 95, 'rivet'); } }
    for (const b of sc.shots) {
      b.y += b.vy * dt; if (b.y < -10) b.dead = 1; if (b.dead || Math.abs(b.x - X) > 11) continue;
      for (let i = tr.cars.length - 1; i >= 0; i--) { const c = tr.cars[i]; if (Math.abs(b.y - c.y) > c.h / 2) continue; b.dead = 1; c.hp--; c.fl = 0.05; sparks(sc, b.x, b.y, 2, '#ffe8a0', 80);
        if (c.hp <= 0) { boomNew(sc, X, c.y, 1.6); sc.kills = (sc.kills || 0) + 1; sc.wrk.push({ y: c.y, h: c.h }); if (c.crate) for (let k = 0; k < 14; k++) sc.loot.push({ x: X, y: c.y, vx: rnd(-90, 90), vy: rnd(-90, 10), t: 0 }); tr.cars.splice(i, 1); } break; }
    }
    sc.shots = sc.shots.filter(b => !b.dead);
    if (!tr.cars.length || tr.y < -260) { tr.end = (tr.end || 0) + dt; if (tr.end > 1.5) sc.tr = null; }
    for (const c of tr.cars) c.fl = (c.fl || 0) - dt;
    for (const w of sc.wrk) { w.y += 55 * dt; if (Math.random() < dt * 12) puff(sc, X + rnd(-6, 6), w.y, 2, '#3a3436', 10, 0.8); } sc.wrk = sc.wrk.filter(w => w.y < sc.H + 30);
    if (tr.cars[0]?.s === NS.loco && Math.random() < dt * 14) puff(sc, X, tr.cars[0].y - 14, 2, '#c8c4c0', 60, 0.9);
    for (const l of sc.loot) { l.t += dt; if (l.t > 0.7) { const d = Math.hypot(p.x - l.x, p.y - l.y) || 1; l.vx = (p.x - l.x) / d * 240; l.vy = (p.y - l.y) / d * 240; if (d < 12) { l.dead = 1; sparks(sc, l.x, l.y, 2, '#ffe870'); } } else l.vx *= Math.pow(0.2, dt); l.x += l.vx * dt; l.y += l.vy * dt; }
    sc.loot = sc.loot.filter(l => !l.dead); for (const b of sc.eshots) if (!sc.ctl && Math.hypot(b.x - p.x, b.y - p.y) < 8) { b.dead = 1; sc.hits = (sc.hits || 0) + 1; sparks(sc, p.x, p.y, 4, '#ff8040'); }
    stepE(sc, dt);
  },
  draw(sc, g) {
    const X = W / 2; g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(X - 8, 0, 34, sc.H); g.fillStyle = '#4a3424'; g.fillRect(X - 15, 0, 30, sc.H);
    for (let y = sc.scroll * 2 % 8 - 8; y < sc.H; y += 8) { g.fillStyle = '#7a5a40'; g.fillRect(X - 17, Math.round(y), 34, 3); }
    g.fillStyle = '#9aa0ac'; g.fillRect(X - 9, 0, 2, sc.H); g.fillRect(X + 7, 0, 2, sc.H);
    for (const w of sc.wrk) { g.fillStyle = '#1a1210'; g.fillRect(X - 9, w.y - w.h / 2, 18, w.h); g.fillStyle = Math.floor(sc.t * 12) % 2 ? '#ff9a20' : '#ffe870'; g.fillRect(X - 3, w.y - 3, 5, 6); }
    for (const c of sc.tr ? sc.tr.cars : []) { shadow(g, c.s, X, c.y, 5); ds(g, c.s, X, c.y, c.fl > 0); if (c.tur) { ds(g, NS.turret, X, c.y); g.strokeStyle = PAL.irH; g.lineWidth = 2; const a = Math.atan2(sc.p.y - c.y, sc.p.x - X); g.beginPath(); g.moveTo(X, c.y); g.lineTo(X + Math.cos(a) * 9, c.y + Math.sin(a) * 9); g.stroke(); } if (c.crate) { ds(g, NS.crate, X, c.y - 8); ds(g, NS.crate, X, c.y + 7); glowAt(g, X, c.y, 18, 'rgba(255,210,90,0.45)'); } }
    drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); for (const l of sc.loot) ds(g, SP.gear[Math.floor(l.t * 10) % 3], l.x, l.y);
    drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawE(sc, g);
    hud(sc, g, 'PEEL THE REAR CARS TO REACH LOOT');
  },
});

const E9 = Object.assign(arena(3909, 1), { // Elite modifiers
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.coins = []; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 0.6) * 60, sc.H - 60, dt);
    const types = ['armored', 'gilded', 'volatile'];
    for (let i = 0; i < 3; i++) if (!sc.foes.some(e => e.mod === types[i])) {
      const x = 50 + i * 85, m = types[i];
      const e = foe(sc, m === 'gilded' ? 'gyro' : 'gunship', x, -20, { mod: m, hp: m === 'armored' ? 30 : m === 'gilded' ? 8 : 16, sprs: m === 'gilded' ? NS.gold : null, move: (e, dt) => { if (m === 'gilded') { e.y += (e.t > 3 ? -90 : 30) * dt; e.x = e.x0 + Math.sin(e.t * 4) * 30; if (Math.random() < dt * 10) sc.coins.push({ x: e.x, y: e.y, t: 0 }); } else { e.y += (80 - e.y) * dt; } } });
      e.max = e.hp; if (m === 'armored') e.block = b => { if (e.hp > 15) sparks(sc, b.x, b.y, 2, '#c8ccd8', 90); if (e.hp > 15 && e.hp <= 16) { sc.shake = 4; for (let i = 0; i < 8; i++) P_(sc, { k: 'db', x: e.x, y: e.y, vx: rnd(-110, 110), vy: rnd(-90, 40), life: 0.8, col: PAL.irL, z: 3, drag: 1 }); } return false; };
    }
    sc.onKill = e => { if (e.mod === 'volatile') for (let i = 0; i < 12; i++) eshot(sc, e.x, e.y, Math.cos(i * TAU / 12) * 90, Math.sin(i * TAU / 12) * 90, 'fire'); if (e.mod === 'gilded') for (let i = 0; i < 10; i++) sc.coins.push({ x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), t: 0, big: 1 }); if (e.mod === 'armored') for (let i = 0; i < 4; i++) P_(sc, { k: 'db', x: e.x, y: e.y, vx: rnd(-90, 90), vy: rnd(-90, 30), life: 1, col: PAL.irL, z: 3, drag: 1 }); };
    fireSlugs(sc, p, dt, 0.08);
    let tg = sc.foes.filter(e => e.hp > 0 && e.y > 0).sort((a, b) => (a.mod === 'gilded' ? -1 : 0) - (b.mod === 'gilded' ? -1 : 0))[0];
    for (const b of sc.shots) if (tg && b.t == null && !sc.ctl) { b.t = 1; const a = Math.atan2(tg.y - b.y, tg.x - b.x); b.vx = Math.cos(a) * 400; b.vy = Math.sin(a) * 400; }
    for (const c of sc.coins) { c.t += dt; c.y += 40 * dt; } sc.coins = sc.coins.filter(c => c.t < 2);
    stepShots(sc, dt, boomNew); stepFoes(sc, dt); stepE(sc, dt); for (const b of sc.eshots) if (b.t > 1.4) b.dead = 1;
  },
  draw(sc, g) {
    for (const e of sc.foes) if (e.mod === 'volatile') glowAt(g, e.x, e.y, 22, `rgba(255,60,30,${0.35 + 0.25 * Math.sin(sc.t * 9)})`);
    for (const c of sc.coins) ds(g, SP.gear[Math.floor(c.t * 10) % 3], c.x, c.y);
    drawFoes(sc, g);
    for (const e of sc.foes) { if (e.mod === 'armored' && e.hp > 15) ds(g, NS.plate, e.x, e.y); txt(g, e.mod.toUpperCase(), e.x, e.y - 24, e.mod === 'gilded' ? '#ffe870' : e.mod === 'volatile' ? '#ff6a4a' : '#c8ccd8'); }
    for (const e of sc.foes) if (e.mod === 'gilded') glowAt(g, e.x, e.y, 14, 'rgba(255,220,90,0.6)');
    drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g);
    hud(sc, g, 'ELITES: ONE TWIST EACH');
  },
});

const B1 = Object.assign(arena(4010, 2, 340), { // Iron Leviathan, a boss with breakable parts
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, tier: 4, wing: 'rockets' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; this.reset(sc); },
  reset(sc) { sc.B = { y: -60, t: 0, parts: [{ k: 'tur', ox: -36, oy: -4, hp: 24 }, { k: 'tur', ox: 36, oy: -4, hp: 24 }, { k: 'tur', ox: -22, oy: 24, hp: 24 }, { k: 'tur', ox: 22, oy: 24, hp: 24 }, { k: 'eng', ox: -52, oy: 22, hp: 26 }, { k: 'eng', ox: 52, oy: 22, hp: 26 }, { k: 'core', ox: 0, oy: 0, hp: 60 }] }; },
  step(sc, dt) {
    const p = sc.p, B = sc.B; B.t += dt; B.y += (90 - B.y) * dt * 0.8; const ne = B.parts.filter(q => q.k === 'eng' && q.hp > 0).length; B.amp = (B.amp ?? 40) + (ne * 20 - (B.amp ?? 40)) * dt; B.x = W / 2 + Math.sin(B.t * 0.8) * B.amp;
    const live = B.parts.filter(q => q.hp > 0), tur = live.filter(q => q.k === 'tur'), eng = live.filter(q => q.k === 'eng');
    const tgt = eng[0] || tur[0] || live.find(q => q.k === 'core');
    movePilot(sc, p, tgt ? clamp(B.x + tgt.ox, 30, W - 30) + Math.sin(sc.t * 2) * 16 : W / 2, sc.H - 60, dt);
    for (const q of tur) { q.ft = (q.ft ?? rnd(0, 1)) - dt; if (q.ft <= 0) { q.ft = 1.1; const x = B.x + q.ox, y = B.y + q.oy, a = Math.atan2(p.y - y, p.x - x); for (let k = -1; k <= 1; k++) eshot(sc, x, y, Math.cos(a + k * 0.2) * 95, Math.sin(a + k * 0.2) * 95, 'orb'); } }
    if (!tur.length && live.length) { B.sp = (B.sp || 0) + dt; if (B.sp > 0.22) { B.sp = 0; for (let k = 0; k < 3; k++) { const a = B.t * 2.2 + k * TAU / 3; eshot(sc, B.x, B.y, Math.cos(a) * 80, Math.sin(a) * 80, 'bolt'); } } }
    fireSlugs(sc, p, dt, 0.08);
    for (const b of sc.shots) { if (b.aim == null && tgt && !sc.ctl) { b.aim = 1; const a = Math.atan2(B.y + tgt.oy - b.y, B.x + tgt.ox - b.x); b.vx = Math.cos(a) * 420; b.vy = Math.sin(a) * 420; } b.x += b.vx * dt; b.y += b.vy * dt; for (const q of live) if (Math.hypot(b.x - (B.x + q.ox), b.y - (B.y + q.oy)) < (q.k === 'core' ? 10 : 8) && (q.k !== 'core' || !tur.length)) { b.dead = 1; q.hp--; q.fl = 0.05; sparks(sc, b.x, b.y, 2, '#ffe8a0', 80); if (q.hp <= 0) { boomNew(sc, B.x + q.ox, B.y + q.oy, q.k === 'core' ? 2.5 : 1.3); if (q.k === 'core') { for (let i = 0; i < 8; i++) P_(sc, { k: 'ex', x: B.x + rnd(-50, 50), y: B.y + rnd(-30, 30), f: -i * 2, s: 1.6, life: 9 }); sc.eshots = []; later(sc, 2.2, () => this.reset(sc)); } } break; } }
    sc.shots = sc.shots.filter(b => !b.dead && b.y > -10);
    for (const q of B.parts) q.fl = (q.fl || 0) - dt;
    for (const q of B.parts) if (q.hp <= 0 && Math.random() < dt * 10) puff(sc, B.x + q.ox + rnd(-3, 3), B.y + q.oy, 2, pick(['#3a3436', '#4a4044']), 50, 0.9);
    for (const b of sc.eshots) if (Math.hypot(b.x - p.x, b.y - p.y) < 9) { b.dead = 1; sc.hits = (sc.hits || 0) + 1; sparks(sc, p.x, p.y, 4, '#ff8040'); }
    stepE(sc, dt);
  },
  draw(sc, g) {
    const B = sc.B, core = B.parts.find(q => q.k === 'core');
    if (core.hp > 0) {
      shadow(g, LEV.hull, B.x, B.y, 30); ds(g, LEV.hull, B.x, B.y);
      for (const q of B.parts) { const x = B.x + q.ox, y = B.y + q.oy; if (q.hp > 0) { if (q.k === 'tur') { dsr(g, NS.turret, x, y, 0); ds(g, NS.turret, x, y, q.fl > 0); } if (q.k === 'eng') ds(g, LEV.eng[Math.floor(sc.t * 20) % 2], x, y, q.fl > 0); if (q.k === 'core') { ds(g, LEV.core[Math.floor(sc.t * 4) % 2], x, y, q.fl > 0); if (B.parts.some(o => o.k === 'tur' && o.hp > 0)) { g.strokeStyle = 'rgba(110,215,255,0.7)'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.stroke(); } } } else { g.fillStyle = '#1a1210'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = Math.floor(sc.t * 12) % 2 ? '#ff9a20' : '#ffe870'; g.fillRect(x - 1, y - 1, 2, 2); } }
      const n = B.parts.filter(q => q.hp > 0).length; txt(g, 'IRON LEVIATHAN', W / 2, 8, '#ff6a4a'); g.fillStyle = '#140c0a'; g.fillRect(W / 2 - 61, 20, 122, 5); g.fillStyle = '#e88a2a'; g.fillRect(W / 2 - 60, 21, Math.round(120 * n / B.parts.length), 3);
    }
    drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); drawE(sc, g);
    hud(sc, g, 'BREAK TURRETS, THEN THE CORE');
  },
});

// ---------- gameplay systems ----------
const G1 = { h: 300, theme: 0, seed: 5101, speed: 0, // route map between stages
  init(sc) { sc.sel = 0; sc.k = 0; },
  step(sc, dt) { sc.k += dt; if (sc.k > 2.6) { sc.k = 0; sc.sel = (sc.sel + 1) % 3; } },
  draw(sc, g) {
    g.fillStyle = 'rgba(30,18,12,0.55)'; g.fillRect(0, 0, W, sc.H);
    g.fillStyle = '#e8d4a8'; g.fillRect(14, 14, W - 28, sc.H - 28); g.fillStyle = '#d4bc88'; for (let i = 0; i < 40; i++) g.fillRect(14 + ((i * 53) % (W - 30)), 14 + ((i * 97) % (sc.H - 30)), 3, 1);
    g.strokeStyle = '#6a4416'; g.lineWidth = 2; g.strokeRect(18, 18, W - 36, sc.H - 36);
    const N = [{ x: W / 2, y: 214, n: 'STAGE 4', c: '#6a4416' }, { x: 62, y: 142, n: 'EMBER RIDGE', c: '#b02020', d: ['HARDER BIOME', 'MORE SCRAP'] }, { x: W / 2, y: 104, n: 'CONVOY RAID', c: '#a8762a', d: ['FEWER FIGHTERS', 'CATCH THE CARGO'] }, { x: W - 62, y: 142, n: 'FROST PASS', c: '#3a7ab8', d: ['ELITE HUNT', 'FREE BOMB REFILL'] }, { x: W / 2, y: 56, n: 'BOSS', c: '#140c0a' }];
    for (let i = 1; i <= 3; i++) for (const [a, b] of [[0, i], [i, 4]]) { const A = N[a], Bn = N[b], on = i - 1 === sc.sel; g.strokeStyle = on ? '#b02020' : '#8a6a40'; g.lineWidth = on ? 2 : 1; g.setLineDash(on ? [] : [3, 3]); g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(Bn.x, Bn.y); g.stroke(); g.setLineDash([]); }
    const lab = (t, x, y, c) => { g.font = '7px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'top'; const w = g.measureText(t).width; g.fillStyle = '#e8d4a8'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, 11); g.fillStyle = c; g.fillText(t, x, y); };
    N.forEach((n, i) => { const on = i - 1 === sc.sel; g.fillStyle = '#140c0a'; g.beginPath(); g.arc(n.x, n.y, on ? 9 : 7, 0, TAU); g.fill(); g.fillStyle = n.c; g.beginPath(); g.arc(n.x, n.y, on ? 7 : 5, 0, TAU); g.fill(); lab(n.n, n.x, n.y + (i === 4 ? 12 : i === 0 ? 16 : 13), on ? '#b02020' : '#2a1a10'); });
    const s = ship(BASECFG)[0], A = N[0], Bn = N[sc.sel + 1], k = Math.min(1, sc.k / 1.6) * 0.72; ds(g, s, A.x + (Bn.x - A.x) * k, A.y + (Bn.y - A.y) * k);
    lab('CHOOSE YOUR ROUTE', W / 2, 26, '#6a4416');
    g.fillStyle = '#2a1a10'; g.fillRect(24, sc.H - 56, W - 48, 32); txt(g, Bn.d[0], W / 2, sc.H - 51, '#ffe8b0'); txt(g, Bn.d[1], W / 2, sc.H - 38, '#ffb040');
  },
};

const G2 = Object.assign(arena(5202, 0), { // wave events
  init(sc) { sc.p = newPilot(sc); sc.foes = []; sc.shots = []; sc.eshots = []; sc.flags = { damage: 1 }; sc.ev = 0; sc.k = 0; sc.bolts = []; },
  step(sc, dt) {
    const p = sc.p; sc.k += dt; if (sc.k > 8) { sc.k = 0; sc.ev = (sc.ev + 1) % 3; sc.foes = []; sc.bolts = []; }
    const mk = sc.ev === 0 && sc.foes.filter(e => e.x > -10).sort((a, b) => b.x - a.x)[0], bo = sc.ev === 2 && sc.bolts.find(b => b.t < 1 && Math.abs(b.x - p.x) < 34);
    if (bo) sc.sx = bo.x > W / 2 ? bo.x - 50 : bo.x + 50; else if (sc.ev !== 2) sc.sx = null;
    movePilot(sc, p, mk ? clamp(mk.x + 16, 20, W - 20) : sc.sx ?? W / 2 + Math.sin(sc.t * 0.9) * 70, sc.H - 60, dt); fireSlugs(sc, p, dt, 0.1);
    if (sc.ev === 0 && sc.k > 0.5 && sc.k < 0.6 && !sc.foes.length) for (let i = 0; i < 3; i++) foe(sc, 'gunship', -20 - i * 52, 70 + i * 24, { sprs: SP.zeppelin, hp: 16, max: 16, rx: 15, ry: 28, move: (e, dt) => { e.x += 46 * dt; }, cargo: 1 });
    if (sc.ev === 1 && sc.k > 1.2 && sc.k < 1.3 && !sc.foes.length) for (let i = 0; i < 5; i++) foe(sc, 'gyro', 40 + i * 47, sc.H + 10 + (i % 2) * 14, { move: (e, dt) => { e.y -= 70 * dt; e.x += Math.sin(e.t * 3) * 20 * dt; } });
    if (sc.ev === 2) { sc.bt = (sc.bt || 0) - dt; if (sc.bt <= 0) { sc.bt = 0.9; sc.bolts.push({ x: rnd(30, W - 30), t: 0 }); } for (const b of sc.bolts) { b.t += dt; if (b.t > 1 && !b.hit) { b.hit = 1; sc.shake = 5; boomNew(sc, b.x, sc.H - 60, 0.8, true); } } sc.bolts = sc.bolts.filter(b => b.t < 1.3); }
    for (const b of sc.shots) for (const e of sc.foes) if (e.cargo && inE(e, b.x, b.y)) { b.dead = 1; e.hp--; e.flash = 0.06; if (e.hp <= 0) { boomNew(sc, e.x, e.y, 1.6); for (let i = 0; i < 4; i++) P_(sc, { k: 'txt', s: '+25', x: e.x + rnd(-10, 10), y: e.y, vy: -30, life: 1, col: '#ffe870' }); } }
    stepShots(sc, dt, boomNew); stepFoes(sc, dt);
  },
  draw(sc, g) {
    if (sc.ev === 2) { g.fillStyle = 'rgba(20,20,40,0.35)'; g.fillRect(0, 0, W, sc.H); for (const b of sc.bolts) { if (b.t < 1) { g.fillStyle = `rgba(255,80,60,${0.15 + 0.2 * (Math.floor(b.t * 10) % 2)})`; g.fillRect(b.x - 10, 0, 20, sc.H); } else { g.fillStyle = '#ffffff'; let x = b.x; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < sc.H - 60; y += 18) { x += rnd(-8, 8); g.lineTo(x, y); } g.lineTo(b.x, sc.H - 60); g.lineWidth = 3; g.strokeStyle = '#e8f0ff'; g.stroke(); glowAt(g, b.x, sc.H - 60, 50, 'rgba(180,200,255,0.8)'); } } }
    drawFoes(sc, g); drawShots(sc, g); drawPilot(sc, g, sc.p, true, false); drawParts(sc, g, 'norm'); drawParts(sc, g, 'add');
    if (sc.ev === 1 && sc.k < 1.4 && Math.floor(sc.k * 6) % 2) for (let i = 0; i < 5; i++) { const x = 40 + i * 47; g.fillStyle = '#ff4a3a'; g.beginPath(); g.moveTo(x, sc.H - 30); g.lineTo(x - 6, sc.H - 22); g.lineTo(x + 6, sc.H - 22); g.fill(); }
    const name = ['CONVOY: STOP THE CARGO SHIPS', 'AMBUSH FROM BELOW', 'STORM FRONT: LIGHTNING'][sc.ev];
    if (sc.k < 2) txt(g, ['CONVOY', 'AMBUSH', 'STORM'][sc.ev], W / 2, sc.H * 0.35, '#ffe8b0', 'center', 16);
    hud(sc, g, name);
  },
});

const G3 = Object.assign(arena(5303, 0), { // pairings: one main + one wing react to each other
  init(sc) { sc.p = newPilot(sc, { ...BASECFG, main: 'scatter', wing: 'flak' }); sc.foes = []; sc.shots = []; sc.eshots = []; sc.fl = []; sc.mines = []; sc.mt = 0; sc.flags = { damage: 1 }; },
  step(sc, dt) {
    const p = sc.p; movePilot(sc, p, W / 2 + Math.sin(sc.t * 1.5) * 95, sc.H - 62, dt); gyroStream(sc, dt, 0.22, { vy: 36 });
    sc.mt -= dt; if (sc.mt <= 0 && Math.abs(p.vx) > 40) { sc.mt = 0.3; sc.mines.push({ x: p.x, y: p.y - 20, t: 0 }); }
    for (let i = 0; i < 3; i++) sc.fl.push({ x: p.x + rnd(-2, 2), y: p.y - 18, vx: -p.vx * 0.55 + rnd(-18, 18), vy: rnd(-230, -190), t: 0, life: rnd(0.45, 0.6) });
    for (const m of sc.mines) { m.t += dt; m.y -= 34 * dt;
      if (m.t > 0.9 && sc.fl.some(f => Math.hypot(f.x - m.x, f.y - m.y) < 9)) { m.dead = 1; boomNew(sc, m.x, m.y, 1.2, false); P_(sc, { k: 'ring', x: m.x, y: m.y, R: 48, col: '#ffb040', life: 0.35 }); for (const e of sc.foes) if (Math.hypot(e.x - m.x, e.y - m.y) < 42) hitFoe(sc, e, 20, boomNew); for (const o of sc.mines) if (o !== m && Math.hypot(o.x - m.x, o.y - m.y) < 40) o.lit = 0.1; }
      if (m.lit != null && (m.lit -= dt) <= 0 && !m.dead) { m.dead = 1; boomNew(sc, m.x, m.y, 1, false); for (const e of sc.foes) if (Math.hypot(e.x - m.x, e.y - m.y) < 36) hitFoe(sc, e, 20, boomNew); } }
    sc.mines = sc.mines.filter(m => !m.dead && m.y > -10);
    for (const f of sc.fl) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; } sc.fl = sc.fl.filter(f => f.t < f.life); stepFoes(sc, dt);
  },
  draw(sc, g) {
    for (const m of sc.mines) { ds(g, NS.pmine[Math.floor(m.t * 4) % 2], m.x, m.y); glowAt(g, m.x, m.y, 8, 'rgba(255,170,60,0.6)'); }
    drawFoes(sc, g); drawPilot(sc, g, sc.p, true, false); g.globalCompositeOperation = 'lighter';
    for (const f of sc.fl) { const k = f.t / f.life; g.globalAlpha = 0.5 * (1 - k); g.fillStyle = k < 0.2 ? '#fff6c0' : k < 0.45 ? '#ffc040' : '#ff6a18'; g.beginPath(); g.arc(f.x, f.y, 2 + f.t * 14, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; drawParts(sc, g, 'norm'); drawParts(sc, g, 'add'); hud(sc, g, 'BELLOWS + MINES: FIRESTORM');
  },
});

// ---------- registry & mounting ----------
const DEMOS = {
  hero: battle({ h: 440, theme: 0, seed: 1777, flags: on => ALL(on), startOn: true }),
  V1: battle({ theme: 0, seed: 1201, flags: on => ({ depth: on }) }),
  V2: battle({ theme: 0, seed: 1202, flags: on => ({ water: on }) }),
  V2b: battle({ theme: 1, seed: 1203, flags: on => ({ water: on }) }),
  V3: battle({ theme: 0, seed: 1204, flags: on => ({ light: on }) }),
  V4: battle({ theme: 0, seed: 1205, flags: on => ({ boom: on }) }),
  V5: battle({ theme: 3, seed: 1206, flags: on => ({ damage: on, boom: on }) }),
  V6: battle({ theme: 0, seed: 1207, cycle: true, flags: on => ({ weather: on }) }),
  V7: battle({ theme: 2, seed: 1208, flags: on => ({ bank: on }) }),
  V8: bossIntro,
  V9: battle({ theme: 0, seed: 1209, flags: on => ({ hud: on, boom: on }) }),
  W1, W2, W3, W4, W5, W6, W7, E1, E2, E3, E4, E5, E6, E7, E8, E9, B1, G1, G2, G3,
};
const scenes = [];
for (const cv of document.querySelectorAll('canvas[data-demo]')) {
  const d = DEMOS[cv.dataset.demo]; if (!d) continue;
  cv.width = W; cv.height = d.h || 300;
  const sc = makeScene(cv, d); scenes.push(sc);
  const btn = document.querySelector(`button[data-for="${cv.dataset.demo}"]`);
  if (btn) {
    const sync = () => { btn.setAttribute('aria-pressed', sc.on ? 'true' : 'false'); btn.textContent = sc.on ? 'Proposed (tap for current)' : 'Current (tap for proposed)'; };
    btn.addEventListener('click', () => { sc.on = !sc.on; sc.clouds && (sc.clouds = []); sc.weather && (sc.weather = []); sync(); }); sync();
  }
}
let active = null;
function release() { if (!active) return; const { sc, b } = active; sc.ctl = null; sc.cv.style.touchAction = ''; sc.cv.classList.remove('live'); b.textContent = 'Fly it yourself'; b.setAttribute('aria-pressed', 'false'); active = null; }
for (const sc of scenes) {
  const id = sc.cv.dataset.demo; if (!sc.p || id === 'V8') continue;
  const b = document.createElement('button'), cv = sc.cv; b.type = 'button'; b.className = 'fly'; b.textContent = 'Fly it yourself'; b.setAttribute('aria-pressed', 'false'); cv.after(b);
  b.addEventListener('click', () => { const was = active && active.sc === sc; release(); if (was) return; sc.ctl = { x: sc.p.x, y: sc.p.y }; sc.kills = 0; sc.hits = 0; cv.style.touchAction = 'none'; cv.classList.add('live'); cv.tabIndex = 0; b.textContent = 'Back to autopilot'; b.setAttribute('aria-pressed', 'true'); active = { sc, b }; cv.focus({ preventScroll: true }); });
  const put = (x, y) => { sc.ctl.x = clamp(x, 18, W - 18); sc.ctl.y = clamp(y, 40, sc.H - 44); };
  let last = null; const k = () => W / cv.clientWidth;
  cv.addEventListener('pointerdown', e => { if (sc.ctl) { last = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
  cv.addEventListener('pointermove', e => { if (!sc.ctl) return; if (e.pointerType === 'mouse') put(e.offsetX * k(), e.offsetY * k()); else if (last) { put(sc.ctl.x + (e.clientX - last.x) * k() * 1.25, sc.ctl.y + (e.clientY - last.y) * k() * 1.25); last = { x: e.clientX, y: e.clientY }; } });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { last = null; });
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Escape') release(); if (d && sc.ctl) { put(sc.ctl.x + d[0] * 14, sc.ctl.y + d[1] * 14); e.preventDefault(); } });
}
const io = new IntersectionObserver(es => { for (const e of es) { const sc = scenes.find(s => s.cv === e.target); if (sc) { sc.vis = e.isIntersecting; if (!sc.vis && active && active.sc === sc) release(); } } }, { rootMargin: '120px' });
for (const sc of scenes) io.observe(sc.cv);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  for (const sc of scenes) if (sc.vis || !sc.drawn) { try { frameScene(sc, reduce && !sc.ctl ? 0 : dt); } catch (e) { console.error(sc.cv.dataset.demo, e); } sc.drawn = 1; }
  requestAnimationFrame(loop);
}
requestAnimationFrame(t => { last = t; loop(t); });
window.__lab = { scenes, frameScene };
}
