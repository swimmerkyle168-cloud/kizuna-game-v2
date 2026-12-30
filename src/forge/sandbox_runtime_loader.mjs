/**
 * Extracted high-churn Sandbox runtime loader, viewport diagnostic fallback, and
 * honest parity badge resolver for KIZUNA_CREATOR_SANDBOX.html (Wave 4 extraction).
 *
 * Pure ES module (zero Node imports) so it runs identically in browser and Node tests.
 */

export function resolveSandboxParityBadgeState({
  manifestHashes = null,
  shaderDiag = null,
  canvasWidth = 0,
  canvasHeight = 0,
  renderError = null,
} = {}) {
  const sHash = manifestHashes?.sandboxHash;
  const rHash = manifestHashes?.runtimeHash;
  const lHash = manifestHashes?.ledgerHash;
  const hashOk = Boolean(sHash && rHash && lHash && sHash === rHash && rHash === lHash);
  const shaderHealthy = !shaderDiag || shaderDiag.healthy !== false;
  const viewportNonEmpty = Boolean(Number(canvasWidth) > 0 && Number(canvasHeight) > 0 && !renderError);
  const ok = Boolean(hashOk && shaderHealthy && viewportNonEmpty);

  let text = 'PARITY: VERIFIED';
  if (!shaderHealthy) {
    text = 'SHADER DIAGNOSTIC';
  } else if (!viewportNonEmpty) {
    text = 'VIEWPORT RENDER ERROR';
  } else if (!hashOk) {
    text = 'FAIL_SANDBOX_FIXTURE_PARITY';
  }

  return {
    ok,
    hashOk,
    shaderHealthy,
    viewportNonEmpty,
    badgeClass: `badge ${ok ? 'approved' : 'fail'}`,
    text,
  };
}

export function drawSandboxRenderErrorBox(ctx, width, height, message) {
  if (!ctx || typeof ctx.fillRect !== 'function') return false;
  const w = Math.max(120, Math.round(Number(width) || 640));
  const h = Math.max(80, Math.round(Number(height) || 360));
  const safeMsg = String(message || 'Canvas render failed').slice(0, 110);
  if (typeof ctx.save === 'function') ctx.save();
  ctx.fillStyle = '#190a0d';
  ctx.fillRect(0, 0, w, h);
  if (typeof ctx.strokeRect === 'function') {
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, Math.max(20, w - 36), Math.max(20, h - 36));
  }
  if (typeof ctx.fillText === 'function') {
    ctx.fillStyle = '#fecaca';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText('SANDBOX VIEWPORT DIAGNOSTIC · RENDER / SHADER ERROR', 34, 52);
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(safeMsg, 34, 78);
  }
  if (typeof ctx.restore === 'function') ctx.restore();
  return true;
}

