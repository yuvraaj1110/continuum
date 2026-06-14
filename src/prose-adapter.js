// Prose adapter — Phase 2.
//
// Turns a prose manuscript into the shared timeline model, reusing the same
// { entities, beats, facts } shape the script adapter produces.
//
// The Granite extraction is INJECTED so this stays unit-testable:
//   parseProse(text, { extract })
//     extract: async (text) => GraniteExtraction   (defaults to graniteExtract)
//
// GraniteExtraction shape (what Granite must return as JSON):
//   {
//     units: [
//       {
//         label,            // chapter/section label, e.g. "Chapter 1"
//         summary,          // one-line summary
//         chron,            // number | null — chronological position (year/day)
//         flashback,        // boolean (optional, default false)
//         facts: [          // facts asserted in this unit
//           { entity, type, value?, offstage? }
//           // type: 'presence' | 'knowledge' | 'state' | 'enter' | 'exit' | 'speak'
//           // entity: character/place NAME (string)
//         ]
//       }
//     ]
//   }
//
// Normalization rules:
//   - Each unit → one beat: { id, unit:'chapter', order_index (sequential),
//       summary, text_span:null, chron: unit.chron ?? null, flashback: !!unit.flashback }
//   - Entities deduped case-insensitively by name (uppercased key), keep aliases.
//   - Each unit fact → { entity_id, type, value?, offstage?, beat_id, order_index }
//       order_index sequential within the unit.
//   - Return { entities, beats, facts }.
//
// IMPLEMENT IN IBM BOB to make tests/prose-adapter.test.js pass.
export async function parseProse(text, { extract } = {}) {
  // Default to graniteExtract if not provided
  if (!extract) {
    const { graniteExtract } = await import('./granite.js');
    extract = graniteExtract;
  }
  
  // Call the extraction function
  const extraction = await extract(text);
  
  // Deduplicate entities case-insensitively by uppercased name
  const entityMap = new Map(); // key: uppercased name, value: entity object
  const entityNameToId = new Map(); // key: original name (any case), value: entity_id
  
  // Process all units to collect unique entities
  for (const unit of extraction.units) {
    for (const fact of unit.facts || []) {
      const upperName = fact.entity.toUpperCase();
      
      if (!entityMap.has(upperName)) {
        // Create new entity
        const entityId = `entity_${entityMap.size + 1}`;
        entityMap.set(upperName, {
          id: entityId,
          name: upperName,
          aliases: [],
        });
      }
      
      // Map this specific name variant to the entity ID
      entityNameToId.set(fact.entity, entityMap.get(upperName).id);
    }
  }
  
  const entities = Array.from(entityMap.values());
  
  // Create beats from units
  const beats = extraction.units.map((unit, index) => ({
    id: `beat_${index + 1}`,
    unit: 'chapter',
    order_index: index,
    summary: unit.summary || '',
    text_span: null,
    chron: unit.chron ?? null,
    flashback: !!unit.flashback,
  }));
  
  // Create facts from unit facts
  const facts = [];
  let globalFactIndex = 0;
  
  for (let unitIndex = 0; unitIndex < extraction.units.length; unitIndex++) {
    const unit = extraction.units[unitIndex];
    const beatId = beats[unitIndex].id;
    
    for (let factIndex = 0; factIndex < (unit.facts || []).length; factIndex++) {
      const unitFact = unit.facts[factIndex];
      const entityId = entityNameToId.get(unitFact.entity);
      
      const fact = {
        entity_id: entityId,
        type: unitFact.type,
        beat_id: beatId,
        order_index: globalFactIndex++,
      };
      
      // Add optional fields if present
      if (unitFact.value !== undefined) {
        fact.value = unitFact.value;
      }
      if (unitFact.offstage !== undefined) {
        fact.offstage = unitFact.offstage;
      }
      if (unitFact.mode !== undefined) {
        fact.mode = unitFact.mode;
      }
      
      facts.push(fact);
    }
  }
  
  return { entities, beats, facts };
}
