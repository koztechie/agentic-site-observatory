# VIDEO-STORYBOARD — 9 frames, one page (stage 46)

Source of truth for speech timing: `DEMO-SCRIPT.md`. This is the frame-by-frame recording sheet. **Total 1:52 ≤ 1:55** (hard cap 2:00). English, own voice, browser screen only — **no music, no third-party logos/materials** (official rules: video must not include third-party trademarks or copyrighted music).

**Hook (stage 46):** «Агентні сайти вже є — але ніхто не може сказати, що вони реально відкривають» → **"Agentic sites already exist — but nobody can say what they actually expose."**

| # | Time | On screen | Say (English, ≈2.5 w/s) |
|---|---|---|---|
| 1 | **0:00–0:12** | **[Mandatory: live project in a browser]** First screen of `koztechie.github.io/agentic-site-observatory/` — empty state + «Try the partner site →» | «Agentic sites already exist — but nobody can say what they actually expose. Here's an instrument that shows those files — the manifest, the network, the capabilities — live.» (27 w) |
| 2 | **0:12–0:26** | Cursor to the URL field / example button | «A manifest declares capabilities — but not the full picture: what's callable, under what conditions, and what a cross-site call really sends. Watch a live run.» (26 w) |
| 3 | **0:26–0:36** | Click **«Try the partner site →»** → report streams in ~0.7 s: **12 checks · 12 passed**; point at the summary line (passed / failed / warned / unverified) | «One click — twelve checks stream live: twelve green. The summary splits every result: passed, failed, warned, unverified.» (17 w) |
| 4 | **0:36–0:47** | **[Mandatory: report with codes]** Status rows with `OBS-*` codes, green **PASS** with «If broken:» wording, a red FAIL row in the next frame's example | «Each row says what would break if it failed: PASS green, FAIL red, WARN amber, UNVERIFIED grey — what files alone can't prove. Observatory's own codes.» (26 w) |
| 5 | **0:47–0:58** | Capability cards: **owner, arguments (`request: string (required)`), effect — none declared — conditions**; 1-s gesture at **Download report (JSON)** | «These cards answer the integration question: who owns the tool, its arguments, its effect — undeclared here, honestly — and the conditions to call it.» (26 w) |
| 6 | **0:58–1:06** | Paste `koztechie.github.io/nonexistent-xyz/` → **«No agent files published»**: red **FAIL** + grey **UNVERIFIED** rows | «Same page, an address without agent files: FAIL and UNVERIFIED — shown honestly, not hidden.» (16 w) |
| 7 | **1:06–1:30** | **[Mandatory: consent card]** Back to the partner report → **«Call the partner site →»** → consent card (recipient, exact payload, effect, key routing) → pause → **Call partner** → raw answer with provenance `{origin, network, agent}` | «Now: what happens when you call it? The consent card shows the exact recipient, payload, effect and key routing — nothing is sent until I press Call. The answer is raw, with its provenance — site, network, agent. The model here is a deterministic mock — but the partner's network really loaded and ran in this browser.» (58 w) |
| 8 | **1:30–1:43** | **[Mandatory: «conformance ≠ trust»]** Hold on the report; the honesty banner «Conformance is not trust; consent is not safety» visible | «Every row is a consequence, every condition sits before the call, every consent is logged in the report. Conformance isn't trust; consent isn't safety — these are facts you can verify.» (30 w) |
| 9 | **1:43–1:52** | Wide view of the page | «The report format is open — take it and reuse it. Code, docs and the checker are in the description. Thanks!» (18 w) |

**Balance:** 244 w ≈ 98 s speech + machine ≈ 3 s (measured: analysis 686 ms, consent 190 ms, call → answer ~1.4 s) + pauses ≈ 11 s → **≈112 s = 1:52** ✓ (inside 1:45–1:55, margin to 2:00).

**Mandatory-frame checklist:** live project in browser (1–7, the whole video is the real site) · consent card (7) · report with codes (4) · conformance ≠ trust (8) ✓ — all four present.

**Fallback — 6 frames** (if recording runs long or a take goes wrong): merge **3+4+5 → one "report + cards" frame** and **8+9 → "conformance ≠ trust + close"** → frames: 1 hook · 2 problem · 3 report+codes+cards · 4 FAIL/UNVERIFIED example · 5 consent → call → provenance · 6 trust-phrase + close. Core loop and consent are never cut; if still long, cut frame 6's impact to one phrase: «Facts, not safety promises.»

**Hard rules (official video requirements):** < 2:00 · own voice, never AI · browser footage only · YouTube **Public** · no music · no third-party trademarks/copyrighted material.
