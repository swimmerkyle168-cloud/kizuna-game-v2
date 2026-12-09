import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const REPORTS_DIR = path.join(ROOT, 'reports', 'current');
fs.mkdirSync(REPORTS_DIR, { recursive: true });

function loadUmdModule(relPath) {
  const full = path.join(ROOT, relPath);
  const code = fs.readFileSync(full, 'utf8');
  const fn = new Function('window', code);
  fn(globalThis);
}

loadUmdModule('sandbox/debug/BoundsDebugRenderer.js');
loadUmdModule('sandbox/debug/CoverageDebugRenderer.js');
loadUmdModule('sandbox/debug/BossFixtureRegistry.js');

const BDBG = globalThis.KIZUNA_BOUNDS_DEBUG;
const CDBG = globalThis.KIZUNA_COVERAGE_DEBUG;
const REG = globalThis.KIZUNA_BOSS_REGISTRY;

REG.loadAllFromDiskSync(ROOT, { fs, path });

function sha256File(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function checkHtmlScriptsAndDefaults(relPath, expectations) {
  const full = path.join(ROOT, relPath);
  const html = fs.readFileSync(full, 'utf8');
  const scriptMatches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const inlineErrors = [];
  let inlineCount = 0;

  for (const m of scriptMatches) {
    const attrs = m[1] || '';
    const body = m[2] || '';
    if (/\bsrc\s*=/.test(attrs) || !body.trim()) continue;
    inlineCount++;
    try {
      new vm.Script(body, { filename: `${relPath}#script${inlineCount}` });
    } catch (err) {
      inlineErrors.push(err.message);
    }
  }

  const missingPatterns = [];
  for (const pat of expectations.requiredStrings || []) {
    if (!html.includes(pat)) missingPatterns.push(pat);
  }

  return {
    file: relPath,
    inlineScriptBlocks: inlineCount,
    syntaxErrors: inlineErrors,
    missingRequiredStrings: missingPatterns,
    pass: inlineErrors.length === 0 && missingPatterns.length === 0
  };
}

const LIVE_GAME_EXPECTED_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';
const liveGameSha = sha256File('KIZUNA_Complete_Edition.html');
const liveGameUntouched = liveGameSha === LIVE_GAME_EXPECTED_SHA;

const htmlChecks = [
  checkHtmlScriptsAndDefaults('ROSTER_REVIEW.html', {
    requiredStrings: [
      '/sandbox/debug/BoundsDebugRenderer.js',
      '/sandbox/debug/CoverageDebugRenderer.js',
      '/sandbox/debug/BossFixtureRegistry.js',
      'let boundsDebugOn = false;',
      'let coverageDebugOn = false;',
      'KIZUNA_BOSS_REGISTRY.evaluateBossFull'
    ]
  }),
  checkHtmlScriptsAndDefaults('FROST_PLAYABLE_25D_SANDBOX.html', {
    requiredStrings: [
      '/sandbox/debug/BoundsDebugRenderer.js',
      '/sandbox/debug/CoverageDebugRenderer.js',
      '/sandbox/debug/BossFixtureRegistry.js',
      '/models/export/frost_3d_attack_calibration_runtime.json',
      'showBounds: false',
      'showCoverage: false',
      'renderSharedFrostDebugOverlays'
    ]
  }),
  checkHtmlScriptsAndDefaults('FROST_PROJECTILE_SANDBOX.html', {
    requiredStrings: [
      '/sandbox/debug/BoundsDebugRenderer.js',
      '/sandbox/debug/CoverageDebugRenderer.js',
      '/sandbox/debug/BossFixtureRegistry.js',
      '/models/export/frost_3d_attack_calibration_runtime.json',
      '/models/export/frost_projectile_family1_runtime.json',
      'bounds: false',
      'coverage: false',
      'renderSharedBossBoundsOverlay'
    ]
  }),
  checkHtmlScriptsAndDefaults('KIZUNA_CREATOR_REVIEW_HUB.html', {
    requiredStrings: [
      '/ROSTER_REVIEW.html',
      '/reports/current/KIZUNA_BOSS_BOUNDS_REPORT.md',
      '/reports/current/KIZUNA_BOSS_COVERAGE_REPORT.md',
      '/UNIVERSAL_BOUNDS_DEBUG_PROOF_SHEET.png',
      '/UNIVERSAL_COVERAGE_DEBUG_PROOF_SHEET.png'
    ]
  })
];

// Confirm TEST_BROKEN_CLIPPED_MISSING is excluded from production roster list
const normalRoster = REG.listBosses();
const rosterWithTest = REG.listBosses({ includeTest: true });
const testIsolated = normalRoster.length === 25 &&
  !normalRoster.some((b) => b.id === 'TEST_BROKEN_CLIPPED_MISSING') &&
  rosterWithTest.some((b) => b.id === 'TEST_BROKEN_CLIPPED_MISSING' && b.testFlag === 'TEST_ONLY_DO_NOT_SHIP');

const crystalWardenAlias = REG.getBossMeta('crystalwarden');
const aliasPreserved = Boolean(
  crystalWardenAlias &&
  crystalWardenAlias.isAliasCheck &&
  crystalWardenAlias.regId === 'frost' &&
  crystalWardenAlias.aliasNote.includes('Frost')
);

const viewportFit = {
  canvasW: 1000,
  canvasH: 540,
  safeRect: { x: 16, y: 40, w: 968, h: 484 },
  fitMode: 'FIT FULL BODY',
  baseCellW: 8,
  baseCellH: 14
};

const viewportGameplay = {
  canvasW: 1000,
  canvasH: 540,
  safeRect: { x: 16, y: 40, w: 968, h: 484 },
  fitMode: 'GAMEPLAY SCALE',
  baseCellW: 8,
  baseCellH: 14
};

const boundsResults = [];
const coverageResults = [];

let totalBoundsChecks = 0;
let passedBoundsChecks = 0;
let totalMirrorChecks = 0;
let passedMirrorChecks = 0;
let totalLegacyNoFakeSockets = 0;

for (const boss of normalRoster) {
  let bossAllStatesDirsPass = true;
  const stateDirSummary = {};
  let canonicalOrigin = null;
  let activeBoundsSample = null;
  let bodyBoundsSample = null;
  let detachedCountSample = 0;

  for (const st of REG.STATES) {
    for (const dir of REG.DIRECTIONS) {
      totalBoundsChecks++;
      const resFit = REG.evaluateBossFull(boss.id, {
        state: st,
        dir,
        frameIdx: st === 'ATTACK' && boss.id === 'frost' ? 7 : 0,
        viewport: viewportFit
      });
      const resGame = REG.evaluateBossFull(boss.id, {
        state: st,
        dir,
        frameIdx: st === 'ATTACK' && boss.id === 'frost' ? 7 : 0,
        viewport: viewportGameplay
      });

      const ok = Boolean(
        resFit && resFit.boundsEval.pass && resFit.boundsEval.clippedCellCount === 0 &&
        resGame && resGame.boundsEval.pass && resGame.boundsEval.clippedCellCount === 0
      );
      if (ok) passedBoundsChecks++;
      else bossAllStatesDirsPass = false;

      if (st === 'NEUTRAL' && dir === 'S') {
        canonicalOrigin = resFit.normSpec.boundsOrigin;
        activeBoundsSample = resFit.normSpec.activeGlyphBounds;
        bodyBoundsSample = resFit.normSpec.physicalBodyBounds;
        detachedCountSample = resFit.normSpec.detachedObjects.length;
        if (boss.id !== 'frost' && !resFit.normSpec.hasExplicitSockets) {
          totalLegacyNoFakeSockets++;
        }
      }
      stateDirSummary[`${st}_${dir}`] = resFit.boundsEval.status;
    }
  }

  // Mirror symmetry & Y invariance check
  totalMirrorChecks++;
  const nat = REG.evaluateBossFull(boss.id, { state: 'NEUTRAL', dir: 'E', mirrorMode: 'NATIVE', viewport: viewportFit });
  const mir = REG.evaluateBossFull(boss.id, { state: 'NEUTRAL', dir: 'W', mirrorMode: 'CORRECTED_MIRROR', viewport: viewportFit });
  const ms = mir.normSpec.mirrorSymmetryReport || {};
  const mirrorPass = Boolean(
    ms.applied && ms.yPreserved && ms.widthPreserved && ms.anchorXSymmetric &&
    (boss.id !== 'frost' || ms.handedLabelsSwapped > 0) &&
    nat.normSpec.activeGlyphBounds.widthCells === mir.normSpec.activeGlyphBounds.widthCells
  );
  if (mirrorPass) passedMirrorChecks++;

  // Animation union >= single frame check
  const singleAtk = REG.evaluateBossFull(boss.id, { state: 'ATTACK', dir: 'S', frameIdx: 0, frameMode: 'CURRENT_FRAME', viewport: viewportFit });
  const unionAtk = REG.evaluateBossFull(boss.id, { state: 'ATTACK', dir: 'S', frameIdx: 0, frameMode: 'ALL_ANIMATIONS_UNION', viewport: viewportFit });
  const unionPass = unionAtk.normSpec.activeGlyphBounds.widthCells >= singleAtk.normSpec.activeGlyphBounds.widthCells &&
                    unionAtk.normSpec.activeGlyphBounds.heightCells >= singleAtk.normSpec.activeGlyphBounds.heightCells;

  // Coverage evaluation at NEUTRAL / S and ATTACK / S
  const covNeutral = REG.evaluateBossFull(boss.id, { state: 'NEUTRAL', dir: 'S', viewport: viewportFit });
  const covAttack = REG.evaluateBossFull(boss.id, { state: 'ATTACK', dir: 'S', frameIdx: boss.id === 'frost' ? 7 : 0, viewport: viewportFit });
  const covNorth = REG.evaluateBossFull(boss.id, { state: 'NEUTRAL', dir: 'N', viewport: viewportFit });

  const ce = covNeutral.coverageEval;
  boundsResults.push({
    bossId: boss.id,
    displayName: boss.name,
    archetype: boss.archetype,
    boundsOrigin: canonicalOrigin,
    gridSize: `${covNeutral.normSpec.gridCols}x${covNeutral.normSpec.gridRows}`,
    activeBoundsCells: `${activeBoundsSample.widthCells}x${activeBoundsSample.heightCells}`,
    bodyBoundsCells: `${bodyBoundsSample.widthCells}x${bodyBoundsSample.heightCells}`,
    detachedParts: detachedCountSample,
    hasExplicitSockets: covNeutral.normSpec.hasExplicitSockets,
    all56StateDirPass: bossAllStatesDirsPass,
    mirrorSymmetryPass: mirrorPass,
    unionBoundsPass: unionPass,
    sampleStatus: covNeutral.boundsEval.status,
    sampleMinMarginPx: covNeutral.boundsEval.margins.minMarginPx
  });

  coverageResults.push({
    bossId: boss.id,
    displayName: boss.name,
    archetype: boss.archetype,
    auditLevel: ce.auditLevel,
    overallVerdict: ce.overallVerdict,
    requiresCanonicalUpgrade: ce.requiresCanonicalUpgrade,
    coveragePct: ce.coveragePct,
    okElements: ce.okElements,
    requiredElements: ce.requiredElements,
    criticalFailCount: ce.criticalFailCount,
    attackCoveragePct: covAttack.coverageEval.coveragePct,
    northCoveragePct: covNorth.coverageEval.coveragePct,
    negativeSpacePreserved: (ce.negativeSpaceResults || []).filter((n) => n.status === 'PRESERVED').length,
    negativeSpaceTotal: (ce.negativeSpaceResults || []).length,
    repairTicketsCount: ce.repairTickets.length,
    authorityNote: ce.authorityNote
  });
}

// Negative Test Fixture Verification (TEST_BROKEN_CLIPPED_MISSING)
const brokenEval = REG.evaluateBossFull('TEST_BROKEN_CLIPPED_MISSING', {
  state: 'NEUTRAL',
  dir: 'S',
  viewport: {
    canvasW: 1000,
    canvasH: 540,
    safeRect: { x: 16, y: 40, w: 968, h: 484 },
    fitMode: 'GAMEPLAY SCALE',
    baseCellW: 8,
    baseCellH: 14,
    scaleMul: 1.55,
    worldX: 830,
    worldY: 548,
    allowOverflow: true
  }
});

const brokenBounds = brokenEval.boundsEval;
const brokenCov = brokenEval.coverageEval;
const brokenStatuses = new Set(brokenBounds.statuses || []);
const brokenElementStatuses = new Set(brokenCov.elementResults.map((e) => e.status));
const brokenNegCollapsed = (brokenCov.negativeSpaceResults || []).some((n) => n.status === 'COLLAPSED');

const negativeFixturePass = Boolean(
  !brokenBounds.pass &&
  brokenBounds.clippedCellCount > 0 &&
  brokenStatuses.has('FAIL_CLIPPED_TOP') &&
  brokenStatuses.has('FAIL_CLIPPED_BOTTOM') &&
  brokenStatuses.has('FAIL_CLIPPED_RIGHT') &&
  brokenCov.overallVerdict === 'FAIL_MISSING_OR_CLIPPED_ELEMENTS' &&
  brokenElementStatuses.has('COMPLETELY_MISSING') &&
  brokenElementStatuses.has('CLIPPED') &&
  brokenNegCollapsed &&
  brokenCov.repairTickets.length >= 4
);

const rootCauseAudit = [
  {
    file: 'ROSTER_REVIEW.html',
    originalProblem: 'Frost branched out via `if (b.id === "frost" && window.KIZUNA_FROST_FIXTURE_REGISTRY) { ... return; }` before bounds evaluation, while the remaining 24 bosses had zero bounds calculation, zero detached-part detection, and zero coverage inspection.',
    resolution: 'Refactored drawBossSprite() and controls to route ALL 25 bosses + TEST_BROKEN_CLIPPED_MISSING through shared KIZUNA_BOSS_REGISTRY, KIZUNA_BOUNDS_DEBUG, and KIZUNA_COVERAGE_DEBUG.'
  },
  {
    file: 'FROST_PLAYABLE_25D_SANDBOX.html',
    originalProblem: 'Hardcoded Frost-only anchor fractions (0.38, 0.94 / 0.5, 0.94) and custom inline anchor/margin drawing bypassed any reusable module.',
    resolution: 'Replaced inline anchor/box drawing with shared renderSharedFrostDebugOverlays() powered by KIZUNA_BOSS_REGISTRY + KIZUNA_BOUNDS_DEBUG + KIZUNA_COVERAGE_DEBUG, defaulting overlays strictly OFF.'
  },
  {
    file: 'FROST_PROJECTILE_SANDBOX.html',
    originalProblem: 'Hardcoded boss bounds placement (bw*0.46, bh*0.56) and isolated hitbox rectangles without shared manifest bounds or concept coverage.',
    resolution: 'Added shared renderSharedBossBoundsOverlay() with Bounds Off / Coverage Off toggles synced into Reset.'
  }
];

const allHtmlPass = htmlChecks.every((h) => h.pass);
const all25BoundsPass = passedBoundsChecks === totalBoundsChecks && totalBoundsChecks === 25 * 7 * 8;
const all25MirrorPass = passedMirrorChecks === totalMirrorChecks;
const all25UnionPass = boundsResults.every((r) => r.unionBoundsPass);

const boundsReport = {
  generatedAt: new Date().toISOString(),
  gateStatus: (liveGameUntouched && allHtmlPass && testIsolated && aliasPreserved && all25BoundsPass && all25MirrorPass && all25UnionPass && negativeFixturePass)
    ? 'PASS'
    : 'FAIL',
  liveGameProtected: {
    file: 'KIZUNA_Complete_Edition.html',
    expectedSha256: LIVE_GAME_EXPECTED_SHA,
    actualSha256: liveGameSha,
    untouched: liveGameUntouched
  },
  rootCauseAudit,
  summary: {
    registeredBosses: normalRoster.length,
    statesTestedPerBoss: REG.STATES.length,
    directionsTestedPerBoss: REG.DIRECTIONS.length,
    totalStateDirBoundsEvaluations: totalBoundsChecks,
    passedStateDirBoundsEvaluations: passedBoundsChecks,
    mirrorSymmetryPassed: `${passedMirrorChecks}/${totalMirrorChecks}`,
    animationUnionPassed: `${boundsResults.filter((r) => r.unionBoundsPass).length}/${normalRoster.length}`,
    legacyFixturesWithoutFakeSockets: `${totalLegacyNoFakeSockets}/24`,
    testBrokenFixtureIsolated: testIsolated,
    negativeBoundsTrapCaught: !brokenBounds.pass && brokenBounds.clippedCellCount > 0,
    crystalWardenAliasProtected: aliasPreserved,
    htmlIntegrityChecksPassed: allHtmlPass
  },
  htmlChecks,
  negativeTestFixture: {
    bossId: 'TEST_BROKEN_CLIPPED_MISSING',
    testFlag: 'TEST_ONLY_DO_NOT_SHIP',
    passTrapTriggered: !brokenBounds.pass,
    statuses: brokenBounds.statuses,
    clippedCellCount: brokenBounds.clippedCellCount,
    margins: brokenBounds.margins
  },
  bosses: boundsResults
};

const coverageReport = {
  generatedAt: boundsReport.generatedAt,
  gateStatus: boundsReport.gateStatus,
  summary: {
    registeredBosses: normalRoster.length,
    fullCanonicalAuthority: coverageResults.filter((r) => r.auditLevel === 'FULL_CANONICAL_AUTHORITY').length,
    dissectionVerifiedPending3d: coverageResults.filter((r) => r.auditLevel === 'DISSECTION_VERIFIED_PENDING_3D').length,
    repaired19ConceptAudit: coverageResults.filter((r) => r.auditLevel === 'REPAIRED_19_CONCEPT_AUDIT').length,
    partialCoverageAuditUpgradeRequired: coverageResults.filter((r) => r.auditLevel === 'PARTIAL_COVERAGE_AUDIT').length,
    testBrokenCoverageTrapCaught: negativeFixturePass
  },
  negativeTestFixture: {
    bossId: 'TEST_BROKEN_CLIPPED_MISSING',
    testFlag: 'TEST_ONLY_DO_NOT_SHIP',
    overallVerdict: brokenCov.overallVerdict,
    coveragePct: brokenCov.coveragePct,
    criticalFailCount: brokenCov.criticalFailCount,
    repairTickets: brokenCov.repairTickets,
    negativeSpaceResults: brokenCov.negativeSpaceResults
  },
  bosses: coverageResults
};

fs.writeFileSync(path.join(REPORTS_DIR, 'KIZUNA_BOSS_BOUNDS_REPORT.json'), JSON.stringify(boundsReport, null, 2));
fs.writeFileSync(path.join(REPORTS_DIR, 'KIZUNA_BOSS_COVERAGE_REPORT.json'), JSON.stringify(coverageReport, null, 2));

const boundsMdLines = [
  '# KIZUNA Universal Boss Bounds Audit Report',
  '',
  `- **Generated:** ${boundsReport.generatedAt}`,
  `- **Overall Gate Status:** **${boundsReport.gateStatus}**`,
  `- **Live Game Untouched (\`KIZUNA_Complete_Edition.html\`):** ${liveGameUntouched ? 'YES' : 'NO'} (\`${liveGameSha}\`)`,
  `- **Registered Bosses Audited:** ${normalRoster.length} × ${REG.STATES.length} states × ${REG.DIRECTIONS.length} directions = **${passedBoundsChecks} / ${totalBoundsChecks} PASS**`,
  `- **Mirror Symmetry & Handed-Label Swap:** ${passedMirrorChecks} / ${totalMirrorChecks} PASS`,
  `- **Legacy Fake Sockets Omitted:** ${totalLegacyNoFakeSockets} / 24 legacy fixtures verified (zero fabricated sockets)`,
  `- **\`crystalwarden\` Alias Guard:** ${aliasPreserved ? 'PASS (points strictly to Frost golden authority)' : 'FAIL'}`,
  `- **\`TEST_BROKEN_CLIPPED_MISSING\` Isolation & Failure Trap:** Isolated=${testIsolated} · Clipped Cells Caught=${brokenBounds.clippedCellCount} · Statuses=${brokenBounds.statuses.join(', ')}`,
  '',
  '## 1. Root-Cause Audit of Previous Frost-Only Coupling',
  '',
  '| Sandbox File | Previous Coupling Defect | Shared Module Resolution |',
  '|---|---|---|',
  ...rootCauseAudit.map((r) => `| \`${r.file}\` | ${r.originalProblem} | ${r.resolution} |`),
  '',
  '## 2. Per-Boss Universal Bounds Verification (25 Bosses)',
  '',
  '| Boss | Archetype | Bounds Origin | Grid | Active Cells | Body Cells | Detached | 56 State×Dir | Mirror | Union |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...boundsResults.map((b) =>
    `| ${b.displayName} (\`${b.bossId}\`) | ${b.archetype} | \`${b.boundsOrigin}\` | ${b.gridSize} | ${b.activeBoundsCells} | ${b.bodyBoundsCells} | ${b.detachedParts} | ${b.all56StateDirPass ? 'PASS (56/56)' : 'FAIL'} | ${b.mirrorSymmetryPass ? 'PASS' : 'FAIL'} | ${b.unionBoundsPass ? 'PASS' : 'FAIL'} |`
  ),
  ''
];
fs.writeFileSync(path.join(REPORTS_DIR, 'KIZUNA_BOSS_BOUNDS_REPORT.md'), boundsMdLines.join('\n'));

