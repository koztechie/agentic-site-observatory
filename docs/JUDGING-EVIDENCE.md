# JUDGING-EVIDENCE — карта доказів за критеріями журі (етап 7.2)

Призначення: швидко знайти доказ під кожне твердження заявки/відео/Q&A.
Критерії Devpost рівнозначні (Technological Implementation · Design ·
Potential Impact · Quality of the Idea). Усі дати — 2026, повні логи в
`docs/baseline/`, процедури в `docs/baseline/STAGE1-CHECKS.md`.

---

## 1. Technological Implementation

| Твердження | Доказ (де подивитися) |
|---|---|
| **Conforming public agentic website** | Офіційний `check_site.mjs` → **`Result: PASS`, 0 FAIL** на всіх трьох публічних endpoint'ах, **2026-12-21** (upstream `b33d11b`), повторно **2026-12-24** на `b33d11b` і актуальному `287d599` та **2026-12-27** після фінального виправлення namespace: логи + середовище + розшифровка кожного INFO — `docs/baseline/STAGE1-CHECKS.md`, `stage54-checksite-*.txt`, `stage-namespace-checksite-2026-12-27.txt`. Нормативна специфікація — `e4a8727` (§1 `docs/SPEC-COMMIT.txt`) |
| **Два агенти, delegation, grounded capability** | Траса делегування: coordinator → `tool:auditor` → `agent:auditor` → `website_analyze_site` (AUDIT-TRACE, чек-лист 2.3: `usedRuntime=true`, auditLog); мережа `site/observatory.network.json` (обидва агенти з `instructions`, `tools`-референси); офіційні **N10/P3 PASS** («`website_get_observatory_state` offered to coordinator, called» — логи 2.6) |
| **Production manifest/network/runtime** | Матриця 5 шляхів × 2 хости = **200** (6.4), правильні Content-Type (6.5), **sha256-паритет** gh.io == mirror == HEAD для manifest/network/runtime/ui.js (6.4). URLs — `docs/DEPLOY.md` |
| **Official checker evidence** | `docs/baseline/STAGE1-CHECKS.md` — повні логи (не лише PASS), середовище тесту, причина+вплив кожного INFO, репродуктивна команда для сторонньої людини |
| **Cross-origin loading + реальна робота partner network** | (1) Браузерний fetch з `localhost:7777` → 5/5 цілей 200+JSON (6.4); CORS-матриця з чужим Origin — 6/6 `ACAO=*` (6.4); (2) **реальний виклик** із обох прод-оріджин у чистому браузері → відповідь із `{origin, network, agent, invocation}` + `consentLog [allowed, completed]` (чек-лист 2.4-A/C); partner файли `200+ACAO` (6.5) |
| **Consent і key isolation без перебільшень** | Consent card показує origin/payload/effect/key **до** контакту, `partnerReqs=0` на момент показу; **Cancel → 0 запитів** (виміряно мережевим трекінгом, 2.4-A); офіційний **P6 PASS** (ключ лише до роутера); `keyInUrls=0` у тестах і зі stand-in ключем чекера (P6 PASS); реального ключа ніколи не було — чек-лист 2.5; consentLog без поля ключа (2.5); у writeup твердження розділено (mock ≠ invocation) |
| **Open-web technologies + відкритий код** | Vanilla HTML/CSS/JS, `package.json`: **0 залежностей** (`engines: node>=22`); репозиторій публічний; **MIT** (оригінальне) + **Apache-2.0** (runtime) — `LICENSE`, `site/runtime/LICENSE.txt`, `THIRD_PARTY_NOTICES.md`, `site/runtime/MODIFICATIONS.md` (усі правки задокументовані) |

## 2. Design

