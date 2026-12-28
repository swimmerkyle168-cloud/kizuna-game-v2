/**
 * Anvil2D — Pure Engine Event-Condition-Action (ECA) Trigger VM & Story-Flags Blackboard
 * 100% game-agnostic, deterministic, serializable, zero-allocation hot-loop zone checks.
 */

export const ECA_EVENTS = Object.freeze({
  ON_ENTER_ZONE: 'ON_ENTER_ZONE',
  ON_INTERACT: 'ON_INTERACT',
  ON_STAGE_ENTER: 'ON_STAGE_ENTER',
  ON_BOSS_SPAWN: 'ON_BOSS_SPAWN',
  ON_BOSS_DEFEAT: 'ON_BOSS_DEFEAT',
  ON_FLAG_CHANGED: 'ON_FLAG_CHANGED',
  CUSTOM: 'CUSTOM',
});

export const ECA_CONDITIONS = Object.freeze({
  FLAG_EQ: 'FLAG_EQ',
  FLAG_SET: 'FLAG_SET',
  FLAG_UNSET: 'FLAG_UNSET',
  COUNTER_GTE: 'COUNTER_GTE',
  ONCE_PER_RUN: 'ONCE_PER_RUN',
});

export const ECA_ACTIONS = Object.freeze({
  PLAY_CUTSCENE: 'PLAY_CUTSCENE',
  SET_FLAG: 'SET_FLAG',
  CLEAR_FLAG: 'CLEAR_FLAG',
  INC_COUNTER: 'INC_COUNTER',
  CAMERA_FOCUS: 'CAMERA_FOCUS',
  OPEN_HUB_STATION: 'OPEN_HUB_STATION',
  TRANSITION_FLOOR: 'TRANSITION_FLOOR',
  EMIT_EVENT: 'EMIT_EVENT',
});

export function createEcaTriggerVm(initialState = {}) {
  const vm = {
    storyFlags: Object.create(null),
    counters: Object.create(null),
    firedRunIds: new Set(),
    triggers: [],
    zones: [],
    activeZoneId: null,
    lastFiredCount: 0,
  };
  if (initialState && typeof initialState === 'object') {
    importEcaBlackboard(vm, initialState);
  }
  return vm;
}

export function setStoryFlag(vm, key, value = true) {
  if (!vm || !key) return false;
  const k = String(key);
  const prev = vm.storyFlags[k];
  vm.storyFlags[k] = value;
  return prev !== value;
}

export function getStoryFlag(vm, key, fallback = undefined) {
  if (!vm || !key) return fallback;
  const val = vm.storyFlags[String(key)];
  return val === undefined ? fallback : val;
}

export function registerEcaTrigger(vm, rule) {
  if (!vm || !rule || !rule.id || !rule.event) return false;
  const idx = vm.triggers.findIndex((t) => t.id === rule.id);
  const clean = {
    id: String(rule.id),
    event: String(rule.event),
    zoneId: rule.zoneId ? String(rule.zoneId) : null,
    enabled: rule.enabled !== false,
    once: Boolean(rule.once),
    conditions: Array.isArray(rule.conditions) ? rule.conditions : [],
    actions: Array.isArray(rule.actions) ? rule.actions : [],
  };
  if (idx >= 0) vm.triggers[idx] = clean;
  else vm.triggers.push(clean);
  return true;
}

export function registerInteractZone(vm, zone) {
  if (!vm || !zone || !zone.id) return false;
  const clean = {
    id: String(zone.id),
    label: String(zone.label || zone.id),
    station: String(zone.station || zone.id),
    x: Number(zone.x) || 0,
    y: Number(zone.y) || 0,
    radius: Math.max(16, Number(zone.radius) || 64),
    accent: String(zone.accent || '#d4a938'),
    inside: false,
  };
  const idx = vm.zones.findIndex((z) => z.id === clean.id);
  if (idx >= 0) vm.zones[idx] = clean;
  else vm.zones.push(clean);
  return true;
}

export function evaluateEcaCondition(vm, cond, triggerId) {
  if (!cond || !cond.type) return true;
  if (cond.type === ECA_CONDITIONS.FLAG_SET) {
    return Boolean(vm.storyFlags[cond.key]);
  }
  if (cond.type === ECA_CONDITIONS.FLAG_UNSET) {
    return !vm.storyFlags[cond.key];
  }
  if (cond.type === ECA_CONDITIONS.FLAG_EQ) {
    return vm.storyFlags[cond.key] === cond.value;
  }
  if (cond.type === ECA_CONDITIONS.COUNTER_GTE) {
    return (Number(vm.counters[cond.key]) || 0) >= (Number(cond.value) || 0);
  }
  if (cond.type === ECA_CONDITIONS.ONCE_PER_RUN) {
    return !vm.firedRunIds.has(cond.key || triggerId);
  }
  return true;
}

