# Допис 03 — Есей: формат живого звіту (етап 20 плану)

**Статус:** чернетка, не опубліковано
**Підготовлено:** 2026-12-19
**Канали:** dev.to (основний)
**Матеріали:** обкладинка `img/post-03-report-format-devto.png` (**1000×420**), приклад JSON — з `components/report-format/SCHEMA.md` і прогону на фікстурі

## Назва для dev.to

**Lists go stale: building a live report format for the open agentic web**

## Теги для dev.to (4)

`webdev` · `ai` · `opensource` · `javascript`

## Текст есею (dev.to)

> There is already a list of agentic websites in the spec repository. It is a pull-request away from being stale, and — more importantly — a list entry cannot answer the question people actually have: **what does this site expose, under what conditions, and what happens when I call it?**
>
> A row in a directory tells you a site exists. It does not tell you whether `agent-manifest.json` is readable from another origin, whether the published network parses, whether the agents hold any grounded capability, or what a failed check means for you as a caller.
>
> So instead of maintaining a list, I built something that **asks the site itself**: paste a URL, the browser fetches the public agent files, runs file-level checks, and streams the results with timings. This is the core loop of [Agentic Site Observatory](https://github.com/koztechie/agentic-site-observatory), my entry for the Open Agentic Web Challenge.
>
> ## A report format, not a screenshot
>
> Every run produces a machine-readable JSON report — the schema is published as a standalone component: [`components/report-format/SCHEMA.md`](https://github.com/koztechie/agentic-site-observatory/blob/main/components/report-format/SCHEMA.md). Design decisions worth stealing for your own tooling:
>
> - **Deterministic.** Same URL + same pinned `specCommit` ⇒ byte-identical report, except timing metadata (`timestamp`, per-check `ms`) which lives in separate fields you can strip before diffing. I verify this in CI: two runs must be structurally equal, and export→import must round-trip exactly.
> - **Stable check codes.** Twelve codes (`S1`, `M1–M3`, `N1–N5`, `B1`, `F1`, `R1`) that are never reused, each with a `consequence` written **for the caller**: "Your browser cannot read this site's manifest from your own site: cross-site discovery fails silently for every caller." That sentence is the product; the status is just a label.
> - **`unverified` is a first-class status.** When CORS blocks the browser, the report says files exist but are not readable from here — it never promotes "could not check" to "passed".
> - **Honesty scope baked in.** Every report carries `meta.notice`: these are file-level checks mirroring Stage-1 logic; the authoritative run is `check_site.mjs` (Node + Chrome). And the standing caveat: *conformance is not trust; consent is not safety*.
>
> A trimmed example from a real run:
>
> ```json
> {
>   "schemaVersion": "1.0",
>   "specCommit": "b33d11b22326668f030ab7496083980b0b6fc5db",
>   "checks": [
>     { "code": "M2", "id": "manifest.cors", "status": "pass",
>       "consequence": "Your browser can read this site's manifest from your own site." },
>     { "code": "N4", "id": "network.grounded", "status": "fail",
>       "consequence": "The agents can talk but cannot do or read anything — answers will be unverified claims with no data behind them." }
>   ],
>   "meta": {
>     "checker": "observatory-file-checks",
>     "notice": "File-level checks mirror the spec's Stage-1 logic. The authoritative run is check_site.mjs."
>   }
> }
> ```
>
> The page exports this file with one click and imports it back to re-render the same report — so a report is something you can attach to an issue, diff against yesterday's run, or feed into your own tooling. That is the point: **the list goes stale, the format stays checkable.**
>
> Work in progress for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). Repo: https://github.com/koztechie/agentic-site-observatory — and yes, the report you just read about can be downloaded from the live demo.

## Alt-текст для обкладинки

«Темне тлі з двома частинами: ліворуч заголовок “Lists go stale. Ask the site.”, праворуч картка з витягом JSON-звіту зі статусами перевірок і підсумком Result».

## Чекліст публікації

- [ ] dev.to — назва, чотири теги, обкладинка 1000×420
- [ ] Після публікації: дата в цьому файлі, статус → «опубліковано»

## Правила

Конвенція в `01-anons-repo.md`: окремий файл на допис, обкладинка dev.to 1000×420, метод HTML+CSS → скріншот headless Chrome, планка якості — професійний рівень + самоперевірка.
