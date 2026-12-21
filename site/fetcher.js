// In-browser fetch layer: no backend, no proxy — native fetch only.
// Every failure mode maps to a predictable state, never to a thrown error.
//
// Stage 3.4 — browser loading limits (see README «Limitations»):
//   · MAX_RESPONSE_BYTES  — size cap for every downloaded response
//   · MAX_AUDIT_FETCHES / AUDIT_BUDGET_MS — per-audit fetch-count and wall-time budget
//   · MAX_NETWORKS_PER_RUN — one network per run (stage 3.3)
//   · http/https only; obvious loopback/private/link-local targets are refused
//     in PUBLIC mode — local mode exists only when this page itself runs on
//     loopback (you deliberately started it locally)
//   · the final URL after redirects is re-checked for private targets
//   · this is NOT a full DNS-rebinding/SSRF shield: we refuse obvious literals
//     and rely on the browser's CORS/same-origin model — nothing more
//   · no CORS bypass, no proxy: an unreachable file stays UNVERIFIED

const TIMEOUT_MS = 8000;
export const MAX_RESPONSE_BYTES = 5_000_000; // per downloaded response
export const MAX_AUDIT_FETCHES = 40;          // fetch attempts per audit run
export const AUDIT_BUDGET_MS = 30_000;        // wall time per audit run
export const MAX_NETWORKS_PER_RUN = 1;        // stage 3.3: the first declared network only

