const fs = require('fs');

const file = 'KIZUNA_Complete_Edition.html';
let code = fs.readFileSync(file, 'utf8');

const itemUIImplementation = `
  // ==========================================================================
  // TAB 6: ITEM EQUIPMENT CARDS & DETERMINISTIC RARITY CODEX CONTROLLER
  // ==========================================================================

  state.activeItemSlotFilter = 'ALL';
  state.activeItemRarityView = 'UNIQUE';
  state.selectedItemId = 'cinderBlade';

  function initItemCardsUI() {
    renderItemList();
    inspectItemEquipmentCard(state.selectedItemId, state.activeItemRarityView);
  }

  function renderItemList() {
    const listEl = document.getElementById('itemListContainer');
    if (!listEl) return;
    listEl.innerHTML = '';

    const filter = state.activeItemSlotFilter;
    const items = ITEM_EQUIPMENT_CATALOG.filter(it => filter === 'ALL' || it.slot === filter);

    items.forEach(baseItem => {
      const isSelected = baseItem.id === state.selectedItemId;
      const card = document.createElement('div');
      card.className = 'p-3 rounded-lg border transition cursor-pointer flex items-center justify-between gap-3 ' +
        (isSelected ? 'bg-amber-950/40 border-yellow-500 shadow-md' : 'bg-stone-950/80 border-stone-800 hover:border-stone-700 hover:bg-stone-900/60');
      card.setAttribute('data-item-id', baseItem.id);

      const rConfig = ITEM_RARITY_CONFIG[state.activeItemRarityView] || ITEM_RARITY_CONFIG.UNIQUE;

      card.innerHTML = \`
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded border border-stone-700 bg-stone-900 flex items-center justify-center p-1 shadow-inner">
            <canvas data-item-sprite="\${baseItem.id}" width="32" height="32" class="w-8 h-8 pixelated"></canvas>
          </div>
          <div>
            <div class="font-bold text-xs" style="color: \${rConfig.color};">\${baseItem.name}</div>
            <div class="text-[10px] text-stone-400 font-mono-code">\${baseItem.subType}</div>
          </div>
        </div>
        <div class="text-right">
          <span class="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold font-mono-code" style="background: \${rConfig.bg}; border: 1px solid \${rConfig.border}; color: \${rConfig.color};">
            \${rConfig.label.toUpperCase()}
          </span>
          <div class="text-[10px] text-stone-500 font-mono-code mt-0.5">\${baseItem.baseTraits[0].label.split(' ')[0]}: \${baseItem.baseTraits[0].baseValue}\${baseItem.baseTraits[0].unit}</div>
        </div>
      \`;

      card.addEventListener('click', () => {
        state.selectedItemId = baseItem.id;
        renderItemList();
        inspectItemEquipmentCard(baseItem.id, state.activeItemRarityView);
      });

      listEl.appendChild(card);

      // Draw sprite preview
      const cvs = card.querySelector(\`canvas[data-item-sprite="\${baseItem.id}"]\`);
      if (cvs) {
        const g = cvs.getContext('2d');
        g.imageSmoothingEnabled = false;
        drawAuthoritativeDenseSprite(g, baseItem.sprite, 16, 16, 24, false);
      }
    });
  }

  function inspectItemEquipmentCard(itemId, rarityKey = 'UNIQUE') {
    state.selectedItemId = itemId;
    state.activeItemRarityView = rarityKey;

    const baseItem = ITEM_EQUIPMENT_CATALOG.find(it => it.id === itemId) || ITEM_EQUIPMENT_CATALOG[0];
    const instance = generateItemInstance(baseItem, rarityKey);
    const container = document.getElementById('activeItemCardDisplay');
    if (!container) return;

    const r = instance.rarity;

    container.innerHTML = \`
      <!-- ARPG-GRADE DETERMINISTIC ITEM EQUIPMENT CARD -->
      <div class="rounded-xl border-2 p-5 shadow-2xl flex flex-col gap-4 font-mono-code relative overflow-hidden" style="background: linear-gradient(180deg, \${r.bg} 0%, rgba(12, 10, 9, 0.98) 100%); border-color: \${r.border}; box-shadow: 0 0 35px \${r.border}33;">
        
        <!-- Top Gilded Rarity Banner -->
        <div class="flex items-center justify-between border-b pb-3" style="border-color: \${r.border}88;">
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase" style="background: \${r.border}; color: #ffffff;">
              \${r.badge}
            </span>
            <h3 class="text-xl font-cinzel font-bold mt-1" style="color: \${r.color};">\${instance.name}</h3>
            <div class="text-xs text-stone-300">\${instance.subType} • Deterministic Item Level 60</div>
          </div>
          <div class="w-16 h-16 rounded-lg border-2 p-1 bg-stone-950 flex items-center justify-center shadow-lg" style="border-color: \${r.color};">
            <canvas id="cardHeroSpriteCvs" width="48" height="48" class="w-14 h-14 pixelated"></canvas>
          </div>
        </div>

        <!-- Deterministic Trait Bracket Table -->
        <div class="bg-stone-950/90 rounded-lg p-3 border border-stone-800 flex flex-col gap-2">
          <div class="text-[11px] font-bold uppercase tracking-wider text-stone-400 flex justify-between border-b border-stone-800 pb-1">
            <span>DETERMINISTIC INTRINSIC TRAITS</span>
            <span class="text-yellow-400">BRACKET: \${r.multMin}x – \${r.multMax}x</span>
          </div>
          <div class="space-y-1.5 text-xs">
            \${instance.traits.map(t => \`
              <div class="flex items-center justify-between gap-2 p-1.5 rounded bg-stone-900/60 border border-stone-800/80">
                <span class="text-stone-300 font-semibold">\${t.label}:</span>
                <div class="text-right flex items-center gap-2">
                  <span class="font-bold text-sm" style="color: \${r.color};">+\${t.rolledVal} \${t.unit}</span>
                  <span class="text-[10px] text-stone-500 font-mono">[Range: +\${t.minRange} - +\${t.maxRange} \${t.unit}]</span>
                </div>
              </div>
            \`).join('')}
          </div>
        </div>

        <!-- Bespoke Unique Combat Passive (Unlocks at Unique & Above) -->
        \${instance.hasUniquePerk && instance.uniquePerk ? \`
          <div class="rounded-lg p-3 border-2 relative" style="background: rgba(40, 16, 8, 0.85); border-color: #ea580c;">
            <div class="text-[10px] font-bold text-orange-400 uppercase tracking-widest flex items-center gap-1.5">
              <span>★</span> UNIQUE COMBAT PASSIVE: \${instance.uniquePerk.title}
            </div>
            <p class="text-xs text-amber-100 font-sans mt-1 leading-relaxed">
              \${instance.uniquePerk.desc}
            </p>
            <div class="text-[11px] text-stone-400 italic mt-2 border-t border-orange-900/50 pt-1 font-serif">
              \${instance.uniquePerk.quote}
            </div>
          </div>
        \` : \`
          <div class="rounded-lg p-3 border border-stone-800 bg-stone-950/60 text-stone-500 text-xs italic">
            🔒 Unique Combat Passive locked. Upgrade rarity to <b>Unique</b> to manifest this weapon's signature passive perk.
          </div>
        \`}

        <!-- Mythic Ascendant Trait (Legendary Only) -->
        \${instance.hasAscendantPerk && instance.legendaryPerk ? \`
          <div class="rounded-lg p-3 border-2 relative" style="background: rgba(50, 5, 20, 0.85); border-color: #e11d48;">
            <div class="text-[10px] font-bold text-rose-400 uppercase tracking-widest flex items-center gap-1.5">
              <span>✦</span> ASCENDANT MYTHIC TRAIT: \${instance.legendaryPerk.title}
            </div>
            <p class="text-xs text-rose-100 font-sans mt-1 leading-relaxed">
              \${instance.legendaryPerk.desc}
            </p>
          </div>
        \` : ''}

        <!-- Interactive Rarity Preview Switcher -->
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800">
          <div class="flex items-center gap-1 text-xs">
            <span class="text-stone-400 font-bold mr-1">ROLL TIER:</span>
            \${['NORMAL', 'MAGIC', 'RARE', 'UNIQUE', 'LEGENDARY'].map(rk => \`
              <button type="button" data-switch-rarity="\${rk}" class="px-2 py-0.5 rounded text-[10px] font-bold transition \${rk === rarityKey ? 'border text-white' : 'text-stone-400 hover:text-stone-200 bg-stone-900'}" style="\${rk === rarityKey ? \`background: \${ITEM_RARITY_CONFIG[rk].bg}; border-color: \${ITEM_RARITY_CONFIG[rk].color}; color: \${ITEM_RARITY_CONFIG[rk].color};\` : ''}">
                \${ITEM_RARITY_CONFIG[rk].label}
              </button>
            \`).join('')}
          </div>
          
          <!-- Equip Button -->
          <button type="button" id="btnEquipCardItemNow" class="px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-stone-950 shadow-lg transition transform hover:scale-[1.02]" style="background: linear-gradient(135deg, \${r.color} 0%, #facc15 100%);">
            ⚔ EQUIP TO SEV IN LIVE ARENA
          </button>
        </div>
      </div>
    \`;

    // Draw hero canvas sprite
    const heroCvs = document.getElementById('cardHeroSpriteCvs');
    if (heroCvs) {
      const g = heroCvs.getContext('2d');
      g.imageSmoothingEnabled = false;
      drawAuthoritativeDenseSprite(g, baseItem.sprite, 24, 24, 38, false);
    }

    // Wire up Rarity Preview buttons
    container.querySelectorAll('button[data-switch-rarity]').forEach(btn => {
      btn.addEventListener('click', () => {
        const newRarity = btn.getAttribute('data-switch-rarity');
        state.activeItemRarityView = newRarity;
        const sel = document.getElementById('itemRarityViewSelect');
        if (sel) sel.value = newRarity;
        renderItemList();
        inspectItemEquipmentCard(itemId, newRarity);
      });
    });

    // Wire up Equip button
    const btnEquip = document.getElementById('btnEquipCardItemNow');
    if (btnEquip) {
      btnEquip.addEventListener('click', () => {
        equipItemToPlayer(instance);
      });
    }
  }

  function equipItemToPlayer(instance) {
    const p = state.player;
    if (instance.slot === 'LEFT_HAND') {
      const lIdx = LEFT_HAND_CATALOG.findIndex(it => it.id === instance.id);
      p.leftHandIdx = lIdx >= 0 ? lIdx : 0;
      const lbl = document.getElementById('lHandWeaponLabel');
      if (lbl) lbl.textContent = instance.name + ' (' + instance.subType + ')';
    } else if (instance.slot === 'RIGHT_HAND') {
      const rIdx = RIGHT_HAND_CATALOG.findIndex(it => it.id === instance.id);
      p.rightHandIdx = rIdx >= 0 ? rIdx : 0;
      const lbl = document.getElementById('rHandWeaponLabel');
      if (lbl) lbl.textContent = instance.name + ' (' + instance.subType + ')';
    } else if (instance.slot === 'RING') {
      p.shield.state = 'IDLE';
    } else if (instance.slot === 'RELIC') {
      const rel = VENDOR_PERM_STAT_RELICS.find(r => r.id === instance.id || instance.id.toLowerCase().includes(r.id));
      if (rel && typeof rel.apply === 'function') rel.apply(p);
    }

    // Play equip sound & floating callout
    Snd.playDash();
    p.dashCalloutText = '★ EQUIPPED: ' + instance.name.toUpperCase() + ' (' + instance.rarity.label.toUpperCase() + ')! ★';
    p.dashCalloutTimer = 60;
  }
`;

