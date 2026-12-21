// Report builder — deterministic, machine-readable output per SCHEMA.md §1/§5.
// Same URL + same specCommit ⇒ byte-identical report except timing metadata
// (timestamp, per-check ms, durationMs), which reportForCompare() isolates.

import { extractCapabilities } from "./capabilities.js";

export const SCHEMA_VERSION = "1.2";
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
      sourceRuleId: c.sourceRuleId ?? null,
      sourceSection: c.sourceSection ?? null,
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
      // Stage 3.3: how many networks the manifest DECLARES vs how many this
      // release actually CHECKS (the first one) — never pretend otherwise.
      networks: networkSummary(result.site),
      notice: NOTICE,
    },
  };
}

/** Declared-vs-checked summary for meta.networks (stage 3.3). */
function networkSummary(site) {
  const declared = (site && site.declaredNetworks) || [];
  const first = declared[0];
  if (!first) return { declared: declared.length, checked: [] };
  const net = site.network;
  return {
    declared: declared.length,
    checked: [{
      name: first.name || null,
      frontMan: first.frontMan || null,
      url: (net && net.kind === "ok" && net.url) || first.hocon || null,
      status: !net ? "not loaded" : net.kind === "ok" ? "ok" : net.kind,
    }],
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

/**
 * Imported reports are UNTRUSTED input (stage 3.1): full structural
 * validation + normalization — the result is a fresh object containing only
 * known fields, in buildReport()'s key order (byte-exact round-trip).
 */
export const SUPPORTED_SCHEMA_VERSIONS = ["1.0", "1.1", SCHEMA_VERSION]; // older exports stay readable
export const MAX_IMPORT_BYTES = 1_000_000; // 1 MB, checked before parsing
const MAX_CHECKS = 500;
const MAX_CAPS = 300;
const MAX_STR = 8000;
const MAX_URL = 4096;
const MAX_FILES = 300;
const CHECK_STATUSES = new Set(["pass", "fail", "warn", "unverified"]);
const CODE_RE = /^(OBS-)?[A-Za-z][A-Za-z0-9]{0,9}$/; // OBS-* (1.1) + bare codes from old 1.0 exports

function str(v, field, { max = MAX_STR, fallback } = {}) {
  if (v == null && fallback !== undefined) return fallback;
  if (typeof v !== "string") throw new Error(`${field}: expected a string`);
  if (v.length > max) throw new Error(`${field}: longer than ${max} characters`);
  return v;
}
function nullableStr(v, field) {
  if (v == null) return null;
  return str(v, field);
}
function numOrNull(v, field, { max = 600000 } = {}) {
  if (v == null) return null;
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max) {
    throw new Error(`${field}: expected a number between 0 and ${max}`);
  }
  return v;
}

function normalizeCheck(c, i) {
  if (!c || typeof c !== "object" || Array.isArray(c)) {
    throw new Error(`checks[${i}]: expected an object`);
  }
  const code = str(c.code, `checks[${i}].code`);
  if (!CODE_RE.test(code)) throw new Error(`checks[${i}].code: unexpected format`);
  if (typeof c.status !== "string" || !CHECK_STATUSES.has(c.status)) {
    throw new Error(`checks[${i}].status: unsupported status ${JSON.stringify(c.status)} — allowed: pass, fail, warn, unverified`);
  }
  return {
    code,
    id: str(c.id, `checks[${i}].id`),
    // stage 3.2: link to the official rule; null = no official counterpart,
    // and null for old (1.0) imports that predate these fields
    sourceRuleId: nullableStr(c.sourceRuleId, `checks[${i}].sourceRuleId`),
    sourceSection: nullableStr(c.sourceSection, `checks[${i}].sourceSection`),
    status: c.status,
    consequence: str(c.consequence, `checks[${i}].consequence`),
    detail: nullableStr(c.detail, `checks[${i}].detail`),
    ms: numOrNull(c.ms, `checks[${i}].ms`),
  };
}

function normalizeCapability(c, i) {
  if (!c || typeof c !== "object" || Array.isArray(c)) {
    throw new Error(`capabilities[${i}]: expected an object`);
  }
  let effect;
  if (c.effect == null) {
    effect = { text: "effect not declared", cls: "eff-unknown" };
  } else {
    if (typeof c.effect !== "object" || Array.isArray(c.effect)) {
      throw new Error(`capabilities[${i}].effect: expected an object`);
    }
    effect = {
      text: str(c.effect.text, `capabilities[${i}].effect.text`, { fallback: "effect not declared" }),
      // cls stays a plain bounded string; the renderer maps it through a
      // local allowlist (site/ui.js effectClass) — never used raw in HTML.
      cls: str(c.effect.cls, `capabilities[${i}].effect.cls`, { max: 64, fallback: "eff-unknown" }),
    };
  }
  const args = c.arguments;
  if (args != null && (typeof args !== "object" || Array.isArray(args))) {
    throw new Error(`capabilities[${i}].arguments: expected an object or null`);
  }
  return {
    agent: str(c.agent, `capabilities[${i}].agent`),
    tool: str(c.tool, `capabilities[${i}].tool`),
    kind: str(c.kind, `capabilities[${i}].kind`),
    description: str(c.description, `capabilities[${i}].description`),
    arguments: args,
    argsSummary: str(c.argsSummary, `capabilities[${i}].argsSummary`),
    effect,
    conditions: nullableStr(c.conditions, `capabilities[${i}].conditions`),
    source: str(c.source, `capabilities[${i}].source`, { fallback: "" }),
  };
}

function normalizeFile(f, i) {
  if (!f || typeof f !== "object" || Array.isArray(f)) {
    throw new Error(`meta.filesFetched[${i}]: expected an object`);
  }
  return {
    path: str(f.path, `meta.filesFetched[${i}].path`, { max: 2048 }),
    kind: str(f.kind, `meta.filesFetched[${i}].kind`, { max: 64, fallback: "" }),
    status: numOrNull(f.status, `meta.filesFetched[${i}].status`, { max: 599 }),
    ms: numOrNull(f.ms, `meta.filesFetched[${i}].ms`),
  };
}

export function parseReport(text) {
  if (typeof text !== "string") throw new Error("report must be text");
  if (text.length > MAX_IMPORT_BYTES) {
    throw new Error(`report too large (${text.length} chars, limit ${MAX_IMPORT_BYTES}) — export from this page produces much smaller files`);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`not valid JSON: ${err.message}`);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("not a report object");
  }
  if (typeof data.schemaVersion !== "string") throw new Error("missing schemaVersion");
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(data.schemaVersion)) {
    throw new Error(
      `unsupported schemaVersion ${JSON.stringify(data.schemaVersion)} — this build reads: ${SUPPORTED_SCHEMA_VERSIONS.join(", ")}; re-export the report from a matching Observatory version`,
    );
  }
  if (!Array.isArray(data.checks)) throw new Error("missing checks[]");
  if (data.checks.length > MAX_CHECKS) {
    throw new Error(`checks[] too long (${data.checks.length}, limit ${MAX_CHECKS})`);
  }
  if (!Array.isArray(data.capabilities)) throw new Error("missing capabilities[]");
  if (data.capabilities.length > MAX_CAPS) {
    throw new Error(`capabilities[] too long (${data.capabilities.length}, limit ${MAX_CAPS})`);
  }
  if (!data.meta || typeof data.meta !== "object" || Array.isArray(data.meta)) {
    throw new Error("missing meta object");
  }
  if (typeof data.meta.notice !== "string") throw new Error("missing meta.notice (honesty scope)");
  const filesFetched = Array.isArray(data.meta.filesFetched) ? data.meta.filesFetched : [];
  if (filesFetched.length > MAX_FILES) {
    throw new Error(`meta.filesFetched too long (${filesFetched.length}, limit ${MAX_FILES})`);
  }

  // Normalized rebuild: only known fields, buildReport()'s key order.
  return {
    schemaVersion: data.schemaVersion,
    url: str(data.url, "url", { max: MAX_URL, fallback: "" }),
    timestamp: str(data.timestamp, "timestamp", { max: 64, fallback: "" }),
    specCommit: str(data.specCommit, "specCommit", { max: 64, fallback: "" }),
    checks: data.checks.map(normalizeCheck),
    capabilities: data.capabilities.map(normalizeCapability),
    meta: {
      checker: str(data.meta.checker, "meta.checker", { max: 128, fallback: "" }),
      checkerVersion: str(data.meta.checkerVersion, "meta.checkerVersion", { max: 32, fallback: "" }),
      durationMs: numOrNull(data.meta.durationMs, "meta.durationMs"),
      filesFetched: filesFetched.map(normalizeFile),
      ...(data.meta.networks !== undefined ? { networks: normalizeNetworks(data.meta.networks) } : {}),
      notice: data.meta.notice,
    },
  };
}

function normalizeNetworks(n) {
  if (!n || typeof n !== "object" || Array.isArray(n)) throw new Error("meta.networks: expected an object");
  if (typeof n.declared !== "number" || n.declared < 0 || n.declared > 100) {
    throw new Error("meta.networks.declared: expected a number between 0 and 100");
  }
  const checked = Array.isArray(n.checked) ? n.checked : [];
  if (checked.length > 20) throw new Error("meta.networks.checked: too long");
  return {
    declared: n.declared,
    checked: checked.map((c, i) => {
      if (!c || typeof c !== "object" || Array.isArray(c)) {
        throw new Error(`meta.networks.checked[${i}]: expected an object`);
      }
      return {
        name: nullableStr(c.name, `meta.networks.checked[${i}].name`),
        frontMan: nullableStr(c.frontMan, `meta.networks.checked[${i}].frontMan`),
        url: nullableStr(c.url, `meta.networks.checked[${i}].url`),
        status: str(c.status, `meta.networks.checked[${i}].status`, { max: 64 }),
      };
    }),
  };
}
