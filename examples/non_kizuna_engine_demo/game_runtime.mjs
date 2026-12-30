/**
 * Starward Bastion — Playable 60Hz Canvas2D ASCII Arena Runtime
 * Powered strictly by Anvil2D (`../../src/engine/index.mjs`).
 * Zero external framework or host-game imports.
 */

import {
  ANVIL_ENGINE_VERSION,
  ABILITY_PRIMITIVES,
  createSeededRngStreams,
  createEntityWorld,
  createSpatialHashGrid,
  createSoaProjectilePool,
  createSoaParticlePool,
  createAsciiLightSolver,
  beginLightFrame,
  stampOccluderRect,
  submitArchetypeLight,
  sampleCellLight,
  sampleLightGlyphDensity,
  createAbilityCaster,
  beginAbilityCast,
  stepAbilityCaster,
} from '../../src/engine/index.mjs';

export const FLOOR_SQUASH = Math.sin((38 * Math.PI) / 180);
export const ARENA_W = 1200;
export const ARENA_H = 740;
const LIGHT_COLS = 60;
const LIGHT_ROWS = 37;
const MAX_WAVES = 4;

const PARTICLE_COLORS = ['#fef08a', '#38bdf8', '#fb923c', '#f87171', '#e2e8f0', '#a78bfa'];
const PARTICLE_GLYPHS = ['*', '+', '.', ':', '^', 'x', '#'];

const PILLARS = Object.freeze([
  { x: 250, y: 205, w: 58, h: 48 },
  { x: 892, y: 205, w: 58, h: 48 },
  { x: 250, y: 485, w: 58, h: 48 },
  { x: 892, y: 485, w: 58, h: 48 },
]);

const BRAZIERS = Object.freeze([
  { x: 185, y: 155, type: 'fire_brazier', seed: 11 },
  { x: 1015, y: 155, type: 'fire_brazier', seed: 23 },
  { x: 185, y: 585, type: 'fire_brazier', seed: 37 },
  { x: 1015, y: 585, type: 'fire_brazier', seed: 53 },
  { x: 600, y: 115, type: 'portal_cyan', seed: 71 },
]);

const ABILITY_VOLLEY = Object.freeze({
  id: 'arc_volley',
  name: 'Arc Volley',
  castPointFrames: 4,
  backswingFrames: 6,
  primitives: [{ type: ABILITY_PRIMITIVES[0] || 'projectile', speed: 12.5, radius: 9, damage: 28 }],
});

