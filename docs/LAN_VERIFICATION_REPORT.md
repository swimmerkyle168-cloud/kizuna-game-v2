# KIZUNA — 4-Player Host-Authoritative WebSocket LAN Verification Report

- **Date:** 2026-12-19
- **Protocol:** `LanMultiplayerHub` (`ws://127.0.0.1:<port>/ws/lan`) + 4 real `LanCoopClient` sockets (`ws`)
- **Interest Radius (`LAN_INTEREST_RADIUS_PX`):** `900 px`
- **Keyframe Interval (`LAN_FULL_KEYFRAME_EVERY_SNAPS`):** Every `60` snapshots

---

## 1. 621-Tick 4-Player Loopback WebSocket Soak Results

| Metric | Measured Value | Target / Gate |
| --- | ---: | --- |
| Simulated Server Ticks | `621` | `>= 600` |
| Connected Players | `4` (`Host1`, `Ally2`, `Ally3`, `Ally4`) | `2–4` |
| Mid-Match Disconnect & Bearer Reconnect | `reconnected: true` (`Ally3` token resync) | Pass |
| Host vs Ally 2 Shared Hash Ticks / Mismatches | `120` compared / **`0` mismatches** | `0` desyncs |
| Host vs Ally 4 Shared Hash Ticks / Mismatches | `120` compared / **`0` mismatches** | `0` desyncs |
| Host vs Reconnected Ally 3 Hash Ticks / Mismatches | `120` compared / **`0` mismatches** | `0` desyncs |
| Projectiles Total / Within 900px Interest Radius | `30` total / `12` visible (`40%` culled view) | Spatial culling active |
| Total Snapshots Sent | `1,212` | — |
| Raw Snapshot Bytes vs Delta Wire Bytes | `1,384,856 B` raw → `385,422 B` wire | **`-72.17%` bandwidth reduction** |

---

## 2. Protocol Guarantees Verified Under Live WebSockets

1. **Structural Delta Reconstruction (`computeDeltaSnapshot` / `applyDeltaSnapshot`):** Reconstructs exact per-tick player positions, boss HP/state, and projectile counts cleanly across `1,212` live WebSocket messages without a single FNV-1a `stateHash` mismatch (`0 / 360` total pair checks).
2. **Reconnect Keyframe Reset:** When `Ally3` disconnected at round 40 and rejoined via Bearer `playerToken` at round 55, the host issued a full `snap` keyframe before resuming `delta` frames, converging cleanly to identical `stateHash` (`0 / 120` mismatches).
3. **Slow-Machine Snapshot Coalescing & Unchanged RNG Purity:** Host never stalls the simulation loop waiting on slow client ACKs; solo gameplay (`solo` mode) opens zero WebSockets and carries zero LAN overhead.

---

## 3. Explicitly Unverified (Physical Network Scope)

- **Physical Two-Machine Wi-Fi / LAN Playtest:** **UNVERIFIED** — measurements above were captured over `127.0.0.1` loopback sockets across 4 real `ws` clients; real cross-host Wi-Fi jitter, packet loss, and NAT/firewall discovery between separate PCs require physical multi-machine testing.
