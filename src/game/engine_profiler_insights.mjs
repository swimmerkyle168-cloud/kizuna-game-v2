/**
 * KIZUNA Unified Frame Profiler & Animation Insights Service
 *
 * Extends KIZUNA's existing createFrameProfiler (src/engine/anvil2d_core.mjs)
 * with Unity-style frame-budget telemetry and Unreal-style Animation Insights
 * circular trace buffers — zero duplicate engines, zero per-frame allocations
 * in hot loops, and pure Canvas2D HUD rendering (zero canvas filters, shadows, or gradients).
 */

import { createFrameProfiler } from '../engine/anvil2d_core.mjs';

export const FRAME_BUDGET_60HZ_MS = 16.667;
export const DEFAULT_PROFILER_WINDOW = 120;
export const DEFAULT_INSIGHTS_CAPACITY = 64;

function createEmptyInsightSlot() {
  return {
    tick: 0,
    entityId: '',
    entityKind: '',
    animState: 'IDLE',
    frame: 0,
    duration: 1,
    phase: 'idle',
    notifiesFired: '',
    visualHitstopFrames: 0,
    weaponClass: '',
    gripX: 0,
    gripY: 0,
    tipX: 0,
    tipY: 0,
    springDispX: 0,
    springDispY: 0,
    contactVerdict: 'CLEAR',
    evalUs: 0,
    cacheHit: true,
    valid: false,
  };
}

function computePercentile(sortedBuf, len, pct) {
  if (len <= 0) return 0;
  const idx = Math.min(len - 1, Math.max(0, Math.ceil((len - 1) * pct)));
  return sortedBuf[idx];
}

/**
 * Create a shared, fixed-memory Frame Profiler & Animation Insights controller.
 * Disabled by default for zero gameplay HUD clutter; recording stays lightweight
 * and allocation-free.
 */
