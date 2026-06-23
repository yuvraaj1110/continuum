import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPresence } from '../src/rules/presence.js';

// Helper: build a minimal timeline. facts are given in scene order.
function tl(facts, entities = [{ id: 'clara', name: 'CLARA', aliases: [] }]) {
  const beats = [...new Set(facts.map(f => f.beat_id))].map((id, i) => ({
    id, unit: id, order_index: i, summary: '', text_span: null,
  }));
  return { entities, beats, facts: facts.map((f, i) => ({ order_index: i, ...f })) };
}

test('exit then speaks → contradiction (the Clara bug)', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'enter', beat_id: 's3' },
    { entity_id: 'clara', type: 'exit', beat_id: 's3' },
    { entity_id: 'clara', type: 'speak', beat_id: 's3' },
  ]));
  assert.equal(out.length, 1);
  assert.equal(out[0].rule, 'presence');
  assert.equal(out[0].entity_id, 'clara');
  assert.equal(out[0].beat_id, 's3');
});

test('exit, re-enter, then speaks → no contradiction', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'enter', beat_id: 's3' },
    { entity_id: 'clara', type: 'exit', beat_id: 's3' },
    { entity_id: 'clara', type: 'enter', beat_id: 's3' },
    { entity_id: 'clara', type: 'speak', beat_id: 's3' },
  ]));
  assert.equal(out.length, 0);
});

test('speaks while present (entered, not exited) → no contradiction', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'enter', beat_id: 's3' },
    { entity_id: 'clara', type: 'speak', beat_id: 's3' },
  ]));
  assert.equal(out.length, 0);
});

test('off-stage (O.S.) line after exit → exempt, no contradiction', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'enter', beat_id: 's3' },
    { entity_id: 'clara', type: 'exit', beat_id: 's3' },
    { entity_id: 'clara', type: 'speak', beat_id: 's3', offstage: true },
  ]));
  assert.equal(out.length, 0);
});

test('presence resets per scene — exit in s1 does not affect s2', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'enter', beat_id: 's1' },
    { entity_id: 'clara', type: 'exit', beat_id: 's1' },
    { entity_id: 'clara', type: 'enter', beat_id: 's2' },
    { entity_id: 'clara', type: 'speak', beat_id: 's2' },
  ]));
  assert.equal(out.length, 0);
});

test('two different scenes each with their own exit-then-speak → two contradictions', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'exit', beat_id: 's1' },
    { entity_id: 'clara', type: 'speak', beat_id: 's1' },
    { entity_id: 'clara', type: 'exit', beat_id: 's2' },
    { entity_id: 'clara', type: 'speak', beat_id: 's2' },
  ]));
  assert.equal(out.length, 2);
});

test('a clean character produces no contradictions', () => {
  const out = checkPresence(tl(
    [
      { entity_id: 'martin', type: 'enter', beat_id: 's2' },
      { entity_id: 'martin', type: 'speak', beat_id: 's2' },
      { entity_id: 'martin', type: 'exit', beat_id: 's2' },
    ],
    [{ id: 'martin', name: 'MARTIN', aliases: [] }],
  ));
  assert.equal(out.length, 0);
});

test('contradiction carries a human-readable message', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'exit', beat_id: 's3' },
    { entity_id: 'clara', type: 'speak', beat_id: 's3' },
  ]));
  assert.ok(typeof out[0].message === 'string' && out[0].message.length > 0);
});

test('speaking at scene open with no prior enter → no contradiction (implicitly present)', () => {
  const out = checkPresence(tl([
    { entity_id: 'clara', type: 'speak', beat_id: 's1' },
  ]));
  assert.equal(out.length, 0);
});
