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
  const contradictions = [];
  
  // Sort beats by order_index to process in narrative order
  const sortedBeats = [...timeline.beats].sort((a, b) => a.order_index - b.order_index);
  
  // Track the maximum chronological position seen so far
  let maxChron = -Infinity;
  
  for (const beat of sortedBeats) {
    // Skip beats that are flashbacks (intentional out-of-order)
    if (beat.flashback) {
      continue;
    }
    
    // Skip beats with null/undefined chron (unknown chronology)
    if (beat.chron === null || beat.chron === undefined) {
      continue;
    }
    
    // Check if this beat goes backwards in time (regression)
    if (beat.chron < maxChron) {
      contradictions.push({
        rule: 'timeline',
        beat_id: beat.id,
        message: `Beat ${beat.id} is set at chronological position ${beat.chron}, which is earlier than a previous beat at ${maxChron}`,
      });
    }
    
    // Update max chronology seen (even if equal, we update to track it)
    if (beat.chron > maxChron) {
      maxChron = beat.chron;
    }
  }
  
  return contradictions;
}
