import test from 'node:test';
import assert from 'node:assert/strict';
import { getDiagnosticCase } from '../src/game/diagnostics/DiagnosticModel.ts';
import {
  createDiagnosticSession,
  recordEvidence,
  selectHypothesis,
  submitDiagnosis,
  toggleIntervention,
  submitInterventionPlan,
} from '../src/game/diagnostics/DiagnosticSession.ts';

test('inspection is a required gate before hypotheses become selectable', () => {
  const diagnosticCase = getDiagnosticCase('compass-bearing-friction');
  assert.ok(diagnosticCase);
  let session = createDiagnosticSession(diagnosticCase);
  assert.equal(session.phase, 'inspection');
  session = selectHypothesis(session, 'bearing-friction');
  assert.equal(session.selectedHypothesisId, null);
  session = recordEvidence(session, 'needle-resistance');
  assert.equal(session.phase, 'inspection');
  session = recordEvidence(session, 'bearing-deposit');
  assert.equal(session.phase, 'diagnosis');
});

test('evidence recording is idempotent and rejects unknown evidence', () => {
  const diagnosticCase = getDiagnosticCase('astrolabe-axis-alignment');
  assert.ok(diagnosticCase);
  let session = createDiagnosticSession(diagnosticCase);
  session = recordEvidence(session, 'unknown');
  assert.equal(session.observedEvidenceIds.length, 0);
  session = recordEvidence(session, 'ring-wobble');
  session = recordEvidence(session, 'ring-wobble');
  assert.equal(session.observedEvidenceIds.length, 1);
});

test('an incorrect diagnosis cannot unlock intervention planning', () => {
  const diagnosticCase = getDiagnosticCase('pocket-watch-transmission-wear');
  assert.ok(diagnosticCase);
  let session = createDiagnosticSession(diagnosticCase);
  session = recordEvidence(session, 'tooth-wear');
  session = recordEvidence(session, 'train-interruption');
  session = selectHypothesis(session, 'regulation-drift');
  session = submitDiagnosis(session);
  assert.equal(session.phase, 'diagnosis');
  assert.equal(session.diagnosisAttempts, 1);
  assert.equal(session.feedback, 'diagnosis-incorrect');
  session = toggleIntervention(session, 'adjust-regulator');
  assert.equal(session.selectedInterventionIds.length, 0);
});

test('correct diagnosis unlocks a strict intervention plan and repair', () => {
  const diagnosticCase = getDiagnosticCase('astrolabe-ring-friction');
  assert.ok(diagnosticCase);
  let session = createDiagnosticSession(diagnosticCase);
  session = recordEvidence(session, 'ring-binding');
  session = recordEvidence(session, 'track-residue');
  session = selectHypothesis(session, 'ring-friction');
  session = submitDiagnosis(session);
  assert.equal(session.phase, 'intervention');
  session = toggleIntervention(session, 'clean-ring-track');
  session = submitInterventionPlan(session);
  assert.equal(session.phase, 'intervention');
  assert.equal(session.interventionAttempts, 1);
  session = toggleIntervention(session, 'lubricate-ring-bearing');
  session = submitInterventionPlan(session);
  assert.equal(session.phase, 'repair');
  assert.equal(session.feedback, 'plan-accepted');
});

test('completed sessions are immutable through later actions', () => {
  const diagnosticCase = getDiagnosticCase('compass-axis-alignment');
  assert.ok(diagnosticCase);
  let session = createDiagnosticSession(diagnosticCase);
  session = recordEvidence(session, 'needle-wobble');
  session = recordEvidence(session, 'pivot-offset');
  session = selectHypothesis(session, 'axis-misalignment');
  session = submitDiagnosis(session);
  session = toggleIntervention(session, 'realign-axis');
  session = submitInterventionPlan(session);
  const completed = session;
  session = recordEvidence(session, 'needle-wobble');
  session = toggleIntervention(session, 'clean-bearing');
  assert.equal(session, completed);
});
