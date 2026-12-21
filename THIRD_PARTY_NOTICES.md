# THIRD_PARTY_NOTICES — сторонні компоненти та їхні ліцензії

**Проєкт «Agentic Site Observatory»:** оригінальний код — **MIT** (див. [`LICENSE`](LICENSE)).
Нижче — усі сторонні компоненти, що потрапили в репозиторій, з їхніми ліцензіями,
походженням, локальними модифікаціями та шляхами.

**Загальне джерело upstream:** `https://github.com/cognizant-ai-labs/agentic-web`,
**закріплено комітом `b33d11b22326668f030ab7496083980b0b6fc5db`** (18.12.2026) —
див. [`docs/SPEC-COMMIT.txt`](docs/SPEC-COMMIT.txt). Ліцензія всього upstream-repo —
**Apache License 2.0** (її копія лежить у нас: `site/runtime/LICENSE.txt`).

| # | Шлях у цьому репо | Що це | Джерело (upstream-шлях @ коміт) | Ліцензія | Наші зміни |
|---|---|---|---|---|---|
| 1 | `site/runtime/**` (крім `MODIFICATIONS.md`) | Браузерний runtime агентних мереж (nsdeploy) | `skills/agentify-website/runtime/` @ `b33d11b` | **Apache 2.0** (`site/runtime/LICENSE.txt`) | **4 a11y-правки в `ui.js` (11 рядків `diff`)** — повний перелік і команда верифікації: [`site/runtime/MODIFICATIONS.md`](site/runtime/MODIFICATIONS.md); решта — дослівна копія (`diff -r` показує лише `ui.js`) |
| 2 | `site/runtime/generated/agent-runner.bundle.js` | **Згенерований prebuilt-бандл** агент-раннера (містить клієнтський код похідний від langchain) | постачається upstream як «prebuilt `generated/agent-runner.bundle.js`» (їхній `runtime/README.md`), @ `b33d11b` | **Apache 2.0** як частина upstream-дистрибутиву | **без змін** (генерування — їхній інструментарій; «Never edit generated files» — їхнє правило, якого дотримуємось) |
| 3 | `site/runtime/generated/{graph,sly_data,validation}.gen.mjs` | Згенеровані модулі (граф/валідація/sly_data) | той самий upstream runtime @ `b33d11b` | Apache 2.0 | без змін |
| 4 | `tests/fixtures/pizza/agent-manifest.json`, `tests/fixtures/pizza/little_oven_pizza.network.json` | Вендорена фікстура для тесту карток можливостей (щоб `npm test` працював у будь-якому клоні без сторонніх репо) | `examples/marrow_point_pizza_agentified/` @ `b33d11b` | Apache 2.0 | **без змін** (скопійовано дослівно) |
| 5 | Локальна копія `guesthouse_agentified` (не в цьому репо; публічне дзеркало: `https://mp-guesthouse-partner.netlify.app`) | Партнер для крос-сайт виклику в демо | `examples/guesthouse_agentified/` @ `b33d11b` | Apache 2.0 | **конфігурація, не код:** плоска мережа (прибрано власних партнерів), `allowed_peers`, `_headers` CORS, видалено артефактне `llm_router`, `_redirects` (rewrite `/tidewhistle_guesthouse` → головна, щоб network-URL відвідувача не віддавав 404), `allowed_peers` обрізано лише до актуальних викликів (localhost:8099 + обидва наші прод-оріджини; етап 6.5) — історія в git-історії `docs/RISKS.md` (етапи 30, 38, чек-листи 2.4, 6.4) |
| 6 | Цитати spec і чекера в `docs/CONFORMANCE-CHECKLIST.md`, `docs/CHECK-CODES.md` | Текстові описи вимог | `conformance/README.md`, `docs/worldwide_agentic_web_mvp_spec.md` @ `b33d11b` | Apache 2.0 | наші формулювання/переклад із посиланням на джерело |

**API/сервіси (без коду в репо):** OpenRouter і Otari використовуються лише як
опційні BYOK-роутери за ключем самого відвідувача; жоден SDK у код не вбудовано,
`package.json` не має залежностей.

**Як незалежний розробник може перевірити походження:**

```bash
git clone https://github.com/koztechie/agentic-site-observatory && cd agentic-site-observatory
diff -r site/runtime <clone-of-agentic-web>/skills/agentify-website/runtime
#   → очікується лише "ui.js ... відрізняються" (11 рядків) — див. site/runtime/MODIFICATIONS.md
cat site/runtime/LICENSE.txt      # Apache 2.0
cat LICENSE                       # MIT (оригінальний код)
npm test                          # 6/6, самодостатній набір фікстур
```

**Повідомлення за Apache 2.0, §4:** зміни до ліцензованих файлів позначені
коментарями в коді (`site/runtime/ui.js`) та задокументовані в
`site/runtime/MODIFICATIONS.md`; цей файл і `docs/ORIGINALITY.md` містять
повний перелік сторонніх компонентів.