import {
  applyInstrumentComponentAction,
  createInstrumentComponentState,
  type ComponentActionResult,
  type ComponentCondition,
  type InstrumentComponentStateSnapshot,
} from '../../domain/instruments/InstrumentComponentState.ts';
import { RELEASE_INSTRUMENTS, type ReleaseInstrumentId } from '../instruments/InstrumentDefinitions.ts';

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

const CASE_CONDITION_OVERRIDES: Readonly<Record<string, Readonly<Record<string, Partial<ComponentCondition>>>>>= {
  'compass-bearing-friction': {
    'needle-pivot': { contamination: 0.34, friction: 0.93 },
  },
  'compass-axis-alignment': {
    needle: { alignmentError: 0.31 },
    'needle-pivot': { alignmentError: 0.31 },
  },
  'pocket-watch-transmission-wear': {
    'gear-02': { wear: 0.23, damage: 0.12 },
  },
  'pocket-watch-regulation-drift': {
    'balance-wheel': { wear: 0.08 },
    'regulator-fork': { alignmentError: 0.12 },
  },
  'astrolabe-axis-alignment': {
    'ring-01': { alignmentError: 0.42 },
    'ring-pivot-01': { alignmentError: 0.42 },
  },
  'astrolabe-ring-friction': {
    'ring-02': { friction: 0.93 },
    'ring-01': { contamination: 0.29 },
  },
};

/** Create component conditions from the active fault case, not a pristine generic instrument. */
export function createDiagnosticComponentSnapshot(
  instrumentId: ReleaseInstrumentId,
  caseId?: string,
): InstrumentComponentStateSnapshot {
  if (!caseId) return createInstrumentComponentState(RELEASE_INSTRUMENTS[instrumentId]);
  if (CASE_INSTRUMENT[caseId] !== instrumentId) {
    throw new Error(`Diagnostic case "${caseId}" does not belong to instrument "${instrumentId}".`);
  }
  return createInstrumentComponentState(RELEASE_INSTRUMENTS[instrumentId], CASE_CONDITION_OVERRIDES[caseId]);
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
        id: `spare-${instrumentId}-gear-01`, kind: 'gear',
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
