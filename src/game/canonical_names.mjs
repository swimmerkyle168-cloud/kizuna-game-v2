/**
 * KIZUNA Canonical Display-Name Mapper
 *
 * Creator-Approved Permanent Narrative & Display-Name Changes:
 *   - JAMINA -> SAHRA (companion / Sister Sahra)
 *   - SEV    -> HAPPI (male protagonist display name)
 *
 * Preservation Contract:
 *   - Internal IDs ('sev', 'sevf', 'hero_sev_base', 'sister_jamina',
 *     'jaminaFound', 'jaminaLine', .kpack sprite keys, sockets, LAN schemas,
 *     and protected SHA-256 assets) MUST remain unchanged to preserve compatibility.
 *   - SevF has NO invented canonical replacement here; audited separately for
 *     Creator naming review (pipeline/SEVF_NAME_AUDIT.md).
 */

export const CANONICAL_NAMES = Object.freeze({
  PROTAGONIST_MALE_ID: 'sev',
  PROTAGONIST_MALE: 'Happi',
  PROTAGONIST_MALE_UPPER: 'HAPPI',
  PROTAGONIST_MALE_ROLE: 'Citadel Vanguard',
  PROTAGONIST_MALE_TITLE: 'Happi · Citadel Vanguard',

  COMPANION_INTERNAL_KEY: 'sister_jamina',
  COMPANION: 'Sahra',
  COMPANION_TITLE: 'Sister Sahra',
  COMPANION_FEATHER_LABEL: 'Sahra Feather',
  COMPANION_RIBBON_LABEL: 'Sahra Ribbon',

  SEVF_INTERNAL_ID: 'sevf',
  SEVF_DISPLAY: 'SevF',
  SEVF_ROLE: 'Sanctum Blade',
  SEVF_TITLE: 'SevF · Sanctum Blade',
  SEVF_NAMING_STATUS: 'PENDING_CREATOR_NAMING_DECISION',
});

export const LEGACY_DEFAULT_NAME_MAP = Object.freeze({
  sev: CANONICAL_NAMES.PROTAGONIST_MALE,
  jamina: CANONICAL_NAMES.COMPANION,
});

export function getHeroDisplayName(heroBase = 'sev') {
  return heroBase === 'sevf' ? CANONICAL_NAMES.SEVF_DISPLAY : CANONICAL_NAMES.PROTAGONIST_MALE;
}

export function getHeroRoleLabel(heroBase = 'sev') {
  return heroBase === 'sevf' ? CANONICAL_NAMES.SEVF_TITLE : CANONICAL_NAMES.PROTAGONIST_MALE_TITLE;
}

export function migrateDefaultHeroName(rawName, heroBase = 'sev') {
  const clean = typeof rawName === 'string' ? rawName.trim().replace(/\s+/g, ' ').slice(0, 20) : '';
  if (!clean) return getHeroDisplayName(heroBase);
  if (heroBase !== 'sevf' && clean.toLowerCase() === 'sev') {
    return CANONICAL_NAMES.PROTAGONIST_MALE;
  }
  return clean;
}

export const DEFAULT_SISTER_NAME = CANONICAL_NAMES.COMPANION;
export const MAX_SISTER_NAME_LENGTH = 24;

export function normalizeSisterName(rawName) {
  if (typeof rawName !== 'string') return DEFAULT_SISTER_NAME;
  const cleaned = rawName
    .replace(/[\u0000-\u001f\u007f<>`]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, MAX_SISTER_NAME_LENGTH)
    .trim();
  if (!cleaned) return DEFAULT_SISTER_NAME;
  if (cleaned.toLowerCase() === 'jamina') return DEFAULT_SISTER_NAME;
  return cleaned;
}

export function mapDisplayNarrativeText(text) {
  if (typeof text !== 'string' || !text) return text || '';
  return text
    .replace(/\bJamina\b/g, CANONICAL_NAMES.COMPANION)
    .replace(/\bJAMINA\b/g, CANONICAL_NAMES.COMPANION.toUpperCase())
    .replace(/\bSev\b/g, CANONICAL_NAMES.PROTAGONIST_MALE)
    .replace(/\bSEV\b/g, CANONICAL_NAMES.PROTAGONIST_MALE_UPPER);
}

/**
 * Resolves dynamic dialogue variables ({{sisterName}}, {sisterName}, Sahra/SAHRA)
 * safely for plain-text rendering (ALWAYS render output with textContent or HTML escaping).
 */
export function resolveDialogueVariables(text, opts = {}) {
  if (typeof text !== 'string' || !text) return '';
  const sister = normalizeSisterName(opts.sisterName);
  const sisterUpper = sister.toUpperCase();
  const hero = typeof opts.heroName === 'string' && opts.heroName.trim()
    ? opts.heroName.replace(/[\u0000-\u001f\u007f<>`]/g, '').trim().slice(0, 20)
    : null;

  let out = mapDisplayNarrativeText(text)
    .replace(/\{\{\s*sisterName\s*\}\}|\{\s*sisterName\s*\}/g, sister)
    .replace(/\bSahra\b/g, sister)
    .replace(/\bSAHRA\b/g, sisterUpper);

  if (hero && hero !== CANONICAL_NAMES.PROTAGONIST_MALE) {
    out = out
      .replace(/\{\{\s*heroName\s*\}\}|\{\s*heroName\s*\}/g, hero)
      .replace(/\bHappi\b/g, hero)
      .replace(/\bHAPPI\b/g, hero.toUpperCase());
  } else {
    out = out.replace(/\{\{\s*heroName\s*\}\}|\{\s*heroName\s*\}/g, CANONICAL_NAMES.PROTAGONIST_MALE);
  }
  return out;
}


