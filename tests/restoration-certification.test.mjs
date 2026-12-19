import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDiagnosticMechanicalIntervention, createDiagnosticMechanicalState } from '../src/game/diagnostics/DiagnosticMechanics.ts';
import { createRestorationCertificationSession, isRestorationCertificationPassed, isRestorationTestComplete, runRestorationTestStep } from '../src/game/diagnostics/RestorationCertification.ts';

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

test('all six repaired scenarios pass their post-assembly certification protocols', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = repairedState(caseId);
    let session = createRestorationCertificationSession(state, true);
    assert.ok(session);
    for (const step of session.protocol) {
      const next = runRestorationTestStep(session, state, step.id, true);
      assert.ok(next, `${caseId}/${step.id}`);
      session = next;
    }
    assert.equal(isRestorationTestComplete(session), true, caseId);
    assert.equal(isRestorationCertificationPassed(session), true, caseId);
  }
});

test('faulty mechanisms cannot pass final certification merely by completing the protocol', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = createDiagnosticMechanicalState(caseId);
    assert.ok(state);
    let session = createRestorationCertificationSession(state, true);
    assert.ok(session);
    for (const step of session.protocol) {
      const next = runRestorationTestStep(session, state, step.id, true);
      assert.ok(next);
      session = next;
    }
    assert.equal(isRestorationTestComplete(session), true, caseId);
    assert.equal(isRestorationCertificationPassed(session), false, caseId);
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
  session = runRestorationTestStep(session, state, 'astrolabe-runout', true);
  assert.ok(session);
  assert.equal(runRestorationTestStep(session, state, 'astrolabe-runout', true), null);
});

test('a partial final protocol never certifies', () => {
  const state = repairedState('pocket-watch-regulation-drift');
  let session = createRestorationCertificationSession(state, true);
  assert.ok(session);
  session = runRestorationTestStep(session, state, 'watch-rate', true);
  assert.ok(session);
  assert.equal(isRestorationTestComplete(session), false);
  assert.equal(isRestorationCertificationPassed(session), false);
});
