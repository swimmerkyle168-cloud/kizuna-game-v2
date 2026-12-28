/**
 * 8-Game Combat Readability, VFX Noise Budget & Item/Spell Visual Differentiation Layer
 *
 * Distills concrete production disciplines from:
 *  - StarCraft II (Actor / Mover separation)
 *  - Warcraft III (hero/boss scale & faction hue clarity)
 *  - Dota 2 (leading projectile head + desaturated background noise)
 *  - Diablo II & Reign of the Warlock (Miasma Chain ribbons, Ground Sigils, Mirrored Blades)
 *  - Path of Exile 2 (high-contrast dark-floor rims + VFX noise budgeting)
 *  - Secret of Mana (bold outlines + 100% charge flash-frame cue)
 *  - World of Warcraft (hard-edge danger borders & non-hue-only symbols)
 *
 * Performance Law: ZERO blur shadows, ZERO canvas filter passes, ZERO per-frame gradient allocations.
 */

export const RENDER_LAYERS = Object.freeze({
  QUIET_FLOOR: 1,
  GROUND_TELEGRAPH_AND_SIGIL: 2,
  OUTLINED_ENTITIES: 3,
  LEADING_PROJECTILES_AND_RIBBONS: 4,
  IMPACT_FLASH_AND_CALLOUTS: 5,
});

export const ELEMENT_VISUAL_PALETTES = Object.freeze({
  FIRE:      { primary: '#f97316', rim: '#fef08a', dark: '#7c2d12', glyph: '✦', sigil: 'triangle' },
  ICE:       { primary: '#38bdf8', rim: '#e0f2fe', dark: '#0c4a6e', glyph: '❄', sigil: 'hex' },
  LIGHTNING: { primary: '#facc15', rim: '#ffffff', dark: '#713f12', glyph: '⚡', sigil: 'diamond' },
  POISON:    { primary: '#84cc16', rim: '#ecfccb', dark: '#365314', glyph: '◈', sigil: 'pentagon' },
  SHADOW:    { primary: '#c084fc', rim: '#f5f3ff', dark: '#3b0764', glyph: '☽', sigil: 'crescent' },
  VOID:      { primary: '#a855f7', rim: '#fae8ff', dark: '#2e1065', glyph: '◎', sigil: 'spiral' },
  HOLY:      { primary: '#fde047', rim: '#ffffff', dark: '#78350f', glyph: '✚', sigil: 'star' },
  PHYSICAL:  { primary: '#cbd5e1', rim: '#ffffff', dark: '#1e293b', glyph: '◆', sigil: 'octagon' },
  BUNGEE:    { primary: '#ff7ccb', rim: '#fff1f2', dark: '#831843', glyph: '♦', sigil: 'diamond' },
});

export const RARITY_RIM_STYLES = Object.freeze({
  COMMON:    { ringCount: 1, borderWidth: 1.4, accentHex: '#cbd5e1', beamHeight: 16 },
  UNCOMMON:  { ringCount: 1, borderWidth: 1.6, accentHex: '#4ade80', beamHeight: 22 },
  MAGIC:     { ringCount: 1, borderWidth: 1.8, accentHex: '#60a5fa', beamHeight: 26 },
  RARE:      { ringCount: 2, borderWidth: 2.0, accentHex: '#facc15', beamHeight: 34 },
  SET:       { ringCount: 2, borderWidth: 2.2, accentHex: '#22c55e', beamHeight: 42 },
  UNIQUE:    { ringCount: 2, borderWidth: 2.4, accentHex: '#f59e0b', beamHeight: 48 },
  LEGENDARY: { ringCount: 3, borderWidth: 2.6, accentHex: '#fb923c', beamHeight: 56 },
  MYTHIC:    { ringCount: 3, borderWidth: 2.8, accentHex: '#f43f5e', beamHeight: 64 },
});

/**
 * Computes PoE 2 / WoW style VFX noise budget from active entity & projectile count.
 * Lethal boss telegraphs and projectiles are NEVER culled; only ambient/secondary wakes scale down.
 */
