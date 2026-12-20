# KIZUNA External Verification Runbooks (A–F)

These runbooks cover the **6 external/hardware/human gates** that cannot be honestly completed or fabricated inside a headless Linux build container. Copy each block verbatim when running verification and record raw results in `pipeline/evidence/` before Gold Sign-Off (`G12`).

---

## Runbook A — 5 to 10 Human Playtests (`G10`)

- **Goal:** Verify game feel, telegraph readability, difficulty curve, inventory hover clarity, audio comfort, and first-run onboarding with real players.
- **Setup:** Serve `dist/` locally or use the shared staging URL. Do NOT enable `?dev=1` unless specifically testing Bug Report / Profiler.
- **Protocol (per tester, ~20–30 minutes):**
  1. Launch fresh browser profile (incognito) → complete character creation & Wave 1–5 without coaching.
  2. Equip/compare at least 3 loot drops in the Shop/Inventory screen using hover tooltips.
  3. Trigger Pause (`Esc`) → click **Copy Bug Report** once and paste JSON into notes.
  4. Fight at least 1 protected benchmark boss (`ronin`, `brinebeard`, `frost`, `vespa`, `moonhowl`, or `lina_reverse`).
- **Evidence Template (`pipeline/evidence/human_playtest_log.md`):**
  ```markdown
  | Tester | Date | Hardware/Browser | Highest Wave | Fair Hits (1-5) | Telegraph Clarity (1-5) | Tooltip Clarity (1-5) | Bugs / Bug-Report Hash |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | T01 | YYYY-MM-DD | ... | ... | ... | ... | ... | ... |
  ```
- **Pass Criteria:** ≥5 testers completed, average telegraph clarity ≥4.0/5, zero soft-locks or unrecoverable UI states, zero reproducible P0/P1 combat bugs.

---

## Runbook B — 15-Minute Integrated-GPU 60 FPS Soak (`G9`)

- **Goal:** Confirm zero memory leak, zero GC stutter spikes, and steady ≥60 FPS on a target integrated GPU (e.g., Intel Iris Xe / AMD Radeon Vega / Apple M1 base).
- **Commands / Steps:**
  1. Start the built server: `NODE_ENV=production node server.js`
  2. Open `http://127.0.0.1:3000/play?autostart=1` in Chrome with DevTools → **Performance Monitor** & **Memory** open.
  3. Toggle in-game Profiler HUD (`F3` or `window.__KIZUNA_LEAN_API__.toggleProfilerHud(true)`).
  4. Play continuously for **15 minutes** spanning Waves 1–15 (at least 3 biome transitions + 1 heavy particle boss like `lina_reverse` or `frost`).
  5. Record JS Heap at `t=0m`, `t=5m`, `t=10m`, `t=15m` plus `window.__KIZUNA_LEAN_API__.getFrameBudgetSummary()`.
- **Pass Criteria:**
  - `p95` frame time ≤ `16.67 ms` (60 FPS target) during standard waves and ≤ `20 ms` during peak boss bursts.
  - Heap growth `t=15m - t=0m` after manual GC ≤ `25 MB` (no monotonic texture/listener leak).
  - Zero `ctx.filter` / `shadowBlur` regressions introduced.

---

## Runbook C — Physical 2-PC Wi-Fi / LAN Multiplayer Test (`G8`)

- **Goal:** Validate real-world WebSocket latency, host/guest sync, reconnect, disconnect cleanup, and firewall behavior across two physical devices on the same LAN.
- **Commands / Steps:**
  1. On **Host PC** (find IP via `ipconfig` / `ifconfig`):
     `HOST=0.0.0.0 PORT=3000 NODE_ENV=production node server.js`
  2. On **Host PC** browser: open `http://<HOST_IP>:3000/play` → open LAN lobby → create room.
  3. On **Guest PC** browser (same Wi-Fi/LAN): open `http://<HOST_IP>:3000/play` → join room code.
  4. Complete a 5-minute cooperative wave fight; inspect replay hash agreement every 30s (`window.__KIZUNA_LEAN_API__.getReplayHash()`).
  5. Briefly toggle Guest Wi-Fi off for 3 seconds and reconnect; verify clean state resync or clean room exit (no zombie players).
- **Pass Criteria:**
  - Both PCs join in `< 5s`, `0` desync crashes, input latency feels responsive (< `80ms` RTT on local Wi-Fi).
  - Disconnect/reconnect leaves Host playable with zero orphaned entities.

---

## Runbook D — 16-Case JDK Firestore Emulator Verification (`CMP-02`)

- **Goal:** Execute the full `firestore.rules.test.ts` emulator suite locally (requires Java JDK 17+, unavailable inside container).
- **Commands:**
  ```bash
  java -version
  npx --yes firebase-tools --version
  npm run test:firestore:emulator
  ```
- **Pass Criteria:**
  - All `16/16` security rule test cases PASS (unauth deny, cross-user read/write deny, schema validation reject, size/rate caps enforced).
  - Note: Production rules were already ESLint-verified and deployed via `fax.DeployRules`; save emulator stdout to `pipeline/evidence/firestore_emulator_pass.txt` to close the local JVM caveat.

---

## Runbook E — Cross-Browser & Gamepad Matrix

- **Goal:** Confirm rendering, audio unlock, clipboard/Blob bug export, and input handling outside Chromium.
- **Matrix:**
  | Target | Browser | Input | Required Checks |
  | --- | --- | --- | --- |
  | Windows 11 | Firefox ESR/Latest | Keyboard + Mouse | Title → Wave 1 → Shop hover → Pause Copy Bug Report |
  | macOS | Safari Latest | Trackpad + Keyboard | Audio unlock on click, canvas DPR sharpness, Blob download fallback |
  | Windows/macOS | Chrome Latest | Xbox / DualSense Gamepad | Movement stick, dodge, attack, pause/menu navigation |
- **Pass Criteria:** Zero blocking JS errors, audio plays cleanly after first gesture, tooltips clamp inside viewport on all 3 browsers.

---

## Runbook F — CDN Gzip / Brotli Cold-Load Test

- **Goal:** Verify production asset delivery, sidecar pre-compression headers, cache lifetimes, and `403` security enforcement on a real CDN/reverse proxy.
- **Commands:**
  ```bash
  NODE_ENV=production node scripts/build_release.mjs
  # After deploying dist/ behind CDN / Nginx / Cloud Run:
  curl -sI -H "Accept-Encoding: br,gzip" https://<PROD_HOST>/models/pack/boss_ronin.kpack.json
  curl -s -o /dev/null -w "%{http_code}\n" https://<PROD_HOST>/models/export/legacy_probe.json
  curl -s -o /dev/null -w "%{http_code}\n" https://<PROD_HOST>/kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html
  curl -s -o /dev/null -w "%{http_code}\n" https://<PROD_HOST>/.env
  ```
- **Pass Criteria:**
  - `.kpack.json` returns `200`, `Content-Encoding: br` or `gzip`, `Cache-Control: public, max-age=...`, cold First Load playable in `< 4s` on 50 Mbps.
  - Legacy `/models/export/*.json`, `/kizuna-2-handoff/...`, and `/.env` all return **`403`** in production mode.
