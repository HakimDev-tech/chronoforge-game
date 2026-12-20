import test from 'node:test';
import assert from 'node:assert/strict';
import { getDiagnosticMechanicalProfile, measureDiagnosticEvidence } from '../src/game/diagnostics/DiagnosticMechanics.ts';

test('every diagnostic case has a deterministic mechanical fault profile', () => {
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
    const second = getDiagnosticMechanicalProfile(caseId);
    assert.ok(first);
    assert.deepEqual(first, second);
    assert.equal(first.caseId, caseId);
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

test('unknown cases and evidence cannot produce invented readings', () => {
  assert.equal(getDiagnosticMechanicalProfile('unknown-case'), null);
  assert.equal(measureDiagnosticEvidence('unknown-case', 'needle-resistance'), null);
  assert.equal(measureDiagnosticEvidence('compass-bearing-friction', 'unknown-evidence'), null);
  assert.equal(measureDiagnosticEvidence('compass-bearing-friction', 'rate-drift'), null);
  assert.equal(measureDiagnosticEvidence('astrolabe-axis-alignment', 'ring-binding'), null);
});
