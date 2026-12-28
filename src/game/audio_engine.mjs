/**
 * KIZUNA Procedural WebAudio Engine & Adaptive BGM
 * Includes 30 Boss Motifs (preserving BOSS_MOTIFS_21) + 7 Terrain Motifs +
 * Exclusive Evil A-Minor Banana Motif (Pip & Pop only) + Cancellable WebAudio Scheduler + Combat Foley.
 */

export const BANANA_MOTIF_ID = 'banana_evil_aminor';
export const BANANA_MOTIF_FREQS = Object.freeze([220.0, 233.08, 261.63, 277.18, 329.63, 277.18, 261.63, 207.65]);

export const BOSS_MOTIFS_21 = Object.freeze({
  frost:        { id: 'frost_crystal',   wave: 'sine',     notes: [261.63, 311.13, 392.0, 493.88, 392.0, 311.13] },
  ronin:        { id: 'ronin_koto',      wave: 'triangle', notes: [146.83, 174.61, 220.0, 233.08, 293.66, 220.0] },
  isoka:        { id: 'isoka_shadow',    wave: 'sine',     notes: [196.0, 233.08, 293.66, 369.99, 293.66, 233.08] },
  moonhowl:     { id: 'moon_pack',       wave: 'sawtooth', notes: [130.81, 155.56, 196.0, 233.08, 196.0, 155.56] },
  lina_reverse: { id: 'pyre_twin',       wave: 'sawtooth', notes: [174.61, 220.0, 261.63, 349.23, 329.63, 220.0] },
  wobble:       { id: 'sludge_bounce',   wave: 'triangle', notes: [110.0, 164.81, 123.47, 196.0, 146.83, 110.0] },
  forge_crimson_hornet: { id: 'hornet_buzz', wave: 'sawtooth', notes: [293.66, 311.13, 440.0, 466.16, 293.66, 220.0] },
  honeybear:    { id: 'amber_march',     wave: 'triangle', notes: [130.81, 164.81, 196.0, 261.63, 196.0, 146.83] },
  vespa:        { id: 'hive_empress',    wave: 'square',   notes: [246.94, 293.66, 369.99, 440.0, 369.99, 246.94] },
  porkking:     { id: 'boar_brass',      wave: 'sawtooth', notes: [98.0, 130.81, 146.83, 196.0, 146.83, 110.0] },
  gargantua:    { id: 'monolith_bass',   wave: 'triangle', notes: [82.41, 110.0, 123.47, 146.83, 110.0, 82.41] },
  conductor:    { id: 'voltaic_fugue',   wave: 'square',   notes: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63] },
  dreadnot:     { id: 'iron_citadel',    wave: 'sawtooth', notes: [98.0, 116.54, 146.83, 196.0, 174.61, 116.54] },
  indie:        { id: 'whip_spark',      wave: 'triangle', notes: [196.0, 246.94, 293.66, 392.0, 349.23, 293.66] },
  librarian:    { id: 'silent_tome',     wave: 'sine',     notes: [174.61, 207.65, 261.63, 311.13, 261.63, 207.65] },
  brinebeard:   { id: 'corsair_reel',    wave: 'triangle', notes: [146.83, 174.61, 220.0, 261.63, 220.0, 174.61] },
  leviathan:    { id: 'trench_swell',    wave: 'sine',     notes: [110.0, 130.81, 164.81, 220.0, 196.0, 130.81] },
  thorndjinn:   { id: 'briar_arabesque', wave: 'triangle', notes: [164.81, 174.61, 220.0, 277.18, 329.63, 220.0] },
  sugarplum:    { id: 'celesta_frost',   wave: 'sine',     notes: [329.63, 392.0, 493.88, 659.25, 493.88, 392.0] },
  sora:         { id: 'seraph_chord',    wave: 'triangle', notes: [261.63, 329.63, 392.0, 523.25, 440.0, 329.63] },
  timeoracle:   { id: 'chronos_chime',   wave: 'sine',     notes: [220.0, 277.18, 329.63, 440.0, 554.37, 329.63] },
});

export const BOSS_MOTIFS_30 = Object.freeze({
  ...BOSS_MOTIFS_21,
  forge_broodmother_widow: { id: 'widow_silk_dirge',   wave: 'triangle', notes: [185.0, 220.0, 277.18, 311.13, 277.18, 185.0] },
  forge_scarab_juggernaut: { id: 'scarab_anvil_march', wave: 'sawtooth', notes: [92.5, 110.0, 138.59, 164.81, 138.59, 92.5] },
  bananqueen:              { id: 'royal_peel_caprice', wave: 'triangle', notes: [246.94, 311.13, 369.99, 415.3, 369.99, 277.18] },
  hollowwarden:            { id: 'hollow_bell_vesper', wave: 'sine',     notes: [123.47, 146.83, 185.0, 246.94, 185.0, 123.47] },
  starweaver:              { id: 'astral_loom_arpeggio', wave: 'sine',   notes: [277.18, 329.63, 415.3, 554.37, 415.3, 329.63] },
  pip:                     { id: 'pip_solar_scherzo',  wave: 'sawtooth', notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63] },
  pop:                     { id: 'pop_eclipse_invert', wave: 'sawtooth', notes: [207.65, 246.94, 311.13, 369.99, 311.13, 246.94] },
  gatekeeper:              { id: 'sanctum_seal_organ', wave: 'square',   notes: [130.81, 155.56, 196.0, 261.63, 233.08, 155.56] },
  storm:                   { id: 'skyfall_tempest',    wave: 'sawtooth', notes: [164.81, 196.0, 246.94, 329.63, 293.66, 246.94] },
});

export const TERRAIN_MOTIFS_7 = Object.freeze([
  { id: 'terrain_courtyard',   notes: [110, 130.81, 164.81, 196] },
  { id: 'terrain_catacombs',   notes: [98, 116.54, 146.83, 174.61] },
  { id: 'terrain_foundry',     notes: [123.47, 146.83, 185.0, 220] },
  { id: 'terrain_briar',       notes: [110, 146.83, 174.61, 220] },
  { id: 'terrain_sanctum',     notes: [130.81, 164.81, 196, 246.94] },
  { id: 'terrain_open_field',  notes: [146.83, 174.61, 220, 261.63] },
  { id: 'terrain_stormpeak',   notes: [110, 164.81, 207.65, 293.66] },
]);

