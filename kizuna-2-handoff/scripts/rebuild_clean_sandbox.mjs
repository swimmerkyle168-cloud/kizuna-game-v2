import fs from 'fs';

let html = fs.readFileSync('KIZUNA_Complete_Edition.html', 'utf8');

// ---------------------------------------------------------------------------
// 1. Replace old 13MB 48x54 colored-box registries with Pure 128x74 ASCII Registry
// ---------------------------------------------------------------------------
html = html.replace(
  /<script src="\/assets\/bosses\/roster\/roster_ascii_consts\.js"><\/script>\s*<script src="\/assets\/bosses\/roster\/master_ascii_registry\.js"><\/script>/,
  '<script src="/assets/bosses/roster/pure_ascii_128_registry.js"></script>'
);
html = html.replace(
  /<title>[\s\S]*?<\/title>/,
  '<title>KIZUNA — Pure ASCII Bosses &amp; Pixelated Projectiles Sandbox</title>'
);

// ---------------------------------------------------------------------------
// 2. Replace bloated Header + Main Arena/Sidebar + Redundant Panels with Clean,
//    Zero-Duplication Layout (Strictly 1 control per feature!)
// ---------------------------------------------------------------------------
const headerStart = html.indexOf('<!-- TOP NAVIGATION & STATUS BAR -->');
const itemCardsStart = html.indexOf('<!-- TAB 6 PANEL: UNIQUE ITEM EQUIPMENT CARDS');
const rosterGalleryStart = html.indexOf('<!-- TAB 7 PANEL: ASCIILANDS ROSTER GALLERY');
const mainClose = html.indexOf('</main>', rosterGalleryStart);

if (headerStart < 0 || itemCardsStart < 0 || rosterGalleryStart < 0 || mainClose < 0) {
  throw new Error(`Could not locate HTML section markers: header=${headerStart}, items=${itemCardsStart}, roster=${rosterGalleryStart}, mainClose=${mainClose}`);
}

