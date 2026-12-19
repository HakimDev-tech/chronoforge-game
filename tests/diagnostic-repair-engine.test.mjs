import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDiagnosticRepairIntervention,
  createDiagnosticRepairSession,
} from '../src/game/diagnostics/DiagnosticRepairEngine.ts';

const plans = {
  'compass-bearing-friction': ['clean-bearing', 'lubricate-bearing'],
  'compass-axis-alignment': ['realign-axis'],
  'pocket-watch-transmission-wear': ['replace-worn-gear', 'verify-mesh'],
  'pocket-watch-regulation-drift': ['adjust-regulator'],
  'astrolabe-axis-alignment': ['realign-concentric-axis', 'calibrate-rings'],
  'astrolabe-ring-friction': ['clean-ring-track', 'lubricate-ring-bearing'],
};

test('repair engine starts with the case readings outside tolerance', () => {
  for (const [caseId, plan] of Object.entries(plans)) {
    const session = createDiagnosticRepairSession(caseId, plan);
    assert.ok(session);
    assert.equal(session.status, 'in-progress');
    assert.ok(Object.values(session.readings).some((reading) => reading.status === 'out-of-tolerance'));
  }
});

test('each valid intervention updates its readings and all required repairs verify the case', () => {
  for (const [caseId, plan] of Object.entries(plans)) {
    let session = createDiagnosticRepairSession(caseId, plan);
    assert.ok(session);
    for (const interventionId of plan) {
      const result = applyDiagnosticRepairIntervention(session, interventionId);
      assert.equal(result.accepted, true, caseId + '/' + interventionId);
      if (result.accepted) session = result.session;
    }
    assert.equal(session.status, 'verified', caseId);
    assert.ok(Object.values(session.readings).every((reading) => reading.status === 'in-tolerance'));
  }
});

test('required interventions cannot be skipped, repeated, or substituted', () => {
  let session = createDiagnosticRepairSession('pocket-watch-transmission-wear', plans['pocket-watch-transmission-wear']);
  assert.ok(session);
  const premature = applyDiagnosticRepairIntervention(session, 'verify-mesh');
  assert.equal(premature.accepted, false);
  if (!premature.accepted) assert.equal(premature.reason, 'prerequisite-missing');

  const replaced = applyDiagnosticRepairIntervention(session, 'replace-worn-gear');
  assert.equal(replaced.accepted, true);
  if (replaced.accepted) session = replaced.session;
  const duplicate = applyDiagnosticRepairIntervention(session, 'replace-worn-gear');
  assert.equal(duplicate.accepted, false);
  if (!duplicate.accepted) assert.equal(duplicate.reason, 'already-applied');

  const substitute = applyDiagnosticRepairIntervention(session, 'adjust-regulator');
  assert.equal(substitute.accepted, false);
  if (!substitute.accepted) assert.equal(substitute.reason, 'not-required');
});

test('invalid case or incomplete intervention plan cannot create a repair session', () => {
  assert.equal(createDiagnosticRepairSession('unknown', ['clean-bearing']), null);
  assert.equal(createDiagnosticRepairSession('compass-bearing-friction', ['clean-bearing']), null);
});
