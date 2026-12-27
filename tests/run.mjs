// Self-check for the file-level check engine — no test framework, no deps.
//
//   node tests/run.mjs          → run all fixtures, exit 0 when every expected
//                                 status matches, exit 1 otherwise
//   node tests/run.mjs --break  → deliberately corrupt a fixture, prove the suite
//                                 catches it (exits 1), then restore the fixture
//
// The engine is browser code (fetch + location), so this runner provides:
//   1. a `location` polyfill (the engine compares manifest origin vs page origin);
//   2. a browser-like CORS policy shim: a cross-origin response WITHOUT
//      Access-Control-Allow-Origin is turned into a TypeError, exactly as a
//      browser would — that is how fixture "no-cors" is testable in Node.
// Fixture servers are started inline (not spawned) so ports and CORS flags
// stay under the test's control.

import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../tests/fixtures/", import.meta.url));
// The harness page itself runs on loopback (explicit local mode, stage 3.4);
// fixtures on 127.0.0.1:<port> remain CROSS-origin to it (different host), so
// the CORS shim below still applies.
const RUNNER_ORIGIN = "http://localhost";
const BREAK = process.argv.includes("--break");

// --- browser environment polyfills -----------------------------------------
globalThis.location = { origin: RUNNER_ORIGIN, href: `${RUNNER_ORIGIN}/`, hostname: "localhost" };

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const res = await realFetch(input, init);
  const crossOrigin = new URL(String(input)).origin !== RUNNER_ORIGIN;
  if (crossOrigin && !res.headers.get("access-control-allow-origin")) {
    throw new TypeError("Failed to fetch"); // what a browser does without ACAO
  }
  return res;
};

// --- tiny fixture servers ---------------------------------------------------
const TYPES = { ".json": "application/json", ".js": "text/javascript", ".html": "text/html; charset=utf-8" };

function serve(dir, port, { cors }) {
  const server = createServer(async (req, res) => {
    if (cors) res.setHeader("Access-Control-Allow-Origin", "*");
    if (req.method === "OPTIONS") { res.writeHead(cors ? 204 : 405); res.end(); return; }
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    const file = join(ROOT, dir, path === "/" ? "index.html" : path);
    try {
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("not found");
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

// --- expected status maps (all 12 registry codes per fixture) ---------------
const ALL = ["OBS-B1", "OBS-F1", "OBS-M1", "OBS-M2", "OBS-M3", "OBS-N1", "OBS-N2", "OBS-N3", "OBS-N4", "OBS-N5", "OBS-R1", "OBS-S1"];
const u = (over = {}) => Object.fromEntries(ALL.map((c) => [c, over[c] ?? "unverified"]));

const FIXTURES = [
  {
    name: "valid — everything passes (OBS-S1=warn: loopback http)",
    dir: "valid", port: 18101, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
  },
  {
    name: "no-manifest — OBS-M1 and OBS-R1 fail, rest unverified",
    dir: "non-agent", port: 18102, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "fail", "OBS-R1": "fail" }) },
  },
  {
    name: "bad-json — unreadable manifest counts as OBS-M1 fail, OBS-R1 fail",
    dir: "bad-json", port: 18103, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "fail", "OBS-R1": "fail" }) },
  },
  {
    name: "no-cors — browser refuses everything: only OBS-S1=warn survives",
    dir: "no-cors", port: 18104, cors: false,
    expect: { ...u({ "OBS-S1": "warn" }) },
  },
  {
    name: "todo — clean except OBS-N2=warn",
    dir: "todo", port: 18105, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "warn", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
  },
  {
    name: "unknown-ref — refs to ghost tools/agents: engine completes honestly (resolution is official N8 territory)",
    dir: "unknown-ref", port: 18107, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
  },
  {
    name: "no-frontman — empty front_man fails OBS-M3 (a non-empty unknown one is official N6 territory)",
    dir: "no-frontman", port: 18108, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "fail", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
  },
  {
    name: "multi-network — two unique networks accepted; engine loads networks[0]",
    dir: "multi-network", port: 18109, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
  },
  {
    name: "two-networks-partial — 2 declared, only the first checked (transparent limit)",
    dir: "two-networks-partial", port: 18110, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
    expectNetworks: { declared: 2, checkedLen: 1, checkedName: "partial_first", checkedStatus: "ok" },
  },
  {
    name: "dup-networks — duplicate network names fail OBS-M3 (first still loads)",
    dir: "dup-networks", port: 18111, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "fail", "OBS-N1": "pass", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "pass", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
    expectNetworks: { declared: 2, checkedLen: 1, checkedName: "dup_net", checkedStatus: "ok" },
  },
  {
    name: "bad-network — invalid JSON network -> OBS-N1 fail, grounding unconfirmable (N4 fail), peers unverified",
    dir: "bad-network", port: 18112, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "fail", "OBS-N2": "pass", "OBS-N3": "pass", "OBS-N4": "fail", "OBS-N5": "unverified", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "pass" }) },
    expectNetworks: { declared: 1, checkedLen: 1, checkedName: "badnet", checkedStatus: "not-json" },
  },
  {
    name: "broken — 3 fails (OBS-N3 substitution, OBS-N4 no grounding, OBS-R1 no runtime) + N2 warn",
    dir: "broken", port: 18106, cors: true,
    expect: { ...u({ "OBS-S1": "warn", "OBS-M1": "pass", "OBS-M2": "pass", "OBS-M3": "pass", "OBS-N1": "pass", "OBS-N2": "warn", "OBS-N3": "fail", "OBS-N4": "fail", "OBS-N5": "pass", "OBS-B1": "pass", "OBS-F1": "pass", "OBS-R1": "fail" }) },
  },
];