const cleanTopAndArenaHtml = `<!-- TOP NAVIGATION BAR (Strictly 1 control per feature) -->
<header class="border-b border-stone-800 bg-stone-950/95 sticky top-0 z-40 px-3 py-2">
  <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-3">
      <span class="font-cinzel font-black text-xl tracking-widest text-amber-400">KIZUNA</span>
      <span class="hidden sm:inline-block text-[11px] font-mono-code px-2 py-0.5 rounded bg-stone-900 border border-stone-700 text-stone-300">128×74 PURE ASCII BOSSES • PIXEL PROJECTILES</span>
    </div>

    <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Kizuna Views">
      <button id="tabArena" role="tab" aria-selected="true" class="tab-btn text-xs font-mono-code font-semibold px-3 py-1.5 rounded border border-stone-700 bg-stone-900 text-stone-200 transition">
        Arena
      </button>
      <button id="tabItemCards" role="tab" aria-selected="false" class="tab-btn text-xs font-mono-code font-semibold px-3 py-1.5 rounded border border-stone-700 bg-stone-900 text-stone-200 transition">
        Equipment Cards
      </button>
      <a href="/ROSTER_REVIEW.html" class="text-xs font-mono-code font-bold px-3 py-1.5 rounded border border-emerald-500/80 bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900 transition" style="text-decoration:none;">
        25-Boss ASCII Previewer ↗
      </a>
      <span class="hidden md:inline-block w-px h-5 bg-stone-800 mx-1"></span>
      <button id="btnTogglePixelArt" type="button" class="text-xs font-mono-code font-bold px-2.5 py-1.5 rounded border border-emerald-400 bg-emerald-950 text-emerald-200 hover:bg-emerald-900 transition">
        ART: ASCII BOSSES + PIXEL PROJ
      </button>
      <button id="btnMute" type="button" class="text-xs font-mono-code font-semibold px-2.5 py-1.5 rounded border border-stone-700 bg-stone-900 text-amber-300 hover:bg-stone-800">
        AUDIO: ON
      </button>
      <button id="btnOpenStartScreenTop" type="button" class="text-xs font-mono-code font-semibold px-2.5 py-1.5 rounded border border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800">
        Start Screen
      </button>
    </div>
  </div>
</header>

<!-- MAIN CONTENT CONTAINER -->
<main class="max-w-7xl w-full mx-auto flex-1 p-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

  <!-- SINGLE BOSS & 7-ATTACK COMMAND STRIP -->
  <section class="lg:col-span-12 bg-stone-900/95 border border-stone-700 rounded-lg p-3 flex flex-col gap-2 shadow-xl">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 font-mono-code text-xs">
        <button id="btnTopPrevBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">◀ Prev</button>
        <select id="topBossDropdown" aria-label="Select Boss" class="bg-stone-950 border border-amber-500/80 text-amber-300 font-bold px-3 py-1 rounded text-xs cursor-pointer"></select>
        <button id="btnTopNextBoss" type="button" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-200 font-bold">Next ▶</button>
        <button id="btnTopLoopBoss" type="button" class="px-2.5 py-1 rounded bg-teal-950 hover:bg-teal-900 border border-teal-500 text-teal-200 font-bold" title="Toggle auto-advancing waves vs looping current boss">Loop Boss</button>
      </div>
      <div class="flex flex-wrap items-center gap-2 font-mono-code text-xs">
        <span id="activeBossAttackBadge" class="px-2 py-0.5 rounded bg-stone-950 border border-stone-700 text-amber-200 font-bold">LINA REVERSE • ATK #1/7</span>
        <button id="btnAttackCycleMode" type="button" aria-pressed="true" class="text-[11px] font-mono-code px-2 py-1 rounded bg-emerald-950 border border-emerald-700 text-emerald-300 font-bold">Cycle: Auto (1→7)</button>
        <button id="btnTriggerBossAttackNow" type="button" class="px-2.5 py-1 rounded bg-orange-700 hover:bg-orange-600 border border-orange-400 text-white text-xs font-bold">Fire Attack Now</button>
      </div>
    </div>
    <div id="boss7AttackGrid" class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1 text-[10px] font-mono-code"></div>
  </section>

  <!-- LEFT / CENTER COLUMN: 640x480 CANVAS + SINGLE SLIM ACTION BAR (8 cols) -->
  <section id="canvasSection" class="lg:col-span-8 flex flex-col gap-3">
    <div class="relative w-full">
      <!-- GPU Compositor Loading Screen -->
      <div id="loadingScreen">
        <div class="font-cinzel text-3xl tracking-widest text-white font-bold">KIZUNA</div>
        <div class="text-xs text-amber-400">Baking 128×74 Pure Monospace ASCII Bosses &amp; Pixel Projectiles…</div>
        <div class="loadingBarOuter"><div class="loadingBarInner"></div></div>
      </div>

      <!-- Start Screen & Post-Wave-31 Victory Modal -->
      <div id="startScreenModal" class="hidden absolute inset-0 z-30 bg-stone-950/95 backdrop-blur-sm rounded-lg border-2 border-amber-500/80 p-4 flex flex-col items-center justify-between text-center font-mono-code overflow-y-auto">
        <div class="w-full flex items-center justify-between border-b border-stone-800 pb-2 text-xs text-stone-400">
          <span id="modalModeBadge" class="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-700 text-amber-300 font-bold">KIZUNA • START SCREEN</span>
          <div class="flex items-center gap-1.5">
            <button id="btnSimulateW31Unlock" type="button" class="px-2 py-0.5 rounded bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-600 text-[11px] font-bold">Unlock NG+</button>
            <button id="btnCloseVictoryModal" type="button" class="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold border border-amber-400 text-[11px]">✕ Resume Arena</button>
          </div>
        </div>

        <div class="my-auto flex flex-col items-center gap-3 max-w-xl w-full py-2">
          <div id="modalBannerKicker" class="text-xs uppercase tracking-widest text-amber-400 font-bold">KIZUNA — Boss Rush &amp; Sandbox</div>
          <h2 id="modalBannerTitle" class="font-cinzel text-xl sm:text-2xl font-black text-amber-300 tracking-wider">PURE ASCII BOSSES • PIXEL PROJECTILES</h2>
          <p id="modalBannerDesc" class="text-[11px] text-stone-300 leading-relaxed">
            Fight any boss immediately using the top selector, or launch a 31-Wave Gauntlet ending with Pip &amp; Pop.
          </p>
          <div class="w-full bg-stone-900/90 border border-stone-700 rounded p-2 flex items-center justify-between text-left">
            <span class="text-[11px] text-stone-400 uppercase">Selected Boss</span>
            <span id="modalActiveBossTag" class="px-2.5 py-0.5 rounded bg-amber-950 border border-amber-500 text-amber-200 font-bold text-xs">#1 LINA REVERSE (W1)</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-1">
            <button id="btnModalReplaySame" type="button" class="p-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 border-2 border-teal-500/80 text-left flex flex-col gap-0.5 transition">
              <span id="modalReplayTitle" class="text-xs font-bold text-teal-300">▶ Start 31-Wave Run</span>
              <span id="modalReplaySub" class="text-[10px] text-stone-400">Fresh Wave 1–31 gauntlet run.</span>
            </button>
            <button id="btnModalTryNGPlus" type="button" class="p-2.5 rounded-lg bg-stone-900/60 border-2 border-stone-700 text-left flex flex-col gap-0.5 transition opacity-60 cursor-not-allowed">
              <span id="modalNGPlusTitle" class="text-xs font-bold text-stone-400">🔒 Try NG+ Mode</span>
              <span id="modalNGPlusSub" class="text-[10px] text-stone-500">Unlocks after clearing Wave 31.</span>
            </button>
          </div>
        </div>

        <div class="w-full border-t border-stone-800 pt-2 flex flex-wrap items-center justify-between gap-2">
          <div id="modalSecretStatusTitle" class="text-[10px] uppercase tracking-wider text-stone-500 font-bold">Post-Completion Tribute (Unlocks After W31)</div>
          <button id="btnModalSpaceInvaders" type="button" class="px-3 py-1 rounded bg-stone-900 border border-stone-700 text-stone-500 text-xs font-bold opacity-60 cursor-not-allowed">
            <span id="modalSecretBtnLabel">Space Invaders (Locked)</span>
          </button>
        </div>
      </div>

      <!-- Standalone Space Invaders Return Bar -->
      <div id="spaceInvadersHudBar" class="hidden absolute top-9 left-4 right-4 z-20 flex items-center justify-between bg-stone-950/90 border border-emerald-600/80 rounded px-3 py-1 font-mono-code text-xs">
        <span class="text-emerald-300 font-bold">SPACE INVADERS TRIBUTE</span>
        <div class="flex items-center gap-2">
          <button id="btnExitSpaceInvadersToModal" type="button" class="px-2 py-0.5 rounded bg-amber-950 hover:bg-amber-800 border border-amber-500 text-amber-200 text-[11px] font-bold">Start Screen</button>
          <button id="btnExitSpaceInvadersToMain" type="button" class="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 text-[11px]">Resume Arena</button>
        </div>
      </div>

      <!-- Native 640x480 Logical Canvas -->
      <canvas id="gameCanvas" width="640" height="480" aria-label="Kizuna 640 by 480 Pure ASCII Game Canvas"></canvas>
    </div>

    <!-- SINGLE COMPACT COMBAT BAR (Dash Gauge + Drop-Skill Synergy + Pause) -->
    <div class="bg-stone-900/95 border border-stone-800 rounded-lg p-3 flex flex-col gap-2.5 font-mono-code">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-1 min-w-[200px]">
          <span class="text-[11px] font-bold text-teal-300 whitespace-nowrap">DASH [SPACE]</span>
          <div class="relative flex-1 h-4 bg-stone-950 border border-stone-700 rounded overflow-hidden">
            <div id="dashBarFill" class="h-full bg-emerald-500 transition-none" style="width: 100%;"></div>
            <div id="dashCapMarker" class="absolute top-0 bottom-0 w-0.5 bg-red-400/80 z-10" style="left: 50%;"></div>
            <div class="absolute inset-0 flex items-center justify-between px-2 text-[9px] font-bold text-white drop-shadow">
              <span id="dashBarLeftText">READY</span>
              <span id="dashStatusBadge">0.0s</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="btnStepFrame" type="button" class="text-[11px] px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200">Pause [P]</button>
          <button id="btnCastDropSkillNow" type="button" class="text-[11px] px-2.5 py-1 rounded bg-purple-900 hover:bg-purple-800 border border-purple-500 text-purple-100 font-bold">Pulse Synergy</button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
        <div class="bg-stone-950 p-2 rounded border border-stone-800 flex flex-col gap-1">
          <div class="flex items-center justify-between">
            <span class="text-orange-300 font-bold uppercase">Drop Skill A</span>
            <span id="activeComboSkillBadge" class="text-[10px] text-amber-300 font-bold truncate max-w-[180px]">FIRE + ICE</span>
          </div>
          <div id="skillSlotABar" class="grid grid-cols-4 gap-1"></div>
        </div>
        <div class="bg-stone-950 p-2 rounded border border-stone-800 flex flex-col gap-1">
          <div class="flex items-center justify-between">
            <span class="text-cyan-300 font-bold uppercase">Drop Skill B</span>
            <button id="btnClearSlotB" type="button" class="px-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-600 text-[9px]">Solo</button>
          </div>
          <div id="skillSlotBBar" class="grid grid-cols-4 gap-1"></div>
        </div>
      </div>
    </div>
  </section>

  <!-- RIGHT COLUMN: SINGLE CLEAN BOSS & RUN PANEL (4 cols) -->
  <aside class="lg:col-span-4 flex flex-col gap-3">
    <div class="bg-stone-900/95 border border-stone-800 rounded-lg p-3.5 flex flex-col gap-3 font-mono-code">
      <div class="flex items-center justify-between border-b border-stone-800 pb-2">
        <span class="font-cinzel text-sm font-bold text-amber-400">ACTIVE BOSS</span>
        <div class="flex items-center gap-1.5">
          <span id="bossCardElementTag" class="text-[10px] px-1.5 py-0.5 rounded bg-orange-950 border border-orange-600 text-orange-200 font-bold">FIRE</span>
          <span id="bossCounterBadge" class="text-[11px] text-stone-400 font-bold">W1/31</span>
        </div>
      </div>

      <div class="bg-stone-950 p-2.5 rounded border border-stone-800 flex flex-col gap-1">
        <b id="sidebarBossNameBadge" class="text-amber-300 text-xs font-bold">#1 LINA REVERSE</b>
        <div id="bossMemoryLine" class="text-[11px] text-stone-300 leading-relaxed">
          Solar greatsword fire waves, crescent arcs, and blazing fireballs.
        </div>
      </div>

      <!-- Wave Progression Controls -->
      <div class="flex flex-col gap-1.5 text-xs bg-stone-950 p-2.5 rounded border border-stone-800">
        <div class="flex items-center justify-between">
          <span id="wavePoolBadge" class="text-amber-300 font-bold text-[11px]">WAVE 1/31</span>
          <span id="bossVerbTag" class="text-[10px] text-stone-400">FLARE</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 pt-1">
          <button id="btnNextWaveRun" type="button" class="px-2 py-1.5 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-700 text-amber-200 text-[11px] font-bold">▶ Next Wave</button>
          <button id="btnToggleVeteran" type="button" class="px-2 py-1.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700 text-purple-200 text-[11px] font-bold">Veteran Pool</button>
        </div>
      </div>

      <!-- Sev Quick Loadout (Single swap per hand) -->
      <div class="flex flex-col gap-1.5 text-[11px] bg-stone-950 p-2.5 rounded border border-stone-800">
        <div class="text-stone-400 font-bold uppercase text-[10px]">Sev Loadout</div>
        <div class="flex items-center justify-between">
          <span class="text-stone-400">L: <b id="lHandWeaponLabel" class="text-orange-300">Ember Shiv</b></span>
          <button id="btnCycleLHand" type="button" class="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] text-amber-200">Swap L</button>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-stone-400">R: <b id="rHandWeaponLabel" class="text-cyan-300">Frost Sigil</b></span>
          <button id="btnCycleRHand" type="button" class="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] text-cyan-200">Swap R</button>
        </div>
        <div class="flex items-center justify-between pt-1 border-t border-stone-800">
          <button id="btnSwitchElem" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] text-amber-300 font-bold">Element [E]</button>
          <button id="btnToggleInGameHud" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] text-stone-200">HUD: ON [U]</button>
        </div>
      </div>

      <!-- Compact Controls Reference -->
      <div class="text-[11px] text-stone-400 bg-stone-950 p-2.5 rounded border border-stone-800 leading-relaxed">
        <div class="text-stone-300 font-bold uppercase text-[10px] mb-1">Controls</div>
        <div><b class="text-stone-200">WASD / Arrows:</b> Move</div>
        <div><b class="text-stone-200">Click / [F]:</b> Fire Weapon</div>
        <div><b class="text-stone-200">SPACE:</b> i-Frame Dash &bull; <b class="text-stone-200">[G]:</b> Ward</div>
        <div><b class="text-stone-200">1–7:</b> Trigger Boss Attack &bull; <b class="text-stone-200">[P]:</b> Pause</div>
      </div>
    </div>
  </aside>

`;

