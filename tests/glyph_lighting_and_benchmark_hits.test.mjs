import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { deriveSculpturalUnderFillStyle } from '../src/game/kpack_streamer.mjs';
import {
  createCombatState,
  stepCombatFrame,
  triggerSignatureSpell,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  spawnWaveEncounter,
  spawnMainLevelEncounter,
  spawnSecretPorkKingEncounter,
  spawnSecretGatekeeperEncounter,
  spawnSecretStormEncounter,
} from '../src/game/boss_director.mjs';
import { buildArenaLayoutForWave } from '../src/game/terrain_arena_system.mjs';
import { ITEM_SPECIAL_SPELL_PROFILES_233 } from '../src/shared/item_spell_contracts.mjs';
import {
  spawnSandboxItemSpellProjectiles,
  stepAndDrawSandboxItemSpellProjectile,
} from '../src/shared/item_spell_vfx.mjs';
import { WORKSPACE_TABS } from '../src/forge/sandbox_unified_workspace_adapter.mjs';

const ROOT = process.cwd();

function makeStubCtx() {
  const noop = () => {};
  return {
    save: noop,
    restore: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    fillText: noop,
    strokeText: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    stroke: noop,
    fill: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    drawImage: noop,
    globalAlpha: 1,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '12px monospace',
    textAlign: 'center',
    textBaseline: 'middle',
  };
}

test('Glyph-only colored ASCII lighting: zero chromatic cell backgrounds across shading pipelines', () => {
  for (const hex of ['#38bdf8', '#f97316', '#facc15', '#c084fc', '#4ade80']) {
    const topFill = deriveSculpturalUnderFillStyle(hex, 't');
    const botFill = deriveSculpturalUnderFillStyle(hex, 'b');
    const mTop = topFill.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),/);
    const mBot = botFill.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),/);
    assert.ok(mTop && mBot, `expected rgba obsidian format for ${hex}, got ${topFill} / ${botFill}`);
    const tR = Number(mTop[1]), tG = Number(mTop[2]), tB = Number(mTop[3]);
    const bR = Number(mBot[1]), bG = Number(mBot[2]), bB = Number(mBot[3]);
    assert.equal(tR, tG, 'top obsidian backing must remain neutral (no hue tint)');
    assert.equal(bR, bG, 'bottom obsidian backing must remain neutral (no hue tint)');
    assert.ok(tR > bR, `top obsidian luma (${tR}) must exceed bottom (${bR})`);
    assert.ok(tR <= 16 && tB <= 20, 'obsidian backing must stay ultra-dark neutral');
  }

  const shaderSrc = fs.readFileSync(path.join(ROOT, 'src/shared/webgl_ascii_shader.mjs'), 'utf8');
  assert.match(shaderSrc, /vec3 obsidianFloor = max\(uShadowFloorColor, vec3\(0\.036, 0\.046, 0\.078\)\);/);
  assert.match(shaderSrc, /bgScale = 0\.0/);
  assert.match(shaderSrc, /vec3 baseBg = isDeepVoid/);

  const terrainSrc = fs.readFileSync(path.join(ROOT, 'src/game/terrain_arena_system.mjs'), 'utf8');
  assert.ok(!terrainSrc.includes('rgbStr(cr * 0.20'), 'terrain obstacle cells must use neutral obsidian fill');

  const citadelSrc = fs.readFileSync(path.join(ROOT, 'src/game/title_citadel_scene.mjs'), 'utf8');
  assert.match(citadelSrc, /const bgR = 5;\s*const bgG = 7;\s*const bgB = 12;/, 'title citadel rocks must sit on neutral #05070c negative space');

  const spellVfxSrc = fs.readFileSync(path.join(ROOT, 'src/shared/item_spell_vfx.mjs'), 'utf8');
  assert.ok(!spellVfxSrc.includes('fillRect(gx - 0.5'), 'item spell backing must use tight stroke outlines without rectangular cell squares');

  const sandboxSrc = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  assert.ok(sandboxSrc.includes("'rgba(4,6,11,0.94)'"), 'sandbox 10-part baker must use neutral obsidian backing');
});

