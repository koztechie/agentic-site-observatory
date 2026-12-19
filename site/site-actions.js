// Registers the Observatory's page operations with the agent runtime.
// Loaded through actions.module in agent-manifest.json; only the names in
// actions.agentTools become model tools, called website_<name>.
//
// Stage 12: one read action so the network has a grounded capability (N10/P3).
// The real audit actions arrive with the analysis engine (stage 16+).

/** Describe the page's state as an action the agents can call. */
export function registerActions(actions) {
  actions.register({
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
      check_codes: [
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
        "Conformance is not trust: passing checks is a fact about files and behaviour, not a safety verdict.",
        "Consent is not safety: agreeing to a call records a decision, not a guarantee.",
      ],
    }),
  });
}
