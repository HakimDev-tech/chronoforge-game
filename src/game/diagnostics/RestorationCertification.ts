import { measureRestorationEvidence, type DiagnosticMechanicalReading, type DiagnosticMechanicalState } from './DiagnosticMechanics.ts';
import { isRuntimeRestorationStep, type RuntimeMechanicalReading } from './RuntimeMechanicalMeasurements.ts';

export interface RestorationTestStep {
  readonly id: 'compass-pivot' | 'compass-stability' | 'watch-transmission' | 'watch-rate' | 'watch-regulator' | 'astrolabe-runout' | 'astrolabe-concentricity' | 'astrolabe-freedom';
  readonly evidenceId: string;
  readonly label: string;
}

export type RestorationTestResult = {
  readonly stepId: RestorationTestStep['id'];
  readonly passed: boolean;
} & (
  | { readonly source: 'runtime-scene-transform'; readonly reading: RuntimeMechanicalReading }
  | { readonly source: 'mechanical-state'; readonly reading: DiagnosticMechanicalReading }
);

export interface RestorationCertificationSession {
  readonly caseId: string;
  readonly protocol: readonly RestorationTestStep[];
  readonly results: Readonly<Record<string, RestorationTestResult>>;
}

const PROTOCOLS: Readonly<Record<string, readonly RestorationTestStep[]>> = {
  'compass-bearing-friction': [
    { id: 'compass-pivot', evidenceId: 'needle-resistance', label: 'Needle movement amplitude under final assembly' },
    { id: 'compass-stability', evidenceId: 'needle-wobble', label: 'Needle radial stability' },
  ],
  'compass-axis-alignment': [
    { id: 'compass-pivot', evidenceId: 'needle-resistance', label: 'Pivot freedom under final assembly' },
    { id: 'compass-stability', evidenceId: 'needle-wobble', label: 'Needle radial stability' },
  ],
  'pocket-watch-transmission-wear': [
    { id: 'watch-transmission', evidenceId: 'train-interruption', label: 'Power transmission continuity' },
    { id: 'watch-rate', evidenceId: 'rate-drift', label: 'Rate accuracy' },
    { id: 'watch-regulator', evidenceId: 'spring-contact', label: 'Regulator clearance' },
  ],
  'pocket-watch-regulation-drift': [
    { id: 'watch-transmission', evidenceId: 'train-interruption', label: 'Power transmission continuity' },
    { id: 'watch-rate', evidenceId: 'rate-drift', label: 'Rate accuracy' },
    { id: 'watch-regulator', evidenceId: 'spring-contact', label: 'Regulator clearance' },
  ],
  'astrolabe-axis-alignment': [
    { id: 'astrolabe-runout', evidenceId: 'ring-wobble', label: 'Ring radial runout' },
    { id: 'astrolabe-concentricity', evidenceId: 'central-axis-offset', label: 'Axis concentricity' },
    { id: 'astrolabe-freedom', evidenceId: 'ring-binding', label: 'Ring freedom' },
  ],
  'astrolabe-ring-friction': [
    { id: 'astrolabe-runout', evidenceId: 'ring-wobble', label: 'Ring radial runout' },
    { id: 'astrolabe-concentricity', evidenceId: 'central-axis-offset', label: 'Axis concentricity' },
    { id: 'astrolabe-freedom', evidenceId: 'ring-binding', label: 'Ring freedom' },
  ],
};

/** Starts only after the instrument has been fully reassembled in the workshop scene. */
export function createRestorationCertificationSession(
  state: DiagnosticMechanicalState,
  assemblyComplete: boolean,
): RestorationCertificationSession | null {
  const protocol = PROTOCOLS[state.caseId];
  if (!assemblyComplete || !protocol) return null;
  return { caseId: state.caseId, protocol: protocol.map((step) => ({ ...step })), results: {} };
}

export function runRestorationTestStep(
  session: RestorationCertificationSession,
  state: DiagnosticMechanicalState,
  stepId: RestorationTestStep['id'],
  assemblyComplete: boolean,
  runtimeReading?: RuntimeMechanicalReading,
): RestorationCertificationSession | null {
  if (!assemblyComplete || session.caseId !== state.caseId) return null;
  const step = session.protocol.find((item) => item.id === stepId);
  if (!step || session.results[stepId]) return null;
  if (isRuntimeRestorationStep(stepId)) {
    if (!runtimeReading) return null;
    return {
      ...session,
      results: {
        ...session.results,
        [step.id]: {
          stepId: step.id,
          reading: runtimeReading,
          passed: runtimeReading.status === 'in-tolerance',
          source: 'runtime-scene-transform',
        },
      },
    };
  }

  const reading = measureRestorationEvidence(session.caseId, step.evidenceId, state);
  if (!reading) return null;
  return {
    ...session,
    results: {
      ...session.results,
      [step.id]: {
        stepId: step.id,
        reading,
        passed: reading.status === 'in-tolerance',
        source: 'mechanical-state',
      },
    },
  };
}

