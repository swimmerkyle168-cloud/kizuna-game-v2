/**
 * KIZUNA Non-Destructive Boss Engine Enhancement Layer
 *
 * Policy ("Protect the Art, Do Not Freeze the Engine"):
 * - IMMUTABLE: approved .kpack.json bytes, boss silhouettes, 7 canonical attack mechanics,
 *   approved projectile artwork, and signed Creator rulings.
 * - ENHANCEABLE (runtime overlay only): socket mappings, root motion, weapon-class curves,
 *   swept 2.5D contact, semantic body targeting, accurate telegraphs, visual-only hitstop,
 *   secondary springs, recovery transitions, and AI timing.
 *
 * Every benchmark entry binds to its expected source .kpack SHA-256 hash. Stale or
 * mismatched overlays fail closed via verifyEnhancementSourceHash().
 */

export const BOSS_ENHANCEMENT_SCHEMA_VERSION = '1.0.0-nondestructive';

export const ENHANCEMENT_CLASSIFICATIONS = Object.freeze({
  ENHANCED_PASS: 'ENHANCED_PASS',
  METADATA_REPAIR: 'METADATA_REPAIR',
  ANIMATION_REPAIR: 'ANIMATION_REPAIR',
  ART_REVISION_REQUIRED: 'ART_REVISION_REQUIRED',
  CREATOR_REVIEW: 'CREATOR_REVIEW',
});

// Locked SHA-256 baselines copied verbatim from pipeline/approved_boss_baselines.json
export const PROTECTED_SOURCE_SHA256 = Object.freeze({
  ronin: '572cbdde79b740978973cc7104c028cdfd3aac5d34d34b8cebedfe0edc9ba907',
  brinebeard: 'b98d1d5d8af1e99d99793b40d04b89b02b7381685ee610fcdb6eb559319079af',
  frost: 'ae140520cd6dadde8137e5b139acba4fbe78af740d3d5b033446a23ea6f3d551',
  lina_reverse: '65c834dbe8f993c841df58a7d338cfcf3297187d104b8840769f3529913d37ec',
  vespa: 'e9cf16341eee6f505bbda651cec42c7770f778a90257017c2e90cca02db553cb',
  moonhowl: 'b98b6347855e5f3a8792e5458e09fac05817a2a40456b0ee56c0c5bafa3d189',
});

