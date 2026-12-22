'use strict';
// ---- Core game: state, loop, player, enemies, waves, bosses, rendering, HUD ----

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = 270; let H = 480;
const FONT = '8px "Press Start 2P", monospace';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = a => a[(Math.random() * a.length) | 0];

let SP; // sprite bank
const SKEY = 'crimsonShroud.save.v1'; // declared before loadSave() runs
let save = loadSave();
let state = 'title';
let terrain, scroll = 0, scrollSpd = 26, time = 0;
let player = null, pShip = null, pst = null, sortie = null;
let beams = [], bullets = [], ebullets = [], enemies = [], pickups = [], fx = [], texts = [], clouds = [], arcs = [];
let decals = [], shake = 0, flash = 0, banner = null, hitStop = 0, stopCd = 0;
const keys = {};

// ---------- save ----------
function defSave() {
  return { v: 2, scrap: 0, stage: 1, best: 1, hull: 1, bombs: 1, sfx: true, music: true, diff: 'normal', reinf: 0,
    own: { repeater: 1, none: 1, canvas: 1, coal: 1 }, lv: { repeater: 1 },
    load: { main: 'repeater', wing: 'none', armor: 'canvas', engine: 'coal' } };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY));
    if (s && (s.v === 1 || s.v === 2)) {
      // v1 saves had XP levels; the hull they had earned becomes a hull they own
      if (s.v === 1) { const l = s.level || 1; s.hull = l >= 12 ? 4 : l >= 7 ? 3 : l >= 3 ? 2 : 1; delete s.level; delete s.xp; s.v = 2; }
      const d = defSave(); return Object.assign(d, s, { own: Object.assign(d.own, s.own), lv: Object.assign(d.lv, s.lv), load: Object.assign(d.load, s.load) });
    }
  } catch (e) { }
  return defSave();
}
function writeSave() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { } }

// ---------- derived stats ----------
function shipCfg(over = {}) {
  const tier = over.tier || save.hull, L = Object.assign({}, save.load, over);
  return { tier, main: L.main, wing: tier >= 2 ? L.wing : 'none', armor: L.armor, engine: L.engine, mainLv: save.lv[L.main] || 1 };
}
function stats(over = {}) {
  const L = Object.assign({}, save.load, over), a = ARMORS[L.armor], e = ENGINES[L.engine], tier = over.tier || save.hull;
  return { maxHp: Math.round(BASE_HP + HULLS[tier - 1].hp + a.hp + (save.reinf || 0) * 10), dr: a.dr, spd: 150 * a.spd * e.spd, regen: e.regen, tier, hb: HITBOX[tier - 1] };
}
const SAW_EST = { boss: 2.2, swarm: 4 }, DYN_EST = { boss: 2, swarm: 4 };
// returns { boss, swarm }: rough single-target DPS vs a boss, and effective DPS into a crowd
function dpsOf(L) {
  const lm = save.lv[L.main] || 1, M = MAINS[L.main], c = Math.min(5, lm), dm = wDmg(M, lm), rt = wRate(M, lm);
  let b = 0, w = 0;
  // repeater: average of holding a line (x1.77) and weaving (x1), weighted to typical ~70% holding
  if (L.main === 'repeater') { b = w = (c < 3 ? 2 : 3) * dm / rt * (0.7 * 1.77 + 0.3); }
  // blunderbuss: pellets reaching a boss from mid-screen land at ~0.6 damage and about half connect
  if (L.main === 'scatter') { const n = 6 + (c >= 3 ? 2 : 0) + (c >= 5 ? 2 : 0); b = n * dm * 0.6 * 0.5 / rt; w = n * dm * 0.9 * 0.7 / rt; }
  if (L.main === 'cannon') { const T = rt * (c >= 5 ? 0.85 : 1), tr = (2 + c) / 0.22; b = dm / T + tr; w = 2.2 * dm / T + tr; }
  if (L.main === 'tesla') { b = dm / rt; w = 3 * dm / rt; }
  if (L.main === 'saw') { const n = c >= 3 ? 2 : 1; b = n * dm * SAW_EST.boss; w = n * dm * SAW_EST.swarm; }
  const tier = L.tier || save.hull;
  if (tier >= 2 && L.wing && L.wing !== 'none') {
    const lw = save.lv[L.wing] || 1, Wg = WINGS[L.wing], cw = Math.min(5, lw), wd = wDmg(Wg, lw), wr = wRate(Wg, lw);
    if (L.wing === 'gatling') { const g = wd / wr * (cw >= 5 ? 2 : 1); b += g; w += g; }
    if (L.wing === 'rockets') { const g = (cw >= 5 ? 6 : 4) * wd / wr; b += g; w += g * 1.5; }
    if (L.wing === 'flak') { b += b * 2 * wd * 0.7; w += w * 2 * wd * 0.7; }
    if (L.wing === 'dynamo') { b += wd * DYN_EST.boss / wr; w += wd * DYN_EST.swarm / wr; }
    if (L.wing === 'cog') { w += (cw >= 5 ? 3 : cw >= 3 ? 2 : 1) * wd / 0.2 * 0.3; }
  }
  return { boss: b, swarm: w };
}

// ---------- layout ----------
function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  H = Math.round(clamp(W * vh / vw, 400, 600));
  cv.width = W; cv.height = H;
  const sc = Math.min(vw / W, vh / H);
  cv.style.width = Math.floor(W * sc) + 'px'; cv.style.height = Math.floor(H * sc) + 'px';
  if (player) { player.y = clamp(player.y, 24, H - 18); player.ty = clamp(player.ty, 24, H - 18); }
}

// ---------- sortie lifecycle ----------
function newTerrain(stage) { terrain = new Terrain(1000 + stage * 77, THEMES[(stage - 1) % THEMES.length]); scroll = 0; }

function startSortie() {
  const st = save.stage, D = DIFFS[save.diff] || DIFFS.normal;
  newTerrain(st);
  pst = stats();
  pShip = buildShip(shipCfg());
  player = { x: W / 2, y: H - 70, tx: W / 2, ty: H - 70, hp: pst.maxHp, hitT: 0, fm: 0, fw: 0, wa: 0, alive: true, dead: 0, puff: 0,
    press: 0, lx: W / 2, charge: 0, arcG: 0, cogA: 0, cogT: 0, trail: [], bank: 0, dyn: 0, dynS: 0, spd: 0, lx2: W / 2, ly2: H - 70 };
  sortie = { stage: st, wave: 0, phase: 'intro', t: 2.6, waveT: 0, spawnT: 0, kills: 0, scrap: 0, bombs: save.bombs,
    boss: null, diff: 1 + 0.45 * Math.min(st - 1, 9) + 0.25 * Math.max(0, st - 10), bs: Math.min(1.8, 1.1 + 0.08 * (st - 1)) * D.bs,
    dm: (1 + 0.1 * (st - 1)) * D.dmg, fire: D.fire, extra: D.extra, D, graze: 0, od: 0, rageSaid: false, lowWarn: 0, chain: 0, chainT: 0, bestChain: 0, bump: 0, hitV: 0 };
  beams = []; bullets = []; ebullets = []; enemies = []; pickups = []; fx = []; texts = []; arcs = []; decals = []; hitStop = 0; stopCd = 0;
  banner = { big: 'STAGE ' + st, sub: THEMES[(st - 1) % THEMES.length].name.toUpperCase(), life: 2.6 };
  state = 'play';
  AU.startMusic('stage');
}

function endSortie(won) {
  const S = sortie;
  const earned = won ? S.scrap : Math.floor(S.scrap * S.D.salv);
  save.scrap += earned;
  save.bombs = S.bombs;
  if (won) { save.stage++; save.best = Math.max(save.best, save.stage); }
  writeSave();
  state = 'result';
  AU.startMusic('menu');
  UI.showResult({ won, stage: S.stage, kills: S.kills, chain: S.bestChain, scrap: S.scrap, earned, salv: S.D.salv });
}

// ---------- spawning ----------
function spawn(type, x, y, o = {}) {
  const d = ETYPES[type], hp = d.hp * (sortie ? sortie.diff : 1);
  const e = Object.assign({ type, x, y, x0: x, y0: y, t: 0, hp, max: hp, rx: d.rx, ry: d.ry, ground: !!d.ground, boss: !!d.boss,
    flash: 0, fireT: d.fire ? rnd(d.fire * 0.25, d.fire * 0.8) : 99, mv: 'drift', vy: 50, wa: 0, wf: 2, ph: 0, burst: 0, burstT: 0 }, o);
  if (e.ground) e.wy = scroll + (H - y);
  enemies.push(e); return e;
}

function pickPattern() {
  const st = sortie.stage, wv = sortie.wave, late = st > 1;
  const pool = [['vee', 3], ['sweep', 3], ['wyrms', 3]];
  // newcomers share the slots of the foes they stand in for, so the mix changes but the pressure does not
  const gol = sortie.stage >= 3;
  if (late || wv >= 2) pool.push(['ground', 2.2], ['gunships', gol ? 1.1 : 1.8]);
  if (gol) pool.push(['golem', 0.7]);
  if (late || wv >= 3) pool.push(['drake', 1.3]);
  if (late || wv >= 4) pool.push(['zeppelin', 0.8]);
  const lan = sortie.stage >= 3 || (sortie.stage === 2 && wv >= 3); // stage 1 keeps its original cast
  if (late || wv >= 3) pool.push(['hornets', lan ? 1.1 : 1.8]);
  if (lan) pool.push(['lancer', 0.7]);
  let t = 0; for (const p of pool) t += p[1];
  let r = Math.random() * t; for (const p of pool) { r -= p[1]; if (r <= 0) return p[0]; }
  return 'vee';
}

// promote one foe of a fresh formation to an elite
function promote(from) {
  const S = sortie; if (S.stage < 2 || Math.random() > (S.stage === 2 ? 0.12 : 0.17)) return;
  const pool = enemies.slice(from).filter(e => !e.ground && ['gyro', 'wyrm', 'drake', 'gunship'].includes(e.type)); if (!pool.length) return;
  const e = pick(pool), k = e.type === 'gyro' && Math.random() < 0.45 ? 'gilded' : S.stage < 3 || Math.random() < 0.5 ? 'armored' : 'volatile';
  e.mod = k;
  if (k === 'armored') e.plate = e.plateMax = e.max * 0.6;
  if (k === 'gilded') { e.hp = e.max = e.max * 2.2; if (e.mv === 'sweep') { e.mv = 'drift'; e.x0 = e.x = rnd(60, W - 60); e.y = -14; } e.vy = 42; e.wa = 34; e.wf = 3; e.fireT = 99; }
}
function spawnPattern(p) {
  switch (p) {
    case 'golem': { const a = rnd(0.35, 0.65), s = a < 0.5 ? 1 : -1; spawn('golem', W * a, -20, { mv: 'hover', ty: H * rnd(0.28, 0.36), hold: 10, wa: 14, wf: 0.7, exitV: 45, face: Math.PI / 2, stag: 0, stagCd: 0 }); spawn('gunship', W * (0.5 + s * 0.3), -46, { mv: 'hover', ty: 70, hold: 6, wa: 10, wf: 1, exitV: 38 }); break; }
    case 'lancer': { const n = sortie.stage >= 5 ? 2 : 1; for (let i = 0; i < n; i++) { const s = (i ? -1 : 1) * (Math.random() < 0.5 ? 1 : -1); spawn('lancer', s > 0 ? -20 : W + 20, rnd(50, 90), { mv: 'lance', side: s, st: 'in', lt: -i * 0.9, a: Math.PI / 2 }); } break; }
    case 'vee': { const cx = rnd(60, W - 60); for (let i = -2; i <= 2; i++) spawn('gyro', cx + i * 18, -12 - Math.abs(i) * 14, { vy: 55, wa: 8, wf: 2, ph: i }); break; }
    case 'sweep': { const dir = Math.random() < 0.5 ? 1 : -1, y = rnd(30, 80); for (let i = 0; i < 5; i++) spawn('gyro', dir > 0 ? -12 - i * 22 : W + 12 + i * 22, y, { mv: 'sweep', dir }); break; }
    case 'wyrms': { const x = rnd(70, W - 70), n = 3 + (sortie.stage > 2 ? 1 : 0) + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) spawn('wyrm', x, -14 - i * 30, { vy: 48, wa: 45, wf: 2.2, ph: i * 0.7 }); break; }
    case 'hornets': { for (let i = 0; i < 6; i++) spawn('hornet', rnd(20, W - 30), -14 - i * 22, { mv: 'dive' }); break; }
    case 'drake': spawn('drake', rnd(70, W - 70), -24, { mv: 'hover', ty: rnd(70, 110), hold: 9, wa: 70, wf: 0.6, exitV: -45 }); break;
    case 'gunships': { const a = rnd(0.2, 0.35); spawn('gunship', W * a, -18, { mv: 'hover', ty: 90, hold: 6, wa: 10, wf: 1, exitV: 38 }); spawn('gunship', W * (1 - a), -40, { mv: 'hover', ty: 125, hold: 6, wa: 10, wf: 1, exitV: 38 }); break; }
    case 'zeppelin': spawn('zeppelin', rnd(60, W - 70), -34, { vy: 15, wa: 0 }); break;
    case 'ground': {
      let n = 0;
      for (let tries = 0; tries < 30 && n < 3; tries++) {
        const x = rnd(16, W - 26), wy = scroll + H + 14;
        if (terrain.isLand(x, wy) && !enemies.some(e => e.ground && Math.abs(e.x - x) < 24 && Math.abs(e.wy - wy) < 24)) { spawn(Math.random() < 0.55 ? 'strider' : 'bunker', x, -14, { mv: 'ground' }); n++; }
      }
      if (!n) spawnPattern('vee');
      break;
    }
  }
}

