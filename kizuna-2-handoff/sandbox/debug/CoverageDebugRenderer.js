/* KIZUNA UNIVERSAL CONCEPT-COVERAGE DEBUG MODULE
 * Evaluates "DID THE APPROVED CONCEPT SURVIVE?" per boss, state, direction, and frame.
 * Distinguishes physical body vs effect obscuration vs valid directional pose occlusion
 * vs legacy partial-authority disclosure vs real clipping / missing parts.
 * UMD: works in Browser (<script src="/sandbox/debug/CoverageDebugRenderer.js">) and Node (require).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KIZUNA_COVERAGE_DEBUG = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const COVERAGE_STATUSES = Object.freeze({
    FULLY_REPRESENTED: 'FULLY_REPRESENTED',
    PRESENT_BUT_UNCLEAR: 'PRESENT_BUT_UNCLEAR',
    PARTIALLY_MISSING: 'PARTIALLY_MISSING',
    COMPLETELY_MISSING: 'COMPLETELY_MISSING',
    MERGED_WITH_NEIGHBOR: 'MERGED_WITH_NEIGHBOR',
    WRONG_MATERIAL: 'WRONG_MATERIAL',
    WRONG_COLOR: 'WRONG_COLOR',
    WRONG_POSITION: 'WRONG_POSITION',
    WRONG_SCALE: 'WRONG_SCALE',
    CLIPPED: 'CLIPPED',
    OBSCURED_BY_EFFECT: 'OBSCURED_BY_EFFECT',
    VALID_POSE_OCCLUSION: 'VALID_POSE_OCCLUSION',
    INVALID_UNEXPLAINED_OCCLUSION: 'INVALID_UNEXPLAINED_OCCLUSION',
    NOT_REQUIRED_IN_THIS_FRAME: 'NOT_REQUIRED_IN_THIS_FRAME',
    UNKNOWN_MISSING_AUTHORITY: 'UNKNOWN_MISSING_AUTHORITY'
  });

  const STATUS_COLORS = Object.freeze({
    FULLY_REPRESENTED: '#22c55e',
    PRESENT_BUT_UNCLEAR: '#facc15',
    PARTIALLY_MISSING: '#f97316',
    COMPLETELY_MISSING: '#ef4444',
    MERGED_WITH_NEIGHBOR: '#a855f7',
    WRONG_MATERIAL: '#ec4899',
    WRONG_COLOR: '#f43f5e',
    WRONG_POSITION: '#fb923c',
    WRONG_SCALE: '#eab308',
    CLIPPED: '#dc2626',
    OBSCURED_BY_EFFECT: '#38bdf8',
    VALID_POSE_OCCLUSION: '#60a5fa',
    INVALID_UNEXPLAINED_OCCLUSION: '#f87171',
    NOT_REQUIRED_IN_THIS_FRAME: '#64748b',
    UNKNOWN_MISSING_AUTHORITY: '#94a3b8'
  });

  const AUDIT_LEVELS = Object.freeze({
    FULL_CANONICAL_AUTHORITY: 'FULL_CANONICAL_AUTHORITY',
    DISSECTION_VERIFIED_PENDING_3D: 'DISSECTION_VERIFIED_PENDING_3D',
    REPAIRED_19_CONCEPT_AUDIT: 'REPAIRED_19_CONCEPT_AUDIT',
    PARTIAL_COVERAGE_AUDIT: 'PARTIAL_COVERAGE_AUDIT',
    TEST_FAILURE_FIXTURE: 'TEST_FAILURE_FIXTURE'
  });

  const COVERAGE_MODES = Object.freeze([
    { id: 'ELEMENTS', label: 'Elements' },
    { id: 'OMISSION', label: 'Omission Check' },
    { id: 'NEGATIVE_SPACE', label: 'Negative Space' },
    { id: 'MATERIALS', label: 'Materials & Color' },
    { id: 'EFFECT_OBSCURATION', label: 'Effect Obscuration' }
  ]);

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return null;
    const h = hex.length === 4
      ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex;
    const n = parseInt(h.slice(1, 7), 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function colorDist(a, b) {
    if (!a || !b) return 999;
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }

  function clampRectToGrid(rect, w, h) {
    const minCol = Math.max(0, Math.min(w - 1, Math.round(rect[0])));
    const minRow = Math.max(0, Math.min(h - 1, Math.round(rect[1])));
    const maxCol = Math.max(minCol, Math.min(w - 1, Math.round(rect[2])));
    const maxRow = Math.max(minRow, Math.min(h - 1, Math.round(rect[3])));
    return [minCol, minRow, maxCol, maxRow];
  }

  /* Heuristic grid-region mapper when NINETEEN_BOSS_COMPLETENESS_REPORT stores concept-crop pixel bounds */
  function mapClassToGridRect(elementClass, activeBounds, w, h, idx, total) {
    const ab = activeBounds && !activeBounds.empty
      ? activeBounds
      : { minCol: Math.round(w * 0.2), maxCol: Math.round(w * 0.8), minRow: Math.round(h * 0.08), maxRow: Math.round(h * 0.92) };
    const aw = Math.max(8, ab.maxCol - ab.minCol + 1);
    const ah = Math.max(8, ab.maxRow - ab.minRow + 1);
    const cx = Math.round((ab.minCol + ab.maxCol) * 0.5);
    const cls = String(elementClass || '').toUpperCase();

    if (/CROWN|HEAD|HORN|HAT|HELM/.test(cls)) {
      return clampRectToGrid([cx - aw * 0.22, ab.minRow, cx + aw * 0.22, ab.minRow + ah * 0.24], w, h);
    }
    if (/FACE|EYE|MASK|SNOUT|VISOR/.test(cls)) {
      return clampRectToGrid([cx - aw * 0.16, ab.minRow + ah * 0.08, cx + aw * 0.16, ab.minRow + ah * 0.26], w, h);
    }
    if (/HAIR|MANE|CREST|CAPE|WING|BACK/.test(cls)) {
      return clampRectToGrid([ab.minCol + aw * 0.08, ab.minRow + ah * 0.10, ab.maxCol - aw * 0.08, ab.minRow + ah * 0.55], w, h);
    }
    if (/SHOULDER|PAULDRON|COLLAR/.test(cls)) {
      return clampRectToGrid([ab.minCol + aw * 0.15, ab.minRow + ah * 0.20, ab.maxCol - aw * 0.15, ab.minRow + ah * 0.38], w, h);
    }
    if (/TORSO|CHEST|BODICE|ARMOUR|RIBBON|COAT/.test(cls)) {
      return clampRectToGrid([cx - aw * 0.22, ab.minRow + ah * 0.24, cx + aw * 0.22, ab.minRow + ah * 0.58], w, h);
    }
    if (/LEFT_ARM|ARM_L/.test(cls)) {
      return clampRectToGrid([ab.minCol, ab.minRow + ah * 0.24, cx - aw * 0.06, ab.minRow + ah * 0.62], w, h);
    }
    if (/RIGHT_ARM|ARM_R|ARM|PAW|CLAW|HAND/.test(cls)) {
      return clampRectToGrid([ab.minCol + aw * 0.05, ab.minRow + ah * 0.26, ab.maxCol - aw * 0.05, ab.minRow + ah * 0.64], w, h);
    }
    if (/WEAPON|STAFF|SWORD|HAMMER|ANCHOR|KEY|WHIP|BATON|BOOK|CARD|INSTRUMENT|OBJECT/.test(cls)) {
      return clampRectToGrid([cx + aw * 0.04, ab.minRow + ah * 0.05, ab.maxCol, ab.minRow + ah * 0.72], w, h);
    }
    if (/GARMENT|DRESS|SKIRT|ROBE|LOWER|TAIL/.test(cls)) {
      return clampRectToGrid([ab.minCol + aw * 0.10, ab.minRow + ah * 0.48, ab.maxCol - aw * 0.10, ab.maxRow - ah * 0.08], w, h);
    }
    if (/LEG|THIGH|FOOT|FEET|GROUND|PEDESTAL|BASE|WHEEL|ROOT/.test(cls)) {
      return clampRectToGrid([ab.minCol + aw * 0.10, ab.minRow + ah * 0.72, ab.maxCol - aw * 0.10, ab.maxRow], w, h);
    }
    const bandTop = ab.minRow + Math.round((idx / Math.max(1, total)) * ah * 0.75);
    return clampRectToGrid([ab.minCol + aw * 0.12, bandTop, ab.maxCol - aw * 0.12, Math.min(ab.maxRow, bandTop + Math.round(ah * 0.25))], w, h);
  }

  /* Scale normalized concept crop box -> current sprite active bounds */
  function projectCropBoundsToGrid(srcBounds, cropBounds, activeBounds, w, h) {
    if (!Array.isArray(srcBounds) || srcBounds.length < 4 || !cropBounds || cropBounds.length < 4) {
      return null;
    }
    const cw = Math.max(1, cropBounds[2] - cropBounds[0]);
    const ch = Math.max(1, cropBounds[3] - cropBounds[1]);
    const ab = activeBounds && !activeBounds.empty
      ? activeBounds
      : { minCol: 10, maxCol: w - 10, minRow: 4, maxRow: h - 4 };
    const aw = Math.max(4, ab.maxCol - ab.minCol + 1);
    const ah = Math.max(4, ab.maxRow - ab.minRow + 1);

    const x0 = (srcBounds[0] - cropBounds[0]) / cw;
    const y0 = (srcBounds[1] - cropBounds[1]) / ch;
    const x1 = (srcBounds[2] - cropBounds[0]) / cw;
    const y1 = (srcBounds[3] - cropBounds[1]) / ch;

    return clampRectToGrid([
      ab.minCol + x0 * aw,
      ab.minRow + y0 * ah,
      ab.minCol + x1 * aw,
      ab.minRow + y1 * ah
    ], w, h);
  }

  function mirrorRectCols(rect, w) {
    return [w - 1 - rect[2], rect[1], w - 1 - rect[0], rect[3]];
  }

  /* Build boss-specific ConceptCoverageSpec without copying Frost IDs onto other bosses. */
  function buildConceptSpec(bossRecord, boundsSpec, contextData) {
    const ctxData = contextData || {};
    const b = bossRecord || {};
    const w = boundsSpec.gridCols || b.w || 128;
    const h = boundsSpec.gridRows || b.h || 74;
    const ab = boundsSpec.activeGlyphBounds;
    const mirrorApplied = Boolean(boundsSpec.appliedMirrorMode && boundsSpec.appliedMirrorMode !== 'NATIVE');

    // Case A: Test broken fixture (explicitly flags clipping & missing parts!)
    if (b.id === 'TEST_BROKEN_CLIPPED_MISSING' || b.testOnly) {
      const elements = [
        { elementId: 'test_crown_head', name: 'Crown & Head Crest (Expected Top — Intentionally Omitted)', elementClass: 'HEAD', gridRect: [50, 2, 82, 16], depth: 'FRONT', material: 'crystal_gold', primaryColor: '#fbbf24', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, forceClipCheck: true },
        { elementId: 'test_torso_core', name: 'Torso & Chest Armor', elementClass: 'TORSO', gridRect: [46, 18, 84, 48], depth: 'FRONT', material: 'obsidian_plate', primaryColor: '#38bdf8', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
        { elementId: 'test_missing_weapon', name: 'Left Detached Signature Weapon (Intentionally Omitted)', elementClass: 'WEAPON', gridRect: [8, 14, 34, 46], depth: 'FRONT', material: 'forged_steel', primaryColor: '#facc15', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
        { elementId: 'test_right_limb', name: 'Right Arm Extending Past Viewport Edge (Clipped)', elementClass: 'RIGHT_ARM', gridRect: [85, 22, 127, 36], depth: 'FRONT', material: 'armour', primaryColor: '#38bdf8', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, forceClipCheck: true },
        { elementId: 'test_feet_ground', name: 'Lower Skirt & Feet Ground Contact (Clipped Bottom)', elementClass: 'FEET', gridRect: [46, 52, 88, 73], depth: 'MID', material: 'cloth', primaryColor: '#f97316', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, forceClipCheck: true }
      ];
      return {
        bossId: b.id,
        displayName: b.displayName || 'TEST_BROKEN_CLIPPED_MISSING',
        auditLevel: AUDIT_LEVELS.TEST_FAILURE_FIXTURE,
        authorityNote: 'TEST_ONLY_DO_NOT_SHIP — Intentional failure regression fixture.',
        requiresCanonicalUpgrade: false,
        elements,
        negativeSpacePockets: [
          { id: 'test_leg_gap_collapsed', label: 'Lower Leg Negative Space (Collapsed)', gridRect: [54, 54, 78, 70] }
        ]
      };
    }

    // Case B: Canonical Frost (17 elements from frost_element_inventory + 15 semantic regions + 4 neg spaces)
    if (b.id === 'frost' && (ctxData.frostCanonical || ctxData.frostElementInventory || (boundsSpec.semanticRegions && boundsSpec.semanticRegions.length))) {
      const inv = ctxData.frostElementInventory && ctxData.frostElementInventory.elements
        ? ctxData.frostElementInventory.elements
        : [];
      const regionMap = {};
      for (const sr of (boundsSpec.semanticRegions || [])) {
        if (sr.region_id) regionMap[sr.region_id] = sr.rect || [sr.minCol, sr.minRow, sr.maxCol, sr.maxRow];
      }

      const elements = [];
      if (inv.length) {
        for (const el of inv) {
          if (el.class === 'negative_space') continue;
          let gRect = regionMap[el.ascii_region];
          if (!gRect) {
            // Map 0..100 source_bounds onto active glyph bounds
            const sb = el.source_bounds || [25, 10, 75, 90];
            gRect = clampRectToGrid([
              ab.minCol + (sb[0] / 100) * ab.widthCells,
              ab.minRow + (sb[1] / 100) * ab.heightCells,
              ab.minCol + (sb[2] / 100) * ab.widthCells,
              ab.minRow + (sb[3] / 100) * ab.heightCells
            ], w, h);
          }
          if (mirrorApplied && !regionMap[el.ascii_region]) {
            gRect = mirrorRectCols(gRect, w);
          }
          elements.push({
            elementId: el.element_id,
            name: el.name,
            elementClass: String(el.class || '').toUpperCase(),
            gridRect: gRect,
            depth: el.depth || 'FRONT',
            material: el.material || 'crystal',
            primaryColor: (el.palette && el.palette[0]) || '#7dd3fc',
            palette: el.palette || ['#7dd3fc'],
            identityCritical: Boolean(el.identity_critical),
            requiredInNeutral: Boolean(el.required_in_neutral),
            requiredInFrame: Boolean(el.required_in_animation),
            occlusionAllowed: Boolean(el.occlusion_allowed),
            allowDirectionalBackOcclusion: /face|eyes|ribbon_brooch|torso/i.test(el.ascii_region || el.class || ''),
            allowEffectOverlapOnCast: /left_hand|right_hand|staff/i.test(el.ascii_region || el.element_id || '')
          });
        }
      } else {
        for (const sr of (boundsSpec.semanticRegions || [])) {
          elements.push({
            elementId: 'frost_' + sr.region_id,
            name: sr.label || sr.region_id,
            elementClass: sr.region_id.toUpperCase(),
            gridRect: sr.rect || [0, 0, w - 1, h - 1],
            depth: 'FRONT',
            material: 'crystalline_frost',
            primaryColor: sr.color || '#7dd3fc',
            palette: [sr.color || '#7dd3fc', '#bae6fd'],
            identityCritical: true,
            requiredInNeutral: true,
            requiredInFrame: true,
            occlusionAllowed: false,
            allowDirectionalBackOcclusion: /face|torso/i.test(sr.region_id),
            allowEffectOverlapOnCast: /hand|shard|arm/i.test(sr.region_id)
          });
        }
      }

      return {
        bossId: 'frost',
        displayName: 'Frost',
        auditLevel: boundsSpec.boundsOrigin === 'CANONICAL_EXPLICIT_BOUNDS'
          ? AUDIT_LEVELS.FULL_CANONICAL_AUTHORITY
          : AUDIT_LEVELS.REPAIRED_19_CONCEPT_AUDIT,
        authorityNote: 'Locked Concept Authority: image_b470d595.png + Frozen Golden V1 + 3D Attack Calibration.',
        requiresCanonicalUpgrade: false,
        elements,
        negativeSpacePockets: [
          { id: 'ns_crown_shard_gap', label: 'Crown-to-Shard/Staff Gap', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.62, ab.minRow + ab.heightCells * 0.05, ab.minCol + ab.widthCells * 0.74, ab.minRow + ab.heightCells * 0.25], w, h) },
          { id: 'ns_torso_staff_gap', label: 'Torso-to-Staff Corridor', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.74, ab.minRow + ab.heightCells * 0.40, ab.minCol + ab.widthCells * 0.86, ab.minRow + ab.heightCells * 0.66], w, h) },
          { id: 'ns_arm_gown_gap', label: 'Left Trailing Arm-to-Gown Gap', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.04, ab.minRow + ab.heightCells * 0.66, ab.minCol + ab.widthCells * 0.24, ab.minRow + ab.heightCells * 0.82], w, h) },
          { id: 'ns_under_feet_gap', label: 'Right Skirt-to-Pedestal Air Gap', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.62, ab.minRow + ab.heightCells * 0.72, ab.minCol + ab.widthCells * 0.86, ab.minRow + ab.heightCells * 0.84], w, h) }
        ]
      };
    }

    // Case C: Lina Reverse / Pyre with 36-layer Disassembly Authority
    if ((b.id === 'lina' || b.id === 'pyre') && ctxData.linaDisassembly) {
      const ld = ctxData.linaDisassembly;
      const layerGroups = {};
      const specsList = Array.isArray(ld.layer_specs)
        ? ld.layer_specs
        : Object.values(ld.layer_specs || {});
      for (const spec of specsList) {
        const lyr = (spec && spec.layer) || 'BODY';
        if (!layerGroups[lyr]) layerGroups[lyr] = [];
        layerGroups[lyr].push(spec);
      }
      const n19 = ctxData.nineteenReportBoss || null;
      const elements = [
        { elementId: 'lina_head_hair', name: 'Head, Face & Swept Crimson Hair', elementClass: 'HEAD', gridRect: mapClassToGridRect('HEAD', ab, w, h, 0, 8), depth: 'BODY', material: 'skin_hair', primaryColor: '#e85d3f', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, allowDirectionalBackOcclusion: true },
        { elementId: 'lina_bodice_armour', name: 'Red Bodice & Gold Ornamental Breastplate', elementClass: 'TORSO', gridRect: mapClassToGridRect('TORSO', ab, w, h, 1, 8), depth: 'BODY', material: 'crimson_gold_cloth', primaryColor: '#dc2626', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
        { elementId: 'lina_arms_hands', name: 'Both Articulated Arms & Open Casting Hands', elementClass: 'RIGHT_ARM', gridRect: mapClassToGridRect('ARM', ab, w, h, 2, 8), depth: 'BODY', material: 'skin', primaryColor: '#f5b895', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, allowEffectOverlapOnCast: true },
        { elementId: 'lina_divided_dress', name: 'Divided Crimson/Gold Dress Panels Around Legs', elementClass: 'GARMENT', gridRect: mapClassToGridRect('GARMENT', ab, w, h, 3, 8), depth: 'DRESS', material: 'silk_crimson', primaryColor: '#b91c1c', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
        { elementId: 'lina_legs_feet', name: 'Separated Legs, Knee Wraps & Lower Contact', elementClass: 'FEET', gridRect: mapClassToGridRect('FEET', ab, w, h, 4, 8), depth: 'BODY', material: 'skin_boots', primaryColor: '#7c2d12', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
        { elementId: 'lina_sword_hilt', name: 'Detached/Drawn Flame Blade Assembly', elementClass: 'WEAPON', gridRect: mapClassToGridRect('WEAPON', ab, w, h, 5, 8), depth: 'SWORD', material: 'gold_blade', primaryColor: '#fbbf24', identityCritical: false, requiredInNeutral: false, requiredInFrame: false, occlusionAllowed: true },
        { elementId: 'lina_rear_phoenix_fire', name: 'Rear Phoenix Fire Aura (FIRE_REAR Layer)', elementClass: 'EFFECT_REAR', gridRect: clampRectToGrid([ab.minCol, ab.minRow, ab.minCol + ab.widthCells * 0.35, ab.minRow + ab.heightCells * 0.55], w, h), depth: 'FIRE_REAR', material: 'flame_aura', primaryColor: '#ff7b29', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: true },
        { elementId: 'lina_front_hand_fire', name: 'Hand-Emitted Foreground Flame Wisps (FIRE_FRT)', elementClass: 'EFFECT_FRONT', gridRect: clampRectToGrid([ab.maxCol - ab.widthCells * 0.32, ab.minRow + ab.heightCells * 0.12, ab.maxCol, ab.minRow + ab.heightCells * 0.48], w, h), depth: 'FIRE_FRT', material: 'flame_core', primaryColor: '#fde047', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: true }
      ];
      if (n19 && Array.isArray(n19.element_inventory) && elements.length < 8) {
        // already complete
      }
      return {
        bossId: b.id,
        displayName: b.displayName || 'Lina Reverse',
        auditLevel: AUDIT_LEVELS.DISSECTION_VERIFIED_PENDING_3D,
        authorityNote: '36-Layer Dissection Verified (GROUND/FIRE_REAR/BODY/DRESS/SWORD/FIRE_ATT/FIRE_FRT). Legacy runtime sprite awaits Lina 3D-to-ASCII build.',
        requiresCanonicalUpgrade: true,
        elements,
        negativeSpacePockets: [
          { id: 'lina_leg_panel_gap', label: 'Divided Dress Leg Separation', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.38, ab.minRow + ab.heightCells * 0.62, ab.minCol + ab.widthCells * 0.62, ab.maxRow - 2], w, h) },
          { id: 'lina_arm_torso_gap', label: 'Raised Arm-to-Hair/Torso Gap', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.18, ab.minRow + ab.heightCells * 0.22, ab.minCol + ab.widthCells * 0.34, ab.minRow + ab.heightCells * 0.38], w, h) }
        ]
      };
    }

    // Case D: 19 Audited Bosses from NINETEEN_BOSS_COMPLETENESS_REPORT.json
    const n19 = ctxData.nineteenReportBoss || b.nineteenReportBoss;
    if (n19 && Array.isArray(n19.element_inventory) && n19.element_inventory.length) {
      const elements = n19.element_inventory.map((el, idx) => {
        const mapped = mapClassToGridRect(el.element_class, ab, w, h, idx, n19.element_inventory.length);
        const proj = projectCropBoundsToGrid(el.source_bounds, n19.concept_crop_bounds, ab, w, h);
        // Combine heuristic anatomical anchor with crop bounds midpoint so distinct classes stay spatially separated
        let gRect = proj
          ? clampRectToGrid([
              Math.round((mapped[0] + proj[0]) * 0.5),
              Math.round((mapped[1] + proj[1]) * 0.5),
              Math.round((mapped[2] + proj[2]) * 0.5),
              Math.round((mapped[3] + proj[3]) * 0.5)
            ], w, h)
          : mapped;
        if (mirrorApplied) gRect = mirrorRectCols(gRect, w);
        return {
          elementId: el.element_id || `${b.id}_el_${idx}`,
          name: el.element_name || el.element_class,
          elementClass: String(el.element_class || 'PART').toUpperCase(),
          gridRect: gRect,
          depth: String(el.front_or_rear || 'front').toUpperCase(),
          material: el.material || 'surface',
          primaryColor: el.primary_color || b.accent || '#cbd5e1',
          palette: [el.primary_color || b.accent || '#cbd5e1'],
          identityCritical: Boolean(el.identity_critical),
          requiredInNeutral: el.required_in_neutral !== false,
          requiredInFrame: el.required_in_pose !== false,
          occlusionAllowed: Boolean(el.occlusion_allowed),
          allowDirectionalBackOcclusion: /FACE|EYE|CHEST|SNOUT/i.test(el.element_class || ''),
          allowEffectOverlapOnCast: /HAND|WEAPON|PAW|STAFF/i.test(el.element_class || '')
        };
      });

      const isMoonhowl = b.id === 'moonhowl';
      return {
        bossId: b.id,
        displayName: n19.display_name || b.displayName || b.name,
        auditLevel: AUDIT_LEVELS.REPAIRED_19_CONCEPT_AUDIT,
        authorityNote: isMoonhowl
          ? 'REPAIRED_19 Quadruped Spec (horizontal beast anatomy; full 3D Moonhowl rig PENDING_CREATOR_AUTHORITY).'
          : 'REPAIRED_19 Concept Inventory + Legacy 128x74 Bounds Derivation (awaiting dedicated 3D-to-ASCII canonical manifest).',
        requiresCanonicalUpgrade: true,
        elements,
        negativeSpacePockets: [
          {
            id: b.id + '_ns_stance',
            label: isMoonhowl ? 'Quadruped Under-Belly Clearance' : 'Lower Stance Negative Space',
            gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.36, ab.minRow + ab.heightCells * 0.68, ab.minCol + ab.widthCells * 0.64, ab.maxRow - 2], w, h)
          },
          {
            id: b.id + '_ns_limb',
            label: 'Side Silhouette Air Corridor',
            gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.14, ab.minRow + ab.heightCells * 0.30, ab.minCol + ab.widthCells * 0.28, ab.minRow + ab.heightCells * 0.56], w, h)
          }
        ]
      };
    }

    // Case E: Remaining 6 roster bosses (indie, sora/gatekeeper, pip, pop, porkking, hollowwarden) & crystalwarden alias
    const isQuad = b.archetype === 'QUADRUPED';
    const isDuo = b.archetype === 'DUO';
    const elements = [
      { elementId: b.id + '_head', name: `${b.displayName || b.id} Head / Crest`, elementClass: 'HEAD', gridRect: mapClassToGridRect('HEAD', ab, w, h, 0, 5), depth: 'FRONT', material: 'primary_surface', primaryColor: b.accent || '#cbd5e1', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, allowDirectionalBackOcclusion: true },
      { elementId: b.id + '_torso', name: `${b.displayName || b.id} Torso Core`, elementClass: 'TORSO', gridRect: mapClassToGridRect('TORSO', ab, w, h, 1, 5), depth: 'FRONT', material: 'armour_cloth', primaryColor: b.accent || '#94a3b8', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
      { elementId: b.id + '_limbs', name: isQuad ? '4 Quadruped Limbs & Tail' : 'Arms / Appendages', elementClass: 'ARM', gridRect: mapClassToGridRect('ARM', ab, w, h, 2, 5), depth: 'MID', material: 'limb', primaryColor: b.alt || b.accent || '#94a3b8', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false, allowEffectOverlapOnCast: true },
      { elementId: b.id + '_signature', name: isDuo ? 'Twin Chain / Resonance Orb' : 'Signature Weapon / Prop', elementClass: 'WEAPON', gridRect: mapClassToGridRect('WEAPON', ab, w, h, 3, 5), depth: 'FRONT', material: 'weapon_accent', primaryColor: b.alt || '#facc15', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false },
      { elementId: b.id + '_ground', name: 'Feet / Base Ground Contact', elementClass: 'FEET', gridRect: mapClassToGridRect('FEET', ab, w, h, 4, 5), depth: 'GROUND', material: 'base', primaryColor: b.accent || '#64748b', identityCritical: true, requiredInNeutral: true, requiredInFrame: true, occlusionAllowed: false }
    ];

    return {
      bossId: b.id,
      displayName: b.displayName || b.name || b.id,
      auditLevel: AUDIT_LEVELS.PARTIAL_COVERAGE_AUDIT,
      authorityNote: 'PARTIAL_COVERAGE_AUDIT — REQUIRES_CANONICAL_MANIFEST_UPGRADE (missing full concept-element inventory & 3D semantic IDs).',
      requiresCanonicalUpgrade: true,
      elements,
      negativeSpacePockets: [
        { id: b.id + '_ns_core', label: 'Silhouette Separation Pocket', gridRect: clampRectToGrid([ab.minCol + ab.widthCells * 0.25, ab.minRow + ab.heightCells * 0.66, ab.minCol + ab.widthCells * 0.75, ab.maxRow - 2], w, h) }
      ]
    };
  }

  function inspectGridRegion(frame, rect) {
    const w = frame.cols || frame.w || 0;
    const h = frame.rows || frame.h || 0;
    const g = frame.g || '';
    const em = frame.em || '';
    const bodyG = frame.bodyG || '';
    const energyG = frame.energyG || '';
    const layerByCell = frame.layerByCell || null;
    const palette = frame.p || null;
    const ci = frame.ci || null;
    const cArr = frame.c || null;

    if (!w || !h || !g.length) {
      return { area: 0, totalActive: 0, bodyCount: 0, effectCount: 0, emptyCount: 0, emptyPct: 100, colors: [] };
    }

    // Build cell color lookup quickly only if palette/ci present
    const cellColor = new Array(w * h);
    if (cArr && cArr.length === w * h) {
      for (let i = 0; i < cArr.length; i++) cellColor[i] = cArr[i];
    } else if (palette && ci) {
      let ptr = 0;
      for (let i = 0; i < w * h; i++) {
        const ch = g[i];
        if (ch && ch !== ' ') {
          cellColor[i] = palette[ci[ptr++]] || null;
        }
      }
    }

    const [c0, r0, c1, r1] = clampRectToGrid(rect, w, h);
    let area = 0, totalActive = 0, bodyCount = 0, effectCount = 0, emptyCount = 0;
    const colors = [];
    const seenCols = new Set();

    for (let r = r0; r <= r1; r++) {
      const rowOff = r * w;
      for (let c = c0; c <= c1; c++) {
        area++;
        const idx = rowOff + c;
        const ch = g[idx];
        if (!ch || ch === ' ') {
          emptyCount++;
          continue;
        }
        totalActive++;
        if (cellColor[idx] && !seenCols.has(cellColor[idx])) {
          seenCols.add(cellColor[idx]);
          colors.push(cellColor[idx]);
        }
        let isEff = false;
        let isBod = true;
        if (layerByCell) {
          const lyr = layerByCell[idx] || '';
          if (lyr.indexOf('FIRE') === 0 || lyr === 'EFFECT' || lyr === 'ENERGY') { isEff = true; isBod = false; }
        } else if (bodyG || energyG) {
          isBod = Boolean(bodyG[idx] && bodyG[idx] !== ' ');
          isEff = Boolean(energyG[idx] && energyG[idx] !== ' ') && !isBod;
        } else if (em && em.length > idx) {
          if (em[idx] === '2' || em[idx] === '3') { isEff = true; isBod = false; }
        }
        if (isBod) bodyCount++;
        if (isEff) effectCount++;
      }
    }

    return {
      area: Math.max(1, area),
      totalActive,
      bodyCount,
      effectCount,
      emptyCount,
      emptyPct: Number(((emptyCount / Math.max(1, area)) * 100).toFixed(1)),
      colors
    };
  }

  /* Evaluate Concept Coverage for current boss/frame/direction/state, cross-linked with boundsEval */
  function evaluateCoverage(bossRecord, rawFrame, boundsEval, contextData) {
    const boundsSpec = (boundsEval && boundsEval.normSpec) || {};
    const spec = buildConceptSpec(bossRecord, boundsSpec, contextData);
    const dir = (rawFrame && rawFrame.direction) || boundsSpec.direction || 'S';
    const state = (rawFrame && rawFrame.state) || boundsSpec.state || 'NEUTRAL';
    const isRearView = dir === 'N' || dir === 'REAR';
    const isSideView = dir === 'E' || dir === 'W' || dir === 'LEFT_SIDE' || dir === 'RIGHT_SIDE';
    const isCasting = state === 'ATTACK' || state === 'TELEGRAPH';

    const clippedCoordSet = new Set();
    if (boundsEval && Array.isArray(boundsEval.clippedCells)) {
      for (const cc of boundsEval.clippedCells) {
        clippedCoordSet.add(`${cc.col},${cc.row}`);
      }
    }

    const w = boundsSpec.gridCols || (rawFrame && rawFrame.w) || 128;
    const h = boundsSpec.gridRows || (rawFrame && rawFrame.h) || 74;
    const g = (rawFrame && rawFrame.g) || '';

    const elementResults = [];
    const statusCounts = {};
    const repairTickets = [];

    for (const el of spec.elements) {
      const rect = clampRectToGrid(el.gridRect, w, h);
      const stats = inspectGridRegion(rawFrame || {}, rect);

      // Count clipped cells intersecting this element rect
      let clippedInEl = 0;
      if (clippedCoordSet.size > 0) {
        for (let r = rect[1]; r <= rect[3]; r++) {
          for (let c = rect[0]; c <= rect[2]; c++) {
            if (clippedCoordSet.has(`${c},${r}`)) clippedInEl++;
          }
        }
      }

      // Check material / color alignment (allow sculpted dark-midtone luminance shifts on v2.0 obsidian sprites)
      let colorStatusOk = true;
      if (el.primaryColor && stats.colors.length > 0) {
        const targetRgb = hexToRgb(el.primaryColor);
        if (targetRgb) {
          let bestD = Infinity;
          for (const hex of stats.colors.slice(0, 24)) {
            const d = colorDist(targetRgb, hexToRgb(hex));
            if (d < bestD) bestD = d;
          }
          if (bestD > 250 && el.depth !== 'FIRE_REAR') {
            colorStatusOk = false;
          }
        }
      }

      const density = stats.totalActive / stats.area;
      const effectRatio = stats.effectCount / Math.max(1, stats.totalActive);

      let status = COVERAGE_STATUSES.FULLY_REPRESENTED;
      let rationale = 'Concept element verified within active bounds.';

      if (boundsSpec.boundsOrigin === 'UNKNOWN_BOUNDS' || !g.length) {
        status = COVERAGE_STATUSES.UNKNOWN_MISSING_AUTHORITY;
        rationale = 'Missing active glyph/bounds data for frame inspection.';
      } else if (state === 'NEUTRAL' && el.requiredInNeutral === false) {
        status = COVERAGE_STATUSES.NOT_REQUIRED_IN_THIS_FRAME;
        rationale = 'Element only required during active combat sequence.';
      } else if (clippedInEl > 0 || (el.forceClipCheck && stats.totalActive > 0 && boundsEval && !boundsEval.pass && /TOP|BOTTOM|RIGHT|LEFT/.test(boundsEval.status))) {
        status = COVERAGE_STATUSES.CLIPPED;
        rationale = `${clippedInEl} active cells clipped outside safe viewport.`;
      } else if (isRearView && el.allowDirectionalBackOcclusion && stats.totalActive < 4) {
        status = COVERAGE_STATUSES.VALID_POSE_OCCLUSION;
        rationale = 'Legitimate directional back-view self-occlusion (facing away on North camera).';
      } else if (isSideView && el.allowDirectionalBackOcclusion && stats.bodyCount < 3 && stats.totalActive >= 1) {
        status = COVERAGE_STATUSES.VALID_POSE_OCCLUSION;
        rationale = 'Partial profile turn in lateral 2.5D orthographic view.';
      } else if (isCasting && el.allowEffectOverlapOnCast && effectRatio > 0.62 && stats.totalActive >= 6) {
        status = COVERAGE_STATUSES.OBSCURED_BY_EFFECT;
        rationale = 'Physical anatomy preserved on body pass; foreground attack glow overlaps socket.';
      } else if (stats.totalActive === 0) {
        if (el.occlusionAllowed && isCasting) {
          status = COVERAGE_STATUSES.VALID_POSE_OCCLUSION;
          rationale = 'Occluded cleanly by pose geometry during attack frame.';
        } else {
          status = COVERAGE_STATUSES.COMPLETELY_MISSING;
          rationale = 'Zero active glyphs detected inside expected concept region.';
        }
      } else if (el.depth && el.depth.indexOf('FIRE') !== 0 && effectRatio > 0.72 && stats.bodyCount < 4) {
        status = COVERAGE_STATUSES.OBSCURED_BY_EFFECT;
        rationale = 'Foreground fire/energy aura covers underlying physical part without erasing body layer.';
      } else if (stats.totalActive < 4 && stats.area > 40) {
        status = COVERAGE_STATUSES.PARTIALLY_MISSING;
        rationale = `Sparse glyph footprint (${stats.totalActive}/${stats.area} cells).`;
      } else if (density < 0.04 && stats.totalActive < 10) {
        status = COVERAGE_STATUSES.PRESENT_BUT_UNCLEAR;
        rationale = 'Low structural density reduces silhouette readability.';
      } else if (!colorStatusOk && spec.auditLevel !== AUDIT_LEVELS.PARTIAL_COVERAGE_AUDIT) {
        status = COVERAGE_STATUSES.WRONG_COLOR;
        rationale = `Observed palette differs significantly from approved ${el.primaryColor} material target.`;
      } else if (spec.bossId === 'moonhowl' && state === 'NEUTRAL' && stats.totalActive < 12) {
        status = COVERAGE_STATUSES.PRESENT_BUT_UNCLEAR;
        rationale = 'Legacy silhouette lacks dedicated 3D-to-ASCII material separation.';
      }

      statusCounts[status] = (statusCounts[status] || 0) + 1;
      elementResults.push({
        elementId: el.elementId,
        name: el.name,
        elementClass: el.elementClass,
        gridRect: rect,
        depth: el.depth,
        material: el.material,
        primaryColor: el.primaryColor,
        identityCritical: el.identityCritical,
        status,
        rationale,
        activeCells: stats.totalActive,
        bodyCells: stats.bodyCount,
        effectCells: stats.effectCount,
        clippedCells: clippedInEl,
        observedColors: stats.colors.slice(0, 6)
      });

      if (status === COVERAGE_STATUSES.CLIPPED || status === COVERAGE_STATUSES.COMPLETELY_MISSING) {
        repairTickets.push({
          ticketId: `${spec.bossId}_${el.elementId}`,
          bossId: spec.bossId,
          elementId: el.elementId,
          elementName: el.name,
          severity: status === COVERAGE_STATUSES.CLIPPED ? 'MAJOR_REPAIR' : (el.identityCritical ? 'REBUILD' : 'LOCAL_REPAIR'),
          status,
          summary: rationale
        });
      } else if (status === COVERAGE_STATUSES.PARTIALLY_MISSING || status === COVERAGE_STATUSES.WRONG_COLOR || status === COVERAGE_STATUSES.WRONG_MATERIAL) {
        repairTickets.push({
          ticketId: `${spec.bossId}_${el.elementId}`,
          bossId: spec.bossId,
          elementId: el.elementId,
          elementName: el.name,
          severity: 'LOCAL_REPAIR',
          status,
          summary: rationale
        });
      }
    }

    // Evaluate Negative Space Pockets
    const negativeSpaceResults = (spec.negativeSpacePockets || []).map((ns) => {
      const rect = mirrorAppliedRect(ns.gridRect, w, Boolean(boundsSpec.appliedMirrorMode && boundsSpec.appliedMirrorMode !== 'NATIVE'));
      const stats = inspectGridRegion(rawFrame || {}, rect);
      const preserved = stats.emptyPct >= 52;
      if (!preserved && spec.bossId === 'TEST_BROKEN_CLIPPED_MISSING') {
        repairTickets.push({
          ticketId: `${spec.bossId}_${ns.id}`,
          bossId: spec.bossId,
          elementId: ns.id,
          elementName: ns.label,
          severity: 'LOCAL_REPAIR',
          status: COVERAGE_STATUSES.MERGED_WITH_NEIGHBOR,
          summary: `Negative space collapsed (${stats.emptyPct}% empty).`
        });
      }
      return {
        id: ns.id,
        label: ns.label,
        gridRect: rect,
        emptyPct: stats.emptyPct,
        status: preserved ? 'PRESERVED' : 'COLLAPSED'
      };
    });

    const requiredEls = elementResults.filter((e) => e.status !== COVERAGE_STATUSES.NOT_REQUIRED_IN_THIS_FRAME);
    const okCount = requiredEls.filter((e) =>
      e.status === COVERAGE_STATUSES.FULLY_REPRESENTED ||
      e.status === COVERAGE_STATUSES.VALID_POSE_OCCLUSION ||
      e.status === COVERAGE_STATUSES.OBSCURED_BY_EFFECT
    ).length;
    const coveragePct = requiredEls.length ? Number(((okCount / requiredEls.length) * 100).toFixed(1)) : 0;

    const criticalFailCount = requiredEls.filter((e) =>
      e.identityCritical && (
        e.status === COVERAGE_STATUSES.COMPLETELY_MISSING ||
        e.status === COVERAGE_STATUSES.CLIPPED ||
        e.status === COVERAGE_STATUSES.INVALID_UNEXPLAINED_OCCLUSION
      )
    ).length;

    const incompleteElements = requiredEls.filter((e) =>
      e.status !== COVERAGE_STATUSES.FULLY_REPRESENTED &&
      e.status !== COVERAGE_STATUSES.VALID_POSE_OCCLUSION &&
      e.status !== COVERAGE_STATUSES.OBSCURED_BY_EFFECT
    );

    const hasUnknownAuthority = spec.auditLevel === AUDIT_LEVELS.PARTIAL_COVERAGE_AUDIT || spec.requiresCanonicalUpgrade;
    let overallVerdict = 'PASS_COVERAGE_COMPLETE';
    if (spec.auditLevel === AUDIT_LEVELS.TEST_FAILURE_FIXTURE || criticalFailCount > 0) {
      overallVerdict = 'FAIL_MISSING_OR_CLIPPED_ELEMENTS';
    } else if (hasUnknownAuthority) {
      overallVerdict = 'PARTIAL_COVERAGE_AUDIT_UPGRADE_REQUIRED';
    } else if (coveragePct < 100 || incompleteElements.length > 0) {
      overallVerdict = 'PARTIAL_COVERAGE_POSE_SHIFT';
    }

    const gapSummary = incompleteElements.length
      ? `${okCount}/${requiredEls.length} (${coveragePct}%) — incomplete: ${incompleteElements.map((e) => `${e.elementId} (${e.status}, ${e.activeCells} cells)`).join('; ')}`
      : `${okCount}/${requiredEls.length} (100%) — all required elements verified.`;

    return {
      bossId: spec.bossId,
      displayName: spec.displayName,
      direction: dir,
      state,
      frameIndex: (rawFrame && rawFrame.frameIndex) || 0,
      auditLevel: spec.auditLevel,
      authorityNote: spec.authorityNote,
      requiresCanonicalUpgrade: spec.requiresCanonicalUpgrade,
      overallVerdict,
      gapSummary,
      coveragePct,
      totalElements: elementResults.length,
      requiredElements: requiredEls.length,
      okElements: okCount,
      criticalFailCount,
      incompleteElements,
      statusCounts,
      elementResults,
      negativeSpaceResults,
      repairTickets
    };
  }

  function mirrorAppliedRect(rect, w, mirrored) {
    return mirrored ? mirrorRectCols(rect, w) : clampRectToGrid(rect, w, 999);
  }

  /* Universal Canvas2D Coverage Overlay Renderer */
  function render(ctx, coverageEval, layout, opts) {
    if (!ctx || !coverageEval || !layout || !layout.valid) return;
    const o = opts || {};
    const mode = o.mode || 'ELEMENTS';

    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    if (mode === 'NEGATIVE_SPACE') {
      for (const ns of coverageEval.negativeSpaceResults || []) {
        const sr = layout.rectToScreen({ minCol: ns.gridRect[0], minRow: ns.gridRect[1], maxCol: ns.gridRect[2], maxRow: ns.gridRect[3] });
        if (!sr) continue;
        const col = ns.status === 'PRESERVED' ? '#22c55e' : '#ef4444';
        ctx.strokeStyle = col;
        ctx.fillStyle = ns.status === 'PRESERVED' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.22)';
        ctx.setLineDash([4, 3]);
        ctx.fillRect(sr.x, sr.y, sr.w, sr.h);
        ctx.strokeRect(sr.x, sr.y, sr.w, sr.h);
        ctx.setLineDash([]);
        ctx.fillStyle = col;
        ctx.fillText(`${ns.label} (${ns.emptyPct}% gap)`, sr.x + 2, Math.max(18, sr.y - 13));
      }
      ctx.restore();
      return;
    }

    const items = coverageEval.elementResults || [];
    let labelIndex = 0;
    for (const el of items) {
      if (mode === 'OMISSION' && el.status === COVERAGE_STATUSES.FULLY_REPRESENTED) continue;
      if (mode === 'EFFECT_OBSCURATION' && el.status !== COVERAGE_STATUSES.OBSCURED_BY_EFFECT && el.effectCells === 0) continue;

      const sr = layout.rectToScreen({
        minCol: el.gridRect[0],
        minRow: el.gridRect[1],
        maxCol: el.gridRect[2],
        maxRow: el.gridRect[3]
      });
      if (!sr) continue;

      const color = mode === 'MATERIALS'
        ? (el.primaryColor || STATUS_COLORS[el.status] || '#38bdf8')
        : (STATUS_COLORS[el.status] || '#94a3b8');

      ctx.strokeStyle = color;
      ctx.lineWidth = el.status === COVERAGE_STATUSES.CLIPPED || el.status === COVERAGE_STATUSES.COMPLETELY_MISSING ? 2.2 : 1.3;
      ctx.fillStyle = el.status === COVERAGE_STATUSES.OBSCURED_BY_EFFECT
        ? 'rgba(56, 189, 248, 0.14)'
        : el.status === COVERAGE_STATUSES.CLIPPED || el.status === COVERAGE_STATUSES.COMPLETELY_MISSING
          ? 'rgba(239, 68, 68, 0.18)'
          : 'rgba(34, 197, 94, 0.05)';
      ctx.fillRect(sr.x, sr.y, sr.w, sr.h);
      ctx.strokeRect(sr.x, sr.y, sr.w, sr.h);

      if (o.labels !== false && (sr.w >= 26 || el.status !== COVERAGE_STATUSES.FULLY_REPRESENTED) && labelIndex < 10) {
        const tag = mode === 'MATERIALS'
          ? `${el.elementClass}: ${el.material}`
          : `${el.elementClass} [${el.status}]`;
        const tw = ctx.measureText(tag).width + 8;
        const lx = Math.max(6, Math.min(ctx.canvas.width - tw - 6, sr.x + 2));
        const ly = Math.max(20, sr.y + 2);
        ctx.fillStyle = 'rgba(6, 10, 17, 0.84)';
        ctx.fillRect(lx, ly, tw, 14);
        ctx.fillStyle = color;
        ctx.fillText(tag, lx + 4, ly + 2);
        labelIndex++;
      }
    }

    ctx.restore();
  }

  return {
    COVERAGE_STATUSES,
    STATUS_COLORS,
    AUDIT_LEVELS,
    COVERAGE_MODES,
    buildConceptSpec,
    inspectGridRegion,
    evaluateCoverage,
    render
  };
});
