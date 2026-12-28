/**
 * @module gemini_video_analyzer
 * @ownership Layer 5 (Dev-Only) — Server-Side YouTube Video Reference Analyzer (`gemini-helium`).
 * @inputs Canonical YouTube reference entries + server `GEMINI_API_KEY`.
 * @outputs Structured JSON gameplay/telegraph observations atomically persisted under `pipeline/video_lab/`.
 * @invariants
 *   - NEVER fabricates timestamps or observations (`BLOCKED` / `API_KEY_REQUIRED` surfaced honestly).
 *   - Cache saves write to a unique sibling `.tmp` and swap via `fs.renameSync` to avoid corrupt JSON.
 *   - DO NOT expose `GEMINI_API_KEY` to browser clients or strip provenance fields from cached analyses.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export const VIDEO_CACHE_REL = path.join('pipeline', 'video_lab', 'gemini_youtube_analyses.json');
export const GEMINI_VIDEO_MODEL = 'gemini-helium';

export const CANONICAL_REFERENCE_VIDEOS = Object.freeze([
  {
    id: 'midway_of_madness_full',
    game: 'Dota 2 — Midway of Madness',
    title: "TOPSON's WTF BUILD BREAKS Dota 2's NEW PvE FINAL BOSS on HARDEST DIFFICULTY! – Midway of Madness",
    channel: 'hOlyhexOr',
    url: 'https://www.youtube.com/watch?v=s3lIbtPav8Q',
    startSec: 1,
    mode: 'full_run',
    focus: 'Full PvE run structure, chamber sequence, boss mechanics, Souvenirs/Antiques, shops, difficulty scaling, co-op recovery, Cogliacci final boss, T0-T7 attack timelines.',
    kizunaTargets: ['isoka', 'brinebeard', 'frost', 'ronin', 'pip_pop', 'campaign_pacing'],
  },
  {
    id: 'd2r_rotw_overview',
    game: 'Diablo II: Resurrected — Reign of the Warlock',
    title: 'Diablo 2 Resurrected: Reign of the Warlock Gameplay Overview',
    channel: 'GameSpot',
    url: 'https://www.youtube.com/watch?v=motj_X3Qaas',
    startSec: 1,
    mode: 'attack_study',
    focus: 'Flame Wave, Ring of Fire, Apocalypse, Miasma Bolt, Miasma Chain (elastic tether), Sigils, Blade Warp, Mirrored Blades, material combustion & readability.',
    kizunaTargets: ['fireball_meteor', 'isoka', 'frost', 'drop_skills', 'sigils'],
  },
  {
    id: 'som_every_boss',
    game: 'Secret of Mana (PS4 Remake)',
    title: 'Secret of Mana (PS4 Remake) - Every Boss',
    channel: 'The Bossthusiast',
    url: 'https://www.youtube.com/watch?v=xSgi9f6nWqU',
    startSec: 3,
    mode: 'attack_study',
    focus: 'Boss silhouettes, charge-state flashes, lunge/spell windup tells, top-layer projectile priority, contact & recovery pacing.',
    kizunaTargets: ['wobble', 'honeybear', 'ronin', 'frost', 'boss_silhouettes'],
  },
  {
    id: 'som_mana_beast',
    game: 'Secret of Mana (PS4 Remake)',
    title: 'Secret of Mana PS4 Remake - Final Boss',
    channel: 'The Bossthusiast',
    url: 'https://www.youtube.com/watch?v=UZE9hTxfdkw',
    startSec: 5,
    mode: 'attack_study',
    focus: 'Mana Beast cyclic distance fire-breath telegraph -> platform rush -> vulnerability window -> retreat loop and foreground/background separation.',
    kizunaTargets: ['fireball_meteor', 'nova', 'dragon_breath', 'phase_loop'],
  },
  {
    id: 'wow_midnight_raid',
    game: 'World of Warcraft',
    title: 'Xaryu is BLOWN AWAY by MIDNIGHT RAID!',
    channel: 'Xaryu',
    url: 'https://www.youtube.com/watch?v=EjHnsRKgtxw',
    startSec: 12,
    mode: 'attack_study',
    focus: 'Modern raid telegraph grammar: avoid swirlies, soak circles, directional cones/beams, overlap legibility under heavy VFX.',
    kizunaTargets: ['telegraph_grammar', 'nova', 'beam_corridors', 'multi_beat'],
  },
  {
    id: 'poe2_jamanra',
    game: 'Path of Exile 2',
    title: 'Jamanra The Abomination 【BOSS GUIDE】 Path of Exile 2 POE2',
    channel: 'TSouL22',
    url: 'https://www.youtube.com/watch?v=9qU6yR9FLNk',
    startSec: 1,
    mode: 'attack_study',
    focus: 'Hybrid posture + ground telegraphs, delayed lightning pylons, rolling tornadoes, electric orbs, desert storm safe-barrier cue, sword slams.',
    kizunaTargets: ['ronin', 'lightning', 'persistent_zones', 'brinebeard'],
  },
  {
    id: 'poe2_the_beast',
    game: 'Path of Exile 2',
    title: 'Duelist Vs The Beast | ACT 6 Final Boss | Path of Exile 2 (Poe2)',
    channel: 'The Keyboard Warrior',
    url: 'https://www.youtube.com/watch?v=K88FvazfEPE',
    startSec: 0,
    mode: 'attack_study',
    focus: 'Sweeping main/side beams with safe gaps, rectangular ground blast zones, erupting bone spikes, red-flash slam, projectile rings.',
    kizunaTargets: ['nova', 'meteor', 'beam_corridors', 'phase_escalation'],
  },
]);

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    videoSummary: { type: 'string' },
    observedDurationEstimate: { type: 'string' },
    visualClarityNotes: { type: 'string' },
    runStructure: {
      type: 'object',
      properties: {
        stageCountOrSequence: { type: 'string' },
        bossEncounters: { type: 'array', items: { type: 'string' } },
        itemsOrAugmentsObserved: { type: 'array', items: { type: 'string' } },
        difficultyAndRecoveryNotes: { type: 'string' },
        coopBehaviorNotes: { type: 'string' },
      },
      required: ['stageCountOrSequence', 'bossEncounters', 'itemsOrAugmentsObserved'],
    },
    observedAttacks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          attackName: { type: 'string' },
          attackClass: { type: 'string' },
          materialType: { type: 'string' },
          timestampStart: { type: 'string' },
          timestampEnd: { type: 'string' },
          t0Anticipation: { type: 'string' },
          t1Warning: { type: 'string' },
          t2Release: { type: 'string' },
          t3Travel: { type: 'string' },
          t4Contact: { type: 'string' },
          t5DamageInferred: { type: 'string' },
          t6Impact: { type: 'string' },
          t7Recovery: { type: 'string' },
          playerDodgeAction: { type: 'string' },
          visualCollisionNote: { type: 'string' },
          kizunaLesson: { type: 'string' },
        },
        required: ['attackName', 'attackClass', 'timestampStart', 'timestampEnd', 't0Anticipation', 't1Warning', 't2Release', 't3Travel', 't6Impact', 't7Recovery', 'kizunaLesson'],
      },
    },
  },
  required: ['videoSummary', 'observedDurationEstimate', 'visualClarityNotes', 'observedAttacks'],
};

let _aiClient = null;
function getGeminiClient() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!_aiClient) {
    _aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return _aiClient;
}

export function getCacheFilePath(rootDir) {
  return path.join(rootDir, VIDEO_CACHE_REL);
}

export function loadVideoAnalysisCache(rootDir) {
  const filePath = getCacheFilePath(rootDir);
  if (!fs.existsSync(filePath)) {
    return { updatedAt: null, model: GEMINI_VIDEO_MODEL, videos: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      updatedAt: parsed.updatedAt || null,
      model: parsed.model || GEMINI_VIDEO_MODEL,
      videos: parsed.videos && typeof parsed.videos === 'object' ? parsed.videos : {},
    };
  } catch {
    return { updatedAt: null, model: GEMINI_VIDEO_MODEL, videos: {} };
  }
}

export function saveVideoAnalysisCache(rootDir, cache) {
  const filePath = getCacheFilePath(rootDir);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  cache.updatedAt = new Date().toISOString();
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(cache, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try { fs.unlinkSync(tmpPath); } catch (_) {}
    throw err;
  }
  return filePath;
}

export function listReferenceVideosWithStatus(rootDir) {
  const cache = loadVideoAnalysisCache(rootDir);
  const apiKeyConfigured = Boolean(String(process.env.GEMINI_API_KEY || '').trim());
  return {
    apiKeyConfigured,
    model: GEMINI_VIDEO_MODEL,
    updatedAt: cache.updatedAt,
    videos: CANONICAL_REFERENCE_VIDEOS.map((ref) => {
      const entry = cache.videos[ref.id] || null;
      return {
        ...ref,
        status: entry?.status || (apiKeyConfigured ? 'READY_TO_ANALYZE' : 'API_KEY_REQUIRED'),
        analyzedAt: entry?.analyzedAt || null,
        error: entry?.error || null,
        analysis: entry?.analysis || null,
      };
    }),
  };
}

function buildAnalysisPrompt(ref) {
  const base = [
    `You are a senior combat-design and animation analyst inspecting the actual video "${ref.title}" from ${ref.game}.`,
    `Focus: ${ref.focus}`,
    'Rules:',
    '1. Report ONLY events you genuinely observe in the video with accurate mm:ss timestamps. Never invent timestamps.',
    '2. Distinguish clearly between visible warnings/impacts and inferred internal collision mechanics (video cannot show exact hidden hitboxes).',
    '3. Break down representative attacks across the 8-phase normalized timeline: T0 Anticipation, T1 Warning/Telegraph, T2 Release/Cast, T3 Travel, T4 Contact, T5 Damage (inferred from HP/hitstop/numbers), T6 Impact/Residue, T7 Recovery.',
    '4. Describe material appearance (fire turbulence, crystalline ice, branching lightning, elastic stretch, steel swing arc, stone debris) and silhouette readability.',
  ];
  if (ref.mode === 'full_run') {
    base.push('5. Because this is a Midway of Madness PvE run, also document stage sequence, bosses, Souvenirs/Antiques/items, shops, difficulty scaling, co-op behavior, deaths/revives, and final encounter.');
  }
  return base.join('\n');
}

export async function analyzeSingleReferenceVideo(rootDir, videoId) {
  const ref = CANONICAL_REFERENCE_VIDEOS.find((v) => v.id === videoId);
  if (!ref) {
    const err = new Error(`Unknown reference video id: ${videoId}`);
    err.statusCode = 404;
    err.code = 'UNKNOWN_VIDEO_ID';
    throw err;
  }

  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY is not configured in Settings > Secrets. Attach a Gemini API key to run server-side YouTube video analysis.');
    err.statusCode = 503;
    err.code = 'API_KEY_REQUIRED';
    throw err;
  }

  // Strictly one clean YouTube URL per request via Interactions API
  const interaction = await ai.interactions.create({
    model: GEMINI_VIDEO_MODEL,
    input: [
      { type: 'video', uri: ref.url },
      { type: 'text', text: buildAnalysisPrompt(ref) },
    ],
    system_instruction: 'Return factual, timestamped combat animation and telegraph breakdowns grounded exclusively in the provided video. Mark unseen internal hitbox numbers as inferred.',
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_RESPONSE_SCHEMA,
    },
    store: false,
  });

  const rawText = String(interaction.output_text || '').trim();
  if (!rawText) {
    const err = new Error(`Empty response returned for ${ref.id}`);
    err.statusCode = 502;
    err.code = 'EMPTY_MODEL_RESPONSE';
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error(`Model returned non-JSON analysis payload for ${ref.id}`);
    err.statusCode = 502;
    err.code = 'INVALID_JSON_RESPONSE';
    throw err;
  }

  const cache = loadVideoAnalysisCache(rootDir);
  cache.videos[ref.id] = {
    id: ref.id,
    url: ref.url,
    game: ref.game,
    title: ref.title,
    model: GEMINI_VIDEO_MODEL,
    status: 'GEMINI_VIDEO_ANALYZED',
    analyzedAt: new Date().toISOString(),
    error: null,
    analysis: parsed,
  };
  saveVideoAnalysisCache(rootDir, cache);
  return cache.videos[ref.id];
}

export async function analyzeAllReferenceVideos(rootDir) {
  const results = [];
  for (const ref of CANONICAL_REFERENCE_VIDEOS) {
    try {
      const res = await analyzeSingleReferenceVideo(rootDir, ref.id);
      results.push({ id: ref.id, ok: true, status: res.status, attacks: res.analysis?.observedAttacks?.length || 0 });
    } catch (err) {
      results.push({
        id: ref.id,
        ok: false,
        status: err.code === 'API_KEY_REQUIRED' ? 'API_KEY_REQUIRED' : 'ERROR',
        error: err.message,
      });
      if (err.code === 'API_KEY_REQUIRED') break;
    }
  }
  return results;
}
