# Crimson Shroud: playtest report

Simulated headlessly in Chromium (Playwright) at a phone viewport (390x844, so the play field is 270x584). About 1,400 simulated sorties in total. Every number below was measured unless it is marked as a formula.

## 1. Verdict

**Fun: 6/10. Balance: 3/10.**

The moment-to-moment feel is good. Waves are varied, there are 8 enemy types and 3 bosses with 4 attacks each, the guns fire automatically, and the drag steering is forgiving. Stage 1 is also a real, tense challenge: a novice bot loses 8 out of 8 first attempts. After that the economy breaks the game. One stage-1 clear pays about 3,200 scrap, enough to max the Repeater (1,600 total). From stage 2 onward every bot skill level, including a ship that never moves, wins every stage. A sensible buyer has nothing left worth buying by stage 4 and holds about 88k unspent scrap by stage 10. The shop also misleads: it rates the Tesla Coil and Flak as the strongest weapons, but they do 0 damage to a boss from the lower half of the screen. A save that follows the hangar's Firepower bar gets stuck on a boss forever.

## 2. Key findings (ranked)

1. **The economy outruns the shop by about 5x.** A greedy buyer banks 3,238 / 4,384 / 6,179 / 7,727 / 8,715 scrap on stages 1 to 5. Stage 10 alone pays 17,280. The whole shop costs about 38,300. With the human-skill bot, the last useful purchase happens at stage 4 (Dragonscale), and unspent scrap grows 2,991 → 14,909 → 39,518 → 87,774 over stages 3, 5, 7 and 10 (5 seeds). Power stops growing after stage 3, so later stages have no reward cadence.
2. **Difficulty collapses after stage 1.** With starter gear, stage 1 first-attempt wins are expert 8/8, human 4/8, novice 0/8, and no-dodge 0/8 (dies in wave 1 or 2). After one upgraded retry (Repeater lv3), the novice wins 7/8. From then on, with campaign gear, the **no-dodge ship wins stages 4 to 10 in 4 out of 4 runs** (it takes 156 to 633 damage against 247 to 367 HP, mostly healed by Aether regen). The human bot's lowest HP over a whole stage is 0.63 to 0.91 of max on stages 2 to 10.
3. **The Tesla Coil and Flak are traps, and the hangar's Firepower number (`dpsOf`) says the opposite.** Tesla only picks a first target within 140 px of the nose, and Flak bursts about 97 px out with fragments reaching about 140 px. A boss sits about 340 px above a ship in the lower third. Measured damage to a boss from 300 px: **Tesla 0, Flak 0.** Hangar estimate vs measured single-target DPS at level 5: Tesla 701 vs 146 (4.8x overstated), Flak 160 vs 48 (3.3x), Cannon 518 vs 362 (1.4x), Scatter 208 vs 105 at 150 px. A value-based buyer that trusts the hangar buys Tesla 5 + Flak 5 (Firepower 862) at stage 5 and then **loses on stage 6 or 7 at the boss with 100% boss HP left, 90+ times in a row on all 3 seeds** (the only boss damage comes from bombs, 7% each).
4. **The Repeater is a must-buy that makes every other main gun pointless.** At level 5 it has 4 barrels and does 512 single-target DPS for 1,600 scrap of upgrades. That beats Cannon lv5 (362 DPS for 4,500), Tesla lv5 (146 for 7,000) and Scatter lv5 (105 at 150 px for 2,750). Stage 9 boss kill time, with the same rockets, brass and twin loadout: Repeater 36.5 s, Tesla (flying in close) 43.4 s, Scatter (close) 43.3 s, Cannon 52.9 s. At level 1, Cannon (69) and Tesla (53) are both *weaker* than the free Repeater (96), so buying them is an immediate downgrade.
5. **Bosses are speed bumps.** With realistic campaign gear, boss kill times are 7 to 37 s. A full attack cycle is about 10 to 12 s, so early bosses die before they show all 4 patterns. A ship that never moves loses only 0 to 55 HP per boss fight (≤15% of max). Bullet density on screen averages 21 to 29, peaking at 70 to 97. Boss HP scaling (+45% per stage) cannot keep up with player DPS, which grows about 5x within the first stage.
6. **Dead air.** Once the player is geared, the screen has no enemies on it for 26 to 51 s of each 150 to 175 s sortie (stages 4 to 8). Everything dies within a second of spawning, and the spawn interval floor is 1.3 s. Waves 4 and 5 usually run to the 7 s overtime cap (34.5 s total) because slow ground units keep the wave open.
7. **Gatling pods shoot outward, away from the centre.** Bullets leave the wing mounts with ±25 px/s *outward* drift. Against a gunship-sized target straight ahead, measured DPS is **0 at every range** on the Dreadnought (mounts at ±14 px), and 0 beyond about 100 px on tiers 2 and 3. They only hit wide targets (boss 93 DPS at lv5) or scattered groups.
8. **Engines and speed barely matter.** The drag control moves the ship at up to 2.2x the speed stat, which is at least 313 px/s, faster than a human drags. Hits taken by a novice at stage 10 stay at 64 to 91 whatever the speed (143 to 218 px/s). Even with keyboard-speed movement, hits are 42 to 52 whatever the engine. Twin Boilers (950) bought nothing measurable. Armour's speed penalty is therefore free, which makes armour strictly better than going without.

