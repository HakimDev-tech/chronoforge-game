import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDiagnosticMechanicalIntervention, createDiagnosticMechanicalState } from '../src/game/diagnostics/DiagnosticMechanics.ts';
import { createRestorationCertificationSession, isRestorationCertificationPassed, isRestorationTestComplete, restoreRestorationCertificationSession, runRestorationTestStep } from '../src/game/diagnostics/RestorationCertification.ts';
import { getCompassRuntimeNeedleAngle, isRuntimeRestorationStep, measureRuntimeRestorationStep } from '../src/game/diagnostics/RuntimeMechanicalMeasurements.ts';

const repairs = {
  'compass-bearing-friction': ['clean-bearing', 'lubricate-bearing'],
  'compass-axis-alignment': ['realign-axis'],
  'pocket-watch-transmission-wear': ['replace-worn-gear', 'verify-mesh'],
  'pocket-watch-regulation-drift': ['adjust-regulator'],
  'astrolabe-axis-alignment': ['realign-concentric-axis', 'calibrate-rings'],
  'astrolabe-ring-friction': ['clean-ring-track', 'lubricate-ring-bearing'],
};

function repairedState(caseId) {
  let state = createDiagnosticMechanicalState(caseId);
  assert.ok(state);
  for (const intervention of repairs[caseId]) state = applyDiagnosticMechanicalIntervention(state, intervention);
  return state;
}

function runtimeReading(caseId, stepId, faulty) {
  const frames = Array.from({ length: 61 }, (_, index) => {
    const time = (index / 60) * 2;
    const sample = { elapsedSeconds: time, needleAngle: 0, primaryGearAngle: 0, ringOffsetX: 0, ringAngle: 0 };
    if (stepId === 'compass-pivot') {
      const damping = caseId === 'compass-bearing-friction' ? (faulty ? 0.12 : 0.95) : 0.82;
      const wobble = caseId === 'compass-axis-alignment' && faulty ? 0.145
        : caseId === 'compass-axis-alignment' ? 0.0083 : 0.018;
      sample.needleAngle = Math.sin(time * 2.4) * damping * 0.1 + Math.sin(time * 5.2) * wobble;
    }
    if (stepId === 'compass-stability') {
      const wobble = caseId === 'compass-axis-alignment' && faulty ? 0.145
        : caseId === 'compass-axis-alignment' ? 0.0083 : 0.018;
      sample.needleAngle = Math.sin(time * 2.4) * 0.02 + Math.sin(time * 5.2) * wobble;
    }
    if (stepId === 'watch-transmission') {
      sample.primaryGearAngle = time * (faulty && caseId === 'pocket-watch-transmission-wear' ? 0.899 : 1.55);
    }
    if (stepId === 'watch-rate') {
      const error = faulty && caseId === 'pocket-watch-regulation-drift' ? 86.4 : 2.4;
      sample.needleAngle = -time * 0.55 * (1 + error / 86_400);
    }
    if (stepId === 'astrolabe-runout') {
      const amplitude = faulty && caseId === 'astrolabe-axis-alignment' ? 0.0042 : 0.0002;
      sample.ringOffsetX = Math.sin(time * 2) * amplitude;
    }
    if (stepId === 'astrolabe-freedom') {
      sample.ringAngle = faulty && caseId === 'astrolabe-ring-friction'
        ? Math.min(time, 0.7) * 0.16
        : time * 0.16;
    }
    return sample;
  });
  return measureRuntimeRestorationStep(stepId, frames);
}

function runProtocol(session, state, faulty) {
  for (const step of session.protocol) {
    const observed = isRuntimeRestorationStep(step.id)
      ? runtimeReading(state.caseId, step.id, faulty)
      : undefined;
    const next = runRestorationTestStep(session, state, step.id, true, observed);
    assert.ok(next, `${state.caseId}/${step.id}`);
    session = next;
  }
  return session;
}


test('compass runtime probe survives the presentation fallback and separates repaired from faulty behavior', () => {
  const buildSamples = (stepId, damping, wobble) => Array.from({ length: 61 }, (_, index) => {
    const elapsedSeconds = (index / 60) * 2;
    return {
      elapsedSeconds,
      needleAngle: getCompassRuntimeNeedleAngle(elapsedSeconds, damping, wobble, stepId),
      primaryGearAngle: 0,
      ringOffsetX: 0,
      ringAngle: 0,
    };
  });

  for (const stepId of ['compass-pivot', 'compass-stability']) {
    const healthy = measureRuntimeRestorationStep(stepId, buildSamples(stepId, 0.82, 0.018));
    const faultyFriction = measureRuntimeRestorationStep(stepId, buildSamples(stepId, 0.12, 0.018));
    const faultyAlignment = measureRuntimeRestorationStep(stepId, buildSamples(stepId, 0.82, 0.145));
    assert.equal(healthy?.status, 'in-tolerance', `${stepId}: healthy compass`);
    if (stepId === 'compass-pivot') {
      assert.equal(faultyFriction?.status, 'out-of-tolerance', 'pivot friction reduces the controlled response');
    }
    if (stepId === 'compass-stability') {
      assert.equal(faultyAlignment?.status, 'out-of-tolerance', 'axis misalignment produces excessive needle wobble');
    }
  }
});

