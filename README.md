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

Coming with the first working slice (see the challenge deadline: January 11, 2027).

## License

[MIT](LICENSE)
