# DEMO-URL — URL для демо та відео (етап 27; оновлено під production, етап 6.2)

Джерело істини для ПОСЛІДОВНОСТІ кадрів — `DEMO-SCRIPT.md` (там самі таймкоди).
Тут — що за URL існує, де воно живе і що очікувати.

## A. Публічні URL (для суддів і запису відео — ГОЛОВНЕ)

Ніяких серверів не потрібно: усе працює з чистого браузера.

| # | URL | Що це | Очікуваний результат (перевірено) |
|---|---|---|---|
| P1 | `https://koztechie.github.io/agentic-site-observatory/` | **Основний інтерфейс** (дзеркало: `https://agentic-site-observatory.netlify.app`) | Порожній стан із кнопкою **«Try the partner site →»**; без ключа й акаунта |
| P2 | Аналіз **партнера** (кнопка P1 або встав `https://mp-guesthouse-partner.netlify.app/`) | Живий чужий агентний сайт, cross-origin | `Manifest found. 12 checks · 12 passed · 0 failed · 0 warned · 0 unverified` · 12 рядків `OBS-*` · **14 карток** · банер чесності · експорт активний |
| P3 | Consent → **Call the partner site →** | Крос-сайт виклик із прод-оріджина | Consent card (отримувач/payload/ефект/ключ) → відповідь із вкладеним `{origin, network, agent}` · `consentLog [allowed, completed]` |
| P4 | Помилковий стан на проді: встав `https://koztechie.github.io/nonexistent-xyz/` | Чесна відмова | **`No agent files published`** (OBS-M1/OBS-R1 fail) · картки/експорт сховані |

Усі чотири гілки пройдені автопревірками: P2/P3 — чек-лист 2.4 (обидва прод-оріджини),
P4 — чек-лист 2.3; `npm test` перед записом (зараз **9 фікстур**).

## B. Локальні URL (девелопмент і fallback — НЕ для запису основного відео)

Потрібні, якщо хочеться відтворити сценарій без інтернету або коли щось із публічного ляже
(фолбек-дерево — `DEMO-FALLBACKS.md`).

| # | URL | Роль | Очікуваний результат |
|---|---|---|---|
| 1 | `http://localhost:8083/` — приклад pizza зі spec-репо | «успіх» для відео (локально) | `9 passed · 1 warned (OBS-S1 loopback) · 2 unverified (OBS-B1/OBS-R1)` · 8 карток · reverse: 2 |
| 2 | `http://localhost:8099/` — наш сайт | власний сайт | `10 passed · 1 warned · 1 unverified (M2 same-origin)` · 6 карток |
| 3 | `http://localhost:8096/` — неагентний сайт | приклад помилки | `No agent files published` (OBS-M1/OBS-R1 fail), картки сховані |

**Фолбек:** якщо щось лягає — лишити надійні гілки; невдача гілки 3 і є демо-контентом.

## Як піняти локальне (фолбек; шляхи відносні до клонів)

```bash
# 0) обидва клони поруч (один раз):
git clone https://github.com/cognizant-ai-labs/agentic-web     # spec-репо
git clone https://github.com/koztechie/agentic-site-observatory # наше

# 1) pizza-приклад (для локального URL 1)
cd agentic-web
node skills/agentify-website/scripts/serve_site.mjs examples/marrow_point_pizza_agentified --port 8083

# 1b) ПАРТНЕР (для локального крос-сайт виклику) — окремий термінал
cd agentic-web
node skills/agentify-website/scripts/serve_site.mjs examples/guesthouse_agentified --port 8080
# (локальна копія: partner плоскіший — без власних партнерів; див. RISKS, етап 30)

# 2) неагентний сайт (для локального URL 3)
cd agentic-site-observatory
node tests/serve-fixture.mjs tests/fixtures/non-agent 8096

# 3) наш сайт (для локального URL 2 і самого інтерфейсу)
cd agentic-site-observatory
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs site --port 8099
```

Відкрити `http://localhost:8099/` — локальний демо-інтерфейс (той самий UI, що й на P1).

## Порядок у відео

Див. `DEMO-SCRIPT.md` (там самі таймкоди; основний запис — від P1, локальне — fallback).

## Примітки

- Локальні URL показують очікуваний **WARN S2** (loopback http) і `unverified` OBS-B1/OBS-R1 —
  це норма середовища; на проді (https) S2 = PASS (логи `docs/baseline/`).
- Моніторинг повторюваності перед записом: `npm test` (9 фікстур + reproducibility).