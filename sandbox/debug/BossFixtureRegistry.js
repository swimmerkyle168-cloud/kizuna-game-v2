/* KIZUNA UNIVERSAL BOSS FIXTURE REGISTRY & ADAPTER
 * Unifies all 25 roster bosses, canonical Frost 3D-to-ASCII runtime, Lina 36-layer
 * dissection, NINETEEN_BOSS_COMPLETENESS_REPORT inventories, crystalwarden alias audit,
 * and the isolated TEST_BROKEN_CLIPPED_MISSING failure regression fixture.
 * UMD: Browser (window.KIZUNA_BOSS_REGISTRY) and Node (require).
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KIZUNA_BOSS_REGISTRY = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  const STATES = Object.freeze(['NEUTRAL', 'IDLE', 'MOVE', 'TELEGRAPH', 'ATTACK', 'HURT', 'DEFEAT']);
  const DIRECTIONS = Object.freeze(['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']);

  const DIR_TO_FROST_KEY = Object.freeze({
    S: 'FRONT',
    SE: 'SOUTHEAST',
    E: 'LEFT_SIDE',
    NE: 'NORTHEAST',
    N: 'REAR',
    NW: 'NORTHWEST',
    W: 'RIGHT_SIDE',
    SW: 'SOUTHWEST'
  });

  const PREVIEW_TO_REGISTRY_ID = Object.freeze({
    lina: 'pyre',
    isoka: 'jester',
    dreadnot: 'dreadnought',
    bananqueen: 'bananaking',
    timeoracle: 'oracle',
    sugarplum: 'sugarwitch',
    thorndjinn: 'thornregent',
    sora: 'gatekeeper'
  });

  const ROSTER_META = Object.freeze([
    { id: 'lina', regId: 'pyre', name: 'Lina Reverse', archetype: 'HUMANOID', hasFireLayers: true, accent: '#ff9d3b', alt: '#4fd1ff', approvedHeightPx: 308 },
    { id: 'frost', regId: 'frost', name: 'Frost', archetype: 'FLOATING', hasDetachedProp: true, accent: '#7ce8ff', alt: '#ffffff', approvedHeightPx: 310 },
    { id: 'moonhowl', regId: 'moonhowl', name: 'Moonhowl', archetype: 'QUADRUPED', accent: '#9fb8e8', alt: '#ff4d5e', approvedHeightPx: 295 },
    { id: 'isoka', regId: 'jester', name: 'Isoka (Jester)', archetype: 'HUMANOID', hasDetachedProp: true, accent: '#ff527a', alt: '#ffd24d', approvedHeightPx: 300 },
    { id: 'brinebeard', regId: 'brinebeard', name: 'Captain Brinebeard', archetype: 'WIDE', hasDetachedProp: true, accent: '#36c2ff', alt: '#ffbe4d', approvedHeightPx: 312 },
    { id: 'ronin', regId: 'ronin', name: 'Ronin', archetype: 'HUMANOID', accent: '#c8d6eb', alt: '#ff6644', approvedHeightPx: 305 },
    { id: 'conductor', regId: 'conductor', name: 'Conductor', archetype: 'TALL', hasDetachedProp: true, accent: '#f7c95c', alt: '#78d5ff', approvedHeightPx: 318 },
    { id: 'honeybear', regId: 'honeybear', name: 'Honey Bear', archetype: 'WIDE', hasDetachedProp: true, accent: '#ffb833', alt: '#ffe47a', approvedHeightPx: 312 },
    { id: 'vespa', regId: 'vespa', name: 'Queen Vespa', archetype: 'WIDE', hasDetachedProp: true, accent: '#ffd43b', alt: '#ff4252', approvedHeightPx: 304 },
    { id: 'wobble', regId: 'wobble', name: 'King Wobble', archetype: 'WIDE', hasDetachedProp: true, accent: '#ff9138', alt: '#b84dff', approvedHeightPx: 310 },
    { id: 'librarian', regId: 'librarian', name: 'Librarian', archetype: 'HUMANOID', hasDetachedProp: true, accent: '#8fc8ff', alt: '#ffffff', approvedHeightPx: 305 },
    { id: 'gargantua', regId: 'gargantua', name: 'Gargantua', archetype: 'WIDE', accent: '#c4a87a', alt: '#ff7040', approvedHeightPx: 324 },
    { id: 'dreadnot', regId: 'dreadnought', name: 'Dreadnought', archetype: 'WIDE', accent: '#44b8ff', alt: '#ff4252', approvedHeightPx: 316 },
    { id: 'starweaver', regId: 'starweaver', name: 'Starweaver', archetype: 'FLOATING', hasDetachedProp: true, accent: '#ffe169', alt: '#a48bff', approvedHeightPx: 308 },
    { id: 'bananqueen', regId: 'bananaking', name: 'Banana Queen', archetype: 'HUMANOID', hasDetachedProp: true, accent: '#ffdf38', alt: '#ff7840', approvedHeightPx: 306 },
    { id: 'timeoracle', regId: 'oracle', name: 'Time Oracle', archetype: 'TALL', hasDetachedProp: true, accent: '#d8b464', alt: '#ff4858', approvedHeightPx: 316 },
    { id: 'sugarplum', regId: 'sugarwitch', name: 'Sugar Plum Witch', archetype: 'HUMANOID', hasDetachedProp: true, accent: '#ff70c8', alt: '#ffebf7', approvedHeightPx: 304 },
    { id: 'thorndjinn', regId: 'thornregent', name: 'Thorn Elemental Djinn', archetype: 'TALL', accent: '#4cd964', alt: '#b0ff57', approvedHeightPx: 316 },
    { id: 'leviathan', regId: 'leviathan', name: 'Leviathan', archetype: 'WIDE', accent: '#36a8ff', alt: '#a2e4ff', approvedHeightPx: 320 },
    { id: 'indie', regId: 'indie', name: 'Indie Jones', archetype: 'HUMANOID', hasDetachedProp: true, accent: '#d49456', alt: '#ff4242', approvedHeightPx: 304 },
    { id: 'sora', regId: 'gatekeeper', name: 'Sora (Gatekeeper)', archetype: 'TALL', accent: '#7ce8ff', alt: '#ff3858', approvedHeightPx: 310 },
    { id: 'pip', regId: 'pip', name: 'Pip (Duo Twin)', archetype: 'DUO', hasDetachedProp: true, accent: '#b88cff', alt: '#e3c7ff', approvedHeightPx: 296 },
    { id: 'pop', regId: 'pop', name: 'Pop (Duo Twin)', archetype: 'DUO', hasDetachedProp: true, accent: '#6ee0ff', alt: '#cff7ff', approvedHeightPx: 296 },
    { id: 'porkking', regId: 'porkking', name: 'Pork King', archetype: 'WIDE', accent: '#ff9070', alt: '#ffcf5c', approvedHeightPx: 314 },
    { id: 'hollowwarden', regId: 'hollowwarden', name: 'Hollow Warden', archetype: 'TALL', accent: '#a8b8d0', alt: '#ff5268', approvedHeightPx: 316 }
  ]);

  const ALIAS_NOTES = Object.freeze({
    crystalwarden: 'Authority stays strictly on Frost (image_b470d595.png). Crystal Warden must not reclaim Frost golden sprite.'
  });

  const store = {
    pureAsciiBosses: null,
    frostGoldenRegistry: null,
    frostCanonicalManifest: null,
    frostElementInventory: null,
    linaDisassembly: null,
    nineteenReport: null,
    nineteenByBossId: {},
    repaired19JsonByBossId: {},
    hydrated: false
  };

  function resolveBoundsModule() {
    if (root.KIZUNA_BOUNDS_DEBUG) return root.KIZUNA_BOUNDS_DEBUG;
    if (typeof require === 'function') return require('./BoundsDebugRenderer.js');
    return null;
  }

  function resolveCoverageModule() {
    if (root.KIZUNA_COVERAGE_DEBUG) return root.KIZUNA_COVERAGE_DEBUG;
    if (typeof require === 'function') return require('./CoverageDebugRenderer.js');
    return null;
  }

  /* Deterministic broken regression fixture strictly tagged TEST_ONLY_DO_NOT_SHIP */
  function buildTestBrokenFixtureRaw() {
    const w = 128, h = 74;
    const chars = new Array(w * h).fill(' ');
    const p = ['#ef4444', '#f97316', '#38bdf8'];
    const ci = [];
    const em = [];

    function put(c, r, ch, colorIdx, emCode) {
      if (c < 0 || c >= w || r < 0 || r >= h) return;
      chars[r * w + c] = ch;
      chars[r * w + c] = ch;
    }

    // Intentionally touch top (row 0), bottom (row 73), right edge (col 127), omit left-side signature weapon & head band, collapse waist gap
    for (let r = 0; r <= 73; r++) {
      for (let c = 44; c <= 127; c++) {
        // Leave rows 1..16 empty (head/face omitted!) except 1 stray clipped top bar at row 0
        if (r === 0 && c >= 58 && c <= 74) {
          chars[r * w + c] = '#';
        } else if (r >= 17 && r <= 50 && c >= 46 && c <= 84) {
          chars[r * w + c] = (r + c) % 3 === 0 ? '#' : '+';
        } else if (r >= 24 && r <= 34 && c >= 85 && c <= 127) {
          // Right arm shoots off the right grid edge (col 127)
          chars[r * w + c] = '=';
        } else if (r >= 51 && r <= 73 && c >= 46 && c <= 88) {
          // Bottom hem touches row 73 (0 margin, clipped bottom) + collapsed center gap
          chars[r * w + c] = '|';
        }
      }
    }

    for (let i = 0; i < chars.length; i++) {
      if (chars[i] !== ' ') {
        const r = Math.floor(i / w);
        ci.push(r === 0 || r >= 72 ? 0 : (r < 40 ? 2 : 1));
        em.push('0');
      }
    }

    return {
      w, h,
      g: chars.join(''),
      p,
      ci,
      em: em.join(''),
      isBrokenTestFixture: true
    };
  }

  function syncGlobals() {
    if (!store.pureAsciiBosses && root.KIZUNA_PURE_ASCII_BOSSES) {
      store.pureAsciiBosses = root.KIZUNA_PURE_ASCII_BOSSES;
    }
    if (!store.frostGoldenRegistry && root.KIZUNA_FROST_FIXTURE_REGISTRY) {
      store.frostGoldenRegistry = root.KIZUNA_FROST_FIXTURE_REGISTRY;
    }
  }

  function indexNineteenReport(report) {
    if (!report || !Array.isArray(report.bosses)) return;
    store.nineteenReport = report;
    store.nineteenByBossId = {};
    for (const b of report.bosses) {
      store.nineteenByBossId[b.boss_id] = b;
    }
  }

  /* Async Browser hydration from served static manifests */
  async function hydrateAll(force) {
    syncGlobals();
    if (store.hydrated && !force) return store;
    if (typeof fetch !== 'function') return store;

    const tasks = [
      fetch('/models/export/frost_3d_attack_calibration_runtime.json').then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch('/models/source/frost/frost_element_inventory.json').then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch('/models/source/lina/lina_disassembly_report.json').then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch('/NINETEEN_BOSS_COMPLETENESS_REPORT.json').then((r) => r.ok ? r.json() : null).catch(() => null)
    ];

    const [frostMan, frostInv, linaDis, n19] = await Promise.all(tasks);
    if (frostMan) store.frostCanonicalManifest = frostMan;
    if (frostInv) store.frostElementInventory = frostInv;
    if (linaDis) store.linaDisassembly = linaDis;
    if (n19) indexNineteenReport(n19);
    store.hydrated = true;
    return store;
  }

  /* Synchronous Node hydration for headless tests & PNG sheet generator */
  function loadAllFromDiskSync(rootDir, nodeDeps) {
    const fs = (nodeDeps && nodeDeps.fs) || require('fs');
    const path = (nodeDeps && nodeDeps.path) || require('path');
    const base = rootDir || process.cwd();

    const loadJson = (rel) => {
      const full = path.join(base, rel);
      if (!fs.existsSync(full)) return null;
      return JSON.parse(fs.readFileSync(full, 'utf8'));
    };

    const purePath = path.join(base, 'assets/bosses/roster/pure_ascii_128_registry.js');
    if (fs.existsSync(purePath)) {
      const sandboxWin = {};
      new Function('window', fs.readFileSync(purePath, 'utf8'))(sandboxWin);
      if (sandboxWin.KIZUNA_PURE_ASCII_BOSSES) {
        store.pureAsciiBosses = sandboxWin.KIZUNA_PURE_ASCII_BOSSES;
      }
    }

    const frostRegPath = path.join(base, 'assets/fixtures/frost_fixture_registry.js');
    if (fs.existsSync(frostRegPath)) {
      const sandboxWin = {};
      new Function('window', fs.readFileSync(frostRegPath, 'utf8'))(sandboxWin);
      if (sandboxWin.KIZUNA_FROST_FIXTURE_REGISTRY) {
        store.frostGoldenRegistry = sandboxWin.KIZUNA_FROST_FIXTURE_REGISTRY;
      }
    }

    store.frostCanonicalManifest = loadJson('models/export/frost_3d_attack_calibration_runtime.json');
    store.frostElementInventory = loadJson('models/source/frost/frost_element_inventory.json');
    store.linaDisassembly = loadJson('models/source/lina/lina_disassembly_report.json');
    const n19 = loadJson('NINETEEN_BOSS_COMPLETENESS_REPORT.json');
    if (n19) indexNineteenReport(n19);
    store.hydrated = true;
    return store;
  }

  function listBosses(options) {
    const includeTest = Boolean(options && options.includeTest);
    const list = ROSTER_META.map((m) => Object.assign({}, m, { testOnly: false }));
    if (includeTest) {
      list.push({
        id: 'TEST_BROKEN_CLIPPED_MISSING',
        regId: 'TEST_BROKEN_CLIPPED_MISSING',
        name: 'TEST_BROKEN_CLIPPED_MISSING',
        archetype: 'TEST',
        accent: '#ef4444',
        alt: '#facc15',
        approvedHeightPx: 320,
        testOnly: true,
        testFlag: 'TEST_ONLY_DO_NOT_SHIP'
      });
    }
    return list;
  }

  function getBossMeta(bossId) {
    if (bossId === 'TEST_BROKEN_CLIPPED_MISSING') {
      return {
        id: 'TEST_BROKEN_CLIPPED_MISSING',
        regId: 'TEST_BROKEN_CLIPPED_MISSING',
        name: 'TEST_BROKEN_CLIPPED_MISSING',
        displayName: 'TEST_BROKEN_CLIPPED_MISSING',
        archetype: 'TEST',
        accent: '#ef4444',
        alt: '#facc15',
        approvedHeightPx: 320,
        testOnly: true,
        testFlag: 'TEST_ONLY_DO_NOT_SHIP'
      };
    }
    const cleanId = String(bossId || '').toLowerCase();
    const found = ROSTER_META.find((m) => m.id === cleanId || m.regId === cleanId);
    if (found) return Object.assign({}, found, { displayName: found.name, testOnly: false });
    if (cleanId === 'crystalwarden') {
      return {
        id: 'crystalwarden',
        regId: 'frost',
        name: 'Crystal Warden (Alias -> Frost Frozen Golden)',
        displayName: 'Crystal Warden (Alias Check)',
        archetype: 'FLOATING',
        accent: '#7ce8ff',
        alt: '#ffffff',
        approvedHeightPx: 310,
        isAliasCheck: true,
        aliasNote: ALIAS_NOTES.crystalwarden
      };
    }
    return null;
  }

  /* Build semantic regions mapped cleanly into target (cols x rows) space for Frost,
   * respecting body horizontal shift on attack frames (0.38 vs 0.50) and HEAD/CHEST sockets! */
  function buildFrostSemanticRegions(cols, rows, sockets, anchorFracX) {
    syncGlobals();
    const reg = store.frostGoldenRegistry;
    if (!reg || !reg.MANIFEST || !reg.MANIFEST.fixtures || !reg.MANIFEST.fixtures.frost_full_boss_golden) return [];
    const golden = reg.MANIFEST.fixtures.frost_full_boss_golden;
    const regions = golden.concept_regions || [];
    const gW = golden.grid_columns || 128;
    const gH = golden.grid_rows || 74;
    const goldenCenter = 64.22 / gW;
    const skChest = sockets && (sockets.chest_core || sockets.CHEST_CORE);
    const skHead = sockets && (sockets.head || sockets.HEAD);
    const targetCenter = skChest ? (skChest.col / cols) : (anchorFracX || 0.5);
    const scaleX = anchorFracX && anchorFracX < 0.45 ? 0.84 : 1.0;
    const headSocketRowFrac = skHead ? (skHead.row / rows) : (14.5 / gH);
    const shiftY = headSocketRowFrac - (14.5 / gH);

    return regions.map((r) => {
      const n0 = ((r.golden_rect[0] / gW) - goldenCenter) * scaleX + targetCenter;
      const n1 = ((r.golden_rect[2] / gW) - goldenCenter) * scaleX + targetCenter;
      const y0 = (r.golden_rect[1] / gH) + shiftY;
      const y1 = (r.golden_rect[3] / gH) + shiftY;
      return {
        region_id: r.region_id,
        label: r.label,
        color: r.color,
        rect: [
          Math.max(0, Math.min(cols - 1, Math.round(n0 * cols))),
          Math.max(0, Math.min(rows - 1, Math.round(y0 * rows))),
          Math.max(0, Math.min(cols - 1, Math.round(n1 * cols))),
          Math.max(0, Math.min(rows - 1, Math.round(y1 * rows)))
        ]
      };
    });
  }

  /* Build Lina layerByCell map from 36 disassembly specs when dimensions match */
  function buildLinaLayerMask(w, h, g) {
    const ld = store.linaDisassembly;
    if (!ld || !ld.layer_specs) return null;
    const total = w * h;
    const out = new Array(total).fill('BODY');
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const idx = r * w + c;
        if (g[idx] === ' ') continue;
        // Left & upper-right halo zones correspond to FIRE_REAR / FIRE_FRT in Lina concept dissection
        if (c < w * 0.25 && r < h * 0.55) out[idx] = 'FIRE_REAR';
        else if (c > w * 0.72 && r < h * 0.50) out[idx] = 'FIRE_FRT';
        else if (r > h * 0.55) out[idx] = 'DRESS';
        else out[idx] = 'BODY';
      }
    }
    return out;
  }

  function convertSocketsToGrid(sockets, refW, refH, cols, rows) {
    if (!sockets) return {};
    const out = {};
    for (const [name, s] of Object.entries(sockets)) {
      if (!s || !s.pixel) continue;
      out[name] = {
        pixel: s.pixel,
        refW,
        refH,
        col: Number(((s.pixel[0] / refW) * cols).toFixed(2)),
        row: Number(((s.pixel[1] / refH) * rows).toFixed(2))
      };
    }
    return out;
  }

  /* Retrieve standardized raw frame + BoundsFrameSpec for ANY boss, state, direction, frameIdx */
  function getFrame(bossId, opts) {
    syncGlobals();
    const o = opts || {};
    const meta = getBossMeta(bossId) || getBossMeta('frost');
    const state = STATES.indexOf(o.state) >= 0 ? o.state : 'NEUTRAL';
    const dir = DIRECTIONS.indexOf(o.dir) >= 0 ? o.dir : 'S';
    const frostDirKey = DIR_TO_FROST_KEY[dir] || 'FRONT';
    const frameIdx = Math.max(0, Number(o.frameIdx) || 0);
    const boundsMod = resolveBoundsModule();

    // 1. TEST_BROKEN_CLIPPED_MISSING isolated fixture
    if (meta.testOnly) {
      const rawBroken = buildTestBrokenFixtureRaw();
      const rawFrame = Object.assign({}, rawBroken, {
        bossId: meta.id,
        displayName: meta.displayName,
        state,
        direction: dir,
        frameIndex: frameIdx,
        testOnly: true,
        testFlag: 'TEST_ONLY_DO_NOT_SHIP',
        transformStatus: 'TEST_FAILURE_FIXTURE',
        boundsOrigin: 'LEGACY_DERIVED_BOUNDS',
        boundsSource: 'DERIVED_FROM_GLYPH_GRID'
      });
      const normSpec = boundsMod
        ? boundsMod.LegacyFixtureAdapter.normalize(rawFrame, {
            bossId: meta.id,
            displayName: meta.displayName,
            archetype: 'TEST',
            approvedGameplayHeightPx: 360,
            testOnly: true,
            testFlag: 'TEST_ONLY_DO_NOT_SHIP'
          })
        : null;
      return { meta, rawFrame, normSpec, contextData: {} };
    }

    // 2. Canonical Frost 3D-to-ASCII Runtime (and/or Golden 128x74)
    if (meta.id === 'frost' && store.frostCanonicalManifest) {
      const m = store.frostCanonicalManifest;
      let frameObj = null;
      let packed = null;
      let bodyPacked = null;
      let energyPacked = null;
      let cols = 0;
      let rows = 0;
      let refW = m.neutral_render_size[0];
      let refH = m.neutral_render_size[1];
      let anchorFracX = 0.5;
      let anchorFracY = 0.94;
      let transformStatus = 'NATIVE_ORTHO';
      let stateNote = 'Canonical 3D-to-ASCII native frame.';

      if (state === 'NEUTRAL' || state === 'HURT' || state === 'DEFEAT') {
        const nd = m.neutral_directions[frostDirKey] || m.neutral_directions.FRONT;
        frameObj = nd;
        packed = nd.ascii_body;
        cols = packed.cols;
        rows = packed.rows;
        if (state !== 'NEUTRAL') {
          stateNote = `${state} preview synthesized from native ${frostDirKey} canonical pose (dedicated 3D ${state} clip queued).`;
          transformStatus = 'NATIVE_ORTHO_STATE_SYNTHESIZED';
        }
      } else if (state === 'IDLE') {
        frameObj = m.idle_6f[frameIdx % m.idle_6f.length];
        packed = frameObj.ascii;
        cols = packed.cols;
        rows = packed.rows;
      } else if (state === 'MOVE') {
        const loco = m.locomotion_8dir[frostDirKey] || m.locomotion_8dir.FRONT;
        frameObj = loco.frames[frameIdx % loco.frames.length];
        packed = frameObj.ascii;
        cols = packed.cols;
        rows = packed.rows;
      } else if (state === 'TELEGRAPH') {
        frameObj = m.casting_prep_4f[frameIdx % m.casting_prep_4f.length];
        packed = frameObj.ascii;
        cols = packed.cols;
        rows = packed.rows;
      } else if (state === 'ATTACK') {
        const kf = m.frost_bolt_attack[frameIdx % m.frost_bolt_attack.length];
        frameObj = kf;
        // HISTORICAL REGRESSION & OWNERSHIP INVARIANT (FROST_SHARED_GHOST_SFX):
        // Previously, `packed = kf.ascii.final` composited `kf.ascii.energy` directly onto the boss body canvas.
        // Because `kf.ascii.energy` on frames 6..13 contained an obsolete baked-in 3D travelling projectile cloud
        // in cols 56..106, every Frost attack (A01..A07) that entered the ATTACK state rendered a phantom cyan-white
        // cluster mid-arena between Frost and @ PLAYER.
        // Invariant: The character body layer (`rawFrame.g`) owns ONLY the physical character and staff (`kf.ascii.body`).
        // Detached attack projectiles, rings, barriers, and telegraphs belong strictly to their attack-specific entities.
        packed = kf.ascii.body || kf.ascii.final;
        bodyPacked = kf.ascii.body;
        energyPacked = kf.ascii.energy;
        cols = packed.cols || kf.ascii.cols;
        rows = packed.rows || kf.ascii.rows;
        refW = m.atk_render_size[0];
        refH = m.atk_render_size[1];
        anchorFracX = 0.38;
      }
      const rawSockets = frameObj.sockets || (m.neutral_directions[frostDirKey] && m.neutral_directions[frostDirKey].sockets) || {};
      const sockets = convertSocketsToGrid(rawSockets, refW, refH, cols, rows);

      // COORDINATE SYSTEM & PROVENANCE INVARIANT (STAFF_TIP FORMATION ORIGIN):
      // Previously, sockets were stored only on `rawFrame.explicitSockets` while `ROSTER_REVIEW.html` queried
      // `rawFrame.sockets?.STAFF_TIP?.pixel`, which evaluated to `undefined` and triggered a hardcoded fallback
      // (`dstRect.x + dstRect.w * 0.72, dstRect.y + dstRect.h * 0.34`) that placed A02's orb on Frost's torso/mid-staff.
      // We expose `sockets` on both `rawFrame.sockets` and `rawFrame.explicitSockets` along with `refSize: [refW, refH]`
      // so socket-to-screen mapping is exact across all 16 animated frames.
      if (state === 'ATTACK' && (!sockets.STAFF_TIP || !Array.isArray(sockets.STAFF_TIP.pixel))) {
        throw new Error(`[BossFixtureRegistry Invariant Violation] Frost ATTACK frame ${frameIdx} missing authoritative STAFF_TIP pixel socket.`);
      }

      const skGround = sockets.ground_anchor || sockets.GROUND_ANCHOR;
      const skRoot = sockets.root || sockets.ROOT;
      const skShadow = sockets.shadow_anchor || sockets.SHADOW_ANCHOR;

      const rawFrame = {
        bossId: 'frost',
        displayName: 'Frost',
        state,
        direction: dir,
        frostDirKey,
        frameIndex: frameIdx,
        totalFrames: state === 'ATTACK' ? m.frost_bolt_attack.length : (state === 'IDLE' ? m.idle_6f.length : (state === 'MOVE' ? 4 : (state === 'TELEGRAPH' ? 4 : 1))),
        w: cols,
        h: rows,
        cols,
        rows,
        refSize: [refW, refH],
        g: packed.g,
        p: packed.p,
        ci: packed.ci,
        bodyG: bodyPacked ? bodyPacked.g : '',
        energyG: energyPacked ? energyPacked.g : '',
        isCanonical: true,
        hasAuthoritativeRig: true,
        bodyLayerOnly: true,
        transformStatus,
        stateNote,
        sockets,
        explicitSockets: sockets,
        groundAnchorCell: skGround ? { col: skGround.col, row: skGround.row } : { col: Number((cols * anchorFracX).toFixed(2)), row: Number((rows * anchorFracY).toFixed(2)) },
        rootCell: skRoot ? { col: skRoot.col, row: skRoot.row } : { col: Number((cols * anchorFracX).toFixed(2)), row: Number((rows * anchorFracY).toFixed(2)) },
        shadowAnchorCell: skShadow ? { col: skShadow.col, row: skShadow.row } : { col: Number((cols * anchorFracX).toFixed(2)), row: Number((rows * anchorFracY).toFixed(2)) },
        semanticRegions: buildFrostSemanticRegions(cols, rows, sockets, anchorFracX),
        energyNodes: frameObj.energyNodes || [],
        boneLines: frameObj.boneLines || [],
        boundsManifest: frameObj.bounds || null
      };

      let normSpec = boundsMod
        ? boundsMod.LegacyFixtureAdapter.normalize(rawFrame, {
            bossId: 'frost',
            displayName: 'Frost',
            archetype: 'FLOATING',
            approvedGameplayHeightPx: 310
          })
        : null;
      if (normSpec && boundsMod && o.mirrorMode && o.mirrorMode !== 'NATIVE') {
        normSpec = boundsMod.applyDirectionMirror(normSpec, o.mirrorMode);
      }
      return { meta, rawFrame, normSpec, contextData: buildContextData(meta) };
    }

    // 3. Legacy 128x74 Registry Path (all other 24 bosses + Frost fallback before manifest finishes)
    const entry = store.pureAsciiBosses && store.pureAsciiBosses[meta.regId];
    if (!entry) {
      const emptyRaw = { bossId: meta.id, displayName: meta.displayName, state, direction: dir, frameIndex: frameIdx, w: 0, h: 0, g: '' };
      const emptyNorm = boundsMod ? boundsMod.LegacyFixtureAdapter.normalize(emptyRaw, meta) : null;
      return { meta, rawFrame: emptyRaw, normSpec: emptyNorm, contextData: buildContextData(meta) };
    }

    const layerByCell = meta.id === 'lina' ? buildLinaLayerMask(entry.w, entry.h, entry.g) : null;
    const transformStatus = (dir === 'S')
      ? 'LEGACY_FRONT_REFERENCE'
      : 'LEGACY_SINGLE_VIEW_DERIVED';

    const rawFrame = {
      bossId: meta.id,
      displayName: meta.displayName,
      regId: meta.regId,
      state,
      direction: dir,
      frameIndex: frameIdx,
      totalFrames: state === 'IDLE' ? 4 : (state === 'MOVE' ? 4 : (state === 'ATTACK' ? 6 : 1)),
      w: entry.w,
      h: entry.h,
      cols: entry.w,
      rows: entry.h,
      ow: entry.ow || 128,
      oh: entry.oh || 74,
      g: entry.g,
      p: entry.p,
      ci: entry.ci,
      em: entry.em || '',
      layerByCell,
      isCanonical: false,
      hasAuthoritativeRig: false,
      transformStatus,
      stateNote: `Legacy 128x74 fixture rendered for ${state} (${dir}); dedicated 8-dir 3D rig queued.`,
      boundsSource: 'DERIVED_FROM_GLYPH_GRID',
      chainedPartner: (o.chainedMode && (meta.id === 'pip' || meta.id === 'pop'))
        ? (meta.id === 'pip' ? 'pop' : 'pip')
        : null
    };

    let normSpec = boundsMod
      ? boundsMod.LegacyFixtureAdapter.normalize(rawFrame, {
          bossId: meta.id,
          displayName: meta.displayName,
          archetype: meta.archetype,
          approvedGameplayHeightPx: meta.approvedHeightPx || 308
        })
      : null;

    if (normSpec && boundsMod) {
      // If user inspects mirrored West/Northwest/Southwest or explicitly requests mirror mode on legacy single-view sprite
      const effectiveMirror = (o.mirrorMode && o.mirrorMode !== 'NATIVE')
        ? o.mirrorMode
        : ((dir === 'W' || dir === 'NW' || dir === 'SW') ? 'CORRECTED_MIRROR' : 'NATIVE');
      if (effectiveMirror !== 'NATIVE') {
        normSpec = boundsMod.applyDirectionMirror(normSpec, effectiveMirror);
      }
    }

    return { meta, rawFrame, normSpec, contextData: buildContextData(meta) };
  }

  function buildContextData(meta) {
    return {
      frostCanonical: store.frostCanonicalManifest,
      frostElementInventory: store.frostElementInventory,
      linaDisassembly: store.linaDisassembly,
      nineteenReportBoss: store.nineteenByBossId[meta.regId] || store.nineteenByBossId[meta.id] || null
    };
  }

  /* Evaluate a boss across multiple states/frames for Frame Union & Timeline strip */
  function evaluateBossFull(bossId, opts) {
    const o = opts || {};
    const boundsMod = resolveBoundsModule();
    const covMod = resolveCoverageModule();
    if (!boundsMod || !covMod) return null;

    const frameBundle = getFrame(bossId, o);
    let normSpec = frameBundle.normSpec;

    if (o.frameMode === 'ANIMATION_UNION' || o.frameMode === 'ALL_ANIMATIONS_UNION') {
      const statesToScan = o.frameMode === 'ALL_ANIMATIONS_UNION'
        ? ['NEUTRAL', 'IDLE', 'MOVE', 'TELEGRAPH', 'ATTACK']
        : [o.state || 'ATTACK'];
      const extraSpecs = [];
      for (const st of statesToScan) {
        const maxF = (bossId === 'frost' && st === 'ATTACK') ? 8 : 3;
        for (let fi = 0; fi < maxF; fi++) {
          const b = getFrame(bossId, Object.assign({}, o, { state: st, frameIdx: fi }));
          if (b && b.normSpec) extraSpecs.push(b.normSpec);
        }
      }
      normSpec = boundsMod.computeUnionBounds(normSpec, extraSpecs);
    }

    const layout = boundsMod.computeLayout(normSpec, o.viewport || {
      canvasW: 960,
      canvasH: 540,
      safeRect: { x: 20, y: 40, w: 920, h: 476 },
      fitMode: o.fitMode || 'FIT FULL BODY'
    });
    const boundsEval = boundsMod.evaluateBounds(normSpec, layout);
    const ctxData = frameBundle.contextData || {};
    const coverageEval = covMod.evaluateCoverage(
      Object.assign({}, frameBundle.meta, { nineteenReportBoss: ctxData.nineteenReportBoss || null }),
      frameBundle.rawFrame,
      boundsEval,
      ctxData
    );

    return {
      meta: frameBundle.meta,
      rawFrame: frameBundle.rawFrame,
      normSpec,
      layout,
      boundsEval,
      coverageEval
    };
  }

  return {
    STATES,
    DIRECTIONS,
    DIR_TO_FROST_KEY,
    PREVIEW_TO_REGISTRY_ID,
    ROSTER_META,
    ALIAS_NOTES,
    store,
    hydrateAll,
    loadAllFromDiskSync,
    listBosses,
    getBossMeta,
    getFrame,
    evaluateBossFull
  };
});
