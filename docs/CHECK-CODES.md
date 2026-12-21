# CHECK-CODES — повна таблиця кодів `check_site.mjs` з реальними прогонами

Джерело значень: `agentic-web/conformance/README.md` § «What it checks» (коміт `b33d11b`, див. `SPEC-COMMIT.txt`).
Реальні прогони: 2026-12-19, три приклади spec-репо, повні логи в `docs/baseline/`.
Легенда: ✓ = PASS · ⚠ = WARN · ℹ = INFO (не блокує) · ✗ = FAIL (блокує).

**Документ має дві частини:** **A** — офіційні коди upstream-чекера (28, джерело —
`conformance/README.md` @ `b33d11b`); **B** — власні коди Observatory (`OBS-*`).
Частину B ніколи не плутати з A: див. також `sourceRuleId` у кожному чеку звіту.

## Як запускати локально (перевірено 2026-12-19)

```bash
# 1) сервер із CORS (без нього чекер не дасть M2/N2/P*):
node skills/agentify-website/scripts/serve_site.mjs <папка-сайту> --port 8083 &
# 2) чекер проти URL (не папки!):
node conformance/check_site.mjs --local-site http://localhost:8083/
```

Ключові факти поведінки чекера:
1. **Чекер приймає URL, а не папку** — локально обов'язковий `serve_site.mjs` (він віддає CORS).
2. **Локальна збірка потребує `--local-site`** — без нього P1 FAIL («адреса недоступна відвідувачам»).
3. **Без LLM-ключа: Result: PASS** з INFO (P2), що реальний model-запит пропущено — наш Otari-free стан легальний для чекера.
4. **http на loopback → лише WARN (S2)**, не FAIL; на проді (https) S2 буде PASS.
5. **Один агент приймається** (INFO в N5) — але Profile 0.3 очікує двох для найкращого демо (наш coordinator + auditor, етапи 11–12, 21–22).
6. На проді (етапи 37/54) запуск **без** `--local-site` і **з** https — тоді S2/P1 вимагатимуть публічний URL і живий LLM-шлях (ризик R2, фолбек: free-ключ OpenRouter або `--files-only`).

## Частина A — Офіційні коди upstream (`check_site.mjs`): 28 кодів і результати прогонів

| Код | Що означає | Що/який файл перевіряє | pizza | guest | harbor |
|---|---|---|---|---|---|
| S1 `site.url` | URL веде на `agent-manifest.json` | вхідний URL | ✓ | ✓ | ✓ |
| S2 `site.https` | https (loopback http = WARN) | протокол URL | ⚠ | ⚠ | ⚠ |
| M1 `manifest.read` | маніфест — JSON-об'єкт | `agent-manifest.json` | ✓ | ✓ | ✓ |
| M2 `manifest.cors` | чужий origin читає маніфест (`ACAO: *`) | `agent-manifest.json` | ✓ | ✓ | ✓ |
| M3 `manifest.networks` | `name`+`front_man`+`hocon` непорожні, без дублів | `agent-manifest.json` | ✓ | ✓ | ✓ |
| M4 `manifest.router` | є шлях запуску мережі на моделі (router/BYOK) | `agent-manifest.json` → `llm_router` | ✓ | ✓ | ✓ |
| M5 `manifest.peer_policy` | `allowed_peers` або `peer_policy` | `agent-manifest.json` | ✓ | ✓ | ✓ |
| L1 `links.read` | `links.json` валідний (якщо є) | `links.json` | ✓ | ✓ | ✓ |
| N1 `network.read` | `hocon` → 200, https | файл мережі | ✓ | ✓ | ✓ |
| N2 `network.cors` | мережа читабельна з чужого origin | файл мережі | ✓ | ✓ | ✓ |
| N3 `network.parse` | JSON/HOCON об'єкт (ліміт 10 с/256 МБ) | файл мережі | ✓ | ✓ | ✓ |
| N4 `network.data_only` | без `${...}` і локальних шляхів | файл мережі | ✓ | ✓ | ✓ |
| N5 `network.agents` | ≥ 1 агент, унікальні `name` | файл мережі | ✓ | ✓ | ✓ |
| N6 `network.front_agent` | `front_man` — агент мережі | мережа + маніфест | ✓ | ✓ | ✓ |
| N7 `network.model` | ≥ 1 агент з `instructions` | файл мережі | ✓ | ✓ | ✓ |
| N8 `network.references` | кожен `tools`-запис знаходиться | файл мережі | ✓ | ✓ | ✓ |
| N9 `network.peers` | URL партнерів https + назва мережі в кінці | файл мережі | ✓ | ✓ | ✓ |
| N10 `network.grounded` | є grounded capability (MCP/action/coded) | мережа + маніфест | ✓ | ✓ | ✓ |
| N11 `network.private_context` | `sly_data` називає конкретні поля | файл мережі | ✓ | ✓ | ✓ |
| N12 `network.coded_tools` | coded tools із `coded_tools.bundle` | мережа + маніфест | ✓ | ✓ | ✓ |
| F1 `files.secrets` | жодного API-ключа | усі публічні файли | ✓ | ✓ | ✓ |
| R1 `runtime.reference` | reference runtime завантажує й стартує з front man (не правило spec) | мережа | ✓ | ✓ | ✓ |
| P1 `page.runs` | сторінка робить model-запит з інструкціями агента і використовує відповідь | сторінка сайту | ✓ | ✓ | ✓ |
| P2 `page.model` | реальна модель приймає запит (без ключа — INFO, пропуск) | сторінка → роутер | ℹ | ℹ | ℹ |
| P3 `page.grounded` | агент викликає можливість сторінки й отримує відповідь | сторінка | ✓ | ✓ | ✓ |
| P4 `page.asks` | irreversible-дія питає; після «ні» — нічого не виконується | сторінка | ✓ | ✓ | ⚠ |
| P5 `page.partner` | згода перед контактом партнера | сторінка | ✓ | ✓ | ✓ |
| P6 `page.key` | ключ чекера йде лише до роутера; наших ключів у скриптах немає | сторінка | ✓ | ✓ | ✓ |

