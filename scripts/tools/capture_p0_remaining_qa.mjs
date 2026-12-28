#!/usr/bin/env node
/**
 * Captures the remaining 4 visual QA frames for P0 scale, sprite, and item equip verification:
 * 1. pipeline/visual_qa/p0_sandbox_30boss_height_lineup.png
 * 2. pipeline/visual_qa/p0_item_forge_equip_parity.png
 * 3. pipeline/visual_qa/p0_creator_forge_parity.png
 * 4. pipeline/visual_qa/p0_kizuna_live_parity.png
 */

import fs from 'node:fs';
import path from 'node:path';
import { runBoundedPlaywrightSession } from './run_playwright_bounded.mjs';

const WORKSPACE_ROOT = process.cwd();
const BASE_URL = 'http://127.0.0.1:3000';
const OUT_DIR = path.join(WORKSPACE_ROOT, 'pipeline/visual_qa');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function captureSessionB() {
  process.stdout.write('[QA] Starting Session B: Sandbox Lineup & Item Forge Equip...\n');

  // 1. Lineup mode via direct URL
  const lineupScript = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'pipeline/visual_qa/p0_sandbox_30boss_height_lineup.png' });
    return JSON.stringify({ ok: true, surface: 'sandbox_lineup' });
  }`;

  const resLineup = await runBoundedPlaywrightSession({
    url: `${BASE_URL}/KIZUNA_CREATOR_SANDBOX.html?fixture=frost&lineup=1`,
    baseUrl: BASE_URL,
    sessionName: 'qa_session_b_lineup',
    stepTimeoutMs: 45000,
    steps: [{ cmd: ['run-code', lineupScript], timeoutMs: 45000 }],
  });

  if (!resLineup.ok) {
    throw new Error(`Session B (Lineup) failed: ${resLineup.error}`);
  }
  process.stdout.write('[QA] Sandbox Lineup capture complete.\n');

  // 2. Item Forge Equip in Sandbox
  const equipScript = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      if (window.__KIZUNA_UNIFIED_STUDIO__ && window.__KIZUNA_UNIFIED_STUDIO__.openTab) {
        window.__KIZUNA_UNIFIED_STUDIO__.openTab('item');
      } else {
        const toggleBtn = document.getElementById('kiz-btn-toggle-studio');
        if (toggleBtn) toggleBtn.click();
      }
    });
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const equipBtn = document.getElementById('kiz-item-equip-sandbox');
      if (equipBtn) equipBtn.click();
    });
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'pipeline/visual_qa/p0_item_forge_equip_parity.png' });
    return JSON.stringify({ ok: true, surface: 'item_forge_equip' });
  }`;

  const resEquip = await runBoundedPlaywrightSession({
    url: `${BASE_URL}/KIZUNA_CREATOR_SANDBOX.html?fixture=frost`,
    baseUrl: BASE_URL,
    sessionName: 'qa_session_b_equip',
    stepTimeoutMs: 45000,
    steps: [{ cmd: ['run-code', equipScript], timeoutMs: 45000 }],
  });

  if (!resEquip.ok) {
    throw new Error(`Session B (Item Forge Equip) failed: ${resEquip.error}`);
  }
  process.stdout.write('[QA] Item Forge Equip capture complete.\n');
}

async function captureSessionC() {
  process.stdout.write('[QA] Starting Session C: Character Forge & Live Parity...\n');

  // Character Forge
  const charForgeScript = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const btn = document.getElementById('btnScaleRuler');
      if (btn && !btn.classList.contains('active')) btn.click();
    });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'pipeline/visual_qa/p0_creator_forge_parity.png' });
    return JSON.stringify({ ok: true, surface: 'character_forge' });
  }`;

  const resChar = await runBoundedPlaywrightSession({
    url: `${BASE_URL}/KIZUNA_CHARACTER_FORGE.html?scaleRuler=1`,
    baseUrl: BASE_URL,
    sessionName: 'qa_session_c_forge',
    stepTimeoutMs: 45000,
    steps: [{ cmd: ['run-code', charForgeScript], timeoutMs: 45000 }],
  });

  if (!resChar.ok) {
    throw new Error(`Session C (Character Forge) failed: ${resChar.error}`);
  }
  process.stdout.write('[QA] Character Forge capture complete.\n');

  // Live Arena Parity
  const liveArenaScript = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    try {
      await page.waitForSelector('#btn-descent-continue:not([disabled])', { timeout: 12000 });
      await page.click('#btn-descent-continue');
    } catch (_e) {
      // If modal already bypassed
    }
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'pipeline/visual_qa/p0_kizuna_live_parity.png' });
    return JSON.stringify({ ok: true, surface: 'kizuna_live' });
  }`;

  const resLive = await runBoundedPlaywrightSession({
    url: `${BASE_URL}/KIZUNA.html?autostart=1&boss=frost`,
    baseUrl: BASE_URL,
    sessionName: 'qa_session_c_live',
    stepTimeoutMs: 45000,
    steps: [{ cmd: ['run-code', liveArenaScript], timeoutMs: 45000 }],
  });

  if (!resLive.ok) {
    throw new Error(`Session C (Live Arena) failed: ${resLive.error}`);
  }
  process.stdout.write('[QA] Live Arena capture complete.\n');
}

async function main() {
  await captureSessionB();
  await captureSessionC();
  process.stdout.write('[QA] All 4 captures saved successfully.\n');
}

main().catch((err) => {
  process.stderr.write(`[QA Error] ${err.stack || err.message}\n`);
  process.exit(1);
});
