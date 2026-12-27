# JUDGING-UPTIME — моніторинг живності під час судження (Етап 60)

**Період судження:** 11–18 січня 2027 (нічого не вимикати до завершення, див. `docs/DEPLOY.md`).

## Активний монітор (кладу без зовнішнього акаунта)

`.github/workflows/uptime.yml` — безкоштовний GitHub Actions cron `*/10 * * * *` (кожні 10 хв), без секретів і без змін у `site/`. Кожен прогін перевіряє три публічні хости (основний GitHub Pages, Netlify-дзеркало, публічний партнер): `HTTP 200` на `agent-manifest.json` + `Access-Control-Allow-Origin: *` із чужого `Origin`.

**Канал сповіщень:** при падінні крок видає `::error::` → failed workflow run → GitHub надсилає автору email і push-сповіщення (за замовчуванням для власника репозиторію). Перевірити вручну можна в `gh run list --workflow "Judging uptime monitor"`, запустити позачергово — `gh workflow run "Judging uptime monitor"`.

## Опційне посилення: UptimeRobot free (дія учасника, ~5 хв)

Якщо хочеш окремі сповіщення на email/Telegram поза GitHub: зареєструй безкоштовний акаунт на `uptimerobot.com` → **Add New Monitor** → Monitor Type `HTTP(s)` → URL `https://koztechie.github.io/agentic-site-observatory/` → Monitoring Interval `5 minutes` → Alert Contacts: email і/або Telegram-інтеграція → збережи. Повтори для `https://agentic-site-observatory.netlify.app/` і `https://mp-guesthouse-partner.netlify.app/`. У безкоштовному таріфі до 50 моніторів із 5-хвилинним інтервалом — вистачає з запасом.

## Фолбек: ручна перевірка двічі на день (ранок/вечір)

```bash
for B in https://koztechie.github.io/agentic-site-observatory https://agentic-site-observatory.netlify.app https://mp-guesthouse-partner.netlify.app; do
  echo "$B -> $(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$B/agent-manifest.json")"
done
```

Очікувано: три рядки `200`. Якщо основний хост не відповідає — перемкнути Project URL у формі Devpost на дзеркало (правки дозволені до 11.01 18:00 Київ), не вимикаючи при цьому жодного хоста.

## «Снуть»-оптимізації

Обидва наші хости — статичні free-tier без автоматичного засинання: GitHub Pages і Netlify не деактивують статичні сайти за бездіяльність у нашому ~4-тижневому вікні (зафіксовано в `docs/DEPLOY.md`). У конфігурації сайту (`site/_headers`, `site/index.html`) немає таймерів сну, переходу в режим очікування чи умовного відключення — вимикати нічого не потрібно.
