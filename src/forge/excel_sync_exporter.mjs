/**
 * Reusable Engine — Dependency-Free Excel SpreadsheetML (.xls) & JSON Contract Sync Exporter
 *
 * Treats the upgraded Creator Sandbox + canonical attack specs as the authoritative master
 * (since no historical .xlsx exists in the workspace) and exports:
 *  1. Multi-sheet Excel-compatible SpreadsheetML XML (.xls) opening natively in Excel,
 *     Google Sheets, and LibreOffice Calc with zero external dependencies.
 *  2. Structured JSON Evolution Diff showing OLD_BASELINE vs SANDBOX_MASTER vs CANDIDATE_UPGRADE.
 */

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildCell(val) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return `<Cell><Data ss:Type="Number">${val}</Data></Cell>`;
  }
  return `<Cell><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`;
}

function buildWorksheetXml(sheetName, headers, rows) {
  const safeName = escapeXml(String(sheetName).slice(0, 31).replace(/[:\\/?*[\]]/g, '_'));
  const headerRow = `<Row>${headers.map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`).join('')}</Row>`;
  const bodyRows = rows.map((row) => `<Row>${row.map((cell) => buildCell(cell)).join('')}</Row>`).join('\n');
  return [
    `<Worksheet ss:Name="${safeName}">`,
    '<Table>',
    headerRow,
    bodyRows,
    '</Table>',
    '</Worksheet>',
  ].join('\n');
}

/**
 * Generates a valid multi-sheet Excel 2003 SpreadsheetML XML document (.xls).
 */
export function buildSpreadsheetMlWorkbook({ sheets = [], author = 'Unified Creator Engine' } = {}) {
  const sheetXml = sheets.map((s) => buildWorksheetXml(s.name, s.headers || [], s.rows || [])).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>${escapeXml(author)}</Author>
  <Created>${new Date().toISOString()}</Created>
  <Title>KIZUNA Sandbox Master Sync</Title>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#1F2937"/>
  </Style>
  <Style ss:ID="Header">
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#F3E5B5"/>
   <Interior ss:Color="#171A21" ss:Pattern="Solid"/>
  </Style>
 </Styles>
${sheetXml}
</Workbook>
`;
}

/**
 * Builds the standardized 3-sheet payload combining 210 boss attacks, 233 canonical items
 * (read-only, zero invented stats), and Before vs Candidate evolution diff rows.
 */
