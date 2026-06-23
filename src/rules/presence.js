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
  const contradictions = [];
  
  // Group facts by beat_id
  const factsByBeat = {};
  for (const fact of timeline.facts) {
    if (!factsByBeat[fact.beat_id]) {
      factsByBeat[fact.beat_id] = [];
    }
    factsByBeat[fact.beat_id].push(fact);
  }
  
  // Sort beats by order_index to process scenes in order
  const sortedBeats = [...timeline.beats].sort((a, b) => a.order_index - b.order_index);
  
  // Process each beat (scene) independently
  for (const beat of sortedBeats) {
    const beatFacts = factsByBeat[beat.id] || [];
    
    // Sort facts within this beat by order_index
    const sortedFacts = [...beatFacts].sort((a, b) => a.order_index - b.order_index);
    
    // Track presence state for each entity in this scene
    // Entities are implicitly present at scene start unless they exit
    const presenceMap = {};
    
    // Process facts in order
    for (const fact of sortedFacts) {
      const entityId = fact.entity_id;
      
      // Initialize entity as on-stage (implicitly present) if not yet tracked
      if (!(entityId in presenceMap)) {
        presenceMap[entityId] = true; // true = on-stage, false = off-stage
      }
      
      if (fact.type === 'enter') {
        presenceMap[entityId] = true;
      } else if (fact.type === 'exit') {
        presenceMap[entityId] = false;
      } else if (fact.type === 'speak') {
        // Check if entity is off-stage and line is not marked as offstage
        if (!presenceMap[entityId] && !fact.offstage) {
          // Find entity name for better error message
          const entity = timeline.entities.find(e => e.id === entityId);
          const entityName = entity ? entity.name : entityId;
          
          contradictions.push({
            rule: 'presence',
            entity_id: entityId,
            beat_id: beat.id,
            message: `${entityName} speaks in scene ${beat.id} while off-stage (no prior ENTER or after EXIT)`,
            text_span: fact.text_span || null,
          });
        }
      }
    }
  }
  
  return contradictions;
}
