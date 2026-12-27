# WRITEUP-DEVPOST — текст заявки (готовий до вставлення)

**Стан:** текст вставлено у форму Devpost (етап 55); після правок синхронізувати `docs/devpost-description.md` і поле Description. **Мова:** англійська (вимога правил: усі матеріали заявки — English). **Джерела тверджень:** кожне число/дата нижче має посилання в репо (див. «Verification»).

---

## Текст заявки (копіювати у форму)

### Agentic Site Observatory

**Agentic Site Observatory turns an agentic website's public declarations into inspectable evidence: what it exposes, who can call it, under which conditions, and what happens when another agent actually calls it.**

**Inspiration.** Curated lists of agentic websites go stale the day they are published, the available conformance tooling is command-line, and nothing shows what a cross-site call will actually send before it happens. A public manifest declares capabilities — but not the full picture: which of those capabilities can really be called, under what conditions, and what a cross-site interaction will send and do. Conformance checkers answer pass/fail — they do not give a caller the day-to-day view needed to decide whether to connect.

**What it does.** Paste any URL: the site reads the target's public agent files **in your browser** and streams a live report in about a second — what the site **declares**, what **can be invoked** (capability cards: arguments, owning agent, effect, conditions), under **which conditions** (`allowed_peers`, CORS, HTTPS), every row phrased as the consequence for a caller, with pass / fail / warn / unverified kept strictly apart. Wow moment: **one click, twelve checks stream live**. Then: the reverse *who can call this site* view; a **consent card** showing the exact recipient, payload, effect and key routing *before* you press **Call partner**; after the call, an answer tagged with provenance (`origin`/`network`/ `agent`) — exportable as deterministic JSON. Workflow: `URL → discovery → checks → cards → consent → invocation → report`.

**Who it is for.** Primary: **owners and developers of agentic websites** — they publish the manifest and need to know what a visitor's agent will actually see. Secondary: **integration teams** deciding whether to connect a partner network, and **researchers/evaluators** who need portable evidence.

**Two agents, one real site action.** The Observatory is itself a conforming two-agent network: a front **coordinator** greets the visitor and delegates audits to the **auditor**, which executes the grounded site action **`website_analyze_site`** — each check streams back as an event. The report comes from executing the action, not from canned model text.

**Reproducible keyless demo vs your own model (BYOK).** The default demo needs no account or key: agents run a **deterministic mock model**, badged `MOCK LLM — no real model`, so anyone can replay the whole flow (`keyAskedAnywhere=false`). For real inference, open **⚙ AI model settings** and paste your own key — stored only in your browser, sent only to the router you choose (checker's `P6` passes).

**Real cross-site invocation — a separate statement about the model.** The cross-site call is **real**: the partner's network executes through the compatible runtime **in the visitor's browser**. What is mocked in the default mode is **the language model behind the agents**, not the invocation — with your own key the same flow drives a real model. The UI never blends the two claims.

**How we built it.** Vanilla HTML/CSS/JavaScript on top of the spec's own browser `runtime` (Apache-2.0, our modifications listed) — no framework, no backend, no proxy. The Observatory site is itself a conforming two-agent network: its manifest and network files are generated and validated with the spec repo's `build_network.mjs` (`--check` was our daily build test). The open report format is our own component: [`components/report-format/`](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) ships the human spec, a machine-readable JSON Schema, four real example reports (three fixtures plus a live-network run) and a standalone, hardened parser/serializer — hostile JSON rejected, export→import byte-exact, both under test). Zero dependencies: tests run from a fresh `git clone`; CI re-runs them plus JSON/secret/license checks on every push.

**Challenges.**

- **Interop with a moving spec.** The profile changed during the build (0.2 → 0.3); we pinned exact commits (normative-at-start `e4a8727`, verified-with `b33d11b`) and mapped every `OBS-*` code to the official rule it mirrors (`sourceRuleId`), so nothing is relabeled.
- **CORS is an obstacle and evidence.** A foreign browser's inability to read a manifest is itself a finding — so we never proxy around it; unreadable files become UNVERIFIED, never a guessed verdict.
- **Honest boundaries.** Browser-level checks cannot claim a full SSRF shield or a full multi-network audit (first declared network only, labelled `meta.networks`), and the demo's model is badged `MOCK LLM` while the invocation itself is real.

**Accomplishments.**

