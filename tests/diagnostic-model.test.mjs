import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateDiagnosis,
  evaluateInterventionPlan,
  getDiagnosticCase,
  getDiagnosticCaseForOrder,
  listDiagnosticCases,
} from '../src/game/diagnostics/DiagnosticModel.ts';

test('vertical slice defines two distinct deterministic cases per priority instrument', () => {
  for (const instrument of ['compass', 'pocket_watch', 'astrolabe']) {
    const cases = listDiagnosticCases(instrument);
    assert.equal(cases.length, 2);
    assert.notEqual(cases[0].id, cases[1].id);
    const firstOrderCase = getDiagnosticCaseForOrder(instrument, 1);
    assert.equal(firstOrderCase.id, getDiagnosticCaseForOrder(instrument, 1).id);
    assert.notEqual(firstOrderCase.id, getDiagnosticCaseForOrder(instrument, 2).id);
  }
});

test('diagnosis cannot be submitted before its required evidence is observed', () => {
  const diagnosticCase = getDiagnosticCase('compass-bearing-friction');
  assert.ok(diagnosticCase);
  const result = evaluateDiagnosis(diagnosticCase, 'bearing-friction', ['needle-resistance']);
  assert.deepEqual(result, { status: 'incomplete', missingEvidence: ['bearing-deposit'] });
});

test('diagnosis accepts the correct hypothesis only after all required evidence', () => {
  const diagnosticCase = getDiagnosticCase('pocket-watch-transmission-wear');
  assert.ok(diagnosticCase);
  const result = evaluateDiagnosis(diagnosticCase, 'worn-transmission', ['tooth-wear', 'train-interruption']);
  assert.deepEqual(result, { status: 'correct', faultFamily: 'transmission' });
});

test('diagnosis rejects a plausible but incorrect hypothesis', () => {
  const diagnosticCase = getDiagnosticCase('astrolabe-axis-alignment');
  assert.ok(diagnosticCase);
  const result = evaluateDiagnosis(diagnosticCase, 'ring-friction', ['ring-wobble']);
  assert.deepEqual(result, { status: 'incorrect', expectedFamily: 'alignment' });
});

test('intervention plan distinguishes missing and unnecessary operations', () => {
  const diagnosticCase = getDiagnosticCase('astrolabe-ring-friction');
  assert.ok(diagnosticCase);
  const result = evaluateInterventionPlan(diagnosticCase, ['clean-ring-track', 'realign-concentric-axis']);
  assert.deepEqual(result, {
    correct: false,
    missing: ['lubricate-ring-bearing'],
    unnecessary: ['realign-concentric-axis'],
    duplicates: [],
  });
});

test('all case references point to evidence and intervention definitions', () => {
  for (const diagnosticCase of listDiagnosticCases()) {
    const evidenceIds = new Set(diagnosticCase.evidence.map((item) => item.id));
    const interventionIds = new Set(diagnosticCase.interventions.map((item) => item.id));
    for (const hypothesis of diagnosticCase.hypotheses) {
      for (const evidenceId of hypothesis.requiredEvidence) assert.ok(evidenceIds.has(evidenceId));
    }
    for (const interventionId of diagnosticCase.correctInterventionIds) assert.ok(interventionIds.has(interventionId));
    assert.ok(diagnosticCase.hypotheses.some((item) => item.id === diagnosticCase.correctHypothesisId));
  }
});

test('unknown hypotheses are rejected explicitly instead of being misclassified as a fault', () => {
  const diagnosticCase = getDiagnosticCase('compass-bearing-friction');
  assert.ok(diagnosticCase);
  assert.deepEqual(evaluateDiagnosis(diagnosticCase, 'not-a-hypothesis', []), { status: 'invalid-hypothesis' });
});

test('duplicate interventions invalidate a plan even when its unique set matches', () => {
  const diagnosticCase = getDiagnosticCase('compass-bearing-friction');
  assert.ok(diagnosticCase);
  const result = evaluateInterventionPlan(diagnosticCase, ['clean-bearing', 'lubricate-bearing', 'clean-bearing']);
  assert.equal(result.correct, false);
  assert.deepEqual(result.duplicates, ['clean-bearing']);
});
