# Відповіді з форуму й FAQ 17.12 (пункт A2 плану, перевірено 27 грудня 2026)

Живі джерела прочитано браузером без авторизації 27.12.2026: три топіки Devpost Discussions і офіційний «Office Hour — Dec 17 — Summary FAQ» (`https://cognizant-agenticweb.devpost.com/updates/48335-office-hour-dec-17-summary-faq`). За правилом FAQ: якщо FAQ і Official Rules розходяться, пріоритет має Rules.

## Три топіки форуму

1. **[Is the demo video required to be public?](https://cognizant-agenticweb.devpost.com/forum_topics/46350-is-the-demo-video-required-to-be-public)** — питання від CookieFilled (≈3 год тому): чи достатньо unlisted замість Public? Відповіді менеджера на момент читання **0 comments**, тож офіційного роз'яснення немає; ми обрали найбезпечніший варіант — **Public** (`https://youtu.be/RJscw3dNKAA`), що задовольняє обидва трактування.
2. **[Can the demo video use a voiceover tool?](https://cognizant-agenticweb.devpost.com/forum_topics/46341-can-the-demo-video-use-a-voiceover-tool)** — Olivier Francon (MANAGER, ≈22 год тому): «I confirm a synthetic voice over is fine. You can explain the project with a voiceover. The project, i.e. the website itself, must not be an AI generated video.» Наша заявка жорсткіша за мінімум правил: **власний голос учасника**, English, живий браузер, 1:53 < 2:00, YouTube Public ✓.
3. **[$10 Otari invite already used — is a new invite available?](https://cognizant-agenticweb.devpost.com/forum_topics/46273-10-otari-invite-already-used-is-a-new-invite-available)** — Olivier Francon (MANAGER, 6 днів тому): «As far as I know there is no other Otari invite available at the moment, sorry!» Підтверджує рішення Етапу 56 та відповідь FAQ «Are there Otari credits left? No»: у нас кредитів не було й не буде, Otari-поля лишаємо порожніми, а P2 INFO (без ключа) чесно розкрито у writeup.

## Ключові відповіді FAQ 17.12 звірено з подачною заявкою

- **Перед подачею:** прогнати `node conformance/check_site.mjs <submit URL>`, перевірити `agent-manifest.json` на точному URL і тримати сайт живим 11–18 січня → у нас **PASS×3** на всіх трьох публічних endpoints, точний URL `https://koztechie.github.io/agentic-site-observatory/`, зобов'язання доступності до 18.01 і монітор `uptime.yml` ✓.
- **Найчастіша дискваліфікація:** відсутній `agent-manifest.json`; перевірка йде саме за поданим URL → маніфест на корені ✓.
- **Зовнішній MCP / окремий origin / власні partner-сайти:** не обов'язкові; локальні site actions зараховуються, свій partner із sample-даними не знижує оцінку → два агенти + grounded `website_analyze_site` і публічний partner на окремому origin ✓.
- **No-key режим:** допустимий, за умови що агентна мережа виконується, а відвідувач може ввести ключ → детермінований `MOCK LLM` із бейджем + опційний BYOK, `keyAskedAnywhere=false` ✓.
- **Ключі:** відвідувацький ключ іти прямо до провайдера, ніколи не на наш сервер; «Breaking this rule disqualifies the entry» → `keyInUrls=0`, жодного бекенду чи збору ключів ✓.
- **Відео:** реальний робочий сайт <2:00, English-озвучка або субтитри, можна монтувати/прискорювати → 113.081 s, англійська, власний голос, живий браузер ✓.
- **Can I fix bugs after submitting? / What are the criteria?:** баги після подачі дозволено правити (FAQ), 4 рівнозначні критерії, безпека й захист від ін'єкцій важать значно → наша жорсткіша внутрішня політика Етапу 61 (`docs/RISKS.md`) і 21/21 доказів у `docs/JUDGING-EVIDENCE.md` ✓.
- **Терміни:** дедлайн 11.01, судження 11–18.01, найраніше зняття сайту 18.01 → подано 27.12, нічого не вимикаємо до 18.01 ✓.