// --- breakage self-test -----------------------------------------------------
const VALID_MANIFEST = join(ROOT, "valid", "agent-manifest.json");
const validOriginal = await readFile(VALID_MANIFEST, "utf8");
if (BREAK) {
  await writeFile(VALID_MANIFEST, validOriginal.replace('"Valid Fixture"', '"Valid Fixture TODO"'));
  console.log("breakage injected into valid/agent-manifest.json (OBS-N2 should flip to warn)");
}

// --- run --------------------------------------------------------------------
const { runChecks } = await import("../site/checks.js");
const { buildReport, serializeReport, reportForCompare } = await import("../site/report.js");
const { extractCapabilities, collectEffects, extractReverse } = await import("../site/capabilities.js");
const servers = [];
let failed = 0;

try {
  for (const f of FIXTURES) {
    servers.push(await serve(f.dir, f.port, { cors: f.cors }));
    const url = `http://127.0.0.1:${f.port}/`;
    const result = await runChecks(url);
    const actual = Object.fromEntries(result.checks.map((c) => [c.code, c.status]));

    const diffs = [];
    for (const code of ALL) {
      if (!(code in f.expect)) diffs.push(`${code}: unexpected code appeared (${actual[code]})`);
      else if (actual[code] !== f.expect[code]) diffs.push(`${code}: expected ${f.expect[code]}, got ${actual[code]}`);
    }
    for (const code of Object.keys(actual)) {
      if (!(code in f.expect)) diffs.push(`${code}: missing from expectations (got ${actual[code]})`);
    }

    if (diffs.length) {
      failed += 1;
      console.log(`FAIL  ${f.name}`);
      for (const d of diffs) console.log(`      ${d}`);
    } else {
      console.log(`ok    ${f.name}`);
    }

    // stage 3.3: declared-vs-checked network accounting must be honest
    if (f.expectNetworks) {
      const meta = buildReport(result, url).meta.networks || {};
      const checked = Array.isArray(meta.checked) ? meta.checked : [];
      const c0 = checked[0] || {};
      const np = [];
      if (meta.declared !== f.expectNetworks.declared) np.push(`declared: expected ${f.expectNetworks.declared}, got ${meta.declared}`);
      if (checked.length !== f.expectNetworks.checkedLen) np.push(`checked count: expected ${f.expectNetworks.checkedLen}, got ${checked.length}`);
      if (f.expectNetworks.checkedName !== undefined && c0.name !== f.expectNetworks.checkedName) np.push(`checked name: expected ${f.expectNetworks.checkedName}, got ${c0.name}`);
      if (f.expectNetworks.checkedStatus !== undefined && c0.status !== f.expectNetworks.checkedStatus) np.push(`checked status: expected ${f.expectNetworks.checkedStatus}, got ${c0.status}`);
      if (np.length) {
        failed += 1;
        console.log(`FAIL  ${f.name} [meta.networks]`);
        for (const d of np) console.log(`      ${d}`);
      } else {
        console.log(`ok    ${f.name} [meta.networks: declared=${meta.declared}, checked=${checked.length} (${c0.name}/${c0.status})]`);
      }
    }
  }

  // --- reproducibility (stage 20): same URL twice → equal structure -----------
  const reproUrl = `http://127.0.0.1:${FIXTURES[0].port}/`;
  const runA = buildReport(await runChecks(reproUrl), reproUrl);
  const runB = buildReport(await runChecks(reproUrl), reproUrl);
  const twoRunsEqual = JSON.stringify(reportForCompare(runA)) === JSON.stringify(reportForCompare(runB));
  const roundTrip = JSON.parse(serializeReport(runA));
  const roundTripEqual = JSON.stringify(reportForCompare(roundTrip)) === JSON.stringify(reportForCompare(runA));
  if (twoRunsEqual && roundTripEqual) {
    console.log("ok    reproducibility — two runs identical (timings as separate metadata), export→import exact");
  } else {
    failed += 1;
    if (!twoRunsEqual) console.log("FAIL  reproducibility — two runs differ structurally");
    if (!roundTripEqual) console.log("FAIL  reproducibility — export→import lost data");
  }

  // --- capability cards (stage 24): real spec-repo example + our own files -----
  // Vendored Apache-2.0 fixture (upstream example, pinned commit in
  // docs/SPEC-COMMIT.txt) so the suite is self-contained for any clone —
  // see THIRD_PARTY_NOTICES.md.
  const exampleDir = fileURLToPath(new URL("./fixtures/pizza/", import.meta.url));
  const pizzaMan = JSON.parse(await readFile(join(exampleDir, "agent-manifest.json"), "utf8"));
  const pizzaNet = JSON.parse(await readFile(join(exampleDir, "little_oven_pizza.network.json"), "utf8"));
  const pizzaCaps = extractCapabilities({ manifest: { data: pizzaMan }, network: { data: pizzaNet } });

  const ourDir = fileURLToPath(new URL("../site/", import.meta.url));
  const ourMan = JSON.parse(await readFile(join(ourDir, "agent-manifest.json"), "utf8"));
  const ourNet = JSON.parse(await readFile(join(ourDir, "observatory.network.json"), "utf8"));
  const ourCaps = extractCapabilities({ manifest: { data: ourMan }, network: { data: ourNet } });

  const capProblems = [];
  const pizzaActions = pizzaCaps.filter((c) => c.kind === "site action");
  if (!pizzaCaps.some((c) => c.argsSummary && c.argsSummary.includes("request: string (required)"))) {
    capProblems.push("pizza: agent argument schema (request, required) not shown");
  }
  if (!pizzaCaps.some((c) => c.agent === "little_oven_assistant")) capProblems.push("pizza: owning agent missing");
  if (pizzaActions.length < 5) capProblems.push(`pizza: expected >=5 site-action cards, got ${pizzaActions.length}`);
  if (!pizzaActions.every((c) => c.effect && c.effect.text === "effect not declared")) {
    capProblems.push("pizza: an effect was invented — its manifest declares none");
  }
  if (!pizzaCaps.every((c) => typeof c.description === "string" && c.description.length > 10)) {
    capProblems.push("pizza: a card has no description");
  }
  const readCards = ourCaps.filter((c) => c.effect && c.effect.text === "read");
  if (readCards.length < 2) capProblems.push(`our site: expected >=2 cards with declared read effect, got ${readCards.length}`);
  const eff = collectEffects({
    effects: { irreversible: ["cancel_it"] },
    list: [{ name: "do_write", effect: "write" }, { name: "legacy", irreversible: true }],
  });
  if (eff.cancel_it !== "irreversible" || eff.do_write !== "write" || eff.legacy !== "irreversible") {
    capProblems.push("collectEffects: grouped/object/irreversible forms mis-parsed: " + JSON.stringify(eff));
  }

  // stage 25: partner conditions + reverse direction
  const pizzaPartners = pizzaCaps.filter((c) => c.kind === "partner network");
  if (pizzaPartners.length !== 2) capProblems.push(`pizza: expected 2 partner cards, got ${pizzaPartners.length}`);
  if (!pizzaPartners.every((c) => c.conditions && c.conditions.includes("allowed_peers"))) {
    capProblems.push("pizza: partner conditions lack allowed_peers evidence → " + pizzaPartners.map((c) => c.conditions).join(" | "));
  }
  if (!pizzaPartners.some((c) => (c.description || "").includes("Tidewhistle Guesthouse"))) {
    capProblems.push("pizza: link_labels display name not shown on the partner card");
  }
  const pizzaRev = extractReverse(pizzaMan);
  if (!pizzaRev || !pizzaRev.items.some((i) => i.text.includes("little_oven_pizza"))) {
    capProblems.push("pizza: reverse direction (link export) missing");
  }
  const syn = extractCapabilities({
    manifest: { data: { networks: [{ name: "s", front_man: "a", hocon: "./s.json" }] } },
    network: { data: { name: "s", tools: [{ name: "a", function: { description: "d" }, instructions: "i", tools: ["https://else.example/x_net"] }] } },
  });
  const synPartner = syn.find((c) => c.kind === "partner network");
  if (!synPartner || !String(synPartner.conditions).includes("unverified")) {
    capProblems.push("synthetic: absent peer policy must read as unverified");
  }
  if (extractReverse({})) capProblems.push("reverse: an empty manifest must return null (block hidden)");

  // stage 26: report-grounded quick answers (pure function, cannot invent)
  const { buildAnswer } = await import("../site/ui.js");
  const brokenFixture = FIXTURES.find((f) => f.dir === "broken");
  const brokenResult = await runChecks(`http://127.0.0.1:${brokenFixture.port}/`);
  const brokenReport = buildReport(brokenResult, brokenResult.target);
  const failAns = buildAnswer(brokenReport, "failures");
  const callAns = buildAnswer(brokenReport, "call");
  const sumAns = buildAnswer(brokenReport, "summary");
  const qaProblems = [];
  if (!failAns.includes("OBS-N3") || !failAns.includes("OBS-R1") || !failAns.includes("→")) {
    qaProblems.push("failures answer must quote failing codes with consequences: " + failAns.slice(0, 160));
  }
  if (!failAns.includes("OBS-N4")) qaProblems.push("failures answer misses N4");
  if (!callAns.includes("solo")) qaProblems.push("call answer misses the published agent: " + callAns.slice(0, 120));
  if (!sumAns.includes("unverified") || !sumAns.includes(String(brokenReport.checks.length))) {
    qaProblems.push("summary answer incomplete: " + sumAns.slice(0, 160));
  }
  // Human-readable chat answers only: no raw JSON or stub artifacts.
  for (const [kind, ans] of [["failures", failAns], ["call", callAns], ["summary", sumAns]]) {
    if (typeof ans !== "string" || !ans.trim()) {
      qaProblems.push(`${kind} answer must be a non-empty string`);
      continue;
    }
    for (const needle of ['{"', "requestId", "mock summary"]) {
      if (ans.includes(needle)) qaProblems.push(`${kind} answer must not contain ${needle}: ` + ans.slice(0, 160));
    }
  }
  if (qaProblems.length) {
    failed += 1;
    console.log("FAIL  quick answers");
    for (const p of qaProblems) console.log(`      ${p}`);
  } else {
    console.log("ok    quick answers — failures quote OBS-N3/OBS-N4/OBS-R1 with consequences, call lists agents, summary counts, no raw JSON/stub artifacts");
  }

  if (capProblems.length) {
    failed += 1;
    console.log("FAIL  capability cards");
    for (const p of capProblems) console.log(`      ${p}`);
  } else {
    console.log(`ok    capability cards — pizza ${pizzaCaps.length} cards (args + owners + no invented effects + partner conditions via allowed_peers + reverse export), ours ${ourCaps.length} cards (${readCards.length} declared read), 3 effect forms parsed, absent policy → unverified`);
  }
} finally {
  for (const s of servers) s.close();
  if (BREAK) {
    await writeFile(VALID_MANIFEST, validOriginal);
    console.log("breakage restored");
  }
}

