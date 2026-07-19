# Continuum

**An AI continuity checker for storytellers.** Paste a script or a novel chapter; Continuum reads it with IBM Granite, builds a canonical timeline of *who / what / when / who-knows-what*, and flags continuity contradictions in plain English — while keeping the writer in control of every fix.

> Built for the **IBM SkillsBuild AI Builders Challenge** — July theme: *Reimagine Creative Industries with AI*.
> Primary development tool: **IBM Bob**. AI engine: **IBM Granite**.

![Continuum UI](docs/continuum-9b-initial.png)

---

## Problem

Every writer who has attempted a long work — a novel, a stage play — knows the quiet horror of the continuity error. A character **speaks a line after they've already exited the stage**. A chapter set in 1990 contradicts one that already reached 1995. A character **reacts to a secret before anyone tells them**. These bugs are invisible while you write and brutal to hunt by hand across hundreds of pages.

This project comes from that exact pain — written by someone who has drafted school-play scripts and attempted novels, and kept losing the thread.

## Solution

Continuum treats a manuscript like a codebase and runs a **continuity linter** over it. It ingests **both scripts and prose**, normalizes them into one shared timeline model, and applies three deterministic rules backed by Granite's understanding of the text. Contradictions surface on a per-character board with the exact offending passage — and the human accepts, fixes, or dismisses each one. AI proposes; the author disposes.

### What it catches

| Rule | Example it catches | Reliability |
|------|--------------------|-------------|
| **Presence** (scripts) | A character speaks in a scene after they `exit`, with no re-entrance (off-stage `O.S./V.O.` lines exempt) | Deterministic |
| **Timeline** | A later chapter is set *earlier* in time with no flashback marker | Deterministic |
| **Knowledge-state** | A character acts on information *before* the scene where they learn it ("reacts before being told") | Granite-assisted |

## AI approach & architecture

The core idea: the difference between scripts and prose lives **only in the front door**. Everything downstream is shared.

```
 Script ─▶ script-adapter (deterministic) ─┐
                                            ├─▶  shared timeline model  ─▶  rules ─▶ contradictions ─▶ UI
 Prose  ─▶ prose-adapter ─▶ IBM Granite ────┘     { entities, beats, facts }     (presence/timeline/knowledge)
```

- **Shared model** — every input becomes `Beat` (an ordered story moment), `Entity` (character/place), and `Fact` (an assertion true at a beat: presence, enter/exit, knowledge, time, …). All UI views are views over this one structure.
- **Two ingest adapters** — scripts are parsed deterministically (scene headers, `NAME:` cues, `(enter/exit)` stage directions). Prose is read by **IBM Granite**, which returns schema-constrained JSON. The Granite call is dependency-injected, so the normalization logic is fully unit-tested with fixtures.
- **Two-tier detection** — fast deterministic rules catch the contradictions and cite the exact passage; Granite supplies the human-readable explanation and the semantic judgments (chronology, learn-vs-use) that rules can't infer.
- **Granite runs locally via Ollama** (`granite3.3`) by default — zero-cost, offline-capable, demo-safe — with an IBM **watsonx.ai** provider included behind an env switch (`GRANITE_PROVIDER`).

### Tech stack
- **Backend:** Node.js (ESM), Express API (`POST /api/analyze`).
- **AI:** IBM Granite 3.3 via Ollama (default) or watsonx.ai.
- **Frontend:** React + Vite — a dark "Grimoire" UI with two views: a three-card **Board** (manuscript · character continuity board with pixel-art avatars · timeline ribbon) and an Obsidian-style **Knowledge Graph** (character spheres + event triangles, force-directed, every continuity violation lit red).
- **Tests:** Node's built-in test runner — **74 tests, fully test-driven** (every rule, adapter, and view-model has a contract written before implementation).

### Selected challenge theme
**Reimagine Creative Industries with AI** — AI as a creative *partner* that catches what the human misses, with the author at the center of every decision.

## Running it locally

```bash
# 1. Install
npm install
npm --prefix web install

# 2. Local Granite (default provider)
ollama pull granite3.3        # https://ollama.com

# 3. Tests
npm test                      # 74 passing

# 4. Run the app (two terminals)
npm run serve                 # API on :3001
npm run web                   # UI on the Vite dev port

# Optional: one-shot extraction smoke test
npm run extract:demo
```

Config lives in `.env` (copy from `.env.example`). To use IBM watsonx.ai instead of local Ollama, set `GRANITE_PROVIDER=watsonx` and fill in the watsonx keys.

## How IBM Bob was used

IBM Bob was the **primary development tool** for this project. The workflow paired Bob with a test-driven contract:

1. Each feature began as a **failing test suite + an interface stub** defining the exact contract.
2. The corresponding prompt was handed to **Bob in VS Code** (tracked in [`bob/TASKS.md`](bob/TASKS.md)), which implemented the logic and iterated `npm test` until green.
3. Every Bob-authored module — the script/prose adapters, the continuity rules, the Granite/watsonx/Ollama wrapper, the orchestrator, the Express API, the view-model, the graph model, the story-bible export, and the React UI — was built this way, file by file, against its tests.

The result is a codebase where Bob wrote the implementation and the tests guaranteed correctness — and the required SkillsBuild *"Troubleshoot Your Code Using IBM Bob"* lab doubled as real debugging practice on this repo.

## Project layout

```
src/
  script-adapter.js     # deterministic script → timeline
  prose-adapter.js      # prose → timeline (Granite, injectable)
  granite.js            # Granite wrapper: Ollama + watsonx providers
  rules/
    presence.js         # exit-then-speak detection
    timeline.js         # chronology regression detection
    knowledge.js        # "acts before learning" detection
    state.js            # physical/state continuity (in progress)
  analyze.js            # orchestrator: ingest + run all rules
  graph-model.js        # timeline → knowledge-graph nodes/links
  bible.js              # story-bible Markdown export
  server.js             # Express API
  view-model.js         # shapes results for the UI
web/                    # React + Vite "Grimoire" UI (Board + GraphView)
tests/                  # 74 tests (TDD contracts)
bob/TASKS.md            # the IBM Bob task queue
docs/superpowers/specs/ # design specs (knowledge graph, timeline tree, roadmap)
```

## Roadmap
- ✅ One-click **story-bible export** (Markdown download).
- ✅ Obsidian-style **knowledge graph** — the whole story as a force-directed web, violations in red.
- **Timeline tree + state tracker** (in progress) — a trunk/branch view of past/present/future, plus a 4th rule catching physical inconsistencies (a finger lost in a flashback but intact later).
- **Persistence & catch-up briefing** — upload a manuscript, save its analysis, and generate a "Previously on…" continuity pack to resume writing or onboard a co-writer.
- **Episodic / series support** — continuity across TV episodes and seasons.

---

*Continuum — keep your story true.*
