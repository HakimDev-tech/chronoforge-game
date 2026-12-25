import {
  evaluateDiagnosis,
  evaluateInterventionPlan,
  getDiagnosticCase,
  type DiagnosticCase,
} from './DiagnosticModel.ts';

export type DiagnosticPhase = 'inspection' | 'diagnosis' | 'intervention' | 'repair';
export type DiagnosticFeedback = 'evidence-recorded' | 'diagnosis-incomplete' | 'diagnosis-incorrect' | 'diagnosis-accepted' | 'plan-incorrect' | 'plan-accepted';

export interface DiagnosticSession {
  readonly caseId: string;
  readonly phase: DiagnosticPhase;
  readonly observedEvidenceIds: readonly string[];
  readonly selectedHypothesisId: string | null;
  readonly selectedInterventionIds: readonly string[];
  readonly diagnosisAttempts: number;
  readonly interventionAttempts: number;
  readonly feedback: DiagnosticFeedback | null;
}

export function createDiagnosticSession(diagnosticCase: DiagnosticCase): DiagnosticSession {
  return {
    caseId: diagnosticCase.id,
    phase: 'inspection',
    observedEvidenceIds: [],
    selectedHypothesisId: null,
    selectedInterventionIds: [],
    diagnosisAttempts: 0,
    interventionAttempts: 0,
    feedback: null,
  };
}

function resolveCase(session: DiagnosticSession): DiagnosticCase {
  const diagnosticCase = getDiagnosticCase(session.caseId);
  if (!diagnosticCase) throw new Error(`Unknown diagnostic case: ${session.caseId}`);
  return diagnosticCase;
}

export function recordEvidence(session: DiagnosticSession, evidenceId: string): DiagnosticSession {
  if (session.phase !== 'inspection') return session;
  const diagnosticCase = resolveCase(session);
  if (!diagnosticCase.evidence.some((item) => item.id === evidenceId)) return session;
  if (session.observedEvidenceIds.includes(evidenceId)) return session;

  const observedEvidenceIds = [...session.observedEvidenceIds, evidenceId];
  const phase = observedEvidenceIds.length === diagnosticCase.evidence.length ? 'diagnosis' : 'inspection';
  return { ...session, phase, observedEvidenceIds, feedback: 'evidence-recorded' };
}

export function selectHypothesis(session: DiagnosticSession, hypothesisId: string): DiagnosticSession {
  if (session.phase !== 'diagnosis') return session;
  const diagnosticCase = resolveCase(session);
  if (!diagnosticCase.hypotheses.some((item) => item.id === hypothesisId)) return session;
  return { ...session, selectedHypothesisId: hypothesisId, feedback: null };
}

export function submitDiagnosis(session: DiagnosticSession): DiagnosticSession {
  if (session.phase !== 'diagnosis' || !session.selectedHypothesisId) return session;
  const diagnosticCase = resolveCase(session);
  const result = evaluateDiagnosis(diagnosticCase, session.selectedHypothesisId, session.observedEvidenceIds);
  if (result.status !== 'correct') {
    return {
      ...session,
      diagnosisAttempts: session.diagnosisAttempts + 1,
      feedback: result.status === 'incomplete' ? 'diagnosis-incomplete' : 'diagnosis-incorrect',
    };
  }
  return { ...session, phase: 'intervention', feedback: 'diagnosis-accepted' };
}

export function toggleIntervention(session: DiagnosticSession, interventionId: string): DiagnosticSession {
  if (session.phase !== 'intervention') return session;
  const diagnosticCase = resolveCase(session);
  if (!diagnosticCase.interventions.some((item) => item.id === interventionId)) return session;
  const selected = new Set(session.selectedInterventionIds);
  if (selected.has(interventionId)) selected.delete(interventionId);
  else selected.add(interventionId);
  return { ...session, selectedInterventionIds: [...selected], feedback: null };
}

