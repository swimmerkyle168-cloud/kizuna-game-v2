import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  PLAYER_WEAPON_PROJECTILES,
  ELEMENTAL_PROJECTILE_FORMS,
  BASE_DROP_SKILLS_8,
  MOB_TO_DROP_SKILL_MAP,
  MOB_VS_PLAYER_SKILL_BALANCE,
  getDropSkillForMob,
  DROP_SKILL_COMBINATIONS_36,
  resolveFullDropSkillSpec,
  ELEMENTAL_REACTIONS_CATALOG,
  resolveElementalReaction,
  applyElementalAuraAndReaction,
} from '../src/game/player_projectiles_and_skills.mjs';
import {
  createCombatState,
  stepCombatFrame,
  executePlayerMeleeAttack,
  executeDropSkillRelease,
  applyDamageToEnemy,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createMobEntity,
  CITADEL_31_WAVES,
  generateGemVendorOffers,
  getGemVendorRestockCost,
  purchaseGemVendorRestock,
  GEM_VENDOR_RESTOCK_BASE_GOLD,
  GEM_VENDOR_RESTOCK_STEP_GOLD,
} from '../src/game/boss_director.mjs';
import { createStarterEconomy, applyGemVendorPurchase } from '../src/game/loot_economy.mjs';
import {
  getCustomizationOptionsForSex,
  getCharacterPresetsForSex,
  applyCharacterPreset,
  createDefaultSaveData,
  recordMobEncountered,
  recordDiscoveredDropCombo,
  recordDiscoveredReaction,
  getMobBestiaryDisplayEntry,
  getDropComboGrailEntry,
  getReactionGrailEntry,
} from '../src/game/save_codex.mjs';
import {
  computePortraitFitTransform,
  SEX_SILHOUETTE_PROFILES,
} from '../src/game/hero_avatar_rig.mjs';
import {
  auditAll233ItemAnimations,
  getItemAnimationSpec,
  evaluateItemAnimationPose,
} from '../src/game/item_animation_catalog.mjs';
import { drawTelegraphShape } from '../src/game/arena_renderer.mjs';
import { KpackStreamer } from '../src/game/kpack_streamer.mjs';
import {
  FOLEY_EVENT_CATALOG,
  AUDIO_EVENT_THROTTLES_MS,
  AUDIO_EVENT_CAPTIONS,
} from '../src/game/audio_engine.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

const ROOT = process.cwd();

test('Round 2 Law 1 & 2: Player projectiles follow 6-beat dense-ASCII law and zero player telegraphs draw', () => {
  const weaponTypes = ['Fist', 'Sword', 'Dagger', 'Spear', 'Javelin', 'Bow', 'Wand', 'Staff', 'Shield'];
  for (const wt of weaponTypes) {
    const spec = PLAYER_WEAPON_PROJECTILES[wt];
    assert.ok(spec, `Missing weapon projectile spec for ${wt}`);
    for (const beat of ['origin', 'formation', 'material', 'travel', 'contact', 'result']) {
      assert.ok(typeof spec[beat] === 'string' && spec[beat].length > 5, `${wt} missing 6-beat field ${beat}`);
    }
    assert.ok(Array.isArray(spec.rowsA) && spec.rowsA.length >= 4, `${wt} must have multi-line dense ASCII rowsA`);
    assert.ok(Array.isArray(spec.rowsB) && spec.rowsB.length >= 4, `${wt} must have multi-line dense ASCII rowsB`);
  }

  for (const ele of ['physical', 'fire', 'ice', 'lightning', 'poison', 'void']) {
    const eSpec = ELEMENTAL_PROJECTILE_FORMS[ele];
    assert.ok(eSpec && Array.isArray(eSpec.rowsA) && eSpec.rowsA.length >= 4, `Element ${ele} missing dense ASCII matrix`);
  }

  // Player-owned hitboxes MUST NEVER draw any telegraph shape
  let drawCalls = 0;
  const mockCtx = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'save' || prop === 'restore' || prop === 'beginPath' || prop === 'arc' || prop === 'stroke' || prop === 'fill' || prop === 'fillRect' || prop === 'strokeRect') {
        return () => { drawCalls++; };
      }
      return () => {};
    },
  });

  drawTelegraphShape(mockCtx, {
    active: true,
    owner: 'player',
    shape: { type: 'circle', x: 100, y: 100, radius: 60 },
    isCommitted: false,
    telegraphProgress: 0.5,
  });
  assert.equal(drawCalls, 0, 'Player-owned hitbox must produce ZERO telegraph draw calls');

  // Verify player melee attack also never creates player-owned telegraph warnings
  const state = createCombatState({ seed: 101 });
  state.player.aimX = 1;
  state.player.aimY = 0;
  executePlayerMeleeAttack(state, null);
  const activePlayerTelegraphs = state.pools.hitboxes.filter((h) => h.active && h.owner === 'player' && !h.isCommitted);
  assert.equal(activePlayerTelegraphs.length, 0, 'Player melee must never spawn uncommitted telegraph warnings');
});

