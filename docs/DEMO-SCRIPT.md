# DEMO-SCRIPT — demo video scenario with timecodes (stages 44 + 7.4)

> Frame-by-frame recording sheet (9 frames, 6-frame fallback):
> [`VIDEO-STORYBOARD.md`](VIDEO-STORYBOARD.md) — canonical for the take.

**Status:** rehearsal done 2026-12-20; **production branches verified** 2026-12-21
(checklists 2.3 / 2.4 / 6.4). **Target duration: 1:45–1:55** (hard cap 2:00 —
Judges are not required to watch beyond two minutes).

**Language:** the recording is **in English** (official rule: all submission
materials in English; practically better than translating). All speech lines below
are English and word-counted at ≈2.5 words/s.

**Format:** screen recording of a real browser only — no mockups, no slides, no
music, no third-party logos or branded bumpers, **own voice — never AI narration**.

## Preparation — MAIN (production; no servers)

1. Fresh browser profile (incognito), window ≈1280 px, player will be checked at
   normal desktop size (text/statuses must stay readable full-screen).
2. Open **`https://koztechie.github.io/agentic-site-observatory/`**
   (spare for pauses: `https://agentic-site-observatory.netlify.app`).
3. Check first screen: **«Try the partner site →»** button, `no key` chip,
   **MOCK LLM** badge.

That is all — interface, analysis and partner work publicly, no keys, no accounts.

## Local fallback (if something public breaks — `docs/DEMO-FALLBACKS.md`)

```bash
# both clones side by side (once): agentic-web + agentic-site-observatory
cd agentic-site-observatory
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs site --port 8099
# partner (second terminal)
cd ../agentic-web
node skills/agentify-website/scripts/serve_site.mjs examples/guesthouse_agentified --port 8080
```

Open `http://localhost:8099/` — same UI; local URLs in `DEMO-URL.md` §B.
**No localhost appears in the main recording.**

## Timecodes — canonical: [`VIDEO-STORYBOARD.md`](VIDEO-STORYBOARD.md)

The 9-frame breakdown (screen + speech + timecodes, total **≈1:52**) lives in
the storyboard; speech lines and word counts are identical there. Frame 1 uses
the stage-46 hook («Agentic sites already exist — but nobody can say what they
actually expose.»); the core loop is frames 3–7.

**Balance:** speech ≈246 w ≈99 s + machine ≈3 s (measured) + pauses ≈10 s →
**≈112 s = 1:52** ✓ (inside 1:45–1:55, margin to 2:00).
Machine timings measured by CDP rehearsal: analysis **686 ms**, consent **190 ms**,
call → answer **1354 ms** (local) / ~0.7 s & ~1.4 s on production (checklist 2.4);
production branches of every step verified 2026-12-21.

## What is cut (and why)

- **Capability deep-dive, chat, settings panel, mirror walkthrough** — secondary
  screens; the **core loop (0:30–1:32) is never cut** for them.
- `URL 2/URL 3` local entries — not part of the main recording (fallback only).
- Export is a one-second gesture, no save-dialog waiting.

## Fallbacks (from the plan)

- Running long → cut **Impact** to one phrase: «Facts, not safety promises.» —
  and give the time back to the core loop.
- Never cut the core loop.
- Public broken → local fallback above + `docs/DEMO-FALLBACKS.md`
  (keyless mode stays the primary recording mode — stage 39).

## Recording & upload checklist (stages 46+ — participant actions)

1. **Own voice, English** — no AI-generated narration (official rule).
2. No music, third-party logos, branded bumpers, copyrighted material.
3. Browser screen only — no slides/mockups.
4. Watch the raw recording once at normal desktop player size: cursor, text and
   statuses must stay readable full-screen (1280 px source).
5. Render **< 2:00** (target 1:45–1:55), upload to YouTube as **Public**
   (not Unlisted/Private), open the URL **logged out** to confirm access.
6. Paste the YouTube URL into the Devpost submission form; re-watch the
   **uploaded** video end-to-end (not just the local file).
7. Materials in English (this script, writeup, screenshots).

## Verification so far

- **Production:** analysis 12/12 + 14 cards ✓ · FAIL/UNVERIFIED example ✓
  (checklist 2.3, P4) · consent → call → provenance ✓ (2.4, both prod origins) ·
  first screen (button/chip/badge) ✓ (6.1 screenshot).
- **Local rehearsal (CDP, fresh profile):** loading → DOM 291 ms → chat 693 ms →
  Analyze → report **686 ms** → Show failures **26 ms** → consent **190 ms**
  (all 4 fields) → Call → answer **1354 ms** (388 chars,
  `consentLog [allowed, completed]`) — **total 2996 ms, 0 exceptions**.
- `npm test` (**12 fixtures + safety/limits/equivalence checks**) before every take; sequence of frames = [`VIDEO-STORYBOARD.md`](VIDEO-STORYBOARD.md).