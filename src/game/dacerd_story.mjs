/**
 * KIZUNA Dacer Story & Lore Codex (31 physical-narrative entries)
 * Strictly concise physical descriptions + typographic curly quotes + Dacer's gatekeeper truth.
 */

export function typographicQuotes(str) {
  return String(str || '')
    .replace(/(^|[\s(\[])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s(\[])'/g, '$1‘')
    .replace(/'/g, '’');
}

export const DACERD_STORY = Object.freeze([
  { wave: 1,  speaker: 'Dacer',  title: 'Outer Ash Threshold',   line: typographicQuotes('“Below the sinkhole, courtyard flagstones still bear Happi’s first landing scars—five Signs keep the deeper lock shut.”') },
  { wave: 2,  speaker: 'Frost',  title: 'Rime Sanctuary',        line: typographicQuotes('“Ice preserves what grief refuses to bury—memory crystallized like contraband amber. Step softly over her shelf.”') },
  { wave: 3,  speaker: 'Ronin',  title: 'Broken Scabbard',       line: typographicQuotes('“Forged steel remembers every oath broken before the outer bulkhead slammed shut.”') },
  { wave: 4,  speaker: 'Isoka',  title: 'First Sign — Echo',     line: typographicQuotes('“Sahra crossed this gallery wearing a tattered crimson ribbon; look beneath the mirror shard for the Sign of Echo.”') },
  { wave: 5,  speaker: 'Moonhowl', title: 'Howling Watch',       line: typographicQuotes('“Predators read scent in snow long after an echo fades. Adaptation is the only law down here.”') },
  { wave: 6,  speaker: 'Lina',   title: 'Twin-Dragon Hearth',    line: typographicQuotes('“She carried cinders in bare palms just to light Sahra’s descent down the iron stairwell.”') },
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
  { wave: 20, speaker: 'Librarian', title: 'Fourth Sign — Quill',line: typographicQuotes('“Pressed inside the banned ledger lies the Sign of Quill, inked with Sahra’s initials.”') },
  { wave: 21, speaker: 'Dacer',  title: 'Archive Steps',         line: typographicQuotes('“Rotation Two tightens every security ward behind us; watch for twin lanes where single bolts once flew.”') },
  { wave: 22, speaker: 'Brinebeard', title: 'Sunken Quay',        line: typographicQuotes('“Barnacles choke the anchor chain, yet his sea-shanty still rattles the soaked iron ribs.”') },
  { wave: 23, speaker: 'Leviathan', title: 'Trench Coil',        line: typographicQuotes('“Cold current warns two beats before the jaw breaches the black water.”') },
  { wave: 24, speaker: 'Thorn Djinn', title: 'Briar Lamp',       line: typographicQuotes('“Every bramble remembers the hand that pruned it—symbiosis written in sap and scar.”') },
  { wave: 25, speaker: 'Dacer',  title: 'Third Storm Stone',     line: typographicQuotes('“Canopy gold conceals the final Summoning Stone—three stones now answer the Storm.”') },
  { wave: 26, speaker: 'Sugarplum', title: 'Fifth Sign — Ribbon',line: typographicQuotes('“Frosted lace knots around the Sign of Ribbon. Five Signs now unseal Sora Gateguard.”') },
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
    entrance: typographicQuotes('“Five Signs gathered. Draw blade, Happi—prove you are ready for what Sora hid behind the mirror.”'),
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

export function formatLoreTooltipHtml(title, bodyLine) {
  return `<div style="font-style:italic;color:#c9a227;font-family:Georgia,serif">${typographicQuotes(title)}</div><div style="font-style:italic;color:#cbd5e1;font-size:11px;margin-top:3px">${typographicQuotes(bodyLine)}</div>`;
}