function bossType() { return BOSS_ORDER[(sortie.stage - 1) % BOSS_ORDER.length]; }
function spawnBoss() {
  const t = bossType();
  const b = spawn(t, W / 2, -50, { mv: 'boss', ty: t === 'colossus' ? 80 : 90, wait: 1.5, ai: 0, at: null });
  b.hp = b.max = ETYPES[t].hp * (1 + 0.6 * (sortie.stage - 1)) * 1.3;
  if (t === 'leviathan') { b.amp = 62; b.parts = LEV_PARTS.map(p => ({ k: p.k, ox: p.ox, oy: p.oy, hp: b.max * p.hp, max: b.max * p.hp, fl: 0 })); }
  sortie.boss = b;
  AU.play('roar');
}

// ---------- enemy fire ----------
// Enemy projectiles. Collision radius (r) sits a little inside the visible core so a hit always looks like a hit.
// dmg is per-type base damage; halo is a soft glow drawn underneath so shots read against busy terrain.
const EB = {
  orb: { r: 3, dmg: 14, halo: '#ffb040' },   // brass shot: drones, walkers
  rivet: { r: 2.5, dmg: 11.5, halo: '#ffe0a0' }, // fast hot rivet: gunships, bunkers
  cog: { r: 4.5, dmg: 19.5, halo: '#ffd060' },  // slow spinning cog: zeppelins, Colossus
  big: { r: 4.5, dmg: 23, halo: '#ff5040' },  // heavy shell: boss aimed shots
  fire: { r: 3, dmg: 16, halo: '#ff6020' },   // dragonfire
  ember: { r: 2.5, dmg: 10.5, halo: '#ff9030' }, // drifting embers: Elder Wyrm rain
  bolt: { r: 3, dmg: 15, halo: '#c07aff' },   // aether bolt: Clockwork Dragon
};
function eb(x, y, vx, vy, kind = 'orb') { const s = sortie.bs; ebullets.push({ x, y, vx: vx * s, vy: vy * s, kind, r: EB[kind].r, t: 0, ph: Math.random() * 6.28 }); }
function aimFrom(x, y, spd, spread = 0, kind) { const a = Math.atan2(player.y - y, player.x - x) + spread; eb(x, y, Math.cos(a) * spd, Math.sin(a) * spd, kind); }
function ringFrom(x, y, n, spd, off = 0, kind) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + off; eb(x, y, Math.cos(a) * spd, Math.sin(a) * spd, kind); } }
// a horizontal wall of shots with one guaranteed gap, sized to the current hull's hitbox
function curtain(y, kind, spd) {
  const gw = 2 * (pst.hb[0] + EB[kind].r) + 30, gc = clamp(player.x + rnd(-70, 70), gw / 2 + 8, W - 16 - gw / 2);
  for (let x = 6; x < W - 10; x += 15) if (Math.abs(x - gc) > gw / 2) eb(x, y, 0, spd, kind);
}

const FIRE = {
  gyro: e => aimFrom(e.x, e.y, 85),
  wyrm: e => aimFrom(e.x, e.y + 6, 95, 0, 'fire'),
  drake: e => { const x = sortie.extra; for (let i = -2 - x; i <= 2 + x; i++) aimFrom(e.x, e.y + 14, 105, i * 0.21, 'fire'); AU.play('roar'); },
  gunship: e => { e.burst = 4; e.burstT = 0; },
  zeppelin: e => { e.rc = (e.rc || 0) + 1; ringFrom(e.x, e.y, 10 + 2 * sortie.extra, 62, e.rc * 0.31, 'cog'); },
  strider: e => aimFrom(e.x, e.y, 95),
  golem: e => { for (let i = -2; i <= 2; i++) aimFrom(e.x, e.y + 8, 90, i * 0.24, 'orb'); },
  bunker: e => { const x = sortie.extra; for (let i = -1 - x; i <= 1 + x; i++) aimFrom(e.x, e.y, 115, i * 0.26, 'rivet'); },
};

const levLive = (e, k) => e.parts.filter(p => p.k === k && p.hp > 0);
const BOSS_AT = {
  // turret attacks thin out as turrets are broken; the core's attacks replace them once it opens
  leviathan: [
    { n: 4, iv: 0.5, f: (e, i) => { const t = levLive(e, 'tur'); if (!t.length) return; const p = t[i % t.length], q = t[(i + 2) % t.length]; for (const o of p === q ? [p] : [p, q]) for (let k = -1; k <= 1; k++) aimFrom(e.x + o.ox, e.y + o.oy + 6, 95, k * 0.22, 'orb'); } },
    { n: 3, iv: 0.7, f: e => { for (const p of levLive(e, 'tur')) eb(e.x + p.ox, e.y + p.oy + 6, p.ox * 0.45, 88, 'cog'); } },
    { n: 1, iv: 0.2, f: e => { spawn('gyro', e.x - 46, e.y + 10, { vy: 60, wa: 20 }); spawn('gyro', e.x + 46, e.y + 10, { vy: 60, wa: 20, ph: 2 }); } },
    { n: 5, iv: 0.22, f: (e, i) => { const t = levLive(e, 'tur'); if (t.length) { const p = t[i % t.length]; aimFrom(e.x + p.ox, e.y + p.oy + 6, 140, 0, 'big'); } } },
  ],
  levCore: [
    { n: 26, iv: 0.11, f: (e, i) => { for (let k = 0; k < 3; k++) { const a = i * 0.25 + k * Math.PI * 2 / 3; eb(e.x, e.y + 6, Math.cos(a) * 88, Math.sin(a) * 88, 'bolt'); } } },
    { n: 3, iv: 0.5, f: e => { for (let k = -2; k <= 2; k++) aimFrom(e.x, e.y + 10, 110, k * 0.22, 'orb'); } },
    { n: 3, iv: 0.6, f: (e, i) => ringFrom(e.x, e.y + 6, 14 + 2 * sortie.extra, 78, i * Math.PI / 14, 'bolt') },
  ],
  colossus: [
    // twin arm fans of cogs: lanes open between the two arms and between cogs
    { n: 3, iv: 0.55, f: (e, i) => { for (const s of [-1, 1]) for (let k = -1; k <= 2; k++) { const a = Math.PI / 2 + (k - 0.5) * 0.24 + s * 0.2 + (i % 2) * 0.12; eb(e.x + s * 30, e.y + 32, Math.cos(a) * 85, Math.sin(a) * 85, 'cog'); } } },
    { n: 6, iv: 0.16, f: e => aimFrom(e.x, e.y + 26, 150, 0, 'big') },
    // stage 4+: a cog curtain with flanking shells
    { min: 4, n: 2, iv: 1.1, f: e => { curtain(e.y + 34, 'cog', 70); for (const s of [-1, 1]) aimFrom(e.x + s * 30, e.y + 32, 120, 0, 'big'); } },
    // rings rotate half a step each time so the safe lane moves
    { n: 3, iv: 0.6, f: (e, i) => ringFrom(e.x, e.y + 10, 16 + 2 * sortie.extra, 78, i * Math.PI / 16, 'orb') },
    { n: 1, iv: 0.2, f: e => { spawn('gyro', e.x - 40, e.y, { vy: 60, wa: 20 }); spawn('gyro', e.x + 40, e.y, { vy: 60, wa: 20, ph: 2 }); } },
  ],
  elder: [
    // walls of fire with one gap you must find
    { n: 4, iv: 0.95, f: e => { curtain(e.y + 30, 'fire', 85); AU.play('roar'); } },
    { n: 3, iv: 0.45, f: e => { const x = sortie.extra; for (let k = -2 - x; k <= 2 + x; k++) aimFrom(e.x, e.y + 30, 112, k * 0.21, 'fire'); } },
    // stage 4+: twin sweeping streams of fire
    { min: 4, n: 24, iv: 0.08, f: (e, i) => { const a = Math.PI / 2 + Math.sin(i / 24 * Math.PI * 2) * 0.8; for (const o of [-0.5, 0.5]) eb(e.x, e.y + 30, Math.cos(a + o) * 110, Math.sin(a + o) * 110, 'fire'); } },
    { n: 1, iv: 0.2, f: e => { for (let k = -1; k <= 1; k++) spawn('wyrm', e.x + k * 40, e.y, { vy: 55, wa: 30, ph: k }); } },
    // ember rain falls in lanes, never two neighbouring lanes in a row
    { n: 20, iv: 0.12, f: e => { let l; do l = (Math.random() * 12) | 0; while (Math.abs(l - (e.lastLane ?? -9)) < 2); e.lastLane = l; eb(14 + l * 20 + rnd(-4, 4), -5, 0, rnd(90, 120), 'ember'); } },
  ],
  clockwyrm: [
    // 3-arm rotating spiral of aether bolts: wide gaps between arms, weave through
    { n: 30, iv: 0.09, f: (e, i) => { for (let k = 0; k < 3; k++) { const a = i * 0.23 + k * Math.PI * 2 / 3; eb(e.x, e.y + 16, Math.cos(a) * 95, Math.sin(a) * 95, 'bolt'); } } },
    { n: 4, iv: 0.45, f: (e, i) => ringFrom(e.x, e.y + 10, 14 + 2 * sortie.extra, 82, i * Math.PI / 14, 'cog') },
    // stage 4+: the spiral reverses direction
    { min: 4, n: 30, iv: 0.09, f: (e, i) => { for (let k = 0; k < 3; k++) { const a = -i * 0.23 + k * Math.PI * 2 / 3 + 0.5; eb(e.x, e.y + 16, Math.cos(a) * 95, Math.sin(a) * 95, 'bolt'); } } },
    { n: 6, iv: 0.14, f: e => aimFrom(e.x, e.y + 26, 160, rnd(-0.06, 0.06), 'big') },
    { n: 1, iv: 0.2, f: e => { spawn('gunship', e.x - 50, e.y - 10, { mv: 'hover', ty: e.y + 30, hold: 5, wa: 10, exitV: 40 }); spawn('gunship', e.x + 50, e.y - 10, { mv: 'hover', ty: e.y + 30, hold: 5, wa: 10, exitV: 40 }); } },
  ],
};

