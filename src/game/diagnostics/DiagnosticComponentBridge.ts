import {
  applyInstrumentComponentAction,
  createInstrumentComponentState,
  type ComponentActionResult,
  type ComponentCondition,
  type InstrumentComponentStateSnapshot,
} from '../../domain/instruments/InstrumentComponentState.ts';
import { RELEASE_INSTRUMENTS, type ReleaseInstrumentId } from '../instruments/InstrumentDefinitions.ts';
import { createDiagnosticMechanicalState, type DiagnosticMechanicalState } from './DiagnosticMechanics.ts';

const EVIDENCE_TARGETS: Readonly<Record<ReleaseInstrumentId, Readonly<Record<string, string>>>> = {
  compass: {
    'needle-resistance': 'needle-pivot',
    'bearing-deposit': 'needle-pivot',
    'needle-wobble': 'needle',
    'pivot-offset': 'needle-pivot',
  },
  pocket_watch: {
    'tooth-wear': 'gear-02',
    'train-interruption': 'gear-02',
    'rate-drift': 'balance-wheel',
    'spring-contact': 'regulator-fork',
  },
  astrolabe: {
    'ring-wobble': 'ring-01',
    'central-axis-offset': 'ring-pivot-01',
    'ring-binding': 'ring-02',
    'track-residue': 'ring-01',
  },
};

const CASE_INSTRUMENT: Readonly<Record<string, ReleaseInstrumentId>> = {
  'compass-bearing-friction': 'compass',
  'compass-axis-alignment': 'compass',
  'pocket-watch-transmission-wear': 'pocket_watch',
  'pocket-watch-regulation-drift': 'pocket_watch',
  'astrolabe-axis-alignment': 'astrolabe',
  'astrolabe-ring-friction': 'astrolabe',
};

/**
 * Mechanical simulation state is authoritative. Component condition values are a
 * normalized, instrument-specific projection used by the ledger and component UI.
 */
export function projectDiagnosticMechanicalStateToComponents(
  snapshot: InstrumentComponentStateSnapshot,
  state: DiagnosticMechanicalState,
): InstrumentComponentStateSnapshot {
  const next = { ...snapshot.components };
  const update = (id: string, condition: Partial<ComponentCondition>): void => {
    const component = next[id];
    if (!component) throw new Error(`Missing component "${id}" while projecting ${state.caseId}.`);
    next[id] = { ...component, condition: { ...component.condition, ...condition } };
  };

  switch (state.caseId) {
    case 'compass-bearing-friction':
      update('needle-pivot', {
        contamination: state.bearingContamination / 100,
        friction: state.pivotBreakawayTorque / 3,
        cleanliness: 1 - state.bearingContamination / 100,
      });
      break;
    case 'compass-axis-alignment':
      update('needle', { alignmentError: state.needleRadialRunout / 1.12 });
      update('needle-pivot', { alignmentError: state.pivotEccentricity });
      break;
    case 'pocket-watch-transmission-wear':
      update('gear-02', {
        wear: state.toothProfileLoss / 100,
        damage: Math.max(0, 1 - state.transmissionContinuity / 100 - state.toothProfileLoss / 100),
      });
      break;
    case 'pocket-watch-regulation-drift':
      update('balance-wheel', { wear: state.rateDeviation / 1080 });
      update('regulator-fork', {
        alignmentError: Math.max(0, (0.32 - state.regulatorClearance) * 0.6),
      });
      break;
    case 'astrolabe-axis-alignment':
      update('ring-01', { alignmentError: state.concentricityDeviation });
      update('ring-pivot-01', { alignmentError: state.concentricityDeviation });
      break;
    case 'astrolabe-ring-friction':
      update('ring-pivot-01', { friction: state.ringBreakawayTorque / 3.3333333333 });
      update('ring-02', {
        friction: state.ringBreakawayTorque / 3.3333333333,
        alignmentError: state.ringRadialRunout,
      });
      update('ring-01', {
        contamination: state.trackContamination / 100,
        cleanliness: 1 - state.trackContamination / 100,
      });
      break;
    default:
      throw new Error(`Unsupported diagnostic mechanical case "${state.caseId}".`);
  }

  return { ...snapshot, components: next };
}