export function createEngineProfilerInsights({
  windowSize = DEFAULT_PROFILER_WINDOW,
  traceCapacity = DEFAULT_INSIGHTS_CAPACITY,
  enabled = false,
} = {}) {
  const cap = Math.max(16, Math.min(600, Math.floor(Number(windowSize) || DEFAULT_PROFILER_WINDOW)));
  const traceCap = Math.max(8, Math.min(256, Math.floor(Number(traceCapacity) || DEFAULT_INSIGHTS_CAPACITY)));
  const baseProfiler = createFrameProfiler(cap);

  // Pre-allocated typed ring buffers (zero GC churn)
  const totalRing = new Float32Array(cap);
  const simRing = new Float32Array(cap);
  const renderRing = new Float32Array(cap);
  const fxRing = new Float32Array(cap);
  const uiRing = new Float32Array(cap);
  const netRing = new Float32Array(cap);
  const sortScratch = new Float32Array(cap);

  let ringCursor = 0;
  let ringCount = 0;
  let overBudgetFrames = 0;
  let isEnabled = Boolean(enabled);

  // Live snapshot counters updated in-place
  const counters = {
    tick: 0,
    activeEnemies: 0,
    activeProjectiles: 0,
    rejectedProjectiles: 0,
    cachedBitmaps: 0,
    maxBitmaps: 128,
    currentBitmapBytes: 0,
    maxBitmapBytes: 48 * 1024 * 1024,
    pendingRasterJobs: 0,
    bossPacksLoaded: 0,
    maxBossPacks: 3,
  };

  // Pre-allocated monomorphic Animation Insights circular trace buffer
  const traceRing = new Array(traceCap);
  for (let i = 0; i < traceCap; i++) {
    traceRing[i] = createEmptyInsightSlot();
  }
  let traceCursor = 0;
  let traceCount = 0;

  function recordFrame(sample = {}, meta = null) {
    const sim = Number(sample.sim) || 0;
    const render = Number(sample.render) || 0;
    const fx = Number(sample.fx) || 0;
    const ui = Number(sample.ui) || 0;
    const network = Number(sample.network) || 0;
    const total = sim + render + fx + ui + network;

    baseProfiler.record({ sim, render, fx, ui, network });
    totalRing[ringCursor] = total;
    simRing[ringCursor] = sim;
    renderRing[ringCursor] = render;
    fxRing[ringCursor] = fx;
    uiRing[ringCursor] = ui;
    netRing[ringCursor] = network;
    if (total > FRAME_BUDGET_60HZ_MS) overBudgetFrames++;
    ringCursor = (ringCursor + 1) % cap;
    if (ringCount < cap) ringCount++;

    if (meta) {
      if (Number.isFinite(meta.tick)) counters.tick = meta.tick;
      if (Number.isFinite(meta.activeEnemies)) counters.activeEnemies = meta.activeEnemies;
      if (Number.isFinite(meta.activeProjectiles)) counters.activeProjectiles = meta.activeProjectiles;
      if (Number.isFinite(meta.rejectedProjectiles)) counters.rejectedProjectiles = meta.rejectedProjectiles;
      if (Number.isFinite(meta.cachedBitmaps)) counters.cachedBitmaps = meta.cachedBitmaps;
      if (Number.isFinite(meta.maxBitmaps)) counters.maxBitmaps = meta.maxBitmaps;
      if (Number.isFinite(meta.currentBitmapBytes)) counters.currentBitmapBytes = meta.currentBitmapBytes;
      if (Number.isFinite(meta.maxBitmapBytes)) counters.maxBitmapBytes = meta.maxBitmapBytes;
      if (Number.isFinite(meta.pendingRasterJobs)) counters.pendingRasterJobs = meta.pendingRasterJobs;
      if (Number.isFinite(meta.bossPacksLoaded)) counters.bossPacksLoaded = meta.bossPacksLoaded;
      if (Number.isFinite(meta.maxBossPacks)) counters.maxBossPacks = meta.maxBossPacks;
    }
  }

  function recordAnimInsight(entry = {}) {
    const slot = traceRing[traceCursor];
    slot.tick = Number(entry.tick) || counters.tick || 0;
    slot.entityId = String(entry.entityId || 'unknown');
    slot.entityKind = String(entry.entityKind || 'entity');
    slot.animState = String(entry.animState || 'IDLE');
    slot.frame = Number(entry.frame) || 0;
    slot.duration = Math.max(1, Number(entry.duration) || 1);
    slot.phase = String(entry.phase || 'idle');
    slot.notifiesFired = Array.isArray(entry.notifiesFired)
      ? entry.notifiesFired.join(',')
      : String(entry.notifiesFired || '');
    slot.visualHitstopFrames = Number(entry.visualHitstopFrames) || 0;
    slot.weaponClass = String(entry.weaponClass || '');
    slot.gripX = Number(entry.gripX) || 0;
    slot.gripY = Number(entry.gripY) || 0;
    slot.tipX = Number(entry.tipX) || 0;
    slot.tipY = Number(entry.tipY) || 0;
    slot.springDispX = Number(entry.springDispX) || 0;
    slot.springDispY = Number(entry.springDispY) || 0;
    slot.contactVerdict = String(entry.contactVerdict || 'CLEAR');
    slot.evalUs = Number(entry.evalUs) || 0;
    slot.cacheHit = entry.cacheHit !== false;
    slot.valid = true;

    traceCursor = (traceCursor + 1) % traceCap;
    if (traceCount < traceCap) traceCount++;
    return slot;
  }

  function getSummary() {
    const base = baseProfiler.summary();
    const n = ringCount;
    for (let i = 0; i < n; i++) {
      sortScratch[i] = totalRing[i];
    }
    const view = sortScratch.subarray(0, n);
    view.sort();
    const p50Ms = Number(computePercentile(view, n, 0.5).toFixed(3));
    const p95Ms = Number(computePercentile(view, n, 0.95).toFixed(3));
    const p99Ms = Number(computePercentile(view, n, 0.99).toFixed(3));

    let bottleneckStage = 'sim';
    let bottleneckMs = base.sim.avgMs;
    const stages = [
      ['render', base.render.avgMs],
      ['fx', base.fx.avgMs],
      ['ui', base.ui.avgMs],
      ['network', base.network.avgMs],
    ];
    for (let i = 0; i < stages.length; i++) {
      if (stages[i][1] > bottleneckMs) {
        bottleneckMs = stages[i][1];
        bottleneckStage = stages[i][0];
      }
    }

    return {
      ...base,
      enabled: isEnabled,
      capacity: cap,
      p50Ms,
      p95Ms,
      p99Ms,
      overBudgetFrames,
      bottleneckStage,
      bottleneckMs,
      counters: { ...counters },
      traceCount,
      traceCapacity: traceCap,
    };
  }

  function getRecentInsights(limit = 6) {
    const out = [];
    const maxItems = Math.min(traceCount, Math.max(1, Math.floor(limit)));
    for (let i = 0; i < maxItems; i++) {
      const idx = (traceCursor - 1 - i + traceCap) % traceCap;
      const slot = traceRing[idx];
      if (slot && slot.valid) out.push({ ...slot });
    }
    return out;
  }

  function getHistoryBuffers() {
    return {
      cap,
      count: ringCount,
      cursor: ringCursor,
      total: totalRing,
      sim: simRing,
      render: renderRing,
      fx: fxRing,
      ui: uiRing,
      network: netRing,
      counters,
    };
  }

  return {
    get enabled() { return isEnabled; },
    setEnabled(next) {
      isEnabled = Boolean(next);
      return isEnabled;
    },
    toggle() {
      isEnabled = !isEnabled;
      return isEnabled;
    },
    recordFrame,
    record: recordFrame,
    recordAnimInsight,
    summary: getSummary,
    getSummary,
    getRecentInsights,
    getHistoryBuffers,
  };
}

/**
 * Pure Canvas2D Profiler & Animation Insights HUD renderer.
 * Strictly zero canvas filters, drop-shadows, or per-frame gradients.
 */
