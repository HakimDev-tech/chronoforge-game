import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateInstrumentDefinition, assertValidInstrumentDefinition } from '../src/domain/instruments/InstrumentContracts.ts';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';
import { COMPASS_COMPONENT_IDS } from '../src/game/instruments/CompassComponentIds.ts';
import { POCKET_WATCH_COMPONENT_IDS } from '../src/game/instruments/PocketWatchComponentIds.ts';
import { ASTROLABE_COMPONENT_IDS } from '../src/game/instruments/AstrolabeComponentIds.ts';

const assetManifest = JSON.parse(await readFile(new URL('../assets/manifest.json', import.meta.url), 'utf8'));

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

test('hero asset manifest component and pivot expectations match each instrument contract', () => {
  for (const [id, definition] of Object.entries(RELEASE_INSTRUMENTS)) {
    const asset = assetManifest.assets.find((entry) => entry.assetId === definition.id);
    assert.ok(asset, `Missing hero asset manifest entry for ${definition.id}`);
    const contractComponentIds = definition.components.map((component) => component.id).sort();
    const contractPivotIds = definition.components
      .filter((component) => component.kind === 'pivot')
      .map((component) => component.id)
      .sort();
    assert.deepEqual([...asset.expectedComponentIds].sort(), contractComponentIds, `${definition.id} component manifest drift`);
    assert.deepEqual([...asset.expectedPivotIds].sort(), contractPivotIds, `${definition.id} pivot manifest drift`);
  }
});

test('bearing operations include every instrument pivot, including specialized pivots', () => {
  for (const definition of Object.values(RELEASE_INSTRUMENTS)) {
    const pivotIds = definition.components
      .filter((component) => component.kind === 'pivot')
      .map((component) => component.id)
      .sort();
    const clean = definition.operations.find((operation) => operation.id === `${definition.id}-clean-bearings`);
    const lubricate = definition.operations.find((operation) => operation.id === `${definition.id}-lubricate-bearings`);
    assert.deepEqual([...clean.targetComponentIds].sort(), pivotIds);
    assert.deepEqual([...lubricate.targetComponentIds].sort(), pivotIds);
  }
});

test('compass stable scene registry agrees with its renderer-independent contract', () => {
  const contractIds = RELEASE_INSTRUMENTS.compass.components.map((component) => component.id).sort();
  assert.deepEqual([...COMPASS_COMPONENT_IDS].sort(), contractIds);
});

test('pocket-watch contract and stable scene registry agree on every mechanical component', () => {
  const definition = RELEASE_INSTRUMENTS.pocket_watch;
  const contractIds = definition.components.map((component) => component.id).sort();
  assert.deepEqual([...POCKET_WATCH_COMPONENT_IDS].sort(), contractIds);
  assert.equal(definition.components.find((component) => component.id === 'mainspring')?.kind, 'spring');
  assert.equal(definition.components.find((component) => component.id === 'balance-pivot')?.kind, 'pivot');
  const balanceWheel = definition.components.find((component) => component.id === 'balance-wheel');
  assert.equal(balanceWheel?.kind, 'balance-wheel');
  assert.equal(balanceWheel?.pivotId, 'balance-pivot');
  const regulatorFork = definition.components.find((component) => component.id === 'regulator-fork');
  assert.equal(regulatorFork?.kind, 'regulator');
  assert.equal(regulatorFork?.parentId, 'plate');
  assert.ok(definition.constraints.some((constraint) => constraint.id === 'regulator-fork-axis' && constraint.kind === 'revolute'));
  assert.ok(definition.operations.some((operation) => operation.id === 'pocket-watch-adjust-regulator' && operation.kind === 'calibrate' && operation.targetComponentIds.includes('regulator-fork')));
  const watchHands = definition.components.find((component) => component.id === 'watch-hands');
  assert.equal(watchHands?.kind, 'needle');
  assert.equal(watchHands?.pivotId, 'hand-pivot');
  assert.ok(definition.components.some((component) => component.id === 'hand-pivot' && component.kind === 'pivot'));
  assert.ok(definition.constraints.some((constraint) => constraint.id === 'watch-hands-axis'));
});


test('astrolabe contract and stable scene registry cover all five gears and three concentric rings', () => {
  const definition = RELEASE_INSTRUMENTS.astrolabe;
  const contractIds = definition.components.map((component) => component.id).sort();
  assert.deepEqual([...ASTROLABE_COMPONENT_IDS].sort(), contractIds);
  for (let index = 1; index <= 3; index += 1) {
    const suffix = String(index).padStart(2, '0');
    const ring = definition.components.find((component) => component.id === `ring-${suffix}`);
    const pivot = definition.components.find((component) => component.id === `ring-pivot-${suffix}`);
    assert.equal(ring?.kind, 'ring');
    assert.equal(ring?.pivotId, `ring-pivot-${suffix}`);
    assert.equal(pivot?.kind, 'pivot');
    assert.ok(definition.constraints.some((constraint) => constraint.id === `ring-axis-${suffix}` && constraint.kind === 'coaxial'));
  }
  for (const operationId of ['astrolabe-realign-concentric-axis', 'astrolabe-calibrate-rings', 'astrolabe-clean-ring-track', 'astrolabe-lubricate-ring-bearing']) {
    const operation = definition.operations.find((item) => item.id === operationId);
    assert.deepEqual(operation?.targetComponentIds, ['ring-01', 'ring-02', 'ring-03']);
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