// Keep panelItemCards (from itemCardsStart to rosterGalleryStart), drop panelRegistry, panelPremortem, panelBossMatrix, panelRosterGallery!
const itemCardsHtml = html.slice(itemCardsStart, rosterGalleryStart);
html = html.slice(0, headerStart) + cleanTopAndArenaHtml + itemCardsHtml + '\n</main>' + html.slice(mainClose + '</main>'.length);

// ---------------------------------------------------------------------------
// 3. Canonical Boss Naming (Pipeline Contract v1.0.0: "Frost", never "Frost Warden";
//    Isoka instead of generic Court Jester)
// ---------------------------------------------------------------------------
html = html.replace(/2\. FROST WARDEN, ICE QUEEN \(W2\)/g, '2. FROST, ICE SOVEREIGN (W2)');
html = html.replace(/Frost Warden replaces old Frost/g, 'Frost (Ice Sovereign) channels');
html = html.replace(/4\. THE COURT JESTER \(W5\)/g, '4. ISOKA, COURT JESTER (W5)');

// ---------------------------------------------------------------------------
// 4. Set Default Art Mode: Pure 128x74 Monospace ASCII Bosses + Sculpted Pixel Projectiles!
//    state.artMode = 'ascii_boss_pixel_proj' (DEFAULT) | 'pixel_all' | 'silhouette'
// ---------------------------------------------------------------------------
html = html.replace(
  "    mode: 'arena',\n    showInGameHud: true,",
  "    mode: 'arena',\n    artMode: 'ascii_boss_pixel_proj', // DEFAULT: 128x74 Pure ASCII Bosses + Sculpted Pixel Projectiles\n    showRawGlyphs: false,\n    showInGameHud: true,"
);

