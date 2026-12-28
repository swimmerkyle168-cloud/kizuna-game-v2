/**
 * KIZUNA SHARED NON-DESTRUCTIVE ARTIFACT INSPECTOR
 *
 * Provides:
 *  - Level 1 Hover/Focus Viewport-Clamped Quick Tooltip (64px Canvas2D item art)
 *  - Level 2 Persistent Non-Destructive Right-Click / [I] / Gamepad Expanded Artifact Inspection Modal
 *    with 128px Canvas2D art, Aura ON/OFF toggle, exact roll bands, spell telemetry +
 *    INCOMPLETE_UNIQUE_ITEM_DATA flagging, and side-by-side Compare vs. Equipped matrix.
 *
 * Reused identically across Backpack, Cross-Run Stash Vault, Equipped Paperdoll (KIZUNA.html)
 * and Item Forge (KIZUNA_CHARACTER_FORGE.html). Strictly read-only (zero inventory mutation).
 */
import {
  drawItemArtworkToCanvas,
  sharedItemIconAtlas,
  getCanonicalWeaponRangePx,
  getCanonicalSpellInfo,
  getBossOriginForItem
} from './item_art_engine.mjs';
import {
  RARITY_COLORS,
  SETS_DEFINITION,
  EQUIP_SLOT_LABELS,
  getItemCompatibleSlots,
  compareCandidateWithEquipped
} from './loot_economy.mjs';
import { getEnrichedItemLore } from '../shared/kizuna_item_lore_233.mjs';
import { mapDisplayNarrativeText } from './canonical_names.mjs';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function getRarityHex(rarity) {
  return RARITY_COLORS[rarity] || '#e2e8f0';
}

function formatStatEntries(item) {
  const rows = [];
  if (!item) return rows;
  if (item.rolledBaseDmg) {
    rows.push({
      label: `Base Damage (${item.rolledBaseDmg.speedLabel || 'Standard'})`,
      value: `${item.rolledBaseDmg.value} [${item.rolledBaseDmg.min}–${item.rolledBaseDmg.max}]`
    });
  } else if (item.baseStat) {
    rows.push({
      label: item.type === 'Shield' ? 'Block / Armor' : item.type === 'Charm' ? 'Charm Core' : 'Base Damage',
      value: `${item.baseStat.min ?? 0}–${item.baseStat.max ?? 0}`
    });
  }
  const rangePx = getCanonicalWeaponRangePx(item, item.stats || null);
  rows.push({
    label: 'Attack Range',
    value: rangePx > 0 ? `${rangePx} px` : 'Off-Hand / Passive (0 px)'
  });
  if (item.element && item.element !== 'physical') {
    rows.push({ label: 'Element', value: String(item.element).toUpperCase() });
  }
  if (item.stars > 0) {
    rows.push({
      label: `Item Stars (${'★'.repeat(item.stars)})`,
      value: `${(item.starMult || 1).toFixed(2)}x · Sig ${(item.sigStarMult ?? 0).toFixed(2)}x`
    });
  }
  if (item.set) {
    const sDef = SETS_DEFINITION[item.set];
    rows.push({ label: 'Set Oath', value: sDef ? sDef.name : String(item.set) });
  }
  if (item.rolledImplicit) {
    const im = item.rolledImplicit;
    rows.push({
      label: `Implicit · ${im.name}`,
      value: `+${im.value}${im.unit || ''} ${im.fixed ? 'Fixed' : `[${im.min}–${im.max}]`}`
    });
  }
  if (Array.isArray(item.rolledAffixes)) {
    for (const af of item.rolledAffixes) {
      const band = af.presence ? 'Unique' : af.fixed ? 'Fixed' : `[${af.min}–${af.max}]`;
      rows.push({
        label: af.name || 'Affix',
        value: `+${af.value}${af.unit || ''} ${band}${af.isMax ? ' ★' : ''}`
      });
    }
  }
  for (const listName of ['traits', 'prefixes', 'suffixes']) {
    const arr = item[listName];
    if (!Array.isArray(arr)) continue;
    for (const entry of arr) {
      if (typeof entry === 'string') {
        rows.push({ label: listName === 'traits' ? 'Trait' : 'Affix', value: entry });
      } else if (entry && typeof entry === 'object') {
        const lbl = entry.label || entry.stat || entry.name || 'Affix';
        const val = entry.rollText || (entry.min !== undefined && entry.max !== undefined
          ? `${entry.value ?? entry.max} [${entry.min}–${entry.max}]`
          : String(entry.value ?? ''));
        rows.push({ label: lbl, value: val });
      }
    }
  }
  return rows;
}

