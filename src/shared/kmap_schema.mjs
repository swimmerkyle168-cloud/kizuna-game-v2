/**
 * KIZUNA — WC3-Style Arena, Regions & Trigger Schema (`KIZUNA_KMAP_V1`) (Pillar 2)
 *
 * Pure ES module (Node + Browser safe) defining map layout, obstacles, named regions,
 * player/boss/mob spawns, and Warcraft III Event -> Condition -> Action (ECA) triggers.
 * Strictly enforces 38° arena minimum dimensions (`arenaW >= 1600`, `arenaH >= 1320`).
 */

import { BAKE_PITCH_DEG, FLOOR_SQUASH, HEIGHT_SCALE } from './projection_38deg.mjs';

export const KMAP_FORMAT_VERSION = 'KIZUNA_KMAP_V1';
export const KMAP_MIN_ARENA_W = 1600;
export const KMAP_MIN_ARENA_H = 1320;

export const KMAP_TRIGGER_EVENTS = Object.freeze([
  'MAP_INIT',
  'TIMER_PERIODIC',
  'BOSS_HP_BELOW',
  'UNIT_ENTERS_REGION',
  'UNIT_DIES',
  'ON_DEFEATED',
]);
export const KMAP_EVENT_TYPES = KMAP_TRIGGER_EVENTS;

export const KMAP_TRIGGER_CONDITIONS = Object.freeze([
  'PHASE_EQUALS',
  'HP_PERCENT_LT',
  'REGION_CONTAINS_PLAYER',
  'TRIGGER_RUN_COUNT_LT',
]);
export const KMAP_CONDITION_TYPES = KMAP_TRIGGER_CONDITIONS;

export const KMAP_TRIGGER_ACTIONS = Object.freeze([
  'FORCE_BOSS_ATTACK',
  'SPAWN_UNIT_AT_REGION',
  'SET_BOSS_PHASE',
  'TOGGLE_HAZARD_REGION',
  'SHOW_BANNER_TEXT',
  'PLAY_SFX_PATCH',
  'PLAY_ANIM',
  'SET_LIGHT',
  'OPEN_GATE',
  'PLAY_CUTSCENE',
  'SET_CAMERA_BOUNDS',
  'APPLY_MODIFIER',
]);
export const KMAP_ACTION_TYPES = KMAP_TRIGGER_ACTIONS;

export const KMAP_OBSTACLE_TYPES = Object.freeze(['pillar', 'brazier', 'ruin', 'crystal_spire', 'wall_post']);
export const KMAP_SPAWN_ROLES = Object.freeze(['player', 'boss', 'mob']);
export const KMAP_REGION_SHAPES = Object.freeze(['circle', 'rect']);

function clampNum(v, lo, hi, fb) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
}