## 3. Equipment tables

Arena method: the ship is invulnerable and parked at the bottom centre, and targets are static. "Single" is a gunship-sized target straight ahead. "Group" is 5 targets in a tight cluster 100 px ahead. DPS is real damage per second.

### Main guns (each replaces the Repeater)

| Gun | Lv | Single @70px | Single @150px | Single @300px | Boss @150px | Group @100px | Hangar est. | Total cost to this lv |
|---|---|---|---|---|---|---|---|---|
| Repeater | 1 | 98 | 95 | 93 | 97 | 98 | 98 | 0 |
| Repeater | 3 | 251 | 247 | 239 | 247 | 249 | 252 | 480 |
| Repeater | 5 | 522 | 512 | 249 | 512 | 518 | 525 | 1,600 |
| Scatter | 1 | 57 | 16 | 0 | 49 | 82 | 50 | 450 |
| Scatter | 3 | 143 | 53 | 0 | 130 | 181 | 111 | 1,600 |
| Scatter | 5 | 282 | 105 | 0 | 256 | 338 | 208 | 2,750 |
| Cannon | 1 | 70 | 69 | 65 | 69 | 69 | 97 | 1,200 |
| Cannon | 3 | 238 | 230 | 222 | 239 | 765 | 335 | 2,190 |
| Cannon | 5 | 372 | 360 | 341 | 360 | 1,168 | 518 | 4,500 |
| Tesla | 1 | 54 | 53 | **0** | 53 | 107 | 85 | 2,400 |
| Tesla | 3 | 95 | 95 | **0** | 95 | 381 | 303 | 3,780 |
| Tesla | 5 | 147 | 146 | **0** | 146 | 731 | 702 | 7,000 |

Repeater step value (boss DPS gained per 100 scrap): lv2 +20, lv3 +37, lv4 +14, lv5 +31. Levels 3 and 5 add a barrel; levels 2 and 4 are weak.

**Tier: Repeater S (must-buy). Cannon B (best against groups, worse single-target than the Repeater for 2.8x the cost). Scatter C (close range only). Tesla C (a trap: no reach against bosses, weak single-target).**

### Wing weapons (tier 2+, main gun off)

| Wing | Lv | Single @150px | Single @70px | Boss @150px | Group | Hangar est. | Total cost | Boss DPS per 100 scrap |
|---|---|---|---|---|---|---|---|---|
| Gatling | 1 | 0 | 0 | 36 | 37 | 37 | 600 | 6.0 |
| Gatling | 5 | 0 | 0 | 93 | 94 | 95 | 2,600 | 3.6 |
| Rockets | 1 | 43 | 47 | 47 | 47 | 46 | 900 | 5.2 |
| Rockets | 3 | 85 | 85 | 85 | 85 | 87 | 1,420 | 6.0 |
| Rockets | 5 | 147 | 147 | 147 | 147 | 147 | 3,500 | 4.2 |
| Flak | 1 | 0 | 18 | 34 | 18 | 56 | 1,500 | 2.2 |
| Flak | 5 | 0 | 50 | 96 | 51 | 160 | 4,900 | 2.0 |

**Tier: Rockets A (hit at any range, and the hangar estimate is accurate). Gatling B (wide targets only, misses lone targets dead ahead). Flak C.**

### Armour (novice bot, stage 10, level 19, Repeater 5 + Rockets 3, 6 seeds)