// ---------- player weapons ----------
function pb(x, y, vx, vy, dmg, kind, o = {}) { bullets.push(Object.assign({ x, y, vx, vy, dmg, kind, t: 0, r: 2, pierce: 0 }, o)); }
function nearestEnemy(x, y, range, skip) {
  let best = null, bd = range * range;
  for (const e of enemies) { if (e.hp <= 0 || e.y < -10 || e.y > H + 10 || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
// The main gun. Origin and power multiplier let the Clockwork Drones reuse it.
function fireMain(ox, oy, mult = 1, drone = false) {
  const m = save.load.main, lv = save.lv[m] || 1, c = Math.min(5, lv), M = MAINS[m], dmg = wDmg(M, lv) * mult;
  if (m === 'repeater') {
    // pressure: 0 while weaving (wide spray), 1 when holding a line (tight, fast, hot)
    const n = c < 3 ? 2 : 3, p = player.press, spread = 0.025 + (1 - p) * 0.17, full = p > 0.9;
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2, a = -Math.PI / 2 + o * spread + rnd(-1, 1) * (1 - p) * 0.06;
      pb(ox + o * 5, oy, Math.cos(a) * 400, Math.sin(a) * 400, dmg * (full ? 1.15 : 1), full ? 'slugP' : 'slug', c >= 5 && full ? { pierce: 1, hit: new Set() } : {});
    }
    if (!drone) AU.play('shoot');
  } else if (m === 'scatter') {
    const n = 6 + (c >= 3 ? 2 : 0) + (c >= 5 ? 2 : 0), wd = c >= 5 ? 0.95 : 0.72;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * wd + rnd(-0.05, 0.05), s = rnd(300, 360); pb(ox, oy, Math.cos(a) * s, Math.sin(a) * s, dmg, 'pellet', { life: 0.7, r: 2.5 }); }
    if (!drone) AU.play('cannon');
  } else if (m === 'cannon') {
    pb(ox, oy, 0, -420, (4 + 2 * c) * mult, 'slug'); // trickle while the lance charges
  } else if (m === 'saw') {
    // each mount has its own blades in the air; a caught blade is thrown again
    const id = drone ? (ox < player.x ? 'l' : 'r') : 'm', out = bullets.filter(b => b.kind === 'saw' && b.own === id && !b.dead).length;
    if (out < (c >= 3 ? 2 : 1)) { pb(ox, oy, clamp(player.vx * 0.35, -90, 90), -Math.sqrt(2 * SAW_G * Math.max(60, oy - 72)), dmg, 'saw', { r: drone ? 8 : 13, own: id, out: 1, hitT: new Map(), cut: c >= 5 }); if (!drone) AU.play('blade'); }
  } else if (m === 'tesla') arcField(ox, oy, dmg, c, drone);
}
const SAW_G = 680;
function updateSaw(b, dt) {
  const dp = b.own === 'm' ? player : dronePos()[b.own === 'l' ? 0 : 1];
  if (b.out) { b.vy += SAW_G * dt; b.vx *= Math.pow(0.5, dt); if (b.vy > -25) b.out = 0; }
  else {
    const dx = dp.x - b.x, dy = dp.y - b.y, d = Math.hypot(dx, dy) || 1, sp = 500, k = Math.min(1, dt * 4.5);
    b.vx += (dx / d * sp - b.vx) * k; b.vy += (dy / d * sp - b.vy) * k;
    if (d < 16) { b.dead = 1; if (b.own === 'm' && player.alive) { player.fm = Math.min(player.fm, 0.04); sparks(b.x, b.y, 4, '#ffffff'); } return; }
  }
  b.x = clamp(b.x + b.vx * dt, 6, W - 12); b.y += b.vy * dt; if (b.t > 6) { b.dead = 1; return; }
  for (const e of enemies) {
    if (e.hp <= 0 || e.y < -16 || (b.hitT.get(e) || 0) > b.t || !hitTest(e, b.x, b.y, b.r)) continue;
    b.hitT.set(e, b.t + 0.1); damage(e, b.dmg, b.x, b.y); sparks(b.x, b.y, 3, '#ffffff'); AU.play('hit');
  }
  if (b.cut) for (const o of ebullets) if (!o.dead && o.kind !== 'big' && (o.x - b.x) ** 2 + (o.y - b.y) ** 2 < (b.r + o.r) ** 2) { o.dead = 1; sparks(o.x, o.y, 2, '#ffe8a0'); }
}
// Storm Dynamo: charge on the move, strike on the stop
function updateDynamo(dt, odm) {
  const lv = save.lv.dynamo || 1, c = Math.min(5, lv), T = wRate(WINGS.dynamo, lv) * odm;
  if (player.spd > 60) { player.dyn = Math.min(1, player.dyn + dt / T); player.dynS = 0; return; }
  if (player.spd > 28 || player.dyn < 0.25) return;
  player.dynS += dt; if (player.dynS < 0.09) return;
  const ch = player.dyn, hop = c >= 3 ? 170 : 130, dmg = wDmg(WINGS.dynamo, lv);
  let src = { x: player.x, y: player.y - 14 }, last = null, n = Math.round(2 + ch * 6), first = true; const hit = new Set();
  while (n > 0) {
    const t = nearestEnemy(src.x, src.y, first ? 330 : hop, hit); if (!t) break;
    arcs.push({ pts: jag(src.x, src.y, t.x, t.y), life: 0.22 }); damage(t, dmg, player.x, player.y - 14, 0.5); hit.add(t); src = last = t; first = false; n--;
  }
  if (!last) return; // nobody in reach: keep the charge
  if (n > 0 && last.hp > 0) { for (let i = 0; i < 2; i++) arcs.push({ pts: jag(player.x, player.y - 14, last.x, last.y), life: 0.22 }); damage(last, dmg * 0.45 * n, player.x, player.y - 14, 0.5); }
  if (c >= 5) for (const b of ebullets) if (!b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 30 + 30 * ch) { b.dead = 1; sparks(b.x, b.y, 2, '#bff0ff'); }
  ring(player.x, player.y - 8, '#bff0ff', 20 + 40 * ch); shake = Math.max(shake, 4 * ch); player.dyn = 0; player.dynS = 0; AU.play('strike');
}
function fireBeam(x, y, dmg, w) {
  beams.push({ x, y, w, life: 0.24, max: 0.24 });
  for (const e of enemies) if (e.hp > 0 && e.y < y + 4 && e.y > -30 && Math.abs(e.x - x) < e.rx + w / 2) { damage(e, dmg, x, e.y + e.ry + (e.parts ? -12 : 8), 0.5); sparks(e.x, e.y + e.ry * 0.5, 3, '#bff0ff'); }
  shake = Math.max(shake, 2);
}
function arcField(ox, oy, dmg, c, drone) {
  const R = (c >= 3 ? 86 : 68) * (drone ? 0.6 : 1);
  const near = enemies.filter(e => e.hp > 0 && e.y > -10 && Math.hypot(e.x - ox, e.y - oy) - Math.max(e.rx, e.ry) < R).slice(0, 6);
  if (near.length) {
    const k = 1 + 0.2 * (near.length - 1);
    for (const e of near) { arcs.push({ pts: jag(ox, oy, e.x, e.y), life: 0.08 }); damage(e, dmg * k, ox, oy, 0.5); }
    if (!drone) AU.play('zap');
    return;
  }
  // nothing close: a weaker bolt reaches for the nearest foe ahead (or the boss)
  let t = nearestEnemy(ox, oy - 40, 260);
  if (!t && sortie.boss && sortie.boss.hp > 0 && sortie.boss.y > 0) t = sortie.boss;
  if (t) { arcs.push({ pts: jag(ox, oy, t.x, t.y + (t.boss ? t.ry * 0.6 : 0)), life: 0.07 }); damage(t, dmg * 1.0, ox, oy, 0.5); if (!drone) AU.play('zap'); }
  else arcs.push({ pts: jag(ox, oy, ox + rnd(-20, 20), oy - rnd(30, 50)), life: 0.06 });
}
// Arc Coil discharge: chain lightning through up to 6 foes anywhere on screen
function arcDischarge() {
  const lv = save.lv.tesla || 1, c = Math.min(5, lv), dmg = wDmg(MAINS.tesla, lv) * (c >= 5 ? 8 : 5);
  let src = { x: player.x, y: player.y - 10 }; const hit = new Set();
  for (let k = 0; k < 6; k++) {
    let t = nearestEnemy(src.x, src.y, 400, hit);
    if (!t && sortie.boss && sortie.boss.hp > 0 && !hit.has(sortie.boss) && sortie.boss.y > 0) t = sortie.boss;
    if (!t) break;
    arcs.push({ pts: jag(src.x, src.y, t.x, t.y), life: 0.2 }); damage(t, dmg); hit.add(t); src = t;
  }
  ring(player.x, player.y, '#6ad8ff', 50); ftext(player.x, player.y - 18, 'DISCHARGE', '#6ad8ff'); AU.play('od');
}
function fireWing() {
  const w = save.load.wing; if (pst.tier < 2 || w === 'none') return;
  const lv = save.lv[w] || 1, c = Math.min(5, lv), Wg = WINGS[w], dmg = wDmg(Wg, lv), wm = pShip[0].wings;
  if (w === 'gatling') {
    player.wa ^= 1; const m = wm[player.wa], side = m.x < 0 ? -1 : 1, x = player.x + m.x, y = player.y + m.y;
    let t = null, bd = 270 * 270;
    for (const e of enemies) { if (e.hp <= 0 || e.y > y || e.y < -10 || (e.x - player.x) * side < -24) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; t = e; } }
    const lim = c >= 3 ? 0.95 : 0.6, a = -Math.PI / 2 + (t ? clamp(Math.atan2(t.y - y, t.x - x) + Math.PI / 2, -lim, lim) : 0);
    for (const o of c >= 5 ? [-2, 2] : [0]) pb(x + o, y, Math.cos(a) * 420, Math.sin(a) * 420, dmg, 'slug');
  }
  if (w === 'rockets') {
    const n = c >= 5 ? 6 : 4;
    for (let i = 0; i < n; i++) { const m = wm[i % 2], s = m.x > 0 ? 1 : -1; pb(player.x + m.x, player.y + m.y, s * (50 + (i >> 1) * 35), -40 - (i >> 1) * 20, dmg, 'rocket', { r: 3 }); }
    AU.play('rocket');
  }
}
// Clockwork Drones trail the ship along its recent path
function dronePos() {
  const tr = player.trail, a = tr[Math.min(tr.length - 1, 10)] || player, b = tr[Math.min(tr.length - 1, 20)] || player;
  const o = pst.hb[0] * 2 + 16;
  return [{ x: a.x - o, y: a.y + 14 }, { x: b.x + o, y: b.y + 14 }];
}
const hasDynamo = () => pst.tier >= 2 && save.load.wing === 'dynamo';
const hasDrones = () => pst.tier >= 2 && save.load.wing === 'flak';
const droneMult = () => wDmg(WINGS.flak, save.lv.flak || 1);
function jag(x1, y1, x2, y2) {
  const pts = [[x1, y1]], n = 5;
  for (let i = 1; i < n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t + rnd(-5, 5), y1 + (y2 - y1) * t + rnd(-5, 5)]); }
  pts.push([x2, y2]); return pts;
}
function useBomb() {
  if (!sortie || !player.alive || sortie.bombs <= 0 || state !== 'play') return;
  sortie.bombs--; flash = 1; shake = 8;
  for (const b of ebullets) sparks(b.x, b.y, 2, '#ffe870');
  ebullets = [];
  const dmg = 140 * sortie.diff;
  for (const e of enemies) if (e.y > -20 && e.y < H + 10) damage(e, e.boss ? e.max * 0.07 : dmg);
  ring(player.x, player.y, '#ffffff', 220);
  AU.play('bomb');
}

