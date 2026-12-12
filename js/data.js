'use strict';
// ---- Game data: weapons, armour, engines, hulls, enemies ----

const MAINS = {
  repeater: { name: 'Brass Repeater', desc: 'Rapid twin slugs. Upgrades add barrels.', price: 0, req: 1, up: 280,
    rate: l => 0.115 - 0.007 * l, dmg: l => 4 + 1.3 * l },
  scatter: { name: 'Blunderbuss', desc: 'A roaring fan of grapeshot. Deadly up close.', price: 450, req: 2, up: 230,
    rate: l => 0.26 - 0.012 * l, dmg: l => 3.2 + 0.9 * l },
  cannon: { name: 'Steam Cannon', desc: 'Slow, heavy shells that pierce and burst.', price: 1200, req: 4, up: 330,
    rate: l => 0.46 - 0.025 * l, dmg: l => 22 + 8 * l },
  tesla: { name: 'Tesla Coil', desc: 'Lightning leaps between foes. Never misses.', price: 2400, req: 6, up: 460,
    rate: l => 0.17 - 0.008 * l, dmg: l => 10 + 4 * l },
};

const WINGS = {
  none: { name: 'Bare Spars', desc: 'No wing armament.', price: 0, req: 1 },
  gatling: { name: 'Gatling Pods', desc: 'Rotary guns that hose the flanks.', price: 600, req: 3, up: 200,
    rate: l => 0.085 - 0.004 * l, dmg: l => 2.2 + 0.8 * l },
  rockets: { name: 'Seeker Rockets', desc: 'Clockwork-guided rockets hunt their prey.', price: 900, req: 3, up: 260,
    rate: l => 0.95 - 0.07 * l, dmg: l => 14 + 6 * l },
  flak: { name: 'Flak Mortars', desc: 'Shells burst into clouds of shrapnel.', price: 1500, req: 5, up: 340,
    rate: l => 0.85 - 0.05 * l, dmg: l => 6 + 2.5 * l },
};

const ARMORS = {
  canvas: { name: 'Tarred Canvas', desc: 'Light and quick. Stops very little.', price: 0, req: 1, dr: 0, spd: 1.1, hp: 0 },
  iron: { name: 'Riveted Iron', desc: 'Cheap, heavy, dependable.', price: 700, req: 2, dr: 0.18, spd: 0.95, hp: 25 },
  brass: { name: 'Brass Plate', desc: 'Polished plate with balanced weight.', price: 1900, req: 5, dr: 0.3, spd: 1.0, hp: 45 },
  scale: { name: 'Dragonscale', desc: 'Forged from wyrm hide. Light as silk.', price: 4500, req: 9, dr: 0.42, spd: 1.08, hp: 70 },
};

const ENGINES = {
  coal: { name: 'Coal Boiler', desc: 'One stack of honest steam.', price: 0, req: 1, spd: 1, regen: 0 },
  twin: { name: 'Twin Boilers', desc: 'Double the pressure: faster, and slowly mends the shield.', price: 950, req: 4, spd: 1.2, regen: 0.4 },
  aether: { name: 'Aether Turbine', desc: 'A glowing core. Faster, and slowly mends the shield.', price: 3400, req: 8, spd: 1.32, regen: 1.2 },
};

const HULLS = [
  { name: 'Cinder Skiff', lvl: 1 },
  { name: 'Brass Corvette', lvl: 3 },
  { name: 'Iron Frigate', lvl: 7 },
  { name: 'Crimson Dreadnought', lvl: 12 },
];

// player hitbox per hull tier: body-shaped oval [half-width, half-height] covering fuselage and inner wings
const HITBOX = [[6, 10], [7, 11], [9, 13], [10, 14]];
const tierFor = l => (l >= 12 ? 4 : l >= 7 ? 3 : l >= 3 ? 2 : 1);
const xpNeed = l => Math.round(110 * Math.pow(l, 1.7));
const bombPrice = stage => 100 + 30 * stage;
const bombCap = tier => 2 + tier;
const WAVES = 5;

// Weapon levels 1-5 are normal upgrades; 6-8 are Masterwork levels, unlocked on the tier-4 hull.
// Masterwork keeps the level-5 fire rate and adds +12% damage per level.
const maxLvFor = tier => (tier >= 4 ? 8 : 5);
const upCost = (it, lv) => Math.round(lv < 5 ? it.up * lv : it.up * lv * 1.5);
const wDmg = (it, lv) => (lv <= 5 ? it.dmg(lv) : it.dmg(5) * (1 + 0.12 * (lv - 5)));
const wRate = (it, lv) => it.rate(Math.min(5, lv));

// Reinforced frame: +10 shield per rank, 800 scrap x rank, 10 ranks.
const REINF_MAX = 10, reinfCost = r => 800 * r;

// Difficulty modes built around Normal.
const DIFFS = {
  easy: { name: 'Easy', dmg: 0.7, bs: 0.9, fire: 0.8, salv: 0.8, scrap: 1, extra: 0, bombDrop: 1 },
  normal: { name: 'Normal', dmg: 1, bs: 1, fire: 1, salv: 0.6, scrap: 1, extra: 0, bombDrop: 1 },
  hard: { name: 'Hard', dmg: 1.25, bs: 1.1, fire: 1.25, salv: 0.4, scrap: 1.25, extra: 1, bombDrop: 0.5 },
};

const ETYPES = {
  gyro: { hp: 12, rx: 7, ry: 7, scrap: 4, xp: 5, fire: 2.6 },
  hornet: { hp: 9, rx: 6, ry: 8, scrap: 5, xp: 5, fire: 0 },
  wyrm: { hp: 26, rx: 10, ry: 9, scrap: 9, xp: 10, fire: 2.2 },
  drake: { hp: 150, rx: 17, ry: 14, scrap: 35, xp: 45, fire: 2.2 },
  gunship: { hp: 95, rx: 14, ry: 12, scrap: 25, xp: 32, fire: 2.1 },
  zeppelin: { hp: 420, rx: 15, ry: 28, scrap: 80, xp: 100, fire: 2.8 },
  strider: { hp: 50, rx: 9, ry: 9, scrap: 15, xp: 18, fire: 1.9, ground: 1 },
  bunker: { hp: 70, rx: 9, ry: 9, scrap: 14, xp: 16, fire: 2.5, ground: 1 },
  colossus: { hp: 1700, rx: 38, ry: 26, scrap: 450, xp: 400, boss: 1 },
  elder: { hp: 1600, rx: 34, ry: 24, scrap: 450, xp: 400, boss: 1 },
  clockwyrm: { hp: 1900, rx: 34, ry: 24, scrap: 500, xp: 450, boss: 1 },
};
const BOSS_NAMES = { colossus: 'BRASS COLOSSUS', elder: 'ELDER WYRM', clockwyrm: 'CLOCKWORK DRAGON' };
const BOSS_ORDER = ['colossus', 'elder', 'clockwyrm'];