// --- stage 3.1: untrusted report import — validation, allowlists, safe render ---
{
  const importProblems = [];
  const { parseReport, serializeReport, MAX_IMPORT_BYTES } = await import("../site/report.js");
  const { renderCards, renderRow, effectClass, initUi } = await import("../site/ui.js");

  // A valid report in buildReport()'s exact key order (guards round-trip bytes).
  const good = {
    schemaVersion: "1.0",
    url: "https://example.com/",
    timestamp: "2026-12-21T00:00:00.000Z",
    specCommit: "b33d11b",
    checks: [{ code: "OBS-S1", id: "site.https", sourceRuleId: "S2", sourceSection: "§3.2, §3.3", status: "pass", consequence: "c", detail: "d", ms: 5 }],
    capabilities: [],
    meta: { checker: "observatory-file-checks", checkerVersion: "1.0.0", durationMs: 5, filesFetched: [], notice: "n" },
  };
  const goodText = JSON.stringify(good, null, 2) + "\n";

  const mustThrow = (name, text, re) => {
    try { parseReport(text); importProblems.push(`${name}: accepted, expected rejection`); }
    catch (e) { if (!re.test(e.message)) importProblems.push(`${name}: wrong message: ${e.message}`); }
  };

  // valid parses and round-trips byte-exactly (normalization keeps field order)
  try {
    if (serializeReport(parseReport(goodText)) !== goodText) {
      importProblems.push("valid report did not round-trip byte-exactly");
    }
  } catch (e) { importProblems.push(`valid report rejected: ${e.message}`); }

  // negatives: schemaVersion, statuses, structure, size, field types
  mustThrow("unknown schemaVersion", JSON.stringify({ ...good, schemaVersion: "9.9" }), /unsupported schemaVersion/);
  mustThrow("status as markup", JSON.stringify({ ...good, checks: [{ ...good.checks[0], status: 'pass"><img src=x onerror=alert(1)>' }] }), /unsupported status/);
  mustThrow("unknown status", JSON.stringify({ ...good, checks: [{ ...good.checks[0], status: "hacked" }] }), /unsupported status/);
  mustThrow("checks not array", JSON.stringify({ ...good, checks: "nope" }), /checks\[\]/);
  mustThrow("capabilities not array", JSON.stringify({ ...good, capabilities: {} }), /capabilities\[\]/);
  mustThrow("missing notice", JSON.stringify({ ...good, meta: { ...good.meta, notice: undefined } }), /notice/);
  mustThrow("capability tool not string", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: 123, kind: "k", description: "d", argsSummary: "s" }] }), /tool/);
  mustThrow("kind not string", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: "t", kind: 123, description: "d", argsSummary: "s" }] }), /kind/);
  mustThrow("description not string", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: "t", kind: "k", description: { evil: 1 }, argsSummary: "s" }] }), /description/);
  mustThrow("conditions wrong type", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: "t", kind: "k", description: "d", argsSummary: "s", conditions: 42 }] }), /conditions/);
  mustThrow("source wrong type", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: "t", kind: "k", description: "d", argsSummary: "s", source: true }] }), /source/);
  mustThrow("effect.cls too long", JSON.stringify({ ...good, capabilities: [{ agent: "a", tool: "t", kind: "k", description: "d", argsSummary: "s", effect: { text: "t", cls: "x".repeat(65) } }] }), /effect\.cls/);
  mustThrow("oversized payload", "x".repeat(MAX_IMPORT_BYTES + 1), /too large/);
  mustThrow("checks over limit", JSON.stringify({ ...good, checks: Array.from({ length: 501 }, (_, i) => ({ code: "OBS-S1", id: "i" + i, status: "pass", consequence: "c", detail: null, ms: 1 })) }), /too long/);

  // hostile code format, field types, meta.networks and unknown-field stripping
  mustThrow("code as markup", JSON.stringify({ ...good, checks: [{ ...good.checks[0], code: 'OBS-<img src=x onerror=alert(1)>' }] }), /unexpected format/);
  mustThrow("consequence wrong type", JSON.stringify({ ...good, checks: [{ ...good.checks[0], consequence: { evil: 1 } }] }), /consequence/);
  mustThrow("detail wrong type", JSON.stringify({ ...good, checks: [{ ...good.checks[0], detail: ["x"] }] }), /detail/);
  mustThrow("meta.networks wrong type", JSON.stringify({ ...good, meta: { ...good.meta, networks: "nope" } }), /meta\.networks: expected an object/);
  mustThrow("meta.networks.declared wrong type", JSON.stringify({ ...good, meta: { ...good.meta, networks: { declared: "2", checked: [] } } }), /meta\.networks\.declared/);
  mustThrow("meta.networks.checked too long", JSON.stringify({ ...good, meta: { ...good.meta, networks: { declared: 1, checked: Array.from({ length: 21 }, () => ({ status: "ok" })) } } }), /meta\.networks\.checked: too long/);
  mustThrow("meta.filesFetched too long", JSON.stringify({ ...good, meta: { ...good.meta, filesFetched: Array.from({ length: 301 }, () => ({ path: "p" })) } }), /filesFetched too long/);

  // unknown properties are dropped, never propagated from an untrusted import
  try {
    const withExtra = JSON.stringify({ ...good, injected: "evil", checks: [{ ...good.checks[0], onmouseover: "alert(1)" }], meta: { ...good.meta, stealth: true } });
    const out = JSON.parse(serializeReport(parseReport(withExtra)));
    if ("injected" in out || "stealth" in out.meta || "onmouseover" in out.checks[0]) {
      importProblems.push("unknown fields survived import normalization");
    }
  } catch (e) { importProblems.push(`valid report with extra fields rejected: ${e.message}`); }

  // effect class allowlist
  if (effectClass('eff-read" onmouseover="alert(1)') !== "eff-unknown") {
    importProblems.push("effectClass passed an evil class through");
  }
  if (effectClass("eff-read") !== "eff-read" || effectClass(undefined) !== "eff-unknown") {
    importProblems.push("effectClass broken for known/absent classes");
  }

  // regressions for bugs already fixed in the page/UI (stages 37/42/43) —
  // static source assertions so a refactor cannot silently reintroduce them
  const siteDir = fileURLToPath(new URL("../site/", import.meta.url));
  const idxSrc = await readFile(join(siteDir, "index.html"), "utf8");
  const uiSrc = await readFile(join(siteDir, "ui.js"), "utf8");
  if (!idxSrc.includes('onsubmit="return false"')) {
    importProblems.push("stage43 regression: pre-js submit guard (onsubmit) missing from index.html");
  }
  if (!idxSrc.includes("location.pathname.replace")) {
    importProblems.push("stage37 regression: subpath base derivation missing from index.html");
  }
  if (!idxSrc.includes('id="try-example"')) {
    importProblems.push("stage42 regression: one-click example button missing from the empty state");
  }
  if (!uiSrc.includes("pending !== null")) {
    importProblems.push("stage43 regression: Analyze-button disable-while-pending rule missing from ui.js");
  }

  // D) render safety: a minimal DOM recorder — prove the payload never
  //    becomes markup, elements, attributes or event handlers.
  const registry = [];
  const makeEl = (tag = "div") => {
    const el = {
      tagName: tag.toUpperCase(), nodeType: 1, children: [], attrs: {},
      className: "", dataset: {}, title: "", hidden: false, disabled: false,
      _text: "", _htmlSet: false,
      classList: { add: (...c) => { el.className = (el.className + " " + c.join(" ")).trim(); } },
      appendChild(c) { el.children.push(c); return c; },
      replaceChildren(...c) { el.children = c; },
      addEventListener() { el._listenerCount = (el._listenerCount || 0) + 1; },
      querySelector() { return makeEl("button"); },
      setAttribute(k, v) { el.attrs[k] = String(v); },
      getAttribute(k) { return el.attrs[k]; },
      scrollIntoView() {},
      focus() {},
      get textContent() { return el._text; },
      set textContent(v) { el._text = String(v); el.children = []; },
      set innerHTML(v) { el._htmlSet = true; el._html = v; }, // recorded, never parsed
      get innerHTML() { return el._html; },
    };
    registry.push(el);
    return el;
  };
  const byId = new Map();
  const savedDoc = globalThis.document;
  const savedWin = globalThis.window;
  globalThis.document = {
    createElement: makeEl,
    createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
    getElementById(id) { if (!byId.has(id)) byId.set(id, makeEl("div")); return byId.get(id); },
  };
  globalThis.window = { addEventListener() {} };
  try {
    initUi();
    const evil = '<img src=x onerror="window.pwned=1">';
    renderCards([{
      agent: evil, tool: "<script>window.pwned=1</script>",
      kind: '"><svg onload=alert(1)>', description: "</script><script>window.pwned=1</script>",
      arguments: null, argsSummary: "s",
      effect: { text: "read", cls: 'eff-read" onmouseover="window.pwned=1' },
      conditions: "c", source: "s",
    }]);
    renderRow({ code: "OBS-S1", id: "x", status: 'hacked"><img src=x onerror=alert(1)>',
      consequence: evil, detail: "</script>", ms: 1 }, undefined);

    // regressions for bugs already fixed (stage 42): PASS/UNVERIFIED rows
    // read conditionally ("If broken: ..."), FAIL rows stay unconditional
    let mark = registry.length;
    renderRow({ code: "OBS-M1", id: "x", status: "pass", consequence: "C", detail: null, ms: 1 }, undefined);
    const passCons = registry.slice(mark).find((e) => e.className === "c-cons");
    if (!passCons || !passCons.textContent.startsWith("If broken:")) {
      importProblems.push(`stage42 regression: PASS row not conditional (${passCons && passCons.textContent})`);
    }
    mark = registry.length;
    renderRow({ code: "OBS-M1", id: "x", status: "fail", consequence: "C", detail: null, ms: 1 }, undefined);
    const failCons = registry.slice(mark).find((e) => e.className === "c-cons");
    if (!failCons || failCons.textContent.startsWith("If broken:")) {
      importProblems.push(`stage42 regression: FAIL row wrongly conditional (${failCons && failCons.textContent})`);
    }

    const TAG_ALLOW = new Set(["DIV", "SPAN", "ARTICLE", "STRONG", "BUTTON", "LI", "SECTION", "FORM", "INPUT", "BUTTON", "P", "H2"]);
    for (const el of registry) {
      if (el._htmlSet) importProblems.push(`innerHTML assigned on <${el.tagName}> — payload became markup`);
      if (!TAG_ALLOW.has(el.tagName)) importProblems.push(`unexpected element created: <${el.tagName}>`);
      for (const k of Object.keys(el)) {
        if (/^on/i.test(k)) importProblems.push(`event-handler property set: ${k}`);
      }
      for (const k of Object.keys(el.attrs)) {
        if (/^on/i.test(k)) importProblems.push(`event-handler attribute set: ${k}`);
      }
      if (/\beff-(read|write|irr|unknown)\b/.test(el.className || "") && !/^cap-eff eff-(read|write|irr|unknown)$/.test(el.className)) {
        importProblems.push(`effect class not allowlisted: ${el.className}`);
      }
    }
    const allText = registry.map((e) => e._text).join("\n");
    if (!allText.includes("window.pwned=1")) {
      importProblems.push("payload missing from text — renderer dropped data");
    }
    const badTags = registry.filter((e) => ["IMG", "SCRIPT", "SVG", "IFRAME"].includes(e.tagName));
    if (badTags.length) importProblems.push(`payload created elements: ${badTags.map((e) => e.tagName)}`);
    const badge = registry.find((e) => e.className === "c-badge");
    if (!badge || badge.textContent !== "UNVERIFIED") {
      importProblems.push(`raw status leaked into badge: ${badge && badge.textContent}`);
    }
  } finally {
    globalThis.document = savedDoc;
    globalThis.window = savedWin;
  }

  if (importProblems.length) {
    failed += 1;
    console.log("FAIL  safe report import");
    for (const pr of importProblems) console.log(`      ${pr}`);
  } else {
    console.log("ok    safe report import — schema/status/size/type validation, byte-exact round-trip, effect-class allowlist, render uses no innerHTML/handlers (payload stays inert text), UI regressions 37/42/43 present, PASS/FAIL row wording");
  }
}

