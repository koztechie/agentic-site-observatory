# FREE-KEYS-GUIDE — безкоштовні ключі Google AI Studio, Groq і OpenRouter (блок «29–30 грудня: справжні моделі»)

**Статус на 27.12.2026:** **не виконано автономно** — отримання API-ключів вимагає твого акаунта, входу (іноді телефону) і зберігання секретів, чого асистент не має права робити замість тебе. Ключі **не потрібні** для поданої заявки: демо за замовчуванням детерміноване без ключа, а FAQ 17.12 підтверджує «Judges bring their own». Ключі дають змогу **додатково** перевірити реальну модель і, за наявності сумісного ключа, зняти P2 INFO у чекері.

**Жива перевірка ендпоінтів із нашої мережі (27.12, без ключів):**
- `https://generativelanguage.googleapis.com/v1beta/openai/models` → **404** без ключа (ендпоінт досяжний;Lists вимагає авторизації);
- `https://api.groq.com/openai/v1/models` → **401** (досяжний, потрібен ключ);
- `https://openrouter.ai/api/v1/models` → **200** (досяжний і публічний). Тобто замітка в `docs/RETRO.md` про недоступний `api.openrouter.ai` стосувалася **іншого хоста**: наш runtime й чекер користуються правильним `openrouter.ai/api/v1`.

## Крок 1 — три безкоштовні ключі (онлайн, $0, без картки)

1. **Google AI Studio:** відкрити https://aistudio.google.com/apikey → увійти Google-акаунтом → **Create API key** (безкоштовний тариф, без картки; ключ починається з `AIza` або новішого `AQ.`). Пресет на сайті вже є: `site/runtime/ui.js:65` → router `https://generativelanguage.googleapis.com/v1beta/openai`, `keyPrefixes: ["AIza", "AQ."]`. У AI Studio вибрати безкоштовну Flash-модель із доступних у твоєму регіоні.
2. **Groq:** відкрити https://console.groq.com/keys → увійти → **Create API Key** (free tier із лімітами запитів, без картки; ключ `gsk_…`). Пресет уже є: `site/runtime/ui.js:72–74`, router `https://api.groq.com/openai/v1`, `keyUrl: https://console.groq.com/keys`.
3. **OpenRouter (рекомендовано, за можливості):** є два шляхи, обидва $0:
   - **Без копіювання ключа (найпростіший):** на нашому сайті в панелі ключів натиснути **«Connect with OpenRouter»** — OAuth/PKCE через `site/runtime/openrouter-connect.js`, ключ зберігається лише в `localStorage` браузера;
   - **Або ключ вручну:** https://openrouter.ai/keys → Create key → у моделях обрати модель із суфіксом `:free` (varтість $0). Router `https://openrouter.ai/api/v1`.

## Крок 2 — перевірка реальних моделей (пункти 2–3 плану)

На https://koztechie.github.io/agentic-site-observatory/ для **кожного** провайдера (і сильнішої, і малої вільної моделі) пройти чотири сценарії: (а) привітання, (б) аналіз URL, (в) делегування `coordinator → auditor`, (г) пояснення помилки. Окремо перевірити Otari без грошей: коректне повідомлення про відсутність ключа/кредиту без падіння й без вигаданого PASS. Логи/скріншоти зберегти в `docs/baseline/` **без ключів у кадрі**.

## Крок 3 — офіційний чекер із ключем (P2, оновлено 28.12 після зміни `byok_router`)

За прямою вимогою автора 28.12 (запис у `docs/RISKS.md`, явний виняток Етапу 61 для одного рядка) `site/agent-manifest.json` змінено: `llm_router.byok_router` = `https://generativelanguage.googleapis.com/v1beta/openai` (безкоштовний Google AI Studio, $0, без картки). Обидва хости розгорнуто, **sha256-паритет 6/6**, `check_site` **PASS/0 FAIL ×3**, чистий smoke **12/12 + 600 chars + 0 console-помилок** (`docs/baseline/stage-p2fix-*.txt`, `stage-smoke-p2fix-2026-12-28.json`). Тепер чекер прямо каже: `Key: CONFORMANCE_GEMINI_API_KEY is not set, so the check skips theреальна модель request to Gemini` — тобто шлях до P2 відкрито.

**Останній крок (виконує автор із НОВИМ, не скомпрометованим ключем; ключ не в чат і не в репо):**
```bash
cd /mnt/data/05_Хакатони/agentic-web
read -s -p "New Gemini key: " CONFORMANCE_GEMINI_API_KEY; echo
export CONFORMANCE_GEMINI_API_KEY
node conformance/check_site.mjs "https://koztechie.github.io/agentic-site-observatory/" \
  | tee "/mnt/data/05_Хакатони/Open Agentic Web Challenge/docs/baseline/stage-p2-gemini-503-2026-12-28.txt"
grep -E "^(FAIL|WARN)|^Result:|P2" "/mnt/data/05_Хакатони/Open Agentic Web Challenge/docs/baseline/stage-p2-gemini-503-2026-12-28.txt" | head -10
```
Очікувано: `Result: PASS`, **0 FAIL/WARN**, **P2 `PASS`** замість `INFO` (реальна модель прийняв запит). Після цього — і лише тоді — оновити текст у формі Devpost (дозволено до 11.01 18:00) і зняти P2-застереження з опису; `site/**` більше не чіпати.
## Безпека й приватність (обов'язково)

- Ключі **ніколи** не вставляти в чат, репо, README, `docs/DAILY.md`, скріншоти, відео чи форму Devpost; не комітити й не зберігати в `.local/` у відкритому вигляді.
- Тримати ключ лише в `localStorage` браузера (visitor BYOK) або тимчасово в змінній shell-сесії для чекера; `site/checks.js` перевіряє `keyInUrls=0`, а FAQ 17.12 вимагає надсилати ключ відвідувача прямо провайдеру, ніколи на наш сервер.
- Не витрачати реальні гроші: для OpenRouter брати лише `:free` моделі, для Google/Groq — лише безкоштовний тариф із лімітами; зупинитися при першому попередженні про платно.
- Після перевірки за потреби видалити ключ із браузера (Settings → Clear setup) і з env-сесії (`unset OR_KEY`). Політика Етапу 61 і доступність хостів до 18.01 залишаються чинними.

**Спроба 1 (28.12, із новим ключем автора): P2 ще НЕ закрито.** Ключ і сайт працюють коректно (`P1 PASS`, `P6 PASS`: ключ пішов лише на `generativelanguage.googleapis.com`), але жорстко задана в `key_vault.mjs:138` модель `models/gemini-3.8-flash` три рази поспіль відповіла **503 «This model is currently experiencing high demand»** → `Result: FAIL. Nothing failed, but the check couldn't make its one real model request … Try again later.` Лог без ключа: `docs/baseline/stage-p2-gemini-503-2026-12-28.txt`. Повторити ту саму команду через кілька хвилин/годин; якщо 503 триває — це зовнішній збій Gemini, а не дефект заявки (без ключа всі три endpoints лишаються `PASS/0 FAIL`).
