import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { convertBossKpackToSandboxBundle } from '../src/forge/sandbox_kpack_adapter.mjs';
import { ASCII_POST_FRAGMENT_SHADER } from '../src/shared/webgl_ascii_shader.mjs';
import {
  createCandidateCompareLedger,
  COLD_TEST_VERDICTS,
} from '../src/forge/candidate_compare_ledger.mjs';

function makeMemoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

test('1. Ronin A01 expanded 232x144 frames preserve atk_render_size=[928,864] and exact KATANA socket alignment', () => {
  const roninPack = JSON.parse(fs.readFileSync('models/pack/boss_ronin.kpack.json', 'utf8'));
  const bundle = convertBossKpackToSandboxBundle('ronin', roninPack);
  const dirE = bundle.dirCycles.E;
  assert.ok(dirE, 'Expected E direction cycle in Ronin bundle');
  assert.deepEqual(dirE.atk_grid_size, [232, 144]);
  assert.deepEqual(dirE.atk_render_size, [928, 864]);

  const f8 = dirE.attack_body_cycles.A01[8];
  assert.equal(f8.ascii.cols, 232);
  assert.equal(f8.ascii.rows, 144);
  const rawFrame = roninPack.attacks.E.A01[8];
  assert.ok(f8.sockets?.KATANA_HILT?.cell, 'Expected wrapped KATANA_HILT cell socket on f8');
  assert.ok(f8.sockets?.KATANA_TIP?.cell, 'Expected wrapped KATANA_TIP cell socket on f8');
  assert.deepEqual(f8.sockets.KATANA_HILT.cell, rawFrame.s.KATANA_HILT.cell);
  assert.deepEqual(f8.sockets.KATANA_TIP.cell, rawFrame.s.KATANA_TIP.cell);

  // Verify cell/grid normalization matches pixel/atk_render_size within <= 0.005 (not 512x444 overflow > 1.0!)
  for (const sockName of ['GROUND_ANCHOR', 'KATANA_HILT', 'KATANA_TIP']) {
    const s = f8.sockets[sockName];
    const normCellX = s.cell[0] / f8.ascii.cols;
    const normCellY = s.cell[1] / f8.ascii.rows;
    const normPxX = s.pixel[0] / dirE.atk_render_size[0];
    const normPxY = s.pixel[1] / dirE.atk_render_size[1];
    assert.ok(normPxX <= 1.0 && normPxY <= 1.0, `${sockName} must stay inside atk_render_size bounds`);
    assert.ok(Math.abs(normCellX - normPxX) <= 0.005, `${sockName} X mismatch: ${normCellX} vs ${normPxX}`);
    assert.ok(Math.abs(normCellY - normPxY) <= 0.005, `${sockName} Y mismatch: ${normCellY} vs ${normPxY}`);
  }
});

test('2. ASCII post fragment shader uses authoritative 15-Material-ID LUT sampling (no random bankStep soup) and calm sky suppression', () => {
  assert.equal(ASCII_POST_FRAGMENT_SHADER.includes('bankStep'), false, 'Random 8-bank bankStep scrambling must be removed');
  assert.match(ASCII_POST_FRAGMENT_SHADER, /tMatAux/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /tMaterialLut/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /isFarSky/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /lookupMaterialLut/);
});

test('3. Pure Lina/Frost ASCII parity enforces silhouette_opaque body occlusion, dpr:2, universal dark rim on title heroes and LUTs in baker', () => {
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const titleSrc = fs.readFileSync('src/game/title_citadel_scene.mjs', 'utf8');
  const heroRigSrc = fs.readFileSync('src/game/hero_avatar_rig.mjs', 'utf8');
  const bakerSrc = fs.readFileSync('src/game/live_hero_ascii_baker.mjs', 'utf8');

  assert.match(arenaSrc, /bodyOcclusion:\s*'silhouette_opaque'[\s\S]{0,80}dpr:\s*2/);
  assert.match(titleSrc, /bodyOcclusion:\s*'silhouette_opaque'[\s\S]{0,120}dpr:\s*2/);
  assert.match(titleSrc, /_titleRigHelpers\.noRim\s*=\s*false/);
  assert.match(heroRigSrc, /cellScaleComp/);
  assert.match(bakerSrc, /_SPEC_POW9_LUT/);
  assert.match(bakerSrc, /_CHIARO_POW108_LUT/);
});

test('4. Universal Save Note & Sync persists custom studio entries in CandidateCompareLedger and server /api/cold-verdicts round-trip', async () => {
  const storage = makeMemoryStorage();
  const ledger = createCandidateCompareLedger({
    storage,
    useBroadcastChannel: false,
    enableServerSync: false,
    sourceTool: 'character_forge',
  });
  ledger.setVerdict('item:frostlance', COLD_TEST_VERDICTS.KEEP_CANDIDATE, 'Sharper spear tip shading', {
    label: 'Item Forge · Frostlance',
    sourceTool: 'character_forge',
  });
  ledger.setVerdict('boss:ronin:A01', COLD_TEST_VERDICTS.NEEDS_TWEAK, 'Tighten E strike windup', {
    label: 'Boss Forge · ronin.A01',
    sourceTool: 'sandbox_unified_studio',
  });

  const md = ledger.exportVerdictPromptMarkdown();
  assert.match(md, /Additional Studio Tool Cold-Test Verdicts & Notes:/);
  assert.match(md, /\[KEEP_CANDIDATE\] Item Forge · Frostlance \(item:frostlance\) — Note: Sharper spear tip shading/);
  assert.match(md, /\[NEEDS_TWEAK\] Boss Forge · ronin\.A01 \(boss:ronin:A01\) — Note: Tighten E strike windup/);
  ledger.dispose();

  // Exercise real server GET/POST /api/cold-verdicts on an isolated loopback listener without mutating workspace files permanently
  process.env.KIZUNA_NO_LISTEN = '1';
  const verdictsPath = 'pipeline/creator_cold_verdicts.json';
  const hadFile = fs.existsSync(verdictsPath);
  const prevRaw = hadFile ? fs.readFileSync(verdictsPath, 'utf8') : null;
  const { app } = await import('../server.js');
  const srv = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => srv.once('listening', resolve));
  try {
    const port = srv.address().port;
    const base = `http://127.0.0.1:${port}`;
    const postRes = await fetch(`${base}/api/cold-verdicts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        globalMode: 'CANDIDATE',
        patchAssetId: 'unit_test:check',
        entries: {
          'unit_test:check': {
            assetId: 'unit_test:check',
            verdict: 'KEEP_CANDIDATE',
            notes: 'Verified round-trip',
            label: 'Unit Test Asset',
            sourceTool: 'test_suite',
          },
        },
      }),
    });
    assert.equal(postRes.status, 200);
    const getRes = await fetch(`${base}/api/cold-verdicts`);
    assert.equal(getRes.status, 200);
    const getJson = await getRes.json();
    assert.equal(getJson.ok, true);
    assert.equal(getJson.data.entries['unit_test:check']?.notes, 'Verified round-trip');
    assert.equal(getJson.data.entries['unit_test:check']?.verdict, 'KEEP_CANDIDATE');
  } finally {
    await new Promise((resolve) => srv.close(resolve));
    if (hadFile && prevRaw !== null) {
      fs.writeFileSync(verdictsPath, prevRaw, 'utf8');
    } else if (!hadFile && fs.existsSync(verdictsPath)) {
      fs.unlinkSync(verdictsPath);
    }
  }
});
