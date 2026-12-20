export type DiagnosticFaultFamily = 'alignment' | 'friction' | 'transmission' | 'regulation';

export interface DiagnosticMechanicalProfile {
  readonly caseId: string;
  readonly faultFamily: DiagnosticFaultFamily;
  readonly needleDamping: number;
  readonly needleWobbleRadians: number;
  readonly gearContinuity: number;
  readonly ringRunoutMm: number;
  readonly rateErrorSecondsPerDay: number;
}

/**
 * Mutable domain state for one deterministic training scenario.
 * Values are simulated scenario parameters, not measurements from real hardware.
 */
export interface DiagnosticMechanicalState {
  readonly caseId: string;
  readonly pivotBreakawayTorque: number;
  readonly bearingContamination: number;
  readonly needleRadialRunout: number;
  readonly pivotEccentricity: number;
  readonly toothProfileLoss: number;
  readonly transmissionContinuity: number;
  readonly rateDeviation: number;
  readonly regulatorClearance: number;
  readonly ringRadialRunout: number;
  readonly concentricityDeviation: number;
  readonly ringBreakawayTorque: number;
  readonly trackContamination: number;
}

export interface DiagnosticMechanicalReading {
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly reference: string;
  readonly status: 'out-of-tolerance' | 'in-tolerance';
}

const PROFILES: Readonly<Record<string, DiagnosticMechanicalProfile>> = {
  'compass-bearing-friction': {
    caseId: 'compass-bearing-friction', faultFamily: 'friction',
    needleDamping: 0.12, needleWobbleRadians: 0.018, gearContinuity: 1,
    ringRunoutMm: 0, rateErrorSecondsPerDay: 0,
  },
  'compass-axis-alignment': {
    caseId: 'compass-axis-alignment', faultFamily: 'alignment',
    needleDamping: 0.82, needleWobbleRadians: 0.145, gearContinuity: 1,
    ringRunoutMm: 0, rateErrorSecondsPerDay: 0,
  },
  'pocket-watch-transmission-wear': {
    caseId: 'pocket-watch-transmission-wear', faultFamily: 'transmission',
    needleDamping: 0.78, needleWobbleRadians: 0.012, gearContinuity: 0.58,
    ringRunoutMm: 0, rateErrorSecondsPerDay: 0,
  },
  'pocket-watch-regulation-drift': {
    caseId: 'pocket-watch-regulation-drift', faultFamily: 'regulation',
    needleDamping: 0.76, needleWobbleRadians: 0.012, gearContinuity: 1,
    ringRunoutMm: 0, rateErrorSecondsPerDay: 86.4,
  },
  'astrolabe-axis-alignment': {
    caseId: 'astrolabe-axis-alignment', faultFamily: 'alignment',
    needleDamping: 0.76, needleWobbleRadians: 0.012, gearContinuity: 1,
    ringRunoutMm: 0.42, rateErrorSecondsPerDay: 0,
  },
  'astrolabe-ring-friction': {
    caseId: 'astrolabe-ring-friction', faultFamily: 'friction',
    needleDamping: 0.76, needleWobbleRadians: 0.012, gearContinuity: 1,
    ringRunoutMm: 0.08, rateErrorSecondsPerDay: 0,
  },
};

const EVIDENCE_BY_CASE: Readonly<Record<string, readonly string[]>> = {
  'compass-bearing-friction': ['needle-resistance', 'bearing-deposit'],
  'compass-axis-alignment': ['needle-wobble', 'pivot-offset'],
  'pocket-watch-transmission-wear': ['tooth-wear', 'train-interruption'],
  'pocket-watch-regulation-drift': ['rate-drift', 'spring-contact'],
  'astrolabe-axis-alignment': ['ring-wobble', 'central-axis-offset'],
  'astrolabe-ring-friction': ['ring-binding', 'track-residue'],
};

const RESTORATION_EVIDENCE_BY_INSTRUMENT: Readonly<Record<string, readonly string[]>> = {
  compass: ['needle-resistance', 'needle-wobble'],
  pocket_watch: ['train-interruption', 'rate-drift', 'spring-contact'],
  astrolabe: ['ring-wobble', 'central-axis-offset', 'ring-binding'],
};

