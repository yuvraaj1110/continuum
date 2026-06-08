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

## Phase 2 — (queued, I'll fill prompts after Phase 1 verifies)
- Granite prose adapter
- Timeline rule
