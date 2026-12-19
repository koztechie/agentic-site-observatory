// Report builder — deterministic, machine-readable output per SCHEMA.md §1/§5.
// Same URL + same specCommit ⇒ byte-identical report except timing metadata
// (timestamp, per-check ms, durationMs), which reportForCompare() isolates.

import { extractCapabilities } from "./capabilities.js";

export const SCHEMA_VERSION = "1.0";
// Keep in sync with docs/SPEC-COMMIT.txt
export const SPEC_COMMIT = "b33d11b22326668f030ab7496083980b0b6fc5db";
export const CHECKER = { id: "observatory-file-checks", version: "1.0.0" };
export const NOTICE =
  "File-level checks mirror the spec's Stage-1 logic. The authoritative run is check_site.mjs.";

/** Build the published report object from a runChecks() result. */
export function buildReport(result, targetUrl) {
  const attempts = (result.site && result.site.attempts) || [];
  return {
    schemaVersion: SCHEMA_VERSION,
    url: targetUrl,
    timestamp: new Date().toISOString(),
    specCommit: SPEC_COMMIT,
    checks: result.checks.map((c) => ({
      code: c.code,
      id: c.id,
      status: c.status,
      consequence: c.consequence,
      detail: c.detail,
      ms: c.ms,
    })),
    capabilities: extractCapabilities(result.site), // SCHEMA §3, stage 24
    meta: {
      checker: CHECKER.id,
      checkerVersion: CHECKER.version,
      durationMs: result.durationMs,
      filesFetched: attempts.map((a) => ({
        path: safePath(a.url),
        kind: a.kind,
        status: typeof a.status === "number" ? a.status : null,
        ms: a.ms ?? null,
      })),
      notice: NOTICE,
    },
  };
}

function safePath(u) {
  try { return new URL(u).pathname; } catch { return String(u); }
}

/** Canonical serialization (stable field order, trailing newline). */
export function serializeReport(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

/**
 * Structural copy for comparison: timing metadata nulled, everything else kept.
 * Two runs of the same URL must produce equal reportForCompare() output.
 */
export function reportForCompare(report) {
  return {
    ...report,
    timestamp: null,
    checks: report.checks.map((c) => ({ ...c, ms: null })),
    meta: {
      ...report.meta,
      durationMs: null,
      filesFetched: report.meta.filesFetched.map((f) => ({ ...f, ms: null })),
    },
  };
}

/** Parse + validate an imported report. Throws with a clear message. */
export function parseReport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`not valid JSON: ${err.message}`);
  }
  if (!data || typeof data !== "object") throw new Error("not a report object");
  if (typeof data.schemaVersion !== "string") throw new Error("missing schemaVersion");
  if (!Array.isArray(data.checks)) throw new Error("missing checks[]");
  for (const c of data.checks) {
    if (!c || typeof c.code !== "string" || typeof c.status !== "string") {
      throw new Error("checks[] entries need code and status strings");
    }
  }
  if (!data.meta || typeof data.meta.notice !== "string") throw new Error("missing meta.notice (honesty scope)");
  return data;
}
