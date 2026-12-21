// Dashboard: empty → loading → live stream → report, with export/import.
//
// Stage 21 flow: the Analyze button asks the COORDINATOR agent (via the spec
// runtime's engine.run) to audit the URL; the coordinator delegates to the
// auditor agent, which calls the website_analyze_site action — a real runtime
// tool dispatch, not a direct page call. The action streams each check as an
// "obs:check" event and hands the finished result back as "obs:done".
// If the engine path fails for any reason, the direct engine-free runChecks()
// path keeps the product working (documented fallback).

import { runChecks } from "./checks.js";
import { buildReport, serializeReport, parseReport, MAX_IMPORT_BYTES } from "./report.js";
import { extractReverse } from "./capabilities.js";
import { askPartner, PARTNER } from "./peer.js";
import { getSelectedByokProfile } from "./runtime/byok.js";

const els = {};
const lastRuns = new Map(); // url → { statuses: {code: status} }
let lastReport = null;
let runtime = null;         // {engine, trace, actions} from boot()
let traceAttached = false;
let pending = null;         // streaming context of the run in progress

export function initUi() {
  els.form = document.getElementById("analyze-form");
  els.input = document.getElementById("url");
  els.button = els.form.querySelector("button");
  els.status = document.getElementById("status");
  els.empty = document.getElementById("empty-state");
  els.error = document.getElementById("error-state");
  els.loading = document.getElementById("loading-state");
  els.stream = document.getElementById("stream");
  els.cards = document.getElementById("cards");
  els.rows = document.getElementById("stream-rows");
  els.summary = document.getElementById("stream-summary");
  els.download = document.getElementById("download-report");
  els.import = document.getElementById("import-report");

  els.form.addEventListener("submit", onSubmit);
  els.download.addEventListener("click", onDownload);
  els.import.addEventListener("change", onImport);

  // Stage 42: one-click example so the empty state is not a dead end —
  // analyzes the public partner (cross-origin from every host we run on).
  const tryExample = document.getElementById("try-example");
  if (tryExample) {
    tryExample.addEventListener("click", () => {
      els.input.value = "https://mp-guesthouse-partner.netlify.app/";
      runAnalysis(els.input.value);
    });
  }
  els.qaBlock = document.getElementById("qa-block");
  els.qaLog = document.getElementById("qa-log");
  if (els.qaBlock) {
    els.qaBlock.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-qa]");
      if (!btn) return;

      // Stage 31/32: the page's own consent card — full payload, effect, key policy.
      // Nothing leaves the browser until "Call partner" is pressed.
      if (btn.dataset.qa === "partner") {
        if (!lastReport) return;
        await partnerFlow(PARTNER, "What rooms and suites do you offer, and how does a visitor book one? Answer in two sentences.", btn);
        return;
      }

      if (!lastReport) return;
      const answer = buildAnswer(lastReport, btn.dataset.qa);
      if (!answer) return;
      appendBubble(btn.textContent);
      appendBubble(answer);
    });
  }
  window.addEventListener("obs:check", (e) => onStreamCheck(e.detail));

  // Stage 32: the chain starts from a capability card
  const grid = document.getElementById("card-grid");
  if (grid) {
    grid.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-call-url]");
      if (!b) return;
      let origin = "";
      // Normalize loopback: 127.0.0.1 and localhost are the same machine, but
      // different origins — peer fetches hang on the 127.0.0.1 variant in this
      // environment, so the call always uses localhost (documented, stage 32).
      const raw = String(b.dataset.callUrl).replace("://127.0.0.1:", "://localhost:");
      try { origin = new URL(raw).origin; } catch { origin = ""; }
      if (!origin) return;
      partnerFlow(
        { url: raw, origin, label: b.dataset.callLabel || "Partner site" },
        "What does your site offer? Reply in two sentences.",
        b,
      );
    });
  }

  setState("empty");
}

