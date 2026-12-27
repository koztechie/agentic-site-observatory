# INBOUND-BRIDGE-B2 — інструкція відкриття Observatory для вхідних викликів (не виконувалось)

**Статус на 27.12.2026:** **НЕ виконувано свідомо.** Заявку подано 27.12; політика Етапу 61 (`docs/RISKS.md`) забороняє змінювати `site/**`, конфіг і хости після подачі, винятки лише (а) падіння сайту або (б) критичний баг, який бачать судді. B2 — це **нова функція**, а не баг винятку (а)/(б), і вона змінює поведінку конкурсної версії під час судження. Тому пункт закрито як відкладений, без редеплою.

**Коли виконувати:** лише якщо автор **явно знімає freeze Етапу 61** (письмове рішення з фіксацією в `docs/RISKS.md` і `docs/DAILY.md`), до **04.01.2027** (stop-loss B2) або після завершення судження 18.01.2027. Вихідну політику (`allowed_peers`, consent-картка перед контактом із партнером) **не чіпати**.

## Кроки (онлайн, $0, без нових сервісів)

1. **Зафіксувати дозвіл** у `docs/RISKS.md` (дата, причина, хто дозволив) і зробити гілку з поточного `main`; не міняти форму Devpost після 11.01.
2. **Read-only bridge у `site/site-actions.js`:** на діях `get_observatory_state` (рядок ~28) і `analyze_site` (рядок ~67) додати `availability: "bridge"` і `callerOrigins: ["*"]`. Лише ці дві — жодних `effect: "write"`/`"irreversible"` і жодних змін у `allowed_peers` чи `peer_policy`. Для bridge-викликів у браузері дотриматися шаблону `<out>/bridge/bridge-actions.js` і `templates/bridge/write-window.js` із `agentic-web` (реєстрація дій, hidden frame для read, перевірка `callerOrigins` поточного origin).
3. **10-рядковий сніпет для стороннього сайту** (додати в README):
   ```js
   // Caller-side snippet: read-only calls into Agentic Site Observatory
   const man = await fetch("https://koztechie.github.io/agentic-site-observatory/agent-manifest.json").then(r => r.json());
   // Use the published bridge/action-bridge.html and the declared read actions:
   // get_observatory_state(), analyze_site({ url: "https://example.com/" })
   // The bridge checks callerOrigins === "*" and runs each read in a hidden frame.
   // No visitor keys, no writes, no third-party backend required.
   ```
4. **Друга сторінка-джерело, що реально викликає:** створити окремий публічний callsite (наприклад, статичний підкаталог на Netlify з власним `agent-manifest.json`, що імпортує/network-посилається на Observatory), і в чистому браузері виконати реальний вхідний виклик → зафіксувати provenance у `docs/baseline/` логом і скріншотом. Не додавати цей callsite до `allowed_peers` Observatory (вхідна політика лишається `"*"` для read-only, вихідна — закрита).
5. **Обов'язковий шлюз перед пушем (повторення Етапу 54/61):**
   ```bash
   npm test
   cd /mnt/data/05_Хакатони/agentic-web
   node conformance/check_site.mjs "https://koztechie.github.io/agentic-site-observatory/"
   node skills/agentify-website/scripts/check_partner.mjs "https://mp-guesthouse-partner.netlify.app/tidewhistle_guesthouse" --origin "https://koztechie.github.io"
   ```
   Очікувано: `npm test` ✓, **`Result: PASS`, 0 FAIL/WARN**, `check_partner OK`, 0 console-помилок у чистому профілі, 12/12 на прикладі, consent→виклик→600 chars.
6. **Деплой обох хостів** (`docs/DEPLOY.md`: Netlify + GitHub Actions), потім перевірка **sha256-паритету 6/6** між локальним `main`, gh.io і Netlify (`docs/baseline/stage-mirror-partner-2026-12-27.md` як зразок) і повторний `check_site` на всіх трьох endpoints.
7. **Відкат (якщо будь-який крок FAIL):** `git revert <commit>`, редеплой обох хостів, повторити `check_site` PASS/0 FAIL, записати інцидент у `docs/DAILY.md` і `docs/RISKS.md`. Ніколи не лишати зламаний прод у період судження.
