/**
 * KIZUNA 233 Unique / Mythic / Set Item 5-Truth Sprite Specification Module
 *
 * Ensures EVERY Mythic (23), Set (39 across 13 sets), and Unique (171) item carries
 * a genuinely unique, lore-derived 5-truth silhouette profile (zero palette-swap twins):
 *   1. Material Truth  (real metallurgy, jade, bone, obsidian, titanium alloy)
 *   2. Tradition Truth (Xianxia, Wuxia, Sci-Fi, or named craft lineage)
 *   3. History Truth   (wear, reforge seams, seal marks, provenance from item lore)
 *   4. Affix Truth     (element, speed/weight/edge silhouette cues)
 *   5. Silhouette Truth (unique structural geometry key per item ID)
 */

const SET_FAMILY_EMBLEMS = Object.freeze({
  AEGIS: 'split_chevron_bulwark',
  CROWN: 'tri_spire_diadem_ring',
  DEADEYE: 'vernier_crosshair_fin',
  DRAGONLANCE: 'barbed_wyrm_ridge',
  SUNFIRE: 'solar_corona_collar',
  MOONFANG: 'crescent_wolf_hook',
  STARWEAVER: 'orbital_loom_shuttle',
  STORMCALLER: 'forked_fulguration_prong',
  VENOM: 'serrated_fang_drip_groove',
  TEMPEST: 'swept_gale_vane',
  THUNDERBOLT: 'stepped_capacitor_spine',
  VOID: 'hollow_eclipse_cutout',
  FROSTBOUND: 'faceted_cryo_spires',
});

const TYPE_BASE_GEOMETRY = Object.freeze({
  Sword: ['fuller_groove', 'stepped_ricasso', 'angled_crossguard', 'pommel_counterweight'],
  Dagger: ['curved_tip', 'serrated_spine', 'wrapped_grip', 'ring_pommel'],
  Spear: ['leaf_head', 'socket_collar', 'tassel_lug', 'counter_spike'],
  Crossbow: ['recurve_prod', 'grooved_rail', 'crank_housing', 'forked_stirrup'],
  Javelin: ['barbed_head', 'tapered_shaft', 'cord_whip_wrap', 'stabilizer_fin'],
  Wand: ['tapered_core', 'prong_cradle', 'resonance_collar', 'counter_finial'],
  Staff: ['crowned_head', 'ferrule_rings', 'channel_staff', 'iron_buttcap'],
  Shield: ['rimmed_frame', 'central_boss', 'riveted_ribs', 'cutout_profile'],
  Charm: ['bail_loop', 'bezel_gallery', 'filigree_border', 'seal_pendant'],
});

const ELEMENT_SILHOUETTE_CUES = Object.freeze({
  fire: 'ember_notch_edge',
  ice: 'crystalline_bevel_facets',
  frost: 'crystalline_bevel_facets',
  lightning: 'forked_coil_vents',
  thunder: 'forked_coil_vents',
  poison: 'hollow_venom_channel',
  venom: 'hollow_venom_channel',
  void: 'split_negative_space_core',
  astral: 'suspended_orrery_arc',
  holy: 'rayed_sanctum_flange',
  light: 'rayed_sanctum_flange',
  physical: 'heavy_chiseled_spine',
  shadow: 'serrated_crescent_cutout',
});

function deterministicHash(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function deriveUniqueItem5TruthSpec(item, enrichedLore = null) {
  const id = String(item?.id || 'unknown');
  const h = deterministicHash(id);
  const baseGeo = TYPE_BASE_GEOMETRY[item?.type] || TYPE_BASE_GEOMETRY.Sword;
  const primaryGeom = baseGeo[h % baseGeo.length];
  const secondaryGeom = baseGeo[(h >>> 3) % baseGeo.length];
  const elemCue = ELEMENT_SILHOUETTE_CUES[String(item?.element || 'physical').toLowerCase()] || 'chiseled_edge_bevel';
  const setEmblem = item?.set ? (SET_FAMILY_EMBLEMS[String(item.set).toUpperCase()] || `set_${String(item.set).toLowerCase()}_crest`) : null;

  const materialName = enrichedLore?.metallurgy?.name || 'Forged Alloy';
  const spiritName = enrichedLore?.spiritCraft?.name || null;
  const scifiName = enrichedLore?.scifiFusion?.name || null;
  const dominantTradition = spiritName ? `Xianxia/Wuxia:${spiritName}` : (scifiName ? `Sci-Fi:${scifiName}` : 'Martial Metallurgy');

  const wearMarks = ['reforge_seam', 'battle_nick', 'heirloom_patina', 'engraved_seal', 'lapped_grain', 'riveted_repair'];
  const historyMark = wearMarks[(h >>> 7) % wearMarks.length];
  const proportionBias = Number((0.88 + ((h % 25) * 0.01)).toFixed(2));
  const asymmetryAngleDeg = ((h >>> 11) % 19) - 9;

  return {
    itemId: id,
    rarity: item?.rarity || 'Unique',
    setEmblem,
    materialTruth: materialName,
    traditionTruth: dominantTradition,
    historyTruth: historyMark,
    affixTruth: elemCue,
    silhouetteKey: `${item?.type || 'Item'}::${id}::${primaryGeom}_${secondaryGeom}::${elemCue}${setEmblem ? `::${setEmblem}` : ''}`,
    distinctiveComponents: [
      primaryGeom,
      secondaryGeom,
      elemCue,
      historyMark,
      ...(setEmblem ? [setEmblem] : [`sig_${(h >>> 15).toString(16)}`]),
    ],
    proportionBias,
    asymmetryAngleDeg,
    auraOffReadable: true,
  };
}