export const FOLEY_EVENT_CATALOG = Object.freeze([
  'playerFire', 'crit', 'deadly', 'dash', 'signature',
  'dropSkillEquip', 'dropSkillFire', 'dropSkillCombo', 'elementalReaction', 'gemVendorRestock',
  'potion', 'playerHit', 'phase2', 'bossKill',
  'secretSign', 'secretFeather', 'secretStone', 'gatekeeperPortalArmed',
  'jaminaSecretUnlocked', 'mythicDrop', 'shopGold', 'victory', 'defeat', 'youDied',
  'meleeSwing', 'meleeHit', 'parryBlock', 'ohkWarning', 'bossRoar', 'bossWindup', 'dropSpawn', 'uiConfirm',
  'clink', 'jump', 'dodge', 'uiHover', 'uiMove', 'uiError',
  'bossBark', 'bossIdle', 'jaminaLine', 'porkKingOink', 'shieldReact',
  'steelDraw', 'bungeeSnap', 'cardFlick', 'iceFracture', 'chainRattle', 'cannonBroadside', 'damageChunk', 'hookLatch',
]);

export const AUDIO_EVENT_THROTTLES_MS = Object.freeze({
  playerFire: 50,
  dropSkillFire: 75,
  dropSkillCombo: 110,
  elementalReaction: 95,
  gemVendorRestock: 120,
  clink: 60,
  uiHover: 70,
  uiMove: 55,
  uiError: 120,
  uiConfirm: 60,
  jump: 90,
  dodge: 90,
  dash: 90,
  meleeSwing: 65,
  meleeHit: 55,
  playerHit: 80,
  parryBlock: 120,
  shieldReact: 120,
  ohkWarning: 180,
  bossWindup: 220,
  bossRoar: 350,
  bossBark: 450,
  bossIdle: 900,
  porkKingOink: 240,
  jaminaLine: 600,
  phase2: 400,
  bossKill: 400,
});

export const AUDIO_PRIORITY_EVENTS = Object.freeze(new Set([
  'ohkWarning',
  'bossWindup',
  'phase2',
  'bossKill',
  'playerHit',
  'youDied',
  'defeat',
  'victory',
  'parryBlock',
  'shieldReact',
  'jaminaSecretUnlocked',
  'jaminaLine',
  'porkKingOink',
  'dash',
  'dodge',
  'dropSkillCombo',
  'elementalReaction',
  'secretSign',
  'secretFeather',
  'secretStone',
  'gatekeeperPortalArmed',
]));

export const AUDIO_EVENT_CAPTIONS = Object.freeze({
  crit: 'Critical strike',
  deadly: 'Deadly strike',
  dash: 'Dash',
  dodge: 'Dodge roll',
  signature: 'Signature spell triggered',
  dropSkillFire: 'Drop skill fired',
  dropSkillCombo: 'Drop skill fused',
  elementalReaction: 'Elemental reaction triggered',
  gemVendorRestock: 'Gem vendor restocked',
  parryBlock: 'Attack parried',
  shieldReact: 'Shield block',
  ohkWarning: 'Lethal attack incoming',
  bossWindup: 'Boss winds up attack',
  bossRoar: 'Boss roars',
  bossBark: 'Boss taunts',
  phase2: 'Phase II begins',
  bossKill: 'Boss defeated',
  playerHit: 'Player hit',
  potion: 'Potion used',
  porkKingOink: 'OINK!',
  jaminaLine: 'You found her… Sahra.',
  jaminaSecretUnlocked: 'Secret unlocked: Sahra',
  gatekeeperPortalArmed: 'Gatekeeper portal armed',
  mythicDrop: 'Mythic relic dropped',
  victory: 'Victory',
  defeat: 'Defeated',
  youDied: 'You died',
});

export const SECRET_PACK_AUDIO_FALLBACK_NOTE =
  'core_secrets.kpack.json is baked (CMP-08, fallback:false); secret encounter cues combine baked sprite triggers with procedural WebAudio synthesis.';

export const NOISE_BUFFER_TYPES = Object.freeze(['white', 'pink', 'metallic']);

export const DEFAULT_CUSTOM_SFX_PATCHES = Object.freeze({
  sfx_riser_flame: {
    id: 'sfx_riser_flame',
    label: 'Solar Flame Windup Riser',
    waveform: 'sawtooth',
    startFreqHz: 145,
    endFreqHz: 560,
    durationSec: 0.36,
    attackSec: 0.025,
    releaseSec: 0.10,
    filterType: 'bandpass',
    filterStartHz: 320,
    filterEndHz: 2400,
    filterQ: 3.2,
    noiseType: 'pink',
    noiseMix: 0.28,
    gain: 0.28,
    impactTransient: {
      enabled: true,
      delaySec: 0.34,
      subFreqHz: 78,
      noiseType: 'white',
      noiseBurstSec: 0.11,
      gain: 0.36,
    },
  },
  sfx_impact_slam: {
    id: 'sfx_impact_slam',
    label: 'Seismic Ground Slam',
    waveform: 'triangle',
    startFreqHz: 140,
    endFreqHz: 42,
    durationSec: 0.28,
    attackSec: 0.008,
    releaseSec: 0.18,
    filterType: 'lowpass',
    filterStartHz: 1600,
    filterEndHz: 180,
    filterQ: 1.8,
    noiseType: 'metallic',
    noiseMix: 0.42,
    gain: 0.36,
    impactTransient: {
      enabled: true,
      delaySec: 0,
      subFreqHz: 58,
      noiseType: 'pink',
      noiseBurstSec: 0.14,
      gain: 0.40,
    },
  },
  sfx_arcane_shatter: {
    id: 'sfx_arcane_shatter',
    label: 'Crystalline Arcane Shatter',
    waveform: 'sine',
    startFreqHz: 1480,
    endFreqHz: 620,
    durationSec: 0.24,
    attackSec: 0.01,
    releaseSec: 0.14,
    filterType: 'highpass',
    filterStartHz: 2200,
    filterEndHz: 680,
    filterQ: 4.5,
    noiseType: 'metallic',
    noiseMix: 0.35,
    gain: 0.26,
    impactTransient: {
      enabled: false,
      delaySec: 0,
      subFreqHz: 90,
      noiseType: 'metallic',
      noiseBurstSec: 0.08,
      gain: 0.25,
    },
  },
});

function clampAudioNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

