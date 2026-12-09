# KIZUNA Companion Attack Reconciliation Manifest

**Reconciliation Status:** `RECONCILED_IN_COMPANION_MANIFEST`
**Source Workbooks Modified:** `NO` (read-only reconciliation; `.xlsx` files and `spreadsheet-6-attacks_0e006b97.csv` remain untouched)

## 1. Provenance & Roster Accounting
- **Primary Attack Authority:** `public/assets/aistudio/spreadsheet-6-attacks_0e006b97.csv` (`sha256: 0e006b97a03b888070a784793a23e6d293d206a4b63c4bb9477fb54dbeacc096`)
- **Master Workbook Snapshot:** `public/assets/aistudio/2_3f8a4597.zip` (`140` attack rows across `20` bosses)
- **Active Defined Attacks Total:** `160` (`140` master workbook rows + `20` companion rows: Indie Jones `6`, Pip `7`, Pop `7`)
- **Blank / Pending Creator Authoring:** `29` attacks across `4` completely deferred bosses (`Crystal Warden 0/7`, `Hollow Warden 0/7`, `Pork King 0/7`, `Storm 0/7 [OPTIONAL_CONCEPT]`) plus `Indie Jones Signature Attack 2` (`6/7` active, `INDIE_A06` blank). Nothing is invented for blank rows.

## 2. Locked Display Naming & Lore Corrections
- `Frost` (display name fixed from legacy `Frost Warden`)
- `Lina Reverse` (canonical fire boss, never `Pyre`)
- `Isoka` (elastic arcana tether mechanic; legacy *"rubber gum"* phrasing retired)
- `King Wobble` (crimson/red-skinned royal monarch in sapphire-blue fur-trimmed coat with oak-and-iron barrel mallet — **not** penguin, **not** jester, **no** star emblem)
- Zero copyrighted or external-game analogies appear in any KIZUNA asset manifest.

## 3. Unmerged Companion Boss Rows (`RECONCILED_IN_COMPANION_MANIFEST`)

### 3.1 Indie Jones (`indie`) — `6/7` Defined (`INDIE_A06` Blank / Deferred)
| Asset ID | Slot | Attack Class | Telegraph | Verbatim Excel Source | Timing / Geometry Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `INDIE_A01` | Attack 1 | `AOE_RING` | `YES` (`RING`) | raises the whip it curls and then a small aoe in a long range around her kind of like saturn rings where this small aoe can hit so it onlky hits that small ao | Windup `NOT_SPECIFIED_IN_EXCEL` |
| `INDIE_A02` | Attack 2 | `MELEE_TETHER_PULL` | `YES` (`LINE`) | raises whip curls but this time when wips it out its a lil slower and if it hits the player it pulls them in the whip is red this time | Red whip pull; duration `NOT_SPECIFIED_IN_EXCEL` |
| `INDIE_A03` | Attack 3 | `AOE_FIELD` | `YES` (`CIRCLE`) | if the whip is purple it makes a large circle aoe telegraph in front where the small aoe of whips come and hit for 4 s | `4s` active zone; windup `NOT_SPECIFIED_IN_EXCEL` |
| `INDIE_A04` | Attack 4 | `AOE_HAZARD_TRAP` | `YES` (`CIRCLE`) | she channels and digs a hole if player walks in the hole they get dmgd and slowed it last for 30 s | `30s` pit hazard; windup `NOT_SPECIFIED_IN_EXCEL` |
| `INDIE_A05` | Sig Attack 1 | `PROJECTILE+SUMMON` | `YES` (`CIRCLE`) | she raises a jar of snakes and throws them at you its telegraphed with teh windup and the circle and you get dmdg when it impacts and when it shatters snakes come out and bite you for collision dmg | `65f` Sig windup; snake count `NOT_SPECIFIED_IN_EXCEL` |
| `INDIE_A06` | Sig Attack 2 | `DEFERRED_BLANK` | `PENDING` | *(blank in Spreadsheet 6)* | `DEFERRED_NOT_MADE_YET` |
| `INDIE_A07` | OHK Attack | `PROJECTILE_OHK` | `YES` (`LINE`) | long wind upo she takes out a gun channnels and fires show trajectory and telegraph fast and far but long wind up and easy telegraph easy to dodge linear shot | `105f` OHK windup |