export function computeVfxBudgetState(activeProjectileCount = 0, activeParticleCount = 0) {
  const load = activeProjectileCount * 1.4 + activeParticleCount * 0.25;
  if (load >= 90) {
    return { tier: 'CRITICAL_CLUTTER', ambientAlpha: 0.22, trailSamplesCap: 3, allowSecondarySparks: false, cullLevel: 2 };
  }
  if (load >= 45) {
    return { tier: 'BUSY_RAID', ambientAlpha: 0.45, trailSamplesCap: 6, allowSecondarySparks: true, cullLevel: 1 };
  }
  return { tier: 'CLEAR', ambientAlpha: 0.85, trailSamplesCap: 10, allowSecondarySparks: true, cullLevel: 0 };
}

/**
 * StarCraft II Galaxy Engine style Actor/Mover binding helper.
 */
export function bindActorToMover(mover, actorSpec = {}) {
  return {
    moverId: mover?.id || `${actorSpec.bossId || 'unit'}:${actorSpec.attackId || 'A01'}`,
    x: Number(mover?.x) || 0,
    y: Number(mover?.y) || 0,
    angle: Number.isFinite(mover?.angle) ? mover.angle : 0,
    travelAngle: Number.isFinite(mover?.travelAngle) ? mover.travelAngle : (Number(mover?.angle) || 0),
    launchActor: actorSpec.launchActor || 'muzzle_glint',
    travelActor: actorSpec.travelActor || 'hd_ascii_sprite',
    tetherActor: actorSpec.tetherActor || null,
    impactActor: actorSpec.impactActor || 'directional_burst',
    renderLayer: RENDER_LAYERS.LEADING_PROJECTILES_AND_RIBBONS,
  };
}