// ---------- damage & effects ----------
// sx, sy: where the hit comes from (omit for blasts that ignore cover). soft: share that leaks through a shield.
function damage(e, d, sx, sy, soft = 0) {
  if (e.hp <= 0) return;
  if (e.boss && e.t < 2.5) return;
  if (e.type === 'golem' && sx != null) {
    if (golemBlocks(e, sx, sy)) { d *= soft; e.shT = 0.08; if (!d) { sparks(e.x + Math.cos(e.face) * 14, e.y + Math.sin(e.face) * 14, 2, '#fff0a0'); AU.play('clang'); return; } }
    else if (e.stagCd <= 0) { e.stag = 1.7; e.stagCd = 3.4; ftext(e.x, e.y - 22, 'OPEN!', '#ffe870'); AU.play('break'); }
    if (e.stag > 0) d *= 1.5;
  }
  if (e.plate > 0) {
    e.plate -= d; e.flash = 0.05; if (Math.random() < 0.4) sparks(e.x, e.y, 1, '#c8ccd8');
    if (e.plate <= 0) { debris(e.x, e.y, 10); AU.play('break'); shake = Math.max(shake, 3); }
    return;
  }
  if (e.parts) { hitPart(e, sx != null && !soft, d, sx, sy); return; }
  e.hp -= d; e.flash = 0.06;
  if (e.hp <= 0) kill(e);
}
// the golem's shield covers a cone toward wherever it is facing; nothing gets through while it is up
// a shield is judged along a shot's line of travel, hull parts by where it lands
const shotBack = e => e.type === 'golem' ? 0.25 : 0.02;
function golemBlocks(e, sx, sy) {
  if (e.stag > 0) return false;
  const da = Math.atan2(sy - e.y, sx - e.x) - e.face; return Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) < 0.5;
}
// Leviathan: damage lands on the nearest working part; bare hull plating soaks most of it
function hitPart(e, aimed, d, sx, sy) {
  const shut = e.parts.some(p => p.k === 'tur' && p.hp > 0), x = sx ?? player.x, y = sy ?? player.y + 99;
  let p = null, bd = 1e9;
  for (const q of e.parts) { if (q.hp <= 0 || (q.k === 'core' && shut)) continue; const dd = Math.hypot(e.x + q.ox - x, (e.y + q.oy - y) * 0.3); if (dd < bd) { bd = dd; p = q; } }
  if (!p) return;
  if (aimed && bd > 20) d *= 0.5;
  p.hp -= d; p.fl = 0.06;
  if (p.hp <= 0) {
    p.hp = 0;
    if (p.k !== 'core') {
      boom(e.x + p.ox, e.y + p.oy, 1.5); debris(e.x + p.ox, e.y + p.oy, 8); AU.play('boom');
      const open = shut && !e.parts.some(q => q.k === 'tur' && q.hp > 0);
      ftext(e.x + p.ox, e.y + p.oy - 12, p.k === 'eng' ? 'ENGINE OUT' : 'TURRET OUT');
      if (open) { banner = { big: 'CORE OPEN', sub: '', life: 1.6, warn: 1 }; e.at = null; e.wait = 1.6; e.ai = 0; e.tele = 0; AU.play('roar'); }
    }
  }
  e.hp = p.k === 'core' && p.hp <= 0 ? 0 : e.parts.reduce((a, q) => a + q.hp, 0);
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  const d = ETYPES[e.type], sc = 1 + 0.2 * (sortie.stage - 1), big = e.rx > 12, bd = sortie.D.bombDrop;
  boom(e.x, e.y, e.boss ? 3 : big ? 1.6 : 1);
  sparks(e.x, e.y, big ? 14 : 7, '#ffb040');
  debris(e.x, e.y, big ? 10 : 4);
  const v = Math.round(d.scrap * sc * sortie.D.scrap * (e.mod ? ELITES[e.mod].scrap : 1)), n = Math.min(e.boss ? 14 : 6, 1 + Math.floor(v / 22));
  for (let i = 0; i < n; i++) pickups.push({ k: 'gear', x: e.x + rnd(-6, 6), y: e.y + rnd(-6, 6), vx: rnd(-50, 50), vy: rnd(-60, 10), v: Math.ceil(v / n), t: rnd(0, 1) });
  const r = Math.random();
  if (r < 0.01 || (big && r < 0.05)) pickups.push({ k: 'repair', x: e.x, y: e.y, vx: 0, vy: -20, t: 0 });
  else if (Math.random() < bd && (r < 0.03 || (big && r < 0.12))) pickups.push({ k: 'bombP', x: e.x, y: e.y, vx: 0, vy: -20, t: 0 });
  sortie.kills++;
  sortie.chain++; sortie.chainT = CHAIN_T; sortie.bestChain = Math.max(sortie.bestChain, sortie.chain);
  if (!e.boss && (big || e.mod)) ftext(e.x, e.y - 12, '+' + v, '#d8e0ea');
  if (e.mod === 'volatile') fx.push({ k: 'vol', t: 0.4, x: e.x, y: e.y });
  if (e.boss) {
    for (let i = 0; i < 14; i++) fx.push({ k: 'delay', t: i * 0.12, x: e.x + rnd(-40, 40), y: e.y + rnd(-30, 30), s: rnd(1, 2.2) });
    for (const b of ebullets) sparks(b.x, b.y, 1, '#ffe870');
    ebullets = []; shake = 14; flash = 0.8; hitStop = 0.22;
    for (const o of enemies) if (o !== e && o.hp > 0) { o.hp = 0; boom(o.x, o.y, 1); }
    AU.play('bigboom');
    banner = { big: 'VICTORY', sub: BOSS_NAMES[e.type] + ' DOWNED', life: 3 };
  } else AU.play(big ? 'boom' : 'pop');
}
const CHAIN_T = 2.2;
// flash, fireball, light, shockwave, smoke and a scorch mark; only big kills stop the clock for a moment
function boom(x, y, s = 1) {
  fx.push({ k: 'fl', x, y, r: 11 * s, life: 0.08, max: 0.08 }, { k: 'gl', x, y, r: 48 * s, life: 0.35, max: 0.35 }, { k: 'ex', x, y, f: 0, s: s * 1.1, sp: 22 + rnd(-3, 3) });
  if (s >= 1.3) ring(x, y, '#fff0c0', 34 * s);
  for (let i = 0; i < 2 + s * 2; i++) puff(x + rnd(-7, 7) * s, y + rnd(-5, 5) * s, rnd(1.5, 3) * s, pick(['#3a3436', '#4a4044', '#2a2426']), scrollSpd + rnd(-14, 6), rnd(0.6, 1.1));
  const wy = scroll + (H - y);
  if (terrain && terrain.isLand(x, wy) && decals.length < 40) decals.push({ x, wy, r: 7 * s, a: rnd(0, 6) });
  shake = Math.max(shake, (s >= 1.3 ? 3.5 : 1.5) * s);
  if (s >= 1.3 && stopCd <= 0) { hitStop = Math.max(hitStop, 0.045 * s); stopCd = 0.6; }
}
function sparks(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(40, 160); fx.push({ k: 'sp', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.2, 0.5), col }); } }
function debris(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(30, 110); fx.push({ k: 'db', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.5, 1.1), col: pick(['#4a4a56', '#7a5020', '#2a2a30', '#8c90a2']), z: rnd(1, 3) | 0, tr: i % 2 }); } }
function puff(x, y, r, col = '#e6eaf0', vy = scrollSpd + 50, life = 0.6) { fx.push({ k: 'pf', x, y, r, vx: rnd(-6, 6), vy, life, max: life, col }); }
function ring(x, y, col, R = 60) { fx.push({ k: 'rg', x, y, r: 4, R, life: 0.5, max: 0.5, col }); }
function ftext(x, y, s, col = '#ffe870') { texts.push({ x, y, s, col, life: 0.9 }); }

function hurtPlayer(dmg) {
  if (!player.alive) return;
  // no invulnerability: every hit counts, even several in the same frame
  player.hp -= dmg * (1 - pst.dr); player.hitT = 0.12; shake = 6; sortie.hitV = 0.3;
  sparks(player.x, player.y, 8, '#ff8040'); AU.play('hurt');
  if (player.hp <= 0) {
    player.hp = 0; player.alive = false; player.dead = 0;
    for (let i = 0; i < 8; i++) fx.push({ k: 'delay', t: i * 0.1, x: player.x + rnd(-14, 14), y: player.y + rnd(-14, 14), s: rnd(1, 1.8) });
    debris(player.x, player.y, 16); AU.play('bigboom');
    banner = { big: 'DOWNED', sub: 'SALVAGING WRECKAGE', life: 2.6, warn: 1 };
  }
}

// ---------- update ----------
function update(dt) {
  time += dt;
  if (state === 'pause') return;
  stopCd -= dt;
  if (hitStop > 0 && state === 'play') { hitStop -= dt; return; } // hit-stop
  scroll += scrollSpd * dt;
  if (terrain) terrain.prep(scroll, H);
  updateClouds(dt);
  if (state !== 'play') { updateFx(dt); return; }
  if (player.alive) updatePlayer(dt);
  else { player.dead += dt; if (player.dead > 2.8) { endSortie(false); return; } }
  updateDirector(dt);
  updateEnemies(dt);
  updateBullets(dt);
  updateEBullets(dt);
  updatePickups(dt);
  updateFx(dt);
  if (sortie.chainT > 0) { sortie.chainT -= dt; if (sortie.chainT <= 0) sortie.chain = 0; }
  sortie.bump = Math.max(0, sortie.bump - dt); sortie.hitV = Math.max(0, sortie.hitV - dt);
  decals = decals.filter(d => H - (d.wy - scroll) < H + 20);
  if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
  shake = Math.max(0, shake - dt * 22); flash = Math.max(0, flash - dt * 2.5);
}

