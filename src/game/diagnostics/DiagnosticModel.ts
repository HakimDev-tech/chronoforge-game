import type { ArtifactKind } from '../ArtifactBlueprints';

export type DiagnosticInstrument = Extract<ArtifactKind, 'compass' | 'pocket_watch' | 'astrolabe'>;
export type FaultFamily = 'alignment' | 'friction' | 'transmission' | 'regulation';
export type EvidenceId = string;
export type InterventionId = string;

export interface DiagnosticEvidence {
  id: EvidenceId;
  observationKey: string;
  source: 'visual' | 'movement' | 'sound' | 'test';
}

export interface DiagnosticHypothesis {
  id: string;
  faultFamily: FaultFamily;
  labelKey: string;
  requiredEvidence: EvidenceId[];
}

export interface DiagnosticIntervention {
  id: InterventionId;
  labelKey: string;
  faultFamily: FaultFamily;
}

export interface DiagnosticCase {
  id: string;
  instrument: DiagnosticInstrument;
  titleKey: string;
  symptomKeys: string[];
  evidence: DiagnosticEvidence[];
  hypotheses: DiagnosticHypothesis[];
  correctHypothesisId: string;
  interventions: DiagnosticIntervention[];
  correctInterventionIds: InterventionId[];
}

export type DiagnosisResult =
  | { status: 'incomplete'; missingEvidence: EvidenceId[] }
  | { status: 'incorrect'; expectedFamily: FaultFamily }
  | { status: 'invalid-hypothesis' }
  | { status: 'correct'; faultFamily: FaultFamily };

export interface InterventionPlanResult {
  correct: boolean;
  missing: InterventionId[];
  unnecessary: InterventionId[];
  duplicates: InterventionId[];
}

