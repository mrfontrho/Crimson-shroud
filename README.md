# Crimson Shroud

A retro top-down sky shooter with a steampunk fantasy theme. You fly an upgradable steam airship against clockwork mechs and dragons. It runs in any phone or desktop browser.

- **Controls:** drag anywhere to steer (your finger never covers the ship). Guns fire automatically. Tap the bomb dial at the bottom left to clear the screen. On a keyboard: arrows or WASD to move, Space to bomb, P or Esc to pause.
- **Structure:** each stage has 5 waves and then a boss: the Brass Colossus, the Elder Wyrm or the Clockwork Dragon. There are four biomes (Rustlands, Ember Peaks, Frostspire, Verdant Mire), and difficulty rises with every stage.
- **Progression:** you collect gear scrap and XP. In the hangar you buy and upgrade parts:
  - Main gun: Repeater, Blunderbuss, Steam Cannon, Tesla Coil
  - Wing pods: Gatling, Seeker Rockets, Flak
  - Plating: Canvas, Iron, Brass, Dragonscale
  - Boiler: Coal, Twin, Aether Turbine
  - Bombs
- **Evolving ship:** the hull grows through four forms as you level up: Cinder Skiff, Brass Corvette (LV3), Iron Frigate (LV7) and Crimson Dreadnought (LV12). Every weapon, armour and engine choice changes how the ship looks.

## Zero-cost tech

- Plain HTML5 canvas and vanilla JavaScript, with no build step and no dependencies.
- All pixel art, terrain, sound effects and music are generated in code (`js/sprites.js`, `js/terrain.js`, `js/audio.js`), so there are no asset files to license.
- Progress saves in the browser (localStorage).
- It installs as an app (PWA) and works offline after the first visit.

## Play it / host it free

**GitHub Pages (free for public repos):**
1. In the repository, go to Settings → Pages.
2. Under Source, choose "Deploy from a branch". Pick the branch and the `/ (root)` folder, then save.
3. After about a minute the game is live at `https://<user>.github.io/<repo>/`.

**On your phone:** open the URL, then add it to your home screen:
- iOS: Share → Add to Home Screen
- Android: menu → Install app

Once added, it launches fullscreen like a native app.

**Locally:** serve the folder with any static server, for example `python3 -m http.server`, then open `http://localhost:8000`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, styles, menus |
| `js/data.js` | Weapons, armour, engines, hulls, enemy stats (tune balance here) |
| `js/sprites.js` | Procedural pixel-art generator, including the evolving player ship |
| `js/terrain.js` | Scrolling island and biome generator |
| `js/audio.js` | Synth sound effects and chiptune sequencer |
| `js/game.js` | Game loop, combat, waves, bosses, HUD, input |
| `js/ui.js` | Title, hangar shop, pause and results screens |
| `sw.js`, `manifest.webmanifest` | Offline and installable app support |
