#!/usr/bin/env node
/**
 * KIZUNA Boss-Body-First Roster Pipeline & Controlled Effect-Polish Queue Builder
 *
 * Implements Sections 1–13 of the KIZUNA Boss-Body-First Roster Pipeline with
 * Attack-Effect Placeholder Contract:
 *   1. Updates /pipeline/authority/lina_reverse.authority.json (Next-Boss Authority Record)
 *   2. Generates /pipeline/lina_reverse_7_attacks_contracts.json (Lina Reverse 7-Attack Body & Effect Interfaces)
 *   3. Generates /pipeline/lina_reverse_neutral_model_checkpoint_plan.json (Dissection Summary + Neutral 3D Checkpoint Plan)
 *   4. Generates /pipeline/roster_body_production_queue.json & updates /pipeline/production_queue.json
 *   5. Generates /pipeline/effect_polish_queue.json & /pipeline/effect_polish_queue.md (ranked by the 7 Section-7 criteria)
 *
 * Strictly preserves KIZUNA_Complete_Edition.html untouched.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const LIVE_GAME_EXPECTED_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function sha256File(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

const rows27 = readJson('public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json');
const linaRow = rows27.find((r) => r.row === 1);
const frostContracts = readJson('pipeline/frost_7_attacks_contracts.json');
const linaDisassembly = readJson('models/source/lina/lina_disassembly_report.json');

/* ============================================================================
 * 1. NEXT-BOSS AUTHORITY RECORD: LINA REVERSE (/pipeline/authority/lina_reverse.authority.json)
 * ============================================================================ */

const linaAuthorityRecord = {
  schema_version: '1.1.0-authority-record',
  runtime_id: 'lina_reverse',
  roster_preview_id: 'lina',
  historical_display_name: 'Pyre / Pyro',
  current_display_name: 'Lina Reverse',
  canonical_roster_slot: 'Boss #1 (Wave 1) / Calibration Class #2 (Body/Dress/Sword vs Fire Envelope)',
  owner_guard: 'Separated 27-mask crimson/gold battle-dress spellsword sprite remains strictly assigned to Lina Reverse; legacy name Pyre is retired.',
  primary_authority: 'public/assets/aistudio/pyre_a2690e86.json',
  authority_sha256: linaDisassembly.golden_fixture.source_json_sha256,
  source_concept_tile: linaDisassembly.golden_fixture.source_concept_tile_path,
  source_concept_tile_sha256: linaDisassembly.golden_fixture.source_concept_tile_sha256,
  golden_recomposition_sha256: linaDisassembly.golden_fixture.golden_render_sha256,
  excel_mechanical_authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1',
  body_plan: 'biped_grounded_split_dress',
  primary_casting_instrument: 'RIGHT_HAND_GREATSWORD_AND_LEFT_HAND_PYRO_PALM',
  weapon_ownership_contract: {
    right_hand_weapon: 'SOLAR_STEEL_GREATSWORD (grip, crossguard, blade, SWORD_TIP)',
    left_hand_instrument: 'PYRO_CASTING_PALM (LEFT_HAND_ORB_SOCKET)',
    torso_source: 'CHEST_FIRE_CORE (chest_fire_source)'
  },
  primary_release_sockets: [
    'LEFT_HAND_ORB_SOCKET',
    'SWORD_TIP',
    'CHEST_FIRE_SOURCE',
    'GROUND_ANCHOR'
  ],
  explicit_creator_updates: [
    'Current display name locked as Lina Reverse (renamed from Pyro / Pyre per Excel Row 1)',
    'Separate physical body, hidden rigging legs/feet, fitted crimson/gold bodice, divided left/centre/right/rear dress panels, greatsword, rear flames, attached fire, front flames, and reflected firelight BEFORE 3D modelling',
    'Do not merge outer flame columns into the physical body silhouette or hurtbox',
    'Preserve 100.0% neutral recomposition parity (3716/3716 active cells) across 27 binary semantic masks',
    'Seven attacks must be distinguishable from body-only performance (Fireball palm cast vs 8-Orb 360 ring vs Diablo-2 Fire Nova vs Dual-hand Flamethrower vs 5s Meteor call vs Chinese Fire Seal "火" inscription vs 4s narrow Blue Lightning OHK beam)'
  ],
  superseded_references: [
    {
      reference_id: 'LEGACY_PYRE_MERGED_FLAME_SILHOUETTE',
      status: 'SUPERSEDED',
      reason: 'Treated rear and front fire columns as rigid body mass; replaced by 27-mask physical-vs-fire separation.'
    },
    {
      reference_id: 'LEGACY_32X32_PROJ_PYRE_PLACEHOLDER',
      status: 'SUPERSEDED',
      reason: 'Generic bright fallback projectile prohibited by Section 4; replaced by CANONICAL_PROVISIONAL soft micro-glyph effect contracts.'
    }
  ],
  secondary_references: [
    {
      path: 'models/source/lina/lina_disassembly_report.json',
      sha256: sha256File('models/source/lina/lina_disassembly_report.json'),
      role: 'Completed 27-mask semantic dissection achieving 100.0% neutral recomposition parity (3716/3716 cells)'
    },
    {
      path: 'LINA_MASTER_5COL_DISSECTION_SHEET.png',
      sha256: sha256File('LINA_MASTER_5COL_DISSECTION_SHEET.png'),
      role: 'Visual 5-column dissection proof (Full Composite, Physical Body Only, Garments+Sword, Fire Depth Layers, Hidden Rig+Sockets)'
    }
  ],
  prohibited_references: [
    'Flattened orange flame-column silhouette treating flames as physical body',
    'Rigid whole-sprite tilting instead of articulated shoulder/elbow/wrist/hip/knee/ankle/dress rig',
    'Generic bright fallback diamond/orb/square projectiles'
  ],
  unresolved_decisions: [
    'Two occluded upper-thigh transition zones (x=58..60,y=46..51 and x=71..73,y=49..53) assigned to LINA_LEG_RIGHT and LINA_LEG_LEFT for continuous hidden-leg rigging and flagged in lina_uncertain_mask.png for creator confirmation.'
  ],
  approval_status: 'READY_FOR_AUTHORITY_AND_SEGMENTATION_CREATOR_REVIEW'
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/authority/lina_reverse.authority.json'),
  JSON.stringify(linaAuthorityRecord, null, 2)
);

/* ============================================================================
 * 2. LINA REVERSE 7-ATTACK BODY & EFFECT-INTERFACE CONTRACTS
 *    (/pipeline/lina_reverse_7_attacks_contracts.json)
 * ============================================================================ */

