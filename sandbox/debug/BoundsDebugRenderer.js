/* KIZUNA UNIVERSAL SANDBOX BOUNDS DEBUG MODULE
 * Shared canonical-manifest & legacy-adapted bounds, anchors, sockets,
 * mirror symmetry, frame-union, and safe-area no-clip renderer.
 * UMD: works in Browser (<script src="/sandbox/debug/BoundsDebugRenderer.js">) and Node (require).
 * Production sprites remain untouched; overlays are OFF by default.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KIZUNA_BOUNDS_DEBUG = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const OVERLAY_COLORS = Object.freeze({
    FULL_GRID: '#64748b',
    ACTIVE_GLYPHS: '#22d3ee',
    PHYSICAL_BODY: '#22c55e',
    SEMANTIC_REGION: '#facc15',
    COMPONENT: '#a855f7',
    DETACHED_OBJECT: '#ec4899',
    HURTBOX: '#f97316',
    ATTACK_HITBOX: '#ef4444',
    GROUND_ANCHOR: '#4ade80',
    ROOT: '#f8fafc',
    SHADOW_ANCHOR: '#1d4ed8',
    SHADOW_ELLIPSE: '#1d4ed8',
    SOCKETS: '#38bdf8',
    RELEASE_SOCKET: '#facc15',
    SAFE_AREA: '#f8fafc',
    CLIPPED_CELLS: '#ef4444',
    EXPECTED_CONCEPT_BOUNDS: '#f59e0b',
    ENERGY_EFFECT: '#38bdf8'
  });

  const BOUNDS_ORIGINS = Object.freeze({
    CANONICAL_EXPLICIT: 'CANONICAL_EXPLICIT_BOUNDS',
    LEGACY_DERIVED: 'LEGACY_DERIVED_BOUNDS',
    UNKNOWN: 'UNKNOWN_BOUNDS'
  });

  const BOUNDS_SOURCES = Object.freeze({
    EXPLICIT_MANIFEST: 'EXPLICIT_MANIFEST',
    DERIVED_FROM_GLYPH_GRID: 'DERIVED_FROM_GLYPH_GRID',
    DERIVED_FROM_ALPHA: 'DERIVED_FROM_ALPHA',
    DERIVED_FROM_FRAME_DATA: 'DERIVED_FROM_FRAME_DATA',
    UNKNOWN: 'UNKNOWN'
  });

  const CLIP_STATUSES = Object.freeze({
    PASS_FULLY_VISIBLE: 'PASS_FULLY_VISIBLE',
    WARN_LOW_MARGIN: 'WARN_LOW_MARGIN',
    FAIL_CLIPPED_TOP: 'FAIL_CLIPPED_TOP',
    FAIL_CLIPPED_BOTTOM: 'FAIL_CLIPPED_BOTTOM',
    FAIL_CLIPPED_LEFT: 'FAIL_CLIPPED_LEFT',
    FAIL_CLIPPED_RIGHT: 'FAIL_CLIPPED_RIGHT',
    FAIL_UI_OCCLUSION: 'FAIL_UI_OCCLUSION',
    FAIL_DETACHED_COMPONENT_CLIPPED: 'FAIL_DETACHED_COMPONENT_CLIPPED',
    FAIL_UNKNOWN_BOUNDS: 'FAIL_UNKNOWN_BOUNDS'
  });

  const OVERLAY_DEFINITIONS = Object.freeze([
    { key: 'fullGrid', label: 'Full Grid', color: OVERLAY_COLORS.FULL_GRID },
    { key: 'activeGlyphs', label: 'Active Glyphs', color: OVERLAY_COLORS.ACTIVE_GLYPHS },
    { key: 'physicalBody', label: 'Physical Body', color: OVERLAY_COLORS.PHYSICAL_BODY },
    { key: 'semanticRegion', label: 'Semantic Region', color: OVERLAY_COLORS.SEMANTIC_REGION },
    { key: 'component', label: 'Components', color: OVERLAY_COLORS.COMPONENT },
    { key: 'detachedObjects', label: 'Detached Objects', color: OVERLAY_COLORS.DETACHED_OBJECT },
    { key: 'hurtbox', label: 'Hurtbox / Body', color: OVERLAY_COLORS.HURTBOX },
    { key: 'attackHitbox', label: 'Attack Hitbox', color: OVERLAY_COLORS.ATTACK_HITBOX },
    { key: 'groundAnchor', label: 'Ground Anchor', color: OVERLAY_COLORS.GROUND_ANCHOR },
    { key: 'root', label: 'Root Anchor', color: OVERLAY_COLORS.ROOT },
    { key: 'shadowAnchor', label: 'Shadow Anchor', color: OVERLAY_COLORS.SHADOW_ANCHOR },
    { key: 'shadowEllipse', label: 'Shadow Ellipse', color: OVERLAY_COLORS.SHADOW_ELLIPSE },
    { key: 'sockets', label: 'Sockets', color: OVERLAY_COLORS.SOCKETS },
    { key: 'safeArea', label: 'Safe Area', color: OVERLAY_COLORS.SAFE_AREA },
    { key: 'clippedCells', label: 'Clipped Cells', color: OVERLAY_COLORS.CLIPPED_CELLS },
    { key: 'expectedConceptBounds', label: 'Concept Bounds', color: OVERLAY_COLORS.EXPECTED_CONCEPT_BOUNDS }
  ]);

  function createDefaultOptions(overrides) {
    return Object.assign({
      enabled: false,
      fullGrid: false,
      activeGlyphs: true,
      physicalBody: true,
      semanticRegion: false,
      component: false,
      detachedObjects: true,
      hurtbox: false,
      attackHitbox: false,
      groundAnchor: true,
      root: true,
      shadowAnchor: true,
      shadowEllipse: false,
      sockets: true,
      safeArea: true,
      clippedCells: true,
      expectedConceptBounds: false,
      labels: true,
      selectedRegionId: null,
      frameMode: 'CURRENT_FRAME', // 'CURRENT_FRAME' | 'ANIMATION_UNION' | 'ALL_ANIMATIONS_UNION'
      mirrorMode: 'NATIVE'        // 'NATIVE' | 'MIRRORED' | 'CORRECTED_MIRROR'
    }, overrides || {});
  }

  function createAllOffOptions() {
    return {
      enabled: false,
      fullGrid: false,
      activeGlyphs: false,
      physicalBody: false,
      semanticRegion: false,
      component: false,
      detachedObjects: false,
      hurtbox: false,
      attackHitbox: false,
      groundAnchor: false,
      root: false,
      shadowAnchor: false,
      shadowEllipse: false,
      sockets: false,
      safeArea: false,
      clippedCells: false,
      expectedConceptBounds: false,
      labels: false,
      selectedRegionId: null,
      frameMode: 'CURRENT_FRAME',
      mirrorMode: 'NATIVE'
    };
  }

  function swapHandedLabel(name) {
    if (!name || typeof name !== 'string') return name;
    return name
      .replace(/\bleft_/gi, '__R_TMP__')
      .replace(/\bright_/gi, 'left_')
      .replace(/__R_TMP__/g, 'right_')
      .replace(/_L\b/g, '__R_SFX__')
      .replace(/_R\b/g, '_L')
      .replace(/__R_SFX__/g, '_R')
      .replace(/\bLEFT\b/g, '__RIGHT_WORD__')
      .replace(/\bRIGHT\b/g, 'LEFT')
      .replace(/__RIGHT_WORD__/g, 'RIGHT')
      .replace(/\bLeft /g, '__RightSp__')
      .replace(/\bRight /g, 'Left ')
      .replace(/__RightSp__/g, 'Right ');
  }

  function emptyBounds(w, h) {
    return {
      minCol: 0,
      maxCol: Math.max(0, (w || 1) - 1),
      minRow: 0,
      maxRow: Math.max(0, (h || 1) - 1),
      widthCells: 0,
      heightCells: 0,
      activeCells: 0,
      empty: true
    };
  }

  function makeBoundsFromCoords(minCol, maxCol, minRow, maxRow, count) {
    if (count <= 0 || maxCol < minCol || maxRow < minRow) {
      return { minCol: 0, maxCol: 0, minRow: 0, maxRow: 0, widthCells: 0, heightCells: 0, activeCells: 0, empty: true };
    }
    return {
      minCol,
      maxCol,
      minRow,
      maxRow,
      widthCells: maxCol - minCol + 1,
      heightCells: maxRow - minRow + 1,
      activeCells: count,
      empty: false
    };
  }

  function rectOverlap(a, b) {
    if (!a || !b) return false;
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* Connected-component & semantic body-vs-effect analyzer for any ASCII grid.
   * Accepts packed/flat string grid { w, h, g, em, bodyG, energyG, layerByCell }.
   */
  function analyzeGlyphGrid(input) {
    const w = Math.max(0, Number(input && (input.w || input.cols)) || 0);
    const h = Math.max(0, Number(input && (input.h || input.rows)) || 0);
    const g = (input && typeof input.g === 'string') ? input.g : '';
    const em = (input && typeof input.em === 'string') ? input.em : '';
    const bodyG = (input && typeof input.bodyG === 'string') ? input.bodyG : '';
    const energyG = (input && typeof input.energyG === 'string') ? input.energyG : '';
    const layerByCell = (input && Array.isArray(input.layerByCell)) ? input.layerByCell : null;

    if (!w || !h || !g.length) {
      return {
        valid: false,
        gridCols: w,
        gridRows: h,
        activeCells: 0,
        bodyCells: 0,
        effectCells: 0,
        activeBounds: emptyBounds(w, h),
        physicalBodyBounds: emptyBounds(w, h),
        effectBounds: emptyBounds(w, h),
        components: [],
        detachedObjects: [],
        activeCoords: [],
        derivedGroundAnchorCell: { col: w * 0.5, row: h },
        derivedRootCell: { col: w * 0.5, row: h },
        derivedShadowAnchorCell: { col: w * 0.5, row: h }
      };
    }

    const total = w * h;
    const isActive = new Uint8Array(total);
    const isBody = new Uint8Array(total);
    const isEffect = new Uint8Array(total);
    const activeCoords = [];

    let minCol = w, maxCol = -1, minRow = h, maxRow = -1, activeCount = 0;
    let bMinC = w, bMaxC = -1, bMinR = h, bMaxR = -1, bodyCount = 0;
    let eMinC = w, eMaxC = -1, eMinR = h, eMaxR = -1, effectCount = 0;

    let colSumAll = 0;
    let maxActiveRow = -1;

    const emPackedMode = Boolean(em && em.length > 0 && em.length < total);
    let activeOrd = 0;

    for (let r = 0; r < h; r++) {
      const rowOff = r * w;
      for (let c = 0; c < w; c++) {
        const idx = rowOff + c;
        const ch = g[idx];
        if (!ch || ch === ' ' || ch === '\0') continue;

        const emOrd = activeOrd++;
        isActive[idx] = 1;
        activeCount++;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (r > maxActiveRow) maxActiveRow = r;
        colSumAll += c;

        let cellIsBody = true;
        let cellIsEffect = false;
        if (layerByCell) {
          const lyr = layerByCell[idx] || '';
          if (lyr.indexOf('FIRE') === 0 || lyr === 'EFFECT' || lyr === 'ENERGY') {
            cellIsBody = false;
            cellIsEffect = true;
          }
        } else if (bodyG || energyG) {
          const bCh = bodyG[idx];
          const eCh = energyG[idx];
          cellIsBody = Boolean(bCh && bCh !== ' ');
          cellIsEffect = Boolean(eCh && eCh !== ' ') && !cellIsBody;
        } else if (em) {
          const eCode = emPackedMode ? em[emOrd] : em[idx];
          if (eCode === '2' || eCode === '3') {
            cellIsEffect = true;
            cellIsBody = false;
          }
        }

        if (cellIsBody) {
          isBody[idx] = 1;
          bodyCount++;
          if (c < bMinC) bMinC = c;
          if (c > bMaxC) bMaxC = c;
          if (r < bMinR) bMinR = r;
          if (r > bMaxR) bMaxR = r;
        }
        if (cellIsEffect) {
          isEffect[idx] = 1;
          effectCount++;
          if (c < eMinC) eMinC = c;
          if (c > eMaxC) eMaxC = c;
          if (r < eMinR) eMinR = r;
          if (r > eMaxR) eMaxR = r;
        }

        activeCoords.push({ col: c, row: r, ch, isBody: cellIsBody, isEffect: cellIsEffect });
      }
    }

    // Fallback if effect masks covered everything (rare pure-energy state)
    if (bodyCount === 0 && activeCount > 0) {
      bMinC = minCol; bMaxC = maxCol; bMinR = minRow; bMaxR = maxRow;
      bodyCount = activeCount;
    }

    // Bottom contact weighted centroid across bottom 3 active rows
    let botWeight = 0, botColSum = 0;
    const botStart = Math.max(0, maxActiveRow - 2);
    for (let r = botStart; r <= maxActiveRow; r++) {
      const weight = (r - botStart + 1);
      const rowOff = r * w;
      for (let c = 0; c < w; c++) {
        if (isActive[rowOff + c]) {
          botColSum += (c + 0.5) * weight;
          botWeight += weight;
        }
      }
    }
    const anchorCol = botWeight > 0
      ? Number((botColSum / botWeight).toFixed(2))
      : Number(((activeCount > 0 ? (minCol + maxCol + 1) * 0.5 : w * 0.5)).toFixed(2));
    const anchorRow = maxActiveRow >= 0 ? (maxActiveRow + 1) : h;

    // 8-connected component island clustering (bridging 1-cell stipple gaps; >=2-cell gap splits detached islands)
    const visited = new Uint8Array(total);
    const components = [];
    const queue = new Int32Array(total);

    for (let idx = 0; idx < total; idx++) {
      if (!isActive[idx] || visited[idx]) continue;
      let head = 0, tail = 0;
      queue[tail++] = idx;
      visited[idx] = 1;

      let cMinC = w, cMaxC = -1, cMinR = h, cMaxR = -1;
      let cnt = 0, bCnt = 0, eCnt = 0;

      while (head < tail) {
        const cur = queue[head++];
        const r = Math.floor(cur / w);
        const c = cur - r * w;
        cnt++;
        if (isBody[cur]) bCnt++;
        if (isEffect[cur]) eCnt++;
        if (c < cMinC) cMinC = c;
        if (c > cMaxC) cMaxC = c;
        if (r < cMinR) cMinR = r;
        if (r > cMaxR) cMaxR = r;

        for (let dr = -1; dr <= 1; dr++) {
          const nr = r + dr;
          if (nr < 0 || nr >= h) continue;
          const nOff = nr * w;
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = c + dc;
            if (nc < 0 || nc >= w) continue;
            const nIdx = nOff + nc;
            if (isActive[nIdx] && !visited[nIdx]) {
              visited[nIdx] = 1;
              queue[tail++] = nIdx;
            }
          }
        }
      }

      components.push({
        id: 'comp_' + components.length,
        minCol: cMinC,
        maxCol: cMaxC,
        minRow: cMinR,
        maxRow: cMaxR,
        widthCells: cMaxC - cMinC + 1,
        heightCells: cMaxR - cMinR + 1,
        activeCells: cnt,
        bodyCells: bCnt,
        effectCells: eCnt,
        isPrimaryBody: false,
        isDetached: false
      });
    }

    components.sort((a, b) => b.activeCells - a.activeCells);
    const primary = components[0] || null;
    if (primary) primary.isPrimaryBody = true;

    const detachedObjects = [];
    for (let i = 1; i < components.length; i++) {
      const comp = components[i];
      if (comp.activeCells < 4) continue; // ignore single-spark dust noise
      const gapX = primary ? Math.max(0, comp.minCol - primary.maxCol - 1, primary.minCol - comp.maxCol - 1) : 0;
      const gapY = primary ? Math.max(0, comp.minRow - primary.maxRow - 1, primary.minRow - comp.maxRow - 1) : 0;
      const dist = Math.hypot(gapX, gapY);
      if (dist >= 1.5 || comp.activeCells >= 12) {
        comp.isDetached = true;
        detachedObjects.push({
          id: 'detached_' + detachedObjects.length,
          label: comp.effectCells > comp.bodyCells ? 'Detached Energy / Prop' : 'Detached Component / Weapon',
          minCol: comp.minCol,
          maxCol: comp.maxCol,
          minRow: comp.minRow,
          maxRow: comp.maxRow,
          widthCells: comp.widthCells,
          heightCells: comp.heightCells,
          activeCells: comp.activeCells,
          kind: comp.effectCells > comp.bodyCells ? 'DETACHED_EFFECT' : 'DETACHED_COMPONENT'
        });
      }
    }

    return {
      valid: activeCount > 0,
      gridCols: w,
      gridRows: h,
      activeCells: activeCount,
      bodyCells: bodyCount,
      effectCells: effectCount,
      activeBounds: makeBoundsFromCoords(minCol, maxCol, minRow, maxRow, activeCount),
      physicalBodyBounds: makeBoundsFromCoords(bMinC, bMaxC, bMinR, bMaxR, bodyCount),
      effectBounds: makeBoundsFromCoords(eMinC, eMaxC, eMinR, eMaxR, effectCount),
      components: components.slice(0, 12),
      detachedObjects,
      activeCoords,
      derivedGroundAnchorCell: { col: anchorCol, row: anchorRow },
      derivedRootCell: { col: Number((activeCount > 0 ? (minCol + maxCol + 1) * 0.5 : w * 0.5).toFixed(2)), row: anchorRow },
      derivedShadowAnchorCell: { col: anchorCol, row: anchorRow }
    };
  }

  /* Normalize either a canonical manifest frame or a legacy fixture frame into one BoundsFrameSpec.
   * Explicitly separates CANONICAL_EXPLICIT_BOUNDS vs LEGACY_DERIVED_BOUNDS vs UNKNOWN_BOUNDS.
   * Never fabricates fake explicit sockets on legacy sprites.
   */
  const LegacyFixtureAdapter = {
    normalize: function normalizeFrame(frameInput, bossMeta) {
      const meta = bossMeta || {};
      const input = frameInput || {};
      const analysis = analyzeGlyphGrid({
        w: input.cols || input.w || meta.w || 0,
        h: input.rows || input.h || meta.h || 0,
        g: input.g || '',
        em: input.em || '',
        bodyG: input.bodyG || '',
        energyG: input.energyG || '',
        layerByCell: input.layerByCell || null
      });

      const w = analysis.gridCols || input.cols || input.w || 0;
      const h = analysis.gridRows || input.rows || input.h || 0;

      if (!w || !h || !analysis.valid) {
        return {
          bossId: meta.bossId || input.bossId || 'unknown',
          displayName: meta.displayName || input.displayName || 'Unknown',
          state: input.state || 'NEUTRAL',
          direction: input.direction || 'S',
          frameIndex: input.frameIndex || 0,
          gridCols: w,
          gridRows: h,
          cellAspect: input.cellAspect || meta.cellAspect || 0.6,
          boundsOrigin: BOUNDS_ORIGINS.UNKNOWN,
          boundsSource: BOUNDS_SOURCES.UNKNOWN,
          hasExplicitSockets: false,
          hasAuthoritativeRig: false,
          transformStatus: input.transformStatus || 'UNKNOWN',
          fullGridBounds: emptyBounds(w, h),
          activeGlyphBounds: emptyBounds(w, h),
          physicalBodyBounds: emptyBounds(w, h),
          effectBounds: emptyBounds(w, h),
          detachedObjects: [],
          components: [],
          semanticRegions: [],
          hurtboxBounds: null,
          attackHitboxBounds: null,
          expectedConceptBounds: null,
          groundAnchorCell: { col: 0, row: 0 },
          rootCell: { col: 0, row: 0 },
          shadowAnchorCell: { col: 0, row: 0 },
          sockets: {},
          activeCoords: [],
          approvedGameplayHeightPx: meta.approvedGameplayHeightPx || 300,
          warnings: ['Missing or empty frame glyph/grid bounds data']
        };
      }

      const isCanonical = Boolean(input.isCanonical || input.boundsOrigin === BOUNDS_ORIGINS.CANONICAL_EXPLICIT);
      const boundsOrigin = isCanonical ? BOUNDS_ORIGINS.CANONICAL_EXPLICIT : BOUNDS_ORIGINS.LEGACY_DERIVED;
      const boundsSource = isCanonical
        ? BOUNDS_SOURCES.EXPLICIT_MANIFEST
        : (input.boundsSource || BOUNDS_SOURCES.DERIVED_FROM_GLYPH_GRID);

      const ab = input.explicitActiveBounds || analysis.activeBounds;
      const pb = input.explicitPhysicalBodyBounds || analysis.physicalBodyBounds;

      const groundAnchorCell = input.groundAnchorCell
        ? { col: input.groundAnchorCell.col, row: input.groundAnchorCell.row }
        : analysis.derivedGroundAnchorCell;
      const rootCell = input.rootCell
        ? { col: input.rootCell.col, row: input.rootCell.row }
        : analysis.derivedRootCell;
      const shadowAnchorCell = input.shadowAnchorCell
        ? { col: input.shadowAnchorCell.col, row: input.shadowAnchorCell.row }
        : { col: groundAnchorCell.col, row: groundAnchorCell.row };

      // Hurtbox: physical body core inset slightly from outer visual rim/hair/effects
      const hurtboxBounds = input.hurtboxBounds || {
        minCol: Math.min(pb.maxCol, pb.minCol + Math.max(1, Math.floor(pb.widthCells * 0.14))),
        maxCol: Math.max(pb.minCol, pb.maxCol - Math.max(1, Math.floor(pb.widthCells * 0.14))),
        minRow: Math.min(pb.maxRow, pb.minRow + Math.max(1, Math.floor(pb.heightCells * 0.08))),
        maxRow: pb.maxRow,
        derived: !input.hurtboxBounds
      };

      // Attack hitbox: only populated if attack state or explicitly supplied
      let attackHitboxBounds = input.attackHitboxBounds || null;
      if (!attackHitboxBounds && (input.state === 'ATTACK' || input.state === 'TELEGRAPH')) {
        const reachPad = input.state === 'ATTACK' ? Math.max(4, Math.round(ab.widthCells * 0.18)) : 2;
        attackHitboxBounds = {
          minCol: Math.max(0, ab.minCol - 2),
          maxCol: Math.min(w - 1, ab.maxCol + reachPad),
          minRow: Math.max(0, ab.minRow),
          maxRow: Math.min(h - 1, ab.maxRow),
          derived: true
        };
      }

      const detachedObjects = (input.detachedObjects && input.detachedObjects.length)
        ? input.detachedObjects
        : analysis.detachedObjects;

      const sockets = input.explicitSockets ? JSON.parse(JSON.stringify(input.explicitSockets)) : {};
      const semanticRegions = Array.isArray(input.semanticRegions)
        ? input.semanticRegions.map((r) => Object.assign({}, r))
        : [];

      // Expected concept bounds (if concept aspect or explicit envelope provided)
      const expectedConceptBounds = input.expectedConceptBounds || {
        minCol: Math.max(0, ab.minCol - 2),
        maxCol: Math.min(w - 1, ab.maxCol + 2),
        minRow: Math.max(0, ab.minRow - 1),
        maxRow: Math.min(h - 1, ab.maxRow + 1),
        derived: true
      };

      const warnings = [];
      if (!isCanonical) {
        warnings.push('LEGACY_DERIVED_BOUNDS: active/body/detached bounds derived from glyph grid (' + boundsSource + ').');
        if (!Object.keys(sockets).length) {
          warnings.push('No authored 3D sockets in legacy fixture (fake sockets intentionally omitted).');
        }
      }

      return {
        bossId: meta.bossId || input.bossId || 'unknown',
        displayName: meta.displayName || input.displayName || 'Unknown',
        archetype: meta.archetype || input.archetype || 'HUMANOID',
        state: input.state || 'NEUTRAL',
        direction: input.direction || 'S',
        frameIndex: input.frameIndex || 0,
        gridCols: w,
        gridRows: h,
        cellAspect: input.cellAspect || meta.cellAspect || 0.6,
        boundsOrigin,
        boundsSource,
        hasExplicitSockets: Object.keys(sockets).length > 0,
        hasAuthoritativeRig: Boolean(input.hasAuthoritativeRig || isCanonical),
        transformStatus: input.transformStatus || (isCanonical ? 'NATIVE_ORTHO' : 'LEGACY_SINGLE_VIEW_DERIVED'),
        fullGridBounds: { minCol: 0, maxCol: w - 1, minRow: 0, maxRow: h - 1, widthCells: w, heightCells: h, activeCells: w * h },
        activeGlyphBounds: ab,
        physicalBodyBounds: pb,
        effectBounds: analysis.effectBounds,
        detachedObjects,
        components: analysis.components,
        semanticRegions,
        hurtboxBounds,
        attackHitboxBounds,
        expectedConceptBounds,
        groundAnchorCell,
        rootCell,
        shadowAnchorCell,
        sockets,
        activeCoords: analysis.activeCoords,
        approvedGameplayHeightPx: meta.approvedGameplayHeightPx || 310,
        testOnly: Boolean(meta.testOnly || input.testOnly),
        testFlag: meta.testFlag || input.testFlag || null,
        warnings
      };
    }
  };

  function mirrorRectCols(rect, gridCols) {
    if (!rect) return null;
    if (Array.isArray(rect)) {
      return [gridCols - 1 - rect[2], rect[1], gridCols - 1 - rect[0], rect[3]];
    }
    const minC = gridCols - 1 - rect.maxCol;
    const maxC = gridCols - 1 - rect.minCol;
    return Object.assign({}, rect, {
      minCol: minC,
      maxCol: maxC,
      widthCells: maxC - minC + 1
    });
  }

  /* Apply horizontal mirror transform (NATIVE | MIRRORED | CORRECTED_MIRROR)
   * Verifies exact X symmetry across gridCols, Y invariance, and handed label swaps.
   */
  function applyDirectionMirror(normSpec, mirrorMode) {
    if (!normSpec || mirrorMode === 'NATIVE' || !mirrorMode) {
      return Object.assign({}, normSpec, {
        appliedMirrorMode: 'NATIVE',
        mirrorSymmetryReport: { applied: false, mode: 'NATIVE', yPreserved: true, handedLabelsSwapped: 0, widthPreserved: true }
      });
    }
    const W = normSpec.gridCols;
    if (!W) return normSpec;

    const swappedSockets = {};
    let swappedCount = 0;
    for (const [k, s] of Object.entries(normSpec.sockets || {})) {
      const nextKey = mirrorMode === 'CORRECTED_MIRROR' ? swapHandedLabel(k) : k;
      if (nextKey !== k) swappedCount++;
      swappedSockets[nextKey] = Object.assign({}, s, {
        col: s.col !== undefined ? Number((W - s.col).toFixed(2)) : undefined,
        pixel: s.pixel && s.refW ? [Number((s.refW - s.pixel[0]).toFixed(2)), s.pixel[1]] : s.pixel
      });
    }

    const regions = (normSpec.semanticRegions || []).map((r) => {
      const nextId = mirrorMode === 'CORRECTED_MIRROR' ? swapHandedLabel(r.region_id) : r.region_id;
      const nextLabel = mirrorMode === 'CORRECTED_MIRROR' ? swapHandedLabel(r.label) : r.label;
      if (nextId !== r.region_id) swappedCount++;
      return Object.assign({}, r, {
        region_id: nextId,
        label: nextLabel,
        rect: mirrorRectCols(r.rect, W)
      });
    });

    const activeCoords = (normSpec.activeCoords || []).map((pt) =>
      Object.assign({}, pt, { col: W - 1 - pt.col })
    );

    const nextActive = mirrorRectCols(normSpec.activeGlyphBounds, W);
    const nextBody = mirrorRectCols(normSpec.physicalBodyBounds, W);

    return Object.assign({}, normSpec, {
      appliedMirrorMode: mirrorMode,
      activeGlyphBounds: nextActive,
      physicalBodyBounds: nextBody,
      effectBounds: mirrorRectCols(normSpec.effectBounds, W),
      hurtboxBounds: mirrorRectCols(normSpec.hurtboxBounds, W),
      attackHitboxBounds: mirrorRectCols(normSpec.attackHitboxBounds, W),
      expectedConceptBounds: mirrorRectCols(normSpec.expectedConceptBounds, W),
      detachedObjects: (normSpec.detachedObjects || []).map((d) => mirrorRectCols(d, W)),
      components: (normSpec.components || []).map((c) => mirrorRectCols(c, W)),
      semanticRegions: regions,
      sockets: swappedSockets,
      activeCoords,
      groundAnchorCell: { col: Number((W - normSpec.groundAnchorCell.col).toFixed(2)), row: normSpec.groundAnchorCell.row },
      rootCell: { col: Number((W - normSpec.rootCell.col).toFixed(2)), row: normSpec.rootCell.row },
      shadowAnchorCell: { col: Number((W - normSpec.shadowAnchorCell.col).toFixed(2)), row: normSpec.shadowAnchorCell.row },
      mirrorSymmetryReport: {
        applied: true,
        mode: mirrorMode,
        yPreserved: nextActive.minRow === normSpec.activeGlyphBounds.minRow && nextActive.maxRow === normSpec.activeGlyphBounds.maxRow,
        widthPreserved: nextActive.widthCells === normSpec.activeGlyphBounds.widthCells,
        anchorXSymmetric: Math.abs((normSpec.groundAnchorCell.col + (W - normSpec.groundAnchorCell.col)) - W) < 0.01,
        handedLabelsSwapped: swappedCount
      }
    });
  }

  function unionRects(rects) {
    const valid = rects.filter((r) => r && !r.empty);
    if (!valid.length) return null;
    let minCol = Infinity, maxCol = -Infinity, minRow = Infinity, maxRow = -Infinity;
    for (const r of valid) {
      if (r.minCol < minCol) minCol = r.minCol;
      if (r.maxCol > maxCol) maxCol = r.maxCol;
      if (r.minRow < minRow) minRow = r.minRow;
      if (r.maxRow > maxRow) maxRow = r.maxRow;
    }
    return {
      minCol, maxCol, minRow, maxRow,
      widthCells: maxCol - minCol + 1,
      heightCells: maxRow - minRow + 1,
      empty: false
    };
  }

  /* Merge normalized specs across frames for ANIMATION_UNION / ALL_ANIMATIONS_UNION inspection. */
  function computeUnionBounds(baseSpec, otherSpecs) {
    const list = [baseSpec].concat(otherSpecs || []).filter(Boolean);
    if (!list.length) return baseSpec;
    if (list.length === 1) return baseSpec;
    const uActive = unionRects(list.map((s) => s.activeGlyphBounds)) || baseSpec.activeGlyphBounds;
    const uBody = unionRects(list.map((s) => s.physicalBodyBounds)) || baseSpec.physicalBodyBounds;
    const uEffect = unionRects(list.map((s) => s.effectBounds)) || baseSpec.effectBounds;
    const uHurt = unionRects(list.map((s) => s.hurtboxBounds)) || baseSpec.hurtboxBounds;
    const uAtk = unionRects(list.map((s) => s.attackHitboxBounds)) || baseSpec.attackHitboxBounds;
    return Object.assign({}, baseSpec, {
      unionFrameCount: list.length,
      activeGlyphBounds: uActive,
      physicalBodyBounds: uBody,
      effectBounds: uEffect,
      hurtboxBounds: uHurt,
      attackHitboxBounds: uAtk
    });
  }

  /* Universal Ground-Anchor + Safe-Area Layout Calculator (never Frost-hardcoded!) */
  function computeLayout(normSpec, opts) {
    const o = opts || {};
    const canvasW = o.canvasW || 960;
    const canvasH = o.canvasH || 540;
    const safeRect = o.safeRect || { x: 20, y: 40, w: canvasW - 40, h: canvasH - 60 };
    const uiRects = Array.isArray(o.uiRects) ? o.uiRects : [];
    const fitMode = o.fitMode || 'FIT FULL BODY';
    const scaleMul = o.scaleMul || 1.0;
    const panX = o.panX || 0;
    const panY = o.panY || 0;

    if (!normSpec || !normSpec.gridCols || !normSpec.gridRows || normSpec.boundsOrigin === BOUNDS_ORIGINS.UNKNOWN) {
      return {
        valid: false,
        canvasW, canvasH, safeRect, uiRects, fitMode,
        scale: 1, cellWpx: 8, cellHpx: 14,
        dstRect: { x: 0, y: 0, w: 0, h: 0 },
        fullGridScreen: { x: 0, y: 0, w: 0, h: 0 },
        groundAnchorScreen: { x: safeRect.x + safeRect.w * 0.5, y: safeRect.y + safeRect.h * 0.85 },
        rootScreen: { x: safeRect.x + safeRect.w * 0.5, y: safeRect.y + safeRect.h * 0.85 },
        shadowAnchorScreen: { x: safeRect.x + safeRect.w * 0.5, y: safeRect.y + safeRect.h * 0.85 }
      };
    }

    const baseCellH = o.baseCellH || 14;
    const baseCellW = o.baseCellW || Number((baseCellH * (normSpec.cellAspect || 0.6)).toFixed(3));
    const nativeW = normSpec.gridCols * baseCellW;
    const nativeH = normSpec.gridRows * baseCellH;

    const ab = normSpec.activeGlyphBounds;
    const activeFracW = Math.max(0.1, (ab.widthCells || normSpec.gridCols) / normSpec.gridCols);
    const activeFracH = Math.max(0.1, (ab.heightCells || normSpec.gridRows) / normSpec.gridRows);

    const padX = fitMode === 'FIT FULL BODY' ? Math.max(30, safeRect.w * 0.05) : Math.max(24, safeRect.w * 0.04);
    const padY = fitMode === 'FIT FULL BODY' ? Math.max(34, safeRect.h * 0.075) : Math.max(24, safeRect.h * 0.05);
    const availW = Math.max(40, safeRect.w - padX * 2);
    const availH = Math.max(40, safeRect.h - padY * 2);

    let scale;
    if (o.explicitHeightPx) {
      scale = o.explicitHeightPx / nativeH;
    } else if (fitMode === 'REVIEW SCALE') {
      const baseFit = Math.min(availW / (nativeW * activeFracW), availH / (nativeH * activeFracH));
      scale = baseFit * 1.18 * scaleMul;
    } else if (fitMode === 'FIT FULL BODY') {
      scale = Math.min(availW / nativeW, availH / nativeH) * scaleMul;
    } else {
      // GAMEPLAY SCALE: honor approvedGameplayHeightPx on active body, auto-clamp if it would clip safe area
      const targetActiveH = (normSpec.approvedGameplayHeightPx || 305) * scaleMul;
      const desiredScale = targetActiveH / (nativeH * activeFracH);
      const maxFitScale = Math.min(availW / (nativeW * activeFracW), availH / (nativeH * activeFracH));
      scale = o.allowOverflow ? desiredScale : Math.min(desiredScale, maxFitScale);
    }

    const drawW = Math.round(nativeW * scale);
    const drawH = Math.round(nativeH * scale);
    const cellWpx = drawW / normSpec.gridCols;
    const cellHpx = drawH / normSpec.gridRows;

    const gCol = normSpec.groundAnchorCell ? normSpec.groundAnchorCell.col : normSpec.gridCols * 0.5;
    const gRow = normSpec.groundAnchorCell ? normSpec.groundAnchorCell.row : normSpec.gridRows;

    // Ground anchor target on screen
    const anchorTargetX = (o.worldX !== undefined ? o.worldX : (safeRect.x + safeRect.w * 0.5)) + panX;
    let anchorTargetY;
    if (o.worldY !== undefined) {
      anchorTargetY = o.worldY + panY;
    } else if (fitMode === 'FIT FULL BODY' && !o.allowOverflow) {
      const topScreen = safeRect.y + padY + (normSpec.activeGlyphBounds.minRow * cellHpx);
      const activePxH = (normSpec.activeGlyphBounds.heightCells || normSpec.gridRows) * cellHpx;
      const freeV = Math.max(0, (safeRect.h - padY * 2) - activePxH);
      const desiredTop = safeRect.y + padY + freeV * 0.5;
      anchorTargetY = Math.round(desiredTop + (gRow - normSpec.activeGlyphBounds.minRow) * cellHpx) + panY;
    } else {
      // Place ground anchor inside lower safe zone ensuring top edge also clears safeRect.y
      const bottomPad = Math.max(26, Math.min(48, safeRect.h * 0.09));
      const idealAnchorY = safeRect.y + safeRect.h - bottomPad;
      const minAnchorForTop = safeRect.y + 24 + (gRow * cellHpx);
      anchorTargetY = Math.max(idealAnchorY, minAnchorForTop) + panY;
      // Only shift up if bottom would clip and not in overflow test
      if (!o.allowOverflow && anchorTargetY > safeRect.y + safeRect.h - 24) {
        anchorTargetY = safeRect.y + safeRect.h - 24 + panY;
      }
    }

    const dstX = Math.round(anchorTargetX - gCol * cellWpx);
    const dstY = Math.round(anchorTargetY - gRow * cellHpx);

    const toScreenX = (col) => dstX + col * cellWpx;
    const toScreenY = (row) => dstY + row * cellHpx;
    const rectToScreen = (r) => {
      if (!r || r.empty) return null;
      return {
        x: toScreenX(r.minCol),
        y: toScreenY(r.minRow),
        w: Math.max(1, (r.maxCol - r.minCol + 1) * cellWpx),
        h: Math.max(1, (r.maxRow - r.minRow + 1) * cellHpx)
      };
    };

    return {
      valid: true,
      canvasW,
      canvasH,
      safeRect,
      uiRects,
      fitMode,
      scale,
      cellWpx,
      cellHpx,
      dstRect: { x: dstX, y: dstY, w: drawW, h: drawH },
      fullGridScreen: { x: dstX, y: dstY, w: drawW, h: drawH },
      groundAnchorScreen: { x: Math.round(toScreenX(gCol)), y: Math.round(toScreenY(gRow)) },
      rootScreen: {
        x: Math.round(toScreenX(normSpec.rootCell ? normSpec.rootCell.col : gCol)),
        y: Math.round(toScreenY(normSpec.rootCell ? normSpec.rootCell.row : gRow))
      },
      shadowAnchorScreen: {
        x: Math.round(toScreenX(normSpec.shadowAnchorCell ? normSpec.shadowAnchorCell.col : gCol)),
        y: Math.round(toScreenY(normSpec.shadowAnchorCell ? normSpec.shadowAnchorCell.row : gRow))
      },
      toScreenX,
      toScreenY,
      rectToScreen
    };
  }

  /* Evaluate bounds, margins, clipped cells, detached part clipping, and UI occlusion. */
  function evaluateBounds(normSpec, layout) {
    if (!normSpec || normSpec.boundsOrigin === BOUNDS_ORIGINS.UNKNOWN || !layout || !layout.valid) {
      return {
        pass: false,
        status: CLIP_STATUSES.FAIL_UNKNOWN_BOUNDS,
        statuses: [CLIP_STATUSES.FAIL_UNKNOWN_BOUNDS],
        normSpec,
        layout,
        activeScreen: null,
        bodyScreen: null,
        effectScreen: null,
        hurtboxScreen: null,
        attackHitboxScreen: null,
        expectedConceptScreen: null,
        detachedScreens: [],
        componentScreens: [],
        semanticScreens: [],
        socketScreens: [],
        clippedCells: [],
        lostComponents: [],
        uiOccludedCells: 0,
        margins: { left: 0, right: 0, top: 0, bottom: 0, minMarginPx: 0, requiredMarginPx: 20 },
        visibilityPct: 0
      };
    }

    const r2s = layout.rectToScreen;
    const activeScreen = r2s(normSpec.activeGlyphBounds);
    const bodyScreen = r2s(normSpec.physicalBodyBounds);
    const effectScreen = r2s(normSpec.effectBounds);
    const hurtboxScreen = r2s(normSpec.hurtboxBounds);
    const attackHitboxScreen = r2s(normSpec.attackHitboxBounds);
    const expectedConceptScreen = r2s(normSpec.expectedConceptBounds);

    const detachedScreens = (normSpec.detachedObjects || []).map((d) => ({
      spec: d,
      rect: r2s(d)
    }));
    const componentScreens = (normSpec.components || []).map((c) => ({
      spec: c,
      rect: r2s(c)
    }));
    const semanticScreens = (normSpec.semanticRegions || []).map((sr) => {
      const rObj = Array.isArray(sr.rect)
        ? { minCol: sr.rect[0], minRow: sr.rect[1], maxCol: sr.rect[2], maxRow: sr.rect[3] }
        : sr.rect;
      return { spec: sr, rect: r2s(rObj) };
    });

    const socketScreens = Object.entries(normSpec.sockets || {}).map(([name, s]) => {
      let sx, sy;
      if (s.pixel && s.refW && s.refH) {
        sx = layout.dstRect.x + (s.pixel[0] / s.refW) * layout.dstRect.w;
        sy = layout.dstRect.y + (s.pixel[1] / s.refH) * layout.dstRect.h;
      } else if (s.col !== undefined && s.row !== undefined) {
        sx = layout.toScreenX(s.col);
        sy = layout.toScreenY(s.row);
      } else {
        sx = layout.groundAnchorScreen.x;
        sy = layout.groundAnchorScreen.y;
      }
      return {
        name,
        x: Math.round(sx),
        y: Math.round(sy),
        isRelease: /TIP|RELEASE|MUZZLE/i.test(name),
        data: s
      };
    });

    const safe = layout.safeRect;
    const uiRects = layout.uiRects || [];
    const clippedCells = [];
    const edgeHits = { TOP: 0, BOTTOM: 0, LEFT: 0, RIGHT: 0, UI: 0 };
    let uiOccludedCells = 0;

    const coords = normSpec.activeCoords || [];
    for (let i = 0; i < coords.length; i++) {
      const pt = coords[i];
      const cx = layout.toScreenX(pt.col);
      const cy = layout.toScreenY(pt.row);
      const cw = Math.max(1, layout.cellWpx);
      const ch = Math.max(1, layout.cellHpx);
      const edges = [];
      if (cy < 0 || cy < safe.y) { edges.push('TOP'); edgeHits.TOP++; }
      if (cy + ch > layout.canvasH || cy + ch > safe.y + safe.h) { edges.push('BOTTOM'); edgeHits.BOTTOM++; }
      if (cx < 0 || cx < safe.x) { edges.push('LEFT'); edgeHits.LEFT++; }
      if (cx + cw > layout.canvasW || cx + cw > safe.x + safe.w) { edges.push('RIGHT'); edgeHits.RIGHT++; }
      for (let u = 0; u < uiRects.length; u++) {
        if (rectOverlap({ x: cx, y: cy, w: cw, h: ch }, uiRects[u])) {
          edges.push('UI');
          edgeHits.UI++;
          uiOccludedCells++;
          break;
        }
      }
      if (edges.length) {
        clippedCells.push({ col: pt.col, row: pt.row, glyph: pt.ch, sx: cx, sy: cy, sw: cw, sh: ch, edges });
      }
    }

    const lostComponents = [];
    let detachedClipped = false;
    for (const ds of detachedScreens) {
      if (!ds.rect) continue;
      const r = ds.rect;
      const out = r.x < safe.x || r.y < safe.y || (r.x + r.w) > (safe.x + safe.w) || (r.y + r.h) > (safe.y + safe.h);
      if (out) {
        detachedClipped = true;
        lostComponents.push({ id: ds.spec.id, label: ds.spec.label, reason: 'CLIPPED_OUTSIDE_SAFE_AREA' });
      }
    }

    const mLeft = activeScreen ? Math.round(activeScreen.x - safe.x) : 0;
    const mRight = activeScreen ? Math.round((safe.x + safe.w) - (activeScreen.x + activeScreen.w)) : 0;
    const mTop = activeScreen ? Math.round(activeScreen.y - safe.y) : 0;
    const mBottom = activeScreen ? Math.round((safe.y + safe.h) - (activeScreen.y + activeScreen.h)) : 0;
    const minMarginPx = Math.min(mLeft, mRight, mTop, mBottom);
    const requiredMarginPx = Math.round(Math.max(20, 2 * layout.cellHpx));

    const statuses = [];
    if (edgeHits.TOP > 0) statuses.push(CLIP_STATUSES.FAIL_CLIPPED_TOP);
    if (edgeHits.BOTTOM > 0) statuses.push(CLIP_STATUSES.FAIL_CLIPPED_BOTTOM);
    if (edgeHits.LEFT > 0) statuses.push(CLIP_STATUSES.FAIL_CLIPPED_LEFT);
    if (edgeHits.RIGHT > 0) statuses.push(CLIP_STATUSES.FAIL_CLIPPED_RIGHT);
    if (edgeHits.UI > 0) statuses.push(CLIP_STATUSES.FAIL_UI_OCCLUSION);
    if (detachedClipped) statuses.push(CLIP_STATUSES.FAIL_DETACHED_COMPONENT_CLIPPED);

    if (statuses.length === 0) {
      if (minMarginPx < requiredMarginPx) {
        statuses.push(CLIP_STATUSES.WARN_LOW_MARGIN);
      } else {
        statuses.push(CLIP_STATUSES.PASS_FULLY_VISIBLE);
      }
    }

    const totalCells = Math.max(1, coords.length);
    const visibilityPct = Number((((totalCells - clippedCells.length) / totalCells) * 100).toFixed(1));
    const hasFailure = statuses.some((s) => s.indexOf('FAIL_') === 0);

    return {
      pass: !hasFailure,
      status: statuses[0],
      statuses,
      edgeHits,
      normSpec,
      layout,
      activeScreen,
      bodyScreen,
      effectScreen,
      hurtboxScreen,
      attackHitboxScreen,
      expectedConceptScreen,
      detachedScreens,
      componentScreens,
      semanticScreens,
      socketScreens,
      clippedCells,
      clippedCellCount: clippedCells.length,
      lostComponents,
      uiOccludedCells,
      margins: {
        left: mLeft,
        right: mRight,
        top: mTop,
        bottom: mBottom,
        minMarginPx,
        requiredMarginPx
      },
      visibilityPct
    };
  }

  function strokeCross(ctx, x, y, size, color, lineW) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW || 1.6;
    ctx.beginPath();
    ctx.moveTo(x - size, y); ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size); ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.restore();
  }

  function drawLabelChip(ctx, x, y, text, color, occupiedY) {
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    const padX = 5;
    const textW = ctx.measureText(text).width;
    const boxW = textW + padX * 2;
    const boxH = 15;
    let drawX = Math.max(6, Math.min(ctx.canvas.width - boxW - 6, x));
    let drawY = Math.max(6, y);
    if (occupiedY) {
      for (const oy of occupiedY) {
        if (Math.abs(drawY - oy) < 16) drawY = oy + 16;
      }
      occupiedY.push(drawY);
    }
    ctx.fillStyle = 'rgba(6, 10, 17, 0.86)';
    ctx.fillRect(drawX, drawY, boxW, boxH);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(drawX, drawY, boxW, boxH);
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(text, drawX + padX, drawY + 2);
    ctx.restore();
  }

  /* Universal Canvas2D Bounds Overlay Renderer */
  function render(ctx, evalResult, options) {
    if (!ctx || !evalResult) return;
    const opts = options || createDefaultOptions();
    const spec = evalResult.normSpec || {};
    const layout = evalResult.layout || {};
    if (!layout.valid && evalResult.status !== CLIP_STATUSES.FAIL_UNKNOWN_BOUNDS) return;

    const occupiedLeft = [];
    const occupiedRight = [];

    ctx.save();

    // 1. Safe Area Box (white dashed)
    if (opts.safeArea && layout.safeRect) {
      const s = layout.safeRect;
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = OVERLAY_COLORS.SAFE_AREA;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.72;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(ctx, s.x + 6, s.y + 4, `SAFE AREA (min margin >= ${evalResult.margins.requiredMarginPx}px)`, OVERLAY_COLORS.SAFE_AREA, occupiedLeft);
      }
    }

    // 2. Shadow Ellipse (dark blue translucent)
    if (opts.shadowEllipse && evalResult.activeScreen) {
      ctx.save();
      ctx.fillStyle = 'rgba(29, 78, 216, 0.28)';
      ctx.strokeStyle = OVERLAY_COLORS.SHADOW_ELLIPSE;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      const rx = Math.max(18, evalResult.activeScreen.w * 0.36);
      const ry = Math.max(7, Math.min(18, evalResult.activeScreen.h * 0.05));
      ctx.ellipse(layout.shadowAnchorScreen.x, layout.shadowAnchorScreen.y + 3, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Full Grid Bounds (gray)
    if (opts.fullGrid && layout.fullGridScreen) {
      const r = layout.fullGridScreen;
      ctx.save();
      ctx.strokeStyle = OVERLAY_COLORS.FULL_GRID;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(ctx, r.x + 2, Math.max(22, r.y - 17), `FULL GRID ${spec.gridCols}x${spec.gridRows} [${spec.boundsOrigin}]`, OVERLAY_COLORS.FULL_GRID, occupiedLeft);
      }
    }

    // 4. Expected Concept Bounds (gold dashed)
    if (opts.expectedConceptBounds && evalResult.expectedConceptScreen) {
      const r = evalResult.expectedConceptScreen;
      ctx.save();
      ctx.setLineDash([5, 3]);
      ctx.strokeStyle = OVERLAY_COLORS.EXPECTED_CONCEPT_BOUNDS;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(ctx, r.x + r.w - 140, Math.max(22, r.y - 17), 'EXPECTED CONCEPT', OVERLAY_COLORS.EXPECTED_CONCEPT_BOUNDS, occupiedRight);
      }
    }

    // 5. Active Glyph Bounds (cyan)
    if (opts.activeGlyphs && evalResult.activeScreen) {
      const r = evalResult.activeScreen;
      ctx.save();
      ctx.strokeStyle = OVERLAY_COLORS.ACTIVE_GLYPHS;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        const ab = spec.activeGlyphBounds || {};
        drawLabelChip(ctx, r.x + 4, r.y + 4, `ACTIVE ${ab.widthCells || 0}x${ab.heightCells || 0}c (${ab.activeCells || 0})`, OVERLAY_COLORS.ACTIVE_GLYPHS, occupiedLeft);
      }
    }

    // 6. Physical Body Only Bounds (green — excludes glow/fire/detached effects!)
    if (opts.physicalBody && evalResult.bodyScreen) {
      const r = evalResult.bodyScreen;
      ctx.save();
      ctx.strokeStyle = OVERLAY_COLORS.PHYSICAL_BODY;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        const pb = spec.physicalBodyBounds || {};
        drawLabelChip(ctx, r.x + 4, r.y + 22, `BODY ONLY ${pb.widthCells || 0}x${pb.heightCells || 0}c`, OVERLAY_COLORS.PHYSICAL_BODY, occupiedLeft);
      }
    }

    // 7. Connected Components (purple)
    if (opts.component && evalResult.componentScreens) {
      evalResult.componentScreens.forEach((cs, idx) => {
        if (!cs.rect) return;
        ctx.save();
        ctx.strokeStyle = OVERLAY_COLORS.COMPONENT;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(cs.rect.x, cs.rect.y, cs.rect.w, cs.rect.h);
        ctx.restore();
        if (opts.labels && idx < 4) {
          drawLabelChip(ctx, cs.rect.x + 2, cs.rect.y + 2, `COMP#${idx} (${cs.spec.activeCells})`, OVERLAY_COLORS.COMPONENT);
        }
      });
    }

    // 8. Detached Objects / Weapons (magenta)
    if (opts.detachedObjects && evalResult.detachedScreens) {
      evalResult.detachedScreens.forEach((ds, idx) => {
        if (!ds.rect) return;
        ctx.save();
        ctx.strokeStyle = OVERLAY_COLORS.DETACHED_OBJECT;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(ds.rect.x, ds.rect.y, ds.rect.w, ds.rect.h);
        ctx.restore();
        if (opts.labels) {
          drawLabelChip(ctx, ds.rect.x, Math.max(18, ds.rect.y - 16), `DETACHED#${idx + 1} (${ds.spec.activeCells}c)`, OVERLAY_COLORS.DETACHED_OBJECT, occupiedRight);
        }
      });
    }

    // 9. Semantic Regions (yellow)
    if (opts.semanticRegion && evalResult.semanticScreens) {
      evalResult.semanticScreens.forEach((ss) => {
        if (!ss.rect) return;
        if (opts.selectedRegionId && ss.spec.region_id !== opts.selectedRegionId) return;
        ctx.save();
        ctx.strokeStyle = OVERLAY_COLORS.SEMANTIC_REGION;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.10)';
        ctx.lineWidth = 1.4;
        ctx.fillRect(ss.rect.x, ss.rect.y, ss.rect.w, ss.rect.h);
        ctx.strokeRect(ss.rect.x, ss.rect.y, ss.rect.w, ss.rect.h);
        ctx.restore();
        if (opts.labels && (opts.selectedRegionId || ss.rect.w > 34)) {
          drawLabelChip(ctx, ss.rect.x + 2, ss.rect.y + 2, ss.spec.region_id || ss.spec.label, OVERLAY_COLORS.SEMANTIC_REGION);
        }
      });
    }

    // 10. Hurtbox / Body Collision (orange)
    if (opts.hurtbox && evalResult.hurtboxScreen) {
      const r = evalResult.hurtboxScreen;
      ctx.save();
      ctx.strokeStyle = OVERLAY_COLORS.HURTBOX;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 2]);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(ctx, r.x + r.w - 86, r.y + r.h - 17, 'HURTBOX', OVERLAY_COLORS.HURTBOX);
      }
    }

    // 11. Attack Hitbox (red)
    if (opts.attackHitbox && evalResult.attackHitboxScreen) {
      const r = evalResult.attackHitboxScreen;
      ctx.save();
      ctx.strokeStyle = OVERLAY_COLORS.ATTACK_HITBOX;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
      ctx.lineWidth = 1.6;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(ctx, r.x + r.w - 94, r.y + 4, 'ATK HITBOX', OVERLAY_COLORS.ATTACK_HITBOX);
      }
    }

    // 12. Clipped Regions & Exact Clipped Cells (solid red)
    if (opts.clippedCells && evalResult.clippedCells && evalResult.clippedCells.length) {
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.strokeStyle = OVERLAY_COLORS.CLIPPED_CELLS;
      ctx.lineWidth = 1;
      for (const cc of evalResult.clippedCells) {
        ctx.fillRect(cc.sx, cc.sy, cc.sw, cc.sh);
        ctx.strokeRect(cc.sx, cc.sy, cc.sw, cc.sh);
      }
      ctx.restore();
      if (opts.labels) {
        drawLabelChip(
          ctx,
          (layout.safeRect ? layout.safeRect.x : 12) + 8,
          (layout.safeRect ? layout.safeRect.y + layout.safeRect.h : layout.canvasH) - 22,
          `CLIPPED: ${evalResult.clippedCellCount} cells · ${evalResult.statuses.join(', ')}`,
          OVERLAY_COLORS.CLIPPED_CELLS
        );
      }
    }

    // 13. Anchors (Ground Anchor = bright green cross, Root = white cross, Shadow Anchor = dark blue cross)
    if (opts.shadowAnchor && layout.shadowAnchorScreen) {
      strokeCross(ctx, layout.shadowAnchorScreen.x + 2, layout.shadowAnchorScreen.y + 2, 7, OVERLAY_COLORS.SHADOW_ANCHOR, 2.0);
    }
    if (opts.root && layout.rootScreen) {
      strokeCross(ctx, layout.rootScreen.x, layout.rootScreen.y - 4, 8, OVERLAY_COLORS.ROOT, 1.6);
    }
    if (opts.groundAnchor && layout.groundAnchorScreen) {
      strokeCross(ctx, layout.groundAnchorScreen.x, layout.groundAnchorScreen.y, 11, OVERLAY_COLORS.GROUND_ANCHOR, 2.0);
      if (opts.labels) {
        drawLabelChip(
          ctx,
          layout.groundAnchorScreen.x + 12,
          layout.groundAnchorScreen.y - 16,
          `GROUND (${spec.groundAnchorCell.col},${spec.groundAnchorCell.row})`,
          OVERLAY_COLORS.GROUND_ANCHOR
        );
      }
    }

    // 14. Sockets (blue markers; release socket gold)
    if (opts.sockets && evalResult.socketScreens) {
      evalResult.socketScreens.forEach((sk, idx) => {
        const col = sk.isRelease ? OVERLAY_COLORS.RELEASE_SOCKET : OVERLAY_COLORS.SOCKETS;
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sk.x, sk.y, sk.isRelease ? 6 : 3.5, 0, Math.PI * 2);
        if (sk.isRelease) ctx.stroke(); else ctx.fill();
        ctx.restore();
        if (opts.labels && (sk.isRelease || idx < 6)) {
          drawLabelChip(ctx, sk.x + 8, sk.y - 8, sk.name, col);
        }
      });
    }

    ctx.restore();
  }

  return {
    OVERLAY_COLORS,
    OVERLAY_DEFINITIONS,
    BOUNDS_ORIGINS,
    BOUNDS_SOURCES,
    CLIP_STATUSES,
    createDefaultOptions,
    createAllOffOptions,
    swapHandedLabel,
    analyzeGlyphGrid,
    LegacyFixtureAdapter,
    applyDirectionMirror,
    computeUnionBounds,
    computeLayout,
    evaluateBounds,
    render
  };
});
