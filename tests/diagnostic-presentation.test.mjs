import test from 'node:test';
import assert from 'node:assert/strict';
import { listDiagnosticCases } from '../src/game/diagnostics/DiagnosticModel.ts';
import { getDiagnosticCopy } from '../src/game/diagnostics/DiagnosticPresentation.ts';

test('every priority diagnostic case has complete FR, EN and AR presentation copy', () => {
  for (const lang of ['fr', 'en', 'ar']) {
    const copy = getDiagnosticCopy(lang);
    for (const diagnosticCase of listDiagnosticCases()) {
      const caseCopy = copy.cases[diagnosticCase.id];
      assert.ok(caseCopy?.title, `Missing title: ${lang}/${diagnosticCase.id}`);
      assert.ok(caseCopy?.symptom, `Missing symptom: ${lang}/${diagnosticCase.id}`);
      for (const evidence of diagnosticCase.evidence) {
        assert.ok(caseCopy.evidence[evidence.id]?.action, `Missing evidence action: ${lang}/${evidence.id}`);
        assert.ok(caseCopy.evidence[evidence.id]?.result, `Missing evidence result: ${lang}/${evidence.id}`);
      }
      for (const hypothesis of diagnosticCase.hypotheses) {
        assert.ok(copy.hypotheses[hypothesis.faultFamily], `Missing hypothesis: ${lang}/${hypothesis.faultFamily}`);
      }
      for (const intervention of diagnosticCase.interventions) {
        assert.ok(copy.interventions[intervention.id], `Missing intervention: ${lang}/${intervention.id}`);
      }
    }
  }
});