function updatePlayer(dt) {
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (kx || ky) {
    // keyboard moves 1.5x hull speed; hold Shift to focus (slow, precise weaving)
    const l = Math.hypot(kx, ky), ks = pst.spd * 1.5 * (keys.ShiftLeft || keys.ShiftRight ? 0.45 : 1);
    player.x = clamp(player.x + kx / l * ks * dt, 12, W - 22); player.y = clamp(player.y + ky / l * ks * dt, 26, H - 18);
    player.tx = player.x; player.ty = player.y;
  }
  player.tx = clamp(player.tx, 12, W - 22); player.ty = clamp(player.ty, 26, H - 18);
  // keep the ship from parking under the bomb dial
  if (player.tx < 50) player.ty = Math.min(player.ty, H - 50);
  if (player.x < 50) player.y = Math.min(player.y, H - 50);
  const dx = player.tx - player.x, dy = player.ty - player.y, d = Math.hypot(dx, dy), mx = pst.spd * 2.2 * dt;
  if (d > mx) { player.x += dx / d * mx; player.y += dy / d * mx; } else { player.x = player.tx; player.y = player.ty; }
  player.hitT -= dt;
  if (pst.regen) player.hp = Math.min(pst.maxHp, player.hp + pst.regen * dt);
  const odm = sortie.od > 0 ? 0.6 : 1;
  if (sortie.od > 0) { sortie.od -= dt; if (Math.random() < 0.5) sparks(player.x + rnd(-6, 6), player.y + 8, 1, '#6ad8ff'); }
  // repeater pressure builds while holding a line, bleeds off while weaving sideways
  const vx = Math.abs(player.x - player.lx) / dt; player.lx = player.x;
  player.press = clamp(player.press + (vx < 45 ? dt / 1.1 : -dt * 1.6), 0, 1);
  player.vx = (player.x - player.lx2) / dt; const sp = Math.hypot(player.x - player.lx2, player.y - player.ly2) / dt; player.lx2 = player.x; player.ly2 = player.y;
  player.spd += (sp - player.spd) * 0.3; player.bank += (clamp(player.vx / 190, -1, 1) - player.bank) * Math.min(1, dt * 14);
  player.trail.unshift({ x: player.x, y: player.y }); if (player.trail.length > 24) player.trail.pop();
  const m = save.load.main, lv = save.lv[m] || 1, nx = player.x + pShip[0].nose.x, ny = player.y + pShip[0].nose.y, drones = hasDrones() ? dronePos() : null;
  player.fm -= dt;
  if (player.fm <= 0) {
    fireMain(nx, ny);
    if (drones) for (const d of drones) fireMain(d.x, d.y - 6, droneMult(), true);
    let iv = m === 'cannon' ? 0.22 : wRate(MAINS[m], lv);
    if (m === 'repeater') iv *= 1 - 0.35 * player.press;
    player.fm += iv * odm;
  }
  if (m === 'cannon') {
    const T = wRate(MAINS.cannon, lv) * (Math.min(5, lv) >= 5 ? 0.85 : 1) * odm, c = Math.min(5, lv), dmg = wDmg(MAINS.cannon, lv), bw = c >= 3 ? 14 : 9;
    player.charge += dt;
    if (player.charge >= T) {
      player.charge = 0; fireBeam(nx, ny, dmg, bw); AU.play('beam');
      if (drones) for (const d of drones) fireBeam(d.x, d.y - 6, dmg * droneMult(), bw * 0.6);
    }
  }
  const w = save.load.wing;
  if (pst.tier >= 2 && (w === 'gatling' || w === 'rockets')) { player.fw -= dt; if (player.fw <= 0) { fireWing(); player.fw += wRate(WINGS[w], save.lv[w] || 1) * odm; } }
  if (pst.tier >= 2 && w === 'cog') updateCogs(dt);
  if (pst.tier >= 2 && w === 'dynamo') updateDynamo(dt, odm);
  player.puff -= dt;
  if (player.puff <= 0) {
    player.puff = 0.07;
    const fr = pShip[0];
    for (const s of fr.stacks) puff(player.x + s.x + rnd(-1, 1), player.y + s.y + 2, rnd(1.5, 2.5), save.load.engine === 'aether' ? '#c07aff' : '#e6eaf0', scrollSpd + 70, 0.45);
  }
  if (player.hp < pst.maxHp * 0.3) { sortie.lowWarn -= dt; if (sortie.lowWarn <= 0) { sortie.lowWarn = 0.25; puff(player.x + rnd(-5, 5), player.y + rnd(-3, 6), 2.5, '#3a3436', scrollSpd + 40, 0.8); } }
}

// Cog Shield: orbiting cogs eat enemy shots and grind foes they touch
function cogPos() {
  const c = Math.min(5, save.lv.cog || 1), n = c >= 5 ? 3 : c >= 3 ? 2 : 1, out = [];
  for (let i = 0; i < n; i++) { const a = player.cogA + i * Math.PI * 2 / n; out.push({ x: player.x + Math.cos(a) * 27, y: player.y + Math.sin(a) * 27 }); }
  return out;
}
function updateCogs(dt) {
  player.cogA += dt * 3.4; player.cogT -= dt;
  const cs = cogPos(), grind = player.cogT <= 0, dmg = wDmg(WINGS.cog, save.lv.cog || 1);
  if (grind) player.cogT = 0.2;
  for (const g of cs) {
    for (const b of ebullets) if (!b.dead && (b.x - g.x) ** 2 + (b.y - g.y) ** 2 < (7 + b.r) ** 2) { b.dead = 1; sparks(b.x, b.y, 3, '#d8e0ea'); }
    if (grind) for (const e of enemies) if (e.hp > 0 && hitTest(e, g.x, g.y, 7)) { damage(e, dmg, g.x, g.y); sparks(g.x, g.y, 2, '#ffe8a0'); }
  }
}

function updateDirector(dt) {
  const S = sortie;
  if (S.phase === 'intro') { S.t -= dt; if (S.t <= 0) nextWave(); return; }
  if (S.phase === 'wave') {
    S.waveT -= dt; S.spawnT -= dt;
    if (S.waveT > 0 && S.spawnT <= 0) { const n0 = enemies.length; spawnPattern(pickPattern()); promote(n0); S.spawnT = Math.max(1.0, 3.0 - S.wave * 0.22 - (S.stage - 1) * 0.2) * rnd(0.85, 1.15); }
    if (S.waveT <= 0 && (enemies.length === 0 || S.waveT < -7)) {
      if (S.wave >= WAVES) { S.phase = 'warn'; S.t = 3.4; banner = { big: 'WARNING', sub: BOSS_NAMES[bossType()] + ' APPROACHES', life: 3.4, warn: 1 }; AU.play('siren'); AU.startMusic('boss'); }
      else nextWave();
    }
    return;
  }
  if (S.phase === 'warn') { S.t -= dt; if (S.t <= 0) { S.phase = 'boss'; spawnBoss(); } return; }
  if (S.phase === 'boss') {
    if (S.boss && S.boss.hp <= 0) { S.phase = 'won'; S.t = 3.6; return; }
    if (S.boss && !S.rageSaid && S.boss.hp < S.boss.max * 0.5) { S.rageSaid = true; banner = { big: 'ENRAGED', sub: '', life: 1.4, warn: 1 }; AU.play('roar'); }
    return;
  }
  if (S.phase === 'won') { S.t -= dt; for (const p of pickups) if (p.k === 'gear') p.magnet = 1; if (S.t <= 0) endSortie(true); }
}
function nextWave() {
  const S = sortie; S.wave++; S.phase = 'wave'; S.waveT = 20 + S.wave * 1.5; S.spawnT = 1.2;
  const drop = S.wave === 3 || S.wave === 5;
  if (drop) pickups.push({ k: 'repair', x: rnd(50, W - 60), y: -10, vx: 0, vy: 30, t: 0 });
  banner = { big: 'WAVE ' + S.wave + '/' + WAVES, sub: drop ? 'SUPPLY CRATE INBOUND' : '', life: 1.6 };
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    e.t += dt; e.flash -= dt;
    switch (e.mv) {
      case 'drift': e.y += e.vy * dt; e.x = e.x0 + Math.sin(e.t * e.wf + e.ph) * e.wa; break;
      case 'sweep': e.x += e.dir * 95 * dt; e.y = e.y0 + e.t * 26 + Math.sin(e.t * 3) * 14; break;
      case 'dive':
        if (!e.lock) { e.y += 70 * dt; if (e.y > 24) { e.lock = 1; const a = Math.atan2(player.y - e.y, player.x - e.x); e.vx = Math.cos(a) * 200; e.vyy = Math.sin(a) * 200; } }
        else { e.x += e.vx * dt; e.y += e.vyy * dt; }
        break;
      case 'hover':
        if (e.t < e.hold) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.5); e.x = clamp(e.x0 + Math.sin(e.t * e.wf) * e.wa, 20, W - 30); }
        else e.y += e.exitV * dt;
        break;
      case 'flee': e.y -= 120 * dt; e.x += Math.sin(e.t * 6) * 30 * dt; break;
      case 'lance': updateLancer(e, dt); break;
      case 'ground': e.y = H - (e.wy - scroll); break;
      case 'boss': updateBoss(e, dt); break;
    }
    if (e.mod === 'gilded' && e.t > 5 && e.mv !== 'flee') { e.mv = 'flee'; ftext(e.x, e.y - 12, 'FLED!', '#ffe870'); }
    if (e.type === 'golem') {
      e.stag -= dt; e.stagCd -= dt; e.shT = (e.shT || 0) - dt;
      if (e.stag <= 0 && player.alive) { // turns slowly, and over-commits to the side you are on
        let da = Math.atan2((player.y - e.y) * 0.15, player.x - e.x) - e.face; da = Math.atan2(Math.sin(da), Math.cos(da)); const rate = (e.face - Math.PI / 2) * da > 0 ? 1.15 : 0.35; e.face += clamp(da, -rate * dt, rate * dt); // heavy: quick to swing out, slow to come back
      }
    }
    if (e.parts) for (const p of e.parts) { p.fl -= dt; if (p.hp <= 0 && Math.random() < dt * 7) puff(e.x + p.ox + rnd(-3, 3), e.y + p.oy, 2, pick(['#3a3436', '#4a4044']), scrollSpd + 24, 0.9); }
    // damage shows: below half health a foe trails smoke and throws sparks
    if (e.hp < e.max * 0.5 && !e.parts && e.max > 20) { e.smT = (e.smT || 0) - dt; if (e.smT <= 0) { e.smT = 0.1; puff(e.x + rnd(-0.4, 0.4) * e.rx, e.y + rnd(-0.2, 0.4) * e.ry, e.boss ? 3 : 1.8, pick(['#3a3436', '#4a4044', '#2a2426']), e.ground ? scrollSpd - 12 : scrollSpd - 40, 0.8); if (e.hp < e.max * 0.25 && Math.random() < 0.35) sparks(e.x, e.y, 1, '#ffb040'); } }
    const d = ETYPES[e.type];
    if (d.fire && e.mod !== 'gilded' && player.alive && e.y > 4 && e.y < H - 70 && !(e.mv === 'hover' && e.t > e.hold) && Math.hypot(e.x - player.x, e.y - player.y) > 80) {
      e.fireT -= dt;
      if (e.fireT <= 0) { e.fireT = d.fire * rnd(0.85, 1.2) / (Math.min(2, 1.1 + 0.16 * (sortie.stage - 1)) * sortie.fire); FIRE[e.type](e); }
    }
    if (e.burst > 0) { e.burstT -= dt; if (e.burstT <= 0) { e.burst--; e.burstT = 0.13; aimFrom(e.x + (e.burst % 2 ? -9 : 9), e.y + 10, 150, 0, 'rivet'); } }
    // body collision: each enemy can ram you at most once per 0.5s while overlapping
    e.touchT = (e.touchT || 0) - dt;
    if (!e.ground && player.alive && e.touchT <= 0 && ((e.x - player.x) / (e.rx + pst.hb[0])) ** 2 + ((e.y - player.y) / (e.ry + pst.hb[1])) ** 2 < 1) {
      e.touchT = 0.5;
      hurtPlayer((e.boss ? 40 : 32) * sortie.dm);
      if (!e.boss) damage(e, 40);
    }
  }
  enemies = enemies.filter(e => e.hp > 0 && e.y < H + 70 && e.x > -140 && e.x < W + 140 && !(e.y < -90 && e.t > 4));
}

// Lancer: glides in, tracks you with a warning line, locks it, then charges down it
function updateLancer(e, dt) {
  e.lt += dt;
  if (e.st === 'in') { const tx = e.side > 0 ? 44 : W - 54; e.x += (tx - e.x) * Math.min(1, dt * 2.2); if (e.lt > 1.2) { e.st = 'aim'; e.lt = 0; AU.play('tele'); } }
  else if (e.st === 'aim') {
    if (e.lt < 0.7) e.a = Math.atan2(player.y - e.y, player.x - e.x);
    if (e.lt > 1.15) { e.st = 'dash'; e.lt = 0; e.em = 0; AU.play('roar'); }
  } else {
    e.x += Math.cos(e.a) * 400 * dt; e.y += Math.sin(e.a) * 400 * dt; e.em -= dt;
    if (e.em <= 0 && e.y > 10) { e.em = 0.11; ebullets.push({ x: e.x, y: e.y, vx: 0, vy: scrollSpd, kind: 'ember', r: EB.ember.r, t: 0, ph: Math.random() * 6.28, life: 1.3 }); }
  }
}

