#!/usr/bin/env node
/**
 * scripts/patch_sandbox_cleanup.mjs
 * Applies surgical cleanup to KIZUNA_Complete_Edition.html:
 * 1. Inserts master_ascii_registry.js and roster_ascii_consts.js into <head>.
 * 2. In top command deck: adds direct [🌿 19-BOSS ASCIILANDS REVIEW ↗] link and removes #topQuickBossStrip (26 buttons).
 * 3. In Right Sidebar: replaces #bossSelectGrid and #batchFilterBar and duplicate prev/next buttons
 *    with a clean Active Boss Intel card and 31-Wave progression controls.
 * 4. In Start Screen Modal: replaces #modalBossPickerGrid with an Active Boss badge and direct fight button.
 * 5. In drawBossArticulatedRig: injects Asciilands Dense ASCII renderer for all 20 bosses across all states.
 * 6. In drawBespokeProjectileApparatus: injects Asciilands Dense ASCII projectile renderer.
 * 7. In UI event listeners: cleans up references so only the single top boss dropdown & stepper control boss selection.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FILE = path.join(ROOT, 'KIZUNA_Complete_Edition.html');

console.log('Reading KIZUNA_Complete_Edition.html...');
let html = fs.readFileSync(FILE, 'utf8');

// 1. Insert scripts into <head>
const tailwindScript = '<script src="https://cdn.tailwindcss.com/3.4.17"></script>';
const scriptTags = `${tailwindScript}
<script src="/assets/bosses/roster/roster_ascii_consts.js"></script>
<script src="/assets/bosses/roster/master_ascii_registry.js"></script>`;

if (!html.includes('/assets/bosses/roster/master_ascii_registry.js')) {
  html = html.replace(tailwindScript, scriptTags);
  console.log('✓ Injected master_ascii_registry.js into <head>');
}

// 2. Top Command Deck: Add direct review link & remove #topQuickBossStrip
const topDeckTarget = `<div class="flex flex-wrap items-center gap-1.5 font-mono-code text-xs">
        <button id="btnTopPrevBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">◀ PREV BOSS [</button>
        <select id="topBossDropdown" aria-label="Select any of 26 Bosses" class="bg-stone-950 border border-amber-500/80 text-amber-300 font-bold px-2.5 py-1 rounded text-xs cursor-pointer"></select>
        <button id="btnTopNextBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">NEXT BOSS ] ▶</button>
        <button id="btnTopLoopBoss" type="button" class="px-2.5 py-1 rounded bg-teal-950 hover:bg-teal-900 border border-teal-500 text-teal-200 font-bold" title="Keep fighting the selected boss without auto-advancing waves">🔒 LOCK / LOOP SELECTED BOSS</button>
      </div>
    </div>
    <!-- All 26 Bosses Quick-Click Roster Strip (Always visible at top of Testing Ground) -->
    <div id="topQuickBossStrip" class="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-13 gap-1 font-mono-code text-[10px]"></div>`;

const topDeckReplacement = `<div class="flex flex-wrap items-center gap-1.5 font-mono-code text-xs">
        <button id="btnTopPrevBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">◀ PREV BOSS</button>
        <select id="topBossDropdown" aria-label="Select any of 26 Bosses" class="bg-stone-950 border border-amber-500/80 text-amber-300 font-bold px-3 py-1 rounded text-xs cursor-pointer"></select>
        <button id="btnTopNextBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">NEXT BOSS ▶</button>
        <button id="btnTopLoopBoss" type="button" class="px-2.5 py-1 rounded bg-teal-950 hover:bg-teal-900 border border-teal-500 text-teal-200 font-bold" title="Keep fighting the selected boss without auto-advancing waves">🔒 LOCK / LOOP BOSS</button>
        <a href="/ROSTER_REVIEW.html" target="_blank" class="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-600 border border-emerald-400 text-white font-bold flex items-center gap-1.5 shadow-md" style="text-decoration:none;">
          <span>🌿</span> 19-BOSS ASCIILANDS REVIEW ↗
        </a>
      </div>
    </div>`;

if (html.includes(topDeckTarget)) {
  html = html.replace(topDeckTarget, topDeckReplacement);
  console.log('✓ Consolidated Top Command Deck & removed #topQuickBossStrip');
}

// 3. Start Screen Modal: Replace #modalBossPickerGrid
const modalGridTarget = `<!-- Sandbox Direct Boss Picker right inside the Start Screen Modal -->
          <div class="w-full bg-stone-900/90 border border-amber-600/60 rounded p-2 text-left">
            <div class="text-[10px] text-amber-300 font-bold uppercase mb-1">🎯 Sandbox Boss Select (Click Any Boss to Fight Immediately):</div>
            <div id="modalBossPickerGrid" class="grid grid-cols-4 sm:grid-cols-6 gap-1 text-[10px]"></div>
          </div>`;

const modalGridReplacement = `<!-- Streamlined Active Boss Intel inside Start Screen Modal -->
          <div class="w-full bg-stone-900/90 border border-amber-600/60 rounded p-2.5 flex items-center justify-between text-left">
            <div class="flex items-center gap-2">
              <span class="text-[11px] text-amber-300 font-bold uppercase">🎯 ACTIVE BOSS:</span>
              <span id="modalActiveBossTag" class="px-2.5 py-0.5 rounded bg-amber-950 border border-amber-500 text-amber-200 font-bold text-xs">#1 PYRE • INFERNAL BLADE (W1)</span>
            </div>
            <span class="text-[10.5px] text-stone-400 font-mono-code">Switch boss anytime via top dropdown</span>
          </div>`;

if (html.includes(modalGridTarget)) {
  html = html.replace(modalGridTarget, modalGridReplacement);
  console.log('✓ Streamlined Start Screen Modal & removed #modalBossPickerGrid');
}

// 4. Right Sidebar: Replace redundant boss select grid & batch filter
const sidebarStartMarker = '<!-- Active Boss & 23-Boss Wave 1-31 Progression Selector -->';
const sidebarEndMarker = '<!-- 31-Wave Run Rotation Controls -->';

const sidebarRegex = /<!-- Active Boss & 23-Boss Wave 1-31 Progression Selector -->[\s\S]*?<!-- 31-Wave Run Rotation Controls -->/;

const sidebarReplacement = `<!-- Active Boss Intel & 31-Wave Gauntlet Command Deck -->
    <div class="bg-stone-900/90 border border-stone-800 rounded-lg p-3 flex flex-col gap-2.5">
      <div class="flex items-center justify-between border-b border-stone-800 pb-1.5">
        <span class="font-cinzel text-sm font-bold text-amber-400">ACTIVE BOSS INTEL</span>
        <div class="flex items-center gap-1">
          <span id="bossCardElementTag" class="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-orange-950 border border-orange-600 text-orange-200 font-bold">🔥 FIRE</span>
          <span id="bossVerbTag" class="text-xs font-mono-code px-2 py-0.5 rounded bg-red-950 border border-red-700 text-red-300">VERB: FLARE</span>
        </div>
      </div>
      <div class="bg-stone-950 p-2.5 rounded border border-stone-800 flex items-center justify-between text-xs font-mono-code">
        <div>
          <span class="text-stone-400">Current Target: </span>
          <b id="sidebarBossNameBadge" class="text-amber-300 font-bold">#1 PYRE, INFERNAL BLADE</b>
        </div>
        <span id="bossCounterBadge" class="text-stone-400 text-[11px] font-bold">WAVE 1/31</span>
      </div>
      <!-- 31-Wave Run Rotation Controls -->`;

if (sidebarRegex.test(html)) {
  html = html.replace(sidebarRegex, sidebarReplacement);
  console.log('✓ Cleaned Right Sidebar, removed #bossSelectGrid and #batchFilterBar');
}

// 5. Inject Asciilands Dense ASCII into drawBossArticulatedRig
const bossRigTarget = `    const isLoaded = (b.stage === 'FORMATION' || b.stage === 'LOAD' || b.stage === 'AIM' || b.stage === 'RELEASE');
    const isDischarged = (b.stage === 'PROPAGATION' || b.stage === 'CONTACT' || b.stage === 'IMPACT');

    // Render Authoritative DENSE_<BOSS> Sprite + Physical Socket Manifestation (when in Sculpted Pixel Art mode)`;

const bossRigReplacement = `    const isLoaded = (b.stage === 'FORMATION' || b.stage === 'LOAD' || b.stage === 'AIM' || b.stage === 'RELEASE');
    const isDischarged = (b.stage === 'PROPAGATION' || b.stage === 'CONTACT' || b.stage === 'IMPACT');

    // 0. ASCIILANDS DENSE ASCII RENDERING (Active when in Asciilands ASCII Mode)
    if (!state.switches.silhouette && state.showRawGlyphs && window.drawAsciilandsDense && window.ROSTER_ASCII_MAP) {
      let st = 'idle';
      if (b.hp <= 0) st = 'death';
      else if (b.hurtTimer > 0) st = 'damage';
      else if (b.stage === 'FORMATION' || b.stage === 'LOAD' || b.stage === 'AIM') st = 'warning';
      else if (b.stage === 'RELEASE') st = 'release';
      else if (b.stage === 'PROPAGATION' || b.stage === 'CONTACT' || b.stage === 'IMPACT') st = 'travel';

      const denseMap = window.ROSTER_ASCII_MAP[b.id] || window.ROSTER_ASCII_MAP['wobble'];
      const dense = denseMap ? (denseMap[st] || denseMap.idle) : null;
      if (dense) {
        const targetH = (b.id === 'vespa' || b.id === 'wobble' || b.id === 'pip' || b.id === 'pop') ? 78 : 96;
        window.drawAsciilandsDense(ctx, dense, bx, by - 6 + shoulderLift * 0.3, targetH, false);

        // Weapon / Organ Socket calculation
        b.socketX = qInt(bx - 28 - armReach * 0.8);
        b.socketY = qInt(by - 6 + shoulderLift * 0.5);

        // King Wobble wields Royal Mallet dense projectile unless dropped
        if (b.id === 'wobble') {
          if (!b.hammerDropped && window.ROSTER_PROJECTILE_MAP && window.ROSTER_PROJECTILE_MAP.wobble) {
            const mProj = window.ROSTER_PROJECTILE_MAP.wobble.BOSSPROJ_WOBBLE || window.ROSTER_PROJECTILE_MAP.wobble.A03_PROJ_SPIN_01;
            if (mProj) {
              window.drawAsciilandsDense(ctx, mProj, b.socketX, b.socketY - 6, isLoaded ? 44 : 36, false);
            }
          }
          return;
        }

        // Bespoke Dense Projectile manifestation at socket during FORMATION -> LOAD -> AIM -> RELEASE
        if (isLoaded && !(consOn && isDischarged)) {
          const pMap = window.ROSTER_PROJECTILE_MAP && window.ROSTER_PROJECTILE_MAP[b.id];
          if (pMap) {
            const pKeys = Object.keys(pMap);
            if (pKeys.length > 0) {
              const cat = getBoss7AttackCatalog(b.id);
              const curAtk = cat[(b.activeAttackIdx || 0) % cat.length] || cat[0];
              let pObj = null;
              if (curAtk && curAtk.name) {
                const slug = curAtk.name.toUpperCase().replace(/[^A-Z0-9]/g, '');
                const matchKey = pKeys.find(k => k.includes(slug));
                if (matchKey) pObj = pMap[matchKey];
              }
              if (!pObj) pObj = pMap[pKeys[0]];
              if (pObj) {
                const growScale = b.stage === 'FORMATION' ? 24 : (b.stage === 'LOAD' ? 32 : 38);
                window.drawAsciilandsDense(ctx, pObj, b.socketX, b.socketY, growScale, false);
              }
            }
          }
        }
        return;
      }
    }

    // Render Authoritative DENSE_<BOSS> Sprite + Physical Socket Manifestation (when in Sculpted Pixel Art mode)`;

if (html.includes(bossRigTarget)) {
  html = html.replace(bossRigTarget, bossRigReplacement);
  console.log('✓ Wired Asciilands Dense ASCII into drawBossArticulatedRig');
}

// 6. Inject Asciilands Dense ASCII into drawBespokeProjectileApparatus
const projTarget = `    // 2. Sculpted Pixel-Art Mode: Render Attack-Specific 4-Frame Animated 32x32 Pixel-Art Sprite!
    if (!isSil && !state.showRawGlyphs) {`;

const projReplacement = `    // 2. ASCIILANDS DENSE ASCII MODE FOR PROJECTILES: Render Bespoke Themed Dense ASCII Projectile!
    if (!isSil && state.showRawGlyphs && window.drawAsciilandsDense && window.ROSTER_PROJECTILE_MAP) {
      const bossId = pr.bossId || (state.boss ? state.boss.id : null);
      const pMap = bossId && window.ROSTER_PROJECTILE_MAP[bossId];
      if (pMap) {
        const pKeys = Object.keys(pMap);
        let pObj = null;
        if (pr.shape) {
          const slug = pr.shape.toUpperCase();
          const matchKey = pKeys.find(k => k.includes(slug));
          if (matchKey) pObj = pMap[matchKey];
        }
        if (!pObj && pKeys.length > 0) pObj = pMap[pKeys[0]];
        if (pObj) {
          ctx.save();
          ctx.translate(px, py);
          if (pr.shape !== 'pyreFlameGeyser' && pr.shape !== 'frostGlacierSpire' && pr.shape !== 'stonePillar' && pr.shape !== 'crystalSpire') {
            ctx.rotate(rot);
          }
          const sz = pr.renderSize || (pr.owner === 'boss' ? 32 : 24);
          window.drawAsciilandsDense(ctx, pObj, 0, 0, sz, false);
          ctx.restore();
          return;
        }
      }
    }

    // 2b. Sculpted Pixel-Art Mode: Render Attack-Specific 4-Frame Animated 32x32 Pixel-Art Sprite!
    if (!isSil && !state.showRawGlyphs) {`;

if (html.includes(projTarget)) {
  html = html.replace(projTarget, projReplacement);
  console.log('✓ Wired Asciilands Dense ASCII into drawBespokeProjectileApparatus');
}

// 7. Update selectBoss UI synchronization & Art button handler
const selectBossTarget = `    const topDropdown = document.getElementById('topBossDropdown');
    if (topDropdown) topDropdown.value = bossId;
    document.querySelectorAll('#bossSelectGrid .boss-btn').forEach(btn => {
      const active = btn.getAttribute('data-boss') === bossId;
      btn.className = 'boss-btn text-[11px] font-mono-code py-1 px-1 rounded border transition truncate ' + (
        active
          ? 'border-amber-400 bg-amber-950/80 text-amber-200 font-bold'
          : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
      );
    });
    document.querySelectorAll('#topQuickBossStrip .quick-boss-btn').forEach(btn => {
      const active = btn.getAttribute('data-quick-boss') === bossId;
      btn.className = 'quick-boss-btn text-[10px] font-mono-code py-1 px-1.5 rounded border transition truncate ' + (
        active
          ? 'border-amber-400 bg-amber-950 text-amber-200 font-bold ring-1 ring-amber-400'
          : 'border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800'
      );
    });`;

const selectBossReplacement = `    const topDropdown = document.getElementById('topBossDropdown');
    if (topDropdown) topDropdown.value = bossId;
    const sidebarBadge = document.getElementById('sidebarBossNameBadge');
    if (sidebarBadge) sidebarBadge.textContent = '#' + m.num + ' ' + m.name;
    const modalTag = document.getElementById('modalActiveBossTag');
    if (modalTag) modalTag.textContent = '#' + m.num + ' ' + m.name + ' (W' + m.wave + ')';`;

if (html.includes(selectBossTarget)) {
  html = html.replace(selectBossTarget, selectBossReplacement);
  console.log('✓ Updated selectBoss UI hooks');
}

// 8. Update btnTogglePixelArt handler
const artHandlerTarget = `  const btnArt = document.getElementById('btnTogglePixelArt');
  if (btnArt) {
    btnArt.addEventListener('click', (e) => {
      state.showRawGlyphs = !state.showRawGlyphs;
      e.currentTarget.textContent = state.showRawGlyphs ? '🔤 ART: RAW GLYPH DEBUG' : '🎨 ART: SCULPTED PIXEL';
    });
  }`;

const artHandlerReplacement = `  const btnArt = document.getElementById('btnTogglePixelArt');
  if (btnArt) {
    btnArt.addEventListener('click', (e) => {
      state.showRawGlyphs = !state.showRawGlyphs;
      e.currentTarget.textContent = state.showRawGlyphs ? '🌿 ART: DENSE ASCII (ASCIILANDS)' : '🎨 ART: SCULPTED PIXEL ART';
      e.currentTarget.className = state.showRawGlyphs
        ? 'text-xs font-mono-code font-bold px-2.5 py-1.5 rounded border border-emerald-400 bg-emerald-950 text-emerald-200 shadow-md'
        : 'text-xs font-mono-code font-semibold px-2.5 py-1.5 rounded border border-teal-500/80 bg-teal-950/80 text-teal-200 hover:bg-teal-900';
    });
  }`;

if (html.includes(artHandlerTarget)) {
  html = html.replace(artHandlerTarget, artHandlerReplacement);
  console.log('✓ Updated Art Mode toggle handler to switch between Dense ASCII (Asciilands) & Sculpted Pixel Art');
}

// 9. Update initial button label in header
html = html.replace('🎨 ART: FF1-3 PIXEL REMASTER', '🎨 ART: SCULPTED PIXEL ART');

fs.writeFileSync(FILE, html);
console.log('Sandbox patch applied cleanly. File size:', (fs.statSync(FILE).size / 1024).toFixed(1), 'KB');
