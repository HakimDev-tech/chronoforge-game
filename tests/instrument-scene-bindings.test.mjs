import test from 'node:test';
import assert from 'node:assert/strict';
import { InstrumentComponentRegistry } from '../src/game/instruments/InstrumentComponentRegistry.ts';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';
import { COMPASS_COMPONENT_IDS } from '../src/game/instruments/CompassComponentIds.ts';

test('compass component registry binds every stable contract ID to its scene object', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry();
  const objects = new Map(definition.components.map((component) => [component.id, {}]));

  for (const [componentId, object] of objects) registry.bind(COMPASS_COMPONENT_IDS, componentId, object);

  assert.deepEqual(registry.getMissingComponentIds(COMPASS_COMPONENT_IDS), []);
  assert.deepEqual(registry.getBoundIds(), [...objects.keys()].sort());
  for (const [componentId, object] of objects) {
    assert.strictEqual(registry.get(COMPASS_COMPONENT_IDS, componentId), object);
  }
});

test('component registry rejects unknown IDs and duplicate bindings', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry();
  const object = {};

  assert.throws(() => registry.bind(COMPASS_COMPONENT_IDS, 'not-in-the-contract', object), /unknown instrument component/i);
  registry.bind(COMPASS_COMPONENT_IDS, 'needle', object);
  assert.throws(() => registry.bind(COMPASS_COMPONENT_IDS, 'needle', {}), /already bound/i);
  assert.equal(registry.get(COMPASS_COMPONENT_IDS, 'not-in-the-contract'), null);
});

test('clearing scene bindings leaves no stale objects after an instrument rebuild', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry();
  registry.bind(COMPASS_COMPONENT_IDS, 'root', {});
  registry.bind(COMPASS_COMPONENT_IDS, 'needle', {});

  registry.clear();

  assert.deepEqual(registry.getBoundIds(), []);
  assert.deepEqual(registry.getMissingComponentIds(COMPASS_COMPONENT_IDS), [...COMPASS_COMPONENT_IDS].sort());
});

test('runtime compass ID projection remains in exact parity with the domain contract', () => {
  const contractIds = RELEASE_INSTRUMENTS.compass.components.map((component) => component.id).sort();
  assert.deepEqual([...COMPASS_COMPONENT_IDS].sort(), contractIds);
});