// Insert the controller code right before switchTab
const switchTabToken = '  function switchTab(tabId) {';
if (code.includes(switchTabToken)) {
  code = code.replace(switchTabToken, itemUIImplementation + '\n\n' + switchTabToken);
  console.log("Inserted item cards UI controller!");
} else {
  console.warn("Could not find switchTabToken!");
}

// Update switchTab function to include tabItemCards and panelItemCards
const oldSwitchTabBody = `  function switchTab(tabId) {
    ['tabArena', 'tabInspector', 'tabRegistry', 'tabPremortem', 'tabBossMatrix'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute('aria-selected', id === tabId ? 'true' : 'false');
    });
    const panelReg = document.getElementById('panelRegistry');
    const panelPre = document.getElementById('panelPremortem');
    const panelMatrix = document.getElementById('panelBossMatrix');
    if (panelReg) panelReg.classList.toggle('hidden', tabId !== 'tabRegistry');
    if (panelPre) panelPre.classList.toggle('hidden', tabId !== 'tabPremortem');
    if (panelMatrix) panelMatrix.classList.toggle('hidden', tabId !== 'tabBossMatrix');
    if (tabId === 'tabArena') state.mode = 'arena';
    else if (tabId === 'tabInspector') state.mode = 'inspector';
    else if (tabId === 'tabBossMatrix') {
      state.mode = 'matrix';
      initBossMatrixAuditUI();
    }
  }`;