/** Obvious loopback / private / link-local literals (stage 3.4). */
export function isPrivateTarget(href) {
  let u;
  try { u = new URL(href); } catch { return true; } // unparseable = treat as unsafe
  let h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h === "[::1]" || h === "::1" || h.endsWith(".local")) return true;
  if (/^\d+$/.test(h)) {                            // decimal IPv4, e.g. 2130706433
    const n = Number(h);
    if (n > 0xFFFFFFFF) return true;
    h = `${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
  }
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [+v4[1], +v4[2]];
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    return false;
  }
  if (h.includes(":")) {                             // IPv6 literal
    const v = h.replace(/^\[|\]$/g, "");
    if (v === "::1" || v === "::") return true;
    if (/^f[cd]/.test(v)) return true;               // fc00::/7 unique-local
    if (/^fe[89ab]/.test(v)) return true;            // fe80::/10 link-local
  }
  return false;
}

/** Explicit local mode: THIS page itself runs on loopback (dev machine). */
export function isLocalMode() {
  const h = (globalThis.location && globalThis.location.hostname) || "";
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";
}

// Per-audit budget (reset by runChecks via beginAudit()).
let audit = null;
export function beginAudit() {
  audit = { fetches: 0, startedAt: Date.now() };
}
function budgetExceeded(url) {
  if (!audit) return null; // standalone call — no audit context
  audit.fetches += 1;
  if (audit.fetches > MAX_AUDIT_FETCHES) return { kind: "budget", url, ms: 0 };
  if (Date.now() - audit.startedAt > AUDIT_BUDGET_MS) return { kind: "budget", url, ms: 0 };
  return null;
}

/** Strict URL hygiene: http(s) only, no spaces, no javascript:/data:. */
export function sanitizeUrl(raw) {
  const trimmed = String(raw ?? "").trim().replace(/\s+/g, "");
  if (!trimmed) return { ok: false, reason: "the URL field is empty" };
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, reason: `“${trimmed}” is not a valid URL` };
  }
  if (!/^https?:$/.test(url.protocol)) {
    return { ok: false, reason: `unsupported protocol “${url.protocol}” — only http(s)` };
  }
  url.hash = "";
  return { ok: true, url };
}

/** Fetch one file with an AbortController timeout. Never throws. */
export async function fetchFile(url, { timeoutMs = TIMEOUT_MS } = {}) {
  const over = budgetExceeded(url);
  if (over) return over;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      mode: "cors",
      credentials: "omit",
      headers: { Accept: "application/json, */*" },
    });
    const ms = Math.round(performance.now() - started);
    if (res.status === 404) return { kind: "not-found", url, status: 404, ms };
    if (!res.ok) return { kind: "http-error", url, status: res.status, ms };
    // stage 3.4: re-check the FINAL url (redirects) for private targets in public mode
    if (!isLocalMode() && isPrivateTarget(res.url)) return { kind: "private-redirect", url: res.url, ms };
    const declared = Number(res.headers.get("content-length") || 0);
    if (declared > MAX_RESPONSE_BYTES) return { kind: "too-large", url, ms, bytes: declared };
    const text = await res.text();
    if (text.length > MAX_RESPONSE_BYTES) return { kind: "too-large", url, ms, bytes: text.length };
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("text/html") || /^\s*</.test(text)) {
      return { kind: "not-json", url, ms, preview: text.trim().slice(0, 120) };
    }
    try {
      return { kind: "ok", url, ms, data: JSON.parse(text), text };
    } catch {
      return { kind: "not-json", url, ms, preview: text.trim().slice(0, 120) };
    }
  } catch (err) {
    const ms = Math.round(performance.now() - started);
    if (err && err.name === "AbortError") return { kind: "timeout", url, ms };
    // TypeError: CORS refusal and unreachable host are indistinguishable in a browser
    return { kind: "cors-or-network", url, ms };
  } finally {
    clearTimeout(timer);
  }
}

/** Existence check for non-JSON assets (runtime, bridge): status only, no parse. */
export async function fetchExists(url, { timeoutMs = TIMEOUT_MS } = {}) {
  const over = budgetExceeded(url);
  if (over) return over;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      mode: "cors",
      credentials: "omit",
    });
    const ms = Math.round(performance.now() - started);
    if (res.status === 404) return { kind: "not-found", url, status: 404, ms };
    if (!res.ok) return { kind: "http-error", url, status: res.status, ms };
    if (!isLocalMode() && isPrivateTarget(res.url)) return { kind: "private-redirect", url: res.url, ms };
    return { kind: "ok", url, status: res.status, ms };
  } catch (err) {
    const ms = Math.round(performance.now() - started);
    if (err && err.name === "AbortError") return { kind: "timeout", url, ms };
    return { kind: "cors-or-network", url, ms };
  } finally {
    clearTimeout(timer);
  }
}

/** Typical locations of the manifest, most specific first. */
export function candidateUrls(target) {
  const base = target.href.endsWith("/") ? target.href : `${target.href}/`;
  const list = [new URL("agent-manifest.json", base).href];
  if (target.pathname !== "/") list.push(`${target.origin}/agent-manifest.json`);
  list.push(`${target.origin}/.well-known/agent-manifest.json`);
  return [...new Set(list)];
}

/**
 * Inspect a site: discover the manifest, then its first network file.
 * Returns { state, … } where state is one of:
 *   invalid | found | no-files | unreadable | timeout | not-agent
 */
export async function inspectSite(rawUrl) {
  const clean = sanitizeUrl(rawUrl);
  if (!clean.ok) return { state: "invalid", reason: clean.reason };
  // stage 3.4: in public mode refuse obvious private targets up front;
  // local mode exists only when this page itself runs on loopback.
  if (!isLocalMode() && isPrivateTarget(clean.url.href)) {
    return {
      state: "invalid",
      reason: `“${clean.url.href}” is a private/loopback address — allowed only in local mode (run this site locally to test local targets)`,
    };
  }

  const attempts = [];
  for (const candidate of candidateUrls(clean.url)) {
    const result = await fetchFile(candidate);
    attempts.push(result);

    if (result.kind === "ok") {
      // Stage 3.3: record EVERY declared network (spec allows several) even
      // though this release loads only the first one — the report shows the
      // declared/checked counts instead of pretending to audit them all.
      const declared = (Array.isArray(result.data && result.data.networks) ? result.data.networks : [])
        .map((n, i) => ({
          index: i,
          name: n && typeof n.name === "string" ? n.name : "",
          frontMan: n && typeof n.front_man === "string" ? n.front_man : "",
          hocon: n && typeof n.hocon === "string" ? n.hocon : "",
        }));
      let network = null;
      // stage 3.4: explicit bound — this release analyzes at most one network
      const networksInScope = declared.slice(0, MAX_NETWORKS_PER_RUN);
      const hocon = networksInScope[0] && networksInScope[0].hocon;
      if (typeof hocon === "string" && hocon) {
        try {
          network = await fetchFile(new URL(hocon, result.url).href);
          attempts.push(network);
        } catch {
          network = { kind: "not-json", url: String(hocon), ms: 0, preview: "unresolvable hocon reference" };
        }
      }
      return { state: "found", manifest: result, network, declaredNetworks: declared, attempts, target: clean.url.href };
    }
    if (result.kind === "not-json") {
      return { state: "not-agent", attempt: result, attempts, target: clean.url.href };
    }
    // not-found / http-error / cors-or-network / timeout → try the next candidate
  }

  const kinds = attempts.map((a) => a.kind);
  const last = attempts[attempts.length - 1];
  if (kinds.includes("private-redirect")) {
    return { state: "invalid", reason: `“${clean.url.href}” redirects to a private/local address — refused in public mode`, attempts, target: clean.url.href, last };
  }
  if (kinds.includes("cors-or-network") || kinds.includes("too-large") || kinds.includes("budget")) {
    return { state: "unreadable", attempts, target: clean.url.href, last };
  }
  if (kinds.includes("timeout")) {
    return { state: "timeout", attempts, target: clean.url.href, last };
  }
  return { state: "no-files", attempts, target: clean.url.href, last };
}
