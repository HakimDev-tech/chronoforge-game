import test from 'node:test';
import assert from 'node:assert/strict';
import { InstrumentComponentRegistry } from '../src/game/instruments/InstrumentComponentRegistry.ts';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';

test('compass component registry binds every stable contract ID to its scene object', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry<object>();
  const objects = new Map(definition.components.map((component) => [component.id, {}]));

  for (const [componentId, object] of objects) registry.bind(definition, componentId, object);

  assert.deepEqual(registry.getMissingComponentIds(definition), []);
  assert.deepEqual(registry.getBoundIds(), [...objects.keys()].sort());
  for (const [componentId, object] of objects) {
    assert.strictEqual(registry.get(definition, componentId), object);
  }
});

test('component registry rejects unknown IDs and duplicate bindings', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry<object>();
  const object = {};

  assert.throws(() => registry.bind(definition, 'not-in-the-contract', object), /unknown instrument component/i);
  registry.bind(definition, 'needle', object);
  assert.throws(() => registry.bind(definition, 'needle', {}), /already bound/i);
  assert.equal(registry.get(definition, 'not-in-the-contract'), null);
});

test('clearing scene bindings leaves no stale objects after an instrument rebuild', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const registry = new InstrumentComponentRegistry<object>();
  registry.bind(definition, 'root', {});
  registry.bind(definition, 'needle', {});

  registry.clear();

  assert.deepEqual(registry.getBoundIds(), []);
  assert.deepEqual(registry.getMissingComponentIds(definition), definition.components.map((component) => component.id).sort());
});