/** Called by index.html once boot() resolves; wires the trace used as proof
 *  that the auditor (not the page) performed the actions. */
export function attachRuntime(ret) {
  runtime = ret;
  window.__runtime = ret; // debug/probe handle
  if (ret && ret.trace && !traceAttached) {
    traceAttached = true;
    const auditLog = (window.__auditLog = []);
    ret.trace.addEventListener("event", (e) => {
      const ev = e.detail || {};
      const text = JSON.stringify(ev);
      if (text.includes("auditor") || text.includes("analyze_site")) {
        auditLog.push({ kind: ev.kind || null, text: text.slice(0, 400) });
        console.log("AUDIT-TRACE", text.slice(0, 400));
      }
    });
  }
}

/** Pure delta logic — exported so tests can verify re-run comparison. */
export function computeDeltas(prevStatuses, checks) {
  const deltas = {};
  for (const c of checks || []) {
    const prev = prevStatuses && prevStatuses[c.code];
    if (prev && prev !== c.status) deltas[c.code] = { from: prev, to: c.status };
  }
  return deltas;
}

/** Switch the visible state: "empty" | "loading" | "error" | "stream" | "found". */
export function setState(name, detail = {}) {
  const show = (el, on) => { if (el) el.hidden = !on; };
  const keepStream = name === "error" && detail.keepStream;

  show(els.empty, name === "empty");
  show(els.loading, name === "loading");
  show(els.error, name === "error");
  if (!keepStream) {
    show(els.stream, name === "found" || name === "stream");
    show(els.cards, (name === "stream" || name === "found") && !!detail.cards);
  }

  // Disabled while a run is in progress: the pending guard in runAnalysis
  // would silently ignore a re-submit, and during streaming setState("stream")
  // would otherwise re-enable the button mid-run (stage 43 — no dead clicks).
  els.button.disabled = name === "loading" || pending !== null;

  if (name === "empty") setStatus("", "");
  if (name === "loading") setStatus(detail.message || "Fetching agent-manifest.json…", "loading");
  if (name === "error") {
    setStatus(detail.title || "Failed to fetch", "error");
    els.error.querySelector(".err-title").textContent = detail.title || "Failed to fetch";
    els.error.querySelector(".err-reason").textContent = detail.reason || "Unknown error";
    els.error.querySelector(".err-hint").textContent = detail.hint || "";
  }
  if (name === "found" || name === "stream") setStatus(detail.message || "Streaming checks…", "ok");
  updateKeyChip();
}

/** Stage 23: reflect the BYOK state in our own chip (reads the visitor's localStorage only). */
function updateKeyChip() {
  const chip = document.getElementById("key-state");
  if (!chip) return;
  let profile = null;
  try { profile = getSelectedByokProfile(); } catch { profile = null; }
  const hasKey = !!(profile && profile.key && profile.key !== "demo");
  if (hasKey) {
    chip.dataset.state = "set";
    let host = "";
    try { host = profile.router ? new URL(profile.router).hostname : (profile.model || "custom"); } catch { host = profile.model || "custom"; }
    chip.textContent = `key set · ${host} — real model chat`;
  } else {
    chip.dataset.state = "none";
    chip.textContent = "no key · deterministic mock model";
  }
}

function setStatus(text, tone) {
  els.status.textContent = text;
  if (tone) els.status.dataset.tone = tone;
  else delete els.status.dataset.tone;
}

function onSubmit(event) {
  event.preventDefault();
  runAnalysis(els.input.value);
}

const BADGE = { pass: "PASS", fail: "FAIL", warn: "WARN", unverified: "UNVERIFIED" };

/** Stage 3.3: show the checked network (name, front agent, URL, status) and,
 *  when the manifest declares more than one, say plainly that only the first
 *  one is checked — a partial audit must never look like a full one. */
