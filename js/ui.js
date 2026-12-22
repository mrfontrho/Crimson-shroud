'use strict';
// ---- HTML overlay screens: title, hangar (loadout + workshop), pause, results ----

const $ = id => document.getElementById(id);
const UI = {
  tab: 'main',
  previewCache: new Map(),
  bayPuffs: [],

  show(name) {
    for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== name;
    if (name === 'hangar') this.renderHangar();
    if (name === 'title') this.renderTitle();
    if (name === 'pause') { this.renderToggles(); $('pQuit').textContent = 'Abandon sortie (keep ' + Math.round((DIFFS[save.diff] || DIFFS.normal).salv * 100) + '% scrap)'; }
  },

  // ---------- title ----------
  renderTitle() {
    const fresh = save.hull === 1 && save.stage === 1 && save.best === 1 && save.scrap === 0;
    $('tPlay').textContent = fresh ? 'Take flight' : 'Continue · Stage ' + save.stage;
    $('tNew').hidden = fresh;
    $('tNew').textContent = 'New game';
    $('tNew').dataset.armed = '';
    this.renderToggles();
    this.renderDiff();
  },
  renderToggles() {
    for (const b of document.querySelectorAll('[data-tg]')) {
      const k = b.dataset.tg; b.setAttribute('aria-pressed', save[k] ? 'true' : 'false');
      b.textContent = (k === 'music' ? 'Music ' : 'Sound ') + (save[k] ? 'on' : 'off');
    }
    AU.sfxOn = save.sfx; AU.musicOn = save.music;
  },

  renderDiff() {
    if (!DIFFS[save.diff]) save.diff = 'normal';
    for (const b of document.querySelectorAll('[data-diff]')) b.setAttribute('aria-pressed', b.dataset.diff === save.diff ? 'true' : 'false');
    const d = DIFFS[save.diff];
    $('diffNote').textContent = save.diff === 'easy' ? 'Gentler fire, softer hits, 80% salvage' : save.diff === 'hard' ? 'Denser fire, heavier hits, +25% scrap, 40% salvage' : 'The intended challenge · ' + Math.round(d.salv * 100) + '% salvage if downed';
  },

  // ---------- hangar ----------
  preview(over) {
    const cfg = shipCfg(over), key = JSON.stringify(cfg);
    let u = this.previewCache.get(key);
    if (!u) { u = buildShip(cfg)[0].img.toDataURL(); this.previewCache.set(key, u); }
    return u;
  },
  renderHangar() {
    const tier = save.hull, hull = HULLS[tier - 1], next = HULLS[tier];
    $('hullName').textContent = hull.name;
    $('lvlLine').textContent = 'Stage ' + save.stage + (next ? ' · next hull: ' + next.name : ' · Final hull');
    $('scrapTxt').innerHTML = '<i class="g"></i>' + save.scrap.toLocaleString();
    const st = stats(), dps = dpsOf(save.load);
    const bars = [
      ['Boss DPS', Math.round(dps.boss), dps.boss / 800],
      ['Swarm DPS', Math.round(dps.swarm), dps.swarm / 1000],
      ['Plating', Math.round(st.dr * 100) + '%', st.dr / 0.45],
      ['Speed', Math.round(st.spd), (st.spd - 120) / 160],
      ['Shield', st.maxHp, st.maxHp / 430],
    ];
    $('stats').innerHTML = bars.map(([n, v, f]) => `<div class="st"><span>${n}</span><b>${v}</b><i><u style="width:${Math.round(clamp(f, 0.04, 1) * 100)}%"></u></i></div>`).join('');
    const tabs = [['hull', 'Hull'], ['main', 'Main gun'], ['wing', 'Wings'], ['armor', 'Plating'], ['engine', 'Boiler'], ['bombs', 'Refit']];
    $('tabs').innerHTML = tabs.map(([k, n]) => `<button class="tab" data-tab="${k}" aria-selected="${this.tab === k}">${n}</button>`).join('');
    $('list').innerHTML = this.renderList(tier);
    const th = THEMES[(save.stage - 1) % THEMES.length];
    $('launch').innerHTML = `Launch <small>Stage ${save.stage} · ${th.name}</small>`;
  },
  renderList(tier) {
    const cat = this.tab, g = '<i class="g"></i>';
    if (cat === 'hull') {
      return HULLS.map((h, i) => {
        const t = i + 1, own = save.hull >= t, nextUp = t === save.hull + 1, locked = save.best < h.req;
        let acts;
        if (own) acts = t === save.hull ? '<span class="tag on">Flying</span>' : '<span class="tag">Outgrown</span>';
        else if (!nextUp) acts = `<span class="tag lock">${g}${h.price.toLocaleString()}</span>`;
        else if (locked) acts = `<span class="tag lock">Stage ${h.req}</span>`;
        else acts = `<button class="btn" data-act="hull" ${save.scrap < h.price ? 'data-poor="1"' : ''}>${g}${h.price.toLocaleString()}</button>`;
        return `<div class="item${t === save.hull ? ' eq' : ''}${!own && (locked || !nextUp) ? ' locked' : ''}"><img src="${this.preview({ tier: t })}" alt=""><div class="info"><b>${h.name}</b><p>${h.note}</p><small>+${h.hp} shield · ${bombCap(t)} bomb racks</small></div><div class="acts">${acts}</div></div>`;
      }).join('');
    }
    if (cat === 'bombs') {
      const cap = bombCap(tier), can = save.bombs < cap;
      return `<div class="item"><img src="${SP.bombIcon.img.toDataURL()}" alt=""><div class="info"><b>Aether bombs</b><p>Tap the bomb dial in flight to wipe every shot from the sky and scorch all foes.</p><small>Carrying ${save.bombs} of ${cap} · capacity grows with your hull</small></div>
        <div class="acts">${can ? `<button class="btn" data-act="bomb" ${save.scrap < bombPrice(save.stage) ? 'data-poor="1"' : ''}>${g}${bombPrice(save.stage)}</button>` : '<span class="tag">Full</span>'}</div></div>`
        + `<div class="item"><img src="${this.preview({})}" alt=""><div class="info"><b>Reinforced frame</b><p>Riveted bracing through the whole hull. Each rank adds 10 shield to every hull you fly.</p><small>Rank ${save.reinf || 0} of ${REINF_MAX} · +${(save.reinf || 0) * 10} shield</small></div>
        <div class="acts">${(save.reinf || 0) < REINF_MAX ? `<button class="btn up" data-act="reinf" ${save.scrap < reinfCost((save.reinf || 0) + 1) ? 'data-poor="1"' : ''}>Rank up ${g}${reinfCost((save.reinf || 0) + 1)}</button>` : '<span class="tag">Max</span>'}</div></div>`;
    }
    const src = { main: MAINS, wing: WINGS, armor: ARMORS, engine: ENGINES }[cat];
    let head = '';
    if (cat === 'wing' && tier < 2) head = `<p class="note">Wing mounts need the Brass Corvette hull or better (Hull tab).</p>`;
    return head + Object.entries(src).map(([id, it]) => {
      const own = save.own[id], eq = save.load[cat] === id, locked = save.best < it.req, lv = save.lv[id] || 1;
      let line = '';
      if (cat === 'main' || (cat === 'wing' && id !== 'none')) line = this.wline(id, it, lv);
      if (cat === 'main' && !own && !locked) line += ` · trade-in: starts at Lv${Math.max(1, Math.min(4, (save.lv[save.load.main] || 1) - 1))}`;
      if (cat === 'armor') line = `Blocks ${Math.round(it.dr * 100)}% · speed ×${it.spd} · +${it.hp} shield`;
      if (cat === 'engine') line = `Speed ×${it.spd}` + (it.regen ? ` · mends ${it.regen}/s` : '');
      const mx = maxLvFor(tier);
      const pips = it.up ? `<span class="pips" aria-label="Level ${lv} of ${mx}">${Array.from({ length: mx }, (_, k) => k + 1).map(i => `<em class="${i <= lv && own ? 'on' : ''}${i > 5 ? ' mw' : ''}"></em>`).join('')}</span>` : '';
      let acts = '';
      if (locked) acts = `<span class="tag lock">Stage ${it.req}</span>`;
      else if (cat === 'wing' && id !== 'none' && tier < 2 && !own) acts = '<span class="tag lock">Needs Corvette</span>';
      else if (!own) acts = `<button class="btn" data-act="buy" data-id="${id}" ${save.scrap < it.price ? 'data-poor="1"' : ''}>${g}${it.price}</button>`;
      else {
        acts = eq ? '<span class="tag on">Equipped</span>' : `<button class="btn ghost" data-act="equip" data-id="${id}">Equip</button>`;
        if (it.up && lv < mx) acts += `<button class="btn up" data-act="up" data-id="${id}" ${save.scrap < upCost(it, lv) ? 'data-poor="1"' : ''}>${lv >= 5 ? 'Masterwork' : 'Upgrade'} ${g}${upCost(it, lv)}</button>`;
        else if (it.up) acts += lv >= 5 && mx === 5 ? '<span class="tag">Max · masterwork at Dreadnought</span>' : '<span class="tag">Max</span>';
      }
      const over = {}; over[cat] = id;
      return `<div class="item${eq ? ' eq' : ''}${locked ? ' locked' : ''}"><img src="${this.preview(over)}" alt=""><div class="info"><b>${it.name}</b><p>${it.desc}</p>${line ? `<small>${line}</small>` : ''}${pips}</div><div class="acts">${acts}</div></div>`;
    }).join('');
  },
  act(a, id) {
    const cat = this.tab, src = { main: MAINS, wing: WINGS, armor: ARMORS, engine: ENGINES }[cat];
    if (a === 'bomb') {
      const c = bombPrice(save.stage);
      if (save.scrap < c || save.bombs >= bombCap(save.hull)) return this.deny();
      save.scrap -= c; save.bombs++; AU.play('buy');
    } else if (a === 'hull') {
      const h = HULLS[save.hull]; if (!h || save.scrap < h.price || save.best < h.req) return this.deny();
      save.scrap -= h.price; save.hull++; AU.play('level');
    } else if (a === 'reinf') {
      const r = (save.reinf || 0) + 1, c = reinfCost(r);
      if (save.scrap < c || r > REINF_MAX) return this.deny();
      save.scrap -= c; save.reinf = r; AU.play('buy');
    } else if (a === 'buy') {
      const it = src[id]; if (save.scrap < it.price || save.best < it.req || (cat === 'wing' && save.hull < 2)) return this.deny();
      // trade-in: a new main gun starts one level below the gun you fly now
      const start = cat === 'main' ? Math.max(1, Math.min(4, (save.lv[save.load.main] || 1) - 1)) : 1;
      save.scrap -= it.price; save.own[id] = 1; if (it.up) save.lv[id] = start; save.load[cat] = id; AU.play('buy');
    } else if (a === 'equip') { save.load[cat] = id; AU.play('click'); }
    else if (a === 'up') {
      const it = src[id], lv = save.lv[id] || 1, c = upCost(it, lv); if (save.scrap < c || lv >= maxLvFor(save.hull)) return this.deny();
      save.scrap -= c; save.lv[id] = lv + 1; AU.play('buy');
      this.bayPuffs.push(...Array.from({ length: 10 }, () => ({ x: 80 + rnd(-30, 30), y: 55 + rnd(-20, 20), r: rnd(2, 5), life: 0.8, vy: -rnd(10, 30), col: '#ffe870' })));
    }
    writeSave(); this.renderHangar();
  },
  // one-line stats for a weapon at a level
  wline(id, it, lv) {
    const d = wDmg(it, lv), r = wRate(it, lv), c = Math.min(5, lv);
    switch (id) {
      case 'repeater': return `${c < 3 ? 2 : 3} slugs × ${d.toFixed(1)} · ${(1 / r).toFixed(1)}-${(1 / (r * 0.65)).toFixed(1)} volleys/s`;
      case 'scatter': return `${6 + (c >= 3 ? 2 : 0) + (c >= 5 ? 2 : 0)} pellets × ${d.toFixed(1)} (up to ×1.6 point-blank) · ${(1 / r).toFixed(1)}/s`;
      case 'saw': return `${c >= 3 ? 2 : 1} blade${c >= 3 ? 's' : ''} · ${Math.round(d)} per bite, 10 bites/s while touching`;
      case 'cannon': return `Beam ${Math.round(d)} every ${(r * (c >= 5 ? 0.85 : 1)).toFixed(2)}s · pierces everything`;
      case 'tesla': return `Zap ${d.toFixed(1)} per foe nearby · ${(1 / r).toFixed(1)}/s · discharge ${Math.round(d * (c >= 5 ? 8 : 5))}`;
      case 'gatling': return `${d.toFixed(1)} per shot · ${(1 / r).toFixed(1)} shots/s${c >= 5 ? ' ×2 barrels' : ''}`;
      case 'rockets': return `${c >= 5 ? 6 : 4} rockets × ${Math.round(d)} + splash · every ${r.toFixed(2)}s`;
      case 'flak': return `Drones copy your main gun at ${Math.round(d * 100)}% each`;
      case 'dynamo': return `Up to 8 strikes × ${Math.round(d)} · full charge in ${r.toFixed(2)}s of flying`;
      case 'cog': return `${c >= 5 ? 3 : c >= 3 ? 2 : 1} cog${c >= 3 ? 's' : ''} · grinds ${Math.round(d)} per tick · blocks shots`;
    }
    return '';
  },
  deny() { AU.play('deny'); const s = $('scrapTxt'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); },

  bayShip: null, bayKey: '',
  drawBay() {
    if (state !== 'hangar') return;
    const c = $('bay'), g = c.getContext('2d'), w = c.width, h = c.height;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#231710'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2e2018'; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) g.fillRect(x, y, 16, 16);
    g.fillStyle = '#4a3424'; for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) g.fillRect(x, y, 1, 1);
    for (let x = -h; x < w; x += 12) { g.fillStyle = '#c89a2a'; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 6, h); g.lineTo(x + 12, h - 6); g.lineTo(x + 6, h - 6); g.fill(); }
    g.fillStyle = '#140c0a'; g.fillRect(0, h - 7, w, 1);
    const key = JSON.stringify(shipCfg());
    if (key !== this.bayKey) { this.bayKey = key; this.bayShip = buildShip(shipCfg()); }
    const s = this.bayShip[Math.floor(time * 24) % 2], z = 2, x = Math.round(w / 2 - s.w * z / 2), y = Math.round(h / 2 - 4 - s.h * z / 2 + Math.sin(time * 2) * 2);
    g.globalAlpha = 0.35; g.drawImage(s.shadow, x + 8, y + 12, s.w * z, s.h * z); g.globalAlpha = 1;
    if (Math.random() < 0.3) for (const st of s.stacks) this.bayPuffs.push({ x: w / 2 + st.x * z, y: y + (st.y + s.h / 2) * z + 6, r: 2, life: 0.9, vy: 22, col: save.load.engine === 'aether' ? '#c07aff' : '#e6eaf0' });
    for (const p of this.bayPuffs) { p.life -= 1 / 60; p.y += p.vy / 60; p.r += 0.08; g.globalAlpha = Math.max(0, p.life) * 0.7; g.fillStyle = p.col; g.fillRect(Math.round(p.x - p.r), Math.round(p.y - p.r), Math.round(p.r * 2), Math.round(p.r * 2)); }
    g.globalAlpha = 1;
    g.drawImage(s.img, x, y, s.w * z, s.h * z);
    this.bayPuffs = this.bayPuffs.filter(p => p.life > 0);
  },

  // ---------- results ----------
  showResult(r) {
    $('rTitle').textContent = r.won ? 'Stage ' + r.stage + ' cleared' : 'Downed';
    $('rTitle').className = r.won ? '' : 'bad';
    $('rSub').textContent = r.won ? 'The skies over ' + THEMES[(r.stage - 1) % THEMES.length].name + ' are yours.' : 'Your crew salvaged ' + Math.round((r.salv ?? 0.6) * 100) + '% of the scrap from the wreck.';
    const g = '<i class="g"></i>';
    $('rRows').innerHTML = [
      ['Foes downed', r.kills],
      ['Best chain', 'x' + (r.chain || 0)],
      ['Scrap collected', g + r.scrap.toLocaleString()],
      ['Banked', g + r.earned.toLocaleString()],
      ['Hull', HULLS[save.hull - 1].name],
    ].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    this.show('result');
  },
};