test('Round 2 Law 4-8: Strict Mob->Skill mapping (8 skill mobs, 0 generic drops) & 36 Kirby-64 combinations', () => {
  const skillMobs = Object.keys(MOB_TO_DROP_SKILL_MAP);
  assert.equal(skillMobs.length, 8, 'Must have exactly 8 specific skill-bearing mobs');
  assert.equal(Object.keys(BASE_DROP_SKILLS_8).length, 8, 'Must have exactly 8 base drop skills');

  // Specific mobs map to their exact skill; generic mobs return null
  assert.equal(getDropSkillForMob('mob_wisp'), 'FIRE');
  assert.equal(getDropSkillForMob('mob_nutcracker'), 'ICE');
  assert.equal(getDropSkillForMob('mob_ghost'), 'HOMING');
  assert.equal(getDropSkillForMob('mob_mech'), 'PIERCE');
  assert.equal(getDropSkillForMob('mob_bee'), 'TRI');
  assert.equal(getDropSkillForMob('mob_mirror'), 'SPLIT');
  assert.equal(getDropSkillForMob('mob_sprinter'), 'RAPID');
  assert.equal(getDropSkillForMob('mob_pig_elite'), 'BOMB');
  assert.equal(getDropSkillForMob('mob_shambler'), null);
  assert.equal(getDropSkillForMob('mob_tank'), null);
  assert.equal(getDropSkillForMob('frost'), null);

  // Wave 1 includes skill-bearing mobs so player can experience drop skills immediately
  const w1Mobs = CITADEL_31_WAVES[0].mobs;
  const w1SkillMobs = w1Mobs.filter((m) => getDropSkillForMob(m) !== null);
  assert.ok(w1SkillMobs.length >= 2, 'Wave 1 must include skill-bearing mobs');

  // Mob vs Player balance rules: mob version is strictly slower, weaker, less frequent
  assert.ok(MOB_VS_PLAYER_SKILL_BALANCE.speedMult < 1.0);
  assert.ok(MOB_VS_PLAYER_SKILL_BALANCE.dmgMult < 1.0);
  assert.ok(MOB_VS_PLAYER_SKILL_BALANCE.cadenceMult > 1.5);

  // Killing a generic mob NEVER drops a skill; killing a skill mob drops its exact skill
  const state = createCombatState({ seed: 202 });
  const shambler = createMobEntity(state, 'mob_shambler', 500, 360, 1);
  state.enemies.push(shambler);
  applyDamageToEnemy(state, shambler, 9999);
  assert.equal(state.dropPickups.length, 0, 'Generic mob kill must not drop random drop skill');

  for (let wi = 0; wi < 60; wi++) {
    const wisp = createMobEntity(state, 'mob_wisp', 540, 360, 1);
    state.enemies.push(wisp);
    applyDamageToEnemy(state, wisp, 9999);
  }
  assert.ok(state.dropPickups.length > 0 && state.dropPickups.length < 30, 'Skill-bearing mobs drop at 18-25% economy rate (not 0% or 100%)');
  for (const dp of state.dropPickups) {
    assert.equal(dp.skillId, 'FIRE');
  }

  // All 36 pairwise combinations (including 8 doubles) exist and have distinct fused ASCII + playstyles
  const comboKeys = Object.keys(DROP_SKILL_COMBINATIONS_36);
  assert.equal(comboKeys.length, 36, 'Must have all 36 pairwise combinations (8*9/2)');
  const uniqueNames = new Set();
  const baseKeys = Object.keys(BASE_DROP_SKILLS_8);
  for (let i = 0; i < baseKeys.length; i++) {
    for (let j = i; j < baseKeys.length; j++) {
      const a = baseKeys[i];
      const b = baseKeys[j];
      const resolvedAB = resolveFullDropSkillSpec(a, b);
      const resolvedBA = resolveFullDropSkillSpec(b, a);
      assert.ok(resolvedAB, `Missing combo ${a}+${b}`);
      assert.equal(resolvedAB.comboKey, resolvedBA.comboKey, `Combo ${a}+${b} must be order-independent`);
      assert.ok(Array.isArray(resolvedAB.rowsA) && resolvedAB.rowsA.length >= 4, `${resolvedAB.comboKey} missing dense ASCII rowsA`);
      const hasPlaystyle = typeof resolvedAB.playstyle === 'string'
        ? resolvedAB.playstyle.length > 8
        : Boolean(resolvedAB.playstyle && resolvedAB.playstyle.preferredRange && resolvedAB.playstyle.fireRhythm);
      assert.ok(hasPlaystyle, `${resolvedAB.comboKey} missing playstyle`);
      uniqueNames.add(resolvedAB.name);
    }
  }
  assert.equal(uniqueNames.size, 36, 'All 36 combinations must have unique names');

  // Live firing of a fused combo spawns projectiles with dropComboKey & respects cooldown
  state.player.dropSlots = ['ICE', 'PIERCE'];
  state.player.dropCooldown = 0;
  const fired = executeDropSkillRelease(state);
  assert.ok(fired, 'Fused ICE+PIERCE drop skill must fire');
  assert.ok(state.player.dropCooldown > 0, 'Firing must set skill-specific cooldown');
  const activePlayerProjs = state.pools.projectiles.filter((p) => p.active && p.owner === 'player');
  assert.ok(activePlayerProjs.length >= 1 && activePlayerProjs[0].dropComboKey === 'ICE+PIERCE');
});

