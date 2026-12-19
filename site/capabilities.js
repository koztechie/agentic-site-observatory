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

/**
 * Conditions for calling a partner network (stage 25): consent + the caller's
 * own peer policy, read strictly from the manifest. Never invents: an absent
 * policy is stated as unverified.
 */
export function partnerConditions(man, ref) {
  const parts = ["visitor approval required before the call (spec §3.2)"];
  let origin;
  try { origin = new URL(ref).origin; } catch { origin = null; }
  const allowed = Array.isArray(man.allowed_peers) ? man.allowed_peers : null;
  const policy = man.peer_policy || null;

  if (policy && policy.mode === "open") {
    parts.push("peer_policy: open — any https origin may be called, after consent");
    if (origin && Array.isArray(policy.deny_origins) && policy.deny_origins.includes(origin)) {
      parts.push("origin is in deny_origins — the runtime will refuse this call");
    }
  } else if (allowed) {
    if (origin && allowed.includes(origin)) parts.push("origin listed in allowed_peers");
    else parts.push("origin NOT in allowed_peers — the runtime will refuse this call");
  } else {
    parts.push("no peer policy published (unverified which partners may be called)");
  }

  if (policy && typeof policy.note === "string" && policy.note.trim()) {
    parts.push(`publisher note: “${policy.note.trim()}”`);
  }
  return parts.join("; ");
}

/**
 * Reverse direction (stage 25): who may call THIS site, from published data —
 * link exports (networks published for others) and action-bridge sharing.
 * Returns null when nothing is described (caller hides the block).
 */
export function extractReverse(man) {
  if (!man || typeof man !== "object") return null;
  const items = [];

  const linking = man.linking;
  const exports = linking && Array.isArray(linking.exports) ? linking.exports : [];
  for (const e of exports) {
    if (e && e.network) {
      items.push({
        kind: "link export",
        text: `network “${e.network}”${e.front_man ? ` (front agent: ${e.front_man})` : ""} is published for other sites to call${linking.protocol ? ` via ${linking.protocol}` : ""}`,
      });
    }
  }

  const actions = man.actions;
  if (actions) {
    const callers = actions.callerOrigins;
    if (Array.isArray(callers)) {
      items.push({
        kind: "action bridge",
        text: callers.includes("*")
          ? "the action bridge is shared with ANY origin (callerOrigins: *)"
          : `the action bridge is shared with: ${callers.join(", ")}`,
      });
    } else {
      items.push({ kind: "action bridge", text: "site actions are page-local — no cross-origin bridge sharing declared" });
    }
  }

  return items.length ? { items } : null;
}

/** Compact argument summary from a JSON Schema: "url: string (required), …" */export function summarizeSchema(schema) {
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
  const linkLabels = (net && net.link_labels) || {};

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
        const label = linkLabels[ref];
        cards.push({
          agent: agent.name,
          tool: ref,
          kind: isMcp ? "mcp server" : "partner network",
          description: isMcp
            ? "MCP server referenced by this agent; its tool list is published by that server."
            : `${label ? `${label} — ` : ""}partner network called after the visitor agrees on a consent card.`,
          arguments: null,
          argsSummary: isMcp ? "arguments defined by the MCP server" : "arguments defined by the partner network",
          effect: effectLabel(null),
          conditions: isMcp
            ? "visitor approval required; conditions are set by the MCP server, not declared here"
            : partnerConditions(man, ref),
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