| Armour | Price | DR | +HP | Speed x | eHP at L12 | eHP per 100 scrap | Damage taken (coal / twin / aether) | Wins |
|---|---|---|---|---|---|---|---|---|
| Canvas | 0 | 0% | 0 | 1.10 | 233 | — | 803 / 670 / 857 | 16/18 |
| Iron | 700 | 18% | 25 | 0.95 | 315 | 11.7 | 699 / 666 / 728 | 18/18 |
| Brass | 1,900 | 30% | 45 | 1.00 | 397 | 8.6 | 621 / 611 / 621 | 18/18 |
| Scale | 4,500 | 42% | 70 | 1.08 | 522 | 6.4 | 514 / 544 / 514 | 18/18 |

**Tier: Iron S (best value), Brass A, Scale A, Canvas C.** Speed penalties have no measurable cost (raw hits 64 to 91 across all 12 combinations).

### Engines

| Engine | Price | Speed x | Regen | Measured effect |
|---|---|---|---|---|
| Coal | 0 | 1.00 | 0 | baseline |
| Twin | 950 | 1.20 | 0 | none (hits within noise, on touch and keyboard) |
| Aether | 3,400 | 1.32 | 1.2/s | about 210 to 240 HP healed per sortie. This is why the no-dodge ship survives stages 4 to 10. |

**Tier: Aether A, Coal B, Twin C (trap).**

### Hull tiers

| Tier | Hull | Level | Max HP at that level (canvas) | Magnet radius | Reached (human bot, campaign) |
|---|---|---|---|---|---|
| 1 | Cinder Skiff | 1 | 100 | 52 | start |
| 2 | Brass Corvette | 3 | 131 | 62 | partway through stage 1 |
| 3 | Iron Frigate | 7 | 178 | 72 | during stage 2 |
| 4 | Crimson Dreadnought | 12 | 233 | 82 | during stage 5 |

XP accrues fast: about 2,000 XP on stage 1, which is 4 levels (level 5 or 6 after one clear). Every visual evolution is done within about 15 minutes of play, so there are no hull milestones afterwards. Each level-up also heals 30%, which matters a lot on stage 1.

## 4. Progression curve (greedy buyer, human-skill bot, 5 seeds, current build)

The buyer picks the purchase with the best gain in ln(Firepower) + ln(eHP) per scrap. That is how the hangar presents items to a player.

| Stage | Attempts (5 seeds) | Banked/win | Level after | Time (s) | Damage taken / max HP | Min HP | Boss kill time (s) | Firepower | Unspent | Bought (seed 101) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 9 | 3,238 | 6 | 179 | 281/153 | 0.35 | 19.2 | 582 | 286 | Repeater→4 (after the loss); Repeater 5, Iron, Gatling→3 |
| 2 | 5 | 4,384 | 8 | 173 | 204/209 | 0.63 | 10.6 | 617 | 372 | Brass, Gatling→5, Twin |
| 3 | 5 | 6,179 | 9 | 180 | 169/242 | 0.71 | 14.1 | 620 | 2,991 | Aether |
| 4 | 5 | 7,727 | 11 | 179 | 250/255 | 0.85 | 13.6 | 620 | 6,218 | Dragonscale |
| 5 | 5 | 8,715 | 13 | 182 | 197/309 | 0.91 | 17.8 | 620 | 14,909 | — |
| 6 | 5 | 11,305 | 14 | 188 | 276/319 | 0.88 | 23.5 | 620 | 26,214 | — |
| 7 | 5 | 13,304 | 16 | 190 | 339/335 | 0.81 | 24.5 | 620 | 39,518 | — |
| 8 | 5 | 14,068 | 17 | 193 | 339/343 | 0.82 | 26.4 | 620 | 53,586 | — |
| 9 | 5 | 16,908 | 19 | 204 | 442/357 | 0.83 | 36.8 | 620 | 70,494 | — |
| 10 | 5 | 17,280 | 20 | 196 | 465/367 | 0.75 | 29.9 | 620 | 87,774 | — |

