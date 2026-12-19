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

## Етап 10 — API runtime і build_network.mjs (2026-12-19)

### (1) Як виглядає виклик агента в API runtime

**Публічний API** (`runtime/index.js`): `boot(rootSelector, opts)` → `Engine`; також експортуються `AgentNetwork`, `validateNetwork`, `mountApp` (UI), `ActionRegistry`, `parseHocon`, `TraceBus`.

- `engine.loadTop()` — завантаження верхньої мережі (див. п.2); `engine.run(userText, { slyData })` — один ход користувача: front agent → цикл → відповідь.
- **Internal call** — `runner.js`: модель повертає tool-call → `dispatchToolCall(ctx, entry, args, parentSpan, chain)` класифікує запис:
  - **локальний агент** → `runAgent(ctx, agentName, userText, …)` — це і є внутрішній виклик; аргументи передаються текстом через `argsToText(args)` (вхідні аргументи агента описані JSON Schema — `schemaFor`);
  - **URL партнера** → consent `kind:"network"` → `engine.resolveRemote(ref, …)`;
  - **MCP** → consent `kind:"mcp"` (discover/call) → `engine.resolveMcp`;
  - **site action** → `confirmWebsiteActions` (askVisitor) → `dispatchRest`.
- Дві реалізації циклу: `runAgentManual` (default, без залежностей) і `langchain-runner.mjs` (опційно, `engine.enableLangChain()`) — спільні `buildToolTable` + `dispatchToolCall`.
- **Для етапів 21–22:** внутрішній виклик coordinator → auditor = звичайний запис у `tools` агента з іменем локального агента; runtime сам диспетчеризує в `runAgent`. Ніякого власного RPC не потрібно.

### (2) Які файли він читає

1. `agent-manifest.json` (`fetchManifest(originUrl)` у `loadTop`) → береться `networks[0]` (або потрібна мережа)
2. Файл мережі за полем `hocon` маніфесту → `_compile` (парсинг HOCON/JSON, валідація `validateNetwork`)
3. `links.json` (`_loadPublishedLinks`; динамічний варіант `/_nsdeploy/links` — опційно)
4. Дії: `loadActions(…, manifest)` — каталог actions із маніфесту; при виклику — `site-actions.js`/handler сторінки
5. Для партнера: **його** `agent-manifest.json` + мережа (`resolveRemote` → `_compile` з `_assertAllowedPeer`), плюс bridge-файли: `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `bridge/bridge-actions.js`, `runtime/action-bridge.js` (перевірено partner-чеком, етап 9)
6. `runtime/sandbox-worker.js` (пісочниця для coded tools), MCP-дескриптори (`resolveMcp`), опційно `.well-known/*`

### (3) Де проходить consent і ключ

**Consent — чотири гейти** (усі через `askVisitor`/`requestConsent`, записують рішення у трасу):
1. `runner.js` ~270: `kind:"mcp", phase:"discover"` — перед відкриттям інструментів стороннього MCP
2. `runner.js` ~603: `kind:"mcp", phase:"call"` — перед викликом MCP (у prompt іде `requestText` — саме те, що буде відправлено, + оцінка токенів)
3. `runner.js` ~646: `kind:"network"` — перед завантаженням мережі партнера (peerLabel, peerOrigin, requestText, est)
4. `engine.js` ~423: `confirmWebsiteActions` — підтвердження site actions (незворотні → діалог відвідувача; P4)
- Same-site MCP-виклики пропускають промпти (не перетинають trust boundary сайту). Додатково: `onLinkRequired` — відвідувач заповнює незв'язаний link-slot.

**Ключ:** `byok.js` зберігає профіль (origin-scoped localStorage) → `llm.js:122` додає `Authorization: Bearer <apiKey>` **лише в LLM-клієнт**, тобто лише до запитів до обраного роутера. Інші виклики (партнери, MCP, actions) ключа не отримують — це і є умова P6.

### build_network.mjs — як генеруються файли

Вхід: `.hocon` + `agent-manifest.json` (`--manifest`), опції `--out`, `--runtime`, `--check`.
**Пише:** `<network>.network.json` (розв'язаний, data-only) → `agent-mcp.json` → `.well-known/<protocol>.json` і `.well-known/<protocol>-agent.json` → якщо в маніфесті є actions: `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `bridge/bridge-actions.js`.
**`--check` (без запису):** мережа парситься й валідується, кожен агент досяжний, немає TODO, маніфест відповідає мережі, partner-виклики дозволені, опубліковані файли актуальні. Це наш щоденний інструмент тесту збірки (етапи 11, 19, 27).
