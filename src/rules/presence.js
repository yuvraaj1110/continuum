// Presence rule — Phase 1 contradiction check.
//
// Detects: a character speaks/acts in a scene after they EXIT with no
// intervening ENTER. Off-stage lines (O.S. / V.O.) are exempt — that's a
// legitimate script convention, not a contradiction.
//
// Input timeline shape:
//   {
//     entities: [{ id, name, aliases }],
//     beats:    [{ id, unit, order_index, summary, text_span }],
//     facts:    [{ entity_id, type, beat_id, order_index, offstage?, text_span }]
//   }
//   fact.type is one of: 'enter' | 'exit' | 'speak'
//   facts are scoped to a beat (a scene) and ordered by order_index within it.
//
// Returns: array of contradictions, each:
//   { rule: 'presence', entity_id, beat_id, message, text_span }
//
// IMPLEMENT IN IBM BOB to make tests/presence.test.js pass.
export function checkPresence(timeline) {
  throw new Error('not implemented');
}
