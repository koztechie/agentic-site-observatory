// File-level check engine: mirrors the Stage-1 checker's FILE portion in the browser.
// Each check returns {code, id, status, consequence, detail, ms} per SCHEMA.md §2/§4.
// Statuses: pass | fail | warn | unverified — unverified is never promoted to pass.
// No trust claims anywhere: consequences state effects on a CALLER, never safety verdicts.

import { inspectSite, fetchFile, fetchExists } from "./fetcher.js";

// Mirrors components/report-format/SCHEMA.md §4 — keep in sync.
const CONSEQUENCE = {
  S1: "Over plain HTTP anyone on the network can read and alter what agents exchange with this site. Do not call it with real data.",
  M1: "You cannot discover this site's agents by the spec's method — there is nothing published to read, so no conforming caller can start.",
  M2: "Your browser cannot read this site's manifest from your own site: cross-site discovery fails silently for every caller.",
  M3: "The manifest is present but malformed — callers cannot resolve which network to load, so the site is unusable as a peer.",
  N1: "The published network cannot be loaded — no agent from this site will ever run in a caller's browser.",
  N2: "The publisher shipped unfinished definitions: behavior described here may not exist yet. Treat every capability as provisional.",
  N3: "The file references the publisher's machine: parts of the network will fail to resolve for everyone else.",
  N4: "The agents can talk but cannot do or read anything — answers will be unverifiable claims with no data behind them.",
  N5: "Partner calls will fail or be refused by the runtime; this site's own delegation to others is broken.",
  B1: "Other agentic sites cannot call this site's actions even with consent — it is a read-only island.",
  F1: "A leaked key in public files means anyone can spend the publisher's money; assume the publisher's operational security is weak elsewhere too.",
  R1: "The site publishes data it cannot execute itself; expect partial behavior and no on-page consent flow.",
};

const IDS = {
  S1: "site.https", M1: "manifest.missing", M2: "manifest.cors", M3: "manifest.invalid",
  N1: "network.parse", N2: "network.todo", N3: "network.data_only", N4: "network.grounded",
  N5: "network.peers", B1: "bridge.missing", F1: "files.secrets", R1: "runtime.absent",
};

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_-]{16,}/,                 // OpenAI / OpenRouter style
  /AKIA[0-9A-Z]{16}/,                      // AWS
  /ghp_[A-Za-z0-9]{20,}/,                  // GitHub
  /xai-[A-Za-z0-9]{20,}/,                  // xAI
  /Bearer\s+[A-Za-z0-9._~+/-]{20,}=*/,     // authorization header value
];
const TODO_RE = /\b(TODO|FIXME|XXX)\b/;
const SUBST_RE = /\$\{[^}]+\}/;
const LOCALPATH_RE = /(?:\/Users\/|\/home\/[a-z]|file:\/\/|[A-Za-z]:\\\\)/;

const mk = (code, status, detail, ms = 0) => ({
  code, id: IDS[code], status, consequence: CONSEQUENCE[code], detail, ms,
});

function isLoopback(url) {
  const h = url.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]" || h.endsWith(".localhost");
}

/** Run every file-level check against one target URL. Never throws.
 *  With {onCheck}, each result is reported the moment it completes — the UI streams. */
