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
const RUNNER_ORIGIN = "http://runner.test";
const BREAK = process.argv.includes("--break");

// --- browser environment polyfills -----------------------------------------
globalThis.location = { origin: RUNNER_ORIGIN, href: `${RUNNER_ORIGIN}/` };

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
const ALL = ["B1", "F1", "M1", "M2", "M3", "N1", "N2", "N3", "N4", "N5", "R1", "S1"];
const u = (over = {}) => Object.fromEntries(ALL.map((c) => [c, over[c] ?? "unverified"]));

const FIXTURES = [
  {
    name: "valid — everything passes (S1=warn: loopback http)",
    dir: "valid", port: 18101, cors: true,
    expect: { ...u({ S1: "warn", M1: "pass", M2: "pass", M3: "pass", N1: "pass", N2: "pass", N3: "pass", N4: "pass", N5: "pass", B1: "pass", F1: "pass", R1: "pass" }) },
  },
  {
    name: "no-manifest — M1 and R1 fail, rest unverified",
    dir: "non-agent", port: 18102, cors: true,
    expect: { ...u({ S1: "warn", M1: "fail", R1: "fail" }) },
  },
  {
    name: "bad-json — unreadable manifest counts as M1 fail, R1 fail",
    dir: "bad-json", port: 18103, cors: true,
    expect: { ...u({ S1: "warn", M1: "fail", R1: "fail" }) },
  },
  {
    name: "no-cors — browser refuses everything: only S1=warn survives",
    dir: "no-cors", port: 18104, cors: false,
    expect: { ...u({ S1: "warn" }) },
  },
  {
    name: "todo — clean except N2=warn",
    dir: "todo", port: 18105, cors: true,
    expect: { ...u({ S1: "warn", M1: "pass", M2: "pass", M3: "pass", N1: "pass", N2: "warn", N3: "pass", N4: "pass", N5: "pass", B1: "pass", F1: "pass", R1: "pass" }) },
  },
  {
    name: "broken — 3 fails (N3 substitution, N4 no grounding, R1 no runtime) + N2 warn",
    dir: "broken", port: 18106, cors: true,
    expect: { ...u({ S1: "warn", M1: "pass", M2: "pass", M3: "pass", N1: "pass", N2: "warn", N3: "fail", N4: "fail", N5: "pass", B1: "pass", F1: "pass", R1: "fail" }) },
  },
];

// --- breakage self-test -----------------------------------------------------
const VALID_MANIFEST = join(ROOT, "valid", "agent-manifest.json");
const validOriginal = await readFile(VALID_MANIFEST, "utf8");
if (BREAK) {
  await writeFile(VALID_MANIFEST, validOriginal.replace('"Valid Fixture"', '"Valid Fixture TODO"'));
  console.log("breakage injected into valid/agent-manifest.json (N2 should flip to warn)");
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
  if (!failAns.includes("N3") || !failAns.includes("R1") || !failAns.includes("→")) {
    qaProblems.push("failures answer must quote failing codes with consequences: " + failAns.slice(0, 160));
  }
  if (!failAns.includes("N4")) qaProblems.push("failures answer misses N4");
  if (!callAns.includes("solo")) qaProblems.push("call answer misses the published agent: " + callAns.slice(0, 120));
  if (!sumAns.includes("unverified") || !sumAns.includes(String(brokenReport.checks.length))) {
    qaProblems.push("summary answer incomplete: " + sumAns.slice(0, 160));
  }
  if (qaProblems.length) {
    failed += 1;
    console.log("FAIL  quick answers");
    for (const p of qaProblems) console.log(`      ${p}`);
  } else {
    console.log("ok    quick answers — failures quote N3/N4/R1 with consequences, call lists agents, summary counts");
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