/** Create component conditions from the active fault case, not a pristine generic instrument. */
export function createDiagnosticComponentSnapshot(
  instrumentId: ReleaseInstrumentId,
  caseId?: string,
): InstrumentComponentStateSnapshot {
  const snapshot = createInstrumentComponentState(RELEASE_INSTRUMENTS[instrumentId]);
  if (!caseId) return snapshot;
  if (CASE_INSTRUMENT[caseId] !== instrumentId) {
    throw new Error(`Diagnostic case "${caseId}" does not belong to instrument "${instrumentId}".`);
  }
  const mechanicalState = createDiagnosticMechanicalState(caseId);
  if (!mechanicalState) throw new Error(`Unknown diagnostic case "${caseId}".`);
  return projectDiagnosticMechanicalStateToComponents(snapshot, mechanicalState);
}

export function recordDiagnosticComponentEvidence(
  snapshot: InstrumentComponentStateSnapshot,
  instrumentId: ReleaseInstrumentId,
  evidenceId: string,
): ComponentActionResult | null {
  const componentId = EVIDENCE_TARGETS[instrumentId][evidenceId];
  if (!componentId) return null;
  return applyInstrumentComponentAction(snapshot, RELEASE_INSTRUMENTS[instrumentId], componentId, { type: 'inspect' });
}

function apply(
  snapshot: InstrumentComponentStateSnapshot,
  instrumentId: ReleaseInstrumentId,
  componentId: string,
  type: 'inspect' | 'remove' | 'install' | 'clean' | 'lubricate' | 'align' | 'repair' | 'replace',
  toolId?: 'screwdriver' | 'brush' | 'oil' | 'tweezers',
  replacement?: { readonly id: string; readonly kind: string },
): ComponentActionResult {
  return applyInstrumentComponentAction(snapshot, RELEASE_INSTRUMENTS[instrumentId], componentId, { type, toolId, replacement });
}

export function applyDiagnosticComponentIntervention(
  snapshot: InstrumentComponentStateSnapshot,
  instrumentId: ReleaseInstrumentId,
  interventionId: string,
): ComponentActionResult | null {
  const target = instrumentId === 'compass' ? 'needle-pivot' : instrumentId === 'pocket_watch' ? 'pivot-02' : 'ring-pivot-01';
  switch (interventionId) {
    case 'clean-bearing': return apply(snapshot, instrumentId, target, 'clean', 'brush');
    case 'lubricate-bearing': return apply(snapshot, instrumentId, target, 'lubricate', 'oil');
    case 'realign-axis': {
      const pivot = apply(snapshot, instrumentId, 'needle-pivot', 'align', 'tweezers');
      if (!pivot.accepted) return pivot;
      return apply(pivot.snapshot, instrumentId, 'needle', 'align', 'tweezers');
    }
    case 'replace-worn-gear': {
      const gearId = instrumentId === 'pocket_watch' ? 'gear-02' : 'gear-01';
      const removed = apply(snapshot, instrumentId, gearId, 'remove', 'screwdriver');
      if (!removed.accepted) return removed;
      const replaced = apply(removed.snapshot, instrumentId, gearId, 'replace', 'tweezers', {
        id: `spare-${instrumentId.replaceAll('_', '-')}-gear-01`, kind: 'gear',
      });
      if (!replaced.accepted) return replaced;
      return apply(replaced.snapshot, instrumentId, gearId, 'install');
    }
    case 'verify-mesh':
      return apply(snapshot, instrumentId, instrumentId === 'pocket_watch' ? 'gear-02' : 'gear-01', 'inspect');
    case 'adjust-regulator': return apply(snapshot, instrumentId, 'regulator-fork', 'align', 'tweezers');
    case 'realign-concentric-axis': {
      const pivot = apply(snapshot, instrumentId, 'ring-pivot-01', 'align', 'tweezers');
      if (!pivot.accepted) return pivot;
      return apply(pivot.snapshot, instrumentId, 'ring-01', 'align', 'tweezers');
    }
    case 'calibrate-rings': {
      const second = apply(snapshot, instrumentId, 'ring-02', 'align', 'tweezers');
      if (!second.accepted) return second;
      return apply(second.snapshot, instrumentId, 'ring-03', 'align', 'tweezers');
    }
    case 'clean-ring-track': return apply(snapshot, instrumentId, 'ring-01', 'clean', 'brush');
    case 'lubricate-ring-bearing': {
      const pivot = apply(snapshot, instrumentId, 'ring-pivot-01', 'lubricate', 'oil');
      if (!pivot.accepted) return pivot;
      return apply(pivot.snapshot, instrumentId, 'ring-02', 'lubricate', 'oil');
    }
    default: return null;
  }
}
