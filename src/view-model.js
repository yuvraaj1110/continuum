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
  // Sort beats by order_index
  const sortedBeats = [...timeline.beats].sort((a, b) => a.order_index - b.order_index);
  
  // Build beats array with labels and problem flags
  const beats = sortedBeats.map(beat => {
    const hasProblem = contradictions.some(c => c.beat_id === beat.id);
    return {
      id: beat.id,
      label: beat.summary || beat.unit || beat.id,
      hasProblem,
    };
  });
  
  // Build characters array
  const characters = timeline.entities.map(entity => {
    // Check if this entity has any contradictions
    const entityContradictions = contradictions.filter(c => c.entity_id === entity.id);
    const status = entityContradictions.length > 0 ? 'conflict' : 'ok';
    
    // Build cells for each beat
    const cells = sortedBeats.map(beat => {
      const beatId = beat.id;
      
      // Check if there's a contradiction for this entity + beat combination
      const hasConflict = contradictions.some(
        c => c.entity_id === entity.id && c.beat_id === beatId
      );
      
      if (hasConflict) {
        return {
          beat_id: beatId,
          state: 'conflict',
          label: beat.summary || beat.unit || beat.id,
        };
      }
      
      // Check if entity has a presence-ish fact in this beat
      const presenceFacts = timeline.facts.filter(
        f => f.entity_id === entity.id &&
             f.beat_id === beatId &&
             ['enter', 'speak', 'presence'].includes(f.type)
      );
      
      if (presenceFacts.length > 0) {
        return {
          beat_id: beatId,
          state: 'present',
          label: beat.summary || beat.unit || beat.id,
        };
      }
      
      // Otherwise, entity is absent
      return {
        beat_id: beatId,
        state: 'absent',
        label: beat.summary || beat.unit || beat.id,
      };
    });
    
    return {
      id: entity.id,
      name: entity.name,
      status,
      cells,
      contradictions: entityContradictions,
    };
  });
  
  // Problems is just the contradictions array passed through
  const problems = contradictions;
  
  return {
    beats,
    characters,
    problems,
  };
}
