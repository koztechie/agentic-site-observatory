# MODIFICATIONS — наші зміни у `site/runtime/` (копія upstream)

**Upstream:** browser runtime із spec-репо `cognizant-ai-labs/agentic-web`
(каталог `skills/agentify-website/runtime/`, ідентифікатор UI — `nsdeploy`),
**ліцензія Apache 2.0** (повний текст: `site/runtime/LICENSE.txt`).

**Політика:** копія тримається дослівною. Жодних фіч, рефакторингів чи
«покращень» — тільки мінімальні правки, потрібні для our UI/a11y, кожна з
коментарем у коді. Нові зміни = новий запис нижче.

## Чинні модифікації (усі — у файлі `ui.js`, 11 рядків різниці, етап 41)

| # | Місце | Що змінено | Чому |
|---|---|---|---|
| 1 | CSS `.ns-agents h3` → `.ns-agents h2` (рядок 153) | Селектор заголовка панелі агентів | Відповідає правці №2 |
| 2 | Рядок 449: `<h3>Agents working for you</h3>` → `<h2>` (+ коментар у коді) | Перший заголовок у `#app` став h2 | **A11y:** після `h1` сторінки h3 порушував послідовний порядок заголовків (Lighthouse `heading-order` FAIL → PASS) |
| 3 | Рядок 508: додано `aria-valuenow="34"` до `#ns-split` | Обов'язковий ARIA-атрибут для `role="separator"` | **A11y:** Lighthouse `aria-required-attr` FAIL → PASS |
| 4 | `setRail()` (рядки 752–754): синхронізація `aria-valuenow` у % | Значення оновлюється при перетягуванні й стрілках | **A11y:** значення не має застарівати |

**Як верифікувати повноту (і що решта — не чіпалася):**

```bash
diff -r site/runtime <clone-of-agentic-web>/skills/agentify-website/runtime
# (клон: git clone https://github.com/cognizant-ai-labs/agentic-web)
# очікуваний результат: лише "ui.js ... відрізняються", 11 рядків різниці
```

## Що НАВМИСНО не змінювалося в копії runtime

- `theme.primary` нашого маніфеста і хост-оверайд `--ns-muted` — **поза копією**
  (`agent-manifest.json`, `styles.css`): upstream-код лише читає змінні.
- Косметика/фічі — ні. Нова a11y/баг-правка в runtime = спершу фікс у нас,
  потім цей файл і `docs/ORIGINALITY.md`.

**Джерело доказу:** `git log site/runtime/ui.js` (правки закомічені в етапі 41,
коміт `Stage 41: ...`) + поточний `diff` вище.