function renderNetworkLine(report) {
  const box = document.getElementById("stream-network");
  if (!box) return;
  const n = report && report.meta && report.meta.networks;
  if (!n || !Array.isArray(n.checked) || n.checked.length === 0) {
    box.hidden = true;
    box.replaceChildren();
    return;
  }
  const c = n.checked[0];
  box.replaceChildren();
  const add = (cls, text) => {
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = text;
    box.appendChild(span);
  };
  add(null, `Network: ${c.name || "—"} · front agent: ${c.frontMan || "—"} · ${c.url || "—"} · status: ${c.status}`);
  if (n.declared > 1) {
    add("net-limit", ` This release checks the first declared network only (declared: ${n.declared}, checked: 1).`);
  }
  box.hidden = false;
}

/** Stage 3.1: effect classes come from a LOCAL allowlist — imported data
 *  never supplies a CSS class verbatim. */
export const EFFECT_CLASS_ALLOW = new Set(["eff-read", "eff-write", "eff-irr", "eff-unknown"]);
export function effectClass(cls) {
  return EFFECT_CLASS_ALLOW.has(cls) ? cls : "eff-unknown";
}

/** Render one check row with DOM nodes + textContent only (no innerHTML with
 *  data — imported reports are untrusted). Exported for the safety tests. */
export function renderRow(check, prevStatus) {
  const row = document.createElement("div");
  row.className = "check-row";
  row.dataset.status = check.status;
  const add = (cls, text) => {
    const s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    row.appendChild(s);
    return s;
  };
  add("c-code", String(check.code ?? ""));
  // never echo a raw status as the badge label
  add("c-badge", BADGE[check.status] || BADGE.unverified);
  if (prevStatus && prevStatus !== check.status) {
    const delta = add("c-delta", `${prevStatus} → ${check.status}`);
    delta.title = `previous run: ${prevStatus}`;
  }
  add("c-ms", `${check.ms ?? 0} ms`);
  // Stage 42: a PASS/UNVERIFIED row reads conditionally, not as a failure.
  const cons = (check.status === "pass" || check.status === "unverified")
    ? `If broken: ${check.consequence}`
    : check.consequence;
  add("c-cons", cons);
  if (check.detail) add("c-detail", check.detail);
  els.rows.appendChild(row);
}

function summaryText(counts, total, durationMs) {
  const tail = typeof durationMs === "number" ? ` · ${durationMs} ms` : "";
  return `${total} checks · ${counts.pass} passed · ${counts.fail} failed · ${counts.warn} warned · ${counts.unverified} unverified${tail}`;
}

/* ---------- live stream (events from the analyze_site action) ---------- */

function beginRun(urlKey) {
  const prevRun = lastRuns.get(urlKey);
  const rev = document.getElementById("reverse");
  if (rev) rev.hidden = true; // no stale reverse info while re-running
  if (els.qaBlock) { els.qaBlock.hidden = true; els.qaLog.replaceChildren(); }
  pending = {
    started: false,
    counts: { pass: 0, fail: 0, warn: 0, unverified: 0 },
    prev: prevRun ? prevRun.statuses : null,
  };
}

function onStreamCheck(c) {
  if (!pending) return;
  if (!pending.started) {
    pending.started = true;
    els.rows.replaceChildren();
    setState("stream", { message: "Streaming checks…" });
  }
  pending.counts[c.status] = (pending.counts[c.status] || 0) + 1;
  renderRow(c, pending.prev ? pending.prev[c.code] : undefined);
  const total = Object.values(pending.counts).reduce((a, b) => a + b, 0);
  els.summary.textContent = summaryText(pending.counts, total);
}

/* ---------- main flow ---------- */

export const consentLog = []; // stage 31: every consent decision, attached to the report

function logConsent(entry) {
  consentLog.push({ ts: new Date().toISOString(), ...entry });
}

function attachConsentToReport() {
  if (!lastReport || !lastReport.meta) return;
  lastReport.meta.consentLog = consentLog.map((e) => ({ ...e }));
  window.__lastReport = lastReport; // debug/probe handle
}

