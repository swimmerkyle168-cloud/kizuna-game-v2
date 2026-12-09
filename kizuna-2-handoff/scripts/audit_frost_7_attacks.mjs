#!/usr/bin/env node
/**
 * KIZUNA Frost 7-Attack Audit, Excel Mapping, Identity Contracts,
 * Differentiation Matrix & Automated Duplicate-Detection Engine.
 *
 * Reads verbatim Excel row 2 ("frost warden") and inspects current disk assets
 * without modifying KIZUNA_Complete_Edition.html or building A02-A07 prematurely.
 * Outputs:
 *   - pipeline/frost_7_attacks_contracts.json
 *   - pipeline/frost_7_attacks_audit.json
 *   - pipeline/frost_7_attacks_audit_report.md
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function sha256File(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

const rows27 = readJson('public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json');
const frostRow = rows27.find((r) => r.row === 2 && /frost/i.test(r.raw_name));
if (!frostRow) {
  throw new Error('Could not locate Frost row 2 in public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json');
}

const frostRuntime = readJson('models/export/frost_3d_attack_calibration_runtime.json');
const frostProj1 = readJson('models/export/frost_projectile_family1_runtime.json');
const frostProj1Audit = readJson('models/source/frost/frost_projectile_family1_audit_report.json');
const frostProj2Path = path.join(ROOT, 'models/export/frost_projectile_family2_orb_runtime.json');
const frostProj2 = fs.existsSync(frostProj2Path) ? JSON.parse(fs.readFileSync(frostProj2Path, 'utf8')) : null;
const gatesReport = readJson('models/source/frost/frost_automated_gates_report.json');

const NSE = 'NOT_SPECIFIED_IN_EXCEL';

// Verbatim Excel Records + Attack Identity Contracts (Section 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)
const ATTACK_SPECS = [
  {
    attack_id: 'A01',
    slot: 1,
    slot_code: 'ATK 1',
    spreadsheet_key: 'attack 1',
    attack_name: 'Frost Bolt',
    excel_verbatim: frostRow.attacks['attack 1'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A01',
      slot: 'attack 1',
      current_attack_name: 'Frost Bolt',
      excel_description_verbatim: frostRow.attacks['attack 1'],
      attack_class: 'LINEAR_SINGLE_PROJECTILE',
      source: 'CRYSTAL_STAFF -> STAFF_TIP',
      formation: 'approx 2s summon/materialization from free-hand vapor into narrow STAFF_TIP crystal seed',
      load: '2.0s summon/materialization windup in Excel; torso coils & staff draws back',
      release: 'single straight forward staff thrust releasing bolt from STAFF_TIP',
      telegraph_geometry: 'narrow_linear_aim_corridor',
      projectile_count: 1,
      trajectory: 'linear_toward_target',
      active_duration: NSE,
      contact: 'concentrated frost puncture on single target hit',
      impact: 'damage + slow status effect; compact crystal crack',
      status_effect: 'SLOW',
      recovery: 'short staff recoil and wrist settle',
      values_not_specified_in_excel: ['damage_numeric', 'slow_pct', 'slow_duration_s', 'projectile_speed_px_s', 'range_px', 'hitbox_width_px', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A01',
      attack_name: 'Frost Bolt',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 1',
      attack_class: 'LINEAR_SINGLE_PROJECTILE',
      body_signature: 'Compact precise single-target stance; torso coils -30deg then snaps +24deg toward target; right hand guides condensation into left staff grip',
      staff_signature: 'VERBS: draw backward -> point -> thrust -> short recoil; left-hand one-handed spear grip tilted back then aligned horizontally forward',
      free_hand_signature: 'Right free hand cups cryo vapor near chest then sweeps smoothly across to feed left staff arm',
      energy_source: 'chest_core -> torso_upper -> shoulder_L -> upper_arm_L -> forearm_L -> left_hand -> staff_grip -> staff_shaft -> staff_crystal_core -> STAFF_TIP',
      accumulation_shape: 'POINT_CONDENSATION (narrow razor crystal seed sharpens cleanly at STAFF_TIP)',
      accumulation_rhythm: 'steady accelerating build over load frames 1..6 -> crisp snap saturation at aim-lock -> instant release at frame 7',
      release_socket: 'STAFF_TIP',
      telegraph_signature: 'Restrained narrow linear corridor on 2.5D floor plane (WARNING dashed cyan edge -> LOCKED solid core -> ACTIVE flash -> EXPIRED rime fade); zero large circle',
      projectile_or_active_signature: '12-part sculpted faceted crystalline lance (leading hexagonal diamond spearhead, sapphire inner spine, gold collar, dorsal/ventral fins, short wake splinters)',
      contact_signature: 'Concentrated frost puncture pinpointing impact point with directional deceleration',
      impact_signature: 'Compact multi-shard crystal crack + cold vapor puff (non-radial-bloom)',
      residue_signature: 'Small localized floor/surface rime crystal patch that sublimates cleanly',
      recoil_signature: 'Tight wrist and staff kickback (delta ~12deg) along firing axis',
      recovery_signature: 'Quick crisp return from extended thrust back to balanced floating hover stance (3 frames)',
      uniqueness_reason: 'Only compact single-hand pointed thrust releasing a narrow piercing crystal lance along a restrained narrow line.'
    },
    differentiation_vectors: {
      stance_code: 'COMPACT_COIL_THRUST',
      staff_verb_tuple: ['draw_backward', 'point', 'thrust'],
      staff_axis: 'HORIZONTAL_FORWARD_THRUST',
      free_hand_role: 'FEED_CONDENSATION_TO_STAFF',
      energy_topology: 'POINT_CONDENSATION',
      telegraph_geometry: 'NARROW_LINEAR_CORRIDOR',
      released_object_class: 'NARROW_LANCE_PROJECTILE',
      impact_class: 'COMPACT_PUNCTURE_CRACK',
      recovery_class: 'SHORT_WRIST_SNAP',
      timing_profile: 'COMPACT_2S_DIRECT'
    }
  },
  {
    attack_id: 'A02',
    slot: 2,
    slot_code: 'ATK 2',
    spreadsheet_key: 'attack 2',
    attack_name: 'Frost Orb Shatter',
    excel_verbatim: frostRow.attacks['attack 2'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A02',
      slot: 'attack 2',
      current_attack_name: 'Frost Orb Shatter',
      excel_description_verbatim: frostRow.attacks['attack 2'],
      attack_class: 'HEAVY_CARRIER_ORB_WITH_END_SHATTER',
      source: 'CRYSTAL_STAFF + FREE_HAND_CRADLE -> ORB_CORE_SOCKET',
      formation: 'two-hand cradle shell layers grow around collapsing frost rings between staff crystal and free hand',
      load: '2-3s heavy summon/gather animation per Excel',
      release: 'two-arm heavy forward heave/lob along carrier line',
      telegraph_geometry: 'carrier_travel_lane_plus_endpoint_shatter_circle',
      projectile_count: '1 large orb -> multi-shard end shatter (exact shard count NOT_SPECIFIED_IN_EXCEL)',
      trajectory: 'linear_carrier_to_end_range_then_radial_shatter',
      active_duration: NSE,
      contact: 'carrier orb pressure contact or end-range detonation trigger',
      impact: 'shell rupture exploding into frost shards damaging and slowing',
      status_effect: 'DAMAGE_AND_SLOW',
      recovery: 'heavy two-arm backswing & torso counterweight recovery',
      values_not_specified_in_excel: ['damage_numeric', 'shard_count', 'end_range_px', 'shatter_radius_px', 'slow_pct', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A02',
      attack_name: 'Frost Orb Shatter',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 2',
      attack_class: 'HEAVY_CARRIER_ORB_WITH_END_SHATTER',
      body_signature: 'Wide asymmetric two-hand cradling stance; torso leans backward counterweighting heavy pressurized orb held laterally',
      staff_signature: 'VERBS: hold_diagonally -> brace -> heavy_sweep_lob -> heavy_follow_recoil; staff cradled laterally across front body',
      free_hand_signature: 'Free hand cups the opposite hemisphere of the expanding pressurized orb, visibly bracing against outward shell expansion',
      energy_source: 'chest_core -> dual_arms_and_staff_lateral -> imploding_rings -> expanding_pressurized_shell',
      accumulation_shape: 'SHELL_GROWTH (imploding cryo rings compress into concentric layered crystalline orb with hairline pressure cracks)',
      accumulation_rhythm: 'heavy surging 3-pulse inflation with visible fracture flicker before commit (2-3s)',
      release_socket: 'TWO_HAND_CRADLE_FOCUS',
      telegraph_signature: 'Wide carrier lane connected to distinct endpoint shatter danger circle at terminal range',
      projectile_or_active_signature: 'Large faceted pressurized layered Frost Orb with visible dark core, rotating outer plates, and glowing fracture seams -> bursts into angular shatter shards',
      contact_signature: 'Heavy concussive frost-shell compression before membrane failure',
      impact_signature: 'Violent radial shell rupture firing directional crystalline shards + turbulent cold vapor plume',
      residue_signature: 'Scattered angular ice chunks + radial shatter score marks fading on floor',
      recoil_signature: 'Wide two-arm kickback; torso rocks backward, hover height dips briefly to absorb heave momentum',
      recovery_signature: 'Slow weighted two-hand reset lowering staff back to neutral poise',
      uniqueness_reason: 'Only heavy two-arm lateral cradle stance casting an unstable pressurized multi-layer orb that ruptures at end range.'
    },
    differentiation_vectors: {
      stance_code: 'WIDE_LEANBACK_CRADLE',
      staff_verb_tuple: ['brace', 'sweep', 'lob_recoil'],
      staff_axis: 'DIAGONAL_LATERAL_CRADLE',
      free_hand_role: 'BRACE_OPPOSITE_ORB_HEMISPHERE',
      energy_topology: 'SHELL_GROWTH',
      telegraph_geometry: 'CARRIER_LANE_PLUS_ENDPOINT_CIRCLE',
      released_object_class: 'PRESSURIZED_LAYERED_ORB_SHATTER',
      impact_class: 'RADIAL_SHELL_RUPTURE_SHARDS',
      recovery_class: 'HEAVY_COUNTERWEIGHT_RESET',
      timing_profile: 'HEAVY_2_5S_PRESSURIZED'
    }
  },
  {
    attack_id: 'A03',
    slot: 3,
    slot_code: 'ATK 3',
    spreadsheet_key: 'attack 3',
    attack_name: 'Solid Frost Ring',
    excel_verbatim: frostRow.attacks['attack 3'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A03',
      slot: 'attack 3',
      current_attack_name: 'Solid Frost Ring',
      excel_description_verbatim: frostRow.attacks['attack 3'],
      attack_class: 'SELF_CENTERED_PERSISTENT_RING_AURA',
      source: 'CRYSTAL_STAFF_BASE + BODY_CORE -> RADIAL_FLOOR_RING',
      formation: 'energy drops vertically down upright staff into floor below Frost and expands radially into solid frost ridge wall',
      load: NSE,
      release: 'staff base anchors vertically at center while free hand sweeps 360 perimeter lock',
      telegraph_geometry: 'self_centered_radial_ring_around_frost',
      projectile_count: 0,
      trajectory: 'stationary_self_centered_perimeter',
      active_duration: NSE,
      contact: 'local frost burst & slow on target touching ring perimeter',
      impact: 'local ring crack + slowdown on perimeter contact',
      status_effect: 'DAMAGE_AND_SLOW_ON_CONTACT',
      recovery: 'central braced stance held until ring crystallizes and settles',
      values_not_specified_in_excel: ['ring_radius_px', 'ring_thickness_px', 'duration_s', 'damage_numeric', 'slow_pct', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A03',
      attack_name: 'Solid Frost Ring',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 3',
      attack_class: 'SELF_CENTERED_PERSISTENT_RING_AURA',
      body_signature: 'Planted central territorial stance; head upright, dress panels & snowflake cape flare radially downward in shockwave symmetry',
      staff_signature: 'VERBS: hold_vertically -> plant -> stabilize; staff stays strictly vertical at Frost center axis rather than aiming at player',
      free_hand_signature: 'Free hand sweeps in a horizontal 360-degree blessing/lock arc around torso waist level',
      energy_source: 'chest_core -> vertical_staff_shaft -> staff_butt_anchor -> floor_radial_ripple -> perimeter_ridges',
      accumulation_shape: 'RING_FORMATION (concentric radial ground wave solidifying into jagged frost perimeter around Frost)',
      accumulation_rhythm: 'downward center pulse followed by smooth radial outward crystallization lock',
      release_socket: 'SELF_GROUND_RING_ORIGIN',
      telegraph_signature: 'Self-centered solid frost annulus around Frost (WARNING inner/outer dashes -> LOCKED jagged ridge line -> ACTIVE crystalline wall -> EXPIRED fractured rime)',
      projectile_or_active_signature: 'Continuous floor-integrated jagged crystalline frost ring surrounding Frost (ZERO detached projectile)',
      contact_signature: 'Localized spiky frost burst & contact flash strictly at point where target touches perimeter',
      impact_signature: 'Local perimeter chip crack + slowing cold mist along touched arc segment (NOT full-ring explosion)',
      residue_signature: 'Fading circular frost rime & broken crystal teeth tracing former perimeter',
      recoil_signature: 'Subtle vertical settling compression downward along staff axis',
      recovery_signature: 'Controlled central release lifting staff slightly off vertical center anchor once perimeter stabilizes',
      uniqueness_reason: 'Only defensive self-centered vertical-staff radial territorial ring with zero launched projectile.'
    },
    differentiation_vectors: {
      stance_code: 'CENTRAL_PLANTED_SYMMETRIC',
      staff_verb_tuple: ['hold_vertically', 'plant', 'stabilize'],
      staff_axis: 'VERTICAL_CENTER_PLUMB',
      free_hand_role: 'SWEEP_360_PERIMETER_ARC',
      energy_topology: 'RING_FORMATION',
      telegraph_geometry: 'SELF_CENTERED_SOLID_RING',
      released_object_class: 'PERSISTENT_SELF_FLOOR_RING',
      impact_class: 'LOCAL_PERIMETER_CONTACT_BURST',
      recovery_class: 'BRACED_CENTER_UNPLANT',
      timing_profile: 'TERRITORIAL_RADIAL_LOCK'
    }
  },
  {
    attack_id: 'A04',
    slot: 4,
    slot_code: 'ATK 4',
    spreadsheet_key: 'attack 4',
    attack_name: 'Three-Gap Ice Barrier',
    excel_verbatim: frostRow.attacks['attack 4'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A04',
      slot: 'attack 4',
      current_attack_name: 'Three-Gap Ice Barrier',
      excel_description_verbatim: frostRow.attacks['attack 4'],
      attack_class: 'REMOTE_PLAYER_CENTERED_SEGMENTED_WALL',
      source: 'CRYSTAL_STAFF_TIP -> REMOTE_PLAYER_FLOOR_INSCRIPTION',
      formation: 'energy traces remote circle around player while 3 deliberate interruption gaps remain uncharged',
      load: NSE,
      release: 'three segmented crystalline ice walls erupt sequentially/wave around player leaving 3 large open escape gaps',
      telegraph_geometry: 'player_centered_ring_with_3_large_clear_openings',
      projectile_count: 0,
      trajectory: 'stationary_remote_cage_around_player_position',
      active_duration: NSE,
      contact: 'bounce-back knockback + slow when player collides with solid wall segments (gaps pass safely)',
      impact: 'localized ice-wall fracture chips + directional rebound vector away from wall normal',
      status_effect: 'BOUNCE_BACK_AND_SLOW',
      recovery: 'staff lowers only after all three wall arcs lock into ice',
      values_not_specified_in_excel: ['cage_radius_px', 'gap_arc_deg', 'wall_height_px', 'duration_s', 'knockback_force', 'slow_pct', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A04',
      attack_name: 'Three-Gap Ice Barrier',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 4',
      attack_class: 'REMOTE_PLAYER_CENTERED_SEGMENTED_WALL',
      body_signature: 'Remote commanding architect stance; torso stays upright & angled toward player arena zone while remaining strictly outside the cage',
      staff_signature: 'VERBS: trace -> conduct -> lock; staff held forward like a conductor baton tracing three discrete circular arcs remotely over the player zone',
      free_hand_signature: 'Free hand executes three crisp vertical slicing/interrupting chops corresponding directly to the 3 carved escape openings',
      energy_source: 'chest_core -> arm_L -> staff_tip -> remote_air_arc -> player_floor_inscription_3_arcs',
      accumulation_shape: 'FLOOR_INSCRIPTION (energy inscribes 3 separated arcs around player with 3 visibly dark void openings)',
      accumulation_rhythm: 'architectural trace -> 3 crisp interruption beats -> sequential upward crystal wall rise',
      release_socket: 'REMOTE_PLAYER_FLOOR_PERIMETER',
      telegraph_signature: 'Player-centered segmented ring showing 3 thick danger wall arcs separated by 3 wide unobstructed safe escape gaps across WARNING & ACTIVE states',
      projectile_or_active_signature: 'Three thick sculpted faceted crystal ice-wall barricade arcs erected on floor plane around player; zero wall voxels inside gaps',
      contact_signature: 'Solid crystal collision compression with crisp directional bounce arrow/rebound cue along normal',
      impact_signature: 'Localized wall surface chip spray & compression ring (NO radial explosion)',
      residue_signature: 'Crumbled triangular crystal wall bases marking where the 3 barriers stood',
      recoil_signature: 'Crisp conductor lock-down flick once third wall locks',
      recovery_signature: 'Staff lowers only after barrier construction finishes locking',
      uniqueness_reason: 'Only remote player-targeted architectural conductor cast carving 3 explicit escape openings.'
    },
    differentiation_vectors: {
      stance_code: 'REMOTE_COMMAND_CONDUCTOR',
      staff_verb_tuple: ['trace', 'conduct', 'lock'],
      staff_axis: 'ELEVATED_CONDUCTOR_ARC',
      free_hand_role: 'THREE_CARVING_GAP_CUTS',
      energy_topology: 'FLOOR_INSCRIPTION',
      telegraph_geometry: 'PLAYER_CENTERED_3GAP_SEGMENTS',
      released_object_class: 'SEGMENTED_3GAP_ICE_WALLS',
      impact_class: 'WALL_COLLISION_REBOUND_CHIPS',
      recovery_class: 'POST_LOCK_STAFF_LOWER',
      timing_profile: 'ARCHITECTURAL_3_CUT_CADENCE'
    }
  },
  {
    attack_id: 'A05',
    slot: 5,
    slot_code: 'SIG 1',
    spreadsheet_key: 'signature attack1',
    attack_name: 'Blizzard Hail',
    excel_verbatim: frostRow.attacks['signature attack1'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A05',
      slot: 'signature attack1',
      current_attack_name: 'Blizzard Hail',
      excel_description_verbatim: frostRow.attacks['signature attack1'],
      attack_class: 'SUSTAINED_CHANNEL_OVERHEAD_AOE_HAIL',
      source: 'OVERHEAD_RAISED_STAFF -> CANOPY_STORM_CLOUD -> MULTI_HAIL_DROPS',
      formation: 'energy rises vertically through Frost & raised overhead staff into atmospheric frost canopy before first hail drop',
      load: '5.0s AoE telegraph per Excel while Frost locks position',
      release: 'sustained 3-4s stationary two-hand overhead channel while hail rains continuously',
      telegraph_geometry: 'broad_sustained_floor_zone_plus_falling_hail_markers',
      projectile_count: 'multiple falling hail objects with varied drop timing (exact count NOT_SPECIFIED_IN_EXCEL)',
      trajectory: 'vertical_overhead_storm_fall_into_zone',
      active_duration: '3-4s sustained channel per Excel',
      contact: 'individual hail stone vertical impact on ground/target',
      impact: 'brittle shard splash + rime accumulation per hail drop',
      status_effect: 'AOE_DAMAGE_SUSTAINED',
      recovery: 'long post-channel fatigue lowering of staff and shoulders while storm cloud dissipates',
      values_not_specified_in_excel: ['aoe_radius_px', 'hail_count_per_sec', 'damage_per_hit', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A05',
      attack_name: 'Blizzard Hail',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.signature attack1',
      attack_class: 'SUSTAINED_CHANNEL_OVERHEAD_AOE_HAIL',
      body_signature: 'Stationary sustained high-channel stance; head tilts skyward, chest opens vertically, both arms lock overhead to hold storm canopy; zero lateral step',
      staff_signature: 'VERBS: lift -> suspend/hold_overhead -> brace_channel -> fatigued_lower; staff gripped with both hands raised high overhead pointing skyward',
      free_hand_signature: 'Right free hand grips upper staff shaft directly beside left hand in sustained two-handed skyward conduit lock',
      energy_source: 'chest_core -> both_arms -> vertical_overhead_staff -> sky_storm_canopy -> descending_hail_nuclei',
      accumulation_shape: 'VERTICAL_CHANNEL (rising cold column builds dense overhead vortex canopy pulsing hail nuclei)',
      accumulation_rhythm: 'long sustained escalating 5s pressure channel keeping constant high-tension tremble across active 3-4s hail',
      release_socket: 'OVERHEAD_CANOPY_CLOUD',
      telegraph_signature: 'Broad 2.5D elliptical floor blizzard zone with swirling rime edge + tiny pre-impact hail drop target ticks',
      projectile_or_active_signature: 'Staggered sculpted crystalline hail spears/chunks falling vertically with ground shadow/impact ticks inside overhead cold mist canopy',
      contact_signature: 'Vertical downward hail pierce into floor shadow marker',
      impact_signature: 'Brittle horizontal floor ice splash & crisp tiny crystal fragments on each drop',
      residue_signature: 'Accumulating layered frost crust and drifting sub-zero ground vapor across storm zone',
      recoil_signature: 'Heavy chest exhale & micro-tremble at end of 3-4s sustained channel',
      recovery_signature: 'Long fatigue channel-release lowering two hands and heavy staff slowly back down as canopy clears',
      uniqueness_reason: 'Only stationary two-hand overhead storm channel sustaining vertical hail weather for 3-4 seconds.'
    },
    differentiation_vectors: {
      stance_code: 'STATIONARY_OVERHEAD_CHANNEL',
      staff_verb_tuple: ['lift', 'brace_overhead', 'channel_hold'],
      staff_axis: 'OVERHEAD_VERTICAL_CONDUIT',
      free_hand_role: 'TWO_HAND_SHAFT_CONDUIT_LOCK',
      energy_topology: 'VERTICAL_CHANNEL',
      telegraph_geometry: 'BROAD_ELLIPSE_STORM_ZONE_WITH_HAIL_TICKS',
      released_object_class: 'FALLING_HAIL_SWARM_AND_CANOPY',
      impact_class: 'VERTICAL_FLOOR_ICE_SPLASH',
      recovery_class: 'LONG_FATIGUE_CHANNEL_DROP',
      timing_profile: 'SUSTAINED_5S_TELE_4S_CHANNEL'
    }
  },
  {
    attack_id: 'A06',
    slot: 6,
    slot_code: 'SIG 5',
    spreadsheet_key: 'signature attack 5',
    attack_name: 'Five-Spike Ice Line',
    excel_verbatim: frostRow.attacks['signature attack 5'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A06',
      slot: 'signature attack 5',
      current_attack_name: 'Five-Spike Ice Line',
      excel_description_verbatim: frostRow.attacks['signature attack 5'],
      attack_class: 'SEQUENTIAL_GROUND_SPIKE_LINE',
      source: 'DOWNWARD_STAFF_TIP -> GROUND_CONDUIT -> SEQUENTIAL_NODES_1_TO_5',
      formation: 'energy drives downward into floor tip; conduit advances along blue line lighting nodes 1..5 sequentially',
      load: '4.0s linear ground warning per Excel',
      release: '4-5 ice spikes erupt one at a time sequentially down the line (locked to 5 spikes matching approved A06 card)',
      telegraph_geometry: 'blue_linear_lane_with_5_sequential_order_nodes',
      projectile_count: 5,
      trajectory: 'discrete_sequential_floor_eruptions_along_locked_line',
      active_duration: NSE,
      contact: 'upward floor-erupting ice spike impale',
      impact: 'upward crystalline fracture + ground fissure per spike',
      status_effect: 'DAMAGE_ALONG_LINE',
      recovery: 'staff stays aimed at floor line until 5th spike finishes erupting, then lifts',
      values_not_specified_in_excel: ['spike_interval_s', 'line_length_px', 'damage_per_spike', 'slow_effect', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A06',
      attack_name: 'Five-Spike Ice Line',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.signature attack 5',
      attack_class: 'SEQUENTIAL_GROUND_SPIKE_LINE',
      body_signature: 'Low crouched floor-tracing stance; shoulders hunch downward focusing on arena floor while pulsing rhythmically 1-2-3-4-5',
      staff_signature: 'VERBS: angle_down -> strike_floor -> trace -> pulse; staff pointed steeply downward into ground contact trace',
      free_hand_signature: 'Free hand counts/beats 5 crisp downward rhythmic pulse gestures synchronized strictly to nodes 1..5',
      energy_source: 'chest_core -> arm_L -> downward_staff_tip -> floor_conduit -> node_1 -> node_2 -> node_3 -> node_4 -> node_5',
      accumulation_shape: 'LINEAR_CONDUIT (traveling subsurface frost vein igniting five evenly spaced floor nodes in strict order)',
      accumulation_rhythm: 'metronomic 1-2-3-4-5 sequential beat surge down the floor line over 4s telegraph -> sequential pop',
      release_socket: 'GROUND_CONDUIT_NODES_1_TO_5',
      telegraph_signature: 'Focused linear floor path segmented into 5 progressive diamond charge nodes showing explicit eruption order; early nodes expire behind wavefront',
      projectile_or_active_signature: 'Five sculpted multi-faceted erupting floor glacier spikes rising from ground fissures one after another (never simultaneous)',
      contact_signature: 'Upward thrusting crystalline spike tip impaling target at node coordinate',
      impact_signature: 'Floor rock/ice fissure crack outward around spike eruption collar',
      residue_signature: 'Five jagged broken crystalline spike stumps + connecting linear rime vein',
      recoil_signature: 'Five small rhythmic wrist recoil beats matching eruptions 1..5',
      recovery_signature: 'Floor-directed pose held steadfast until Spike #5 shatters, then smooth lift to neutral',
      uniqueness_reason: 'Only crouched downward staff strike driving a 5-beat sequential ground conduit & spike chain.'
    },
    differentiation_vectors: {
      stance_code: 'LOW_FLOOR_TRACING_CROUCH',
      staff_verb_tuple: ['angle_down', 'strike_floor', 'pulse'],
      staff_axis: 'DOWNWARD_GROUND_PIERCE',
      free_hand_role: 'FIVE_BEAT_RHYTHMIC_COUNT',
      energy_topology: 'LINEAR_CONDUIT',
      telegraph_geometry: 'ORDERED_5_NODE_FLOOR_LANE',
      released_object_class: 'FIVE_SEQUENTIAL_GROUND_SPIKES',
      impact_class: 'UPWARD_FLOOR_FISSURE_IMPALE',
      recovery_class: 'POST_5TH_BEAT_LIFT',
      timing_profile: 'RHYTHMIC_4S_SEQUENTIAL_5X'
    }
  },
  {
    attack_id: 'A07',
    slot: 7,
    slot_code: 'OHK',
    spreadsheet_key: 'ohk',
    attack_name: 'Central Crystal',
    excel_verbatim: frostRow.attacks['ohk'],
    excel_record: {
      boss_id: 'frost',
      attack_id: 'A07',
      slot: 'ohk',
      current_attack_name: 'Central Crystal',
      excel_description_verbatim: frostRow.attacks['ohk'],
      attack_class: 'SUMMONED_WORLD_CRYSTAL_PLUS_8_SHARDS',
      source: 'FULL_BODY_RITUAL -> STAFF -> ARENA_CENTER_CRYSTAL -> 8_RADIAL_SHARDS',
      formation: '4s summon builds massive faceted central crystal monolith between Frost and player; 3s internal fracture charge',
      load: '4.0s summon + 3.0s internal shatter buildup per Excel',
      release: 'central crystal detonates firing exactly 8 slow readable small-AoE shards radially',
      telegraph_geometry: 'central_crystal_footprint_plus_8_radial_shard_lanes_and_small_aoe_caps',
      projectile_count: 8,
      trajectory: '8_slow_radial_paths_from_arena_center_crystal',
      active_duration: '3.0s monolith dwell before shatter per Excel',
      contact: 'individual slow shard small-AoE touch or monolith core proximity',
      impact: 'central crystal monolith explosion + 8 distinct small shard frost AoE bursts',
      status_effect: 'LETHAL_OHK_SHARD_AOE',
      recovery: 'extended ceremonial follow-through held past central shatter event',
      values_not_specified_in_excel: ['crystal_hp_if_destructible', 'shard_speed_px_s', 'shard_aoe_radius_px', 'shard_range_px', 'cooldown_s']
    },
    identity_contract: {
      attack_id: 'A07',
      attack_name: 'Central Crystal',
      mechanical_authority: 'kizuna_bosses_27_rows_cc7f40f1.json#row2.ohk',
      attack_class: 'SUMMONED_WORLD_CRYSTAL_PLUS_8_SHARDS',
      body_signature: 'Ceremonial high-elevation ritual stance; dress panels & crystal cape billow upward around levitating Frost as both arms frame a distant arena-center monolith',
      staff_signature: 'VERBS: raise_ceremonial -> rotate -> conduct_center; tall staff held majestically upright-angled like an orbital sceptre conducting central growth',
      free_hand_signature: 'Free hand spreads open outward-forward sculpting the distant central crystal facets & conducting its 3s fracture split',
      energy_source: 'full_body_ritual -> staff_crystal_spire -> remote_center_seed -> multi_stage_monolith -> 8_radial_fracture_channels',
      accumulation_shape: 'CENTRAL_CRYSTALLIZATION (world-space crystal monolith grows in mid-arena through 4 growth/crack stages until 8 glowing fracture lines ignite)',
      accumulation_rhythm: 'slow solemn 4s summon -> tense 3s internal crack crescendo -> dramatic monolith shatter',
      release_socket: 'ARENA_CENTER_MONOLITH_8_PATHS',
      telegraph_signature: 'Hexagonal central monolith ground footprint ringed by 8 crisp thin radial shard trajectories & 8 small readable terminal AoE circles',
      projectile_or_active_signature: 'Massive multi-part summoned Central Crystal Obelisk (seed -> spire -> overcharged -> cracking) releasing 8 distinct slow spinning wide-prism AoE shards (visibly distinct from A01 bolt)',
      contact_signature: 'Dual phase: central monolith shatter shockwave + individual slow shard small-AoE contact trigger',
      impact_signature: 'Grand crystalline monolith cleave followed by 8 small localized frosty AoE petal detonations',
      residue_signature: 'Heavy central jagged monolith stump craters + 8 small radial frost-star patches',
      recoil_signature: 'Regal backwards dress/cape flare when central monolith ruptures',
      recovery_signature: 'Longest ceremonial ritual unwind gently returning floating posture to floor height',
      uniqueness_reason: 'Only slow multi-stage arena-center monolith summon shattering into 8 slow small-AoE prism shards.'
    },
    differentiation_vectors: {
      stance_code: 'CEREMONIAL_ELEVATED_RITUAL',
      staff_verb_tuple: ['raise_ceremonial', 'rotate', 'conduct_center'],
      staff_axis: 'REGAL_DIAGONAL_SCEPTRE',
      free_hand_role: 'SCULPT_DISTANT_MONOLITH',
      energy_topology: 'CENTRAL_CRYSTALLIZATION',
      telegraph_geometry: 'CENTER_FOOTPRINT_PLUS_8_SHARD_LANES',
      released_object_class: 'SUMMONED_MONOLITH_AND_8_SLOW_PRISMS',
      impact_class: 'MONOLITH_CLEAVE_AND_8_SMALL_AOES',
      recovery_class: 'EXTENDED_CEREMONIAL_UNWIND',
      timing_profile: 'CEREMONIAL_4S_SUMMON_3S_SHATTER'
    }
  }
];

/* ============================================================================
 * AUTOMATED DUPLICATE-DETECTION MATRIX CHECK (Section 7)
 * ============================================================================ */