export function submitInterventionPlan(session: DiagnosticSession): DiagnosticSession {
  if (session.phase !== 'intervention') return session;
  const result = evaluateInterventionPlan(resolveCase(session), session.selectedInterventionIds);
  if (!result.correct) {
    return { ...session, interventionAttempts: session.interventionAttempts + 1, feedback: 'plan-incorrect' };
  }
  return { ...session, phase: 'repair', feedback: 'plan-accepted' };
}

/** Restore a persisted session only when every identifier belongs to the active case. */
export function restoreDiagnosticSession(value: unknown, diagnosticCase: DiagnosticCase): DiagnosticSession | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const phases: DiagnosticPhase[] = ['inspection', 'diagnosis', 'intervention', 'repair'];
  const feedbackValues: DiagnosticFeedback[] = ['evidence-recorded', 'diagnosis-incomplete', 'diagnosis-incorrect', 'diagnosis-accepted', 'plan-incorrect', 'plan-accepted'];
  if (candidate.caseId !== diagnosticCase.id || !phases.includes(candidate.phase as DiagnosticPhase)) return null;
  if (!Array.isArray(candidate.observedEvidenceIds) || !Array.isArray(candidate.selectedInterventionIds)) return null;
  const observedEvidenceIds = candidate.observedEvidenceIds.filter((id): id is string =>
    typeof id === 'string' && diagnosticCase.evidence.some((evidence) => evidence.id === id));
  const selectedInterventionIds = candidate.selectedInterventionIds.filter((id): id is string =>
    typeof id === 'string' && diagnosticCase.interventions.some((intervention) => intervention.id === id));
  if (observedEvidenceIds.length !== candidate.observedEvidenceIds.length
    || new Set(observedEvidenceIds).size !== observedEvidenceIds.length
    || selectedInterventionIds.length !== candidate.selectedInterventionIds.length
    || new Set(selectedInterventionIds).size !== selectedInterventionIds.length) return null;
  const hypothesisId = candidate.selectedHypothesisId;
  if (hypothesisId !== null && (typeof hypothesisId !== 'string' || !diagnosticCase.hypotheses.some((hypothesis) => hypothesis.id === hypothesisId))) return null;
  const diagnosisAttempts = candidate.diagnosisAttempts;
  const interventionAttempts = candidate.interventionAttempts;
  if (!Number.isInteger(diagnosisAttempts) || (diagnosisAttempts as number) < 0
    || !Number.isInteger(interventionAttempts) || (interventionAttempts as number) < 0) return null;
  const feedback = candidate.feedback;
  if (feedback !== null && !feedbackValues.includes(feedback as DiagnosticFeedback)) return null;
  const phase = candidate.phase as DiagnosticPhase;
  const completeEvidence = observedEvidenceIds.length === diagnosticCase.evidence.length;
  const correctHypothesis = diagnosticCase.hypotheses.find((hypothesis) => hypothesis.id === diagnosticCase.correctHypothesisId);
  if (phase === 'inspection' && completeEvidence) return null;
  if (phase !== 'inspection' && !completeEvidence) return null;
  if ((phase === 'intervention' || phase === 'repair')
    && (hypothesisId !== diagnosticCase.correctHypothesisId
      || !correctHypothesis
      || correctHypothesis.requiredEvidence.some((id) => !observedEvidenceIds.includes(id)))) return null;
  if (phase === 'repair') {
    const expected = [...diagnosticCase.correctInterventionIds].sort();
    if ([...selectedInterventionIds].sort().join('|') !== expected.join('|')) return null;
  }
  return {
    caseId: diagnosticCase.id,
    phase: candidate.phase as DiagnosticPhase,
    observedEvidenceIds,
    selectedHypothesisId: hypothesisId as string | null,
    selectedInterventionIds,
    diagnosisAttempts: diagnosisAttempts as number,
    interventionAttempts: interventionAttempts as number,
    feedback: feedback as DiagnosticFeedback | null,
  };
}
