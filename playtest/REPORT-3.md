# Crimson Shroud: playtest report 3 (current build = Normal)

Build tested: `560c594`. About 1,300 simulated sorties and boss labs were run headlessly at a 390×844 phone viewport (play field 270×584). Every number was measured unless it is marked as a formula. The playtester agent produced this report; Claude saved it to this file because the agent could not write files.

**Calibration warning.** The bot harness used for reports 1 and 2 had a bug: its speed cap cut the ship's target back every frame, so between decisions the bots moved only about 4 px. The old "expert" really moved at about 43 px/s and the "human" at about 17 px/s. Every bot-skill number in reports 1 and 2 came from near-stationary bots. With the bug fixed:
- The "expert" bot (0.1 s reaction, 260 px/s, exact knowledge of bullet velocities) is a strong player.
- The "human" bot (0.2 s reaction, 200 px/s) is closer to a good but fallible player.
- A new "oracle" bot always finds a safe path when one exists. It is used only to test fairness.

## 1. Verdict: Fun 7/10, Balance 6/10

The fights now read well and are fair. Against every boss and every wave through stage 5, a perfect dodger with a 0.2 s human reaction time takes zero hits. Bosses leave 47 to 86% of the lower screen safe at their densest moment.

At Normal the target player is threatened but survives:
- **Expert bot:** clears stages 1 to 8 first try (40 of 40 sorties). Its lowest shield in a run is 0.2 to 0.6 of maximum.
- **Human bot:** loses 5 of 45 sorties.
- **Novice bot:** loses 29 of 69, with walls at stages 1, 7 and 8.

Balance has four structural problems:
- **Bigger hulls are a net handicap.** At stage 7 the tier-4 hitbox takes 2.2 times the hits of the tier-1 hitbox, while evolving adds only +45 shield.
- **Two shop items can make the boss unbeatable.** Tesla and Flak do 0 damage to a boss from the lower screen, so a Tesla + Flak ship can never finish the stage-5 or stage-7 boss.
- **Bombs and repairs are so plentiful that hits matter less than intended.**
- **Late stages exceed human reaction speed.**

## 2. Key findings (ranked)

1. **Evolving the hull lowers survivability.**
   - Hitbox area grows 3.5 times from tier 1 to tier 4 (188 to 653 px²), and its share of the sprite goes from 42% to 51%.
   - Same ship and stats at stage 7, changing only the hitbox (tier 1 to tier 4):
     - Expert: 41, 58, 69, 91 hits per stage; damage 487 to 1,129.
     - Human: 68 to 102 hits.
     - Novice: wins fall from 5/6 to 2/6.
   - The tier bonus is only +15 shield per tier (+45 in total). At stages 2 and 4 the effect is within noise.
2. **Tesla and Flak do 0 damage to bosses.**
   - DPS against a boss 370 px away (the normal fighting distance):

     | Weapon | Boss DPS at 370 px |
     |---|---|
     | Repeater L5 | 362 |
     | Cannon L5 | 335 |
     | Tesla L5 | 0 (231 at 200 px) |
     | Blunderbuss L5 | 0 |
     | Rockets L5 | +132 |
     | Gatling L5 | +88 |
     | Flak | +0 |

   - The hangar's Firepower estimate (`dpsOf`) rates Tesla L5 at 577, the highest of any gun, so greedy buyers pick it at stage 6. Boss kill time then jumps from 24 s to 82-87 s at stage 7.
   - Tesla + Flak wins 0/6 at stages 5 and 7: the boss stalls at 51-64% HP until the player dies.
   - The Blunderbuss with Gatling or Flak wins 0 to 1 of 6.
3. **Point-blank shots cause most of the hits that cannot be dodged.**
   - Ground units keep firing as they scroll through the player's band.
   - Oracle bot at stage 8: 22-23 hits per stage. 10 are "instant" hits (the bullet was under 0.35 s old), and 15 come from bunker rivets.
