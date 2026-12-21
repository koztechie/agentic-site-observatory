# Agentic Site Observatory

**Know what an agentic website exposes, under what conditions, and what happens when you call it.**

Paste a site URL → a live report of its public agent files (`agent-manifest.json`, `.network.json`),
its capabilities and their conditions, plus one consent-gated real cross-site call —
delivered through the Observatory's own conforming two-agent site.

> **Status: under active construction.** Built for the
> [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) by
> [koztechie](https://github.com/koztechie). Not yet a usable release.

## Live

- **Primary:** https://koztechie.github.io/agentic-site-observatory/ (GitHub Pages, deploys on push)
- **Mirror:** https://agentic-site-observatory.netlify.app (Netlify)
- Both serve all public agent files with `Access-Control-Allow-Origin: *` — see [`docs/DEPLOY.md`](docs/DEPLOY.md).

## What this will be

- **Live URL analysis** — file-level spec checks with codes, timing, and a clear split of
  errors / warnings / unverified properties, streamed in the browser.
- **Capability discovery** — the target's agents, tools, argument schemas, effects
  (read/write/irreversible), partner URLs and their conditions, as actionable cards.
- **One real cross-site call** — through the compatible runtime, behind an explicit consent card
  that shows exactly what will be sent.
- **Reproducible, machine-readable reports** — a standalone reusable component
  (see [`components/report-format/`](components/report-format/)).

**Honesty by design:** reports mirror the *file-level* logic of the spec's Stage-1 checker;
the authoritative run is `check_site.mjs` (Node + Chrome), which this site does not execute in the
browser. *Conformance is not trust; consent is not safety* — every report says so.

## Built on

- [Open Agentic Web specification (MVP Profile 0.3)](https://github.com/cognizant-ai-labs/agentic-web)
  — pinned commit recorded in [`docs/SPEC-COMMIT.txt`](docs/SPEC-COMMIT.txt)
- The spec repo's browser `runtime` and `build_network.mjs`
- Vanilla HTML/CSS/JavaScript — standard open web technologies only

## Repository layout

```
/site                        # the agentic site itself (static: manifest, network, runtime, UI)
/docs                        # conformance checklist, spec pin, local copies of challenge rules
/components/report-format/   # standalone, reusable report format (published for the community)
```

## Local development

The site is fully static — clone and serve the `site/` folder with any static
server (same-origin analysis works out of the box):

```bash
git clone https://github.com/koztechie/agentic-site-observatory
cd agentic-site-observatory
python3 -m http.server 8099 --directory site   # → http://localhost:8099/
npm test                                        # 6/6 fixtures, no external repos needed
```

**Requirements:** Node.js **22+** (pinned in `.nvmrc` / `package.json` `engines`;
`nvm use` picks it up). The test suite is self-contained: vendored fixtures in
`tests/fixtures/`, local-only HTTP servers, no API keys, no accounts, no
absolute paths outside the repo — a plain `git clone` into an empty directory is
enough for `npm test` to pass.

For cross-origin reads of our agent files during local testing, use the spec
repo's CORS server (`serve_site.mjs`, pinned commit in
[`docs/SPEC-COMMIT.txt`](docs/SPEC-COMMIT.txt)); demo recipes for the full
scenario (three terminals, partner, video order) are in
[`docs/DEMO-URL.md`](docs/DEMO-URL.md).

## License

Original code is [MIT](LICENSE). The bundled browser runtime under
`site/runtime/` (including the prebuilt `generated/` bundle) and the vendored
pizza fixture under `tests/fixtures/pizza/` come from the upstream
`cognizant-ai-labs/agentic-web` repository and are licensed under
**Apache License 2.0** — see [`site/runtime/LICENSE.txt`](site/runtime/LICENSE.txt).
Our modifications to the runtime are listed in
[`site/runtime/MODIFICATIONS.md`](site/runtime/MODIFICATIONS.md); the full
third-party inventory is in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