// --- stage 52: components/report-format is standalone and cannot drift ---
{
  const problems = [];
  const comp = await import("../components/report-format/report-format.js");
  const site = await import("../site/report.js");

  // the published constants are one and the same
  if (comp.SCHEMA_VERSION !== site.SCHEMA_VERSION) problems.push("SCHEMA_VERSION differs");
  if (JSON.stringify(comp.SUPPORTED_SCHEMA_VERSIONS) !== JSON.stringify(site.SUPPORTED_SCHEMA_VERSIONS)) problems.push("SUPPORTED_SCHEMA_VERSIONS differs");
  if (JSON.stringify(comp.CHECKER) !== JSON.stringify(site.CHECKER)) problems.push("CHECKER differs");
  if (comp.NOTICE !== site.NOTICE) problems.push("NOTICE differs");

  // behavioral equivalence on every example report (incl. the real run)
  const exampleDir = fileURLToPath(new URL("../components/report-format/examples/", import.meta.url));
  const files = ["passing.json", "failing.json", "partial-unverified.json", "real-production.json"];
  for (const f of files) {
    const text = await readFile(join(exampleDir, f), "utf8");
    let a, b;
    try { a = comp.serializeReport(comp.parseReport(text)); }
    catch (e) { problems.push(`${f}: component rejected: ${e.message}`); continue; }
    try { b = site.serializeReport(site.parseReport(text)); }
    catch (e) { problems.push(`${f}: site rejected: ${e.message}`); continue; }
    if (a !== b) problems.push(`${f}: component and site serialize differently`);
    if (JSON.stringify(comp.reportForCompare(comp.parseReport(text))) !==
        JSON.stringify(site.reportForCompare(site.parseReport(text)))) {
      problems.push(`${f}: reportForCompare differs`);
    }
  }

  // hostile input must fail identically in both copies
  const hostile = JSON.stringify({ schemaVersion: "9.9" });
  const msg = (mod) => { try { mod.parseReport(hostile); return null; } catch (e) { return e.message; } };
  if (msg(comp) === null || msg(comp) !== msg(site)) problems.push("hostile-input rejection diverges");

  // the component must stay dependency-free (no imports at all)
  const src = await readFile(fileURLToPath(new URL("../components/report-format/report-format.js", import.meta.url)), "utf8");
  if (/^\s*import\s/m.test(src)) problems.push("component gained an import statement — it must stand alone");
  if (problems.length) { console.error("report-format component problems:", problems); process.exit(1); }
  console.log(`report-format component in sync with the site across ${files.length} example reports`);
}

