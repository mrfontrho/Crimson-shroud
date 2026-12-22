'use strict';
// ---- Procedural pixel-art: every sprite is drawn in code, then crisped, bevelled and outlined ----

const PAL = {
  ol: '#140c0a',
  irD: '#2c2c36', ir: '#585c6c', irL: '#8c90a2', irH: '#c8ccd8',
  brD: '#6a4416', br: '#b07a28', brL: '#e6b44c', brH: '#fff0a0',
  cuD: '#5a2410', cu: '#a8542a', cuL: '#e08858',
  red: '#b02020', redL: '#ff5848', glow: '#ffa828', glowL: '#fff27a',
  glass: '#3a9ab8', glassL: '#c0f4ff', stm: '#eef2f6',
  grD: '#1c4420', gr: '#3c7a2c', grL: '#86b84a',
  bone: '#e6d6aa', purD: '#2a1240', pur: '#6a2c9a', purL: '#c07aff',
};

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function painter(c, s = 1) {
  const g = c.getContext('2d');
  if (s !== 1) g.scale(s, s);
  const W = c.width / s;
  const P = {
    g, W, H: c.height / s,
    r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); },
    m(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillRect(W - x - w, y, w, h); },
    e(cx, cy, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); g.fill(); },
    me(cx, cy, rx, ry, col) { P.e(cx, cy, rx, ry, col); P.e(W - cx, cy, rx, ry, col); },
    poly(p, col) { g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); },
    mpoly(p, col) { P.poly(p, col); const q = p.slice(); for (let i = 0; i < q.length; i += 2) q[i] = W - q[i]; P.poly(q, col); },
    ln(x1, y1, x2, y2, col, w = 1) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
    mln(x1, y1, x2, y2, col, w = 1) { P.ln(x1, y1, x2, y2, col, w); P.ln(W - x1, y1, W - x2, y2, col, w); },
  };
  return P;
}

function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

// alpha-threshold, bevel light from top-left, dither texture, 1px dark outline
function finish(c, opt = {}) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const v = d[i * 4 + 3] >= 110 ? 1 : 0; a[i] = v; d[i * 4 + 3] = v ? 255 : 0; }
  if (opt.bevel !== false) {
    let s = 1234;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!a[i]) continue;
      const tl = x > 0 && y > 0 ? a[i - w - 1] : 0, br = x < w - 1 && y < h - 1 ? a[i + w + 1] : 0;
      let f = 1;
      if (!tl) f = 1.28; else if (!br) f = 0.72;
      s = (s * 16807) % 2147483647;
      if (opt.tex && (s & 15) < 2) f *= 0.84;
      if (f !== 1) for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, d[i * 4 + k] * f);
    }
  }
  if (opt.outline !== false) {
    const o = hexRgb(opt.ol || PAL.ol);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (a[i]) continue;
      if ((x > 0 && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y > 0 && a[i - w]) || (y < h - 1 && a[i + w])) {
        d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255;
      }
    }
  }
  g.putImageData(id, 0, 0);
}

function tint(c, col) {
  const t = mk(c.width, c.height), g = t.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height);
  return t;
}
function pack(c) { return { img: c, white: tint(c, '#ffffff'), shadow: tint(c, '#000000'), w: c.width, h: c.height }; }
function spr(w, h, fn, opt = {}, s = 1) { const c = mk(w, h); fn(painter(c, s)); finish(c, opt); return pack(c); }

// ---------------- PLAYER SHIP (evolves with tier + loadout) ----------------
const ARM = {
  canvas: ['#6e5634', '#a88a58', '#dcc28c'],
  iron: [PAL.irD, PAL.ir, PAL.irL],
  brass: [PAL.brD, PAL.br, PAL.brL],
  scale: ['#4a0c16', '#8e1c2a', '#d84a52'],
};
const SHIP_DIM = [[30, 34], [38, 38], [46, 42], [54, 48]];

