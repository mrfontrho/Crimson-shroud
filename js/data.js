'use strict';
// ---- Game data: weapons, armour, engines, hulls, enemies ----

// Weapon ids are kept from earlier versions so old saves carry over; names and behaviour are new.
// req = highest stage reached needed to buy. Levels 3 and 5 change how a weapon behaves, not just its numbers.
const MAINS = {
  repeater: { name: 'Pressure Repeater', desc: 'Hold your line and the stream tightens, fires faster and hits harder; weave and it sprays wide. Lv3: third barrel. Lv5: full-pressure slugs pierce.',
    price: 0, req: 1, up: 300, rate: l => 0.12 - 0.006 * l, dmg: l => 4 + 1.2 * l },
  scatter: { name: 'Grapeshot Blunderbuss', desc: 'Brutal up close, fizzles at range. Pellets shove small foes back and smash enemy shots (not heavy shells). Lv3: more pellets. Lv5: wider blast.',
    price: 700, req: 2, up: 270, rate: l => 0.34 - 0.014 * l, dmg: l => 9 + 2.5 * l },
  cannon: { name: 'Steam Lance', desc: 'Builds pressure, then fires a screen-tall piercing beam. A thin trickle while charging. Lv3: wider beam. Lv5: faster charge.',
    price: 1200, req: 3, up: 300, rate: l => 1.16 - 0.048 * l, dmg: l => 115 + 41 * l },
  saw: { name: 'Gyro Sawblade', desc: 'Throws a spinning blade that flies out, then homes back to wherever you are now: steer its return through the crowd. Catch it to throw again at once. Lv3: second blade. Lv5: blades cut down enemy shots.',
    price: 1700, req: 3, up: 310, rate: l => 0.5 - 0.02 * l, dmg: l => 62 + 6 * l },
  tesla: { name: 'Arc Coil', desc: 'Zaps every foe near your ship, harder the more are close. Near misses charge a chain-lightning discharge. Lv3: wider field. Lv5: bigger discharges.',
    price: 2400, req: 4, up: 330, rate: l => 0.17 - 0.006 * l, dmg: l => 18 + 7.7 * l },
};

const WINGS = {
  none: { name: 'Bare Spars', desc: 'No wing armament.', price: 0, req: 1 },
  gatling: { name: 'Gatling Turrets', desc: 'Swivelling pods that track the nearest foe on their side. Lv3: faster traverse. Lv5: twin barrels.',
    price: 900, req: 2, up: 240, rate: l => 0.11 - 0.005 * l, dmg: l => 6 + 1.9 * l },
  rockets: { name: 'Rocket Salvo', desc: 'Volleys of homing rockets that burst on impact. Great against crowds. Lv5: six-rocket salvos.',
    price: 1350, req: 3, up: 300, rate: l => 1.7 - 0.08 * l, dmg: l => 12 + 5 * l },
  flak: { name: 'Clockwork Drones', desc: 'Two drones trail your wake and copy your main gun at 22-38% power. Higher levels: stronger copies.',
    price: 2250, req: 4, up: 400, rate: l => 1, dmg: l => 0.18 + 0.04 * l },
  dynamo: { name: 'Storm Dynamo', desc: 'Flying fast winds up a charge. Stop, and lightning leaps from your nose through the nearest foes. Spare jumps strike the last foe again. Lv3: longer leaps. Lv5: strikes also clear nearby shots.',
    price: 1800, req: 3, up: 300, rate: l => 1.5 - 0.06 * l, dmg: l => 26 + 13 * l },
  cog: { name: 'Cog Shield', desc: 'A spinning cog orbits the hull, blocking shots and grinding foes. Lv3: two cogs. Lv5: three.',
    price: 1800, req: 3, up: 320, rate: l => 0.2, dmg: l => 5 + 2 * l },
};

const ARMORS = {
  canvas: { name: 'Tarred Canvas', desc: 'Light and quick. Stops very little.', price: 0, req: 1, dr: 0, spd: 1.1, hp: 0 },
  iron: { name: 'Riveted Iron', desc: 'Cheap, heavy, dependable.', price: 1050, req: 2, dr: 0.18, spd: 0.95, hp: 25 },
  brass: { name: 'Brass Plate', desc: 'Polished plate with balanced weight.', price: 2850, req: 4, dr: 0.3, spd: 1.0, hp: 45 },
  scale: { name: 'Dragonscale', desc: 'Forged from wyrm hide. Light as silk.', price: 6750, req: 6, dr: 0.42, spd: 1.08, hp: 70 },
};

const ENGINES = {
  coal: { name: 'Coal Boiler', desc: 'One stack of honest steam.', price: 0, req: 1, spd: 1, regen: 0 },
  twin: { name: 'Twin Boilers', desc: 'Double the pressure: faster, and slowly mends the shield.', price: 1400, req: 3, spd: 1.2, regen: 0.4 },
  aether: { name: 'Aether Turbine', desc: 'A glowing core. Faster, and slowly mends the shield.', price: 5100, req: 6, spd: 1.32, regen: 1.2 },
};

