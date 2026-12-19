// Dashboard state machine: empty → loading → error/stream, plus placeholders for
// the check stream and capability cards that stages 16–17 and 24 fill.
// The real fetch layer lives in fetcher.js (native fetch, no backend).

import { inspectSite } from "./fetcher.js";

const els = {};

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

  els.form.addEventListener("submit", onSubmit);
  setState("empty");
}

/** Switch the visible state: "empty" | "loading" | "error" | "found". */
export function setState(name, detail = {}) {
  const show = (el, on) => { if (el) el.hidden = !on; };
  show(els.empty, name === "empty");
  show(els.loading, name === "loading");
  show(els.error, name === "error");
  show(els.stream, name === "found" || name === "stream");
  show(els.cards, name === "stream");

  els.button.disabled = name === "loading";

  if (name === "empty") setStatus("", "");
  if (name === "loading") setStatus(detail.message || "Fetching agent-manifest.json…", "loading");
  if (name === "error") {
    setStatus(detail.title || "Failed to fetch", "error");
    els.error.querySelector(".err-title").textContent = detail.title || "Failed to fetch";
    els.error.querySelector(".err-reason").textContent = detail.reason || "Unknown error";
    els.error.querySelector(".err-hint").textContent = detail.hint || "";
  }
  if (name === "found" || name === "stream") setStatus(detail.message || "Manifest found.", "ok");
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

async function runAnalysis(raw) {
  setState("loading", { message: "Fetching agent-manifest.json …" });
  const result = await inspectSite(raw);
  setStateFor(result);
}

function setStateFor(result) {
  switch (result.state) {
    case "invalid":
      setState("error", {
        title: "Not a valid URL",
        reason: result.reason,
        hint: "Enter a full address, for example: https://example.com/",
      });
      break;
    case "found": {
      const manifestUrl = result.manifest.url;
      const net = result.network && result.network.kind === "ok" ? ` · network parsed` : "";
      setState("found", { message: `Manifest found at ${manifestUrl}${net}. Checks arrive with the next build.` });
      break;
    }
    case "no-files":
      setState("error", {
        title: "No agent files published",
        reason: `${result.target} — every known location answered 404`,
        hint: "This site does not publish agent-manifest.json, so no conforming caller can discover its agents.",
      });
      break;
    case "unreadable":
      setState("error", {
        title: "Files not readable from the browser",
        reason: `cross-origin read blocked or host unreachable (${result.last && result.last.url})`,
        hint: "Reported as UNVERIFIED, not as a failure: the files may exist — this browser is simply not allowed to read them. No proxy is used by design.",
      });
      break;
    case "timeout":
      setState("error", {
        title: "Timed out",
        reason: `no response within 8 s (${result.last && result.last.url})`,
        hint: "The host accepted the connection but never answered, or answers too slowly.",
      });
      break;
    case "not-agent":
      setState("error", {
        title: "Not an agent site",
        reason: `${result.attempt.url} returned HTML/invalid JSON instead of a manifest`,
        hint: `Preview: ${(result.attempt.preview || "").slice(0, 100)}`,
      });
      break;
    default:
      setState("error", { title: "Unknown state", reason: String(result.state) });
  }
}