/**
 * Pure inspectable summary builder (node-testable without DOM).
 */
export function buildArtifactInspectionSnapshot(item, economy = null, preferredSlot = 'auto') {
  if (!item) return null;
  const spell = getCanonicalSpellInfo(item);
  const rangePx = getCanonicalWeaponRangePx(item, item.stats || null);
  const bossOrigin = getBossOriginForItem(item.id);
  const eq = economy?.equipped || null;
  const equippedSlot = eq
    ? (item === eq.neck ? 'neck' : item === eq.leftArm ? 'leftArm' : item === eq.rightArm ? 'rightArm' : null)
    : null;
  const isEquipped = Boolean(
    equippedSlot ||
    (eq && (item === eq.weapon || item === eq.shield || (eq.charms || []).includes(item)))
  );
  const compatibleSlots = getItemCompatibleSlots(item);
  const setDef = item.set ? SETS_DEFINITION[item.set] : null;
  const setInfo = item.set
    ? {
        key: item.set,
        name: setDef?.name || item.set,
        bonus2: setDef?.bonus2 || setDef?.pieces2 || null,
        bonus3: setDef?.bonus3 || setDef?.pieces3 || null,
      }
    : null;
  const cmp = (!isEquipped && economy)
    ? compareCandidateWithEquipped(economy, item, preferredSlot)
    : { current: null, targetSlot: equippedSlot, slotLabel: equippedSlot ? EQUIP_SLOT_LABELS[equippedSlot] : null, compatible: true, compatibleSlots, deltas: [], setChanges: [], spellChange: null, traitChanges: { gained: [], lost: [] } };
  const stats = formatStatEntries(item);
  return {
    id: item.id,
    instanceId: item.instanceId || null,
    name: item.name || item.id || 'Unnamed Artifact',
    rarity: item.rarity || 'Common',
    rarityColor: getRarityHex(item.rarity),
    type: item.type || 'Sword',
    element: item.element || 'physical',
    stars: Number(item.stars) || 0,
    goldValue: item.goldValue || null,
    isEquipped,
    equippedSlot,
    compatibleSlots,
    setInfo,
    bossOrigin,
    rangePx,
    spell,
    stats,
    lore: mapDisplayNarrativeText(item.lore || getEnrichedItemLore(item.id)?.lore || ''),
    flavorText: mapDisplayNarrativeText(item.flavorText || getEnrichedItemLore(item.id)?.flavorText || ''),
    craftProvenance: getEnrichedItemLore(item.id),
    comparison: cmp
  };
}

