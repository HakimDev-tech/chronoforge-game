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
