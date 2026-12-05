/**
 * Banned claim language for medical and electrical copy. Shared by
 * scripts/audit-copy.mjs (source files) and scripts/check-dist.mjs (built pages,
 * which also catches copy that comes from src/data/*.json).
 */
export const BANNED_PHRASES = [
  { pattern: /FDA[\s-]approved/i, why: 'unsupported regulatory claim' },
  { pattern: /life[\s-]support/i, why: 'unsupported medical claim' },
  { pattern: /keep you breathing/i, why: 'unsupported medical claim' },
  { pattern: /safe for therapy/i, why: 'unsupported medical claim' },
  { pattern: /guaranteed overnight/i, why: 'unsupported runtime guarantee' },
  { pattern: /guarantee[sd]? (?:a )?(?:full|whole) night/i, why: 'unsupported runtime guarantee' },
  { pattern: /\bwe tested\b/i, why: 'first-person test claim the site cannot support' },
  { pattern: /\bwe ran\b/i, why: 'first-person test claim the site cannot support' },
  { pattern: /\bwe measured\b/i, why: 'first-person test claim the site cannot support' },
  { pattern: /\b(?:our|in our) (?:tests?|testing|lab)\b/i, why: 'first-person test claim the site cannot support' },
  { pattern: /\b(?:lab|hands-on)[\s-]tested\b/i, why: 'first-person test claim the site cannot support' },
  { pattern: /(?:a CPAP has no motor|no motor or compressor in this load|no motor start in a CPAP)/i, why: 'unsupported absence-of-inrush claim' },
  { pattern: /failure is harmless/i, why: 'unsafe therapy backup testing advice' },
  { pattern: /your sole remedy|formula in code wins/i, why: 'overbroad remedy or code-correctness claim' },
  {
    pattern: /whole[\s-]home backup(?!\s*(?:requires|needs))/i,
    why: 'bare whole-home claim without its transfer-switch requirement',
  },
];