test('Round 2 Law 9: Order-dependent Elemental Reactions (8 KIZUNA reactions) & Set/Affix scaling', () => {
  assert.equal(Object.keys(ELEMENTAL_REACTIONS_CATALOG).length, 8, 'Must define all 8 KIZUNA elemental reactions');

  // Order-dependent Melt vs Vapor
  const flashMelt = resolveElementalReaction('ice', 'fire');
  const quenchVapor = resolveElementalReaction('fire', 'ice');
  assert.equal(flashMelt.id, 'flash_melt');
  assert.equal(quenchVapor.id, 'quench_vapor');
  assert.equal(flashMelt.mult, 2.0, 'Ice -> Fire (Flash Melt) must deal 2.0x');
  assert.equal(quenchVapor.mult, 1.5, 'Fire -> Ice (Quench Vapor) must deal 1.5x + chill');

  // Verify live aura application + reaction trigger + eleDmgPct scaling
  const state = createCombatState({ seed: 303 });
  const target = createMobEntity(state, 'mob_tank', 600, 360, 1);
  state.enemies.push(target);

  const first = applyElementalAuraAndReaction(state, target, 'ice', 100, 0, 'base');
  assert.equal(first.reaction, null);
  assert.equal(target.elementalAura, 'ice');

  const secondBase = applyElementalAuraAndReaction(state, target, 'fire', 100, 0, 'base');
  assert.equal(secondBase.reaction?.id, 'flash_melt');
  assert.ok(secondBase.totalDamage >= 195, `Flash Melt base damage should be ~200, got ${secondBase.totalDamage}`);
  assert.equal(target.elementalAura, null, 'Triggering reaction must consume the existing aura');

  // Re-prime with ice and test +50% elemental damage affix + sunfire 3pc avatar scaling
  applyElementalAuraAndReaction(state, target, 'ice', 100, 0, 'base');
  const secondScaled = applyElementalAuraAndReaction(state, target, 'fire', 100, 50, 'sunfire');
  assert.ok(secondScaled.totalDamage > secondBase.totalDamage, 'Elemental reaction must scale with eleDmgPct and 3pc Avatar Form');
});

