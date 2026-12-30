/**
 * KIZUNA Dacer Story & Lore Codex (31 physical-narrative entries)
 * Strictly concise physical descriptions + typographic curly quotes + Dacer's gatekeeper truth.
 */

import { UNIVERSE_BIOME_BIBLE, getBiomeArtBible } from '../shared/universe_art_bible.mjs';

export function typographicQuotes(str) {
  return String(str || '')
    .replace(/(^|[\s(\[])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s(\[])'/g, '$1‘')
    .replace(/'/g, '’');
}

export const DACERD_STORY = Object.freeze([
  { wave: 1,  speaker: 'Dacer',  title: 'Outer Ash Threshold',   line: typographicQuotes('“Below the sinkhole, courtyard flagstones still bear Happi’s first landing scars—five Signs drift to different chambers on every climb, keeping the deeper lock shut.”') },
  { wave: 2,  speaker: 'Frost',  title: 'Rime Sanctuary',        line: typographicQuotes('“Ice preserves what grief refuses to bury—memory crystallized like contraband amber. Step softly over her shelf.”') },
  { wave: 3,  speaker: 'Ronin',  title: 'Broken Scabbard',       line: typographicQuotes('“Forged steel remembers every oath broken before the outer bulkhead slammed shut.”') },
  { wave: 4,  speaker: 'Isoka',  title: 'Hall of Mirrors',       line: typographicQuotes('“Sahra crossed this gallery and left her crimson ribbon knotted deliberately as a farewell—not torn in a struggle.”') },
  { wave: 5,  speaker: 'Moonhowl', title: 'Howling Watch',       line: typographicQuotes('“Predators read scent in snow long after an echo fades. Adaptation is the only law down here.”') },
  { wave: 6,  speaker: 'Lina',   title: 'Twin-Dragon Hearth',    line: typographicQuotes('“She carried cinders in bare palms to light Sahra’s descent—remembering that crimson ribbon knotted deliberately in farewell.”') },
  { wave: 7,  speaker: 'Wobble', title: 'Alchemical Vat',        line: typographicQuotes('“Half the Citadel’s synthetic reagents curdled when the vat-core split—stone and organism weeping as one.”') },
  { wave: 8,  speaker: 'Dacer',  title: 'Amber Hive',            line: typographicQuotes('“Do not mistake honey for mercy. The hive seals intruders inside living resin vaults.”') },
  { wave: 9,  speaker: 'Hornet', title: 'Stinger Vanguard',      line: typographicQuotes('“One venom-needle slows the pulse; weave cleanly inside the outer rim.”') },
  { wave: 10, speaker: 'Dacer',  title: 'First Storm Stone',     line: typographicQuotes('“A weathered thunder-stone hums between the chitin plates—three wake something ancient above the peaks.”') },
  { wave: 11, speaker: 'Scarab', title: 'Second Sign — Gate',    line: typographicQuotes('“Carved into the carapace lintel: the Sign of Gate awaits beside the heavy tread.”') },
  { wave: 12, speaker: 'Honeybear', title: 'Pantry Vault',       line: typographicQuotes('“Even tyrants hoard sweetness against a long winter—though what sleeps inside spoils first.”') },
  { wave: 13, speaker: 'Vespa',  title: 'Royal Sting',           line: typographicQuotes('“Her needle leaves no fog behind—watch the thorax coil before the biomechanical strike.”') },
  { wave: 14, speaker: 'Dacer',  title: 'Relic Foundry',         line: typographicQuotes('“Forge-hammers still strike cold wootz iron in the dark. None of it was hammered for living hands.”') },
  { wave: 15, speaker: 'Pork King', title: 'Banquet Hall',       line: typographicQuotes('“Gilded troughs overflow in this subterranean hall while the surface outside forgets why it built it.”') },
  { wave: 16, speaker: 'Gargantua', title: 'Third Sign — Petal', line: typographicQuotes('“Sentient boulders cradle a dried blossom—the Sign of Petal rests on the cold quarry floor.”') },
  { wave: 17, speaker: 'Conductor', title: 'Voltaic Pit',        line: typographicQuotes('“Raise your ear for the fourth bar; the brass solenoid discharges straight down the centerline.”') },
  { wave: 18, speaker: 'Dreadnought', title: 'Second Stone',     line: typographicQuotes('“Riveted hull-plating bound in dark sinew hides the second Summoning Stone inside its ballast.”') },
  { wave: 19, speaker: 'Indie',  title: 'Drafting Table',        line: typographicQuotes('“Blueprints stained with tea and lightning—does the Citadel mirror us, or remember something older?”') },
  { wave: 20, speaker: 'Librarian', title: 'The |DACERD| Ledger', line: typographicQuotes('“The |DACERD| rune carved into the banned ledger’s spine pulses warm—an echo in Dacer’s own voice beside Sahra’s inked margin.”') },
  { wave: 21, speaker: 'Dacer',  title: 'Archive Steps',         line: typographicQuotes('“Rotation Two tightens every security ward behind us; watch for twin lanes where single bolts once flew.”') },
  { wave: 22, speaker: 'Brinebeard', title: 'Sunken Quay',        line: typographicQuotes('“Barnacles choke the anchor chain, yet his sea-shanty still rattles the soaked iron ribs.”') },
  { wave: 23, speaker: 'Leviathan', title: 'Trench Coil',        line: typographicQuotes('“Cold current warns two beats before the jaw breaches the black water.”') },
  { wave: 24, speaker: 'Thorn Djinn', title: 'Briar Lamp',       line: typographicQuotes('“Every bramble remembers the hand that pruned it—symbiosis written in sap and scar.”') },
  { wave: 25, speaker: 'Dacer',  title: 'Third Storm Stone',     line: typographicQuotes('“Canopy gold conceals the final Summoning Stone—three stones now answer the Storm.”') },
  { wave: 26, speaker: 'Sugarplum', title: 'Frosted Parapet',     line: typographicQuotes('“Frosted lace chills the parapet. Gather all five shifting Signs on any climb to unseal the Sanctum Gatekeeper—separate from Sora’s watch.”') },
  { wave: 27, speaker: 'Hollow Warden', title: 'Tristram Summoning Stones', line: typographicQuotes('“Three iron stones hum off the beaten path—wake all three once per climb to summon the optional Hollow Warden while the true floor boss still waits.”') },
  { wave: 28, speaker: 'Sora',   title: 'Threshold Truth',       line: typographicQuotes('“I barred this Citadel not out of malice, Happi—Sahra stepped beyond the mirror on her own terms, choosing transformation over captivity.”') },
  { wave: 29, speaker: 'Starweaver', title: 'Astral Loom',       line: typographicQuotes('“Threads of scorched gold pull orbital vectors tighter across the sanctum—memory and machinery braided in void.”') },
  { wave: 30, speaker: 'Time Oracle', title: 'Sandless Glass',   line: typographicQuotes('“Escapement teeth grind past midnight—what we call time down here is only a lock cylinder turning.”') },
  { wave: 31, speaker: 'Pip & Pop', title: 'Twin Betrayal',      line: typographicQuotes('“Did you really think the curtain falls here? Catch us past the starfield!”') },
]);

export const MILESTONE_DIALOGUE_BEATS = Object.freeze({
  frost: {
    bossId: 'frost',
    motifId: 'frost_crystal',
    entrance: typographicQuotes('“Step softly across the rime shelf, Happi. Only unbroken poise leaves this sanctuary.”'),
    defeat: typographicQuotes('“The glacial crown cracks—and the mirror shard beneath it still remembers Sahra.”'),
  },
  ronin: {
    bossId: 'ronin',
    motifId: 'ronin_koto',
    entrance: typographicQuotes('“One oath kept in steel outweighs a thousand whispered at the gate.”'),
    defeat: typographicQuotes('“Sheathed at last. Carry my edge deeper than my resolve held.”'),
  },
  porkking: {
    bossId: 'porkking',
    motifId: 'boar_brass',
    entrance: typographicQuotes('“Feast hall gates are barred! Pay in iron or become the roast!”'),
    defeat: typographicQuotes('“The gilded cauldron cools; the pantry vault stands unsealed.”'),
  },
  hollowwarden: {
    bossId: 'hollowwarden',
    motifId: 'hollow_bell_vesper',
    entrance: typographicQuotes('“All three Summoning Stones ring together. Face the optional oath-keeper—the floor’s true master still awaits.”'),
    defeat: typographicQuotes('“The Bell of Ash falls silent. Return now to finish the scheduled boss of this chamber.”'),
  },
  gatekeeper: {
    bossId: 'gatekeeper',
    motifId: 'sanctum_seal_organ',
    entrance: typographicQuotes('“Five Signs gathered across the shifting chambers. Draw blade, Happi—the Sanctum Gatekeeper bars what lies behind the mirror.”'),
    defeat: typographicQuotes('“The Sanctum Seal parts. Sahra’s trail lies clear ahead.”'),
  },
  storm: {
    bossId: 'storm',
    motifId: 'skyfall_tempest',
    entrance: typographicQuotes('“Three thunderstones crack the sky above the peaks. Stand inside the eye or be swept away.”'),
    defeat: typographicQuotes('“The tempest kneels; the horizon steadies beneath your boots.”'),
  },
  pip_pop: {
    bossId: 'pip_pop',
    motifId: 'banana_evil_aminor',
    entrance: typographicQuotes('“Curtain up, twin act begins! Dodge the peel and catch our starfield tempo!”'),
    defeat: typographicQuotes('“Encore denied! The Citadel’s upper seal gives way to Ascension.”'),
  },
  ng_plus_crown: {
    bossId: 'ng_plus_crown',
    motifId: 'chronos_chime',
    entrance: typographicQuotes('“The sandless glass flips again—every secret stone, sign, and feather wakes anew in NG+.”'),
    defeat: typographicQuotes('“Ascended Crown claimed. The archives bow to a second reckoning.”'),
  },
});

export function getMilestoneBossDialogue(bossId, phase = 'entrance') {
  const entry = MILESTONE_DIALOGUE_BEATS[bossId] || null;
  if (!entry) return null;
  return {
    bossId: entry.bossId,
    motifId: entry.motifId,
    phase: phase === 'defeat' ? 'defeat' : 'entrance',
    line: phase === 'defeat' ? entry.defeat : entry.entrance,
  };
}

export function getDacerLoreForWave(wave = 1) {
  const exact = DACERD_STORY.find((d) => d.wave === wave);
  if (exact) return exact;
  let latest = DACERD_STORY[0];
  for (let i = 0; i < DACERD_STORY.length; i++) {
    if (DACERD_STORY[i].wave <= wave) latest = DACERD_STORY[i];
  }
  return latest;
}

export const REMATCH_STORY_BEATS = Object.freeze({
  frost: {
    speaker: 'Frost',
    title: 'Second Freeze — Rematch',
    line: typographicQuotes('“You shattered my outer crown once already—let us see if that warmth survives the deeper shelf.”'),
  },
  ronin: {
    speaker: 'Ronin',
    title: 'Second Oath — Rematch',
    line: typographicQuotes('“My scabbard still bears your notch from Rotation One. Draw steel; this time I yield no ground.”'),
  },
  moonhowl: {
    speaker: 'Moonhowl',
    title: 'Blood-Scent Memory — Rematch',
    line: typographicQuotes('“The pack remembers the blade that felled me upstairs—this hunt runs twice as cold.”'),
  },
  brinebeard: {
    speaker: 'Brinebeard',
    title: 'Rising Tide — Rematch',
    line: typographicQuotes('“Back again, deckhand? I salvaged twice the powder since you sank my first keel!”'),
  },
  thorndjinn: {
    speaker: 'Thorn Djinn',
    title: 'Second Bloom — Rematch',
    line: typographicQuotes('“Pruned once in the upper halls, my roots drank deeper—step carefully among the new thorns.”'),
  },
  dreadnot: {
    speaker: 'Dreadnought',
    title: 'Reforged Bulkhead — Rematch',
    line: typographicQuotes('“Plates bolted thicker since our last clash. No seam will split so easily a second time.”'),
  },
  conductor: {
    speaker: 'Conductor',
    title: 'Second Movement — Rematch',
    line: typographicQuotes('“You survived the first overture—now endure the encore at double voltage.”'),
  },
});

export const EQUIPPED_TAG_STORY_BEATS = Object.freeze({
  boss_relic: {
    speaker: 'Dacer',
    title: 'Citadel Trophy Resonance',
    line: typographicQuotes('“That boss relic hums against the flagstones—the Citadel’s wardens recognize their own fallen steel.”'),
  },
  ice: {
    speaker: 'Dacer',
    title: 'Rime-Tempered Edge',
    line: typographicQuotes('“Frost-forged steel answers the deeper cold cleanly—watch the crystalline fracture lines.”'),
  },
  fire: {
    speaker: 'Dacer',
    title: 'Cinder-Lit Advance',
    line: typographicQuotes('“Ember steel scorches through the damp vault air; Lina would nod at that flame.”'),
  },
  lightning: {
    speaker: 'Dacer',
    title: 'Voltaic Harmonics',
    line: typographicQuotes('“Your storm-charged edge arcs toward the brass sconces—keep moving through the discharge.”'),
  },
  void: {
    speaker: 'Dacer',
    title: 'Astral Fracture',
    line: typographicQuotes('“Void-etched iron bends the Citadel’s lantern light—even the mirror wards hesitate around it.”'),
  },
  poison: {
    speaker: 'Dacer',
    title: 'Alchemical Venom',
    line: typographicQuotes('“Reagent-slick steel eats straight through chitin and brass plating alike.”'),
  },
});

function formatBossDisplayName(bossId) {
  const clean = String(bossId || 'Guardian').replace(/^forge_/, '').replace(/_/g, ' ').trim();
  if (!clean) return 'Guardian';
  return clean.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

/**
 * Priority-ranked Conditional Story Beat Matcher:
 *   1. Rematch awareness (rotationTier === 2 when bossId already in defeatedHistory from Rotation 1)
 *   2. Live equipped item / element / boss-relic tags
 *   3. Rotation tier (1 vs 2) and floor depth (1..15 vs 16..30)
 *   4. Fallback DACERD_STORY wave beat
 */
export function selectStoryBeatForRun(context = {}) {
  const floor = Math.max(1, Math.min(31, Math.floor(Number(context.floor ?? context.wave ?? 1) || 1)));
  const rotationTier = Number(context.rotationTier) === 2 || floor >= 16 ? 2 : 1;
  const bossId = typeof context.bossId === 'string' ? context.bossId.trim() : '';
  const defeatedHistory = Array.isArray(context.defeatedHistory) ? context.defeatedHistory : [];
  const seenTriggers = new Set(Array.isArray(context.seenTriggers) ? context.seenTriggers : []);

  // Priority 1: Rematch awareness (Rotation 2 encounter with a boss defeated in Rotation 1)
  if (rotationTier === 2 && bossId) {
    const prevRot1 = defeatedHistory.find(
      (entry) => entry && entry.bossId === bossId && (Number(entry.rotationTier) === 1 || Number(entry.floor) <= 15)
    );
    if (prevRot1) {
      const custom = REMATCH_STORY_BEATS[bossId];
      const bossLabel = formatBossDisplayName(bossId);
      const prevWeapon = prevRot1.weaponType ? ` with that ${prevRot1.weaponType}` : '';
      return {
        priority: 1,
        reason: 'rematch',
        triggerId: `story:rematch:${bossId}:r2`,
        wave: floor,
        rotationTier,
        bossId,
        speaker: custom?.speaker || bossLabel,
        title: custom?.title || `${bossLabel} — Rotation II Rematch`,
        line: custom?.line || typographicQuotes(`“You felled me on Floor ${prevRot1.floor || 1}${prevWeapon}. Rotation Two grants no second mercy.”`),
      };
    }
  }

  // Priority 2: Live equipped item / element / boss-relic tags
  const equipped = context.equipped && typeof context.equipped === 'object' ? context.equipped : null;
  const equippedList = equipped ? [equipped.leftArm, equipped.rightArm, equipped.neck].filter(Boolean) : [];
  const explicitTags = Array.isArray(context.relicTags) ? context.relicTags : [];
  const hasBossRelic = Boolean(
    context.bossRelic ||
    explicitTags.some((t) => typeof t === 'string' && (t.includes('boss') || t.includes('relic'))) ||
    equippedList.some((it) => it && (it.rarity === 'Mythic' || it.rarity === 'Set' || it.rarity === 'Unique' || it.isBossRelic || String(it.id || '').includes('relic')))
  );
  if (hasBossRelic && !seenTriggers.has('story:tag:boss_relic')) {
    const beat = EQUIPPED_TAG_STORY_BEATS.boss_relic;
    return {
      priority: 2,
      reason: 'equipped_boss_relic',
      triggerId: 'story:tag:boss_relic',
      wave: floor,
      rotationTier,
      bossId,
      speaker: beat.speaker,
      title: beat.title,
      line: beat.line,
    };
  }
  const activeElement = String(
    context.element ||
    equipped?.leftArm?.element ||
    equipped?.rightArm?.element ||
    ''
  ).toLowerCase();
  if (activeElement && activeElement !== 'physical' && EQUIPPED_TAG_STORY_BEATS[activeElement]) {
    const trigId = `story:tag:elem:${activeElement}`;
    if (!seenTriggers.has(trigId) || context.forceTagBeat) {
      const beat = EQUIPPED_TAG_STORY_BEATS[activeElement];
      return {
        priority: 2,
        reason: 'equipped_element',
        triggerId: trigId,
        wave: floor,
        rotationTier,
        bossId,
        speaker: beat.speaker,
        title: beat.title,
        line: beat.line,
      };
    }
  }

  // Priority 3: Rotation tier (1 vs 2) and floor depth (1..15 vs 16..30)
  if (rotationTier === 2 && floor >= 16 && floor <= 30 && !seenTriggers.has(`story:rot2:depth:${floor}`)) {
    const baseWaveBeat = getDacerLoreForWave(floor);
    if (floor === 16) {
      return {
        priority: 3,
        reason: 'rotation_depth',
        triggerId: 'story:rot2:depth:16',
        wave: floor,
        rotationTier: 2,
        bossId,
        speaker: 'Dacer',
        title: 'Rotation II — Inner Sanctum',
        line: typographicQuotes('“Fifteen chambers cleared, Happi. Rotation Two doubles the Citadel’s wards—every familiar face returns sharper.”'),
      };
    }
    if (floor >= 26 && floor <= 30) {
      return {
        priority: 3,
        reason: 'rotation_depth',
        triggerId: `story:rot2:depth:${floor}`,
        wave: floor,
        rotationTier: 2,
        bossId,
        speaker: baseWaveBeat.speaker || 'Dacer',
        title: `${baseWaveBeat.title} (Deep Rotation II)`,
        line: baseWaveBeat.line,
      };
    }
  }

  // Priority 4: Fallback DACERD_STORY wave beat
  const fallback = getDacerLoreForWave(floor);
  return {
    priority: 4,
    reason: 'wave_fallback',
    triggerId: `story:wave:${fallback.wave}`,
    wave: fallback.wave,
    rotationTier,
    bossId,
    speaker: fallback.speaker,
    title: fallback.title,
    line: fallback.line,
  };
}

export const REALM_ARCHITECTURAL_LORE = Object.freeze(
  Object.fromEntries(
    Object.entries(UNIVERSE_BIOME_BIBLE).map(([id, entry]) => [
      id,
      Object.freeze({
        biomeId: entry.biomeId,
        sectTitle: entry.sectTitle,
        architecturalLineage: entry.architecturalLineage,
        culturalTraditions: entry.culturalTraditions,
        relicMaterials: entry.relicMaterials,
        nanoBananaTextureUrl: entry.nanoBananaTextureUrl,
        realmSubtitle: typographicQuotes(`"${entry.realmSubtitle}"`),
      }),
    ])
  )
);

export function getRealmArchitecturalLore(biomeId = 'obsidian_courtyard') {
  return REALM_ARCHITECTURAL_LORE[biomeId] || REALM_ARCHITECTURAL_LORE[getBiomeArtBible(biomeId).biomeId];
}

export function formatLoreTooltipHtml(title, bodyLine) {
  return `<div style="font-style:italic;color:#c9a227;font-family:Georgia,serif">${typographicQuotes(title)}</div><div style="font-style:italic;color:#cbd5e1;font-size:11px;margin-top:3px">${typographicQuotes(bodyLine)}</div>`;
}