export function sanitizeKmapId(raw, fallback = 'custom_arena') {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function createDefaultKmap(overrides = {}) {
  const base = {
    schema: KMAP_FORMAT_VERSION,
    bakePitchDeg: BAKE_PITCH_DEG,
    floorSquash: Number(FLOOR_SQUASH.toFixed(6)),
    heightScale: Number(HEIGHT_SCALE.toFixed(6)),
    id: 'citadel_custom_sanctum',
    name: 'Citadel Custom Sanctum',
    author: 'KIZUNA Creator',
    arenaW: 2048,
    arenaH: 1536,
    biomePreset: 'obsidian_courtyard',
    obstacles: [
      { id: 'obs_1', kind: 'pillar', x: 680, y: 560, radius: 42 },
      { id: 'obs_2', kind: 'pillar', x: 1368, y: 560, radius: 42 },
      { id: 'obs_3', kind: 'brazier', x: 680, y: 980, radius: 34 },
      { id: 'obs_4', kind: 'brazier', x: 1368, y: 980, radius: 34 },
    ],
    regions: [
      { id: 'reg_center_altar', name: 'Center Altar', shape: 'circle', x: 1024, y: 768, radius: 210, halfW: 210, halfH: 150, hazardActive: false, hazardDps: 18 },
      { id: 'reg_north_gate', name: 'North Gate', shape: 'rect', x: 1024, y: 290, radius: 180, halfW: 210, halfH: 80, hazardActive: false, hazardDps: 18 },
    ],
    spawns: [
      { id: 'sp_player', kind: 'player', entityId: 'sev', x: 1024, y: 1180, facingDeg: 270 },
      { id: 'sp_boss', kind: 'boss', entityId: 'moonhowl', x: 1024, y: 480, facingDeg: 90 },
    ],
    triggers: [
      {
        id: 'trg_phase2_enrage',
        name: 'Phase 2 Enrage at 50% HP',
        enabled: true,
        oneShot: true,
        event: { type: 'BOSS_HP_BELOW', params: { percent: 50, intervalSec: 5, regionId: '' } },
        conditions: [{ type: 'TRIGGER_RUN_COUNT_LT', params: { maxRuns: 1 } }],
        actions: [
          { type: 'SET_BOSS_PHASE', params: { phase: 2 } },
          { type: 'SHOW_BANNER_TEXT', params: { text: 'PHASE II — SANCTUM AWAKENS', durationSec: 3.0 } },
          { type: 'FORCE_BOSS_ATTACK', params: { attackSlot: 'A07' } },
        ],
      },
      {
        id: 'trg_altar_hazard',
        name: 'Altar Ambush on Entry',
        enabled: true,
        oneShot: true,
        event: { type: 'UNIT_ENTERS_REGION', params: { regionId: 'reg_center_altar' } },
        conditions: [{ type: 'REGION_CONTAINS_PLAYER', params: { regionId: 'reg_center_altar' } }],
        actions: [
          { type: 'TOGGLE_HAZARD_REGION', params: { regionId: 'reg_center_altar', active: true, dps: 22 } },
          { type: 'PLAY_SFX_PATCH', params: { patchId: 'sfx_riser_flame' } },
          { type: 'SHOW_BANNER_TEXT', params: { text: 'CENTER ALTAR HAZARD ARMED', durationSec: 2.5 } },
        ],
      },
    ],
  };
  return normalizeKmap({ ...base, ...(overrides && typeof overrides === 'object' ? overrides : {}) });
}

export function normalizeKmap(raw = {}) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const arenaW = Math.round(clampNum(r.arenaW, KMAP_MIN_ARENA_W, 4800, 2048));
  const arenaH = Math.round(clampNum(r.arenaH, KMAP_MIN_ARENA_H, 4096, 1536));

  const obstacles = Array.isArray(r.obstacles)
    ? r.obstacles
        .filter((o) => o && typeof o === 'object')
        .slice(0, 128)
        .map((o, idx) => {
          const kind = KMAP_OBSTACLE_TYPES.includes(o.kind || o.type) ? (o.kind || o.type) : 'pillar';
          const x = Math.round(clampNum(o.x ?? o.wx, 64, arenaW - 64, arenaW * 0.5));
          const y = Math.round(clampNum(o.y ?? o.wy, 64, arenaH - 64, arenaH * 0.5));
          return {
            id: sanitizeKmapId(o.id || `obs_${idx + 1}`, `obs_${idx + 1}`),
            kind,
            type: kind,
            x,
            y,
            wx: x,
            wy: y,
            radius: Math.round(clampNum(o.radius, 16, 160, 40)),
            blocksMovement: o.blocksMovement !== false,
            blocksProjectiles: o.blocksProjectiles !== false,
          };
        })
    : [];

  const regions = Array.isArray(r.regions)
    ? r.regions
        .filter((rg) => rg && typeof rg === 'object')
        .slice(0, 64)
        .map((rg, idx) => {
          const shape = KMAP_REGION_SHAPES.includes(rg.shape) ? rg.shape : 'circle';
          const x = Math.round(clampNum(rg.x ?? rg.wx, 0, arenaW, arenaW * 0.5));
          const y = Math.round(clampNum(rg.y ?? rg.wy, 0, arenaH, arenaH * 0.5));
          const radius = Math.round(clampNum(rg.radius ?? rg.r, 24, 900, 160));
          const halfW = Math.round(clampNum(rg.halfW ?? (Number.isFinite(Number(rg.w)) ? Number(rg.w) * 0.5 : 130), 20, 1000, 130));
          const halfH = Math.round(clampNum(rg.halfH ?? (Number.isFinite(Number(rg.h)) ? Number(rg.h) * 0.5 : 90), 20, 1000, 90));
          return {
            id: sanitizeKmapId(rg.id || rg.name || `reg_${idx + 1}`, `reg_${idx + 1}`),
            name: String(rg.name || rg.id || `Region ${idx + 1}`).slice(0, 64),
            shape,
            x,
            y,
            wx: x,
            wy: y,
            radius,
            r: radius,
            halfW,
            halfH,
            w: halfW * 2,
            h: halfH * 2,
            hazardActive: Boolean(rg.hazardActive),
            hazardDps: Math.round(clampNum(rg.hazardDps, 0, 200, 18)),
          };
        })
    : [];

  const spawns = Array.isArray(r.spawns)
    ? r.spawns
        .filter((sp) => sp && typeof sp === 'object')
        .slice(0, 64)
        .map((sp, idx) => {
          const kind = KMAP_SPAWN_ROLES.includes(sp.kind || sp.role) ? (sp.kind || sp.role) : 'mob';
          const entityId = String(sp.entityId || sp.assetId || (kind === 'player' ? 'sev' : 'moonhowl')).slice(0, 64);
          const x = Math.round(clampNum(sp.x ?? sp.wx, 64, arenaW - 64, arenaW * 0.5));
          const y = Math.round(clampNum(sp.y ?? sp.wy, 64, arenaH - 64, arenaH * 0.5));
          return {
            id: sanitizeKmapId(sp.id || `sp_${idx + 1}`, `sp_${idx + 1}`),
            kind,
            role: kind,
            entityId,
            assetId: entityId,
            x,
            y,
            wx: x,
            wy: y,
            facingDeg: Math.round(clampNum(sp.facingDeg, -360, 360, 90)),
          };
        })
    : [];

  const triggers = Array.isArray(r.triggers)
    ? r.triggers
        .filter((tr) => tr && typeof tr === 'object')
        .slice(0, 64)
        .map((tr, idx) => {
          const rawEv = tr.event && typeof tr.event === 'object' ? tr.event : {};
          const rawEp = rawEv.params && typeof rawEv.params === 'object' ? rawEv.params : {};
          const evType = KMAP_TRIGGER_EVENTS.includes(rawEv.type) ? rawEv.type : 'MAP_INIT';
          const intervalSec = Number(clampNum(rawEp.intervalSec ?? rawEv.intervalSec, 0.25, 120, 5).toFixed(2));
          const percent = Number(clampNum(rawEp.percent ?? rawEp.hpPercent ?? rawEv.thresholdPct ?? rawEv.percent, 1, 100, 50).toFixed(1));
          const evRegionId = typeof (rawEp.regionId ?? rawEv.regionId) === 'string'
            ? String(rawEp.regionId ?? rawEv.regionId).slice(0, 64)
            : '';
          const unitFilter = ['player', 'boss', 'mob', 'any'].includes(rawEp.unitFilter || rawEv.unitRole)
            ? (rawEp.unitFilter || rawEv.unitRole)
            : 'any';

          const conditions = Array.isArray(tr.conditions)
            ? tr.conditions
                .filter((c) => c && typeof c === 'object' && KMAP_TRIGGER_CONDITIONS.includes(c.type))
                .slice(0, 12)
                .map((c) => {
                  const cp = c.params && typeof c.params === 'object' ? c.params : {};
                  const phase = Math.round(clampNum(cp.phase ?? c.phase ?? c.value, 1, 3, 1));
                  const cPct = Number(clampNum(cp.percent ?? cp.hpPercent ?? c.percent ?? c.value, 1, 100, 50).toFixed(1));
                  const maxRuns = Math.round(clampNum(cp.maxRuns ?? cp.count ?? c.maxRuns ?? c.value, 1, 99, 1));
                  const cRegionId = typeof (cp.regionId ?? c.regionId) === 'string' ? String(cp.regionId ?? c.regionId).slice(0, 64) : '';
                  return {
                    type: c.type,
                    params: {
                      phase,
                      percent: cPct,
                      maxRuns,
                      regionId: cRegionId,
                      target: cp.target === 'player' ? 'player' : 'boss',
                    },
                  };
                })
            : [];

          const actions = Array.isArray(tr.actions)
            ? tr.actions
                .filter((a) => a && typeof a === 'object' && KMAP_TRIGGER_ACTIONS.includes(a.type))
                .slice(0, 16)
                .map((a) => {
                  const ap = a.params && typeof a.params === 'object' ? a.params : {};
                  const attackSlot = typeof (ap.attackSlot ?? ap.attackId ?? a.slot) === 'string'
                    ? String(ap.attackSlot ?? ap.attackId ?? a.slot).slice(0, 8)
                    : 'A01';
                  const unitId = typeof (ap.unitId ?? a.assetId) === 'string'
                    ? String(ap.unitId ?? a.assetId).slice(0, 64)
                    : 'mob_shambler';
                  const aRegionId = typeof (ap.regionId ?? a.regionId) === 'string'
                    ? String(ap.regionId ?? a.regionId).slice(0, 64)
                    : '';
                  const actParams = {
                    attackSlot,
                    unitId,
                    count: Math.round(clampNum(ap.count ?? a.count, 1, 12, 1)),
                    regionId: aRegionId,
                    phase: Math.round(clampNum(ap.phase ?? a.phase, 1, 3, 2)),
                    active: ap.active !== undefined ? Boolean(ap.active) : (a.active !== undefined ? Boolean(a.active) : true),
                    dps: Number.isFinite(Number(ap.dps)) ? Math.max(0, Number(ap.dps)) : undefined,
                    text: typeof (ap.text ?? a.text) === 'string' ? String(ap.text ?? a.text).slice(0, 120) : '',
                    durationSec: Number(clampNum(ap.durationSec ?? a.durationSec, 0.5, 12, 3).toFixed(2)),
                    colorHex: typeof ap.colorHex === 'string' ? ap.colorHex.slice(0, 16) : '#fbbf24',
                    patchId: typeof (ap.patchId ?? a.patchId) === 'string' ? String(ap.patchId ?? a.patchId).slice(0, 64) : 'sfx_riser_flame',
                    animName: typeof ap.animName === 'string' ? ap.animName.slice(0, 48) : undefined,
                    lightId: typeof ap.lightId === 'string' ? ap.lightId.slice(0, 48) : undefined,
                    lightIntensity: Number.isFinite(Number(ap.lightIntensity)) ? Math.max(0, Math.min(4, Number(ap.lightIntensity))) : undefined,
                    lightRadius: Number.isFinite(Number(ap.lightRadius)) ? Math.max(20, Math.min(900, Number(ap.lightRadius))) : undefined,
                    gateId: typeof ap.gateId === 'string' ? ap.gateId.slice(0, 48) : undefined,
                    cutsceneId: typeof ap.cutsceneId === 'string' ? ap.cutsceneId.slice(0, 64) : undefined,
                    dialogueText: typeof ap.dialogueText === 'string' ? ap.dialogueText.slice(0, 240) : undefined,
                    speakerName: typeof ap.speakerName === 'string' ? ap.speakerName.slice(0, 48) : undefined,
                    modifierId: typeof ap.modifierId === 'string' ? ap.modifierId.slice(0, 48) : undefined,
                    modifierDurationFrames: Number.isFinite(Number(ap.modifierDurationFrames)) ? Math.round(clampNum(ap.modifierDurationFrames, -1, 36000, 180)) : undefined,
                    targetId: typeof ap.targetId === 'string' ? ap.targetId.slice(0, 48) : undefined,
                    cameraBounds: ap.cameraBounds && typeof ap.cameraBounds === 'object'
                      ? {
                          minX: Math.round(clampNum(ap.cameraBounds.minX, 0, arenaW, 0)),
                          minY: Math.round(clampNum(ap.cameraBounds.minY, 0, arenaH, 0)),
                          maxX: Math.round(clampNum(ap.cameraBounds.maxX, 0, arenaW, arenaW)),
                          maxY: Math.round(clampNum(ap.cameraBounds.maxY, 0, arenaH, arenaH)),
                        }
                      : undefined,
                  };
                  if (actParams.dps === undefined) delete actParams.dps;
                  if (actParams.animName === undefined) delete actParams.animName;
                  if (actParams.lightId === undefined) delete actParams.lightId;
                  if (actParams.lightIntensity === undefined) delete actParams.lightIntensity;
                  if (actParams.lightRadius === undefined) delete actParams.lightRadius;
                  if (actParams.gateId === undefined) delete actParams.gateId;
                  if (actParams.cutsceneId === undefined) delete actParams.cutsceneId;
                  if (actParams.dialogueText === undefined) delete actParams.dialogueText;
                  if (actParams.speakerName === undefined) delete actParams.speakerName;
                  if (actParams.modifierId === undefined) delete actParams.modifierId;
                  if (actParams.modifierDurationFrames === undefined) delete actParams.modifierDurationFrames;
                  if (actParams.targetId === undefined) delete actParams.targetId;
                  if (actParams.cameraBounds === undefined) delete actParams.cameraBounds;
                  return { type: a.type, params: actParams };
                })
            : [];

          return {
            id: sanitizeKmapId(tr.id || `trg_${idx + 1}`, `trg_${idx + 1}`),
            name: String(tr.name || tr.id || `Trigger ${idx + 1}`).slice(0, 80),
            enabled: tr.enabled !== false,
            oneShot: Boolean(tr.oneShot),
            event: {
              type: evType,
              params: {
                intervalSec,
                percent,
                regionId: evRegionId,
                unitFilter,
              },
            },
            conditions,
            actions,
          };
        })
    : [];

  return {
    schema: KMAP_FORMAT_VERSION,
    bakePitchDeg: BAKE_PITCH_DEG,
    floorSquash: Number(FLOOR_SQUASH.toFixed(6)),
    heightScale: Number(HEIGHT_SCALE.toFixed(6)),
    id: sanitizeKmapId(r.id || r.name || 'custom_arena', 'custom_arena'),
    name: String(r.name || r.id || 'Custom Arena').slice(0, 80),
    author: String(r.author || 'KIZUNA Creator').slice(0, 64),
    arenaW,
    arenaH,
    biomePreset: typeof r.biomePreset === 'string' && r.biomePreset.trim()
      ? r.biomePreset.trim().slice(0, 64)
      : 'obsidian_courtyard',
    obstacles,
    regions,
    spawns,
    triggers,
  };
}

