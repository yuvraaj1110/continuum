import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph } from '../src/graph-model.js';

// A small timeline: MARA & JONAH; two beats. MARA speaks in both, JONAH only in b1.
// A knowledge contradiction flags MARA at b1.
function fixture() {
  const timeline = {
    entities: [
      { id: 'mara', name: 'MARA', aliases: [] },
      { id: 'jonah', name: 'JONAH', aliases: [] },
    ],
    beats: [
      { id: 'b1', unit: 'scene', order_index: 0, summary: 'The Dinner', text_span: null },
      { id: 'b2', unit: 'scene', order_index: 1, summary: 'The Dock', text_span: null },
    ],
    facts: [
      { entity_id: 'mara', type: 'speak', beat_id: 'b1', order_index: 0 },
      { entity_id: 'mara', type: 'knowledge', mode: 'use', value: 'the letter', beat_id: 'b1', order_index: 1 },
      { entity_id: 'jonah', type: 'speak', beat_id: 'b1', order_index: 2 },
      { entity_id: 'mara', type: 'speak', beat_id: 'b2', order_index: 0 },
    ],
  };
  const contradictions = [
    { rule: 'knowledge', entity_id: 'mara', beat_id: 'b1', value: 'the letter', message: 'MARA acts on info before learning it' },
  ];
  return { timeline, contradictions };
}

const byId = (nodes, id) => nodes.find((n) => n.id === id);
const linkKey = (l) => `${l.source}->${l.target}`;

test('one node per entity and per beat, with correct kind', () => {
  const { timeline, contradictions } = fixture();
  const { nodes } = buildGraph(timeline, contradictions);
  assert.equal(nodes.length, 4); // 2 entities + 2 beats
  assert.equal(byId(nodes, 'mara').kind, 'character');
  assert.equal(byId(nodes, 'jonah').kind, 'character');
  assert.equal(byId(nodes, 'b1').kind, 'event');
  assert.equal(byId(nodes, 'b2').kind, 'event');
});

test('node labels use entity name / beat summary', () => {
  const { timeline, contradictions } = fixture();
  const { nodes } = buildGraph(timeline, contradictions);
  assert.equal(byId(nodes, 'mara').label, 'MARA');
  assert.equal(byId(nodes, 'b1').label, 'The Dinner');
});

test('one link per (entity, beat) with a fact — deduped', () => {
  const { timeline, contradictions } = fixture();
  const { links } = buildGraph(timeline, contradictions);
  const keys = links.map(linkKey).sort();
  // MARA-b1 (two facts -> ONE link), JONAH-b1, MARA-b2
  assert.deepEqual(keys, ['jonah->b1', 'mara->b1', 'mara->b2']);
});

test('no link where an entity has no fact in a beat', () => {
  const { timeline, contradictions } = fixture();
  const { links } = buildGraph(timeline, contradictions);
  assert.ok(!links.map(linkKey).includes('jonah->b2'));
});

test('degree = number of links touching the node', () => {
  const { timeline, contradictions } = fixture();
  const { nodes } = buildGraph(timeline, contradictions);
  assert.equal(byId(nodes, 'mara').degree, 2);  // b1, b2
  assert.equal(byId(nodes, 'jonah').degree, 1); // b1
  assert.equal(byId(nodes, 'b1').degree, 2);    // mara, jonah
  assert.equal(byId(nodes, 'b2').degree, 1);    // mara
});

test('contradiction flags both the entity node and the beat node', () => {
  const { timeline, contradictions } = fixture();
  const { nodes } = buildGraph(timeline, contradictions);
  assert.equal(byId(nodes, 'mara').violation, true);
  assert.equal(byId(nodes, 'b1').violation, true);
  assert.equal(byId(nodes, 'jonah').violation, false);
  assert.equal(byId(nodes, 'b2').violation, false);
});

test('contradiction flags the specific link (entity+beat)', () => {
  const { timeline, contradictions } = fixture();
  const { links } = buildGraph(timeline, contradictions);
  const mb1 = links.find((l) => l.source === 'mara' && l.target === 'b1');
  const jb1 = links.find((l) => l.source === 'jonah' && l.target === 'b1');
  assert.equal(mb1.violation, true);
  assert.equal(jb1.violation, false);
});

test('beat-only contradiction (no entity_id, e.g. timeline) flags the beat node but no link', () => {
  const { timeline } = fixture();
  const contradictions = [{ rule: 'timeline', beat_id: 'b2', message: 'chronology regresses' }];
  const { nodes, links } = buildGraph(timeline, contradictions);
  assert.equal(byId(nodes, 'b2').violation, true);
  assert.ok(links.every((l) => l.violation === false));
});

test('no contradictions → nothing flagged', () => {
  const { timeline } = fixture();
  const { nodes, links } = buildGraph(timeline, []);
  assert.ok(nodes.every((n) => n.violation === false));
  assert.ok(links.every((l) => l.violation === false));
});