const newSwitchTabBody = `  function switchTab(tabId) {
    ['tabArena', 'tabInspector', 'tabRegistry', 'tabPremortem', 'tabBossMatrix', 'tabItemCards'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute('aria-selected', id === tabId ? 'true' : 'false');
    });
    const panelReg = document.getElementById('panelRegistry');
    const panelPre = document.getElementById('panelPremortem');
    const panelMatrix = document.getElementById('panelBossMatrix');
    const panelItems = document.getElementById('panelItemCards');
    if (panelReg) panelReg.classList.toggle('hidden', tabId !== 'tabRegistry');
    if (panelPre) panelPre.classList.toggle('hidden', tabId !== 'tabPremortem');
    if (panelMatrix) panelMatrix.classList.toggle('hidden', tabId !== 'tabBossMatrix');
    if (panelItems) panelItems.classList.toggle('hidden', tabId !== 'tabItemCards');
    if (tabId === 'tabArena') state.mode = 'arena';
    else if (tabId === 'tabInspector') state.mode = 'inspector';
    else if (tabId === 'tabBossMatrix') {
      state.mode = 'matrix';
      initBossMatrixAuditUI();
    } else if (tabId === 'tabItemCards') {
      state.mode = 'itemCards';
      initItemCardsUI();
    }
  }`;

