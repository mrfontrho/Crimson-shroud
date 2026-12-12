# Crimson Shroud playtest report 4: purchase-only redesign

The playtester agent tested commit `1cd9b9f` with about 5,600 headless sorties, including 270 full campaigns from stage 1 to stage 9. The bots dodge for real: they plan paths against the bullets they have noticed, with a reaction delay and some missed shots. Their measured hit rates are in the table below. The agent could not write files, so its report was saved here from its hand-back and shortened. Raw scripts and logs were in the session scratchpad (`playtest/v4/`).

## Verdict

**Current build: Fun 5/10, Balance 3/10. With the tested bundle (P3): about Fun 7/10, Balance 7/10.**

- **Only the free Pressure Repeater works.** At the same level, the Steam Lance, Arc Coil and Blunderbuss take 3 to 18 times as long to kill a boss. Campaigns forced onto them got stuck for 12 sorties in a row.
- **The economy roughly hits its target.** The first level-5 main gun arrives at about stage 5 for a gun-first buyer and stage 8 to 9 for a balanced buyer. Buyers make about 1.4 purchases per stage.
- **The bots found stage 1 safe and bosses never threatening.** This conflicts with the owner's own play: they said build 5 difficulty "is much better tuned now". The difficulty items are therefore held for the owner to decide (see below).

## Bot hit rates

**Hit rate** is hits divided by enemy shots that came within the graze zone.

| Bot | Hit rate, stages 1–3 / 4–6 / 7–9 | Hits per minute | Speed |
|---|---|---|---|
| Novice | 0.25 / 0.21 / 0.22 | 3.9 / 6.6 / 9.5 | 55 px/s |
| Average | 0.12 / 0.12 / 0.16 | 1.4 / 2.8 / 5.7 | 67–80 px/s |
| Skilled | 0.06 / 0.09 / 0.14 | 0.3 / 1.2 / 3.1 | 80–111 px/s |

A ship that never moves dies in wave 1 after 19 seconds.

## Weapon parity (boss kill time, relative to the Repeater at the same level)

| Gun | Before | With P3 |
|---|---|---|
| Steam Lance | 3.1–3.3× | 0.81–1.03× |
| Arc Coil | 2.8–7.6× | 0.87–1.14× |
| Blunderbuss | could not reach the boss | 0.64–0.95× (still the riskiest gun) |

**Wing share of total damage:**
- Before: Gatling 13%, Rockets 29%, Drones 42%.
- With P3: 25%, 27% and 35%.
- Cog Shield deals almost no damage but blocks about 200 shots per stage and halves hits taken.

## Changes applied (build 6)

1. **Steam Lance:**
   - Damage `42+15l` → `115+41l`.
   - Charge time `1.45-0.06l` → `1.16-0.048l`.
   - Trickle fire `(2+c)` → `(4+2c)`.
2. **Arc Coil:**
   - Damage `7+3l` → `18+7.7l`.
   - The fallback bolt now does full damage instead of 0.6×.
3. **Blunderbuss:**
   - Damage `5+1.4l` → `9+2.5l`.
   - Pellet life 0.42 s → 0.7 s.
   - Falloff `clamp(1.6-1.8t, 0.5, 1.6)` instead of `clamp(1.6-3.2t, 0.35, 1.6)`.
   - Pellets now smash every enemy shot except heavy shells.
4. **Wings:** Gatling damage `2.6+0.9l` → `6+1.9l`; Drones copy at `0.18+0.04l` power instead of `0.25+0.05l`.
5. **Hitboxes:** hulls 3 and 4 use 7.5×11.5 and 8×12 instead of 9×13 and 10×14. Before this, bigger hulls took 40–120% more hits.
6. **Later guns are cheaper:**
   - Steam Lance: price 1800 → 1200, upgrade base 380 → 300.
   - Arc Coil: price 3600 → 2400, upgrade base 520 → 330.
7. **Iron Frigate price:** 5000 → 3500. At 0.6 shield per 100 scrap it was a trap.
8. **Trade-in:** a newly bought main gun starts one level below your current gun, up to level 4. Switching guns used to cost 2–4 extra deaths.
9. **Bugs fixed:**
   - Wings could be bought on the starter hull, where they do nothing.
   - Hangar DPS estimates were wrong for the Repeater (ignored pressure) and the Blunderbuss (ignored range).
   - The Repeater's description understated its pressure bonus.
   - The README still described XP and levels.
   - Dead flak and shell code was removed.

## Held for the owner (would change overall difficulty)

These items were tested as part of P3. They were not applied because the owner called the current difficulty well tuned.

- **Early threat:**
  - Stage-1 enemy types unlock one wave earlier.
  - Spawn interval `3.0-0.22w-0.2(st-1)` → `2.6-0.22w-0.15(st-1)`.
  - Fire factor `min(2, 1.1+0.16(st-1))` → `min(2, 1.4+0.1(st-1))`.
  - Hit damage `1+0.1(st-1)` → `1.35+0.065(st-1)`.
  - Effect for an average bot: stage-1 first-try wins drop from 100% to 86%. Novices on Normal would need about 5 tries.
- **Lower scrap** for wyrm, drake, gunship, zeppelin, strider and bunker, to offset the extra spawns.
- **Gentler Easy:** damage 0.7 → 0.6, fire 0.8 → 0.7.
- **Boss health:** ×1.3 → ×1.5, which makes fights about 15% longer.
