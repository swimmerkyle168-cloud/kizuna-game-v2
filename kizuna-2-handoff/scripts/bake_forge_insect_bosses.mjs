#!/usr/bin/env node
/**
 * Pre-bake the 3 bespoke Flying Insect, Arachnid Spider, and Ground Insect
 * boss presets into a single runtime manifest consumed directly by the
 * KIZUNA Combat Sandbox (mirrored to both kizuna-2-handoff/models/export and
 * root models/export).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_FORGE_RECIPES,
  bakeRecipeToCanvas2DPack
} from './lib/kizuna_modular_part_kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_EXPORT_DIR = path.resolve(__dirname, '..', 'models', 'export');
const ROOT_EXPORT_DIR = path.resolve(__dirname, '..', '..', 'models', 'export');

const TARGET_IDS = [
  'forge_crimson_hornet',
  'forge_broodmother_widow',
  'forge_scarab_juggernaut'
];

const packs = [];
for (const id of TARGET_IDS) {
  const rec = DEFAULT_FORGE_RECIPES.find((r) => r.id === id);
  if (!rec) throw new Error(`Missing bespoke creature recipe: ${id}`);
  const pack = bakeRecipeToCanvas2DPack(rec, { activePoseId: 'slash' });
  pack._builtinCreatureBoss = true;
  packs.push(pack);
  console.log(
    `[BAKE] ${pack.id} (${pack.archetype}) -> ${pack.part_objects_count} parts, ` +
    `height=${pack.visual_centerline.visible_height_rows}r, dirs=${Object.keys(pack.directions).length}`
  );
}

const payload = JSON.stringify({
  schema_version: 'kizuna_builtin_creature_bosses_v1',
  generated_at: new Date().toISOString(),
  count: packs.length,
  fixtures: packs
});

const outName = 'forge_insect_bosses_runtime.json';
fs.mkdirSync(HANDOFF_EXPORT_DIR, { recursive: true });
fs.writeFileSync(path.join(HANDOFF_EXPORT_DIR, outName), payload);
if (fs.existsSync(ROOT_EXPORT_DIR)) {
  fs.writeFileSync(path.join(ROOT_EXPORT_DIR, outName), payload);
}
console.log(`[OK] Wrote ${outName} (${(payload.length / 1024).toFixed(1)} KB) to handoff & root exports.`);