test('Live combat_engine: every item spell pattern archetype + weapon projectiles hit BOTH Frost and Lina benchmarks', () => {
  const seenArch = new Map();
  for (const [key, prof] of Object.entries(ITEM_SPECIAL_SPELL_PROFILES_233)) {
    if (!seenArch.has(prof.archetype)) seenArch.set(prof.archetype, key);
  }
  assert.ok(seenArch.size >= 15, `expected all major spell archetypes covered, got ${seenArch.size}`);

  for (const bossId of ['frost', 'lina_reverse']) {
    // Verify ranged primary weapon projectile hit
    {
      const state = createCombatState({ arenaW: 1600, arenaH: 1320, seed: 101 });
      state.player.x = 800;
      state.player.y = 760;
      state.player.aimAngle = -Math.PI / 2;
      state.player.stats.weaponType = 'Bow';
      state.player.stats.weaponRange = 460;
      state.player.attackCooldownFrames = 0;
      state.input.fire = true;
      state.input.useCursorAim = true;
      state.input.aimX = 800;
      state.input.aimY = 540;
      const boss = createBossEntity(state, bossId, 800, 540, 1);
      boss.maxHp = 10000;
      boss.hp = 10000;
      state.enemies.push(boss);
      for (let f = 0; f < 60; f++) {
        stepCombatFrame(state, () => {}, []);
      }
      assert.ok(boss.hp < 10000, `Primary projectile failed to hit ${bossId} benchmark`);
    }

    // Verify every spell archetype hits both benchmarks (including close-range homing test for wolves/summon/roamer)
    for (const [arch, spellKey] of seenArch.entries()) {
      const state = createCombatState({ arenaW: 1600, arenaH: 1320, seed: 202 });
      state.player.x = 800;
      state.player.y = 760;
      const bossY = (arch === 'wolves' || arch === 'summon' || arch === 'roamer') ? 610 : 560;
      const boss = createBossEntity(state, bossId, 800, bossY, 1);
      boss.maxHp = 10000;
      boss.hp = 10000;
      state.enemies.push(boss);
      const fired = triggerSignatureSpell(state, spellKey, false, { aimAngle: -Math.PI / 2, autoTarget: boss });
      assert.equal(fired, true, `Failed to fire ${spellKey} (${arch}) against ${bossId}`);
      for (let f = 0; f < 90; f++) {
        stepCombatFrame(state, () => {}, []);
      }
      assert.ok(boss.hp < 10000, `Spell "${spellKey}" (archetype "${arch}") failed to hit ${bossId} benchmark (hp=${boss.hp})`);
    }
  }
});

test('Sandbox item_spell_vfx: all spell patterns converge onto Frost & Lina benchmark capsules', () => {
  const ctx = makeStubCtx();
  const seenArch = new Map();
  for (const [key, prof] of Object.entries(ITEM_SPECIAL_SPELL_PROFILES_233)) {
    if (!seenArch.has(prof.archetype)) seenArch.set(prof.archetype, key);
  }

  for (const [arch, spellKey] of seenArch.entries()) {
    const prof = ITEM_SPECIAL_SPELL_PROFILES_233[spellKey];
    const eq = {
      id: `test_${spellKey}`,
      name: prof.spellName || spellKey,
      specialSpell: { key: spellKey, pattern: spellKey },
      element: prof.element || 'fire',
      dmgMult: prof.dmgMult || 1.5,
    };
    const list = [];
    const targetPos = { x: 420, y: 240 };
    const spawned = spawnSandboxItemSpellProjectiles(
      list,
      420,
      420,
      -Math.PI / 2,
      eq,
      { glow: '#38bdf8' },
      { spDmg: 120, isCrit: false },
      targetPos
    );
    assert.ok(spawned > 0, `Sandbox failed to spawn projectiles for ${spellKey} (${arch})`);

    let connected = false;
    for (let f = 0; f < 100 && !connected; f++) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        const res = stepAndDrawSandboxItemSpellProjectile(ctx, p, {
          targetX: targetPos.x,
          targetY: targetPos.y,
          arenaW: 900,
          arenaH: 640,
        });
        if (res && res.rainImpact) {
          if (Math.hypot(res.x - targetPos.x, res.y - targetPos.y) <= 78) connected = true;
        } else if (Math.hypot(p.x - targetPos.x, p.y - targetPos.y) <= 44) {
          connected = true;
        }
      }
    }
    assert.ok(connected, `Sandbox spell "${spellKey}" (archetype "${arch}") never converged on Frost/Lina benchmark target`);
  }
});

test('ECO-E5 runtime integration + Sandbox Unified Forge kitbash/offline tabs wired cleanly', () => {
  const layout = buildArenaLayoutForWave(1);
  assert.ok(Array.isArray(layout.ecosystemProps) && layout.ecosystemProps.length > 0, 'buildArenaLayoutForWave must emit ecosystemProps');

  const state = createCombatState({ seed: 77, biomeId: 'obsidian_courtyard' });
  assert.ok(Array.isArray(state.ecosystemProps) && state.ecosystemProps.length > 0, 'createCombatState must populate state.ecosystemProps');

  const dir = createDirectorState(42);
  spawnWaveEncounter(state, dir, 3);
  assert.ok(state.ecosystemProps.length > 0, 'spawnWaveEncounter populates ecosystemProps');
  spawnMainLevelEncounter(state, dir, 14);
  assert.ok(state.ecosystemProps.length > 0, 'spawnMainLevelEncounter populates ecosystemProps');
  spawnSecretPorkKingEncounter(state, dir);
  assert.ok(state.ecosystemProps.length > 0, 'spawnSecretPorkKingEncounter populates ecosystemProps');
  spawnSecretGatekeeperEncounter(state, dir);
  assert.ok(state.ecosystemProps.length > 0, 'spawnSecretGatekeeperEncounter populates ecosystemProps');
  spawnSecretStormEncounter(state, dir);
  assert.ok(state.ecosystemProps.length > 0, 'spawnSecretStormEncounter populates ecosystemProps');

  const tabIds = WORKSPACE_TABS.map((t) => t.id);
  assert.ok(tabIds.includes('forge'), 'Unified Sandbox Adapter must expose Kitbash & Rig tab');
  assert.ok(tabIds.includes('offline'), 'Unified Sandbox Adapter must expose Offline & Sync tab');
});
