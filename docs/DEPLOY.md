# DEPLOY — три безкоштовні хости (етап 35 + публічний партнер етапу 38)

Стан: усі три хости розгорнуті й перевірені (2026-12-19/21). Жоден не потребує банківської картки.

## Хости

| # | Роль | URL | Джерело | Публікація | CORS (`ACAO: *`) |
|---|---|---|---|---|---|
| 1 | **Основний** (сайт) | https://koztechie.github.io/agentic-site-observatory | GitHub Pages, `site/` через Actions | push у `main` → workflow `.github/workflows/pages.yml` | ✓ (gh.io віддає нативно) |
| 2 | **Дзеркало** | https://agentic-site-observatory.netlify.app | Netlify (наявний акаунт, без реєстрацій) | `netlify deploy --dir site --prod --site-name agentic-site-observatory` | ✓ (файл `site/_headers`) |
| 3 | **Партнер демо** (крос-сайт виклик) | https://mp-guesthouse-partner.netlify.app | Netlify, конфіг-копія `examples/guesthouse_agentified` зі spec-репо | `netlify deploy --dir <agentic-web>/examples/guesthouse_agentified --prod --site-name mp-guesthouse-partner` | ✓ (`_headers` у копії) |

Перевірено на обох: `/`, `agent-manifest.json`, `observatory.network.json`, `runtime/index.js`,
`site-actions.js` → **200 + `Access-Control-Allow-Origin: *`** (запит із чужим Origin) — M2 пройде.

## Чому Netlify, а не Cloudflare (відхилення від букви завдання)

Завдання пропонувало Cloudflare Pages; **Netlify — це фолбек самого завдання** («Netlify або
Codeberg Pages») і був **уже авторизований** у цьому середовищі (CLI + акаунт Eugene Kozlovsky) —
нуль реєстрацій. Cloudflare вимагає нового акаунта (дія учасника). Якщо Cloudflare потрібен:

1. Створити безкоштовний акаунт (без картки) → Workers & Pages → Create → Pages → Connect to Git
   (репо `koztechie/agentic-site-observatory`, branch `main`, **Output directory: `site`**).
2. Додати CORS: у корені сайту (вже є) файл `_headers` з `/* → Access-Control-Allow-Origin: *`
   (Cloudflare Pages його читає, як Netlify).
3. Записати третій URL сюди; Cloudflare стає дзеркалом, Netlify — резервом.

## Як оновити

```bash
# 1) Основний хост — автоматично при кожному push у main:
git push

# 2) Дзеркало — вручну (з кореня репо):
netlify deploy --dir site --prod --site-name agentic-site-observatory
```

## Перевірка (робити перед етапами 37/54 та ПІСЛЯ КОЖНОГО деплою manifest)

```bash
for B in https://koztechie.github.io/agentic-site-observatory https://agentic-site-observatory.netlify.app; do
  curl -s -o /dev/null -w "%{http_code} " $B/agent-manifest.json
  curl -sI -H "Origin: https://x.example" $B/agent-manifest.json | grep -i access-control-allow-origin
done
# 3.5: manifest-узгодженість після кожного деплою (peer_policy/allowed_peers/імена):
for B in https://koztechie.github.io/agentic-site-observatory https://agentic-site-observatory.netlify.app https://mp-guesthouse-partner.netlify.app; do
  curl -s $B/agent-manifest.json | python3 -c "
import json,sys; m=json.load(sys.stdin)
print('$B'.split('//')[1][:40], '| note:', m['peer_policy']['note'][:60], '| peers:', len(m.get('allowed_peers',[])), '| name:', m['networks'][0]['name'])"
done
# очікувано: наш note згадує allowed_peers + згоду; партнер — allowed_peers + згоду;
# жоден manifest не містить «Local agents and page-local actions only».
```

## Доступність під час судження (Judging: 11–18 січня 2027) — зобов'язання

- **Усі три хости — free tier, без картки й без термінального строка на нашому горизонті:**
  GitHub Pages (активний репозиторій), Netlify (сайти не деактивуються за бездіяльність
  у рамках нашого вікна у ~4 тижні). Нічого платного не підключається.
- **НіЩО не вимикати й не видаляти щонайменше до 18 січня 2027, 17:00 PST
  (19 січня 03:00 Київ)** — кінець Judging Period: ані хостинги, ані партнерський сайт,
  ані потрібні файли/бранчі. Посилання з заявки Devpost мають лишатися робочими увесь
  суддівський тиждень.
- **Контрольні перевірки доступності** — у TickTick (разом із етапом 60 плану):
  старт судження (12.01) і фінальна перевірка перед кінцем судження (18.01, Київ).
  Склад перевірки — матриця вище (5 шляхів × 2 хости + partner + CORS).

## Обмеження

- **Крос-сайт партнер-демо на проді ПРАЦЮЄ** (етап 38, оновлено 2026-12-20): публічний партнер
  `https://mp-guesthouse-partner.netlify.app` у `allowed_peers` обох маніфестів; повний виклик із
  production-оріджина у чистому браузері — докази в `docs/RISKS.md` (етап 38) і чек-листі 2.4.
  Локальний `localhost:8080` лишається fallback'ом для розробки (hostname-перемикач у `peer.js`).
- Аналіз чужих сайтів на проді працює повністю (CORS чужих сайтів — їхня справа; наші файли з CORS ✓).
- Free-ліміти: GitHub Pages (1 ГБ, 100 ГБ/міс бандлів), Netlify (100 ГБ/міс) — наша статика ~2 МБ, запас величезний.

## Як зроблені заголовки (етап 36 — документація)

| Хост | `Content-Type: application/json` | `Access-Control-Allow-Origin: *` | Механізм |
|---|---|---|---|
| GitHub Pages | ✓ нативно (обидва JSON-файли) | ✓ **нативно** — жодної конфігурації не існує й не потрібно | gh.io віддає CORS для статики за замовчуванням (перевірено емпірично 2026-12-19, а не припущенням) |
| Netlify | ✓ нативно | ✓ | файл **`site/_headers`** у корені сайту:<br>`/*` → `Access-Control-Allow-Origin: *`<br>(Netlify читає його під час деплою; оновлюється разом із `netlify deploy`) |

- Файли лежать **як чиста статика в корені** (`site/` → корінь хоста): `agent-manifest.json`,
  `observatory.network.json` — жодних шляхів-обхідників, жодного проксі (проксі = бекенд, ми без бекенду).
- **Доказ у реальному браузері (DoD, 2026-12-19):** сторінка на чужому origin (`localhost:7777`)
  зробила `fetch` до **обох** публічних хостів × обидва JSON-файли → `200`, правильний `content-type`,
  JSON парситься (`networks: 1`). Жодних ручних CORS-налаштувань поза `_headers`.
- **Правило на випадок проблем:** якщо хост коли-небудь перестане віддавати CORS — **змінити хост**
  (у плані два варіанти + Netlify/Codeberg у фолбеку), а не вигаджувати проксі чи обходи.
