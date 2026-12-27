# JUDGE-QA — три готові відповіді для суддів і спільноти (Етап 62)

**Канал:** спочатку online — Devpost **Updates / Discussions** і коментарі під заявкою (Priority #2: online → paper → phone → in-person). Форум тримати відкритим до завершення судження 18.01.2027. Відповідати коротко, фактично, без обіцянок безпеки й без слів safe/certified/approved.

## 1. «Чому не просто ще один чекер?»

Observatory **доповнює, а не замінює** офіційний `check_site.mjs`: авторитетний Stage-1 вердикт і надалі видає лише `check_site.mjs` (Node + Chrome), а наші `OBS-*` коди — окремий діагностичний шар, не перепозначені офіційні результати. Різниця для викликача: (1) кожен рядок звіту формулює **наслідок** («If broken: …») і розділяє `pass / fail / warn / unverified`, а не лише pass/fail; (2) **картки можливостей** (аргументи, власник, ефект, умови) + **зворотний напрям** «who can call this site»; (3) **реальна consent-gated спроба виклику** партнерської мережі в браузері з точним payload до відправлення й provenance-відповіддю `{origin, network, agent}`; (4) детермінований, експортований JSON-звіт (схема v1.2, `sourceRuleId` на кожному чеку) і окремий відкритий компонент `components/report-format/` для сторонніх інструментів. Відповідь на «UI wrapper?»: звіт народжується виконанням grounded site action `website_analyze_site` у двоагентній мережі, а не статичним обгортанням виводу чекера (підтверджено checker P3 PASS і трасою делегування coordinator→auditor).

## 2. «Де межі результату?»

Чесно й прямо: **Conformance is not trust; consent is not safety.** Наші перевірки — **файлові, в браузері**, дзеркало file-level логіки Stage-1, а не повний нормативний прогон (його робить лише `check_site.mjs`). Що не стверджується: (а) реальний LLM-inference у демо — за замовчуванням детермінований `MOCK LLM` із бейджем, без ключа (чекер P2 лишається INFO, ми не заявляємо real-model PASS); (б) повний мультимережевий аудит — аналізується **перша оголошена мережа** із явним `meta.networks {declared, checked}`; (в) факти, які браузер не може встановити через CORS/таймаут/невідомі референси, лишаються **`UNVERIFIED`**, ніколи не стають PASS чи FAIL; (г) повний SSRF/DNS-rebinding захист — у браузерній моделі неможливий, є обмежене завантаження (5 МБ на відповідь, 40 запитів / 30 с на аудит, відмова очевидних приватних літералів, перевірка фінального URL після редиректу), без проксі й без обходу CORS. Кожен експорт несе `meta.notice` із цим обмеженням.

## 3. «Як відтворити?»

Локально за ~1 хвилину, $0, без акаунта й ключа (Node 22 для тестів):

```bash
git clone https://github.com/koztechie/agentic-site-observatory
cd agentic-site-observatory
python3 -m http.server 8099 --directory site   # → http://localhost:8099/
npm test                                        # 12 fixtures + safety + limits + component equivalence
```

У браузері: відкрити `http://localhost:8099/` → **Try the partner site →** → картки можливостей → **Call the partner site →** → перевірити payload на consent-картці → **Call partner** → відповідь із provenance → **Download report (JSON)**. Для офіційного конформного прогону (потрібен Chrome): `node conformance/check_site.mjs "https://koztechie.github.io/agentic-site-observatory/"` із закріпленого коміта `b33d11b` (детально — `docs/baseline/STAGE1-CHECKS.md`). Публічні адреси: основний сайт `https://koztechie.github.io/agentic-site-observatory/`, дзеркало `https://agentic-site-observatory.netlify.app/`, партнер `https://mp-guesthouse-partner.netlify.app/`, заявка `https://devpost.com/software/agentic-site-observatory`, відео `https://youtu.be/RJscw3dNKAA`.

## Фолбек і гігієна відповідей

Якщо питання про щось неперевірене (наприклад, реальний ключ/провайдер або повний Stage-1 у браузері): **«Не перевіряв із реальним ключем — перевірю й повідомлю»**, краще ніж вигадка або перетворення `UNVERIFIED` на PASS. Не публікувати ключі, ваучери, приватні дані й не обіцяти доступність чи результат поза зафіксованими фактами; після 18.01 нічого не вимикати (зобов'язання доступності під час судження).

**Джерела:** `docs/writeup-devpost.md`, `docs/devpost-description.md`, `docs/JUDGING-EVIDENCE.md`, `README.md` (*Why this is different*, *Limitations*, *Quick start*), `docs/baseline/STAGE1-CHECKS.md`, `components/report-format/SCHEMA.md`, `docs/RISKS.md`, `docs/SUBMISSION-CONFIRMED-2026-12-27.md`.
