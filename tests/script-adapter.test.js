import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseScript } from '../src/script-adapter.js';

const find = (facts, p) => facts.filter(f =>
  Object.entries(p).every(([k, v]) => f[k] === v));

test('detects scene headers as beats', () => {
  const { beats } = parseScript(
    'SCENE 1 — DOCK\nCLARA: Hello.\n\nSCENE 2 — TOWER\nMARTIN: Hi.');
  assert.equal(beats.length, 2);
});

test('character cue becomes a speak fact', () => {
  const { facts, entities } = parseScript('SCENE 1\nCLARA: We should go.');
  const clara = entities.find(e => e.name.toUpperCase() === 'CLARA');
  assert.ok(clara);
  assert.equal(find(facts, { entity_id: clara.id, type: 'speak' }).length, 1);
});

test('(NAME exits) and (EXIT NAME) both produce an exit fact', () => {
  const a = parseScript('SCENE 1\n(CLARA exits.)');
  const b = parseScript('SCENE 1\n(EXIT CLARA)');
  assert.equal(a.facts.filter(f => f.type === 'exit').length, 1);
  assert.equal(b.facts.filter(f => f.type === 'exit').length, 1);
});

test('(NAME enters) and (ENTER NAME) both produce an enter fact', () => {
  const a = parseScript('SCENE 1\n(MARTIN enters.)');
  const b = parseScript('SCENE 1\n(ENTER MARTIN)');
  assert.equal(a.facts.filter(f => f.type === 'enter').length, 1);
  assert.equal(b.facts.filter(f => f.type === 'enter').length, 1);
});

test('O.S. / V.O. cue marks the speak fact offstage', () => {
  const { facts } = parseScript('SCENE 1\nCLARA (O.S.): I am outside.');
  const spoken = facts.find(f => f.type === 'speak');
  assert.equal(spoken.offstage, true);
});

test('same name in different casing maps to one entity', () => {
  const { entities } = parseScript('SCENE 1\nCLARA: Hi.\n(Clara exits.)');
  const claras = entities.filter(e => e.name.toUpperCase() === 'CLARA');
  assert.equal(claras.length, 1);
});

test('full Clara scenario parses into enter→exit→speak in one scene', () => {
  const script = [
    'SCENE 3 — THE STORM',
    '(CLARA enters.)',
    'CLARA: It is getting worse.',
    '(CLARA exits.)',
    'CLARA: We should have left hours ago.',
  ].join('\n');
  const { facts, entities, beats } = parseScript(script);
  assert.equal(beats.length, 1);
  const clara = entities.find(e => e.name.toUpperCase() === 'CLARA');
  const seq = facts
    .filter(f => f.entity_id === clara.id)
    .sort((a, b) => a.order_index - b.order_index)
    .map(f => f.type);
  assert.deepEqual(seq, ['enter', 'speak', 'exit', 'speak']);
});