function shipFrame(cfg, f) {
  const T = cfg.tier, [W, H] = SHIP_DIM[T - 1], cx = W / 2;
  const [aD, aB, aL] = ARM[cfg.armor] || ARM.canvas;
  const c = mk(W, H), P = painter(c);
  const prop = (x, y, r) => {
    if (f === 0) P.r(x - r, y, r * 2, 1, '#dfe3ea'); else P.r(x - r + 2, y, r * 2 - 4, 1, '#8a8e9a');
    P.r(x - 1, y - 1, 2, 2, PAL.brL);
  };
  const stack = (x, y) => { P.e(x, y, 2.2, 2.2, PAL.br); P.e(x, y, 1.1, 1.1, '#1a0c08'); };
  let body, wingM = null, stackY, tailY;

  if (T === 1) {
    P.mpoly([cx - 3, 14, 3, 19, 3, 23, cx - 3, 22], aB);
    P.mln(cx - 3, 14.5, 3, 19.5, aL);
    P.mpoly([cx - 2, 26, cx - 7, 30, cx - 7, 32, cx - 2, 30], aD);
    body = [cx, 17, 4.5, 13];
    stackY = 21; tailY = 31;
  } else if (T === 2) {
    P.mpoly([cx - 4, 13, 2, 20, 2, 25, cx - 4, 23], aB);
    P.mln(cx - 4, 13.5, 2, 20.5, aL);
    P.mpoly([cx - 3, 29, cx - 9, 33, cx - 9, 35, cx - 3, 33], aD);
    P.me(8, 17, 2.6, 6, PAL.cu); P.me(7.5, 15, 0.8, 3, PAL.cuL);
    body = [cx, 19, 5, 15]; wingM = [12, 22]; stackY = 23; tailY = 35;
  } else if (T === 3) {
    P.m(6, 18, cx - 6, 5, aD);
    P.mpoly([cx - 4, 16, 3, 26, 3, 30, cx - 4, 27], aB);
    P.mpoly([cx - 3, 34, cx - 10, 38, cx - 10, 40, cx - 3, 37], aD);
    P.me(8, 22, 3.6, 11, PAL.cu); P.me(7, 19, 1, 6, PAL.cuL);
    P.me(8, 31, 1.6, 1.6, PAL.glow);
    body = [cx, 21, 6, 17]; wingM = [15, 21]; stackY = 25; tailY = 39;
  } else {
    P.mpoly([cx - 5, 14, 2, 26, 2, 32, cx - 5, 31], aB);
    P.mln(cx - 5, 14.5, 2, 26.5, aL);
    P.mpoly([cx - 5, 25, 3, 29, 3, 31, cx - 5, 28], PAL.red);
    P.mpoly([cx - 4, 39, cx - 12, 44, cx - 12, 46, cx - 4, 43], aD);
    P.me(9, 24, 3, 7, PAL.cu); P.me(8.5, 22, 0.9, 4, PAL.cuL);
    P.me(17, 20, 3, 7, PAL.cu); P.me(16.5, 18, 0.9, 4, PAL.cuL);
    P.me(9, 31, 1.5, 1.5, PAL.glow); P.me(17, 27, 1.5, 1.5, PAL.glow);
    body = [cx, 24, 7, 20]; wingM = [13, 29]; stackY = 29; tailY = 45;
  }

  // hull
  const [bx, by, bw, bh] = body, top = by - bh, bot = by + bh;
  P.e(bx, by, bw, bh, aB);
  P.e(bx - bw * 0.35, by - 2, bw * 0.3, bh * 0.7, aL);
  // armour detailing
  if (cfg.armor === 'iron') for (let y = top + 5; y < bot - 3; y += 3) P.m(cx - bw + 2, y, 1, 1, PAL.irH);
  else if (cfg.armor === 'brass') { P.r(cx - 0.5, top + 3, 1, bh * 2 - 6, aL); for (let y = top + 7; y < bot - 3; y += 6) P.r(cx - bw + 1, y, bw * 2 - 2, 1, aD); }
  else if (cfg.armor === 'scale') for (let y = top + 5; y < bot - 3; y += 2) for (let x = -bw + 2; x < bw - 1; x += 2) P.r(cx + x + ((y >> 1) & 1), y, 1, 1, aD);
  else for (let y = top + 6; y < bot - 4; y += 4) P.r(cx - bw + 1, y, bw * 2 - 2, 1, aD);
  // cockpit
  P.e(cx, top + 7, bw * 0.5, 3.2, PAL.glass); P.r(cx - 1, top + 5, 1, 2, PAL.glassL);
  // boiler stacks / aether core
  if (cfg.engine === 'twin') { stack(cx - 2.5, stackY); stack(cx + 2.5, stackY); }
  else if (cfg.engine === 'aether') { P.e(cx, stackY, 3, 3, PAL.pur); P.e(cx, stackY, 1.8, 1.8, PAL.purL); P.e(cx, tailY - 3, 2.6, 1.4, PAL.purL); }
  else stack(cx, stackY);
  if (T >= 3 && cfg.engine !== 'aether') stack(cx, stackY + 6);
  // props
  if (T === 1) prop(cx, tailY + 1, 5);
  if (T === 2) { prop(8, 10, 5); prop(W - 8, 10, 5); }
  if (T === 3) { prop(8, 10, 5); prop(W - 8, 10, 5); }
  if (T === 4) { prop(9, 16, 5); prop(W - 9, 16, 5); prop(17, 12, 5); prop(W - 17, 12, 5); }
  if (T === 4) { P.m(cx - bw + 1, by + 4, 2, 2, PAL.redL); }

  // main gun at nose
  const lv = cfg.mainLv || 1, ny = top;
  if (cfg.main === 'repeater') {
    const n = lv < 3 ? 1 : 2;
    for (let i = 0; i < n; i++) { const dx = 1 + i * 2; P.m(cx - 1 - dx, ny - 3 + i, 1, 6, PAL.irL); P.m(cx - 1 - dx, ny + 1 + i, 1, 1, PAL.br); }
  } else if (cfg.main === 'scatter') {
    P.r(cx - 2, ny - 1, 4, 5, PAL.br); P.r(cx - 3, ny - 3, 6, 2, PAL.brL); P.r(cx - 1, ny - 3, 2, 1, '#1a0c08');
    if (lv >= 3) { P.m(cx - 6, ny + 2, 2, 3, PAL.br); P.m(cx - 6, ny + 1, 2, 1, PAL.brL); }
  } else if (cfg.main === 'cannon') {
    // steam lance: long barrel with copper coils and a glass emitter
    const bw = lv >= 3 ? 5 : 4, x = cx - bw / 2;
    P.r(x, ny - 6, bw, 10, PAL.ir); for (let y = ny - 4; y < ny + 3; y += 2) P.r(x, y, bw, 1, PAL.cu);
    P.r(x + 1, ny - 7, bw - 2, 2, PAL.glassL);
  } else if (cfg.main === 'tesla') {
    for (let y = ny - 2; y < ny + 4; y++) P.r(cx - 2, y, 4, 1, (y & 1) ? PAL.cu : PAL.brL);
    P.e(cx, ny - 3, 2.2, 2.2, PAL.glassL);
    if (lv >= 3) { P.m(cx - 6, ny + 2, 2, 4, PAL.cu); P.me(cx - 5, ny + 1, 1.2, 1.2, PAL.glassL); }
  }

  if (cfg.main === 'saw') {
    // sawblade cradle: two prongs holding a toothed disc
    P.m(cx - 5, ny - 2, 1, 6, PAL.br); P.r(cx - 5, ny + 3, 10, 1, PAL.brD);
    P.e(cx, ny - 1, 3.4, 3.4, PAL.irH); P.e(cx, ny - 1, 1.6, 1.6, lv >= 3 ? PAL.glow : PAL.br);
  }

  // wing guns
  if (wingM && cfg.wing && cfg.wing !== 'none') {
    const [mx, my] = wingM;
    if (cfg.wing === 'gatling') { P.m(mx - 1.5, my - 7, 3, 8, PAL.ir); P.m(mx - 1.5, my - 8, 1, 3, PAL.irH); P.m(mx + 0.5, my - 8, 1, 3, PAL.irH); }
    else if (cfg.wing === 'rockets') { P.m(mx - 2, my - 6, 4, 7, PAL.irL); P.m(mx - 2, my - 7, 2, 2, PAL.red); P.m(mx, my - 7, 2, 2, PAL.red); }
    else if (cfg.wing === 'flak') { P.me(mx, my - 2, 3, 3, PAL.br); P.me(mx, my - 2, 1.6, 1.6, PAL.brD); P.m(mx - 3, my - 3, 6, 1, PAL.irH); }
    else if (cfg.wing === 'dynamo') { for (let y = my - 6; y < my + 1; y++) P.m(mx - 2, y, 4, 1, y & 1 ? PAL.cu : PAL.brL); P.me(mx, my - 7, 1.8, 1.8, PAL.glassL); }
    else if (cfg.wing === 'cog') { P.me(mx, my - 3, 2.6, 2.6, '#9aa4b4'); P.me(mx, my - 3, 1, 1, '#6ad8ff'); }
  }

  finish(c, { tex: true });
  const p = pack(c);
  p.nose = { x: 0, y: top - 4 - H / 2 };
  p.wings = wingM ? [{ x: wingM[0] - W / 2, y: wingM[1] - 8 - H / 2 }, { x: W / 2 - wingM[0], y: wingM[1] - 8 - H / 2 }] : [];
  p.stacks = cfg.engine === 'twin' ? [{ x: -2.5, y: stackY - H / 2 }, { x: 2.5, y: stackY - H / 2 }] : [{ x: 0, y: stackY - H / 2 }];
  p.tail = { x: 0, y: tailY - H / 2 };
  return p;
}
function buildShip(cfg) { return [shipFrame(cfg, 0), shipFrame(cfg, 1)]; }

