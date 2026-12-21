# CONFORMANCE-CHECKLIST — вимоги до нашого сайту (Agentic Site Observatory)

Джерела (усе локально, з коміта `b33d11b` див. `SPEC-COMMIT.txt`):
- `agentic-web/docs/worldwide_agentic_web_mvp_spec.md` — MVP Profile 0.3 від 18.11.2026
- `agentic-web/conformance/README.md` — «What it checks» (коди перевірок чекера)
- Devpost Requirements (збережено в `rules-local/rules.md`)
Створено: 2026-12-19 (етап 4 плану). Живий документ — доповнювати під час етапів 7 і 54.

---

## Актуальний стан (2026-12-21)

- **Нормативна версія специфікації:** `e4a8727` (MVP Profile 0.2, стан на початок Submission
  Period) — **див. `docs/SPEC-COMMIT.txt` §1**; **перевірки сумісності** виконано проти
  пізнішого `b33d11b` (Profile 0.3 + офіційний чекер) — §2 того самого файлу.
- **Production-конфігурація (усі три endpointi):**
  `https://koztechie.github.io/agentic-site-observatory/` (основний),
  `https://agentic-site-observatory.netlify.app` (дзеркало),
  `https://mp-guesthouse-partner.netlify.app` (партнер демо) — усі з CORS `ACAO: *`.
- **Стан груп вимог:** A1 (сайт/JSON/runtime/інтерфейс/keys-панель/виклик) —
  **підтверджено на production** (чек-листи 2.2/2.3/2.4; логи `docs/baseline/STAGE1-CHECKS.md`);
  B, C, D, E — **підтверджено** (ті самі логи: S/M/N/P-коди PASS + чек-листи 2.2–2.4);
  G — офіційна таблиця з 28 кодів (нижче + `CHECK-CODES.md`); H — grep-перевірки (етапи 18/57);
  **залишається:** A2 (writeup + скріншоти — етапи 51/57), A3 (відео — етапи 46+),
  A4 (open-source вимога — підтверджено в чек-листі 1.3, формулювання у writeup).

## A. Чотири обов'язкові вимоги submission (Devpost)

- [ ] **A1. Публічний URL агентного сайту**, що містить:
- [ ] A1a. публічний `.json`, який описує агентну мережу та її можливості (`agent-manifest.json` + `<name>.network.json`)
- [ ] A1b. `runtime`, який виконує мережу в браузері
- [ ] A1c. інтерфейс взаємодії користувача/агентів із мережею (чат)
- [ ] A1d. **опційний** інтерфейс налаштування LLM і ключів (панель AI model settings)
- [ ] A1e. мережа взаємодіє з власним сайтом; опційно — з іншими агентними сайтами і/або викликається ними
- [ ] **A2. Текстовий опис** (writeup) + **скріншоти**
- [ ] **A3. Відео < 2:00**, показ у браузері, **власний голос** (не AI), public YouTube
- [ ] **A4. Open source / оригінальність**; оновлено після 2026-11-11 (якщо не новий)

## B. Публічні файли (spec §3.3 Minimum Public Files)