/** Where the visitor's key would go (stage 32) — stated dynamically, never guessed. */
function keyRoutingText() {
  let profile = null;
  try { profile = getSelectedByokProfile(); } catch { profile = null; }
  if (profile && profile.key && profile.key !== "demo") {
    let host = "your model provider";
    try { host = profile.router ? new URL(profile.router).hostname : (profile.model || host); } catch { /* keep default */ }
    return `Key set — sent ONLY to ${host}. Never to the partner, never in a URL.`;
  }
  return "No key set — the deterministic mock runs everything locally; nothing is sent to any model provider.";
}

const CALL_EFFECT =
  "read — this call sends ONLY the request text; the partner's network runs locally in your browser. Nothing is booked, ordered or written on either site by this call.";
const SOFT_ERROR_HINT =
  "The partner may be offline or refusing calls — you can still explore the capability cards and the report on this page.";

/** The full consent → call → result chain (stages 31–32), shared by the quick
 *  button and the "Call" button on partner capability cards. */
async function partnerFlow(target, request, btn) {
  if (!runtime || !runtime.engine) {
    appendBubble("The assistant is still loading — try the partner call again in a moment.", true);
    return;
  }
  const decision = await showConsentCard({
    recipient: `${target.url}  (origin ${target.origin})`,
    capability: `${target.label} — cross-site network call`,
    payload: request,
    effect: CALL_EFFECT,
  });
  logConsent({ decision: decision === "call" ? "allowed" : "declined", peer: target.origin, payload: request });
  if (decision !== "call") {
    appendBubble("Cross-site call cancelled — nothing was sent.", true);
    attachConsentToReport();
    return;
  }

  if (btn) btn.disabled = true;
  try {
    const res = await askPartner(runtime.engine, target, request);
    if (res.ok) {
      appendResultCard(res);
      logConsent({ decision: "completed", peer: target.origin, answerChars: res.answer.length });
    } else {
      appendBubble(`Cross-site call did not complete: ${res.reason}\n\n${SOFT_ERROR_HINT}`, true);
      logConsent({ decision: "failed", peer: target.origin, reason: res.reason });
    }
  } finally {
    if (btn) btn.disabled = false;
    attachConsentToReport();
  }
}

/** Show the page's own consent card; resolves "call" | "cancel". Nothing is sent before "Call". */
function showConsentCard(data) {
  return new Promise((resolve) => {
    const card = document.getElementById("consent-card");
    if (!card) { resolve("cancel"); return; }
    document.getElementById("cc-recipient").textContent = data.recipient;
    document.getElementById("cc-capability").textContent = data.capability;
    document.getElementById("cc-payload").textContent = data.payload;
    document.getElementById("cc-effect").textContent = data.effect;
    document.getElementById("cc-key").textContent = keyRoutingText();
    card.hidden = false;
    card.scrollIntoView({ block: "nearest" });

    const finish = (decision) => {
      card.hidden = true;
      callBtn.removeEventListener("click", onCall);
      cancelBtn.removeEventListener("click", onCancel);
      resolve(decision);
    };
    const onCall = () => finish("call");
    const onCancel = () => finish("cancel");
    const callBtn = document.getElementById("cc-call");
    const cancelBtn = document.getElementById("cc-cancel");
    callBtn.addEventListener("click", onCall, { once: true });
    cancelBtn.addEventListener("click", onCancel, { once: true });
  });
}

/** Result card after the call: the peer's raw response, verbatim. */
function appendResultCard(res) {
  if (!els.qaLog) return;
  const wrap = document.createElement("div");
  wrap.className = "qa-a qa-result";
  const head = document.createElement("div");
  head.className = "qr-head";
  head.textContent = `Cross-site result · ${res.peer} · ${res.answer.length} chars (raw)`;
  const keyLine = document.createElement("div");
  keyLine.className = "qr-key";
  keyLine.textContent = `Key routing: ${keyRoutingText()}`;
  const pre = document.createElement("pre");
  pre.className = "qr-raw";
  pre.textContent = res.answer;
  wrap.appendChild(head);
  wrap.appendChild(keyLine);
  wrap.appendChild(pre);
  els.qaLog.appendChild(wrap);
}