// ---------------------------------------------------------------------------
// 5. Wire drawBossArticulatedRig to render 128x74 Pure Monospace ASCII Bosses
//    via window.drawPureAsciiBoss (pixelUnderlayAlpha = 0.0) whenever artMode === 'ascii_boss_pixel_proj'!
// ---------------------------------------------------------------------------
const oldBossAsciiBlockStart = html.indexOf('// 0. ASCIILANDS DENSE ASCII RENDERING');
const oldBossAsciiBlockEnd = html.indexOf('// Render Authoritative DENSE_<BOSS> Sprite', oldBossAsciiBlockStart);
if (oldBossAsciiBlockStart < 0 || oldBossAsciiBlockEnd < 0) {
  throw new Error('Could not locate old ASCIILANDS boss block in drawBossArticulatedRig');
}

const newPureAsciiBossBlock = `// 0. 128x74 PURE MONOSPACE ASCII BOSS RENDERING (DEFAULT MODE: ASCII Bosses + Pixelated Projectiles)
    if (!state.switches.silhouette && state.artMode === 'ascii_boss_pixel_proj' && window.drawPureAsciiBoss && window.KIZUNA_PURE_ASCII_BOSSES) {
      // Map any alias boss IDs cleanly to the 25-boss pure ASCII registry
      const pureId = (b.id === 'crystalwarden' || b.id === 'crystal') ? 'frost'
        : (b.id === 'warden' ? 'brinebeard' : b.id);
      const hasPure = !!window.KIZUNA_PURE_ASCII_BOSSES[pureId];

      // Subtle dark grounding shadow ellipse (ZERO colored box underlay behind glyphs)
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 48, 42, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const targetH = (pureId === 'vespa' || pureId === 'pip' || pureId === 'pop') ? 104 : 126;
      const whiteFlash = (b.hurtTimer > 0) || (b.stage === 'RELEASE' && relight);
      const pulseScale = isLoaded ? (1 + 0.03 * Math.sin(state.frame * 0.35)) : 1;

      // Special Twin Rendering for Pip & Pop
      if (pureId === 'pip' || pureId === 'pop') {
        const pipY = qInt(by - 44), popY = qInt(by + 44);
        b.socketX = qInt(bx - 30 - armReach * 0.7);
        b.socketY = pureId === 'pip' ? pipY : popY;
        ctx.save();
        ctx.strokeStyle = isLoaded ? '#facc15' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = isLoaded ? 2 : 1.25;
        ctx.beginPath();
        ctx.moveTo(bx, pipY + 22);
        ctx.lineTo(bx + (isLoaded ? -10 : 4), by);
        ctx.lineTo(bx, popY - 22);
        ctx.stroke();
        ctx.restore();
        window.drawPureAsciiBoss(ctx, 'pip', bx, pipY, 84, { cellW: 7, cellH: 12, whiteFlash, emissiveBoost: true, scaleX: pulseScale, scaleY: pulseScale });
        window.drawPureAsciiBoss(ctx, 'pop', bx, popY, 84, { cellW: 7, cellH: 12, whiteFlash, emissiveBoost: true, scaleX: pulseScale, scaleY: pulseScale });
        return;
      }

      if (hasPure) {
        window.drawPureAsciiBoss(ctx, pureId, bx, by - 6 + shoulderLift * 0.35, targetH, {
          cellW: 7,
          cellH: 12,
          whiteFlash,
          emissiveBoost: true,
          scaleX: pulseScale,
          scaleY: pulseScale
        });
        b.socketX = qInt(bx - 34 - armReach * 0.8);
        b.socketY = qInt(by - 8 + shoulderLift * 0.5);

        // Show crisp sculpted pixel-art weapon/projectile charging at the boss's socket during windup!
        if (pureId === 'wobble' && !b.hammerDropped) {
          drawAuthoritativeDenseSprite(ctx, 'proj_wobble', b.socketX, b.socketY - 4, isLoaded ? 34 : 26, false);
        } else if (isLoaded && !(consOn && isDischarged)) {
          const curCat = getBoss7AttackCatalog(b.id);
          const curAtk = curCat[(b.activeAttackIdx || 0) % curCat.length] || curCat[0];
          const pShape = (curAtk && curAtk.shape) || m.projShape || 'pyreGreatWave';
          const pSpr = getAttackSpecificPixelArt(pShape, palKey, state.frame);
          if (pSpr) {
            const sz = b.stage === 'FORMATION' ? 18 : (b.stage === 'LOAD' ? 24 : 30);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSpr, qInt(b.socketX - sz / 2), qInt(b.socketY - sz / 2), sz, sz);
            ctx.restore();
          }
        }
        return;
      }
    }

    `;

