// graph-model.js — Knowledge Graph. Reshapes an analysis result into a node/link
// graph for the Obsidian-style force view. NO new detection — a pure view over
// existing timeline + contradictions.
//
//   buildGraph(timeline, contradictions = []) -> { nodes, links }
//
// Nodes:
//   - one per entity:  { id: entity.id, kind: 'character', label: entity.name, degree, violation }
//   - one per beat:    { id: beat.id,   kind: 'event',     label: beat.summary || beat.unit || beat.id, degree, violation }
//   - degree  = number of links touching the node
//   - violation = true if any contradiction references the node
//       (contradiction.entity_id === node.id  OR  contradiction.beat_id === node.id)
//
// Links:
//   - one per (entity, beat) pair where the entity has ANY fact in that beat:
//       { source: entity.id, target: beat.id, violation }
//   - deduped: at most one link per character<->event pair (multiple facts => one link)
//   - violation = true if a contradiction references BOTH that entity and that beat
//       (contradiction.entity_id === source && contradiction.beat_id === target)
//
// Pure + deterministic. No I/O.
//
// IMPLEMENT IN IBM BOB to make tests/graph-model.test.js pass.
export function buildGraph(timeline, contradictions = []) {
  const nodes = [];
  const links = [];
  const linkMap = new Map(); // For deduplication: "entity_id->beat_id" -> link

  // Build entity nodes
  for (const entity of timeline.entities) {
    nodes.push({
      id: entity.id,
      kind: 'character',
      label: entity.name,
      degree: 0, // Will be calculated later
      violation: false, // Will be set based on contradictions
    });
  }

  // Build beat nodes
  for (const beat of timeline.beats) {
    nodes.push({
      id: beat.id,
      kind: 'event',
      label: beat.summary || beat.unit || beat.id,
      degree: 0, // Will be calculated later
      violation: false, // Will be set based on contradictions
    });
  }

  // Build links from facts (deduplicated)
  for (const fact of timeline.facts) {
    const key = `${fact.entity_id}->${fact.beat_id}`;
    if (!linkMap.has(key)) {
      const link = {
        source: fact.entity_id,
        target: fact.beat_id,
        violation: false, // Will be set based on contradictions
      };
      linkMap.set(key, link);
      links.push(link);
    }
  }

  // Calculate degrees (number of links touching each node)
  for (const link of links) {
    const sourceNode = nodes.find((n) => n.id === link.source);
    const targetNode = nodes.find((n) => n.id === link.target);
    if (sourceNode) sourceNode.degree++;
    if (targetNode) targetNode.degree++;
  }

  // Apply contradiction flags
  for (const contradiction of contradictions) {
    // Flag nodes
    if (contradiction.entity_id) {
      const entityNode = nodes.find((n) => n.id === contradiction.entity_id);
      if (entityNode) entityNode.violation = true;
    }
    if (contradiction.beat_id) {
      const beatNode = nodes.find((n) => n.id === contradiction.beat_id);
      if (beatNode) beatNode.violation = true;
    }

    // Flag links (only if BOTH entity_id and beat_id are present)
    if (contradiction.entity_id && contradiction.beat_id) {
      const link = links.find(
        (l) => l.source === contradiction.entity_id && l.target === contradiction.beat_id
      );
      if (link) link.violation = true;
    }
  }

  return { nodes, links };
}
