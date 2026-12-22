# Observatory Report Format — SCHEMA

Version: **1.2** (2026-12-21) · Status: draft, published for the community
1.1: check codes moved to Observatory's own `OBS-*` namespace with `sourceRuleId`/`sourceSection`
links to the official rules (1.0 reports stay importable).
1.2: `meta.networks` — how many networks the manifest **declares** vs how many this
release **checks** (the first one); older exports stay importable.
Part of [Agentic Site Observatory](https://github.com/koztechie/agentic-site-observatory) · Spec pin: see `docs/SPEC-COMMIT.txt`

A machine-readable report of what an agentic website publishes. One URL in, one deterministic JSON out.

**Honesty scope:** this format carries the results of **file-level checks** that mirror the logic of the
spec repo's Stage-1 checker. The authoritative conformance run is `conformance/check_site.mjs`
(Node + Chrome), which this format does not replace. A report states facts and conditions —
**conformance is not trust; consent is not safety.**

**Code namespace:** every `code` in this format is Observatory's own diagnostic identifier (`OBS-*`).
It is **not** an official Open Agentic Web checker result; `sourceRuleId` names the official rule a
check mirrors (or `null` when there is none). Official runs are `check_site.mjs` output only.

---

## Status and contract

**Status: DRAFT contract.** The field set below is stable for the whole `1.x` line and is
shipped with a machine schema — [`observatory-report.schema.json`](observatory-report.schema.json) —
plus four real example reports in [`examples/`](examples/) (passing, failing,
partial/unverified — from the fixture suite — and `real-production`, a live
network run against the public partner). A future `stable` declaration will only mean: no field has been
renamed or removed within `1.x`.

**Compatibility rule:** additive fields may appear in a new minor version; a breaking
change bumps the major version, and older minor versions stay importable
(`parseReport` accepts `1.0`, `1.1`, `1.2` — newer fields simply arrive as absent/`null`).

## 1. Report object

```jsonc
{
  "schemaVersion": "1.1",
  "url": "https://example.com/",              // normalized target URL (input)
  "timestamp": "2026-12-19T14:03:22.114Z",    // ISO-8601, report generation time
  "specCommit": "b33d11b22326668f030ab7496083980b0b6fc5db",  // pinned spec revision the checks mirror
  "checks": [ /* CheckResult, see §2 */ ],
  "capabilities": [ /* Capability, see §3 */ ],
  "meta": {
    "checker": "observatory-file-checks",     // engine id
    "checkerVersion": "1.0.0",
    "durationMs": 842,                        // total wall time
    "filesFetched": [                         // every file read, with outcome
      { "path": "/agent-manifest.json", "status": 200, "ms": 41 }
    ],
    "networks": {                             // stage 3.3: declared vs checked
      "declared": 2,                          // networks listed in the manifest
      "checked": [                            // networks actually audited (first only)
        { "name": "partial_first", "frontMan": "helper",
          "url": "./partial.network.json", "status": "ok" }
      ]
    },
    "notice": "File-level checks mirror the spec's Stage-1 logic. The authoritative run is check_site.mjs."
  }
}
```

Field rules:

| Field | Type | Required | Notes |
|---|---|---|---|---|
| `schemaVersion` | string | yes | semver of this format; breaking change = major bump, old reports stay readable |
| `url` | string | yes | normalized (lowercase host, trailing slash) |
| `timestamp` | string | yes | ISO-8601 UTC |
| `specCommit` | string | yes | 40-char commit of `cognizant-ai-labs/agentic-web` the checks were written against |
| `checks` | array | yes | one entry per executed check, ordered by `code` |
| `capabilities` | array | yes | may be empty; empty = "none found in published files" |
| `meta` | object | yes | provenance; `notice` must not be removed |
| `meta.networks` | object | 1.2+ | `declared` = networks in the manifest, `checked` = networks actually audited with `{name, frontMan, url, status}`; **this release checks the first declared network only** — when `declared > 1` the UI states it explicitly; never present a partial audit as a full one |

## 2. CheckResult

```jsonc
{
  "code": "OBS-M2",             // Observatory's OWN namespace, §4 — never reused
  "id": "manifest.cors",        // stable string id, never reused
  "sourceRuleId": "M2",         // official checker code this mirrors, or null (§4)
  "sourceSection": "§3.2, §3.3",// normative spec section of that rule, or null
  "status": "pass",             // pass | fail | warn | unverified
  "consequence": "…",           // plain-language meaning for a caller (from §4 registry)
  "detail": "ACAO: * on /agent-manifest.json",  // observed evidence, optional
  "ms": 41                      // check duration, optional
}
```

`sourceRuleId`/`sourceSection` were added in 1.1 (older 1.0 exports import as `null`). The exact
upstream commit for those official rules is `specCommit` at report level — see `docs/SPEC-COMMIT.txt`.

`status` semantics:

| Status | Meaning | Effect on the report headline |
|---|---|---|
| `pass` | the property held in the observed files | neutral |
| `fail` | the property did not hold — a caller is affected now | report headline = FAIL for that area |
| `warn` | property held with a caveat, or environment-dependent | does not block, must be visible |
| `unverified` | could not be determined from files (e.g. cross-origin read blocked) | never silently promoted to pass |

## 3. Capability

```jsonc
{
  "agent": "coordinator",              // agent that can invoke it
  "tool": "website_get_observatory_state", // name as the model sees it
  "description": "Read the Observatory's page state…",
  "arguments": { "type": "object", "properties": {} },  // JSON Schema subset
  "effect": "read",                    // read | write | irreversible
  "conditions": null,                  // string or null: who may call it, under what terms
  "source": "agent-manifest.json#actions.agentTools"  // where it was observed
}
```

Rules: `effect` is taken from the publisher's own declaration, **not** verified by this format;
unknown effect ⇒ `conditions` must say so. An empty `capabilities` array is a finding, not an omission.

## 4. Code registry (stable; codes are never reused)

Each `consequence` answers: *what does this mean for you, as a caller?*

Codes are **Observatory's own** (`OBS-*` namespace, stage 3.2) — never a restatement of official
checker results. The last-but-one column maps each check to the official rule it mirrors (upstream
`conformance/README.md` @ `specCommit`), or `— none` when no official counterpart exists.

| Code (`OBS-*`) | id | Official rule it mirrors | Checks | Consequence for the caller |
|---|---|---|---|---|
| OBS-S1 | `site.https` | S2 (§3.2, §3.3) | target served over HTTPS | Over plain HTTP anyone on the network can read and alter what agents exchange with this site. Do not call it with real data. |
| OBS-M1 | `manifest.missing` | M1 (§3.3) | `/agent-manifest.json` exists and is fetched | You cannot discover this site's agents by the spec's method — there is nothing published to read, so no conforming caller can start. |
| OBS-M2 | `manifest.cors` | M2 (§3.2, §3.3) | manifest readable from another origin (`Access-Control-Allow-Origin`) | Your browser cannot read this site's manifest from your own site: cross-site discovery fails silently for every caller. |
| OBS-M3 | `manifest.invalid` | M3 (§3.3) | manifest is JSON with `name`, `front_man`, `hocon` per network | The manifest is present but malformed — callers cannot resolve which network to load, so the site is unusable as a peer. |
| OBS-N1 | `network.parse` | N3 (§2, §3.3) | network file exists, answers 200, parses as JSON/HOCON | The published network cannot be loaded — no agent from this site will ever run in a caller's browser. |
| OBS-N2 | `network.todo` | — none | no `TODO`/placeholder text in published files | The publisher shipped unfinished definitions: behavior described here may not exist yet. Treat every capability as provisional. |
| OBS-N3 | `network.data_only` | N4 (§2, §2.2) | no unresolved `${…}` substitutions or local filesystem paths | The file references the publisher's machine: parts of the network will fail to resolve for everyone else. |
| OBS-N4 | `network.grounded` | N10 (§6) | agents reference at least one grounded capability (MCP, site action, coded tool) | The agents can talk but cannot do or read anything — answers will be unverifiable claims with no data behind them. |
| OBS-N5 | `network.peers` | N9 (§3.2) | partner URLs are HTTPS and end in a network name | Partner calls will fail or be refused by the runtime; this site's own delegation to others is broken. |
| OBS-B1 | `bridge.missing` | — none | action bridge published (`bridge/…`) when the site declares actions | Other agentic sites cannot call this site's actions even with consent — it is a read-only island. |
| OBS-F1 | `files.secrets` | F1 (§4) | no API-key-shaped strings in public files | A leaked key in public files means anyone can spend the publisher's money; assume the publisher's operational security is weak elsewhere too. |
| OBS-R1 | `runtime.absent` | R1 (not a spec rule) | no browser runtime entry referenced by the published bundle | The site publishes data it cannot execute itself; expect partial behavior and no on-page consent flow. |

Registry rules:

1. A code, once assigned, is never reused for another check.
2. New checks take the next number in their area (S/M/N/B/F/R).
3. `consequence` is written for the **caller**, never as a safety verdict about the site.
4. Retired codes stay listed as `retired` with the version that retired them.

## 5. Determinism

Same URL + same `specCommit` ⇒ byte-identical report except `timestamp`, `meta.durationMs`
and `meta.filesFetched[].ms`. This is what makes reports diffable and reproducible.

## 6. Versioning and compatibility

| Version | What changed | Importable by this build? |
|---|---|---|
| `1.0` | Base format: checks, capabilities, meta with `notice` | yes (new fields arrive as `null`/absent) |
| `1.1` | `OBS-*` check-code namespace + `sourceRuleId` / `sourceSection` per check | yes |
| `1.2` | `meta.networks` — declared-vs-checked accounting | yes (current) |

Rules: **breaking change = major bump**; `schemaVersion` is validated against the build's
`SUPPORTED_SCHEMA_VERSIONS`; exports survive an import→export round-trip byte-exactly
(covered by `npm test`). The JSON Schema rejects unknown properties inside
`checks` / `capabilities` / `meta`, so a corrupt or typo'd payload fails validation
immediately (verified: a report with `status: "hacked"` is rejected by
`ajv-cli validate`, exit 1).

## 7. Provenance — who, which rule, which profile, what evidence

Every report carries its own provenance; nothing needs to be taken on trust:

| Question | Field | Example |
|---|---|---|
| Who formed the report? | `meta.checker` + `meta.checkerVersion` | `observatory-file-checks` / `1.0.0` |
| Which rule does each check mirror? | `checks[].sourceRuleId` + `checks[].sourceSection` | `M2` + `§3.2, §3.3` (or `null` = no official counterpart) |
| Which profile version? | `specCommit` | `b33d11b22326668f030ab7496083980b0b6fc5db` (see `docs/SPEC-COMMIT.txt`) |
| What is the evidence? | `checks[].detail` + `meta.filesFetched[]` | observed URL / status / ms per file read |
| What was actually audited? | `meta.networks` | `declared: 2, checked: 1` — a partial audit is labelled as one |
| What does the format refuse to claim? | `meta.notice` | "The authoritative run is check_site.mjs." |

## 8. Author's checks vs upstream checker results — the division

- **`OBS-*` codes in this format are Observatory's own diagnostics.** They are produced
  by the in-browser file-level engine (`site/checks.js`) and are *never* official
  Open Agentic Web results.
- **Official results exist only as output of `conformance/check_site.mjs`** (Node + Chrome).
  This format does not embed them, does not rename them, and does not claim their authority.
- The bridge between the two is explicit and per-check: `sourceRuleId` names the official
  rule an Observatory check mirrors (or `null`), and `sourceSection` names the normative
  spec section. The full mapping table lives in `docs/CHECK-CODES.md` (Part A = official,
  Part B = Observatory).
- `meta.notice` repeats the honesty scope inside every exported report, so the division
  travels with the data.
