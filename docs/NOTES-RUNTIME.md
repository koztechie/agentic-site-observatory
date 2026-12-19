# NOTES-RUNTIME — як агентна мережа виконується в браузері

Джерело: приклад `examples/marrow_point_pizza_agentified`, коміт `b33d11b`, локальний `serve_site.mjs` (порт 8083), спостереження 2026-12-19 (етапи 8 і 10 плану).

## Етап 8 — структура та запуск (перевірено)

**Файли сайту** (приклад): `index.html`, `script.js` (сайт/кошик), `site.js` (завантажувач агента), `site-actions.js` (реєстрація дій), `chat-follow.js`, `agent-manifest.json`, `<name>.network.json` (+ вихідний `.hocon`), `links.json`, `agent-mcp.json`, `bridge/`, `runtime/`.

**Ланцюг запуску (точка входу):**
1. `index.html` → `<script type="module" src="script.js">` і `src="site.js"`.
2. `site.js` → `import { App } from "./script.js"` (сайт) → у блоці завантаження асистента: **динамічний** `await import("./runtime/index.js")` з `boot()`, аргументи: `siteBase` (куди тягнути маніфест/мережу) і `sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href`.
3. Runtime тягне `agent-manifest.json` → за полем `hocon` (відносний `./little_oven_pizza.network.json`) — мережу → валідує → запускає `front_man` (`little_oven_assistant`).
4. Статус завантаження показується в статус-рядку асистента; бейдж «API key required» приходить з `runtime/ui.js` (стан BYOK без ключа).

**CORS (перевірено curl-ом із `Origin: http://caller.example`):**
- `agent-manifest.json` → `200`, **`Access-Control-Allow-Origin: *`**, `Content-Type: application/json` ✓
- `little_oven_pizza.network.json` → `200`, **`ACAO: *`** ✓
- Це і є умова PASS для M2/N2; `serve_site.mjs` віддає ці заголовки саме для цього.

**Інтерфейс взаємодії:** секція «Ask Little Oven» внизу сторінки — чат, вибір моделі/провайдера (OpenAI/OpenRouter/Google/Groq…), поле API-ключа (⚙ AI model settings), бейдж «API key required» без ключа.

**Консоль (headless Chrome):** CORS-помилок немає; єдине повідомлення — DOM-попередження *«Password field is not contained in a form»* (поле API-ключа поза `<form>`; невинне, але в нашому UI варто або загорнути у форму, або змиритися з попередженням).

**Висновок для нашого проєкту:** копіювати `runtime/` незмінним (крок 1 skill'а), власний `site.js` за зразком, локально — тільки `serve_site.mjs`, у проді — `ACAO: *` на цих самих двох файлах.

## Етап 10 — API runtime (заповнюється на етапі 10)

_Сюди дописати три речі: (1) як виглядає виклик агента в API runtime, (2) які файли він читає, (3) де проходить consent/ключ._
