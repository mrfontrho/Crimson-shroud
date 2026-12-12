'use strict';
// ---- Procedural scrolling terrain: value-noise islands, relief shading, trees, steam-works ----

const THEMES = [
  { name: 'Rustlands', deep: [22, 72, 82], water: [34, 104, 112], shal: [52, 132, 136], shore: [150, 110, 90],
    landD: [98, 54, 40], land: [128, 72, 56], landL: [156, 98, 76], cliff: [186, 132, 104],
    vegD: [24, 64, 26], veg: [40, 94, 36], vegL: [86, 134, 52], tree: ['#1e4a1e', '#2e6a2a', '#5a9a3a'], kind: 'round' },
  { name: 'Ember Peaks', deep: [110, 18, 6], water: [190, 52, 10], shal: [244, 124, 24], shore: [44, 32, 30],
    landD: [32, 28, 34], land: [54, 48, 56], landL: [76, 70, 78], cliff: [104, 96, 104],
    vegD: [50, 34, 28], veg: [76, 50, 36], vegL: [120, 74, 40], tree: ['#1a1416', '#3a2c2c', '#5a4440'], kind: 'spire' },
  { name: 'Frostspire', deep: [24, 46, 96], water: [40, 78, 140], shal: [90, 140, 190], shore: [228, 240, 250],
    landD: [150, 168, 190], land: [196, 210, 226], landL: [224, 234, 244], cliff: [250, 252, 255],
    vegD: [24, 56, 52], veg: [36, 80, 70], vegL: [70, 110, 96], tree: ['#122e2a', '#1e4a44', '#3a6e64'], kind: 'pine' },
  { name: 'Verdant Mire', deep: [26, 56, 40], water: [40, 84, 58], shal: [64, 112, 70], shore: [120, 110, 60],
    landD: [60, 80, 30], land: [84, 110, 40], landL: [112, 140, 56], cliff: [150, 170, 80],
    vegD: [20, 50, 20], veg: [34, 76, 28], vegL: [70, 120, 40], tree: ['#123612', '#1c4a1c', '#3c7a2c'], kind: 'round' },
];