// ---------- wiring ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  AU.init(); AU.resume();
  if (t.dataset.tg) { const k = t.dataset.tg; save[k] = !save[k]; writeSave(); UI.renderToggles(); if (k === 'music' && !save.music) AU.stopMusic(); if (k === 'music' && save.music) AU.startMusic(state === 'play' || state === 'pause' ? (sortie && sortie.phase === 'boss' ? 'boss' : 'stage') : 'menu'); return; }
  if (t.dataset.diff) { save.diff = t.dataset.diff; writeSave(); AU.play('click'); UI.renderDiff(); return; }
  if (t.dataset.tab) { UI.tab = t.dataset.tab; AU.play('click'); UI.renderHangar(); return; }
  if (t.dataset.act) { UI.act(t.dataset.act, t.dataset.id); return; }
  switch (t.id) {
    case 'tPlay': state = 'hangar'; UI.show('hangar'); AU.play('click'); AU.startMusic('menu'); break;
    case 'tNew':
      if (!t.dataset.armed) { t.dataset.armed = '1'; t.textContent = 'Tap again to erase progress'; return; }
      save = defSave(); writeSave(); UI.previewCache.clear(); newTerrain(1); UI.renderTitle(); AU.play('deny'); break;
    case 'launch': UI.show(null); startSortie(); break;
    case 'hBack': state = 'title'; newTerrain(save.stage); UI.show('title'); break;
    case 'pResume': resumeGame(); break;
    case 'pQuit': state = 'play'; UI.show(null); endSortie(false); break;
    case 'rHangar': sortie = null; newTerrain(save.stage); state = 'hangar'; UI.show('hangar'); break;
  }
});

// ---------- boot ----------
function boot() {
  SP = buildSprites();
  document.documentElement.style.setProperty('--gear', `url(${SP.gear[0].img.toDataURL()})`);
  fit();
  newTerrain(save.stage);
  AU.sfxOn = save.sfx; AU.musicOn = save.music;
  UI.show('title');
  document.body.classList.add('ready');
  requestAnimationFrame(t => { last = t; frame(t); });
  AU.wantMusic = 'menu';
}
Promise.race([
  (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('8px "Press Start 2P"'), document.fonts.load('20px VT323')]) : Promise.resolve(),
  new Promise(r => setTimeout(r, 1800)),
]).catch(() => { }).then(boot);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
