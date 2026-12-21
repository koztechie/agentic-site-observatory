# Observatory Report Format

The machine-readable report Agentic Site Observatory exports for any URL it audits —
**open, deterministic, diffable**. This folder is the reusable component: the human spec,
the JSON Schema, and real example reports. No Observatory UI needed to consume it.

| File | What it is |
|---|---|
| [`SCHEMA.md`](SCHEMA.md) | Human specification: fields, statuses, code registry, versioning, provenance (v1.2, DRAFT contract) |
| [`observatory-report.schema.json`](observatory-report.schema.json) | Machine-readable JSON Schema (draft-07) |
| [`examples/passing.json`](examples/passing.json) | Real report: all checks pass (one loopback warn) |
| [`examples/failing.json`](examples/failing.json) | Real report: substitutions, missing grounding, no runtime — real failures |
| [`examples/partial-unverified.json`](examples/partial-unverified.json) | Real report: cross-origin reads blocked — mostly UNVERIFIED, never promoted to pass |

All three examples are genuine outputs of the fixture suite (`npm test`), not hand-written.

## Use it from any tool (no web UI required)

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
**Apache-2.0** — see [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).