function appendBubble(text, isAnswer = false) {
  if (!els.qaLog) return;
  const div = document.createElement("div");
  div.className = isAnswer ? "qa-a" : "qa-q";
  div.textContent = text;
  els.qaLog.appendChild(div);
}

async function runAnalysis(raw) {
  if (pending) return; // ignore re-submission while a run is in progress
  const urlKey = String(raw).trim();
  beginRun(urlKey);
  els.download.hidden = true;
  setState("loading", {
    message: runtime && runtime.engine
      ? "Asking the coordinator to run the audit…"
      : "Fetching agent-manifest.json …",
  });

  let result = null;

  // Path A (stage 21): through the runtime — coordinator → auditor → action.
  if (runtime && runtime.engine) {
    window.__usedRuntime = false;
    result = await runThroughRuntime(raw);
    if (result) window.__usedRuntime = true;
  }

  // Path B (documented fallback): direct engine-free checks.
  if (!result) {
    window.__usedFallback = true;
    result = await runChecks(raw, { onCheck: onStreamCheck });
  }

  completeRun(result, urlKey);
}

function runThroughRuntime(raw) {
  return new Promise((resolve) => {
    let done = null;
    const onDone = (e) => { done = e.detail; };
    window.addEventListener("obs:done", onDone);

    const settle = () => {
      window.removeEventListener("obs:done", onDone);
      resolve(done);
    };
    const guard = setTimeout(settle, 20000);

    runtime.engine
      .run(`Audit this site and report its checks: ${raw}`)
      .catch(() => { /* engine error → caller falls back */ })
      .then(() => {
        // give the obs:done event a moment to arrive after the answer
        setTimeout(() => { clearTimeout(guard); settle(); }, 400);
      });
  });
}

function completeRun(result, urlKey) {
  pending = null;

  if (result.state === "invalid") {
    els.stream.hidden = true;
    setState("error", {
      title: "Not a valid URL",
      reason: result.reason,
      hint: "Enter a full address, for example: https://example.com/",
    });
    els.input.focus();
    return;
  }

  const streamed = !els.rows.hidden && els.rows.childElementCount > 0;
  if (streamed) els.summary.textContent = summaryText(result.summary, result.checks.length, result.durationMs);

  if (result.state !== "found") {
    setState("error", { ...errorFor(result), keepStream: streamed });
    return;
  }

  lastRuns.set(urlKey, {
    statuses: Object.fromEntries(result.checks.map((c) => [c.code, c.status])),
  });

  lastReport = buildReport(result, result.target);
  renderNetworkLine(lastReport);
  els.download.hidden = false;
  const caps = lastReport.capabilities || [];
  renderCards(caps);
  renderReverse(result.site);
  if (els.qaBlock) els.qaBlock.hidden = false;
  setState("found", {
    message: `Manifest found. ${summaryText(result.summary, result.checks.length, result.durationMs)}`,
    cards: caps.length > 0,
  });
}

/** Stage 25: reverse direction — who can call this site (shown only when described). */
export function renderReverse(site) {
  const section = document.getElementById("reverse");
  const list = document.getElementById("reverse-list");
  if (!section || !list) return;
  const data = site && site.manifest ? extractReverse(site.manifest.data) : null;
  if (!data) {
    section.hidden = true;
    return;
  }
  // Stage 3.1: DOM nodes + textContent — manifest data never becomes markup.
  list.replaceChildren(
    ...data.items.map((i) => {
      const li = document.createElement("li");
      const kind = document.createElement("span");
      kind.className = "rev-kind";
      kind.textContent = String(i.kind ?? "");
      li.appendChild(kind);
      li.appendChild(document.createTextNode(String(i.text ?? "")));
      return li;
    }),
  );
  section.hidden = false;
}