const covMdLines = [
  '# KIZUNA Universal Concept-Coverage Debug Report',
  '',
  `- **Generated:** ${coverageReport.generatedAt}`,
  `- **Overall Gate Status:** **${coverageReport.gateStatus}**`,
  `- **Full Canonical Authority:** ${coverageReport.summary.fullCanonicalAuthority} (Frost)`,
  `- **Dissection Verified (Pending 3D Build):** ${coverageReport.summary.dissectionVerifiedPending3d} (Lina Reverse — 36 layers separated)`,
  `- **Repaired 19 Concept Audit:** ${coverageReport.summary.repaired19ConceptAudit}`,
  `- **Partial Coverage Audit (Canonical Upgrade Queued):** ${coverageReport.summary.partialCoverageAuditUpgradeRequired}`,
  `- **\`TEST_BROKEN_CLIPPED_MISSING\` Coverage Failure Trap:** Verdict=\`${brokenCov.overallVerdict}\` · Coverage=${brokenCov.coveragePct}% · Critical Fails=${brokenCov.criticalFailCount} · Repair Tickets=${brokenCov.repairTickets.length}`,
  '',
  '## Per-Boss Concept Coverage Audit (25 Bosses)',
  '',
  '| Boss | Audit Level | Verdict | Coverage | North Cov | Neg-Space | Tickets | Canonical Upgrade? |',
  '|---|---|---|---|---|---|---|---|',
  ...coverageResults.map((c) =>
    `| ${c.displayName} (\`${c.bossId}\`) | \`${c.auditLevel}\` | \`${c.overallVerdict}\` | ${c.coveragePct}% (${c.okElements}/${c.requiredElements}) | ${c.northCoveragePct}% | ${c.negativeSpacePreserved}/${c.negativeSpaceTotal} | ${c.repairTicketsCount} | ${c.requiresCanonicalUpgrade ? 'YES' : 'NO (Locked)'} |`
  ),
  ''
];
fs.writeFileSync(path.join(REPORTS_DIR, 'KIZUNA_BOSS_COVERAGE_REPORT.md'), covMdLines.join('\n'));

console.log(JSON.stringify({
  gateStatus: boundsReport.gateStatus,
  liveGameUntouched,
  htmlChecks: htmlChecks.map((h) => ({ file: h.file, pass: h.pass, errors: h.syntaxErrors })),
  boundsSummary: boundsReport.summary,
  coverageSummary: coverageReport.summary,
  negativeFixturePass
}, null, 2));

if (boundsReport.gateStatus !== 'PASS') {
  process.exit(1);
}
