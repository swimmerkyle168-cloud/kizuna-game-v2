# KIZUNA — Complete Same-Reality Visual Audit & 26×7 Attack/Projectile Release Handoff

## 1. Visual Audit Diagnosis (What Was Wrong & How It Was Fixed)

### A. Crystal Warden & Frost Windups Were Switched (`100% Fixed`)
* **Root Cause Found in Shipped Files**:
  * Base `DENSE_CRYSTALWARDEN.json` is the **Ice Queen** in a crystalline gown and crown; base `DENSE_FROST.json` is the **Hulking Ice Golem / Colossus**.
  * In the shipped `DENSE_WINDUPFULL_BOSS_*` files, `DENSE_WINDUPFULL_BOSS_CRYSTALWARDEN.json` contained the Hulking Ice Golem body, whereas `DENSE_WINDUPFULL_BOSS_FROST.json` contained the Ice Queen body.
  * Across the 7 per-attack windups (`DENSE_ATKWINDUP_*`), `CRYSTALWARDEN`'s `ICESPLIT`, `OHK`, `SIG_CRYSTALWARDEN`, and `SIG2_CRYSTALWARDEN` switched to the Ice Golem, while `FROST`'s `GLACIERCRUSH`, `ICEAVALANCHE`, `OHK`, `PERMAFROST`, `SIG_FROST`, and `SIG2_FROST` switched to the Ice Queen (and all 7 `DENSE_ATKWINDUP_FROSTWARDEN_*` files also used the Ice Queen).
* **Fix Applied**: Every single `CRYSTALWARDEN` windup (`DENSE_WINDUPFULL_BOSS_CRYSTALWARDEN` + all 7 `DENSE_ATKWINDUP_CRYSTALWARDEN_*`) is now built directly from the true **Ice Queen** base sprite, and every single `FROST` windup (`DENSE_WINDUPFULL_BOSS_FROST` + all 7 `DENSE_ATKWINDUP_FROST_*`) is built directly from the true **Hulking Ice Golem** base sprite.

### B. Broken, Torn & Unrecognizable Windups (`100% Fixed`)
* **Why 6 Bosses Had Horizontal Strip Tearing & Blank Holes**:
  * `BRINEBEARD`, `HONEYBEAR`, `INDIE`, `JESTER`, `PORKKING`, and `WOBBLE` had `t: 1` tile-compressed windups referencing 2-character `TILE8` dictionary tokens that were omitted from `kizuna-sprites.zip`. Without `TILE8`, those 8×8 blocks decoded as transparent holes or shifted scanline character offsets (`BRINEBEARD_ANCHOR` and `BRINEBEARD_SIG` were 100% blank, and `WOBBLE`, `JESTER`, `PORKKING`, `HONEYBEAR`, and `INDIE` looked like sheared horizontal noise).
* **Why 4 Additional Bosses Switched Characters Mid-Attack**:
  * `DREADNOUGHT` (green mech-knight idle vs. orange lava golem windups), `GATEKEEPER` (key-bearer boy idle vs. dark armored wraith windups), `LEVIATHAN` (bipedal shark-brute idle vs. sea serpent windups), and `LIBRARIAN` (wrapped mummy scholar idle vs. human monk windups) had windups drawn from completely different character designs.
* **Fix Applied**: All `26` `DENSE_WINDUPFULL_BOSS_*` and all `189` `DENSE_ATKWINDUP_*` JSON files have been rebuilt directly from each boss's authentic, recognizable `DENSE_<BOSS>.json` base sprite with per-attack pose shifts and manifested weapon/projectile sockets, and saved in **flat `t: 0` RLE format** so they never depend on external `TILE8` dictionaries again.

### C. Same-Reality Physical Projectiles Across All 7 Attacks per Boss (`26 × 7 = 182 Projectiles`)
* **Why Old Projectiles Felt Like a Different Universe**:
  * Shipped `DENSE_BOSSPROJ_WOBBLE` was a purple potion bottle even though Wobble carries a giant royal mallet; `DENSE_BOSSPROJ_PORKKING` was flat brown noise; `JESTER`, `CONDUCTOR`, `LIBRARIAN`, `PIP`, and `HOLLOWWARDEN` were noisy blobs.
  * Additionally, earlier procedural fallbacks rendered flat concentric circles instead of shaded pixel art.
* **How All `26` Primary + `182` Per-Attack Projectiles (`DENSE_ATKPROJ_<BOSS>_<ATK>.json`) Were Built**:
  * Every boss now has **7 distinct physical projectiles** matching its **7 canonical attacks**, combining authentic weapon sprites from `dense-frames` (`DENSE_NAMED_HAMHAMMER`, `DENSE_NAMED_SQUEAKHAMMER`, `DENSE_NAMED_MUDFLINGER`, `DENSE_PORKKING_MUDBLOB`, `DENSE_NAMED_ANCHORCHAIN`, `DENSE_NAMED_BRINECUTLASS`, `DENSE_NAMED_BULLWHIP`, `DENSE_NAMED_CANDYCANE`, `DENSE_NAMED_HONEYDIPPER`, `DENSE_NAMED_BATON`) with 6-shade directional pixel-art sculpting, checkerboard bevel dithering, and `1px` dark Selout outlines:
    * **Wobble (`WOBBLE`)**: Hurls his **Royal Wooden & Gold Mallet (`HAMHAMMER` / `SQUEAKHAMMER`)** across `BOUNCE`, ` DIZZYSLAM`, `FLOP`, `OHK`, `SIG2_WOBBLE`, `SIG_WOBBLE`, and `WOBBLEWAVE`.
    * **Pork King (`PORKKING`)**: Hurls **viscous clumped Mud Boulders, Earthen Mud Waves, and his Mudflinger Cleaver** across `MUDPOOL`, `MUDSLIDE`, `MUDTHROW`, `OHK`, `PIGSUMMON`, `SIG2_PORKKING`, and `SIG_PORKKING`.
    * **Crystal Warden (`CRYSTALWARDEN`) vs. Frost (`FROST`)**: Crystal Warden fires faceted **Crystalline Ice Spears & Crown Shards**, while Frost hurls heavy **Glacier Spiked Maces & Permafrost Boulders**.

## 2. How to Push Directly to the `kizuna` GitHub Repository

Because this cloud sandbox VM has outbound internet access disabled for security, it cannot run `git push` to GitHub directly from inside the container. Instead, everything is pre-packaged in `KIZUNA_GitHub_Repo_Ready_Full_Release_v2026-10-25.zip` with a one-command push script:

```bash
unzip KIZUNA_GitHub_Repo_Ready_Full_Release_v2026-10-25.zip -d kizuna-release
cd kizuna-release
chmod +x push_to_kizuna_github.sh
./push_to_kizuna_github.sh https://github.com/<your-username>/kizuna.git main
```
