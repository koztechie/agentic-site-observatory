// In-browser fetch layer: no backend, no proxy — native fetch only.
// Every failure mode maps to a predictable state, never to a thrown error.

const TIMEOUT_MS = 8000;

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
    const text = await res.text();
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
      const hocon = result.data && result.data.networks && result.data.networks[0] && result.data.networks[0].hocon;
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
  if (kinds.includes("cors-or-network")) {
    return { state: "unreadable", attempts, target: clean.url.href, last };
  }
  if (kinds.includes("timeout")) {
    return { state: "timeout", attempts, target: clean.url.href, last };
  }
  return { state: "no-files", attempts, target: clean.url.href, last };
}
