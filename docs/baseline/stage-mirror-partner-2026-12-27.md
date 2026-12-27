# Mirror і partner — перевірка актуальності (27 грудня 2026, після подачі)

Без змін коду (політика Етапу 61).

## Паритет sha256 (локальний `main` = GitHub Pages = Netlify-дзеркало)

| Файл | Скорочений sha256 | Статус |
|---|---|---|
| `agent-manifest.json` | `41f9a06dbfc4` | ✓ |
| `observatory.network.json` | `c5f7720ff45e` | ✓ |
| `checks.js` | `4ec2870d9508` | ✓ |
| `ui.js` | `dba05b113dd7` | ✓ |
| `fetcher.js` | `91b4934916d0` | ✓ |
| `site-actions.js` | `9c2dabd947ce` | ✓ |

## Партнер

`https://mp-guesthouse-partner.netlify.app/agent-manifest.json`: мережа `tidewhistle_guesthouse`, `front_man` `tidewhistle_assistant`, `allowed_peers` = `http://localhost:8099`, `https://koztechie.github.io`, `https://agentic-site-observatory.netlify.app`, нотатка «Calls only the partner sites in allowed_peers, after the visitor agrees.»

`check_partner.mjs` — три перевірки, усі `OK`:
- partner ← `https://koztechie.github.io`
- partner ← `https://agentic-site-observatory.netlify.app`
- наш observatory ← `https://mp-guesthouse-partner.netlify.app`
