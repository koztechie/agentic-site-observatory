# CHAT-ANSWER-GUIDE — інструкція розширення детермінованих відповідей чату (пункт 2 плану перемоги, відкладено)

**Статус на 27.12.2026:** **НЕ виконувалось.** Поточна `buildAnswer(report, kind)` у `site/ui.js:663` вже детермінована, читабельна й ґрунтується на звіті: видає `summary`, `failures` (коди + «→ consequence»), `call` (capabilities/agent/args/conditions); у `site/*.js` **0** випадків `{"`, `requestId` чи `mock summary`, а `tests/run.mjs:267–282` це перевіряє. Тому в поточному стані **немає критичного багу, який бачать судді** (виняток «б» Етапу 61 не спрацьовує): пункт 2 — це **розширення функції**, а не виправлення. Після подачі 27.12 воно заборонене політикою «нічого не міняти» (`docs/RISKS.md`, етап 61) до завершення судження **18.01.2027**.

**Коли виконувати:** після 18.01.2027 або раніше лише за явним письмовим зняттям Етапу 61 автором (запис у `docs/RISKS.md` і `docs/DAILY.md`) із проходженням повного шлюзу нижче. $0, без нових залежностей, сервісів і ключів.

## Поточні точки дотику (перед редагуванням прочитати всі)

- `site/ui.js:663` — `export function buildAnswer(report, kind)`, виклик із кліку `data-qa` у `site/ui.js:68`; рендер у `els.qaLog`/`els.qaBlock`.
- `site/index.html:89–97,116` — блок `#qa-block`, три кнопки `data-qa="summary|failures|call"` і `#qa-log` (`aria-live="polite"`).
- `tests/run.mjs:267–282` — асерти на наявність `OBS-*`, «→», `unverified`, кількості перевірок.
- `components/report-format/` — антидрейф-тест еквівалентності парсера/рендера з сайтовим кодом; не ламати.
- `docs/CHECK-CODES.md` — канонічне значення кодів (`OBS-*`) і наслідків; `site/checks.js` — джерело `consequence`.

## Мінімальна реалізація (чиста функція, без мережі й LLM)

1. Додати в `site/ui.js` (або новий чистий модуль `site/answers.js`, імпортований `ui.js`) функцію `answerQuestion(report, question)`:**чисту** функцію від `(report, question)`, без `fetch`, `Date.now`, `Math.random` і стану. Повертає рядок людською мовою, не JSON.
2. Маршрутизація за фіксованим пріоритетом (регулярні вирази з нижнім регістром, без LLM-класифікації):
   - **«is it safe?» / trust / certified / approved / guarantee / best** → чесна відповідь без вердикту: *«I don't issue safety verdicts. Conformance is not trust; consent is not safety. This report lists file-level checks and their consequences; unverified items stay unverified. Review the evidence and decide for yourself.»* + посилання на банер у звіті (`report.meta.notice`). **Ніколи** не вживати safe/certified/approved/de-facto standard чи оцінку безпеки.
   - **Що можу викликати / capabilities / who can call / reverse** → `report.capabilities` (`tool`, `kind`, `effect`, `owner`, `argsSummary`, `conditions`) + зворотний напрям із `extractReverse(man)` (`site/capabilities.js`), явно розділяючи «оголошено» й «перевірено викликом».
   - **Аналіз URL / «check <url>»** → якщо в питанні є URL і він **відрізняється** від `report.url`, прямо сказати: *«This report is for <report.url>. To analyze <new-url>, paste it into the input and run a fresh analysis»*; **не** робити прихованого fetch і не видавати чужі дані як наявний звіт. Якщо URL той самий — короткий підсумок (`summary`).
   - **Пояснення коду / «why OBS-N3»** → знайти `report.checks` за `code`/`id` і повернути `{status} — {detail} → {consequence}` + вказівку на `docs/CHECK-CODES.md`; якщо коду немає у звіті — чесно «This code is not in the current report».
   - **Решта** → коротка довідка (2–3 речення): що показує звіт, три доступні кнопки й постійне застереження `report.meta.notice`.
3. Вихідний формат: рядки з `\n\n` між блоками (як зараз у `buildAnswer`), **жодного** `{"`, `requestId`, `mock summary`, сирих об'єктів чи JSON у видимій відповіді. Усі динамічні рядки рендерити через `textContent` (ніколи `innerHTML`), щоб уникнути XSS із чужого маніфесту.
4. UI: додати одну текстову форму біля кнопок `data-qa` (`type="text"`, `maxlength`, `aria-label` українською/англійською, `enterkeyhint="send"`), яка викликає `answerQuestion(lastReport, value)` і додає результат у `#qa-log`; на порожньому/input без звіту — replaced зрозумілим повідомленням «Run an analysis first». Не змінювати consent-картку, `allowed_peers` і вихідну політику.

## Обов'язкові тести й шлюз перед пушем

1. **Вже виконано (27.12, пункт 3 плану перемоги):** у `tests/run.mjs` додано негативні асерти для всіх трьох типів відповідей — у відповіді чату немає `'{"'`, `'requestId'` чи `'mock summary'` (перевіряється разом із наявністю кодів/наслідків; `npm test` exit 0). Далі розширити `tests/run.mjs` шістьма типовими питаннями (can-/capabilities, analyze URL, explain check code, «is it safe?», «who can call us?», arbitrary) і ствердженнями: кожна відповідь **непорожня**, містить очікуваний факт зі звіту, **не містить** `{"`, `requestId`, `mock summary`, `safe`, `certified`, `approved`; перевірити детермінованість (два виклики з тими самими входами дають ідентичний рядок). `npm test` → exit 0 (11+ фікстур + антидрейф компонента).
2. **Повний чистий прогін Етапу 54** (шлюз Етапу 61): свіжий профіль Chrome → 12/12 + картки + consent → крос-сайт 600 chars + експорт, 0 console-помилок; відео `RJscw3dNKAA` 113.081 s <2:00; обидва хости 200 + `ACAO *`; **офіційний `check_site.mjs` PASS/0 FAIL** на всіх трьох публічних endpoints (`docs/baseline/STAGE54-CLEAN-QA.md` як зразок).
3. Деплой обох хостів (`docs/DEPLOY.md`), **sha256-паритет 6/6** локальний `main` = gh.io = Netlify, повторний `check_site` після деплою.
4. Запис у `docs/DAILY.md` і `docs/RISKS.md` (дата, причина, diff, результат перевірок). **Відкат при будь-якому FAIL:** `git revert <commit>` → редеплой → повторний PASS; не лишати зламаний прод у період судження.

## Залежний пункт 4 плану перемоги (MODIFICATIONS.md і твердження в заявці)

**На 27.12.2026 оновлювати нічого:** factual diff `site/runtime` проти upstream `b33d11b` показує лише `ui.js` (**11 рядків +/-, 4 a11y-правки**), і саме це зафіксовано в `site/runtime/MODIFICATIONS.md` та в поданій заявці (`docs/devpost-description.md`, абзац «What was created for this submission»: *«four documented accessibility fixes … nothing else changed»*). Якщо пункт 2 колись буде впроваджено (після 18.01 або за явним зняттям Етапу 61), **тоді й лише тоді** додати новий запис у `site/runtime/MODIFICATIONS.md` і оновити текст заяви про кількість правок (до 11.01 18:00 Київ — у формі Devpost; пізніше — лише якщо дозволять правила), пройшовши шлюз Етапу 54/61.
