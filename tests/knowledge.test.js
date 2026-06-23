import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkKnowledge } from '../src/rules/knowledge.js';

// Helper: facts given as { entity, mode, value, beat }. Beats are ordered by
// first appearance; fact order_index follows array order.
function tl(specs) {
  const beatOrder = [];
  for (const s of specs) if (!beatOrder.includes(s.beat)) beatOrder.push(s.beat);
  return {
    entities: [...new Set(specs.map(s => s.entity))].map(n => ({ id: n, name: n, aliases: [] })),
    beats: beatOrder.map((b, i) => ({ id: b, unit: 'chapter', order_index: i, summary: '', text_span: null })),
    facts: specs.map((s, i) => ({
      entity_id: s.entity, type: 'knowledge', mode: s.mode, value: s.value,
      beat_id: s.beat, order_index: i,
    })),
  };
}

test('learn then use → no contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'learn', value: 'betrayal', beat: 'b1' },
    { entity: 'A', mode: 'use', value: 'betrayal', beat: 'b2' },
  ]));
  assert.equal(out.length, 0);
});

test('use before learn → contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'use', value: 'betrayal', beat: 'b1' },
    { entity: 'A', mode: 'learn', value: 'betrayal', beat: 'b2' },
  ]));
  assert.equal(out.length, 1);
  assert.equal(out[0].rule, 'knowledge');
  assert.equal(out[0].entity_id, 'A');
  assert.equal(out[0].value, 'betrayal');
  assert.equal(out[0].beat_id, 'b1');
});

test('use with no learn anywhere → contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'use', value: 'the map', beat: 'b1' },
  ]));
  assert.equal(out.length, 1);
});

test('knowledge is per-entity: A learns, B uses → B contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'learn', value: 'secret', beat: 'b1' },
    { entity: 'B', mode: 'use', value: 'secret', beat: 'b2' },
  ]));
  assert.equal(out.length, 1);
  assert.equal(out[0].entity_id, 'B');
});

test('learn then use within same beat (learn first) → no contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'learn', value: 'x', beat: 'b1' },
    { entity: 'A', mode: 'use', value: 'x', beat: 'b1' },
  ]));
  assert.equal(out.length, 0);
});

test('use then learn within same beat (use first) → contradiction', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'use', value: 'x', beat: 'b1' },
    { entity: 'A', mode: 'learn', value: 'x', beat: 'b1' },
  ]));
  assert.equal(out.length, 1);
});

test('multiple premature uses → multiple contradictions', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'use', value: 'x', beat: 'b1' },
    { entity: 'A', mode: 'use', value: 'x', beat: 'b2' },
    { entity: 'A', mode: 'learn', value: 'x', beat: 'b3' },
  ]));
  assert.equal(out.length, 2);
});

test('contradiction carries a human-readable message', () => {
  const out = checkKnowledge(tl([
    { entity: 'A', mode: 'use', value: 'betrayal', beat: 'b1' },
  ]));
  assert.ok(typeof out[0].message === 'string' && out[0].message.length > 0);
});

test('contradiction message uses character name not entity id', () => {
  const timeline = {
    entities: [{ id: 'entity_1', name: 'MARA', aliases: [] }],
    beats: [{ id: 'b1', unit: 'chapter', order_index: 0, summary: 'Ch1', text_span: null }],
    facts: [{ entity_id: 'entity_1', type: 'knowledge', mode: 'use', value: 'the farm', beat_id: 'b1', order_index: 0 }],
  };
  const out = checkKnowledge(timeline);
  assert.equal(out.length, 1);
  assert.match(out[0].message, /MARA/);
  assert.doesNotMatch(out[0].message, /entity_1/);
});
