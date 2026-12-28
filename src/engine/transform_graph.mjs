/**
 * Pure Zero-Allocation Parent-Child Transform Hierarchy Graph
 *
 * Uses flat typed arrays (Int32Array / Float32Array) to propagate world (wx, wy, wz),
 * facing yaw angle, and uniform/non-uniform scale from parent roots down to attached
 * child sockets (e.g. weapon socket, hurtbox origin, light emitter, shadow caster, vfx anchor).
 *
 * Game-agnostic, zero external imports, zero hot-loop heap allocations.
 */

export const TRANSFORM_SOCKET_KIND = Object.freeze({
  ROOT: 0,
  WEAPON: 1,
  HURTBOX: 2,
  LIGHT_EMITTER: 3,
  SHADOW_CASTER: 4,
  VFX_ANCHOR: 5,
  CUSTOM: 6,
});

/**
 * Allocates a fixed-capacity flat typed-array transform hierarchy graph.
 * Parent indices must be strictly less than child indices (topological order)
 * OR `updateWorldTransforms` automatically handles arbitrary parent order via
 * dirty flag resolution using a preallocated stack.
 */
export function createTransformGraph(capacity = 256) {
  const cap = Math.max(8, capacity | 0);
  const parent = new Int32Array(cap);
  parent.fill(-1);

  return {
    capacity: cap,
    count: 0,
    parent,
    active: new Uint8Array(cap),
    kind: new Uint8Array(cap),

    // Local transforms (relative to parent)
    lx: new Float32Array(cap),
    ly: new Float32Array(cap),
    lz: new Float32Array(cap),
    lyaw: new Float32Array(cap),
    lsx: new Float32Array(cap),
    lsy: new Float32Array(cap),
    lsz: new Float32Array(cap),

    // Computed world transforms
    wx: new Float32Array(cap),
    wy: new Float32Array(cap),
    wz: new Float32Array(cap),
    wyaw: new Float32Array(cap),
    wsx: new Float32Array(cap),
    wsy: new Float32Array(cap),
    wsz: new Float32Array(cap),

    // Reusable scratch buffer for topological/arbitrary-order propagation (0 allocs)
    visited: new Uint8Array(cap),
    stack: new Int32Array(cap),
    readOut: { wx: 0, wy: 0, wz: 0, yaw: 0, sx: 1, sy: 1, sz: 1 },
  };
}

/**
 * Resets node count and flags in O(n) with zero allocations.
 */
export function resetTransformGraph(graph) {
  if (!graph) return graph;
  const n = graph.count;
  if (n > 0) {
    graph.parent.fill(-1, 0, n);
    graph.active.fill(0, 0, n);
    graph.kind.fill(0, 0, n);
  }
  graph.count = 0;
  return graph;
}

/**
 * Adds a node to the transform graph and returns its integer handle (-1 if full).
 */
export function addTransformNode(
  graph,
  parentIndex = -1,
  kind = TRANSFORM_SOCKET_KIND.ROOT,
  x = 0,
  y = 0,
  z = 0,
  yaw = 0,
  sx = 1,
  sy = sx,
  sz = sx
) {
  if (!graph || graph.count >= graph.capacity) return -1;
  const idx = graph.count++;
  const pIdx = parentIndex >= 0 && parentIndex < idx ? parentIndex | 0 : -1;
  graph.parent[idx] = pIdx;
  graph.active[idx] = 1;
  graph.kind[idx] = kind & 0xff;

  graph.lx[idx] = x;
  graph.ly[idx] = y;
  graph.lz[idx] = z;
  graph.lyaw[idx] = yaw;
  graph.lsx[idx] = sx;
  graph.lsy[idx] = sy;
  graph.lsz[idx] = sz;

  graph.wx[idx] = x;
  graph.wy[idx] = y;
  graph.wz[idx] = z;
  graph.wyaw[idx] = yaw;
  graph.wsx[idx] = sx;
  graph.wsy[idx] = sy;
  graph.wsz[idx] = sz;
  return idx;
}

