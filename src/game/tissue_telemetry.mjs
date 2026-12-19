/**
 * Lightweight local-first Tissue Test session telemetry ring buffer.
 * Zero network calls, zero hot-loop GC pressure, zero visible player UI.
 */

export const MAX_TISSUE_EVENTS = 2000;
export const STUCK_THRESHOLD_MS = 15000;

export function createTissueTelemetry(nowFn = () => Date.now()) {
  const startedAtMs = nowFn();
  const events = [];
  let lastProgressAtMs = startedAtMs;
  let stuckReportedForCurrentPause = false;
  const counters = {
    wavesStarted: 0,
    wavesCleared: 0,
    elitesSlain: 0,
    bossesSpawned: 0,
    bossesSlain: 0,
    damageTakenEvents: 0,
    deaths: 0,
    lootDropped: 0,
    lootTaken: 0,
    lootSold: 0,
    shopVisits: 0,
    shopBuys: 0,
    stuckPoints: 0,
    formsAwakened: 0,
  };

  function record(type, data = null) {
    const ts = nowFn();
    if (events.length >= MAX_TISSUE_EVENTS) {
      events.shift();
    }
    const entry = {
      tMs: Math.max(0, ts - startedAtMs),
      type,
      ...(data && typeof data === 'object' ? { data } : {}),
    };
    events.push(entry);

    if (type === 'wave_start') counters.wavesStarted++;
    else if (type === 'wave_clear') counters.wavesCleared++;
    else if (type === 'elite_kill') counters.elitesSlain++;
    else if (type === 'boss_spawn') counters.bossesSpawned++;
    else if (type === 'boss_kill') counters.bossesSlain++;
    else if (type === 'player_damage') counters.damageTakenEvents++;
    else if (type === 'player_death') counters.deaths++;
    else if (type === 'loot_drop') counters.lootDropped++;
    else if (type === 'loot_taken') counters.lootTaken++;
    else if (type === 'loot_sold') counters.lootSold++;
    else if (type === 'shop_open') counters.shopVisits++;
    else if (type === 'shop_buy') counters.shopBuys++;
    else if (type === 'stuck_point') counters.stuckPoints++;
    else if (type === 'set_form_awakened') counters.formsAwakened++;

    if (type !== 'stuck_point') {
      lastProgressAtMs = ts;
      stuckReportedForCurrentPause = false;
    }
    return entry;
  }

  function markPlayerActivity() {
    lastProgressAtMs = nowFn();
    stuckReportedForCurrentPause = false;
  }

  function checkStuck(context = null) {
    const ts = nowFn();
    const idleMs = ts - lastProgressAtMs;
    if (!stuckReportedForCurrentPause && idleMs >= STUCK_THRESHOLD_MS) {
      stuckReportedForCurrentPause = true;
      return record('stuck_point', { idleMs, ...(context || {}) });
    }
    return null;
  }

  function getSummary() {
    return {
      startedAtMs,
      durationMs: Math.max(0, nowFn() - startedAtMs),
      eventCount: events.length,
      counters: { ...counters },
    };
  }

  function exportJson() {
    return JSON.stringify({
      schema: 'kizuna_tissue_session_v1',
      summary: getSummary(),
      events,
    }, null, 2);
  }

  return {
    record,
    markPlayerActivity,
    checkStuck,
    getSummary,
    getEvents: () => events.slice(),
    exportJson,
  };
}
