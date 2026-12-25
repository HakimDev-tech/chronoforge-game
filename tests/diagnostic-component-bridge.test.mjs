import test from 'node:test';
import assert from 'node:assert/strict';
import { createDiagnosticComponentSnapshot, recordDiagnosticComponentEvidence, applyDiagnosticComponentIntervention, projectDiagnosticMechanicalStateToComponents } from '../src/game/diagnostics/DiagnosticComponentBridge.ts';
import { createDiagnosticMechanicalState, applyDiagnosticMechanicalIntervention } from '../src/game/diagnostics/DiagnosticMechanics.ts';

test('maps diagnostic evidence to stable instrument component identities', () => {
  const compass = createDiagnosticComponentSnapshot('compass');
  const result = recordDiagnosticComponentEvidence(compass, 'compass', 'needle-wobble');
  assert.equal(result?.accepted, true);
  if (result?.accepted) {
    assert.equal(result.snapshot.components.needle.inspectionCount, 1);
    assert.equal(result.snapshot.components['needle-pivot'].inspectionCount, 0);
  }
  assert.equal(recordDiagnosticComponentEvidence(compass, 'compass', 'unmapped-evidence'), null);
});

test('maps watch and astrolabe evidence to their distinct mechanical components', () => {
  const watch = recordDiagnosticComponentEvidence(createDiagnosticComponentSnapshot('pocket_watch'), 'pocket_watch', 'rate-drift');
  assert.equal(watch?.accepted, true);
  if (watch?.accepted) assert.equal(watch.snapshot.components['balance-wheel'].inspectionCount, 1);
  const astrolabe = recordDiagnosticComponentEvidence(createDiagnosticComponentSnapshot('astrolabe'), 'astrolabe', 'central-axis-offset');
  assert.equal(astrolabe?.accepted, true);
  if (astrolabe?.accepted) assert.equal(astrolabe.snapshot.components['ring-pivot-01'].inspectionCount, 1);
});

test('bearing service updates installed compass pivot state in place', () => {
  const initial = createDiagnosticComponentSnapshot('compass');
  const cleaned = applyDiagnosticComponentIntervention(initial, 'compass', 'clean-bearing');
  assert.equal(cleaned?.accepted, true);
  if (!cleaned?.accepted) return;
  assert.equal(cleaned.snapshot.components['needle-pivot'].assembly, 'installed');
  assert.equal(cleaned.snapshot.components['needle-pivot'].condition.contamination, 0);
  const lubricated = applyDiagnosticComponentIntervention(cleaned.snapshot, 'compass', 'lubricate-bearing');
  assert.equal(lubricated?.accepted, true);
  if (lubricated?.accepted) assert.ok(lubricated.snapshot.components['needle-pivot'].condition.friction < 0.18);
});

test('gear replacement uses a compatible spare while preserving the stable gear ID', () => {
  const result = applyDiagnosticComponentIntervention(createDiagnosticComponentSnapshot('compass'), 'compass', 'replace-worn-gear');
  assert.equal(result?.accepted, true);
  if (!result?.accepted) return;
  assert.equal(result.snapshot.components['gear-01'].assembly, 'installed');
  assert.equal(result.snapshot.components['gear-01'].id, 'gear-01');
  assert.equal(result.snapshot.components['gear-01'].installedPartId, 'spare-compass-gear-01');
  assert.equal(result.snapshot.components['gear-01'].replacementCount, 1);
});

test('watch regulation and astrolabe track interventions target their own components', () => {
  const watch = applyDiagnosticComponentIntervention(createDiagnosticComponentSnapshot('pocket_watch'), 'pocket_watch', 'adjust-regulator');
  assert.equal(watch?.accepted, true);
  if (watch?.accepted) assert.equal(watch.snapshot.components['regulator-fork'].condition.alignmentError, 0);
  const astrolabe = applyDiagnosticComponentIntervention(createDiagnosticComponentSnapshot('astrolabe'), 'astrolabe', 'clean-ring-track');
  assert.equal(astrolabe?.accepted, true);
  if (astrolabe?.accepted) assert.equal(astrolabe.snapshot.components['ring-01'].condition.contamination, 0);
});


