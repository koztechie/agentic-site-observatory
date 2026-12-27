# FINDINGS — наскільки відкритий відкритий агентний веб (B1, 27 грудня 2026)

**Джерело даних:** 187 публічних URL зі spec-каталогу, зафіксованих у прогоні `docs/baseline/agentic-websites-run-2026-12-22.jsonl` (22.12.2026); повторний незалежний HTTP-пробінг **27.12.2026** з чужим `Origin: https://koztechie.github.io`. Покрокові записи — `research/openness-2027-01.jsonl` (187 рядків).

**Обмеження (обов'язково):** це **декларації в публічних маніфестах і модулях дій, не перевірена поведінка в браузері**. Пробінг перевіряв HTTP-доступність `agent-manifest.json` (шляхи як у `site/fetcher.js`:/base, /origin, /.well-known), CORS-заголовок `Access-Control-Allow-Origin`, поле `actions.callerOrigins` у маніфесті та оголошення `callerOrigins` у `actions.module`; він не виконував bridge-код, не перевіряв Runtime-дозвіл `actions.agentTools` і не робив реальних крос-сайт викликів. Час збору — 27.12, а не заплановані 8–9.01 (подачу закрито 27.12, даних каталогу це не змінює).

## Чотири числа

| Питання B1 | Результат | Частка |
|---|---|---|
| Сайти, що приймають виклик **від будь-якого origin** (`callerOrigins: ["*"]`) | **11 / 187** | 5.9% |
| Сайти з **скінченним списком партнерів** у `callerOrigins` (не порожній, без `*`) | **0 / 187** | 0% |
| Сайти, що **взагалі не публікують bridge** (немає `callerOrigins`; зокрема 3 оголошують порожній `[]`) | **173 / 187** (із них 3 з порожнім `[]`) | 92.5% |
| Маніфести, **читані з чужого браузера** (`200` + валідний JSON + `ACAO: *` або точний origin) | **184 / 187** | 98.4% |

**Нереадовані маніфести:** 3 / 187 (`aphrogenes.com/holovessel`, `webinstudio-plugins.github.io/recalldesk`, `webinstudio-plugins.github.io/webin-agentic-web-hub`) — за трьома перевіреними шляхами маніфесту немає або CORS не дозволяє чужий origin. Усі 11 «відкритих» і 173 «page-local» маніфести читані з чужого origin.

## Що це означає для позиціонування

Маніфести майже всі відкриті для читання (**98.4%**), але **зворотний напрям — хто може викликати сайт — практично не відкритий**: лише **11 із 187 (5.9%)** declare `callerOrigins: ["*"]`, жоден не обмежує виклик іменованим списком партнерів, а понад **92%** тримають дії page-local. Тобто «відкритий агентний веб» на сьогодні це насамперед *відкрита декларація*, а не *відкритий виклик*. Саме цю різницю й показує Agentic Site Observatory: зворотний напрям (`extractReverse` у `site/capabilities.js`) + картка згоди перед реальним крос-сайт викликом із provenance.

**Список 11 відкритих сайтів:** `cocvn157.github.io/scopegate-studio`, `pnrs.is-a.dev/rides`, `pnrs.is-a.dev/experiences`, `xianshishiyitouzhu-blip.github.io/flight-rights-desk`, `xianshishiyitouzhu-blip.github.io/mailauth-atlas`, `cf-x402-mcp.yan8925298.workers.dev/agentic-web`, `coordinator-peach.vercel.app`, `jm-03.github.io/mandate-desk`, `zoupeng-ai.github.io/contractlens`, `zoupeng-ai.github.io/flightrights`, `scilab-12-368646961693.asia-southeast1.run.app`.
