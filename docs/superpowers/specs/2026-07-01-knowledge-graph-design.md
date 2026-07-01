# Continuum — Knowledge Graph (Obsidian-style) — Design Spec

**Date:** 2026-07-01
**Status:** Approved (design), pending spec review
**Depends on:** existing `analyze()` output (`{ timeline, contradictions }`)

## Overview

An Obsidian-style, force-directed graph view of a manuscript's continuity. Character
nodes (spheres) and event nodes (triangles) float on a dark canvas, connected freely by
edges. Any node or edge touched by a continuity contradiction renders **red**. It is the
app's new centerpiece "show me everything wrong, spatially" view.

The graph adds **no new detection logic** — it is a new *view* over data the engine already
produces (`entities`, `beats`, `facts`, and the merged `contradictions` list from all three
rules). Switching to the graph never re-analyzes.

## Goals

- Visualize who-is-in-what and who-knows-what as one connected web.
- Surface **all** continuity violations (presence, timeline, knowledge) as red nodes/edges — the "master view."
- Deliver Obsidian-grade UX: physics, drag, zoom/pan, hover-isolate, fade-in labels.
- Reuse existing interactions (click → jump to the offending passage via `text_span`).

## Non-goals

- No new continuity rules. Detection stays in `src/rules/*`.
- No graph editing (adding/removing story elements from the canvas). Read-only view.
- 3D. Canvas 2D only.

## Data model — `buildGraph(timeline, contradictions)` (pure)

New module `src/graph-model.js`, single pure function returning `{ nodes, links }`.

**Nodes**
- One per entity: `{ id: entity.id, kind: 'character', label: entity.name, degree, violation }`.
- One per beat: `{ id: beat.id, kind: 'event', label: beat.summary || beat.unit || beat.id, degree, violation }`.
- `degree` = number of links touching the node (for size-by-connection, Obsidian-style).
- `violation` = `true` if any contradiction references the node
  (`contradiction.entity_id === node.id` or `contradiction.beat_id === node.id`).

**Links**
- One per (entity, beat) pair where the entity has **any** fact in that beat:
  `{ source: entity.id, target: beat.id, violation }`.
- Deduped: at most one link per character↔event pair.
- `violation` = `true` if a contradiction references *both* that entity and that beat
  (`entity_id === source && beat_id === target`).

Pure, deterministic, no I/O → full unit-test contract; implemented via the Bob/TDD loop.

## Rendering — `GraphView` React component

- Library: **`react-force-graph-2d`** (canvas force layout; closest to Obsidian out of the box).
  - Considered and rejected: raw `d3-force` + hand-drawn canvas (more control, far more work).
- `nodeCanvasObject`:
  - character → **cyan sphere** (`#38e0e0`), radius scaled by `degree`.
  - event → **gold triangle** (`#e0b43c`), size scaled by `degree`.
  - `violation` → **red** (`#ff2d4a`) stroke + soft red halo, overriding the base color.
- Grimoire palette and dark canvas throughout; matches existing theme tokens.
- Integration-verified live (Playwright screenshot), like the rest of the UI — not unit-tested.

## Interactions (Obsidian parity)

- Physics drift + settle; **drag** a node to pin it.
- **Scroll** to zoom; drag canvas to pan.
- **Hover** a node → it + direct neighbors stay lit, all other nodes/edges dim.
- **Labels** fade in on zoom / on hover.
- **Click** a node → reuse existing jump behavior:
  - character → select that character.
  - event → scroll the editor to that beat's `text_span`.
  - red node → jump to the offending passage.

## Placement

A **view toggle** in the masthead: `Board ⇄ Graph`.
- Board = current three-card layout (editor · characters · timeline).
- Graph = full-bleed dark canvas.
- Both read the same in-memory analysis result; toggling never re-analyzes.

## Playhead (phased)

- **Phase 1 (MVP):** static full graph; all violations red.
- **Phase 2 (wow):** the existing playhead scrubs the graph — dragging through the story
  reveals character→event links in beat order, so knowledge visibly "spreads"; a red link
  flares the moment an illicit-early connection forms.

Ship Phase 1, demo it, then add Phase 2.

## Testing

- `tests/graph-model.test.js` — failing-first contract for `buildGraph`:
  - node count = entities + beats; correct `kind` per node.
  - one deduped link per (entity, beat-with-a-fact) pair.
  - `violation` flagging for each of the three rule types (presence, timeline, knowledge).
  - `degree` correctness / size input.
- `GraphView` verified live via Playwright.

## Implementation plan (Bob tasks, phased)

1. **Task A — `buildGraph` contract + impl.** Write `src/graph-model.js` stub + `tests/graph-model.test.js`
   (failing). Bob implements to green. Pure function only.
2. **Task B — `GraphView` component.** Add `react-force-graph-2d`; render nodes/edges with custom
   sphere/triangle canvas drawing, Grimoire palette, red for `violation`. Static layout.
3. **Task C — Obsidian interactions.** Hover-isolate + dim, drag-pin, zoom/pan, fade-in labels,
   click→jump (reuse existing handlers).
4. **Task D — Board ⇄ Graph toggle** in the masthead; wire both views to the same analysis result.
5. **Task E (Phase 2) — Playhead scrubbing** reveals links in beat order; red links flare on formation.

## Decisions (locked)

- Red scope: **master view** — every contradiction type turns its node/edge red.
- Node shapes: character = sphere, event = triangle.
- Library: `react-force-graph-2d`.
- Placement: masthead Board ⇄ Graph toggle (not a 4th panel).
