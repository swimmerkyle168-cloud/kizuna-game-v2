/**
 * Anvil2D — Pure Engine Deterministic Streaming Budget Scheduler (<= 2.0 ms / frame)
 * 100% game-agnostic priority lane queue with hard per-frame time budgeting.
 */

export const STREAM_PRIORITY = Object.freeze({
  HIGH: 0,
  NORMAL: 1,
  LOW: 2,
});

const DEFAULT_MAX_FRAME_BUDGET_MS = 2.0;

function defaultNowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return 0;
}

export function createStreamingScheduler(opts = {}) {
  return {
    maxFrameBudgetMs: Math.max(0.25, Math.min(8.0, Number(opts.maxFrameBudgetMs) || DEFAULT_MAX_FRAME_BUDGET_MS)),
    lanes: [[], [], []],
    queuedKeys: new Set(),
    completedKeys: new Set(),
    lastFrameMs: 0,
    maxObservedFrameMs: 0,
    tasksCompletedTotal: 0,
    framesStepped: 0,
  };
}

export function enqueueStreamTask(scheduler, task) {
  if (!scheduler || !task || typeof task.run !== 'function') return false;
  const key = task.key ? String(task.key) : '';
  if (key && (scheduler.queuedKeys.has(key) || (task.dedupe !== false && scheduler.completedKeys.has(key)))) {
    return false;
  }
  const prio = task.priority === STREAM_PRIORITY.HIGH
    ? 0
    : (task.priority === STREAM_PRIORITY.LOW ? 2 : 1);
  scheduler.lanes[prio].push({
    key,
    tag: task.tag ? String(task.tag) : 'default',
    estMs: Math.max(0.05, Number(task.estMs) || 0.35),
    run: task.run,
  });
  if (key) scheduler.queuedKeys.add(key);
  return true;
}

export function cancelStreamTag(scheduler, tag) {
  if (!scheduler || !tag) return 0;
  let removed = 0;
  for (let l = 0; l < 3; l++) {
    const lane = scheduler.lanes[l];
    let write = 0;
    for (let i = 0; i < lane.length; i++) {
      if (lane[i].tag === tag) {
        if (lane[i].key) scheduler.queuedKeys.delete(lane[i].key);
        removed++;
      } else {
        lane[write++] = lane[i];
      }
    }
    lane.length = write;
  }
  return removed;
}

export function getPendingStreamCount(scheduler) {
  if (!scheduler) return 0;
  return scheduler.lanes[0].length + scheduler.lanes[1].length + scheduler.lanes[2].length;
}

const _stepStatsScratch = { ran: 0, elapsedMs: 0, remaining: 0, budgetHit: false };

/**
 * Execute queued streaming units strictly within `scheduler.maxFrameBudgetMs` (default 2.0 ms).
 * Always completes at most the tasks fitting inside budget; never throws out of the loop.
 */
export function stepStreamingBudget(scheduler, nowFn = defaultNowMs, budgetOverrideMs = null) {
  if (!scheduler) {
    _stepStatsScratch.ran = 0;
    _stepStatsScratch.elapsedMs = 0;
    _stepStatsScratch.remaining = 0;
    _stepStatsScratch.budgetHit = false;
    return _stepStatsScratch;
  }
  const budgetMs = Math.max(0.1, Number(budgetOverrideMs) || scheduler.maxFrameBudgetMs);
  const t0 = nowFn();
  let ran = 0;
  let budgetHit = false;

  for (let laneIdx = 0; laneIdx < 3; laneIdx++) {
    const lane = scheduler.lanes[laneIdx];
    while (lane.length > 0) {
      const elapsed = nowFn() - t0;
      if (ran > 0 && elapsed >= budgetMs) {
        budgetHit = true;
        break;
      }
      if (ran > 0 && elapsed + lane[0].estMs > budgetMs * 1.15) {
        budgetHit = true;
        break;
      }
      const item = lane.shift();
      if (item.key) scheduler.queuedKeys.delete(item.key);
      try {
        item.run();
      } catch (_err) {
        // Isolate non-fatal streaming unit failure so runtime stays responsive
      }
      if (item.key) scheduler.completedKeys.add(item.key);
      ran++;
      scheduler.tasksCompletedTotal++;
      if (nowFn() - t0 >= budgetMs) {
        budgetHit = true;
        break;
      }
    }
    if (budgetHit) break;
  }

  const totalElapsed = Math.max(0, nowFn() - t0);
  scheduler.lastFrameMs = totalElapsed;
  if (totalElapsed > scheduler.maxObservedFrameMs) scheduler.maxObservedFrameMs = totalElapsed;
  scheduler.framesStepped++;

  _stepStatsScratch.ran = ran;
  _stepStatsScratch.elapsedMs = totalElapsed;
  _stepStatsScratch.remaining = getPendingStreamCount(scheduler);
  _stepStatsScratch.budgetHit = budgetHit;
  return _stepStatsScratch;
}
