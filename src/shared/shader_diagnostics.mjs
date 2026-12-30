/**
 * KIZUNA / Anvil2D — Shared WebGL Shader Failure Diagnostics, Validation & Banner Sync
 *
 * Extracted from webgl_ascii_shader.mjs (Wave 5 maintainability slice) so
 * shader failure safety across /play, /sandbox, and /forge is independently
 * testable without loading Three.js or shader string tables.
 *
 * Zero imports from /game, /forge, /engine, or three.
 */

let _rendererIdSeq = 0;
const _shaderErrorsByRenderer = new Map();
const _shaderDiagSubscribers = new Set();
let _lastShaderDiagError = null;
let _shaderDiagUpdatedAt = 0;

export function nextShaderRendererId(prefix = 'webgl_ascii') {
  return `${String(prefix || 'webgl_ascii')}_${++_rendererIdSeq}`;
}

function _publishShaderDiagnostics() {
  const snapshot = getGlobalShaderDiagnostics();
  if (typeof globalThis !== 'undefined') {
    globalThis.__KIZUNA_SHADER_DIAG__ = snapshot;
  }
  for (const cb of _shaderDiagSubscribers) {
    try { cb(snapshot); } catch (_) {}
  }
  if (typeof document !== 'undefined') {
    syncShaderDiagnosticBanner(document);
  }
  return snapshot;
}

export function getGlobalShaderDiagnostics() {
  const errors = Array.from(_shaderErrorsByRenderer.values());
  return {
    healthy: errors.length === 0,
    errorCount: errors.length,
    lastError: errors.length > 0 ? errors[errors.length - 1] : _lastShaderDiagError,
    errors,
    updatedAt: _shaderDiagUpdatedAt,
  };
}

export function subscribeShaderDiagnostics(callback) {
  if (typeof callback !== 'function') return () => {};
  _shaderDiagSubscribers.add(callback);
  return () => _shaderDiagSubscribers.delete(callback);
}

export function formatShaderErrorReport(info = {}) {
  const timestamp = Number(info.timestamp) || Date.now();
  const stage = String(info.stage || 'shader');
  const label = String(info.label || 'post_ascii');
  const rendererId = String(info.rendererId || 'webgl_ascii');
  const vertexLog = String(info.vertexLog || '').trim();
  const fragmentLog = String(info.fragmentLog || '').trim();
  const programLog = String(info.programLog || '').trim();
  const rawParts = [fragmentLog, vertexLog, programLog, String(info.message || '')].filter(Boolean);
  const message = rawParts[0] || `WebGL ${stage} error in ${label}`;
  return {
    ok: false,
    rendererId,
    stage,
    label,
    vertexLog,
    fragmentLog,
    programLog,
    message: message.slice(0, 400),
    preservedLastGood: Boolean(info.preservedLastGood),
    fallbackMode: String(info.fallbackMode || 'none'),
    timestamp,
  };
}

export function reportShaderFailure(info = {}) {
  const report = formatShaderErrorReport(info);
  _shaderErrorsByRenderer.set(report.rendererId, report);
  _lastShaderDiagError = report;
  _shaderDiagUpdatedAt = report.timestamp;
  return _publishShaderDiagnostics();
}

export function clearShaderFailure(rendererId) {
  if (!rendererId) return getGlobalShaderDiagnostics();
  if (_shaderErrorsByRenderer.delete(String(rendererId))) {
    _shaderDiagUpdatedAt = Date.now();
    if (_shaderErrorsByRenderer.size === 0) {
      _lastShaderDiagError = null;
    }
    return _publishShaderDiagnostics();
  }
  return getGlobalShaderDiagnostics();
}

