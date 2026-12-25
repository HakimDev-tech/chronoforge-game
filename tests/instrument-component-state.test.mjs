import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstrumentComponentState, applyInstrumentComponentAction, getComponentAvailability } from '../src/domain/instruments/InstrumentComponentState.ts';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';

const definition = RELEASE_INSTRUMENTS.compass;
const run = (snapshot, id, type, toolId, target = definition, replacement) => applyInstrumentComponentAction(snapshot, target, id, { type, toolId, replacement });

test('creates a deterministic domain snapshot without renderer objects', () => {
  const a = createInstrumentComponentState(definition);
  const b = createInstrumentComponentState(definition);
  assert.deepEqual(a, b);
  assert.equal(a.instrumentId, 'compass');
  assert.equal(a.sequence, 0);
  assert.equal(Object.keys(a.components).length, definition.components.length);
});

test('inspection increments a deterministic sequence and preserves condition', () => {
  const initial = createInstrumentComponentState(definition);
  const result = run(initial, 'case', 'inspect');
  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.equal(result.snapshot.sequence, 1);
  assert.equal(result.snapshot.components.case.inspectionCount, 1);
  assert.equal(result.snapshot.components.case.lastInspectedSequence, 1);
  assert.deepEqual(result.snapshot.components.case.condition, initial.components.case.condition);
});

test('rejects tools that do not match the requested operation', () => {
  const initial = createInstrumentComponentState(definition);
  const result = run(initial, 'gear-01', 'remove', 'tweezers');
  assert.equal(result.accepted, false);
  if (!result.accepted) assert.equal(result.reason, 'wrong-tool');
  assert.equal(initial.sequence, 0);
});

test('prevents removal of a non-removable pivot', () => {
  const initial = createInstrumentComponentState(definition);
  const result = run(initial, 'pivot-01', 'remove', 'screwdriver');
  assert.equal(result.accepted, false);
  if (!result.accepted) assert.equal(result.reason, 'not-removable');
});

test('enforces removal, cleaning, repair and reinstallation lifecycle', () => {
  let snapshot = createInstrumentComponentState(definition, { 'gear-01': { contamination: 0.7, damage: 0.4 } });
  const removed = run(snapshot, 'gear-01', 'remove', 'screwdriver');
  assert.equal(removed.accepted, true);
  if (!removed.accepted) return;
  snapshot = removed.snapshot;
  const cleaned = run(snapshot, 'gear-01', 'clean', 'brush');
  assert.equal(cleaned.accepted, true);
  if (!cleaned.accepted) return;
  snapshot = cleaned.snapshot;
  assert.equal(snapshot.components['gear-01'].condition.contamination, 0);
  const repaired = run(snapshot, 'gear-01', 'repair', 'tweezers');
  assert.equal(repaired.accepted, true);
  if (!repaired.accepted) return;
  snapshot = repaired.snapshot;
  assert.equal(snapshot.components['gear-01'].condition.damage, 0);
  const installed = run(snapshot, 'gear-01', 'install');
  assert.equal(installed.accepted, true);
  if (!installed.accepted) return;
  assert.equal(getComponentAvailability(installed.snapshot, 'gear-01'), 'available');
});

test('a removable pivot cannot be extracted while a gear still depends on it', () => {
  const mutable = { ...definition, components: definition.components.map((item) => item.id === 'pivot-01' ? { ...item, removable: true } : item) };
  const snapshot = createInstrumentComponentState(mutable);
  const blocked = run(snapshot, 'pivot-01', 'remove', 'screwdriver', mutable);
  assert.equal(blocked.accepted, false);
  if (!blocked.accepted) assert.equal(blocked.reason, 'component-in-use');
  const gear = run(snapshot, 'gear-01', 'remove', 'screwdriver', mutable);
  assert.equal(gear.accepted, true);
  if (!gear.accepted) return;
  const pivot = run(gear.snapshot, 'pivot-01', 'remove', 'screwdriver', mutable);
  assert.equal(pivot.accepted, true);
  if (!pivot.accepted) return;
  const prematureInstall = run(pivot.snapshot, 'gear-01', 'install', undefined, mutable);
  assert.equal(prematureInstall.accepted, false);
  if (!prematureInstall.accepted) assert.equal(prematureInstall.reason, 'pivot-not-installed');
  const pivotInstall = run(pivot.snapshot, 'pivot-01', 'install', undefined, mutable);
  assert.equal(pivotInstall.accepted, true);
  if (!pivotInstall.accepted) return;
  const gearInstall = run(pivotInstall.snapshot, 'gear-01', 'install', undefined, mutable);
  assert.equal(gearInstall.accepted, true);
});