- **All 187 sites listed in the spec's agentic-websites directory run through our report:** **184 (98%) produced a full 12-check report in a mean of 1.8 s**; **17 (9%) had at least one FAIL**, 1 had a WARN, 27 contained UNVERIFIED rows, 2 were unreadable from the browser and 1 timed out — **2,208 checks total: 2,138 pass, 21 fail, 1 warn, 48 unverified** (raw log: `docs/baseline/agentic-websites-run-2026-12-22.jsonl`).
- Official `check_site.mjs`: **PASS with 0 FAIL on all three public endpoints** (2026-12-21, upstream pinned `b33d11b`; re-verified 2026-12-24 on both `b33d11b` and the latest upstream `287d599`, and 2026-12-27 after the final namespace fix — logs in `docs/baseline/`).
- **`npm test`: 12 fixtures + reproducibility + hostile-import + browser-limits — all green from a fresh clone**; CI enforces the same suite on every push.
- Shipped: the open report format (schema v1.2 + JSON Schema + 4 real examples), six final screenshots, a **1:53** demo video in our own voice, MIT/Apache-2.0 notices.

**What we learned.**

- **Conformance and readability are different axes** — a site can pass file-level checks while a foreign browser still cannot read its manifest; the UNVERIFIED state is what keeps the report honest instead of optimistic.
- **Showing the payload before the call changes the question** from "is this safe?" to "do I accept these exact terms?" — consent became a readable, exportable artifact.
- **Determinism paid for itself:** byte-identical reports (except timing) turned every bug into a URL plus a diff.

**What's next.**

