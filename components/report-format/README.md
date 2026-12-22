# Observatory Report Format

The machine-readable report Agentic Site Observatory exports for any URL it audits —
**open, deterministic, diffable**. This folder is the reusable component: the human spec,
the machine schema, a **standalone reader/writer** and real example reports. No Observatory
UI needed to consume it.

| File | What it is |
|---|---|
| [`SCHEMA.md`](SCHEMA.md) | Human specification: fields, statuses, code registry, versioning, provenance (v1.2, DRAFT contract) |
| [`observatory-report.schema.json`](observatory-report.schema.json) | Machine-readable JSON Schema (draft-07) |
| [`report-format.js`](report-format.js) | **Standalone reference implementation** — `parseReport` / `serializeReport` / `reportForCompare`, zero imports, zero dependencies, works in Node 18+ or a browser |
| [`examples/passing.json`](examples/passing.json) | Report from the fixture suite: all checks pass (one loopback warn) |
| [`examples/failing.json`](examples/failing.json) | Report from the fixture suite: substitutions, missing grounding, no runtime — real failures |
| [`examples/partial-unverified.json`](examples/partial-unverified.json) | Report from the fixture suite: cross-origin reads blocked — mostly UNVERIFIED, never promoted to pass |
| [`examples/real-production.json`](examples/real-production.json) | **A real network run**: our engine against the public partner site, 12/12 pass, captured 2026-12-22 |

The three fixture examples are genuine outputs of `npm test`; the fourth is a genuine
live-network run. Nothing here is hand-written.

## What a report looks like

Every check carries the observed fact, the consequence for a caller, and its provenance:

```json
{
  "code": "OBS-M2",
  "id": "manifest.cors",
  "sourceRuleId": "M2",
  "sourceSection": "§3.2, §3.3",
  "status": "pass",
  "consequence": "If broken: Your browser cannot read this site's manifest from your own site — cross-site discovery fails silently for every caller.",
  "detail": "read from foreign origin https://koztechie.github.io",
  "ms": 834
}
```

`status` is one of `pass | fail | warn | unverified` — an unverifiable fact stays
`unverified`, never silently promoted.

## Integrate in ~20 lines

```js
// report-format.js has no imports — copy the file into your project.
import { parseReport, serializeReport } from "./report-format.js";

const res = await fetch("https://example.com/report.json"); // or read a file
const report = parseReport(await res.text());               // throws on anything hostile

const byStatus = { pass: 0, fail: 0, warn: 0, unverified: 0 };
for (const c of report.checks) byStatus[c.status]++;

console.log(`${report.url} — ${report.specCommit.slice(0, 7)}`);
console.log(byStatus);                                        // { pass: 12, fail: 0, ... }
for (const c of report.checks.filter((c) => c.status !== "pass")) {
  console.log(`[${c.status.toUpperCase()}] ${c.code}: ${c.consequence}`);
}

const out = serializeReport(report);                          // canonical bytes again
```

`parseReport` treats every import as untrusted: unknown schema versions, bad statuses,
oversized payloads and wrong types all throw a human-readable `Error` — you never get a
half-trusted object back.

## Use it from any tool (no code required)

Validate a report you obtained (the site's **Download report (JSON)** button, or an export
your own integration produced):

```bash
# with ajv-cli (any machine with Node):
npx ajv-cli@5 validate \
  -s observatory-report.schema.json \
  -d passing.json
# → "passing.json valid"   (a hacked status exits 1)
```

Peek at what matters with `jq`:

```bash
jq '{schema: .schemaVersion, profile: .specCommit,
     checker: .meta.checker, networks: .meta.networks,
     statuses: [.checks[].status] | group_by(.) | map({(.[0]): length}) | add}' passing.json
```

Diff two runs of the same URL (only timing metadata may differ):

```bash
diff <(jq 'del(.timestamp, .meta.durationMs, .meta.filesFetched[].ms, [.checks[].ms])' a.json) \
     <(jq 'del(.timestamp, .meta.durationMs, .meta.filesFetched[].ms, [.checks[].ms])' b.json)
```

## Guarantees and non-guarantees

- **Guaranteed:** deterministic output (same URL + `specCommit` ⇒ byte-identical except
  timing), import→export round-trip is byte-exact, `OBS-*` codes with per-check
  `sourceRuleId`/`sourceSection` provenance, `meta.networks` declared-vs-checked honesty.
- **Not guaranteed:** these are **file-level diagnostics**, not a conformance verdict and
  not a security certificate. Official results come only from the spec repo's
  `check_site.mjs`; this format never embeds them.

## Versioning

`1.0` → `1.1` (namespace + provenance fields) → `1.2` (`meta.networks`); additive within
`1.x`, breaking = major bump, older minors stay importable. Details: `SCHEMA.md` §6.

## License

Format documentation and the reference implementation: **MIT** (repository `LICENSE`).
The browser engine that produces reports embeds upstream runtime code under
**Apache-2.0** — see [`THIRD_PARTY_NOTICES.md`](../../THIRD_PARTY_NOTICES.md).
