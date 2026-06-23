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
  const title = opts.title || 'Story Bible';
  let md = `# ${title}\n\n`;
  
  // ## Characters section
  md += '## Characters\n\n';
  
  for (const entity of timeline.entities) {
    md += `**${entity.name}**\n\n`;
    
    // Find beats where this entity appears (has enter/speak/presence fact)
    const appearanceBeats = new Set();
    const knowledgeValues = new Set();
    
    for (const fact of timeline.facts) {
      if (fact.entity_id === entity.id) {
        if (['enter', 'speak', 'presence'].includes(fact.type)) {
          appearanceBeats.add(fact.beat_id);
        }
        if (fact.type === 'knowledge' && fact.value) {
          knowledgeValues.add(fact.value);
        }
      }
    }
    
    // List the beat labels where entity appears
    if (appearanceBeats.size > 0) {
      const beatLabels = [];
      for (const beat of timeline.beats) {
        if (appearanceBeats.has(beat.id)) {
          beatLabels.push(beat.summary || beat.unit || beat.id);
        }
      }
      md += `Appears in: ${beatLabels.join(', ')}\n\n`;
    }
    
    // List known information
    if (knowledgeValues.size > 0) {
      md += 'Known information:\n';
      for (const value of knowledgeValues) {
        md += `- ${value}\n`;
      }
      md += '\n';
    }
  }
  
  // ## Timeline section
  md += '## Timeline\n\n';
  
  // Sort beats by order_index
  const sortedBeats = [...timeline.beats].sort((a, b) => a.order_index - b.order_index);
  
  for (let i = 0; i < sortedBeats.length; i++) {
    const beat = sortedBeats[i];
    const label = beat.summary || beat.unit || beat.id;
    const chron = beat.chron !== null && beat.chron !== undefined ? beat.chron : 'time n/a';
    const flashbackMarker = beat.flashback ? ' (flashback)' : '';
    
    md += `${i + 1}. ${label} — ${chron}${flashbackMarker}\n`;
  }
  
  md += '\n';
  
  // ## Continuity Issues section
  md += '## Continuity Issues\n\n';
  
  if (contradictions.length === 0) {
    md += 'No continuity issues detected.\n';
  } else {
    for (const contradiction of contradictions) {
      md += `- ${contradiction.message}\n`;
    }
  }
  
  return md;
}
