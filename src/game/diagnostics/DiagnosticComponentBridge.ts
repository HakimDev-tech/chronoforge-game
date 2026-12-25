import {
  applyInstrumentComponentAction,
  createInstrumentComponentState,
  type ComponentActionResult,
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

export function createDiagnosticComponentSnapshot(instrumentId: ReleaseInstrumentId): InstrumentComponentStateSnapshot {
  return createInstrumentComponentState(RELEASE_INSTRUMENTS[instrumentId]);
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
    case 'clean-bearing':
      return apply(snapshot, instrumentId, target, 'clean', 'brush');
    case 'lubricate-bearing':
      return apply(snapshot, instrumentId, target, 'lubricate', 'oil');
    case 'realign-axis':
      return apply(snapshot, instrumentId, 'needle-pivot', 'align', 'tweezers');
    case 'replace-worn-gear': {
      const gearId = instrumentId === 'pocket_watch' ? 'gear-02' : 'gear-01';
      const removed = apply(snapshot, instrumentId, gearId, 'remove', 'screwdriver');
      if (!removed.accepted) return removed;
      const replaced = apply(removed.snapshot, instrumentId, gearId, 'replace', 'tweezers', {
        id: `spare-${instrumentId}-gear-01`,
        kind: 'gear',
      });
      if (!replaced.accepted) return replaced;
      return apply(replaced.snapshot, instrumentId, gearId, 'install');
    }
    case 'verify-mesh':
      return apply(snapshot, instrumentId, instrumentId === 'pocket_watch' ? 'gear-02' : 'gear-01', 'inspect');
    case 'adjust-regulator':
      return apply(snapshot, instrumentId, 'regulator-fork', 'align', 'tweezers');
    case 'realign-concentric-axis':
      return apply(snapshot, instrumentId, 'ring-pivot-01', 'align', 'tweezers');
    case 'calibrate-rings':
      return apply(snapshot, instrumentId, 'ring-01', 'align', 'tweezers');
    case 'clean-ring-track':
      return apply(snapshot, instrumentId, 'ring-01', 'clean', 'brush');
    case 'lubricate-ring-bearing':
      return apply(snapshot, instrumentId, 'ring-pivot-01', 'lubricate', 'oil');
    default:
      return null;
  }
}
