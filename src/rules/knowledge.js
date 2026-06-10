// Knowledge-state rule — Phase 3 (the "reacts before being told" check).
//
// Tracks what each character KNOWS over narrative time and flags when a
// character USES a piece of information before they have LEARNED it.
//
// Reads knowledge facts from timeline.facts:
//   { entity_id, type:'knowledge', mode, value, beat_id, order_index }
//     mode: 'learn' — the character acquires this info here.
//     mode: 'use'   — the character acts on / references this info here.
//     value: the information (string key).
//
// Global order = beat.order_index (from timeline.beats), then fact.order_index.
//
// Logic: walk knowledge facts in global order, per entity maintain a Set of
// known values. On 'learn', add value. On 'use', if that entity has NOT yet
// learned that value, emit a contradiction. Knowledge is per-entity (A learning
// something does not let B use it).
//
// Returns: array of { rule:'knowledge', entity_id, beat_id, value, message }
//
// IMPLEMENT IN IBM BOB to make tests/knowledge.test.js pass.
export function checkKnowledge(timeline) {
  throw new Error('not implemented');
}