- **The only spike is stage 1.** Novice bot: 1 to 3 losses (each pays 60% salvage, about 600 to 1,250 scrap, which buys Repeater lv3) and then a win.
- **The curve flattens from stage 2.** Damage taken per stage stays at 0.6x to 1.3x max HP, which Aether regen and level-up heals cover. The first stage where the curve starts to rise is about stage 9.
- **Trap purchase:** a buyer allowed to "buy and max" (Tesla 5, Flak 5) gets stuck forever (finding 3). The novice version of the same buyer gets stuck at stage 5 or 6.
- **Must-buys:** Repeater upgrades, Iron, Aether. **Never worth it:** Twin, Flak, Scatter, Tesla.

## 5. Boss notes (boss fight only, campaign gear, 4 seeds)

| Boss | Stage | Kill time human / no-dodge (s) | Damage to no-dodge ship | Max HP | Avg / peak bullets | Main damage source |
|---|---|---|---|---|---|---|
| Brass Colossus | 1 | 7.0 / 8.9 (starter gear: 24 to 30) | 0 | 172 | 13 / 94 | aimed "big" shots, spread |
| Brass Colossus | 4 / 7 | 10.6 / 16.2 | 24 / 30 | 280 / 335 | 24 to 29 / 87 | 8-shot aimed "big" burst |
| Elder Wyrm | 2 / 5 / 8 | 8.4 / 14.8 / 21.5 | 8 / 21 / 37 | 223 to 343 | 21 to 30 / 97 | sweeping fire stream, falling-fire rain |
| Clockwork Dragon | 3 / 6 / 9 | 10.4 / 18.8 / 27.4 | 0 / 22 / 51 | 239 to 359 | 23 to 27 / 76 | 10-shot aimed burst (16 dmg each), mirrored bolt sweep |

- The patterns are fair and readable. The hitbox is 3.5 px plus the bullet radius, against a 30 to 54 px sprite, which is generous. Bullet speeds run 85 to 160 px/s, scaling +6% per stage (about 246 px/s at stage 10).
- The Elder Wyrm's random rain (22 shots) is the only pattern that does not depend on where the player is. It is the main source of chip damage against a ship that stays still.
- **The only boss that has ever killed the bot is the stage-1 Colossus with starter gear** (human bot: 3 of 4 stage-1 deaths were at the boss). After that, bosses are too short to show their whole cycle. The 2.5 s invulnerability and 3 s entrance are fine.
- "ENRAGED" (1.45x attack speed below 50% HP) is rarely felt, because the second half of the fight lasts 3 to 15 s.

### Bombs
- They cost 120, which is trivial against 3k to 17k income per stage. The cap is 3 to 6 (2 + tier). A bomb killed 98 of 100 non-boss enemies on screen (140 x diff damage; only zeppelins and some drakes survive) and does 7% to a boss.
- They matter only on stage 1, where the bot used 3 to 4 per run. **Exploit:** `endSortie` saves `Math.max(1, S.bombs)`, so you get a free bomb every sortie in which you used them all.

### Fun factors
- **Pacing:** sorties last 150 to 204 s (5 waves of 21.5 to 34.5 s plus the boss). That suits a phone. However, 26 to 51 s of each sortie are empty once you are geared (stages 4 to 8).
- **Variety:** good. There are 8 patterns, ground units, and each biome has its own boss.
- **Power growth:** a huge jump in the first 20 minutes (Firepower 98 → 620), then nothing at all.
- **Reward cadence:** stages 1 and 2 give 2 to 3 level-ups and 4 to 8 purchases each. From stage 5 onward, 1 to 2 level-ups and **0 purchases**.
- **Death penalty:** 60% salvage plus kept XP is a good fail-forward loop. It is what gets novices past stage 1, usually after 2 to 3 tries.
- **Phone ergonomics:** good. The HUD uses the top 28 px (43 px with a boss bar), a 50x46 bomb dial bottom-left and an 8 px shield bar on the right edge, about 6% of the field. Drag gain is 1.25x, and the ship stays above the finger. One small oddity: the x clamp is 12 to W−22 (asymmetric, keeping the ship off the shield bar).

### Bugs and exploits found
- **[bug] Hangar `dpsOf` misreports** Tesla (4.8x), Flak (3.3x) and Cannon (1.4x) and ignores range (finding 3).
- **[design bug] Tesla's 140 px first-target range** means it cannot reach bosses from a safe position.
- **[bug] Gatling drift is mirrored.** Bullets diverge outward and miss anything centred.
- **[exploit, minor] Free bomb** every sortie from `Math.max(1, S.bombs)`.
- No stuck enemies, unkillable targets or endless waves were found. Waves always end within `waveT < -7` (the longest was 34.5 s). About 10 to 15% of spawns escape (mostly gyros sweeping off-screen and gunships leaving). This is harmless, apart from the scrap it costs.

