# King Wobble Active Repair Gate — Validation Report

## 1. Projectile Physicality 5-Question Audit
| Attack | Origin | Formation | Material | Projectile / Hazard | Contact & Result | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`WOBBLE_A03` Hammer Throw** | `PASS` — spawns from `malletGrip` hand socket on `a03_03_release_throw` | `PASS` — overhead two-hand coil (`a03_02_formation_load`) | `PASS` — oak barrel mallet, side-socketed handle, no star | `PASS` — 4-frame single-head spin strip (`256x256`, `DENSE_WOBBLE_A03_PROJ_SPIN_*`) | `PASS` — unarmed run (`malletGrip=null`) + wood/iron sparks + catch (`a03_06`) | **PASS** |
| **`WOBBLE_A06` Three-Slam** | `PASS` — 3 alternating overhead hoist-and-slam beats | `PASS` — windup/slam bodies stripped of floor sparks | `PASS` — oak barrel mallet impact | `N/A_AOE` — 6 floor circles (`2/slam × 3`, `1.5s` each) | `PASS` — separated slam spark shock + crackle debris ring | **PASS** |
| **`WOBBLE_A07` Tomato Finale** | `PASS` — dark purple tomato formed in open hand (`02`) & tossed (`03..05`) | `PASS` — 10-step continuous barrel-mallet batting arc (zero bat morph) | `PASS` — heirloom purple-black tomato & bruised wake | `PASS` — tomato projectile spawns strictly on step `07 BAT CONTACT` (`[438,218]`) along OHK corridor | `PASS` — dark pulp/seeds/stem burst (`t3`) + floor bruise splat puddle (`t4`) | **PASS** |

## 2. Recalculated Telegraph Gap Audit (`160` Active Defined Attacks)
- **Master Workbook (`140` active rows / 20 bosses):** `137 YES`, `3 NO` (`GARGANTUA_A06`, `BANANAKING_A04`, `LEVIATHAN_A04` — all `SELF_BUFF` / passive scaling).
- **Companion Reconciled Rows (`20` active rows — Indie `6`, Pip `7`, Pop `7`):**
  - `INDIE_A01..A05`, `INDIE_A07`: `6/6` require floor/trajectory telegraphs (`INDIE_A06` is blank/deferred).
  - `PIP_A01..A04, A06, A07` & `POP_A01..A04, A06, A07`: `12/12` require telegraphs (orbital radius rings, charge/swing, decoy spawns, mirror summon circles, `5s` bright nova windup).
  - `PIP_A05` & `POP_A05` (`Sig 1`, 15s duo link + speed buff): `2/20` flagged `CONFIRM_AT_INTEGRATION` (parallel to `GARGANTUA_A06` unless chain activation is telegraphed).
- **Combined `160`-Attack Active Summary:**
  - **Confirmed `Telegraph: YES`:** `155 / 160` (`96.88%`) — or `157 / 160` (`98.13%`) if `PIP_A05`/`POP_A05` carry link-up telegraphs.
  - **Confirmed `Self-Buff / No Telegraph`:** `3 / 160` (`1.88%`).
  - **Excluded Pending Creator Authoring:** `29` blank slots (`Crystal Warden 7`, `Hollow Warden 7`, `Storm 7`, `Pork King 7`, `Indie Sig 2 1`).

## 3. Runtime ASCII & File Integrity Verification
- **`wobble_consts.js` syntax (`node --check`):** `PASS` (`43` exported `DENSE_WOBBLE_*` objects).
- **ASCII Ramp Compliance:** `100%` restricted to `' .:-=+*#%@'` (`0` legacy `\u2588` block characters, `0` invalid glyphs).
- **Floor Telegraphs:** Pure geometric floor-plane shapes across `TELEGRAPH`, `LOCKED`, `ACTIVE`, and `EXPIRED` (`0` floating text/icons).
- **Non-Destructive Guarantee (SHA-256 Verified Unchanged):**
  - `KIZUNA_Complete_Edition.html`: `4788686d189bd8dabfc26c507ff4365439c578daf5df7f51f2f7ba7274ad7743`
  - `public/assets/aistudio/2_3f8a4597.zip`: `3f8a459789c4697f49bf111fbcf2695c1ec90be8c3c8e10ff69d716af713ab60`
  - `public/assets/aistudio/1_9decfb6e.zip`: `9decfb6e32e6ab2558fb27fca357770ee2691c4ba550dde4a15466e96dd4b4b9`
  - `public/assets/aistudio/spreadsheet-6-attacks_0e006b97.csv`: `0e006b97a03b888070a784793a23e6d293d206a4b63c4bb9477fb54dbeacc096`
  - `kizuna-sprites/dense-frames/DENSE_WOBBLE.json`: `aec5a93903fcfd8b96994857f83b201cff88c79b235e6e984fb56d3bf58fa5e8`
- Complete file-by-file SHA-256 checksums for all generated checkpoint assets are stored in `wobble_validation_report.json`.