**Результат усіх трьох прогонів: `Result: PASS`** (exit 0). Повні логи: `docs/baseline/stage1-{pizza,guesthouse,harbor}.txt`.

## Що це означає для нашого проєкту

- Еталон PASS відтворюваний локально за ~3 хв на сайт — це і є наш цільовий результат на етапах 12/37/54.
- Наші два агенти + internal call закривають INFO в N5 («один агент»), якого мають приклади.
- P4 harbor WARN (приклад: попередження про згоду) — приклад того, що WARN не блокує, але ми цілимося в ✓ (consent card, етап 31).
- Секція G чек-листа (`CONFORMANCE-CHECKLIST.md`) — коротка версія; цей файл — повна з реальними результатами.

---

## `check_partner.mjs` — як міряється сумісність двох мереж (етап 9, 2026-12-19)

Реальні прогони в обидва напрями (обидва `OK`, exit 0): логи `docs/baseline/partner-{guesthouse-by-harbor,harbor-by-guesthouse}.txt`.

```bash
# обидва сайти мають бути запущені (serve_site.mjs, два порти):
node skills/agentify-website/scripts/check_partner.mjs <URL-мережі-партнера> --origin <origin-викликача>
```

**Що він перевіряє (з логів — щоразу 7 файлів, кожен має відповісти 200 і бути CORS-читабельним з origin викликача):**
1. `agent-manifest.json` партнера
2. `<name>.network.json` — мережа парситься і проходить валідацію
3. `links.json` (якщо є)
4. `bridge/action-bridge.html` + 5. `runtime/action-bridge.js` — action-bridge вантажиться
6. `bridge/agent-manifest.json` + 7. `bridge/bridge-actions.js` — що саме партнер публікує для інших сайтів

**Що він видає (аналіз, а не лише PASS/FAIL):**
- **Що може досягти мережа партнера** у браузері відвідувача викликача: які website-actions ділить bridge (умова: `callerOrigins` містить origin викликача або `"*"`, дія є в `actions.agentTools` і перелічена в `tools` агента), моделі й `max_steps` агентів, прив'язки `links.json`, партнери партнера (з позначкою «asks the visitor first»)
- **Блок «Add to this site»** — готові інструкції підключення: `allowed_peers` (origin партнера), `tools` викликача (URL мережі), `link_labels`, ім'я тула для моделі
- **Вердикт:** `OK: <мережа> can be called from <origin>` або перелік проблем

**Ключові умови/обмеження (для етапів 30–33):**
- Партнер має бути **живим** (публічні файли читаються в реальному часі) — наш фолбек: локальний другий порт або власна копія (R5)
- **Origin-зв'язок двосторонній:** викликач має бути в `allowed_peers` партнера, а партнера — у `allowed_peers` викликача; bridge ділиться діями лише зі своїми `callerOrigins`
- URL мережі = база сайту + назва мережі (без `.json` у кінці)
- Локально http/loopback дозволений; у проді — https (N9/S2)
- Дії читаються у hidden frame на **походженні партнера**; записуються через його вікно — це і є механіка майбутнього крос-сайт виклику (етап 30)

## Частина B — Наші власні перевірки Observatory (`OBS-*`, етап 3.2) — це НЕ офіційні коди

Вище — таблиця **офіційного** `check_site.mjs`. Нижче — **власний діагностичний шар**
`site/checks.js`: його коди живуть у власному namespace **`OBS-*`** і ніколи не
видаються за результати офіційного чекера (банер звіту + SCHEMA 1.1). Поле
`sourceRuleId`/`sourceSection` кожного чека посилається на офіційне правило
(upstream `conformance/README.md` @ `specCommit`, див. `SPEC-COMMIT.txt`) або `null`,
якщо відповідника немає. `OBS-*` також є у відповідях агента й експорті звіту.

| Наш код | Наш id | Official rule (sourceRuleId) | Нормативний пункт (sourceSection) |
|---|---|---|---|
| OBS-S1 | `site.https` | S2 | §3.2, §3.3 |
| OBS-M1 | `manifest.missing` | M1 | §3.3 |
| OBS-M2 | `manifest.cors` | M2 | §3.2, §3.3 |
| OBS-M3 | `manifest.invalid` | M3 | §3.3 |
| OBS-N1 | `network.parse` | N3 | §2, §3.3 |
| OBS-N2 | `network.todo` | — none | — |
| OBS-N3 | `network.data_only` | N4 | §2, §2.2 |
| OBS-N4 | `network.grounded` | N10 | §6 |
| OBS-N5 | `network.peers` | N9 | §3.2 |
| OBS-B1 | `bridge.missing` | — none | — |
| OBS-F1 | `files.secrets` | F1 | §4 |
| OBS-R1 | `runtime.absent` | R1 (не правило специфікації) | — |

**Раніше (до етапу 3.2) ці самі перевірки використовували короткі коди S1/M1/N1…,
що перетиналися з офіційними — це була двозначність; тепер вона усунута.**
Історичні логи/дописи того періоду не переписуються (це датовані записи).

**Готовий рядок для writeup (етап 51):**

> Observatory's report uses its own `OBS-*` check codes — a separate diagnostic
> layer, not relabeled official results. Every check carries `sourceRuleId` and
> `sourceSection` pointing at the official rule it mirrors (upstream commit
> `b33d11b`), or `null` where no official counterpart exists; official
> conformance output is only ever `check_site.mjs`'s.
