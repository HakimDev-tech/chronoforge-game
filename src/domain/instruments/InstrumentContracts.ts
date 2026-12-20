export type InstrumentComponentKind = 'root' | 'case' | 'plate' | 'gear' | 'pivot' | 'needle' | 'spring' | 'regulator' | 'balance-wheel' | 'ring';
export type InstrumentConstraintKind = 'fixed' | 'revolute' | 'coaxial' | 'gear-mesh';
export type InstrumentOperationKind = 'inspect' | 'remove' | 'clean' | 'lubricate' | 'replace' | 'assemble' | 'align' | 'calibrate';

export type Vector3Tuple = readonly [number, number, number];

export interface InstrumentComponentDefinition {
  readonly id: string;
  readonly kind: InstrumentComponentKind;
  readonly parentId: string | null;
  readonly pivotId?: string;
  readonly removable: boolean;
}

export interface InstrumentConstraintDefinition {
  readonly id: string;
  readonly kind: InstrumentConstraintKind;
  readonly componentIds: readonly string[];
  readonly axis?: Vector3Tuple;
  readonly ratio?: number;
}

export interface InstrumentOperationDefinition {
  readonly id: string;
  readonly kind: InstrumentOperationKind;
  readonly targetComponentIds: readonly string[];
  readonly toolId?: 'screwdriver' | 'brush' | 'tweezers' | 'oil';
}

export interface InstrumentTestProtocol {
  readonly id: string;
  readonly metric: string;
  readonly unit: string;
  readonly acceptance: {
    readonly kind: 'absolute-tolerance' | 'minimum' | 'maximum';
    readonly target: number;
    readonly tolerance?: number;
  };
  readonly sampleRateHz: number;
  readonly durationSeconds: number;
}

export interface InstrumentDefinition {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly rootComponentId: string;
  readonly components: readonly InstrumentComponentDefinition[];
  readonly constraints: readonly InstrumentConstraintDefinition[];
  readonly operations: readonly InstrumentOperationDefinition[];
  readonly testProtocols: readonly InstrumentTestProtocol[];
}

export interface InstrumentDefinitionIssue {
  readonly path: string;
  readonly message: string;
}

const STABLE_ID = /^[a-z][a-z0-9-]*$/;
const finiteVector = (value: Vector3Tuple): boolean => value.length === 3 && value.every(Number.isFinite);

/**
 * Validate the renderer-independent instrument contract before it is adapted
 * into Three.js objects. The validator deliberately has no Three.js dependency.
 */
