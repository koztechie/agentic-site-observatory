// Registers the Observatory's page operations with the agent runtime.
// Loaded through actions.module in agent-manifest.json; only the names in
// actions.agentTools become model tools, called website_<name>.
//
// Stage 12: get_observatory_state — one read action so the network has a
// grounded capability (N10/P3).
// Stage 21: analyze_site — the real audit, executed as the auditor agent's
// grounded action through the runtime (not a direct page call).

import { runChecks } from "./checks.js";

/** Register every site action with the runtime. */
export function registerActions(actions) {
  actions.register(readStateAction());
  actions.register(analyzeSiteAction());
}

/** Extract a target URL from free text (the mock router forwards the whole request). */
export function extractUrl(text) {
  const s = String(text ?? "");
  const m = s.match(/https?:\/\/[^\s"'<>)]+/);
  if (m) return m[0].replace(/[.,;:]+$/, "");
  if (/^https?:\/\/\S+$/.test(s.trim())) return s.trim();
  return null;
}

function readStateAction() {
  return {
    name: "get_observatory_state",
    description:
      "Read the Observatory's page state: page URL and title, the Stage-1 check codes this site knows " +
      "with what each means, and the standing caveats. Call it before explaining check codes, " +
      "what this site reports, or what a check failure means.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => ({
      page: { title: document.title, url: location.href },
      // Official upstream checker codes (Part A of docs/CHECK-CODES.md), NOT
      // Observatory's own OBS-* diagnostics (Part B + report.sourceRuleId).
      official_check_codes: [
        { code: "S1", meaning: "the URL leads to a published agent-manifest.json" },
        { code: "M2", meaning: "public agent files are readable from another origin (CORS)" },
        { code: "M3", meaning: "each network entry has name, front_man and hocon" },
        { code: "N3", meaning: "the network file parses as JSON/HOCON" },
        { code: "N4", meaning: "the network is data-only: no unresolved substitutions or local paths" },
        { code: "N10", meaning: "the agents have a grounded capability (MCP, site action, coded tool)" },
        { code: "P1", meaning: "the page runs its published network on a model" },
        { code: "P3", meaning: "an agent calls a capability the page offers and gets a result" },
        { code: "P4", meaning: "irreversible actions ask the visitor before running" },
        { code: "P6", meaning: "the visitor's key goes only to the model router" },
      ],
      caveats: [
        "Code namespaces: official_check_codes are upstream check_site.mjs codes (Part A of docs/CHECK-CODES.md); Observatory's own report uses OBS-* diagnostics with sourceRuleId links (Part B) — never relabeled official results.",
        "Conformance is not trust: passing checks is a fact about files and behaviour, not a safety verdict.",
        "Consent is not safety: agreeing to a call records a decision, not a guarantee.",
      ],
    }),
  };
}

function analyzeSiteAction() {
  return {
    name: "analyze_site",
    description:
      "Run the Observatory's file-level checks against a target site URL and return the report: " +
      "check codes with statuses, caller-facing consequences and timings. " +
      "Call this for every audit request; pass the full target URL (https://…) in the url argument.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The full target URL to audit, e.g. https://example.com/",
        },
      },
      required: ["url"],
    },
    execute: async ({ url }) => {
      const target = extractUrl(url);
      if (!target) {
        return {
          ok: false,
          reason: `no http(s) URL found in the request (${JSON.stringify(String(url).slice(0, 90))}). Ask for a full URL like https://example.com/.`,
        };
      }
      // The check engine streams every result while it runs; the page listens
      // for these events to render the live report.
      const result = await runChecks(target, {
        onCheck: (c) => window.dispatchEvent(new CustomEvent("obs:check", { detail: c })),
      });
      if (result.state === "invalid") return { ok: false, reason: result.reason };
      window.dispatchEvent(new CustomEvent("obs:done", { detail: result }));
      return {
        ok: true,
        state: result.state,
        target: result.target,
        summary: result.summary,
        durationMs: result.durationMs,
        checks: result.checks.map(({ code, id, status, consequence, ms }) => ({ code, id, status, consequence, ms })),
      };
    },
  };
}
