import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBible } from '../src/bible.js';

const timeline = {
  entities: [
    { id: 'mara', name: 'MARA', aliases: [] },
    { id: 'chen', name: 'PROFESSOR CHEN', aliases: [] },
  ],
  beats: [
    { id: 'b1', unit: 'chapter', order_index: 0, summary: 'The Dinner', text_span: null, chron: 1990, flashback: false },
    { id: 'b2', unit: 'chapter', order_index: 1, summary: 'The Memory', text_span: null, chron: 1985, flashback: true },
  ],
  facts: [
    { entity_id: 'mara', type: 'presence', beat_id: 'b1', order_index: 0 },
    { entity_id: 'mara', type: 'knowledge', value: 'father sold the farm', mode: 'use', beat_id: 'b1', order_index: 1 },
    { entity_id: 'chen', type: 'presence', beat_id: 'b2', order_index: 2 },
  ],
};
const contradictions = [
  { rule: 'knowledge', entity_id: 'mara', beat_id: 'b1', value: 'father sold the farm', message: 'MARA acts on info before learning it' },
];

test('returns a Markdown string with a title heading', () => {
  const md = buildBible(timeline, contradictions, { title: 'The Farm — Story Bible' });
  assert.equal(typeof md, 'string');
  assert.match(md, /# The Farm — Story Bible/);
});

test('default title when none provided', () => {
  const md = buildBible(timeline, contradictions);
  assert.match(md, /# Story Bible/);
});

test('lists every character by name', () => {
  const md = buildBible(timeline, contradictions);
  assert.match(md, /MARA/);
  assert.match(md, /PROFESSOR CHEN/);
});

test('shows the beats a character appears in (by label)', () => {
  const md = buildBible(timeline, contradictions);
  // MARA appears in The Dinner; CHEN in The Memory
  assert.match(md, /MARA[\s\S]*The Dinner/);
});

test('lists a character\'s known information', () => {
  const md = buildBible(timeline, contradictions);
  assert.match(md, /father sold the farm/);
});

test('has a Timeline section with beats in order and flashback marker', () => {
  const md = buildBible(timeline, contradictions);
  assert.match(md, /## Timeline/);
  assert.match(md, /The Dinner/);
  assert.match(md, /The Memory[\s\S]*flashback/i);
  assert.ok(md.indexOf('The Dinner') < md.indexOf('The Memory'));
});

test('shows chronology and a marker when time is unknown', () => {
  const tl = { ...timeline, beats: [{ id: 'bx', unit: 'chapter', order_index: 0, summary: 'Mystery', chron: null, flashback: false }], facts: [] };
  const md = buildBible(tl, []);
  assert.match(md, /Mystery/);
  assert.match(md, /n\/a/i);
});

test('has a Continuity Issues section listing contradiction messages', () => {
  const md = buildBible(timeline, contradictions);
  assert.match(md, /## Continuity Issues/);
  assert.match(md, /acts on info before learning it/);
});

test('says no issues when there are none', () => {
  const md = buildBible(timeline, []);
  assert.match(md, /No continuity issues/i);
});
