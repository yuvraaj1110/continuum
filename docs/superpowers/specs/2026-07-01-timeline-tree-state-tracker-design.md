# Continuum — Timeline Tree + State Tracker — Design Spec

**Date:** 2026-07-01
**Status:** Approved (design), pending spec review
**Sequence:** Feature **T** of the roadmap **T → P → B → E**
(P = persistence, B = catch-up briefing + continuity context pack, E = episodic/series).
This spec covers T only. Full roadmap: `2026-07-01-roadmap.md`.

## Overview

Two coupled pieces:

1. **State tracker** — a new continuity detector for *physical / attribute continuity over
   chronological time*: a character loses a finger in a 1985 flashback but has an intact hand
   in a 2010 scene; the vase shatters in ch2 but sits whole on the shelf in ch6; a scar,
   a tattoo, a death. None of the existing three rules (presence, timeline, knowledge) can see
   these — this adds the fourth rule.

2. **Timeline tree** — a visualization: a vertical **trunk** = the main present-day
   chronology; **branches** = out-of-order events, past (flashback) to one side and future
   (flash-forward) to the other; a branch/node renders **red** when any contradiction
   (including the new state rule) references it.

## Goals

- Catch impossible physical/object state reversals across a story's chronology.
- Give writers a chronological "tree of the story" that makes flashback/future structure legible.
- Colour every continuity violation (all four rules) onto the tree.
- Work for novels **and** episodic scripts (episode-aware data model — see below).

## Non-goals

- Deterministically *guessing* which changes are permanent — Granite supplies that (`permanent`
  flag at extraction time). The rule stays deterministic given the flag.
- Editing the story from the tree. Read-only view.
- Full episodic ingest (that is feature **E**) — here we only make the model *episode-aware* so E
  is a small addition later.

## Data model changes

### New fact type: `state`

```
{ entity_id, type: 'state', attribute, value, permanent?, beat_id, order_index }
```

- `attribute` — the thing being described, e.g. `"left ring finger"`, `"the vase"`, `"scar"`.
- `value` — its state, e.g. `"missing"`, `"intact"`, `"shattered"`.
- `permanent` — boolean; `true` when the change cannot naturally reverse (amputation, death,
  a permanent scar). Granite sets this during extraction. Defaults `false`.

### Beats become episode-aware (thread-through only)

Beats gain optional `episode` and `season` fields (string/number). Absent → treated as a single
episode. `chron` ordering spans episodes. Nothing else in T depends on these; they exist so
feature **E** slots in without a model repaint.

## New rule — `checkState(timeline)`

`src/rules/state.js`. Deterministic, pure.

- Consider only `type === 'state'` facts. Group by `entity_id` + `attribute`.
- Within each group, order by the fact's beat `chron` (fallback to the beat's `order_index`,
  then the fact's `order_index`).
- Walk the ordered values tracking the current established `value`:
  - A **permanent** state that sets value `V` at chron `t`, followed by any state with value
    `≠ V` at chron `> t` → **contradiction** (an impossible reversal of a permanent change).
  - Two states asserting **different values for the same attribute at the same chron** →
    contradiction (simultaneous conflict).
- Emit `{ rule: 'state', entity_id, beat_id, attribute, message }` with a human-readable message
  using the character's **name** (same entity-name lookup the other rules use).

This mirrors the existing rule contracts, so it plugs straight into `analyze()`.

### Granite extraction

`buildPrompt` in `src/granite.js` is extended so the schema allows `state` facts with
`attribute`, `value`, and `permanent`. Prompt guidance + one-shot example: mark amputations,
deaths, scars, broken objects as `permanent: true`; mood/location/clothing as `false`. The
prose adapter copies `attribute`, `value`, `permanent` through when mapping unit facts.

## Tree model — `buildTree(timeline, contradictions)` (pure)

`src/tree-model.js` → `{ trunk, branches }`.

- **trunk** — non-flashback beats, in `order_index` order: `[{ beat_id, label, chron, episode, violation }]`.
- **branches** — every flashback / flash-forward beat:
  `{ beat_id, label, chron, side, attachIndex, violation }` where
  - `side` = `'past'` if the branch's `chron` is earlier than its attachment beat, else `'future'`.
  - `attachIndex` = the trunk position it hangs off (the beat it is narrated at / nearest by
    `order_index`).
- `violation` on any trunk/branch entry a contradiction references (by `beat_id`) — from all four rules.

Pure and deterministic → unit-tested; implemented via the Bob/TDD loop.

## Rendering — `TreeView` component

- SVG with a computed layout (the structure is a real tree, not a force graph — deterministic
  layout reads better than physics here).
- Trunk drawn vertically (cyan); trunk beats as nodes along it. Past branches to the left (mint),
  future branches to the right (gold). Any `violation` entry → red stroke + halo, red dashed
  cross-link between the conflicting beats where useful.
- Episode-aware: trunk visually segmented by `episode`/`season` when present.
- Grimoire palette + theme tokens.
- **Click** a node → reuse existing jump (scroll editor to the beat's `text_span`).
  **Hover** → highlight the branch and its trunk attachment.
- Live-verified via Playwright.

## Placement

The masthead view toggle becomes **Board ⇄ Graph ⇄ Tree** (this extends the same toggle the
knowledge-graph spec introduces — designed once to hold three views). All views read the same
in-memory analysis result; switching never re-analyzes.

## Testing

- `tests/state.test.js` — `checkState` contract:
  - permanent loss then intact later → contradiction (the finger case).
  - a non-permanent change (mood, location) reverting → **no** contradiction.
  - per-entity + per-attribute isolation.
  - simultaneous conflicting values → contradiction.
  - clean sequence → none.
- `tests/tree-model.test.js` — `buildTree` contract:
  - trunk = non-flashback beats in order.
  - flashback with earlier chron → `side: 'past'`; later chron → `side: 'future'`.
  - `attachIndex` correctness.
  - `violation` flagging from every rule type.
- `TreeView` verified live.

## Implementation plan (Bob tasks)

1. **State rule** — `src/rules/state.js` `checkState` contract + impl; add to `analyze()`.
   `tests/state.test.js` failing-first → Bob → green.
2. **Granite `state` extraction** — extend `buildPrompt` schema + one-shot; prose-adapter maps
   `attribute`/`value`/`permanent`. Keep all existing tests green (prompt/mapping change).
3. **`buildTree`** — `src/tree-model.js` contract + impl. `tests/tree-model.test.js` → green.
4. **`TreeView`** — SVG tree render (trunk/branches, red violations, click-jump, hover).
5. **View toggle** — masthead Board ⇄ Graph ⇄ Tree; wire Tree to the analysis result.
   (Episode-aware fields threaded through in tasks 1/3 with light UI segmentation in 4.)

## Decisions (locked)

- Fourth rule = **state continuity**; `permanent` flag supplied by Granite, rule stays deterministic.
- Tree = deterministic SVG layout (not force-directed); trunk = present, left = past, right = future.
- Model is **episode-aware** now; full episodic ingest deferred to feature **E**.
- Shares the masthead **Board ⇄ Graph ⇄ Tree** toggle with the knowledge-graph feature.