export function normalizeSynthPatchSpec(raw = {}, fallbackId = 'custom_sfx') {
  const r = raw && typeof raw === 'object' ? raw : {};
  const validWaves = ['sine', 'triangle', 'sawtooth', 'square'];
  const validFilters = ['lowpass', 'highpass', 'bandpass', 'notch', 'peaking'];
  const imp = r.impactTransient && typeof r.impactTransient === 'object' ? r.impactTransient : {};
  return {
    id: String(r.id || fallbackId).slice(0, 64),
    label: String(r.label || r.id || fallbackId).slice(0, 80),
    waveform: validWaves.includes(r.waveform) ? r.waveform : 'sawtooth',
    startFreqHz: clampAudioNum(r.startFreqHz, 35, 6000, 180),
    endFreqHz: clampAudioNum(r.endFreqHz, 35, 6000, 520),
    durationSec: clampAudioNum(r.durationSec, 0.03, 2.5, 0.30),
    attackSec: clampAudioNum(r.attackSec, 0.002, 0.8, 0.02),
    releaseSec: clampAudioNum(r.releaseSec, 0.01, 1.5, 0.10),
    filterType: validFilters.includes(r.filterType) ? r.filterType : 'bandpass',
    filterStartHz: clampAudioNum(r.filterStartHz, 60, 12000, 420),
    filterEndHz: clampAudioNum(r.filterEndHz, 60, 12000, 2200),
    filterQ: clampAudioNum(r.filterQ, 0.3, 18, 2.4),
    noiseType: NOISE_BUFFER_TYPES.includes(r.noiseType) ? r.noiseType : 'white',
    noiseMix: clampAudioNum(r.noiseMix, 0, 1, 0.22),
    gain: clampAudioNum(r.gain, 0.02, 0.8, 0.28),
    impactTransient: {
      enabled: Boolean(imp.enabled),
      delaySec: clampAudioNum(imp.delaySec, 0, 2.0, 0),
      subFreqHz: clampAudioNum(imp.subFreqHz, 32, 420, 72),
      noiseType: NOISE_BUFFER_TYPES.includes(imp.noiseType) ? imp.noiseType : 'white',
      noiseBurstSec: clampAudioNum(imp.noiseBurstSec, 0.02, 0.6, 0.10),
      gain: clampAudioNum(imp.gain, 0.02, 0.8, 0.34),
    },
  };
}