4. **Sustain dilutes "every hit counts".**
   - Per stage the expert collects 4.75 bombs at stage 1 and 9.5-10 at stages 4 and 7 (the carry cap is 6). It also collects 3.5-6.75 repairs, each worth 20% of max shield, so 70-135% of max shield healed.
   - A bomb costs 120, while a stage-7 clear pays about 8,000.
   - The expert survives stage 7 while taking 239% of its max shield in damage.
5. **Late-stage fairness cliff.**
   - Oracle bot (0.2 s reaction) hits per stage:

     | Stage | 1-5 | 6 | 7 | 8 | 10 | 13 | 16 |
     |---|---|---|---|---|---|---|---|
     | Hits | 0 | 1 | 4.5 | 22 | 22-72 | 74 | 91 |

   - Instant hits reach 19 at stage 13 and 43 at stage 16.
   - The cause is density, not bullet speed: enemy HP keeps growing 45% per stage after player DPS peaks, and the spawn interval and fire rate hit their caps around stage 10.
   - With full gear, the expert starts losing at stage 13 (3/4 wins) and stage 16 (2/4).
6. **Bosses are fair but short and repetitive.**
   - The oracle took 0 hits across all 72 boss labs.
   - Expert kill times are 13-24 s at stages 2-6, so each fight shows its attacks only about once.
   - Later loops repeat the same attacks faster, and the average number of bullets on screen actually falls with stage (Colossus: 27 at stage 1, 19 at stage 7).
7. **The economy runs dry at stage 7.**
   - After stages 7 and 8, unspent scrap reaches 5.6k to 14.4k (expert) and 6.7k to 21.5k (novice).
   - A failed run at stage 8 still banks about 4,300 scrap, but the only thing left to buy is bombs, so a retry adds no real power.
8. **Minor visibility issues.**
   - Clouds are drawn over enemy bullets, and 1-3 hits per stage come from a shot that was hidden under one.
   - HUD widgets (the bomb dial, the shield strip and the boss bar) cover 1-3% of the bullets near the player.
   - The lowest contrast is orb and fire shots over Ember Peaks lava (colour difference 47-51, against 106 or more elsewhere) and rivets on Frostspire snow.
   - Keyboard movement is 143-218 px/s, while touch can reach 2.2 times that. The worst-case enraged Elder curtain shift needs about 168 px/s.

## 3. Weapon, armour, engine and hull tiers

**Main guns** (boss DPS at 370 px):

| Gun | Boss DPS L1 / L3 / L5 | Notes | Tier |
|---|---|---|---|
| Repeater | 90 / 232 / 362 | Best value: 16.9 DPS per 100 scrap for L1 to L3, 6.6 for L3 to L5 | S |
| Cannon | 63 / 212 / 335 | 1,128 DPS against groups at L5 | A |
| Tesla | 0 / 0 / 0 | 1,155 against groups at L5; hangar estimate 577 | C, trap |
| Blunderbuss | 0 / 0 / 0 | 82 at 200 px | C, trap |

**Wing pods:**
- Rockets: S. Damage taken at stage 5 drops to 70% of max shield, against 122% with Gatling, because rockets kill shooters before they fire.
- Gatling: A.
- Flak: C.

**Armour** (effective HP per 100 scrap):
- Iron: 13.6, A.
- Brass: 9.6, A.
- Dragonscale: 7.0, S. It is a must-buy by stage 7: with Canvas, the human bot wins only 2-4 of 6 there.

**Engines:** both are tier B. Their speed bonus never matters on touch. Twin regenerates about 72 shield per stage and Aether about 220, but neither made a measurable difference to wins in 6 seeds.

**Hulls:**

| Tier | Hitbox | Max shield | Stage-7 hits (expert) |
|---|---|---|---|
| 1 | 6x10 | 110 | 41 |
| 2 | 8x12 | 141 | 58 |
| 3 | 11x14 | 188 | 69 |
| 4 | 13x16 | 243 | 91 |

Evolutions happen at level 3 during stage 1, level 7 during stage 3 and level 12 during stage 6. That cadence is good; the problem is only what each evolution does to survivability.

## 4. Progression (greedy buyer, expert bot)

