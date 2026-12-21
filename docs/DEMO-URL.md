# DEMO-URL — URL для демо та відео (етап 27 плану)

Стан: перевірено повним прогоном через UI 2026-12-19 (автопревірка: статус, рядки,
картки, зворотний напрям, кнопки-відповіді, експорт — усе без ручного втручання).

## Основні три URL

| # | URL | Очікуваний результат (перевірено) | Роль у демо |
|---|---|---|---|
| 1 | `http://localhost:8083/` — приклад pizza зі spec-репо | `Manifest found. 12 checks · 9 passed · 0 failed · 1 warned (OBS-S1 loopback) · 2 unverified (OBS-B1/OBS-R1)` · 12 рядків · **8 карток** (аргументи `request: string (required)`, ефекти `not declared` — чесно) · reverse: 2 · кнопки та експорт активні | **Головний «успіх»** для відео: приклад чужого сайту |
| 2 | `http://localhost:8099/` — наш Agentic Site Observatory | `12 checks · 10 passed · 0 failed · 1 warned · 1 unverified (M2 same-origin)` · **6 карток**, 3 із задекларованим `read` · reverse: 2 | Другий надійний URL: показ власного сайту |
| 3 | `http://localhost:8096/` — звичайний неагентний сайт | Помилковий стан: **`No agent files published`** (OBS-M1 fail, OBS-R1 fail, 9 unverified) · картки/кнопки/експорт сховані — саме так і має бути | **Приклад помилки**: цінний саме невдалею (не ховати!) |

**Фолбек із плану:** якщо щось із цього лягає — для демо лишити два надійні (1 і 2);
номер 3 не є обов'язковим, але його невдача і є демо-контентом.

## Як підняти все для відео (три термінали, безкоштовно)

```bash
# 1) приклад pizza (для URL 1)
cd /mnt/data/05_Хакатони/agentic-web
node skills/agentify-website/scripts/serve_site.mjs examples/marrow_point_pizza_agentified --port 8083

# 1b) ПАРТНЕР для крос-сайт виклику (етапи 30–34) — окремий термінал
cd /mnt/data/05_Хакатони/agentic-web
node skills/agentify-website/scripts/serve_site.mjs examples/guesthouse_agentified --port 8080
# (локальна копія: partner плоскіший — без власних партнерів; див. RISKS, етап 30)

# 2) неагентний сайт (для URL 3)
cd /mnt/data/05_Хакатони/Open Agentic Web Challenge
node tests/serve-fixture.mjs tests/fixtures/non-agent 8096

# 3) наш сайт (для URL 2 і самого інтерфейсу)
cd /mnt/data/05_Хакатони/Open Agentic Web Challenge/site
node /mnt/data/05_Хакатони/agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8099
```

Відкрити `http://localhost:8099/` — це і є демо-інтерфейс.

## Порядок у відео (етап 44 відрепетирує)

1. Вставити URL 1 → потік перевірок із таймінгами → підсумок → картки → «Show failures» → кнопка експорту.
2. Коротко URL 2 — власний сайт, картки з `read`-ефектами.
3. URL 3 — чесний помилковий стан (що означає відсутність маніфеста).
4. За бажанням: consent/крос-сайт — окремий етап (30–34), не змішувати в цей прогін.

## Примітки

- Усі три — локальні (`localhost`), S2 показує очікуваний WARN (loopback) — це норма,
  на проді (етап 35/37) буде https без WARN.
- OBS-B1/OBS-R1 `unverified` на URL 1/2 пояснюється відсутністю ACAO на `bridge/` і `runtime/`
  для чужого origin (навчальний факт етапу 16) — не баг.
- Моніторинг повторюваності: `npm test` (6 фікстур + reproducibility) перед кожним записом відео.
