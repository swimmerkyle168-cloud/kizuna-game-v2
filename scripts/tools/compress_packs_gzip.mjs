/**
 * Track C2 — Lossless Gzip Pre-Compression for KIZUNA Asset Packs
 *
 * Generates `.kpack.json.gz` sidecar files next to each `.kpack.json` WITHOUT
 * altering a single byte of any original `.kpack.json` (100% SHA-256 safe for
 * all 6 protected benchmark bosses and Creator Sandbox parity).
 *
 * Also verifies exact decoded byte-for-byte parity on sample + total footprint ratio.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const PACK_DIR = path.resolve('models/pack');
const REPORT_PATH = path.resolve('pipeline/pack_compression_report.json');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function main() {
  const files = fs.readdirSync(PACK_DIR).filter((f) => f.endsWith('.kpack.json')).sort();
  let totalRaw = 0;
  let totalGz = 0;
  const details = [];

  for (const f of files) {
    const rawPath = path.join(PACK_DIR, f);
    const gzPath = `${rawPath}.gz`;
    const rawBuf = fs.readFileSync(rawPath);
    const gzBuf = zlib.gzipSync(rawBuf, { level: 6 });

    // Verify lossless round-trip parity
    const checkBuf = zlib.gunzipSync(gzBuf);
    if (sha256(checkBuf) !== sha256(rawBuf)) {
      throw new Error(`GZIP_ROUNDTRIP_MISMATCH on ${f}`);
    }

    fs.writeFileSync(gzPath, gzBuf);
    totalRaw += rawBuf.length;
    totalGz += gzBuf.length;
    details.push({
      file: f,
      rawBytes: rawBuf.length,
      gzBytes: gzBuf.length,
      ratioPct: Number(((gzBuf.length / rawBuf.length) * 100).toFixed(1)),
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    packCount: files.length,
    totalRawMB: Number((totalRaw / 1048576).toFixed(2)),
    totalGzMB: Number((totalGz / 1048576).toFixed(2)),
    overallRatioPct: Number(((totalGz / totalRaw) * 100).toFixed(1)),
    savingsMB: Number(((totalRaw - totalGz) / 1048576).toFixed(2)),
    losslessParityVerified: true,
    details,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log('PACK_GZIP_OK', JSON.stringify({
    packCount: report.packCount,
    totalRawMB: report.totalRawMB,
    totalGzMB: report.totalGzMB,
    overallRatioPct: report.overallRatioPct,
    savingsMB: report.savingsMB,
  }));
}

main();
