#!/usr/bin/env node
/**
 * KIZUNA Automated Test Gate: test_frost_projectile_single_identity_all_attacks
 *
 * Verifies system-wide elimination of Frost duplicate projectiles & bright legacy fallbacks
 * across ROSTER_REVIEW.html, FROST_ATTACK_SANDBOX.html, FROST_PLAYABLE_25D_SANDBOX.html,
 * FROST_PROJECTILE_SANDBOX.html, and canonical runtime manifests:
 *   - One canonical projectile entity per attack during travel (canonical=1, collision=1, dmg_owner=1)
 *   - Zero active damage events during travel (damage_events_during_travel=0)
 *   - Zero legacy bright fallback diamonds across all 7 Frost attacks (A01..A07)
 *   - A02 6-stage formation -> shell+core+cracks orb travel -> concussive contact -> 8 shatter shards -> residue
 *   - A05 Blizzard Hail overhead canopy + staggered falling hail + fading rime (zero floor dump)
 *   - KIZUNA_Complete_Edition.html untouched SHA-256
 *
 * Emits: pipeline/frost_projectile_audit_report.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { performance } from 'node:perf_hooks';

const ROOT = process.cwd();
const LIVE_GAME_EXPECTED_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

function sha256File(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

function makeMockCtx2d() {
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px monospace',
    textBaseline: 'top', textAlign: 'left', globalAlpha: 1, shadowBlur: 0, shadowColor: 'transparent',
    save() {}, restore() {}, scale() {}, setTransform() {}, translate() {}, rotate() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, rect() {}, fill() {}, stroke() {},
    setLineDash() {}, fillText() {}, drawImage() {},
    measureText: (t) => ({ width: String(t || '').length * 7 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} })
  };
}

function makeMockElement(tag = 'div', id = '', attachParent = true) {
  const classes = new Set();
  const children = [];
  const listeners = new Map();
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    width: 960,
    height: 640,
    dataset: {},
    style: {},
    children,
    parentElement: null,
    parentNode: null,
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); }
        else if (force) classes.add(c); else classes.delete(c);
      },
      contains: (c) => classes.has(c)
    },
    getContext: () => makeMockCtx2d(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 640 }),
    querySelector: () => makeMockElement('div', '', false),
    querySelectorAll: () => [],
    closest: () => el,
    appendChild: (c) => { children.push(c); return c; },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    click: () => {
      if (typeof el.onclick === 'function') el.onclick({ target: el, preventDefault() {} });
      for (const fn of (listeners.get('click') || [])) fn({ target: el, preventDefault() {} });
    }
  };
  if (attachParent) {
    const p = makeMockElement('div', `${id}_parent`, false);
    el.parentElement = p;
    el.parentNode = p;
  }
  return el;
}

async function loadHtmlIntoVm(relHtml) {
  const html = fs.readFileSync(path.join(ROOT, relHtml), 'utf8');
  const elMap = new Map();
  const getEl = (id) => {
    if (!elMap.has(id)) elMap.set(id, makeMockElement(id === 'arena' || /canvas/i.test(id) ? 'canvas' : 'div', id));
    return elMap.get(id);
  };

  // Pre-seed known .vtab elements if present
  const vtabs = [...html.matchAll(/class="[^"]*\bvtab\b[^"]*"[^>]*data-view="([^"]+)"/g)].map((m) => {
    const e = makeMockElement('button', '');
    e.dataset.view = m[1];
    return e;
  });

  const noop = () => {};
  const win = {
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 800,
    performance,
    Math, JSON, Array, Object, Number, String, Boolean, Date, Map, Set, RegExp, Error, Promise,
    Uint8Array, Uint32Array, Float32Array, Int32Array, TextDecoder, TextEncoder,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: noop },
    Blob: class MockBlob {},
    Image: class MockImage { set src(v) { this._src = v; } get src() { return this._src; } },
    localStorage: {
      _d: new Map(),
      getItem: (k) => (win.localStorage._d.has(k) ? win.localStorage._d.get(k) : null),
      setItem: (k, v) => { win.localStorage._d.set(k, String(v)); }
    },
    crypto: {
      subtle: {
        digest: async (_alg, buf) => {
          const view = buf instanceof ArrayBuffer ? Buffer.from(buf) : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
          const d = crypto.createHash('sha256').update(view).digest();
          return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
        }
      }
    },
    addEventListener: noop,
    removeEventListener: noop,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: noop,
    setTimeout,
    clearTimeout,
    console,
    fetch: async (url) => {
      const clean = String(url).replace(/^\//, '').split('?')[0];
      const full = path.join(ROOT, clean);
      if (!fs.existsSync(full)) return { ok: false, status: 404, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) };
      const buf = fs.readFileSync(full);
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(buf.toString('utf8')),
        text: async () => buf.toString('utf8'),
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
      };
    },
    document: {
      getElementById: (id) => getEl(id),
      createElement: (tag) => makeMockElement(tag, ''),
      querySelectorAll: (sel) => (sel === '.vtab' ? vtabs : []),
      body: makeMockElement('body', 'body')
    }
  };
  win.window = win;
  win.globalThis = win;
  win.self = win;
  const ctx = vm.createContext(win);

  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    const attrs = m[1] || '';
    const srcMatch = attrs.match(/\bsrc\s*=\s*"([^"]+)"/i);
    if (srcMatch) {
      const srcPath = path.join(ROOT, srcMatch[1].replace(/^\//, ''));
      if (fs.existsSync(srcPath)) {
        const extCode = fs.readFileSync(srcPath, 'utf8');
        new vm.Script(extCode, { filename: srcMatch[1] }).runInContext(ctx);
      }
      continue;
    }
    if (m[2] && m[2].trim()) {
      new vm.Script(m[2], { filename: relHtml }).runInContext(ctx);
    }
  }

  // Wait for async fetch boot() promises
  await new Promise((r) => setTimeout(r, 80));
  return { ctx, elMap };
}

async function run() {
  console.log('=== KIZUNA SINGLE-PROJECTILE & ALL-ATTACKS AUDIT GATE ===');

  // 1. Validate canonical manifests & audit records
  const f1 = readJson('models/export/frost_projectile_family1_runtime.json');
  const f2 = readJson('models/export/frost_projectile_family2_orb_runtime.json');
  const a01Rt = readJson('models/export/frost_a01_frost_bolt_runtime.json');
  const a02Rt = readJson('models/export/frost_a02_orb_shatter_runtime.json');
  const audit7 = readJson('pipeline/frost_7_attacks_audit.json');

  assert(f1.canonicalProjectileAvailable === true && f1.allowLegacyFallback === false && f1.allow_legacy_fallback === false, 'Family 1 manifest missing legacy-fallback ban');
  assert(f1.canonical_projectile_entity === 'FROST_A01_BOLT', 'Family 1 canonical_projectile_entity mismatch');
  assert(f1.travel_frames.every((f) => f.projectileBodyVisible === true && f.projectileBodyContinuous === true), 'Family 1 travel frame continuity flag false');

  assert(f2.canonicalProjectileAvailable === true && f2.allowLegacyFallback === false && f2.allow_legacy_fallback === false, 'Family 2 manifest missing legacy-fallback ban');
  assert(f2.canonical_projectile_entity === 'FROST_A02_CARRIER_ORB', 'Family 2 canonical_projectile_entity mismatch');
  assert(f2.formation_frames.length === 6 && f2.formation_frames[0].orbCompleted === false, 'Family 2 6-stage formation invalid');
  assert(f2.travel_frames.every((f) => f.projectileBodyVisible && f.shellVisible && f.coreInsideShell && f.wakeBehindProjectile && f.projectileBodyContinuous), 'Family 2 orb travel geometry invariants failed');
  assert(f2.hitbox?.shard_count === 8 && f2.impact_frames?.length === 4 && f2.shard_frames?.length === 4, 'Family 2 8-shard shatter assets missing');
  assert(f2.temporal_stability?.pass === true && f2.id_buffer_purity?.unknown_color_pixels === 0, 'Family 2 stability/ID purity failed');

  assert(['CREATOR_VISUAL_REPAIR_REQUIRED', 'CREATOR_APPROVED'].includes(a01Rt.status), `A01 status must be CREATOR_APPROVED or CREATOR_VISUAL_REPAIR_REQUIRED, got ${a01Rt.status}`);
  assert(['REBUILD_IN_PROGRESS', 'CREATOR_APPROVED'].includes(a02Rt.status), `A02 status must be CREATOR_APPROVED or REBUILD_IN_PROGRESS, got ${a02Rt.status}`);
  const rowA01 = audit7.audit_table.find((r) => r.attack_id === 'A01');
  const rowA02 = audit7.audit_table.find((r) => r.attack_id === 'A02');
  assert(rowA01.classification === 'CREATOR_VISUAL_REPAIR_REQUIRED' && rowA01.creator_approval_status !== 'CREATOR_APPROVED', 'A01 audit classification violation');
  assert(rowA02.classification === 'REBUILD_IN_PROGRESS' && rowA02.creator_approval_status !== 'CREATOR_APPROVED', 'A02 audit classification violation');
  for (const id of ['A03', 'A04', 'A05', 'A06', 'A07']) {
    const r = audit7.audit_table.find((x) => x.attack_id === id);
    assert(r.classification === 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', `${id} must stay LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR`);
    assert(r.single_projectile_ownership?.allow_legacy_fallback === false, `${id} must disable legacy fallback`);
  }

  // 2. Headless Simulation of ROSTER_REVIEW.html across ALL 7 FROST ATTACKS
  const rosterVm = await loadHtmlIntoVm('ROSTER_REVIEW.html');
  const RI = rosterVm.ctx.window.KIZUNA_ROSTER_INSPECTOR;
  assert(RI && RI.selectBossById('frost') >= 0, 'Failed to select frost in ROSTER_REVIEW.html');

  const rosterResults = {};
  let a01TravelEntityTable = null;
  let a02TravelEntityTable = null;

  for (let slot = 0; slot < 7; slot++) {
    const atkId = `A0${slot + 1}`;
    RI.triggerAttack(slot);
    let maxFallbacks = 0;
    let sawActive = false;
    let travelSingleIdentityChecks = 0;
    let travelDmgEvents = 0;
    let maxShatterShards = 0;
    let a05CanopySeen = false;
    let a05FloorDumpAtRelease = false;
    let a05ResidueSeen = false;
    let teleTicks = 0;

    // Step 12 seconds at 0.05s increments (covers 5.0s A05 telegraph + 3.8s active + residue!)
    for (let step = 0; step < 240; step++) {
      RI.step(0.05);
      const st = RI.getState();
      const snap = RI.getEntitySnapshot();
      maxFallbacks = Math.max(maxFallbacks, snap.counters.activeLegacyFallbacks);

      if (st.phase === 'TELEGRAPH') teleTicks++;

      if (slot === 4) {
        if (st.phase === 'ACTIVE') {
          if (st.zones.some((z) => z.type === 'blizzardZone' && z.erupt && z.canopyY < z.y)) a05CanopySeen = true;
          if (st.t <= 0.15 && st.projectiles.length > 6) a05FloorDumpAtRelease = true;
        }
        if (st.residue.some((r) => r.kind === 'FROST_A05_RIME')) a05ResidueSeen = true;
      }

      if (st.phase === 'ACTIVE') {
        sawActive = true;
        if (slot === 0) {
          const travelBolts = st.projectiles.filter((p) => p.kind === 'FROST_A01_BOLT' && p.lifecycleStage === 'TRAVEL');
          if (travelBolts.length === 1) {
            travelSingleIdentityChecks++;
            travelDmgEvents += snap.counters.activeDamageEvents;
            assert(snap.counters.activeProjectileEntities === 1, `A01 travel expected 1 entity, got ${snap.counters.activeProjectileEntities}`);
            assert(snap.counters.activeVisualProjectiles === 1, `A01 travel expected 1 visual projectile, got ${snap.counters.activeVisualProjectiles}`);
            assert(snap.counters.activeCollisionOwners === 1, `A01 travel expected 1 collision owner, got ${snap.counters.activeCollisionOwners}`);
            assert(snap.counters.activeDamageEvents === 0, `A01 travel emitted mid-flight damage events (${snap.counters.activeDamageEvents})`);
            assert(st.beams.length === 0, 'A01 travel still shows overlapping telegraph beam');
            if (!a01TravelEntityTable) a01TravelEntityTable = snap.entities;
          }
        }
        if (slot === 1) {
          const travelOrbs = st.projectiles.filter((p) => p.kind === 'FROST_A02_CARRIER_ORB' && p.lifecycleStage === 'TRAVEL');
          const shards = st.projectiles.filter((p) => p.kind === 'FROST_A02_SHATTER_SHARD');
          if (travelOrbs.length === 1) {
            travelSingleIdentityChecks++;
            travelDmgEvents += snap.counters.activeDamageEvents;
            assert(shards.length === 0, 'A02 shatter shards appeared prematurely during carrier orb travel');
            assert(snap.counters.activeProjectileEntities === 1, `A02 travel expected 1 entity, got ${snap.counters.activeProjectileEntities}`);
            assert(snap.counters.activeVisualProjectiles === 1, `A02 travel expected 1 visual projectile, got ${snap.counters.activeVisualProjectiles}`);
            assert(snap.counters.activeCollisionOwners === 1, `A02 travel expected 1 collision owner, got ${snap.counters.activeCollisionOwners}`);
            assert(snap.counters.activeDamageEvents === 0, `A02 travel emitted mid-flight damage events`);
            if (!a02TravelEntityTable) a02TravelEntityTable = snap.entities;
          }
          if (shards.length > 0) {
            maxShatterShards = Math.max(maxShatterShards, shards.length);
            assert(travelOrbs.length === 0 && st.projectiles.every((p) => p.kind !== 'FROST_A02_CARRIER_ORB' || p.collisionOwner === false), 'A02 carrier orb remained active simultaneously with shatter shards');
          }
        }
      }
    }

    const a05MeasuredTeleDur = Number((teleTicks * 0.05).toFixed(2));
    assert(sawActive, `${atkId} never entered ACTIVE phase in ROSTER_REVIEW`);
    assert(maxFallbacks === 0, `${atkId} triggered ${maxFallbacks} legacy bright fallback(s) in ROSTER_REVIEW`);
    if (slot === 0) assert(travelSingleIdentityChecks >= 5 && travelDmgEvents === 0, 'A01 single-projectile travel verification failed in ROSTER_REVIEW');
    if (slot === 1) assert(travelSingleIdentityChecks >= 5 && maxShatterShards === 8 && travelDmgEvents === 0, `A02 orb/8-shard shatter verification failed (checks=${travelSingleIdentityChecks}, shards=${maxShatterShards})`);
    if (slot === 4) {
      assert(a05MeasuredTeleDur >= 4.95, `A05 Blizzard teleDur must be ~5.0s, got ${a05MeasuredTeleDur}`);
      assert(a05CanopySeen && !a05FloorDumpAtRelease && a05ResidueSeen, `A05 Blizzard Hail repair check failed (canopy=${a05CanopySeen}, floorDump=${a05FloorDumpAtRelease}, residue=${a05ResidueSeen})`);
    }

    rosterResults[atkId] = {
      pass: true,
      max_legacy_fallbacks: maxFallbacks,
      ...(slot === 0 ? { travel_ticks_verified: travelSingleIdentityChecks, damage_events_during_travel: travelDmgEvents } : {}),
      ...(slot === 1 ? { travel_ticks_verified: travelSingleIdentityChecks, shatter_shards_spawned: maxShatterShards, damage_events_during_travel: travelDmgEvents } : {}),
      ...(slot === 4 ? { tele_dur_s: a05MeasuredTeleDur, canopy_seen: a05CanopySeen, floor_dump_at_release: a05FloorDumpAtRelease, rime_residue_seen: a05ResidueSeen } : {})
    };
  }

  // 3. Headless Simulation of FROST_ATTACK_SANDBOX.html (Entity Inspector across A01 & A02 frames F0..F15)
  const atkSandboxVm = await loadHtmlIntoVm('FROST_ATTACK_SANDBOX.html');
  const AST = atkSandboxVm.ctx.window.KIZUNA_ATTACK_SANDBOX_TEST;
  assert(AST, 'KIZUNA_ATTACK_SANDBOX_TEST missing in FROST_ATTACK_SANDBOX.html');

  for (const fi of [0, 3, 6, 7, 8, 9, 10, 11, 14]) {
    const s1 = AST.getEntitySnapshot('A01', fi);
    assert(s1.counters.activeLegacyFallbacks === 0, `Attack Sandbox A01 F${fi} had legacy fallbacks`);
    if (fi >= 7 && fi <= 9) {
      assert(s1.counters.activeProjectileEntities === 1 && s1.counters.activeCollisionOwners === 1 && s1.counters.activeDamageEvents === 0, `Attack Sandbox A01 F${fi} failed travel singularity`);
      assert(s1.entities[0].entityId === 'FROST_A01_BOLT', `Attack Sandbox A01 F${fi} wrong entityId`);
    }
    const s2 = AST.getEntitySnapshot('A02', fi);
    assert(s2.counters.activeLegacyFallbacks === 0, `Attack Sandbox A02 F${fi} had legacy fallbacks`);
    if (fi >= 7 && fi <= 9) {
      assert(s2.counters.activeProjectileEntities === 1 && s2.counters.activeCollisionOwners === 1 && s2.counters.activeDamageEvents === 0, `Attack Sandbox A02 F${fi} failed travel singularity`);
      assert(s2.entities[0].entityId === 'FROST_A02_CARRIER_ORB', `Attack Sandbox A02 F${fi} wrong entityId`);
    }
    if (fi === 11) {
      assert(s2.entities.length === 8 && s2.entities.every((e) => e.lifecycleClass === 'SHATTER_SHARD'), `Attack Sandbox A02 F${fi} expected 8 shatter shards`);
    }
    if (fi === 14) {
      assert(s2.entities.length === 1 && s2.entities[0].lifecycleClass === 'FLOOR_RESIDUE', `Attack Sandbox A02 F${fi} expected floor residue`);
    }
  }

  // 4. Headless Simulation of FROST_PLAYABLE_25D_SANDBOX.html
  const p25dVm = await loadHtmlIntoVm('FROST_PLAYABLE_25D_SANDBOX.html');
  const P25 = p25dVm.ctx.window.KIZUNA_PLAYABLE_25D_TEST;
  assert(P25, 'KIZUNA_PLAYABLE_25D_TEST missing');
  P25.triggerAttack();
  let p25BoltObserved = false;
  for (let i = 0; i < 120; i++) {
    P25.step(0.03);
    const snap = P25.getSnapshot();
    if (snap.bolts.length > 0) {
      p25BoltObserved = true;
      assert(snap.bolts.length === 1, `FROST_PLAYABLE_25D_SANDBOX spawned ${snap.bolts.length} bolts for 1 cast`);
      assert(snap.bolts[0].entityId === 'FROST_A01_BOLT' && snap.bolts[0].allowLegacyFallback === false, '2.5D bolt fallback not disabled');
    }
  }
  assert(p25BoltObserved && P25.getSnapshot().hasCanonicalProjManifest, '2.5D sandbox failed to spawn canonical bolt');

  // 5. Verify ALL 25 canonical bosses in ROSTER_REVIEW.html have 0 legacy bright fallbacks & CANONICAL_PROVISIONAL status
  const allBossIds = [
    'lina', 'frost', 'moonhowl', 'isoka', 'brinebeard', 'ronin', 'conductor', 'honeybear',
    'vespa', 'wobble', 'librarian', 'gargantua', 'dreadnot', 'starweaver', 'bananqueen',
    'timeoracle', 'sugarplum', 'thorndjinn', 'leviathan', 'indie', 'sora', 'pip', 'pop',
    'porkking', 'hollowwarden'
  ];
  for (const bId of allBossIds) {
    assert(RI.selectBossById(bId) >= 0, `Could not select boss ${bId}`);
    RI.triggerAttack(0);
    for (let stp = 0; stp < 30; stp++) {
      RI.step(0.05);
      const snap = RI.getEntitySnapshot();
      assert(snap.counters.activeLegacyFallbacks === 0, `Boss ${bId} A01 triggered legacy fallback (${snap.counters.activeLegacyFallbacks})`);
      for (const ent of snap.entities) {
        assert(ent.visualStatus === 'CANONICAL_PROVISIONAL', `Boss ${bId} entity ${ent.entityId} missing CANONICAL_PROVISIONAL visualStatus`);
        assert(ent.fallbackStatus === 'DISABLED_REMOVED' || ent.fallbackStatus === 'NONE', `Boss ${bId} entity ${ent.entityId} fallback not disabled (${ent.fallbackStatus})`);
      }
    }
  }

  // 6. Verify Effect-Interface Contracts, Effect-Polish Queue, Roster Body Queue & Next-Boss (Lina Reverse) Checkpoint
  const frostContracts = readJson('pipeline/frost_7_attacks_contracts.json');
  assert(frostContracts.attacks.length === 7, 'Frost contracts must have 7 attacks');
  for (const a of frostContracts.attacks) {
    assert(a.effect_interface && a.effect_interface.visual_status === 'CANONICAL_PROVISIONAL', `Frost ${a.attack_id} missing effect_interface or CANONICAL_PROVISIONAL`);
  }
  const linaContracts = readJson('pipeline/lina_reverse_7_attacks_contracts.json');
  assert(linaContracts.attacks.length === 7 && linaContracts.attacks.every((a) => a.effect_interface?.visual_status === 'CANONICAL_PROVISIONAL'), 'Lina Reverse 7-attack effect interfaces invalid');
  const effQueue = readJson('pipeline/effect_polish_queue.json');
  const allowedVisualStatuses = new Set([
    'CANONICAL_PROVISIONAL',
    'CREATOR_APPROVED_VISUAL',
    'CREATOR_APPROVED_VISUAL_DIRECTION',
    'EXECUTED_PASS_PENDING_CREATOR_REVIEW'
  ]);
  assert(effQueue.entries.length === 14 && effQueue.entries.every((e) => allowedVisualStatuses.has(e.current_visual_status)), 'Effect polish queue invalid');
  const bodyQueue = readJson('pipeline/roster_body_production_queue.json');
  assert(bodyQueue.roster_queue.length === 25 && bodyQueue.roster_queue[1].boss_id === 'lina_reverse', 'Roster body production queue invalid');

  // 7. Verify FROST_PROJECTILE_SANDBOX.html Family 2 support & live game protection
  const projHtml = fs.readFileSync(path.join(ROOT, 'FROST_PROJECTILE_SANDBOX.html'), 'utf8');
  assert(projHtml.includes('frost_projectile_family2_orb_runtime.json') && projHtml.includes('frost_orb_split'), 'FROST_PROJECTILE_SANDBOX missing Family 2 orb support');
  const liveSha = sha256File('KIZUNA_Complete_Edition.html');
  assert(liveSha === LIVE_GAME_EXPECTED_SHA, `LIVE GAME MODIFIED! Expected ${LIVE_GAME_EXPECTED_SHA}, got ${liveSha}`);

  const auditReport = {
    test_name: 'test_frost_projectile_single_identity_all_attacks',
    generated_at: new Date().toISOString(),
    overall_pass: true,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK',
    all_25_canonical_bosses_fallback_disabled: true,
    live_game_untouched: {
      file: 'KIZUNA_Complete_Edition.html',
      sha256: liveSha,
      verified_untouched: true
    },
    attack_statuses: audit7.audit_table.map((r) => ({
      attack_id: r.attack_id,
      attack_name: r.attack_name,
      classification: r.classification,
      creator_approval_status: r.creator_approval_status,
      effect_polish_disposition: r.effect_polish_disposition,
      visual_status: r.visual_status,
      canonical_projectile_entity: r.single_projectile_ownership?.canonical_projectile_entity,
      allow_legacy_fallback: r.single_projectile_ownership?.allow_legacy_fallback
    })),
    a01_travel_entity_inventory: a01TravelEntityTable,
    a02_travel_entity_inventory: a02TravelEntityTable,
    roster_review_simulation_all_7_attacks: rosterResults,
    frost_attack_sandbox_verified: true,
    frost_playable_25d_sandbox_verified: true,
    frost_projectile_sandbox_family2_verified: true
  };

  fs.mkdirSync(path.join(ROOT, 'pipeline'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'pipeline/frost_projectile_audit_report.json'), JSON.stringify(auditReport, null, 2));
  console.log(JSON.stringify({
    overall_pass: true,
    all_25_bosses_fallback_disabled: true,
    roster_7_attacks: Object.keys(rosterResults),
    a01_entities: a01TravelEntityTable.map((e) => e.entityId),
    a02_entities: a02TravelEntityTable.map((e) => e.entityId),
    a05_blizzard: rosterResults.A05,
    effect_polish_queue_entries: effQueue.entries.length,
    live_game_untouched: true
  }, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
