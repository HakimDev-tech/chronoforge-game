import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDiagnosticMechanicalIntervention,
  createDiagnosticMechanicalState,
  getDiagnosticMechanicalProfile,
  getDiagnosticMechanicalProfileForState,
  measureDiagnosticEvidence,
} from '../src/game/diagnostics/DiagnosticMechanics.ts';

test('every diagnostic case has a deterministic mechanical state and profile', () => {
  const cases = [
    'compass-bearing-friction',
    'compass-axis-alignment',
    'pocket-watch-transmission-wear',
    'pocket-watch-regulation-drift',
    'astrolabe-axis-alignment',
    'astrolabe-ring-friction',
  ];
  for (const caseId of cases) {
    const first = getDiagnosticMechanicalProfile(caseId);
    const stateA = createDiagnosticMechanicalState(caseId);
    const stateB = createDiagnosticMechanicalState(caseId);
    assert.ok(first);
    assert.ok(stateA);
    assert.deepEqual(stateA, stateB);
    assert.equal(first.caseId, caseId);
    assert.equal(stateA.caseId, caseId);
  }
});

test('case-specific readings expose the expected mechanical fault signature', () => {
  assert.equal(measureDiagnosticEvidence('compass-bearing-friction', 'needle-resistance')?.value, 2.8);
  assert.equal(measureDiagnosticEvidence('compass-axis-alignment', 'needle-wobble')?.value, 0.348);
  assert.equal(measureDiagnosticEvidence('pocket-watch-transmission-wear', 'train-interruption')?.value, 58);
  assert.equal(measureDiagnosticEvidence('pocket-watch-regulation-drift', 'rate-drift')?.value, 86.4);
  assert.equal(measureDiagnosticEvidence('astrolabe-axis-alignment', 'ring-wobble')?.value, 0.42);
  assert.equal(measureDiagnosticEvidence('astrolabe-ring-friction', 'ring-binding')?.value, 3.1);
});

test('readings are derived from the supplied state and report tolerance from the measured value', () => {
  const state = createDiagnosticMechanicalState('compass-bearing-friction');
  assert.ok(state);
  const faulty = measureDiagnosticEvidence(state.caseId, 'bearing-deposit', state);
  assert.equal(faulty?.value, 34);
  assert.equal(faulty?.status, 'out-of-tolerance');

  const cleaned = applyDiagnosticMechanicalIntervention(state, 'clean-bearing');
  const repaired = measureDiagnosticEvidence(cleaned.caseId, 'bearing-deposit', cleaned);
  assert.equal(repaired?.value, 0);
  assert.equal(repaired?.status, 'in-tolerance');
  assert.equal(state.bearingContamination, 34, 'domain updates must be immutable');
});

test('interventions update mechanical state rather than mutating presentation readings', () => {
  const state = createDiagnosticMechanicalState('pocket-watch-transmission-wear');
  assert.ok(state);
  const repaired = applyDiagnosticMechanicalIntervention(state, 'replace-worn-gear');
  assert.equal(repaired.toothProfileLoss, 0);
  assert.equal(repaired.transmissionContinuity, 100);
  assert.equal(state.toothProfileLoss, 23);
  assert.equal(measureDiagnosticEvidence(repaired.caseId, 'train-interruption', repaired)?.status, 'in-tolerance');
});

test('state and evidence must belong to the same case', () => {
  const state = createDiagnosticMechanicalState('astrolabe-axis-alignment');
  assert.ok(state);
  assert.equal(measureDiagnosticEvidence('compass-axis-alignment', 'needle-wobble', state), null);
  assert.equal(measureDiagnosticEvidence('unknown-case', 'needle-resistance'), null);
  assert.equal(measureDiagnosticEvidence('compass-bearing-friction', 'rate-drift'), null);
  assert.equal(measureDiagnosticEvidence('astrolabe-axis-alignment', 'ring-binding'), null);
});

test('3D motion profiles are derived from repaired mechanical state', () => {
  let compass = createDiagnosticMechanicalState('compass-bearing-friction');
  assert.ok(compass);
  assert.equal(getDiagnosticMechanicalProfileForState(compass)?.needleDamping, 0.12);
  compass = applyDiagnosticMechanicalIntervention(compass, 'clean-bearing');
  assert.equal(getDiagnosticMechanicalProfileForState(compass)?.needleDamping, 0.12);
  compass = applyDiagnosticMechanicalIntervention(compass, 'lubricate-bearing');
  assert.equal(getDiagnosticMechanicalProfileForState(compass)?.needleDamping, 0.95);

  let watch = createDiagnosticMechanicalState('pocket-watch-transmission-wear');
  assert.ok(watch);
  assert.equal(getDiagnosticMechanicalProfileForState(watch)?.gearContinuity, 0.58);
  watch = applyDiagnosticMechanicalIntervention(watch, 'replace-worn-gear');
  assert.equal(getDiagnosticMechanicalProfileForState(watch)?.gearContinuity, 1);

  let astrolabe = createDiagnosticMechanicalState('astrolabe-ring-friction');
  assert.ok(astrolabe);
  assert.equal(getDiagnosticMechanicalProfileForState(astrolabe)?.faultFamily, 'friction');
  astrolabe = applyDiagnosticMechanicalIntervention(astrolabe, 'clean-ring-track');
  assert.equal(getDiagnosticMechanicalProfileForState(astrolabe)?.faultFamily, 'friction');
  astrolabe = applyDiagnosticMechanicalIntervention(astrolabe, 'lubricate-ring-bearing');
  const restoredProfile = getDiagnosticMechanicalProfileForState(astrolabe);
  assert.equal(restoredProfile?.faultFamily, 'alignment');
  assert.equal(restoredProfile?.ringRunoutMm, 0);
});

test('alignment and regulation scene parameters follow the measured domain values', () => {
  let compass = createDiagnosticMechanicalState('compass-axis-alignment');
  assert.ok(compass);
  assert.equal(getDiagnosticMechanicalProfileForState(compass)?.needleWobbleRadians, 0.145);
  compass = applyDiagnosticMechanicalIntervention(compass, 'realign-axis');
  assert.ok(Math.abs((getDiagnosticMechanicalProfileForState(compass)?.needleWobbleRadians ?? 1) - (0.02 / 2.4)) < 1e-9);

  let watch = createDiagnosticMechanicalState('pocket-watch-regulation-drift');
  assert.ok(watch);
  assert.equal(getDiagnosticMechanicalProfileForState(watch)?.rateErrorSecondsPerDay, 86.4);
  watch = applyDiagnosticMechanicalIntervention(watch, 'adjust-regulator');
  assert.equal(getDiagnosticMechanicalProfileForState(watch)?.rateErrorSecondsPerDay, 2.4);
});