export function isRestorationTestComplete(session: RestorationCertificationSession): boolean {
  return session.protocol.length > 0 && session.protocol.every((step) => Boolean(session.results[step.id]));
}

export function isRestorationCertificationPassed(session: RestorationCertificationSession): boolean {
  return isRestorationTestComplete(session) && session.protocol.every((step) => session.results[step.id]?.passed === true);
}


function isMechanicalReading(value: unknown): value is DiagnosticMechanicalReading {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const reading = value as Record<string, unknown>;
  return typeof reading.label === 'string'
    && typeof reading.value === 'number' && Number.isFinite(reading.value)
    && typeof reading.unit === 'string'
    && typeof reading.reference === 'string'
    && (reading.status === 'in-tolerance' || reading.status === 'out-of-tolerance');
}

function isRuntimeReading(value: unknown): value is RuntimeMechanicalReading {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const reading = value as Record<string, unknown>;
  return typeof reading.label === 'string'
    && typeof reading.value === 'number' && Number.isFinite(reading.value)
    && typeof reading.unit === 'string'
    && typeof reading.reference === 'string'
    && (reading.status === 'in-tolerance' || reading.status === 'out-of-tolerance')
    && Number.isInteger(reading.sampleCount) && (reading.sampleCount as number) >= 20
    && typeof reading.durationSeconds === 'number' && Number.isFinite(reading.durationSeconds) && reading.durationSeconds >= 1.5
    && reading.source === 'runtime-scene-transform';
}

function runtimeReadingMatchesStep(stepId: string, reading: RuntimeMechanicalReading): boolean {
  const contracts: Record<string, { unit: string; reference: string; passes: (value: number) => boolean }> = {
    'compass-pivot': { unit: 'rad', reference: '≥ 0.08 rad', passes: (value) => value >= 0.08 },
    'compass-stability': { unit: 'rad', reference: '≤ 0.12 rad', passes: (value) => value <= 0.12 },
    'watch-transmission': { unit: 'rad/s', reference: '≥ 1.40 rad/s', passes: (value) => value >= 1.4 },
    'watch-rate': { unit: 's/day', reference: '≤ ±5 s/day', passes: (value) => Math.abs(value) <= 5 },
    'astrolabe-runout': { unit: 'mm', reference: '≤ 0.05 mm', passes: (value) => value <= 0.05 },
    'astrolabe-freedom': { unit: '%', reference: '≥ 90 %', passes: (value) => value >= 90 },
  };
  const contract = contracts[stepId];
  if (!contract || reading.unit !== contract.unit || reading.reference !== contract.reference) return false;
  return (reading.status === 'in-tolerance') === contract.passes(reading.value);
}

/** Rejects tampered, cross-case, incomplete-protocol and forged result envelopes. */
export function restoreRestorationCertificationSession(
  value: unknown,
  state: DiagnosticMechanicalState,
  assemblyComplete: boolean,
): RestorationCertificationSession | null {
  const expected = createRestorationCertificationSession(state, assemblyComplete);
  if (!expected || !value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.caseId !== state.caseId || !Array.isArray(candidate.protocol)
    || !candidate.results || typeof candidate.results !== 'object' || Array.isArray(candidate.results)
    || candidate.protocol.length !== expected.protocol.length) return null;
  for (let index = 0; index < expected.protocol.length; index++) {
    const actual = candidate.protocol[index] as Record<string, unknown>;
    const canonical = expected.protocol[index];
    if (!actual || actual.id !== canonical.id || actual.evidenceId !== canonical.evidenceId || actual.label !== canonical.label) return null;
  }
  const results: Record<string, RestorationTestResult> = {};
  for (const [key, raw] of Object.entries(candidate.results as Record<string, unknown>)) {
    const step = expected.protocol.find((item) => item.id === key);
    if (!step || !raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const result = raw as Record<string, unknown>;
    if (result.stepId !== key || typeof result.passed !== 'boolean') return null;
    if (isRuntimeRestorationStep(key)) {
      if (result.source !== 'runtime-scene-transform' || !isRuntimeReading(result.reading)
        || !runtimeReadingMatchesStep(key, result.reading)) return null;
      if (result.passed !== (result.reading.status === 'in-tolerance')) return null;
      results[key] = { stepId: step.id, passed: result.passed, source: 'runtime-scene-transform', reading: result.reading };
    } else {
      if (result.source !== 'mechanical-state' || !isMechanicalReading(result.reading)) return null;
      const expectedReading = measureRestorationEvidence(state.caseId, step.evidenceId, state);
      if (!expectedReading || JSON.stringify(expectedReading) !== JSON.stringify(result.reading)
        || result.passed !== (result.reading.status === 'in-tolerance')) return null;
      results[key] = { stepId: step.id, passed: result.passed, source: 'mechanical-state', reading: result.reading };
    }
  }
  return { caseId: state.caseId, protocol: expected.protocol, results };
}
