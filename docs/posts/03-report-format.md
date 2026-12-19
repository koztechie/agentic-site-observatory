# Допис 03 — Есей: формат звіту, який можна перевірити (етап 20 плану)

**Статус:** опубліковано 2026-12-19
**Підготовлено:** 2026-12-19
**Канал:** dev.to (основний)
**Матеріали:** обкладинка `img/post-03-report-format-devto.png` (**1000×420**); приклад JSON зі схеми `components/report-format/SCHEMA.md` і результату перевірки на фікстурі.

## Назва для dev.to

**Lists Go Stale: Building a Live Report Format for the Open Agentic Web**

## Теги для dev.to

`webdev` · `ai` · `opensource` · `javascript`

## Текст есею (dev.to)

There is already a list of agentic websites in the specification repository.

The problem is that a list can become outdated with one pull request. And even when it is current, it doesn't answer the questions that actually matter:

**What does this site expose? Under what conditions? What happens when I call it?**

A directory entry tells you that a site exists. It doesn't tell you whether `agent-manifest.json` is readable from another origin, whether the published network can be parsed, whether the agents have any grounded capabilities, or what a failed check means for someone trying to use the site.

I didn't want to build another directory that someone would have to maintain. I wanted a way to check what a site actually exposes.

That's what [Agentic Site Observatory](https://github.com/koztechie/agentic-site-observatory), my entry for the Open Agentic Web Challenge, is meant to do. You paste a URL. The browser fetches the public agent files, runs checks against them and streams the results, including timings.

## A report format, not a screenshot

Every run produces a machine-readable JSON report. The schema is available as a standalone component: [`components/report-format/SCHEMA.md`](https://github.com/koztechie/agentic-site-observatory/blob/main/components/report-format/SCHEMA.md).

A few decisions behind it are worth explaining.

**Deterministic output.**

The same URL and the same pinned `specCommit` should produce structurally identical reports. Timing metadata (`timestamp` and per-check `ms`) is kept in separate fields, so it can be stripped before comparing results.

I check this in CI: two runs must be structurally equal, and exporting a report and importing it again must preserve it exactly.

**Stable check codes.**

There are twelve codes: `S1`, `M1–M3`, `N1–N5`, `B1`, `F1` and `R1`. Codes are never reused.

Each check also has a `consequence` field written from the caller's perspective. For example:

> Your browser cannot read this site's manifest from your own site: cross-site discovery fails silently for every caller.

That's the part that matters to someone using the report. The status is just a label.

**`unverified` is a separate status.**

If CORS prevents the browser from reading a file, the report says exactly that: the file exists, but it isn't readable from this origin.

It does not turn an inability to check something into a PASS. I don't want the report to claim more than it knows.

**The scope of the checks is explicit.**

Every report includes `meta.notice`. These are file-level checks that mirror the Stage-1 logic. The authoritative check is `check_site.mjs`, which runs through Node and Chrome.

The report also carries the caveat that applies to the whole project:

*Conformance is not trust. Consent is not safety.*

Here's a shortened example from a real run:

```json
{
  "schemaVersion": "1.0",
  "specCommit": "b33d11b22326668f030ab7496083980b0b6fc5db",
  "checks": [
    {
      "code": "M2",
      "id": "manifest.cors",
      "status": "pass",
      "consequence": "Your browser can read this site's manifest from your own site."
    },
    {
      "code": "N4",
      "id": "network.grounded",
      "status": "fail",
      "consequence": "The agents can talk but cannot do or read anything — answers will be unverified claims with no data behind them."
    }
  ],
  "meta": {
    "checker": "observatory-file-checks",
    "notice": "File-level checks mirror the spec's Stage-1 logic. The authoritative run is check_site.mjs."
  }
}
```

The report isn't just something to look at on the page. You can export it with one click and import it again to render the same results.

That makes it possible to attach a report to an issue, compare it with yesterday's run or use it in another tool. It's a file with a published schema, not a screenshot that only makes sense inside my application.

A directory tells you that a site exists. A report gives you something you can inspect and check.

**The list goes stale. The format stays checkable.**

This is still work in progress for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

Repository: https://github.com/koztechie/agentic-site-observatory

The report described here can also be downloaded from the live demo.

## Alt-текст для обкладинки

«Темний фон, розділений на дві частини. Ліворуч напис “Lists go stale. Ask the site.” Праворуч — картка з фрагментом JSON-звіту, статусами перевірок і підсумком Result».

## Чекліст публікації

- [x] dev.to — назва, чотири теги, обкладинка 1000×420. Опубліковано 2026-12-19.
- [x] Після публікації зафіксувати дату в цьому файлі.
- [x] Змінити статус на «опубліковано».

## Правила

Конвенція описана в `01-anons-repo.md`:

- окремий файл на кожен допис;
- обкладинка dev.to — 1000×420;
- HTML+CSS із подальшим скриншотом у headless Chrome;
- професійний рівень виконання та обов'язкова самоперевірка готового зображення.