function updateBoss(e, dt) {
  if (e.t < 3) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.2); return; }
  const tt = e.t - 3;
  if (e.parts) { const n = e.parts.filter(p => p.k === 'eng' && p.hp > 0).length; e.amp += ([8, 34, 62][n] - e.amp) * dt; }
  e.x = W / 2 + Math.sin(tt * 0.45) * (e.amp ?? 62); e.y = e.ty + Math.sin(tt * 0.9) * 10;
  if (!player.alive) return;
  const rage = (e.hp < e.max * 0.5 ? 1.45 : 1) * sortie.fire, list = BOSS_AT[e.parts && !e.parts.some(p => p.k === 'tur' && p.hp > 0) ? 'levCore' : e.type];
  if (!e.at) {
    e.wait -= dt;
    // telegraph: the attack point glows (and a cue sounds once) just before each attack
    if (e.wait < 0.45 && !e.tele) { e.tele = 1; AU.play('tele'); }
    if (e.wait <= 0) { do { e.at = list[e.ai % list.length]; e.ai++; } while (e.at.min && sortie.stage < e.at.min); e.ai_i = 0; e.at_t = 0; e.tele = 0; }
  } else {
    e.at_t -= dt;
    if (e.at_t <= 0) { e.at.f(e, e.ai_i); e.ai_i++; e.at_t = e.at.iv / rage; if (e.ai_i >= e.at.n) { e.at = null; e.wait = 1.1 / rage; } }
  }
}

function hitTest(e, x, y, r) { const dx = (x - e.x) / (e.rx + r), dy = (y - e.y) / (e.ry + r); return dx * dx + dy * dy < 1; }

function updateBullets(dt) {
  for (const b of bullets) {
    b.t += dt;
    if (b.kind === 'saw') { updateSaw(b, dt); continue; }
    if (b.kind === 'rocket') {
      const tg = nearestEnemy(b.x, b.y, 240), sp = Math.min(340, Math.hypot(b.vx, b.vy) + 520 * dt);
      let a = Math.atan2(b.vy, b.vx);
      if (tg && b.t > 0.12) { let da = Math.atan2(tg.y - b.y, tg.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); a += clamp(da, -6 * dt, 6 * dt); }
      else if (b.t > 0.12) { let da = -Math.PI / 2 - a; da = Math.atan2(Math.sin(da), Math.cos(da)); a += clamp(da, -3 * dt, 3 * dt); }
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
      if (Math.random() < 0.6) puff(b.x - b.vx * 0.02, b.y - b.vy * 0.02, 1.5, '#c8c0b8', scrollSpd, 0.35);
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if ((b.life && b.t > b.life) || b.y < -12 || b.y > H + 12 || b.x < -12 || b.x > W + 12) { b.dead = 1; continue; }
    for (const e of enemies) {
      if (e.hp <= 0 || e.y < -16 || (b.hit && b.hit.has(e))) continue;
      if (!hitTest(e, b.x, b.y, b.r)) continue;
      if (b.kind === 'pellet') {
        // grapeshot: brutal point-blank, weak at range; shoves small foes back
        damage(e, b.dmg * clamp(1.6 - b.t * 1.8, 0.5, 1.6), b.x - b.vx * shotBack(e), b.y - b.vy * shotBack(e));
        if (!e.boss && !e.ground && e.rx <= 12) { e.y -= 5; if (e.mv === 'drift') e.x0 += Math.sign(b.vx) * 2; else e.x += Math.sign(b.vx) * 2; }
      } else damage(e, b.dmg, b.x - b.vx * shotBack(e), b.y - b.vy * shotBack(e));
      AU.play('hit');
      if (b.kind === 'rocket') {
        fx.push({ k: 'ex', x: b.x, y: b.y, f: 1, s: 0.8, sp: 30 });
        for (const o of enemies) if (o !== e && o.hp > 0 && Math.hypot(o.x - b.x, o.y - b.y) < 24 + o.rx) damage(o, b.dmg * 0.5);
      }
      else sparks(b.x, b.y - 2, 1, '#ffe8a0');
      if (b.pierce > 0) { b.pierce--; b.hit.add(e); } else { b.dead = 1; break; }
    }
  }
  // pellets smash small enemy shots they touch
  for (const b of bullets) if (b.kind === 'pellet' && !b.dead) for (const e of ebullets) {
    if (e.dead || e.kind === 'big') continue;
    if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (b.r + e.r + 1) ** 2) { e.dead = 1; b.dead = 1; sparks(e.x, e.y, 2, '#ffe8a0'); break; }
  }
  ebullets = ebullets.filter(b => !b.dead);
  bullets = bullets.filter(b => !b.dead);
  for (const bm of beams) bm.life -= dt;
  beams = beams.filter(bm => bm.life > 0);
  for (const a of arcs) a.life -= dt;
  arcs = arcs.filter(a => a.life > 0);
}

function updateEBullets(dt) {
  for (const b of ebullets) {
    if (b.dead) continue;
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > H + 10 || b.y < -20 || b.x < -10 || b.x > W + 10 || ((b.kind === 'fire' || b.kind === 'ember') && b.t > (b.life || 4))) { b.dead = 1; continue; }
    if (b.kind === 'ember') b.x += Math.sin(b.t * 5 + b.ph) * 22 * dt;
    if (player.alive && ((b.x - player.x) / (pst.hb[0] + b.r)) ** 2 + ((b.y - player.y) / (pst.hb[1] + b.r)) ** 2 < 1) {
      b.dead = 1; hurtPlayer(EB[b.kind].dmg * sortie.dm); sparks(b.x, b.y, 5, EB[b.kind].halo);
    } else if (player.alive && !b.grazed && ((b.x - player.x) / (pst.hb[0] + b.r + 8)) ** 2 + ((b.y - player.y) / (pst.hb[1] + b.r + 8)) ** 2 < 1) {
      // near miss: fills the Overdrive gauge
      b.grazed = 1; sparks(b.x, b.y, 2, '#6ad8ff');
      if (save.load.main === 'tesla' && ++player.arcG >= 8) { player.arcG = 0; arcDischarge(); }
      if (sortie.od <= 0 && ++sortie.graze >= GRAZE_MAX) { sortie.graze = 0; sortie.od = 3; ftext(player.x, player.y - 18, 'OVERDRIVE', '#6ad8ff'); AU.play('od'); }
    }
  }
  ebullets = ebullets.filter(b => !b.dead);
}

const GRAZE_MAX = 20;
function updatePickups(dt) {
  const magR = 42 + pst.tier * 10;
  for (const p of pickups) {
    p.t += dt;
    const dx = player.x - p.x, dy = player.y - p.y, d = Math.hypot(dx, dy);
    if (player.alive && (d < magR || p.magnet)) { const s = 280 + (p.magnet ? 120 : 0); p.vx += (dx / d * s - p.vx) * dt * 6; p.vy += (dy / d * s - p.vy) * dt * 6; }
    else { p.vx *= Math.pow(0.08, dt); p.vy += (scrollSpd + 22 - p.vy) * dt * 2; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (player.alive && d < 12) {
      p.dead = 1;
      if (p.k === 'gear') { sortie.scrap += p.v; AU.play('coin'); fx.push({ k: 'coin', x: p.x, y: p.y, vx: rnd(-80, 80), vy: rnd(-40, 40), t: 0 }); }
      else if (p.k === 'repair') { player.hp = Math.min(pst.maxHp, player.hp + pst.maxHp * 0.15); ftext(p.x, p.y, 'REPAIR', '#8af08a'); AU.play('pickup'); }
      else if (p.k === 'bombP') { sortie.bombs = Math.min(bombCap(pst.tier), sortie.bombs + 1); ftext(p.x, p.y, '+BOMB', '#ffe870'); AU.play('pickup'); }
    }
    if (p.y > H + 12) p.dead = 1;
  }
  pickups = pickups.filter(p => !p.dead);
}

function updateFx(dt) {
  const smoke = [];
  for (const f of fx) {
    if (f.k === 'ex') { f.f += f.sp * dt; if (f.f >= SP.exp.length) f.dead = 1; f.y += scrollSpd * dt * 0.5; }
    else if (f.k === 'coin') { f.t += dt; const dx = W / 2 - 38 - f.x, dy = 10 - f.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 7); f.vx += (dx / d * 620 - f.vx) * k; f.vy += (dy / d * 620 - f.vy) * k; f.x += f.vx * dt; f.y += f.vy * dt; if (d < 14 || f.t > 1.6) { f.dead = 1; if (sortie) sortie.bump = 0.12; } }
    else if (f.k === 'vol') { f.t -= dt; if (f.t <= 0) { f.dead = 1; if (state === 'play' && sortie.phase !== 'won') { ringFrom(f.x, f.y, 8, 72, f.x, 'fire'); AU.play('pop'); } } }
    else if (f.k === 'delay') { f.t -= dt; if (f.t <= 0) { f.dead = 1; boom(f.x, f.y, f.s); sparks(f.x, f.y, 6, '#ffb040'); AU.play('pop'); } }
    else if (f.k === 'gl' || f.k === 'fl') { f.life -= dt; if (f.life <= 0) f.dead = 1; }
    else if (f.k === 'pf') { f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += dt * 4; if (f.life <= 0) f.dead = 1; }
    else if (f.k === 'rg') { f.life -= dt; f.r += (f.R - f.r) * dt * 6; if (f.life <= 0) f.dead = 1; }
    else { f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(0.1, dt); f.vy *= Math.pow(0.1, dt); f.y += scrollSpd * dt; if (f.tr && Math.random() < 0.3) smoke.push(f); if (f.life <= 0) f.dead = 1; }
  }
  for (const f of smoke) puff(f.x, f.y, 1.2, '#3a3436', scrollSpd - 10, 0.4);
  fx = fx.filter(f => !f.dead);
  if (fx.length > 600) fx.splice(0, fx.length - 600);
  for (const t of texts) { t.life -= dt; t.y -= 20 * dt; }
  texts = texts.filter(t => t.life > 0);
}

function updateClouds(dt) {
  if (Math.random() < dt * 0.25 && clouds.length < 4) clouds.push({ x: rnd(-30, W - 20), y: -40, s: pick(SP.clouds), v: rnd(55, 80) });
  for (const c of clouds) c.y += c.v * dt;
  clouds = clouds.filter(c => c.y < H + 40);
}