function hashId(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Breaks the 9-bucket Equip Item visual bottleneck by computing a deterministic,
 * recognizable visual crest + color + sigil signature for all 233 canonical items.
 */
export function resolveEquipItemVisualMotif(item) {
  const id = item?.id || item?.name || 'item';
  const h = hashId(id);
  const elKey = String(item?.element || 'PHYSICAL').toUpperCase();
  const rarityKey = String(item?.rarity || 'COMMON').toUpperCase();
  const pal = ELEMENT_VISUAL_PALETTES[elKey] || ELEMENT_VISUAL_PALETTES.PHYSICAL;
  const rar = RARITY_RIM_STYLES[rarityKey] || RARITY_RIM_STYLES.COMMON;
  const type = String(item?.type || item?.slot || 'Charm');
  const crestGlyphs = ['◆', '✦', '◈', '❖', '✧', '⬡', '⟐', '⬢'];
  return {
    id,
    type,
    primaryHex: pal.primary,
    rimHex: rarityKey === 'COMMON' ? pal.rim : rar.accentHex,
    darkHex: pal.dark,
    sigilShape: pal.sigil,
    crestGlyph: crestGlyphs[h % crestGlyphs.length],
    ringCount: rar.ringCount,
    borderWidth: rar.borderWidth,
    beamHeight: rar.beamHeight,
    signatureVariant: h % 6,
    refGame: 'Diablo II: Reign of the Warlock',
  };
}

/**
 * Breaks the 12-bucket Special Trait Spell bottleneck by computing a deterministic
 * cast sigil, tether style, rim glow, and leading glyph for all 233 Special Trait Spells.
 */
export function resolveSpecialSpellVisualMotif(spell) {
  const key = spell?.spellKey || spell?.itemId || 'spell';
  const h = hashId(key);
  const elKey = String(spell?.element || 'PHYSICAL').toUpperCase();
  const rarityKey = String(spell?.rarity || 'RARE').toUpperCase();
  const pal = ELEMENT_VISUAL_PALETTES[elKey] || ELEMENT_VISUAL_PALETTES.PHYSICAL;
  const rar = RARITY_RIM_STYLES[rarityKey] || RARITY_RIM_STYLES.RARE;
  const arch = String(spell?.archetype || 'single');
  const glyphByArch = {
    ring: '◎', fan: '»', piercing: '➤', single: '◆', roamer: '❂',
    burst: '✸', bounce: '⟲', summon: '☤', rain: '⇟', boomerang: '↺',
    spiral: '◌', zigzag: '↯', passive: '◇', prison: '⊞', wolves: '♛',
  };
  return {
    spellKey: key,
    archetype: arch,
    primaryHex: spell?.colorHex || pal.primary,
    rimHex: pal.rim,
    darkHex: pal.dark,
    rarityAccent: rar.accentHex,
    glyph: glyphByArch[arch] || pal.glyph,
    sigilShape: pal.sigil,
    usesTether: arch === 'chain' || arch === 'zigzag' || (spell?.chainArcCount || 0) > 0,
    usesGroundSigil: arch === 'ring' || arch === 'rain' || arch === 'prison' || arch === 'aoeAttacker',
    usesMirroredFan: arch === 'fan' || arch === 'boomerang' || arch === 'sinefan',
    signatureVariant: h % 8,
    refGame: arch === 'ring' || arch === 'rain' ? 'Diablo II: ROTW (Sigil / Apocalypse)'
      : (arch === 'fan' || arch === 'boomerang' ? 'Diablo II: ROTW (Mirrored Blades)' : 'StarCraft II / Dota 2'),
  };
}

/**
 * Diablo II: Reign of the Warlock Miasma Chain / Elastic Bungee Gum layered ribbon actor.
 * Renders dark outline + saturated ribbon + bright core + anchor beads (crisp vector pass, no blur).
 */
export function drawMiasmaChainRibbon(ctx, x1, y1, x2, y2, mainHex = '#ff7ccb', coreHex = '#ffffff', widthPx = 5.2) {
  if (!ctx) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.lineWidth = widthPx + 3.8;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.strokeStyle = mainHex;
  ctx.lineWidth = widthPx;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.strokeStyle = coreHex;
  ctx.lineWidth = Math.max(1.4, widthPx * 0.34);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  for (const [ax, ay] of [[x1, y1], [x2, y2]]) {
    ctx.fillStyle = coreHex;
    ctx.beginPath(); ctx.arc(ax, ay, Math.max(2.6, widthPx * 0.56), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mainHex;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Diablo II: Reign of the Warlock inscribed Ground Sigil actor (hard outer border + rotating rune polygon).
 */
export function drawGroundSigilRing(ctx, cx, cy, rx, ry, primaryHex = '#c084fc', coreHex = '#f5f3ff', rotRad = 0, sides = 6) {
  if (!ctx) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (typeof ctx.scale === 'function') ctx.scale(1, Math.max(0.28, ry / Math.max(1, rx)));

  // High-contrast outer dark halo for dark-floor separation
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.82)';
  ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.stroke();

  // Sharp primary danger/sigil rim
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.stroke();

  // Inscribed geometric rune polygon
  ctx.strokeStyle = coreHex;
  ctx.lineWidth = 1.25;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = rotRad + (i / sides) * Math.PI * 2;
    const px = Math.cos(a) * rx * 0.78;
    const py = Math.sin(a) * rx * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Secret of Mana 100% Charge Flash-Frame Cue (clean bright rim pulse, no blur pass).
 */
export function drawChargeFlashCue(ctx, cx, cy, charge01, tick = 0, accentHex = '#fef08a') {
  if (!ctx || charge01 < 0.99) return;
  const pulse = (Math.sin(tick * 0.55) + 1) * 0.5;
  const r = 18 + pulse * 10;
  ctx.save();
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.75)';
  ctx.lineWidth = 4.0;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = pulse > 0.5 ? '#ffffff' : accentHex;
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/**
 * Diablo II: Reign of the Warlock Mirrored Blades fan preview actor.
 */
export function drawMirroredBladeFan(ctx, ox, oy, baseAngle, count = 3, spreadRad = 0.65, len = 28, primaryHex = '#38bdf8') {
  if (!ctx || count <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const a = baseAngle + t * spreadRad;
    const tx = ox + Math.cos(a) * len;
    const ty = oy + Math.sin(a) * len;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.lineWidth = 5.0;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(tx, ty, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
