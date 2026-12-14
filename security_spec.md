# KIZUNA Cloud Backup Security Specification (`security_spec.md`)

## Phase 0: Data Invariants & Threat Model

1. **Zero Runtime Simulation Writes**: Firestore is used exclusively for manual user-triggered Cloud Backup Upload (`setDoc`/`updateDoc`) and Cloud Restore (`getDoc`) on `/users/{userId}/saves/primary`. The 60 FPS gameplay loop never touches the network.
2. **Strict Owner & Email-Verified Gate**: Only `request.auth != null && request.auth.uid == userId && request.auth.token.email_verified == true` may read, create, update, or delete `/users/{userId}/saves/primary`.
3. **Zero PII Isolation**: No `email`, `phone`, `displayName`, or `photoURL` fields are written into Firestore documents. Only the pseudonymous Firebase `uid` (`ownerId`) is persisted.
4. **Validation Synchronicity**: All `maxLength`, `minLength`, `pattern`, numeric bounds (`stashCount` 0..60, `highestWave` 1..999, `victories` 0..100000), and array bounds (`discoveredItems` <= 250, `stash` <= 60) declared in `firebase-blueprint.json` are enforced identically in `firestore.rules` AND in `src/game/cloud_save.mjs` before network mutation.
5. **Immutable Origin & Temporal Integrity**: `ownerId` and `createdAt` cannot change after document creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. **Zero List Scraping**: `allow list: if false;` on all paths (`primary` is always accessed directly via `getDoc`).

## The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Read/Write**: `request.auth == null` reading or writing `/users/u1/saves/primary` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read/Write**: Signed-in user `u2` reading or writing `/users/u1/saves/primary` -> `PERMISSION_DENIED`.
3. **Unverified Email Token**: Signed-in user `u1` with `email_verified: false` writing `/users/u1/saves/primary` -> `PERMISSION_DENIED`.
4. **Identity Spoofing (`ownerId` Mismatch)**: User `u1` creating `/users/u1/saves/primary` with `ownerId: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User `u1` creating or updating with extra key `isAdmin: true` or `role: "admin"` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
6. **Path Poisoning (`userId` / `saveId`)**: Injecting `saveId: "evil/../admin"` or a 500-char string -> `PERMISSION_DENIED` (`isValidId` + `saveId == 'primary'`).
7. **Timestamp Forgery**: Client supplying `createdAt` or `updatedAt` different from `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: Updating `createdAt` or `ownerId` on an existing document -> `PERMISSION_DENIED`.
9. **Stash Array Overflow (Denial of Wallet)**: Uploading `payload.stash` with 61+ items or `stashCount: 999` -> `PERMISSION_DENIED`.
10. **Codex Array Overflow**: Uploading `payload.discoveredItems` with 251+ entries or oversized string (`> 80` chars) -> `PERMISSION_DENIED`.
11. **Type Poisoning**: Sending `highestWave: "31"` (string instead of int) or `payload: "json-string"` -> `PERMISSION_DENIED`.
12. **Collection List Enumeration**: Issuing a `list` query on `/users/{userId}/saves` -> `PERMISSION_DENIED` (`allow list: if false`).