export class KizunaAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressorNode = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.duckGain = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.masterVol = 0.75;
    this.bgmVol = 0.38;
    this.sfxVol = 0.8;
    this.ambienceVol = 0.45;
    this.cinematicsVol = 0.85;
    this.muted = false;
    this.suspended = false;
    this.wasBgmPlayingBeforeSuspend = false;
    this.duckLevel = 1.0;
    this.duckRestoreTimer = null;
    this.reverbAvailable = false;
    this.reverbEnabled = false;
    this.captionsEnabled = false;
    this.captionListener = null;
    this.recentCaptions = [];
    this.maxRecentCaptions = 20;
    this.activeVoices = 0;
    this.maxVoices = 24;
    this.priorityVoiceHeadroom = 6;
    this.scheduledVoices = new Set();
    this.peakVoices = 0;
    this.voicesReleased = 0;
    this.voicesLeakedPrevented = 0;
    this.throttledEvents = 0;
    this.priorityBypasses = 0;
    this.lastPlayedAt = new Map();
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.phase2 = false;
    this.biomeIndex = 0;
    this.currentBossIds = [];
    this.noiseBuffers = null;
    this.customSynthPatches = new Map(
      Object.entries(DEFAULT_CUSTOM_SFX_PATCHES).map(([k, v]) => [k, normalizeSynthPatchSpec(v, k)])
    );
    this.customBgmMotifs = new Map();
  }

  unlock() {
    if (typeof window === 'undefined') return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!this.ctx) {
      this.ctx = new AC();
      this._initBusGraph(this.ctx);
      this.applyVolumes();
    }
    if (!this.suspended && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _initBusGraph(ctx) {
    this.masterGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.bgmGain = ctx.createGain();
    this.duckGain = ctx.createGain();
    this.duckLevel = 1.0;
    if (this.duckGain?.gain && typeof this.duckGain.gain.value === 'number') {
      this.duckGain.gain.value = 1.0;
    }

    // Master limiter / compressor guard for bullet-hell peaks
    if (typeof ctx.createDynamicsCompressor === 'function') {
      try {
        const comp = ctx.createDynamicsCompressor();
        if (comp.threshold) comp.threshold.value = -12;
        if (comp.ratio) comp.ratio.value = 12;
        if (comp.attack) comp.attack.value = 0.003;
        if (comp.release) comp.release.value = 0.25;
        this.masterGain.connect(comp);
        comp.connect(ctx.destination);
        this.compressorNode = comp;
      } catch (_err) {
        this.compressorNode = null;
        this.masterGain.connect(ctx.destination);
      }
    } else {
      this.compressorNode = null;
      this.masterGain.connect(ctx.destination);
    }

    // Optional procedural reverb return (strictly guarded; graceful bypass when unsupported)
    this.reverbAvailable = false;
    this.reverbNode = null;
    this.reverbGain = null;
    if (typeof ctx.createConvolver === 'function' && typeof ctx.createBuffer === 'function') {
      try {
        const sampleRate = ctx.sampleRate || 44100;
        const len = Math.max(128, Math.floor(sampleRate * 0.45));
        const ir = ctx.createBuffer(1, len, sampleRate);
        const ch = ir.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
        }
        const conv = ctx.createConvolver();
        conv.buffer = ir;
        const revGain = ctx.createGain();
        if (revGain.gain) revGain.gain.value = 0;
        conv.connect(revGain);
        revGain.connect(this.masterGain);
        this.reverbNode = conv;
        this.reverbGain = revGain;
        this.reverbAvailable = true;
      } catch (_err) {
        this.reverbAvailable = false;
        this.reverbNode = null;
        this.reverbGain = null;
      }
    }

    this.sfxGain.connect(this.masterGain);
    this.bgmGain.connect(this.duckGain);
    this.duckGain.connect(this.masterGain);
    this._ensureNoiseBuffers(ctx);
  }

  _ensureNoiseBuffers(ctx) {
    if (!ctx || typeof ctx.createBuffer !== 'function') return null;
    if (this.noiseBuffers && this.noiseBuffers._ctx === ctx) return this.noiseBuffers;
    const sr = ctx.sampleRate || 44100;
    const len = Math.max(512, Math.floor(sr * 1.0));

    // Deterministic seeded PRNG so noise buffers stay consistent across runs
    let seed = 0x51a7c0de >>> 0;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    const white = ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) wData[i] = nextRand();

    const pink = ctx.createBuffer(1, len, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const wn = nextRand();
      b0 = 0.99765 * b0 + wn * 0.099046;
      b1 = 0.96300 * b1 + wn * 0.2965164;
      b2 = 0.57000 * b2 + wn * 1.0526913;
      pData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + wn * 0.1848) * 0.22));
    }

    const metallic = ctx.createBuffer(1, len, sr);
    const mData = metallic.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const ring = Math.sin(t * 2 * Math.PI * 1430) * Math.sin(t * 2 * Math.PI * 2270) * 0.55;
      mData[i] = Math.max(-1, Math.min(1, ring + nextRand() * 0.45));
    }

    this.noiseBuffers = { _ctx: ctx, white, pink, metallic };
    return this.noiseBuffers;
  }

  registerCustomSfxPatches(patchMap = {}) {
    if (!patchMap || typeof patchMap !== 'object') return 0;
    let count = 0;
    for (const [id, spec] of Object.entries(patchMap)) {
      if (!spec || typeof spec !== 'object') continue;
      this.customSynthPatches.set(id, normalizeSynthPatchSpec({ ...spec, id }, id));
      count++;
    }
    return count;
  }

  clearCustomSfxPatches() {
    this.customSynthPatches = new Map(
      Object.entries(DEFAULT_CUSTOM_SFX_PATCHES).map(([k, v]) => [k, normalizeSynthPatchSpec(v, k)])
    );
  }

  registerCustomBgmMotif(bossId, motifSpec) {
    if (!bossId || !motifSpec || typeof motifSpec !== 'object') return false;
    if (bossId === 'pip' || bossId === 'pop') return false;
    const rawSteps = Array.isArray(motifSpec.steps) ? motifSpec.steps : (Array.isArray(motifSpec.notes) ? motifSpec.notes : []);
    const notes = rawSteps.map((hz) => Math.max(0, Math.min(1400, Number(hz) || 0))).filter((hz) => hz > 0);
    if (notes.length === 0) return false;
    const validWaves = ['sine', 'triangle', 'sawtooth', 'square'];
    this.customBgmMotifs.set(String(bossId), {
      id: `custom_bgm_${bossId}`,
      wave: validWaves.includes(motifSpec.waveform || motifSpec.wave) ? (motifSpec.waveform || motifSpec.wave) : 'square',
      notes,
      phase2PitchMult: Math.max(0.75, Math.min(1.5, Number(motifSpec.phase2PitchMult) || 1.122)),
      bpm: Math.max(70, Math.min(210, Number(motifSpec.bpm) || 128)),
    });
    return true;
  }

  clearCustomBgmMotifs() {
    this.customBgmMotifs.clear();
  }

  /**
   * Data-driven WebAudio synth player supporting windup pitch risers, cached noise bursts,
   * BiquadFilterNode frequency sweeps, and impact transients.
   * Reuses sfxGain, compressor limiter, reverb send, voice cap, and throttling.
   */
  playSynthPatch(patchSpecOrId, opts = {}) {
    if (this.muted || this.suspended) return false;
    const rawPatch = typeof patchSpecOrId === 'string'
      ? this.customSynthPatches.get(patchSpecOrId)
      : patchSpecOrId;
    if (!rawPatch || typeof rawPatch !== 'object') return false;
    const patch = normalizeSynthPatchSpec(rawPatch, rawPatch.id || 'patch');

    if (!this.ctx && typeof window !== 'undefined') this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return false;

    const nowMs = Date.now();
    const throttleKey = `patch:${patch.id}`;
    const throttleMs = Number.isFinite(opts.throttleMs) ? opts.throttleMs : 45;
    if (throttleMs > 0) {
      const prevMs = this.lastPlayedAt.get(throttleKey) || 0;
      if (nowMs - prevMs < throttleMs) {
        this.throttledEvents++;
        return false;
      }
      this.lastPlayedAt.set(throttleKey, nowMs);
    }

    const baseTime = this.ctx.currentTime || 0;
    this._reapExpiredVoices(baseTime);
    const priority = Boolean(opts.priority);
    const hardCap = priority ? (this.maxVoices + this.priorityVoiceHeadroom) : this.maxVoices;
    if (this.activeVoices >= hardCap) return false;

    const startAt = baseTime + Math.max(0, Number(opts.delaySec) || 0);
    const dur = patch.durationSec;
    const peakGain = patch.gain * (Number.isFinite(opts.gainScale) ? opts.gainScale : 1);

    // Optional BiquadFilterNode envelope sweep
    let busEntry = this.sfxGain;
    let filter = null;
    if (typeof this.ctx.createBiquadFilter === 'function') {
      filter = this.ctx.createBiquadFilter();
      filter.type = patch.filterType;
      filter.Q?.setValueAtTime?.(patch.filterQ, startAt);
      filter.frequency?.setValueAtTime?.(patch.filterStartHz, startAt);
      filter.frequency?.exponentialRampToValueAtTime?.(Math.max(40, patch.filterEndHz), startAt + dur);
      filter.connect(this.sfxGain);
      if (this.reverbAvailable && this.reverbEnabled && this.reverbNode) {
        try { filter.connect(this.reverbNode); } catch (_err) { /* ignore */ }
      }
      busEntry = filter;
    }

    // 1. Primary pitched oscillator (windup riser / sweep)
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = patch.waveform;
    osc.frequency.setValueAtTime(patch.startFreqHz, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, patch.endFreqHz), startAt + dur);
    oscGain.gain.setValueAtTime(0.0001, startAt);
    oscGain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startAt + Math.min(patch.attackSec, dur * 0.5));
    oscGain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(oscGain);
    oscGain.connect(busEntry);

    const oscVoice = { osc, gainNode: oscGain, startAt, stopAt: startAt + dur + 0.02, tag: `patch:${patch.id}` };
    this._trackVoice(oscVoice);
    osc.onended = () => this._releaseVoice(oscVoice);
    try {
      osc.start(startAt);
      osc.stop(oscVoice.stopAt);
    } catch (_err) {
      this._releaseVoice(oscVoice);
      this.voicesLeakedPrevented++;
    }

    // 2. Optional cached noise buffer sweep
    const noiseBufs = this._ensureNoiseBuffers(this.ctx);
    if (patch.noiseMix > 0.01 && noiseBufs && typeof this.ctx.createBufferSource === 'function' && this.activeVoices < hardCap) {
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBufs[patch.noiseType] || noiseBufs.white;
      src.loop = true;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, startAt);
      nGain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain * patch.noiseMix), startAt + Math.min(patch.attackSec, dur * 0.4));
      nGain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      src.connect(nGain);
      nGain.connect(busEntry);
      const nVoice = { osc: src, gainNode: nGain, startAt, stopAt: startAt + dur + 0.02, tag: `patch_noise:${patch.id}` };
      this._trackVoice(nVoice);
      src.onended = () => this._releaseVoice(nVoice);
      try {
        src.start(startAt);
        src.stop(nVoice.stopAt);
      } catch (_err) {
        this._releaseVoice(nVoice);
        this.voicesLeakedPrevented++;
      }
    }

    // 3. Optional impact transient (sub punch + short noise crunch)
    const imp = patch.impactTransient;
    if (imp?.enabled && this.activeVoices < hardCap) {
      const impDelay = (Number(opts.delaySec) || 0) + (imp.delaySec || 0);
      this._scheduleTone(impDelay, imp.subFreqHz * 1.8, 'sine', Math.max(0.06, imp.noiseBurstSec * 1.4), imp.gain, this.sfxGain, Math.max(32, imp.subFreqHz * 0.65), { priority, tag: `patch_imp:${patch.id}` });
      if (noiseBufs && typeof this.ctx.createBufferSource === 'function' && this.activeVoices < hardCap) {
        const iStart = baseTime + Math.max(0, impDelay);
        const iDur = imp.noiseBurstSec;
        const iSrc = this.ctx.createBufferSource();
        iSrc.buffer = noiseBufs[imp.noiseType] || noiseBufs.white;
        const iGain = this.ctx.createGain();
        iGain.gain.setValueAtTime(Math.max(0.001, imp.gain * 0.7), iStart);
        iGain.gain.exponentialRampToValueAtTime(0.0001, iStart + iDur);
        iSrc.connect(iGain);
        iGain.connect(this.sfxGain);
        const iVoice = { osc: iSrc, gainNode: iGain, startAt: iStart, stopAt: iStart + iDur + 0.02, tag: `patch_imp_n:${patch.id}` };
        this._trackVoice(iVoice);
        iSrc.onended = () => this._releaseVoice(iVoice);
        try {
          iSrc.start(iStart);
          iSrc.stop(iVoice.stopAt);
        } catch (_err) {
          this._releaseVoice(iVoice);
          this.voicesLeakedPrevented++;
        }
      }
    }

    return true;
  }

  setVolumes({ masterVol, bgmVol, sfxVol, ambienceVol, cinematicsVol } = {}) {
    if (typeof masterVol === 'number') this.masterVol = Math.max(0, Math.min(1, masterVol));
    if (typeof bgmVol === 'number') this.bgmVol = Math.max(0, Math.min(1, bgmVol));
    if (typeof sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    if (typeof ambienceVol === 'number') this.ambienceVol = Math.max(0, Math.min(1, ambienceVol));
    if (typeof cinematicsVol === 'number') this.cinematicsVol = Math.max(0, Math.min(1, cinematicsVol));
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime || 0;
    const effectiveMaster = (this.muted || this.suspended) ? 0 : this.masterVol;
    if (this.masterGain?.gain?.setTargetAtTime) {
      this.masterGain.gain.setTargetAtTime(effectiveMaster, now, 0.015);
    }
    if (this.bgmGain?.gain?.setTargetAtTime) {
      this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : this.bgmVol * 0.25, now, 0.03);
    }
    if (this.sfxGain?.gain?.setTargetAtTime) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVol * 0.45, now, 0.015);
    }
    if (this.duckGain?.gain?.setTargetAtTime) {
      this.duckGain.gain.setTargetAtTime(this.muted ? 0 : this.duckLevel, now, 0.025);
    }
    if (this.reverbGain?.gain?.setTargetAtTime) {
      const wet = (this.reverbAvailable && this.reverbEnabled && !this.muted && !this.suspended) ? 0.14 : 0;
      this.reverbGain.gain.setTargetAtTime(wet, now, 0.04);
    }
  }

  setReverbEnabled(enabled = false) {
    this.reverbEnabled = Boolean(enabled) && this.reverbAvailable;
    this.applyVolumes();
    return this.reverbEnabled;
  }

  setCaptionsEnabled(enabled = false) {
    this.captionsEnabled = Boolean(enabled);
    return this.captionsEnabled;
  }

  setCaptionListener(fn = null) {
    this.captionListener = typeof fn === 'function' ? fn : null;
  }

  getRecentCaptions() {
    return this.recentCaptions.slice();
  }

  _emitCaption(type) {
    const text = AUDIO_EVENT_CAPTIONS[type];
    if (!text) return null;
    const entry = {
      type,
      text,
      atMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
    };
    if (!this.captionsEnabled) return null;
    this.recentCaptions.push(entry);
    if (this.recentCaptions.length > this.maxRecentCaptions) {
      this.recentCaptions.shift();
    }
    if (this.captionListener) {
      try { this.captionListener(entry); } catch (_err) { /* ignore UI caption callback error */ }
    }
    return entry;
  }

  duckBgm(level = 0.25, durationSec = 0.65) {
    const clamped = Math.max(0.02, Math.min(1.0, Number(level) || 0.25));
    this.duckLevel = clamped;
    if (this.duckRestoreTimer) {
      clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    this.applyVolumes();
    // durationSec === 0 holds the duck until restoreDuckNow() is called (used by Tier 2 Cinema Player)
    if (durationSec === 0) {
      return this.duckLevel;
    }
    const ms = Math.max(80, Math.min(4000, Math.round((Number(durationSec) || 0.65) * 1000)));
    if (typeof setTimeout === 'function') {
      this.duckRestoreTimer = setTimeout(() => {
        this.duckRestoreTimer = null;
        this.duckLevel = 1.0;
        this.applyVolumes();
      }, ms);
      if (this.duckRestoreTimer && typeof this.duckRestoreTimer.unref === 'function') {
        this.duckRestoreTimer.unref();
      }
    }
    return this.duckLevel;
  }

  setCinemaBgmDuck(ducked, level = 0.06) {
    if (ducked) {
      return this.duckBgm(level, 0);
    }
    return this.restoreDuckNow();
  }

  restoreDuckNow() {
    if (this.duckRestoreTimer) {
      clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    this.duckLevel = 1.0;
    this.applyVolumes();
    return this.duckLevel;
  }

  suspend() {
    if (this.suspended) return true;
    this.suspended = true;
    this.wasBgmPlayingBeforeSuspend = Boolean(this.bgmTimer);
    this.stopBgm();
    this.stopAllSfx();
    this.applyVolumes();
    if (this.ctx && typeof this.ctx.suspend === 'function' && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    return true;
  }

  resume() {
    if (!this.suspended) return false;
    this.suspended = false;
    if (this.ctx && typeof this.ctx.resume === 'function' && !this.muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.applyVolumes();
    if (this.wasBgmPlayingBeforeSuspend && !this.muted) {
      this.wasBgmPlayingBeforeSuspend = false;
      this.startBgm();
    }
    return true;
  }

  muteAll(nextMuted = true) {
    this.muted = Boolean(nextMuted);
    if (this.muted) {
      this.stopAllSfx();
      this.stopBgm();
      this.restoreDuckNow();
    }
    this.applyVolumes();
    return this.muted;
  }

  _trackVoice(voice) {
    if (!voice || this.scheduledVoices.has(voice)) return false;
    this.scheduledVoices.add(voice);
    this.activeVoices = this.scheduledVoices.size;
    if (this.activeVoices > this.peakVoices) this.peakVoices = this.activeVoices;
    return true;
  }

  _releaseVoice(voice) {
    if (!voice) return false;
    const hadVoice = this.scheduledVoices.delete(voice);
    if (hadVoice) {
      this.voicesReleased++;
    }
    this.activeVoices = this.scheduledVoices.size;
    try { voice.osc?.disconnect?.(); } catch (_err) { /* ignore disconnect error */ }
    try { voice.gainNode?.disconnect?.(); } catch (_err) { /* ignore disconnect error */ }
    return hadVoice;
  }

  _reapExpiredVoices(nowTime = null) {
    const now = nowTime !== null ? nowTime : (this.ctx?.currentTime || 0);
    let reaped = 0;
    for (const voice of Array.from(this.scheduledVoices)) {
      if (typeof voice.stopAt === 'number' && now > voice.stopAt + 0.05) {
        if (this._releaseVoice(voice)) {
          reaped++;
          this.voicesLeakedPrevented++;
        }
      }
    }
    return reaped;
  }

  stopAllSfx() {
    const now = this.ctx?.currentTime || 0;
    for (const voice of Array.from(this.scheduledVoices)) {
      try {
        voice.gainNode?.gain?.cancelScheduledValues?.(now);
        voice.gainNode?.gain?.setValueAtTime?.(0.0001, now);
      } catch (_err) {
        // Ignore gain cleanup error on stopped voice
      }
      try {
        voice.osc?.stop?.(now);
      } catch (_err) {
        // Ignore already-stopped oscillator
      }
      this._releaseVoice(voice);
    }
    this.scheduledVoices.clear();
    this.activeVoices = 0;
  }

  setCombatIntensity(phase2 = false, biomeIndex = 0) {
    this.phase2 = Boolean(phase2);
    this.biomeIndex = Math.max(0, Math.min(TERRAIN_MOTIFS_7.length - 1, biomeIndex || 0));
  }

  setCurrentBossIds(bossIds = []) {
    this.currentBossIds = Array.isArray(bossIds) ? bossIds.slice() : [];
  }

  getActiveBgmMotif() {
    // Exclusive Rule: Evil A-minor Banana Motif plays ONLY for Pip & Pop Wave 31
    if (this.currentBossIds.includes('pip') || this.currentBossIds.includes('pop')) {
      return {
        id: BANANA_MOTIF_ID,
        wave: 'sawtooth',
        notes: BANANA_MOTIF_FREQS,
        exclusiveTo: ['pip', 'pop'],
      };
    }
    for (let i = 0; i < this.currentBossIds.length; i++) {
      const id = this.currentBossIds[i];
      if (this.customBgmMotifs.has(id)) return this.customBgmMotifs.get(id);
      if (BOSS_MOTIFS_30[id]) return BOSS_MOTIFS_30[id];
    }
    const terrain = TERRAIN_MOTIFS_7[this.biomeIndex % TERRAIN_MOTIFS_7.length] || TERRAIN_MOTIFS_7[0];
    return { id: terrain.id, wave: 'triangle', notes: terrain.notes };
  }

  startBgm() {
    if (this.bgmTimer || typeof window === 'undefined' || this.muted || this.suspended) return;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.suspended || !this.ctx || this.ctx.state !== 'running' || this.bgmVol <= 0.01 || this.masterVol <= 0.01) return;
      const step = this.bgmStep++;
      const motif = this.getActiveBgmMotif();
      const notes = motif.notes;
      const p2Shift = this.phase2 ? (motif.phase2PitchMult || (step % 4 === 2 ? 1.5 : 1)) : 1;
      const note = notes[step % notes.length] * p2Shift;
      this._scheduleTone(0, note * 0.5, motif.wave || 'triangle', 0.22, 0.14, this.bgmGain);
      if (this.phase2 || step % 2 === 0) {
        const arp = notes[(step * 2 + 1) % notes.length] * (this.phase2 ? 2 : 1);
        this._scheduleTone(0, arp, 'sine', 0.14, 0.08, this.bgmGain);
      }
    }, 240);
  }

  stopBgm() {
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
  }

  _scheduleTone(delaySec = 0, freq = 440, type = 'sine', dur = 0.12, gainVal = 0.25, targetNode = null, endFreq = null, opts = {}) {
    if (this.muted || this.suspended || !this.ctx || this.ctx.state !== 'running') return null;
    const baseTime = this.ctx.currentTime || 0;
    this._reapExpiredVoices(baseTime);

    const priority = Boolean(opts?.priority);
    const hardCap = priority ? (this.maxVoices + this.priorityVoiceHeadroom) : this.maxVoices;
    if (this.activeVoices >= hardCap) return null;
    if (priority && this.activeVoices >= this.maxVoices) {
      this.priorityBypasses++;
    }

    const startAt = baseTime + Math.max(0, Number(delaySec) || 0);
    const safeDur = Math.max(0.02, Number(dur) || 0.12);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), startAt);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startAt + safeDur);
    }
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), startAt + Math.min(0.015, safeDur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + safeDur);

    osc.connect(g);
    g.connect(targetNode || this.sfxGain);
    if (this.reverbAvailable && this.reverbEnabled && this.reverbNode && targetNode !== this.bgmGain) {
      try { g.connect(this.reverbNode); } catch (_err) { /* ignore reverb send failure */ }
    }

    const voice = { osc, gainNode: g, startAt, stopAt: startAt + safeDur + 0.02, tag: opts?.tag || 'sfx' };
    this._trackVoice(voice);

    osc.onended = () => {
      this._releaseVoice(voice);
    };
    try {
      osc.start(startAt);
      osc.stop(voice.stopAt);
    } catch (_err) {
      this._releaseVoice(voice);
      this.voicesLeakedPrevented++;
      return null;
    }
    return voice;
  }

  _playTone(freq, type = 'sine', dur = 0.12, gainVal = 0.25, targetNode = null, endFreq = null, opts = {}) {
    return this._scheduleTone(0, freq, type, dur, gainVal, targetNode, endFreq, opts);
  }

  /**
   * Leak-safe replacement for legacy playFree(...) SFX paths:
   * guarantees voice registration and symmetric release even on errors.
   */
  playFree(tag, fn, opts = {}) {
    if (this.muted || this.suspended || !this.ctx || this.ctx.state !== 'running') return false;
    const priority = Boolean(opts?.priority || AUDIO_PRIORITY_EVENTS.has(tag));
    const throttleMs = Number(opts?.throttleMs ?? AUDIO_EVENT_THROTTLES_MS[tag] ?? 40);
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayedAt.get(tag);
    if (throttleMs > 0 && prev !== undefined && nowMs - prev < throttleMs) {
      this.throttledEvents++;
      return false;
    }
    const hardCap = priority ? (this.maxVoices + this.priorityVoiceHeadroom) : this.maxVoices;
    this._reapExpiredVoices(this.ctx.currentTime || 0);
    if (this.activeVoices >= hardCap) return false;
    this.lastPlayedAt.set(tag, nowMs);
    if (priority && this.activeVoices >= this.maxVoices) this.priorityBypasses++;

    const lease = { osc: null, gainNode: null, startAt: this.ctx.currentTime || 0, stopAt: (this.ctx.currentTime || 0) + 0.5, tag: tag || 'free' };
    this._trackVoice(lease);
    const endVoice = () => this._releaseVoice(lease);
    try {
      const result = typeof fn === 'function' ? fn(endVoice) : null;
      if (result !== 'ASYNC_END') {
        endVoice();
      }
      return true;
    } catch (_err) {
      endVoice();
      this.voicesLeakedPrevented++;
      return false;
    }
  }

  getTelemetry() {
    this._reapExpiredVoices(this.ctx?.currentTime || 0);
    return {
      motifCount: Object.keys(BOSS_MOTIFS_30).length,
      terrainMotifCount: TERRAIN_MOTIFS_7.length,
      foleyEventCount: FOLEY_EVENT_CATALOG.length,
      activeVoices: this.activeVoices,
      trackedVoices: this.scheduledVoices.size,
      peakVoices: this.peakVoices,
      voicesReleased: this.voicesReleased,
      voicesLeakedPrevented: this.voicesLeakedPrevented,
      throttledEvents: this.throttledEvents,
      priorityBypasses: this.priorityBypasses,
      muted: this.muted,
      suspended: this.suspended,
      duckLevel: this.duckLevel,
      compressorActive: Boolean(this.compressorNode),
      reverbAvailable: this.reverbAvailable,
      reverbEnabled: this.reverbEnabled,
      captionsEnabled: this.captionsEnabled,
      recentCaptionsCount: this.recentCaptions.length,
      activeMotifId: this.getActiveBgmMotif().id,
      fallbackPackNote: SECRET_PACK_AUDIO_FALLBACK_NOTE,
    };
  }

  getMemoryBytes() {
    const irBuf = this.reverbNode?.buffer;
    const irBufferBytes = irBuf ? irBuf.length * irBuf.numberOfChannels * 4 : 0;
    let noiseBufferBytes = 0;
    if (this.noiseBuffers) {
      for (const k of ['white', 'pink', 'metallic']) {
        const b = this.noiseBuffers[k];
        if (b && b.length) noiseBufferBytes += b.length * (b.numberOfChannels || 1) * 4;
      }
    }
    const customPatchCount = this.customSfxPatches ? (this.customSfxPatches.size || 0) : 0;
    const customMotifCount = this.customBgmMotifs ? (this.customBgmMotifs.size || 0) : 0;
    const customPatchBytes = customPatchCount * 512 + customMotifCount * 1024;
    return {
      irBufferBytes,
      noiseBufferBytes,
      customPatchBytes,
      totalBytes: irBufferBytes + noiseBufferBytes + customPatchBytes,
    };
  }

  getSnapshot() {
    return this.getTelemetry();
  }

  playEvent(type) {
    if (this.muted || this.suspended || !this.ctx || this.ctx.state !== 'running') return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const throttleMs = AUDIO_EVENT_THROTTLES_MS[type] ?? 40;
    const prev = this.lastPlayedAt.get(type);
    if (prev !== undefined && nowMs - prev < throttleMs) {
      this.throttledEvents++;
      return false;
    }
    this.lastPlayedAt.set(type, nowMs);
    const priority = AUDIO_PRIORITY_EVENTS.has(type);
    const pOpts = { priority, tag: type };

    switch (type) {
      case 'playerFire':
        this._scheduleTone(0, 340, 'triangle', 0.055, 0.1, null, 180, pOpts);
        break;
      case 'meleeSwing':
        this._scheduleTone(0, 290, 'triangle', 0.09, 0.2, null, 115, pOpts);
        break;
      case 'meleeHit':
        this._scheduleTone(0, 195, 'sawtooth', 0.075, 0.26, null, 75, pOpts);
        this._scheduleTone(0.015, 420, 'square', 0.05, 0.14, null, 210, pOpts);
        break;
      case 'parryBlock':
      case 'shieldReact':
        this._scheduleTone(0, 920, 'triangle', 0.11, 0.28, null, 1380, pOpts);
        this._scheduleTone(0.03, 1480, 'sine', 0.14, 0.22, null, 1960, pOpts);
        break;
      case 'ohkWarning':
        this.duckBgm(0.32, 0.62);
        this._scheduleTone(0, 520, 'sawtooth', 0.16, 0.28, null, 680, pOpts);
        this._scheduleTone(0.18, 680, 'sawtooth', 0.2, 0.3, null, 880, pOpts);
        break;
      case 'bossTelegraph':
        this.duckBgm(0.55, 0.42);
        this._scheduleTone(0, 440, 'triangle', 0.14, 0.24, null, 620, pOpts);
        this._scheduleTone(0.05, 620, 'sine', 0.11, 0.18, null, 740, pOpts);
        break;
      case 'bossWindup':
        this.duckBgm(0.62, 0.36);
        this._scheduleTone(0, 290, 'triangle', 0.14, 0.22, null, 415, pOpts);
        this._scheduleTone(0.06, 415, 'sine', 0.12, 0.16, null, 520, pOpts);
        break;
      case 'bossRoar':
        this.duckBgm(0.28, 0.75);
        this._scheduleTone(0, 140, 'sawtooth', 0.34, 0.32, null, 62, pOpts);
        this._scheduleTone(0.06, 98, 'triangle', 0.42, 0.26, null, 48, pOpts);
        break;
      case 'bossBark':
        this._scheduleTone(0, 185, 'sawtooth', 0.16, 0.2, null, 118, pOpts);
        this._scheduleTone(0.05, 132, 'triangle', 0.14, 0.14, null, 92, pOpts);
        break;
      case 'bossIdle':
        this._scheduleTone(0, 118, 'sine', 0.26, 0.09, null, 96, pOpts);
        break;
      case 'porkKingOink':
        this.duckBgm(0.35, 0.45);
        this._scheduleTone(0, 145, 'sawtooth', 0.14, 0.24, null, 210, pOpts);
        this._scheduleTone(0.15, 98, 'square', 0.11, 0.2, null, 72, pOpts);
        break;
      case 'jaminaLine':
        this.duckBgm(0.22, 0.9);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._scheduleTone(idx * 0.11, f, 'triangle', 0.28, 0.22, null, f * 1.01, pOpts);
        });
        break;
      case 'dropSpawn':
        this._scheduleTone(0, 620, 'sine', 0.11, 0.2, null, 930, pOpts);
        this._scheduleTone(0.07, 930, 'triangle', 0.14, 0.18, null, 1240, pOpts);
        break;
      case 'clink':
        this._scheduleTone(0, 1320, 'triangle', 0.06, 0.14, null, 1760, pOpts);
        break;
      case 'jump':
        this._scheduleTone(0, 240, 'sine', 0.1, 0.16, null, 520, pOpts);
        break;
      case 'dodge':
        this._scheduleTone(0, 280, 'sine', 0.09, 0.16, null, 620, pOpts);
        break;
      case 'uiHover':
        this._scheduleTone(0, 520, 'sine', 0.035, 0.06, null, 640, pOpts);
        break;
      case 'uiMove':
        this._scheduleTone(0, 440, 'triangle', 0.04, 0.08, null, 520, pOpts);
        break;
      case 'uiError':
        this._scheduleTone(0, 220, 'sawtooth', 0.09, 0.16, null, 155, pOpts);
        this._scheduleTone(0.08, 175, 'sawtooth', 0.1, 0.14, null, 120, pOpts);
        break;
      case 'uiConfirm':
        this._scheduleTone(0, 660, 'sine', 0.07, 0.18, null, 880, pOpts);
        break;
      case 'crit':
        this._scheduleTone(0, 680, 'sawtooth', 0.09, 0.18, null, 980, pOpts);
        break;
      case 'deadly':
        this._scheduleTone(0, 520, 'square', 0.14, 0.22, null, 1040, pOpts);
        this._scheduleTone(0, 780, 'triangle', 0.16, 0.18, null, 1560, pOpts);
        break;
      case 'dash':
        this._scheduleTone(0, 460, 'sine', 0.14, 0.22, null, 140, pOpts);
        break;
      case 'signature':
        this._scheduleTone(0, 310, 'sawtooth', 0.22, 0.26, null, 620, pOpts);
        break;
      case 'dropSkillEquip':
        this._scheduleTone(0, 523.25, 'triangle', 0.12, 0.24, null, 783.99, pOpts);
        break;
      case 'dropSkillFire':
        this._scheduleTone(0, 415.3, 'sawtooth', 0.08, 0.18, null, 698.46, pOpts);
        this._scheduleTone(0.025, 622.25, 'triangle', 0.09, 0.14, null, 932.33, pOpts);
        break;
      case 'dropSkillCombo':
        this.duckBgm(0.5, 0.45);
        this._scheduleTone(0, 523.25, 'triangle', 0.14, 0.22, null, 783.99, pOpts);
        this._scheduleTone(0.05, 659.25, 'sine', 0.16, 0.22, null, 1046.5, pOpts);
        this._scheduleTone(0.10, 783.99, 'triangle', 0.18, 0.20, null, 1318.51, pOpts);
        break;
      case 'elementalReaction':
        this.duckBgm(0.45, 0.45);
        this._scheduleTone(0, 392.0, 'sawtooth', 0.11, 0.24, null, 783.99, pOpts);
        this._scheduleTone(0.04, 587.33, 'square', 0.14, 0.18, null, 1174.66, pOpts);
        this._scheduleTone(0.09, 1046.5, 'sine', 0.18, 0.16, null, 1567.98, pOpts);
        break;
      case 'gemVendorRestock':
        this._scheduleTone(0, 659.25, 'triangle', 0.08, 0.18, null, 880.0, pOpts);
        this._scheduleTone(0.055, 880.0, 'sine', 0.12, 0.20, null, 1174.66, pOpts);
        break;
      case 'potion':
        this._scheduleTone(0, 440, 'sine', 0.14, 0.2, null, 880, pOpts);
        break;
      case 'playerHit':
        this._scheduleTone(0, 155, 'sawtooth', 0.2, 0.34, null, 58, pOpts);
        break;
      case 'phase2':
        this.duckBgm(0.22, 0.85);
        this._scheduleTone(0, 110, 'sawtooth', 0.45, 0.32, null, 220, pOpts);
        this._scheduleTone(0, 165, 'square', 0.4, 0.22, null, 330, pOpts);
        break;
      case 'bossKill':
        this.duckBgm(0.2, 0.9);
        this._scheduleTone(0, 220, 'triangle', 0.45, 0.35, null, 110, pOpts);
        this._scheduleTone(0, 440, 'sine', 0.5, 0.25, null, 660, pOpts);
        break;
      case 'secretSign':
      case 'secretFeather':
      case 'secretStone':
      case 'gatekeeperPortalArmed':
      case 'jaminaSecretUnlocked':
        this.duckBgm(0.3, 0.65);
        this._scheduleTone(0, 587.33, 'triangle', 0.22, 0.26, null, null, pOpts);
        this._scheduleTone(0.09, 880, 'sine', 0.3, 0.26, null, null, pOpts);
        break;
      case 'mythicDrop':
        this._scheduleTone(0, 587.33, 'sine', 0.22, 0.28, null, null, pOpts);
        this._scheduleTone(0.08, 880, 'sine', 0.35, 0.28, null, null, pOpts);
        break;
      case 'shopGold':
        this._scheduleTone(0, 987.77, 'sine', 0.08, 0.22, null, null, pOpts);
        this._scheduleTone(0.055, 1318.51, 'sine', 0.14, 0.22, null, null, pOpts);
        break;
      case 'victory':
        this.duckBgm(0.18, 1.0);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._scheduleTone(idx * 0.095, f, 'triangle', 0.28, 0.25, null, null, pOpts);
        });
        break;
      case 'defeat':
      case 'youDied':
        this.duckBgm(0.18, 1.0);
        [293.66, 261.63, 220, 174.61].forEach((f, idx) => {
          this._scheduleTone(idx * 0.12, f, 'sawtooth', 0.3, 0.22, null, null, pOpts);
        });
        break;
      case 'steelDraw':
        this._scheduleTone(0, 1480, 'sawtooth', 0.08, 0.14, null, 2860, pOpts);
        this._scheduleTone(0.03, 980, 'triangle', 0.16, 0.16, null, 420, pOpts);
        break;
      case 'bungeeSnap':
        this._scheduleTone(0, 190, 'sawtooth', 0.11, 0.24, null, 620, pOpts);
        this._scheduleTone(0.04, 580, 'sine', 0.14, 0.2, null, 180, pOpts);
        break;
      case 'cardFlick':
        this._scheduleTone(0, 920, 'triangle', 0.045, 0.14, null, 1520, pOpts);
        break;
      case 'iceFracture':
        this._scheduleTone(0, 1680, 'triangle', 0.09, 0.22, null, 740, pOpts);
        this._scheduleTone(0.02, 2420, 'sine', 0.12, 0.16, null, 1280, pOpts);
        this._scheduleTone(0.05, 880, 'square', 0.06, 0.1, null, 310, pOpts);
        break;
      case 'chainRattle':
      case 'hookLatch':
        this._scheduleTone(0, 420, 'square', 0.05, 0.18, null, 280, pOpts);
        this._scheduleTone(0.045, 620, 'triangle', 0.06, 0.16, null, 340, pOpts);
        this._scheduleTone(0.09, 260, 'sawtooth', 0.12, 0.24, null, 110, pOpts);
        break;
      case 'cannonBroadside':
        this.duckBgm(0.35, 0.45);
        this._scheduleTone(0, 130, 'sawtooth', 0.34, 0.36, null, 42, pOpts);
        this._scheduleTone(0.02, 90, 'triangle', 0.42, 0.3, null, 38, pOpts);
        break;
      case 'damageChunk':
        this._scheduleTone(0, 160, 'sawtooth', 0.14, 0.24, null, 64, pOpts);
        this._scheduleTone(0.02, 340, 'triangle', 0.08, 0.12, null, 120, pOpts);
        break;
      default:
        if (this.customSynthPatches.has(type)) {
          return this.playSynthPatch(type);
        }
        return false;
    }

    this._emitCaption(type);
    return true;
  }
}
