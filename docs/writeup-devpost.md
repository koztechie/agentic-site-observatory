# WRITEUP-DEVPOST — текст заявки (готовий до вставлення)

**Стан:** чернетка, готова до вставлення на етапах 55–58 (форма Devpost).
**Мова:** англійська (вимога правил: усі матеріали заявки — English).
**Джерела тверджень:** кожне число/дата нижче має посилання в репо (див. «Verification»).

---

## Текст заявки (копіювати у форму)

### Agentic Site Observatory

**Agentic Site Observatory turns an agentic website's public declarations into inspectable evidence: what it exposes, who can call it, under which conditions, and what happens when another agent actually calls it.**

**The problem.** A public manifest shows the site's declarations, but not the full picture:
which of those capabilities can actually be called, under what conditions, and what a
cross-site interaction will really send and do. Conformance checkers answer pass/fail — they
do not give a caller the day-to-day view needed to decide whether to connect.

**What Observatory gives you — a caller-side view.** Paste any URL and the site reads the
target's public agent files **in your browser** and shows: what the site **declares**
(`agent-manifest.json`, its network), what **can be invoked** (capability cards: arguments,
owning agent, effect — read/write/irreversible, conditions), under **which conditions**
(`allowed_peers`, CORS, HTTPS), and **what happens after consent** — the exact recipient,
payload, effect and key routing are shown *before* you press **Call partner**; after the call
the answer comes back tagged with its provenance (`origin` / `network` / `agent`).

**Who it is for.** The primary audience is **owners and developers of agentic websites** —
the people who publish the manifest and need to know what a visitor's agent will actually see.
Secondary: **integration teams** deciding whether to connect a partner network, and
**researchers/evaluators** who need portable evidence of what a site publishes.

**Workflow.** `URL → discovery (public files) → file-level checks → capability cards →
consent card → cross-site invocation → evidence report (exportable JSON)`.

**Two agents, one real site action.** The Observatory site is itself a conforming two-agent
network: a front **coordinator** greets the visitor and delegates audit requests to the
**auditor**. The auditor performs the grounded site action **`website_analyze_site`**, which
streams each check back as an event — the report comes from executing the action, not from
canned model text.

**Reproducible keyless demo vs your own model (BYOK).** The default demo runs without any
account or key: agents use a **deterministic mock model**, clearly badged `MOCK LLM — no real
model`, so anyone can replay the whole flow (`keyAskedAnywhere=false`). If you want real
inference, open **⚙ AI model settings**, paste your own key — it is stored only in your
browser and sent only to the router you choose (verified: the checker's key-routing check
passes, `P6`).

**Real cross-site invocation — and a separate statement about the model.** The cross-site
call is **real**: the partner's network executes through the compatible runtime **in the
visitor's browser**, and the partner's files are fetched cross-origin with consent recorded.
What is mocked in the default mode is **the language model behind the agents**, not the
invocation itself. With your own key the same flow drives a real model; without one it stays
deterministic — the two claims are independent and the UI never blends them.

**How this differs from the official conformance checker.** Observatory is a **complement**,
not a replacement: it provides file-level diagnostics *in the browser, for any URL, in
seconds*, phrased as consequences for a caller, with a strict split of
pass / fail / warn / unverified. Its check codes are its own (`OBS-*` namespace) and each
check names the official rule it mirrors (`sourceRuleId` + spec section) — official
conformance output is only ever `check_site.mjs` (Node + Chrome), which this site does not
execute.

**Scope note.** If a manifest declares several networks, this release checks the
**first declared one** and states the declared-vs-checked counts in the report —
a partial audit is labelled as one, never presented as complete.

**This report is not a certificate.** *Conformance is not trust; consent is not safety.*
Every report states facts, conditions and consequences only — never a safety verdict, never
a claim about the publisher beyond what the published files show.

**Concrete uses — one scenario per audience.**

1. **Site owner — see what is published, what outsiders cannot read, and what to fix.**
   Paste your own URL before you ship: in seconds the report shows whether the manifest
   resolves, whether a foreign browser can read it (CORS), whether `front_man` is valid and
   whether any secret leaked into public files — every failure stated as the consequence for
   a caller, so you know exactly what to fix.
