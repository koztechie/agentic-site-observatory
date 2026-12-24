# OTARI-REQUIREMENT — умовна вимога «якщо проєкт використовує Otari» (чек-лист 7.5)

## 1. Актуальна вимога (перевірено на живій сторінці 2026-12-21)

Джерело: <https://cognizant-agenticweb.devpost.com/>, розділ **What to Submit**:

> **If your project uses Mozilla Otari:**
> - **Provide the email on your Otari account** so we can match your submission to your usage.
> - In a sentence or two, **include a problem you faced when using Otari** and how it could improve.

Умова **умовна** («if your project uses»). Поле для email — у формі submission
(побачити без входу/початку подачі неможливо; дія — на етапах 55–58).

## 2. Чи «використовує» Observatory Otari? — факти

| Факт | Стан |
|---|---|
| Демо за замовчуванням | **Без Otari**: детермінований mock, `keyAskedAnywhere=false`, жодних викликів `api.otari.ai` продуктом |
| Ключі/кредити Otari | **Ніколи не використані**: ваучер $10 (перші 100 реєстр.) не активувався — «That voucher has been fully redeemed» (2026-12-18, `.local/`-файл, поза репо); акаунта-ключа немає |
| UI продукту | У бібліотечному runtime (upstream) є кнопка **«Connect with Otari»** + Otari BYOK-роутер — відвідувач *може* підключити Otari свій |
| Офіційний чекер | Використовує stand-in ключ проти `api.otari.ai` — це поведінка чекера, не нашого продукту |

**Висновок-двостороннє трактування:**
- **Строге (консервативне):** наявність Otari-route в UI = «uses Otari» → поле
  обов'язкове.
- **Вузьке:** продукт працює без Otari (default), акаунт/кредитів не було →
  вимога не спрацьовує.

**Рекомендація: консервативний шлях** — безкоштовний акаунт Otari (правила самі
 кажуть «optionally create an Otari account»), email у форму, готовий нижче
 фідбек. Це знімає будь-яку двозначність за ~10 хв; ключ/кредити для роботи
 продукту **не потрібні** (і так не використовуються).

## 3. Готовий feedback (English, 2 речення — вставити у форму/поле)

> The registration email offered a $10 Otari credit voucher limited to the first
> 100 registrants, but redeeming the code returned "That voucher has been fully
> redeemed", so I never got to try Otari's API during development. Improvement:
> issue per-registrant unique voucher codes (or show remaining slots in the
> email) so registrants know up front whether credits are actually available.

**Походження тверджень:** лише факти з датованим записом (лист реєстрації
18.12.2026 + відповідь «fully redeemed»); **жодного вигаданого негативного
досвіду** — інших контактів з Otari API не було, інших проблем не стверджуємо.

## 4. Приватність (обов'язково)

- **Email акаунта — лише у полі форми Devpost.** Ніде в репо, README,
  скріншотах, відео чи writeup.
- Аудит 2026-12-21 (трековані файли): особистих email/ключів немає —
  є лише публічні адреси (`info@worldwideagenticweb.org`,
  `support@devpost.com`), тестовий `check@example.invalid`, дані upstream-прикладів
  у вендор-бандлі та UID-аліаси публічного домену `koztechie.fyi` у `reminders.ics`.
  Otari-ключів/токенів —0 (збіг по `otari-key` = назва елемента `ns-otari-key`).
- Скріншоти перевірено візуально (чек-лист 7.3); відео — перевірити при записі
  (Recording-чек-лист у `DEMO-SCRIPT.md`).

## 5. Статус піддій

| Крок | Стан |
|---|---|
| Актуальна вимога з живої сторінки | ✅ виконано (§1) |
| Готовий чесний feedback | ✅ виконано (§3) |
| Аудит приватності репо/скріншотів | ✅ виконано (§4); відео — при записі |
| **Email у полі Devpost** | ✅ **завершено рішенням автора (2026-12-24, етап 56): гілка «не використовувалося».** Обґрунтування: default-демо без Otari (mock, keyAskedAnywhere=false, 0 запитів api.otari.ai), акаунт/кредити ніколи не існували (ваучер fully redeemed 18.12.2026) → умова «if your project uses Mozilla Otari» не спрацьовує, поле не заповнюється. Суворе трактування (наявність Otari-route в UI) задокументовано в §2 — у разі запитання журі відповідь готова. На кроці Submit (якщо поле з'явиться) — лишити порожнім. |