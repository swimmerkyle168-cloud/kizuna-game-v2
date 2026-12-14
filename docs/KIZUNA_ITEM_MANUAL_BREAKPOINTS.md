# KIZUNA — Item System Manual, Hard Caps & 60 FPS Breakpoints

*(Designer & Manual Reference — intentionally kept out of the live combat HUD so players discover or consult the Manual/Options screen.)*

## 1. Item Rarity & Affix Counts
- **Magic**: 2 random affixes (D2 random loot, Prefix/Suffix naming)
- **Rare**: 3 random affixes (D2 random loot, Rare title naming)
- **Unique**: 4 fixed affix identities (values roll per drop inside [Min–Max] bands)
- **Mythic**: 5 fixed affix identities (higher Mythic bands)
- **Set**: 5 fixed affix identities (Mythic bands + 2pc/3pc Set Form bonuses)

Every drop displays its exact **[Min–Max]** range on Base Damage, Base Implicit, and every Prefix/Suffix so players immediately see lowest-tier vs top-tier rolls. Unwanted loot resells for **Gold** scaled by rarity and roll quality.

## 2. Hard Caps
- **Crit Chance**: **75%** — Crits start at 2.0x; Crit Damage affix is uncapped.
- **Cooldown Reduction (CDR)**: **50%** — Applies to signature spells, drop skills, and auto-weapons.
- **Deadly Strike**: **100%** — Rolls independently from Crit; both can proc together for 4x+.
- **Armor Mitigation**: **75%** — Flat Damage Reduction applies after % armor mitigation.

## 3. 9 Canonical Base Types
| Base Type | Class | Base Damage | Speed | Rolling Implicit |
|---|---|---|---|---|
| Dagger | Weapon | 5–9 | Fast (1.30x) | +5–10% Crit Chance |
| Sword | Weapon | 9–15 | Medium (1.00x) | +10–20% Enhanced Damage |
| Spear | Weapon | 8–14 | Medium (1.00x) | +10–18% Projectile Speed |
| Crossbow | Weapon | 11–18 | Slow-Med (0.85x) | +1 Pierce |
| Javelin | Weapon | 8–13 | Med-Fast (1.10x) | +1 Bounce |
| Wand | Weapon | 7–12 | Med-Fast (1.10x) | +12–20% Signature Damage |
| Staff | Weapon | 13–21 | Slow (0.70x) | +12–20% Elemental Damage |
| Shield | Shield | — | Defense Base | +10–18% Armor |
| Charm | Charm | — | Utility Base | +10–20 MF Magic Find |

## 4. 60 FPS Fire-Rate Breakpoint Tables
### Dagger — Fast (1.30x) (Base 18f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 18f | 3.33/s |
| +3% | 17f | 3.53/s |
| +10% | 16f | 3.75/s |
| +17% | 15f | 4/s |
| +25% | 14f | 4.29/s |
| +34% | 13f | 4.62/s |
| +45% | 12f | 5/s |
| +57% | 11f | 5.45/s |
| +72% | 10f | 6/s |
| +90% | 9f | 6.67/s |
| +112% | 8f | 7.5/s |
| +141% | 7f | 8.57/s |

### Sword — Medium (1.00x) (Base 24f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 24f | 2.5/s |
| +3% | 23f | 2.61/s |
| +7% | 22f | 2.73/s |
| +12% | 21f | 2.86/s |
| +18% | 20f | 3/s |
| +24% | 19f | 3.16/s |
| +30% | 18f | 3.33/s |
| +38% | 17f | 3.53/s |
| +46% | 16f | 3.75/s |
| +55% | 15f | 4/s |
| +66% | 14f | 4.29/s |
| +78% | 13f | 4.62/s |
| +93% | 12f | 5/s |
| +109% | 11f | 5.45/s |
| +129% | 10f | 6/s |

### Spear — Medium (1.00x) (Base 24f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 24f | 2.5/s |
| +3% | 23f | 2.61/s |
| +7% | 22f | 2.73/s |
| +12% | 21f | 2.86/s |
| +18% | 20f | 3/s |
| +24% | 19f | 3.16/s |
| +30% | 18f | 3.33/s |
| +38% | 17f | 3.53/s |
| +46% | 16f | 3.75/s |
| +55% | 15f | 4/s |
| +66% | 14f | 4.29/s |
| +78% | 13f | 4.62/s |
| +93% | 12f | 5/s |
| +109% | 11f | 5.45/s |
| +129% | 10f | 6/s |

### Crossbow — Slow-Med (0.85x) (Base 28f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 28f | 2.14/s |
| +2% | 27f | 2.22/s |
| +6% | 26f | 2.31/s |
| +10% | 25f | 2.4/s |
| +15% | 24f | 2.5/s |
| +20% | 23f | 2.61/s |
| +25% | 22f | 2.73/s |
| +31% | 21f | 2.86/s |
| +37% | 20f | 3/s |
| +44% | 19f | 3.16/s |
| +52% | 18f | 3.33/s |
| +61% | 17f | 3.53/s |
| +70% | 16f | 3.75/s |
| +81% | 15f | 4/s |
| +94% | 14f | 4.29/s |
| +108% | 13f | 4.62/s |
| +124% | 12f | 5/s |
| +144% | 11f | 5.45/s |

### Javelin — Med-Fast (1.10x) (Base 22f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 22f | 2.73/s |
| +3% | 21f | 2.86/s |
| +8% | 20f | 3/s |
| +13% | 19f | 3.16/s |
| +19% | 18f | 3.33/s |
| +26% | 17f | 3.53/s |
| +34% | 16f | 3.75/s |
| +42% | 15f | 4/s |
| +52% | 14f | 4.29/s |
| +63% | 13f | 4.62/s |
| +77% | 12f | 5/s |
| +92% | 11f | 5.45/s |
| +110% | 10f | 6/s |
| +132% | 9f | 6.67/s |

### Wand — Med-Fast (1.10x) (Base 22f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 22f | 2.73/s |
| +3% | 21f | 2.86/s |
| +8% | 20f | 3/s |
| +13% | 19f | 3.16/s |
| +19% | 18f | 3.33/s |
| +26% | 17f | 3.53/s |
| +34% | 16f | 3.75/s |
| +42% | 15f | 4/s |
| +52% | 14f | 4.29/s |
| +63% | 13f | 4.62/s |
| +77% | 12f | 5/s |
| +92% | 11f | 5.45/s |
| +110% | 10f | 6/s |
| +132% | 9f | 6.67/s |

### Staff — Slow (0.70x) (Base 34f)
| Fire Rate % Needed | Attack Frames | Attacks / Sec |
|---|---|---|
| +0% | 34f | 1.76/s |
| +2% | 33f | 1.82/s |
| +5% | 32f | 1.88/s |
| +8% | 31f | 1.94/s |
| +12% | 30f | 2/s |
| +16% | 29f | 2.07/s |
| +20% | 28f | 2.14/s |
| +24% | 27f | 2.22/s |
| +29% | 26f | 2.31/s |
| +34% | 25f | 2.4/s |
| +39% | 24f | 2.5/s |
| +45% | 23f | 2.61/s |
| +52% | 22f | 2.73/s |
| +59% | 21f | 2.86/s |
| +66% | 20f | 3/s |
| +75% | 19f | 3.16/s |
| +84% | 18f | 3.33/s |
| +95% | 17f | 3.53/s |
| +107% | 16f | 3.75/s |
| +120% | 15f | 4/s |
| +135% | 14f | 4.29/s |