export function drawProfilerHudOverlay(ctx, profilerInsights, opts = {}) {
  if (!ctx || !profilerInsights || !profilerInsights.enabled) return false;
  const summary = profilerInsights.getSummary();
  const hist = profilerInsights.getHistoryBuffers();
  const insights = profilerInsights.getRecentInsights(4);

  const canvasW = Number(opts.canvasWidth) || Number(ctx.canvas?.width) || 1280;
  const panelW = 342;
  const panelH = 196 + insights.length * 14;
  const x = Math.max(10, canvasW - panelW - 14);
  const y = Number.isFinite(opts.y) ? opts.y : 14;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 12, 20, 0.88)';
  ctx.fillRect(x, y, panelW, panelH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, panelW, panelH);

  // Header
  ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f5d073';
  ctx.fillText('KIZUNA PROFILER & ANIMATION INSIGHTS [F3]', x + 10, y + 8);

  const overBudget = summary.p95Ms > FRAME_BUDGET_60HZ_MS;
  ctx.fillStyle = overBudget ? '#f87171' : '#34d399';
  ctx.font = '10.5px "JetBrains Mono", Consolas, monospace';
  ctx.fillText(
    `AVG ${summary.total.avgMs.toFixed(2)}ms · P95 ${summary.p95Ms.toFixed(2)}ms · P99 ${summary.p99Ms.toFixed(2)}ms · >16.7ms: ${summary.overBudgetFrames}`,
    x + 10,
    y + 24,
  );

  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    `SIM ${summary.sim.avgMs.toFixed(2)} · RND ${summary.render.avgMs.toFixed(2)} · STR ${summary.fx.avgMs.toFixed(2)} · UI ${summary.ui.avgMs.toFixed(2)} · TOP: ${summary.bottleneckStage.toUpperCase()}`,
    x + 10,
    y + 39,
  );

  // 60 Hz Sparkline
  const chartX = x + 10;
  const chartY = y + 57;
  const chartW = panelW - 20;
  const chartH = 44;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(chartX, chartY, chartW, chartH);

  // 16.67ms reference line (chart ceiling = 25ms)
  const ceilingMs = 25.0;
  const refY = chartY + chartH - (FRAME_BUDGET_60HZ_MS / ceilingMs) * chartH;
  ctx.strokeStyle = 'rgba(245, 208, 115, 0.55)';
  ctx.beginPath();
  ctx.moveTo(chartX, refY);
  ctx.lineTo(chartX + chartW, refY);
  ctx.stroke();

  const barCount = Math.min(hist.count, 80);
  if (barCount > 0) {
    const barW = chartW / 80;
    for (let i = 0; i < barCount; i++) {
      const idx = (hist.cursor - barCount + i + hist.cap) % hist.cap;
      const ms = hist.total[idx];
      const h = Math.min(chartH, (ms / ceilingMs) * chartH);
      ctx.fillStyle = ms > FRAME_BUDGET_60HZ_MS ? '#f87171' : (ms > 12 ? '#f5d073' : '#34d399');
      ctx.fillRect(chartX + i * barW, chartY + chartH - h, Math.max(1, barW - 0.5), h);
    }
  }

  // Counters & Asset Streaming Budget
  const c = summary.counters;
  const cacheMb = (c.currentBitmapBytes / (1024 * 1024)).toFixed(1);
  const maxCacheMb = (c.maxBitmapBytes / (1024 * 1024)).toFixed(0);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(
    `ACTORS: ${c.activeEnemies} · PROJ: ${c.activeProjectiles} · REJ: ${c.rejectedProjectiles} · TICK: ${c.tick}`,
    x + 10,
    y + 108,
  );
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `CACHE: ${c.cachedBitmaps}/${c.maxBitmaps} bmp · ${cacheMb}/${maxCacheMb} MB · Q:${c.pendingRasterJobs} · BP:${c.bossPacksLoaded}/${c.maxBossPacks}`,
    x + 10,
    y + 123,
  );

  // Divider + Animation Insights Stream
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 141);
  ctx.lineTo(x + panelW - 10, y + 141);
  ctx.stroke();

  ctx.fillStyle = '#f5d073';
  ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('ANIMATION INSIGHTS (LIVE STREAM)', x + 10, y + 147);

  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  if (insights.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Awaiting actor animation frames...', x + 10, y + 164);
  } else {
    for (let i = 0; i < insights.length; i++) {
      const it = insights[i];
      const hitTag = it.visualHitstopFrames > 0 ? ` HS:${it.visualHitstopFrames}` : '';
      const sprTag = (it.springDispX !== 0 || it.springDispY !== 0)
        ? ` SP:(${it.springDispX.toFixed(1)},${it.springDispY.toFixed(1)})`
        : '';
      ctx.fillStyle = it.visualHitstopFrames > 0 ? '#f87171' : '#e2e8f0';
      ctx.fillText(
        `${it.entityId.slice(0, 10)} ${it.animState} F${String(it.frame).padStart(2, '0')} [${it.phase}]${hitTag}${sprTag}`,
        x + 10,
        y + 164 + i * 14,
      );
    }
  }

  ctx.restore();
  return true;
}