html = html.slice(0, oldBossAsciiBlockStart) + newPureAsciiBossBlock + html.slice(oldBossAsciiBlockEnd);

// ---------------------------------------------------------------------------
// 6. Ensure Projectiles ALWAYS use Sculpted Pixel-Art in default mode
//    (remove obsolete ROSTER_PROJECTILE_MAP branch)
// ---------------------------------------------------------------------------
const oldProjAsciiStart = html.indexOf('// 2. ASCIILANDS DENSE ASCII MODE FOR PROJECTILES');
const oldProjAsciiEnd = html.indexOf('// 2b. Sculpted Pixel-Art Mode', oldProjAsciiStart);
if (oldProjAsciiStart > 0 && oldProjAsciiEnd > oldProjAsciiStart) {
  html = html.slice(0, oldProjAsciiStart) + html.slice(oldProjAsciiEnd);
}

// ---------------------------------------------------------------------------
// 7. Upgrade Art Mode Toggle Button (1 single button cycling 3 clear visual modes)
// ---------------------------------------------------------------------------
html = html.replace(
  /const btnArt = document\.getElementById\('btnTogglePixelArt'\);[\s\S]*?(?=\s*const btnDl = document\.getElementById\('btnDownloadCartridge'\);)/,
  `const btnArt = document.getElementById('btnTogglePixelArt');
  if (btnArt) {
    btnArt.addEventListener('click', (e) => {
      if (state.artMode === 'ascii_boss_pixel_proj') {
        state.artMode = 'pixel_all';
        state.switches.silhouette = false;
        e.currentTarget.textContent = 'ART: PIXEL ART ALL';
        e.currentTarget.className = 'text-xs font-mono-code font-semibold px-2.5 py-1.5 rounded border border-teal-500/80 bg-teal-950/80 text-teal-200 hover:bg-teal-900 transition';
      } else if (state.artMode === 'pixel_all') {
        state.artMode = 'silhouette';
        state.switches.silhouette = true;
        e.currentTarget.textContent = 'ART: SILHOUETTE TEST';
        e.currentTarget.className = 'text-xs font-mono-code font-semibold px-2.5 py-1.5 rounded border border-amber-500/80 bg-amber-950/80 text-amber-200 hover:bg-amber-900 transition';
      } else {
        state.artMode = 'ascii_boss_pixel_proj';
        state.switches.silhouette = false;
        e.currentTarget.textContent = 'ART: ASCII BOSSES + PIXEL PROJ';
        e.currentTarget.className = 'text-xs font-mono-code font-bold px-2.5 py-1.5 rounded border border-emerald-400 bg-emerald-950 text-emerald-200 hover:bg-emerald-900 transition';
      }
    });
  }`
);