export function validateInstrumentDefinition(definition: InstrumentDefinition): InstrumentDefinitionIssue[] {
  const issues: InstrumentDefinitionIssue[] = [];
  const componentById = new Map<string, InstrumentComponentDefinition>();
  const constraintIds = new Set<string>();
  const operationIds = new Set<string>();
  const protocolIds = new Set<string>();

  if (!STABLE_ID.test(definition.id)) issues.push({ path: 'id', message: 'Instrument id must be a stable lowercase identifier.' });
  if (definition.schemaVersion !== 1) issues.push({ path: 'schemaVersion', message: 'Unsupported instrument schema version.' });
  if (definition.components.length === 0) issues.push({ path: 'components', message: 'At least one component is required.' });

  definition.components.forEach((component, index) => {
    const path = `components[${index}]`;
    if (!STABLE_ID.test(component.id)) issues.push({ path: `${path}.id`, message: 'Component id must be a stable lowercase identifier.' });
    if (componentById.has(component.id)) issues.push({ path: `${path}.id`, message: `Duplicate component id "${component.id}".` });
    else componentById.set(component.id, component);
  });

  const root = componentById.get(definition.rootComponentId);
  if (!root || root.kind !== 'root' || root.parentId !== null) {
    issues.push({ path: 'rootComponentId', message: 'Root must reference the unique root component with no parent.' });
  }
  const roots = definition.components.filter((component) => component.kind === 'root');
  if (roots.length !== 1) issues.push({ path: 'components', message: 'Exactly one root component is required.' });

  definition.components.forEach((component, index) => {
    const path = `components[${index}]`;
    if (component.parentId !== null && !componentById.has(component.parentId)) {
      issues.push({ path: `${path}.parentId`, message: `Unknown parent component "${component.parentId}".` });
    }
    if (component.parentId === component.id) issues.push({ path: `${path}.parentId`, message: 'A component cannot parent itself.' });
    if (component.pivotId) {
      const pivot = componentById.get(component.pivotId);
      if (!pivot || pivot.kind !== 'pivot') issues.push({ path: `${path}.pivotId`, message: 'pivotId must reference an existing pivot component.' });
    }
  });

  // Detect parent cycles without requiring a renderer or scene graph.
  for (const component of definition.components) {
    const visited = new Set<string>([component.id]);
    let parentId = component.parentId;
    while (parentId) {
      if (visited.has(parentId)) {
        issues.push({ path: `components.${component.id}.parentId`, message: 'Component hierarchy contains a parent cycle.' });
        break;
      }
      visited.add(parentId);
      parentId = componentById.get(parentId)?.parentId ?? null;
    }
  }

  definition.constraints.forEach((constraint, index) => {
    const path = `constraints[${index}]`;
    if (!STABLE_ID.test(constraint.id)) issues.push({ path: `${path}.id`, message: 'Constraint id must be a stable lowercase identifier.' });
    if (constraintIds.has(constraint.id)) issues.push({ path: `${path}.id`, message: `Duplicate constraint id "${constraint.id}".` });
    constraintIds.add(constraint.id);
    if (constraint.componentIds.length < 2) issues.push({ path: `${path}.componentIds`, message: 'A constraint must reference at least two components.' });
    constraint.componentIds.forEach((id) => {
      if (!componentById.has(id)) issues.push({ path: `${path}.componentIds`, message: `Unknown component "${id}".` });
    });
    if ((constraint.kind === 'revolute' || constraint.kind === 'coaxial') && (!constraint.axis || !finiteVector(constraint.axis) || Math.hypot(...constraint.axis) === 0)) {
      issues.push({ path: `${path}.axis`, message: 'Revolute and coaxial constraints require a finite, non-zero axis.' });
    }
    if (constraint.kind === 'gear-mesh' && (constraint.ratio === undefined || !Number.isFinite(constraint.ratio) || constraint.ratio === 0)) {
      issues.push({ path: `${path}.ratio`, message: 'Gear-mesh constraints require a finite, non-zero ratio.' });
    }
  });

  definition.operations.forEach((operation, index) => {
    const path = `operations[${index}]`;
    if (!STABLE_ID.test(operation.id)) issues.push({ path: `${path}.id`, message: 'Operation id must be a stable lowercase identifier.' });
    if (operationIds.has(operation.id)) issues.push({ path: `${path}.id`, message: `Duplicate operation id "${operation.id}".` });
    operationIds.add(operation.id);
    if (operation.targetComponentIds.length === 0) issues.push({ path: `${path}.targetComponentIds`, message: 'An operation must target at least one component.' });
    operation.targetComponentIds.forEach((id) => {
      if (!componentById.has(id)) issues.push({ path: `${path}.targetComponentIds`, message: `Unknown target component "${id}".` });
    });
  });

  definition.testProtocols.forEach((protocol, index) => {
    const path = `testProtocols[${index}]`;
    if (!STABLE_ID.test(protocol.id)) issues.push({ path: `${path}.id`, message: 'Test protocol id must be a stable lowercase identifier.' });
    if (protocolIds.has(protocol.id)) issues.push({ path: `${path}.id`, message: `Duplicate test protocol id "${protocol.id}".` });
    protocolIds.add(protocol.id);
    if (!protocol.metric.trim() || !protocol.unit.trim()) issues.push({ path, message: 'Test protocols must declare a metric and unit.' });
    if (!Number.isFinite(protocol.acceptance.target)) issues.push({ path: `${path}.acceptance.target`, message: 'Acceptance target must be finite.' });
    if (protocol.acceptance.kind === 'absolute-tolerance' && (!Number.isFinite(protocol.acceptance.tolerance) || (protocol.acceptance.tolerance ?? -1) < 0)) {
      issues.push({ path: `${path}.acceptance.tolerance`, message: 'Absolute tolerance must be finite and non-negative.' });
    }
    if (!Number.isFinite(protocol.sampleRateHz) || protocol.sampleRateHz <= 0) issues.push({ path: `${path}.sampleRateHz`, message: 'Sample rate must be greater than zero.' });
    if (!Number.isFinite(protocol.durationSeconds) || protocol.durationSeconds <= 0) issues.push({ path: `${path}.durationSeconds`, message: 'Test duration must be greater than zero.' });
  });

  return issues;
}

export function assertValidInstrumentDefinition(definition: InstrumentDefinition): void {
  const issues = validateInstrumentDefinition(definition);
  if (issues.length > 0) {
    throw new Error(`Invalid instrument "${definition.id}":\n${issues.map((issue) => `- ${issue.path}: ${issue.message}`).join('\n')}`);
  }
}