export function validateKmap(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['KMAP root must be a JSON object.'], normalized: null };
  }
  if (raw.schema && raw.schema !== KMAP_FORMAT_VERSION) {
    errors.push(`Unsupported kmap schema "${raw.schema}" (expected "${KMAP_FORMAT_VERSION}").`);
  }
  if (raw.bakePitchDeg !== undefined && Number(raw.bakePitchDeg) !== BAKE_PITCH_DEG) {
    errors.push(`Incompatible kmap bakePitchDeg=${raw.bakePitchDeg} (expected ${BAKE_PITCH_DEG}).`);
  }
  if (raw.arenaW !== undefined && Number(raw.arenaW) < KMAP_MIN_ARENA_W) {
    errors.push(`arenaW=${raw.arenaW} is below minimum ${KMAP_MIN_ARENA_W}.`);
  }
  if (raw.arenaH !== undefined && Number(raw.arenaH) < KMAP_MIN_ARENA_H) {
    errors.push(`arenaH=${raw.arenaH} is below minimum ${KMAP_MIN_ARENA_H}.`);
  }
  const normalized = normalizeKmap(raw);
  return { ok: errors.length === 0, errors, normalized };
}

/**
 * Pure zero-allocation world ground-plane containment test for `.kmap.json` regions.
 */
export function pointInKmapRegion(wx, wy, region) {
  if (!region) return false;
  const rx = Number.isFinite(region.x) ? region.x : (region.wx || 0);
  const ry = Number.isFinite(region.y) ? region.y : (region.wy || 0);
  if (region.shape === 'rect') {
    const hw = Number.isFinite(region.halfW) ? region.halfW : ((region.w || 0) * 0.5);
    const hh = Number.isFinite(region.halfH) ? region.halfH : ((region.h || 0) * 0.5);
    return wx >= rx - hw && wx <= rx + hw && wy >= ry - hh && wy <= ry + hh;
  }
  const dx = wx - rx;
  const dy = wy - ry;
  const r = Number.isFinite(region.radius) ? region.radius : (region.r || 0);
  return dx * dx + dy * dy <= r * r;
}
