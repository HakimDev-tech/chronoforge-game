import test from 'node:test';
import assert from 'node:assert/strict';
import { RELEASE_INSTRUMENTS } from '../src/game/instruments/InstrumentDefinitions.ts';
import { getDiagnosticCaseForOrder } from '../src/game/diagnostics/DiagnosticModel.ts';
import { createDiagnosticSession, recordEvidence, restoreDiagnosticSession } from '../src/game/diagnostics/DiagnosticSession.ts';
import { createDiagnosticRepairSession, applyDiagnosticRepairIntervention, restoreDiagnosticRepairSession } from '../src/game/diagnostics/DiagnosticRepairEngine.ts';
import { createInstrumentComponentState, isValidInstrumentComponentSnapshot } from '../src/domain/instruments/InstrumentComponentState.ts';

test('diagnostic session restores only evidence and choices belonging to the active case', () => {
  const diagnosticCase = getDiagnosticCaseForOrder('compass', 1);
  let session = createDiagnosticSession(diagnosticCase);
  for (const evidence of diagnosticCase.evidence) session = recordEvidence(session, evidence.id);
  const restored = restoreDiagnosticSession(JSON.parse(JSON.stringify(session)), diagnosticCase);
  assert.deepEqual(restored, session);
  const tampered = { ...session, observedEvidenceIds: [...session.observedEvidenceIds, 'unknown-evidence'] };
  assert.equal(restoreDiagnosticSession(tampered, diagnosticCase), null);
});

test('repair session is rebuilt deterministically by replaying applied interventions', () => {
  const diagnosticCase = getDiagnosticCaseForOrder('compass', 1);
  let session = createDiagnosticRepairSession(diagnosticCase.id, diagnosticCase.correctInterventionIds);
  assert.ok(session);
  const first = applyDiagnosticRepairIntervention(session, diagnosticCase.correctInterventionIds[0]);
  assert.equal(first.accepted, true);
  if (!first.accepted) return;
  const restored = restoreDiagnosticRepairSession(diagnosticCase.id, first.session.appliedInterventionIds);
  assert.deepEqual(restored, first.session);
  assert.equal(restoreDiagnosticRepairSession(diagnosticCase.id, ['not-a-real-intervention']), null);
});

test('component snapshot validator accepts valid state and rejects structural tampering', () => {
  const definition = RELEASE_INSTRUMENTS.compass;
  const snapshot = createInstrumentComponentState(definition);
  assert.equal(isValidInstrumentComponentSnapshot(snapshot, definition), true);
  const badSequence = { ...snapshot, sequence: 1 };
  assert.equal(isValidInstrumentComponentSnapshot(badSequence, definition), false);
  const badCondition = structuredClone(snapshot);
  badCondition.components['gear-01'].condition.friction = 2;
  assert.equal(isValidInstrumentComponentSnapshot(badCondition, definition), false);
});