// ---------------- DRAGONS ----------------
function dragonArt(P, pal, f, gearWings) {
  const [d, b, l, eye] = pal;
  if (f === 0) {
    P.mpoly([13, 9, 1, 4, 3, 9, 1, 13, 5, 13, 11, 14], b);
    P.mln(13, 9, 1, 4, d, 0.7); P.mln(11, 11, 1, 13, d, 0.5); P.mln(11.5, 10, 3, 9, d, 0.5);
  } else {
    P.mpoly([13, 9, 5, 1, 6, 7, 5, 12, 8, 13, 11, 14], b);
    P.mln(13, 9, 5, 1, d, 0.7); P.mln(11, 11, 5, 12, d, 0.5); P.mln(11.5, 10, 6, 7, d, 0.5);
  }
  if (gearWings) { P.me(f ? 7 : 5, f ? 6 : 8, 1.6, 1.6, PAL.brL); P.me(f ? 7 : 5, f ? 6 : 8, 0.7, 0.7, PAL.brD); }
  P.poly([11.6, 9, 14.4, 9, 13.6, 4, 15, 1.2, 12.6, 2.4, 12.6, 5], d);
  P.e(13, 11, 3.2, 5, b); P.e(13, 12, 1.6, 3.4, l);
  P.e(13, 16.4, 2, 2, b);
  P.e(13, 19, 3, 2.6, b); P.e(13, 21, 1.8, 1.4, l);
  P.m(10.8, 18, 1.1, 1.1, eye);
  P.mln(11.6, 17.5, 10.2, 15.2, PAL.bone, 0.7);
}

