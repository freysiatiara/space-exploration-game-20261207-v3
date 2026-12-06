// verify.js — Emberfall read-only boot verification.
//
// Runs once, just after the game module finishes loading. It inspects the
// exported configuration, checks the eight survey sites for integrity, and
// reports anything inconsistent. It never writes to game state, never
// touches the canvas, and never changes scoring, so screenshots and the
// dossier stay byte-identical apart from this file's own listing.
//
// Every check returns a small { name, ok, detail } record; the caller
// decides what to do with the report (stash it, log it, ignore it). A
// failed check must never throw: verification is advisory only.

import * as gameConfig from './config.js';

export const VERIFY_EXPECTED_SITES = 8;
export const VERIFY_VERSION = 1;

// FNV-1a over a string, for cheap integrity fingerprints of tables.
export function fingerprintText(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function checkRecord(name, ok, detail) {
  return { name, ok: Boolean(ok), detail: String(detail ?? '') };
}

export function isPlainRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

// Snapshot every export of the config module as [name, value] pairs.
export function collectConfigExports() {
  return Object.entries(gameConfig);
}

// A site table is any exported array of records that each carry a text
// name and at least one numeric field (position, distance, or reward).
export function looksLikeSiteTable(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every((row) => {
    if (!isPlainRecord(row)) return false;
    const hasName = typeof row.name === 'string' && row.name.length > 0;
    const hasNumber = Object.values(row).some(isFiniteNumber);
    return hasName && hasNumber;
  });
}

export function findSiteTables(exportsList) {
  return exportsList
    .filter(([, value]) => looksLikeSiteTable(value))
    .map(([name, value]) => ({ exportName: name, rows: value }));
}

// Every exported number must be finite; durations and limits must be
// positive, probabilities must sit inside [0, 1] when the key says so.
export function validateNumericExports(exportsList) {
  const checks = [];
  for (const [name, value] of exportsList) {
    if (!isFiniteNumber(value)) continue;
    const lowered = name.toLowerCase();
    if (value <= 0 && /(max|limit|duration|time|range|size|count)/.test(lowered)) {
      checks.push(checkRecord(`numeric:${name}`, false, 'must be positive'));
    } else if (/(prob|chance|rate|factor)/.test(lowered) && (value < 0 || value > 1)) {
      checks.push(checkRecord(`numeric:${name}`, false, 'must sit in [0, 1]'));
    } else {
      checks.push(checkRecord(`numeric:${name}`, true, `value ${value}`));
    }
  }
  if (checks.length === 0) {
    checks.push(checkRecord('numeric:exports', true, 'no bare numbers'));
  }
  return checks;
}

// Every exported string must be non-empty; every exported array must
// hold at least one entry and no null holes.
export function validateShapeExports(exportsList) {
  const checks = [];
  for (const [name, value] of exportsList) {
    if (typeof value === 'string') {
      checks.push(checkRecord(`shape:${name}`, value.length > 0, 'string'));
    } else if (Array.isArray(value)) {
      const holes = value.filter((item) => item === null || item === undefined).length;
      checks.push(checkRecord(`shape:${name}`, value.length > 0 && holes === 0, `${value.length} entries`));
    }
  }
  return checks;
}

// One table must hold exactly the expected site count, with unique names
// and finite coordinates; a duplicate name would break the end checklist.
export function validateSiteTable(table) {
  const checks = [];
  const { exportName, rows } = table;
  checks.push(checkRecord(
    `sites:${exportName}:count`, rows.length === VERIFY_EXPECTED_SITES,
    `${rows.length} of ${VERIFY_EXPECTED_SITES}`,
  ));
  const names = rows.map((row) => row.name);
  const unique = new Set(names).size;
  checks.push(checkRecord(`sites:${exportName}:names`, unique === names.length, `${unique} unique`));
  const badRows = rows.filter((row) => Object.values(row).some((v) => typeof v === 'number' && !Number.isFinite(v)));
  checks.push(checkRecord(`sites:${exportName}:finite`, badRows.length === 0, `${badRows.length} bad rows`));
  return checks;
}

// Serializing the same table twice must give the same fingerprint; a
// drifting fingerprint would mean non-deterministic config at boot.
export function validateTableDeterminism(table) {
  const first = fingerprintText(JSON.stringify(table.rows));
  const second = fingerprintText(JSON.stringify(table.rows));
  return [checkRecord(`sites:${table.exportName}:stable`, first === second, `fp ${first}`)];
}

export function runBootVerification() {
  const startedAt = Date.now();
  const exportsList = collectConfigExports();
  const tables = findSiteTables(exportsList);
  const checks = [
    ...validateNumericExports(exportsList),
    ...validateShapeExports(exportsList),
    checkRecord('sites:found', tables.length >= 1, `${tables.length} table(s)`),
  ];
  for (const table of tables) {
    checks.push(...validateSiteTable(table), ...validateTableDeterminism(table));
  }
  const failed = checks.filter((check) => !check.ok);
  return {
    version: VERIFY_VERSION, ok: failed.length === 0,
    checks, failures: failed.map((check) => check.name),
    checkedAtMs: Date.now() - startedAt,
  };
}

export function summarizeReport(report) {
  const passed = report.checks.filter((c) => c.ok).length;
  return `verify v${report.version}: ${passed}/${report.checks.length} checks passed`
    + (report.ok ? '' : `; failures: ${report.failures.join(', ')}`);
}