| Stage | Wins | Damage (% of max shield) | Lowest shield | Boss kill time | Gear |
|---|---|---|---|---|---|
| 1 | 5/5 | 141% | 0.30 | 22 s | Repeater L1 |
| 2 | 5/5 | 94% | 0.50 | 15 s | Repeater L3, Gatling L1, Iron |
| 3 | 5/5 | 99% | 0.50 | 17 s | |
| 4 | 5/5 | 103% | 0.50 | 14 s | Repeater L5, Gatling L5 |
| 5 | 5/5 | 142% | 0.60 | 20 s | |
| 6 | 5/5 | 161% | 0.60 | 24 s | |
| 7 | 5/5 | 275% | 0.20 | 86 s | Tesla L5 (bought by Firepower) |
| 8 | 5/5 | 260% | 0.30 | 57 s | + Rockets L5 |

- **Human bot:** 5/7 first-try wins at stage 1 and 5/8 at stage 8; every other stage is clean.
- **Novice bot:** 5/11 at stage 1, 5/13 at stage 7 and 5/19 at stage 8.
- **Failed runs:** a failure banks about 40% of a win and keeps all XP. That keeps progress moving through stage 6, then stalls once the shop is empty.
- **Rewards:** non-bomb purchases per stage are 3, 3.8, 3.4, 2.4, 1.4, 1, 1, 0.
- **Damage sources:** gyro orbs 22%, gunship rivets 19% and wyrm fire 12%.

## 5. Bosses

| Boss | Bullets on screen, avg / peak | Lowest safe space, enraged (tier 1 / tier 4) | Expert kill time |
|---|---|---|---|
| Brass Colossus | 27/64 normal, 39/80 enraged | 75% / 57% | 21-22 s |
| Elder Wyrm | 28/61 normal, 41/71 enraged | 65% / 47% (tightest) | 14-20 s |
| Clockwork Dragon | 28/64 normal, 41/80 enraged | 85% / 68% | 17-24 s |

- **Colossus:** its arm cog fans do the most damage of its attacks.
- **Elder Wyrm:** curtain gaps always scale with the hitbox (48-62 px wide), so they are never unfair. It is the best set piece, and its ember rain is the weakest attack.
- **Clockwork Dragon:** the spiral is the most memorable pattern but the easiest.
- **Telegraphing:** apart from the Elder's roar before a curtain, attacks start with no warning.

## 6. Proposed changes

Highest impact and lowest risk first. "Tested" means the playtester patched the running page and re-ran the bots.

1. **[bug][balance] Tesla reaches the boss.** Tested.
   - `js/game.js` `fireMain`, Tesla branch: after `t = nearestEnemy(nx, ny - 30, 240)` add `if (!t && sortie.boss && sortie.boss.hp > 0 && sortie.boss.y > 0) t = sortie.boss;`.
   - Effect: stage-7 boss kill time goes from 87 to 28 s (expert) and from 83 to 28 s (human). Stage 4 goes from 55 to 17 s.
   - Effort: 1 line. Risk: low.
2. **[bug][balance] Flak reaches the boss.** Tested.
   - `js/game.js` `fireWing`, Flak: `fuse: 0.9` → `fuse: 1.5`. A proximity fuse would be even better.
   - Effect: Flak boss DPS at 370 px goes from 0 to about 100. Tesla + Flak at stage 7 goes from 0/4 to 4/4. Repeater + Flak boss time drops from 31.5 to 23.8 s.
   - Effort: 1 constant. Risk: low.
3. **[fairness] Point-blank fire guard.** Tested.
   - `js/game.js` `updateEnemies`: add `&& Math.hypot(e.x - player.x, e.y - player.y) > 80` to the enemy fire condition.
   - Effect: oracle instant hits drop from 10 to 2 at stage 8 and from 11 to 0 at stage 10. Bunker hits drop from 15 to 3.
   - Effort: 1 condition. Risk: low.