export function buildSandboxMasterSyncBundle({
  bossAttackSpecs = {},
  itemsCatalog = [],
  evolutionCandidates = [],
  verdictEntries = {},
} = {}) {
  const attackHeaders = [
    'BOSS_ID',
    'ATTACK_ID',
    'NAME',
    'ATTACK_CLASS',
    'RANGE_PX',
    'DUR_FRAMES',
    'LOCK_FRAMES',
    'FIRE_FRAMES',
    'SPEED',
    'RADIUS_OR_HALF_W',
    'MATERIAL_TAG',
    'AUTHORITY_SOURCE',
    'OLD_VALUE_NOTE',
    'CANDIDATE_STATUS',
    'CREATOR_COLD_TEST',
  ];

  const attackRows = [];
  const diffRecords = [];

  for (const [bossId, slots] of Object.entries(bossAttackSpecs || {})) {
    for (const [attackId, spec] of Object.entries(slots || {})) {
      const candidateMatch = evolutionCandidates.find(
        (c) => c.bossId === bossId && (c.attackId === attackId || String(c.attackId || '').includes(attackId))
      );
      const verdictInfo = candidateMatch ? (verdictEntries[candidateMatch.id] || {}) : {};
      const materialTag = candidateMatch?.material || inferMaterialTag(bossId, spec);
      const oldNote = 'Pre-upgrade Sandbox archive (sha256:faa23178...)';
      const candStatus = candidateMatch ? 'CANDIDATE_TOGGLE_READY' : 'RECOVERED_BASELINE';
      const creatorVerdict = verdictInfo.verdict || 'UNREVIEWED';

      attackRows.push([
        bossId,
        attackId,
        spec.name || `${bossId} ${attackId}`,
        spec.attackClass || spec.class || 'STANDARD',
        Number(spec.rangePx || 0),
        Number(spec.dur || 60),
        Number(spec.lock || 20),
        Number(spec.fire || 32),
        Number(spec.speed || spec.projSpeed || 0),
        Number(spec.aoeR || spec.halfW || spec.radius || 0),
        materialTag,
        'SANDBOX_MASTER_UNIFIED_ENGINE',
        oldNote,
        candStatus,
        creatorVerdict,
      ]);

      diffRecords.push({
        key: `${bossId}.${attackId}`,
        bossId,
        attackId,
        name: spec.name || `${bossId} ${attackId}`,
        attackClass: spec.attackClass || 'STANDARD',
        materialTag,
        rangePx: Number(spec.rangePx || 0),
        timing: { dur: Number(spec.dur || 60), lock: Number(spec.lock || 20), fire: Number(spec.fire || 32) },
        oldSource: 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html',
        recoveredMasterSource: 'KIZUNA_CREATOR_SANDBOX.html + src/game/boss_attack_catalog.mjs',
        candidateId: candidateMatch?.id || null,
        candidateSummary: candidateMatch?.candidateDesc || null,
        verdict: creatorVerdict,
        notes: verdictInfo.notes || '',
      });
    }
  }

  const itemHeaders = ['ITEM_ID', 'NAME', 'SLOT', 'RARITY', 'CATEGORY', 'DB_AUTHORITY'];
  const itemRows = (Array.isArray(itemsCatalog) ? itemsCatalog : []).map((it) => [
    it.id || '',
    it.name || '',
    it.slot || '',
    it.rarity || '',
    it.category || it.type || '',
    'LOCKED_kizuna_items_db_233.mjs (READ_ONLY)',
  ]);

  const diffHeaders = ['CANDIDATE_ID', 'CATEGORY', 'BOSS_ID', 'ATTACK_ID', 'TITLE', 'BEFORE_ORIGINAL', 'CANDIDATE_UPGRADE', 'VERDICT', 'NOTES'];
  const diffRows = (evolutionCandidates || []).map((c) => {
    const v = verdictEntries[c.id] || {};
    return [
      c.id,
      c.category,
      c.bossId,
      c.attackId,
      c.title,
      c.beforeDesc,
      c.candidateDesc,
      v.verdict || 'UNREVIEWED',
      v.notes || '',
    ];
  });

  const workbookXml = buildSpreadsheetMlWorkbook({
    sheets: [
      { name: 'BOSS_ATTACKS_210', headers: attackHeaders, rows: attackRows },
      { name: 'CANONICAL_ITEMS_233', headers: itemHeaders, rows: itemRows },
      { name: 'EVOLUTION_DIFF', headers: diffHeaders, rows: diffRows },
    ],
  });

  return {
    workbookXml,
    diffJson: {
      generatedAt: new Date().toISOString(),
      authorityNote: 'No historical .xlsx found; pre-upgrade KIZUNA_CREATOR_SANDBOX.html is the creative attack master, upgraded onto the unified 60Hz engine.',
      totalBossAttacks: attackRows.length,
      totalCanonicalItems: itemRows.length,
      totalEvolutionCandidates: diffRows.length,
      attacks: diffRecords,
    },
  };
}

function inferMaterialTag(bossId, spec) {
  const s = `${bossId} ${spec?.name || ''} ${spec?.element || ''}`.toLowerCase();
  if (s.includes('frost') || s.includes('ice') || s.includes('blizzard') || s.includes('glacier')) return 'ICE';
  if (s.includes('lina') || s.includes('fire') || s.includes('pyro') || s.includes('meteor') || s.includes('inferno')) return 'FIRE';
  if (s.includes('isoka') || s.includes('bungee') || s.includes('card')) return 'ELASTIC';
  if (s.includes('ronin') || s.includes('sword') || s.includes('slash') || s.includes('iaijutsu')) return 'STEEL';
  if (s.includes('brinebeard') || s.includes('anchor') || s.includes('hook') || s.includes('cannon')) return 'IRON_STONE';
  if (s.includes('volt') || s.includes('spark') || s.includes('lightning') || s.includes('storm')) return 'LIGHTNING';
  if (s.includes('void') || s.includes('shadow') || s.includes('lunar') || s.includes('moon')) return 'VOID';
  return 'STONE_METAL';
}

export function triggerBrowserDownload(filename, content, mimeType = 'application/vnd.ms-excel;charset=utf-8') {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