// ---------- render ----------
function dspr(s, x, y, white) { ctx.drawImage(white ? s.white : s.img, Math.round(x - s.w / 2), Math.round(y - s.h / 2)); }
function frameOf(e) {
  const fr = e.mod === 'gilded' ? SP.gilded : SP[e.type];
  const rate = e.type === 'gyro' ? 20 : e.type === 'strider' ? 4 : e.type === 'gunship' ? 10 : 5;
  return fr[Math.floor(e.t * rate) % fr.length];
}
// the ship leans into its turns: squash and shear, with the dipping wing in shade
function drawShip(s, x, y, k) {
  if (Math.abs(k) < 0.06) { dspr(s, x, y); return; }
  const hw = Math.round(s.w / 2), top = Math.round(-s.h / 2);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.transform(1 - Math.abs(k) * 0.24, k * 0.16, 0, 1, 0, 0);
  ctx.drawImage(s.img, Math.round(-s.w / 2), top);
  ctx.globalAlpha = Math.abs(k) * 0.35;
  if (k > 0) ctx.drawImage(s.shadow, hw, 0, s.w - hw, s.h, 0, top, s.w - hw, s.h); else ctx.drawImage(s.shadow, 0, 0, hw, s.h, -hw, top, hw, s.h);
  ctx.restore();
}
function dglow(img, x, y, r, a) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
function drawFoe(e) {
  if (e.type === 'lancer') {
    const s = frameOf(e);
    if (e.st === 'aim' && (e.lt > 0.7 || Math.floor(time * 14) % 2)) { const lk = e.lt > 0.7; ctx.strokeStyle = lk ? '#ff4a3a' : 'rgba(255,90,60,0.75)'; ctx.lineWidth = lk ? 3 : 1; if (!lk) ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.a) * 700, e.y + Math.sin(e.a) * 700); ctx.stroke(); ctx.setLineDash([]); }
    ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.rotate(e.a - Math.PI / 2); ctx.drawImage(e.flash > 0 ? s.white : s.img, Math.round(-s.w / 2), Math.round(-s.h / 2)); ctx.fillStyle = '#140c0a'; ctx.fillRect(-2, s.h / 2 - 4, 4, 15); ctx.fillStyle = PAL.irH; ctx.fillRect(-1, s.h / 2 - 3, 2, 13); ctx.restore(); return;
  }
  if (e.mod === 'volatile') dglow(SP.glow, e.x, e.y, e.rx + 14, 0.55 + 0.3 * Math.sin(time * 10));
  if (e.mod === 'gilded') dglow(SP.glow, e.x, e.y, 17, 0.6);
  dspr(frameOf(e), e.x, e.y, e.flash > 0);
  if (e.plate > 0) dspr(e.rx > 12 ? SP.plate : SP.plateS, e.x, e.y, e.flash > 0);
  if (e.type === 'golem') {
    const a = e.face + (e.stag > 0 ? 1.5 + Math.sin(e.t * 30) * 0.1 : 0), r = e.stag > 0 ? 12 : 9;
    ctx.save(); ctx.translate(Math.round(e.x + Math.cos(a) * r), Math.round(e.y + Math.sin(a) * r)); ctx.rotate(a - Math.PI / 2); const s = SP.gshield; ctx.drawImage(e.shT > 0 ? s.white : s.img, -s.w / 2, -s.h / 2); ctx.restore();
  }
  if (e.parts) {
    const shut = e.parts.some(p => p.k === 'tur' && p.hp > 0);
    for (const p of e.parts) {
      const x = e.x + p.ox, y = e.y + p.oy;
      if (p.hp <= 0) { ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), 6, 0, 7); ctx.fill(); ctx.fillStyle = Math.floor(time * 12 + p.ox) % 2 ? '#ff9a20' : '#ffe870'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 3); continue; }
      if (p.k === 'eng') dspr(SP.levEng[Math.floor(time * 20) % 2], x, y, p.fl > 0);
      else if (p.k === 'core') { dspr(SP.levCore[Math.floor(time * 5) % 2], x, y, p.fl > 0); if (shut) { ctx.strokeStyle = Math.floor(time * 6) % 2 ? '#6ad8ff' : '#3aa8d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), 14, 0, 7); ctx.stroke(); } }
      else { const a = Math.atan2(player.y - y, player.x - x); ctx.strokeStyle = '#140c0a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); ctx.stroke(); ctx.strokeStyle = PAL.irL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); ctx.stroke(); dspr(SP.levTur, x, y, p.fl > 0); }
    }
  }
}
function txt(s, x, y, col = '#ffe8b0', align = 'left', size = 8) {
  ctx.font = size === 8 ? FONT : size + 'px "Press Start 2P", monospace';
  ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = '#140c0a'; ctx.fillText(s, x + 1, y + 1); ctx.fillText(s, x - 1, y + 1); ctx.fillText(s, x + 1, y - 1); ctx.fillText(s, x - 1, y - 1);
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  if (shake > 0.5) ctx.translate(Math.round(rnd(-shake, shake) * 0.5), Math.round(rnd(-shake, shake) * 0.5));
  if (terrain) terrain.draw(ctx, scroll, H);
  if (sortie && (state === 'play' || state === 'pause' || state === 'result')) drawWorld();
  else { drawDemo(); drawClouds(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (flash > 0) { ctx.globalAlpha = Math.min(1, flash); ctx.fillStyle = '#fff6e0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (sortie && (state === 'play' || state === 'pause')) drawHUD();
  if (state === 'hangar' || state === 'result') UI.drawBay && UI.drawBay();
}

function drawWorld() {
  // scorch marks
  ctx.fillStyle = '#1a1210'; ctx.globalAlpha = 0.42;
  for (const d of decals) { const y = H - (d.wy - scroll); for (let i = 0; i < 4; i++) { const a = d.a + i * 1.6; ctx.beginPath(); ctx.ellipse(d.x + Math.cos(a) * d.r * 0.45, y + Math.sin(a) * d.r * 0.3, d.r * 0.65, d.r * 0.42, 0, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  // ground units
  for (const e of enemies) if (e.ground && e.hp > 0) {
    dspr(frameOf(e), e.x, e.y, e.flash > 0);
    const a = Math.atan2(player.y - e.y, player.x - e.x);
    ctx.strokeStyle = '#140c0a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a) * 10, e.y + Math.sin(a) * 10); ctx.stroke();
    ctx.strokeStyle = PAL.irL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a) * 9, e.y + Math.sin(a) * 9); ctx.stroke();
  }
  // pickups
  for (const p of pickups) {
    const s = p.k === 'gear' ? SP.gear[Math.floor(p.t * 10) % 3] : SP[p.k][0];
    if (p.k !== 'gear' && Math.floor(p.t * 6) % 2) { ctx.globalAlpha = 0.6; dspr(s, p.x, p.y, true); ctx.globalAlpha = 1; } else dspr(s, p.x, p.y);
  }
  // shadows
  ctx.globalAlpha = 0.32;
  for (const e of enemies) if (!e.ground && e.hp > 0) { const s = frameOf(e); const k = e.boss ? 18 : 10; ctx.drawImage(s.shadow, Math.round(e.x - s.w / 2 + k * 0.6), Math.round(e.y - s.h / 2 + k)); }
  if (player.alive) { const s = pShip[0]; ctx.drawImage(s.shadow, Math.round(player.x - s.w / 2 + 8), Math.round(player.y - s.h / 2 + 14)); }
  ctx.globalAlpha = 1;
  // puffs under aircraft
  for (const f of fx) if (f.k === 'pf') { ctx.globalAlpha = Math.max(0, f.life / f.max) * 0.8; ctx.fillStyle = f.col; const r = Math.round(f.r); ctx.fillRect(Math.round(f.x - r), Math.round(f.y - r), r * 2, r * 2); }
  ctx.globalAlpha = 1;
  // player bullets
  for (const b of bullets) {
    const s = SP[b.kind] || SP.slug;
    if (b.kind === 'rocket') { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2); ctx.drawImage(s.img, -s.w / 2, -s.h / 2); ctx.restore(); }
    else if (b.kind !== 'saw') dspr(s, b.x, b.y);
  }
  // flyers
  for (const e of enemies) if (!e.ground && e.hp > 0) drawFoe(e);
  // sawblades ride over the crowd they cut
  for (const b of bullets) if (b.kind === 'saw') {
    const s = SP.saw[Math.floor(time * 20) % 2], z = b.r / 10.5;
    if (!b.out && b.own === 'm' && player.alive) { ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(player.x, player.y); ctx.stroke(); ctx.setLineDash([]); }
    for (let i = 2; i >= 0; i--) { ctx.globalAlpha = i ? 0.3 / i : 1; ctx.save(); ctx.translate(Math.round(b.x - b.vx * 0.016 * i), Math.round(b.y - b.vy * 0.016 * i)); ctx.rotate(time * 22); ctx.drawImage(s.img, -s.w / 2 * z, -s.h / 2 * z, s.w * z, s.h * z); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  // steam lance beams
  for (const bm of beams) {
    const f = bm.life / bm.max, w = Math.max(1, Math.round(bm.w * f));
    ctx.globalAlpha = 0.45 * f; ctx.fillStyle = '#6ad8ff'; ctx.fillRect(Math.round(bm.x - w / 2 - 2), 0, w + 4, Math.round(bm.y));
    ctx.globalAlpha = 0.95; ctx.fillStyle = '#e8fbff'; ctx.fillRect(Math.round(bm.x - w / 4), 0, Math.max(1, Math.round(w / 2)), Math.round(bm.y));
    ctx.globalAlpha = 1;
  }
  // tesla arcs
  for (const a of arcs) {
    ctx.strokeStyle = '#6ad8ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6; poly(a.pts);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.globalAlpha = 1; poly(a.pts);
  }
  // player
  if (player.alive && !(player.hitT > 0 && Math.floor(time * 40) % 2)) {
    const s = pShip[Math.floor(time * 24) % 2];
    // contrails off the wingtips, stronger the harder you turn
    ctx.strokeStyle = '#f0f4fa'; ctx.lineWidth = 1; ctx.globalAlpha = 0.14 + 0.36 * Math.min(1, Math.abs(player.bank));
    for (const sd of [-1, 1]) { ctx.beginPath(); player.trail.forEach((q, i) => { const tx = q.x + sd * s.w * 0.42, ty = q.y + 5 + i * 2.4; i ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty); }); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (hasDynamo() && player.dyn > 0.1) dglow(SP.glowB, player.x, player.y, 16 + player.dyn * 22, 0.25 + player.dyn * 0.45);
    drawShip(s, player.x, player.y, player.bank);
    if (hasDynamo() && player.dyn > 0.25) { ctx.strokeStyle = '#d8f6ff'; ctx.lineWidth = 1; for (let i = 0; i < player.dyn * 4; i++) { const a = rnd(0, 6.28), r = 14 + player.dyn * 8; ctx.beginPath(); ctx.moveTo(player.x + Math.cos(a) * 9, player.y + Math.sin(a) * 9); ctx.lineTo(player.x + Math.cos(a + 0.4) * r * 0.8, player.y + Math.sin(a + 0.4) * r * 0.8); ctx.lineTo(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r); ctx.stroke(); } }
    if (save.load.main === 'cannon') {
      // lance charge glow at the nose
      const lv = save.lv.cannon || 1, f = clamp(player.charge / (wRate(MAINS.cannon, lv) * (Math.min(5, lv) >= 5 ? 0.85 : 1)), 0, 1), nx = player.x + s.nose.x, ny = player.y + s.nose.y;
      ctx.globalAlpha = 0.35 + 0.4 * f; ctx.fillStyle = '#6ad8ff'; ctx.beginPath(); ctx.arc(Math.round(nx), Math.round(ny), 1 + f * 4, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; if (f > 0.85) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(nx) - 1, Math.round(ny) - 1, 2, 2); }
    }
    if (save.load.main === 'repeater' && player.press > 0.9 && Math.floor(time * 12) % 2) { ctx.fillStyle = '#ffe870'; ctx.fillRect(Math.round(player.x + s.nose.x) - 1, Math.round(player.y + s.nose.y) - 2, 2, 2); }
    if (save.load.engine === 'aether') { ctx.fillStyle = Math.floor(time * 12) % 2 ? '#c07aff' : '#ffffff'; ctx.fillRect(Math.round(player.x - 1), Math.round(player.y + s.tail.y + 1), 2, 2); }
  }
  // boss telegraph: a pulsing glow where the next attack will come from
  const bo = sortie.boss;
  if (bo && bo.hp > 0 && bo.tele) {
    const pr = 6 + (Math.floor(time * 16) % 2) * 3 + (0.45 - Math.max(0, bo.wait)) * 14;
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(Math.round(bo.x), Math.round(bo.y + 24), pr, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffe870'; ctx.beginPath(); ctx.arc(Math.round(bo.x), Math.round(bo.y + 24), pr * 0.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  // clouds sit under enemy fire so shots stay readable
  drawClouds();
  // drones and cogs
  if (player.alive && hasDrones()) for (const d of dronePos()) { const s = SP.drone[Math.floor(time * 20) % 2]; ctx.globalAlpha = 0.3; ctx.drawImage(s.shadow, Math.round(d.x - s.w / 2 + 6), Math.round(d.y - s.h / 2 + 10)); ctx.globalAlpha = 1; dspr(s, d.x, d.y); }
  if (player.alive && pst.tier >= 2 && save.load.wing === 'cog') for (const g of cogPos()) dspr(SP.pcog[Math.floor(time * 14) % 3], g.x, g.y);
  // explosions go under enemy fire: a blast never hides a shot
  for (const f of fx) {
    if (f.k === 'gl') dglow(SP.glow, f.x, f.y, f.r, 0.75 * f.life / f.max);
    else if (f.k === 'ex') { const fr = SP.exp[Math.min(SP.exp.length - 1, f.f | 0)], z = Math.round(40 * f.s); ctx.drawImage(fr, Math.round(f.x - z / 2), Math.round(f.y - z / 2), z, z); }
    else if (f.k === 'fl') { ctx.globalAlpha = Math.max(0, f.life / f.max); ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    else if (f.k === 'rg') { ctx.globalAlpha = Math.max(0, f.life / f.max); ctx.strokeStyle = f.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    else if (f.k === 'vol') { ctx.globalAlpha = 0.9; ctx.strokeStyle = Math.floor(time * 20) % 2 ? '#ff6a4a' : '#ffe870'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 4 + f.t * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  // enemy bullets: soft halo, then a dark ring for small shots, then the sprite
  for (const b of ebullets) {
    const h = EB[b.kind], pulse = 1 + (Math.floor(time * 10 + b.ph) % 2);
    ctx.globalAlpha = 0.28; ctx.fillStyle = h.halo; ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y), h.r + 3 + pulse, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#140c0a';
  for (const b of ebullets) if (DARK_RING[b.kind]) { ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y), b.r + 2.5, 0, 7); ctx.fill(); }
  for (const b of ebullets) {
    const sp = SP['e_' + b.kind], s = Array.isArray(sp) ? sp[Math.floor(b.t * 12) % sp.length] : sp;
    if (b.kind === 'rivet') { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); ctx.drawImage(s.img, -s.w / 2, -s.h / 2); ctx.restore(); }
    else dspr(s, b.x, b.y);
  }
  // loose sparks, debris and scrap on its way to the counter
  for (const f of fx) {
    if (f.k === 'sp') { ctx.fillStyle = f.col; ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
    else if (f.k === 'db') { ctx.fillStyle = f.col; ctx.fillRect(Math.round(f.x), Math.round(f.y), f.z, f.z); }
    else if (f.k === 'coin') { ctx.globalAlpha = 0.85; dspr(SP.gear[Math.floor(f.t * 14) % 3], f.x, f.y); ctx.globalAlpha = 1; }
  }
  for (const t of texts) txt(t.s, Math.round(t.x), Math.round(t.y), t.col, 'center');
}
const DARK_RING = { orb: 1, fire: 1, ember: 1, rivet: 1 };
function drawClouds() { for (const c of clouds) { ctx.globalAlpha = 0.42; ctx.drawImage(c.s.img, Math.round(c.x), Math.round(c.y)); } ctx.globalAlpha = 1; }
function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }

// title / hangar backdrop: a calm patrol over the terrain
let demoShip = null, demoKey = '';
function drawDemo() {
  const key = JSON.stringify(shipCfg());
  if (key !== demoKey) { demoKey = key; demoShip = buildShip(shipCfg()); }
  const x = W / 2 + Math.sin(time * 0.6) * 40, y = H * 0.68 + Math.sin(time * 0.9) * 8, s = demoShip[Math.floor(time * 24) % 2];
  ctx.globalAlpha = 0.32; ctx.drawImage(s.shadow, Math.round(x - s.w / 2 + 8), Math.round(y - s.h / 2 + 14)); ctx.globalAlpha = 1;
  if (Math.random() < 0.25) puff(x + s.stacks[0].x, y + s.stacks[0].y + 2, 2, '#e6eaf0', scrollSpd + 70, 0.45);
  for (const f of fx) if (f.k === 'pf') { ctx.globalAlpha = Math.max(0, f.life / f.max) * 0.8; ctx.fillStyle = f.col; const r = Math.round(f.r); ctx.fillRect(Math.round(f.x - r), Math.round(f.y - r), r * 2, r * 2); }
  ctx.globalAlpha = 1;
  dspr(s, x, y);
  // a pair of wyrmlings patrolling
  const wt = (time * 0.12) % 1, wx = -30 + wt * (W + 60), wy = H * 0.3 + Math.sin(time) * 20;
  for (let i = 0; i < 2; i++) { const fr = SP.wyrm[Math.floor(time * 5 + i) % 2]; ctx.globalAlpha = 0.32; ctx.drawImage(fr.shadow, Math.round(wx - i * 30 + 6), Math.round(wy + i * 16 + 10)); ctx.globalAlpha = 1; dspr(fr, wx - i * 30, wy + i * 16); }
}

// ---------- HUD ----------
const HUDR = { pause: { x: 0, y: 0, w: 26, h: 26 }, bomb: () => ({ x: 0, y: H - 46, w: 50, h: 46 }) };
function drawHUD() {
  const S = sortie;
  // scrap counter
  if (player.alive && (player.hp < pst.maxHp * 0.3 || S.hitV > 0)) { ctx.globalAlpha = Math.max(S.hitV * 2, player.hp < pst.maxHp * 0.3 ? 0.35 + 0.15 * Math.sin(time * 7) : 0); ctx.drawImage(SP.vig, 0, 0, W, H); ctx.globalAlpha = 1; }
  const total = save.scrap + S.scrap;
  ctx.drawImage(SP.gear[0].img, W / 2 - 44, 5);
  txt(String(total).padStart(8, '0'), W / 2 - 31, S.bump > 0 ? 6 : 7, S.bump > 0 ? '#fff0c0' : '#ffb040');
  txt('ST' + S.stage, W - 14, 6, '#e8d8b0', 'right');
  if (save.load.main === 'tesla') { for (let i = 0; i < 8; i++) { ctx.fillStyle = i < player.arcG ? '#6ad8ff' : '#16303a'; ctx.fillRect(W / 2 - 20 + i * 5, 19, 4, 2); } }
  // pause
  ctx.fillStyle = '#140c0a'; ctx.fillRect(5, 5, 16, 16); ctx.fillStyle = PAL.br; ctx.fillRect(6, 6, 14, 14);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(10, 9, 2, 8); ctx.fillRect(14, 9, 2, 8);
  if (S.phase === 'wave') txt('W' + S.wave + '/' + WAVES, 26, 9, '#e8d8b0', 'left');
  // kill chain (score only)
  if (S.chain >= 3) {
    const c = S.chain, col = c >= 30 ? '#ff6a4a' : c >= 12 ? '#ffb040' : '#ffe8b0', z = c >= 12 ? 16 : 8;
    txt('CHAIN', 6, 28, '#c8a878'); txt('x' + c, 6, 39, col, 'left', z);
    ctx.fillStyle = '#140c0a'; ctx.fillRect(5, 41 + z, 42, 4); ctx.fillStyle = col; ctx.fillRect(6, 42 + z, Math.round(40 * Math.max(0, S.chainT) / CHAIN_T), 2);
  }
  // shield bar (right edge)
  const bx = W - 8, by = 22, bh = H - 44, f = player.hp / pst.maxHp, segs = Math.floor(bh / 4);
  ctx.fillStyle = '#140c0a'; ctx.fillRect(bx - 1, by - 1, 8, bh + 2);
  for (let i = 0; i < segs; i++) {
    const on = i / segs < f, yy = by + bh - (i + 1) * 4;
    ctx.fillStyle = on ? (f < 0.3 ? (Math.floor(time * 8) % 2 ? '#ff3020' : '#a01010') : i % 2 ? '#e8582a' : '#c83a18') : '#3a1a14';
    ctx.fillRect(bx, yy + 1, 6, 3);
  }
  // bomb button
  const bb = HUDR.bomb();
  ctx.fillStyle = '#140c0a'; ctx.beginPath(); ctx.arc(22, bb.y + 24, 16, 0, 7); ctx.fill();
  ctx.fillStyle = S.bombs ? PAL.br : '#4a3a2a'; ctx.beginPath(); ctx.arc(22, bb.y + 24, 15, 0, 7); ctx.fill();
  ctx.fillStyle = S.bombs ? PAL.brD : '#2a2018'; ctx.beginPath(); ctx.arc(22, bb.y + 24, 12, 0, 7); ctx.fill();
  dspr(SP.bombIcon, 22, bb.y + 23);
  txt('x' + S.bombs, 40, bb.y + 30, S.bombs ? '#ffe870' : '#8a7a6a');
  // overdrive (graze) gauge
  const gx = 96, gy = H - 12, gw = 66, gf = S.od > 0 ? S.od / 3 : S.graze / GRAZE_MAX;
  txt('OD', gx - 20, gy - 3, S.od > 0 ? (Math.floor(time * 10) % 2 ? '#ffffff' : '#6ad8ff') : '#5a8aa0');
  ctx.fillStyle = '#140c0a'; ctx.fillRect(gx - 1, gy - 1, gw + 2, 5);
  ctx.fillStyle = '#16303a'; ctx.fillRect(gx, gy, gw, 3);
  ctx.fillStyle = S.od > 0 ? (Math.floor(time * 10) % 2 ? '#ffffff' : '#6ad8ff') : '#3aa8d8'; ctx.fillRect(gx, gy, Math.round(gw * gf), 3);
  // boss bar
  if (S.boss && S.boss.hp > 0 && S.boss.t > 0.5) {
    const w = 180, x = (W - w) / 2, y = 28;
    txt(BOSS_NAMES[S.boss.type], W / 2, y - 1, '#ff6a4a', 'center');
    ctx.fillStyle = '#140c0a'; ctx.fillRect(x - 1, y + 9, w + 2, 6);
    ctx.fillStyle = '#3a1010'; ctx.fillRect(x, y + 10, w, 4);
    ctx.fillStyle = S.boss.hp < S.boss.max * 0.5 ? '#ff3a20' : '#e88a2a'; ctx.fillRect(x, y + 10, Math.round(w * S.boss.hp / S.boss.max), 4);
  }
  // low shield warning
  if (player.alive && f < 0.3 && Math.floor(time * 3) % 2) { txt('SYSTEM DAMAGED', W / 2, H - 92, '#ffb040', 'center'); txt('SHIELDS LOW', W / 2, H - 81, '#ffb040', 'center'); }
  // banner
  if (banner) {
    const a = Math.min(1, banner.life * 2, (3 - Math.min(3, banner.life)) * 4);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    const col = banner.warn ? (Math.floor(time * 6) % 2 ? '#ff4a3a' : '#ffb040') : '#ffe8b0';
    txt(banner.big, W / 2, H * 0.36, col, 'center', 16);
    if (banner.sub) txt(banner.sub, W / 2, H * 0.36 + 24, '#e8c890', 'center');
    ctx.globalAlpha = 1;
  }
}

// ---------- input ----------
let drag = null;
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function inR(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AU.init(); AU.resume();
  if (state !== 'play') return;
  const p = toGame(e);
  if (inR(p, HUDR.pause)) { pauseGame(); return; }
  if (inR(p, HUDR.bomb())) { useBomb(); return; }
  if (!drag) { drag = { id: e.pointerId, x: p.x, y: p.y }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } }
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || state !== 'play' || !player) return;
  const p = toGame(e), k = 1.25;
  player.tx += (p.x - drag.x) * k; player.ty += (p.y - drag.y) * k;
  player.tx = clamp(player.tx, 12, W - 22); player.ty = clamp(player.ty, 26, H - 18);
  drag.x = p.x; drag.y = p.y;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (state === 'play') {
    if (e.code === 'Space' || e.code === 'KeyB') { useBomb(); e.preventDefault(); }
    if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
  } else if (state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resumeGame();
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
window.addEventListener('resize', fit);

function pauseGame() { if (state !== 'play') return; state = 'pause'; drag = null; UI.show('pause'); }
function resumeGame() { state = 'play'; UI.show(null); }

// ---------- loop ----------
let last = performance.now(), acc = 0;
const STEP = 1 / 60;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  render();
  requestAnimationFrame(frame);
}
