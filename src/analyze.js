// analyze() — Phase 3 orchestrator.
//
// Ingests a manuscript (script or prose) into the shared timeline, runs all
// continuity rules, and returns the timeline plus a merged contradiction list.
//
//   analyze(text, { mode = 'script', extract } = {})
//     mode: 'script' → parseScript(text)   (deterministic)
//           'prose'  → await parseProse(text, { extract })  (Granite; extract injectable)
//
// Runs checkPresence, checkTimeline, checkKnowledge over the resulting timeline
// and concatenates their outputs (each contradiction already carries a `rule`).
//
// Returns: { timeline, contradictions }
//
// IMPLEMENT IN IBM BOB to make tests/analyze.test.js pass.
export async function analyze(text, { mode = 'script', extract } = {}) {
  throw new Error('not implemented');
}