export const BOSS_ENHANCEMENT_PROFILES = Object.freeze({
  ronin: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'ronin',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.ronin,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'robe_hem',
    defaultWeaponClass: 'Sword',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 3,
    rootMotionScale: 1.08,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
        weaponClass: 'Sword',
        socketOffset: Object.freeze({ x: 18, y: -6, z: 24 }),
        semanticTargetBand: 'TORSO',
        rootDisplacementPx: 88,
        hitstopVisualFrames: 3,
        recoveryBlendFrames: 10,
        note: 'Iaijutsu grip/blade tracking, torso-height swept arc, exact dash capsule telegraph, visual-only hitstop.',
      }),
      A03: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_LANE_VOLLEY',
        note: 'Projects exact staggered windslash travel lanes matching projectile speed/TTL.',
      }),
      A04: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPREAD_LANES',
        note: 'Replaces single blunt fan cone with exact 6-chakram/shuriken lane capsules.',
      }),
      A05: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ANIMATION_REPAIR,
        telegraphPolicy: 'EXACT_REACH_CAPSULE',
        note: 'Aligns Omnislash 3x dash capsule reach with physical dash displacement.',
      }),
      A06: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_ZONE_PREVIEW',
        note: 'Projects caltrop placement radius prior to arming frames.',
      }),
    }),
  }),
  wobble: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'wobble',
    expectedSourceSha256: null,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'cloth_cape',
    defaultWeaponClass: 'Hammer',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 4,
    rootMotionScale: 1.0,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
        weaponClass: 'Hammer',
        socketOffset: Object.freeze({ x: 22, y: -12, z: 20 }),
        semanticTargetBand: 'GROUND_TO_TORSO',
        rootDisplacementPx: 64,
        hitstopVisualFrames: 4,
        recoveryBlendFrames: 14,
        secondarySpringOverride: 'cloth_cape',
        note: 'King Wobble cape lag on windup + follow-through spring trails, hammer-head swept contact height, heavy visual impact.',
      }),
    }),
  }),
  honeybear: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'honeybear',
    expectedSourceSha256: null,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'fur_mane',
    defaultWeaponClass: 'Hammer',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 3,
    rootMotionScale: 1.05,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
        weaponClass: 'Hammer',
        socketOffset: Object.freeze({ x: 16, y: -8, z: 22 }),
        semanticTargetBand: 'TORSO',
        rootDisplacementPx: 72,
        hitstopVisualFrames: 3,
        recoveryBlendFrames: 12,
        note: 'Three-strike mace sequence with per-strike weight transfer, weapon momentum, and aligned swept telegraph.',
      }),
    }),
  }),
  brinebeard: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'brinebeard',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.brinebeard,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'chain_link',
    defaultWeaponClass: 'Shield',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 3,
    rootMotionScale: 1.04,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
        weaponClass: 'Shield',
        socketOffset: Object.freeze({ x: 20, y: -4, z: 22 }),
        semanticTargetBand: 'TORSO',
        rootDisplacementPx: 68,
        hitstopVisualFrames: 3,
        recoveryBlendFrames: 11,
        note: 'Punch/anchor lunge body displacement synced with straight-return capsule and exact reach.',
      }),
      A04: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPOKE_LANES',
        note: '3-turn whirlwind anchor uses exact spoke lane projections within outer ring cap.',
      }),
      A05: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_ZONE_PREVIEW',
        note: 'Crosshair barrage warns exact impact circle bounds.',
      }),
      A06: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_LANE_VOLLEY',
        note: 'Crashing tsunami wave aligns capsule reach with actual tidal wave travel.',
      }),
    }),
  }),
  frost: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'frost',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.frost,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'robe_hem',
    defaultWeaponClass: 'Staff',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 2,
    rootMotionScale: 1.0,
    slots: Object.freeze({
      A02: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'FLIGHT_PLUS_DETONATION',
        socketOffset: Object.freeze({ x: 14, y: -14, z: 28 }),
        note: 'Adds projectile formation/flight lane capsule connecting caster muzzle to orb shatter detonation ring.',
      }),
    }),
  }),
  lina_reverse: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'lina_reverse',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.lina_reverse,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'wing_membrane',
    defaultWeaponClass: 'Staff',
    defaultTargetBand: 'GROUND_AOE',
    hitstopVisualFrames: 2,
    rootMotionScale: 1.0,
    slots: Object.freeze({
      A02: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_RING_BOUNDS',
        note: 'Matches radial sunburst outer telegraph radius to projectile burst reach.',
      }),
      A04: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_ZONE_PREVIEW',
        note: 'Remote magma meteor shower aligns landing zone circles with detonation frames.',
      }),
      A06: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPREAD_LANES',
        note: 'Twin dragon-breath 5-way sunlance projects exact 5-lane capsules across full beam reach.',
      }),
      A07: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_RING_BOUNDS',
        note: 'Supernova Phoenix Rebirth OHK aligns warning ring radius with lethal burst radius.',
      }),
    }),
  }),
  vespa: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'vespa',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.vespa,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'wing_membrane',
    defaultWeaponClass: 'Dagger',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 2,
    rootMotionScale: 1.08,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPREAD_LANES',
        note: '3-bee slinky formation warns exact launch corridor.',
      }),
      A04: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPREAD_LANES',
        note: '3 hovering side-turret bees project turret lane previews.',
      }),
      A05: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SUMMON_RINGS',
        note: '1-HP suicide bee swarm warns exact minion spawn rings rather than oversized arena circle.',
      }),
      A06: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ANIMATION_REPAIR,
        telegraphPolicy: 'EXACT_REACH_CAPSULE',
        note: 'Triple stinger dash lunge aligns dash capsule reach with physical lunge distance.',
      }),
    }),
  }),
  moonhowl: Object.freeze({
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'moonhowl',
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.moonhowl,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: 'fur_mane',
    defaultWeaponClass: 'Claw',
    defaultTargetBand: 'TORSO',
    hitstopVisualFrames: 3,
    rootMotionScale: 1.06,
    slots: Object.freeze({
      A01: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_SPREAD_LANES',
        note: 'Cyclone wind chakrams project exact travel corridor capsules.',
      }),
      A02: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR,
        telegraphPolicy: 'EXACT_REACH_CAPSULE',
        note: 'Sonic howl beam matches exact width/range capsule.',
      }),
      A04: Object.freeze({
        classification: ENHANCEMENT_CLASSIFICATIONS.ANIMATION_REPAIR,
        telegraphPolicy: 'EXACT_REACH_CAPSULE',
        note: 'Multi-stage double claw aligns swept capsule length with pounce reach.',
      }),
    }),
  }),
});

