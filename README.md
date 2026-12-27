# Agentic Site Observatory

**Agentic Site Observatory turns an agentic website's public declarations into inspectable evidence: what it exposes, who can call it, under which conditions, and what happens when another agent actually calls it.**

**[Live demo](https://koztechie.github.io/agentic-site-observatory/)** · **[Demo video (1:53)](https://youtu.be/RJscw3dNKAA)** · **[Mirror](https://agentic-site-observatory.netlify.app)** · **[GitHub](https://github.com/koztechie/agentic-site-observatory)** · **[Report format](components/report-format/)** · **[Docs](docs/)** · **[License](LICENSE)**

![Agentic Site Observatory — a live report: 12 checks, 12 passed, with the honesty banner and OBS-* check codes](docs/screenshots/readme-hero.png)

**Screenshots** (submission set, 2560×1440): [empty state](docs/screenshots/final-1-empty.png) · [streaming checks](docs/screenshots/final-2-stream.png) · [capability cards](docs/screenshots/final-3-cards.png) · [consent card](docs/screenshots/final-4-consent.png) · [cross-site result](docs/screenshots/final-5-cross-site-result.png) · [report banner](docs/screenshots/final-6-report-banner.png)

> **Status: competition beta — ready for public demonstration.** An entry for the
> [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (submission deadline
> 11 January 2027) by [Eugene Kozlovsky (koztechie)](https://github.com/koztechie).
> Confirmed by final tests (27 December 2026): the official `check_site.mjs` returns **PASS, 0 FAIL on all three public endpoints** ([logs + environment](docs/baseline/STAGE1-CHECKS.md)), the self-contained suite
> passes **`npm test` 12/12 fixtures**, and the full demo runs **without any key or account**
> ([rehearsed script](docs/DEMO-SCRIPT.md)).

## What it does

- **Live URL analysis** — file-level spec checks (`OBS-*` codes) with timing and a clear split of errors / warnings / unverified properties, streamed in the browser.
- **Capability discovery** — the target's agents, tools, argument schemas, effects (read/write/irreversible), partner URLs and their conditions, as actionable cards.
- **One real cross-site call** — through the compatible runtime, behind an explicit consent card that shows the exact recipient, payload and effect before anything is sent.
- **Reproducible, machine-readable reports** — a standalone reusable component (see [`components/report-format/`](components/report-format/), format v1.2).

## Why this is different

- **Not a pass/fail verdict — caller-facing evidence.** The official `check_site.mjs` says *pass/fail*; Observatory explains **what each failure means for a caller**, which properties are merely *unverified*, and under which conditions — in the browser, for any URL, in seconds. It **complements** that checker; it does not replace it.
- **Capability cards** (arguments, owners, effects, conditions) **and the reverse direction** — *who can call this site*, not just what it claims.
- **An exportable, reproducible report** — deterministic JSON you can diff, attach to an issue or feed to your own tooling (`components/report-format/`, schema v1.2).
- **A real, consent-gated partner invocation** — the exact payload and key routing are shown before you press Call; Cancel sends nothing (measured: zero requests).
- **Honest by construction** — `OBS-*` codes are Observatory's own diagnostics, not relabeled official results; *conformance is not trust; consent is not safety*.

## How it works

1. **Agent network** — the site itself is a conforming open agentic website: a two-agent network (`coordinator` → `auditor`) published as `agent-manifest.json` + `observatory.network.json`, running in the browser via the spec's runtime.
2. **Site action** — asking for a report dispatches the grounded `website_analyze_site` action; the auditor runs it and streams each check back (`obs:check` events).
3. **Report** — checks render live into a deterministic JSON report (export/import, byte-exact round-trip), plus capability cards generated from the published files.
4. **Partner call (optional)** — a consent card shows origin, payload, effect and key routing; on **Call**, the partner's network executes **in your visitor's browser** and the answer comes back tagged with its provenance (`origin` / `network` / `agent`).

## Verification

- Official checker, three public endpoints — **PASS, 0 FAIL** each: primary, mirror, partner (re-verified 27 December 2026 after the final fix; the current upstream checker was also run with PASS/0 FAIL — full logs, environment and per-INFO explanations: [`docs/baseline/STAGE1-CHECKS.md`](docs/baseline/STAGE1-CHECKS.md)).
- `npm test` — 12 fixtures + reproducibility + quick answers + capability cards + safe-report-import + browser-loading limits + component equivalence (malicious JSON rejected, no HTML/handler creation) + UI regressions; self-contained in a fresh clone.
- Keyless walkthrough from a clean browser profile: analyze → report → cards → consent → call → export ([`docs/DEMO-FALLBACKS.md`](docs/DEMO-FALLBACKS.md)). Evidence map for the judging criteria: [`docs/JUDGING-EVIDENCE.md`](docs/JUDGING-EVIDENCE.md).

- CI — GitHub Actions [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `npm test`, JSON/schema validation, secret scan and license-notice checks on every push, PR and manual dispatch, with no personal secrets.

## Quick start

The site is fully static — clone and serve the `site/` folder with any static server (same-origin analysis works out of the box):

```bash
git clone https://github.com/koztechie/agentic-site-observatory
cd agentic-site-observatory
python3 -m http.server 8099 --directory site   # → http://localhost:8099/
npm test                                        # 12/12 fixtures, no external repos needed
```

**Requirements:** Node.js **22+** (pinned in `.nvmrc` / `package.json` `engines`; `nvm use` picks it up). The test suite is self-contained: vendored fixtures in `tests/fixtures/`, local-only HTTP servers, no API keys, no accounts, no absolute paths outside the repo — a plain `git clone` into an empty directory is enough for `npm test` to pass.

For cross-origin reads of our agent files during local testing, use the spec repo's CORS server (`serve_site.mjs`, pinned commit in [`docs/SPEC-COMMIT.txt`](docs/SPEC-COMMIT.txt)); demo recipes for the full scenario (three terminals, partner, video order) are in [`docs/DEMO-URL.md`](docs/DEMO-URL.md).

## Limitations

- **File-level diagnostics, not a conformance verdict.** The browser checks mirror the *file-level* logic of the Stage-1 checker; the authoritative run is `check_site.mjs` (Node + Chrome), which this site does not execute. `OBS-*` ≠ official checker codes (each check names its official counterpart in `sourceRuleId`).
- **Mock model by default.** The demo runs on a deterministic mock router (the UI says **MOCK LLM — no real model**). Real LLM inference happens only if *you* add your own key (BYOK, stored in your browser); without one, the checker's `P2` real-model check stays `INFO` — we do not claim real-model inference was verified.
- **One network per report.** If a manifest declares several networks, the report checks the **first declared one** and states the `declared`/`checked` counts explicitly (`meta.networks`) — it never presents itself as a full audit of all networks.
- **Some properties stay UNVERIFIED** by design: cross-origin reads the browser blocks, timeouts, and reference resolution for unknown agents/tools (official `N6`/`N8` territory) are outside our file-level checks.
- **The public partner** is a configuration-modified copy of a spec-repo example ([`docs/RISKS.md`](docs/RISKS.md), stages 30/38).
- **Bounded browser loading, no full SSRF shield.** Every downloaded response is capped at 5 MB, each audit at 40 fetches / 30 s, and one network per run (the first declared — see above). Only `http(s)` targets are accepted; obvious loopback/private/link-local addresses are refused unless **you run the site itself locally** (explicit local mode), and final URLs after redirects are re-checked. This is *not* a complete DNS-rebinding/SSRF protection: we refuse obvious literals and rely on the browser's CORS/same-origin model — no CORS bypass, no proxy; anything unreadable stays `UNVERIFIED`, never masked as a pass.
- **No safety claims, ever** — reports state facts, conditions and consequences only.

## Who it's for

- **Site owners** — see what is published, what outsiders cannot read, and what to fix.
- **Agent-runtime developers** — which capabilities exist, and under what conditions third parties can call them.
- **Integration teams** — verify cross-origin discovery, consent and practical compatibility before connecting a partner network.
- **Researchers & evaluators** — a portable, versioned JSON report as evidence.

## Built on

- [Open Agentic Web specification](https://github.com/cognizant-ai-labs/agentic-web) — pinned commits recorded in [`docs/SPEC-COMMIT.txt`](docs/SPEC-COMMIT.txt) (normative-at-start `e4a8727`, verified-with `b33d11b`; current upstream `287d599` also verified PASS/0 FAIL)
- The spec repo's browser `runtime` and `build_network.mjs` (Apache-2.0, our modifications: [`site/runtime/MODIFICATIONS.md`](site/runtime/MODIFICATIONS.md))
- Vanilla HTML/CSS/JavaScript — standard open web technologies only

## Repository layout

```
/site                        # the agentic site itself (static: manifest, network, runtime, UI)
/docs                        # checklists, deploy guide, demo scripts, baseline logs, posts
/components/report-format/   # standalone, reusable report format (published for the community)
/tests                       # self-contained fixture suite (npm test)
```

## Author

**Eugene Kozlovsky** — [github.com/koztechie](https://github.com/koztechie)

## Contact

Questions, bugs or suggestions → **[GitHub Issues](https://github.com/koztechie/agentic-site-observatory/issues)**.

## License

Original code is [MIT](LICENSE). The bundled browser runtime under `site/runtime/` (including the prebuilt `generated/` bundle) and the vendored pizza fixture under `tests/fixtures/pizza/` come from the upstream `cognizant-ai-labs/agentic-web` repository and are licensed under **Apache License 2.0** — see [`site/runtime/LICENSE.txt`](site/runtime/LICENSE.txt). Our modifications to the runtime are listed in [`site/runtime/MODIFICATIONS.md`](site/runtime/MODIFICATIONS.md); the full third-party inventory is in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).