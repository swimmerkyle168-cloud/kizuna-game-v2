/**
 * KIZUNA — Visual 16-Frame Attack & Frame-Event Dope Sheet (Pillar A)
 *
 * Pure data helpers + compact DOM/Canvas 2D dope-sheet editor mounted inside
 * KIZUNA_CHARACTER_FORGE.html.
 *
 * Contracts:
 * - Unified 38° Orthographic Projection via src/shared/projection_38deg.mjs
 *   (FLOOR_SQUASH = 0.6157, HEIGHT_SCALE = 0.7880, projectTelegraphTransform)
 * - Lean render law: ZERO ctx.filter, ZERO shadowBlur, ZERO getImageData
 * - Lossless persistence inside .krecipe.json (`customAttacks.A01..A07`) + provenanceLog
 */

import {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  projectTelegraphTransform,
} from '../shared/projection_38deg.mjs';
import {
  DEFAULT_7_ATTACK_BOSS_CLIPS,
  FRAME_EVENT_TYPES,
  DEFAULT_FRAME_COUNT,
} from './animation_timeline.mjs';

export const ATTACK_SLOT_IDS = Object.freeze(['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']);

export const TELEGRAPH_SHAPES = Object.freeze(['corridor', 'cone', 'circle', 'beam']);

export const DOPE_SHEET_SOCKETS = Object.freeze([
  'WEAPON_TIP_R',
  'WEAPON_TIP_L',
  'GROUND_ANCHOR',
  'CHEST_CORE',
  'MAW_MOUTH',
  'STINGER_TIP',
]);

export const FRAME_EVENT_LANES = Object.freeze([
  { type: 'SPAWN_TELEGRAPH', short: 'TLG', label: 'Telegraph', color: '#f59e0b', defaultSocket: 'GROUND_ANCHOR' },
  { type: 'FIRE_SOCKET',     short: 'FIR', label: 'Socket Fire', color: '#ef4444', defaultSocket: 'WEAPON_TIP_R' },
  { type: 'SPAWN_BEAM',      short: 'BM',  label: 'Beam Sweep', color: '#22d3ee', defaultSocket: 'WEAPON_TIP_R' },
  { type: 'HITBOX_ACTIVE',   short: 'HIT', label: 'Hitbox', color: '#f43f5e', defaultSocket: 'GROUND_ANCHOR' },
  { type: 'EMIT_PARTICLES',  short: 'VFX', label: 'Particles', color: '#38bdf8', defaultSocket: 'WEAPON_TIP_R' },
  { type: 'SFX_TRIGGER',     short: 'SFX', label: 'Audio SFX', color: '#a855f7', defaultSocket: 'GROUND_ANCHOR' },
]);

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Normalizes a single custom attack slot (A01..A07) for .krecipe.json persistence.
 */
