# Bob Task Queue — Continuum

Workflow: paste each task's **PROMPT** block into IBM Bob, let Bob edit, then tell me the task number is done. I re-read the changed files and verify against tests. Don't paste anything back to me.

Status: ⬜ todo · 🔄 in Bob · ✅ verified

---

## Phase 1 — Spine (script adapter + presence rule)

### ✅ 1. Implement `parseScript()`  — verified, 7/7 green
**Files:** `src/script-adapter.js` · pass `tests/script-adapter.test.js`

> **PROMPT (paste into Bob):**
> In `src/script-adapter.js`, implement the `parseScript(text)` function so all tests in `tests/script-adapter.test.js` pass. Run `npm test` and iterate until the script-adapter tests are green. Requirements, from the test file and the stub comment:
> - Split into scenes on lines starting `SCENE` (each scene is one beat with an `id`, `unit`, `order_index`, `summary`, `text_span`).
> - A character cue line `NAME:` or `NAME (O.S.):` / `NAME (V.O.):` produces a `speak` fact for that entity; mark `offstage: true` when O.S. or V.O.
> - A parenthetical stage direction containing an enter/exit verb produces an `enter` or `exit` fact: handle `(NAME enters)`, `(ENTER NAME)`, `(NAME exits)`, `(EXIT NAME)`.
> - Names are case-insensitive: the same name in different casing maps to ONE entity (dedupe by uppercased name; keep `aliases`).
> - Return `{ entities, beats, facts }`. Each fact: `{ entity_id, type, beat_id, order_index, offstage?, text_span }`, ordered by `order_index` within a scene.
> Do not change the test file.

---

### ✅ 2. Implement `checkPresence()` — verified, 15/15 green
**Files:** `src/rules/presence.js` · pass `tests/presence.test.js`

> **PROMPT (paste into Bob):**
> In `src/rules/presence.js`, implement `checkPresence(timeline)` so all tests in `tests/presence.test.js` pass. Run `npm test` and iterate until green. Logic, from the test file and stub comment:
> - For each scene (beat), walk that scene's facts in `order_index` order, tracking whether each entity is currently on stage (`enter` → on, `exit` → off; entities start off-stage each scene).
> - When a `speak` fact occurs while the entity is off-stage AND the fact is not `offstage` (O.S./V.O. exempt), emit one contradiction: `{ rule: 'presence', entity_id, beat_id, message, text_span }` with a clear human-readable `message`.
> - Presence resets per scene. Multiple violations across scenes → multiple contradictions. Clean characters → none.
> Do not change the test file.

---

### ✅ 3. Verify full suite green — 15/15
> **PROMPT (paste into Bob):**
> Run `npm test`. Confirm all 15 tests pass (0 fail). If any fail, fix the implementation files (`src/script-adapter.js`, `src/rules/presence.js`) — not the tests — until green.

---

## Phase 2 — Prose + timeline (single batched paste)

### ✅ 4. Implement prose adapter + timeline rule — verified, 30/30 green
**Files:** `src/rules/timeline.js`, `src/prose-adapter.js`, `src/granite.js` · pass `tests/timeline.test.js`, `tests/prose-adapter.test.js`

> **PROMPT (paste into Bob):**
> Implement the following three files so the whole test suite passes. Run `npm test` yourself and iterate until ALL tests are green (should be 30 passing, 0 failing). Do not modify any test files. Each source file has a detailed comment block describing exactly what to do — follow it.
>
> 1. `src/rules/timeline.js` → `checkTimeline(timeline)`: read `timeline.beats`; sort by `order_index`; walk beats that have a numeric `chron` and are not `flashback`, tracking the max chron seen; if a beat's chron is less than that max, push `{ rule:'timeline', beat_id, message }` with a clear human-readable message. Null-chron beats are ignored but must not reset the running max. Equal chron is not a regression.
>
> 2. `src/prose-adapter.js` → `async parseProse(text, { extract } = {})`: call `extract(text)` (default it to `graniteExtract` imported from `./granite.js`) to get `{ units }`. Map each unit → one beat `{ id, unit:'chapter', order_index, summary, text_span:null, chron: unit.chron ?? null, flashback: !!unit.flashback }`. Dedupe entities case-insensitively by uppercased name (keep `aliases`). Map each unit fact → `{ entity_id, type, value?, offstage?, beat_id, order_index }` (order_index sequential within the unit). Return `{ entities, beats, facts }`.
>
> 3. `src/granite.js` → `async graniteExtract(text)`: call IBM Granite. Read API key/endpoint from environment variables (never hardcode secrets). Send `text` with a prompt that constrains Granite to return ONLY JSON matching the GraniteExtraction shape documented in `prose-adapter.js` (`{ units: [...] }`). Parse and return that JSON; throw on malformed output. This file is not covered by unit tests — just make it correct; I'll smoke-test it with a real chapter.
>
> When `npm test` shows 30 passing, stop.