const LINA_ATTACK_CONTRACTS = [
  {
    attack_id: 'A01',
    slot: 1,
    slot_code: 'ATK 1',
    spreadsheet_key: 'attack 1',
    attack_name: 'Solar Fireball',
    excel_verbatim: linaRow.attacks['attack 1'],
    body_performance_contract: {
      intent: 'Grounded split-step; torso rotates 18deg left; right hand lowers greatsword to rear low guard while left casting hand rises to chest core',
      formation_pose: 'Left palm cups ignite at chest_fire_source, drawing ember spiral into LEFT_HAND_ORB_SOCKET',
      load: 'Left shoulder coils back; right foot anchors weight; divided dress panels flare backward from thermal updraft',
      commitment: 'Torso snaps forward; left arm extends straight along aim ray',
      release_activation_pose: 'Crisp single-palm forward shove at F07 releasing concentrated fireball from LEFT_HAND_ORB_SOCKET',
      follow_through: 'Left fingers spread open along trajectory; greatsword counter-balances behind right hip',
      recoil: 'Left wrist and shoulder absorb 4px backward thermal kick',
      recovery: 'Return left hand to raised guard and settle dress panels to grounded neutral'
    },
    effect_interface: {
      attack_id: 'A01',
      attack_name: 'Solar Fireball',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.attack 1',
      attack_class: 'LINEAR_SINGLE_PROJECTILE',
      formation_origin: {
        type: 'SOCKET',
        id: 'LEFT_HAND_ORB_SOCKET'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_L',
        'elbow_L',
        'wrist_L',
        'hand_L',
        'LEFT_HAND_ORB_SOCKET'
      ],
      release_socket: 'LEFT_HAND_ORB_SOCKET',
      release_frame: 7,
      telegraph: {
        geometry: 'NARROW_LINEAR_EMBER_CORRIDOR',
        origin: 'LEFT_HAND_GROUND_PROJECTION',
        orientation: 'BOSS_TO_TARGET_RAY',
        warning_start: 1,
        locked_start: 5,
        active_start: 7,
        expired_start: 11
      },
      active_asset_class: 'SCULPTED_SOLAR_FIREBALL_PROJECTILE',
      trajectory: 'LINEAR_TOWARD_TARGET',
      contact_point: 'FIREBALL_LEADING_CORE_ON_TARGET',
      impact_class: 'COMPACT_SOLAR_EMBER_BURST',
      residue_class: 'LOCAL_SCORCH_EMBER_PATCH',
      collision_owner: 'LINA_A01_FIREBALL',
      damage_owner: 'LINA_A01_FIREBALL',
      status_owner: 'LINA_A01_FIREBALL',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'damage_numeric',
        'windup_duration_s',
        'projectile_speed_px_s',
        'range_px',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A02',
    slot: 2,
    slot_code: 'ATK 2',
    spreadsheet_key: 'attack 2',
    attack_name: '360 Eight-Fireball Ring',
    excel_verbatim: linaRow.attacks['attack 2'],
    body_performance_contract: {
      intent: 'Wide centered stance; both knees bend; greatsword sweeps low in a circular horizontal arc around waist',
      formation_pose: 'Right sword tip and left palm trace an equidistant 8-node halo ring at 45deg intervals around Lina',
      load: 'Torso rises as all 8 orbital fireballs ignite and lock at equal radius around pelvis/chest',
      commitment: 'Shoulders draw inward then snap radially outward in a twin-arm release cross',
      release_activation_pose: 'Both arms fling outward at F07 launching all 8 fireballs simultaneously along 8 linear radial rays',
      follow_through: 'Cape-like rear hair and divided skirt hems whip outward symmetrically',
      recoil: 'Vertical torso compression as 360 thrust dissipates',
      recovery: 'Greatsword returns to right-hand diagonal guard'
    },
    effect_interface: {
      attack_id: 'A02',
      attack_name: '360 Eight-Fireball Ring',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.attack 2',
      attack_class: 'RADIAL_8_PROJECTILE_RING_BURST',
      formation_origin: {
        type: 'WORLD',
        id: 'SELF_ORBITAL_8_NODE_RING'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_L_and_shoulder_R',
        'LEFT_HAND_ORB_SOCKET_and_SWORD_TIP',
        'SELF_ORBITAL_8_NODE_RING'
      ],
      release_socket: 'SELF_ORBITAL_8_NODE_RING',
      release_frame: 7,
      telegraph: {
        geometry: 'SELF_ORBITAL_RING_PLUS_8_EQUIDISTANT_RADIAL_RAYS',
        origin: 'BOSS_GROUND_ANCHOR',
        orientation: 'RADIAL_8_VECTORS_45DEG_EQUAL_SPACING',
        warning_start: 1,
        locked_start: 5,
        active_start: 7,
        expired_start: 12
      },
      active_asset_class: 'EIGHT_EQUIDISTANT_RADIAL_FIREBALLS',
      trajectory: 'EIGHT_LINEAR_RADIAL_LINES_FROM_ORBIT_RING',
      contact_point: 'INDIVIDUAL_RADIAL_FIREBALL_CORE',
      impact_class: 'DIRECTIONAL_EMBER_SHATTER',
      residue_class: 'RADIAL_CHAR_MARKS',
      collision_owner: 'LINA_A02_RING_FIREBALL',
      damage_owner: 'LINA_A02_RING_FIREBALL',
      status_owner: 'LINA_A02_RING_FIREBALL',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'damage_numeric',
        'orbit_radius_px',
        'projectile_speed_px_s',
        'range_px',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A03',
    slot: 3,
    slot_code: 'ATK 3',
    spreadsheet_key: 'attack 3',
    attack_name: 'Diablo-Style Fire Nova Ring',
    excel_verbatim: linaRow.attacks['attack 3'],
    body_performance_contract: {
      intent: 'Deep grounded crouch; right hand reverses greatsword grip pointing SWORD_TIP straight down toward floor anchor',
      formation_pose: 'Greatsword plunges into ground_anchor; left palm presses onto sword pommel',
      load: 'Concentrated white-hot thermal ring compresses tightly around planted boots',
      commitment: 'Back arches and head throws back as ground pressure peaks',
      release_activation_pose: 'Explosive upward torso pulse at F07 driving a solid continuous expanding ring of fire outward across the floor',
      follow_through: 'Skirt panels lift vertically from ground thermal wave',
      recoil: 'Boots brace against radial ground shockwave',
      recovery: 'Unplant greatsword from floor and return to neutral stance'
    },
    effect_interface: {
      attack_id: 'A03',
      attack_name: 'Diablo-Style Fire Nova Ring',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.attack 3',
      attack_class: 'EXPANDING_SOLID_RADIAL_NOVA_RING',
      formation_origin: {
        type: 'GROUND',
        id: 'GROUND_ANCHOR'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_R',
        'hand_R',
        'sword_grip',
        'sword_blade_mid',
        'SWORD_TIP',
        'GROUND_ANCHOR'
      ],
      release_socket: 'GROUND_ANCHOR',
      release_frame: 7,
      telegraph: {
        geometry: 'EXPANDING_CONCENTRIC_ANNULUS_WAVEFRONT',
        origin: 'BOSS_GROUND_ANCHOR',
        orientation: 'RADIAL_360_CONTINUOUS_RING',
        warning_start: 1,
        locked_start: 5,
        active_start: 7,
        expired_start: 13
      },
      active_asset_class: 'CONTINUOUS_SOLID_FIRE_NOVA_WAVEFRONT',
      trajectory: 'RADIAL_OUTWARD_FLOOR_EXPANSION',
      contact_point: 'EXPANDING_RING_PERIMETER_WAVEFRONT',
      impact_class: 'PERIMETER_FLAME_SEAR_BURST',
      residue_class: 'CONCENTRIC_SCORCHED_ASH_RING',
      collision_owner: 'LINA_A03_FIRE_NOVA_RING',
      damage_owner: 'LINA_A03_FIRE_NOVA_RING',
      status_owner: 'LINA_A03_FIRE_NOVA_RING',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'damage_numeric',
        'max_nova_radius_px',
        'expansion_speed_px_s',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A04',
    slot: 4,
    slot_code: 'ATK 4',
    spreadsheet_key: 'attack 4',
    attack_name: 'Twin-Palm Flamethrower Cone',
    excel_verbatim: linaRow.attacks['attack 4'],
    body_performance_contract: {
      intent: 'Forward lunging brace; right hand locks greatsword across back/hip mount so both palms can join in front of chest',
      formation_pose: 'Left and right wrists lock together at chest height forming a twin-palm nozzle',
      load: 'Chest expands deeply; rear fire plumes draw forward over shoulders into twin palms',
      commitment: 'Front knee bends into a heavy recoil-absorbing lean toward player',
      release_activation_pose: 'Sustained twin-hand forward flamethrower stream erupts from locked palms across forward cone',
      follow_through: 'Upper torso braces with subtle continuous thermal vibration during stream',
      recoil: 'Front boot slides back 2 cells under sustained jet pressure',
      recovery: 'Hands separate, right hand re-grips greatsword hilt, torso straightens'
    },
    effect_interface: {
      attack_id: 'A04',
      attack_name: 'Twin-Palm Flamethrower Cone',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.attack 4',
      attack_class: 'SUSTAINED_DIRECTIONAL_CONE_STREAM',
      formation_origin: {
        type: 'SOCKET',
        id: 'LEFT_HAND_ORB_SOCKET'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_L_and_shoulder_R',
        'elbow_L_and_elbow_R',
        'wrist_L_and_wrist_R',
        'LEFT_HAND_ORB_SOCKET'
      ],
      release_socket: 'LEFT_HAND_ORB_SOCKET',
      release_frame: 6,
      telegraph: {
        geometry: 'FORWARD_SECTOR_FLAMETHROWER_CONE',
        origin: 'TWIN_PALM_NOZZLE_PROJECTION',
        orientation: 'BOSS_TO_TARGET_CONE_35DEG',
        warning_start: 1,
        locked_start: 4,
        active_start: 6,
        expired_start: 13
      },
      active_asset_class: 'CONTINUOUS_MICRO_GLYPH_FLAME_JET_CONE',
      trajectory: 'EXPANDING_FORWARD_CONE_STREAM',
      contact_point: 'FLAME_CONE_INTERIOR_VOLUME',
      impact_class: 'CONTINUOUS_EMBER_WASH',
      residue_class: 'FAN_SHAPED_CINDER_SCORCH',
      collision_owner: 'LINA_A04_FLAMETHROWER_CONE',
      damage_owner: 'LINA_A04_FLAMETHROWER_CONE',
      status_owner: 'LINA_A04_FLAMETHROWER_CONE',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'damage_per_tick',
        'cone_angle_deg',
        'cone_length_px',
        'channel_duration_s',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A05',
    slot: 5,
    slot_code: 'SIG 1',
    spreadsheet_key: 'signature attack1',
    attack_name: 'Five-Second Meteor & Pepper Shards',
    excel_verbatim: linaRow.attacks['signature attack1'],
    body_performance_contract: {
      intent: 'Commanding skyward stance; head tilts upward; greatsword raises high overhead in right hand while left hand points skyward',
      formation_pose: 'SWORD_TIP pierces upward thermal column, feeding 5.0s sky-beacon above target area',
      load: 'Rear flame wings climb vertically over 5.0s telegraph; left hand makes 3-4 distinct secondary beckoning beats for the smaller pepper meteors',
      commitment: 'Greatsword slashes sharply downward from zenith toward target ground coordinate',
      release_activation_pose: 'Primary meteor and 3-4 smaller satellite meteors descend onto their telegraphed ground impact rings',
      follow_through: 'Greatsword held in low forward point as meteor craters detonate',
      recoil: 'Dress and hair whip backward from distant shockwave',
      recovery: 'Measured return from low sword point to neutral guard'
    },
    effect_interface: {
      attack_id: 'A05',
      attack_name: 'Five-Second Meteor & Pepper Shards',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.signature attack1',
      attack_class: 'DELAYED_PRIMARY_METEOR_PLUS_SATELLITE_PEPPER_AOE',
      formation_origin: {
        type: 'TARGET',
        id: 'TARGET_METEOR_CLUSTER_ZONES'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_R',
        'hand_R',
        'SWORD_TIP_OVERHEAD',
        'sky_zenith_conduit',
        'TARGET_METEOR_CLUSTER_ZONES'
      ],
      release_socket: 'SWORD_TIP',
      release_frame: 8,
      telegraph: {
        geometry: 'PRIMARY_METEOR_CIRCLE_PLUS_3_TO_4_SMALLER_SATELLITE_CIRCLES_5S',
        origin: 'TARGET_GROUND_CLUSTER',
        orientation: 'DIAGONAL_SKY_DESCENT_TO_FLOOR_CIRCLES',
        warning_start: 1,
        locked_start: 6,
        active_start: 8,
        expired_start: 14
      },
      active_asset_class: 'PRIMARY_SOLAR_METEOR_AND_3_SATELLITE_METEORS',
      trajectory: 'HIGH_ALTITUDE_DESCENT_ONTO_TELEGRAPHED_CIRCLES',
      contact_point: 'GROUND_IMPACT_CIRCLES_PRIMARY_AND_SATELLITES',
      impact_class: 'CRATER_DETONATION_PLUS_PEPPER_SHOCKWAVES',
      residue_class: 'MOLTEN_CRATER_AND_3_SMALL_SCORCH_PITS',
      collision_owner: 'LINA_A05_METEOR_CLUSTER',
      damage_owner: 'LINA_A05_METEOR_CLUSTER',
      status_owner: 'LINA_A05_METEOR_CLUSTER',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'primary_meteor_radius_px',
        'satellite_meteor_radius_px',
        'damage_primary',
        'damage_satellite',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A06',
    slot: 6,
    slot_code: 'SIG 5',
    spreadsheet_key: 'signature attack 5',
    attack_name: 'Chinese Fire Seal ("火") Eruption',
    excel_verbatim: linaRow.attacks['signature attack 5'],
    body_performance_contract: {
      intent: 'Ritual calligraphy stance; greatsword plants upright at left hip while right & left hands form twin finger-seal mudra',
      formation_pose: 'Left casting hand traces the four strokes of the traditional Chinese character "火" (Fire) in mid-air',
      load: 'Over the 5.0s telegraph, each stroke of "火" and its enclosing flame circle locks onto the arena floor under the target',
      commitment: 'Both palms turn upward and clench simultaneously at 5.0s lock',
      release_activation_pose: 'Sharp upward twin-palm lift at F08 causing the inscribed "火" seal circle to erupt into a vertical pillar of fire',
      follow_through: 'Arms remain raised in ritual seal lock while the glyph pillar burns',
      recoil: 'Subtle backward weight shift on rear heel',
      recovery: 'Release mudra, re-grip greatsword in right hand, return to neutral'
    },
    effect_interface: {
      attack_id: 'A06',
      attack_name: 'Chinese Fire Seal ("火") Eruption',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.signature attack 5',
      attack_class: 'REMOTE_FLOOR_GLYPH_SEAL_DELAYED_ERUPTION',
      formation_origin: {
        type: 'TARGET',
        id: 'TARGET_FLOOR_HUO_SEAL_CIRCLE'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_L',
        'hand_L_calligraphy_trace',
        'LEFT_HAND_ORB_SOCKET',
        'TARGET_FLOOR_HUO_SEAL_CIRCLE'
      ],
      release_socket: 'LEFT_HAND_ORB_SOCKET',
      release_frame: 8,
      telegraph: {
        geometry: 'FLAME_CIRCLE_ENCLOSING_CHINESE_CHARACTER_HUO_5S',
        origin: 'TARGET_GROUND_POSITION',
        orientation: 'PLANAR_FLOOR_INSCRIPTION_UPWARD_PILLAR',
        warning_start: 1,
        locked_start: 6,
        active_start: 8,
        expired_start: 14
      },
      active_asset_class: 'ERUPTING_HUO_CHARACTER_FLAME_PILLAR',
      trajectory: 'STATIONARY_FLOOR_SEAL_VERTICAL_ERUPTION',
      contact_point: 'INSCRIBED_FLAME_CIRCLE_FOOTPRINT',
      impact_class: 'VERTICAL_GLYPH_PILLAR_CONFLAGRATION',
      residue_class: 'GLOWING_HUO_CHAR_CALLIGRAPHY_BRAND',
      collision_owner: 'LINA_A06_HUO_FIRE_SEAL',
      damage_owner: 'LINA_A06_HUO_FIRE_SEAL',
      status_owner: 'LINA_A06_HUO_FIRE_SEAL',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'seal_radius_px',
        'eruption_duration_s',
        'damage_numeric',
        'cooldown_s'
      ]
    }
  },
  {
    attack_id: 'A07',
    slot: 7,
    slot_code: 'OHK',
    spreadsheet_key: 'ohk',
    attack_name: 'Azure Lightning Piercing Beam (OHK)',
    excel_verbatim: linaRow.attacks['ohk'],
    body_performance_contract: {
      intent: 'High-tension duelist profile stance; torso pivots side-on; right arm raises greatsword high above shoulder for 4.0s charge',
      formation_pose: 'Red/orange flames invert to high-voltage azure-blue plasma along sword blade and raised right arm',
      load: '4.0s sustained high-arm telegraph; electrical arcs converge along sword fuller to SWORD_TIP',
      commitment: 'Right arm drops into a razor-straight horizontal lunge pointing SWORD_TIP along narrow sightline',
      release_activation_pose: 'Thin, high-velocity azure lightning beam fires across the full arena length from SWORD_TIP',
      follow_through: 'Extended fencer lunge held motionless while beam discharges',
      recoil: 'Sharp torso & shoulder kickback pushing boots 3 cells back',
      recovery: 'Long cool-down unwind as blade transitions from blue plasma back to solar steel'
    },
    effect_interface: {
      attack_id: 'A07',
      attack_name: 'Azure Lightning Piercing Beam (OHK)',
      authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row1.ohk',
      attack_class: 'LONG_WINDUP_NARROW_LINEAR_OHK_BEAM',
      formation_origin: {
        type: 'SOCKET',
        id: 'SWORD_TIP'
      },
      energy_source: 'chest_fire_source',
      energy_path: [
        'chest_fire_source',
        'shoulder_R',
        'elbow_R',
        'wrist_R',
        'hand_R',
        'sword_grip',
        'sword_guard',
        'sword_blade_mid',
        'SWORD_TIP'
      ],
      release_socket: 'SWORD_TIP',
      release_frame: 9,
      telegraph: {
        geometry: 'NARROW_FULL_ARENA_AZURE_SIGHTLINE_4S',
        origin: 'SWORD_TIP',
        orientation: 'LOCKED_BOSS_TO_TARGET_RAY',
        warning_start: 1,
        locked_start: 7,
        active_start: 9,
        expired_start: 14
      },
      active_asset_class: 'THIN_AZURE_LIGHTNING_DISCHARGE_BEAM',
      trajectory: 'INSTANT_NARROW_LINEAR_FULL_ARENA_RAY',
      contact_point: 'NARROW_BEAM_CORE_CORRIDOR',
      impact_class: 'HIGH_VOLTAGE_AZURE_ARC_RUPTURE',
      residue_class: 'VITRIFIED_OZONE_FLOOR_LINE',
      collision_owner: 'LINA_A07_AZURE_LIGHTNING_BEAM',
      damage_owner: 'LINA_A07_AZURE_LIGHTNING_BEAM',
      status_owner: 'LINA_A07_AZURE_LIGHTNING_BEAM',
      visual_status: 'CANONICAL_PROVISIONAL',
      not_specified_fields: [
        'beam_width_px',
        'beam_active_duration_s',
        'cooldown_s'
      ]
    }
  }
];

const linaContractsPayload = {
  schema_version: '1.0.0-kizuna-boss-attack-contracts',
  generated_at: new Date().toISOString(),
  boss_id: 'lina_reverse',
  roster_preview_id: 'lina',
  boss_display_name: 'Lina Reverse',
  authority_record: 'pipeline/authority/lina_reverse.authority.json',
  attacks: LINA_ATTACK_CONTRACTS
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/lina_reverse_7_attacks_contracts.json'),
  JSON.stringify(linaContractsPayload, null, 2)
);

/* ============================================================================
 * 3. NEXT-BOSS DISSECTION & NEUTRAL 3D MODEL CHECKPOINT PLAN
 *    (/pipeline/lina_reverse_neutral_model_checkpoint_plan.json)
 * ============================================================================ */

const linaCheckpointPlan = {
  schema_version: '1.0.0-neutral-model-checkpoint-plan',
  generated_at: new Date().toISOString(),
  boss_id: 'lina_reverse',
  display_name: 'Lina Reverse',
  current_checkpoint_gate: 'AUTHORITY_AND_CONCEPT_DISSECTION_REVIEW',
  dissection_summary: {
    source_fixture: linaDisassembly.golden_fixture.source_json_path,
    grid_dimensions: linaDisassembly.golden_fixture.dimensions,
    total_active_cells: linaDisassembly.golden_fixture.active_cells,
    recomposition_parity_pct: linaDisassembly.parity_verification.structural_parity_pct,
    mismatch_cells: linaDisassembly.parity_verification.mismatch_cells,
    semantic_categories: {
      physical_body: [
        'LINA_BODY_HEAD (62 cells)',
        'LINA_HAIR_FRONT (322 cells)',
        'LINA_HAIR_REAR (356 cells)',
        'LINA_TORSO (123 cells)',
        'LINA_PELVIS (36 cells)',
        'LINA_ARM_LEFT_UPPER (25 cells)',
        'LINA_ARM_LEFT_FOREARM (17 cells)',
        'LINA_HAND_LEFT (34 cells)',
        'LINA_ARM_RIGHT_UPPER (66 cells)',
        'LINA_ARM_RIGHT_FOREARM (36 cells)',
        'LINA_HAND_RIGHT (11 cells)'
      ],
      hidden_rigging_anatomy: [
        'LINA_LEG_RIGHT (61 cells)',
        'LINA_LEG_LEFT (71 cells)',
        'LINA_FOOT_RIGHT (41 cells)',
        'LINA_FOOT_LEFT (37 cells)'
      ],
      garments_and_armour: [
        'LINA_DRESS_BODICE (120 cells — crimson/gold fitted corset bodice)',
        'LINA_DRESS_CENTRE (120 cells — front tabard panel)',
        'LINA_DRESS_LEFT (145 cells — left split skirt panel)',
        'LINA_DRESS_RIGHT (194 cells — right split skirt panel)',
        'LINA_DRESS_REAR (14 visible / 166 mask cells — inner/rear skirt lining)',
        'LINA_DRESS_TRIM (71 cells — gold metallic embroidery)',
        'LINA_DRESS_HEM (81 cells — lower flared border)'
      ],
      weapons: [
        'LINA_SWORD_GRIP (29 cells — right-hand hilt & pommel)',
        'LINA_SWORD_GUARD (26 cells — wide gold crossguard)',
        'LINA_SWORD_BLADE (71 cells — solar steel fuller & edges)',
        'LINA_SWORD_TIP (43 cells — distal blade point & release socket)'
      ],
      mount_or_companion: [],
      rear_effects: [
        'LINA_FIRE_REAR_LEFT (504 cells)',
        'LINA_FIRE_REAR_RIGHT (530 cells)',
        'LINA_FIRE_REAR_CENTRE (3 cells)'
      ],
      attached_energy: [
        'LINA_FIRE_ATTACHED_LEFT (175 cells — left-hand fireball orb)',
        'LINA_FIRE_ATTACHED_RIGHT (8 cells — sword blade edge ember)'
      ],
      front_effects: [
        'LINA_FIRE_FRONT_LEFT (98 cells)',
        'LINA_FIRE_FRONT_RIGHT (139 cells)',
        'LINA_FIRE_PARTICLES (47 cells)'
      ],
      reflected_light: [
        'lina_reflected_firelight_mask (465 cells — warm rim lighting on dress trim, hair, and blade)'
      ],
      negative_spaces: [
        'lina_negative_space_mask (5756 empty cells including inter-leg gap, under-arm voids, and blade-to-skirt separation)'
      ],
      uncertain_regions: linaDisassembly.unresolved_regions
    }
  },
  neutral_3d_model_checkpoint_plan: {
    target_glb_path: 'models/interchange/lina/lina_reverse_neutral.glb',
    source_builder_path: 'models/source/lina/lina_reverse_3d_model.mjs',
    construction_requirements: [
      'Complete front, rear, side, and 3/4 construction of physical humanoid body + hidden anatomical legs/boots inside split skirt',
      'Independent 3D meshes for head, front/rear hair volumes, fitted bodice, left/centre/right/rear dress panels, right-hand greatsword (grip/guard/blade/tip), and separate toggleable fire envelope emitters',
      'All visible semantic material IDs assigned with 0 unknown ID-buffer pixels',
      'Unlit readability verified with all fire layers turned OFF',
      'Zero generic proxy parts and zero clipping across 8 orthographic directions (min margin >= 6 cells)'
    ],
    rig_and_socket_plan: {
      body_plan_rig: '24-joint articulated biped + split-dress + greatsword hierarchy',
      required_sockets: [
        'ground_anchor (root)',
        'chest_fire_source (chest)',
        'LEFT_HAND_ORB_SOCKET (hand_L)',
        'right_hand_grip (hand_R)',
        'sword_guard_socket (sword_guard)',
        'SWORD_TIP (sword_tip)'
      ]
    },
    gate_sequence: [
      'Gate 1: Creator approval of Lina Reverse Authority Record & 27-Mask Dissection Checkpoint (CURRENT GATE)',
      'Gate 2: Neutral 3D Model build + 8-direction unlit/lit turntable + GLB round-trip parity',
      'Gate 3: Directional movement + hurt/defeat + 7 attack-specific body performances (fire OFF blind-identification pass)',
      'Gate 4: Micro-glyph ASCII body bake + universal Bounds Debug & Coverage Debug pass + Creator Body Approval'
    ]
  }
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/lina_reverse_neutral_model_checkpoint_plan.json'),
  JSON.stringify(linaCheckpointPlan, null, 2)
);

/* ============================================================================
 * 4. ROSTER BODY-PRODUCTION QUEUE (/pipeline/roster_body_production_queue.json)
 * ============================================================================ */

const ROSTER_BOSS_ORDER = [
  {
    queue_order: 0,
    boss_id: 'frost',
    display_name: 'Frost',
    calibration_tier: 'REFERENCE_CALIBRATION_CLASS_1',
    body_plan: 'biped_floating',
    primary_instrument: 'CRYSTAL_STAFF (STAFF_TIP)',
    body_pipeline_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    gates_a_through_h_status: 'PASS_REFERENCE_BENCHMARK',
    effect_status: 'CANONICAL_PROVISIONAL_IN_EFFECT_POLISH_QUEUE',
    notes: 'Body, movement, A01 16-frame body performance, universal Bounds Debug, and Coverage Debug accepted as roster reference pipeline.'
  },
  {
    queue_order: 1,
    boss_id: 'lina_reverse',
    roster_preview_id: 'lina',
    display_name: 'Lina Reverse',
    calibration_tier: 'CALIBRATION_CLASS_2_BODY_VS_FLAME_SEPARATION',
    body_plan: 'biped_grounded_split_dress',
    primary_instrument: 'RIGHT_HAND_GREATSWORD + LEFT_HAND_PYRO_PALM',
    body_pipeline_status: 'ACTIVE_AUTHORITY_AND_SEGMENTATION_CHECKPOINT',
    gates_a_through_h_status: 'GATES_A_B_COMPLETE_AWAITING_CREATOR_CHECKPOINT_REVIEW',
    effect_status: 'CANONICAL_PROVISIONAL_INTERFACES_LOCKED',
    proves: [
      'Physical body vs rear/attached/front flame separation',
      'Fitted bodice + divided dress panels over hidden articulated legs',
      'Right-hand greatsword vs left-hand pyro casting ownership',
      'Seven distinct attack-specific body performances & fire accumulation paths'
    ]
  },
  {
    queue_order: 2,
    boss_id: 'moonhowl',
    display_name: 'Moonhowl',
    calibration_tier: 'CALIBRATION_CLASS_3_QUADRUPED_BODY_PLAN',
    body_plan: 'quadruped_wolf_beast',
    primary_instrument: 'FOREPAW_CLAWS + LUNAR_HOWL_MAW',
    body_pipeline_status: 'QUEUED_BEHIND_LINA_REVERSE_BODY_APPROVAL',
    gates_a_through_h_status: 'AUTHORITY_RECORD_STAGED',
    effect_status: 'CANONICAL_PROVISIONAL',
    proves: [
      'Quadrupedal horizontal body plan (zero upright biped drift)',
      'Four-limb gait & paw-contact chart',
      'Mane and tail secondary motion',
      'Pounce, 3-claw combo, boulder swipe, and crimson paw lunge choreography',
      'Horizontal camera framing & 2.5D depth sorting'
    ]
  },
  {
    queue_order: 3,
    boss_id: 'hollowwarden',
    display_name: 'Hollow Warden',
    calibration_tier: 'CALIBRATION_CLASS_4_WEAK_BLACK_PIT_OUTLINE_REBUILD',
    body_plan: 'tall_horned_armoured_vessel_biped',
    primary_instrument: 'SOUL_NAIL_GREATSWORD + VOID_CLOAK',
    body_pipeline_status: 'QUEUED_BEHIND_MOONHOWL_BODY_APPROVAL',
    gates_a_through_h_status: 'AUDITED_FOR_BLACK_PIT_INTERIOR_RECOVERY',
    effect_status: 'CANONICAL_PROVISIONAL',
    proves: [
      'Repair vs full 3D rebuild from partial-coverage / dark-interior state',
      'Internal cloak, breastplate, horn crown, and soul-nail material recovery',
      'Elimination of black-pit interior collapse'
    ]
  },
  {
    queue_order: 4,
    boss_id: 'isoka',
    display_name: 'Isoka (Court Jester)',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'agile_biped_jester',
    primary_instrument: 'ARCANE_PLAYING_CARDS + BUNGEE_GUM_HANDS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 5,
    boss_id: 'brinebeard',
    display_name: 'Captain Brinebeard',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'heavy_brawler_biped_with_chained_anchor',
    primary_instrument: 'CHAINED_SEA_ANCHOR + WATER_HARPOONS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 6,
    boss_id: 'ronin',
    display_name: 'Ronin',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'biped_iaijutsu_swordsman',
    primary_instrument: 'KATANA_SHEATH + SHURIKEN + LONGBOW',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 7,
    boss_id: 'conductor',
    display_name: 'Conductor',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'biped_maestro_multi_instrument',
    primary_instrument: 'MAESTRO_BATON + GUQIN_ZITHER + WAR_DRUMS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 8,
    boss_id: 'honeybear',
    display_name: 'Honey Bear',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'ursine_heavy_biped',
    primary_instrument: 'WOODEN_HONEY_SPOON + HONEY_POTS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 9,
    boss_id: 'vespa',
    display_name: 'Queen Vespa',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'airborne_insectoid_queen',
    primary_instrument: 'ROYAL_STINGER_LANCE + WING_THORAX',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 10,
    boss_id: 'wobble',
    display_name: 'King Wobble',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'heavy_regal_penguin_biped',
    primary_instrument: 'BARREL_GREAT_MALLET',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 11,
    boss_id: 'librarian',
    display_name: 'Librarian',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'floating_scholar_with_orbiting_tomes',
    primary_instrument: 'GRAND_GRIMOIRE + QUILL_STAFF',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 12,
    boss_id: 'gargantua',
    display_name: 'Gargantua',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'colossal_stone_behemoth',
    primary_instrument: 'SEISMIC_BOULDER_FISTS +_TAIL',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 13,
    boss_id: 'dreadnot',
    display_name: 'Dreadnought',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'mechanized_artillery_colossus',
    primary_instrument: 'SHOULDER_MISSILE_PODS + RAIL_CANNON',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 14,
    boss_id: 'starweaver',
    display_name: 'Starweaver',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'celestial_floating_astromancer',
    primary_instrument: 'ASTROLABE_SPHERE + CONSTELLATION_LOOM',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 15,
    boss_id: 'bananqueen',
    display_name: 'Bananqueen',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'regal_simian_matriarch',
    primary_instrument: 'GOLDEN_BANANA_SCEPTRE',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 16,
    boss_id: 'timeoracle',
    display_name: 'Time Oracle',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'chronomancer_with_floating_clock_halo',
    primary_instrument: 'MINUTE_AND_HOUR_SPEAR_HANDS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 17,
    boss_id: 'sugarplum',
    display_name: 'Sugar Plum Fairy',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'winged_fae_caster',
    primary_instrument: 'CONFECTION_WAND + NUTCRACKER_SUMMONS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 18,
    boss_id: 'thorndjinn',
    display_name: 'Thorn Elemental Djinn',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'rooted_briar_elemental',
    primary_instrument: 'COILED_OAKEN_VINE_ARMS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 19,
    boss_id: 'leviathan',
    display_name: 'Leviathan',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'submersible_abyssal_sea_leviathan',
    primary_instrument: 'ABYSSAL_ANCHOR + DORSAL_FIN + TENTACLES',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 20,
    boss_id: 'indie',
    display_name: 'Indie Jones',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'agile_explorer_biped',
    primary_instrument: 'COILED_BULLWHIP + REVOLVER + SNAKE_JARS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 21,
    boss_id: 'sora',
    display_name: 'Sora Gateguard',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'armoured_keyblade_sentinel',
    primary_instrument: 'GIANT_KEYSWORD + CHEST_HEART_CORE',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 22,
    boss_id: 'pip',
    display_name: 'Pip (Duo)',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'chained_duo_twin_pip',
    primary_instrument: 'ORBITAL_SPHERES + DUO_TETHER_CHAIN',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 23,
    boss_id: 'pop',
    display_name: 'Pop (Duo)',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'chained_duo_twin_pop',
    primary_instrument: 'SHARD_ORBS + DUO_TETHER_CHAIN',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  },
  {
    queue_order: 24,
    boss_id: 'porkking',
    display_name: 'Pork King',
    calibration_tier: 'SEQUENTIAL_ROSTER_ROLLOUT',
    body_plan: 'armoured_boar_monarch',
    primary_instrument: 'ROYAL_BUTCHER_CLEAVER + IRON_TRUFFLE_POTS',
    body_pipeline_status: 'QUEUED_SEQUENTIAL',
    effect_status: 'CANONICAL_PROVISIONAL'
  }
];

const rosterBodyQueuePayload = {
  schema_version: '1.1.0-kizuna-roster-body-production-queue',
  generated_at: new Date().toISOString(),
  workflow_contract: 'BOSS_BODY_AND_MOTION_PASS -> CREATOR_BODY_APPROVAL -> NEXT_BOSS -> EFFECT_POLISH_PASS -> ATTACK_BY_ATTACK_CREATOR_APPROVAL -> INTEGRATION_QUEUE',
  allowed_effect_states: [
    'CANONICAL_FINAL',
    'CANONICAL_PROVISIONAL',
    'DIAGNOSTIC_ONLY',
    'MISSING_BLOCKED'
  ],
  prohibited_effect_states: [
    'GENERIC_FALLBACK_PRESENTED_AS_FINAL'
  ],
  standardized_creator_review_package_structure: {
    package_root_pattern: 'reviews/boss_bodies/<boss_id>/',
    required_views: [
      '1. Concept Resemblance & Authority Comparison (Concept vs 3D Unlit/Lit vs Micro-Glyph ASCII)',
      '2. Neutral Sprite & Material Readability Proof (Zero black-pit interiors, zero outline-only collapse)',
      '3. 8-Direction Orthographic Turnaround (S, SE, E, NE, N, NW, W, SW)',
      '4. Directional Locomotion, Hurt, and Defeat Clips',
      '5. Seven Attack-Specific Body-Only Performances (Effects OFF + Randomized Blind-ID Quiz)',
      '6. Energy-Origin, Transfer-Path, Release-Socket & Effect-Interface Diagnostics',
      '7. Gameplay-Scale Arena Preview with @ PLAYER Reference & CANONICAL_PROVISIONAL Effect Labels',
      '8. Universal Bounds Debug & Coverage Debug Audit Drawer'
    ],
    creator_decision_enum: [
      'APPROVE_BODY_AND_MOTION',
      'LOCAL_ART_REVISION',
      'MAJOR_ART_REVISION',
      'REBUILD'
    ]
  },
  whole_roster_stop_conditions: [
    'STOP_AUTHORITY_CONFLICT',
    'STOP_INCOMPLETE_CONCEPT_INVENTORY',
    'STOP_WRONG_BODY_PLAN',
    'STOP_UNSEPARATED_BODY_AND_EFFECTS',
    'STOP_SHARED_OR_DUPLICATE_ATTACK_BODY_MOTION',
    'STOP_ABSENT_VISIBLE_BODY_MOTION',
    'STOP_BOUNDS_OR_COVERAGE_FAILURE',
    'STOP_STALE_OR_FALLBACK_SANDBOX_DATA',
    'STOP_TEMPORAL_STABILITY_BELOW_THRESHOLD',
    'STOP_CREATOR_REJECTION'
  ],
  untouched_protected_files: [
    {
      path: 'KIZUNA_Complete_Edition.html',
      sha256: LIVE_GAME_EXPECTED_SHA,
      verified_untouched: sha256File('KIZUNA_Complete_Edition.html') === LIVE_GAME_EXPECTED_SHA
    },
    {
      path: 'models/source/frost/frost_full_body_ascii_golden_v1.json',
      sha256: sha256File('models/source/frost/frost_full_body_ascii_golden_v1.json'),
      role: 'Frost Approved Neutral ASCII Golden Fixture'
    },
    {
      path: 'models/interchange/frost/frost_ice_maiden_neutral.glb',
      sha256: sha256File('models/interchange/frost/frost_ice_maiden_neutral.glb'),
      role: 'Frost Approved Neutral 3D Source GLB'
    }
  ],
  roster_queue: ROSTER_BOSS_ORDER
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/roster_body_production_queue.json'),
  JSON.stringify(rosterBodyQueuePayload, null, 2)
);

/* ============================================================================
 * 5. EFFECT-POLISH QUEUE (/pipeline/effect_polish_queue.json & .md)
 *    Ranked deterministically by Section 7's 7 criteria:
 *      1. player_readability_risk (weight 7)
 *      2. attack_frequency (weight 6)
 *      3. signature_or_ultimate_importance (weight 5)
 *      4. generic_fallback_severity (weight 4)
 *      5. missing_telegraph_risk (weight 3)
 *      6. ownership_or_collision_ambiguity (weight 2)
 *      7. visual_quality_gap (weight 1)
 * ============================================================================ */

function computePriorityScore(b) {
  return (
    b.player_readability_risk * 7 +
    b.attack_frequency * 6 +
    b.signature_or_ultimate_importance * 5 +
    b.generic_fallback_severity * 4 +
    b.missing_telegraph_risk * 3 +
    b.ownership_or_collision_ambiguity * 2 +
    b.visual_quality_gap * 1
  );
}

const RAW_EFFECT_QUEUE_ENTRIES = [
  // Frost A01–A07
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A01 Frost Bolt',
    attack_id: 'A01',
    attack_class: 'LINEAR_SINGLE_PROJECTILE',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (4-state narrow floor corridor built)',
    projectile_or_active_effect_status: 'TECHNICALLY_REPAIRED_AWAITING_FINAL_CREATOR_VISUAL_APPROVAL (12-part sculpted crystal lance, 0 fallback)',
    contact_status: 'CANONICAL_PROVISIONAL (2-frame puncture grip)',
    impact_status: 'CANONICAL_PROVISIONAL (3-frame crystal crack)',
    residue_status: 'CANONICAL_PROVISIONAL (2-frame sublimating rime patch)',
    priority_tier: 'P0_CREATOR_VISUAL_APPROVAL_GATE',
    priority_score_breakdown: {
      player_readability_risk: 9,
      attack_frequency: 10,
      signature_or_ultimate_importance: 7,
      generic_fallback_severity: 10,
      missing_telegraph_risk: 6,
      ownership_or_collision_ambiguity: 9,
      visual_quality_gap: 4
    },
    dependencies: ['A01 vs A02 side-by-side creator comparison sign-off'],
    review_package: 'reviews/frost_attacks/A01_frost_bolt/A01_REVIEW.html',
    creator_decision: 'AWAITING_CREATOR_VISUAL_APPROVAL'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A02 Frost Orb Shatter',
    attack_id: 'A02',
    attack_class: 'HEAVY_CARRIER_ORB_WITH_END_SHATTER',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE (unique 3D two-hand cradle clip queued for polish pass)',
    telegraph_status: 'CANONICAL_PROVISIONAL (carrier lane + 78px endpoint shatter circle built)',
    projectile_or_active_effect_status: 'REBUILT_AWAITING_CREATOR_VISUAL_APPROVAL (6-stage formation + faceted shell/core orb + 8 shatter shards)',
    contact_status: 'CANONICAL_PROVISIONAL (2-frame shell compression)',
    impact_status: 'CANONICAL_PROVISIONAL (4-frame 8-shard radial rupture)',
    residue_status: 'CANONICAL_PROVISIONAL (2-frame shatter crater & chunk stumps)',
    priority_tier: 'P0_CREATOR_VISUAL_APPROVAL_GATE',
    priority_score_breakdown: {
      player_readability_risk: 10,
      attack_frequency: 9,
      signature_or_ultimate_importance: 8,
      generic_fallback_severity: 10,
      missing_telegraph_risk: 8,
      ownership_or_collision_ambiguity: 10,
      visual_quality_gap: 5
    },
    dependencies: ['A01 vs A02 side-by-side creator comparison sign-off'],
    review_package: 'FROST_ATTACK_SANDBOX.html#A01_VS_A02_COMPARE',
    creator_decision: 'AWAITING_CREATOR_VISUAL_APPROVAL'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A05 Blizzard Hail',
    attack_id: 'A05',
    attack_class: 'SUSTAINED_CHANNEL_OVERHEAD_AOE_HAIL',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (5.0s broad elliptical storm zone + drop ticks)',
    projectile_or_active_effect_status: 'DEVELOPMENT_CHECKPOINT_RETAINED (overhead storm canopy + 18 staggered hail drops; zero floor dump)',
    contact_status: 'CANONICAL_PROVISIONAL (individual hail drop ground marker contact)',
    impact_status: 'CANONICAL_PROVISIONAL (vertical floor ice splash)',
    residue_status: 'CANONICAL_PROVISIONAL (fading FROST_A05_RIME crust)',
    priority_tier: 'P1_DEFERRED_EFFECT_POLISH_QUEUE',
    priority_score_breakdown: {
      player_readability_risk: 9,
      attack_frequency: 6,
      signature_or_ultimate_importance: 9,
      generic_fallback_severity: 9,
      missing_telegraph_risk: 8,
      ownership_or_collision_ambiguity: 8,
      visual_quality_gap: 7
    },
    dependencies: ['Roster boss-body pass completion', 'Frost A01/A02 creator approval'],
    review_package: 'reviews/frost_attacks/A05_blizzard_hail/ (queued for Effect-Polish Pass)',
    creator_decision: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A07 Central Crystal (OHK)',
    attack_id: 'A07',
    attack_class: 'SUMMONED_WORLD_CRYSTAL_PLUS_8_SHARDS',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (central monolith footprint + 8 radial shard lanes)',
    projectile_or_active_effect_status: 'CANONICAL_PROVISIONAL (central crystal + 8 slow radial prism shards; 0 bright fallback)',
    contact_status: 'CANONICAL_PROVISIONAL (monolith shatter + shard AoE contact)',
    impact_status: 'CANONICAL_PROVISIONAL (monolith cleave + 8 petal AoEs)',
    residue_status: 'CANONICAL_PROVISIONAL (central crystal stump + radial frost stars)',
    priority_tier: 'P1_DEFERRED_EFFECT_POLISH_QUEUE',
    priority_score_breakdown: {
      player_readability_risk: 10,
      attack_frequency: 4,
      signature_or_ultimate_importance: 10,
      generic_fallback_severity: 8,
      missing_telegraph_risk: 9,
      ownership_or_collision_ambiguity: 7,
      visual_quality_gap: 8
    },
    dependencies: ['Roster boss-body pass completion', 'Frost A01/A02 creator approval'],
    review_package: 'reviews/frost_attacks/A07_central_crystal/ (queued for Effect-Polish Pass)',
    creator_decision: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A04 Three-Gap Ice Barrier',
    attack_id: 'A04',
    attack_class: 'REMOTE_PLAYER_CENTERED_SEGMENTED_WALL',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (player-centered 3-arc ring with 3 clear openings)',
    projectile_or_active_effect_status: 'CANONICAL_PROVISIONAL (3 segmented ice wall arcs; zero wall cells inside escape gaps)',
    contact_status: 'CANONICAL_PROVISIONAL (wall normal rebound knockback + slow)',
    impact_status: 'CANONICAL_PROVISIONAL (localized wall surface chip spray)',
    residue_status: 'CANONICAL_PROVISIONAL (crumbled triangular wall bases)',
    priority_tier: 'P1_DEFERRED_EFFECT_POLISH_QUEUE',
    priority_score_breakdown: {
      player_readability_risk: 9,
      attack_frequency: 7,
      signature_or_ultimate_importance: 6,
      generic_fallback_severity: 6,
      missing_telegraph_risk: 9,
      ownership_or_collision_ambiguity: 8,
      visual_quality_gap: 8
    },
    dependencies: ['Roster boss-body pass completion', 'Frost A01/A02 creator approval'],
    review_package: 'reviews/frost_attacks/A04_three_gap_barrier/ (queued for Effect-Polish Pass)',
    creator_decision: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A06 Five-Spike Ice Line',
    attack_id: 'A06',
    attack_class: 'SEQUENTIAL_GROUND_SPIKE_LINE',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (4.0s linear floor lane with 5 ordered eruption nodes)',
    projectile_or_active_effect_status: 'CANONICAL_PROVISIONAL (5 sequential ASCII floor glacier spires; 0 bright fallback)',
    contact_status: 'CANONICAL_PROVISIONAL (upward floor-erupting spike tip impale)',
    impact_status: 'CANONICAL_PROVISIONAL (ground fissure collar crack)',
    residue_status: 'CANONICAL_PROVISIONAL (5 jagged spike stumps + linear rime vein)',
    priority_tier: 'P1_DEFERRED_EFFECT_POLISH_QUEUE',
    priority_score_breakdown: {
      player_readability_risk: 8,
      attack_frequency: 6,
      signature_or_ultimate_importance: 8,
      generic_fallback_severity: 7,
      missing_telegraph_risk: 7,
      ownership_or_collision_ambiguity: 6,
      visual_quality_gap: 7
    },
    dependencies: ['Roster boss-body pass completion', 'Frost A01/A02 creator approval'],
    review_package: 'reviews/frost_attacks/A06_five_spike_line/ (queued for Effect-Polish Pass)',
    creator_decision: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE'
  },
  {
    boss: 'frost',
    boss_display_name: 'Frost',
    attack: 'A03 Solid Frost Ring',
    attack_id: 'A03',
    attack_class: 'SELF_CENTERED_PERSISTENT_RING_AURA',
    current_visual_status: 'CANONICAL_PROVISIONAL',
    body_approval_status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    telegraph_status: 'CANONICAL_PROVISIONAL (self-centered radial annulus around Frost)',
    projectile_or_active_effect_status: 'CANONICAL_PROVISIONAL (continuous floor-integrated jagged frost ring; 0 launched projectiles)',
    contact_status: 'CANONICAL_PROVISIONAL (localized perimeter contact burst)',
    impact_status: 'CANONICAL_PROVISIONAL (local arc chip + slow mist)',
    residue_status: 'CANONICAL_PROVISIONAL (circular frost rime teeth)',
    priority_tier: 'P1_DEFERRED_EFFECT_POLISH_QUEUE',
    priority_score_breakdown: {
      player_readability_risk: 7,
      attack_frequency: 7,
      signature_or_ultimate_importance: 5,
      generic_fallback_severity: 5,
      missing_telegraph_risk: 6,
      ownership_or_collision_ambiguity: 6,
      visual_quality_gap: 7
    },
    dependencies: ['Roster boss-body pass completion', 'Frost A01/A02 creator approval'],
    review_package: 'reviews/frost_attacks/A03_solid_frost_ring/ (queued for Effect-Polish Pass)',
    creator_decision: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE'
  },
  // Next-Boss (Lina Reverse) A01–A07 staged in Effect-Polish Queue behind Body-First Pass
  ...LINA_ATTACK_CONTRACTS.map((atk) => {
    const isOhk = atk.attack_id === 'A07';
    const isSig = atk.attack_id === 'A05' || atk.attack_id === 'A06';
    const isFreq = atk.attack_id === 'A01' || atk.attack_id === 'A02';
    return {
      boss: 'lina_reverse',
      boss_display_name: 'Lina Reverse',
      attack: `${atk.attack_id} ${atk.attack_name}`,
      attack_id: atk.attack_id,
      attack_class: atk.effect_interface.attack_class,
      current_visual_status: 'CANONICAL_PROVISIONAL',
      body_approval_status: 'AWAITING_NEXT_BOSS_AUTHORITY_AND_SEGMENTATION_REVIEW',
      telegraph_status: `CANONICAL_PROVISIONAL (${atk.effect_interface.telegraph.geometry})`,
      projectile_or_active_effect_status: `CANONICAL_PROVISIONAL (${atk.effect_interface.active_asset_class}; legacy fireball pixel fallback disabled)`,
      contact_status: `CANONICAL_PROVISIONAL (${atk.effect_interface.contact_point})`,
      impact_status: `CANONICAL_PROVISIONAL (${atk.effect_interface.impact_class})`,
      residue_status: `CANONICAL_PROVISIONAL (${atk.effect_interface.residue_class})`,
      priority_tier: 'P2_QUEUED_BEHIND_LINA_BODY_APPROVAL',
      priority_score_breakdown: {
        player_readability_risk: isOhk ? 10 : isSig ? 9 : 8,
        attack_frequency: isFreq ? 9 : isSig ? 6 : 7,
        signature_or_ultimate_importance: isOhk ? 10 : isSig ? 8 : 5,
        generic_fallback_severity: 8,
        missing_telegraph_risk: isOhk || isSig ? 8 : 6,
        ownership_or_collision_ambiguity: 7,
        visual_quality_gap: 8
      },
      dependencies: [
        'Lina Reverse Authority & Segmentation Creator Approval',
        'Lina Reverse Neutral 3D Model & 7 Attack Body Performance Creator Approval'
      ],
      review_package: `reviews/lina_reverse_attacks/${atk.attack_id}/ (queued for Effect-Polish Pass)`,
      creator_decision: 'DEFERRED_UNTIL_BOSS_BODY_APPROVED'
    };
  })
];

const rankedEffectQueue = RAW_EFFECT_QUEUE_ENTRIES.map((e) => ({
  ...e,
  priority_score: computePriorityScore(e.priority_score_breakdown)
}))
  .sort((a, b) => {
    const tierOrder = {
      P0_CREATOR_VISUAL_APPROVAL_GATE: 0,
      P1_DEFERRED_EFFECT_POLISH_QUEUE: 1,
      P2_QUEUED_BEHIND_LINA_BODY_APPROVAL: 2
    };
    if (tierOrder[a.priority_tier] !== tierOrder[b.priority_tier]) {
      return tierOrder[a.priority_tier] - tierOrder[b.priority_tier];
    }
    return b.priority_score - a.priority_score;
  })
  .map((e, idx) => ({
    priority_rank: idx + 1,
    priority: `RANK_${String(idx + 1).padStart(2, '0')} (${e.priority_tier}, score=${e.priority_score})`,
    ...e
  }));

const effectPolishQueueJson = {
  schema_version: '1.0.0-kizuna-effect-polish-queue',
  generated_at: new Date().toISOString(),
  ranking_formula: '7*player_readability_risk + 6*attack_frequency + 5*signature_or_ultimate_importance + 4*generic_fallback_severity + 3*missing_telegraph_risk + 2*ownership_or_collision_ambiguity + 1*visual_quality_gap',
  ranking_criteria_order: [
    '1. player-readability risk',
    '2. attack frequency',
    '3. signature/ultimate importance',
    '4. generic-fallback severity',
    '5. missing telegraph risk',
    '6. ownership/collision ambiguity',
    '7. visual-quality gap'
  ],
  prohibited_states: ['GENERIC_FALLBACK_PRESENTED_AS_FINAL'],
  entries: rankedEffectQueue
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/effect_polish_queue.json'),
  JSON.stringify(effectPolishQueueJson, null, 2)
);

const eqMd = [
  '# KIZUNA Controlled Effect-Polish Queue (`pipeline/effect_polish_queue.md`)',
  '',
  `Generated: \`${effectPolishQueueJson.generated_at}\`  `,
  'Workflow Rule: **BOSS BODY AND MOTION PASS → CREATOR BODY APPROVAL → NEXT BOSS → EFFECT POLISH PASS → ATTACK-BY-ATTACK CREATOR APPROVAL → INTEGRATION QUEUE**',
  '',
  '## Priority Formula (Section 7)',
  'Ranked deterministically by:',
  '1. **Player-readability risk** (×7)',
  '2. **Attack frequency** (×6)',
  '3. **Signature / ultimate importance** (×5)',
  '4. **Generic-fallback severity** (×4)',
  '5. **Missing telegraph risk** (×3)',
  '6. **Ownership / collision ambiguity** (×2)',
  '7. **Visual-quality gap** (×1)',
  '',
  '## Prioritized Attack Effect-Polish Table',
  '',
  '| Rank | Boss | Attack | Class | Visual Status | Body Status | Telegraph | Projectile / Active | Contact / Impact / Residue | Score | Creator Decision |',
  '| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |',
  ...rankedEffectQueue.map(
    (e) =>
      `| **#${e.priority_rank}** | ${e.boss_display_name} | **${e.attack}** | \`${e.attack_class}\` | \`${e.current_visual_status}\` | \`${e.body_approval_status}\` | ${e.telegraph_status} | ${e.projectile_or_active_effect_status} | ${e.contact_status} / ${e.impact_status} / ${e.residue_status} | **${e.priority_score}** | \`${e.creator_decision}\` |`
  ),
  ''
];

fs.writeFileSync(path.join(ROOT, 'pipeline/effect_polish_queue.md'), eqMd.join('\n'));

/* ============================================================================
 * 6. UPDATE /pipeline/production_queue.json TO REFLECT BODY-FIRST ROLLOUT
 * ============================================================================ */

const prodQueue = readJson('pipeline/production_queue.json');
prodQueue.schema_version = '1.1.0-production-queue';
prodQueue.updated_at = new Date().toISOString();
prodQueue.operating_rule =
  'BOSS-BODY-FIRST ROSTER PIPELINE: Complete every boss body, rig, directions, movement, 7 attack-specific body performances, and locked CANONICAL_PROVISIONAL effect interfaces sequentially with creator gates. Defer full projectile/telegraph/impact/residue visual polish to the controlled Effect-Polish Queue (/pipeline/effect_polish_queue.json). Never use generic bright fallback effects or modify KIZUNA_Complete_Edition.html.';
prodQueue.frost_reference_status = {
  body_and_core_pipeline: 'READY_FOR_ROSTER_CALIBRATION_USE',
  a01_projectile: 'TECHNICALLY_REPAIRED_AWAITING_FINAL_CREATOR_VISUAL_APPROVAL',
  a02_projectile: 'REBUILT_AWAITING_CREATOR_VISUAL_APPROVAL',
  a03_to_a07_effect_polish: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE',
  a05_blizzard_hail: 'DEVELOPMENT_CHECKPOINT_RETAINED_NOT_FINAL_UNTIL_CREATOR_REVIEW'
};
prodQueue.phases[1].status = 'BODY_AND_CORE_PIPELINE_ACCEPTED_FOR_ROSTER_CALIBRATION_EFFECTS_IN_POLISH_QUEUE';
prodQueue.phases[2].status = 'ACTIVE_AUTHORITY_AND_SEGMENTATION_CHECKPOINT';
prodQueue.phases[2].authority_status = 'READY_FOR_AUTHORITY_AND_SEGMENTATION_CREATOR_REVIEW';
prodQueue.approval_ledger = [
  {
    asset_id: 'frost',
    gate: 'BODY_AND_CORE_PIPELINE_CALIBRATION_REFERENCE',
    status: 'READY_FOR_ROSTER_CALIBRATION_USE',
    a01_status: 'TECHNICALLY_REPAIRED_AWAITING_FINAL_CREATOR_VISUAL_APPROVAL',
    a02_status: 'REBUILT_AWAITING_CREATOR_VISUAL_APPROVAL',
    a03_a07_status: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE',
    live_game_touched: false
  },
  {
    asset_id: 'lina_reverse',
    gate: 'PHASE_2_AUTHORITY_AND_CONCEPT_DISSECTION_CHECKPOINT',
    status: 'AWAITING_NEXT_BOSS_AUTHORITY_AND_SEGMENTATION_REVIEW',
    live_game_touched: false
  }
];

fs.writeFileSync(path.join(ROOT, 'pipeline/production_queue.json'), JSON.stringify(prodQueue, null, 2));

console.log(
  JSON.stringify(
    {
      status: 'OK',
      lina_authority_status: linaAuthorityRecord.approval_status,
      lina_attacks_locked: LINA_ATTACK_CONTRACTS.length,
      roster_queue_bosses: ROSTER_BOSS_ORDER.length,
      effect_polish_queue_entries: rankedEffectQueue.length,
      live_game_untouched: sha256File('KIZUNA_Complete_Edition.html') === LIVE_GAME_EXPECTED_SHA
    },
    null,
    2
  )
);