// ---------------- ALL OTHER SPRITES ----------------
function buildSprites() {
  const S = {};
  // gyro: brass rotor-drone
  S.gyro = [0, 1].map(f => spr(20, 20, P => {
    P.e(10, 10, 6, 6, PAL.br); P.e(10, 10, 4, 4, PAL.brD); P.e(10, 11, 1.6, 1.6, PAL.redL);
    if (f === 0) { P.ln(2, 10, 18, 10, PAL.irL); P.ln(10, 2, 10, 18, PAL.irL); }
    else { P.ln(4, 4, 16, 16, PAL.irL); P.ln(16, 4, 4, 16, PAL.irL); }
    P.e(10, 10, 1, 1, PAL.brH);
  }));
  // hornet: iron dive drone
  S.hornet = [spr(18, 22, P => {
    P.mpoly([9, 5, 3, 7, 2, 13, 9, 11], '#9ac8c0');
    P.e(9, 10, 3.5, 7, PAL.ir); P.e(8, 8, 1.2, 4, PAL.irL);
    P.poly([6, 15, 12, 15, 9, 21], PAL.br);
    P.e(9, 3, 2, 1.5, PAL.glow); P.r(8, 13, 2, 2, PAL.redL);
  })];
  // wyrmling (green) & drake (red)
  const WY = ['#1c4420', '#3c7a2c', '#86b84a', '#ffe040'];
  const DR = ['#3c0810', '#8c1a22', '#e8743a', '#ffe040'];
  S.wyrm = [0, 1].map(f => spr(26, 24, P => dragonArt(P, WY, f), { tex: true }));
  S.drake = [0, 1].map(f => spr(42, 39, P => dragonArt(P, DR, f), { tex: true }, 1.6));
  // gunship: twin-engine iron bomber
  S.gunship = [0, 1].map(f => spr(34, 30, P => {
    P.r(6, 11, 22, 5, PAL.irD);
    P.me(8, 14, 4.5, 10, PAL.ir); P.me(7, 12, 1.4, 6, PAL.irL);
    P.me(8, 5, 3.4, 2, PAL.irD); P.me(8, 5, 2, 1, f ? PAL.glowL : PAL.glow);
    P.me(8, 24, 1.6, 1.6, PAL.br);
    P.e(17, 15, 4, 12, PAL.br); P.e(16, 13, 1.4, 8, PAL.brL);
    P.e(17, 21, 2, 2.6, PAL.glass); P.r(16, 26, 2, 3, PAL.irD);
    P.m(12, 12, 1, 1, PAL.irH);
  }, { tex: true }));
  // zeppelin
  S.zeppelin = [0, 1].map(f => spr(38, 64, P => {
    P.mpoly([19, 8, 5, 2, 6, 12, 15, 15], '#5a3a2a');
    P.e(19, 32, 15, 28, '#7a6a52'); P.e(19, 32, 10, 27, '#8e7e60'); P.e(19, 32, 4.5, 26, '#a49272');
    for (let y = 10; y <= 54; y += 6) { const hw = 15 * Math.sqrt(Math.max(0, 1 - ((y - 32) / 28) ** 2)); P.r(19 - hw, y, hw * 2, 1, '#4a3e30'); }
    P.r(14, 25, 10, 14, PAL.br); P.r(15, 26, 8, 12, PAL.brD);
    for (let y = 28; y < 37; y += 3) P.m(16, y, 1, 1, PAL.glowL);
    P.m(1, 30, 5, 3, PAL.ir); P.m(1, 40, 5, 3, PAL.ir);
    P.r(f ? 13 : 15, 3, f ? 12 : 8, 1, '#c8ccd4'); P.r(18, 2, 2, 3, PAL.brL);
  }, { tex: true }));
  // ground: strider mech & bunker (turret drawn live)
  S.strider = [0, 1].map(f => spr(24, 24, P => {
    const a = f ? 2 : 0;
    P.mln(9, 9, 4, 4 + a, PAL.ir, 2); P.mln(9, 15, 4, 20 - a, PAL.ir, 2);
    P.m(2, 2 + a, 5, 3, PAL.irD); P.m(2, 19 - a, 5, 3, PAL.irD);
    P.r(6, 6, 12, 12, PAL.cu); P.r(7, 7, 10, 10, PAL.cuD); P.r(7, 7, 10, 1, PAL.cuL);
    P.e(12, 12, 4, 4, PAL.ir); P.e(12, 12, 2, 2, PAL.irD);
  }));
  S.bunker = [spr(22, 22, P => {
    P.e(11, 11, 9.5, 9.5, '#7a7268'); P.e(11, 11, 7.5, 7.5, '#5e5852');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.r(11 + Math.cos(a) * 8.5 - 0.5, 11 + Math.sin(a) * 8.5 - 0.5, 1, 1, '#b4aca0'); }
    P.e(11, 11, 4, 4, PAL.ir); P.e(11, 11, 2, 2, PAL.irD);
  })];
  // shield golem: brass brute behind a shield that is drawn separately so it can turn
  S.golem = [0, 1].map(f => spr(30, 30, P => {
    P.m(5, 6 + f, 5, 9, PAL.irD); P.m(6, 7 + f, 3, 7, PAL.ir);
    P.e(15, 13, 9, 9, PAL.cu); P.e(15, 12, 7, 7, PAL.cuL); P.e(15, 13, 4, 4, PAL.cuD); P.e(15, 13, 1.6, 1.6, PAL.redL);
    P.r(9, 4, 12, 3, PAL.irD); P.m(11, 3, 2, 2, PAL.glowL);
  }, { tex: true }));
  S.gshield = spr(36, 12, P => { P.g.lineWidth = 4; P.g.strokeStyle = PAL.br; P.g.beginPath(); P.g.arc(18, -10, 19, 0.35, Math.PI - 0.35); P.g.stroke(); P.g.lineWidth = 1.5; P.g.strokeStyle = PAL.brH; P.g.beginPath(); P.g.arc(18, -10, 18, 0.5, Math.PI - 0.5); P.g.stroke(); }, { bevel: false });
  // lancer wyvern
  S.lancer = [0, 1].map(f => spr(36, 33, P => dragonArt(P, ['#0c2a30', '#1e6a70', '#7ad8c8', '#ffe040'], f), { tex: true }, 1.38));
  // elites: gilded courier, bolt-on plates
  S.gilded = [0, 1].map(f => spr(20, 20, P => { P.e(10, 10, 6, 6, '#ffd84a'); P.e(10, 10, 4, 4, '#b08a10'); P.e(10, 11, 1.6, 1.6, '#ffffff'); if (f === 0) { P.ln(2, 10, 18, 10, '#fff4b0'); P.ln(10, 2, 10, 18, '#fff4b0'); } else { P.ln(4, 4, 16, 16, '#fff4b0'); P.ln(16, 4, 4, 16, '#fff4b0'); } }));
  S.plate = spr(36, 32, P => { P.m(3, 8, 6, 16, PAL.irL); P.m(4, 9, 4, 14, PAL.ir); P.r(12, 1, 12, 5, PAL.irL); P.r(13, 2, 10, 3, PAL.ir); P.m(5, 11, 1, 1, PAL.irH); P.m(5, 19, 1, 1, PAL.irH); }, { bevel: false });
  S.plateS = spr(22, 20, P => { P.m(1, 4, 4, 11, PAL.irL); P.m(2, 5, 2, 9, PAL.ir); P.r(7, 1, 8, 3, PAL.irL); }, { bevel: false });
  // Iron Leviathan: hull plus parts
  S.leviathan = [spr(120, 80, P => {
    P.poly([60, 2, 96, 14, 112, 40, 96, 70, 60, 78, 24, 70, 8, 40, 24, 14], '#3a3a46');
    P.poly([60, 6, 92, 17, 106, 40, 92, 66, 60, 74, 28, 66, 14, 40, 28, 17], PAL.ir);
    for (let y = 14; y < 72; y += 6) P.r(20, y, 80, 1, PAL.irD);
    P.e(60, 40, 16, 16, PAL.irD); P.r(56, 4, 8, 10, PAL.br);
    P.m(30, 22, 10, 4, PAL.irL); P.m(26, 52, 12, 4, PAL.irL);
  }, { tex: true })];
  S.levCore = [0, 1].map(f => spr(22, 22, P => { P.e(11, 11, 10, 10, PAL.br); P.e(11, 11, 7, 7, '#5a0a0a'); P.e(11, 11, f ? 5 : 4, f ? 5 : 4, PAL.redL); P.e(10, 10, 1.6, 1.6, '#ffffff'); }));
  S.levEng = [0, 1].map(f => spr(20, 26, P => { P.e(10, 12, 8, 11, PAL.irD); P.e(10, 11, 6, 9, PAL.ir); P.r(f ? 2 : 4, 1, f ? 16 : 12, 2, '#c8ccd4'); P.r(6, 21, 8, 4, PAL.glow); }));
  S.levTur = spr(16, 16, P => { P.e(8, 8, 7, 7, PAL.brD); P.e(8, 8, 5.6, 5.6, PAL.ir); P.e(6.5, 6.5, 1.8, 1.8, PAL.irH); });
  S.saw = [0, 1].map(f => spr(19, 19, P => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f * 0.3; P.poly([9.5 + Math.cos(a) * 5.5, 9.5 + Math.sin(a) * 5.5, 9.5 + Math.cos(a + 0.2) * 9, 9.5 + Math.sin(a + 0.2) * 9, 9.5 + Math.cos(a + 0.5) * 5.5, 9.5 + Math.sin(a + 0.5) * 5.5], PAL.irH); } P.e(9.5, 9.5, 6, 6, PAL.irL); P.e(9.5, 9.5, 2.8, 2.8, PAL.br); P.e(9.5, 9.5, 1.1, 1.1, PAL.irD); }));
  // soft light, pre-rendered so explosions stay cheap on phones
  S.glow = mk(64, 64); { const g = S.glow.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,170,80,1)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  S.glowB = mk(64, 64); { const g = S.glowB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(140,225,255,1)'); gr.addColorStop(1, 'rgba(40,120,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  S.vig = mk(68, 120); { const g = S.vig.getContext('2d'), gr = g.createRadialGradient(34, 60, 34, 34, 60, 76); gr.addColorStop(0, 'rgba(190,10,10,0)'); gr.addColorStop(1, 'rgba(210,10,10,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 68, 120); }
  // bosses
  S.colossus = [0, 1].map(f => spr(92, 72, P => {
    P.me(30, 9, 5, 5, PAL.br); P.me(30, 9, 3, 3, '#1a0c08'); P.me(38, 7, 4, 4, PAL.br); P.me(38, 7, 2.2, 2.2, '#1a0c08');
    P.me(16, 30, 13, 15, PAL.ir); P.me(13, 26, 5, 8, PAL.irL);
    P.m(9, 40, 13, 24, PAL.irD); P.m(10, 40, 11, 22, PAL.ir); P.m(11, 59, 9, 6, PAL.br); P.m(13, 64, 5, 3, '#100808');
    for (let y = 44; y < 58; y += 4) P.m(10, y, 11, 1, PAL.irD);
    P.poly([30, 12, 62, 12, 70, 30, 62, 56, 30, 56, 22, 30], PAL.br);
    P.poly([34, 16, 58, 16, 64, 30, 58, 51, 34, 51, 28, 30], PAL.brD);
    P.e(46, 30, 8, 8, PAL.brL); P.e(46, 30, 5, 5, PAL.brD); P.e(46, 30, 2, 2, PAL.brL);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (f ? 0.39 : 0); P.r(46 + Math.cos(a) * 9 - 1, 30 + Math.sin(a) * 9 - 1, 2, 2, PAL.brL); }
    P.e(46, 55, 10, 8, PAL.ir); P.r(38, 54, 16, 3, '#300808'); P.e(46, 55.5, f ? 4 : 3, 1.6, PAL.redL);
    P.m(26, 20, 2, 2, PAL.irH); P.m(26, 40, 2, 2, PAL.irH);
  }, { tex: true }));
  const ELD = ['#1a0a28', '#4c2272', '#a06ad8', '#ff4a3a'];
  const CLK = ['#5a3810', '#a8762a', '#f0c860', '#7af0ff'];
  S.elder = [0, 1].map(f => spr(104, 94, P => dragonArt(P, ELD, f), { tex: true }, 4));
  S.clockwyrm = [0, 1].map(f => spr(104, 94, P => dragonArt(P, CLK, f, true), { tex: true }, 4));

  // projectiles
  S.orb = spr(7, 7, P => { P.e(3.5, 3.5, 2.6, 2.6, PAL.glow); P.e(3.2, 3.2, 1.2, 1.2, PAL.glowL); }, { ol: '#6a1808', bevel: false });
  S.big = spr(11, 11, P => { P.e(5.5, 5.5, 4.4, 4.4, PAL.redL); P.e(5, 5, 2.4, 2.4, PAL.glowL); }, { ol: '#5a0808', bevel: false });
  S.fire = [0, 1].map(f => spr(9, 9, P => { P.e(4.5, 4.5, f ? 3.6 : 3.1, f ? 3.1 : 3.6, '#ff5a10'); P.e(4.5, 4.5, 1.8, 1.8, PAL.glowL); }, { ol: '#7a1404', bevel: false }));
  S.bolt = spr(8, 8, P => { P.e(4, 4, 3, 3, PAL.purL); P.e(4, 4, 1.4, 1.4, '#ffffff'); }, { ol: PAL.purD, bevel: false });
  // enemy projectiles (larger, each family with its own shape and colour)
  S.e_orb = spr(11, 11, P => { P.e(5.5, 5.5, 4.2, 4.2, '#ff8a1a'); P.e(5.5, 5.5, 2.8, 2.8, PAL.glow); P.e(4.8, 4.8, 1.4, 1.4, PAL.glowL); }, { ol: '#5a1404', bevel: false });
  S.e_rivet = spr(7, 13, P => { P.e(3.5, 7.5, 2.4, 4.6, '#ffd890'); P.r(2, 2, 3, 3, PAL.irH); P.e(3.5, 8, 1.1, 2.6, '#ffffff'); }, { ol: '#2a0c02', bevel: false });
  S.e_cog = [0, 1, 2].map(f => spr(15, 15, P => {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + f * 0.26; P.r(7.5 + Math.cos(a) * 5.6 - 1.2, 7.5 + Math.sin(a) * 5.6 - 1.2, 2.4, 2.4, PAL.brL); }
    P.e(7.5, 7.5, 5, 5, PAL.br); P.e(7.5, 7.5, 3, 3, '#ffe070'); P.e(7.5, 7.5, 1.3, 1.3, '#3a1a08');
  }, { ol: '#4a2408', bevel: false }));
  S.e_big = [0, 1].map(f => spr(15, 15, P => { P.e(7.5, 7.5, 6, 6, '#c01818'); P.e(7.5, 7.5, f ? 4.4 : 4, f ? 4.4 : 4, PAL.redL); P.e(6.8, 6.8, 2.2, 2.2, '#fff0c0'); }, { ol: '#3a0404', bevel: false }));
  S.e_fire = [0, 1].map(f => spr(13, 13, P => { P.e(6.5, 6.5, f ? 5 : 4.4, f ? 4.4 : 5, '#e83a08'); P.e(6.5, 6.5, 3.4, 3.4, '#ff8a20'); P.e(6.5, 6.5, 1.8, 1.8, PAL.glowL); }, { ol: '#5a0c02', bevel: false }));
  S.e_ember = [0, 1].map(f => spr(9, 9, P => { P.e(4.5, 4.5, f ? 3.4 : 2.8, f ? 2.8 : 3.4, '#ff7a18'); P.e(4.5, 4.5, 1.4, 1.4, '#fff8b0'); }, { ol: '#6a1a04', bevel: false }));
  S.e_bolt = [0, 1].map(f => spr(13, 13, P => { P.e(6.5, 6.5, 4.6, 4.6, PAL.pur); P.e(6.5, 6.5, 3.2, 3.2, PAL.purL); P.e(6.5, 6.5, f ? 1.8 : 1.2, f ? 1.8 : 1.2, '#ffffff'); if (f) { P.r(6, 0.5, 1, 2, PAL.purL); P.r(6, 10.5, 1, 2, PAL.purL); } else { P.r(0.5, 6, 2, 1, PAL.purL); P.r(10.5, 6, 2, 1, PAL.purL); } }, { ol: PAL.purD, bevel: false }));
  S.slug = spr(4, 7, P => { P.r(1, 1, 2, 5, PAL.brH); P.r(1, 4, 2, 2, PAL.br); }, { ol: '#5a3a10', bevel: false });
  S.slugP = spr(4, 8, P => { P.r(1, 1, 2, 6, '#ffffff'); P.r(1, 5, 2, 2, '#ffe870'); }, { ol: '#a05a10', bevel: false });
  S.drone = [0, 1].map(f => spr(11, 11, P => { P.e(5.5, 6, 3.6, 3.6, PAL.br); P.e(5.5, 6, 2, 2, PAL.brL); P.e(5.5, 6, 0.9, 0.9, PAL.glassL); P.r(f ? 1 : 3, 1, f ? 9 : 5, 1, '#e8e8f0'); }));
  S.pcog = [0, 1, 2].map(f => spr(15, 15, P => {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + f * 0.26; P.r(7.5 + Math.cos(a) * 5.6 - 1.2, 7.5 + Math.sin(a) * 5.6 - 1.2, 2.4, 2.4, '#9aa4b4'); }
    P.e(7.5, 7.5, 5, 5, '#c8d0dc'); P.e(7.5, 7.5, 2.6, 2.6, '#6ad8ff'); P.e(7.5, 7.5, 1.1, 1.1, '#1a1e28');
  }, { ol: '#1a1e28', bevel: false }));
  S.pellet = spr(4, 4, P => P.r(1, 1, 2, 2, '#ffe8a0'), { ol: '#6a3a10', bevel: false });
  S.shell = spr(7, 10, P => { P.e(3.5, 4, 2.2, 3, PAL.irH); P.r(1.5, 5, 4, 3, PAL.br); }, { bevel: false });
  S.rocket = spr(5, 10, P => { P.r(1, 2, 3, 6, PAL.irH); P.r(1, 1, 3, 2, PAL.red); P.r(1.5, 8, 2, 1, PAL.glow); }, { bevel: false });
  S.frag = spr(3, 3, P => P.r(1, 1, 1, 1, PAL.glowL), { ol: '#7a3a08', bevel: false });

  // pickups
  S.gear = [0, 1, 2].map(f => spr(11, 11, P => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + f * 0.35; P.r(5.5 + Math.cos(a) * 3.8 - 1, 5.5 + Math.sin(a) * 3.8 - 1, 2, 2, '#9aa4b4'); }
    P.e(5.5, 5.5, 3.2, 3.2, '#d8e0ea'); P.e(5.5, 5.5, 1.2, 1.2, '#4a5262');
  }, { ol: '#1a1e28' }));   // steel scrap: reads apart from orange enemy shots
  S.repair = [spr(13, 13, P => { P.e(6.5, 6.5, 5.5, 5.5, PAL.br); P.r(5, 3, 3, 7, PAL.redL); P.r(3, 5, 7, 3, PAL.redL); })];
  S.bombP = [spr(13, 13, P => { P.e(6.5, 7, 4.6, 4.6, '#2a2a34'); P.r(2, 6, 9, 2, PAL.br); P.r(6, 1, 2, 3, PAL.brL); P.r(7, 0.5, 2, 1, PAL.glowL); })];
  S.bombIcon = spr(16, 16, P => { P.e(8, 9, 5.6, 5.6, '#2a2a34'); P.e(6.5, 7.5, 1.6, 1.6, '#6a6a7a'); P.r(2.5, 8, 11, 2, PAL.br); P.r(7, 1.5, 2, 3, PAL.brL); P.r(8.5, 1, 2, 1, PAL.glowL); });

  // trees per theme
  S.tree = {};
  S.puffs = [];
  // clouds
  S.clouds = [0, 1, 2].map(k => spr(64, 36, P => {
    let s = 99 + k * 31; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) { const x = 12 + R() * 40, y = 12 + R() * 12, r = 6 + R() * 8; P.e(x, y + 2, r, r * 0.8, '#c8d0dc'); }
    for (let i = 0; i < 9; i++) { const x = 12 + R() * 40, y = 10 + R() * 10, r = 5 + R() * 7; P.e(x, y, r, r * 0.8, '#ffffff'); }
  }, { outline: false, bevel: false }));

  // explosion animation
  S.exp = buildExplosion();
  return S;
}

