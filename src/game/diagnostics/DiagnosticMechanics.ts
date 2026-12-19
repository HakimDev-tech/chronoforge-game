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

export interface DiagnosticMechanicalReading {
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly reference: string;
  readonly status: 'out-of-tolerance' | 'in-tolerance';
}

/**
 * Deterministic fault parameters for the diagnostic training scenarios.
 * These are simulated instrument readings, not measurements from physical hardware.
 */
const CASE_EVIDENCE: Readonly<Record<string, readonly string[]>> = {
  'compass-bearing-friction': ['needle-resistance', 'bearing-deposit'],
  'compass-axis-alignment': ['needle-wobble', 'pivot-offset'],
  'pocket-watch-transmission-wear': ['tooth-wear', 'train-interruption'],
  'pocket-watch-regulation-drift': ['rate-drift', 'spring-contact'],
  'astrolabe-axis-alignment': ['ring-wobble', 'central-axis-offset'],
  'astrolabe-ring-friction': ['ring-binding', 'track-residue'],
};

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

export function getDiagnosticMechanicalProfile(caseId: string): DiagnosticMechanicalProfile | null {
  return PROFILES[caseId] ?? null;
}

export function measureDiagnosticEvidence(
  caseId: string,
  evidenceId: string,
): DiagnosticMechanicalReading | null {
  const profile = getDiagnosticMechanicalProfile(caseId);
  if (!profile || !CASE_EVIDENCE[caseId]?.includes(evidenceId)) return null;

  const readings: Record<string, DiagnosticMechanicalReading> = {
    'needle-resistance': { label: 'Pivot breakaway torque', value: 2.8, unit: 'mN·m', reference: '≤ 0.6 mN·m', status: 'out-of-tolerance' },
    'bearing-deposit': { label: 'Bearing contamination', value: 34, unit: '%', reference: '≤ 5 %', status: 'out-of-tolerance' },
    'needle-wobble': { label: 'Needle radial runout', value: Number((profile.needleWobbleRadians * 2.4).toFixed(3)), unit: 'mm', reference: '≤ 0.05 mm', status: 'out-of-tolerance' },
    'pivot-offset': { label: 'Pivot eccentricity', value: 0.31, unit: 'mm', reference: '≤ 0.04 mm', status: 'out-of-tolerance' },
    'tooth-wear': { label: 'Effective tooth profile loss', value: 23, unit: '%', reference: '≤ 3 %', status: 'out-of-tolerance' },
    'train-interruption': { label: 'Transmission continuity', value: Number((profile.gearContinuity * 100).toFixed(1)), unit: '%', reference: '≥ 98 %', status: 'out-of-tolerance' },
    'rate-drift': { label: 'Rate deviation', value: profile.rateErrorSecondsPerDay, unit: 's/day', reference: '≤ ±5 s/day', status: 'out-of-tolerance' },
    'spring-contact': { label: 'Regulator clearance', value: 0.12, unit: 'mm', reference: '0.25–0.45 mm', status: 'out-of-tolerance' },
    'ring-wobble': { label: 'Ring radial runout', value: profile.ringRunoutMm, unit: 'mm', reference: '≤ 0.05 mm', status: 'out-of-tolerance' },
    'central-axis-offset': { label: 'Concentricity deviation', value: profile.ringRunoutMm, unit: 'mm', reference: '≤ 0.04 mm', status: 'out-of-tolerance' },
    'ring-binding': { label: 'Ring breakaway torque', value: 3.1, unit: 'mN·m', reference: '≤ 0.7 mN·m', status: 'out-of-tolerance' },
    'track-residue': { label: 'Track contamination', value: 29, unit: '%', reference: '≤ 5 %', status: 'out-of-tolerance' },
  };

  return readings[evidenceId] ?? null;
}
