# Continuum — Design Spec

**Date:** 2026-06-09
**Challenge:** IBM SkillsBuild AI Builders Challenge — July theme "Reimagine Creative Industries with AI"
**Primary dev tool:** IBM Bob (required). Granite = AI brain (recommended).

## Problem
Writers (novelists, playwrights) lose track of continuity across a long work: a character speaks after they've exited the stage, a "three years later" that doesn't add up, someone acts on information they haven't learned yet. Catching these by hand is slow and error-prone. Born from the author's own pain writing school-play scripts and novels.

## Solution
**Continuum** — a continuity checker for writers. It reads your script or prose, builds a canonical timeline of who/what/when, and flags timeline & continuity contradictions in plain English. The human stays in control: every flag can be accepted, fixed, or dismissed.

## Selected theme
Reimagine Creative Industries with AI — AI as a creative *partner* that catches what the human misses, keeping the writer at the center.

## AI approach & architecture

### Shared data model (single source of truth)
All input (prose + scripts) normalizes into one structure. Every UI view is a view over this.
- **Beat** — atomic story moment in order: `{ id, unit (scene/chapter), order_index, summary, text_span }`.
- **Entity** — character/place/object: `{ id, name, aliases[] }`.
- **Fact** — assertion true at a beat: `{ entity_id, type, value, beat_id, text_span }`.
  Fact types: `presence`, `location`, `state`, `knowledge`, `attribute`, plus stage events `enter` / `exit`.

### Two ingest adapters (only two-headed part; both emit Beat/Entity/Fact)
- **Script adapter** — mostly deterministic parsing: SCENE headers, `CHARACTER:` cues, `(stage directions)`, ENTER/EXIT, `(O.S.)`/`(V.O.)` off-stage markers. Granite fills only narrative gaps ("she slips out" = exit).
- **Prose adapter** — Granite extracts beats + facts as schema-constrained JSON from each chapter.

### Contradiction engine (two tiers)
- **Rule checks** (deterministic, instant, reliable — power the live demo):
  - *Presence:* a character speaks/acts in a scene after `exit` with no intervening `enter`. (O.S./V.O. exempt.)
  - *Timeline:* fact `order_index` contradicts stated time markers.
  - *State:* a `state` fact followed by a later fact requiring its opposite.
- **Granite adjudication:** for rule-flagged suspicious cases, Granite confirms + writes the human-readable explanation shown on the contradiction card.

### Knowledge-state layer (P2)
Walk beats in order, accumulate each character's `knowledge` facts (only while present). Flag a beat where a character acts on knowledge not yet acquired.

## UI
- **Black canvas**; three floating cream cards with gaps (rounded corners, soft shadow).
- **Left card:** Editor (home) + Bible + Knowledge tabs.
- **Right card:** vertically-scrollable per-character widgets — dark "terminal chip" (name/emoji + status) — gap — timeline presence strip; inline fix buttons only on conflict.
- **Bottom card:** master timeline ribbon (the playhead = current scene, links all three) + Problems console tab.
- Shared **playhead** (current scene/cursor) keeps all three cards in sync.

## Tech stack
- Frontend: React + Vite.
- Backend: Node/Express — thin API: ingest, get-timeline, run-checks.
- AI: IBM Granite (extraction + adjudication).
- Dev: built in IBM Bob (VS Code); SkillsBuild "Troubleshoot with Bob" lab doubles as debugging on this repo.

## Build phases (each = a demoable checkpoint)
1. **Spine:** data model + script adapter (deterministic) + presence rule + three-card UI → Clara demo end-to-end.
2. **Prose:** Granite prose adapter + timeline rule → both mediums live.
3. **Wow:** visual timeline canvas polish + knowledge-state layer.
4. **Ship:** Bible export, Problems console, README, 3-min video.

## Out of scope (documented future work)
- "What-if" reordering (drag a scene, see what breaks) — beta/future.
- Audio/visual generation.

## How IBM Bob is used
Primary development tool: all implementation and commits done through IBM Bob in VS Code; AI-assisted debugging via Bob; required SkillsBuild Bob lab completed against this codebase.