test('fault-case component snapshots begin with the affected authored component condition', () => {
  const bearing = createDiagnosticComponentSnapshot('compass', 'compass-bearing-friction');
  assert.equal(bearing.components['needle-pivot'].condition.contamination, 0.34);
  assert.equal(bearing.components['needle-pivot'].condition.friction, 2.8 / 3);

  const alignment = createDiagnosticComponentSnapshot('compass', 'compass-axis-alignment');
  assert.equal(alignment.components.needle.condition.alignmentError, 0.348 / 1.12);

  const transmission = createDiagnosticComponentSnapshot('pocket_watch', 'pocket-watch-transmission-wear');
  assert.equal(transmission.components['gear-02'].condition.wear, 0.23);

  const regulation = createDiagnosticComponentSnapshot('pocket_watch', 'pocket-watch-regulation-drift');
  assert.equal(regulation.components['regulator-fork'].condition.alignmentError, 0.12);

  const axis = createDiagnosticComponentSnapshot('astrolabe', 'astrolabe-axis-alignment');
  assert.equal(axis.components['ring-01'].condition.alignmentError, 0.42);

  const friction = createDiagnosticComponentSnapshot('astrolabe', 'astrolabe-ring-friction');
  assert.equal(friction.components['ring-01'].condition.contamination, 0.29);
  assert.ok(Math.abs(friction.components['ring-02'].condition.friction - 0.93) < 1e-8);
});

test('case-specific component baselines reject cross-instrument fault IDs', () => {
  assert.throws(() => createDiagnosticComponentSnapshot('compass', 'pocket-watch-transmission-wear'));
});


test('alignment and lubrication interventions update both the pivot and driven component', () => {
  const compass = createDiagnosticComponentSnapshot('compass', 'compass-axis-alignment');
  const alignedCompass = applyDiagnosticComponentIntervention(compass, 'compass', 'realign-axis');
  assert.equal(alignedCompass?.accepted, true);
  if (alignedCompass?.accepted) {
    assert.equal(alignedCompass.snapshot.components['needle-pivot'].condition.alignmentError, 0);
    assert.equal(alignedCompass.snapshot.components.needle.condition.alignmentError, 0);
  }

  const astrolabeAxis = createDiagnosticComponentSnapshot('astrolabe', 'astrolabe-axis-alignment');
  const alignedAstrolabe = applyDiagnosticComponentIntervention(astrolabeAxis, 'astrolabe', 'realign-concentric-axis');
  assert.equal(alignedAstrolabe?.accepted, true);
  if (alignedAstrolabe?.accepted) {
    assert.equal(alignedAstrolabe.snapshot.components['ring-pivot-01'].condition.alignmentError, 0);
    assert.equal(alignedAstrolabe.snapshot.components['ring-01'].condition.alignmentError, 0);
  }

  const astrolabeFriction = createDiagnosticComponentSnapshot('astrolabe', 'astrolabe-ring-friction');
  const lubricated = applyDiagnosticComponentIntervention(astrolabeFriction, 'astrolabe', 'lubricate-ring-bearing');
  assert.equal(lubricated?.accepted, true);
  if (lubricated?.accepted) {
    assert.ok(lubricated.snapshot.components['ring-pivot-01'].condition.friction < 0.93);
    assert.ok(lubricated.snapshot.components['ring-02'].condition.friction < 0.93);
  }
});


test('astrolabe ring calibration remains a distinct second intervention', () => {
  const initial = createDiagnosticComponentSnapshot('astrolabe', 'astrolabe-axis-alignment');
  const alignedAxis = applyDiagnosticComponentIntervention(initial, 'astrolabe', 'realign-concentric-axis');
  assert.equal(alignedAxis?.accepted, true);
  if (!alignedAxis?.accepted) return;
  const calibrated = applyDiagnosticComponentIntervention(alignedAxis.snapshot, 'astrolabe', 'calibrate-rings');
  assert.equal(calibrated?.accepted, true);
  if (calibrated?.accepted) {
    assert.equal(calibrated.snapshot.components['ring-02'].condition.alignmentError, 0);
    assert.equal(calibrated.snapshot.components['ring-03'].condition.alignmentError, 0);
  }
});