4. **[balance][fairness] Hull growth should not cost survivability.** Tested.
   - `js/data.js` `HITBOX` → `[[6,10],[7,11],[9,13],[10,14]]`. The hitbox still grows every tier.
   - `js/game.js` `stats` tier bonus: `(tier - 1) * 15` → `(tier - 1) * 30`.
   - Effect at stage 7: expert damage drops from 239% to 189% of max shield and its lowest shield rises from 0.30 to 0.47. Human: 0.21 to 0.33.
   - If you want no net difficulty change, use the shield-only version (+40 per tier: 239% to 222%).
   - Effort: 2 constants. Risk: medium; it eases tier 3 and 4, so pair it with item 8.
5. **[fun] Longer bosses.** Tested.
   - `js/game.js` `spawnBoss`: multiply boss HP by 1.3.
   - Effect: kill time goes from 14 to 17 s (stage 2), 13.6 to 17.6 s (stage 4) and 21 to 28 s (stage 7). Win rates and lowest shield were unchanged.
   - Effort: 1 constant. Risk: low.
6. **[fun][fairness] One new attack per boss on the second loop (stage 4 and later).** Tested for fairness.
   - Insert at `BOSS_AT[boss]` index 2:
     - Colossus: a cog curtain plus twin aimed shells, `{ n: 2, iv: 1.1, f: e => { curtain(e.y + 34, 'cog', 70); for (const s of [-1, 1]) aimFrom(e.x + s * 30, e.y + 32, 120, 0, 'big'); } }`
     - Elder: a sweeping twin breath, `{ n: 24, iv: 0.08, f: (e, i) => { const a = Math.PI / 2 + Math.sin(i / 24 * Math.PI * 2) * 0.8; for (const o of [-0.5, 0.5]) eb(e.x, e.y + 30, Math.cos(a + o) * 110, Math.sin(a + o) * 110, 'fire'); } }`
     - Clockwork Dragon: a counter-rotating spiral, `{ n: 30, iv: 0.09, f: (e, i) => { for (let k = 0; k < 3; k++) { const a = -i * 0.23 + k * Math.PI * 2 / 3 + 0.5; eb(e.x, e.y + 16, Math.cos(a) * 95, Math.sin(a) * 95, 'bolt'); } } }`
   - Effect: the oracle takes 0-3 hits per 80 s at stages 4-9 with a tier-4 hitbox. Safe space stays at 44-76%.
   - Effort: about 10 lines. Risk: low to medium.
7. **[fairness] Draw clouds under enemy bullets** in `render`/`drawWorld`.
   - Effect: removes the 1-3 hits per stage from hidden shots.
   - Effort: small. Risk: low. Not tested.
8. **[balance] Fewer but steadier bombs and repairs.** Not tested.
   - Bomb drop in `kill`: `0.045/0.2` → `0.03/0.12`.
   - `BOMB_PRICE` 120 → `100 + 30 * stage`.
   - Random repair `0.02/0.08` → `0.01/0.05`, plus a repair crate after waves 2 and 4.
   - Effect: about neutral for the expert and harder for players who lean on bombs, with healing arriving on a predictable beat.
   - Risk: medium.
9. **[balance] Late scrap sink.** Not tested.
   - Masterwork weapon levels 6-8 once the hull reaches tier 4 (cost `up * lv * 1.5`, +12% damage each), or a Hull reinforcement line (+10 shield per rank, 800 × rank).
   - Effect: purchases continue to about stage 12, and the extra DPS also eases finding 5.
   - Risk: medium.
10. **[fairness] Late density.** Partly tested.
    - `startSortie` `diff` → `1 + 0.45*min(st-1,9) + 0.25*max(0,st-10)`, and cap `bs` at 1.8.
    - Effect: expert wins at stages 13 and 16 go from 3/4 and 2/4 to 4/4 and 4/4. Oracle hits at stage 13 drop from 147 to 106 over 2 runs. Capping speed alone did not help.
    - This eases stages 11 and later only. Item 9 is the alternative if you want to keep them as hard as now.
    - Risk: medium.
11. **[balance] Blunderbuss reach.** Partly tested.
    - Spread 0.75 → 0.45, pellet life 0.5 → 1.0.
    - Effect at stage 7: a bot that moves in close goes from 0/4 to 4/4 (boss in 33 s).
    - Risk: low.
