// Capability extraction — SCHEMA.md §3.
// Reads ONLY published JSON (network + manifest); never invents arguments or
// effects. When a property is not described in the files, the card says so.

const EFFECT_GROUP_KEYS = new Set(["effect", "effects", "irreversible"]);

function isAgent(entry) {
  return entry && typeof entry === "object" && !entry.class && !entry.toolbox && typeof entry.name === "string";
}

/**
 * Collect effect labels exactly the way the spec's checker reads them
 * (conformance/action_catalog.mjs):
 *  - grouped lists: actions.effects = { read: [...], write: [...], irreversible: [...] }
 *    and effect/irreversible keys holding name lists;
 *  - per-action objects: { name, effect: "read" } or { name, irreversible: true }.
 * A bare name in agentTools is NEVER an effect label.
 */
export function collectEffects(actions) {
  const map = {};
  if (!actions || typeof actions !== "object") return map;

  const addNames = (names, effect) => {
    if (Array.isArray(names)) for (const n of names) if (typeof n === "string") map[n] = effect;
  };

  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!node || typeof node !== "object") return;

    // per-action object: { name, effect } or { name, irreversible: true }
    if (typeof node.name === "string") {
      if (typeof node.effect === "string") map[node.name] = node.effect.toLowerCase();
      else if (node.irreversible === true) map[node.name] = "irreversible";
    }

    for (const [key, val] of Object.entries(node)) {
      const k = key.toLowerCase();
      if (EFFECT_GROUP_KEYS.has(k)) {
        if (Array.isArray(val)) {
          // irreversible: ["a", "b"] — the key itself carries the label
          if (k === "irreversible") addNames(val, "irreversible");
          // "effect"/"effects" holding a bare array: no label to read — never guess
        } else if (val && typeof val === "object") {
          // effects: { read: [...], write: [...], irreversible: [...] }
          for (const [eff, names] of Object.entries(val)) addNames(names, eff.toLowerCase());
        }
      }
      visit(val);
    }
  };

  visit(actions);
  return map;
}

/** Compact argument summary from a JSON Schema: "url: string (required), …" */
export function summarizeSchema(schema) {
  if (!schema || typeof schema !== "object" || !schema.properties) return null;
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const parts = Object.entries(schema.properties).map(([name, p]) => {
    const type = p && p.type ? p.type : "any";
    return `${name}: ${type}${required.has(name) ? " (required)" : ""}`;
  });
  return parts.length ? parts.join(", ") : null;
}

function effectLabel(effect) {
  if (!effect) return { text: "effect not declared", cls: "eff-unknown" };
  const e = String(effect).toLowerCase();
  if (e === "read") return { text: "read", cls: "eff-read" };
  if (e === "write") return { text: "write", cls: "eff-write" };
  if (e === "irreversible") return { text: "irreversible", cls: "eff-irr" };
  return { text: e, cls: "eff-unknown" };
}

/**
 * Build capability cards from an inspectSite()-style result:
 * { manifest: {data}, network: {data} } (stage 15/16 shape).
 * Returns SCHEMA §3 Capability objects.
 */
export function extractCapabilities(site) {
  if (!site || !site.manifest || !site.manifest.data) return [];
  const man = site.manifest.data;
  const net = site.network && site.network.data ? site.network.data : null;
  const effects = collectEffects(man.actions);
  const cards = [];

  // index manifest action declarations (names or objects, incl. descriptions)
  const actionMeta = new Map();
  const actions = man.actions || {};
  for (const list of [actions.agentTools, actions.agent_tools]) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === "string") actionMeta.set(entry, {});
      else if (entry && typeof entry.name === "string") actionMeta.set(entry.name, entry);
    }
  }

  const agents = net && Array.isArray(net.tools) ? net.tools.filter(isAgent) : [];
  const agentNames = new Set(agents.map((a) => a.name));

  // front agent, from the manifest entry that matches this network
  const netName = net && net.name;
  const manEntry = (Array.isArray(man.networks) ? man.networks : []).find((n) => n && n.name === netName)
    || (Array.isArray(man.networks) ? man.networks[0] : null);
  const frontMan = manEntry && manEntry.front_man;

  // The agents themselves: in most published networks they are the only place
  // an argument schema exists (site actions publish none).
  for (const agent of agents) {
    cards.push({
      agent: agent.name,
      tool: agent.name,
      kind: agent.name === frontMan ? "front agent" : "agent",
      description: (agent.function && agent.function.description) || "No description published.",
      arguments: (agent.function && agent.function.parameters) || null,
      argsSummary: summarizeSchema(agent.function && agent.function.parameters) || "arguments not described in the published files",
      effect: effectLabel(null),
      conditions: "invoked by a caller or another agent — no effect declared",
      source: "network.json#tools",
    });
  }

  for (const agent of agents) {
    const refs = Array.isArray(agent.tools) ? agent.tools : [];
    for (const ref of refs) {
      if (typeof ref !== "string") continue;
      const bare = ref.startsWith("website_") ? ref.slice(8) : ref;

      if (ref.startsWith("website_") || actionMeta.has(bare)) {
        // site action
        const meta = actionMeta.get(bare) || {};
        cards.push({
          agent: agent.name,
          tool: ref,
          kind: "site action",
          description: typeof meta.description === "string" && meta.description
            ? meta.description
            : "Declared as a site action in the manifest; its handler lives in the page code, not in the published JSON.",
          arguments: null,
          argsSummary: "arguments not described in the published files",
          effect: effectLabel(effects[bare]),
          conditions: null,
          source: "agent-manifest.json#actions.agentTools",
        });
      } else if (agentNames.has(ref)) {
        // internal agent
        const target = agents.find((a) => a.name === ref);
        cards.push({
          agent: agent.name,
          tool: ref,
          kind: "internal agent",
          description: (target.function && target.function.description) || "Internal agent (no description published).",
          arguments: (target.function && target.function.parameters) || null,
          argsSummary: summarizeSchema(target.function && target.function.parameters) || "arguments not described in the published files",
          effect: effectLabel(null),
          conditions: "internal agent — no effect declared",
          source: "network.json#tools",
        });
      } else if (/^https?:\/\//.test(ref)) {
        // partner network or MCP endpoint
        const isMcp = /\/mcp(\/|$)|\/mcp\./.test(ref);
        cards.push({
          agent: agent.name,
          tool: ref,
          kind: isMcp ? "mcp server" : "partner network",
          description: isMcp
            ? "MCP server referenced by this agent; its tool list is published by that server."
            : "Partner network called after the visitor agrees on a consent card.",
          arguments: null,
          argsSummary: isMcp ? "arguments defined by the MCP server" : "arguments defined by the partner network",
          effect: effectLabel(null),
          conditions: `conditions are set by ${new URL(ref).origin} — not declared here`,
          source: "network.json#tools",
        });
      } else {
        // coded / toolbox tool referenced by name
        cards.push({
          agent: agent.name,
          tool: ref,
          kind: "coded tool",
          description: "Coded or toolbox tool referenced by name in the network.",
          arguments: null,
          argsSummary: "arguments not described in the published files",
          effect: effectLabel(null),
          conditions: null,
          source: "network.json#tools",
        });
      }
    }
  }

  return cards;
}
