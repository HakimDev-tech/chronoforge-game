import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDiagnosticMechanicalIntervention, createDiagnosticMechanicalState } from '../src/game/diagnostics/DiagnosticMechanics.ts';
import { createTestBenchSession, isTestBenchComplete, isTestBenchPassed, restoreTestBenchSession, runTestBenchStep } from '../src/game/diagnostics/DiagnosticTestBench.ts';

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

test('each instrument fault receives its own two-measurement test protocol', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = createDiagnosticMechanicalState(caseId);
    const session = createTestBenchSession(state);
    assert.ok(session);
    assert.equal(session.protocol.length, 2);
    assert.equal(isTestBenchComplete(session), false);
    assert.equal(isTestBenchPassed(session), false);
  }
});

test('a failed initial measurement remains failed until a fresh bench session is run after repair', () => {
  const state = createDiagnosticMechanicalState('compass-bearing-friction');
  let session = createTestBenchSession(state);
  assert.ok(session);
  session = runTestBenchStep(session, state, 'pivot-freedom');
  assert.ok(session);
  assert.equal(session.results['pivot-freedom'].passed, false);
  const repaired = repairedState(state.caseId);
  let refreshed = createTestBenchSession(repaired);
  assert.ok(refreshed);
  for (const step of refreshed.protocol) {
    const nextSession = runTestBenchStep(refreshed, repaired, step.id);
    assert.ok(nextSession);
    refreshed = nextSession;
  }
  assert.equal(isTestBenchComplete(refreshed), true);
  assert.equal(isTestBenchPassed(refreshed), true);
});

test('all six repaired instrument scenarios pass every protocol measurement', () => {
  for (const caseId of Object.keys(repairs)) {
    const state = repairedState(caseId);
    let session = createTestBenchSession(state);
    assert.ok(session);
    for (const step of session.protocol) {
      const next = runTestBenchStep(session, state, step.id);
      assert.ok(next);
      session = next;
    }
    assert.equal(isTestBenchComplete(session), true, caseId);
    assert.equal(isTestBenchPassed(session), true, caseId);
  }
});

test('the test bench rejects duplicate, unknown, and cross-instrument readings', () => {
  const state = createDiagnosticMechanicalState('astrolabe-axis-alignment');
  const other = createDiagnosticMechanicalState('compass-axis-alignment');
  assert.ok(state && other);
  let session = createTestBenchSession(state);
  assert.ok(session);
  assert.equal(runTestBenchStep(session, other, 'ring-runout'), null);
  assert.equal(runTestBenchStep(session, state, 'unknown'), null);
  session = runTestBenchStep(session, state, 'ring-runout');
  assert.ok(session);
  assert.equal(runTestBenchStep(session, state, 'ring-runout'), null);
});

test('an incomplete protocol can never be certified as passed', () => {
  const state = repairedState('pocket-watch-regulation-drift');
  let session = createTestBenchSession(state);
  assert.ok(session);
  session = runTestBenchStep(session, state, 'rate-accuracy');
  assert.ok(session);
  assert.equal(isTestBenchComplete(session), false);
  assert.equal(isTestBenchPassed(session), false);
});


test('test-bench results survive a strict same-case restore and reject tampering', () => {
  const state = repairedState('compass-bearing-friction');
  let session = createTestBenchSession(state);
  assert.ok(session);
  session = runTestBenchStep(session, state, 'pivot-freedom');
  assert.ok(session);
  const restored = restoreTestBenchSession(JSON.parse(JSON.stringify(session)), state);
  assert.deepEqual(restored, session);
  const tampered = structuredClone(session);
  tampered.results['pivot-freedom'].reading.value += 100;
  assert.equal(restoreTestBenchSession(tampered, state), null);
  const crossCase = createDiagnosticMechanicalState('astrolabe-axis-alignment');
  assert.ok(crossCase);
  assert.equal(restoreTestBenchSession(session, crossCase), null);
});