/** Stage 24: render capability cards (SCHEMA §3) under the report.
 *  Stage 3.1: built with DOM nodes + textContent only; the effect class is
 *  mapped through the local allowlist, never taken from the data. */
export function renderCards(caps) {
  const grid = document.getElementById("card-grid");
  if (!grid) return;
  grid.replaceChildren();
  const el = (cls, text) => {
    const n = document.createElement("div");
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  for (const c of caps) {
    const card = document.createElement("article");
    card.className = "cap-card";

    const head = el("cap-head");
    const tool = document.createElement("span");
    tool.className = "cap-tool";
    tool.textContent = String(c.tool ?? "");
    const eff = c.effect || { text: "effect not declared", cls: "eff-unknown" };
    const effSpan = document.createElement("span");
    effSpan.className = "cap-eff";
    effSpan.classList.add(effectClass(eff.cls));
    effSpan.textContent = String(eff.text ?? "");
    head.appendChild(tool);
    head.appendChild(effSpan);

    const kindLine = el("cap-kind");
    kindLine.textContent = `${c.kind ?? ""} · owner: `;
    const owner = document.createElement("strong");
    owner.textContent = String(c.agent ?? "");
    kindLine.appendChild(owner);

    card.appendChild(head);
    card.appendChild(kindLine);
    card.appendChild(el("cap-desc", c.description || ""));
    card.appendChild(el("cap-args", c.argsSummary || "arguments not described in the published files"));
    if (c.conditions) card.appendChild(el("cap-cond", c.conditions));

    if (c.kind === "partner network" && /^https?:\/\//.test(String(c.tool))) {
      const act = el("cap-actions");
      const callBtn = document.createElement("button");
      callBtn.type = "button";
      callBtn.className = "btn-mini";
      callBtn.dataset.callUrl = String(c.tool);   // dataset: property, not markup
      callBtn.dataset.callLabel = String(c.description || "Partner site").split("—")[0].trim().slice(0, 60);
      callBtn.textContent = "Call this partner";
      act.appendChild(callBtn);
      card.appendChild(act);
    }
    grid.appendChild(card);
  }
}

function errorFor(result) {
  const site = result.site || {};
  const last = site.attempt || site.last || {};
  switch (result.state) {
    case "no-files":
      return {
        title: "No agent files published",
        reason: `${result.target} — every known location answered 404`,
        hint: "This site does not publish agent-manifest.json, so no conforming caller can discover its agents. Try another URL — the spec repository's docs/agentic_websites.md lists sites that do publish.",
      };
    case "unreadable":
      return {
        title: "Files not readable from the browser",
        reason: `cross-origin read blocked or host unreachable (${last.url || result.target})`,
        hint: "Reported as UNVERIFIED, not as a failure: the files may exist — this browser is simply not allowed to read them. No proxy is used by design. Check the address, or analyze a site that allows cross-origin reads.",
      };
    case "timeout":
      return {
        title: "Timed out",
        reason: `no response within 8 s (${last.url || result.target})`,
        hint: "The host accepted the connection but never answered, or answers too slowly. Wait a moment and press Analyze again.",
      };
    case "not-agent":
      return {
        title: "Not an agent site",
        reason: `${last.url || result.target} returned HTML/invalid JSON instead of a manifest`,
        hint: `Preview: ${(last.preview || "").slice(0, 100)} — check the address: a normal website has no agent manifest.`,
      };
    default:
      return { title: "Unknown state", reason: String(result.state) };
  }
}

/* ---------- report export / import (stage 20) ---------- */

function onDownload() {
  if (!lastReport) return;
  const blob = new Blob([serializeReport(lastReport)], { type: "application/json" });
  const a = document.createElement("a");
  const host = (() => { try { return new URL(lastReport.url).hostname.replace(/[^a-z0-9.-]/gi, "_"); } catch { return "report"; } })();
  a.href = URL.createObjectURL(blob);
  a.download = `observatory-report-${host}-${lastReport.timestamp.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  setStatus(`Report saved: ${a.download}`, "ok");
}

async function onImport(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  // Stage 3.1: refuse oversized files before even reading them; a failed
  // import must leave the current report untouched (catch below).
  if (file.size > MAX_IMPORT_BYTES) {
    setState("error", {
      title: "File too large",
      reason: `${file.name} is ${file.size} bytes — the limit is ${MAX_IMPORT_BYTES} bytes`,
      hint: "Export a report from this page (Download report) and import that file.",
      keepStream: true,
    });
    event.target.value = "";
    return;
  }
  try {
    const report = parseReport(await file.text());
    renderReport(report);
    lastReport = report;
    els.download.hidden = false;
  } catch (err) {
    setState("error", {
      title: "Cannot load this report",
      reason: err.message,
      hint: "Expected a JSON file exported by this page (schemaVersion, checks[], meta.notice).",
      keepStream: true,
    });
  } finally {
    event.target.value = "";
  }
}

/** Stage 26: deterministic, report-grounded answers for the quick-reply buttons.
 *  Pure function of the report — cannot invent anything that is not in it. */
export function buildAnswer(report, kind) {
  if (!report || !Array.isArray(report.checks)) return "";
  const count = (s) => report.checks.filter((c) => c.status === s).length;

  if (kind === "summary") {
    const notice = (report.meta && report.meta.notice) || "";
    return `Report for ${report.url} — spec ${String(report.specCommit || "").slice(0, 7)}: `
      + `${report.checks.length} checks · ${count("pass")} passed · ${count("fail")} failed · `
      + `${count("warn")} warned · ${count("unverified")} unverified. ${notice}`;
  }

  if (kind === "failures") {
    const bad = report.checks.filter((c) => c.status === "fail" || c.status === "warn");
    if (!bad.length) {
      return `No failing or warned checks in this report (${report.checks.length} checks — everything passed or is unverified).`;
    }
    return bad
      .map((c) => `${c.code} ${c.id} — ${c.status.toUpperCase()}: ${c.detail || "no detail"}\n    → ${c.consequence}`)
      .join("\n\n");
  }

  if (kind === "call") {
    const caps = Array.isArray(report.capabilities) ? report.capabilities : [];
    if (!caps.length) return "No capabilities are published in this site's files.";
    return caps
      .map((c) => `${c.tool} (${c.kind}) — effect: ${c.effect ? c.effect.text : "not declared"}; owner: ${c.agent}\n    args: ${c.argsSummary || "not described"}${c.conditions ? `\n    conditions: ${c.conditions}` : ""}`)
      .join("\n\n");
  }

  return "";
}

/** Render a full report (fresh run or imported) into the stream area. */
function renderReport(report) {
  pending = null;
  els.stream.hidden = false;
  els.empty.hidden = true;
  els.loading.hidden = true;
  els.error.hidden = true;
  els.rows.replaceChildren();
  const counts = { pass: 0, fail: 0, warn: 0, unverified: 0 };
  for (const c of report.checks) {
    counts[c.status] = (counts[c.status] || 0) + 1;
    renderRow(c);
  }
  els.summary.textContent = summaryText(counts, report.checks.length, report.meta && report.meta.durationMs);
  const caps = report.capabilities || [];
  renderCards(caps);
  els.cards.hidden = caps.length === 0;
  const rev = document.getElementById("reverse");
  if (rev) rev.hidden = true; // an imported report carries no manifest for reverse info
  if (els.qaBlock) { els.qaLog.replaceChildren(); els.qaBlock.hidden = false; }
  renderNetworkLine(report);
  setStatus(`Loaded report for ${report.url} (generated ${report.timestamp}).`, "ok");
}
