# NOTES-CALL — як виглядає реальний internal call coordinator → auditor

Джерело: живий прогін у браузері, 2026-12-19 (етап 22 плану). Логи: траса runtime
(`TraceBus`), знята під час автопревірки; відтворення — див. «Як відтворити».

## 1. Ланцюжок (один запит відвідувача)

```
відвідувач → ui.js: engine.run("Audit this site and report its checks: <url>")
  └─ s4  kind:agent   agent:"coordinator"   isTopFrontMan:true     (початок ходу)
       └─ s7  kind:tool  tool:"auditor"  toolKind:"agent"  callId:"call_auditor"
       │       args: { "request": "Audit this site and report its checks: http://localhost:8096/broken/" }
       │       └─ s8  kind:agent  agent:"auditor"  isTopFrontMan:false
       │            (вкладений агент: відповідь 1247 символів, 40 мс)
       │            └─ s11 kind:tool  tool:"website_analyze_site"  toolKind:"website"
       │                   args: { "url": "Audit this site and report its checks: http://localhost:8096/broken/" }
       │                   └─ tool_result  status:"succeeded"
       │                          preview: { ok:true, state:"found",
       │                                     target:"http://localhost:8096", … }
       │                          ← саме звідси беруться 12 перевірок
       └─ (coordinator отримує відповідь аудитора і завершує хід)
ui.js: obs:done → buildReport() → рядки стріму + кнопка експорту
```

Ключові поля з логу (дослівно):

| Подія | Що видно |
|---|---|
| `s4 agent coordinator` | `isTopFrontMan: true`, `network: "observatory"`, `runner: "manual"` |
| `s7 tool auditor` | `toolKind: "agent"` — **виклик агента йде через tool-dispatch runtime**, не прямим JS |
| `s8 agent auditor` | `parent: "s7"` — вкладений у виклик, `isTopFrontMan: false`, `answerChars: 1247` |
| `s11 tool website_analyze_site` | `parent: "s8"`, `toolKind: "website"` — auditor викликає grounded-дію |
| `tool_result` | `status: "succeeded"`, `result.state: "found"`, реальні ціль і звіт |

## 2. Що саме передається на кожному кроці

1. **Відвідувач → coordinator:** звичайний текст повідомлення чату (містить повний URL цілі).
2. **Coordinator → auditor** (internal call): аргумент `request` — той самий текст;
   у spec-механізмі агент-виклик = запис у `tools` координатора, runtime сам диспетчеризує
   в `runAgent` (етап 10, `runner.js`). Ніякого власного RPC.
3. **Auditor → `website_analyze_site`:** аргумент `url` (mock-модель пересилає весь текст
   запиту — дія витягує URL регуляркою, `extractUrl`).
4. **Дія → движок перевірок:** `runChecks(url)` → 12 перевірок, кожна стрімиться як `obs:check`.
5. **Відповідь назад:** `tool_result` містить JSON `{ok, state, target, summary, checks[]}` →
   аудитор підсумовує (`answerChars: 1247`) → координатор завершує хід → `obs:done` → звіт у UI.

## 3. Ч це НЕ «ентерпрайз-симуляція»

1. **Вкладені span-ідентифікатори:** `s4 → s7 → s8 → s11` — послідовність із реальними
   батьківськими зв'язками (`parent`), знята з TraceBus під час виконання. Симуляція не
   породила б вкладену структуру з таймінгами.
2. **Різні вхідні дані — різні відповіді** (один сеанс, два URL):
   - `http://localhost:8096/broken/` → `Manifest found. 12 checks · 7 passed · 3 failed · 2 warned · 0 unverified · 10 ms`
   - `http://localhost:8097/` → `No agent files published`
   Хардкод відповіді дав би однаковий текст.
3. **Grep нашого коду:** єдині «шаблони» — рядки UI з **живими числами**
   (`${total} checks · ${counts.pass} passed …`, `ui.js:136,243`). Текст
   `"(mock summary) Based on the tools I consulted: …"` належить **vendor-коду**
   `runtime/llm.js:43` (детермінована mock-модель spec-репо), і дані в ньому —
   реальні результати інструментів (`${results}`), не заготовка.
4. **Прямий шлях не використовувався:** автопревірка зафіксувала
   `usedRuntime=true, usedFallback=false`.

## 4. Чесна межа шару «модель»

Без ключа відповіді агентів компонує **детермінований mock** (`browser://mock`):
він викликає перший невикористаний tool і підсумовує результати. **Структура виклику
(координатор → аудитор → дія) при цьому повністю реальна** — саме її фіксує траса вище.
З реальним ключем (налаштування ⚙ → `byok_router` OpenRouter/Otari) той самий ланцюжок
виконується справжньою моделлю, яка сама формулює відповідь; конформанс-чекер уже
перевірено PASS із цим роутером (етап 21). Бейдж «MOCK LLM — no real model» у UI
показує відвідувачу, який шар працює.

## 5. Як відтворити

1. `node tests/serve-fixture.mjs tests/fixtures/broken 8096 &`
2. `node <spec>/skills/agentify-website/scripts/serve_site.mjs site/ --port 8099 &`
3. Відкрити `http://localhost:8099/`, ввести `http://localhost:8096/broken/`, Analyze.
4. DevTools → вкладка runtime-трейсу (або консоль: шукати `AUDIT-TRACE`) —
   послідовність `agent coordinator → tool auditor → agent auditor → tool website_analyze_site → tool_result`.
5. Або головна консоль: рядки `AUDIT-TRACE` містять і сам виклик, і результат.