const MEASUREMENT_SOURCE_CASE: Readonly<Record<string, string>> = {
  'needle-resistance': 'compass-bearing-friction',
  'needle-wobble': 'compass-axis-alignment',
  'train-interruption': 'pocket-watch-transmission-wear',
  'rate-drift': 'pocket-watch-regulation-drift',
  'spring-contact': 'pocket-watch-regulation-drift',
  'ring-wobble': 'astrolabe-axis-alignment',
  'central-axis-offset': 'astrolabe-axis-alignment',
  'ring-binding': 'astrolabe-ring-friction',
};

function isWithinTolerance(evidenceId: string, value: number): boolean {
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

export function getDiagnosticMechanicalProfile(caseId: string): DiagnosticMechanicalProfile | null {
  return PROFILES[caseId] ?? null;
}

export function createDiagnosticMechanicalState(caseId: string): DiagnosticMechanicalState | null {
  const profile = getDiagnosticMechanicalProfile(caseId);
  if (!profile) return null;

  const needleRunout = Number((profile.needleWobbleRadians * 2.4).toFixed(3));
  return {
    caseId,
    pivotBreakawayTorque: caseId === 'compass-bearing-friction' ? 2.8 : 0.2,
    bearingContamination: caseId === 'compass-bearing-friction' ? 34 : 0,
    needleRadialRunout: caseId === 'compass-axis-alignment' ? needleRunout : 0.02,
    pivotEccentricity: caseId === 'compass-axis-alignment' ? 0.31 : 0.02,
    toothProfileLoss: caseId === 'pocket-watch-transmission-wear' ? 23 : 0,
    transmissionContinuity: profile.gearContinuity * 100,
    rateDeviation: profile.rateErrorSecondsPerDay,
    regulatorClearance: caseId === 'pocket-watch-regulation-drift' ? 0.12 : 0.32,
    ringRadialRunout: profile.ringRunoutMm,
    concentricityDeviation: caseId === 'astrolabe-axis-alignment' ? 0.42 : 0.02,
    ringBreakawayTorque: caseId === 'astrolabe-ring-friction' ? 3.1 : 0.4,
    trackContamination: caseId === 'astrolabe-ring-friction' ? 29 : 0,
  };
}

/** Build the scene motion profile from the same domain state used by diagnostic readings. */
export function getDiagnosticMechanicalProfileForState(
  state: DiagnosticMechanicalState,
): DiagnosticMechanicalProfile | null {
  const baseline = getDiagnosticMechanicalProfile(state.caseId);
  if (!baseline) return null;

  const bearingRestored = state.bearingContamination <= 5 && state.pivotBreakawayTorque <= 0.6;
  const ringBearingRestored = state.trackContamination <= 5 && state.ringBreakawayTorque <= 0.7;

  return {
    ...baseline,
    faultFamily: state.caseId === 'astrolabe-ring-friction' && ringBearingRestored
      ? 'alignment'
      : baseline.faultFamily,
    needleDamping: state.caseId === 'compass-bearing-friction' && bearingRestored
      ? 0.95
      : baseline.needleDamping,
    needleWobbleRadians: state.caseId === 'compass-axis-alignment'
      ? state.needleRadialRunout / 2.4
      : baseline.needleWobbleRadians,
    gearContinuity: state.transmissionContinuity / 100,
    ringRunoutMm: state.caseId === 'astrolabe-ring-friction' && ringBearingRestored
      ? 0
      : state.ringRadialRunout,
    rateErrorSecondsPerDay: state.rateDeviation,
  };
}

/** Read a final instrument metric while keeping diagnostic evidence scoped to its original case. */
export function measureRestorationEvidence(
  caseId: string,
  evidenceId: string,
  state: DiagnosticMechanicalState,
): DiagnosticMechanicalReading | null {
  if (state.caseId !== caseId) return null;
  const instrument = caseId.startsWith('compass-') ? 'compass'
    : caseId.startsWith('pocket-watch-') ? 'pocket_watch'
      : caseId.startsWith('astrolabe-') ? 'astrolabe' : '';
  if (!instrument || !RESTORATION_EVIDENCE_BY_INSTRUMENT[instrument]?.includes(evidenceId)) return null;
  const sourceCase = MEASUREMENT_SOURCE_CASE[evidenceId];
  if (!sourceCase) return null;
  return measureDiagnosticEvidence(sourceCase, evidenceId, { ...state, caseId: sourceCase });
}

/** Apply a completed workshop operation to the domain state, not to display readings. */
export function applyDiagnosticMechanicalIntervention(
  state: DiagnosticMechanicalState,
  interventionId: string,
): DiagnosticMechanicalState {
  switch (interventionId) {
    case 'clean-bearing':
      return { ...state, bearingContamination: 0 };
    case 'lubricate-bearing':
      return { ...state, pivotBreakawayTorque: 0.35 };
    case 'realign-axis':
      return { ...state, needleRadialRunout: 0.02, pivotEccentricity: 0.02 };
    case 'replace-worn-gear':
      return { ...state, toothProfileLoss: 0, transmissionContinuity: 100 };
    case 'adjust-regulator':
      return { ...state, rateDeviation: 2.4, regulatorClearance: 0.32 };
    case 'realign-concentric-axis':
      return { ...state, ringRadialRunout: 0.03, concentricityDeviation: 0.03 };
    case 'clean-ring-track':
      return { ...state, trackContamination: 0 };
    case 'lubricate-ring-bearing':
      return { ...state, ringBreakawayTorque: 0.4, ringRadialRunout: Math.min(state.ringRadialRunout, 0.03) };
    default:
      return state;
  }
}

/**
 * Derive a displayed reading from the current mechanical state.
 * The optional state parameter preserves the original two-argument API.
 */
export function measureDiagnosticEvidence(
  caseId: string,
  evidenceId: string,
  state: DiagnosticMechanicalState | null = createDiagnosticMechanicalState(caseId),
): DiagnosticMechanicalReading | null {
  if (!state || state.caseId !== caseId || !EVIDENCE_BY_CASE[caseId]?.includes(evidenceId)) return null;

  const measurements: Readonly<Record<string, { label: string; value: number; unit: string; reference: string }>> = {
    'needle-resistance': { label: 'Pivot breakaway torque', value: state.pivotBreakawayTorque, unit: 'mN·m', reference: '≤ 0.6 mN·m' },
    'bearing-deposit': { label: 'Bearing contamination', value: state.bearingContamination, unit: '%', reference: '≤ 5 %' },
    'needle-wobble': { label: 'Needle radial runout', value: state.needleRadialRunout, unit: 'mm', reference: '≤ 0.05 mm' },
    'pivot-offset': { label: 'Pivot eccentricity', value: state.pivotEccentricity, unit: 'mm', reference: '≤ 0.04 mm' },
    'tooth-wear': { label: 'Effective tooth profile loss', value: state.toothProfileLoss, unit: '%', reference: '≤ 3 %' },
    'train-interruption': { label: 'Transmission continuity', value: state.transmissionContinuity, unit: '%', reference: '≥ 98 %' },
    'rate-drift': { label: 'Rate deviation', value: state.rateDeviation, unit: 's/day', reference: '≤ ±5 s/day' },
    'spring-contact': { label: 'Regulator clearance', value: state.regulatorClearance, unit: 'mm', reference: '0.25–0.45 mm' },
    'ring-wobble': { label: 'Ring radial runout', value: state.ringRadialRunout, unit: 'mm', reference: '≤ 0.05 mm' },
    'central-axis-offset': { label: 'Concentricity deviation', value: state.concentricityDeviation, unit: 'mm', reference: '≤ 0.04 mm' },
    'ring-binding': { label: 'Ring breakaway torque', value: state.ringBreakawayTorque, unit: 'mN·m', reference: '≤ 0.7 mN·m' },
    'track-residue': { label: 'Track contamination', value: state.trackContamination, unit: '%', reference: '≤ 5 %' },
  };

  const measurement = measurements[evidenceId];
  if (!measurement || !Number.isFinite(measurement.value)) return null;
  return {
    ...measurement,
    value: Number(measurement.value.toFixed(3)),
    status: isWithinTolerance(evidenceId, measurement.value) ? 'in-tolerance' : 'out-of-tolerance',
  };
}