/**
 * Sets local position, facing yaw (radians), and scale on an existing node handle.
 */
export function setLocalTransform(graph, idx, x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) {
  if (!graph || idx < 0 || idx >= graph.count) return;
  graph.lx[idx] = x;
  graph.ly[idx] = y;
  graph.lz[idx] = z;
  graph.lyaw[idx] = yaw;
  graph.lsx[idx] = sx;
  graph.lsy[idx] = sy;
  graph.lsz[idx] = sz;
}

/**
 * Sets only local (x, y, z) position.
 */
export function setLocalPosition(graph, idx, x, y, z) {
  if (!graph || idx < 0 || idx >= graph.count) return;
  graph.lx[idx] = x;
  graph.ly[idx] = y;
  graph.lz[idx] = z;
}

/**
 * Sets only local facing yaw (radians).
 */
export function setLocalYaw(graph, idx, yaw) {
  if (!graph || idx < 0 || idx >= graph.count) return;
  graph.lyaw[idx] = yaw;
}

/**
 * Propagates parent -> child world transforms in-place across all active nodes.
 * Zero heap allocations. Supports both topological order (fast path) and
 * out-of-order parent links safely via preallocated stack.
 */
export function updateWorldTransforms(graph) {
  if (!graph) return graph;
  const n = graph.count;
  if (n === 0) return graph;

  const {
    parent, active, visited, stack,
    lx, ly, lz, lyaw, lsx, lsy, lsz,
    wx, wy, wz, wyaw, wsx, wsy, wsz,
  } = graph;

  visited.fill(0, 0, n);

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    if (!active[i]) {
      visited[i] = 1;
      continue;
    }

    // Walk ancestors iteratively using preallocated Int32Array stack
    let sp = 0;
    let cur = i;
    while (cur >= 0 && cur < n && !visited[cur]) {
      stack[sp++] = cur;
      const p = parent[cur];
      if (p < 0 || p >= n || visited[p]) break;
      cur = p;
    }

    while (sp > 0) {
      const idx = stack[--sp];
      const p = parent[idx];
      if (p < 0 || p >= n) {
        wx[idx] = lx[idx];
        wy[idx] = ly[idx];
        wz[idx] = lz[idx];
        wyaw[idx] = lyaw[idx];
        wsx[idx] = lsx[idx];
        wsy[idx] = lsy[idx];
        wsz[idx] = lsz[idx];
      } else {
        const pyaw = wyaw[p];
        const c = Math.cos(pyaw);
        const s = Math.sin(pyaw);
        const rx = lx[idx] * wsx[p];
        const ry = ly[idx] * wsy[p];
        const rz = lz[idx] * wsz[p];
        wx[idx] = wx[p] + (rx * c - ry * s);
        wy[idx] = wy[p] + (rx * s + ry * c);
        wz[idx] = wz[p] + rz;
        wyaw[idx] = pyaw + lyaw[idx];
        wsx[idx] = wsx[p] * lsx[idx];
        wsy[idx] = wsy[p] * lsy[idx];
        wsz[idx] = wsz[p] * lsz[idx];
      }
      visited[idx] = 1;
    }
  }
  return graph;
}

/**
 * Copies the computed world transform of `idx` into `out` (or internal `graph.readOut`)
 * with zero allocations.
 */
export function getWorldTransform(graph, idx, out = null) {
  const dst = out || graph.readOut;
  if (!graph || idx < 0 || idx >= graph.count) {
    dst.wx = 0; dst.wy = 0; dst.wz = 0;
    dst.yaw = 0; dst.sx = 1; dst.sy = 1; dst.sz = 1;
    return dst;
  }
  dst.wx = graph.wx[idx];
  dst.wy = graph.wy[idx];
  dst.wz = graph.wz[idx];
  dst.yaw = graph.wyaw[idx];
  dst.sx = graph.wsx[idx];
  dst.sy = graph.wsy[idx];
  dst.sz = graph.wsz[idx];
  return dst;
}
