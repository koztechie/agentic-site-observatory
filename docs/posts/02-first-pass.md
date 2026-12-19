# Допис 02 — Перший Stage-1 PASS (етап 12 плану)

**Статус:** чернетва, не опубліковано
**Підготовлено:** 2026-12-19 | **Канали:** dev.to (основний) або Mastodon (коротка версія)
**Матеріали:** лог `../baseline/observatory-stage1-pass.txt` (25 PASS, exit 0), скріншот сторінки `../baseline/observatory-page.png`, зображення `img/post-02-first-pass.png` (1200×630)

## Текст для dev.to (основний, технічний)

> **I ran the official Open Agentic Web conformance checker on my hackathon site — first PASS**
>
> Building [Agentic Site Observatory](https://github.com/koztechie/agentic-site-observatory) for the Open Agentic Web Challenge, I wanted a hard signal early: does the site conform to MVP Profile 0.3?
>
> The official checker is `conformance/check_site.mjs` from `cognizant-ai-labs/agentic-web`. It takes a URL, reads the published files, then opens the page in Chrome and uses it as a visitor would. Results on my two-agent site (coordinator → auditor):
>
> ```text
> 25 × PASS   1 × WARN (S2 site.https — loopback http, expected locally)
> 1 × INFO    (P2 page.model — no LLM key set, real model request skipped)
> Result: PASS
> ```
>
> Two things I learned the hard way:
> 1. The checker wants a **URL**, not a folder — run `serve_site.mjs` first, it also serves the CORS headers your `M2 manifest.cors` check needs.
> 2. For local builds you need `--local-site`, otherwise `P1 page.runs` fails with "publish the page at a public address".
>
> First run failed on `N10 network.grounded` + `P3 page.grounded` — the site had no grounded capability yet. Fixed by registering one read-only site action (`get_observatory_state`) in the manifest and wiring it to both agents. The build also generated the action bridge for future partner calls.
>
> Honest caveat the checker itself prints: without a key it skips the real model request. And, as our reports will always say: conformance is not trust; consent is not safety.
>
> Work in progress for the Open Agentic Web Challenge — repo: https://github.com/koztechie/agentic-site-observatory

## Текст для Mastodon (≤280 символів)

> Перший Stage-1 PASS для мого хакатонського сайту: офіційний чекер `check_site.mjs` → 25 PASS, 1 WARN (loopback), Result: PASS. Два уроки: чекер хоче URL + `serve_site.mjs`, а не папку; локально — `--local-site`. N10/P3 виправив однією read-дією. Work in progress: https://github.com/koztechie/agentic-site-observatory

## Alt-текст для зображення

«Термінал на темному тлі: вивід офіційного чекера конформансу зеленими рядками PASS і підсумком Result: PASS, поруч заголовок First PASS».

## Чек-ліст публікації

- [ ] dev.to (або Mastodon) — із зображенням 1200×630
- [ ] Після публікації: дата в цьому файлі, статус → «опубліковано»

## Правила

Див. `01-anons-repo.md` (конвенція): окремий файл на допис, зображення 1200×630, метод HTML+CSS → скріншот headless Chrome, планка якості — професійний рівень із самоперевіркою.
