/**
 * KIZUNA Procedural WebAudio Engine & Adaptive BGM
 * Includes 21 Boss Motifs + 7 Terrain Motifs + Exclusive Evil A-Minor Banana Motif (Pip & Pop only).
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

export const TERRAIN_MOTIFS_7 = Object.freeze([
  { id: 'terrain_courtyard',   notes: [110, 130.81, 164.81, 196] },
  { id: 'terrain_catacombs',   notes: [98, 116.54, 146.83, 174.61] },
  { id: 'terrain_foundry',     notes: [123.47, 146.83, 185.0, 220] },
  { id: 'terrain_briar',       notes: [110, 146.83, 174.61, 220] },
  { id: 'terrain_sanctum',     notes: [130.81, 164.81, 196, 246.94] },
  { id: 'terrain_open_field',  notes: [146.83, 174.61, 220, 261.63] },
  { id: 'terrain_stormpeak',   notes: [110, 164.81, 207.65, 293.66] },
]);

export class KizunaAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.masterVol = 0.75;
    this.bgmVol = 0.38;
    this.sfxVol = 0.8;
    this.activeVoices = 0;
    this.maxVoices = 16;
    this.lastPlayedAt = new Map();
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.phase2 = false;
    this.biomeIndex = 0;
    this.currentBossIds = [];
  }

  unlock() {
    if (typeof window === 'undefined') return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!this.ctx) {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  setVolumes({ masterVol, bgmVol, sfxVol } = {}) {
    if (typeof masterVol === 'number') this.masterVol = Math.max(0, Math.min(1, masterVol));
    if (typeof bgmVol === 'number') this.bgmVol = Math.max(0, Math.min(1, bgmVol));
    if (typeof sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.masterVol, now, 0.02);
    this.bgmGain.gain.setTargetAtTime(this.bgmVol * 0.25, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.45, now, 0.02);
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
      if (BOSS_MOTIFS_21[id]) return BOSS_MOTIFS_21[id];
    }
    const terrain = TERRAIN_MOTIFS_7[this.biomeIndex % TERRAIN_MOTIFS_7.length] || TERRAIN_MOTIFS_7[0];
    return { id: terrain.id, wave: 'triangle', notes: terrain.notes };
  }

  startBgm() {
    if (this.bgmTimer || typeof window === 'undefined') return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.bgmVol <= 0.01 || this.masterVol <= 0.01) return;
      const step = this.bgmStep++;
      const motif = this.getActiveBgmMotif();
      const notes = motif.notes;
      const note = notes[step % notes.length] * (this.phase2 && step % 4 === 2 ? 1.5 : 1);
      this._playTone(note * 0.5, motif.wave || 'triangle', 0.22, 0.14, this.bgmGain);
      if (this.phase2 || step % 2 === 0) {
        const arp = notes[(step * 2 + 1) % notes.length] * (this.phase2 ? 2 : 1);
        this._playTone(arp, 'sine', 0.14, 0.08, this.bgmGain);
      }
    }, 240);
  }

  stopBgm() {
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
  }

  _playTone(freq, type = 'sine', dur = 0.12, gainVal = 0.25, targetNode = null, endFreq = null) {
    if (!this.ctx || this.ctx.state !== 'running' || this.activeVoices >= this.maxVoices) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(g);
    g.connect(targetNode || this.sfxGain);
    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      osc.disconnect();
      g.disconnect();
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playEvent(type) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    const prev = this.lastPlayedAt.get(type) || 0;
    if (nowMs - prev < 40) return;
    this.lastPlayedAt.set(type, nowMs);

    switch (type) {
      case 'graze': this._playTone(1180, 'sine', 0.08, 0.24, null, 1760); break;
      case 'playerFire': this._playTone(340, 'triangle', 0.055, 0.1, null, 180); break;
      case 'crit': this._playTone(680, 'sawtooth', 0.09, 0.18, null, 980); break;
      case 'deadly':
        this._playTone(520, 'square', 0.14, 0.22, null, 1040);
        this._playTone(780, 'triangle', 0.16, 0.18, null, 1560);
        break;
      case 'dash': this._playTone(460, 'sine', 0.14, 0.22, null, 140); break;
      case 'signature': this._playTone(310, 'sawtooth', 0.22, 0.26, null, 620); break;
      case 'dropSkillEquip':
        this._playTone(523.25, 'triangle', 0.12, 0.24, null, 783.99);
        break;
      case 'potion': this._playTone(440, 'sine', 0.14, 0.2, null, 880); break;
      case 'playerHit': this._playTone(155, 'sawtooth', 0.2, 0.34, null, 58); break;
      case 'phase2':
        this._playTone(110, 'sawtooth', 0.45, 0.32, null, 220);
        this._playTone(165, 'square', 0.4, 0.22, null, 330);
        break;
      case 'bossKill':
        this._playTone(220, 'triangle', 0.45, 0.35, null, 110);
        this._playTone(440, 'sine', 0.5, 0.25, null, 660);
        break;
      case 'secretSign':
      case 'secretFeather':
      case 'secretStone':
      case 'gatekeeperPortalArmed':
      case 'jaminaSecretUnlocked':
        this._playTone(587.33, 'triangle', 0.22, 0.26);
        setTimeout(() => this._playTone(880, 'sine', 0.3, 0.26), 90);
        break;
      case 'mythicDrop':
        this._playTone(587.33, 'sine', 0.22, 0.28);
        setTimeout(() => this._playTone(880, 'sine', 0.35, 0.28), 80);
        break;
      case 'shopGold':
        this._playTone(987.77, 'sine', 0.08, 0.22);
        setTimeout(() => this._playTone(1318.51, 'sine', 0.14, 0.22), 55);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => setTimeout(() => this._playTone(f, 'triangle', 0.28, 0.25), idx * 95));
        break;
      case 'defeat':
      case 'youDied':
        [293.66, 261.63, 220, 174.61].forEach((f, idx) => setTimeout(() => this._playTone(f, 'sawtooth', 0.3, 0.22), idx * 120));
        break;
      default: break;
    }
  }
}
