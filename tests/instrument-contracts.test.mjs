import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInstrumentDefinition, assertValidInstrumentDefinition } from '../src/domain/instruments/InstrumentContracts.ts';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';

test('release instruments expose renderer-independent, valid contracts', () => {
  for (const [id, definition] of Object.entries(RELEASE_INSTRUMENTS)) {
    assert.equal(definition.id, id.replaceAll('_', '-'));
    assert.deepEqual(validateInstrumentDefinition(definition), []);
    assertValidInstrumentDefinition(definition);
    assert.ok(definition.components.some((component) => component.kind === 'pivot'));
    assert.ok(definition.constraints.length > 0);
    assert.ok(definition.operations.length >= 5);
    assert.equal(definition.testProtocols.length, 1);
  }
});

test('instrument contracts preserve distinct mechanical identities', () => {
  const compass = RELEASE_INSTRUMENTS.compass;
  const watch = RELEASE_INSTRUMENTS.pocket_watch;
  const astrolabe = RELEASE_INSTRUMENTS.astrolabe;

  assert.ok(compass.components.some((component) => component.id === 'needle'));
  assert.ok(watch.components.some((component) => component.id === 'mainspring'));
  assert.ok(watch.components.some((component) => component.id === 'balance-wheel'));
  assert.ok(astrolabe.constraints.some((constraint) => constraint.kind === 'coaxial'));
  assert.notEqual(compass.testProtocols[0].metric, watch.testProtocols[0].metric);
  assert.notEqual(watch.testProtocols[0].metric, astrolabe.testProtocols[0].metric);
});

test('contract validator rejects duplicate ids, broken pivots and cyclic hierarchy', () => {
  const invalid = {
    id: 'bad-instrument',
    schemaVersion: 1,
    rootComponentId: 'root',
    components: [
      { id: 'root', kind: 'root', parentId: null, removable: false },
      { id: 'plate', kind: 'plate', parentId: 'gear', removable: false },
      { id: 'gear', kind: 'gear', parentId: 'plate', pivotId: 'missing-pivot', removable: true },
      { id: 'gear', kind: 'gear', parentId: 'plate', removable: true },
    ],
    constraints: [{ id: 'bad-axis', kind: 'revolute', componentIds: ['gear', 'unknown'], axis: [0, 0, 0] }],
    operations: [{ id: 'bad-operation', kind: 'clean', targetComponentIds: ['unknown'], toolId: 'brush' }],
    testProtocols: [{
      id: 'bad-test', metric: '', unit: '', acceptance: { kind: 'absolute-tolerance', target: 0, tolerance: -1 },
      sampleRateHz: 0, durationSeconds: -1,
    }],
  };
  const issues = validateInstrumentDefinition(invalid);
  assert.ok(issues.some((issue) => issue.message.includes('Duplicate component id')));
  assert.ok(issues.some((issue) => issue.message.includes('pivot component')));
  assert.ok(issues.some((issue) => issue.message.includes('parent cycle')));
  assert.ok(issues.some((issue) => issue.message.includes('finite, non-zero axis')));
  assert.ok(issues.some((issue) => issue.message.includes('Unknown target component')));
  assert.ok(issues.some((issue) => issue.message.includes('non-negative')));
});