const CASES: readonly DiagnosticCase[] = [
  {
    id: 'compass-bearing-friction',
    instrument: 'compass',
    titleKey: 'diagnosis.compassBearingFriction.title',
    symptomKeys: ['diagnosis.compassBearingFriction.symptom.needleStalls'],
    evidence: [
      { id: 'needle-resistance', observationKey: 'diagnosis.compassBearingFriction.evidence.resistance', source: 'movement' },
      { id: 'bearing-deposit', observationKey: 'diagnosis.compassBearingFriction.evidence.deposit', source: 'visual' },
    ],
    hypotheses: [
      { id: 'bearing-friction', faultFamily: 'friction', labelKey: 'diagnosis.hypothesis.friction', requiredEvidence: ['needle-resistance', 'bearing-deposit'] },
      { id: 'axis-misalignment', faultFamily: 'alignment', labelKey: 'diagnosis.hypothesis.alignment', requiredEvidence: ['needle-resistance'] },
    ],
    correctHypothesisId: 'bearing-friction',
    interventions: [
      { id: 'clean-bearing', labelKey: 'diagnosis.intervention.cleanBearing', faultFamily: 'friction' },
      { id: 'lubricate-bearing', labelKey: 'diagnosis.intervention.lubricateBearing', faultFamily: 'friction' },
      { id: 'realign-axis', labelKey: 'diagnosis.intervention.realignAxis', faultFamily: 'alignment' },
    ],
    correctInterventionIds: ['clean-bearing', 'lubricate-bearing'],
  },
  {
    id: 'compass-axis-alignment',
    instrument: 'compass',
    titleKey: 'diagnosis.compassAxisAlignment.title',
    symptomKeys: ['diagnosis.compassAxisAlignment.symptom.needleWobble'],
    evidence: [
      { id: 'needle-wobble', observationKey: 'diagnosis.compassAxisAlignment.evidence.wobble', source: 'movement' },
      { id: 'pivot-offset', observationKey: 'diagnosis.compassAxisAlignment.evidence.offset', source: 'visual' },
    ],
    hypotheses: [
      { id: 'axis-misalignment', faultFamily: 'alignment', labelKey: 'diagnosis.hypothesis.alignment', requiredEvidence: ['needle-wobble', 'pivot-offset'] },
      { id: 'bearing-friction', faultFamily: 'friction', labelKey: 'diagnosis.hypothesis.friction', requiredEvidence: ['needle-wobble'] },
    ],
    correctHypothesisId: 'axis-misalignment',
    interventions: [
      { id: 'realign-axis', labelKey: 'diagnosis.intervention.realignAxis', faultFamily: 'alignment' },
      { id: 'clean-bearing', labelKey: 'diagnosis.intervention.cleanBearing', faultFamily: 'friction' },
    ],
    correctInterventionIds: ['realign-axis'],
  },
  {
    id: 'pocket-watch-transmission-wear',
    instrument: 'pocket_watch',
    titleKey: 'diagnosis.pocketWatchTransmission.title',
    symptomKeys: ['diagnosis.pocketWatchTransmission.symptom.interruptedTrain'],
    evidence: [
      { id: 'tooth-wear', observationKey: 'diagnosis.pocketWatchTransmission.evidence.toothWear', source: 'visual' },
      { id: 'train-interruption', observationKey: 'diagnosis.pocketWatchTransmission.evidence.interruption', source: 'test' },
    ],
    hypotheses: [
      { id: 'worn-transmission', faultFamily: 'transmission', labelKey: 'diagnosis.hypothesis.transmission', requiredEvidence: ['tooth-wear', 'train-interruption'] },
      { id: 'regulation-drift', faultFamily: 'regulation', labelKey: 'diagnosis.hypothesis.regulation', requiredEvidence: ['train-interruption'] },
    ],
    correctHypothesisId: 'worn-transmission',
    interventions: [
      { id: 'replace-worn-gear', labelKey: 'diagnosis.intervention.replaceWornGear', faultFamily: 'transmission' },
      { id: 'verify-mesh', labelKey: 'diagnosis.intervention.verifyMesh', faultFamily: 'transmission' },
      { id: 'adjust-regulator', labelKey: 'diagnosis.intervention.adjustRegulator', faultFamily: 'regulation' },
    ],
    correctInterventionIds: ['replace-worn-gear', 'verify-mesh'],
  },
  {
    id: 'pocket-watch-regulation-drift',
    instrument: 'pocket_watch',
    titleKey: 'diagnosis.pocketWatchRegulation.title',
    symptomKeys: ['diagnosis.pocketWatchRegulation.symptom.rateDrift'],
    evidence: [
      { id: 'rate-drift', observationKey: 'diagnosis.pocketWatchRegulation.evidence.rateDrift', source: 'test' },
      { id: 'spring-contact', observationKey: 'diagnosis.pocketWatchRegulation.evidence.springContact', source: 'visual' },
    ],
    hypotheses: [
      { id: 'regulation-drift', faultFamily: 'regulation', labelKey: 'diagnosis.hypothesis.regulation', requiredEvidence: ['rate-drift', 'spring-contact'] },
      { id: 'worn-transmission', faultFamily: 'transmission', labelKey: 'diagnosis.hypothesis.transmission', requiredEvidence: ['rate-drift'] },
    ],
    correctHypothesisId: 'regulation-drift',
    interventions: [
      { id: 'adjust-regulator', labelKey: 'diagnosis.intervention.adjustRegulator', faultFamily: 'regulation' },
      { id: 'replace-worn-gear', labelKey: 'diagnosis.intervention.replaceWornGear', faultFamily: 'transmission' },
    ],
    correctInterventionIds: ['adjust-regulator'],
  },
  {
    id: 'astrolabe-axis-alignment',
    instrument: 'astrolabe',
    titleKey: 'diagnosis.astrolabeAxisAlignment.title',
    symptomKeys: ['diagnosis.astrolabeAxisAlignment.symptom.ringWobble'],
    evidence: [
      { id: 'ring-wobble', observationKey: 'diagnosis.astrolabeAxisAlignment.evidence.wobble', source: 'movement' },
      { id: 'central-axis-offset', observationKey: 'diagnosis.astrolabeAxisAlignment.evidence.axisOffset', source: 'test' },
    ],
    hypotheses: [
      { id: 'concentric-axis-offset', faultFamily: 'alignment', labelKey: 'diagnosis.hypothesis.alignment', requiredEvidence: ['ring-wobble', 'central-axis-offset'] },
      { id: 'ring-friction', faultFamily: 'friction', labelKey: 'diagnosis.hypothesis.friction', requiredEvidence: ['ring-wobble'] },
    ],
    correctHypothesisId: 'concentric-axis-offset',
    interventions: [
      { id: 'realign-concentric-axis', labelKey: 'diagnosis.intervention.realignConcentricAxis', faultFamily: 'alignment' },
      { id: 'clean-ring-track', labelKey: 'diagnosis.intervention.cleanRingTrack', faultFamily: 'friction' },
      { id: 'calibrate-rings', labelKey: 'diagnosis.intervention.calibrateRings', faultFamily: 'alignment' },
    ],
    correctInterventionIds: ['realign-concentric-axis', 'calibrate-rings'],
  },
  {
    id: 'astrolabe-ring-friction',
    instrument: 'astrolabe',
    titleKey: 'diagnosis.astrolabeRingFriction.title',
    symptomKeys: ['diagnosis.astrolabeRingFriction.symptom.ringBinds'],
    evidence: [
      { id: 'ring-binding', observationKey: 'diagnosis.astrolabeRingFriction.evidence.binding', source: 'movement' },
      { id: 'track-residue', observationKey: 'diagnosis.astrolabeRingFriction.evidence.residue', source: 'visual' },
    ],
    hypotheses: [
      { id: 'ring-friction', faultFamily: 'friction', labelKey: 'diagnosis.hypothesis.friction', requiredEvidence: ['ring-binding', 'track-residue'] },
      { id: 'concentric-axis-offset', faultFamily: 'alignment', labelKey: 'diagnosis.hypothesis.alignment', requiredEvidence: ['ring-binding'] },
    ],
    correctHypothesisId: 'ring-friction',
    interventions: [
      { id: 'clean-ring-track', labelKey: 'diagnosis.intervention.cleanRingTrack', faultFamily: 'friction' },
      { id: 'lubricate-ring-bearing', labelKey: 'diagnosis.intervention.lubricateRingBearing', faultFamily: 'friction' },
      { id: 'realign-concentric-axis', labelKey: 'diagnosis.intervention.realignConcentricAxis', faultFamily: 'alignment' },
    ],
    correctInterventionIds: ['clean-ring-track', 'lubricate-ring-bearing'],
  },
];

