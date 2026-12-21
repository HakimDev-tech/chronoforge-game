import { ARTIFACT_BLUEPRINTS, type ArtifactKind } from '../ArtifactBlueprints.ts';
import {
  type InstrumentComponentDefinition,
  type InstrumentDefinition,
  type InstrumentTestProtocol,
  assertValidInstrumentDefinition,
} from '../../domain/instruments/InstrumentContracts.ts';

export type ReleaseInstrumentId = Extract<ArtifactKind, 'compass' | 'pocket_watch' | 'astrolabe'>;

const AXIS_Y = [0, 1, 0] as const;

function testProtocol(id: string, metric: string, unit: string, tolerance: number, durationSeconds: number): InstrumentTestProtocol {
  return {
    id,
    metric,
    unit,
    acceptance: { kind: 'absolute-tolerance', target: 0, tolerance },
    sampleRateHz: 30,
    durationSeconds,
  };
}

/**
 * Transitional adapter: turns the existing artifact blueprints into the new
 * renderer-independent contract. It does not replace or mutate gameplay data.
 */
export function createInstrumentDefinition(kind: ReleaseInstrumentId): InstrumentDefinition {
  const blueprint = ARTIFACT_BLUEPRINTS[kind];
  const stableInstrumentId = kind.replaceAll('_', '-');
  const components: InstrumentComponentDefinition[] = [
    { id: 'root', kind: 'root', parentId: null, removable: false },
    { id: 'case', kind: 'case', parentId: 'root', removable: false },
    { id: 'plate', kind: 'plate', parentId: 'case', removable: false },
  ];
  const constraints: InstrumentDefinition['constraints'][number][] = [];
  const operations: InstrumentDefinition['operations'][number][] = [
    { id: `${stableInstrumentId}-inspect`, kind: 'inspect', targetComponentIds: ['case', 'plate'] },
  ];

  for (let index = 0; index < blueprint.gearCount; index += 1) {
    const suffix = String(index + 1).padStart(2, '0');
    const pivotId = `pivot-${suffix}`;
    const gearId = `gear-${suffix}`;
    components.push(
      { id: pivotId, kind: 'pivot', parentId: 'plate', removable: false },
      { id: gearId, kind: 'gear', parentId: 'plate', pivotId, removable: true },
    );
    constraints.push({ id: `gear-axis-${suffix}`, kind: 'revolute', componentIds: [gearId, pivotId], axis: AXIS_Y });
  }

  if (kind === 'compass') {
    components.push(
      { id: 'needle-pivot', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'needle', kind: 'needle', parentId: 'plate', pivotId: 'needle-pivot', removable: false },
    );
    constraints.push({ id: 'needle-axis', kind: 'revolute', componentIds: ['needle', 'needle-pivot'], axis: AXIS_Y });
  }

  if (kind === 'pocket_watch') {
    components.push(
      { id: 'mainspring', kind: 'spring', parentId: 'plate', removable: true },
      { id: 'hand-pivot', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'balance-pivot', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'balance-wheel', kind: 'balance-wheel', parentId: 'plate', pivotId: 'balance-pivot', removable: true },
      { id: 'regulator-fork', kind: 'regulator', parentId: 'plate', removable: false },
      { id: 'watch-hands', kind: 'needle', parentId: 'plate', pivotId: 'hand-pivot', removable: false },
    );
    operations.push({ id: 'pocket-watch-adjust-regulator', kind: 'calibrate', targetComponentIds: ['balance-wheel', 'regulator-fork'] });
    constraints.push(
      { id: 'balance-axis', kind: 'revolute', componentIds: ['balance-wheel', 'balance-pivot'], axis: AXIS_Y },
      { id: 'watch-hands-axis', kind: 'revolute', componentIds: ['watch-hands', 'hand-pivot'], axis: AXIS_Y },
      { id: 'regulator-fork-axis', kind: 'revolute', componentIds: ['regulator-fork', 'plate'], axis: AXIS_Y },
    );
  }

  if (kind === 'astrolabe') {
    components.push(
      { id: 'ring-pivot-01', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'ring-01', kind: 'ring', parentId: 'ring-pivot-01', pivotId: 'ring-pivot-01', removable: true },
      { id: 'ring-pivot-02', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'ring-02', kind: 'ring', parentId: 'ring-pivot-02', pivotId: 'ring-pivot-02', removable: true },
      { id: 'ring-pivot-03', kind: 'pivot', parentId: 'plate', removable: false },
      { id: 'ring-03', kind: 'ring', parentId: 'ring-pivot-03', pivotId: 'ring-pivot-03', removable: true },
    );
    constraints.push(
      { id: 'ring-axis-01', kind: 'coaxial', componentIds: ['ring-01', 'ring-pivot-01'], axis: AXIS_Y },
      { id: 'ring-axis-02', kind: 'coaxial', componentIds: ['ring-02', 'ring-pivot-02'], axis: AXIS_Y },
      { id: 'ring-axis-03', kind: 'coaxial', componentIds: ['ring-03', 'ring-pivot-03'], axis: AXIS_Y },
    );
    operations.push(
      { id: 'astrolabe-realign-concentric-axis', kind: 'calibrate', targetComponentIds: ['ring-01', 'ring-02', 'ring-03'] },
      { id: 'astrolabe-calibrate-rings', kind: 'calibrate', targetComponentIds: ['ring-01', 'ring-02', 'ring-03'] },
      { id: 'astrolabe-clean-ring-track', kind: 'clean', targetComponentIds: ['ring-01', 'ring-02', 'ring-03'], toolId: 'brush' },
      { id: 'astrolabe-lubricate-ring-bearing', kind: 'lubricate', targetComponentIds: ['ring-01', 'ring-02', 'ring-03'], toolId: 'oil' },
    );
  }

  const pivotIds = components.filter((component) => component.kind === 'pivot').map((component) => component.id);
  const gearIds = components.filter((component) => component.kind === 'gear').map((component) => component.id);

  operations.push(
    { id: `${stableInstrumentId}-remove-gear-train`, kind: 'remove', targetComponentIds: gearIds, toolId: 'screwdriver' },
    { id: `${stableInstrumentId}-clean-bearings`, kind: 'clean', targetComponentIds: pivotIds, toolId: 'brush' },
    { id: `${stableInstrumentId}-lubricate-bearings`, kind: 'lubricate', targetComponentIds: pivotIds, toolId: 'oil' },
    { id: `${stableInstrumentId}-replace-gear-train`, kind: 'replace', targetComponentIds: gearIds, toolId: 'tweezers' },
    { id: `${stableInstrumentId}-assemble`, kind: 'assemble', targetComponentIds: ['plate', ...gearIds] },
  );

  const testProtocols: InstrumentTestProtocol[] = kind === 'compass'
    ? [testProtocol('needle-stability', 'needle angular deviation', 'deg', 0.5, 4)]
    : kind === 'pocket_watch'
      ? [testProtocol('rate-error', 'daily rate error', 's/day', 5, 12)]
      : [testProtocol('ring-runout', 'radial runout', 'mm', 0.05, 5)];

  const definition: InstrumentDefinition = {
    id: stableInstrumentId,
    schemaVersion: 1,
    rootComponentId: 'root',
    components,
    constraints,
    operations,
    testProtocols,
  };
  assertValidInstrumentDefinition(definition);
  return definition;
}

export const RELEASE_INSTRUMENTS: Readonly<Record<ReleaseInstrumentId, InstrumentDefinition>> = {
  compass: createInstrumentDefinition('compass'),
  pocket_watch: createInstrumentDefinition('pocket_watch'),
  astrolabe: createInstrumentDefinition('astrolabe'),
};
