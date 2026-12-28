---
name: authoritative-coop-lan-and-hardened-persistence
description: Build server-authoritative WebSocket LAN rooms (60 Hz sim / 30 Hz delta snapshots / interest culling), anti-tamper REST+SSE co-op progression sessions, and owner-only monotonic-revision Firestore cloud saves. Use when adding multiplayer or cloud persistence to browser games.
---

# Authoritative Co-op Networking & Hardened Cloud Persistence

## Trigger Conditions
- Adding low-latency co-op multiplayer (LAN WebSocket or REST+SSE progression sync) without trusting client progression flags.
- Persisting player saves to Firebase Firestore with strict schema validation, size ceilings, and rollback/tamper resistance.

## Core Architectural Rules & Contracts
1. **Server Owns Progression & RNG Authority:** The server generates the run seed, boss schedule, attack unlock eligibility, and selected boss attack (`activationTick = clientTick + 6`). Reject forbidden client flags (`unlockA07`, `bypassProgression`, `isAdmin`, `role`, etc.) with HTTP `403`.
2. **Bandwidth-Bounded LAN Streaming:** Simulate at `60 Hz`, broadcast delta-compressed snapshots at `30 Hz` with periodic full keyframes (every `60` snapshots), cull entities outside an interest radius (`900 px`), cap WebSocket payload (`32 KB`), limit pending snapshots (`max 3`), and support a `30 s` reconnect grace window.
3. **In-Memory Session Tokens:** Store co-op session Bearer tokens strictly in memory (never `localStorage`) and transmit only via `Authorization: Bearer` headers.
4. **Default-Deny Monotonic Cloud Saves:** Firestore rules MUST default-deny all unspecified paths, forbid collection `list`, require verified-email ownership (`request.auth.uid == userId`), enforce immutable `ownerId`/`createdAt`, require `updatedAt == request.time`, require strictly increasing `saveRevision`, and cap payload size (`<= 900 KB`) with versioned migration (`migrateCloudPayloadToV3`).

## Step-by-Step Implementation Blueprint
1. **WebSocket LAN Hub (`lan_multiplayer_server.mjs`):**
   - Attach `WebSocketServer({ noServer: true, maxPayload: 32768 })` on `/ws/lan`.
   - Cap active rooms (`32`) and players per room (`4`); run fixed 60 Hz ticks and emit `computeDeltaSnapshot(prev, next)` at 30 Hz with full keyframes every 60 ticks.
2. **Co-op Progression Manager (`coop_session_manager.mjs`):**
   - Expose `/api/coop/sessions` (`create`, `join`, `get`, `encounter`, `attack`, `ngplus`, and SSE `/events` with 20 s keepalive pings).
   - Prune idle sessions after 30 minutes (`idleTtlMs`) and bound total concurrent sessions (`64`).
3. **Cloud Save + Security Rules (`cloud_save.mjs`, `firestore.rules`):**
   - Store one document per user at `/users/{userId}/saves/primary`.
   - Write modular rule helpers (`isValidSettingsMap`, `isValidStatsMap`, `isValidSecretsMap`, `isValidActiveRun`, `isValidSavePayloadMap`) validating every key, type, and range, and cover allow/deny cases in `firestore.rules.test.ts` with `@firebase/rules-unit-testing`.

## Anti-Patterns & Pitfalls Solved
- **Sending full world JSON every tick over WebSocket:** Saturates bandwidth and causes jitter; 30 Hz delta snapshots with interest-radius culling and periodic keyframes cut payload size dramatically.
- **Allowing clients to request arbitrary boss attacks or write unvalidated JSON blobs to Firestore:** Enables trivial progression bypasses and storage abuse; validate both server-side and in security rules.
- **Losing player progress on tab crash:** Pair cloud saves with a local `KIZUNA_RECOVERY_SNAPSHOT_V2` snapshot flushed on lifecycle events.