2. **Agent-runtime developer — see which capabilities exist and under which conditions third
   parties may call them.** Capability cards give the tool, its argument schema, the owning
   agent, the effect (read/write/irreversible) and the conditions; the reverse view answers
   *who can call this site* — everything needed before wiring a peer into your runtime.
3. **Integration team — verify cross-origin discovery, consent and practical compatibility.**
   Confirm the partner's manifest and network load from your origin, read the consent card
   (exact payload, effect, key routing) before anything is sent, then make one gated test call
   and keep the provenance-tagged answer as compatibility evidence.
4. **Researcher / evaluator — take away a portable JSON report.** Export the deterministic
   report (schema v1.2, pinned spec commit, per-check `sourceRuleId` and explicit status
   semantics): diffable, archiveable evidence with a reproducible test suite behind it.

**Open source and reuse.** Original code is MIT; the bundled browser runtime is Apache-2.0
(modifications listed). The **report format is a standalone, reusable component** —
[`components/report-format/`](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) ships schema v1.2, a machine-readable JSON Schema and three real example reports with a reference parser/serializer whose
import is hardened against malformed or hostile JSON, and whose export→import round-trip is
byte-exact (covered by the test suite).

**Links.**
Live demo: https://koztechie.github.io/agentic-site-observatory/ ·
Mirror: https://agentic-site-observatory.netlify.app ·
Repository: https://github.com/koztechie/agentic-site-observatory ·
Report format: [components/report-format](https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format) (SCHEMA + JSON Schema + examples) ·
Licenses: MIT (`LICENSE`) + Apache-2.0 (`site/runtime/LICENSE.txt`,
`THIRD_PARTY_NOTICES.md`).

**Verification (exact dates and versions).**

- Official checker — **`Result: PASS`, 0 FAIL on all three public endpoints**
  (primary, mirror, public partner), **2026-12-21**, upstream pinned at
  `b33d11b` (MVP Profile 0.3 + checker); full logs, test environment and
  per-INFO explanations: `docs/baseline/STAGE1-CHECKS.md`. One INFO is honest:
  `P2` real-model request skipped because no API key was set — we do not claim
  real-model inference was verified.
- Spec pins: normative-at-start `e4a8727` (Profile 0.2, 11 Nov 2026) vs
  verified-with `b33d11b` — `docs/SPEC-COMMIT.txt`.
- Test suite — **`npm test`: all 9 fixtures green** (self-contained:
  fresh `git clone` → pass; Node 22, `.nvmrc`), including reproducibility
  (byte-identical reports apart from timing metadata) and hostile-import tests.
- Keyless full demo rehearsed end-to-end in **≤ 1:55** (`docs/DEMO-SCRIPT.md`).

**Reuse it right now.** The report format (schema + parser/serializer), the
`OBS-*` ↔ official-rule mapping table, the self-contained conformance fixture
harness, and the whole site as a static template for your own agentic site —
all in the repository, no accounts, no backend, no keys required.

---

## Мапа пунктів чек-листа на секції тексту

| Пункт | Де у тексті |
|---|---|
| Проблема 1–2 речення | *The problem.* |
| Caller-side view одразу | *What Observatory gives you* |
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
| Результати чекера/тестів із датами | *Verification* (2026-12-21, b33d11b, 9 fixtures, ≤1:55) |
| Без adoption/best-claims | Жодного твердження виду «adopted/standard/most complete» (grep-перевірка нижче) |
| Завершення — що можна повторно використати | *Reuse it right now* |

## Самоперевірка перед вставленням

- [ ] grep на заборонені слова (`best`, `most complete`, `de-facto`, `adopted`, `widely used`) —0 збігів у тексті вище.
- [ ] Жодне число без посилання на файл у репо.
- [ ] Після завантаження скріншотів (етап 55): відкрити їх на сторінці заявки Devpost і перевірити відображення (чек-лист 7.3, п.10).
- [ ] Після подачі (етап 58): URL у формі звірити з `docs/DEPLOY.md` (чек-лист 6.4, п.9).