- Audit **all declared networks** and label deeper evaluation levels explicitly.
- A real-model run with a visitor-provided key (our checker's `P2` INFO marks exactly this gap — we do not claim it was verified).
- Grow the report format with community feedback — issues and PRs on the repository.

**Built with.** [Open Agentic Web specification](https://github.com/cognizant-ai-labs/agentic-web) (pinned `b33d11b`) · its browser `runtime` (Apache-2.0) · `build_network.mjs` · our [report format component](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) (SCHEMA + JSON Schema + examples) · vanilla JavaScript, zero dependencies · GitHub Pages + Netlify mirror · optional LLM via **Otari** or **OpenRouter** on the visitor's own key (BYOK — the site never pays).

**How this differs from the official conformance checker.** Observatory is a **complement**, not a replacement: it provides file-level diagnostics *in the browser, for any URL, in seconds*, phrased as consequences for a caller, with a strict split of pass / fail / warn / unverified. Its check codes are its own (`OBS-*` namespace) — **a separate diagnostic layer, not relabeled official results** — and each check names the official rule it mirrors (`sourceRuleId` + spec section), or `null` where no official counterpart exists; official conformance output is only ever `check_site.mjs` (Node + Chrome), which this site does not execute.

**This report is not a certificate.** *Conformance is not trust; consent is not safety.* Every report states facts, conditions and consequences only — never a safety verdict, never a claim about the publisher beyond what the published files show.

**Status: New.** Built for this challenge from scratch — first commit **2026-12-19**, after the submission period opened (2026-11-11); no pre-existing project was carried over.

**What was created for this submission (within the contest period).** Everything except the bundled browser runtime, written from scratch in a linear history with no rewrites: the check engine with 12 `OBS-*` codes, the fetch layer, the capability-card parser, the deterministic report format and its open `components/report-format` component, the cross-site peer invocation, the site actions, the entire UI (states, consent card, quick answers, honesty banner), the two-agent network configuration (manifest, network, bridge), the fixture test suite with CI, and all documentation. The only third-party part is the spec's browser runtime — an Apache-2.0 upstream copy with four documented accessibility fixes (`site/runtime/MODIFICATIONS.md`), nothing else changed — plus its vendored bundles and the spec's example sites used as demo targets; none of this is presented as original work. Original code is MIT: zero npm dependencies, zero external fonts, images or SDKs.

**No paid services or credits.** No financial or preferential support was used for this project. The demo runs entirely without an LLM key (deterministic mock router). The Otari credits offered to every registrant by the rules were never obtained: the trial voucher could not be redeemed when first attempted (18 December 2026), and the product does not depend on them.

**Concrete uses — one scenario per audience.**

1. **Site owner —** pre-flight your own URL before you ship: does the manifest resolve, can a foreign browser read it, is `front_man` valid, did a secret leak — each failure stated as the caller's consequence, i.e. exactly what to fix.
2. **Agent-runtime developer —** capability cards (tool, argument schema, owning agent, effect, conditions) plus the reverse *who can call this site* view: everything needed before wiring a peer into your runtime.
3. **Integration team —** confirm the partner's manifest loads from your origin, read the consent card (exact payload, effect, key routing), make one gated test call, keep the provenance-tagged answer as compatibility evidence.
4. **Researcher / evaluator —** export the deterministic report (schema v1.2, pinned spec commit, per-check `sourceRuleId`): diffable, archiveable evidence with a reproducible test suite behind it.


**Open source and reuse.** Original code is MIT; the bundled runtime Apache-2.0 (modifications listed). The **report format is a standalone component** — [`components/report-format/`](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) ships schema v1.2, a machine-readable JSON Schema and four real example reports with a hardened parser/serializer (hostile JSON rejected; export→import byte-exact, covered by tests). Reuse it right now: the format, the `OBS-*` ↔ official-rule mapping, the fixture harness and the whole site as a static template — no accounts, no backend, no keys.

**Links.** Live site: https://koztechie.github.io/agentic-site-observatory/ · Mirror: https://agentic-site-observatory.netlify.app · Repository: https://github.com/koztechie/agentic-site-observatory · Report format: [components/report-format](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) (SCHEMA + JSON Schema + examples) · Licenses: original code under [MIT](https://github.com/koztechie/agentic-site-observatory/blob/main/LICENSE), the bundled spec runtime under [Apache-2.0](https://github.com/koztechie/agentic-site-observatory/blob/main/site/runtime/LICENSE.txt) with our [documented changes](https://github.com/koztechie/agentic-site-observatory/blob/main/site/runtime/MODIFICATIONS.md) — full third-party provenance plus a diff-verification recipe in [THIRD_PARTY_NOTICES.md](https://github.com/koztechie/agentic-site-observatory/blob/main/THIRD_PARTY_NOTICES.md).

**Verification (exact dates and versions).**

- Official checker — **PASS, 0 FAIL on all three public endpoints** (2026-12-21, pinned `b33d11b`; re-verified 2026-12-24 on both `b33d11b` and latest `287d599`, and 2026-12-27 after the final namespace fix); dated logs and per-INFO explanations: `docs/baseline/`. Two INFO entries are explained rather than hidden: `P2` real-model request skipped — no API key was set; we do not claim real-model inference was verified (the keyless mode is the documented default), and `P4` because every published action is read-only, so there is no irreversible action to ask about. Nothing unverified is reported as PASS.
- Ecosystem run — **187/187** spec-directory sites through the production site (2026-12-22): `docs/baseline/agentic-websites-run-2026-12-22.jsonl`.
- Spec pins: normative-at-start `e4a8727` vs verified-with `b33d11b` — `docs/SPEC-COMMIT.txt`.
- Test suite — **`npm test`: 12 fixtures green** from a fresh clone (Node 22); CI re-runs it plus JSON/secret/license checks on every push.
- Keyless demo rehearsed end-to-end in **≤1:55** (`docs/DEMO-SCRIPT.md`).

---

## Мапа пунктів чек-листа на секції тексту

| Пункт | Де у тексті |
|---|---|
| Проблема 1–2 речення (Inspiration) | *Inspiration.* (застарілі списки, CLI, невідомо що відправляє виклик) |
| Core loop + wow-момент | *What it does.* («one click, twelve checks stream live») |
| How we built it (runtime, build_network, report-format) | *How we built it.* |
| Challenges (interop, CORS, чесність меж) | *Challenges.* (3 булети) |
| Accomplishments із реальними числами | *Accomplishments.* (187 сайтів, 98% звітів, 17 з FAIL, 2208 чеків; PASS×3; 12 fixtures; 1:53 відео) |
| What we learned | *What we learned.* (3 булети) |
| What's next | *What's next.* (3 булети) |
| Built with (spec, runtime, build_network, компонент, Otari/OpenRouter) | *Built with.* |
| Статус new/updated після 2026-11-11 | *Status: New.* (перший коміт 2026-12-19) |
| Caller-side view одразу | *What it does.* |
| Цільова аудиторія | *Who it is for* |
| Workflow | *Workflow* |
| Два агенти + реальна site action | *Two agents, one real site action* |
| Mock для відтворюваного demo + BYOK | *Reproducible keyless demo vs your own model* |
| Реальний invocation ≠ mock-модель (окремо) | *Real cross-site invocation — and a separate statement…* |
| проти офіційного чекера | *How this differs…* |
| Не сертифікат безпеки | *This report is not a certificate* |
| Сценарії для кожної аудиторії | *Concrete uses — one scenario per audience* (4 шт) |
| Open-source + reuse format | *Open source and reuse* |
| Посилання (demo/repo/licenses/format) | *Links* |
| Результати чекера/тестів із датами | *Verification* (2026-12-21/24/27, b33d11b + latest 287d599, 12 fixtures, ≤1:55) |
| Без adoption/best-claims | Жодного твердження виду «adopted/standard/most complete» (grep-перевірка нижче) |
| Завершення — що можна повторно використати | *Open source and reuse* (включено «Reuse it right now») |

## Самоперевірка перед вставленням

- [ ] grep на заборонені слова (`best`, `most complete`, `de-facto`, `adopted`, `widely used`) —0 збігів у тексті вище.
- [ ] Жодне число без посилання на файл у репо.
- [ ] Після завантаження скріншотів (етап 55): відкрити їх на сторінці заявки Devpost і перевірити відображення (чек-лист 7.3, п.10).
- [ ] Після подачі (етап 58): URL у формі звірити з `docs/DEPLOY.md` (чек-лист 6.4, п.9).