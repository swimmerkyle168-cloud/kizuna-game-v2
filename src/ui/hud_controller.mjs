/**
 * src/ui/hud_controller.mjs
 *
 * FL-10: Extracted pure/DOM-safe HUD formatting & canon enforcement module.
 * Enforces canonical player-facing character names (HAPPI, SAHRA) and prevents
 * internal legacy aliases (sev / sister_jamina) from leaking into visible HUD text.
 */

export const CANONICAL_DISPLAY_NAMES = Object.freeze({
  sev: 'HAPPI',
  happi: 'HAPPI',
  sevf: 'HEROINE', // Creator pending official name lock
  sister_jamina: 'SAHRA',
  jamina: 'SAHRA',
  sahra: 'SAHRA',
});

export function formatHeroDisplayName(heroId = 'sev', fallback = 'HAPPI') {
  const key = String(heroId || '').trim().toLowerCase();
  return CANONICAL_DISPLAY_NAMES[key] || fallback;
}

export function formatHeroFormHudLabel(heroId = 'sev', formId = 'base') {
  const name = formatHeroDisplayName(heroId);
  const cleanForm = String(formId || 'base').replace(/_/g, ' ').trim().toUpperCase();
  return `${name} · ${cleanForm || 'BASE'} FORM`;
}

export function sanitizeHudTextCanon(text = '') {
  if (typeof text !== 'string' || !text) return '';
  return text
    .replace(/\bto Sev\b/g, 'to Happi')
    .replace(/\bSEV\s*·/g, 'HAPPI ·')
    .replace(/\bSister Jamina\b/gi, 'Sister Sahra')
    .replace(/\bEXCEL_SLOT_TBD\b/g, 'SEALED');
}

export function applyHudSnapshot(doc, snapshot = {}) {
  if (!doc || typeof doc.getElementById !== 'function') return false;
  const heroLbl = doc.getElementById('hud-hero-label');
  if (heroLbl) {
    heroLbl.textContent = formatHeroFormHudLabel(snapshot.heroId, snapshot.formId);
  }
  const promptEl = doc.getElementById('hud-tutorial-prompt');
  if (promptEl && typeof snapshot.tutorialPrompt === 'string') {
    promptEl.textContent = sanitizeHudTextCanon(snapshot.tutorialPrompt);
  }
  return true;
}