---

### ✅ 5. Wire graniteExtract() to watsonx — code verified (live call blocked on watsonx account setup)
**File:** `src/granite.js` · uses env from `.env`

> **PROMPT (paste into Bob):**
> Implement `graniteExtract(text)` in `src/granite.js` to call IBM watsonx.ai. Read all config from `process.env` (never hardcode): `WATSONX_API_KEY`, `WATSONX_PROJECT_ID`, `WATSONX_URL`, `GRANITE_MODEL_ID`. Steps:
> 1. **Get an IAM token:** POST to `https://iam.cloud.ibm.com/identity/token` with `Content-Type: application/x-www-form-urlencoded` and body `grant_type=urn:ibm:params:oauth:grant-type:apikey&apikey=<WATSONX_API_KEY>`. Read `access_token` from the JSON response. Cache it in-memory until ~5 min before its `expires_in`.
> 2. **Call Granite:** POST to `${WATSONX_URL}/ml/v1/text/generation?version=2023-05-29` with header `Authorization: Bearer <access_token>` and JSON body:
>    ```json
>    { "model_id": "<GRANITE_MODEL_ID>", "project_id": "<WATSONX_PROJECT_ID>",
>      "input": "<PROMPT>", "parameters": { "decoding_method": "greedy", "max_new_tokens": 2000 } }
>    ```
> 3. **Prompt design:** instruct Granite to read the manuscript and return ONLY JSON matching this exact shape (no prose, no markdown fences):
>    ```
>    { "units": [ { "label": "...", "summary": "...", "chron": <number|null>, "flashback": <bool>,
>      "facts": [ { "entity": "NAME", "type": "presence|knowledge|state|enter|exit|speak", "value": "...", "offstage": false } ] } ] }
>    ```
>    `chron` = chronological year/day if stated, else null. Include a one-shot example in the prompt to anchor the format.
> 4. Parse `result.results[0].generated_text`, strip any stray ```` ```json ```` fences, `JSON.parse`, and return the object. Throw a clear error if parsing fails (include the raw text).
> 5. Add an npm script `"extract:demo": "node --env-file=.env scripts/extract-demo.js"` and a tiny `scripts/extract-demo.js` that imports `parseProse` + `graniteExtract`, runs them on a 2-paragraph sample with a deliberate timeline error, and prints the contradictions from `checkTimeline`. This is the live smoke test.
> Run `node --env-file=.env scripts/extract-demo.js` and confirm it prints a timeline contradiction. Unit tests must still pass (`npm test` = 30 green).

---

### ✅ 6. Add Ollama provider + switch — verified (pipeline ran via Ollama; granite3.3 downloading)
**File:** `src/granite.js` · env from `.env`

> **PROMPT (paste into Bob):**
> Refactor `src/granite.js` so `graniteExtract(text)` supports two providers, chosen by `process.env.GRANITE_PROVIDER` ('ollama' default, or 'watsonx'). Keep the existing watsonx code path; add an Ollama path. Do not change the function signature or the returned shape (`{ units: [...] }`), and do not change the prompt/JSON-schema logic — share one prompt-builder + one JSON-parse/clean helper between both providers.
>
> Ollama path:
> - Read `OLLAMA_URL` (default `http://localhost:11434`) and `OLLAMA_MODEL` (default `granite3.3`).
> - POST to `${OLLAMA_URL}/api/generate` with JSON body `{ "model": OLLAMA_MODEL, "prompt": <PROMPT>, "stream": false, "format": "json", "options": { "temperature": 0 } }`.
> - The response JSON has the model output in the `response` field. Strip any ```` ```json ```` fences, `JSON.parse`, return the `{ units }` object. Throw a clear error (including raw text) if parsing fails.
>
> Refactor so `graniteExtract` dispatches: if provider is 'ollama' call the Ollama path, else the watsonx path. Both must return the identical shape so `parseProse` is unaffected.
> Then run `node --env-file=.env scripts/extract-demo.js`. With Ollama running and the granite model pulled, it should print the extracted timeline and run the timeline check without errors. Unit tests must still pass (`npm test` = 30 green).

---

## Phase 3 — Knowledge-state, API, UI

### ✅ 7. Implement `checkKnowledge()` — verified, 38/38 green
**File:** `src/rules/knowledge.js` · pass `tests/knowledge.test.js`

> **PROMPT (paste into Bob):**
> In `src/rules/knowledge.js`, implement `checkKnowledge(timeline)` so all tests in `tests/knowledge.test.js` pass. Run `npm test` and iterate until green. Logic (also in the stub comment):
> - Consider only facts with `type === 'knowledge'`; they have `mode` ('learn' or 'use') and a `value` (info key).
> - Process them in GLOBAL order: sort by the fact's beat's `order_index` (look up the beat in `timeline.beats`), then by the fact's own `order_index`.
> - Maintain a per-entity Set of known values. On `mode:'learn'`, add the value to that entity's set. On `mode:'use'`, if that entity's set does NOT contain the value, push `{ rule:'knowledge', entity_id, beat_id, value, message }` with a clear human-readable message.
> - Knowledge is per-entity (one entity learning does not grant it to another). Each premature use is its own contradiction.
> Do not change the test file. Target: 38 tests passing total.
---

### ✅ 8. Orchestrator analyze() + Express API — verified, 44/44 + live API
**Files:** `src/analyze.js`, `src/server.js` · pass `tests/analyze.test.js`

> **PROMPT (paste into Bob):**
> Implement two files. Run `npm test` until all tests pass (44 total).
> 1. `src/analyze.js` → `async analyze(text, { mode = 'script', extract } = {})`: if mode is 'script' build the timeline with `parseScript(text)` (from `./script-adapter.js`); if 'prose' use `await parseProse(text, { extract })` (from `./prose-adapter.js`). Run `checkPresence`, `checkTimeline`, `checkKnowledge` (from `./rules/*.js`) over the timeline and concatenate their arrays into one `contradictions` list. Return `{ timeline, contradictions }`.
> 2. `src/server.js` → Express app: `POST /api/analyze` (body `{ text, mode }`) returns `{ timeline, contradictions }` via `analyze`; 400 if `text` missing; 500 `{ error }` on failure. `GET /api/health` → `{ ok: true }`. Enable JSON parsing + permissive CORS for local dev. Export the app and only `app.listen(process.env.PORT || 3001)` when run directly. Add `express` and `cors` to package.json deps and an npm script `"serve": "node --env-file=.env src/server.js"`.
> Do not change test files.

---

### ✅ 8b. Thread knowledge mode — verified, 54/54 (extraction quality needs tuning, see 8c)
**Files:** `src/prose-adapter.js`, `src/granite.js` (prompt) · must keep all tests green

> **PROMPT (paste into Bob):**
> Make the knowledge-state rule actually trigger from Granite extraction.
> 1. In `src/prose-adapter.js`, when mapping a unit fact to an output fact, also copy a `mode` field if present (`{ entity_id, type, value?, offstage?, mode?, beat_id, order_index }`).
> 2. In `src/granite.js` `buildPrompt`, extend the JSON schema + one-shot example so a `knowledge` fact may include `"mode": "learn" | "use"` (learn = the character acquires the info; use = the character acts on/references it). Instruct Granite to set mode on knowledge facts.
> Run `npm test` — all existing tests must still pass (no test changes). This is a prompt/mapping change only.

---

## Phase 3 (cont.) — The UI

### ✅ 9a. View-model + scaffold + static UI — verified, 54/54 + screenshot
**Files:** `src/view-model.js`, new `web/` Vite React app · pass `tests/view-model.test.js`

> **PROMPT (paste into Bob):**
> Two parts.
>
> PART 1 — implement `src/view-model.js` `buildBoard(timeline, contradictions = [])` so `tests/view-model.test.js` passes (run `npm test`, target 54 green). Follow the stub comment exactly: build `beats` (in order_index order, label = summary||unit||id, hasProblem if any contradiction has that beat_id); `characters` (one per entity; per-beat cell state = 'conflict' if a contradiction matches entity_id+beat_id, else 'present' if the entity has an 'enter'/'speak'/'presence' fact in that beat, else 'absent'; status='conflict' if any contradiction references the entity; contradictions = those referencing it); `problems` = the contradictions array. Pure function. Do not change the test file.
>
> PART 2 — scaffold a Vite + React app in `web/` (`npm create vite@latest web -- --template react`, then `npm install` inside web). Build the STATIC three-card layout using `buildBoard` on a hard-coded sample timeline (use the Clara script example). No backend yet. Theme = "restrained Grimoire", exact tokens:
> - Background: `radial-gradient(120% 90% at 50% 0%, #0b2222 0%, #050a0c 55%, #000 100%)`, full-viewport, no scroll on the shell.
> - Cards: `background:rgba(6,16,18,.7)`, `border:1px solid #38e0e0`, `border-radius:14px`, `box-shadow:0 0 14px rgba(56,224,224,.35), inset 0 0 22px rgba(56,224,224,.05)`, gaps of 14px between cards so the dark background shows through.
> - Fonts (add to web/index.html): Cinzel (headings/section labels), EB Garamond (italic flavor text), system ui-monospace for the character terminal-chips.
> - Colors: cyan `#38e0e0` = frames/structure & primary actions; mint `#2dd4a7` = consistent; gold `#e0b43c` = playhead; red `#ff2d4a` = contradiction ONLY. Muted text `#7fb8b3`, body text `#cde8e5`.
> - Layout: top row = LEFT editor card (flex 0 0 40%, tabs: Manuscript · Bible · Knowledge) + RIGHT characters card (scrollable list). Bottom = timeline ribbon card (tabs: Timeline · Problems with a red count badge). Masthead above: "Continuum" in Cinzel with cyan text-glow + italic tagline.
> - CharacterWidget: a mono "terminal chip" (fixed ~96px: status header bar [red '⚠ CONFLICT' or mint '✓ CONSISTENT'] + the character name/emoji) — gap — the presence strip (one cell per beat: mint border+tint if present, faint if absent, red glow if conflict) + on conflict show the message (EB Garamond italic) and three buttons (Jump / Add re-entry / Dismiss) styled as cyan/again-muted outlines.
> - Timeline ribbon: one segment per beat; the current beat (playhead) gets gold border+glow.
> Add npm scripts to the ROOT package.json: `"web": "npm --prefix web run dev"`, `"web:build": "npm --prefix web run build"`. Make `web/src/lib/buildBoard` re-use logic by importing from the root `src/view-model.js` (copy or symlink the function into web/src if cross-package import is painful — keep ONE source of truth, note which). Run `npm test` (54 green) and `npm run web` and confirm it renders without console errors.

---

### ✅ 9b. Wire UI to live API + interactions — verified end-to-end + screenshot
**Files:** `web/` · depends on 9a + the Express API (task 8)

> **PROMPT (paste into Bob):**
> Make the UI live. In `web/`:
> - Add a manuscript `<textarea>` in the editor card and a Script/Prose mode toggle. On "Analyze" (and debounced on edit), POST to `http://localhost:3001/api/analyze` with `{ text, mode }`, then run `buildBoard(timeline, contradictions)` and render the real board.
> - Playhead: clicking a timeline segment, OR a character's cell, sets the current beat; highlight that beat across the ribbon and the character strips (gold). Clicking a conflict cell or its "Jump" button selects that beat and scrolls the editor to the cell's `text_span` if present.
> - Problems tab: list every contradiction (rule icon + message); clicking one selects its beat and the offending character.
> - Loading + error states (the Granite/prose path can take a few seconds). Keep all theme tokens from 9a.
> - Add a Vite dev proxy or use the full URL; ensure CORS works against the task-8 server. Confirm end-to-end: paste the Clara script in Script mode → the right card shows Clara as CONFLICT with the red S3 cell, Problems shows 1. Run `npm run serve` (API) and `npm run web` together to verify.

---

### ✅ 8c. Sharpen learn/use prompt — verified, 54/54 + live Granite now labels correctly

---

## Phase 4 — Submission

### ⬜ 10. Story-bible export (buildBible + UI download)
**Files:** `src/bible.js`, `web/` · pass `tests/bible.test.js`

> **PROMPT (paste into Bob):**
> Two parts.
> PART 1 — implement `src/bible.js` `buildBible(timeline, contradictions = [], opts = {})` returning a Markdown string, so `tests/bible.test.js` passes (run `npm test`, target 63 green). Follow the stub comment exactly: a `# <title>` heading (opts.title || 'Story Bible'); a `## Characters` section (per entity: name, the beat labels where it has an 'enter'/'speak'/'presence' fact, and its known info from deduped 'knowledge' fact values); a `## Timeline` section (beats in order_index order as a numbered list "N. <label> — <chron or 'time n/a'>" with "(flashback)" where flashback is true); a `## Continuity Issues` section (one bullet per contradiction message, or "No continuity issues detected." when empty). Pure + deterministic. Do not change the test file.
> PART 2 — in `web/`, add an "Export Bible" button (cyan outline, in the editor card header or near Analyze). On click, call `buildBible(timeline, contradictions, { title })` with the current analysis result and trigger a browser download of a `.md` file (e.g. `story-bible.md`) via a Blob. Reuse the single source of truth in `src/bible.js` (import it like the app imports buildBoard). Keep the Grimoire theme tokens. Verify: run `npm run serve` + `npm run web`, analyze the sample, click Export Bible, confirm a readable Markdown file downloads.

---

## Phase 4 (cont.) — Polish

### ✅ 11. Use character name in knowledge contradiction messages
**Files:** `src/rules/knowledge.js` · 1 new failing test in `tests/knowledge.test.js`

> **PROMPT (paste into Bob):**
> In `src/rules/knowledge.js`, fix `checkKnowledge(timeline)` so contradiction messages use the character's `name` (from `timeline.entities`) instead of the raw `entity_id`. Look up the entity the same way `checkPresence` already does. New test in `tests/knowledge.test.js` uses a timeline where `entity_id = 'entity_1'` and `name = 'MARA'`; it checks that the message matches `/MARA/` and does NOT match `/entity_1/`. Run `npm test` until all 65 tests pass (0 fail). Do not change any test files.

---

### ✅ 12. Fix presence false-positive — scene-open speak should not fire
**Files:** `src/rules/presence.js` · 1 new failing test in `tests/presence.test.js`

> **PROMPT (paste into Bob):**
> In `src/rules/presence.js`, fix `checkPresence(timeline)` so a character speaking at the START of a scene (no prior ENTER) is NOT flagged as off-stage. The rule should only fire when a character speaks AFTER an explicit EXIT with no intervening ENTER. Change: initialize `presenceMap[entityId]` to `true` (implicitly present) instead of `false` when first seen. All existing tests must still pass: EXIT-then-speak is still a contradiction; OFF-STAGE (O.S./V.O.) lines are still exempt. Run `npm test` until all 65 tests pass (0 fail). Do not change any test files.

---

### ✅ 13. Remove the three dead-end UI buttons (done directly, not via Bob — protects sprite avatars)
**Files:** `web/src/App.jsx`

> **PROMPT (paste into Bob):**
> In `web/src/App.jsx`, remove three unfinished UI elements that currently dead-end (they say "coming soon" or are permanently disabled):
> 1. The **"Bible"** tab button in the editor card header (shows `activeEditorTab === 'bible'` → `"Story bible coming soon..."`).
> 2. The **"Knowledge"** tab button in the editor card header (shows `activeEditorTab === 'knowledge'` → `"Knowledge tracking coming soon..."`).
> 3. The **"Add re-entry"** conflict action button (always `disabled`).
> Remove the buttons themselves AND their corresponding conditional renders. The "Manuscript" tab no longer needs to be a tab since it's the only tab — replace the tab row in the editor header with just the mode toggle (Script/Prose) and Analyze button, which are already in the editor toolbar below. Keep everything else (Export Bible, Jump, Dismiss, Timeline, Problems tabs) unchanged. Run `npm run web` and confirm no console errors.

---

## Phase 5 — Knowledge Graph (spec: docs/superpowers/specs/2026-07-01-knowledge-graph-design.md)

### ✅ 14. Implement `buildGraph()` (graph data model)
**Files:** `src/graph-model.js` · pass `tests/graph-model.test.js`

> **PROMPT (paste into Bob):**
> In `src/graph-model.js`, implement the pure function `buildGraph(timeline, contradictions = [])` so all tests in `tests/graph-model.test.js` pass. Run `npm test` and iterate until green (target: all tests pass, 0 fail). Follow the stub comment exactly:
> - Build one node per entity `{ id: entity.id, kind: 'character', label: entity.name, degree, violation }` and one node per beat `{ id: beat.id, kind: 'event', label: beat.summary || beat.unit || beat.id, degree, violation }`.
> - Build one link per (entity, beat) pair where that entity has ANY fact in that beat: `{ source: entity.id, target: beat.id, violation }`. Dedupe — multiple facts for the same entity+beat produce exactly ONE link.
> - `degree` on a node = the number of links touching it.
> - A node's `violation` is `true` if any contradiction references it (`contradiction.entity_id === node.id` OR `contradiction.beat_id === node.id`), else `false`.
> - A link's `violation` is `true` if a contradiction references BOTH ends (`contradiction.entity_id === source && contradiction.beat_id === target`), else `false`.
> - Pure and deterministic; no I/O. Do not change the test file.