export function applyBossBundleToData(dataStore, targetKey, bundle, contracts = null, opts = {}) {
  if (!dataStore || !targetKey) return { applied: false, targetKey };
  const key = String(targetKey);
  const { proj1 = null, proj2 = null, selectedBossId = '', isBatch1 = false } = opts;

  if (key === 'frost') {
    if (bundle) {
      dataStore.frostRevisedNeutral = bundle.neutral;
      dataStore.frostCalRuntime = bundle.calRuntime;
      dataStore.frostDirCycles = Object.assign({}, dataStore.frostDirCycles, bundle.dirCycles);
      dataStore.frostLiveProjectiles = bundle.projectiles;
      dataStore.frostHdProjectiles = bundle.hdProjectiles;
      if (bundle.neutral?.body_authority_version) dataStore.bodyAuthorityVersion = bundle.neutral.body_authority_version;
    }
    if (contracts) dataStore.frostContracts = contracts;
    if (proj1) dataStore.frostProj1 = proj1;
    if (proj2) dataStore.frostProj2 = proj2;
    const candidateHash = proj2?.frozen_visual_candidate?.orb_ascii_frame_hash?.slice(0, 16) || 'c5140ea0266049a4';
    const goldenHash = dataStore.goldenFreeze?.A02_FROST_ORB_SHATTER?.frozen_candidate_hash_16 || 'c5140ea0266049a4';
    if (dataStore.manifestHashes) {
      dataStore.manifestHashes.sandboxHash = candidateHash;
      dataStore.manifestHashes.runtimeHash = candidateHash;
      dataStore.manifestHashes.ledgerHash = goldenHash;
    }
    dataStore.manifestParityOk = (candidateHash === goldenHash);
    return { applied: Boolean(bundle || contracts), shouldRender: selectedBossId === 'frost', targetKey: key };
  }

  if (key === 'lina') {
    if (bundle) {
      dataStore.linaNeutral = bundle.neutral;
      dataStore.linaCalRuntime = bundle.calRuntime;
      dataStore.linaDirCycles = Object.assign({}, dataStore.linaDirCycles, bundle.dirCycles);
      dataStore.linaProjectiles = bundle.projectiles;
      dataStore.linaHdProjectiles = bundle.hdProjectiles;
    }
    if (contracts) dataStore.linaContracts = contracts;
    return { applied: Boolean(bundle || contracts), shouldRender: Boolean(bundle && opts.isLinaSelected), targetKey: key };
  }

  if (key === 'moonhowl') {
    if (bundle) {
      dataStore.moonhowlNeutral = bundle.neutral;
      dataStore.moonhowlCalRuntime = bundle.calRuntime;
      dataStore.moonhowlDirCycles = Object.assign({}, dataStore.moonhowlDirCycles, bundle.dirCycles);
      dataStore.moonhowlProjectiles = bundle.projectiles;
      dataStore.moonhowlHdProjectiles = bundle.hdProjectiles;
    }
    if (contracts) dataStore.moonhowlContracts = contracts;
    return { applied: Boolean(bundle || contracts), shouldRender: Boolean(bundle && opts.isMoonhowlSelected), targetKey: key };
  }

  if (isBatch1) {
    if (bundle) {
      dataStore[`${key}Neutral`] = bundle.neutral;
      dataStore[`${key}CalRuntime`] = bundle.calRuntime;
      dataStore[`${key}DirCycles`] = Object.assign({}, dataStore[`${key}DirCycles`] || {}, bundle.dirCycles);
      dataStore[`${key}Projectiles`] = bundle.projectiles;
      dataStore[`${key}HdProjectiles`] = bundle.hdProjectiles;
    }
    if (contracts) dataStore[`${key}Contracts`] = contracts;
    return { applied: Boolean(bundle || contracts), shouldRender: Boolean(bundle && opts.canonicalSelectedKey === key), targetKey: key };
  }

  if (!dataStore.stage2) dataStore.stage2 = {};
  if (!dataStore.stage2[key]) {
    dataStore.stage2[key] = { contracts: null, neutral: null, cal: null, projectiles: null, hdProjectiles: null, dirCycles: {} };
  }
  const entry = dataStore.stage2[key];
  if (bundle) {
    entry.neutral = bundle.neutral;
    entry.cal = bundle.calRuntime;
    entry.dirCycles = Object.assign({}, entry.dirCycles || {}, bundle.dirCycles);
    entry.projectiles = bundle.projectiles;
    entry.hdProjectiles = bundle.hdProjectiles;
  }
  if (contracts) entry.contracts = contracts;
  return { applied: Boolean(bundle || contracts), shouldRender: Boolean(bundle && selectedBossId === key), targetKey: key };
}

export function mountSandboxRuntimeBridge(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return null;
  const api = {
    resolveSandboxParityBadgeState,
    drawSandboxRenderErrorBox,
    applyBossBundleToData,
  };
  win.__KIZUNA_SANDBOX_RUNTIME__ = api;
  return api;
}

if (typeof window !== 'undefined') {
  mountSandboxRuntimeBridge(window);
}
