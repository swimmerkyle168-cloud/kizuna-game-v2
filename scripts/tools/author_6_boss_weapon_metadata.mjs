import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const packDir = path.join(root, 'models/pack');

// Accurate 7-point weaponMetadata for the 6 non-locked bosses lacking it.
// Zero neutral or attack sprite cells are modified!
const SPECS = {
  conductor: {
    ownerId: 'conductor',
    ownerName: 'The Conductor',
    weaponName: 'Resonance Baton Staff',
    attackClass: 'projectile_and_zone',
    gripSocket: 'HAND_CAST_R',
    tipSocket: 'WEAPON_TIP_R',
    edgeDirection: 'tip_forward_downbeat',
    swingPivot: 'WRIST_R',
    bladeLeadsRule: 'baton_tip_leads_chord_release',
    commitFrame: 10,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
  isoka: {
    ownerId: 'isoka',
    ownerName: 'Isoka',
    weaponName: 'Storm-Arc Conduit Blades',
    attackClass: 'melee_arc_and_lightning_projectile',
    gripSocket: 'HAND_GRIP_R',
    tipSocket: 'WEAPON_TIP_R',
    edgeDirection: 'outer_edge_forward_sweep',
    swingPivot: 'SHOULDER_R',
    bladeLeadsRule: 'arc_edge_leads_bolt_emission',
    commitFrame: 9,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
  pip: {
    ownerId: 'pip',
    ownerName: 'Pip (Twin Finale)',
    weaponName: 'Crowned Banana-Crest Scepter',
    attackClass: 'twin_projectile_and_slam',
    gripSocket: 'HAND_GRIP_R',
    tipSocket: 'WEAPON_TIP_R',
    edgeDirection: 'scepter_head_forward',
    swingPivot: 'ELBOW_R',
    bladeLeadsRule: 'head_face_leads_never_hilt',
    commitFrame: 10,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
  pop: {
    ownerId: 'pop',
    ownerName: 'Pop (Twin Finale)',
    weaponName: 'Inverted Mirror Lantern Blade',
    attackClass: 'twin_projectile_and_sweep',
    gripSocket: 'HAND_GRIP_L',
    tipSocket: 'WEAPON_TIP_L',
    edgeDirection: 'mirror_edge_forward',
    swingPivot: 'ELBOW_L',
    bladeLeadsRule: 'lantern_edge_leads_never_hilt',
    commitFrame: 10,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
  starweaver: {
    ownerId: 'starweaver',
    ownerName: 'Starweaver',
    weaponName: 'Astral Loom Spindle Staff',
    attackClass: 'projectile_array',
    gripSocket: 'HAND_CAST_R',
    tipSocket: 'WEAPON_TIP_R',
    edgeDirection: 'spindle_point_forward',
    swingPivot: 'WRIST_R',
    bladeLeadsRule: 'spindle_tip_draws_thread_release',
    commitFrame: 11,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
  sugarplum: {
    ownerId: 'sugarplum',
    ownerName: 'Sugarplum',
    weaponName: 'Peppermint Star-Wand',
    attackClass: 'projectile_and_summon',
    gripSocket: 'HAND_CAST_R',
    tipSocket: 'WEAPON_TIP_R',
    edgeDirection: 'star_crest_forward',
    swingPivot: 'WRIST_R',
    bladeLeadsRule: 'star_crest_leads_flourish_cast',
    commitFrame: 10,
    mirrorCheckRequired: true,
    neutralBodyLocked: true,
  },
};

const updated = [];
for (const [bossId, wm] of Object.entries(SPECS)) {
  const file = path.join(packDir, `boss_${bossId}.kpack.json`);
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  pack.weaponMetadata = wm;
  const raw = Buffer.from(JSON.stringify(pack));
  fs.writeFileSync(file, raw);
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(`${file}.gz`, gz);
  updated.push({ bossId, rawMB: Number((raw.length / 1048576).toFixed(2)), gzMB: Number((gz.length / 1048576).toFixed(2)) });
}

console.log('AUTHORED_6_BOSS_WEAPON_META_OK', JSON.stringify(updated));