## 6. Proposed adjustments

I validated the first package (items 1 to 13) by monkey-patching the running page and re-running greedy campaigns (human and novice bots, 3 seeds each). Results:

| Measure (human bot) | Current | Package |
|---|---|---|
| Last useful purchase | stage 4 | stage 7 |
| Unspent scrap after stage 8 | 53,586 | 14,436 |
| Min HP, stages 2 to 6 | 0.63 to 0.91 | 0.35 to 0.79 |
| Boss kill time, stages 3 to 8 | 14 to 26 s | 28 to 86 s |
| Empty screen time per sortie | 4 to 12 s | 2 to 6 s |

The novice bot still clears stages 2 to 8 first try, but with min HP 0.25 to 0.52. **Caveat:** the tested boss scaling of 0.7 was too steep (85 to 270 s fights and a wall at stage 9), so item 7 proposes 0.6, which was not separately tested.

1. **[bug fix] `js/game.js` `fireMain` (Tesla): `nearestEnemy(nx, ny - 30, 140)` → `240`.**
   - Why: Tesla currently cannot hit a boss from the lower half of the screen.
   - Effect (validated): boss DPS at 250 px goes from 0 to 186 at lv5.
2. **[bug fix] `js/game.js` `dpsOf`: make the estimate match reality.**
   - Changes: Tesla `(lm + 1) * … * 0.8` → `(1 + 0.3 * lm) * …`; Cannon `* 1.4` → `* 1.1`; Flak `* 0.4` → `* 0.15`; Scatter `* 0.6` → `* 0.45`.
   - Why: the hangar's Firepower bar currently steers players into trap purchases.
   - Effect: estimates fall within about 25% of measured single-target DPS.
3. **[bug fix] `js/game.js` `fireWing` (Gatling): `m.x > 0 ? 25 : -25` → `m.x > 0 ? -12 : 12`** (converge instead of diverge).
   - Effect (validated): centred single-target DPS goes from 0 to 92 at lv5 on every hull.
4. **`js/data.js` `ETYPES[*].scrap`: halve every value** (gyro 8→4 … colossus 900→450).
   - Why: income currently outruns the 38k shop about 5x.
   - Effect (validated): the shop lasts until stage 7 instead of stage 4. A stage-1 clear pays about 1,650.
5. **`js/game.js` `fireMain`/`dpsOf` (Repeater barrels): `lv < 3 ? 2 : lv < 5 ? 3 : 4` → `lv < 3 ? 2 : 3`.**
   - Why: the 4th barrel at lv5 makes the free gun beat every paid gun.
   - Effect (validated): Repeater lv5 goes from 512 to 382 single-target DPS. Cannon lv5 (360 single, 1,168 group) and Tesla become real sidegrades.
6. **`js/data.js` `MAINS.repeater.up`: 160 → 280.**
   - Why: maxing the Repeater for 1,600 is the single biggest power spike.
   - Effect (validated): full upgrades cost 2,800, spread over stages 1 and 2.
7. **`js/game.js` `spawnBoss` HP scaling: `1 + 0.45 * (stage - 1)` → `1 + 0.6 * (stage - 1)`.**
   - Why: bosses die in 7 to 37 s and show only 1 or 2 patterns.
   - Effect: 0.7 gave 28 to 86 s over stages 3 to 8 (too steep), so 0.6 should land at about 25 to 60 s.
8. **`js/game.js` `updateDirector` spawn interval: `Math.max(1.3, 3.1 - wave*0.22 - (stage-1)*0.12)` → `Math.max(1.0, 3.0 - wave*0.22 - (stage-1)*0.2)`.**
   - Why: 26 to 51 s of empty screen per sortie.
   - Effect (validated): 2 to 6 s idle.
9. **`js/game.js` `startSortie` `diff`: `1 + 0.35 * (st - 1)` → `1 + 0.45 * (st - 1)`.**
   - Why: from stage 2 onward, enemy HP falls behind player DPS.
   - Effect (validated as part of the package): stages 3 to 6 cost a novice 1.8x to 2.9x max HP per stage (was 0.6x to 1.3x for the human bot).
