# SUBMISSION-ASSETS — готові артефакти для форми Devpost

Оновлено: 2026-12-22. Усі лінки перевірено живим відкриттям.

## Форма заявки

| Поле Devpost | Значення |
|---|---|
| Project title | `Agentic Site Observatory` |
| Tagline | `Agentic Site Observatory turns an agentic website's public declarations into inspectable evidence: what it exposes, who can call it, under which conditions, and what happens when another agent actually calls it.` |
| Description | **`docs/devpost-description.md`** — готовий Markdown для поля Devpost у структурі самого Devpost (рівно 7 ##-заголовків їхнього шаблону: Inspiration / What it does / How we built it / Challenges we ran into / Accomplishments that we're proud of / What we learned / What's next for Agentic Site Observatory; надлишкові секції — жирними підзаголовками-абзацами; контент = `docs/writeup-devpost.md`, секція «Текст заявки», без втрат) |
| Testing instructions (якщо окреме поле) | `No account or API key required: open the live URL, press "Try the partner site", read the streaming report, open the consent card and make one gated test call — everything runs in the browser (static hosting, no backend, no proxy). To run the test suite: git clone, then npm test (Node 22, zero dependencies).` |
| Project URL (live site) | `https://koztechie.github.io/agentic-site-observatory/` |
| Source code URL | `https://github.com/koztechie/agentic-site-observatory` |
| Demo video URL | `https://youtu.be/RJscw3dNKAA` — **Public**, 1:53 (113.08 s), English, own voice; відкривається без входу (перевірено 2026-12-22) |
| Screenshots | **Фінальний набір (етап 50):** `docs/screenshots/final-1-empty.png`, `final-2-stream.png`, `final-3-cards.png`, `final-4-consent.png`, `final-5-cross-site-result.png`, `final-6-report-banner.png` — усі 2560×1440, 300–446 КБ. **У форму (3–5 шт) рекомендовано:** final-2, final-3, final-4, final-5, final-6 (порожній стан final-1 — найменш інформативний). Історичні `01–04` — докази раннього етапу, у форму не завантажувати |
| Reusable component link | `https://github.com/koztechie/agentic-site-observatory/tree/main/components/report-format` |
| Testing notes | no account, no API key required — site runs fully in the browser |

## Відео (етапи 47–49)

- Локальний фінал: `~/Videos/video-take1.mp4` (113.07 s, h264+aac)
- Обкладинки-кандидати: `~/Videos/thumb-first-screen.png`, `~/Videos/thumb-consent.png` (1280×720)
- Розкадровка: `docs/VIDEO-STORYBOARD.md` · скрипт: `docs/DEMO-SCRIPT.md`
- Голосові джерела: `docs/audio/` (9 кліпів, у репозиторій не комітяться)

## Перевірки перед натисканням Submit

- [ ] YouTube URL відкривається в incognito без акаунта ✓ (2026-12-22)
- [ ] Live URL відкривається ✓ (щоденні деплої)
- [ ] Repo публічний ✓
- [ ] Останній перечит правил Devpost — 10.01 перед подачею (етап/checklist)
