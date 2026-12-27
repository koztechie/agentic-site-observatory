# STAGE1-CHECKS — офіційні прогони чекера 2026-12-21 (мінімум до подачі)

Джерело чекера: `conformance/check_site.mjs` upstream
`cognizant-ai-labs/agentic-web`, **закріплено на коміті
`b33d11b22326668f030ab7496083980b0b6fc5db`** (окремо від нормативного
коміта специфікації `e4a8727…` — див. `docs/SPEC-COMMIT.txt` §1/§2).

## Середовище тесту

| Параметр | Значення |
|---|---|
| Дата/час | 2026-12-21: 14:10 перший запуск; 14:32 після етапу 3.1; 15:25 після етапу 3.2 (OBS-*); **16:00 — фінальний production-прогін після деплою manifest-правки (етап 3.5): PASS/0 FAIL** (mirror-лог 15:25 чинний; partner-лог чинний — код партнера не змінювався) |
| Node.js | v22.24.0 |
| Chrome | Google Chrome 159.0.8154.112 (headless) |
| OS | Linux 7.0.0-56-generic x86_64 (оновлено ядро до 27.12; на 21.12 було 7.0.0-48-generic) |
| Upstream commit (checker) | `b33d11b` (clone чистий, крім задокументованих локальних правок `examples/guesthouse`) |
| Latest upstream на момент тесту | `59efd72` (2026-12-20) — не використовувався тоді; **етап 54 (24.12) виконано**: актуальний upstream `287d599` прогнано окремим клоном — **PASS/0 FAIL** (`stage54-checksite-latest-upstream-2026-12-24.txt`); репо лишається закріпленим на `b33d11b`, 27.12 після фінального фіксу — PASS/0 FAIL (`stage-namespace-checksite-2026-12-27.txt`) |
| Observatory commit | `d45cc55` на 21.12; **у фінальних прогонах 24–27.12 — поточний `main` (останній `f289dad`, 27.12)** |
| `--local-site` | **НЕ використовувався** — усі прогони проти публічних HTTPS URL |
| Фінальна верифікація (27.12) | `stage-final-{production,mirror,partner}-2026-12-27.txt` — **PASS, 0 FAIL/WARN на всіх трьох** після останнього виправлення namespace; плюс `stage-namespace-checksite-2026-12-27.txt` (production) |

## Результати (повні логи поруч, не лише слово PASS)

| # | Target URL | Лог | Result | FAIL |
|---|---|---|---|---|
| 1 | `https://koztechie.github.io/agentic-site-observatory/` | `stage1-production.txt` | **PASS** | 0 |
| 2 | `https://agentic-site-observatory.netlify.app/` | `stage1-netlify-mirror.txt` | **PASS** | 0 |
| 3 | `https://mp-guesthouse-partner.netlify.app/` | `stage1-partner-public.txt` | **PASS** | 0 |

## Кожне неповне/обмежене повідомлення: причина та вплив

| Код | Де | Слово | Причина | Вплив |
|---|---|---|---|---|
| **P2 page.model** | усі три | INFO | `CONFORMANCE_OTARI_API_KEY is not set` — валідного ключа немає (ваучер Otari вичерпано, OpenRouter із цієї мережі недоступний — див. чек-лист 2.5) | **Реальний inference НЕ підтверджено чекером.** Решта критеріїв (files/page) пройдені повністі; безключовий режим — основний сценарій (етап 39). За наявності ключа на етапі 54 P2 стане повним PASS без зміни коду |
| **P4 page.asks** | production, mirror | INFO | «No action an agent can call is marked irreversible, so none needed a question» — усі дії сайту лише `read` (ефекти не задекларовані як irreversible) | **Нульовий:** запитання перед irreversible-дією не потрібне, бо таких дій немає; згода перед партнерським контактом покрита окремо (P5 PASS + consent-картка, чек-лист 2.4) |
| **P3 (вкладений INFO)** | production | INFO | «The check's turns never reached auditor, so it can't say whether the page offers its tools: website_analyze_site» — сценарій чекера завершився раніше, ніж дійшов до auditor | **Нульовий** (сам чекер: «This doesn't change the result»); надання інструментів аудитора підтверджено нашими прогонами (делегування coordinator→auditor, чек-лист 2.3) |

**WARN / REVIEW / UNVERIFIED: відсутні в усіх трьох логах.**
**«Not checked»: відсутні в усіх трьох логах.**

## Як повторити (стороння людина)

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web && cd agentic-web
git checkout b33d11b22326668f030ab7496083980b0b6fc5db   # коміт чекера
# потрібен Node 20+ і Chrome/Chromium
node conformance/check_site.mjs "https://koztechie.github.io/agentic-site-observatory/"
node conformance/check_site.mjs "https://agentic-site-observatory.netlify.app/"
node conformance/check_site.mjs "https://mp-guesthouse-partner.netlify.app/"
# очікувано: Result: PASS для всіх трьох; без ключа — P2 INFO (див. таблицю вище)
```

Опційно з реальним ключем (не публікувати): `CONFORMANCE_OTARI_API_KEY=<key> node conformance/check_site.mjs …` → очікується повний P2.

## Для writeup (етап 51) — чесна формулювання

> All three public endpoints (primary, mirror, partner) return `Result: PASS`
> from the official checker pinned at `b33d11b` (logs in `docs/baseline/`,
> environment recorded above). One check is INFO-only: `P2 page.model` is
> skipped because no model API key is set — we do not claim real-model
> inference was verified; the keyless mode is the documented default. `P4`
> is INFO because every published action is read-only, so there is no
> irreversible action to ask about. Nothing unverified is reported as PASS.

## Інвентар повних логів (`docs/baseline/`)

| Група файлів | Що зберігає |
|---|---|
| `stage1-{production,netlify-mirror,partner-public}.txt` + `STAGE1-CHECKS.md` | перші повні прогони 21.12 + середовище, причина/вплив кожного INFO, команда відтворення |
| `stage54-checksite-2026-12-24.txt`, `stage54-checksite-latest-upstream-2026-12-24.txt` | Clean-machine QA 24.12: закріплений `b33d11b` **і** актуальний upstream `287d599` — PASS/0 FAIL |
| `stage-final-{production,mirror,partner}-2026-12-27.txt`, `stage-namespace-checksite-2026-12-27.txt` | **фінальна** верифікація всіх трьох публічних URL після останнього фіксу — PASS/0 FAIL/WARN |
| `STAGE54-CLEAN-QA.md`, `stage54-clean-profile-2026-12-24.json` | чистий профіль: 5/5 пунктів, повний демо-прогін, відео <2:00, обидва хости |
| `stage57-selfqa-2026-12-24.json` | Self-QA Go/No-Go: 12/12, consent→600 chars, 0 console-помилок, відео 113.081 s |
| `agentic-websites-run-2026-12-22.jsonl` | сирі результати прогону всіх **187 сайтів** spec-каталогу (2208 чеків) |
| `cross-site-30.txt`, `partner-direction{1,2}-*.txt`, `observatory-stage1-pass.txt` | історичні докази крос-сайт виклику, partner-напрямків і першого Stage-1 PASS |
| `phase2-demo.png`, `observatory-page.png` | візуальні контрольні точки (історичні; для подачі — `docs/screenshots/final-*` і `devpost/`) |