if (code.includes(oldSwitchTabBody)) {
  code = code.replace(oldSwitchTabBody, newSwitchTabBody);
  console.log("Updated switchTab to handle tabItemCards!");
} else {
  console.warn("Could not find oldSwitchTabBody!");
}

// Add event listener for tabItemCards and filter buttons
const oldMatrixListener = `  document.getElementById('tabBossMatrix').addEventListener('click', () => switchTab('tabBossMatrix'));`;
const newMatrixAndItemListeners = `  document.getElementById('tabBossMatrix').addEventListener('click', () => switchTab('tabBossMatrix'));
  const btnTabItems = document.getElementById('tabItemCards');
  if (btnTabItems) {
    btnTabItems.addEventListener('click', () => switchTab('tabItemCards'));
  }
  const raritySelect = document.getElementById('itemRarityViewSelect');
  if (raritySelect) {
    raritySelect.addEventListener('change', (e) => {
      state.activeItemRarityView = e.target.value;
      renderItemList();
      inspectItemEquipmentCard(state.selectedItemId, state.activeItemRarityView);
    });
  }
  document.querySelectorAll('#itemSlotFilterGroup button[data-slot-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeItemSlotFilter = btn.getAttribute('data-slot-filter');
      document.querySelectorAll('#itemSlotFilterGroup button[data-slot-filter]').forEach(b => {
        const isA = b.getAttribute('data-slot-filter') === state.activeItemSlotFilter;
        b.className = 'item-slot-btn px-2.5 py-1 rounded text-xs font-mono-code font-bold ' +
          (isA ? 'bg-yellow-600 text-stone-950' : 'bg-stone-800 text-stone-300 hover:bg-stone-700');
      });
      renderItemList();
    });
  });`;

if (code.includes(oldMatrixListener)) {
  code = code.replace(oldMatrixListener, newMatrixAndItemListeners);
  console.log("Added tabItemCards event listeners!");
} else {
  console.warn("Could not find oldMatrixListener!");
}

// Wire up HUD clicks on canvas pointerdown
const oldPointerDown = `  canvas.addEventListener('pointerdown', (e) => {
    Snd.unlock();
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((e.clientX - rect.left) / rect.width) * W;
    state.mouse.y = ((e.clientY - rect.top) / rect.height) * H;
    state.mouse.down = true;
  });`;

const newPointerDown = `  canvas.addEventListener('pointerdown', (e) => {
    Snd.unlock();
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((e.clientX - rect.left) / rect.width) * W;
    state.mouse.y = ((e.clientY - rect.top) / rect.height) * H;
    state.mouse.down = true;

    // Interactive In-Game HUD Weapon Slot Inspection!
    const mx = state.mouse.x;
    const my = state.mouse.y;
    const hudY = H - 48;
    if (my >= hudY + 5 && my <= hudY + 41) {
      if (mx >= 152 && mx <= 210) {
        // L-1H box clicked
        const p = state.player;
        const lIdx = p.leftHandIdx !== undefined ? p.leftHandIdx : 0;
        const spec = LEFT_HAND_CATALOG[lIdx % LEFT_HAND_CATALOG.length];
        switchTab('tabItemCards');
        inspectItemEquipmentCard(spec.id, 'UNIQUE');
      } else if (mx >= 214 && mx <= 272) {
        // R-1H box clicked
        const p = state.player;
        const rIdx = p.rightHandIdx !== undefined ? p.rightHandIdx : 0;
        const spec = RIGHT_HAND_CATALOG[rIdx % RIGHT_HAND_CATALOG.length];
        switchTab('tabItemCards');
        inspectItemEquipmentCard(spec.id, 'UNIQUE');
      } else if (mx >= 276 && mx <= 328) {
        // HALO RING box clicked
        switchTab('tabItemCards');
        inspectItemEquipmentCard('phoenixHalo', 'UNIQUE');
      } else if (mx >= 8 && mx <= 148) {
        // PERM STATS clicked
        switchTab('tabItemCards');
        inspectItemEquipmentCard('heartVessel', 'UNIQUE');
      }
    }
  });`;

if (code.includes(oldPointerDown)) {
  code = code.replace(oldPointerDown, newPointerDown);
  console.log("Wired up canvas pointerdown for HUD weapon slot inspection!");
} else {
  console.warn("Could not find oldPointerDown!");
}

fs.writeFileSync(file, code, 'utf8');
console.log("Part 3 finished!");
