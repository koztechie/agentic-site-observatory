# DEADLINE-LADDER-2027-01-11 — інструкція Етапу 59 (драбина дедлайну)

**Дата виконання: 11 січня 2027 року.** Етап запланований на майбутнє, тому зараз (27.12.2026) НЕ позначений ✅. Цей файл — готова покрокова інструкція: у день дедлайну виконуємо її за ~1 год, без метушні.

**Ключові часи (Київ = UTC+2, PST = UTC−8):**
- 09:00 Київ (07:00 UTC) — ранок: чотири перевірки Етапу 54.
- 14:00 Київ (12:00 UTC) — **замороження коду**: після цього жодних змін у `site/`, тільки текстові правки у формі Devpost.
- 16:00 Київ (14:00 UTC) — за 2 години до дедлайну: фінальний погляд на заявку.
- 17:30 Київ (15:30 UTC) — фінальна перевірка статусу `Submitted`.
- **18:00 Київ (16:00 UTC / 08:00 PST) — офіційний дедлайн.** DoD Етапу 59: о 17:40 Київ заявка `submitted`, сайт живий.

## Крок 1 — ранок 11.01: чотири перевірки Етапу 54

Чистий профіль Chrome (або інкогніто) + термінал у репо; кожна перевірка має дати свіжий доказ у `docs/baseline/`.

1. **Живий сайт (чистий профіль):** відкрити `https://koztechie.github.io/agentic-site-observatory/`, натиснути «Try the partner site →», дочекатися `12 checks · 12 passed · 0 failed · 0 warned · 0 unverified`, потім Consent → Call → відповідь із provenance. Очікувано: 0 console-помилок, 0 cookies до дій.
2. **Офіційний чекер на публічному URL (свіжий лог):**
   ```bash
   cd /mnt/data/05_Хакатони/agentic-web
   node conformance/check_site.mjs "https://koztechie.github.io/agentic-site-observatory/" > "/mnt/data/05_Хакатони/Open Agentic Web Challenge/docs/baseline/stage59-checksite-2027-01-11.txt" 2>&1
   grep -E "^(FAIL|WARN)|^Result:" "/mnt/data/05_Хакатони/Open Agentic Web Challenge/docs/baseline/stage59-checksite-2027-01-11.txt"
   ```
   Очікувано: `Result: PASS`, 0 FAIL/WARN. P2/P4 INFO — ті самі, що й 27.12 (без ключа, read-only дії), пояснені у writeup.
3. **Відео < 2:00, публічне:** відкрити `https://youtu.be/RJscw3dNKAA` у чистому профілі → плеєр грає, `113.081 s < 120`, без login-стіни й «Video unavailable».
4. **Обидва хости + CORS + паритет:**
   ```bash
   for B in https://koztechie.github.io/agentic-site-observatory https://agentic-site-observatory.netlify.app; do
     for F in agent-manifest.json observatory.network.json runtime/index.js; do
       curl -s -o /dev/null -w "%{http_code} " "$B/$F"
       curl -sI -H "Origin: https://x.example" "$B/$F" | grep -i access-control-allow-origin
     done
   done
   ```
   Очікувано: 6 × `200` + `access-control-allow-origin: *`; для повноти — партнер `https://mp-guesthouse-partner.netlify.app/agent-manifest.json` → 200 + `*`.

## Крок 2 — за 2 години до дедлайну (16:00 Київ): фінальний погляд на заявку

Відкрити `https://devpost.com/software/agentic-site-observatory` у своєму залогіненому браузері й звірити: статус Submitted, назва, фінальний опис, відео, 5 скріншотів, лінки (live/repo/report-format/ліцензії), відсутність непублічних даних. **Не вносити жодних змін коду після 12:00 UTC** — тільки текстова правка у формі, якщо знайдено помилку, і знову Save.

## Крок 3 — 17:30 Київ: фінальна перевірка статусу

Повторити logged-out відкриття заявки + головного URL; зафіксувати в `docs/DAILY.md` рядок «11.01 17:30: submitted ✓, site live ✓». О 17:40 — DoD Етапу 59 досягнуто, далі **нічого не вимикати до 18.01.2027** (судження).

## Фолбек (якщо щось лягло)

1. **Головний хост недоступний** → перемкнути Project URL у формі на дзеркало `https://agentic-site-observatory.netlify.app/` (Devpost дозволяє правки до дедлайну), повторити перевірку 1–2 на дзеркалі, зберегти зміну. Запас доби є саме для цього.
2. **Чекер дав FAIL** → не правити код після 12:00 UTC, зафіксувати факт у `docs/baseline/` і перевірити, чи не тимчасовий збій (повторити 1 раз); якщо
   структурна зміна специфікації — текстово уточнити в заявці, не панікувати.
3. **Партнер недоступний** → демо йSubmission не залежать від нього для Stage 1 (перевірено PASS×3); зафіксувати, не міняти URL.

## Сторінка підтвердження й нагадування

- Підтвердження подачі вже збережене: `docs/baseline/SUBMISSION-CONFIRMED-2026-12-27.md`, публічна заявка `https://devpost.com/software/agentic-site-observatory`.
- TickTick: нагадування «ДЕДЛАЙН 11.01 18:00» і «доступність хостів 12.01 і 18.01» уже є; цей файл додано як посилання в Етап 59 `plan-64-stages.md`.
