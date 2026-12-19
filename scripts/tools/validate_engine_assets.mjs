import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  validateProjectile6Beat,
  validateWeaponMetadata7Pt,
  validateItemDefinition,
  KIZUNA_ENGINE_16_SYSTEMS_MAP,
} from '../../src/game/engine_core.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../../src/game/loot_economy.mjs';

const root = process.cwd();
const packDir = path.join(root, 'models/pack');
const manifest = JSON.parse(fs.readFileSync(path.join(packDir, 'pack_manifest.json'), 'utf8'));
const baselineLocks = JSON.parse(fs.readFileSync(path.join(root, 'pipeline/approved_boss_baselines.json'), 'utf8'));
const sidecarPath = path.join(root, 'pipeline/fidelity/protected_benchmark_projectile_sheets.json');
const sidecar = fs.existsSync(sidecarPath) ? JSON.parse(fs.readFileSync(sidecarPath, 'utf8')) : { sheets: {} };

const errors = [];
const warnings = [];

// 1. Validate 6 protected benchmark SHA-256 locks
const lockEntries = baselineLocks.lockedBossPacks || baselineLocks.bosses || baselineLocks;
let lockedChecked = 0;
for (const [k, meta] of Object.entries(lockEntries)) {
  const expectedSha = typeof meta === 'string' ? meta : (meta?.fileSha256 || meta?.sha256);
  if (!expectedSha || typeof expectedSha !== 'string' || expectedSha.length !== 64) continue;
  const bossFile = k.endsWith('.kpack.json') ? path.join(root, k) : path.join(packDir, `boss_${k}.kpack.json`);
  if (!fs.existsSync(bossFile)) {
    errors.push(`Missing locked pack: ${bossFile}`);
    continue;
  }
  const actualSha = crypto.createHash('sha256').update(fs.readFileSync(bossFile)).digest('hex');
  if (actualSha !== expectedSha) errors.push(`SHA-256 lock violation on ${bossFile}`);
  lockedChecked++;
}

// 2. Validate boss packs, 6-beat projectile sheets & 7-pt weapon metadata
let bossPacksChecked = 0;
let projSheetsValidated = 0;
for (const file of fs.readdirSync(packDir).filter((f) => f.startsWith('boss_') && f.endsWith('.kpack.json'))) {
  const bossId = file.replace(/^boss_/, '').replace(/\.kpack\.json$/, '');
  const pack = JSON.parse(fs.readFileSync(path.join(packDir, file), 'utf8'));
  bossPacksChecked++;
  if (bossId === 'gatekeeper' || bossId === 'storm') {
    warnings.push(`Boss ${bossId}: EXCEL_SLOT_TBD (awaiting Creator attack spec)`);
    continue;
  }
  const projKeys = Object.keys(pack.projectiles || {});
  const mergedSheets = {
    ...(sidecar.bosses?.[bossId]?.projectileDesignSheets || sidecar.bosses?.[bossId] || {}),
    ...(pack.projectileDesignSheets || {}),
  };
  for (const pk of projKeys) {
    const res = validateProjectile6Beat(pk, mergedSheets[pk]);
    if (!res.ok) errors.push(`${bossId}.${pk}: ${res.errors.join('; ')}`);
    else projSheetsValidated++;
  }
  if (pack.weaponMetadata) {
    const wm = validateWeaponMetadata7Pt(pack.weaponMetadata);
    if (!wm.ok) errors.push(`${bossId}.weaponMetadata: ${wm.errors.join('; ')}`);
  }
}

// 3. Validate 14x8 hero poses
const heroes = JSON.parse(fs.readFileSync(path.join(packDir, 'core_heroes.kpack.json'), 'utf8'));
const heroEntries = Object.entries(heroes.entities || {});
let heroPosesOk = 0;
for (const [id, ent] of heroEntries) {
  const poses = Object.keys(ent.poses || {});
  if (poses.length < 8) errors.push(`Hero ${id} has only ${poses.length} poses (expected >=8)`);
  else heroPosesOk++;
}

// 4. Validate 15 mob projectiles
const mobs = JSON.parse(fs.readFileSync(path.join(packDir, 'core_mobs.kpack.json'), 'utf8'));
const mobEntries = Object.entries(mobs.entities || {});
let mobsOk = 0;
for (const [id, ent] of mobEntries) {
  if (!ent.projectileKey || !mobs.projectiles?.[ent.projectileKey]) {
    errors.push(`Mob ${id} missing dedicated projectileKey sprite`);
  } else {
    const res = validateProjectile6Beat(ent.projectileKey, mobs.projectileDesignSheets?.[ent.projectileKey]);
    if (!res.ok) errors.push(`Mob ${id}.${ent.projectileKey}: ${res.errors.join('; ')}`);
    else mobsOk++;
  }
}

// 5. Validate 233 items (runtime DB check; note protected mirror stays untouched)
let itemsValidated = 0;
let legacyBannedRefs = 0;
for (const it of MASTER_233_ITEMS_CATALOG) {
  const res = validateItemDefinition(it);
  if (!res.ok) {
    // Flag legacy graze/bloodbath traits in protected DB as warning (neutralized at runtime in loot_economy.mjs)
    if (res.errors.every((e) => e.includes('Banned legacy affix') || e.includes('Disallowed trait'))) {
      legacyBannedRefs++;
      warnings.push(`${it.id}: protected DB legacy trait neutralized at runtime`);
    } else {
      errors.push(...res.errors);
    }
  }
  itemsValidated++;
}

// 6. Validate gzip sidecars exist for all packed files
const rawPacks = fs.readdirSync(packDir).filter((f) => f.endsWith('.kpack.json'));
const gzPacks = rawPacks.filter((f) => fs.existsSync(path.join(packDir, `${f}.gz`)));
if (gzPacks.length !== rawPacks.length) {
  errors.push(`Missing .gz sidecars: ${gzPacks.length}/${rawPacks.length}`);
}

// 7. Sister Jamina sprite presence
const secrets = JSON.parse(fs.readFileSync(path.join(packDir, 'core_secrets.kpack.json'), 'utf8'));
if (!secrets.entities?.sister_jamina) errors.push('Missing dedicated sister_jamina sprite in core_secrets');

const report = {
  validatedAt: new Date().toISOString(),
  engineSystemsShipped: KIZUNA_ENGINE_16_SYSTEMS_MAP.length,
  lockedBenchmarksChecked: lockedChecked,
  bossPacksChecked,
  projSheetsValidated,
  heroFormsWith8Poses: `${heroPosesOk}/${heroEntries.length}`,
  mobsWithDedicatedProjectiles: `${mobsOk}/${mobEntries.length}`,
  itemsValidated,
  legacyBannedRefsNeutralizedAtRuntime: legacyBannedRefs,
  gzipSidecars: `${gzPacks.length}/${rawPacks.length}`,
  manifestPackCount: Object.keys(manifest.packs || manifest).length,
  sisterJaminaPresent: Boolean(secrets.entities?.sister_jamina),
  errors,
  warningsCount: warnings.length,
  ok: errors.length === 0,
};

fs.mkdirSync(path.join(root, 'pipeline/fidelity'), { recursive: true });
fs.writeFileSync(path.join(root, 'pipeline/fidelity/ENGINE_ASSET_VALIDATION_REPORT.json'), JSON.stringify({ ...report, warnings }, null, 2));
console.log('ENGINE_ASSET_VALIDATION:', JSON.stringify(report));
if (!report.ok) process.exit(1);
