// bible.js — Phase 4. Renders the AI-built timeline into a "story bible" Markdown doc.
//
//   buildBible(timeline, contradictions = [], opts = {}) -> string (Markdown)
//
// The bible is a clean, human-readable export of what Continuum understood:
//   - A title (opts.title || 'Story Bible').
//   - ## Characters — one entry per entity: name, and the beat labels it appears in
//       (a beat counts as an appearance if the entity has an 'enter','speak' or
//       'presence' fact there). List each character's known information from its
//       'knowledge' facts (value, deduped).
//   - ## Timeline — beats in order_index order: "1. <label> — <chron or 'time n/a'>"
//       with a "(flashback)" marker where flashback is true.
//   - ## Continuity Issues — one bullet per contradiction (its message); if none,
//       a line like "No continuity issues detected."
//
// Pure function, no I/O. Must be deterministic.
//
// IMPLEMENT IN IBM BOB to make tests/bible.test.js pass.
export function buildBible(timeline, contradictions = [], opts = {}) {
  throw new Error('not implemented');
}
