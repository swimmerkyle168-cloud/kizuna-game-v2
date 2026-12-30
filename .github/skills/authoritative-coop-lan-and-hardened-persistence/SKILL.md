---
name: authoritative-coop-lan-and-hardened-persistence
description: Build server-authoritative 60 Hz / 30 Hz delta WebSocket LAN rooms (/ws/lan), anti-tamper REST+SSE co-op progression (/api/coop/sessions), and owner-only monotonic-revision Firestore cloud saves.
---

# Authoritative Co-op Networking & Hardened Persistence

> **Canonical Scope:** Owns `src/game/lan_multiplayer_server.mjs`, `src/game/coop_session_manager.mjs`, `src/game/cloud_save.mjs`, `firestore.rules`, `firestore.rules.test.ts`, and LAN diagnostic verification (`scripts/lan_two_machine_proof_harness.mjs`).

## Triggers
- Modifying `/ws/lan` state sync, `/api/coop/sessions`, `firestore.rules`, save migration (`migrateCloudPayloadToV3`), or credential/secret hygiene.

## Core Workflow
1. **Enforce Server Authority & Token Hygiene:** Derive run seed, boss schedule, unlock gates, and `activationTick` strictly server-side; reject `unlockA07`, `bypassProgression`, or `isAdmin` flags with `403`. Store Bearer tokens strictly in memory.
2. **Stream Bandwidth-Bounded Deltas:** Run `60 Hz` authoritative ticks in `src/game/lan_multiplayer_server.mjs` (`WebSocketServer`, `maxPayload: 32768`, `maxRooms: 32`, `maxPlayers: 4`), emit `30 Hz` deltas + `60`-tick keyframes inside `900 px` interest radius (`<= 3` pending, `30 s` grace reconnect).
3. **Harden Monotonic Cloud Saves:** Default-deny `firestore.rules` (forbid `list`, verify `request.auth.uid == userId` + verified email, immutable `ownerId`/`createdAt`, `updatedAt == request.time`, strictly increasing `saveRevision`, payload `<= 900 KB`) paired with `KIZUNA_RECOVERY_SNAPSHOT_V2` local crash flush.

## Non-Duplicated Invariants & Secret Safety
- Never print, hardcode, or echo API keys/secrets (track `firebase-applet-config.json` alerts via `AWAITING_OPERATOR_GATE` until rotated/restricted).
- Never claim physical 2-machine LAN sign-off from loopback harness runs alone (`REL-0B` requires two real hosts).

## Failure Modes & Output Contract
- **Failure Modes:** Full-world JSON floods causing WS jitter; storing Bearer tokens in `localStorage`; trusting client progression flags; weakening `firestore.rules` map validators.
- **Output / Checkpoint Contract:** Report `WS_DELTAS_HZ | AUTH_TESTS | FIRESTORE_RULES_PASS | SECRET_CHECK`, passing `node scripts/lan_two_machine_proof_harness.mjs` and `node --test tests/lan_multiplayer_ws.test.mjs tests/lan_coop_pve_full_sync.test.mjs`.