- [ ] **B1. `agent-manifest.json`**: масив `networks`, кожен запис — непорожні `name`, `front_man`, `hocon`; без повторів імен (перевіряється кодом **M3**); ≤ 20 мереж
- [ ] **B2. Мережа (`<name>.network.json`)**: розв'язаний data-only документ (без `${...}`-підстановок, без локальних шляхів — **N4**); JSON/HOCON об'єкт (**N3**)
- [ ] **B3. `links.json`** (якщо є) — публічний, читабельний (**L1**; відсутність — WARN)
- [ ] **B4. Хостинг**: HTTPS (обов'язково в проді, **S2**), публічний GET, **CORS `Access-Control-Allow-Origin: *`** на всіх агент-файлах і кожному редіректі (**M2 manifest.cors**, **N2 network.cors**) — типовий провал `M2`
- [ ] **B5. Ім'я мережі в URL**: кінцевий компонент шляху = назва мережі, ASCII letters/digits/-/_/. (**N9**, **R1**)
- [ ] **B6. `.well-known/`, A2A-картка** — опційно, НЕ вимога

## C. Мережа та агенти (spec §2, §2.1)

- [ ] **C1.** `tools` містить ≥ 1 агента з унікальним `name` (**N5**; мережа лише з інструментів — FAIL)
- [ ] **C2.** `front_man` з маніфесту — реальний агент мережі, не coded/toolbox tool (**N6**)
- [ ] **C3.** ≥ 1 агент має `instructions` (**N7**)
- [ ] **C4.** кожен запис у `tools` агента знаходиться: ім'я агента / coded tool / toolbox / MCP-URL / URL партнера / ім'я з `links.json` / site action (**N8**; інакше FAIL)
- [ ] **C5.** URL партнерів — https, закінчуються на назву мережі, без хвостового `/` (**N9**, WARN)
- [ ] **C6.** кожне правило `sly_data` називає конкретні поля; `true` і `"*"` — FAIL (**N11**)
- [ ] **C7.** секретів у файлах немає: ключі Anthropic/OpenAI/OpenRouter/Otari/Google/Groq/HF/xAI/GitHub — FAIL (**F1 files.secrets**)

## D. Рантайм і виконання (spec §3.1)

- [ ] **D1.** парсинг і валідація ДО першого model-запиту (відхиляти биті мережі, дублі, невідомий front agent)
- [ ] **D2.** agent loop: streaming, tool calls, delegation, межі історії
- [ ] **D3.** grounded capability: MCP базово; **згода користувача перед** третім MCP/стороннім сервісом
- [ ] **D4.** site actions: валідація аргументів + показ призначення і аргументів ПЕРЕД write/irreversible
- [ ] **D5.** чесний звіт про результати: таймаут після початку write = «невідомий результат», runtime НЕ повторює write сам
- [ ] **D6.** ліміти виконання: глибина, кількість викликів, remote calls, concurrency, час
- [ ] **D7.** fail closed: невдалий виклик не позначається успішним, помилка повертається мережі

## E. Завантаження партнера та згода (spec §3.2, §5)

- [ ] **E1.** протокол: URL мережі → `agent-manifest.json` сайту-бази → точний збіг імені (немає — FAIL, не брати іншу мережу) → fetch `hocon` → валідація
- [ ] **E2.** **Consent перед кожним контактом стороннього origin**: показати походження і мету; запам'ятована згода — на один origin і сесію
- [ ] **E3.** ключ відвідувача йде ЛИШЕ до обраного роутера: ні в URL, ні в маніфести, ні в промпти, ні в аргументи дій, ні до партнера (**P6 page.key** — FAIL при порушенні)
- [ ] **E4.** peer не може змінити роутер викликача (маніфест партнера — лише інформація)
- [ ] **E5.** private context не повертається, крім явно названих полів
- [ ] **E6.** кожен додатковий hop повторює перевірки origin і згоди; зупинка циклів і перевитрат

## F. Profile 0.3 — MVP Interoperability Checks (spec §6) — ЦЕ НАШЕ ЯДРО

- [ ] **F1.** Опублікувати **дво-агентну** мережу + маніфест зі звичайного HTTPS-хостингу
- [ ] **F2.** Запустити мережу в браузері через default router/model; якщо BYOK є — показати і шлях з ключем відвідувача
- [ ] **F3.** **Викликати внутрішнього агента і щонайменше одну grounded capability** (MCP або зареєстрований site action) ← coordinator → auditor + наші перевірки
- [ ] **F4.** Після згоди користувача — завантажити точну іменовану мережу з другого origin і запустити локально ← крос-сайт виклик (етап 30-32)
- [ ] **F5.** Показати, що другий сайт ніколи не отримує ключ і не може змінити роутер
- [ ] **F6.** Показати відсутність private context у партнера без явного дозволу
- [ ] **F7.** Зупиняти биту мережу, цикл, перевищення бюджету і відхилену мережу — з видимими помилками

## G. Сайт-перевірка чекера (codes check_site.mjs — повна таблиця, 28 кодів)

| Код | Що перевіряє | Критичність |
|---|---|---|
| S1 `site.url` | URL веде на `agent-manifest.json` | FAIL |
| S2 `site.https` | https (http = FAIL, loopback = WARN) | FAIL |
| M1 `manifest.read` | маніфест — JSON-об'єкт | FAIL |
| **M2 `manifest.cors`** | чужий origin може прочитати маніфест (`ACAO: *` або точний origin, на кожному редіректі) | **FAIL — наш типовий ризик** |
| M3 `manifest.networks` | `name`+`front_man`+`hocon` непорожні, без дублів | FAIL |
| M4 `manifest.router` | є шлях запуску мережі на моделі (default router або BYOK) | FAIL/REVIEW→P1 |
| M5 `manifest.peer_policy` | `allowed_peers` або `peer_policy.mode: open` | REVIEW→P1 |
| L1 `links.read` | `links.json` якщо є — валідний | WARN |
| N1 `network.read` | `hocon` → 200, https, не loopback-пастка | FAIL |
| N2 `network.cors` | мережа читабельна з чужого origin | FAIL |
| N3 `network.parse` | JSON/HOCON об'єкт (ліміт 10с/256МБ, глибина 64) | FAIL |
| N4 `network.data_only` | без `${...}`, без локальних шляхів | FAIL/WARN |
| N5 `network.agents` | ≥ 1 агент з унікальним `name` | FAIL |
| N6 `network.front_agent` | `front_man` — агент мережі | FAIL |
| N7 `network.model` | ≥ 1 агент з `instructions` | FAIL |
| N8 `network.references` | кожен `tools`-запис знаходиться | FAIL |
| N9 `network.peers` | URL партнерів https + назва мережі в кінці | WARN |
| **N10 `network.grounded`** | мережа показує grounded capability (MCP/site action/coded/toolbox) | **FAIL — наше ядро (F3)** |
| N11 `network.private_context` | `sly_data` називає поля | FAIL |
| N12 `network.coded_tools` | coded tools з `coded_tools.bundle` | WARN |
| F1 `files.secrets` | жодного API-ключа у файлах | FAIL |
| R1 `runtime.reference` | reference runtime завантажує і стартує з front agent | ніколи не FAIL (WARN/INFO) |
| **P1 `page.runs`** | сторінка робить model-запит з інструкціями агента і використовує відповідь; чат на власному сервері = FAIL | **FAIL — потрібен живий LLM-шлях** |
| P2 `page.model` | реальна модель приймає один запит (без ключа — INFO, пропуск) | INFO без ключа |
| **P3 `page.grounded`** | агент викликає можливість сторінки і отримує відповідь | **FAIL — F3 у браузері** |
| **P4 `page.asks`** | кожна irreversible-дія питає відвідувача; після «ні» — нічого не виконується | **FAIL — наша consent card** |
| P5 `page.partner` | згода перед контактом партнера | WARN |
| P6 `page.key` | фейковий ключ чекера йде лише до роутера; ключі з наших скриптів — FAIL | FAIL |

Повний опис кодів: `agentic-web/conformance/README.md` § «What it checks» (рядки 411+). **Реальні прогони всіх 28 кодів — `docs/CHECK-CODES.md` (частина A) + логи в `docs/baseline/` (усі PASS; приклади 2026-12-19, production/mirror/partner 2026-12-21 — див. `docs/baseline/STAGE1-CHECKS.md`).**

## H. Три тези безпеки (обов'язково в продукті й тексті)

- [ ] **H1. Conformance ≠ trust.** Spec §5: «Schema validation and coded-tool sandboxing do not establish trust in the peer network or its publisher.» Наш звіт ніколи не видає сертифікат безпеки — лише факти й умови.
- [ ] **H2. Consent ≠ safety.** Spec §5: «Consent records a user's decision; it is not evidence that peer instructions or model-generated descriptions are safe.» Згода — не доказ безпеки.
- [ ] **H3. Зовнішні інструкції можуть бути оманливими.** Spec §5 «Untrusted instructions»: інструкції партнера можуть маніпулювати моделю викликача (перевищувати політики, видобувати дані, індукувати небезпечні виклики). Публікація інструкцій = публічність, не довіра.

Кожен звіт у продукті містить H1+H2 постійним банером (етап 18); H3 — у поясненні до карток можливостей.

## I. Мапінг на етапи плану

| Блок | Етап плану |
|---|---|
| A (submission) | 51, 53, 55–58 |
| B (файли + CORS) | 15, 16, 35, 36 |
| C (мережа) | 11, 13, 16, 24 |
| D (рантайм) | 21, 22 |
| E (партнер + згода) | 30, 31, 32 |
| F (Profile 0.3 — ядро) | 11–12 (F1), 21–22 (F3), 30–32 (F4–F6), 16+34 (F7) |
| G (чекер) | 7 (вивчення), 12 (перший PASS), 37, 54 |
| H (чесність) | 18, 51 |