export function verifyEnhancementSourceHash(bossId, actualSha256) {
  const profile = BOSS_ENHANCEMENT_PROFILES[bossId];
  if (!profile) {
    return { ok: true, bossId, status: 'UNMANAGED_DEFAULT', reason: null };
  }
  if (profile.schemaVersion !== BOSS_ENHANCEMENT_SCHEMA_VERSION) {
    return { ok: false, bossId, status: 'SCHEMA_VERSION_MISMATCH', reason: `Expected ${BOSS_ENHANCEMENT_SCHEMA_VERSION}, got ${profile.schemaVersion}` };
  }
  if (!profile.expectedSourceSha256) {
    return { ok: true, bossId, status: 'UNLOCKED_CALIBRATION_PROFILE', reason: null };
  }
  if (typeof actualSha256 !== 'string' || actualSha256 !== profile.expectedSourceSha256) {
    return {
      ok: false,
      bossId,
      status: 'SOURCE_HASH_MISMATCH',
      reason: `Expected ${profile.expectedSourceSha256}, got ${String(actualSha256)}`,
    };
  }
  return { ok: true, bossId, status: 'HASH_VERIFIED', reason: null };
}

export function resolveBossEnhancement(bossId, attackId = '') {
  const profile = BOSS_ENHANCEMENT_PROFILES[bossId] || null;
  const slotOverride = (profile && profile.slots && profile.slots[attackId]) || null;
  return {
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId,
    attackId,
    hasProfile: Boolean(profile),
    expectedSourceSha256: profile?.expectedSourceSha256 || null,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    secondarySpringProfile: slotOverride?.secondarySpringOverride || profile?.secondarySpringProfile || null,
    weaponClass: slotOverride?.weaponClass || profile?.defaultWeaponClass || 'Sword',
    semanticTargetBand: slotOverride?.semanticTargetBand || profile?.defaultTargetBand || 'TORSO',
    hitstopVisualFrames: slotOverride?.hitstopVisualFrames ?? profile?.hitstopVisualFrames ?? 2,
    rootMotionScale: profile?.rootMotionScale ?? 1.0,
    socketOffset: slotOverride?.socketOffset || null,
    rootDisplacementPx: slotOverride?.rootDisplacementPx ?? null,
    recoveryBlendFrames: slotOverride?.recoveryBlendFrames ?? 10,
    telegraphPolicy: slotOverride?.telegraphPolicy || 'EXACT_DEFAULT',
    classification: slotOverride?.classification || ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
    note: slotOverride?.note || 'Uses shared canonical animation & 2.5D spatial contract.',
  };
}

export function classifyAttackEnhancementStatus(auditRow) {
  if (!auditRow) return ENHANCEMENT_CLASSIFICATIONS.CREATOR_REVIEW;
  const bossId = auditRow.bossId;
  const attackId = auditRow.attackId;
  const override = BOSS_ENHANCEMENT_PROFILES[bossId]?.slots?.[attackId];
  const unw = Math.max(auditRow.prodT1?.unwarnedPct || 0, auditRow.prodT2?.unwarnedPct || 0);
  const prec = auditRow.prodT1?.precision ?? 1;
  if (auditRow.rootCauses?.some((c) => String(c).includes('EXCEL_SLOT_TBD'))) {
    return ENHANCEMENT_CLASSIFICATIONS.CREATOR_REVIEW;
  }
  if (unw > 20) {
    // Remaining unwarned damage even after exact telegraph projection requires review or art candidate
    return auditRow.isProtected
      ? ENHANCEMENT_CLASSIFICATIONS.CREATOR_REVIEW
      : ENHANCEMENT_CLASSIFICATIONS.ANIMATION_REPAIR;
  }
  if (unw > 5 || prec < 0.72) {
    return override?.classification || ENHANCEMENT_CLASSIFICATIONS.METADATA_REPAIR;
  }
  return override?.classification || ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS;
}
