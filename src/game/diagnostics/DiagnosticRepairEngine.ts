import { getDiagnosticCase } from './DiagnosticModel.ts';
import { measureDiagnosticEvidence, type DiagnosticMechanicalReading } from './DiagnosticMechanics.ts';

export type DiagnosticRepairStatus = 'in-progress' | 'verified';
export type DiagnosticRepairFailure = 'unknown-case' | 'unknown-intervention' | 'not-required' | 'already-applied' | 'prerequisite-missing' | 'not-in-tolerance';

export interface DiagnosticRepairSession {
  readonly caseId: string;
  readonly requiredInterventionIds: readonly string[];
  readonly appliedInterventionIds: readonly string[];
  readonly readings: Readonly<Record<string, DiagnosticMechanicalReading>>;
  readonly status: DiagnosticRepairStatus;
}

export type DiagnosticRepairResult =
  | { readonly accepted: true; readonly session: DiagnosticRepairSession; readonly completedInterventionId: string; readonly newlyVerifiedEvidenceIds: readonly string[] }
  | { readonly accepted: false; readonly reason: DiagnosticRepairFailure; readonly session: DiagnosticRepairSession };

type RepairPatch = Readonly<Record<string, number>>;

const REPAIR_PATCHES: Readonly<Record<string, RepairPatch>> = {
  'clean-bearing': { 'bearing-deposit': 0 },
  'lubricate-bearing': { 'needle-resistance': 0.35 },
  'realign-axis': { 'needle-wobble': 0.02, 'pivot-offset': 0.02 },
  'replace-worn-gear': { 'tooth-wear': 0, 'train-interruption': 100 },
  'adjust-regulator': { 'rate-drift': 2.4, 'spring-contact': 0.32 },
  'realign-concentric-axis': { 'ring-wobble': 0.03, 'central-axis-offset': 0.03 },
  'clean-ring-track': { 'track-residue': 0 },
  'lubricate-ring-bearing': { 'ring-binding': 0.4 },
};

const PREREQUISITES: Readonly<Record<string, readonly string[]>> = {
  'verify-mesh': ['replace-worn-gear'],
  'calibrate-rings': ['realign-concentric-axis'],
};

function withinTolerance(evidenceId: string, value: number): boolean {
  switch (evidenceId) {
    case 'needle-resistance': return value <= 0.6;
    case 'bearing-deposit': return value <= 5;
    case 'needle-wobble': return value <= 0.05;
    case 'pivot-offset': return value <= 0.04;
    case 'tooth-wear': return value <= 3;
    case 'train-interruption': return value >= 98;
    case 'rate-drift': return Math.abs(value) <= 5;
    case 'spring-contact': return value >= 0.25 && value <= 0.45;
    case 'ring-wobble': return value <= 0.05;
    case 'central-axis-offset': return value <= 0.04;
    case 'ring-binding': return value <= 0.7;
    case 'track-residue': return value <= 5;
    default: return false;
  }
}

function createReadings(caseId: string): Record<string, DiagnosticMechanicalReading> {
  const diagnosticCase = getDiagnosticCase(caseId);
  if (!diagnosticCase) throw new Error(`Unknown diagnostic case: ${caseId}`);
  const readings: Record<string, DiagnosticMechanicalReading> = {};
  for (const evidence of diagnosticCase.evidence) {
    const reading = measureDiagnosticEvidence(caseId, evidence.id);
    if (!reading) throw new Error(`Missing baseline reading: ${caseId}/${evidence.id}`);
    readings[evidence.id] = reading;
  }
  return readings;
}

export function createDiagnosticRepairSession(
  caseId: string,
  requiredInterventionIds: readonly string[],
): DiagnosticRepairSession | null {
  const diagnosticCase = getDiagnosticCase(caseId);
  if (!diagnosticCase || requiredInterventionIds.length === 0) return null;
  const expected = new Set(diagnosticCase.correctInterventionIds);
  if (expected.size !== requiredInterventionIds.length || requiredInterventionIds.some((id) => !expected.has(id))) return null;
  return {
    caseId,
    requiredInterventionIds: [...requiredInterventionIds],
    appliedInterventionIds: [],
    readings: createReadings(caseId),
    status: 'in-progress',
  };
}

export function getDiagnosticRepairBlockReason(
  session: DiagnosticRepairSession,
  interventionId: string,
): DiagnosticRepairFailure | null {
  const diagnosticCase = getDiagnosticCase(session.caseId);
  if (!diagnosticCase) return 'unknown-case';
  if (!diagnosticCase.interventions.some((item) => item.id === interventionId)) return 'unknown-intervention';
  if (!session.requiredInterventionIds.includes(interventionId)) return 'not-required';
  if (session.appliedInterventionIds.includes(interventionId)) return 'already-applied';
  const prerequisites = PREREQUISITES[interventionId] ?? [];
  if (prerequisites.some((id) => !session.appliedInterventionIds.includes(id))) return 'prerequisite-missing';
  return null;
}

export function applyDiagnosticRepairIntervention(
  session: DiagnosticRepairSession,
  interventionId: string,
): DiagnosticRepairResult {
  const blocked = getDiagnosticRepairBlockReason(session, interventionId);
  if (blocked) return { accepted: false, reason: blocked, session };

  const readings = { ...session.readings };
  const patch = REPAIR_PATCHES[interventionId] ?? {};
  for (const [evidenceId, value] of Object.entries(patch)) {
    if (!readings[evidenceId]) continue;
    readings[evidenceId] = { ...readings[evidenceId], value, status: withinTolerance(evidenceId, value) ? 'in-tolerance' : 'out-of-tolerance' };
  }

  const appliedInterventionIds = [...session.appliedInterventionIds, interventionId];
  const allEvidenceVerified = Object.entries(readings).every(([evidenceId, reading]) => withinTolerance(evidenceId, reading.value));
  const allInterventionsApplied = session.requiredInterventionIds.every((id) => appliedInterventionIds.includes(id));
  const status: DiagnosticRepairStatus = allEvidenceVerified && allInterventionsApplied ? 'verified' : 'in-progress';
  const nextSession: DiagnosticRepairSession = { ...session, readings, appliedInterventionIds, status };
  const newlyVerifiedEvidenceIds = Object.entries(readings)
    .filter(([evidenceId, reading]) => withinTolerance(evidenceId, reading.value) && !withinTolerance(evidenceId, session.readings[evidenceId].value))
    .map(([evidenceId]) => evidenceId);
  return {
    accepted: true,
    session: nextSession,
    completedInterventionId: interventionId,
    newlyVerifiedEvidenceIds,
  };
}

export function getDiagnosticRepairReadings(session: DiagnosticRepairSession): readonly DiagnosticMechanicalReading[] {
  return Object.values(session.readings);
}
