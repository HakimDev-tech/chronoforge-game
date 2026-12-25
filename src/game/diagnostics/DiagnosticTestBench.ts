import { measureDiagnosticEvidence, type DiagnosticMechanicalReading, type DiagnosticMechanicalState } from './DiagnosticMechanics.ts';

export interface TestBenchStep {
  readonly id: string;
  readonly evidenceId: string;
  readonly label: string;
}

export interface TestBenchResult {
  readonly stepId: string;
  readonly reading: DiagnosticMechanicalReading;
  readonly passed: boolean;
}

export interface TestBenchSession {
  readonly caseId: string;
  readonly protocol: readonly TestBenchStep[];
  readonly results: Readonly<Record<string, TestBenchResult>>;
}

const PROTOCOLS: Readonly<Record<string, readonly TestBenchStep[]>> = {
  'compass-bearing-friction': [
    { id: 'pivot-freedom', evidenceId: 'needle-resistance', label: 'Pivot freedom' },
    { id: 'bearing-cleanliness', evidenceId: 'bearing-deposit', label: 'Bearing cleanliness' },
  ],
  'compass-axis-alignment': [
    { id: 'needle-stability', evidenceId: 'needle-wobble', label: 'Needle stability' },
    { id: 'pivot-concentricity', evidenceId: 'pivot-offset', label: 'Pivot concentricity' },
  ],
  'pocket-watch-transmission-wear': [
    { id: 'tooth-condition', evidenceId: 'tooth-wear', label: 'Tooth profile condition' },
    { id: 'train-continuity', evidenceId: 'train-interruption', label: 'Transmission continuity' },
  ],
  'pocket-watch-regulation-drift': [
    { id: 'rate-accuracy', evidenceId: 'rate-drift', label: 'Rate accuracy' },
    { id: 'regulator-clearance', evidenceId: 'spring-contact', label: 'Regulator clearance' },
  ],
  'astrolabe-axis-alignment': [
    { id: 'ring-runout', evidenceId: 'ring-wobble', label: 'Ring radial runout' },
    { id: 'axis-concentricity', evidenceId: 'central-axis-offset', label: 'Axis concentricity' },
  ],
  'astrolabe-ring-friction': [
    { id: 'ring-freedom', evidenceId: 'ring-binding', label: 'Ring freedom' },
    { id: 'track-cleanliness', evidenceId: 'track-residue', label: 'Track cleanliness' },
  ],
};

export function createTestBenchSession(state: DiagnosticMechanicalState): TestBenchSession | null {
  const protocol = PROTOCOLS[state.caseId];
  if (!protocol) return null;
  return { caseId: state.caseId, protocol: protocol.map((step) => ({ ...step })), results: {} };
}

export function runTestBenchStep(
  session: TestBenchSession,
  state: DiagnosticMechanicalState,
  stepId: string,
): TestBenchSession | null {
  if (session.caseId !== state.caseId) return null;
  const step = session.protocol.find((item) => item.id === stepId);
  if (!step || session.results[stepId]) return null;
  const reading = measureDiagnosticEvidence(session.caseId, step.evidenceId, state);
  if (!reading) return null;
  return {
    ...session,
    results: {
      ...session.results,
      [stepId]: { stepId, reading, passed: reading.status === 'in-tolerance' },
    },
  };
}

export function isTestBenchComplete(session: TestBenchSession): boolean {
  return session.protocol.length > 0 && session.protocol.every((step) => Boolean(session.results[step.id]));
}

export function isTestBenchPassed(session: TestBenchSession): boolean {
  return isTestBenchComplete(session) && session.protocol.every((step) => session.results[step.id]?.passed === true);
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

/** Restore only canonical protocol steps and readings derived from the same instrument case. */
export function restoreTestBenchSession(value: unknown, state: DiagnosticMechanicalState): TestBenchSession | null {
  const expected = createTestBenchSession(state);
  if (!expected || !value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.caseId !== state.caseId || !Array.isArray(candidate.protocol)
    || !candidate.results || typeof candidate.results !== 'object' || Array.isArray(candidate.results)) return null;
  if (candidate.protocol.length !== expected.protocol.length) return null;
  for (let index = 0; index < expected.protocol.length; index++) {
    const actual = candidate.protocol[index] as Record<string, unknown>;
    const canonical = expected.protocol[index];
    if (!actual || actual.id !== canonical.id || actual.evidenceId !== canonical.evidenceId || actual.label !== canonical.label) return null;
  }
  const rawResults = candidate.results as Record<string, unknown>;
  const results: Record<string, TestBenchResult> = {};
  for (const [key, raw] of Object.entries(rawResults)) {
    const step = expected.protocol.find((item) => item.id === key);
    if (!step || !raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const result = raw as Record<string, unknown>;
    if (result.stepId !== key || typeof result.passed !== 'boolean' || !isMechanicalReading(result.reading)) return null;
    if (result.passed !== (result.reading.status === 'in-tolerance')) return null;
    const expectedReading = measureDiagnosticEvidence(state.caseId, step.evidenceId, state);
    if (!expectedReading || JSON.stringify(expectedReading) !== JSON.stringify(result.reading)) return null;
    results[key] = { stepId: key, reading: result.reading, passed: result.passed };
  }
  return { caseId: state.caseId, protocol: expected.protocol, results };
}