// --- stage 3.4: browser loading limits ---------------------------------------
{
  const problems = [];
  const { sanitizeUrl, isPrivateTarget, isLocalMode, fetchFile, beginAudit,
          MAX_RESPONSE_BYTES, MAX_AUDIT_FETCHES } = await import("../site/fetcher.js");

  // (a) schemes: only http/https survive sanitizeUrl
  for (const bad of ["file:///etc/passwd", "javascript:alert(1)", "ftp://x.example/"]) {
    if (sanitizeUrl(bad).ok) problems.push(`scheme accepted: ${bad}`);
  }
  if (!sanitizeUrl("https://example.com/").ok) problems.push("https://example.com rejected");

  // (b) obvious private/loopback/link-local literals
  const priv = ["http://127.0.0.1:8080/", "http://localhost/", "http://10.1.2.3/",
                "http://192.168.1.1/", "http://169.254.1.1/", "http://172.16.0.1/",
                "http://0.0.0.0/", "http://2130706433/", "http://[::1]/", "http://[fd00::1]/",
                "http://[fe80::1]/", "not a url at all"];
  const pub = ["https://example.com/", "https://mp-guesthouse-partner.netlify.app/",
               "http://172.32.0.1/", "https://8.8.8.8/"];
  for (const u of priv) if (!isPrivateTarget(u)) problems.push(`private accepted: ${u}`);
  for (const u of pub) if (isPrivateTarget(u)) problems.push(`public rejected: ${u}`);

  // (c) public mode refuses loopback targets with a clear reason; local mode allows them
  const realHost = globalThis.location.hostname;
  globalThis.location.hostname = "koztechie.github.io"; // simulate the deployed page
  if (isLocalMode()) problems.push("public page wrongly in local mode");
  const gated = await runChecks("http://127.0.0.1:18199/");
  if (gated.state !== "invalid" || !/local mode/.test(gated.reason || "")) {
    problems.push(`public-mode gate failed: ${gated.state} ${gated.reason || ""}`);
  }
  globalThis.location.hostname = realHost;             // back to local mode

  // (d) per-response size cap + (f) final-URL private re-check after redirect
  const bigBody = JSON.stringify({ pad: "x".repeat(MAX_RESPONSE_BYTES + 1000) });
  const srvA = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*"); // harness CORS shim applies to cross-origin tests
    if (req.url === "/big") {
      res.writeHead(200, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(bigBody) });
      res.end(bigBody);
    } else if (req.url === "/rp") {
      res.writeHead(302, { Location: "http://127.0.0.1:18198/ok" }); res.end();
    } else { res.writeHead(200, { "Content-Type": "application/json" }); res.end("{}"); }
  });
  const srvB = createServer((req, res) => { res.setHeader("Access-Control-Allow-Origin", "*"); res.writeHead(200, { "Content-Type": "application/json" }); res.end("{}"); });
  await new Promise((r) => srvA.listen(18197, "127.0.0.1", r));
  await new Promise((r) => srvB.listen(18198, "127.0.0.1", r));
  try {
    const big = await fetchFile("http://127.0.0.1:18197/big");
    if (big.kind !== "too-large") problems.push(`size cap failed: kind=${big.kind}`);
    // public hostname so the private-final-URL rule applies (fetchFile itself
    // does not gate the initial URL — inspectSite does)
    globalThis.location.hostname = "koztechie.github.io";
    const rp = await fetchFile("http://127.0.0.1:18197/rp");
    if (rp.kind !== "private-redirect") problems.push(`redirect re-check failed: kind=${rp.kind} url=${rp.url}`);
    globalThis.location.hostname = realHost;

    // (e) per-audit fetch-count budget
    beginAudit();
    let lastKind = null;
    for (let i = 0; i < MAX_AUDIT_FETCHES + 1; i++) {
      lastKind = (await fetchFile("http://127.0.0.1:18197/ok")).kind;
    }
    if (lastKind !== "budget") problems.push(`fetch budget failed: last kind=${lastKind}`);
    beginAudit(); // reset for any later run
  } finally {
    srvA.close(); srvB.close();
    globalThis.location.hostname = realHost;
  }

  if (problems.length) {
    failed += 1;
    console.log("FAIL  browser loading limits");
    for (const pr of problems) console.log(`      ${pr}`);
  } else {
    console.log("ok    browser loading limits — schemes, private/public gate (public mode), 5MB response cap, redirect final-URL check, 40-fetch audit budget");
  }
}



if (failed) {
  if (BREAK) console.log("\nOK: breakage detected — suite exits 1 as required");
  else console.log(`\n${failed} fixture(s) failed`);
  process.exit(1);
}
if (BREAK) {
  console.log("\nERROR: breakage NOT detected — the suite is blind");
  process.exit(1);
}
console.log(`\nall ${FIXTURES.length} fixtures match their expected status maps`);
process.exit(0);