function hash2(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { let t = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { t += a * vnoise(x * f, y * f, s + i * 17); f *= 2; a *= 0.5; } return t / 0.9375; }

const CH = 256, TW = 270;

class Terrain {
  constructor(seed, theme) { this.seed = seed; this.th = theme; this.cache = new Map(); }
  h(x, Y) { return fbm(x / 95, Y / 95, this.seed) * 0.82 + 0.18 * vnoise(x / 26, Y / 26, this.seed + 7); }
  veg(x, Y) { return fbm(x / 38, Y / 38, this.seed + 99); }
  isLand(x, Y) { return this.h(x, Y) > 0.52; }
  chunk(k) { let c = this.cache.get(k); if (!c) { c = this.gen(k); this.cache.set(k, c); } return c; }
  // generate at most one chunk ahead per frame to avoid hitches
  prep(scroll, H) {
    const k = Math.floor((scroll + H) / CH) + 1;
    if (!this.cache.has(k)) this.chunk(k);
    const lo = Math.floor(scroll / CH) - 1;
    for (const key of this.cache.keys()) if (key < lo) this.cache.delete(key);
  }
  draw(ctx, scroll, H) {
    const k0 = Math.floor(scroll / CH), k1 = Math.floor((scroll + H) / CH);
    for (let k = k0; k <= k1; k++) ctx.drawImage(this.chunk(k), 0, Math.round(H - ((k + 1) * CH - scroll)));
  }
  gen(k) {
    const th = this.th, c = mk(TW, CH), g = c.getContext('2d');
    const gw = TW / 2 + 2, gh = CH / 2 + 2, hv = new Float32Array(gw * gh), vv = new Float32Array(gw * gh);
    const top = (k + 1) * CH;
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const x = (gx - 1) * 2, Y = top - (gy - 1) * 2;
      hv[gy * gw + gx] = this.h(x, Y); vv[gy * gw + gx] = this.veg(x, Y);
    }
    const id = g.createImageData(TW, CH), d = id.data;
    for (let gy = 1; gy < gh - 1; gy++) for (let gx = 1; gx < gw - 1; gx++) {
      const i = gy * gw + gx, h = hv[i], dl = h - hv[i - gw - 1], v = vv[i];
      let col, rough = 1;
      if (h < 0.4) col = th.deep;
      else if (h < 0.47) col = th.water;
      else if (h < 0.505) col = th.shal;
      else if (h < 0.52) col = th.shore;
      else {
        if (dl > 0.014) col = th.cliff; else if (dl > 0.004) col = th.landL; else if (dl < -0.01) col = th.landD; else col = th.land;
        if (v > 0.57 && h > 0.54) col = v > 0.64 ? th.vegD : dl > 0.004 ? th.vegL : th.veg;
        rough = 1.6;
      }
      for (let oy = 0; oy < 2; oy++) for (let ox = 0; ox < 2; ox++) {
        const px = (gx - 1) * 2 + ox, py = (gy - 1) * 2 + oy;
        if (px >= TW || py >= CH) continue;
        const r = hash2(px, py + k * CH, 31);
        let f = 1;
        if (r < 0.1 * rough) f = 0.86; else if (r > 1 - 0.05 * rough) f = 1.1;
        const o = (py * TW + px) * 4;
        d[o] = Math.min(255, col[0] * f); d[o + 1] = Math.min(255, col[1] * f); d[o + 2] = Math.min(255, col[2] * f); d[o + 3] = 255;
      }
    }
    g.putImageData(id, 0, 0);

    // decorations from a seeded RNG
    let s = (hash2(k, 5, this.seed) * 2147483646 + 1) | 0;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const hAt = (x, y) => this.h(x, top - y), vAt = (x, y) => this.veg(x, top - y);
    // trees
    for (let i = 0; i < 70; i++) {
      const x = R() * TW, y = R() * CH;
      if (hAt(x, y) > 0.55 && vAt(x, y) > 0.55) this.tree(g, x, y, 2.5 + R() * 2.5);
    }
    // steam-works buildings
    const tries = 1 + (R() < 0.6 ? 1 : 0);
    for (let i = 0; i < tries; i++) {
      const x = 30 + R() * (TW - 60), y = 30 + R() * (CH - 60);
      if (hAt(x, y) > 0.57 && hAt(x - 16, y - 16) > 0.55 && hAt(x + 16, y + 16) > 0.55 && hAt(x + 16, y - 16) > 0.55 && hAt(x - 16, y + 16) > 0.55)
        this.building(g, x | 0, y | 0, Math.floor(R() * 4));
    }
    return c;
  }
  tree(g, x, y, r) {
    const [d, m, l] = this.th.tree, kind = this.th.kind;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(x + 2, y + 2, r, r * 0.8, 0, 0, 7); g.fill();
    if (kind === 'pine') {
      g.fillStyle = d; g.beginPath(); g.moveTo(x, y - r - 2); g.lineTo(x - r, y + r); g.lineTo(x + r, y + r); g.fill();
      g.fillStyle = m; g.beginPath(); g.moveTo(x, y - r - 1); g.lineTo(x - r + 2, y + r - 2); g.lineTo(x, y + r - 2); g.fill();
    } else if (kind === 'spire') {
      g.fillStyle = d; g.fillRect(x - 1, y - r, 3, r * 2);
      g.fillStyle = l; g.fillRect(x - 1, y - r, 1, r * 2 - 1);
    } else {
      g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = m; g.beginPath(); g.arc(x - 0.6, y - 0.6, r * 0.72, 0, 7); g.fill();
      g.fillStyle = l; g.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.5), 2, 1);
    }
  }
  building(g, x, y, type) {
    const sh = 'rgba(0,0,0,0.38)';
    if (type === 0) { // grid dome
      g.fillStyle = sh; g.beginPath(); g.arc(x + 6, y + 6, 15, 0, 7); g.fill();
      g.fillStyle = '#6a6e7a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
      g.fillStyle = '#a4a8b4'; g.beginPath(); g.arc(x - 1, y - 1, 13, 0, 7); g.fill();
      g.fillStyle = '#d4d8e2'; g.beginPath(); g.arc(x - 4, y - 4, 6, 0, 7); g.fill();
      g.strokeStyle = '#5a5e6a'; g.lineWidth = 1;
      for (let i = -12; i <= 12; i += 6) { g.beginPath(); g.moveTo(x + i + 0.5, y - Math.sqrt(196 - i * i)); g.lineTo(x + i + 0.5, y + Math.sqrt(196 - i * i)); g.stroke(); g.beginPath(); g.moveTo(x - Math.sqrt(196 - i * i), y + i + 0.5); g.lineTo(x + Math.sqrt(196 - i * i), y + i + 0.5); g.stroke(); }
    } else if (type === 1) { // grated hangar pad
      g.fillStyle = sh; g.fillRect(x - 10, y - 10, 28, 28);
      g.fillStyle = '#8a8c94'; g.fillRect(x - 14, y - 14, 28, 28);
      g.fillStyle = '#c4c6cc'; g.fillRect(x - 14, y - 14, 28, 2); g.fillRect(x - 14, y - 14, 2, 28);
      g.fillStyle = '#3a3030'; g.fillRect(x - 8, y - 8, 16, 16);
      g.fillStyle = '#6a5040'; for (let i = -7; i < 8; i += 3) g.fillRect(x + i, y - 8, 1, 16);
    } else if (type === 2) { // boiler tanks
      for (let i = 0; i < 3; i++) {
        const tx = x - 14 + i * 12;
        g.fillStyle = sh; g.beginPath(); g.arc(tx + 4, y + 4, 6, 0, 7); g.fill();
        g.fillStyle = '#7a5020'; g.beginPath(); g.arc(tx, y, 6, 0, 7); g.fill();
        g.fillStyle = '#c08a38'; g.beginPath(); g.arc(tx - 1, y - 1, 4, 0, 7); g.fill();
        g.fillStyle = '#1a0c08'; g.fillRect(tx - 1, y - 1, 2, 2);
      }
      g.fillStyle = '#5a5e6a'; g.fillRect(x - 20, y + 8, 40, 3);
    } else { // smokestack works
      g.fillStyle = sh; g.fillRect(x - 8, y - 4, 26, 18);
      g.fillStyle = '#6a3a2a'; g.fillRect(x - 12, y - 8, 24, 16);
      g.fillStyle = '#9a5a3a'; g.fillRect(x - 12, y - 8, 24, 2);
      g.fillStyle = '#2a1a14'; for (let i = -9; i < 10; i += 5) g.fillRect(x + i, y - 3, 2, 6);
      g.fillStyle = sh; g.beginPath(); g.arc(x + 16, y - 6, 5, 0, 7); g.fill();
      g.fillStyle = '#5a5e6a'; g.beginPath(); g.arc(x + 12, y - 10, 5, 0, 7); g.fill();
      g.fillStyle = '#1a1010'; g.beginPath(); g.arc(x + 12, y - 10, 2.5, 0, 7); g.fill();
    }
  }
}