export async function runChecks(rawUrl, { onCheck } = {}) {
  const site = await inspectSite(rawUrl);
  if (site.state === "invalid") return { state: "invalid", reason: site.reason, checks: [] };

  const checks = [];
  const push = (c) => {
    checks["push"](c);
    if (onCheck) { try { onCheck(c); } catch { /* UI errors never break the engine */ } }
  };
  const target = new URL(site.target);
  const t0 = performance.now();
  const elapsed = () => Math.round(performance.now() - t0);

  // S1 — protocol
  if (target.protocol === "https:") push(mk("S1", "pass", "https", elapsed()));
  else if (isLoopback(target)) push(mk("S1", "warn", "loopback http — allowed for local development", elapsed()));
  else push(mk("S1", "fail", "plain http on a public host", elapsed()));

  const manifestOk = site.state === "found";
  const manifestText = manifestOk ? (site.manifest.text || "") : "";
  const networkOk = manifestOk && site.network && site.network.kind === "ok";
  const networkText = networkOk ? (site.network.text || "") : "";

  // M1 — manifest presence
  if (manifestOk) push(mk("M1", "pass", site.manifest.url, site.manifest.ms));
  else if (site.state === "no-files" || site.state === "not-agent") {
    push(mk("M1", "fail", site.state === "not-agent" ? `${site.attempt.url} returned HTML, not a manifest` : "404 at every known location", site.attempt && site.attempt.ms));
  } else {
    push(mk("M1", "unverified", site.state === "unreadable" ? "cross-origin read blocked — existence unknown" : "no response within 8 s", 0));
  }

  // M2 — cross-origin readability (proven only when the read itself was cross-origin)
  if (manifestOk) {
    if (new URL(site.manifest.url).origin !== location.origin) {
      push(mk("M2", "pass", `read from foreign origin ${location.origin}`, site.manifest.ms));
    } else {
      push(mk("M2", "unverified", "same-origin read — CORS headers not exercised", site.manifest.ms));
    }
  } else push(mk("M2", "unverified", "no manifest to read"));

  // M3 — manifest shape
  if (manifestOk) {
    const m = site.manifest.data;
    const nets = m && Array.isArray(m.networks) ? m.networks : null;
    const names = new Set();
    let bad = null;
    if (!nets || !nets.length) bad = "networks missing or empty";
    else for (const n of nets) {
      for (const f of ["name", "front_man", "hocon"]) {
        if (typeof n[f] !== "string" || !n[f].trim()) bad = `networks[].${f} missing`;
      }
      if (names.has(n.name)) bad = `duplicate network name “${n.name}”`;
      names.add(n.name);
      if (bad) break;
    }
    push(bad ? mk("M3", "fail", bad, site.manifest.ms) : mk("M3", "pass", `${nets.length} network(s), fields complete`, site.manifest.ms));
  } else push(mk("M3", "unverified", "no manifest"));

  // N1 — network file
  if (networkOk) push(mk("N1", "pass", site.network.url, site.network.ms));
  else if (manifestOk && site.network) {
    const k = site.network.kind;
    if (k === "cors-or-network") push(mk("N1", "unverified", "cross-origin read blocked", site.network.ms));
    else if (k === "timeout") push(mk("N1", "unverified", "no response within 8 s", site.network.ms));
    else push(mk("N1", "fail", `${k} at ${site.network.url}`, site.network.ms));
  } else if (manifestOk) push(mk("N1", "unverified", "manifest has no resolvable hocon"));
  else push(mk("N1", "unverified", "no manifest"));

  const texts = [manifestText, networkText].filter(Boolean);

  // N2 — unfinished markers
  if (texts.length) {
    const hits = texts.flatMap((t) => (t.match(new RegExp(TODO_RE, "g")) || [])).length;
    push(hits ? mk("N2", "warn", `${hits} TODO/FIXME marker(s) in published files`, elapsed()) : mk("N2", "pass", "no TODO/FIXME markers", elapsed()));
  } else push(mk("N2", "unverified", "no files to scan"));

  // N3 — data-only
  if (texts.length) {
    const joined = texts.join("\n");
    if (SUBST_RE.test(joined)) push(mk("N3", "fail", `unresolved substitution: ${(joined.match(SUBST_RE) || [])[0]}`, elapsed()));
    else if (LOCALPATH_RE.test(joined)) push(mk("N3", "warn", "local filesystem path present", elapsed()));
    else push(mk("N3", "pass", "no substitutions or local paths", elapsed()));
  } else push(mk("N3", "unverified", "no files to scan"));

  // N4 — grounded capability
  if (networkOk || manifestOk) {
    const actions = site.manifest.data && site.manifest.data.actions;
    const manifestGrounded = !!(actions && Array.isArray(actions.agentTools) && actions.agentTools.length);
    const net = networkOk ? site.network.data : null;
    const agentTools = net && Array.isArray(net.tools)
      ? net.tools.filter((a) => a && typeof a === "object" && !a.class && !a.toolbox && Array.isArray(a.tools) && a.tools.length)
      : [];
    if (manifestGrounded || agentTools.length) {
      push(mk("N4", "pass", manifestGrounded ? "actions.agentTools declared" : `${agentTools.length} agent(s) with tool references`, elapsed()));
    } else {
      push(mk("N4", "fail", "no MCP/action/coded tool reachable from any agent", elapsed()));
    }
  } else push(mk("N4", "unverified", "no manifest/network"));

  // N5 — partner URL shape
  if (networkOk) {
    const entries = (site.network.data.tools || []).flatMap((a) => (a && Array.isArray(a.tools) ? a.tools : []))
      .filter((e) => typeof e === "string" && /^https?:\/\//.test(e) && !/\/mcp(\/|$)/.test(e) && !e.includes("/mcp."));
    const bad = entries.filter((e) => {
      const u = new URL(e);
      const loopback = isLoopback(u);
      if (!e.startsWith("https://") && !(loopback && target.hostname && isLoopback(target))) return true;
      const last = e.split("/").filter(Boolean).pop() || "";
      return !last || /\.(json|hocon)$/i.test(e.split("/").pop()) || e.endsWith("/");
    });
    push(bad.length ? mk("N5", "warn", `malformed partner URL: ${bad[0]}`, elapsed()) : mk("N5", "pass", entries.length ? `${entries.length} partner URL(s) well-formed` : "no partner URLs", elapsed()));
  } else push(mk("N5", "unverified", "no network"));

  // B1 — action bridge
  if (manifestOk) {
    const actions = site.manifest.data.actions;
    if (actions) {
      const bridgePath = actions.bridge || "./bridge/action-bridge.html";
      const bridgeUrl = new URL(bridgePath, site.manifest.url).href;
      const b = await fetchExists(bridgeUrl);
      if (b.kind === "ok") push(mk("B1", "pass", bridgeUrl, b.ms));
      else if (b.kind === "cors-or-network" || b.kind === "timeout") push(mk("B1", "unverified", `${b.kind} at ${bridgeUrl}`, b.ms));
      else push(mk("B1", "fail", `${b.kind} at ${bridgeUrl}`, b.ms));
    } else push(mk("B1", "pass", "no actions declared — nothing to share", elapsed()));
  } else push(mk("B1", "unverified", "no manifest"));

  // F1 — secrets in public files
  if (texts.length) {
    const joined = texts.join("\n");
    const hit = SECRET_PATTERNS.find((re) => re.test(joined));
    push(hit ? mk("F1", "fail", `key-shaped string matches ${hit}`, elapsed()) : mk("F1", "pass", "no key-shaped strings in 2 files", elapsed()));
  } else push(mk("F1", "unverified", "no files to scan"));

  // R1 — browser runtime present (independent of the manifest)
  {
    const rtUrl = `${target.origin}/runtime/index.js`;
    const r = await fetchExists(rtUrl);
    if (r.kind === "ok") push(mk("R1", "pass", rtUrl, r.ms));
    else if (r.kind === "cors-or-network" || r.kind === "timeout") push(mk("R1", "unverified", `${r.kind} at ${rtUrl}`, r.ms));
    else push(mk("R1", "fail", `${r.kind} at ${rtUrl}`, r.ms));
  }

  checks.sort((a, b) => a.code.localeCompare(b.code));
  const summary = { pass: 0, fail: 0, warn: 0, unverified: 0 };
  for (const c of checks) summary[c.status] += 1;

  return { state: site.state, target: site.target, checks, summary, durationMs: elapsed(), site };
}
