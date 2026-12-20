# KIZUNA — Steam Packaging & Desktop Release Runbook

- **Blueprint Files:** `release/electron_config_blueprint.json` + `release/steam_electron_blueprint.json`
- **Steam AppID Status:** `480` (Spacewar sandbox placeholder — Creator must substitute the assigned Steamworks Partner AppID before depot upload).

---

## 1. Clean Production Build

1. Build clean-room distribution bundle (`dist/`, zero dev/sandbox routes):
   ```bash
   npm run build:release
   ```
2. Launch production server (`NODE_ENV=production` disables `/sandbox`, `/forge`, `/review`, `/api/workspace/write-file`, and `/api/forge/characters`):
   ```bash
   NODE_ENV=production KIZUNA_DISABLE_DEV_WRITES=1 PORT=3000 node server.js
   ```
3. Electron wrapper loads `http://127.0.0.1:3000/KIZUNA.html` inside a locked renderer (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).

## 2. Steamworks Integration Checklist

- **Steam Cloud Sync:** Mirror `KIZUNA_SAVE_SLOTS_V3` JSON slots via `steamworks.js` Remote Storage on clean exit and post-victory checkpoints (matching `cloud_save.mjs` revision ordering).
- **Steam Achievements (`10` Milestones):** Map `ACHIEVEMENTS_CATALOG` IDs (`first_blood`, `jamina_found` / Sister Sahra, `hollow_oath`, etc.) 1:1 in Steamworks App Admin without altering internal save keys.
- **Steam Input & Frame Cap:** Confirm `SPACE = DASH`, `autoSignaturesCast` passive auto-fire, controller deadzones (`pollGamepadInput`), and 60 Hz borderless fullscreen toggles.
- **Depot & Code Signing (External):**
  - SteamPipe `app_build.vdf` / `depot_build.vdf` targeting packaged Electron builds for Windows (`win32-x64`), macOS (`darwin-universal`, notarized), and Linux (`linux-x64`).
  - Store capsules & trailers tracked in `docs/STEAM_RELEASE_CHECKLIST.md`.