export function validateGlslProgram(gl, vertexShaderSrc, fragmentShaderSrc, label = 'shader') {
  if (!gl || typeof gl.createShader !== 'function' || typeof gl.createProgram !== 'function') {
    return {
      ok: false,
      stage: 'context',
      label,
      vertexLog: '',
      fragmentLog: '',
      programLog: '',
      message: 'WebGL context unavailable for shader compilation',
    };
  }
  let vShader = null;
  let fShader = null;
  let program = null;
  try {
    vShader = gl.createShader(gl.VERTEX_SHADER);
    if (!vShader) {
      return { ok: false, stage: 'vertex_alloc', label, vertexLog: '', fragmentLog: '', programLog: '', message: 'Failed to allocate vertex shader' };
    }
    gl.shaderSource(vShader, String(vertexShaderSrc || ''));
    gl.compileShader(vShader);
    const vOk = Boolean(gl.getShaderParameter(vShader, gl.COMPILE_STATUS));
    const vLog = String(gl.getShaderInfoLog(vShader) || '').trim();
    if (!vOk) {
      return {
        ok: false,
        stage: 'vertex_compile',
        label,
        vertexLog: vLog,
        fragmentLog: '',
        programLog: '',
        message: vLog || `Vertex shader compile failed (${label})`,
      };
    }

    fShader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!fShader) {
      return { ok: false, stage: 'fragment_alloc', label, vertexLog: vLog, fragmentLog: '', programLog: '', message: 'Failed to allocate fragment shader' };
    }
    gl.shaderSource(fShader, String(fragmentShaderSrc || ''));
    gl.compileShader(fShader);
    const fOk = Boolean(gl.getShaderParameter(fShader, gl.COMPILE_STATUS));
    const fLog = String(gl.getShaderInfoLog(fShader) || '').trim();
    if (!fOk) {
      return {
        ok: false,
        stage: 'fragment_compile',
        label,
        vertexLog: vLog,
        fragmentLog: fLog,
        programLog: '',
        message: fLog || `Fragment shader compile failed (${label})`,
      };
    }

    program = gl.createProgram();
    if (!program) {
      return { ok: false, stage: 'program_alloc', label, vertexLog: vLog, fragmentLog: fLog, programLog: '', message: 'Failed to allocate WebGL program' };
    }
    gl.attachShader(program, vShader);
    gl.attachShader(program, fShader);
    gl.linkProgram(program);
    const pOk = Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
    const pLog = String(gl.getProgramInfoLog(program) || '').trim();
    if (!pOk) {
      return {
        ok: false,
        stage: 'program_link',
        label,
        vertexLog: vLog,
        fragmentLog: fLog,
        programLog: pLog,
        message: pLog || `Shader program link failed (${label})`,
      };
    }
    return { ok: true, label, vertexLog: vLog, fragmentLog: fLog, programLog: pLog };
  } catch (err) {
    return {
      ok: false,
      stage: 'exception',
      label,
      vertexLog: '',
      fragmentLog: '',
      programLog: '',
      message: String(err?.message || err || 'Unknown GLSL validation error'),
    };
  } finally {
    try { if (program) gl.deleteProgram(program); } catch (_) {}
    try { if (vShader) gl.deleteShader(vShader); } catch (_) {}
    try { if (fShader) gl.deleteShader(fShader); } catch (_) {}
  }
}

export function syncShaderDiagnosticBanner(doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc || typeof doc.getElementById !== 'function' || !doc.body) return null;
  const diag = getGlobalShaderDiagnostics();
  let banner = doc.getElementById('kizuna-shader-diag-banner');
  if (diag.healthy) {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    return null;
  }
  const err = diag.lastError || {};
  if (!banner) {
    banner = doc.createElement('div');
    banner.id = 'kizuna-shader-diag-banner';
    banner.setAttribute('role', 'alert');
    banner.style.cssText = [
      'position:fixed',
      'top:8px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:999999',
      'max-width:min(820px,94vw)',
      'background:rgba(36,8,12,0.95)',
      'border:1px solid #f87171',
      'border-radius:6px',
      'padding:8px 12px',
      'color:#fee2e2',
      'font:600 11px/1.4 "JetBrains Mono",ui-monospace,monospace',
      'box-shadow:0 8px 28px rgba(0,0,0,0.6)',
      'display:flex',
      'align-items:center',
      'gap:10px',
    ].join(';');
    doc.body.appendChild(banner);
  }
  if (banner.dataset.dismissed === '1' && banner.dataset.lastErrorTs === String(err.timestamp || '')) {
    return banner;
  }
  banner.style.display = 'flex';
  banner.dataset.dismissed = '0';
  banner.dataset.shaderError = 'true';
  banner.dataset.rendererId = String(err.rendererId || '');
  banner.dataset.lastErrorTs = String(err.timestamp || '');
  banner.textContent = '';

  const textWrap = doc.createElement('div');
  textWrap.style.cssText = 'flex:1 1 auto;min-width:0;word-break:break-word;';
  const recovery = err.preservedLastGood
    ? 'LAST WORKING SHADER PRESERVED'
    : `FALLBACK ACTIVE (${String(err.fallbackMode || 'safe_2d').toUpperCase()})`;
  const titleEl = doc.createElement('div');
  titleEl.style.cssText = 'color:#fca5a5;font-weight:800;letter-spacing:0.04em;';
  titleEl.textContent = `WEBGL SHADER DIAGNOSTIC · ${String(err.rendererId || 'renderer').toUpperCase()} · ${String(err.stage || 'compile').toUpperCase()} · ${recovery}`;
  const msgEl = doc.createElement('div');
  msgEl.style.cssText = 'color:#fecaca;font-weight:500;margin-top:2px;';
  msgEl.textContent = String(err.message || 'Shader compilation failed');
  textWrap.appendChild(titleEl);
  textWrap.appendChild(msgEl);

  const dismissBtn = doc.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.textContent = 'Dismiss';
  dismissBtn.style.cssText = 'background:#7f1d1d;color:#fee2e2;border:1px solid #f87171;border-radius:4px;padding:3px 8px;cursor:pointer;font:700 10px "JetBrains Mono",monospace;flex:0 0 auto;';
  dismissBtn.addEventListener('click', () => {
    banner.dataset.dismissed = '1';
    banner.style.display = 'none';
  });

  banner.appendChild(textWrap);
  banner.appendChild(dismissBtn);
  return banner;
}
