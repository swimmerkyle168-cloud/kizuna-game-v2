#!/usr/bin/env node
/**
 * scripts/tools/build_biome_architecture_glbs.mjs
 *
 * FL-09: Generates the 5 canonical global-craft architectural biome prop .glb assets
 * under models/glb/props/ using Three.js LatheGeometry + vertex-color Dota 2 value
 * gradient grounding + the verified binary GLB serializer from lore_factory_ingest.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { exportGeometryToGlbBuffer } from './lore_factory_ingest.mjs';

const OUT_DIR = path.resolve('models/glb/props');

export const BIOME_ARCHITECTURE_GLB_SPECS = Object.freeze([
  {
    biomeId: 'obsidian_courtyard',
    filename: 'obsidian_dougong_pillar.glb',
    name: 'obsidian_dougong_pillar',
    segments: 8,
    baseColor: [0.16, 0.20, 0.28],
    topColor: [0.76, 0.72, 0.60],
    profile: [
      [0.01, 0.0], [0.72, 0.0], [0.68, 0.24], [0.42, 0.36],
      [0.36, 1.55], [0.48, 1.66], [0.64, 1.78], [0.76, 1.92],
      [0.54, 2.02], [0.34, 2.28], [0.58, 2.40], [0.78, 2.52],
      [0.32, 2.74], [0.16, 2.98], [0.01, 3.12],
    ],
  },
  {
    biomeId: 'amber_catacombs',
    filename: 'zimbabwe_chevron_monolith.glb',
    name: 'zimbabwe_chevron_monolith',
    segments: 12,
    baseColor: [0.22, 0.17, 0.12],
    topColor: [0.80, 0.64, 0.38],
    profile: [
      [0.01, 0.0], [0.78, 0.0], [0.74, 0.45], [0.68, 0.90],
      [0.72, 1.02], [0.60, 1.50], [0.64, 1.62], [0.52, 2.15],
      [0.56, 2.26], [0.42, 2.78], [0.30, 3.05], [0.14, 3.24],
      [0.01, 3.35],
    ],
  },
  {
    biomeId: 'sunken_foundry',
    filename: 'coricancha_crucible_pylon.glb',
    name: 'coricancha_crucible_pylon',
    segments: 4,
    baseColor: [0.15, 0.13, 0.12],
    topColor: [0.86, 0.56, 0.24],
    profile: [
      [0.01, 0.0], [0.82, 0.0], [0.74, 0.58], [0.78, 0.66],
      [0.64, 1.25], [0.68, 1.34], [0.54, 1.92], [0.70, 2.08],
      [0.62, 2.42], [0.40, 2.48], [0.48, 2.72], [0.20, 2.90],
      [0.01, 2.96],
    ],
  },
  {
    biomeId: 'briar_abyss',
    filename: 'taprohm_marajoara_root_pier.glb',
    name: 'taprohm_marajoara_root_pier',
    segments: 10,
    baseColor: [0.10, 0.19, 0.15],
    topColor: [0.52, 0.66, 0.46],
    profile: [
      [0.01, 0.0], [0.84, 0.0], [0.66, 0.34], [0.52, 0.78],
      [0.44, 1.26], [0.56, 1.54], [0.40, 1.95], [0.60, 2.18],
      [0.48, 2.45], [0.34, 2.76], [0.22, 2.96], [0.01, 3.08],
    ],
  },
  {
    biomeId: 'astral_sanctum',
    filename: 'intihuatana_armillary_spire.glb',
    name: 'intihuatana_armillary_spire',
    segments: 16,
    baseColor: [0.14, 0.16, 0.28],
    topColor: [0.88, 0.78, 0.48],
    profile: [
      [0.01, 0.0], [0.76, 0.0], [0.70, 0.28], [0.50, 0.56],
      [0.54, 0.68], [0.28, 1.15], [0.62, 1.56], [0.66, 1.72],
      [0.24, 2.12], [0.36, 2.38], [0.18, 2.86], [0.08, 3.24],
      [0.01, 3.40],
    ],
  },
]);

function buildArchitectureGeometry(spec) {
  const pts = spec.profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geom = new THREE.LatheGeometry(pts, spec.segments);
  geom.computeVertexNormals();
  const pos = geom.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const maxY = Math.max(0.01, spec.profile[spec.profile.length - 1][1]);
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hT = Math.max(0, Math.min(1, y / maxY));
    const keySide = Math.max(0, Math.min(1, 0.5 + (-x + z) * 0.25));
    const shade = 0.72 + keySide * 0.28;
    colors[i * 3] = (spec.baseColor[0] + (spec.topColor[0] - spec.baseColor[0]) * hT) * shade;
    colors[i * 3 + 1] = (spec.baseColor[1] + (spec.topColor[1] - spec.baseColor[1]) * hT) * shade;
    colors[i * 3 + 2] = (spec.baseColor[2] + (spec.topColor[2] - spec.baseColor[2]) * hT) * shade;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geom;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const written = [];
for (const spec of BIOME_ARCHITECTURE_GLB_SPECS) {
  const geom = buildArchitectureGeometry(spec);
  const glb = exportGeometryToGlbBuffer(geom, { name: spec.name, socket: 'GROUND_ANCHOR' });
  const outPath = path.join(OUT_DIR, spec.filename);
  fs.writeFileSync(outPath, glb);
  geom.dispose();
  written.push({ biomeId: spec.biomeId, filename: spec.filename, bytes: glb.length });
}
console.log(JSON.stringify({ ok: true, count: written.length, props: written }, null, 2));
