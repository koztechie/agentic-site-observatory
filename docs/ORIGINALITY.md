# ORIGINALITY — що авторське, що стороннє (для writeup, етап 51)

Створено: 2026-12-20 (етап 1.2 плану подачі). Призначення: готові блоки для
Devpost writeup і відповіді на «чим це відрізняється від вашого ж чекера».

## 1. Походження й історія (факти для writeup)

- Репозиторій створений **19 грудня 2026** — **після початку Submission Period
  (11 листопада 2026)**: уся робота зроблена в межах конкурсного періоду,
  конфлікту «створено до/після» немає. `fork: false`.
- **59 комітів**, лінійна історія без rewrite/squash (перевірено 2026-12-20:
  `git rev-list --count HEAD` = 59 = кількість записів у `git log`; перший
  коміт `0e704dd 2026-12-19 Initial commit ... stage 5`). Політика: **історію
  не переписувати й не squash-ити до кінця судження** (сила-пушів уникати).

## 2. Авторський внесок (створено автором з нуля в межах періоду)

| Частин | Файл(и) | Що робить |
|---|---|---|
| Двигун перевірок | `site/checks.js` | 12 кодів (S1–R1), дзеркало логіки Stage-1 чекера у браузері |
| Fetch-шар | `site/fetcher.js` | 8 випадків завантаження агент-файлів (same-origin/CORS/таймаути) |
| Картки можливостей | `site/capabilities.js` | парсинг аргументів/ефектів/умов + зворотний напрям allowed_peers |
| Формат звітів | `site/report.js` + `components/report-format/SCHEMA.md` | детермінований JSON, експорт/імпорт, reproducibility |
| Крос-сайт виклик | `site/peer.js` | маршрутка партнера, виклик через engine.resolveRemote → Session.invoke |
| Site actions | `site/site-actions.js` | дії сайту для мережі (аналіз тощо) |
| Власний UI | `site/index.html`, `site/styles.css`, `site/ui.js` | стани, потік, consent-картка, quick answers, банер чесності, a11y-правки |
| Інтеграція мережі | `site/agent-manifest.json`, `observatory.hocon`, `observatory.network.json`, `bridge/` | конфігурація агентної мережі (coordinator + auditor) |
| Фікстури та тести | `tests/**` (6 фікстур, `run.mjs`, `serve-fixture.mjs`) | статус-мапи, репродуктивність, quick answers, картки |
| Документація/дописи | `docs/**`, `README.md` | демо-рецепти, ризики, baseline-логи, 4 дописи |

## 3. Сторонні компоненти (не наші — не представляти як авторське)

| Компонент | Джерело | Ліцензія | Наші правки |
|---|---|---|---|
| **`site/runtime/`** — browser runtime (nsdeploy) | upstream `cognizant-ai-labs/agentic-web` (`skills/agentify-website/runtime/`) | **Apache 2.0** (`site/runtime/LICENSE.txt`) | **4 мінімальні a11y-правки в `ui.js` (11 рядків)** — повний перелік у **`site/runtime/MODIFICATIONS.md`**; решта — дослівна копія (`diff -r` підтверджує) |
| Вендорні бандли в `runtime/generated/` (langchain-сумісні клієнти, XML-парсер тощо) | частина upstream-копії | Apache 2.0 (з upstream) | без змін |
| Приклади spec-репо (guesthouse, pizza) як партнери/цілі аналізу | upstream examples | Apache 2.0 | локальні копії змінені **свідомо й задокументовано** (плоска мережа, `allowed_peers`) — це конфігурація, не код; у публікацію використовується публічна копія на Netlify |
| API: OpenRouter / Otari (BYOK) | сторонні сервіси | їхні умови | лише за бажанням відвідувача; ключ — тільки в localStorage і до обраного роутера |

**Чого немає (аудит 2026-12-20):** залежностей `npm` — 0 (`package.json`
без deps); завантажуваних шрифтів — 0 (системні стеки); зовнішніх
зображень/іконок/SVG — 0 (усі скріншоти/обкладинки зроблено HTML+CSS →
headless Chrome); SDK — 0; сторонніх origin у власному коді — лише
`localhost` (демо), `github.com` (посилання на spec) і наш Netlify.
Ліцензія нашого коду: MIT (`package.json`); runtime — Apache 2.0 окремо.

## 4. Секрети (аудит 2026-12-20)

- Скан трекованих файлів і **всієї git-історії** (`git log -p`) по шаблонах
  `sk-…`, `Bearer …`, приватні ключі, `api_key=` — **0 реальних збігів**
  (3 формальних збіги — `type="password"`, мініфікована змінна, заглушка
  `[REDACTED]` у вендорному бандлі).
- Vaucher `.local/otari-voucher.md` — у `.gitignore`, поза трекінгом ✓.
- `docs/baseline/SUBMISSION-CONFIRMED-2026-12-27.md` — підтвердження подачі без особистих даних учасника ✓.
- Приватні/локальні файли поза репо: `plan-64-stages.md` (ignored),
  `.local/`, `PROMPT.md` (ignored) ✓.

## 5. Кредити/допомога — статус і текст розкриття (для writeup і форми)

**Статус за правилами:** правила самі пропонують усім учасникам Otari-кредити
при реєстрації («Entrants will receive information on accessing Otari credits») —
використання пропозиції для всіх однакова не є «preferential support» (клас
«Financial or Preferential Support» стосується **Sponsor/Administrator =
Cognizant/Devpost**, не партнерських безкоштовних кредитів для всіх).

**Факти (уточнено учасником 2026-12-24):** **кредитів Otari не було й ніколи не було** — тестовий ваучер не активувався (спроба 18.12.2026 → «That voucher has been fully redeemed»), API Otari не використовувався жодного разу; **поточна демонстрація працює взагалі без ключа ($0-режим, етап 39)** — жодних платних сервісів чи отриманих переваг у роботі продукту. (Попередня редакція — «використаний і вичерпаний» — була хибною, виправлено за уточненням учасника.)

**Готовий текст розкриття (вставити у writeup, етап 51):**

> No paid services or credits. No financial or preferential support was used
> for this project. The demo runs entirely without an LLM key (deterministic
> mock router). The Otari credits offered to every registrant by the rules were
> never obtained: the trial voucher could not be redeemed when first attempted
> (18 December 2026), and the product does not depend on them.

**(Текст вставлено у writeup і `devpost-description.md` 2026-12-24.)**

**Джерело:** офіційні правила (живе читання 2026-12-20, розділи 4 «How To Enter»
та «Financial or Preferential Support»); `docs/baseline/SUBMISSION-CONFIRMED-2026-12-27.md` (подача 27.12).