test('lubrication reduces friction by a bounded deterministic amount', () => {
  const mutable = { ...definition, components: definition.components.map((item) => item.id === 'pivot-01' ? { ...item, removable: true } : item) };
  const state = createInstrumentComponentState(mutable, { 'pivot-01': { friction: 0.5 } });
  const gearRemoved = run(state, 'gear-01', 'remove', 'screwdriver', mutable);
  assert.equal(gearRemoved.accepted, true);
  if (!gearRemoved.accepted) return;
  const extracted = run(gearRemoved.snapshot, 'pivot-01', 'remove', 'screwdriver', mutable);
  assert.equal(extracted.accepted, true);
  if (!extracted.accepted) return;
  const lubricated = run(extracted.snapshot, 'pivot-01', 'lubricate', 'oil', mutable);
  assert.equal(lubricated.accepted, true);
  if (!lubricated.accepted) return;
  assert.equal(lubricated.snapshot.components['pivot-01'].condition.friction, 0.34);
});

test('allows cleaning and lubrication on an installed bearing without disassembly', () => {
  let snapshot = createInstrumentComponentState(definition, { 'pivot-01': { contamination: 0.65, friction: 0.5 } });
  const cleaned = run(snapshot, 'pivot-01', 'clean', 'brush');
  assert.equal(cleaned.accepted, true);
  if (!cleaned.accepted) return;
  snapshot = cleaned.snapshot;
  assert.equal(snapshot.components['pivot-01'].assembly, 'installed');
  assert.equal(snapshot.components['pivot-01'].condition.contamination, 0);
  const lubricated = run(snapshot, 'pivot-01', 'lubricate', 'oil');
  assert.equal(lubricated.accepted, true);
  if (!lubricated.accepted) return;
  assert.equal(lubricated.snapshot.components['pivot-01'].condition.friction, 0.34);
});

test('allows in-situ alignment only while the component is available', () => {
  const initial = createInstrumentComponentState(definition, { needle: { alignmentError: 0.18 } });
  const aligned = run(initial, 'needle', 'align', 'tweezers');
  assert.equal(aligned.accepted, true);
  if (aligned.accepted) assert.equal(aligned.snapshot.components.needle.condition.alignmentError, 0);
});

test('replacement preserves stable identity and increments replacement history', () => {
  const initial = createInstrumentComponentState(definition, { 'gear-01': { damage: 0.9 } });
  const removed = run(initial, 'gear-01', 'remove', 'screwdriver');
  assert.equal(removed.accepted, true);
  if (!removed.accepted) return;
  const incompatible = run(removed.snapshot, 'gear-01', 'replace', 'tweezers', definition, { id: 'spare-spring-01', kind: 'spring' });
  assert.equal(incompatible.accepted, false);
  if (!incompatible.accepted) assert.equal(incompatible.reason, 'incompatible-replacement');
  const replaced = run(removed.snapshot, 'gear-01', 'replace', 'tweezers', definition, { id: 'spare-gear-01', kind: 'gear' });
  assert.equal(replaced.accepted, true);
  if (!replaced.accepted) return;
  assert.equal(replaced.snapshot.components['gear-01'].id, 'gear-01');
  assert.equal(replaced.snapshot.components['gear-01'].replacementCount, 1);
  assert.equal(replaced.snapshot.components['gear-01'].installedPartId, 'spare-gear-01');
  assert.equal(replaced.snapshot.components['gear-01'].condition.damage, 0);
});

test('rejects non-finite and out-of-range initial condition values', () => {
  assert.throws(() => createInstrumentComponentState(definition, { case: { wear: 1.2 } }), RangeError);
  assert.throws(() => createInstrumentComponentState(definition, { case: { friction: Number.NaN } }), RangeError);
});

test('availability distinguishes available, removed and unknown components', () => {
  const initial = createInstrumentComponentState(definition);
  assert.equal(getComponentAvailability(initial, 'gear-01'), 'available');
  assert.equal(getComponentAvailability(initial, 'not-real'), 'unknown');
  const removed = run(initial, 'gear-01', 'remove', 'screwdriver');
  assert.equal(removed.accepted, true);
  if (removed.accepted) assert.equal(getComponentAvailability(removed.snapshot, 'gear-01'), 'removed');
});


test('rejects installation when an ancestor frame is missing or unavailable', () => {
  const initial = createInstrumentComponentState(definition);
  const unavailableAncestor = {
    ...initial,
    components: {
      ...initial.components,
      case: { ...initial.components.case, assembly: 'removed' },
      'gear-01': { ...initial.components['gear-01'], assembly: 'removed' },
    },
  };
  const blocked = run(unavailableAncestor, 'gear-01', 'install');
  assert.equal(blocked.accepted, false);
  if (!blocked.accepted) assert.equal(blocked.reason, 'parent-not-installed');
});

test('treats a missing parent reference as unavailable instead of an installed root', () => {
  const initial = createInstrumentComponentState(definition);
  const orphaned = {
    ...initial,
    components: {
      ...initial.components,
      'gear-01': { ...initial.components['gear-01'], parentId: 'missing-frame' },
    },
  };
  assert.equal(getComponentAvailability(orphaned, 'gear-01'), 'blocked');
  const blocked = run(orphaned, 'gear-01', 'inspect');
  assert.equal(blocked.accepted, false);
  if (!blocked.accepted) assert.equal(blocked.reason, 'component-not-installed');
});
