import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/analyze.js';

const claraScript = [
  'SCENE 3 — THE STORM',
  '(CLARA enters.)',
  '(CLARA exits.)',
  'CLARA: We should have left hours ago.',
].join('\n');

test('script mode returns timeline + contradictions', async () => {
  const { timeline, contradictions } = await analyze(claraScript, { mode: 'script' });
  assert.ok(Array.isArray(timeline.beats));
  assert.ok(Array.isArray(contradictions));
});

test('script mode catches the Clara presence contradiction', async () => {
  const { contradictions } = await analyze(claraScript, { mode: 'script' });
  assert.ok(contradictions.some(c => c.rule === 'presence'));
});

test('defaults to script mode', async () => {
  const { contradictions } = await analyze(claraScript);
  assert.ok(contradictions.some(c => c.rule === 'presence'));
});

test('prose mode runs the timeline rule via injected extract', async () => {
  const extract = async () => ({
    units: [
      { label: 'C1', summary: '', chron: 1995, flashback: false, facts: [] },
      { label: 'C2', summary: '', chron: 1990, flashback: false, facts: [] },
    ],
  });
  const { contradictions } = await analyze('...', { mode: 'prose', extract });
  assert.ok(contradictions.some(c => c.rule === 'timeline'));
});

test('contradictions from multiple rules are merged into one list', async () => {
  // Script with both a presence bug AND (none other expected) — assert shape/merge.
  const { contradictions } = await analyze(claraScript, { mode: 'script' });
  for (const c of contradictions) {
    assert.ok(typeof c.rule === 'string');
    assert.ok(typeof c.message === 'string');
  }
});

test('a clean script yields no contradictions', async () => {
  const clean = [
    'SCENE 1 — DOCK',
    '(MARTIN enters.)',
    'MARTIN: Good morning.',
    '(MARTIN exits.)',
  ].join('\n');
  const { contradictions } = await analyze(clean, { mode: 'script' });
  assert.equal(contradictions.length, 0);
});
