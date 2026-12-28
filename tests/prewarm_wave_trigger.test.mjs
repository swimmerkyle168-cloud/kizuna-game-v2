import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.resolve('KIZUNA.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function extractFunctionBlock(source, signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, `Expected to find ${signature}`);
  const closeParen = source.indexOf(')', start);
  assert.notEqual(closeParen, -1, `Expected closing paren for ${signature}`);
  const openBrace = source.indexOf('{', closeParen);
  let depth = 0;
  for (let i = openBrace; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed block for ${signature}`);
}

test('prewarmIncomingWaveInShop is guarded to shop screen state only', () => {
  const fn = extractFunctionBlock(html, 'function prewarmIncomingWaveInShop(');
  assert.match(fn, /if\s*\(\s*gameState\s*!==\s*'shop'\s*\)\s*return null;/);
});

test('setScreenState does not trigger prewarmIncomingWaveInShop on title, saves, char-create, or opening', () => {
  const fn = extractFunctionBlock(html, 'function setScreenState(');
  for (const stateName of ['title', 'saves', 'char-create', 'opening']) {
    const match = fn.match(new RegExp(`if\\s*\\(\\s*nextState\\s*===\\s*'${stateName}'\\s*\\)\\s*\\{([\\s\\S]*?)\\}`));
    assert.ok(match, `Expected branch for state "${stateName}"`);
    assert.doesNotMatch(
      match[1],
      /prewarmIncomingWaveInShop/,
      `State "${stateName}" must not call prewarmIncomingWaveInShop`
    );
  }
  const shopMatch = fn.match(/if\s*\(\s*nextState\s*===\s*'shop'\s*\)\s*\{([\s\S]*?)\n\s{6}\}/);
  assert.ok(shopMatch, 'Expected branch for state "shop"');
  assert.match(shopMatch[1], /prewarmIncomingWaveInShop\(director\.pendingNextMainLevel,\s*director\)/);
});

test('warmupCoreAndWavePacks coalesces concurrent inflight calls for identical wave keys', () => {
  const fn = extractFunctionBlock(html, 'function warmupCoreAndWavePacks(');
  assert.match(fn, /_warmupInflightPromises\.has\(inflightKey\)/);
  assert.match(fn, /_warmupInflightPromises\.set\(inflightKey,\s*task\)/);
  assert.match(fn, /_warmupInflightPromises\.delete\(inflightKey\)/);
  assert.doesNotMatch(html.slice(html.indexOf('async function boot(')), /setScreenState\('saves'\)/);
});