12. **[balance] Honest Firepower bar.** Not tested.
    - Show separate Boss and Swarm DPS in `dpsOf` and the hangar. Today Tesla is estimated at 577 but measures 0 against bosses.
    - Risk: low.
13. **[fun] Boss telegraphs.** Not tested.
    - Add a 0.45 s glow and sound cue on the attacking part of the boss before each attack. In `updateBoss`, when `e.wait < 0.45`, set `e.tele` and draw it in `drawWorld`.
    - Risk: low.
14. **[fun] Graze steam gauge.** Graze counts measured; the mechanic itself is untested.
    - A shot that passes within the hitbox plus 8 px without hitting counts as a graze. Every 20 grazes gives a 3 s Overdrive (fire interval × 0.6).
    - Measured grazes per stage: about 24 at stage 1, 16 at stage 4 and 48-56 at stages 7-8.
    - Risk: low, because it adds damage rather than survivability.
15. **[fun] Easy and Hard modes around this Normal.** Multipliers tested.
    - Easy: damage ×0.7, bullet speed ×0.9, fire rate ×0.8, 80% salvage.
    - Hard: damage ×1.25, bullet speed ×1.1, fire rate ×1.25, 40% salvage, 1.25× scrap, +1 bullet per fan and ring, half the bomb drops.
    - Measured at stage 1:

      | Mode | Novice | Human |
      |---|---|---|
      | Easy | 5/6 | 6/6 |
      | Normal | 1/6 | 5/6 |
      | Hard | 0/6 | 2/6 |

    - The expert still wins 6/6 on Hard, with its lowest shield at 0.18-0.23. Hard needs the extra bullets per pattern to challenge a skilled player.
    - Effort: medium. Risk: low.
16. **[fairness] Keyboard speed** × 1.5, with Shift as a slow "focus" move. Effort small, risk low.
17. **[fairness] Bomb dial:** clamp the ship to `ty <= H - 50` when `x < 50`, or fade the dial when something is near it. Effort small, risk low.
18. **[fun] Readability polish:**
    - Gear pickup colour, so pickups are not confused with orange orbs.
    - Rivet outline on Frostspire snow.
    - A dark 1 px ring on fire and orb shots over Ember Peaks lava.
    - Effort small, risk low.
19. **[balance] Optional: smooth stages 2-4.** Fire-rate scaling `0.12` → `0.16` per stage (the cap of 2 then arrives at stage 8). Not tested.

## 7. Method

- **Harness:** Playwright with headless Chromium at 390x844. After `SP` loaded, `requestAnimationFrame` was stubbed and `update(1/60)` was driven directly. `Math.random` was seeded so runs are reproducible.
- **Instrumentation:** every shot is tagged with the attack that fired it, and every hit records its source and the bullet's age. Near-player bullets hidden under explosions, clouds, HUD widgets or banners were also tracked.
- **Invulnerable runs:** `player.hp = 1e7` every step, to count hits over a whole stage.
- **Heuristic bots:**

  | Bot | Reaction | Lookahead | Max speed |
  |---|---|---|---|
  | Expert | 0.1 s | 0.45 s | 260 px/s |
  | Human | 0.2 s | 0.3 s | 200 px/s |
  | Novice | 0.3 s | 0.22 s | 150 px/s |

- **Oracle bot:** plans on a 4 px grid over a 1.2 s horizon in 0.05 s steps, and checks its first move exactly frame by frame. The "oracleH" variant ignores shots younger than 0.2 s and is capped at 240 px/s.
- **Seeds:** 5 campaign seeds per bot, 6 per loadout cell, and 2 per boss-lab and wave-fairness cell.
- **Contrast check:** every projectile type was rendered over 4 biomes and pixels were compared with and without the bullet.
- **Limits:**
  - Bots do not learn patterns.
  - Speed never limits a touch bot, so engine speed shows no value here.
  - With 2-6 seeds, differences under about 15% are noise.
  - Only one aspect ratio was tested (H = 584).