export function dispatchEcaEvent(vm, eventType, payload = null, actionHandler = null) {
  if (!vm || !eventType) return 0;
  let fired = 0;
  const zoneId = payload?.zoneId || null;
  for (let i = 0; i < vm.triggers.length; i++) {
    const trig = vm.triggers[i];
    if (!trig.enabled || trig.event !== eventType) continue;
    if (trig.zoneId && zoneId && trig.zoneId !== zoneId) continue;
    if (trig.zoneId && !zoneId) continue;
    if (trig.once && vm.firedRunIds.has(trig.id)) continue;

    let pass = true;
    for (let c = 0; c < trig.conditions.length; c++) {
      if (!evaluateEcaCondition(vm, trig.conditions[c], trig.id)) {
        pass = false;
        break;
      }
    }
    if (!pass) continue;

    vm.firedRunIds.add(trig.id);
    fired++;
    for (let a = 0; a < trig.actions.length; a++) {
      const act = trig.actions[a];
      if (!act || !act.type) continue;
      if (act.type === ECA_ACTIONS.SET_FLAG && act.key) {
        setStoryFlag(vm, act.key, act.value === undefined ? true : act.value);
      } else if (act.type === ECA_ACTIONS.CLEAR_FLAG && act.key) {
        delete vm.storyFlags[String(act.key)];
      } else if (act.type === ECA_ACTIONS.INC_COUNTER && act.key) {
        const k = String(act.key);
        vm.counters[k] = (Number(vm.counters[k]) || 0) + (Number(act.delta) || 1);
      }
      if (typeof actionHandler === 'function') {
        actionHandler(act, trig, payload, vm);
      }
    }
  }
  vm.lastFiredCount = fired;
  return fired;
}

const _zonePayloadScratch = { zoneId: '', station: '', x: 0, y: 0 };

/**
 * Zero-allocation hot-loop zone overlap & interact dispatcher.
 */
export function stepEcaZones(vm, actorX, actorY, interactPressed = false, actionHandler = null) {
  if (!vm || vm.zones.length === 0) return null;
  let nearest = null;
  let nearestD2 = Infinity;
  for (let i = 0; i < vm.zones.length; i++) {
    const z = vm.zones[i];
    const dx = actorX - z.x;
    const dy = actorY - z.y;
    const d2 = dx * dx + dy * dy;
    const inside = d2 <= z.radius * z.radius;
    if (inside && !z.inside) {
      z.inside = true;
      _zonePayloadScratch.zoneId = z.id;
      _zonePayloadScratch.station = z.station;
      _zonePayloadScratch.x = z.x;
      _zonePayloadScratch.y = z.y;
      dispatchEcaEvent(vm, ECA_EVENTS.ON_ENTER_ZONE, _zonePayloadScratch, actionHandler);
    } else if (!inside && z.inside) {
      z.inside = false;
    }
    if (inside && d2 < nearestD2) {
      nearestD2 = d2;
      nearest = z;
    }
  }
  vm.activeZoneId = nearest ? nearest.id : null;
  if (nearest && interactPressed) {
    _zonePayloadScratch.zoneId = nearest.id;
    _zonePayloadScratch.station = nearest.station;
    _zonePayloadScratch.x = nearest.x;
    _zonePayloadScratch.y = nearest.y;
    dispatchEcaEvent(vm, ECA_EVENTS.ON_INTERACT, _zonePayloadScratch, actionHandler);
  }
  return nearest;
}

export function exportEcaBlackboard(vm) {
  if (!vm) return { storyFlags: {}, counters: {}, firedRunIds: [] };
  return {
    storyFlags: { ...vm.storyFlags },
    counters: { ...vm.counters },
    firedRunIds: Array.from(vm.firedRunIds),
  };
}

export function importEcaBlackboard(vm, data) {
  if (!vm || !data || typeof data !== 'object') return false;
  if (data.storyFlags && typeof data.storyFlags === 'object') {
    for (const [k, v] of Object.entries(data.storyFlags)) {
      if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') {
        vm.storyFlags[String(k).slice(0, 64)] = v;
      }
    }
  }
  if (data.counters && typeof data.counters === 'object') {
    for (const [k, v] of Object.entries(data.counters)) {
      if (Number.isFinite(Number(v))) vm.counters[String(k).slice(0, 64)] = Number(v);
    }
  }
  if (Array.isArray(data.firedRunIds)) {
    for (let i = 0; i < data.firedRunIds.length; i++) {
      const id = data.firedRunIds[i];
      if (typeof id === 'string' && id) vm.firedRunIds.add(id.slice(0, 64));
    }
  }
  return true;
}