export function normalizeCustomAttackSpec(raw = {}, slotId = 'A01') {
  const slot = ATTACK_SLOT_IDS.includes(slotId) ? slotId : 'A01';
  const slotIdx = ATTACK_SLOT_IDS.indexOf(slot);
  const defaultClip = DEFAULT_7_ATTACK_BOSS_CLIPS[slotIdx] || DEFAULT_7_ATTACK_BOSS_CLIPS[0];
  const frameCount = DEFAULT_FRAME_COUNT;
  const fps = clampNum(raw.fps, 4, 30, 12);

  const rawTel = raw.telegraph && typeof raw.telegraph === 'object' ? raw.telegraph : {};
  const shape = TELEGRAPH_SHAPES.includes(rawTel.shape) ? rawTel.shape : (slotIdx === 3 || slotIdx === 6 ? 'circle' : (slotIdx === 0 || slotIdx === 2 ? 'cone' : 'corridor'));

  const telegraph = {
    shape,
    rangePx: Math.round(clampNum(rawTel.rangePx, 48, 720, shape === 'circle' ? 160 : 280)),
    halfW: Math.round(clampNum(rawTel.halfW, 10, 140, shape === 'beam' ? 22 : 34)),
    coneDeg: Math.round(clampNum(rawTel.coneDeg, 20, 240, 100)),
    aoeR: Math.round(clampNum(rawTel.aoeR, 24, 320, shape === 'circle' ? 128 : 0)),
    socket: DOPE_SHEET_SOCKETS.includes(rawTel.socket) ? rawTel.socket : 'WEAPON_TIP_R',
    useFloorProjection: rawTel.useFloorProjection !== false,
    colorHex: typeof rawTel.colorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTel.colorHex) ? rawTel.colorHex : '#f59e0b',
  };

  const frameEvents = Array.isArray(raw.frameEvents)
    ? raw.frameEvents
        .filter((e) => e && typeof e === 'object')
        .map((e, i) => {
          const type = FRAME_EVENT_TYPES.includes(e.type) ? e.type : 'SPAWN_TELEGRAPH';
          const lane = FRAME_EVENT_LANES.find((l) => l.type === type) || FRAME_EVENT_LANES[0];
          const frame = Math.round(clampNum(e.frame, 0, frameCount - 1, 0));
          return {
            id: String(e.id || `${slot}_ev_${frame}_${i}`),
            frame,
            type,
            socket: DOPE_SHEET_SOCKETS.includes(e.socket) ? e.socket : lane.defaultSocket,
            label: String(e.label || lane.label).slice(0, 64),
            params: e.params && typeof e.params === 'object' && !Array.isArray(e.params)
              ? JSON.parse(JSON.stringify(e.params))
              : {},
          };
        })
        .sort((a, b) => a.frame - b.frame)
    : buildDefaultFrameEventsForSlot(slot, defaultClip);

  return {
    id: slot,
    label: String(raw.label || defaultClip.label || `Attack ${slotIdx + 1}`).slice(0, 80),
    clipId: String(raw.clipId || defaultClip.id),
    attackClass: String(raw.attackClass || (shape === 'circle' ? 'RADIAL_AOE' : shape === 'cone' ? 'MELEE_ARC' : 'PROJECTILE_LANE')),
    fps,
    frameCount,
    dmgMult: Number(clampNum(raw.dmgMult, 0.25, 4.0, slot === 'A07' ? 2.2 : 1.0).toFixed(2)),
    cd: Math.round(clampNum(raw.cd, 20, 600, slot === 'A07' ? 240 : 95)),
    telegraph,
    frameEvents,
  };
}

function buildDefaultFrameEventsForSlot(slot, clip) {
  const dur = Math.max(0.1, Number(clip?.duration) || 1.1);
  const toF = (sec) => Math.max(0, Math.min(15, Math.round((sec / dur) * 15)));
  const rawEvs = Array.isArray(clip?.events) && clip.events.length > 0 ? clip.events : [];
  const peak = rawEvs.find((e) => e.stage === 'telegraph_peak');
  const strike = rawEvs.find((e) => e.stage === 'active_strike');
  const follow = rawEvs.find((e) => e.stage === 'follow_through');

  const fTel = peak ? Math.max(1, toF(peak.time) - 2) : 2;
  const fVfx = peak ? toF(peak.time) : 4;
  const fFire = strike ? toF(strike.time) : 8;
  const fHit = follow ? Math.min(14, Math.max(fFire, toF(follow.time) - 1)) : Math.min(14, fFire + 1);

  return [
    { id: `${slot}_tlg`, frame: fTel,  type: 'SPAWN_TELEGRAPH', socket: 'GROUND_ANCHOR', label: 'Floor Telegraph', params: { lockFrame: Math.max(fTel + 1, fFire - 1) } },
    { id: `${slot}_vfx`, frame: fVfx,  type: 'EMIT_PARTICLES',  socket: 'WEAPON_TIP_R',  label: 'Windup Charge',   params: { presetId: 'windup_inward_ember' } },
    { id: `${slot}_sfx`, frame: fVfx,  type: 'SFX_TRIGGER',     socket: 'GROUND_ANCHOR', label: 'Windup Riser',    params: { patchId: 'sfx_riser_flame' } },
    { id: `${slot}_fir`, frame: fFire, type: 'FIRE_SOCKET',     socket: 'WEAPON_TIP_R',  label: 'Fire Socket',     params: { speed: 6.2, radius: 12, count: 1 } },
    { id: `${slot}_hit`, frame: fHit,  type: 'HITBOX_ACTIVE',   socket: 'GROUND_ANCHOR', label: 'Active Hitbox',   params: { activeFrames: 3 } },
  ];
}

