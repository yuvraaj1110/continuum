import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseProse } from '../src/prose-adapter.js';

// A fake Granite extraction — lets us test normalization deterministically.
const fakeExtraction = {
  units: [
    {
      label: 'Chapter 1', summary: 'Mara arrives', chron: 1990, flashback: false,
      facts: [
        { entity: 'Mara', type: 'presence' },
        { entity: 'Mara', type: 'knowledge', value: 'the map exists' },
      ],
    },
    {
      label: 'Chapter 2', summary: 'A memory', chron: 1985, flashback: true,
      facts: [
        { entity: 'mara', type: 'presence' }, // lower-case → same entity
      ],
    },
  ],
};
const fakeExtract = async () => fakeExtraction;

test('each unit becomes a beat, in order', async () => {
  const { beats } = await parseProse('...', { extract: fakeExtract });
  assert.equal(beats.length, 2);
  assert.equal(beats[0].order_index, 0);
  assert.equal(beats[1].order_index, 1);
});

test('beat carries chron and flashback', async () => {
  const { beats } = await parseProse('...', { extract: fakeExtract });
  assert.equal(beats[0].chron, 1990);
  assert.equal(beats[0].flashback, false);
  assert.equal(beats[1].chron, 1985);
  assert.equal(beats[1].flashback, true);
});

test('entities deduped case-insensitively across units', async () => {
  const { entities } = await parseProse('...', { extract: fakeExtract });
  assert.equal(entities.filter(e => e.name.toUpperCase() === 'MARA').length, 1);
});

test('facts reference real entity + beat ids', async () => {
  const { entities, beats, facts } = await parseProse('...', { extract: fakeExtract });
  const ids = new Set(entities.map(e => e.id));
  const bids = new Set(beats.map(b => b.id));
  assert.ok(facts.length >= 3);
  for (const f of facts) {
    assert.ok(ids.has(f.entity_id));
    assert.ok(bids.has(f.beat_id));
  }
});

test('knowledge fact preserves its value', async () => {
  const { facts } = await parseProse('...', { extract: fakeExtract });
  const k = facts.find(f => f.type === 'knowledge');
  assert.equal(k.value, 'the map exists');
});

test('flashback defaults to false when omitted', async () => {
  const extract = async () => ({ units: [{ label: 'C1', summary: '', chron: 1, facts: [] }] });
  const { beats } = await parseProse('...', { extract });
  assert.equal(beats[0].flashback, false);
});

test('output feeds the timeline rule shape (beats have chron/flashback)', async () => {
  const { beats } = await parseProse('...', { extract: fakeExtract });
  for (const b of beats) {
    assert.ok('chron' in b && 'flashback' in b);
  }
});