### 3.2 Pip (`pip`) — `7/7` Defined (`RECONCILED_IN_COMPANION_MANIFEST`)
| Asset ID | Slot | Attack Class | Telegraph | Key Mechanics from Spreadsheet 6 |
| :--- | :--- | :--- | :--- | :--- |
| `PIP_A01` | Attack 1 | `ORBIT_AND_PROJECTILE` | `YES` (`RING`) | Little orbs orbit Pip `10s` (collision dmg); when chained to Pop, orbs enlarge and fire linearly outward. |
| `PIP_A02` | Attack 2 | `MELEE_COLLISION` | `YES` (`LINE` / `RING`) | Charges at player; when chained with Pop, both swing in on the connecting chain. |
| `PIP_A03` | Attack 3 | `ORBIT_BURST_PROJECTILE` | `YES` (`RING`) | Orbs orbit `+200px` farther out; explode on contact or after `10s` into smaller outward linear orbs. |
| `PIP_A04` | Attack 4 | `SUMMON_DECOY` | `YES` (`CIRCLE`) | Two stationary `1-hit` mirror decoys for `10s`; deal collision damage and soak player shots. |
| `PIP_A05` | Sig Attack 1 | `DUO_LINK+SELF_BUFF` | `CONFIRM_AT_INTEGRATION` | Chain links Pip + Pop as a faster duo for `15s` (no direct strike telegraph specified; confirm tether activation cue). |
| `PIP_A06` | Sig Attack 2 | `SUMMON_MIRROR_BOSS` | `YES` (`CIRCLE`) | Summons a `1-hit`, `6s` mirror copy of a defeated run boss (mutually exclusive with Pop's summon). |
| `PIP_A07` | OHK Attack | `AOE_NOVA_OHK` | `YES` (`CIRCLE`) | Pulses brightly for `5s` then unleashes a small AoE nova. |

### 3.3 Pop (`pop`) — `7/7` Defined (`RECONCILED_IN_COMPANION_MANIFEST`)
| Asset ID | Slot | Attack Class | Telegraph | Key Mechanics from Spreadsheet 6 |
| :--- | :--- | :--- | :--- | :--- |
| `POP_A01` | Attack 1 | `ORBIT_AND_PROJECTILE` | `YES` (`RING`) | Orbs orbit Pop `10s`; when chained, explode into surrounding shards on contact or at `10s`. |
| `POP_A02` | Attack 2 | `MELEE_TETHER_SWING` | `YES` (`RING`) | Swings Pip like a chained flail/ball for collision damage. |
| `POP_A03` | Attack 3 | `ORBIT_BURST_PROJECTILE` | `YES` (`RING`) | Orbs orbit `+75px` farther out; when chained, explode after `10s` into outward linear orbs. |
| `POP_A04` | Attack 4 | `SUMMON_DECOY` | `YES` (`CIRCLE`) | Two stationary `1-hit` mirror decoys for `10s`; deal collision damage and soak player shots. |
| `POP_A05` | Sig Attack 1 | `DUO_LINK+SELF_BUFF` | `CONFIRM_AT_INTEGRATION` | Chain links Pop + Pip for `15s`, shared cooldown with `PIP_A05`, faster duo movement. |
| `POP_A06` | Sig Attack 2 | `SUMMON_MIRROR_BOSS` | `YES` (`CIRCLE`) | Summons a `1-hit`, `6s` mirror copy of a previously defeated boss (cannot match Pip's active summon). |
| `POP_A07` | OHK Attack | `AOE_NOVA_OHK` | `YES` (`CIRCLE`) | Pulses brightly for `5s` then releases a small AoE nova. |

## 4. Master Workbook Delta Record (`GATEKEEPER_A04`)
- **Boss:** `Sora Gateguard` (`gatekeeper`), Attack 4 (`GATEKEEPER_A04`)
- **Spreadsheet 6 text:** *"runs at player then does 4 chained keyattacks in a flurry"*
- **Master workbook addendum:** *"while staying still"* (during the 4 chained strikes after run-in)
- **Resolution (`RECONCILED_IN_COMPANION_MANIFEST`):** Keep the master workbook stationary-flurry constraint alongside the core Spreadsheet 6 wording so Sora Gateguard remains locked in place while delivering the 4-strike key flurry.
