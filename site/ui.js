// Dashboard state machine + live check stream.
// Flow: empty → loading → stream (each check rendered the moment it completes)
//      → final summary; fetch failures show an error state that keeps the
//        partial stream visible, because "unverified" rows are information too.

import { runChecks } from "./checks.js";
import { buildReport, serializeReport, parseReport } from "./report.js";

const els = {};
const lastRuns = new Map(); // url → { statuses: {code: status} }
let lastReport = null;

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
  setState("empty");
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
    show(els.cards, name === "stream" && !!detail.cards);
  }

  els.button.disabled = name === "loading";

  if (name === "empty") setStatus("", "");
  if (name === "loading") setStatus(detail.message || "Fetching agent-manifest.json…", "loading");
  if (name === "error") {
    setStatus(detail.title || "Failed to fetch", "error");
    els.error.querySelector(".err-title").textContent = detail.title || "Failed to fetch";
    els.error.querySelector(".err-reason").textContent = detail.reason || "Unknown error";
    els.error.querySelector(".err-hint").textContent = detail.hint || "";
  }
  if (name === "found" || name === "stream") setStatus(detail.message || "Streaming checks…", "ok");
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

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function renderRow(check, prevStatus) {
  const row = document.createElement("div");
  row.className = "check-row";
  row.dataset.status = check.status;
  const delta = prevStatus && prevStatus !== check.status
    ? `<span class="c-delta" title="previous run: ${prevStatus}">${prevStatus} → ${check.status}</span>`
    : "";
  row.innerHTML =
    `<span class="c-code">${escapeHtml(check.code)}</span>` +
    `<span class="c-badge">${BADGE[check.status] || check.status}</span>` +
    delta +
    `<span class="c-ms">${check.ms ?? 0} ms</span>` +
    `<span class="c-cons">${escapeHtml(check.consequence)}</span>` +
    (check.detail ? `<span class="c-detail">${escapeHtml(check.detail)}</span>` : "");
  els.rows.appendChild(row);
}

function summaryText(counts, total, durationMs) {
  const tail = typeof durationMs === "number" ? ` · ${durationMs} ms` : "";
  return `${total} checks · ${counts.pass} passed · ${counts.fail} failed · ${counts.warn} warned · ${counts.unverified} unverified${tail}`;
}

async function runAnalysis(raw) {
  const urlKey = String(raw).trim();
  const prevRun = lastRuns.get(urlKey);
  const counts = { pass: 0, fail: 0, warn: 0, unverified: 0 };
  let streamStarted = false;

  setState("loading", { message: "Fetching agent-manifest.json …" });

  const result = await runChecks(raw, {
    onCheck: (c) => {
      if (!streamStarted) {
        streamStarted = true;
        els.rows.innerHTML = "";
        setState("stream", { message: "Streaming checks…" });
      }
      counts[c.status] = (counts[c.status] || 0) + 1;
      const prev = prevRun && prevRun.statuses[c.code];
      renderRow(c, prev);
      els.summary.textContent = summaryText(counts, Object.values(counts).reduce((a, b) => a + b, 0));
    },
  });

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

  // Final summary always from the engine's own numbers.
  if (streamStarted) els.summary.textContent = summaryText(result.summary, result.checks.length, result.durationMs);

  if (result.state !== "found") {
    setState("error", { ...errorFor(result), keepStream: streamStarted });
    return;
  }

  lastRuns.set(urlKey, {
    statuses: Object.fromEntries(result.checks.map((c) => [c.code, c.status])),
  });

  // Stage 20: deterministic report + export
  lastReport = buildReport(result, result.target);
  els.download.hidden = false;
  setState("found", { message: `Manifest found. ${summaryText(result.summary, result.checks.length, result.durationMs)}` });
}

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

/** Render a full report (fresh run or imported) into the stream area. */
function renderReport(report) {
  els.stream.hidden = false;
  els.empty.hidden = true;
  els.loading.hidden = true;
  els.error.hidden = true;
  els.rows.innerHTML = "";
  const counts = { pass: 0, fail: 0, warn: 0, unverified: 0 };
  for (const c of report.checks) {
    counts[c.status] = (counts[c.status] || 0) + 1;
    renderRow(c);
  }
  els.summary.textContent = summaryText(counts, report.checks.length, report.meta && report.meta.durationMs);
  setStatus(`Loaded report for ${report.url} (generated ${report.timestamp}).`, "ok");
}

function errorFor(result) {
  const site = result.site || {};
  const last = (site.attempt || site.last || {});
  switch (result.state) {
    case "no-files":
      return {
        title: "No agent files published",
        reason: `${result.target} — every known location answered 404`,
        hint: "This site does not publish agent-manifest.json, so no conforming caller can discover its agents.",
      };
    case "unreadable":
      return {
        title: "Files not readable from the browser",
        reason: `cross-origin read blocked or host unreachable (${last.url || result.target})`,
        hint: "Reported as UNVERIFIED, not as a failure: the files may exist — this browser is simply not allowed to read them. No proxy is used by design.",
      };
    case "timeout":
      return {
        title: "Timed out",
        reason: `no response within 8 s (${last.url || result.target})`,
        hint: "The host accepted the connection but never answered, or answers too slowly.",
      };
    case "not-agent":
      return {
        title: "Not an agent site",
        reason: `${last.url || result.target} returned HTML/invalid JSON instead of a manifest`,
        hint: `Preview: ${(last.preview || "").slice(0, 100)}`,
      };
    default:
      return { title: "Unknown state", reason: String(result.state) };
  }
}