test('component condition ledger is a projection of the authoritative mechanical state', () => {
  const cases = [
    ['compass-bearing-friction', 'compass', 'clean-bearing', 'lubricate-bearing'],
    ['compass-axis-alignment', 'compass', 'realign-axis'],
    ['pocket-watch-transmission-wear', 'pocket_watch', 'replace-worn-gear', 'verify-mesh'],
    ['pocket-watch-regulation-drift', 'pocket_watch', 'adjust-regulator'],
    ['astrolabe-axis-alignment', 'astrolabe', 'realign-concentric-axis', 'calibrate-rings'],
    ['astrolabe-ring-friction', 'astrolabe', 'clean-ring-track', 'lubricate-ring-bearing'],
  ];
  for (const [caseId, instrumentId, ...interventions] of cases) {
    let mechanical = createDiagnosticMechanicalState(caseId);
    assert.ok(mechanical, caseId);
    let components = createDiagnosticComponentSnapshot(instrumentId, caseId);
    for (const intervention of interventions) {
      mechanical = applyDiagnosticMechanicalIntervention(mechanical, intervention);
      components = projectDiagnosticMechanicalStateToComponents(components, mechanical);
    }
    const readBack = projectDiagnosticMechanicalStateToComponents(
      createDiagnosticComponentSnapshot(instrumentId),
      mechanical,
    );
    assert.deepEqual(components, readBack, caseId);
  }
});

test('projecting the same mechanical state is idempotent and preserves component history', () => {
  const initial = createDiagnosticComponentSnapshot('compass', 'compass-bearing-friction');
  const inspected = recordDiagnosticComponentEvidence(initial, 'compass', 'bearing-deposit');
  assert.equal(inspected?.accepted, true);
  if (!inspected?.accepted) return;
  const mechanical = createDiagnosticMechanicalState('compass-bearing-friction');
  assert.ok(mechanical);
  const projected = projectDiagnosticMechanicalStateToComponents(inspected.snapshot, mechanical);
  assert.deepEqual(
    projectDiagnosticMechanicalStateToComponents(projected, mechanical),
    projected,
  );
  assert.equal(projected.sequence, inspected.snapshot.sequence);
  assert.equal(projected.history.length, inspected.snapshot.history.length);
  assert.equal(projected.components['needle-pivot'].inspectionCount, 1);
});


test('repair operations keep the persisted component ledger aligned with every case reading', () => {
  const cases = [
    ['compass-bearing-friction', 'compass', ['clean-bearing', 'lubricate-bearing']],
    ['compass-axis-alignment', 'compass', ['realign-axis']],
    ['pocket-watch-transmission-wear', 'pocket_watch', ['replace-worn-gear', 'verify-mesh']],
    ['pocket-watch-regulation-drift', 'pocket_watch', ['adjust-regulator']],
    ['astrolabe-axis-alignment', 'astrolabe', ['realign-concentric-axis', 'calibrate-rings']],
    ['astrolabe-ring-friction', 'astrolabe', ['clean-ring-track', 'lubricate-ring-bearing']],
  ];
  for (const [caseId, instrumentId, interventions] of cases) {
    let components = createDiagnosticComponentSnapshot(instrumentId, caseId);
    let mechanical = createDiagnosticMechanicalState(caseId);
    assert.ok(mechanical);
    for (const intervention of interventions) {
      const action = applyDiagnosticComponentIntervention(components, instrumentId, intervention);
      assert.equal(action?.accepted, true, caseId + '/' + intervention);
      if (!action?.accepted) break;
      components = action.snapshot;
      mechanical = applyDiagnosticMechanicalIntervention(mechanical, intervention);
      components = projectDiagnosticMechanicalStateToComponents(components, mechanical);
      const expected = projectDiagnosticMechanicalStateToComponents(
        createDiagnosticComponentSnapshot(instrumentId),
        mechanical,
      );
      const projectedFields = {
        'compass-bearing-friction': { 'needle-pivot': ['contamination', 'friction', 'cleanliness'] },
        'compass-axis-alignment': { needle: ['alignmentError'], 'needle-pivot': ['alignmentError'] },
        'pocket-watch-transmission-wear': { 'gear-02': ['wear', 'damage'] },
        'pocket-watch-regulation-drift': { 'balance-wheel': ['wear'], 'regulator-fork': ['alignmentError'] },
        'astrolabe-axis-alignment': { 'ring-01': ['alignmentError'], 'ring-pivot-01': ['alignmentError'] },
        'astrolabe-ring-friction': { 'ring-pivot-01': ['friction'], 'ring-02': ['friction', 'alignmentError'], 'ring-01': ['contamination', 'cleanliness'] },
      }[caseId];
      for (const [id, fields] of Object.entries(projectedFields)) {
        for (const field of fields) {
          assert.equal(
            components.components[id].condition[field],
            expected.components[id].condition[field],
            caseId + '/' + id + '/' + field,
          );
        }
      }
    }
  }
});