/**
 * Builds a complete, normalized 7-attack custom moveset map (`A01`–`A07`).
 */
export function createDefaultCustomAttacks(existing = null) {
  const src = existing && typeof existing === 'object' ? existing : {};
  const out = {};
  for (const slot of ATTACK_SLOT_IDS) {
    out[slot] = normalizeCustomAttackSpec(src[slot] || {}, slot);
  }
  return out;
}

/**
 * Renders the active attack's 38° floor telegraph + dual-socket overlay (`muzzleOffset` vs `floorOffset`).
 * Enforces lean render laws: 0 ctx.filter, 0 shadowBlur, 0 getImageData.
 */
export function renderTelegraphPreview38(ctx, width, height, attackSpec, frameIdx = 0, dualSocket = null) {
  if (!ctx || !attackSpec) return;
  const W = width;
  const H = height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  // World ground origin centered cleanly in canvas
  const originWx = W * 0.34;
  const originWy = (H * 0.60) / FLOOR_SQUASH;
  const originSy = originWy * FLOOR_SQUASH;
  const aimAngle = 0; // Rightward preview aim (+X)
  const scale = 0.42;

  // 38° perspective floor grid (spaced by FLOOR_SQUASH)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  const stepX = 24;
  const stepY = Math.max(8, Math.round(stepX * FLOOR_SQUASH));
  for (let gx = (originWx % stepX); gx < W; gx += stepX) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = (originSy % stepY); gy < H; gy += stepY) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  const evs = attackSpec.frameEvents || [];
  const tlgEv = evs.find((e) => e.type === 'SPAWN_TELEGRAPH');
  const fireEv = evs.find((e) => e.type === 'FIRE_SOCKET');
  const hitEv = evs.find((e) => e.type === 'HITBOX_ACTIVE');

  const tlgStart = tlgEv ? tlgEv.frame : 2;
  const fireFrame = fireEv ? fireEv.frame : 8;
  const hitActive = hitEv ? (frameIdx >= hitEv.frame && frameIdx <= hitEv.frame + (hitEv.params?.activeFrames || 2)) : (frameIdx === fireFrame);
  const progress = Math.max(0, Math.min(1, (frameIdx - tlgStart) / Math.max(1, fireFrame - tlgStart)));
  const showTelegraph = frameIdx >= tlgStart && frameIdx <= Math.min(15, fireFrame + 3);

  const tel = attackSpec.telegraph || {};
  const range = Math.max(24, (tel.rangePx || 240) * scale);
  const halfW = Math.max(8, (tel.halfW || 32) * scale);
  const aoeR = Math.max(18, (tel.aoeR || 120) * scale);
  const coneRad = ((tel.coneDeg || 100) * Math.PI) / 180;

  // Dual socket coordinates (worldPos -> muzzleOffset elevated vs floorOffset at wz=0)
  const wzElevation = dualSocket?.worldPos ? (Number(dualSocket.worldPos[1]) || 1.2) * 32 : 34;
  const floorDx = dualSocket?.floorOffset ? Number(dualSocket.floorOffset[0]) * 0.45 : 22;
  const floorDy = dualSocket?.floorOffset ? Number(dualSocket.floorOffset[1]) * 0.45 : 4;
  const muzzleDx = dualSocket?.muzzleOffset ? Number(dualSocket.muzzleOffset[0]) * 0.45 : floorDx;
  const muzzleDy = dualSocket?.muzzleOffset ? Number(dualSocket.muzzleOffset[1]) * 0.45 : (floorDy - wzElevation * HEIGHT_SCALE);

  const floorX = originWx + floorDx;
  const floorY = originSy + floorDy;
  const muzzleX = originWx + muzzleDx;
  const muzzleY = originSy + muzzleDy;

  // Floor Telegraph strictly transformed via projectTelegraphTransform (FLOOR_SQUASH = 0.6157)
  if (showTelegraph) {
    ctx.save();
    const startWx = tel.useFloorProjection !== false ? floorX : originWx;
    const startWy = (tel.useFloorProjection !== false ? floorY : originSy) / FLOOR_SQUASH;
    projectTelegraphTransform(ctx, startWx, startWy, aimAngle);

    const fillRgba = hitActive ? 'rgba(244, 63, 94, 0.34)' : 'rgba(245, 158, 11, 0.18)';
    const strokeHex = hitActive ? '#fb7185' : (tel.colorHex || '#f59e0b');
    ctx.fillStyle = fillRgba;
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = hitActive ? 2.6 : 1.8;

    if (tel.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, aoeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, aoeR * progress), 0, Math.PI * 2);
      ctx.stroke();
    } else if (tel.shape === 'cone') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range, -coneRad * 0.5, coneRad * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range * progress, -coneRad * 0.5, coneRad * 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      const w = tel.shape === 'beam' ? Math.max(6, halfW * 0.72) : halfW;
      ctx.beginPath();
      ctx.rect(0, -w, range, w * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hitActive ? 'rgba(251, 113, 133, 0.45)' : 'rgba(251, 191, 36, 0.26)';
      ctx.fillRect(0, -w, range * progress, w * 2);
    }
    ctx.restore();
  }

  // GROUND_ANCHOR foot ring (38° squashed)
  ctx.save();
  projectTelegraphTransform(ctx, originWx, originWy, 0);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Vertical drop line connecting elevated muzzleOffset -> floorOffset (height projection)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(muzzleX, muzzleY);
  ctx.lineTo(floorX, floorY);
  ctx.stroke();
  ctx.setLineDash([]);

  // floorOffset marker (amber ground shadow dot)
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(floorX, floorY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // muzzleOffset marker (cyan elevated weapon tip)
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(muzzleX, muzzleY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Fired projectile preview when frame >= fireFrame
  if (frameIdx >= fireFrame && tel.shape !== 'circle') {
    const travelFrac = Math.min(1, (frameIdx - fireFrame) / Math.max(1, 15 - fireFrame));
    const px = muzzleX + range * travelFrac;
    const py = muzzleY;
    const shadowY = floorY;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.ellipse(px, shadowY, 8, Math.max(3, 8 * FLOOR_SQUASH), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Compact HUD telemetry strip
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 10px monospace';
  ctx.fillText(`PITCH ${BAKE_PITCH_DEG}deg | SQUASH ${FLOOR_SQUASH.toFixed(4)} | F${String(frameIdx).padStart(2, '0')}/15`, 8, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('● muzzleOffset (3D tip)', 8, H - 20);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('● floorOffset (wz=0)', 148, H - 20);
  ctx.fillStyle = '#10b981';
  ctx.fillText('○ GROUND_ANCHOR', 8, H - 7);
}

/**
 * Mounts the interactive 16-frame Visual Attack & Frame-Event Dope Sheet into a Forge container.
 */
export function mountAttackDopeSheet(containerEl, opts = {}) {
  if (!containerEl) return null;

  let attacks = createDefaultCustomAttacks(opts.initialAttacks);
  let activeSlot = ATTACK_SLOT_IDS.includes(opts.initialSlot) ? opts.initialSlot : 'A01';
  let currentFrame = 0;
  let selectedEventId = null;
  let dragEventId = null;

  const getCustomSfxIds = () => Object.keys(opts.getCustomSfx?.() || {});
  const getCustomParticleIds = () => Object.keys(opts.getCustomParticles?.() || {});
  const emitChange = (action, detail) => {
    if (typeof opts.onChange === 'function') {
      opts.onChange(structuredClone(attacks), { slot: activeSlot, action, detail });
    }
  };

  function getActiveAttack() {
    if (!attacks[activeSlot]) attacks[activeSlot] = normalizeCustomAttackSpec({}, activeSlot);
    return attacks[activeSlot];
  }

  function drawPreview() {
    const cv = containerEl.querySelector('#dopeTelegraphPreview');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const dualSocket = typeof opts.getDualSocketSample === 'function'
      ? opts.getDualSocketSample(getActiveAttack().telegraph.socket)
      : null;
    renderTelegraphPreview38(ctx, cv.width, cv.height, getActiveAttack(), currentFrame, dualSocket);
  }

  function render() {
    const atk = getActiveAttack();
    const selEv = atk.frameEvents.find((e) => e.id === selectedEventId) || atk.frameEvents[0] || null;
    if (selEv) selectedEventId = selEv.id;

    const sfxIds = getCustomSfxIds();
    const partIds = getCustomParticleIds();

    containerEl.innerHTML = `
      <div class="dope-sheet-wrap" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:10px;font-weight:700;color:#eab308;letter-spacing:0.06em;">ATTACK DOPE SHEET (0–15)</span>
          <select id="dopeSlotSel" aria-label="Attack Slot" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:4px;padding:2px 6px;font-size:11px;">
            ${ATTACK_SLOT_IDS.map((s) => `<option value="${s}" ${s === activeSlot ? 'selected' : ''}>${s}: ${escHtml(attacks[s]?.label || s)}</option>`).join('')}
          </select>
          <select id="dopeShapeSel" aria-label="Telegraph Shape" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:4px;padding:2px 6px;font-size:11px;">
            ${TELEGRAPH_SHAPES.map((sh) => `<option value="${sh}" ${sh === atk.telegraph.shape ? 'selected' : ''}>Shape: ${sh}</option>`).join('')}
          </select>
          <label style="font-size:10px;color:#94a3b8;display:inline-flex;align-items:center;gap:3px;">
            Range <input id="dopeRangeInp" type="number" min="48" max="720" step="10" value="${atk.telegraph.rangePx}" style="width:54px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:1px 4px;font-size:10.5px;" />
          </label>
          <label style="font-size:10px;color:#94a3b8;display:inline-flex;align-items:center;gap:3px;">
            ${atk.telegraph.shape === 'circle' ? 'AoE R' : (atk.telegraph.shape === 'cone' ? 'Cone°' : 'HalfW')}
            <input id="dopeWidthInp" type="number" min="10" max="320" step="4" value="${atk.telegraph.shape === 'circle' ? atk.telegraph.aoeR : (atk.telegraph.shape === 'cone' ? atk.telegraph.coneDeg : atk.telegraph.halfW)}" style="width:50px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:1px 4px;font-size:10.5px;" />
          </label>
          <button type="button" id="dopeBtnPlay" class="cam-btn" style="padding:2px 8px;font-size:10.5px;">${opts.isPlaying?.() ? 'Pause' : 'Play 0–15'}</button>
          <span style="margin-left:auto;font-family:monospace;font-size:10.5px;color:#38bdf8;">Frame ${String(currentFrame).padStart(2, '0')} / 15</span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 276px;gap:8px;align-items:start;">
          <div style="overflow-x:auto;background:#090d16;border:1px solid #1e293b;border-radius:5px;padding:4px;">
            <div style="display:grid;grid-template-columns:76px repeat(16, minmax(22px, 1fr));gap:2px;align-items:center;margin-bottom:3px;">
              <span style="font-size:9.5px;color:#64748b;font-family:monospace;padding-left:3px;">LANE \\ F</span>
              ${Array.from({ length: 16 }, (_, f) => `
                <button type="button" data-dope-frame="${f}" aria-label="Seek frame ${f}" style="border:1px solid ${f === currentFrame ? '#38bdf8' : '#1e293b'};background:${f === currentFrame ? 'rgba(56,189,248,0.22)' : '#0f172a'};color:${f === currentFrame ? '#f8fafc' : '#94a3b8'};font-family:monospace;font-size:9.5px;padding:2px 0;border-radius:3px;cursor:pointer;">${f}</button>
              `).join('')}
            </div>
            ${FRAME_EVENT_LANES.map((lane) => `
              <div style="display:grid;grid-template-columns:76px repeat(16, minmax(22px, 1fr));gap:2px;align-items:center;margin-bottom:2px;">
                <span style="font-size:9.5px;font-weight:700;color:${lane.color};padding-left:3px;white-space:nowrap;">${lane.label}</span>
                ${Array.from({ length: 16 }, (_, f) => {
                  const ev = atk.frameEvents.find((e) => e.type === lane.type && e.frame === f);
                  const isSel = ev && ev.id === selectedEventId;
                  return `
                    <button
                      type="button"
                      data-lane="${lane.type}"
                      data-cell-frame="${f}"
                      ${ev ? `data-ev-id="${escHtml(ev.id)}" draggable="true"` : ''}
                      title="${ev ? `${lane.label} @ F${f} (${ev.socket}) — click to select, drag to move` : `Click to add ${lane.label} at Frame ${f}`}"
                      aria-label="${ev ? `${lane.label} marker frame ${f}` : `Add ${lane.label} frame ${f}`}"
                      style="height:18px;border-radius:3px;cursor:pointer;font-size:9px;font-weight:700;padding:0;border:1px solid ${isSel ? '#fef08a' : (ev ? lane.color : (f === currentFrame ? 'rgba(56,189,248,0.35)' : '#1e293b'))};background:${ev ? lane.color : (f === currentFrame ? 'rgba(56,189,248,0.08)' : '#0b1120')};color:${ev ? '#050811' : 'transparent'};"
                    >${ev ? lane.short[0] : '·'}</button>
                  `;
                }).join('')}
              </div>
            `).join('')}

            ${selEv ? `
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:5px;padding-top:4px;border-top:1px solid #1e293b;font-size:10.5px;">
                <span style="color:#eab308;font-weight:700;">${escHtml(selEv.type)} @ F${selEv.frame}</span>
                <select id="dopeEvSocket" aria-label="Event Socket" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:1px 5px;font-size:10px;">
                  ${DOPE_SHEET_SOCKETS.map((sk) => `<option value="${sk}" ${sk === selEv.socket ? 'selected' : ''}>${sk}</option>`).join('')}
                </select>
                ${selEv.type === 'SFX_TRIGGER' ? `
                  <select id="dopeEvPatch" aria-label="SFX Patch" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:1px 5px;font-size:10px;">
                    ${['bossWindup', 'bossTelegraph', 'ohkWarning', 'meleeSwing', 'meleeHit', ...sfxIds].filter((v, i, a) => a.indexOf(v) === i).map((id) => `<option value="${escHtml(id)}" ${(selEv.params?.patchId || 'bossWindup') === id ? 'selected' : ''}>SFX: ${escHtml(id)}</option>`).join('')}
                  </select>
                ` : ''}
                ${selEv.type === 'EMIT_PARTICLES' ? `
                  <select id="dopeEvPreset" aria-label="Particle Preset" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:1px 5px;font-size:10px;">
                    ${['windup_inward_ember', 'slam_dust_wake', 'ground_burn_scorch', ...partIds].filter((v, i, a) => a.indexOf(v) === i).map((id) => `<option value="${escHtml(id)}" ${(selEv.params?.presetId || 'windup_inward_ember') === id ? 'selected' : ''}>VFX: ${escHtml(id)}</option>`).join('')}
                  </select>
                ` : ''}
                <button type="button" id="dopeEvDelete" style="margin-left:auto;background:rgba(239,68,68,0.16);border:1px solid #ef4444;color:#fca5a5;border-radius:3px;padding:1px 7px;font-size:10px;cursor:pointer;">Delete Marker</button>
              </div>
            ` : ''}
          </div>

          <div style="background:#070b14;border:1px solid #1e293b;border-radius:5px;padding:4px;">
            <canvas id="dopeTelegraphPreview" data-testid="dope-telegraph-preview" width="268" height="132" style="width:100%;height:auto;display:block;border-radius:3px;"></canvas>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    drawPreview();
  }

  function bindEvents() {
    const atk = getActiveAttack();

    containerEl.querySelector('#dopeSlotSel')?.addEventListener('change', (e) => {
      activeSlot = e.target.value;
      selectedEventId = null;
      const nextAtk = getActiveAttack();
      if (typeof opts.onSelectAttack === 'function') opts.onSelectAttack(nextAtk);
      render();
    });

    containerEl.querySelector('#dopeShapeSel')?.addEventListener('change', (e) => {
      atk.telegraph.shape = e.target.value;
      if (atk.telegraph.shape === 'circle' && atk.telegraph.aoeR <= 0) atk.telegraph.aoeR = 128;
      emitChange('telegraph_shape_change', { shape: atk.telegraph.shape });
      render();
    });

    containerEl.querySelector('#dopeRangeInp')?.addEventListener('change', (e) => {
      atk.telegraph.rangePx = Math.round(clampNum(e.target.value, 48, 720, atk.telegraph.rangePx));
      emitChange('telegraph_range_change', { rangePx: atk.telegraph.rangePx });
      drawPreview();
    });

    containerEl.querySelector('#dopeWidthInp')?.addEventListener('change', (e) => {
      const v = Number(e.target.value);
      if (atk.telegraph.shape === 'circle') atk.telegraph.aoeR = Math.round(clampNum(v, 24, 320, 128));
      else if (atk.telegraph.shape === 'cone') atk.telegraph.coneDeg = Math.round(clampNum(v, 20, 240, 100));
      else atk.telegraph.halfW = Math.round(clampNum(v, 10, 140, 32));
      emitChange('telegraph_width_change', { value: v });
      drawPreview();
    });

    containerEl.querySelector('#dopeBtnPlay')?.addEventListener('click', () => {
      if (typeof opts.onTogglePlay === 'function') opts.onTogglePlay(getActiveAttack());
    });

    containerEl.querySelectorAll('[data-dope-frame]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFrame = Number(btn.dataset.dopeFrame) || 0;
        if (typeof opts.onSeekFrame === 'function') opts.onSeekFrame(currentFrame, getActiveAttack());
        render();
      });
    });

    containerEl.querySelectorAll('[data-cell-frame]').forEach((cell) => {
      cell.addEventListener('click', () => {
        const laneType = cell.dataset.lane;
        const f = Number(cell.dataset.cellFrame) || 0;
        const existingId = cell.dataset.evId;
        currentFrame = f;
        if (existingId) {
          selectedEventId = existingId;
          if (typeof opts.onSeekFrame === 'function') opts.onSeekFrame(f, getActiveAttack());
          render();
          return;
        }
        const lane = FRAME_EVENT_LANES.find((l) => l.type === laneType) || FRAME_EVENT_LANES[0];
        const newEv = {
          id: `${activeSlot}_${lane.short}_${f}_${Date.now().toString(36).slice(-3)}`,
          frame: f,
          type: lane.type,
          socket: lane.defaultSocket,
          label: lane.label,
          params: lane.type === 'SFX_TRIGGER'
            ? { patchId: getCustomSfxIds()[0] || 'sfx_riser_flame' }
            : lane.type === 'EMIT_PARTICLES'
              ? { presetId: getCustomParticleIds()[0] || 'windup_inward_ember' }
              : lane.type === 'HITBOX_ACTIVE'
                ? { activeFrames: 3 }
                : {},
        };
        atk.frameEvents.push(newEv);
        atk.frameEvents.sort((a, b) => a.frame - b.frame);
        selectedEventId = newEv.id;
        emitChange('frame_event_add', { type: newEv.type, frame: f });
        if (typeof opts.onSeekFrame === 'function') opts.onSeekFrame(f, getActiveAttack());
        render();
      });

      cell.addEventListener('dragstart', () => {
        if (cell.dataset.evId) dragEventId = cell.dataset.evId;
      });
      cell.addEventListener('dragover', (e) => {
        if (dragEventId) e.preventDefault();
      });
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!dragEventId) return;
        const targetFrame = Number(cell.dataset.cellFrame) || 0;
        const targetLane = cell.dataset.lane;
        const ev = atk.frameEvents.find((x) => x.id === dragEventId);
        if (ev) {
          ev.frame = Math.max(0, Math.min(15, targetFrame));
          if (FRAME_EVENT_TYPES.includes(targetLane)) ev.type = targetLane;
          atk.frameEvents.sort((a, b) => a.frame - b.frame);
          selectedEventId = ev.id;
          currentFrame = ev.frame;
          emitChange('frame_event_move', { id: ev.id, frame: ev.frame, type: ev.type });
          if (typeof opts.onSeekFrame === 'function') opts.onSeekFrame(ev.frame, getActiveAttack());
        }
        dragEventId = null;
        render();
      });
    });

    containerEl.querySelector('#dopeEvSocket')?.addEventListener('change', (e) => {
      const ev = atk.frameEvents.find((x) => x.id === selectedEventId);
      if (ev) {
        ev.socket = e.target.value;
        emitChange('frame_event_socket', { id: ev.id, socket: ev.socket });
        drawPreview();
      }
    });

    containerEl.querySelector('#dopeEvPatch')?.addEventListener('change', (e) => {
      const ev = atk.frameEvents.find((x) => x.id === selectedEventId);
      if (ev) {
        ev.params = { ...(ev.params || {}), patchId: e.target.value };
        emitChange('frame_event_sfx_bind', { id: ev.id, patchId: e.target.value });
      }
    });

    containerEl.querySelector('#dopeEvPreset')?.addEventListener('change', (e) => {
      const ev = atk.frameEvents.find((x) => x.id === selectedEventId);
      if (ev) {
        ev.params = { ...(ev.params || {}), presetId: e.target.value };
        emitChange('frame_event_particle_bind', { id: ev.id, presetId: e.target.value });
      }
    });

    containerEl.querySelector('#dopeEvDelete')?.addEventListener('click', () => {
      const idx = atk.frameEvents.findIndex((x) => x.id === selectedEventId);
      if (idx >= 0) {
        const [removed] = atk.frameEvents.splice(idx, 1);
        selectedEventId = atk.frameEvents[0]?.id || null;
        emitChange('frame_event_delete', { id: removed.id, type: removed.type, frame: removed.frame });
        render();
      }
    });
  }

  render();

  return {
    setAttacks(nextAttacks, slot = null) {
      attacks = createDefaultCustomAttacks(nextAttacks);
      if (slot && ATTACK_SLOT_IDS.includes(slot)) activeSlot = slot;
      selectedEventId = null;
      render();
    },
    getAttacks() {
      return structuredClone(attacks);
    },
    getActiveAttack() {
      return structuredClone(getActiveAttack());
    },
    setFrame(frameIdx) {
      const nextF = Math.max(0, Math.min(15, Math.round(Number(frameIdx) || 0)));
      const changed = nextF !== currentFrame;
      currentFrame = nextF;
      if (changed && typeof opts.onFrameEventCross === 'function') {
        const atk = getActiveAttack();
        const due = (atk.frameEvents || []).filter((e) => Math.round(Number(e.frame)) === currentFrame);
        if (due.length > 0) opts.onFrameEventCross(currentFrame, due, atk);
      }
      render();
    },
    refreshPreview() {
      drawPreview();
    },
    render,
  };
}
