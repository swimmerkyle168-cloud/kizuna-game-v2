import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

process.env.KIZUNA_NO_LISTEN = '1';
const { app } = await import('../server.js');

import {
  NANO_BANANA_MODELS,
  composeKizunaArtPrompt,
  buildNanoBananaInteractionRequest,
  parseUpstreamGeminiError,
  NanoBananaService,
} from '../src/server/nano_banana_service.mjs';
import { deriveSobelNormalAndRoughnessRgba } from '../src/shared/glb_ascii_loader.mjs';

function makeValidPngBuffer(w = 8, h = 8, rgbaFill = [180, 90, 40, 255]) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((1 + w * 4) * h);
  for (let y = 0; y < h; y++) {
    const rowOff = y * (1 + w * 4);
    raw[rowOff] = 0;
    for (let x = 0; x < w; x++) {
      const pxOff = rowOff + 1 + x * 4;
      raw[pxOff] = x < w / 2 ? rgbaFill[0] : Math.max(10, rgbaFill[0] - 80);
      raw[pxOff + 1] = rgbaFill[1];
      raw[pxOff + 2] = rgbaFill[2];
      raw[pxOff + 3] = rgbaFill[3];
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

test('Calibration prompt composer respects KIZUNA Art Bible, Item constraints, and zero combat authority rules', () => {
  const caseA = composeKizunaArtPrompt({
    operation: 'projectile_study',
    materialId: 'ember_forge',
    biomeId: 'sunken_foundry',
    prompt: 'molten fireball core with obsidian rim',
  });
  assert.ok(caseA.includes('zero floor telegraph rings') && caseA.includes('zero hitboxes'));

  const caseB = composeKizunaArtPrompt({
    operation: 'surface_refine',
    materialId: 'basalt',
    biomeId: 'obsidian_courtyard',
  });
  assert.ok(caseB.includes('Sobel normal and roughness'));

  const caseC = composeKizunaArtPrompt({
    operation: 'item_component',
    materialId: 'steel',
    itemContext: {
      id: 'pyrebrand',
      name: 'Pyrebrand',
      type: 'Sword',
      element: 'fire',
      craftLibraryName: 'Toledo Damascus Guild',
      stoneSetting: 'bezel',
      lore: 'Cindered blade forged beneath the iron kiln.',
    },
  });
  assert.ok(caseC.includes('Pyrebrand') && caseC.includes('Toledo Damascus Guild') && caseC.includes('zero stat numbers'));

  const caseD = composeKizunaArtPrompt({
    operation: 'environment_concept',
    biomeId: 'astral_sanctum',
  });
  assert.ok(caseD.includes('38-degree') && caseD.includes('Intihuatana'));
});

test('buildNanoBananaInteractionRequest enforces official SDK & v1beta rules', () => {
  const pngBuf = makeValidPngBuffer();

  // 1. Disallow transparent / 2K / upscale on flash-lite
  assert.throws(
    () => buildNanoBananaInteractionRequest({
      operation: 'component_reference',
      model: NANO_BANANA_MODELS.FLASH_LITE,
      transparent: true,
    }),
    (err) => err.code === 'MODEL_CAPABILITY_MISMATCH' && err.statusCode === 400,
  );

  // 2. Transparent PNG with gemini-nano-banana-3 enforces PNG mime & background transparent
  const transReq = buildNanoBananaInteractionRequest({
    operation: 'item_component',
    model: NANO_BANANA_MODELS.PRO_STUDIO,
    transparent: true,
    imageSize: '2K',
    thinkingLevel: 'medium',
  });
  assert.equal(transReq.payload.response_format.background, 'transparent');
  assert.equal(transReq.payload.response_format.mime_type, 'image/png');
  assert.equal(transReq.payload.response_format.image_size, '2K');
  assert.equal(transReq.payload.generation_config.thinking_level, 'medium');
  assert.equal(transReq.payload.generation_config.max_output_tokens, undefined);
  assert.equal(transReq.payload.response_modalities, undefined);

  // 3. Upscale MUST omit text block & aspect_ratio
  const upscaleReq = buildNanoBananaInteractionRequest({
    operation: 'upscale',
    model: NANO_BANANA_MODELS.PRO_STUDIO,
    imageSize: '2K',
    references: [{ role: 'reference', label: 'stone.png', buffer: pngBuf }],
  });
  assert.equal(upscaleReq.payload.input.every((b) => b.type === 'image'), true);
  assert.equal(upscaleReq.payload.generation_config.image_config.task, 'upscale');
  assert.equal(upscaleReq.payload.response_format.aspect_ratio, undefined);
  assert.equal(upscaleReq.payload.response_format.image_size, '2K');

  // 4. Hard mask edit attaches image_metadata annotations on base_image and mask
  const maskReq = buildNanoBananaInteractionRequest({
    operation: 'surface_refine',
    model: NANO_BANANA_MODELS.PRO_STUDIO,
    references: [
      { role: 'base_image', label: 'base.png', buffer: pngBuf },
      { role: 'mask', label: 'mask.png', buffer: pngBuf },
    ],
  });
  assert.equal(maskReq.payload.input[0].annotations[0].reference_type, 'base_image');
  assert.equal(maskReq.payload.input[1].annotations[0].reference_type, 'mask');

  // 5. Layer decompose omits background and sets thinking_level: high
  const decompReq = buildNanoBananaInteractionRequest({
    operation: 'layer_decompose',
    model: NANO_BANANA_MODELS.PRO_STUDIO,
    layerCount: 4,
    references: [{ role: 'reference', label: 'plate.png', buffer: pngBuf }],
  });
  assert.equal(decompReq.payload.response_format.background, undefined);
  assert.equal(decompReq.payload.generation_config.thinking_level, 'high');
});

test('parseUpstreamGeminiError reports HTTP 402 billing depletion and AbortError honestly', () => {
  const bill = parseUpstreamGeminiError(Object.assign(new Error('402 Your prepayment credits are depleted'), { status: 402 }));
  assert.equal(bill.statusCode, 402);
  assert.equal(bill.code, 'GEMINI_CREDITS_DEPLETED');

  const aborted = parseUpstreamGeminiError(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
  assert.equal(aborted.statusCode, 499);
  assert.equal(aborted.code, 'NANO_BANANA_CANCELLED');
});

test('NanoBananaService stages candidates non-destructively, supports Sobel derivation, promotes with backup, and rolls back cleanly', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna_nb_test_'));
  try {
    const glbDir = path.join(tmpDir, 'models', 'glb');
    const texDir = path.join(glbDir, 'textures');
    await fs.mkdir(texDir, { recursive: true });

    const originalBytes = makeValidPngBuffer(8, 8, [40, 45, 60, 255]);
    const candidateBytes = makeValidPngBuffer(8, 8, [220, 120, 30, 255]);
    const targetName = 'obsidian_floor.png';
    await fs.writeFile(path.join(texDir, targetName), originalBytes);

    const svc = new NanoBananaService({
      rootDir: tmpDir,
      glbModelsDir: glbDir,
      maxCallsPerMinute: 5,
      maxCallsPerSession: 3,
      interactionsCreate: async () => ({
        status: 'completed',
        output_image: { data: candidateBytes.toString('base64'), mime_type: 'image/png' },
      }),
    });

    // Generate candidate via mocked SDK interaction
    const gen = await svc.generateCandidate({
      operation: 'material_variation',
      model: NANO_BANANA_MODELS.FLASH_LITE,
      biomeId: 'obsidian_courtyard',
      materialId: 'ember_forge',
      prompt: 'oxidized obsidian fissures with warm bronze seam inlay',
      itemContext: { id: 'pyrebrand', name: 'Pyrebrand', type: 'Sword', element: 'fire' },
    });
    assert.equal(gen.ok, true);
    const cand = gen.candidate;
    assert.equal(cand.APPROVAL_STATUS, 'UNREVIEWED');
    assert.equal(cand.EXPORT_VERSION, 0);
    assert.ok(cand.ASSET_ID && cand.SOURCE_HASH && cand.OUTPUT_HASH);
    assert.equal(cand.MODEL_ID, NANO_BANANA_MODELS.FLASH_LITE);
    assert.ok(Array.isArray(cand.CREATOR_EDIT_HISTORY) && cand.CREATOR_EDIT_HISTORY.length === 1);

    // Original texture MUST still be untouched on disk!
    assert.deepEqual(await fs.readFile(path.join(texDir, targetName)), originalBytes);

    // Verify Sobel derivation works on candidate pixel payload
    const rgba = new Uint8ClampedArray(8 * 8 * 4);
    for (let i = 0; i < 8 * 8; i++) {
      rgba[i * 4] = i % 8 < 4 ? 220 : 80;
      rgba[i * 4 + 1] = 120;
      rgba[i * 4 + 2] = 30;
      rgba[i * 4 + 3] = 255;
    }
    const sobel = deriveSobelNormalAndRoughnessRgba(rgba, 8, 8, 2.5);
    assert.equal(sobel.normalRgba.length, 8 * 8 * 4);
    assert.equal(sobel.roughnessRgba.length, 8 * 8 * 4);

    // Promote over existing texture -> saves backup & updates texture
    const promoted = await svc.promoteCandidate(cand.id, { targetFilename: targetName });
    assert.equal(promoted.ok, true);
    assert.equal(promoted.candidate.APPROVAL_STATUS, 'PROMOTED');
    assert.equal(promoted.candidate.EXPORT_VERSION, 1);
    assert.deepEqual(await fs.readFile(path.join(texDir, targetName)), candidateBytes);

    // Rollback -> restores exact original bytes!
    const rolled = await svc.rollbackCandidate(cand.id);
    assert.equal(rolled.ok, true);
    assert.equal(rolled.candidate.APPROVAL_STATUS, 'ROLLED_BACK');
    assert.deepEqual(await fs.readFile(path.join(texDir, targetName)), originalBytes);

    // Test offline import too
    const imported = await svc.importLocalCandidate({
      filename: 'offline_study.png',
      dataBase64: `data:image/png;base64,${candidateBytes.toString('base64')}`,
      operation: 'item_component',
      itemId: 'pyrebrand',
    });
    assert.equal(imported.candidate.MODEL_ID, 'local-png-import');
    assert.equal(imported.candidate.APPROVAL_STATUS, 'UNREVIEWED');

    // Enforce budget cap (maxCallsPerSession = 3 -> 2 more succeed, 4th rejects)
    await svc.generateCandidate({ operation: 'material_variation', prompt: 'study 2' });
    await svc.generateCandidate({ operation: 'material_variation', prompt: 'study 3' });
    await assert.rejects(
      () => svc.generateCandidate({ operation: 'material_variation', prompt: 'study 4' }),
      (err) => err.code === 'BUDGET_EXCEEDED' && err.statusCode === 429,
    );

    // Verify audit log JSONL exists & has recorded events
    const auditRaw = await fs.readFile(svc.auditLogPath, 'utf8');
    assert.ok(auditRaw.includes('GENERATE_CANDIDATE'));
    assert.ok(auditRaw.includes('PROMOTE_CANDIDATE'));
    assert.ok(auditRaw.includes('ROLLBACK_CANDIDATE'));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Nano Banana path traversal and non-PNG import attempts are strictly rejected', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna_nb_sec_'));
  try {
    const svc = new NanoBananaService({ rootDir: tmpDir });
    assert.equal(await svc.getCandidate('../../etc/passwd'), null);
    await assert.rejects(
      () => svc.importLocalCandidate({
        filename: 'fake.png',
        dataBase64: Buffer.from('not a real png image').toString('base64'),
      }),
      (err) => err.code === 'INVALID_IMAGE_FILE' && err.statusCode === 400,
    );
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Nano Banana server routes return 403 in production, enforce write token, and stay isolated from KIZUNA.html', async () => {
  const kizunaHtml = await fs.readFile(path.resolve('KIZUNA.html'), 'utf8');
  assert.equal(kizunaHtml.includes('nano_banana'), false, 'KIZUNA.html must remain 100% free of Nano Banana client/server code');

  const prevNodeEnv = process.env.NODE_ENV;
  const prevToken = process.env.KIZUNA_STUDIO_WRITE_TOKEN;
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    process.env.NODE_ENV = 'production';
    const rStatusProd = await fetch(`${baseUrl}/api/nano-banana/status`);
    assert.equal(rStatusProd.status, 403);
    const rCandProd = await fetch(`${baseUrl}/api/nano-banana/candidates`);
    assert.equal(rCandProd.status, 403);
    const rGenProd = await fetch(`${baseUrl}/api/nano-banana/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation: 'material_variation' }),
    });
    assert.equal(rGenProd.status, 403);

    process.env.NODE_ENV = 'development';
    process.env.KIZUNA_STUDIO_WRITE_TOKEN = 'nb-secret-token';
    const rNoTok = await fetch(`${baseUrl}/api/nano-banana/candidates/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: 'x.png', dataBase64: 'invalid' }),
    });
    assert.equal(rNoTok.status, 403);

    const rWithTokInvalid = await fetch(`${baseUrl}/api/nano-banana/candidates/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-kizuna-studio-token': 'nb-secret-token',
      },
      body: JSON.stringify({ filename: 'x.png', dataBase64: 'not-a-png' }),
    });
    assert.equal(rWithTokInvalid.status, 400, 'Authorized token reaches validation (400 on invalid image bytes)');
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevToken === undefined) delete process.env.KIZUNA_STUDIO_WRITE_TOKEN;
    else process.env.KIZUNA_STUDIO_WRITE_TOKEN = prevToken;
    await new Promise((resolve) => srv.close(resolve));
  }
});