| Твердження | Доказ |
|---|---|
| **Завершений UX, не JSON/термінал** | Живий UI: `https://koztechie.github.io/agentic-site-observatory/`; hero-скріншот у README (`docs/screenshots/readme-hero.png`), 6 фінальних скріншотів (`docs/screenshots/final-{1..6}-*.png`) і кадри заповненої форми (`docs/screenshots/devpost/`); `draft/` — історичні чернетки, не для подачі |
| **Один наскрізний сценарій без стрибків** | `docs/DEMO-SCRIPT.md`: одна сторінка gh.io → аналіз → картки → consent → виклик → експорт; **репетиція ≤1:55**, машинальна частина 3.0 s, production-гілки перевірені (2.3/2.4) |
| **loading/error/empty states** | CDP-прогін етапу 41: кожен стан має текст + дію «що робити далі» (empty з кнопкою-прикладом, loading-hint, error із reason+hint, повернення фокусу); дерево станів — `docs/DEMO-FALLBACKS.md`; стани помилок на проді — чек-лист 2.3 |
| **Capability cards, причини статусів, consent card** | Картки: аргументи/власник/ефект/умови (рендер 2.2, 14 карток на P2); причини: `consequence` + префікс **«If broken:»** для PASS (етап 42, тест у `npm test`); consent-картка: 5 полів до відправлення (2.4) |
| **Текст/контраст/фокус/читабельність у відео** | **Lighthouse a11y = 100** (локально2026-12-20 і на проді), фокус `outline: 3px` (проба Tab×3), контраст ≥4.5:1 (аудит кольорів), коди без переносу (фікс колонки 66px, 6.1) |

## 3. Potential Impact

| Твердження | Доказ |
|---|---|
| **Конкретна проблема + аудиторія** | Writeup/опис: секція *Inspiration* (проблема) і *Who it is for* + 4 сценарії під *What it does* (власники сайтів, розробники runtime, інтеграційні команди; дослідники — secondary) — `docs/writeup-devpost.md`, `docs/devpost-description.md` |
| **Економія часу / менше невизначеності при інтеграції** | Повний аналіз стороннього сайту за **~0.7 s** у браузері (репетиція, `DEMO-SCRIPT`) замість ручного читання файлів; умови виклику (effects/conditions/`allowed_peers`) видно ДО інтеграції (картки); точний payload до consent (2.4) → сценарій integration team у writeup |
| **Формат звіту як окремий компонент** | `components/report-format/` — SCHEMA **v1.2** (поля, семантика статусів, реєстр кодів, declared-vs-checked мереж), **автономний** `report-format.js` (0 імпортів, parse/serialize, тест-еквівалентність до `site/report.js`), JSON Schema і 4 реальні приклади (3 фікстури + live-run) |
| **Прямий доступ до source, schema, прикладів** | README *Links* + *Repository layout*; репозиторій; `components/report-format/SCHEMA.md`; фікстури-приклади `tests/fixtures/` (valid/broken/no-cors/… + вендорена pizza); демо-рецепти `docs/DEMO-URL.md` |
| **Як інші evaluator-и/CI можуть використати формат** | Звіт — **детермінований JSON**: byte-exact export→import і «two runs identical (timings as metadata)» у `npm test`; жорстка валідація імпорту (14 негативів: schemaVersion/status/типи/розмір) — можна крутити в CI як `node tests/run.mjs` (самодостатній, Node 22, 0 залежностей); `reportForCompare()` — умовне порівняння двох прогонів |

## 4. Quality of the Idea

| Твердження | Доказ |
|---|---|
| **Нетривіальна ідея: caller-side observability + реальна міжсайтова взаємодія** | README *Why this is different* + writeup: не «ще один чекер», а caller-side погляд (наслідки/умови/reverse-напрям) + **живий** крос-сайт виклик із provenance (2.4-A/C); офіційний чекер лишається авторитетним (банер у кожному звіті) |
| **Декларацій недостатньо без умов і фактичного результату** | Картки показують `effect`/`conditions`/`allowed_peers` (умови); consent — точний payload; виклик дає **фактичну** відповідь із походженням (не текст декларації); приклад: ефект «not declared» показується чесно, не вигадується (тест `npm test`: «no invented effects») |
| **Trust boundaries, consent, private context, key routing, conformance≠trust** | Банер «Conformance is not trust; consent is not safety» у звітах/README/writeup; private context не передається (payload = лише текст запиту, 2.4); key routing — P6 + `keyInUrls=0`; consent-лог у метаданих звіту; публікація partner-маніфеста очищена від чужого `llm_router` (2.4/6.5) |
| **Обмеження + без overclaims** | README *Limitations* (5 чесних пунктів: file-level, mock за замовчуванням, UNVERIFIED-властивості, конфіг-копія партнера, no safety claims); writeup-греп: `best/most complete/de-facto/adopted` → **0** (7.1); R6 у `docs/RISKS.md` (grep перевірено на етапі 57, 0 заборонених слів); P2 INFO пояснено, не приховано (`STAGE1-CHECKS.md`) |

---

**Використання:** writeup (`docs/writeup-devpost.md`) вже спирається на ці докази;
відео — `docs/DEMO-SCRIPT.md`; Q&A — цей файл + `docs/RISKS.md` (актуальні ризики).