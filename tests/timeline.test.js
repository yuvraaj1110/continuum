import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTimeline } from '../src/rules/timeline.js';

// Helper: build beats in narrative order from {chron, flashback} specs.
function beats(specs) {
  return {
    entities: [],
    facts: [],
    beats: specs.map((s, i) => ({
      id: `b${i + 1}`, unit: 'chapter', order_index: i,
      summary: '', text_span: null,
      chron: s.chron ?? null, flashback: !!s.flashback,
    })),
  };
}

test('chronology rising with narrative order → no contradiction', () => {
  const out = checkTimeline(beats([{ chron: 1990 }, { chron: 1992 }, { chron: 1995 }]));
  assert.equal(out.length, 0);
});

test('a later beat set earlier in time (not flashback) → contradiction', () => {
  const out = checkTimeline(beats([{ chron: 1990 }, { chron: 1995 }, { chron: 1992 }]));
  assert.equal(out.length, 1);
  assert.equal(out[0].rule, 'timeline');
  assert.equal(out[0].beat_id, 'b3');
});

test('same regression but marked flashback → no contradiction', () => {
  const out = checkTimeline(beats([{ chron: 1990 }, { chron: 1995 }, { chron: 1992, flashback: true }]));
  assert.equal(out.length, 0);
});

test('beats with unknown chron (null) are ignored', () => {
  const out = checkTimeline(beats([{ chron: 1990 }, { chron: null }, { chron: 1995 }]));
  assert.equal(out.length, 0);
});

test('null-chron beat between does not reset the max', () => {
  const out = checkTimeline(beats([{ chron: 1995 }, { chron: null }, { chron: 1990 }]));
  assert.equal(out.length, 1);
  assert.equal(out[0].beat_id, 'b3');
});

test('multiple regressions → multiple contradictions', () => {
  const out = checkTimeline(beats([{ chron: 2000 }, { chron: 1990 }, { chron: 1985 }]));
  assert.equal(out.length, 2);
});

test('equal chron is not a regression', () => {
  const out = checkTimeline(beats([{ chron: 1990 }, { chron: 1990 }]));
  assert.equal(out.length, 0);
});

test('contradiction carries a human-readable message', () => {
  const out = checkTimeline(beats([{ chron: 1995 }, { chron: 1990 }]));
  assert.ok(typeof out[0].message === 'string' && out[0].message.length > 0);
});