test('final certification protocols are instrument-specific and require completed assembly', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = repairedState(caseId);
    assert.equal(createRestorationCertificationSession(state, false), null);
    const session = createRestorationCertificationSession(state, true);
    assert.ok(session);
    assert.equal(session.protocol.length, caseId.startsWith('pocket-watch') || caseId.startsWith('astrolabe') ? 3 : 2);
    assert.equal(isRestorationCertificationPassed(session), false);
  }
});

test('all six repaired scenarios pass their post-assembly certification protocols using runtime observations', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = repairedState(caseId);
    const session = createRestorationCertificationSession(state, true);
    assert.ok(session);
    const completed = runProtocol(session, state, false);
    assert.equal(isRestorationTestComplete(completed), true, caseId);
    assert.equal(isRestorationCertificationPassed(completed), true, caseId);
  }
});

test('faulty mechanisms fail at least one runtime or geometric certification measurement', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = createDiagnosticMechanicalState(caseId);
    assert.ok(state);
    const session = createRestorationCertificationSession(state, true);
    assert.ok(session);
    const completed = runProtocol(session, state, true);
    assert.equal(isRestorationTestComplete(completed), true, caseId);
    assert.equal(isRestorationCertificationPassed(completed), false, caseId);
  }
});

test('tests reject premature, repeated, unknown, and cross-instrument measurements', () => {
  const state = repairedState('astrolabe-axis-alignment');
  const other = repairedState('compass-axis-alignment');
  let session = createRestorationCertificationSession(state, true);
  assert.ok(session);
  assert.equal(runRestorationTestStep(session, state, 'astrolabe-runout', false), null);
  assert.equal(runRestorationTestStep(session, other, 'astrolabe-runout', true), null);
  assert.equal(runRestorationTestStep(session, state, 'unknown', true), null);
  session = runRestorationTestStep(session, state, 'astrolabe-runout', true, runtimeReading(state.caseId, 'astrolabe-runout', false));
  assert.ok(session);
  assert.equal(runRestorationTestStep(session, state, 'astrolabe-runout', true, runtimeReading(state.caseId, 'astrolabe-runout', false)), null);
});

test('a partial final protocol never certifies', () => {
  const state = repairedState('pocket-watch-regulation-drift');
  let session = createRestorationCertificationSession(state, true);
  assert.ok(session);
  session = runRestorationTestStep(session, state, 'watch-rate', true, runtimeReading(state.caseId, 'watch-rate', false));
  assert.ok(session);
  assert.equal(isRestorationTestComplete(session), false);
  assert.equal(isRestorationCertificationPassed(session), false);
});


test('certification results restore with canonical protocols and reject forged readings', () => {
  const state = repairedState('pocket-watch-transmission-wear');
  let session = createRestorationCertificationSession(state, true);
  assert.ok(session);
  const first = runtimeReading(state.caseId, 'watch-transmission', false);
  session = runRestorationTestStep(session, state, 'watch-transmission', true, first);
  assert.ok(session);
  const restored = restoreRestorationCertificationSession(JSON.parse(JSON.stringify(session)), state, true);
  assert.deepEqual(restored, session);
  const tampered = structuredClone(session);
  tampered.results['watch-transmission'].reading.value = 0.1;
  assert.equal(restoreRestorationCertificationSession(tampered, state, true), null);
  assert.equal(restoreRestorationCertificationSession(session, state, false), null);

  for (const step of session.protocol) {
    if (session.results[step.id]) continue;
    const observed = isRuntimeRestorationStep(step.id) ? runtimeReading(state.caseId, step.id, false) : undefined;
    const nextSession = runRestorationTestStep(session, state, step.id, true, observed);
    assert.ok(nextSession);
    session = nextSession;
  }
  const completedRestore = restoreRestorationCertificationSession(JSON.parse(JSON.stringify(session)), state, true);
  assert.deepEqual(completedRestore, session);
  assert.equal(isRestorationCertificationPassed(completedRestore), true);
});
