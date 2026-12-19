# Допис 02 — Перший Stage-1 PASS (етап 12 плану)

**Статус:** опубліковано 2026-12-19
**Підготовлено:** 2026-12-19
**Канали:** dev.to (основний) або Mastodon (коротка версія)

**Матеріали:**
- Лог перевірки: `../baseline/observatory-stage1-pass.txt` — 25 PASS, exit code 0.
- Скріншот сторінки: `../baseline/observatory-page.png`.
- Зображення для публікації: `img/post-02-first-pass.png` (1200×630).
- Обкладинка dev.to: `img/post-02-first-pass-devto.png` (**1000×420**, окрема).

## Назва для dev.to

**First Stage-1 PASS: running the official Open Agentic Web conformance checker**

## Теги для dev.to (4)

`webdev` · `ai` · `opensource` · `javascript`

## dev.to — основна технічна версія

**I ran the official Open Agentic Web conformance checker on my hackathon site. It passed Stage 1.**

I'm building [Agentic Site Observatory](https://github.com/koztechie/agentic-site-observatory) for the Open Agentic Web Challenge. I wanted an objective signal early in development: does the site conform to MVP Profile 0.3?

The official checker is `conformance/check_site.mjs` from `cognizant-ai-labs/agentic-web`. It takes a URL, reads the published files, then opens the page in Chrome and checks it from a visitor's perspective.

I ran it against my two-agent setup (coordinator → auditor). The result:

```text
25 × PASS
1 × WARN (S2 site.https — loopback http, expected locally)
1 × INFO (P2 page.model — no LLM key set, real model request skipped)

Result: PASS
```

Two things I had to figure out along the way:

1. The checker expects a **URL**, not a directory. Run `serve_site.mjs` first. It also serves the CORS headers required by the `M2 manifest.cors` check.
2. For local builds, pass `--local-site`. Otherwise, `P1 page.runs` fails with "publish the page at a public address".

The first run did not pass. It failed on `N10 network.grounded` and `P3 page.grounded`: the site didn't have a grounded capability registered yet.

I fixed that by registering one read-only site action, `get_observatory_state`, in the manifest and connecting it to both agents. The build also generated the action bridge needed for future partner calls.

There are limitations worth stating. The checker itself reports that without an API key, it skips the real model request. So this PASS does not mean every part of the system has been exercised.

And the distinction remains important: conformance is not trust; consent is not safety.

The project is still in development for the Open Agentic Web Challenge.

Repository: https://github.com/koztechie/agentic-site-observatory

## Mastodon — коротка версія (до 280 символів)

Перший Stage-1 PASS для Agentic Site Observatory: офіційний `check_site.mjs` повернув 25 PASS, 1 WARN і Result: PASS. Два уроки: чекеру потрібен URL через `serve_site.mjs`, а для локальної перевірки — `--local-site`. `N10` і `P3` виправив однією read-only дією. https://github.com/koztechie/agentic-site-observatory

## Alt-текст

«Термінал на темному тлі. У виводі офіційного чекера конформансу — зелені рядки PASS і підсумок Result: PASS. Поруч заголовок First PASS».

## Чекліст публікації

- [x] dev.to — назва, чотири теги, обкладинка 1000×420; Mastodon — зображення 1200×630. Опубліковано 2026-12-19.
- [x] Після публікації зафіксувати дату в цьому файлі.
- [x] Змінити статус на «опубліковано».

## Правила

Конвенція описана в `01-anons-repo.md`:

- кожен допис — окремий файл;
- зображення — 1200×630;
- метод створення — HTML+CSS із подальшим скриншотом у headless Chrome;
- вимога до якості — професійний рівень, перевірка готового результату й виправлення знайдених недоліків.
