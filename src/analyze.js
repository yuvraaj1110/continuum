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
import { parseScript } from './script-adapter.js';
import { parseProse } from './prose-adapter.js';
import { checkPresence } from './rules/presence.js';
import { checkTimeline } from './rules/timeline.js';
import { checkKnowledge } from './rules/knowledge.js';

export async function analyze(text, { mode = 'script', extract } = {}) {
  // Build timeline based on mode
  let timeline;
  if (mode === 'script') {
    timeline = parseScript(text);
  } else if (mode === 'prose') {
    timeline = await parseProse(text, { extract });
  } else {
    throw new Error(`Unknown mode: ${mode}`);
  }
  
  // Run all rule checkers
  const presenceContradictions = checkPresence(timeline);
  const timelineContradictions = checkTimeline(timeline);
  const knowledgeContradictions = checkKnowledge(timeline);
  
  // Concatenate all contradictions into one array
  const contradictions = [
    ...presenceContradictions,
    ...timelineContradictions,
    ...knowledgeContradictions,
  ];
  
  return { timeline, contradictions };
}
