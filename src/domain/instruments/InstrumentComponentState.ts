import type { InstrumentDefinition } from './InstrumentContracts.ts';

export type ComponentAssemblyState = 'installed' | 'removed';
export type ComponentActionType = 'inspect' | 'remove' | 'install' | 'clean' | 'lubricate' | 'align' | 'repair' | 'replace';

export interface ComponentCondition {
  readonly wear: number;
  readonly damage: number;
  readonly contamination: number;
  readonly friction: number;
  readonly alignmentError: number;
  readonly cleanliness: number;
}

export interface ComponentActionRecord {
  readonly sequence: number;
  readonly componentId: string;
  readonly action: ComponentActionType;
  readonly outcome: 'completed';
}

export interface InstrumentComponentState {
  readonly id: string;
  readonly kind: string;
  readonly parentId: string | null;
  readonly assembly: ComponentAssemblyState;
  readonly condition: ComponentCondition;
  readonly inspectionCount: number;
  readonly replacementCount: number;
  readonly installedPartId: string;
  readonly lastInspectedSequence: number | null;
}

export interface InstrumentComponentStateSnapshot {
  readonly schemaVersion: 1;
  readonly instrumentId: string;
  readonly sequence: number;
  readonly components: Readonly<Record<string, InstrumentComponentState>>;
  readonly history: readonly ComponentActionRecord[];
}

export interface ComponentAction {
  readonly type: ComponentActionType;
  readonly toolId?: 'screwdriver' | 'brush' | 'oil' | 'alignment-tool' | 'tweezers';
  readonly replacement?: { readonly id: string; readonly kind: string };
}

export type ComponentActionFailure =
  | 'unknown-instrument'
  | 'unknown-component'
  | 'wrong-tool'
  | 'not-removable'
  | 'component-in-use'
  | 'already-installed'
  | 'parent-not-installed'
  | 'pivot-not-installed'
  | 'component-not-installed'
  | 'component-not-removed'
  | 'nothing-to-clean'
  | 'nothing-to-lubricate'
  | 'already-aligned'
  | 'nothing-to-repair'
  | 'replacement-not-supported'
  | 'replacement-required'
  | 'incompatible-replacement';

export type ComponentActionResult =
  | { readonly accepted: true; readonly snapshot: InstrumentComponentStateSnapshot; readonly changedComponentId: string }
  | { readonly accepted: false; readonly reason: ComponentActionFailure; readonly snapshot: InstrumentComponentStateSnapshot };

const BASE_CONDITION: ComponentCondition = {
  wear: 0.08,
  damage: 0,
  contamination: 0.12,
  friction: 0.18,
  alignmentError: 0.02,
  cleanliness: 0.88,
};

const REQUIRED_TOOLS: Partial<Record<ComponentActionType, NonNullable<ComponentAction['toolId']>>> = {
  remove: 'screwdriver',
  clean: 'brush',
  lubricate: 'oil',
  align: 'tweezers',
  repair: 'tweezers',
  replace: 'tweezers',
};

export function createInstrumentComponentState(
  definition: InstrumentDefinition,
  overrides: Partial<Record<string, Partial<ComponentCondition>>> = {},
): InstrumentComponentStateSnapshot {
  const components: Record<string, InstrumentComponentState> = {};
  for (const component of definition.components) {
    const condition = { ...BASE_CONDITION, ...overrides[component.id] };
    for (const [key, value] of Object.entries(condition)) {
      if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new RangeError(`Invalid ${key} condition for component "${component.id}".`);
      }
    }
    components[component.id] = {
      id: component.id,
      kind: component.kind,
      parentId: component.parentId,
      assembly: 'installed',
      condition,
      inspectionCount: 0,
      replacementCount: 0,
      installedPartId: component.id,
      lastInspectedSequence: null,
    };
  }
  return { schemaVersion: 1, instrumentId: definition.id, sequence: 0, components, history: [] };
}