// ---------------------------------------------------------------------------
// 8. Safely guard ALL direct `document.getElementById('...').` calls inside <script>
//    so removed debug/telemetry DOM nodes NEVER throw TypeError!
// ---------------------------------------------------------------------------
const scriptTagIdx = html.indexOf('<script>\n// ======');
if (scriptTagIdx < 0) throw new Error('Could not find main <script> start');
const beforeScript = html.slice(0, scriptTagIdx);
let scriptPart = html.slice(scriptTagIdx);

// Inject a tiny safe DOM proxy helper right after 'use strict';
const safeHelper = `
  // Safe DOM proxy so stripped debug/telemetry IDs never throw null errors
  const _NULL_EL = {
    textContent: '', innerHTML: '', value: '', className: '', style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, getAttribute() { return ''; },
    addEventListener() {}, appendChild() {}, querySelectorAll() { return []; },
    querySelector() { return null; }
  };
  function $el(id) { return document.getElementById(id) || _NULL_EL; }
`;

scriptPart = scriptPart.replace("'use strict';", "'use strict';\n" + safeHelper);

// Replace every unguarded `document.getElementById('ID').` with `$el('ID').`
// (Only when followed directly by `.` so `if (document.getElementById('ID'))` checks still work truthfully!)
scriptPart = scriptPart.replace(/document\.getElementById\((['"][^'"]+['"])\)\s*\./g, '$el($1).');

// Also darken the arena floor slightly in default Pure ASCII mode so 128x74 ASCII sprites have Ansenjeo contrast
scriptPart = scriptPart.replace(
  "ctx.fillStyle = '#0e0b12';",
  "ctx.fillStyle = state.artMode === 'ascii_boss_pixel_proj' ? '#050608' : '#0e0b12';"
);

html = beforeScript + scriptPart;

// ---------------------------------------------------------------------------
// 9. Verify full JS syntax of the main inline <script> block!
// ---------------------------------------------------------------------------
const jsStart = html.indexOf('<script>', scriptTagIdx) + '<script>'.length;
const jsEnd = html.lastIndexOf('</script>');
const jsCode = html.slice(jsStart, jsEnd);
try {
  new Function(jsCode);
} catch (err) {
  console.error('JS SYNTAX ERROR in KIZUNA_Complete_Edition.html:', err);
  process.exit(1);
}

fs.writeFileSync('KIZUNA_Complete_Edition.html', html, 'utf8');
console.log('Successfully rebuilt clean KIZUNA_Complete_Edition.html (' + (html.length / 1024).toFixed(1) + ' KB), JS syntax 100% verified!');