function renderComparisonColumnHtml(snap, columnTag, isInspected) {
  const iconUrl = sharedItemIconAtlas.getIconDataUrl(
    { id: snap.id, name: snap.name, rarity: snap.rarity, type: snap.type, element: snap.element, stars: snap.stars },
    56,
    { auraOn: snap.rarity !== 'Magic' }
  );
  const starsStr = snap.stars > 0 ? ` · ${'★'.repeat(snap.stars)}` : '';
  const originLine = snap.bossOrigin ? `${snap.bossOrigin.bossName || snap.bossOrigin.bossId} Relic` : snap.type;
  const compatTxt = (snap.compatibleSlots || []).map((s) => EQUIP_SLOT_LABELS[s] || s).join(' / ');

  const allStatsHtml = snap.stats.map((row) =>
    `<div style="color:var(--kz-text-muted);">${esc(row.label)}</div><div class="kz-tabular" style="color:var(--kz-text);text-align:right;">${esc(row.value)}</div>`
  ).join('');

  const spellHtml = snap.spell.present
    ? `<div style="color:var(--kz-arcane-cyan);font-weight:700;">${esc(snap.spell.name)} (${esc(snap.spell.rangeLabel)})</div><div style="color:var(--kz-text-muted);">${esc(snap.spell.activation)} · ${esc(snap.spell.cooldown)}</div>${snap.spell.desc ? `<div style="margin-top:2px;color:var(--kz-text);">${esc(snap.spell.desc)}</div>` : ''}`
    : snap.spell.incompleteFlag
      ? `<div class="kz-flag-warn">${esc(snap.spell.incompleteFlag)}</div>`
      : `<div style="color:var(--kz-text-dim);">No signature spell binding</div>`;

  const setHtml = snap.setInfo
    ? `<div class="kz-tt-section"><div style="color:var(--kz-emerald);font-weight:700;">Set: ${esc(snap.setInfo.name)}</div>${snap.setInfo.bonus2 ? `<div style="color:var(--kz-text-muted);font-size:10.5px;">2pc: ${esc(typeof snap.setInfo.bonus2 === 'string' ? snap.setInfo.bonus2 : JSON.stringify(snap.setInfo.bonus2))}</div>` : ''}${snap.setInfo.bonus3 ? `<div style="color:var(--kz-text-muted);font-size:10.5px;">3pc: ${esc(typeof snap.setInfo.bonus3 === 'string' ? snap.setInfo.bonus3 : JSON.stringify(snap.setInfo.bonus3))}</div>` : ''}</div>`
    : '';

  const cp = snap.craftProvenance;
  const matTags = Array.isArray(cp?.materials) && cp.materials.length > 0
    ? `<div><strong style="color:var(--kz-text);">Materials (23-Lib):</strong> ${esc(cp.materials.map((m) => String(m).toUpperCase()).join(' · '))}</div>`
    : '';
  const creatorRow = cp?.creator ? `<div><strong style="color:var(--kz-text);">Creator:</strong> ${esc(cp.creator)}</div>` : '';
  const originRow = cp?.origin ? `<div><strong style="color:var(--kz-text);">Origin:</strong> ${esc(cp.origin)}</div>` : '';
  const chainRow = cp?.bossFactionConnection?.kind === 'boss_signature_chain'
    ? `<div><strong style="color:var(--kz-gold-hi);">Boss Chain:</strong> ${esc(cp.bossFactionConnection.bossId.toUpperCase())} · ${esc(cp.bossFactionConnection.faction)}</div>`
    : '';
  const craftStrip = cp
    ? `<div class="kz-tt-section" style="font-size:10px;color:var(--kz-text-muted);line-height:1.35;">${matTags}${creatorRow}${originRow}${chainRow}${cp.metallurgy ? `<div><strong style="color:var(--kz-text);">Metallurgy:</strong> ${esc(cp.metallurgy.id.replace(/_/g, ' '))}</div>` : ''}${cp.spiritCraft ? `<div><strong style="color:var(--kz-text);">Spirit Craft:</strong> ${esc(cp.spiritCraft.category)}</div>` : ''}${cp.scifiFusion ? `<div><strong style="color:var(--kz-text);">Alloy Fusion:</strong> ${esc(cp.scifiFusion.material.split('(')[0].trim())}</div>` : ''}${cp.scroll ? `<div><strong style="color:var(--kz-text);">Seal Scroll:</strong> ${esc(cp.scroll.school)}</div>` : ''}</div>`
    : '';
  const loreHtml = snap.lore
    ? `${craftStrip}<div class="kz-tt-section" style="color:var(--kz-gold-hi);font-style:italic;font-size:10.5px;">${esc(snap.lore)}${snap.flavorText ? `<div style="margin-top:4px;color:var(--kz-text-muted);">${esc(snap.flavorText)}</div>` : ''}</div>`
    : '';

  return `
    <div class="kz-tt-col ${isInspected ? 'kz-tt-col-inspected' : ''}">
      <div class="kz-tt-col-tag">${esc(columnTag)}</div>
      <div class="kz-tt-head">
        <div class="kz-tt-art">${iconUrl ? `<img src="${iconUrl}" width="56" height="56" alt="" />` : ''}</div>
        <div style="min-width:0;">
          <div class="kz-tt-title" style="color:${esc(snap.rarityColor)};">${esc(snap.name)}</div>
          <div class="kz-tt-sub">${esc(snap.rarity)} · ${esc(originLine)}${esc(starsStr)}</div>
          <div style="font-size:10px;color:var(--kz-text-dim);margin-top:2px;">Slot: ${esc(compatTxt)}</div>
        </div>
      </div>
      <div class="kz-tt-metrics">${allStatsHtml}</div>
      <div class="kz-tt-section">${spellHtml}</div>
      ${setHtml}
      ${loreHtml}
    </div>
  `;
}