function isAvailable(snapshot: InstrumentComponentStateSnapshot, componentId: string): boolean {
  let current: InstrumentComponentState | undefined = snapshot.components[componentId];
  while (current) {
    if (current.assembly !== 'installed') return false;
    if (current.parentId === null) return true;
    const parent: InstrumentComponentState | undefined = snapshot.components[current.parentId];
    if (!parent) return false;
    current = parent;
  }
  return false;
}

function fail(snapshot: InstrumentComponentStateSnapshot, reason: ComponentActionFailure): ComponentActionResult {
  return { accepted: false, reason, snapshot };
}

export function applyInstrumentComponentAction(
  snapshot: InstrumentComponentStateSnapshot,
  definition: InstrumentDefinition,
  componentId: string,
  action: ComponentAction,
): ComponentActionResult {
  if (snapshot.instrumentId !== definition.id) return fail(snapshot, 'unknown-instrument');
  const definitionComponent = definition.components.find((item) => item.id === componentId);
  const current = snapshot.components[componentId];
  if (!definitionComponent || !current) return fail(snapshot, 'unknown-component');

  const requiredTool = REQUIRED_TOOLS[action.type];
  if (requiredTool && action.toolId !== requiredTool) return fail(snapshot, 'wrong-tool');

  let next: InstrumentComponentState = current;
  if (action.type === 'inspect') {
    if (!isAvailable(snapshot, componentId) && current.assembly !== 'removed') return fail(snapshot, 'component-not-installed');
    const sequence = snapshot.sequence + 1;
    next = { ...current, inspectionCount: current.inspectionCount + 1, lastInspectedSequence: sequence };
  } else if (action.type === 'remove') {
    if (!definitionComponent.removable) return fail(snapshot, 'not-removable');
    if (current.assembly !== 'installed' || !isAvailable(snapshot, componentId)) return fail(snapshot, 'component-not-installed');
    const hasInstalledChild = definition.components.some((item) =>
      item.parentId === componentId && snapshot.components[item.id]?.assembly === 'installed');
    const hasDependentPivot = definition.components.some((item) =>
      item.pivotId === componentId && snapshot.components[item.id]?.assembly === 'installed');
    if (hasInstalledChild || hasDependentPivot) return fail(snapshot, 'component-in-use');
    next = { ...current, assembly: 'removed' };
  } else if (action.type === 'install') {
    if (current.assembly !== 'removed') return fail(snapshot, 'already-installed');
    if (current.parentId && !isAvailable(snapshot, current.parentId)) return fail(snapshot, 'parent-not-installed');
    const componentDefinition = definitionComponent;
    if (componentDefinition.pivotId && !isAvailable(snapshot, componentDefinition.pivotId)) return fail(snapshot, 'pivot-not-installed');
    next = { ...current, assembly: 'installed' };
  } else if (action.type === 'clean') {
    if (current.assembly !== 'removed' && !isAvailable(snapshot, componentId)) return fail(snapshot, 'component-not-installed');
    if (current.condition.contamination <= 0.01) return fail(snapshot, 'nothing-to-clean');
    next = { ...current, condition: { ...current.condition, contamination: 0, cleanliness: 1 } };
  } else if (action.type === 'lubricate') {
    if (current.assembly !== 'removed' && !isAvailable(snapshot, componentId)) return fail(snapshot, 'component-not-installed');
    if (current.condition.friction <= 0.01) return fail(snapshot, 'nothing-to-lubricate');
    next = { ...current, condition: { ...current.condition, friction: Number(Math.max(0, current.condition.friction - 0.16).toFixed(4)) } };
  } else if (action.type === 'align') {
    if (current.assembly !== 'removed' && !isAvailable(snapshot, componentId)) return fail(snapshot, 'component-not-installed');
    if (current.condition.alignmentError <= 0.005) return fail(snapshot, 'already-aligned');
    next = { ...current, condition: { ...current.condition, alignmentError: 0 } };
  } else if (action.type === 'repair') {
    if (current.assembly !== 'removed') return fail(snapshot, 'component-not-removed');
    if (current.condition.damage <= 0.01) return fail(snapshot, 'nothing-to-repair');
    next = { ...current, condition: { ...current.condition, damage: 0, wear: Math.max(0, current.condition.wear - 0.2) } };
  } else if (action.type === 'replace') {
    if (current.assembly !== 'removed') return fail(snapshot, 'component-not-removed');
    if (!['gear', 'needle', 'spring', 'regulator', 'balance-wheel', 'ring'].includes(current.kind)) {
      return fail(snapshot, 'replacement-not-supported');
    }
    if (!action.replacement || !/^[a-z][a-z0-9-]*$/.test(action.replacement.id)) return fail(snapshot, 'replacement-required');
    if (action.replacement.kind !== current.kind) return fail(snapshot, 'incompatible-replacement');
    next = {
      ...current,
      condition: { ...BASE_CONDITION, wear: 0.01, damage: 0, contamination: 0.02, friction: 0.08, alignmentError: 0.005, cleanliness: 0.98 },
      replacementCount: current.replacementCount + 1,
      installedPartId: action.replacement.id,
    };
  }

  const sequence = snapshot.sequence + 1;
  return {
    accepted: true,
    changedComponentId: componentId,
    snapshot: {
      ...snapshot,
      sequence,
      components: { ...snapshot.components, [componentId]: next },
      history: [...snapshot.history, { sequence, componentId, action: action.type, outcome: 'completed' }],
    },
  };
}

