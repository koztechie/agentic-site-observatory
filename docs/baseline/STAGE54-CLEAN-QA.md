# STAGE54-CLEAN-QA — чиста машина, очима судді (2026-12-24)

Мета: пройти всі п'ять пунктів Clean-machine QA зі свіжого профілю та зберегти логи.

## Пункт 1 — чистий профіль → живий URL відповідає ✅

Свіжий `mktemp`-профіль Chrome 159 headless (0 cookies, 0 розширень), `https://koztechie.github.io/agentic-site-observatory/`:

- завантажено: `#app .ns-app` ✓, title `Agentic Site Observatory` ✓
- кнопка прикладу `Try the partner site →` на місці ✓
- cookies: **порожньо** ✓ (жодних трекерів/залишків)
- **console errors: 0** ✓

Докази: `stage54-clean-profile-2026-12-24.json` (поруч).

## Пункт 2 — офіційний `check_site.mjs` на публічному URL ✅

| Чекер | Коміт | Результат | FAIL/WARN | Лог |
|---|---|---|---|---|
| Закріплений (записаний у SPEC-COMMIT) | `b33d11b` | **PASS** | **0** | `stage54-checksite-2026-12-24.txt` |
| **Актуальний upstream** (бонус-розвідка) | `287d599` (2026-12-24) | **PASS** | **0** | `stage54-checksite-latest-upstream-2026-12-24.txt` |

Однаковий INFO-набір, що й раніше: P2 (немає ключа — реальний inference не підтверджено), P3/P4 (сценарічекера/irreversible — «не змінює результат»). **Очікування виконано: сайт проходить й актуальний чекер, не лише закріплений.**

## Пункт 3 — повний демо-прогін (production, етап 44) ✅

| Крок | Результат |
|---|---|
| Кнопка прикладу → звіт | **12 checks · 12 passed · 0 failed · 0 warned · 0 unverified · 413 ms** ✓ |
| Приклад без agent-файлів | `No agent files published` (error-state) ✓ |
| Consent card | отримувач (mp-guesthouse-partner) ✓, payload ✓, key routing («No key set») ✓ |
| Крос-сайтовий виклик | відповідь **600 chars**, `Cross-site result` + `chars (raw)` provenance ✓ |
| Експорт | `Report saved: observatory-report-…-2026-12-24.json` ✓ |

Докази: той самий JSON-файл логу.

## Пункт 4 — відео відтворюється, < 2:00 ✅

`https://youtu.be/RJscw3dNKAA` у чистому профілі: плеєр відтворює **113.081 s (1:53)** ✓, login-стіни немає ✓, «відео недоступне» немає ✓.

## Пункт 5 — обидва хости відповідають ✅

| URL | Статус | CORS |
|---|---|---|
| `koztechie.github.io/agentic-site-observatory/` (основний) | **200** | `access-control-allow-origin: *` ✓ |
| `agentic-site-observatory.netlify.app/` (дзеркало) | **200** | `*` ✓ |
| `mp-guesthouse-partner.netlify.app/` (партнер, для повноти) | **200** | `*` ✓ |

## Підсумок

**5/5 зелені, усі логи збережено поруч.** Фолбек (перемикання основного URL на дзеркало) **не знадобився**. Окрема цінність: прогін актуального upstream-чекера `287d599` — PASS/0 FAIL (очікуваний перепін зі STAGE1-CHECKS виконано як бонус).
