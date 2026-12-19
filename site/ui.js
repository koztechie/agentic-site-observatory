// Dashboard state machine: empty → loading → error, plus placeholders for the
// stream and capability-card areas that stages 15–17 fill with real data.
// No backend: every state is reachable in the browser alone.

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

/** Switch the visible state: "empty" | "loading" | "error" | "stream". */
export function setState(name, detail = {}) {
  const show = (el, on) => { if (el) el.hidden = !on; };
  show(els.empty, name === "empty");
  show(els.loading, name === "loading");
  show(els.error, name === "error");
  show(els.stream, name === "stream");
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
  if (name === "stream") setStatus(detail.message || "Analysis complete.", "ok");
}

function setStatus(text, tone) {
  els.status.textContent = text;
  if (tone) els.status.dataset.tone = tone;
  else delete els.status.dataset.tone;
}

function onSubmit(event) {
  event.preventDefault();
  const raw = els.input.value.trim();

  let target;
  try {
    target = new URL(raw);
    if (!/^https?:$/.test(target.protocol)) throw new Error("protocol");
  } catch {
    setState("error", {
      title: "Not a valid URL",
      reason: raw ? `“${raw}” is not an http(s) URL` : "the URL field is empty",
      hint: "Enter a full address, for example: https://example.com/",
    });
    els.input.focus();
    return;
  }

  runAnalysis(target.href);
}

// The real fetch arrives with stage 15; until then the skeleton shows the
// loading state and then a truthful error explaining what is not connected yet.
function runAnalysis(url) {
  setState("loading", { message: `Fetching ${new URL(url).origin}/agent-manifest.json …` });
  window.setTimeout(() => {
    setState("error", {
      title: "Analysis engine not connected yet",
      reason: `fetch(${JSON.stringify(url)}) — wired in the next build (stage 15)`,
      hint: "This is the error state of the UI skeleton; empty and loading states work as designed.",
    });
  }, 1200);
}
