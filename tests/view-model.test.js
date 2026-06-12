import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBoard } from '../src/view-model.js';

// Clara: present in beat_1 (enter+speak) but with a presence contradiction there.
const timeline = {
  entities: [
    { id: 'clara', name: 'CLARA', aliases: [] },
    { id: 'martin', name: 'MARTIN', aliases: [] },
  ],
  beats: [
    { id: 'b1', unit: 'scene', order_index: 0, summary: 'Dock', text_span: null },
    { id: 'b2', unit: 'scene', order_index: 1, summary: 'Tower', text_span: null },
  ],
  facts: [
    { entity_id: 'clara', type: 'enter', beat_id: 'b1', order_index: 0 },
    { entity_id: 'clara', type: 'speak', beat_id: 'b1', order_index: 1 },
    { entity_id: 'martin', type: 'speak', beat_id: 'b2', order_index: 2 },
  ],
};
const contradictions = [
  { rule: 'presence', entity_id: 'clara', beat_id: 'b1', message: 'Clara speaks off-stage' },
];

test('beats map in order with labels', () => {
  const { beats } = buildBoard(timeline, contradictions);
  assert.deepEqual(beats.map(b => b.id), ['b1', 'b2']);
  assert.equal(beats[0].label, 'Dock');
});

test('beat with a contradiction is flagged hasProblem', () => {
  const { beats } = buildBoard(timeline, contradictions);
  assert.equal(beats.find(b => b.id === 'b1').hasProblem, true);
  assert.equal(beats.find(b => b.id === 'b2').hasProblem, false);
});

test('one character entry per entity', () => {
  const { characters } = buildBoard(timeline, contradictions);
  assert.equal(characters.length, 2);
});

test('character referenced by a contradiction has status conflict', () => {
  const { characters } = buildBoard(timeline, contradictions);
  assert.equal(characters.find(c => c.id === 'clara').status, 'conflict');
  assert.equal(characters.find(c => c.id === 'martin').status, 'ok');
});

test('cell is conflict where entity+beat has a contradiction', () => {
  const { characters } = buildBoard(timeline, contradictions);
  const clara = characters.find(c => c.id === 'clara');
  assert.equal(clara.cells.find(c => c.beat_id === 'b1').state, 'conflict');
});

test('cell is present where entity has a presence-ish fact and no conflict', () => {
  const { characters } = buildBoard(timeline, contradictions);
  const martin = characters.find(c => c.id === 'martin');
  assert.equal(martin.cells.find(c => c.beat_id === 'b2').state, 'present');
});

test('cell is absent where entity has no fact in the beat', () => {
  const { characters } = buildBoard(timeline, contradictions);
  const martin = characters.find(c => c.id === 'martin');
  assert.equal(martin.cells.find(c => c.beat_id === 'b1').state, 'absent');
});

test('every character has a cell for every beat', () => {
  const { characters, beats } = buildBoard(timeline, contradictions);
  for (const c of characters) assert.equal(c.cells.length, beats.length);
});

test('problems passes through the contradictions', () => {
  const { problems } = buildBoard(timeline, contradictions);
  assert.equal(problems.length, 1);
});

test('no contradictions → all ok, no problems', () => {
  const { characters, problems, beats } = buildBoard(timeline, []);
  assert.equal(problems.length, 0);
  assert.ok(characters.every(c => c.status === 'ok'));
  assert.ok(beats.every(b => !b.hasProblem));
});
