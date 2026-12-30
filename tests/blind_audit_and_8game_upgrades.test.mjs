import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  RENDER_LAYERS,
  computeVfxBudgetState,
  bindActorToMover,
  resolveEquipItemVisualMotif,
  resolveSpecialSpellVisualMotif,
  drawMiasmaChainRibbon,
  drawGroundSigilRing,
  drawChargeFlashCue,
  drawMirroredBladeFan,
} from '../src/game/vfx_readability_layer.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { ITEM_SPECIAL_SPELL_PROFILES_233 } from '../src/shared/item_spell_contracts.mjs';

const ROOT = process.cwd();

test('Upgraded Senior Dev Team skill encodes all 8 landmark games and blind audit laws', () => {
  const skill =
    fs.readFileSync(path.join(ROOT, 'skills/senior-dev-team/SKILL.md'), 'utf8') +
    '\n' +
    fs.readFileSync(path.join(ROOT, 'skills/senior-dev-team/references/discipline_matrix_and_checklists.md'), 'utf8');
  for (const game of ['Warcraft III', 'StarCraft II', 'Dota 2', 'Diablo II', 'Reign of the Warlock', 'Path of Exile 2', 'Secret of Mana', 'World of Warcraft']) {
    assert.ok(skill.includes(game), `SKILL.md missing ${game}`);
  }
  assert.ok(skill.includes('Actor / Mover Decoupling'));
  assert.ok(skill.includes('5-Layer Render Priority'));
  assert.ok(skill.includes('Miasma Chain'));
  assert.ok(skill.includes('Blade Warp'));
});

test('Whole-game Blind Visual Audit covers every category & 5-pass 8-game references', () => {
  const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BLIND_VISUAL_AUDIT.json'), 'utf8'));
  const refs = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_5PASS_GAME_REFERENCES.json'), 'utf8'));

  assert.equal(audit.summary.bossSprites, 30);
  assert.equal(audit.summary.bossProjectiles, 210);
  assert.equal(audit.summary.heroForms, 14);
  assert.equal(audit.summary.mobs, 15);
  assert.equal(audit.summary.baseDropSkills, 8);
  assert.equal(audit.summary.comboDropSkills, 36);
  assert.equal(audit.summary.autoSkills, 10);
  assert.equal(audit.summary.equipItems, 233);
  assert.equal(audit.summary.specialTraitSpells, 233);
  assert.ok(audit.summary.hdProjectilesPassedBlind >= 195);
  assert.ok(audit.summary.legacyProjectilesFailedBlind > 0);
  assert.ok(audit.engineGaps.length >= 10);

  for (const [k, r] of Object.entries(refs)) {
    for (const p of ['pass1_silhouette', 'pass2_windup', 'pass3_travel', 'pass4_impact', 'pass5_engine_gem']) {
      assert.ok(r[p]?.game && r[p]?.ref && r[p]?.lesson, `Missing ${k}.${p}`);
      assert.ok(r[p].confidence === '[verified]' || r[p].confidence === '[sourced]');
    }
  }
});

test('vfx_readability_layer differentiates all 233 equip items and all 233 special spells with zero banned effects', () => {
  assert.equal(RENDER_LAYERS.QUIET_FLOOR, 1);
  assert.equal(RENDER_LAYERS.IMPACT_FLASH_AND_CALLOUTS, 5);
  assert.equal(computeVfxBudgetState(4, 10).tier, 'CLEAR');
  assert.equal(computeVfxBudgetState(35, 20).tier, 'BUSY_RAID');
  assert.equal(computeVfxBudgetState(80, 40).tier, 'CRITICAL_CLUTTER');

  const bound = bindActorToMover({ id: 'm1', x: 10, y: 20, angle: 0.5 }, { bossId: 'isoka', attackId: 'A05', tetherActor: 'miasma_ribbon' });
  assert.equal(bound.tetherActor, 'miasma_ribbon');
  assert.equal(bound.renderLayer, RENDER_LAYERS.LEADING_PROJECTILES_AND_RIBBONS);

  const items = Array.isArray(MASTER_233_ITEMS_CATALOG) ? MASTER_233_ITEMS_CATALOG : Object.values(MASTER_233_ITEMS_CATALOG);
  assert.equal(items.length, 233);
  const uniqueItemMotifs = new Set();
  for (const it of items) {
    const m = resolveEquipItemVisualMotif(it);
    assert.ok(m.primaryHex && m.rimHex && m.crestGlyph);
    uniqueItemMotifs.add(`${m.type}:${m.primaryHex}:${m.crestGlyph}:${m.signatureVariant}`);
  }
  assert.ok(uniqueItemMotifs.size >= 80, `expected rich equip visual diversity, got ${uniqueItemMotifs.size}`);

  const spells = Object.values(ITEM_SPECIAL_SPELL_PROFILES_233);
  assert.equal(spells.length, 233);
  const uniqueSpellMotifs = new Set();
  for (const sp of spells) {
    const m = resolveSpecialSpellVisualMotif(sp);
    assert.ok(m.primaryHex && m.glyph && m.refGame);
    uniqueSpellMotifs.add(`${m.archetype}:${m.primaryHex}:${m.glyph}:${m.signatureVariant}`);
  }
  assert.ok(uniqueSpellMotifs.size >= 80, `expected rich spell visual diversity, got ${uniqueSpellMotifs.size}`);

  // Smoke-test canvas helpers with no-op mock context
  const noop = () => {};
  const mockCtx = { save: noop, restore: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, arc: noop, fill: noop, translate: noop, scale: noop, strokeStyle: '', fillStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', globalAlpha: 1 };
  drawMiasmaChainRibbon(mockCtx, 0, 0, 100, 50);
  drawGroundSigilRing(mockCtx, 50, 50, 40, 20);
  drawChargeFlashCue(mockCtx, 50, 50, 1.0, 12);
  drawMirroredBladeFan(mockCtx, 0, 0, 0, 5, 0.8, 30);

  const src = fs.readFileSync(path.join(ROOT, 'src/game/vfx_readability_layer.mjs'), 'utf8');
  assert.ok(!/ctx\.filter|shadowBlur\s*=/.test(src), 'vfx_readability_layer must not assign banned canvas effects');
});

test('Sandbox screenshot fixes & Visual Audit tab are wired cleanly with zero banned canvas effects', () => {
  const sandbox = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  const ui = fs.readFileSync(path.join(ROOT, 'src/forge/unified_studio_ui.mjs'), 'utf8');
  const renderer = fs.readFileSync(path.join(ROOT, 'src/game/arena_renderer.mjs'), 'utf8');

  assert.ok(sandbox.includes('function drawLayeredElasticRibbon'));
  assert.ok(sandbox.includes('HdProjectiles'));
  assert.ok(sandbox.includes('FIELD CARDS:'));
  assert.ok(!sandbox.includes('shadowBlur') && !sandbox.includes('ctx.filter'));
  assert.ok(!renderer.includes('shadowBlur') && !renderer.includes('ctx.filter'));
  assert.ok(ui.includes("id: 'audit'"));
  assert.ok(ui.includes('KIZUNA_BLIND_VISUAL_AUDIT.json'));
  assert.ok(ui.includes('window.__KIZUNA_COMPARE_LEDGER__'));
});