// Hulls are bought in the hangar (no XP levels). hp is shield added on top of the 80 base.
const HULLS = [
  { name: 'Cinder Skiff', price: 0, req: 1, hp: 0, note: 'A patched-up starter skiff.' },
  { name: 'Brass Corvette', price: 1500, req: 2, hp: 25, note: 'Adds wing mounts for a wing weapon.' },
  { name: 'Iron Frigate', price: 3500, req: 4, hp: 55, note: 'Heavier frame, deeper bomb racks.' },
  { name: 'Crimson Dreadnought', price: 14000, req: 6, hp: 90, note: 'Unlocks Masterwork weapon levels 6-8.' },
];
const BASE_HP = 80;

// player hitbox per hull tier: body-shaped oval [half-width, half-height] covering fuselage and inner wings
const HITBOX = [[6, 10], [7, 11], [7.5, 11.5], [8, 12]];
const bombPrice = stage => 100 + 30 * stage;
const bombCap = tier => 2 + tier;
const WAVES = 5;

// Weapon levels 1-5 are normal upgrades; 6-8 are Masterwork levels, unlocked on the tier-4 hull.
// Masterwork keeps the level-5 fire rate and adds +12% damage per level.
const maxLvFor = tier => (tier >= 4 ? 8 : 5);
const upCost = (it, lv) => Math.round(it.up * 1.8 * Math.pow(lv, 1.3) * (lv < 5 ? 1 : 1.5));
const wDmg = (it, lv) => (lv <= 5 ? it.dmg(lv) : it.dmg(5) * (1 + 0.12 * (lv - 5)));
const wRate = (it, lv) => it.rate(Math.min(5, lv));

// Reinforced frame: +10 shield per rank, 1200 scrap x rank, 10 ranks.
const REINF_MAX = 10, reinfCost = r => 1200 * r;

// Difficulty modes built around Normal.
const DIFFS = {
  easy: { name: 'Easy', dmg: 0.7, bs: 0.9, fire: 0.8, salv: 0.8, scrap: 1, extra: 0, bombDrop: 1 },
  normal: { name: 'Normal', dmg: 1, bs: 1, fire: 1, salv: 0.6, scrap: 1, extra: 0, bombDrop: 1 },
  hard: { name: 'Hard', dmg: 1.25, bs: 1.1, fire: 1.25, salv: 0.4, scrap: 1.25, extra: 1, bombDrop: 0.5 },
};

const ETYPES = {
  gyro: { hp: 12, rx: 7, ry: 7, scrap: 3, fire: 2.6 },
  hornet: { hp: 9, rx: 6, ry: 8, scrap: 3, fire: 0 },
  wyrm: { hp: 26, rx: 10, ry: 9, scrap: 6, fire: 2.2 },
  drake: { hp: 150, rx: 17, ry: 14, scrap: 23, fire: 2.2 },
  gunship: { hp: 95, rx: 14, ry: 12, scrap: 16, fire: 2.1 },
  zeppelin: { hp: 420, rx: 15, ry: 28, scrap: 52, fire: 2.8 },
  strider: { hp: 50, rx: 9, ry: 9, scrap: 10, fire: 1.9, ground: 1 },
  bunker: { hp: 70, rx: 9, ry: 9, scrap: 9, fire: 2.5, ground: 1 },
  golem: { hp: 110, rx: 13, ry: 12, scrap: 17, fire: 2.4 },
  lancer: { hp: 60, rx: 13, ry: 13, scrap: 18, fire: 0 },
  colossus: { hp: 1700, rx: 38, ry: 26, scrap: 292, boss: 1 },
  elder: { hp: 1600, rx: 34, ry: 24, scrap: 292, boss: 1 },
  clockwyrm: { hp: 1900, rx: 34, ry: 24, scrap: 325, boss: 1 },
  leviathan: { hp: 1800, rx: 54, ry: 34, scrap: 325, boss: 1 },
};
const BOSS_NAMES = { colossus: 'BRASS COLOSSUS', elder: 'ELDER WYRM', clockwyrm: 'CLOCKWORK DRAGON', leviathan: 'IRON LEVIATHAN' };
const BOSS_ORDER = ['colossus', 'elder', 'clockwyrm', 'leviathan'];

// Iron Leviathan: breakable parts. hp is each part's share of the boss's total.
// The core is shielded until every turret is gone; losing engines stops the hull swaying.
const LEV_PARTS = [
  { k: 'eng', ox: -52, oy: 20, hp: 0.09 }, { k: 'eng', ox: 52, oy: 20, hp: 0.09 },
  { k: 'tur', ox: -36, oy: -4, hp: 0.12 }, { k: 'tur', ox: 36, oy: -4, hp: 0.12 },
  { k: 'tur', ox: -20, oy: 24, hp: 0.12 }, { k: 'tur', ox: 20, oy: 24, hp: 0.12 },
  { k: 'core', ox: 0, oy: 0, hp: 0.34 },
];

// Elites: an ordinary flyer with one twist. Now and then one foe in a formation is promoted; none are added.
const ELITES = {
  armored: { col: '#c8ccd8', scrap: 1.5 },   // plates soak damage until they break off
  gilded: { col: '#ffe870', scrap: 7 },      // rich, but runs for it
  volatile: { col: '#ff6a4a', scrap: 1.4 },  // bursts into shots shortly after it dies
};