const VECTOR_DIMENSIONS = [
  'stance_code',
  'staff_axis',
  'free_hand_role',
  'energy_topology',
  'telegraph_geometry',
  'released_object_class',
  'impact_class',
  'recovery_class',
  'timing_profile'
];

const pairwiseComparisons = [];
const duplicateFlags = [];

for (let i = 0; i < ATTACK_SPECS.length; i++) {
  for (let j = i + 1; j < ATTACK_SPECS.length; j++) {
    const a = ATTACK_SPECS[i];
    const b = ATTACK_SPECS[j];
    const shared = [];
    for (const dim of VECTOR_DIMENSIONS) {
      if (a.differentiation_vectors[dim] === b.differentiation_vectors[dim]) {
        shared.push(dim);
      }
    }
    const similarityPct = Number(((shared.length / VECTOR_DIMENSIONS.length) * 100).toFixed(1));
    pairwiseComparisons.push({
      pair: `${a.attack_id}_vs_${b.attack_id}`,
      shared_dimensions: shared,
      similarity_pct: similarityPct,
      distinct: shared.length === 0
    });

    if (a.differentiation_vectors.stance_code === b.differentiation_vectors.stance_code) {
      duplicateFlags.push(`FAIL_BODY_ANIMATION_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.staff_axis === b.differentiation_vectors.staff_axis) {
      duplicateFlags.push(`FAIL_STAFF_PATH_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.energy_topology === b.differentiation_vectors.energy_topology) {
      duplicateFlags.push(`FAIL_ENERGY_FORMATION_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.telegraph_geometry === b.differentiation_vectors.telegraph_geometry) {
      duplicateFlags.push(`FAIL_TELEGRAPH_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.released_object_class === b.differentiation_vectors.released_object_class) {
      duplicateFlags.push(`FAIL_PROJECTILE_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.impact_class === b.differentiation_vectors.impact_class) {
      duplicateFlags.push(`FAIL_IMPACT_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (a.differentiation_vectors.recovery_class === b.differentiation_vectors.recovery_class) {
      duplicateFlags.push(`FAIL_RECOVERY_DUPLICATE:${a.attack_id}:${b.attack_id}`);
    }
    if (similarityPct >= 30) {
      duplicateFlags.push(`FAIL_ATTACK_IDENTITY_DUPLICATION:${a.attack_id}:${b.attack_id}`);
    }
  }
}

/* ============================================================================
 * AUDIT CURRENT DISK ASSETS FOR ALL 7 FROST ATTACKS (Section 14)
 * ============================================================================ */

const a01RuntimePresent = fs.existsSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'));
const a01ProjPresent = fs.existsSync(path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json'));
const a02ProjPresent = Boolean(frostProj2 && (frostProj2.travel_frames?.length || 0) > 0);
const a02PackageBuilt = fs.existsSync(path.join(ROOT, 'models/export/frost_a02_orb_shatter_runtime.json'));

const motionReportPath = path.join(ROOT, 'pipeline/frost_a01_visible_motion_test_report.json');
const motionReport = fs.existsSync(motionReportPath) ? JSON.parse(fs.readFileSync(motionReportPath, 'utf8')) : null;
const visibleMotionOk = Boolean(motionReport?.overall_pass);

const OWNERSHIP_CONTRACTS = {
  A01: {
    canonical_projectile_entity: 'FROST_A01_BOLT',
    projectile_body_asset: 'models/export/frost_projectile_family1_runtime.json#travel_frames',
    projectile_core_asset: 'models/export/frost_projectile_family1_runtime.json#inner_energy_core',
    trail_asset: 'models/export/frost_projectile_family1_runtime.json#trailOnly',
    release_frame: 7,
    collision_owner: 'FROST_A01_BOLT',
    damage_owner: 'FROST_A01_BOLT',
    status_effect_owner: 'FROST_A01_BOLT',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A02: {
    canonical_projectile_entity: 'FROST_A02_CARRIER_ORB',
    projectile_body_asset: 'models/export/frost_projectile_family2_orb_runtime.json#travel_frames',
    projectile_core_asset: 'embedded_glacial_core_and_cryo_eye',
    trail_asset: 'embedded_rear_rime_wake',
    shatter_child_entity: 'FROST_A02_SHATTER_SHARD (x8)',
    release_frame: 7,
    collision_owner: 'FROST_A02_CARRIER_ORB',
    damage_owner: 'FROST_A02_CARRIER_ORB',
    status_effect_owner: 'FROST_A02_CARRIER_ORB',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A03: {
    canonical_projectile_entity: 'NONE_SELF_FLOOR_RING',
    projectile_body_asset: 'ROSTER_REVIEW.html#self_ring_ascii',
    projectile_core_asset: 'NONE',
    trail_asset: 'NONE',
    release_frame: 7,
    collision_owner: 'FROST_A03_SELF_RING',
    damage_owner: 'FROST_A03_SELF_RING',
    status_effect_owner: 'FROST_A03_SELF_RING',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A04: {
    canonical_projectile_entity: 'NONE_3GAP_ICE_WALLS',
    projectile_body_asset: 'ROSTER_REVIEW.html#3gap_wall_ascii',
    projectile_core_asset: 'NONE',
    trail_asset: 'NONE',
    release_frame: 7,
    collision_owner: 'FROST_A04_WALL_SEGMENTS',
    damage_owner: 'FROST_A04_WALL_SEGMENTS',
    status_effect_owner: 'FROST_A04_WALL_SEGMENTS',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A05: {
    canonical_projectile_entity: 'FROST_A05_HAIL',
    projectile_body_asset: 'ROSTER_REVIEW.html#canonical_hail_drop',
    projectile_core_asset: 'OVERHEAD_STORM_CANOPY',
    trail_asset: 'FLOOR_RIME_RESIDUE',
    release_frame: 7,
    collision_owner: 'FROST_A05_HAIL',
    damage_owner: 'FROST_A05_HAIL',
    status_effect_owner: 'FROST_A05_HAIL',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A06: {
    canonical_projectile_entity: 'FROST_A06_SPIKE',
    projectile_body_asset: 'ROSTER_REVIEW.html#canonical_ground_spike',
    projectile_core_asset: 'NONE',
    trail_asset: 'FLOOR_RIME_VEIN',
    release_frame: 7,
    collision_owner: 'FROST_A06_SPIKE',
    damage_owner: 'FROST_A06_SPIKE',
    status_effect_owner: 'FROST_A06_SPIKE',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  },
  A07: {
    canonical_projectile_entity: 'FROST_A07_PRISM',
    projectile_body_asset: 'ROSTER_REVIEW.html#canonical_prism_shard',
    projectile_core_asset: 'CENTRAL_CRYSTAL_MONOLITH',
    trail_asset: 'RADIAL_RIME_PATCH',
    release_frame: 7,
    collision_owner: 'FROST_A07_PRISM',
    damage_owner: 'FROST_A07_PRISM',
    status_effect_owner: 'FROST_A07_PRISM',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK'
  }
};

const EFFECT_INTERFACES = {
  A01: {
    attack_id: 'A01',
    attack_name: 'Frost Bolt',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 1',
    attack_class: 'LINEAR_SINGLE_PROJECTILE',
    formation_origin: {
      type: 'SOCKET',
      id: 'STAFF_TIP'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'torso_upper',
      'shoulder_L',
      'upper_arm_L',
      'forearm_L',
      'left_hand',
      'staff_grip',
      'staff_shaft',
      'staff_crystal_core',
      'STAFF_TIP'
    ],
    release_socket: 'STAFF_TIP',
    release_frame: 7,
    telegraph: {
      geometry: 'NARROW_LINEAR_CORRIDOR',
      origin: 'STAFF_TIP_GROUND_PROJECTION',
      orientation: 'BOSS_TO_TARGET_RAY',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 11
    },
    active_asset_class: 'NARROW_LANCE_PROJECTILE',
    trajectory: 'LINEAR_TOWARD_TARGET',
    contact_point: 'PROJECTILE_SPEARHEAD_TIP_OR_TERMINAL_RANGE',
    impact_class: 'COMPACT_PUNCTURE_CRACK',
    residue_class: 'LOCAL_RIME_CRYSTAL_PATCH',
    collision_owner: 'FROST_A01_BOLT',
    damage_owner: 'FROST_A01_BOLT',
    status_owner: 'FROST_A01_BOLT',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'damage_numeric',
      'slow_pct',
      'slow_duration_s',
      'projectile_speed_px_s',
      'range_px',
      'hitbox_width_px',
      'cooldown_s'
    ]
  },
  A02: {
    attack_id: 'A02',
    attack_name: 'Frost Orb Shatter',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 2',
    attack_class: 'HEAVY_CARRIER_ORB_WITH_END_SHATTER',
    formation_origin: {
      type: 'SOCKET',
      id: 'TWO_HAND_CRADLE_FOCUS'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'shoulder_L_and_shoulder_R',
      'dual_forearms',
      'staff_crystal_core_and_right_palm',
      'imploding_compression_rings',
      'TWO_HAND_CRADLE_FOCUS'
    ],
    release_socket: 'TWO_HAND_CRADLE_FOCUS',
    release_frame: 7,
    telegraph: {
      geometry: 'CARRIER_LANE_PLUS_ENDPOINT_SHATTER_CIRCLE',
      origin: 'TWO_HAND_CRADLE_GROUND_PROJECTION',
      orientation: 'BOSS_TO_ENDPOINT_SHATTER_CENTER',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 12
    },
    active_asset_class: 'PRESSURIZED_LAYERED_ORB_SHATTER',
    trajectory: 'LINEAR_CARRIER_TO_END_RANGE_THEN_8_RADIAL_SHARDS',
    contact_point: 'CARRIER_ORB_MEMBRANE_OR_ENDPOINT_SHATTER_CENTER',
    impact_class: 'RADIAL_SHELL_RUPTURE_8_SHARDS',
    residue_class: 'SHATTER_CRATER_AND_ANGULAR_ICE_CHUNKS',
    collision_owner: 'FROST_A02_CARRIER_ORB',
    damage_owner: 'FROST_A02_CARRIER_ORB',
    status_owner: 'FROST_A02_CARRIER_ORB',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'damage_numeric',
      'shard_count',
      'end_range_px',
      'shatter_radius_px',
      'slow_pct',
      'cooldown_s'
    ]
  },
  A03: {
    attack_id: 'A03',
    attack_name: 'Solid Frost Ring',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 3',
    attack_class: 'SELF_CENTERED_PERSISTENT_RING_AURA',
    formation_origin: {
      type: 'GROUND',
      id: 'SELF_GROUND_RING_ORIGIN'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'shoulder_L',
      'left_hand',
      'vertical_staff_shaft',
      'staff_butt_anchor',
      'SELF_GROUND_RING_ORIGIN',
      'radial_perimeter_ridges'
    ],
    release_socket: 'SELF_GROUND_RING_ORIGIN',
    release_frame: 7,
    telegraph: {
      geometry: 'SELF_CENTERED_SOLID_ANNULUS_RING',
      origin: 'BOSS_GROUND_ANCHOR',
      orientation: 'RADIAL_360_SYMMETRIC',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 13
    },
    active_asset_class: 'PERSISTENT_SELF_FLOOR_RING',
    trajectory: 'STATIONARY_SELF_CENTERED_PERIMETER',
    contact_point: 'RING_PERIMETER_ARC_TOUCH_POINT',
    impact_class: 'LOCAL_PERIMETER_CONTACT_BURST',
    residue_class: 'CIRCULAR_RIME_AND_BROKEN_CRYSTAL_TEETH',
    collision_owner: 'FROST_A03_SELF_RING',
    damage_owner: 'FROST_A03_SELF_RING',
    status_owner: 'FROST_A03_SELF_RING',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'ring_radius_px',
      'ring_thickness_px',
      'duration_s',
      'damage_numeric',
      'slow_pct',
      'cooldown_s'
    ]
  },
  A04: {
    attack_id: 'A04',
    attack_name: 'Three-Gap Ice Barrier',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.attack 4',
    attack_class: 'REMOTE_PLAYER_CENTERED_SEGMENTED_WALL',
    formation_origin: {
      type: 'TARGET',
      id: 'REMOTE_PLAYER_FLOOR_PERIMETER'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'shoulder_L',
      'left_hand',
      'STAFF_TIP',
      'remote_conductor_arc',
      'REMOTE_PLAYER_FLOOR_PERIMETER'
    ],
    release_socket: 'REMOTE_PLAYER_FLOOR_PERIMETER',
    release_frame: 7,
    telegraph: {
      geometry: 'PLAYER_CENTERED_3_WALL_ARCS_WITH_3_ESCAPE_GAPS',
      origin: 'TARGET_GROUND_POSITION_AT_CAST',
      orientation: 'THREE_120DEG_SEGMENTED_ARCS',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 13
    },
    active_asset_class: 'SEGMENTED_3GAP_ICE_WALLS',
    trajectory: 'STATIONARY_REMOTE_CAGE_AROUND_TARGET',
    contact_point: 'SOLID_WALL_ARC_SURFACE_NORMAL',
    impact_class: 'WALL_COLLISION_REBOUND_CHIPS',
    residue_class: 'CRUMBLED_TRIANGULAR_WALL_BASES',
    collision_owner: 'FROST_A04_WALL_SEGMENTS',
    damage_owner: 'FROST_A04_WALL_SEGMENTS',
    status_owner: 'FROST_A04_WALL_SEGMENTS',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'cage_radius_px',
      'gap_arc_deg',
      'wall_height_px',
      'duration_s',
      'knockback_force',
      'slow_pct',
      'cooldown_s'
    ]
  },
  A05: {
    attack_id: 'A05',
    attack_name: 'Blizzard Hail',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.signature attack1',
    attack_class: 'SUSTAINED_CHANNEL_OVERHEAD_AOE_HAIL',
    formation_origin: {
      type: 'WORLD',
      id: 'OVERHEAD_CANOPY_CLOUD'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'both_arms_overhead',
      'vertical_overhead_staff_shaft',
      'STAFF_TIP',
      'OVERHEAD_CANOPY_CLOUD',
      'staggered_descending_hail_nuclei'
    ],
    release_socket: 'OVERHEAD_CANOPY_CLOUD',
    release_frame: 7,
    telegraph: {
      geometry: 'BROAD_ELLIPSE_STORM_ZONE_WITH_STAGGERED_HAIL_TICKS',
      origin: 'TARGET_ZONE_GROUND_CENTER',
      orientation: 'VERTICAL_CANOPY_TO_ELLIPTICAL_FLOOR',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 14
    },
    active_asset_class: 'FALLING_HAIL_SWARM_AND_CANOPY',
    trajectory: 'VERTICAL_OVERHEAD_CANOPY_DROP_INTO_ELLIPSE',
    contact_point: 'INDIVIDUAL_HAIL_DROP_FLOOR_MARKER',
    impact_class: 'VERTICAL_FLOOR_ICE_SPLASH',
    residue_class: 'LAYERED_FROST_RIME_CRUST',
    collision_owner: 'FROST_A05_HAIL',
    damage_owner: 'FROST_A05_HAIL',
    status_owner: 'FROST_A05_HAIL',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'aoe_radius_px',
      'hail_count_per_sec',
      'damage_per_hit',
      'cooldown_s'
    ]
  },
  A06: {
    attack_id: 'A06',
    attack_name: 'Five-Spike Ice Line',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.signature attack 5',
    attack_class: 'SEQUENTIAL_GROUND_SPIKE_LINE',
    formation_origin: {
      type: 'GROUND',
      id: 'GROUND_CONDUIT_NODES_1_TO_5'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'shoulder_L',
      'left_hand',
      'downward_STAFF_TIP',
      'floor_conduit_vein',
      'node_1',
      'node_2',
      'node_3',
      'node_4',
      'node_5'
    ],
    release_socket: 'GROUND_CONDUIT_NODES_1_TO_5',
    release_frame: 7,
    telegraph: {
      geometry: 'ORDERED_5_NODE_FLOOR_LANE',
      origin: 'STAFF_TIP_GROUND_STRIKE_POINT',
      orientation: 'BOSS_TO_TARGET_5_STEP_LINE',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 13
    },
    active_asset_class: 'FIVE_SEQUENTIAL_GROUND_SPIKES',
    trajectory: 'DISCRETE_SEQUENTIAL_FLOOR_ERUPTIONS_1_TO_5',
    contact_point: 'UPWARD_SPIKE_NODE_COORDINATE',
    impact_class: 'UPWARD_FLOOR_FISSURE_IMPALE',
    residue_class: 'FIVE_JAGGED_SPIKE_STUMPS_AND_RIME_VEIN',
    collision_owner: 'FROST_A06_SPIKE',
    damage_owner: 'FROST_A06_SPIKE',
    status_owner: 'FROST_A06_SPIKE',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'spike_interval_s',
      'line_length_px',
      'damage_per_spike',
      'slow_effect',
      'cooldown_s'
    ]
  },
  A07: {
    attack_id: 'A07',
    attack_name: 'Central Crystal',
    authority: 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json#row2.ohk',
    attack_class: 'SUMMONED_WORLD_CRYSTAL_PLUS_8_SHARDS',
    formation_origin: {
      type: 'WORLD',
      id: 'ARENA_CENTER_MONOLITH_8_PATHS'
    },
    energy_source: 'chest_core',
    energy_path: [
      'chest_core',
      'elevated_ritual_torso',
      'STAFF_TIP_and_right_sculpting_hand',
      'arena_midpoint_seed',
      '4_stage_central_crystal_monolith',
      '8_radial_fracture_channels'
    ],
    release_socket: 'ARENA_CENTER_MONOLITH_8_PATHS',
    release_frame: 7,
    telegraph: {
      geometry: 'CENTRAL_HEX_FOOTPRINT_PLUS_8_RADIAL_LANES_AND_SMALL_AOE_CAPS',
      origin: 'ARENA_MIDPOINT_BETWEEN_BOSS_AND_PLAYER',
      orientation: 'RADIAL_8_VECTORS_45DEG_STEP',
      warning_start: 1,
      locked_start: 5,
      active_start: 7,
      expired_start: 14
    },
    active_asset_class: 'SUMMONED_MONOLITH_AND_8_SLOW_PRISMS',
    trajectory: '8_SLOW_RADIAL_PATHS_FROM_CENTRAL_CRYSTAL',
    contact_point: 'CENTRAL_MONOLITH_CORE_OR_SLOW_PRISM_SMALL_AOE',
    impact_class: 'MONOLITH_CLEAVE_AND_8_SMALL_AOES',
    residue_class: 'CENTRAL_MONOLITH_STUMP_CRATER_AND_8_FROST_STARS',
    collision_owner: 'FROST_A07_PRISM',
    damage_owner: 'FROST_A07_PRISM',
    status_owner: 'FROST_A07_PRISM',
    visual_status: 'CANONICAL_PROVISIONAL',
    not_specified_fields: [
      'crystal_hp_if_destructible',
      'shard_speed_px_s',
      'shard_aoe_radius_px',
      'shard_range_px',
      'cooldown_s'
    ]
  }
};

const auditRows = ATTACK_SPECS.map((atk) => {
  const isA01 = atk.attack_id === 'A01';
  const isA02 = atk.attack_id === 'A02';
  const a01AllGates = Boolean(gatesReport?.all_6_automated_gates_passed);
  const excelFidelity = Boolean(atk.excel_verbatim && atk.excel_verbatim.trim().length > 0);
  const uniqueBodyAnim = isA01 && frostRuntime?.frost_bolt_attack?.length === 16 && visibleMotionOk;
  const uniqueStaffMotion = isA01 && (frostRuntime?.release_proof?.staff_tip_body_travel_load_to_release_px || 0) > 25 && visibleMotionOk;
  const uniqueEnergyFormation = isA01 && frostRuntime?.frost_bolt_attack?.some((f) => f.energyNodes && f.energyNodes.length > 0);
  const detailedProjectileActive = isA01
    ? (a01ProjPresent && (frostProj1?.travel_frames?.length || 0) > 0)
    : isA02
      ? a02ProjPresent
      : false;
  const contactOk = isA01
    ? (frostProj1?.contact_frames?.length || 0) > 0
    : isA02
      ? (frostProj2?.contact_frames?.length || 0) > 0
      : false;
  const impactOk = isA01
    ? (frostProj1?.impact_frames?.length || 0) > 0
    : isA02
      ? ((frostProj2?.impact_frames?.length || 0) > 0 && (frostProj2?.shard_frames?.length || 0) > 0)
      : false;
  const residueOk = isA01
    ? (frostProj1?.residue_frames?.length || 0) > 0
    : isA02
      ? (frostProj2?.residue_frames?.length || 0) > 0
      : false;
  const recoilRecoveryOk = isA01 && frostRuntime?.frost_bolt_attack?.some((f) => f.stage === 'RECOIL') && frostRuntime?.frost_bolt_attack?.some((f) => f.stage === 'RECOVERY');

  const a01PackageBuilt = fs.existsSync(path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json'));

  let auditClassification = 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR';
  let creatorStatus = 'REQUIRES_DUPLICATE_PROJECTILE_AUDIT';
  let phaseDisposition = 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE';
  if (isA01) {
    auditClassification = 'CREATOR_VISUAL_REPAIR_REQUIRED';
    creatorStatus = 'CREATOR_VISUAL_REPAIR_REQUIRED';
    phaseDisposition = 'TECHNICALLY_REPAIRED_AWAITING_FINAL_CREATOR_VISUAL_APPROVAL';
  } else if (isA02) {
    auditClassification = 'REBUILD_IN_PROGRESS';
    creatorStatus = 'REBUILD_IN_PROGRESS';
    phaseDisposition = 'REBUILT_AWAITING_CREATOR_VISUAL_APPROVAL';
  }

  const issues = isA01
    ? [
        'Duplicate bright fallback (drawPixelatedProjectile) removed across sandboxes; awaiting A01 vs A02 creator comparison review before CREATOR_APPROVED.'
      ]
    : isA02
      ? [
          'Prior failures: CREATOR_VISUAL_FAIL_DUPLICATE_PROJECTILE & CREATOR_VISUAL_FAIL_ATTACK_IDENTITY.',
          'Sculpted 3D faceted carrier orb runtime (6-stage formation + shell/core travel + 8-shard shatter) rebuilt; awaiting A01/A02 comparison sign-off before unique 3D A02 cradle body clip.'
        ]
      : [
          `Shared renderer legacy bright fallback removed in ROSTER_REVIEW.html (including A05 Blizzard Hail floor-dump repair); full effect polish deferred to Frost Effect-Polish Queue.`
        ];

  const ticket = {
    ticket_id: `FROST_${atk.attack_id}_TICKET`,
    attack_id: atk.attack_id,
    attack_name: atk.attack_name,
    classification: auditClassification,
    effect_polish_disposition: phaseDisposition,
    visual_status: 'CANONICAL_PROVISIONAL',
    prior_failure_classifications: isA02 ? ['CREATOR_VISUAL_FAIL_DUPLICATE_PROJECTILE', 'CREATOR_VISUAL_FAIL_ATTACK_IDENTITY'] : [],
    priority: isA01 ? 'P0_COMPARISON_REVIEW' : isA02 ? 'P0_REBUILD_IN_PROGRESS' : `P${atk.slot - 1}_EFFECT_POLISH_QUEUE`,
    required_build: atk.differentiation_vectors.released_object_class,
    notes: issues
  };

  return {
    attack_id: atk.attack_id,
    slot: atk.slot,
    slot_code: atk.slot_code,
    attack_name: atk.attack_name,
    excel_fidelity: excelFidelity,
    unique_body_animation: uniqueBodyAnim,
    unique_staff_motion: uniqueStaffMotion,
    unique_energy_formation: uniqueEnergyFormation,
    correct_4state_telegraph: (isA01 && a01PackageBuilt) || (isA02 && a02PackageBuilt),
    detailed_projectile_or_active: detailedProjectileActive,
    contact: contactOk,
    impact: impactOk,
    residue: residueOk,
    recoil_and_recovery: recoilRecoveryOk,
    gameplay_readability: isA01 && a01AllGates && visibleMotionOk,
    hash_parity: (isA01 && a01RuntimePresent && a01ProjPresent) || (isA02 && a02ProjPresent),
    sandbox_registration: (isA01 || isA02) && fs.existsSync(path.join(ROOT, 'FROST_ATTACK_SANDBOX.html')),
    classification: auditClassification,
    creator_approval_status: creatorStatus,
    effect_polish_disposition: phaseDisposition,
    visual_status: 'CANONICAL_PROVISIONAL',
    prior_failure_classifications: isA02 ? ['CREATOR_VISUAL_FAIL_DUPLICATE_PROJECTILE', 'CREATOR_VISUAL_FAIL_ATTACK_IDENTITY'] : [],
    single_projectile_ownership: OWNERSHIP_CONTRACTS[atk.attack_id],
    effect_interface: EFFECT_INTERFACES[atk.attack_id],
    repair_ticket: ticket
  };
});

const contractsPayload = {
  schema_version: '1.2.0-kizuna-frost-attack-contracts',
  generated_at: new Date().toISOString(),
  boss_id: 'frost',
  boss_display_name: 'Frost',
  frost_pipeline_status: {
    body_and_core_pipeline: 'READY_FOR_ROSTER_CALIBRATION_USE',
    a01_projectile: 'TECHNICALLY_REPAIRED_AWAITING_FINAL_CREATOR_VISUAL_APPROVAL',
    a02_projectile: 'REBUILT_AWAITING_CREATOR_VISUAL_APPROVAL',
    a03_to_a07_effect_polish: 'DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE',
    a05_blizzard_hail_checkpoint: 'DEVELOPMENT_CHECKPOINT_RETAINED_NOT_FINAL_UNTIL_CREATOR_REVIEW'
  },
  shared_material_language: [
    'crystalline_ice',
    'pale_cyan',
    'silver_blue',
    'cold_white',
    'deep_navy_structure',
    'staff_based_casting',
    'sharp_frost_facets',
    'brittle_fracture',
    'snow_and_rime',
    'controlled_local_frost_lighting'
  ],
  attacks: ATTACK_SPECS.map((a) => ({
    ...a,
    single_projectile_ownership: OWNERSHIP_CONTRACTS[a.attack_id],
    effect_interface: EFFECT_INTERFACES[a.attack_id]
  })),
  duplicate_detection: {
    pairs_checked: pairwiseComparisons.length,
    duplicate_flags_count: duplicateFlags.length,
    duplicate_flags: duplicateFlags,
    max_pairwise_similarity_pct: Math.max(...pairwiseComparisons.map((p) => p.similarity_pct)),
    all_7_unique: duplicateFlags.length === 0,
    pairwise_comparisons: pairwiseComparisons
  }
};

const auditPayload = {
  schema_version: '1.2.0-kizuna-frost-7-attacks-audit',
  generated_at: new Date().toISOString(),
  boss_id: 'frost',
  frost_pipeline_status: contractsPayload.frost_pipeline_status,
  sequential_production_order: [
    '1. Frost Body & Core Pipeline: READY_FOR_ROSTER_CALIBRATION_USE',
    '2. Frost A01 Projectile: TECHNICALLY_REPAIRED / AWAITING_FINAL_CREATOR_VISUAL_APPROVAL (CANONICAL_PROVISIONAL)',
    '3. Frost A02 Projectile: REBUILT / AWAITING_CREATOR_VISUAL_APPROVAL (CANONICAL_PROVISIONAL)',
    '4. Frost A03–A07 Effect Polish: DEFERRED_TO_FROST_EFFECT_POLISH_QUEUE (CANONICAL_PROVISIONAL, zero generic bright fallback)',
    '5. Boss-Body-First Roster Rollout: Proceed sequentially starting with Next Boss #1 (Lina Reverse Authority & Dissection Checkpoint)'
  ],
  live_game_sha256: sha256File('KIZUNA_Complete_Edition.html'),
  duplicate_detection_summary: contractsPayload.duplicate_detection,
  audit_table: auditRows,
  repair_tickets: auditRows.filter((r) => r.repair_ticket).map((r) => r.repair_ticket)
};

fs.mkdirSync(path.join(ROOT, 'pipeline'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'pipeline/frost_7_attacks_contracts.json'), JSON.stringify(contractsPayload, null, 2));
fs.writeFileSync(path.join(ROOT, 'pipeline/frost_7_attacks_audit.json'), JSON.stringify(auditPayload, null, 2));

const mdLines = [
  '# KIZUNA Frost Seven-Attack Audit & Single-Projectile Ownership Matrix',
  '',
  `Generated: \`${auditPayload.generated_at}\`  `,
  `Duplicate Identity Flags: **${duplicateFlags.length}** across **${pairwiseComparisons.length}** attack pairs (max similarity: **${contractsPayload.duplicate_detection.max_pairwise_similarity_pct}%** -> \`${duplicateFlags.length === 0 ? 'ALL_7_UNIQUE' : 'DUPLICATE_DETECTED'}\`)`,
  '',
  '## 1. Seven-Attack Status & Single-Projectile Ownership Audit',
  '',
  '| ID | Slot | Attack | Classification | Canonical Entity | Legacy Fallback | Body Anim | 4-State Tele | Sculpted Proj | Shatter/Impact/Residue | Hash Parity |',
  '| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |'
];

for (const r of auditRows) {
  const o = r.single_projectile_ownership;
  mdLines.push(
    `| **${r.attack_id}** | ${r.slot_code} | ${r.attack_name} | **${r.classification}** | \`${o.canonical_projectile_entity}\` | ${o.allow_legacy_fallback ? 'ALLOWED' : 'REMOVED'} | ${r.unique_body_animation ? 'YES' : 'NO'} | ${r.correct_4state_telegraph ? 'YES' : 'NO'} | ${r.detailed_projectile_or_active ? 'YES' : 'NO'} | ${(r.contact && r.impact && r.residue) ? 'YES' : 'NO'} | ${r.hash_parity ? 'YES' : 'NO'} |`
  );
}

mdLines.push('', '## 2. Attack Differentiation Matrix', '');
mdLines.push('| Attack | Body Silhouette | Staff Path | Free Hand | Energy Shape | Telegraph | Released Object | Contact | Impact | Recovery |');
mdLines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
for (const a of ATTACK_SPECS) {
  const ic = a.identity_contract;
  mdLines.push(`| **${a.attack_id} ${a.attack_name}** | ${ic.body_signature.split(';')[0]} | ${a.differentiation_vectors.staff_verb_tuple.join('->')} | ${ic.free_hand_signature.split(';')[0]} | ${a.differentiation_vectors.energy_topology} | ${a.differentiation_vectors.telegraph_geometry} | ${a.differentiation_vectors.released_object_class} | ${ic.contact_signature} | ${ic.impact_signature} | ${ic.recovery_signature} |`);
}

fs.writeFileSync(path.join(ROOT, 'pipeline/frost_7_attacks_audit_report.md'), mdLines.join('\n') + '\n');
console.log(`Frost 7-Attack Contracts & Audit written. Duplicate flags: ${duplicateFlags.length}. Tickets: ${auditPayload.repair_tickets.length}`);
