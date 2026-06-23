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
  const contradictions = [];
  
  // Create a lookup map for beat order_index
  const beatOrderMap = new Map();
  for (const beat of timeline.beats) {
    beatOrderMap.set(beat.id, beat.order_index);
  }
  
  // Filter to only knowledge facts
  const knowledgeFacts = timeline.facts.filter(fact => fact.type === 'knowledge');
  
  // Sort by global order: beat.order_index first, then fact.order_index
  const sortedFacts = [...knowledgeFacts].sort((a, b) => {
    const beatOrderA = beatOrderMap.get(a.beat_id) ?? 0;
    const beatOrderB = beatOrderMap.get(b.beat_id) ?? 0;
    
    if (beatOrderA !== beatOrderB) {
      return beatOrderA - beatOrderB;
    }
    
    return a.order_index - b.order_index;
  });
  
  // Track what each entity knows (per-entity knowledge sets)
  const knowledgeMap = new Map();
  
  // Process facts in global order
  for (const fact of sortedFacts) {
    const entityId = fact.entity_id;
    
    // Initialize entity's knowledge set if not yet tracked
    if (!knowledgeMap.has(entityId)) {
      knowledgeMap.set(entityId, new Set());
    }
    
    const entityKnowledge = knowledgeMap.get(entityId);
    
    if (fact.mode === 'learn') {
      // Entity learns this value
      entityKnowledge.add(fact.value);
    } else if (fact.mode === 'use') {
      // Check if entity already knows this value
      if (!entityKnowledge.has(fact.value)) {
        // Find entity name for better error message
        const entity = timeline.entities.find(e => e.id === entityId);
        const entityName = entity ? entity.name : entityId;
        
        // Entity uses information before learning it - contradiction!
        contradictions.push({
          rule: 'knowledge',
          entity_id: entityId,
          beat_id: fact.beat_id,
          value: fact.value,
          message: `${entityName} acts on info before learning it`,
        });
      }
    }
  }
  
  return contradictions;
}