function buildExplosion() {
  const frames = [], N = 11, Z = 40;
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const blobs = []; for (let i = 0; i < 8; i++) blobs.push({ a: R() * 6.283, d: R(), r: 0.45 + R() * 0.55 });
  for (let f = 0; f < N; f++) {
    const p = f / (N - 1), c = mk(Z, Z), P = painter(c);
    const Rr = 4 + 13 * Math.sqrt(p);
    const cols = p < 0.12 ? ['#ffffff', '#fff8c0'] : p < 0.4 ? ['#ff9a20', '#ffe870'] : p < 0.7 ? ['#c83a10', '#ff9a30'] : ['#3a2a28', '#5a443a'];
    const shrink = p > 0.7 ? 1 - (p - 0.7) * 1.8 : 1;
    for (const b of blobs) {
      const x = Z / 2 + Math.cos(b.a) * b.d * Rr * 0.75, y = Z / 2 + Math.sin(b.a) * b.d * Rr * 0.75, r = Rr * b.r * shrink;
      P.e(x, y, r, r, cols[0]); P.e(x - r * 0.25, y - r * 0.25, r * 0.55, r * 0.55, cols[1]);
    }
    finish(c, { ol: p < 0.7 ? '#6a1408' : '#1a1210', bevel: false });
    frames.push(c);
  }
  return frames;
}