const CASE_BY_ID = new Map(CASES.map((diagnosticCase) => [diagnosticCase.id, diagnosticCase]));

export function listDiagnosticCases(instrument?: DiagnosticInstrument): readonly DiagnosticCase[] {
  return instrument ? CASES.filter((item) => item.instrument === instrument) : CASES;
}

export function getDiagnosticCase(caseId: string): DiagnosticCase | undefined {
  return CASE_BY_ID.get(caseId);
}

/** Stable case selection: the same instrument/order pair always resolves to the same case. */
export function getDiagnosticCaseForOrder(instrument: DiagnosticInstrument, orderNumber: number): DiagnosticCase {
  const cases = listDiagnosticCases(instrument);
  if (cases.length === 0) throw new RangeError(`No diagnostic cases are defined for instrument: ${instrument}`);
  const safeOrder = Number.isFinite(orderNumber) ? Math.max(1, Math.floor(orderNumber)) : 1;
  return cases[(safeOrder - 1) % cases.length];
}

export function evaluateDiagnosis(
  diagnosticCase: DiagnosticCase,
  selectedHypothesisId: string,
  observedEvidenceIds: readonly EvidenceId[],
): DiagnosisResult {
  const hypothesis = diagnosticCase.hypotheses.find((item) => item.id === selectedHypothesisId);
  if (!hypothesis) return { status: 'invalid-hypothesis' };

  const observed = new Set(observedEvidenceIds);
  const missingEvidence = hypothesis.requiredEvidence.filter((id) => !observed.has(id));
  if (missingEvidence.length > 0) return { status: 'incomplete', missingEvidence };

  if (selectedHypothesisId !== diagnosticCase.correctHypothesisId) {
    const correct = diagnosticCase.hypotheses.find((item) => item.id === diagnosticCase.correctHypothesisId)!;
    return { status: 'incorrect', expectedFamily: correct.faultFamily };
  }

  return { status: 'correct', faultFamily: hypothesis.faultFamily };
}

export function evaluateInterventionPlan(
  diagnosticCase: DiagnosticCase,
  selectedInterventionIds: readonly InterventionId[],
): InterventionPlanResult {
  const expected = new Set(diagnosticCase.correctInterventionIds);
  const selected = new Set(selectedInterventionIds);
  const duplicates = selectedInterventionIds.filter((id, index) => selectedInterventionIds.indexOf(id) !== index);
  const unnecessary = [...selected].filter((id) => !expected.has(id));
  return {
    correct: duplicates.length === 0 && expected.size === selected.size && [...expected].every((id) => selected.has(id)),
    missing: [...expected].filter((id) => !selected.has(id)),
    unnecessary,
    duplicates,
  };
}