test('Round 2 Law 10 & 11: Shop & Gem Vendor overhaul (zero Reroll Bands, 10 offers, paid restock)', () => {
  const kizunaHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');
  const lootSrc = fs.readFileSync(path.join(ROOT, 'src', 'game', 'loot_economy.mjs'), 'utf8');
  assert.equal(kizunaHtml.includes('ins-reroll-btn'), false, 'KIZUNA.html must not contain ins-reroll-btn');
  assert.equal(kizunaHtml.includes('rerollItemAffixValues'), false, 'KIZUNA.html must not reference rerollItemAffixValues');
  assert.equal(lootSrc.includes('rerollItemAffixValues'), false, 'loot_economy.mjs must not define rerollItemAffixValues');

  const offers = generateGemVendorOffers(1, 777, 0);
  assert.equal(offers.length, 10, 'Gem Vendor must expose all 10 offers');
  assert.ok(offers.some((o) => o.id === 'obsidian_bastion'), 'Obsidian Bastion must replace removed obsidian_reroll');
  assert.equal(offers.some((o) => o.id === 'obsidian_reroll'), false, 'obsidian_reroll must be completely removed');

  const econ = createStarterEconomy();
  econ.gold = 500;
  econ.gems = 10;
  const cost0 = getGemVendorRestockCost(0, 1);
  assert.equal(cost0, GEM_VENDOR_RESTOCK_BASE_GOLD);
  const res1 = purchaseGemVendorRestock(econ, 1, 0);
  assert.equal(res1.ok, true);
  assert.equal(res1.cost, GEM_VENDOR_RESTOCK_BASE_GOLD);
  assert.equal(econ.gold, 500 - GEM_VENDOR_RESTOCK_BASE_GOLD);
  assert.equal(econ.gemVendorRestocks, 1);
  assert.equal(getGemVendorRestockCost(1, 1), GEM_VENDOR_RESTOCK_BASE_GOLD + GEM_VENDOR_RESTOCK_STEP_GOLD);

  // Buying Obsidian Bastion increments armor & critDmgPct
  const bastion = offers.find((o) => o.id === 'obsidian_bastion');
  const buy = applyGemVendorPurchase(econ, bastion);
  assert.equal(buy.ok, true);
  assert.ok(econ.vendorBuffs.armorMitigationPct >= 8 && econ.vendorBuffs.critDmgPct >= 10);
});

test('Round 2 Law 12 & 13: Character Creation (Sex-tuned options, 6 presets/sex, full-head portrait fit)', () => {
  const maleOpts = getCustomizationOptionsForSex('sev');
  const femaleOpts = getCustomizationOptionsForSex('sevf');
  assert.notDeepEqual(
    maleOpts.hairStyle.map((x) => x.id),
    femaleOpts.hairStyle.map((x) => x.id),
    'Male and Female hair style options must be genuinely distinct'
  );
  assert.notDeepEqual(
    maleOpts.facialHairOrAccessory.map((x) => x.id),
    femaleOpts.facialHairOrAccessory.map((x) => x.id),
    'Male and Female facial/accessory catalogs must be genuinely distinct'
  );
  assert.ok(SEX_SILHOUETTE_PROFILES.sev.shoulderFactor > SEX_SILHOUETTE_PROFILES.sevf.shoulderFactor);

  const malePresets = getCharacterPresetsForSex('sev');
  const femalePresets = getCharacterPresetsForSex('sevf');
  assert.equal(malePresets.length, 6, 'Must have 6 Male presets');
  assert.equal(femalePresets.length, 6, 'Must have 6 Female presets');

  const applied = applyCharacterPreset({ heroBase: 'sevf', name: 'Test' }, femalePresets[2].id, 'sevf');
  assert.equal(applied.heroBase, 'sevf');
  assert.equal(applied.appearance.hairStyle, femalePresets[2].appearance.hairStyle);

  // Full-head framing check across portrait sizes & body types (topY must never clip < 18px)
  const fakeBmp = { width: 120, height: 140 };
  for (const sx of [0.9, 1.0, 1.2]) {
    for (const sy of [0.99, 1.0, 1.07]) {
      const fit = computePortraitFitTransform(fakeBmp, 272, 284, { sx, sy }, 'sev');
      assert.ok(fit.topY >= 18, `Portrait topY clipped (${fit.topY} < 18)`);
      assert.ok(fit.feetY <= 284 - 16, `Portrait feetY clipped (${fit.feetY})`);
    }
  }
});

