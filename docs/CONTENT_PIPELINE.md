# KIZUNA Content Pipeline

## Canonical Asset Flow

```text
  KIZUNA_CHARACTER_FORGE.html / scripts/tools/*
                    |
                    v
        Approval & Parity Checks
   (pipeline/CREATOR_DECISIONS_RECORD.json)
                    |
                    v
        KIZUNA_KPACK_RLE_V1 Packing
      models/pack/*.kpack.json (32 packs, 351.9 MB)
      models/pack/pack_manifest.json
                    |
         +----------+----------+
         |                     |
         v                     v
   KIZUNA.html          KIZUNA_CREATOR_SANDBOX.html
 (kpack_streamer.mjs)   (SHA-256 locked + overlay)
```

## Pack Inventory & Budget

- **Schema:** `KIZUNA_KPACK_RLE_V1`
- **Packs on disk:** 32 `.kpack.json` files (`351.9 MB` / `368,969,921` bytes total per `models/pack/pack_manifest.json`)
- **Runtime Cache Cap:** `48 MB` / `128` decoded bitmaps in `src/game/kpack_streamer.mjs`
- **Sync Raster Cap:** `maxSyncRastersPerFrame = 3`, `maxSyncRasterMsPerFrame = 2.5 ms`

## Protected Baselines (Immutable)

| Asset | Rule |
| --- | --- |
| `models/pack/boss_ronin.kpack.json` | SHA-256 locked benchmark (`tests/protected_baseline_lock.test.mjs`) |
| `models/pack/boss_brinebeard.kpack.json` | SHA-256 locked benchmark |
| `models/pack/boss_frost.kpack.json` | SHA-256 locked benchmark |
| `models/pack/boss_lina_reverse.kpack.json` | SHA-256 locked benchmark |
| `models/pack/boss_vespa.kpack.json` | SHA-256 locked benchmark |
| `models/pack/boss_moonhowl.kpack.json` | SHA-256 locked benchmark |
| Wave 1 Valkyrie wing frames (`core_heroes.kpack.json`) | Preserved during Wave 2 calibration |
| `KIZUNA_CREATOR_SANDBOX.html` | SHA-256 locked under CMP-22; extend only via `src/forge/sandbox_calibration_overlay.mjs` |
| `KIZUNA_Complete_Edition.html` | Archival baseline mirror |
| `src/shared/kizuna_items_db_233.mjs` | Canonical 233-item DB |

## Known Legacy Content Note

`kizuna-2-handoff/` and `models/export/` were pruned from the runtime path after migrating to `src/shared/` and `models/pack/`. `KIZUNA_CREATOR_SANDBOX.html` still fetches legacy `/models/export/*.json` metadata paths (producing expected 404s when opened standalone in dev) while `server.js` provides a dev-gated compatibility route for `/kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs`.

## Clean-Room Release Bundling

Run `npm run build:release` (`scripts/build_release.mjs`) to generate `dist/` containing only player runtime assets, gzip sidecars (`.gz`), and verified SHA-256 baseline locks (excluding dev-only studio files and test suites).
