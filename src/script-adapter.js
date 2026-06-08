// Script adapter — Phase 1 deterministic parser.
//
// Parses a stage-script string into the shared timeline model.
// Recognizes:
//   - Scene headers:  lines starting "SCENE <n>" (optionally "— TITLE")
//   - Character cues:  "NAME:" or "NAME (O.S.): ..." → a 'speak' fact (offstage if O.S./V.O.)
//   - Stage directions in parentheses containing enter/exit verbs:
//       "(CLARA exits)", "(EXIT CLARA)", "(MARTIN enters)", "(ENTER MARTIN)"
//   - Name aliases: same name in different casing maps to ONE entity.
//
// Returns: { entities, beats, facts } per the shape documented in rules/presence.js.
//
// IMPLEMENT IN IBM BOB to make tests/script-adapter.test.js pass.
export function parseScript(text) {
  const entities = [];
  const beats = [];
  const facts = [];
  
  // Entity deduplication map: uppercased name -> entity
  const entityMap = new Map();
  
  // Helper to get or create an entity
  function getOrCreateEntity(name) {
    const upperName = name.toUpperCase();
    
    if (entityMap.has(upperName)) {
      const entity = entityMap.get(upperName);
      // Add this variation to aliases if not already present
      if (!entity.aliases.includes(name)) {
        entity.aliases.push(name);
      }
      return entity;
    }
    
    // Create new entity
    const entity = {
      id: `entity_${entities.length + 1}`,
      name: name,
      aliases: [name]
    };
    entities.push(entity);
    entityMap.set(upperName, entity);
    return entity;
  }
  
  // Split text into lines and track positions
  const lines = text.split('\n');
  let currentPosition = 0;
  let currentBeat = null;
  let factOrderIndex = 0;
  
  // Regex patterns
  const scenePattern = /^SCENE\s+(\d+)(?:\s*—\s*(.*))?/i;
  const characterCuePattern = /^([A-Z][A-Z\s]*?)\s*(?:\((O\.S\.|V\.O\.)\))?\s*:\s*(.*)/;
  const stageDirectionPattern = /^\((.+?)\)$/;
  const enterPattern = /^(?:ENTER\s+([A-Z][A-Z\s]*)|([A-Z][A-Z\s]*)\s+enters)/i;
  const exitPattern = /^(?:EXIT\s+([A-Z][A-Z\s]*)|([A-Z][A-Z\s]*)\s+exits)/i;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = currentPosition;
    const lineEnd = currentPosition + line.length;
    
    // Check for scene header
    const sceneMatch = line.match(scenePattern);
    if (sceneMatch) {
      const sceneNumber = sceneMatch[1];
      const sceneTitle = sceneMatch[2] || '';
      
      currentBeat = {
        id: `beat_${beats.length + 1}`,
        unit: 'scene',
        order_index: beats.length,
        summary: sceneTitle.trim() || `Scene ${sceneNumber}`,
        text_span: { start: lineStart, end: lineEnd }
      };
      beats.push(currentBeat);
      factOrderIndex = 0; // Reset fact order for new scene
      currentPosition = lineEnd + 1; // +1 for newline
      continue;
    }
    
    // Check for character cue (dialogue)
    const cueMatch = line.match(characterCuePattern);
    if (cueMatch && currentBeat) {
      const characterName = cueMatch[1].trim();
      const offstageMarker = cueMatch[2]; // O.S. or V.O.
      const dialogue = cueMatch[3];
      
      const entity = getOrCreateEntity(characterName);
      
      facts.push({
        entity_id: entity.id,
        type: 'speak',
        beat_id: currentBeat.id,
        order_index: factOrderIndex++,
        offstage: !!offstageMarker,
        text_span: { start: lineStart, end: lineEnd }
      });
      
      currentPosition = lineEnd + 1;
      continue;
    }
    
    // Check for stage direction (parenthetical)
    const directionMatch = line.match(stageDirectionPattern);
    if (directionMatch && currentBeat) {
      const direction = directionMatch[1].trim();
      
      // Check for enter
      const enterMatch = direction.match(enterPattern);
      if (enterMatch) {
        const characterName = (enterMatch[1] || enterMatch[2]).trim();
        const entity = getOrCreateEntity(characterName);
        
        facts.push({
          entity_id: entity.id,
          type: 'enter',
          beat_id: currentBeat.id,
          order_index: factOrderIndex++,
          text_span: { start: lineStart, end: lineEnd }
        });
        
        currentPosition = lineEnd + 1;
        continue;
      }
      
      // Check for exit
      const exitMatch = direction.match(exitPattern);
      if (exitMatch) {
        const characterName = (exitMatch[1] || exitMatch[2]).trim();
        const entity = getOrCreateEntity(characterName);
        
        facts.push({
          entity_id: entity.id,
          type: 'exit',
          beat_id: currentBeat.id,
          order_index: factOrderIndex++,
          text_span: { start: lineStart, end: lineEnd }
        });
        
        currentPosition = lineEnd + 1;
        continue;
      }
    }
    
    // Move to next line
    currentPosition = lineEnd + 1;
  }
  
  return { entities, beats, facts };
}

// Made with Bob