test('Round 2 Law 14 & 15: Visible equipment & 233/233 per-item animations audit', () => {
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  const audit = auditAll233ItemAnimations();
  assert.equal(audit.total, 233);
  assert.equal(audit.covered, 233, `Expected 233/233 items covered, missing: ${audit.missing.join(', ')}`);
  assert.equal(audit.missing.length, 0);

  // Distinct combat phases produce distinct pose transforms
  const sampleItem = MASTER_233_ITEMS_CATALOG[0];
  const spec = getItemAnimationSpec(sampleItem);
  const pIdle = evaluateItemAnimationPose(spec, 'idle', 10, 0, 'base');
  const pWindup = evaluateItemAnimationPose(spec, 'windup', 14, 0.2, 'base');
  const pCommit = evaluateItemAnimationPose(spec, 'commit', 18, 0.55, 'base');
  assert.notEqual(pWindup.rot, pCommit.rot, 'Windup and Commit must have distinct weapon angles');
  assert.ok(Math.abs(pCommit.dx) > Math.abs(pIdle.dx) || pCommit.scale > pIdle.scale, 'Commit phase must drive forward/flash');
});

test('Round 2 Masked Codex & Audio Mix + Cold-Raster Sync Cap', () => {
  const save = createDefaultSaveData();
  const maskedMob = getMobBestiaryDisplayEntry(save, 'mob_wisp', 'Ember Wisp', BASE_DROP_SKILLS_8.FIRE);
  assert.equal(maskedMob.masked, true);
  assert.equal(maskedMob.name, '???');

  recordMobEncountered(save, 'mob_wisp');
  const unmaskedMob = getMobBestiaryDisplayEntry(save, 'mob_wisp', 'Ember Wisp', BASE_DROP_SKILLS_8.FIRE);
  assert.equal(unmaskedMob.masked, false);
  assert.equal(unmaskedMob.dropSkillName, BASE_DROP_SKILLS_8.FIRE.name);

  const comboSpec = DROP_SKILL_COMBINATIONS_36['FIRE+ICE'];
  assert.equal(getDropComboGrailEntry(save, comboSpec).masked, true);
  recordDiscoveredDropCombo(save, 'FIRE+ICE');
  assert.equal(getDropComboGrailEntry(save, comboSpec).masked, false);

  const reactSpec = ELEMENTAL_REACTIONS_CATALOG.flash_melt;
  assert.equal(getReactionGrailEntry(save, reactSpec).masked, true);
  recordDiscoveredReaction(save, 'flash_melt');
  assert.equal(getReactionGrailEntry(save, reactSpec).masked, false);

  // Audio mix additions
  for (const ev of ['dropSkillFire', 'dropSkillCombo', 'elementalReaction', 'gemVendorRestock']) {
    assert.ok(FOLEY_EVENT_CATALOG.includes(ev), `Audio catalog missing ${ev}`);
    assert.ok(AUDIO_EVENT_THROTTLES_MS[ev] > 0, `Audio throttle missing ${ev}`);
    assert.ok(AUDIO_EVENT_CAPTIONS[ev], `Audio caption missing ${ev}`);
  }

  // KpackStreamer per-frame sync raster budget cap
  const streamer = new KpackStreamer();
  assert.equal(typeof streamer.beginFrame, 'function');
  assert.ok(streamer.maxSyncRasterMsPerFrame <= 2.5);
  assert.ok(streamer.maxSyncRastersPerFrame <= 3);
  streamer.beginFrame();
  assert.equal(streamer._frameSyncRasterCount, 0);
});