export function getComponentAvailability(
  snapshot: InstrumentComponentStateSnapshot,
  componentId: string,
): 'available' | 'removed' | 'blocked' | 'unknown' {
  const component = snapshot.components[componentId];
  if (!component) return 'unknown';
  if (component.assembly === 'removed') return 'removed';
  return isAvailable(snapshot, componentId) ? 'available' : 'blocked';
}

/** Validate a persisted snapshot against the canonical renderer-independent instrument definition. */
export function isValidInstrumentComponentSnapshot(
  value: unknown,
  definition: InstrumentDefinition,
): value is InstrumentComponentStateSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.schemaVersion !== 1 || candidate.instrumentId !== definition.id
    || !Number.isInteger(candidate.sequence) || (candidate.sequence as number) < 0
    || !candidate.components || typeof candidate.components !== 'object' || Array.isArray(candidate.components)
    || !Array.isArray(candidate.history)) return false;
  const components = candidate.components as Record<string, unknown>;
  if (Object.keys(components).length !== definition.components.length) return false;
  const ids = new Set(definition.components.map((component) => component.id));
  for (const definitionComponent of definition.components) {
    const value = components[definitionComponent.id];
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const component = value as Record<string, unknown>;
    if (component.id !== definitionComponent.id || component.kind !== definitionComponent.kind
      || component.parentId !== definitionComponent.parentId
      || (component.assembly !== 'installed' && component.assembly !== 'removed')
      || !Number.isInteger(component.inspectionCount) || (component.inspectionCount as number) < 0
      || !Number.isInteger(component.replacementCount) || (component.replacementCount as number) < 0
      || !(component.lastInspectedSequence === null
        || (Number.isInteger(component.lastInspectedSequence) && (component.lastInspectedSequence as number) > 0 && (component.lastInspectedSequence as number) <= (candidate.sequence as number)))
      || typeof component.installedPartId !== 'string' || !/^[a-z][a-z0-9-]*$/.test(component.installedPartId)
      || !component.condition || typeof component.condition !== 'object' || Array.isArray(component.condition)) return false;
    const condition = component.condition as Record<string, unknown>;
    for (const key of ['wear', 'damage', 'contamination', 'friction', 'alignmentError', 'cleanliness']) {
      const amount = condition[key];
      if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 1) return false;
    }
  }
  if (candidate.history.length !== candidate.sequence) return false;
  const actions: ComponentActionType[] = ['inspect', 'remove', 'install', 'clean', 'lubricate', 'align', 'repair', 'replace'];
  return candidate.history.every((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    const record = entry as Record<string, unknown>;
    return record.sequence === index + 1 && typeof record.componentId === 'string'
      && ids.has(record.componentId) && actions.includes(record.action as ComponentActionType)
      && record.outcome === 'completed';
  });
}