10. **`js/game.js` `stats` base HP 100 → 125 and `updateEnemies` fire-rate divisor `Math.min(1.6, 1 + 0.08*(stage-1))` → `Math.min(1.6, 0.8 + 0.1*(stage-1))`.**
    - Why: softer stage-1 onboarding, while later stages reach the same 1.6 cap by stage 9.
    - Effect (validated): with halved scrap, human first-try wins stay at 4/8 and novice goes from 0/8 to 1/8. Consider also keeping stage-1 scrap unhalved, so a failed run still buys an upgrade.
11. **`js/data.js` `ENGINES.twin`: add `regen: 0.4`** (or +10% fire rate).
    - Why: speed has no measurable value, so Twin is pure dead weight at 950.
12. **`js/data.js` `xpNeed`: `90 * l^1.5` → `110 * l^1.7`.**
    - Why: the final hull arrives during stage 5, about 15 minutes in.
    - Effect (validated): level 12 moves to stage 6 or 7, so hull evolutions spread out (level-ups are also heals).
13. **`js/game.js` `fireWing` (Flak) fuse 0.42 → 0.9, and `js/data.js` `WINGS.flak.dmg` `5 + 2*l` → `6 + 2.5*l`.**
    - Why: Flak currently cannot reach a boss.
    - Effect (validated): boss DPS at 250 px goes from 0 to 111 at lv5. It still misses close single targets, so a proximity fuse (burst when within about 30 px of an enemy) would be better.
14. **`js/data.js` `MAINS.tesla.dmg`: `6 + 2.6*l` → `10 + 4*l`.** Not validated at this value; 8 + 3.2*l was validated (186 single-target at lv5).
    - Why: at 7,000 scrap the Tesla needs to beat the Repeater somewhere besides crowds.
    - Effect: about 230 single-target DPS and about 1,100 against groups at lv5.
15. **[bug fix, minor] `js/game.js` `endSortie`: `save.bombs = Math.max(1, S.bombs)` → `S.bombs`.** This removes the free bomb per sortie. Keep the current code only if the free bomb is an intended mercy.

## 7. Method

- **Harness:** `index.html` loaded in headless Chromium at a 390x844 viewport (H = 584). After `boot()`, `requestAnimationFrame` was replaced with a no-op, and `update(1/60)` was driven directly in tight loops inside `page.evaluate`. `Math.random` was replaced with a seeded PRNG (mulberry32), so every run is reproducible. Instrumentation wrapped the globals `hurtPlayer`, `damage`, `kill`, `spawn` and `useBomb` to record damage by wave and source, damage dealt, kills, escapes, bombs, wave and boss timings, bullet counts and empty-screen time.
- **Bot:** every 0.1 to 0.3 s (its reaction time) it scores a 7x5 grid of nearby positions. The score adds predicted bullet and body collisions over a 0.22 to 0.45 s lookahead, alignment under the best target, a preferred depth of 0.8·H (lower fifth), and nearby pickups. Its drag speed is capped (260 / 200 / 150 px/s for expert / human / novice), aim noise is 6 to 18 px, and it bombs below 30% HP when 3 or more bullets are within 60 px. Baselines: **no-dodge** (parked at bottom centre) and **invulnerable** (kill speed and income). A range-aware variant flies up to about 110 px below its target, used for Tesla and Scatter.
- **Runs:** an arena DPS sweep (7 weapons x 5 levels x 3 distances plus boss and group targets). Greedy campaigns: 5 seeds x 3 skills to stage 10; 3 seeds x 2 policies to stage 30. A loadout matrix (4 mains x stages 3/6/9 x 4 seeds). Boss-only fights (9 stages x 3 bots x 4 seeds). Armour x engine at stage 10 (12 combos x 6 seeds) and a keyboard-speed variant. Stage-1 wall tests (8 seeds x 4 bots). Two patched-balance validation campaigns.
- **Limits:** the bot sees every bullet perfectly within its lookahead and never panics or loses track of the ship. It does not exploit patterns either (no streaming or baiting). Real novices will do worse than the "novice" bot on stage 1 and possibly better against bosses. The greedy shop policy is one plausible player; impulsive buyers of "shiny" items hit the Tesla trap sooner. Rendering, audio and touch latency were not tested. The balance proposals were validated as a package, so their individual effects are approximate.