const ABILITY_CLEAVE = Object.freeze({
  id: 'solar_cleave',
  name: 'Solar Cleave',
  castPointFrames: 5,
  backswingFrames: 10,
  primitives: [{ type: ABILITY_PRIMITIVES[0] || 'projectile', speed: 0, radius: 104, damage: 56 }],
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist2(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

function createSynthAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, endFreq, dur, type = 'triangle', gainPeak = 0.08) {
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    setMuted(v) { muted = Boolean(v); },
    toggleMute() { muted = !muted; return muted; },
    volley() { tone(520 + (Math.random() - 0.5) * 44, 240, 0.09, 'triangle', 0.06); },
    cleave() { tone(310, 110, 0.16, 'sawtooth', 0.08); },
    dash() { tone(240, 560, 0.11, 'sine', 0.06); },
    hit() { tone(195, 85, 0.08, 'square', 0.06); },
    kill() { tone(440, 130, 0.22, 'sawtooth', 0.09); },
    hurt() { tone(140, 62, 0.24, 'sawtooth', 0.10); },
    telegraph() { tone(290, 460, 0.12, 'sine', 0.04); },
    waveClear() {
      tone(392, 523, 0.18, 'triangle', 0.08);
      setTimeout(() => tone(523, 659, 0.24, 'triangle', 0.08), 110);
    },
    victory() {
      tone(440, 554, 0.18, 'triangle', 0.08);
      setTimeout(() => tone(554, 659, 0.20, 'triangle', 0.08), 120);
      setTimeout(() => tone(659, 880, 0.34, 'triangle', 0.09), 240);
    },
    defeat() {
      tone(220, 146, 0.26, 'sawtooth', 0.08);
      setTimeout(() => tone(146, 98, 0.36, 'sawtooth', 0.08), 180);
    },
  };
}

export function createStarwardBastionApp(elements) {
  const {
    canvas,
    hudHpBar,
    hudHpTrail,
    hudHpText,
    hudWaveText,
    hudScoreText,
    hudFoesText,
    slotVolleyCd,
    slotCleaveCd,
    slotDashCd,
    titleOverlay,
    pauseOverlay,
    endOverlay,
    endHeading,
    endSub,
    endStats,
    muteBtn,
  } = elements;

  const ctx = canvas.getContext('2d');
  const audio = createSynthAudio();
  const lightSolver = createAsciiLightSolver(LIGHT_COLS, LIGHT_ROWS);
  const projPool = createSoaProjectilePool(256);
  const partPool = createSoaParticlePool(256);

  let rng = createSeededRngStreams(4242);
  let world = createEntityWorld();
  let grid = createSpatialHashGrid(64);
  let heroEnt = null;
  let caster = null;

  let mode = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
  let endOutcome = 'victory';
  let bestScore = Number(window.localStorage?.getItem('starward_bastion_best') || 0) || 0;
  let score = 0;
  let wave = 1;
  let waveBannerTimer = 0;
  let elapsedSec = 0;
  let simTimeSec = 0;
  let hitstopTimer = 0;
  let defeatDelayTimer = 0;
  let trauma = 0;
  let damageTaken = 0;
  let kills = 0;
  let attackTokensInUse = 0;

  const player = {
    x: ARENA_W * 0.5,
    y: ARENA_H * 0.58,
    vx: 0,
    vy: 0,
    r: 17,
    hp: 120,
    maxHp: 120,
    trailHp: 120,
    aimAngle: -Math.PI * 0.5,
    walkDist: 0,
    squashX: 1,
    squashY: 1,
    hitFlash: 0,
    invulnTimer: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    dashCd: 0,
    volleyCd: 0,
    cleaveCd: 0,
    cleaveArcTimer: 0,
    cleaveArcAngle: 0,
    dashBuffer: 0,
    cleaveBuffer: 0,
    volleyBuffer: 0,
    pendingCast: null,
  };

  let enemies = [];
  let hazards = [];
  let floatTexts = [];
  let nextEnemyId = 1;

  const keysHeld = new Set();
  let pointerWorldX = ARENA_W * 0.5;
  let pointerWorldY = ARENA_H * 0.35;
  let mouseLeftDown = false;

  const canvasRectCache = { left: 0, top: 0, width: ARENA_W, height: ARENA_H };

  function updateCanvasRect() {
    const r = canvas.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      canvasRectCache.left = r.left;
      canvasRectCache.top = r.top;
      canvasRectCache.width = r.width;
      canvasRectCache.height = r.height;
    }
  }

  function screenToWorld(clientX, clientY) {
    updateCanvasRect();
    const nx = (clientX - canvasRectCache.left) / canvasRectCache.width;
    const ny = (clientY - canvasRectCache.top) / canvasRectCache.height;
    pointerWorldX = clamp(nx * ARENA_W, 40, ARENA_W - 40);
    pointerWorldY = clamp(ny * ARENA_H, 40, ARENA_H - 40);
  }

  function syncDomState() {
    document.body.dataset.state = mode;
    if (titleOverlay) titleOverlay.hidden = mode !== 'title';
    if (pauseOverlay) pauseOverlay.hidden = mode !== 'paused';
    if (endOverlay) endOverlay.hidden = mode !== 'gameover';
  }

  function emitBurst(x, y, count, speed, colorId, glyphId = 0, ttl = 26) {
    for (let i = 0; i < count; i++) {
      const a = rng.fx.next() * Math.PI * 2;
      const sp = speed * (0.45 + rng.fx.next() * 0.85);
      partPool.emit(
        x,
        y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        ttl * (0.65 + rng.fx.next() * 0.6),
        colorId,
        (glyphId + (i % PARTICLE_GLYPHS.length)) % PARTICLE_GLYPHS.length
      );
    }
  }

  function pushFloatText(x, y, text, color) {
    if (floatTexts.length >= 24) floatTexts.shift();
    floatTexts.push({ x, y, text, color, life: 0.72, maxLife: 0.72 });
  }

  function resolvePillarCollision(ent, rad) {
    ent.x = clamp(ent.x, 72 + rad, ARENA_W - 72 - rad);
    ent.y = clamp(ent.y, 92 + rad, ARENA_H - 72 - rad);
    for (let i = 0; i < PILLARS.length; i++) {
      const p = PILLARS[i];
      const cx = clamp(ent.x, p.x, p.x + p.w);
      const cy = clamp(ent.y, p.y, p.y + p.h);
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < rad * rad) {
        const d = Math.sqrt(d2) || 0.001;
        const push = rad - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
  }

  function spawnWave(waveNum) {
    enemies = [];
    hazards = [];
    attackTokensInUse = 0;
    waveBannerTimer = 1.9;
    const plan =
      waveNum === 1
        ? ['charger', 'bolter', 'charger']
        : waveNum === 2
        ? ['charger', 'bolter', 'warden', 'bolter']
        : waveNum === 3
        ? ['charger', 'bolter', 'warden', 'charger', 'bolter']
        : ['warden', 'charger', 'bolter', 'warden', 'charger', 'bolter'];

    const spawnRingR = 310;
    for (let i = 0; i < plan.length; i++) {
      const kind = plan[i];
      const ang = (i / plan.length) * Math.PI * 2 + waveNum * 0.45;
      const sx = clamp(ARENA_W * 0.5 + Math.cos(ang) * spawnRingR, 120, ARENA_W - 120);
      const sy = clamp(ARENA_H * 0.45 + Math.sin(ang) * (spawnRingR * 0.68), 120, ARENA_H - 120);
      const isWarden = kind === 'warden';
      const isBolter = kind === 'bolter';
      const maxHp = Math.round((isWarden ? 170 : isBolter ? 95 : 115) * (1 + (waveNum - 1) * 0.16));
      const speed = (isWarden ? 66 : isBolter ? 118 : 138) * (1 + (waveNum - 1) * 0.06);
      const ent = world.createEntity(kind, { x: sx, y: sy, hp: maxHp });
      enemies.push({
        id: nextEnemyId++,
        ent,
        kind,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        r: isWarden ? 24 : isBolter ? 18 : 20,
        hp: maxHp,
        maxHp,
        speed,
        state: 'patrol', // 'patrol' | 'windup' | 'active' | 'recover' | 'ko'
        stateTimer: 0.7 + rng.ai.next() * 0.8,
        windupMax: isWarden ? 0.78 : isBolter ? 0.54 : 0.58,
        orbitDir: i % 2 === 0 ? 1 : -1,
        targetX: sx,
        targetY: sy,
        aimAngle: 0,
        hitFlash: 0,
        hasToken: false,
        koTimer: 0,
        walkDist: 0,
      });
    }
  }

  function resetRun(nextMode = 'playing') {
    rng = createSeededRngStreams(4242);
    world = createEntityWorld();
    grid = createSpatialHashGrid(64);
    projPool.clear();
    partPool.clear();
    floatTexts = [];
    hazards = [];

    heroEnt = world.createEntity('hero', { x: ARENA_W * 0.5, y: ARENA_H * 0.58, hp: 120 });
    caster = createAbilityCaster(heroEnt.id);

    player.x = ARENA_W * 0.5;
    player.y = ARENA_H * 0.58;
    player.vx = 0;
    player.vy = 0;
    player.hp = player.maxHp;
    player.trailHp = player.maxHp;
    player.aimAngle = -Math.PI * 0.5;
    player.squashX = 1;
    player.squashY = 1;
    player.hitFlash = 0;
    player.invulnTimer = 0.6;
    player.dashTimer = 0;
    player.dashCd = 0;
    player.volleyCd = 0;
    player.cleaveCd = 0;
    player.cleaveArcTimer = 0;
    player.dashBuffer = 0;
    player.cleaveBuffer = 0;
    player.volleyBuffer = 0;
    player.pendingCast = null;

    score = 0;
    wave = 1;
    elapsedSec = 0;
    hitstopTimer = 0;
    defeatDelayTimer = 0;
    trauma = 0;
    damageTaken = 0;
    kills = 0;
    keysHeld.clear();
    mouseLeftDown = false;

    spawnWave(1);
    mode = nextMode;
    syncDomState();
    updateHudDom();
  }

  function startRun() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    resetRun('playing');
    if (typeof canvas.focus === 'function') canvas.focus();
  }

  function openGameOver(outcome) {
    endOutcome = outcome;
    if (score > bestScore) {
      bestScore = score;
      try {
        window.localStorage?.setItem('starward_bastion_best', String(bestScore));
      } catch {}
    }
    mode = 'gameover';
    keysHeld.clear();
    mouseLeftDown = false;
    if (outcome === 'victory') audio.victory();
    else audio.defeat();

    if (endHeading) endHeading.textContent = outcome === 'victory' ? 'Bastion Secured' : 'Bastion Fallen';
    if (endSub) {
      endSub.textContent =
        outcome === 'victory'
          ? 'All four assault waves broken in the Basalt Courtyard.'
          : `Stopped on Wave ${wave} of ${MAX_WAVES}.`;
    }
    if (endStats) {
      endStats.innerHTML = `
        <div class="stat-tile"><span class="kicker">SCORE</span><strong>${Math.round(score)}</strong></div>
        <div class="stat-tile"><span class="kicker">BEST</span><strong>${Math.round(bestScore)}</strong></div>
        <div class="stat-tile"><span class="kicker">${outcome === 'victory' ? 'CLEAR TIME' : 'WAVE REACHED'}</span><strong>${
          outcome === 'victory' ? `${Math.round(elapsedSec)}s` : `${wave}/${MAX_WAVES}`
        }</strong></div>
        <div class="stat-tile"><span class="kicker">FOES BROKEN</span><strong>${kills}</strong></div>
      `;
    }
    syncDomState();
  }

  function damagePlayer(amount, srcX, srcY) {
    if (player.invulnTimer > 0 || defeatDelayTimer > 0 || mode !== 'playing') return;
    const dmg = Math.max(1, Math.round(amount));
    player.hp = Math.max(0, player.hp - dmg);
    damageTaken += dmg;
    player.invulnTimer = 0.62;
    player.hitFlash = 0.16;
    trauma = Math.min(1, trauma + 0.55);
    hitstopTimer = Math.max(hitstopTimer, 0.048);
    const ang = Math.atan2(player.y - srcY, player.x - srcX);
    player.vx += Math.cos(ang) * 260;
    player.vy += Math.sin(ang) * 260;
    emitBurst(player.x, player.y, 14, 4.4, 3, 0, 22);
    pushFloatText(player.x, player.y - 26, `-${dmg}`, '#f87171');
    audio.hurt();
    if (player.hp <= 0) {
      defeatDelayTimer = 0.45;
    }
  }

  function damageEnemy(en, amount, knockX, knockY, isHeavy = false) {
    if (en.state === 'ko') return;
    const dmg = Math.max(1, Math.round(amount));
    en.hp = Math.max(0, en.hp - dmg);
    en.hitFlash = 0.09;
    en.vx += knockX;
    en.vy += knockY;
    pushFloatText(en.x, en.y - 26, `${dmg}`, isHeavy ? '#fef08a' : '#7dd3fc');
    emitBurst(en.x, en.y, isHeavy ? 14 : 6, isHeavy ? 4.8 : 3.1, isHeavy ? 0 : 1, 0, 20);
    if (en.hp <= 0) {
      if (en.hasToken) {
        en.hasToken = false;
        attackTokensInUse = Math.max(0, attackTokensInUse - 1);
      }
      en.state = 'ko';
      en.koTimer = 0.34;
      kills++;
      score += en.kind === 'warden' ? 240 : en.kind === 'bolter' ? 160 : 140;
      hitstopTimer = Math.max(hitstopTimer, 0.05);
      trauma = Math.min(1, trauma + 0.34);
      emitBurst(en.x, en.y, 20, 5.2, 2, 1, 28);
      audio.kill();
    } else {
      if (isHeavy) {
        hitstopTimer = Math.max(hitstopTimer, 0.036);
        trauma = Math.min(1, trauma + 0.18);
      }
      audio.hit();
    }
  }

  function executeSolarCleave() {
    const angle = player.aimAngle;
    player.cleaveArcTimer = 0.22;
    player.cleaveArcAngle = angle;
    player.squashX = 1.2;
    player.squashY = 0.84;
    audio.cleave();
    emitBurst(
      player.x + Math.cos(angle) * 44,
      player.y + Math.sin(angle) * 44,
      12,
      3.8,
      0,
      2,
      16
    );
    const reach = 108;
    const halfCone = 0.98;
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en.state === 'ko') continue;
      const dx = en.x - player.x;
      const dy = en.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d <= reach + en.r) {
        let diff = Math.atan2(dy, dx) - angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= halfCone || d < 36) {
          const pushA = Math.atan2(dy, dx);
          damageEnemy(en, 56, Math.cos(pushA) * 290, Math.sin(pushA) * 290, true);
        }
      }
    }
    // Deflect incoming enemy bolts inside the cleave arc
    for (let i = 0; i < projPool.capacity; i++) {
      if (!projPool.active[i] || projPool.owner[i] !== 1) continue;
      const dx = projPool.x[i] - player.x;
      const dy = projPool.y[i] - player.y;
      if (dx * dx + dy * dy <= reach * reach) {
        projPool.release(i);
        score += 20;
        emitBurst(projPool.x[i], projPool.y[i], 5, 3.2, 1, 0, 14);
      }
    }
  }

  function executeArcVolley() {
    const a = player.aimAngle;
    const spd = 12.6;
    const sx = player.x + Math.cos(a) * 20;
    const sy = player.y + Math.sin(a) * 20;
    projPool.spawn(sx, sy, Math.cos(a) * spd, Math.sin(a) * spd, 8, 72, 28, 0, 1);
    player.squashX = 0.92;
    player.squashY = 1.09;
    emitBurst(sx, sy, 4, 2.4, 1, 0, 12);
    audio.volley();
  }

  function stepEnemyAI(en, dt) {
    if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (en.state === 'ko') {
      en.koTimer -= dt;
      en.x += en.vx * dt;
      en.y += en.vy * dt;
      en.vx *= 0.88;
      en.vy *= 0.88;
      return;
    }

    const dx = player.x - en.x;
    const dy = player.y - en.y;
    const dist = Math.hypot(dx, dy) || 1;
    const toPlayerAngle = Math.atan2(dy, dx);

    en.stateTimer -= dt;

    if (en.state === 'patrol') {
      if (en.kind === 'charger') {
        // Policy 1: Line-of-Sight Charger seeks medium lane then locks charge corridor
        const desiredSpeed = dist > 180 ? en.speed : en.speed * 0.55;
        en.vx += ((dx / dist) * desiredSpeed - en.vx) * Math.min(1, dt * 6);
        en.vy += ((dy / dist) * desiredSpeed - en.vy) * Math.min(1, dt * 6);
        if (en.stateTimer <= 0 && dist < 390 && attackTokensInUse < 3) {
          en.state = 'windup';
          en.stateTimer = en.windupMax;
          en.aimAngle = toPlayerAngle;
          en.targetX = clamp(en.x + Math.cos(toPlayerAngle) * 320, 88, ARENA_W - 88);
          en.targetY = clamp(en.y + Math.sin(toPlayerAngle) * 320, 108, ARENA_H - 88);
          en.hasToken = true;
          attackTokensInUse++;
          audio.telegraph();
        }
      } else if (en.kind === 'bolter') {
        // Policy 2: Flanking Orbiter maintains 240px ring and fires 3-bolt fans
        const radialErr = dist - 255;
        const radialWeight = clamp(radialErr / 110, -1, 1);
        const tangentX = -dy / dist * en.orbitDir;
        const tangentY = dx / dist * en.orbitDir;
        const goalVx = ((dx / dist) * radialWeight * 0.7 + tangentX * 0.92) * en.speed;
        const goalVy = ((dy / dist) * radialWeight * 0.7 + tangentY * 0.92) * en.speed;
        en.vx += (goalVx - en.vx) * Math.min(1, dt * 5.5);
        en.vy += (goalVy - en.vy) * Math.min(1, dt * 5.5);
        if (en.stateTimer <= 0 && attackTokensInUse < 3) {
          en.state = 'windup';
          en.stateTimer = en.windupMax;
          en.aimAngle = toPlayerAngle;
          en.hasToken = true;
          attackTokensInUse++;
          audio.telegraph();
        }
      } else {
        // Policy 3: Basalt Warden area-denial mortar sentinel
        const desired = dist > 290 ? en.speed : en.speed * 0.25;
        en.vx += ((dx / dist) * desired - en.vx) * Math.min(1, dt * 4);
        en.vy += ((dy / dist) * desired - en.vy) * Math.min(1, dt * 4);
        if (en.stateTimer <= 0 && attackTokensInUse < 3) {
          en.state = 'windup';
          en.stateTimer = en.windupMax;
          en.targetX = clamp(player.x + player.vx * 0.24, 110, ARENA_W - 110);
          en.targetY = clamp(player.y + player.vy * 0.24, 120, ARENA_H - 110);
          en.hasToken = true;
          attackTokensInUse++;
          audio.telegraph();
        }
      }
    } else if (en.state === 'windup') {
      en.vx *= 0.82;
      en.vy *= 0.82;
      if (en.stateTimer <= 0) {
        if (en.kind === 'charger') {
          en.state = 'active';
          en.stateTimer = 0.42;
          en.vx = Math.cos(en.aimAngle) * 520;
          en.vy = Math.sin(en.aimAngle) * 520;
          emitBurst(en.x, en.y, 10, 3.6, 2, 4, 18);
        } else if (en.kind === 'bolter') {
          const baseA = en.aimAngle;
          const spread = 0.28;
          for (let k = -1; k <= 1; k++) {
            const a = baseA + k * spread;
            projPool.spawn(en.x + Math.cos(a) * 18, en.y + Math.sin(a) * 18, Math.cos(a) * 6.4, Math.sin(a) * 6.4, 8, 130, 16, 1, 2);
          }
          if (en.hasToken) {
            en.hasToken = false;
            attackTokensInUse = Math.max(0, attackTokensInUse - 1);
          }
          en.orbitDir *= -1;
          en.state = 'recover';
          en.stateTimer = 0.85;
        } else {
          // Warden launches mortar impact hazard at locked coordinates
          hazards.push({
            x: en.targetX,
            y: en.targetY,
            r: 78,
            timer: 0.62,
            maxTimer: 0.62,
            detonated: false,
          });
          if (en.hasToken) {
            en.hasToken = false;
            attackTokensInUse = Math.max(0, attackTokensInUse - 1);
          }
          en.state = 'recover';
          en.stateTimer = 1.15;
        }
      }
    } else if (en.state === 'active') {
      // Charger lunge active hitbox
      if (dist < player.r + en.r + 6) {
        damagePlayer(22, en.x, en.y);
      }
      if (en.stateTimer <= 0) {
        if (en.hasToken) {
          en.hasToken = false;
          attackTokensInUse = Math.max(0, attackTokensInUse - 1);
        }
        en.state = 'recover';
        en.stateTimer = 0.72;
      }
    } else if (en.state === 'recover') {
      en.vx *= 0.86;
      en.vy *= 0.86;
      if (en.stateTimer <= 0) {
        en.state = 'patrol';
        en.stateTimer = 0.65 + rng.ai.next() * 0.7;
      }
    }

    const ox = en.x;
    const oy = en.y;
    en.x += en.vx * dt;
    en.y += en.vy * dt;
    resolvePillarCollision(en, en.r);
    en.walkDist += Math.hypot(en.x - ox, en.y - oy);
    en.ent.components.x = en.x;
    en.ent.components.y = en.y;
    en.ent.components.hp = en.hp;
  }

  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    simTimeSec += dt;

    if (trauma > 0) trauma = Math.max(0, trauma - dt * 1.9);
    if (player.trailHp > player.hp) {
      player.trailHp = Math.max(player.hp, player.trailHp - dt * 55);
    } else {
      player.trailHp = player.hp;
    }

    if (mode !== 'playing') {
      // Gentle idle ambiance on title screen
      if (mode === 'title') {
        partPool.stepAll(dt * 60);
      }
      return;
    }

    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      return;
    }

    if (defeatDelayTimer > 0) {
      defeatDelayTimer -= dt;
      partPool.stepAll(dt * 60);
      if (defeatDelayTimer <= 0) openGameOver('defeat');
      return;
    }

    elapsedSec += dt;
    if (waveBannerTimer > 0) waveBannerTimer = Math.max(0, waveBannerTimer - dt);
    if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.volleyCd > 0) player.volleyCd = Math.max(0, player.volleyCd - dt);
    if (player.cleaveCd > 0) player.cleaveCd = Math.max(0, player.cleaveCd - dt);
    if (player.cleaveArcTimer > 0) player.cleaveArcTimer = Math.max(0, player.cleaveArcTimer - dt);
    if (player.dashBuffer > 0) player.dashBuffer = Math.max(0, player.dashBuffer - dt);
    if (player.cleaveBuffer > 0) player.cleaveBuffer = Math.max(0, player.cleaveBuffer - dt);
    if (player.volleyBuffer > 0) player.volleyBuffer = Math.max(0, player.volleyBuffer - dt);

    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

    // Movement vector
    let ix = 0;
    let iy = 0;
    if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) iy -= 1;
    if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) iy += 1;
    if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) ix -= 1;
    if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) ix += 1;
    const ilen = Math.hypot(ix, iy);
    if (ilen > 0) {
      ix /= ilen;
      iy /= ilen;
    }

    // Aim toward pointer (or facing movement if pointer untouched)
    player.aimAngle = Math.atan2(pointerWorldY - player.y, pointerWorldX - player.x);

    // Buffered Dash
    if (player.dashBuffer > 0 && player.dashCd <= 0 && player.dashTimer <= 0) {
      player.dashBuffer = 0;
      player.dashTimer = 0.16;
      player.invulnTimer = Math.max(player.invulnTimer, 0.28);
      player.dashCd = 1.25;
      player.dashDirX = ilen > 0 ? ix : Math.cos(player.aimAngle);
      player.dashDirY = ilen > 0 ? iy : Math.sin(player.aimAngle);
      player.squashX = 1.24;
      player.squashY = 0.78;
      emitBurst(player.x, player.y, 10, 3.2, 1, 0, 16);
      audio.dash();
    }

    // Buffered Attacks routed through Anvil2D Ability Caster
    if (player.cleaveBuffer > 0 && player.cleaveCd <= 0 && !player.pendingCast) {
      player.cleaveBuffer = 0;
      player.cleaveCd = 0.85;
      player.pendingCast = 'cleave';
      beginAbilityCast(caster, ABILITY_CLEAVE);
    } else if ((player.volleyBuffer > 0 || mouseLeftDown) && player.volleyCd <= 0 && !player.pendingCast) {
      player.volleyBuffer = 0;
      player.volleyCd = 0.26;
      player.pendingCast = 'volley';
      beginAbilityCast(caster, ABILITY_VOLLEY);
    }

    // Step Anvil2D Ability Caster at 60Hz equivalent
    const castSteps = Math.max(1, Math.round(dt * 60));
    for (let s = 0; s < castSteps; s++) {
      const res = stepAbilityCaster(caster, {
        onCommit: () => {
          if (player.pendingCast === 'cleave') executeSolarCleave();
          else if (player.pendingCast === 'volley') executeArcVolley();
        },
      });
      if (res.phase === 'idle') player.pendingCast = null;
    }

    // Kinematics
    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      player.vx = player.dashDirX * 620;
      player.vy = player.dashDirY * 620;
    } else {
      const moveSpeed = 275;
      player.vx += (ix * moveSpeed - player.vx) * Math.min(1, dt * 13);
      player.vy += (iy * moveSpeed - player.vy) * Math.min(1, dt * 13);
    }

    const prevPx = player.x;
    const prevPy = player.y;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    resolvePillarCollision(player, player.r);
    player.walkDist += Math.hypot(player.x - prevPx, player.y - prevPy);
    heroEnt.components.x = player.x;
    heroEnt.components.y = player.y;
    heroEnt.components.hp = player.hp;

    // Step Enemies + Spatial Hash rebuild
    grid.clear();
    grid.insert(heroEnt, player.x, player.y, player.r);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      stepEnemyAI(en, dt);
      if (en.state === 'ko' && en.koTimer <= 0) {
        enemies.splice(i, 1);
      } else if (en.state !== 'ko') {
        grid.insert(en.ent, en.x, en.y, en.r);
      }
    }

    // Enemy separation
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (a.state === 'ko') continue;
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j];
        if (b.state === 'ko') continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = a.r + b.r + 4;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < minD * minD) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          a.x -= (dx / d) * push;
          a.y -= (dy / d) * push;
          b.x += (dx / d) * push;
          b.y += (dy / d) * push;
        }
      }
    }

    // Step Mortar Hazards
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      hz.timer -= dt;
      if (hz.timer <= 0) {
        const d = Math.hypot(player.x - hz.x, player.y - hz.y);
        if (d <= hz.r + player.r * 0.85) {
          damagePlayer(26, hz.x, hz.y);
        }
        emitBurst(hz.x, hz.y, 18, 4.9, 2, 0, 24);
        trauma = Math.min(1, trauma + 0.24);
        audio.cleave();
        hazards.splice(i, 1);
      }
    }

    // Step SoA Projectiles & Collisions
    projPool.stepAll(dt * 60, ARENA_W, ARENA_H);
    for (let i = 0; i < projPool.capacity; i++) {
      if (!projPool.active[i]) continue;
      const px = projPool.x[i];
      const py = projPool.y[i];
      const pr = projPool.radius[i];

      // Pillar block
      let hitWall = px < 64 || px > ARENA_W - 64 || py < 84 || py > ARENA_H - 64;
      if (!hitWall) {
        for (let p = 0; p < PILLARS.length; p++) {
          const pil = PILLARS[p];
          if (px + pr > pil.x && px - pr < pil.x + pil.w && py + pr > pil.y && py - pr < pil.y + pil.h) {
            hitWall = true;
            break;
          }
        }
      }
      if (hitWall) {
        emitBurst(px, py, 5, 2.4, projPool.owner[i] === 0 ? 1 : 2, 0, 14);
        projPool.release(i);
        continue;
      }

      if (projPool.owner[i] === 0) {
        for (let j = 0; j < enemies.length; j++) {
          const en = enemies[j];
          if (en.state === 'ko') continue;
          const rSum = pr + en.r;
          if (dist2(px, py, en.x, en.y) <= rSum * rSum) {
            damageEnemy(en, projPool.damage[i], projPool.vx[i] * 14, projPool.vy[i] * 14, false);
            projPool.release(i);
            break;
          }
        }
      } else {
        const rSum = pr + player.r * 0.82;
        if (dist2(px, py, player.x, player.y) <= rSum * rSum) {
          damagePlayer(projPool.damage[i], px, py);
          projPool.release(i);
        }
      }
    }

    // Step Particles & Float Texts
    partPool.stepAll(dt * 60);
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].life -= dt;
      floatTexts[i].y -= dt * 36;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }

    // Wave Progression
    if (enemies.length === 0) {
      if (wave < MAX_WAVES) {
        wave++;
        score += 300;
        player.hp = Math.min(player.maxHp, player.hp + 25);
        audio.waveClear();
        spawnWave(wave);
      } else {
        score += 600 + Math.round(player.hp * 4);
        openGameOver('victory');
      }
    }
  }

  function updateAsciiLighting() {
    beginLightFrame(lightSolver, 0.06, 0.08, 0.13);
    const sx = LIGHT_COLS / ARENA_W;
    const sy = LIGHT_ROWS / ARENA_H;
    for (let i = 0; i < PILLARS.length; i++) {
      const p = PILLARS[i];
      stampOccluderRect(lightSolver, p.x * sx, p.y * sy, p.w * sx, p.h * sy, 255, true);
    }
    for (let i = 0; i < BRAZIERS.length; i++) {
      const b = BRAZIERS[i];
      submitArchetypeLight(lightSolver, b.type, b.x * sx, b.y * sy, 2.8, 0.95, 0.85, simTimeSec, b.seed);
    }
    submitArchetypeLight(lightSolver, 'magic_cryo', player.x * sx, player.y * sy, 2.6, 0.72, 0.72, simTimeSec, 99);
    for (let i = 0; i < projPool.capacity; i++) {
      if (!projPool.active[i]) continue;
      submitArchetypeLight(
        lightSolver,
        projPool.owner[i] === 0 ? 'magic_cryo' : 'magic_fire',
        projPool.x[i] * sx,
        projPool.y[i] * sy,
        1.8,
        0.48,
        0.44,
        simTimeSec,
        140 + i
      );
    }
  }

  function renderArena() {
    updateAsciiLighting();

    const shakeMag = trauma * trauma * 11;
    const shakeX = shakeMag > 0.1 ? (Math.sin(simTimeSec * 73) * shakeMag) : 0;
    const shakeY = shakeMag > 0.1 ? (Math.cos(simTimeSec * 61) * shakeMag) : 0;

    ctx.save();
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.translate(shakeX, shakeY);

    // 1. Dynamically Lit ASCII Basalt Courtyard Floor (via Anvil2D createAsciiLightSolver)
    const cellW = ARENA_W / LIGHT_COLS;
    const cellH = ARENA_H / LIGHT_ROWS;
    ctx.font = '600 13px "IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const sample = { r: 0, g: 0, b: 0, lum: 0 };
    for (let gy = 2; gy < LIGHT_ROWS - 2; gy++) {
      const cy = gy * cellH + cellH * 0.5;
      for (let gx = 2; gx < LIGHT_COLS - 2; gx++) {
        sampleCellLight(lightSolver, gx, gy, sample);
        const cx = gx * cellW + cellW * 0.5;
        const stoneTile = ((gx >> 1) + (gy >> 1)) % 2 === 0;
        const r = clamp(Math.round((stoneTile ? 42 : 34) + sample.r * 138), 12, 235);
        const g = clamp(Math.round((stoneTile ? 49 : 41) + sample.g * 126), 15, 225);
        const b = clamp(Math.round((stoneTile ? 64 : 54) + sample.b * 118), 22, 238);
        ctx.fillStyle = `rgb(${r >> 2}, ${g >> 2}, ${b >> 2})`;
        ctx.fillRect(gx * cellW, gy * cellH, cellW + 0.5, cellH + 0.5);

        const ch = sample.lum > 0.24 ? sampleLightGlyphDensity(sample.lum * 0.65) : (stoneTile ? '.' : ':');
        if (ch !== ' ') {
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
          ctx.fillText(ch, cx, cy);
        }
      }
    }

    // Courtyard Perimeter Stone Wall Framing
    ctx.strokeStyle = '#3b4a62';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 80, ARENA_W - 120, ARENA_H - 140);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(68, 88, ARENA_W - 136, ARENA_H - 156);

    // 2. 38-Degree Ground Telegraphs (strictly underneath actors)
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en.state !== 'windup') continue;
      const t = 1 - clamp(en.stateTimer / en.windupMax, 0, 1);
      if (en.kind === 'charger') {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.42 + t * 0.45})`;
        ctx.fillStyle = `rgba(234, 88, 12, ${0.12 + t * 0.14})`;
        ctx.lineWidth = 2;
        const ang = en.aimAngle;
        const len = 320;
        const nx = -Math.sin(ang) * 20;
        const ny = Math.cos(ang) * 20;
        ctx.beginPath();
        ctx.moveTo(en.x + nx, en.y + ny);
        ctx.lineTo(en.x + Math.cos(ang) * len + nx, en.y + Math.sin(ang) * len + ny);
        ctx.lineTo(en.x + Math.cos(ang) * len - nx, en.y + Math.sin(ang) * len - ny);
        ctx.lineTo(en.x - nx, en.y - ny);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (en.kind === 'bolter') {
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 + t * 0.55})`;
        ctx.lineWidth = 1.5;
        for (let k = -1; k <= 1; k++) {
          const a = en.aimAngle + k * 0.28;
          ctx.beginPath();
          ctx.moveTo(en.x, en.y);
          ctx.lineTo(en.x + Math.cos(a) * 190, en.y + Math.sin(a) * 190);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Warden 38-degree mortar lock preview
        const outer = 1.42 - t * 0.42;
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + t * 0.45})`;
        ctx.fillStyle = `rgba(234, 179, 8, ${0.10 + t * 0.16})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(en.targetX, en.targetY, 78, 78 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(en.targetX, en.targetY, 78 * outer, 78 * outer * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Active mortar hazards
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      const prog = 1 - clamp(hz.timer / hz.maxTimer, 0, 1);
      const outer = 1.48 - prog * 0.48;
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + prog * 0.24})`;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y, hz.r, hz.r * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y, hz.r * outer, hz.r * outer * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Stone Pillars & Braziers
    for (let i = 0; i < PILLARS.length; i++) {
      const p = PILLARS[i];
      ctx.fillStyle = 'rgba(2, 6, 14, 0.65)';
      ctx.fillRect(p.x + 6, p.y + p.h - 4, p.w, 12);
      ctx.fillStyle = '#1b2434';
      ctx.fillRect(p.x, p.y - 26, p.w, p.h + 26);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y - 26, p.w, p.h + 26);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillText('╔═══╗', p.x + p.w * 0.5, p.y - 14);
      ctx.fillText('║▓▓▓║', p.x + p.w * 0.5, p.y + 4);
      ctx.fillText('╚═══╝', p.x + p.w * 0.5, p.y + 22);
    }

    for (let i = 0; i < BRAZIERS.length; i++) {
      const b = BRAZIERS[i];
      const pulse = Math.sin(simTimeSec * 9 + b.seed) * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 8, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 16px "IBM Plex Mono", monospace';
      ctx.fillStyle = b.type === 'portal_cyan' ? '#7dd3fc' : '#fb923c';
      ctx.fillText(b.type === 'portal_cyan' ? '❖' : '▲', b.x, b.y - 8 + pulse * 0.4);
      ctx.fillStyle = b.type === 'portal_cyan' ? '#e0f2fe' : '#fef08a';
      ctx.fillText(b.type === 'portal_cyan' ? '✦' : '*', b.x, b.y - 16 + pulse * 0.6);
    }

    // 4. Y-Sorted Actors (Player + Enemies)
    const drawList = [{ kind: 'player', y: player.y, ref: player }];
    for (let i = 0; i < enemies.length; i++) {
      drawList.push({ kind: 'enemy', y: enemies[i].y, ref: enemies[i] });
    }
    drawList.sort((a, b) => a.y - b.y);

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.kind === 'player') {
        const bob = Math.sin(player.walkDist * 0.11) * 2.2;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
        ctx.beginPath();
        ctx.ellipse(player.x, player.y + 10, 19, 19 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.fill();

        // Solar Cleave luminous ASCII crescent
        if (player.cleaveArcTimer > 0) {
          const alpha = clamp(player.cleaveArcTimer / 0.22, 0, 1);
          ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.92})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(player.x, player.y, 92, player.cleaveArcAngle - 0.95, player.cleaveArcAngle + 0.95);
          ctx.stroke();
          ctx.font = '700 15px "IBM Plex Mono", monospace';
          ctx.fillStyle = `rgba(254, 249, 195, ${alpha})`;
          for (let k = -3; k <= 3; k++) {
            const aa = player.cleaveArcAngle + k * 0.28;
            ctx.fillText(k % 2 === 0 ? '/' : '*', player.x + Math.cos(aa) * 86, player.y + Math.sin(aa) * 86);
          }
        }

        ctx.translate(player.x, player.y - 6 + bob);
        ctx.scale(player.squashX, player.squashY);
        const blink = player.invulnTimer > 0 && Math.floor(simTimeSec * 22) % 2 === 0;
        ctx.fillStyle = player.hitFlash > 0 ? '#ffffff' : blink ? '#93c5fd' : '#e0f2fe';
        ctx.font = '700 14px "IBM Plex Mono", monospace';
        ctx.fillText('/▲\\', 0, -14);
        ctx.fillStyle = player.hitFlash > 0 ? '#ffffff' : '#38bdf8';
        ctx.fillText('[@]', 0, 0);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('/ \\', 0, 13);

        // Aim reticle indicator near protagonist
        const rx = Math.cos(player.aimAngle) * 32;
        const ry = Math.sin(player.aimAngle) * 32;
        ctx.fillStyle = '#fde047';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillText('+', rx, ry);
        ctx.restore();
      } else {
        const en = item.ref;
        const koAlpha = en.state === 'ko' ? clamp(en.koTimer / 0.34, 0, 1) : 1;
        const bob = en.state === 'ko' ? 0 : Math.sin(en.walkDist * 0.1 + en.id) * 2.0;
        ctx.save();
        ctx.globalAlpha = koAlpha;
        ctx.fillStyle = 'rgba(2, 6, 14, 0.68)';
        ctx.beginPath();
        ctx.ellipse(en.x, en.y + 11, en.r, en.r * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.fill();

        const flash = en.hitFlash > 0;
        const windupGlow = en.state === 'windup';
        ctx.font = '700 14px "IBM Plex Mono", monospace';
        if (en.kind === 'charger') {
          ctx.fillStyle = flash ? '#ffffff' : windupGlow ? '#fef08a' : '#fb923c';
          ctx.fillText('\\▲/', en.x, en.y - 18 + bob);
          ctx.fillStyle = flash ? '#ffffff' : '#f97316';
          ctx.fillText('[#]', en.x, en.y - 4 + bob);
          ctx.fillStyle = '#fdba74';
          ctx.fillText('/ \\', en.x, en.y + 10 + bob);
        } else if (en.kind === 'bolter') {
          ctx.fillStyle = flash ? '#ffffff' : windupGlow ? '#e0f2fe' : '#a78bfa';
          ctx.fillText(' ^ ', en.x, en.y - 18 + bob);
          ctx.fillStyle = flash ? '#ffffff' : '#38bdf8';
          ctx.fillText('{◈}', en.x, en.y - 4 + bob);
          ctx.fillStyle = '#c4b5fd';
          ctx.fillText('/|\\', en.x, en.y + 10 + bob);
        } else {
          ctx.fillStyle = flash ? '#ffffff' : windupGlow ? '#fef08a' : '#f59e0b';
          ctx.fillText('╔═╗', en.x, en.y - 20 + bob);
          ctx.fillStyle = flash ? '#ffffff' : '#d97706';
          ctx.fillText('║■║', en.x, en.y - 5 + bob);
          ctx.fillStyle = '#fcd34d';
          ctx.fillText('╚╦╝', en.x, en.y + 10 + bob);
        }

        // Enemy compact health bar
        if (en.state !== 'ko' && en.hp < en.maxHp) {
          const bw = en.r * 2.1;
          ctx.fillStyle = '#090d16';
          ctx.fillRect(en.x - bw * 0.5, en.y - 34, bw, 4);
          ctx.fillStyle = '#f87171';
          ctx.fillRect(en.x - bw * 0.5, en.y - 34, bw * (en.hp / en.maxHp), 4);
        }
        ctx.restore();
      }
    }

    // 5. SoA Projectiles
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    for (let i = 0; i < projPool.capacity; i++) {
      if (!projPool.active[i]) continue;
      const isPlayer = projPool.owner[i] === 0;
      ctx.fillStyle = isPlayer ? '#e0f2fe' : '#fef08a';
      ctx.fillText(isPlayer ? '✦' : '●', projPool.x[i], projPool.y[i]);
      ctx.fillStyle = isPlayer ? '#38bdf8' : '#f97316';
      ctx.fillText(isPlayer ? '·' : '×', projPool.x[i] - projPool.vx[i] * 1.1, projPool.y[i] - projPool.vy[i] * 1.1);
    }

    // 6. SoA Particles
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    for (let i = 0; i < partPool.capacity; i++) {
      if (!partPool.active[i]) continue;
      const alpha = clamp(1 - partPool.age[i] / partPool.maxAge[i], 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PARTICLE_COLORS[partPool.colorId[i] % PARTICLE_COLORS.length];
      ctx.fillText(PARTICLE_GLYPHS[partPool.glyphId[i] % PARTICLE_GLYPHS.length], partPool.x[i], partPool.y[i]);
    }
    ctx.globalAlpha = 1;

    // 7. Float Damage Numbers & Wave Banner
    ctx.font = '700 14px "IBM Plex Mono", monospace';
    for (let i = 0; i < floatTexts.length; i++) {
      const ft = floatTexts[i];
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    if (mode === 'playing' && waveBannerTimer > 0) {
      const a = clamp(waveBannerTimer / 0.6, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 22px "Cinzel", Georgia, serif';
      ctx.fillText(`WAVE ${wave} OF ${MAX_WAVES}`, ARENA_W * 0.5, 118);
      ctx.restore();
    }

    ctx.restore();
  }

  let lastHudHp = -1;
  let lastHudWave = -1;
  let lastHudScore = -1;
  let lastHudFoes = -1;

  function updateHudDom() {
    const hpPct = (player.hp / player.maxHp) * 100;
    const trailPct = (player.trailHp / player.maxHp) * 100;
    if (hudHpBar) hudHpBar.style.transform = `scaleX(${clamp(hpPct / 100, 0, 1)})`;
    if (hudHpTrail) hudHpTrail.style.transform = `scaleX(${clamp(trailPct / 100, 0, 1)})`;
    if (hudHpText && lastHudHp !== player.hp) {
      lastHudHp = player.hp;
      hudHpText.textContent = `${Math.round(player.hp)} / ${player.maxHp}`;
    }
    if (hudWaveText && lastHudWave !== wave) {
      lastHudWave = wave;
      hudWaveText.textContent = `${wave} / ${MAX_WAVES}`;
    }
    if (hudScoreText && lastHudScore !== score) {
      lastHudScore = score;
      hudScoreText.textContent = String(Math.round(score));
    }
    const aliveFoes = enemies.filter((e) => e.state !== 'ko').length;
    if (hudFoesText && lastHudFoes !== aliveFoes) {
      lastHudFoes = aliveFoes;
      hudFoesText.textContent = String(aliveFoes);
    }
    if (slotVolleyCd) slotVolleyCd.style.transform = `scaleX(${clamp(player.volleyCd / 0.26, 0, 1)})`;
    if (slotCleaveCd) slotCleaveCd.style.transform = `scaleX(${clamp(player.cleaveCd / 0.85, 0, 1)})`;
    if (slotDashCd) slotDashCd.style.transform = `scaleX(${clamp(player.dashCd / 1.25, 0, 1)})`;
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      const m = audio.toggleMute();
      if (muteBtn) muteBtn.setAttribute('aria-pressed', String(m));
      return;
    }
    if (mode === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startRun();
      }
      return;
    }
    if (mode === 'gameover') {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') {
        e.preventDefault();
        startRun();
      }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      mode = mode === 'paused' ? 'playing' : 'paused';
      keysHeld.clear();
      mouseLeftDown = false;
      syncDomState();
      return;
    }
    if (e.code === 'KeyR') {
      e.preventDefault();
      startRun();
      return;
    }
    if (mode !== 'playing') return;

    if (!keysHeld.has(e.code)) {
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        player.dashBuffer = 0.14;
      } else if (e.code === 'KeyK') {
        player.cleaveBuffer = 0.14;
      } else if (e.code === 'KeyJ') {
        player.volleyBuffer = 0.14;
      }
    }
    keysHeld.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keysHeld.clear();
    mouseLeftDown = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      keysHeld.clear();
      mouseLeftDown = false;
    }
  });

  canvas.addEventListener('mousemove', (e) => screenToWorld(e.clientX, e.clientY));
  canvas.addEventListener('mousedown', (e) => {
    screenToWorld(e.clientX, e.clientY);
    if (mode !== 'playing') return;
    if (e.button === 0) {
      mouseLeftDown = true;
      player.volleyBuffer = 0.14;
    } else if (e.button === 2) {
      player.cleaveBuffer = 0.14;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseLeftDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(updateCanvasRect);
    ro.observe(canvas);
  }
  window.addEventListener('resize', updateCanvasRect);

  // Main 60Hz animation loop
  let lastTs = performance.now();
  function loop(now) {
    const rawDt = (now - lastTs) / 1000;
    lastTs = now;
    stepSimulation(rawDt);
    renderArena();
    updateHudDom();
    requestAnimationFrame(loop);
  }

  const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
  resetRun(autostart ? 'playing' : 'title');
  requestAnimationFrame(loop);

  return {
    engineVersion: ANVIL_ENGINE_VERSION,
    startRun,
    togglePause() {
      if (mode === 'playing') mode = 'paused';
      else if (mode === 'paused') mode = 'playing';
      keysHeld.clear();
      mouseLeftDown = false;
      syncDomState();
    },
    returnToTitle() {
      resetRun('title');
    },
    toggleMute() {
      const m = audio.toggleMute();
      if (muteBtn) muteBtn.setAttribute('aria-pressed', String(m));
      return m;
    },
    getState() {
      return {
        mode,
        wave,
        score,
        bestScore,
        hp: player.hp,
        maxHp: player.maxHp,
        enemiesAlive: enemies.filter((e) => e.state !== 'ko').length,
        damageTaken,
      };
    },
  };
}
