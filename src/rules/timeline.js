// Timeline rule — Phase 2 contradiction check.
//
// Detects: events that go BACKWARDS in chronological time relative to their
// narrative order, without being marked as an intentional flashback.
// (e.g. Chapter 5 is set in 1990, but Chapter 3 already reached 1995.)
//
// Reads BEATS (not facts). Each beat may carry chronology:
//   beat = { id, unit, order_index, summary, text_span, chron?, flashback? }
//     chron     : number | null  — absolute chronological position (day, year, etc). null = unknown, ignored.
//     flashback : boolean        — true = intentional out-of-order, never flagged.
//
// Logic: sort beats by order_index. Walk forward over beats that have a
// numeric chron and are NOT flashbacks, tracking the max chron seen. If a
// beat's chron is LESS than the max chron of earlier non-flashback beats,
// emit a contradiction.
//
// Returns: array of { rule: 'timeline', beat_id, message }
//
// IMPLEMENT IN IBM BOB to make tests/timeline.test.js pass.
export function checkTimeline(timeline) {
  throw new Error('not implemented');
}
