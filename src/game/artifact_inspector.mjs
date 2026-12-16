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
  compareCandidateWithEquipped
} from './loot_economy.mjs';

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
      value: `${(item.starMult || 1).toFixed(2)}x · Sig ${(item.sigStarMult || 0.5).toFixed(2)}x`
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
export function buildArtifactInspectionSnapshot(item, economy = null) {
  if (!item) return null;
  const spell = getCanonicalSpellInfo(item);
  const rangePx = getCanonicalWeaponRangePx(item, item.stats || null);
  const bossOrigin = getBossOriginForItem(item.id);
  const isEquipped = Boolean(
    economy && economy.equipped && (
      item === economy.equipped.neck ||
      item === economy.equipped.leftArm ||
      item === economy.equipped.rightArm ||
      item === economy.equipped.weapon ||
      item === economy.equipped.shield ||
      (economy.equipped.charms || []).includes(item)
    )
  );
  const cmp = (!isEquipped && economy) ? compareCandidateWithEquipped(economy, item) : { current: null, deltas: [] };
  const stats = formatStatEntries(item);
  return {
    id: item.id,
    name: item.name || item.id || 'Unnamed Artifact',
    rarity: item.rarity || 'Common',
    rarityColor: getRarityHex(item.rarity),
    type: item.type || 'Sword',
    stars: Number(item.stars) || 0,
    isEquipped,
    bossOrigin,
    rangePx,
    spell,
    stats,
    lore: item.lore || '',
    comparison: cmp
  };
}

export class SharedArtifactInspector {
  constructor(opts = {}) {
    this._getEconomy = typeof opts.getEconomy === 'function' ? opts.getEconomy : () => null;
    this._tooltipEl = null;
    this._modalEl = null;
    this._activeItem = null;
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
      if (e.key === 'Escape' && this._modalEl && !this._modalEl.hidden) {
        e.stopPropagation();
        this.closeInspectModal();
      }
    }, true);
  }

  isOpen() {
    return Boolean(this._modalEl && !this._modalEl.hidden);
  }

  showQuickTooltip(item, anchorRectOrXY) {
    this.mount();
    if (!item || !this._tooltipEl) return;
    const snap = buildArtifactInspectionSnapshot(item, this._getEconomy());
    const iconUrl = sharedItemIconAtlas.getIconDataUrl(item, 64, { auraOn: true });
    const starsStr = snap.stars > 0 ? ` · ${'★'.repeat(snap.stars)}` : '';
    const originLine = snap.bossOrigin ? `${snap.bossOrigin.bossName || snap.bossOrigin.bossId} Relic` : snap.type;

    const topStats = snap.stats.slice(0, 4).map((row) =>
      `<div>${esc(row.label)}</div><div class="kz-tabular" style="color:var(--kz-text);">${esc(row.value)}</div>`
    ).join('');

    const spellHtml = snap.spell.present
      ? `<div style="color:var(--kz-arcane-cyan);font-weight:600;">${esc(snap.spell.name)} (${esc(snap.spell.rangeLabel)})</div><div style="color:var(--kz-text-muted);">${esc(snap.spell.activation)} · ${esc(snap.spell.cooldown)}</div>`
      : snap.spell.incompleteFlag
        ? `<div class="kz-flag-warn">${esc(snap.spell.incompleteFlag)}</div>`
        : `<div style="color:var(--kz-text-dim);">No active spell binding</div>`;

    this._tooltipEl.innerHTML = `
      <div class="kz-tt-head">
        <div class="kz-tt-art">${iconUrl ? `<img src="${iconUrl}" width="64" height="64" alt="" />` : ''}</div>
        <div>
          <div class="kz-tt-title" style="color:${esc(snap.rarityColor)};">${esc(snap.name)}</div>
          <div class="kz-tt-sub">${esc(snap.rarity)} · ${esc(originLine)}${esc(starsStr)}</div>
        </div>
      </div>
      <div class="kz-tt-metrics">${topStats}</div>
      <div class="kz-tt-section">${spellHtml}</div>
      <div class="kz-tt-hint">Right-click or [I] to inspect</div>
    `;
    this._tooltipEl.hidden = false;

    const rect = this._tooltipEl.getBoundingClientRect();
    let left = (anchorRectOrXY?.right ?? anchorRectOrXY?.x ?? 200) + 12;
    let top = (anchorRectOrXY?.top ?? anchorRectOrXY?.y ?? 120);
    if (left + rect.width > window.innerWidth - 10) {
      left = Math.max(10, (anchorRectOrXY?.left ?? left) - rect.width - 12);
    }
    if (top + rect.height > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - rect.height - 10);
    }
    this._tooltipEl.style.left = `${Math.round(left)}px`;
    this._tooltipEl.style.top = `${Math.round(top)}px`;
  }

  hideQuickTooltip() {
    if (this._tooltipEl) this._tooltipEl.hidden = true;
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
    this.hideQuickTooltip();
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
    loreEl.textContent = snap.lore ? `“${snap.lore}”` : '';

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
    if (snap.isEquipped) {
      cmpEl.innerHTML = `<div style="color:var(--kz-gold-hi);font-weight:600;">Currently equipped in active loadout.</div>`;
    } else if (!eqCur) {
      cmpEl.innerHTML = `<div style="color:var(--kz-text-muted);">No item currently equipped in this slot.</div>`;
    } else {
      const deltaRows = deltas.length > 0
        ? deltas.map((d) => `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(148,163,184,0.10);"><span>${esc(d.label)}</span><span class="kz-tabular ${d.positive ? 'kz-delta-pos' : 'kz-delta-neg'}">${d.positive ? '+' : ''}${d.diff}${esc(d.unit)}</span></div>`).join('')
        : `<div style="color:var(--kz-text-muted);padding-top:6px;">Identical effective combat delta to equipped item.</div>`;
      cmpEl.innerHTML = `
        <div style="margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--kz-border-subtle);">
          <div style="font-size:11px;color:var(--kz-text-muted);">Currently Equipped</div>
          <div style="font-weight:600;color:${esc(getRarityHex(eqCur.rarity))};">${esc(eqCur.name)}</div>
        </div>
        ${deltaRows}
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
   * Attaches Level 1 hover/focus tooltip & Level 2 Right-Click / [I] inspection
   * cleanly scoped ONLY to a rendered item tile element.
   */
  bindItemTile(tileEl, getItemFn) {
    if (!tileEl || tileEl.dataset.kzInspectBound === '1') return;
    tileEl.dataset.kzInspectBound = '1';
    tileEl.addEventListener('mouseenter', () => {
      const item = getItemFn();
      if (item) this.showQuickTooltip(item, tileEl.getBoundingClientRect());
    });
    tileEl.addEventListener('mouseleave', () => this.hideQuickTooltip());
    tileEl.addEventListener('focus', () => {
      const item = getItemFn();
      if (item) this.showQuickTooltip(item, tileEl.getBoundingClientRect());
    });
    tileEl.addEventListener('blur', () => this.hideQuickTooltip());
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
      }
    });
  }
}

export const sharedArtifactInspector = new SharedArtifactInspector();
