# KIZUNA — Security, LAN, Save & Platform Readiness QA

- **Date:** 2026-12-20
- **Standards Verified:** `securecoder-persona` baseline safeguards + `tests/cmp01_cmp02_security_and_baseline.test.mjs` + `tests/lan_multiplayer_ws.test.mjs` + `tests/lan_coop_pve_full_sync.test.mjs`

---

## 1. Server & HTTP Hardening (`server.js`)

- **Production Route Isolation:** When `NODE_ENV=production`, `/sandbox`, `/forge`, `/review`, `/api/forge/characters`, `/api/pipeline/*`, and `/api/workspace/write-file` are blocked with HTTP `403`.
- **Write Endpoint Guards:** `requireDevStudioWriteAccess` validates timing-safe Bearer/custom header tokens or loopback origin, plus `KIZUNA_DISABLE_DEV_WRITES=1` emergency kill switch.
- **Path Confinement & Restricted Paths:** `safeResolveWorkspacePath()` and `resolveCustomModelPath()` enforce `path.resolve(...) + path.sep` confinement inside allowed directories; `.env*`, `.git`, `.aistudio`, `server.js`, `package.json`, `firestore.rules`, `tests/`, and `scripts/` are explicitly blocked (`403`).
- **Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `x-powered-by` disabled, and explicit `Content-Security-Policy` compatible with AI Studio iframe embedding.

## 2. Cloud Save & Local Storage Hardening (`src/game/cloud_save.mjs` + `firestore.rules`)

- **Prototype-Pollution Scrubbing:** `compactObjectKeys()`, `compactStashItem()`, `migrateCloudPayloadToV3()`, and `bestiary` copy skip `__proto__`, `constructor`, and `prototype` keys explicitly.
- **Schema Allowlists:** `keybinds` strictly sanitized against allowed action names (`up/down/left/right/dash/signature/interact/pause/codex`) and safe keycode regex (`1..24` chars); `signsCollected` filtered against `VALID_SIGN_ID_SET`; numeric stats clamped via `Number.isFinite` and synced with `firestore.rules`.
- **Deployed Rules Status:** `eslint` checks pass on `firestore.rules` and rules were deployed to the configured Firestore project (`CMP-02`); standalone JVM Firestore Emulator suite (`tests:firestore:emulator`) requires external Java runtime (Runbook D).

## 3. LAN Co-op WebSocket Hardening (`src/game/lan_multiplayer_server.mjs`)

- **Payload & Memory Caps:** WebSocket server enforces `maxPayload: 32 * 1024` bytes plus an explicit `32 KB` message rejection (`PACKET_TOO_LARGE`) and `maxRooms = 32` cap (`SERVER_ROOMS_FULL`).
- **Object & Input Validation:** Rejects arrays and objects containing `__proto__`/`constructor`/`prototype` keys (`hasForbiddenKeys`); clamps movement vectors `[-1, 1]`, aim coordinates `[-8192, 8192]`, `ngPlusLevel` `[0, 99]`, and finite monotonic input `seq`.
- **Server-Authoritative Co-op PvE:** `CoopPveSessionManager` rejects client progression/unlock tampering (`CLIENT_PROGRESSION_TAMPER_REJECTED`), enforces host-only encounter/loot triggers, validates projectile finiteness (`validateFiniteProjectile`), and preserves Track B (`Single-Player v1.0 default`).

## 4. Platform Scaffolds Delivered

- **Steam / Desktop:** `release/electron_config_blueprint.json`, `release/steam_electron_blueprint.json`, and `docs/STEAM_PACKAGING_RUNBOOK.md` (with `480` Spacewar sandbox placeholder clearly flagged).
- **Mobile / PWA:** `public/manifest.webmanifest` and `docs/MOBILE_TOUCH_AND_PWA_SPEC.md`.
