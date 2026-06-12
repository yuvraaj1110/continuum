// view-model — Phase 3. Shapes analyze() output into render-ready board data.
//
//   buildBoard(timeline, contradictions) -> {
//     beats:      [{ id, label, hasProblem }],
//     characters: [{ id, name, status, cells:[{ beat_id, state, label }], contradictions:[...] }],
//     problems:   [...contradictions],
//   }
//
// Rules:
//   - beats: one per timeline beat (in order_index order). label = summary || unit || id.
//       hasProblem = true if any contradiction has that beat_id.
//   - characters: one per entity. For each beat (in order), a cell:
//       state = 'conflict' if a contradiction references this entity_id AND beat_id;
//       else  'present'   if the entity has a presence-ish fact in that beat
//                          (fact.type one of 'enter','speak','presence');
//       else  'absent'.
//       label = short tag, e.g. 'S1' style or the beat label — keep it short.
//     character.status = 'conflict' if any contradiction references its entity_id, else 'ok'.
//     character.contradictions = the contradictions referencing it.
//   - problems = the full contradictions array (pass-through).
//
// Pure function, no I/O. IMPLEMENT IN IBM BOB to make tests/view-model.test.js pass.
export function buildBoard(timeline, contradictions = []) {
  throw new Error('not implemented');
}