export class SharedArtifactInspector {
  constructor(opts = {}) {
    this._getEconomy = typeof opts.getEconomy === 'function' ? opts.getEconomy : () => null;
    this._tooltipEl = null;
    this._modalEl = null;
    this._activeItem = null;
    this._hoverItem = null;
    this._hoverAnchor = null;
    this._hoverSlot = 'auto';
    this._pinned = false;
    this._hideTimer = null;
    this._pointerInsideTooltip = false;
    this._auraOn = true;
    this._mounted = false;
  }

  setEconomyGetter(fn) {
    if (typeof fn === 'function') this._getEconomy = fn;
  }

  mount() {
    if (this._mounted || typeof document === 'undefined') return;
    this._mounted = true;

    const tt = document.createElement('div');
    tt.className = 'kz-item-tooltip';
    tt.id = 'kzSharedQuickTooltip';
    tt.hidden = true;
    tt.setAttribute('role', 'tooltip');
    tt.addEventListener('mouseenter', () => {
      this._pointerInsideTooltip = true;
      this._clearHideTimer();
    });
    tt.addEventListener('mouseleave', () => {
      this._pointerInsideTooltip = false;
      if (!this._pinned) this.scheduleHideQuickTooltip(160);
    });
    document.body.appendChild(tt);
    this._tooltipEl = tt;

    const backdrop = document.createElement('div');
    backdrop.className = 'kz-inspect-backdrop';
    backdrop.id = 'kzSharedInspectModal';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'kzInspectTitle');
    backdrop.innerHTML = `
      <div class="kz-inspect-modal">
        <div class="kz-inspect-header">
          <div>
            <div id="kzInspectTitle" class="kz-display" style="font-size:17px;font-weight:700;"></div>
            <div id="kzInspectSub" class="kz-tabular" style="font-size:11.5px;color:var(--kz-text-muted);margin-top:2px;"></div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" class="kz-btn kz-btn-cyan" id="kzInspectToggleAura">Aura: ON</button>
            <button type="button" class="kz-btn" id="kzInspectCloseBtn" aria-label="Close inspection">Close [Esc]</button>
          </div>
        </div>
        <div class="kz-inspect-body">
          <div class="kz-inspect-card kz-inspect-preview">
            <div class="kz-inspect-canvas-frame">
              <canvas id="kzInspectCanvas" width="128" height="128"></canvas>
            </div>
            <div id="kzInspectOrigin" style="font-size:11.5px;color:var(--kz-text-muted);text-align:center;"></div>
            <div id="kzInspectLore" style="font-size:11.5px;color:var(--kz-gold-hi);font-style:italic;text-align:center;line-height:1.4;"></div>
          </div>
          <div class="kz-inspect-card">
            <div class="kz-inspect-label">Artifact Attributes &amp; Roll Telemetry</div>
            <table class="kz-inspect-table" id="kzInspectStatsTable"></table>
            <div class="kz-inspect-label" style="margin-top:12px;">Arcane Spell Signature</div>
            <div id="kzInspectSpellBox" style="font-size:12px;line-height:1.45;"></div>
          </div>
          <div class="kz-inspect-card">
            <div class="kz-inspect-label">Compare vs. Currently Equipped</div>
            <div id="kzInspectCompareBox" style="font-size:12px;"></div>
          </div>
        </div>
        <div class="kz-inspect-footer">
          <span style="font-size:11px;color:var(--kz-text-muted);" class="kz-tabular">Non-destructive inspection · Right-click or [I] · Zero inventory side-effects</span>
          <button type="button" class="kz-btn kz-btn-gold" id="kzInspectDoneBtn">Done</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    this._modalEl = backdrop;

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeInspectModal();
    });
    backdrop.querySelector('#kzInspectCloseBtn')?.addEventListener('click', () => this.closeInspectModal());
    backdrop.querySelector('#kzInspectDoneBtn')?.addEventListener('click', () => this.closeInspectModal());
    backdrop.querySelector('#kzInspectToggleAura')?.addEventListener('click', () => {
      this._auraOn = !this._auraOn;
      this._renderModalCanvas();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this._modalEl && !this._modalEl.hidden) {
          e.stopPropagation();
          this.closeInspectModal();
        } else if (this._pinned) {
          this.hideQuickTooltip(true);
        }
      } else if ((e.key === 'p' || e.key === 'P') && this._tooltipEl && !this._tooltipEl.hidden && this._hoverItem) {
        this._pinned = !this._pinned;
        this.showQuickTooltip(this._hoverItem, this._hoverAnchor, { preferredSlot: this._hoverSlot });
      }
    }, true);
  }

  _clearHideTimer() {
    if (this._hideTimer) {
      clearTimeout(this._hideTimer);
      this._hideTimer = null;
    }
  }

  isOpen() {
    return Boolean(this._modalEl && !this._modalEl.hidden);
  }

  showQuickTooltip(item, anchorRectOrXY, opts = {}) {
    this.mount();
    if (!item || !this._tooltipEl) return;
    this._clearHideTimer();
    this._hoverItem = item;
    this._hoverAnchor = anchorRectOrXY || this._hoverAnchor;
    this._hoverSlot = opts.preferredSlot || 'auto';

    const economy = opts.economy || this._getEconomy();
    const snap = buildArtifactInspectionSnapshot(item, economy, this._hoverSlot);
    const cmp = snap.comparison;
    const eqCur = (!snap.isEquipped && cmp?.current) ? cmp.current : null;
    const eqSnap = eqCur ? buildArtifactInspectionSnapshot(eqCur, economy) : null;
    const hasSideBySide = Boolean(eqSnap);

    this._tooltipEl.classList.toggle('kz-tt-compare', hasSideBySide);
    this._tooltipEl.classList.toggle('kz-tt-pinned', this._pinned);

    const slotTag = cmp?.slotLabel ? `Comparing against ${cmp.slotLabel}` : (snap.isEquipped ? 'Equipped Artifact' : 'Artifact Inspection');
    const pinLabel = this._pinned ? 'Unpin [P]' : 'Pin [P]';

    let bodyHtml = '';
    if (hasSideBySide) {
      bodyHtml = `
        <div class="kz-tt-compare-grid">
          ${renderComparisonColumnHtml(eqSnap, `CURRENTLY EQUIPPED · ${cmp.slotLabel || ''}`, false)}
          ${renderComparisonColumnHtml(snap, 'INSPECTED ITEM', true)}
        </div>
      `;
    } else {
      bodyHtml = renderComparisonColumnHtml(snap, snap.isEquipped ? 'CURRENTLY EQUIPPED' : 'INSPECTED ITEM (EMPTY TARGET SLOT)', true);
    }

    let deltaSummaryHtml = '';
    if (!snap.isEquipped && economy) {
      const deltaChips = (cmp?.deltas || []).map((d) =>
        `<span class="${d.positive ? 'kz-delta-pos' : 'kz-delta-neg'}">${d.positive ? '+' : ''}${d.diff}${esc(d.unit)} ${esc(d.label)}</span>`
      ).join('');
      const setChips = (cmp?.setChanges || []).map((s) => {
        const gain = s.toCount > s.fromCount;
        const extra = s.activated.length ? ` (+${s.activated.join('/')})` : s.deactivated.length ? ` (-${s.deactivated.join('/')})` : '';
        return `<span class="${gain ? 'kz-delta-pos' : 'kz-delta-neg'}">${esc(s.setName)} ${s.fromCount}→${s.toCount}${esc(extra)}</span>`;
      }).join('');
      const spellLine = cmp?.spellChange
        ? `<div style="margin-top:4px;font-size:10.5px;color:var(--kz-arcane-cyan);">Spell: ${esc(cmp.spellChange.from || 'None')} → <b>${esc(cmp.spellChange.to || 'None')}</b></div>`
        : '';
      if (deltaChips || setChips || spellLine) {
        deltaSummaryHtml = `
          <div class="kz-tt-deltas">
            <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;color:var(--kz-text-muted);text-transform:uppercase;">Loadout Delta If Equipped (${esc(cmp?.slotLabel || 'Slot')})</div>
            <div class="kz-tt-delta-list">${deltaChips || '<span style="color:var(--kz-text-muted);">No net stat delta</span>'}${setChips}</div>
            ${spellLine}
          </div>
        `;
      }
    }

    this._tooltipEl.innerHTML = `
      <div class="kz-tt-topbar">
        <span>${esc(slotTag)}</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <button type="button" class="kz-tt-pin-btn" id="kzTtPinToggle">${esc(pinLabel)}</button>
          ${this._pinned ? '<button type="button" class="kz-tt-pin-btn" id="kzTtCloseBtn">×</button>' : ''}
        </div>
      </div>
      ${bodyHtml}
      ${deltaSummaryHtml}
      <div class="kz-tt-hint">
        <span>Drag onto slot to equip/swap</span>
        <span>[P] Pin · Right-click or [I] Full Modal</span>
      </div>
    `;
    this._tooltipEl.querySelector('#kzTtPinToggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._pinned = !this._pinned;
      this.showQuickTooltip(item, this._hoverAnchor, opts);
    });
    this._tooltipEl.querySelector('#kzTtCloseBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideQuickTooltip(true);
    });

    this._tooltipEl.hidden = false;
    this._positionTooltip(this._hoverAnchor);
  }

  _positionTooltip(anchorRectOrXY) {
    if (!this._tooltipEl || typeof window === 'undefined') return;
    const rect = this._tooltipEl.getBoundingClientRect();
    let left = (anchorRectOrXY?.right ?? anchorRectOrXY?.x ?? 200) + 12;
    let top = (anchorRectOrXY?.top ?? anchorRectOrXY?.y ?? 100);
    if (left + rect.width > window.innerWidth - 12) {
      left = (anchorRectOrXY?.left ?? left) - rect.width - 12;
    }
    if (left < 12) {
      left = Math.max(12, Math.round((window.innerWidth - rect.width) * 0.5));
    }
    if (top + rect.height > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - rect.height - 12);
    }
    this._tooltipEl.style.left = `${Math.round(left)}px`;
    this._tooltipEl.style.top = `${Math.round(top)}px`;
  }

  scheduleHideQuickTooltip(delayMs = 180) {
    if (this._pinned) return;
    this._clearHideTimer();
    this._hideTimer = setTimeout(() => {
      if (!this._pointerInsideTooltip && !this._pinned) {
        this.hideQuickTooltip(false);
      }
    }, delayMs);
  }

  hideQuickTooltip(forceUnpin = false) {
    this._clearHideTimer();
    if (forceUnpin) this._pinned = false;
    if (this._pinned) return;
    if (this._tooltipEl) {
      this._tooltipEl.hidden = true;
      this._tooltipEl.classList.remove('kz-tt-pinned');
    }
    this._hoverItem = null;
  }

  _renderModalCanvas() {
    if (!this._modalEl || !this._activeItem) return;
    const canvas = this._modalEl.querySelector('#kzInspectCanvas');
    const btn = this._modalEl.querySelector('#kzInspectToggleAura');
    if (btn) btn.textContent = this._auraOn ? 'Aura: ON' : 'Aura: OFF';
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawItemArtworkToCanvas(ctx, this._activeItem, 128, { auraOn: this._auraOn, showStars: true });
  }

  openInspectModal(item, economyOverride = null) {
    this.mount();
    if (!item || !this._modalEl) return;
    this.hideQuickTooltip(true);
    this._activeItem = item;
    const economy = economyOverride || this._getEconomy();
    const snap = buildArtifactInspectionSnapshot(item, economy);

    const titleEl = this._modalEl.querySelector('#kzInspectTitle');
    const subEl = this._modalEl.querySelector('#kzInspectSub');
    const originEl = this._modalEl.querySelector('#kzInspectOrigin');
    const loreEl = this._modalEl.querySelector('#kzInspectLore');
    const tableEl = this._modalEl.querySelector('#kzInspectStatsTable');
    const spellEl = this._modalEl.querySelector('#kzInspectSpellBox');
    const cmpEl = this._modalEl.querySelector('#kzInspectCompareBox');

    titleEl.textContent = snap.name;
    titleEl.style.color = snap.rarityColor;
    subEl.textContent = `${snap.rarity} · ${snap.type}${snap.stars > 0 ? ` · ${'★'.repeat(snap.stars)}` : ''} · ID: ${snap.id || 'procedural'}`;
    originEl.textContent = snap.bossOrigin
      ? `Boss Trophy: ${snap.bossOrigin.bossName || snap.bossOrigin.bossId}`
      : 'Forged Sanctuary Relic';
    const loreParts = [];
    if (snap.craftProvenance?.provenanceOrigin) loreParts.push(`Origin: ${snap.craftProvenance.provenanceOrigin}`);
    if (snap.craftProvenance?.metallurgy) loreParts.push(`Metallurgy: ${snap.craftProvenance.metallurgy.id.replace(/_/g, ' ')}`);
    if (snap.craftProvenance?.spiritCraft) loreParts.push(`Spirit Craft: ${snap.craftProvenance.spiritCraft.category}`);
    if (snap.craftProvenance?.scroll) loreParts.push(`Seal: ${snap.craftProvenance.scroll.school}`);
    loreEl.textContent = snap.lore
      ? `${loreParts.length ? `[${loreParts.join(' · ')}] ` : ''}${snap.lore}${snap.flavorText ? ` — ${snap.flavorText}` : ''}`
      : '';

    tableEl.innerHTML = snap.stats.map((row) =>
      `<tr><td>${esc(row.label)}</td><td>${esc(row.value)}</td></tr>`
    ).join('') || '<tr><td colspan="2">Base artifact frame</td></tr>';

    if (snap.spell.present) {
      spellEl.innerHTML = `
        <div style="font-weight:700;color:var(--kz-arcane-cyan);">${esc(snap.spell.name)}</div>
        <div class="kz-tabular" style="font-size:11px;color:var(--kz-text-muted);margin:3px 0;">${esc(snap.spell.activation)} · Range ${esc(snap.spell.rangeLabel)} · CD ${esc(snap.spell.cooldown)}</div>
        <div>${esc(snap.spell.desc)}</div>
      `;
    } else if (snap.spell.incompleteFlag) {
      spellEl.innerHTML = `<div class="kz-flag-warn">${esc(snap.spell.incompleteFlag)}</div><div style="margin-top:4px;color:var(--kz-text-muted);">${esc(snap.spell.desc)}</div>`;
    } else {
      spellEl.innerHTML = `<div style="color:var(--kz-text-dim);">${esc(snap.spell.desc)}</div>`;
    }

    const eqCur = snap.comparison?.current;
    const deltas = snap.comparison?.deltas || [];
    const setChanges = snap.comparison?.setChanges || [];
    if (snap.isEquipped) {
      cmpEl.innerHTML = `<div style="color:var(--kz-gold-hi);font-weight:600;">Currently equipped in ${esc(snap.comparison?.slotLabel || 'active loadout')}.</div>`;
    } else if (!eqCur) {
      cmpEl.innerHTML = `<div style="color:var(--kz-text-muted);">Target slot (${esc(snap.comparison?.slotLabel || 'Slot')}) is currently empty.</div>`;
    } else {
      const deltaRows = deltas.length > 0
        ? deltas.map((d) => `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(148,163,184,0.10);"><span>${esc(d.label)}</span><span class="kz-tabular ${d.positive ? 'kz-delta-pos' : 'kz-delta-neg'}">${d.positive ? '+' : ''}${d.diff}${esc(d.unit)}</span></div>`).join('')
        : `<div style="color:var(--kz-text-muted);padding-top:6px;">Identical effective combat delta to equipped item.</div>`;
      const setRows = setChanges.map((s) =>
        `<div style="margin-top:6px;font-size:11px;color:${s.toCount > s.fromCount ? 'var(--kz-emerald)' : 'var(--kz-crimson)'};">Set ${esc(s.setName)}: ${s.fromCount} → ${s.toCount} pc</div>`
      ).join('');
      cmpEl.innerHTML = `
        <div style="margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--kz-border-subtle);">
          <div style="font-size:11px;color:var(--kz-text-muted);">Currently Equipped (${esc(snap.comparison?.slotLabel || 'Slot')})</div>
          <div style="font-weight:600;color:${esc(getRarityHex(eqCur.rarity))};">${esc(eqCur.name)}</div>
        </div>
        ${deltaRows}
        ${setRows}
      `;
    }

    this._renderModalCanvas();
    this._modalEl.hidden = false;
  }

  closeInspectModal() {
    if (this._modalEl) this._modalEl.hidden = true;
    this._activeItem = null;
  }

  /**
   * Attaches Level 1 expanded hover/focus comparison panel & Level 2 Right-Click / [I] inspection
   * cleanly scoped ONLY to a rendered item tile element.
   */
  bindItemTile(tileEl, getItemFn, opts = {}) {
    if (!tileEl || tileEl.dataset.kzInspectBound === '1') return;
    tileEl.dataset.kzInspectBound = '1';
    tileEl.addEventListener('mouseenter', () => {
      if (this._pinned) return;
      const item = getItemFn();
      if (item) this.showQuickTooltip(item, tileEl.getBoundingClientRect(), opts);
    });
    tileEl.addEventListener('mouseleave', () => this.scheduleHideQuickTooltip(180));
    tileEl.addEventListener('focus', () => {
      if (this._pinned) return;
      const item = getItemFn();
      if (item) this.showQuickTooltip(item, tileEl.getBoundingClientRect(), opts);
    });
    tileEl.addEventListener('blur', () => this.scheduleHideQuickTooltip(140));
    tileEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const item = getItemFn();
      if (item) this.openInspectModal(item);
    });
    tileEl.addEventListener('keydown', (e) => {
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        e.stopPropagation();
        const item = getItemFn();
        if (item) this.openInspectModal(item);
      } else if (e.key === 'p' || e.key === 'P') {
        const item = getItemFn();
        if (item) {
          e.preventDefault();
          e.stopPropagation();
          this._pinned = !this._pinned;
          this.showQuickTooltip(item, tileEl.getBoundingClientRect(), opts);
        }
      }
    });
  }
}

export const sharedArtifactInspector = new SharedArtifactInspector();
