# KIZUNA Cloud Backup Security Specification (`security_spec.md`)

## Phase 0: Data Invariants & Threat Model

1. **Zero Runtime Simulation Writes**: Firestore is used exclusively for manual user-triggered Cloud Backup Upload (`setDoc`/`updateDoc`) and Cloud Restore (`getDoc`) on `/users/{userId}/saves/primary`. The 60 FPS gameplay loop never touches the network.
2. **Strict Owner & Email-Verified Gate**: Only `request.auth != null && request.auth.uid == userId && request.auth.token.email_verified == true` may read, create, update, or delete `/users/{userId}/saves/primary`.
3. **Zero PII Isolation**: No `email`, `phone`, `displayName`, or `photoURL` fields are written into Firestore documents or emitted in error telemetry. Only the pseudonymous Firebase `uid` (`ownerId`) is persisted.
4. **Validation Synchronicity**: All `maxLength`, `minLength`, `pattern`, monotonic revision bounds (`saveRevision` `1..10000000`), `backupTimestampMs`, numeric bounds (`stashCount` 0..60, `highestWave` 1..999, `victories` 0..100000), nested `settings`/`stats`/`secrets`/`activeRun` key allowlists (supporting v2 reads and canonical v3 writes), and array bounds (`discoveredItems` <= 250, `stash` <= 60, `stars` 0..2) declared in `firebase-blueprint.json` are enforced identically in `firestore.rules`, `src/game/cloud_save.mjs`, and `src/game/save_codex.mjs`.
5. **Immutable Origin & Monotonic Temporal Integrity**: `ownerId` and `createdAt` cannot change after document creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`; `incoming().saveRevision >= existing().saveRevision`.
6. **Zero List Scraping & Anti-Privilege-Escalation**: `allow list: if false;` on all paths (`primary` is always accessed directly via `getDoc`). Explicit `hasOnly` checks reject any admin, role, permission, or cross-UID fields on root and nested maps.
7. **Non-Destructive Restore & Local Recovery Gate**: Manual restore downloads and validates the cloud candidate against `MASTER_233_ITEMS_CATALOG`, star caps, secret bounds, and owner UID before touching `localStorage`. On any revision or progression diff, `KIZUNA` saves an automatic `KIZUNA_RECOVERY_SNAPSHOT_V2` locally and prompts a confirmation modal.

## The 16 Required Release-Gate Verification Cases

1. **Unauthenticated Read Denied** -> `PERMISSION_DENIED`.
2. **Unauthenticated Write Denied** -> `PERMISSION_DENIED`.
3. **Authenticated User A Read/Write Own Save Allowed** -> `ALLOW`.
4. **Cross-Account Read (User B -> User A Save) Denied** -> `PERMISSION_DENIED`.
5. **Cross-Account Overwrite (User B -> User A Save) Denied** -> `PERMISSION_DENIED`.
6. **Cross-Account Delete (User B -> User A Save) Denied** -> `PERMISSION_DENIED`.
7. **Unauthorized Collection Access (`/admin`, `/globals`, non-primary `saveId`) Denied** -> `PERMISSION_DENIED`.
8. **Unauthorized Field Injection (`isAdmin`, `role`, `permissions`) Denied** -> `PERMISSION_DENIED`.
9. **Invalid Type Injection (string `highestWave` / string `payload`) Denied** -> `PERMISSION_DENIED`.
10. **Oversized Payload / Overflow (`stash` > 60 or `discoveredItems` > 250) Denied** -> `PERMISSION_DENIED`.
11. **Invalid Schema Version (`schemaVersion: 99` / `version: 1`) Denied** -> `PERMISSION_DENIED`.
12. **Modified Ownership / Immutable `createdAt` / Stale Revision Downgrade Denied** -> `PERMISSION_DENIED`.
13. **Malformed Backup Payload Missing Required Keys Denied** -> `PERMISSION_DENIED`.
14. **Valid Backup Payload Upload Allowed** -> `ALLOW` (and enforces zero-PII + `<= 900KB`).
15. **Valid Cloud Restore Flow Allowed** -> Preserves valid stash/stars/NG/secrets cleanly after validation.
16. **Corrupted Cloud Restore Rejection Preserves Local Save** -> Client `validateAndRepairRestoredSave` aborts cleanly without mutating `KIZUNA_PLAYABLE_SAVE_V2`.
