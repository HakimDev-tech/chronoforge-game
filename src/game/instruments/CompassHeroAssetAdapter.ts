import * as THREE from 'three';
import { COMPASS_COMPONENT_IDS } from './CompassComponentIds.ts';

const COMPONENT_PREFIX = 'CF_COMP__';
const PIVOT_PREFIX = 'CF_PIVOT__';

const EXPECTED_PARENT_BY_ID: Readonly<Record<string, string | null>> = {
  root: null,
  case: 'root',
  plate: 'case',
  'pivot-01': 'plate',
  'gear-01': 'pivot-01',
  'pivot-02': 'plate',
  'gear-02': 'pivot-02',
  'needle-pivot': 'plate',
  needle: 'needle-pivot',
};

const GEOMETRY_COMPONENT_IDS = new Set(['case', 'plate', 'gear-01', 'gear-02', 'needle']);
const PIVOT_COMPONENT_IDS = new Set(['pivot-01', 'pivot-02', 'needle-pivot']);

export interface CompassHeroAssetIndex {
  readonly root: THREE.Object3D;
  readonly components: ReadonlyMap<string, THREE.Object3D>;
  readonly pivots: ReadonlyMap<string, THREE.Object3D>;
}

function componentIdFromName(name: string): { id: string; pivot: boolean } | null {
  // The Blender exporter intentionally preserves the dedicated CF_ROOT empty.
  if (name === 'CF_ROOT') return { id: 'root', pivot: false };
  if (name.startsWith(COMPONENT_PREFIX)) return { id: name.slice(COMPONENT_PREFIX.length), pivot: false };
  if (name.startsWith(PIVOT_PREFIX)) return { id: name.slice(PIVOT_PREFIX.length), pivot: true };
  return null;
}

/**
 * Indexes the authored GLB hierarchy without replacing gameplay-owned objects.
 * The adapter deliberately validates physical parentage before any runtime
 * object can be attached to the persistent component registry.
 */
export function indexCompassHeroAsset(sceneRoot: THREE.Object3D): CompassHeroAssetIndex {
  const components = new Map<string, THREE.Object3D>();
  const pivots = new Map<string, THREE.Object3D>();
  const allIds = new Set<string>(COMPASS_COMPONENT_IDS);

  sceneRoot.traverse((object) => {
    const parsed = componentIdFromName(object.name);
    if (!parsed) return;
    if (!allIds.has(parsed.id)) throw new Error(`Unknown compass hero node ID "${parsed.id}".`);
    const target = parsed.pivot ? pivots : components;
    if (target.has(parsed.id) || (parsed.pivot ? components : pivots).has(parsed.id)) {
      throw new Error(`Duplicate compass hero node ID "${parsed.id}".`);
    }
    if (parsed.pivot !== PIVOT_COMPONENT_IDS.has(parsed.id)) {
      throw new Error(`Compass hero node "${parsed.id}" uses the wrong node prefix.`);
    }
    target.set(parsed.id, object);
  });

  for (const id of COMPASS_COMPONENT_IDS) {
    const indexed = PIVOT_COMPONENT_IDS.has(id) ? pivots : components;
    if (!indexed.has(id)) throw new Error(`Missing compass hero node "${id}".`);
  }

  const get = (id: string): THREE.Object3D => {
    const object = (PIVOT_COMPONENT_IDS.has(id) ? pivots : components).get(id);
    if (!object) throw new Error(`Missing compass hero node "${id}".`);
    return object;
  };

  for (const [id, expectedParentId] of Object.entries(EXPECTED_PARENT_BY_ID)) {
    const object = get(id);
    const expectedParent = expectedParentId === null ? sceneRoot : get(expectedParentId);
    if (id === 'root') {
      if (object !== sceneRoot && object.parent !== sceneRoot) {
        throw new Error('Compass hero root must be the supplied scene root or its direct child.');
      }
    } else if (object.parent !== expectedParent) {
      throw new Error(`Compass hero node "${id}" must be parented to "${expectedParentId}".`);
    }
  }

  // Validate component type and pivot ownership only after the complete parent
  // graph has been checked, so a detached child reports the actual hierarchy
  // violation instead of a secondary empty-pivot symptom.
  for (const [id] of Object.entries(EXPECTED_PARENT_BY_ID)) {
    const object = get(id);
    if (GEOMETRY_COMPONENT_IDS.has(id)) {
      let hasRenderableMesh = false;
      object.traverse((child) => {
        if (child instanceof THREE.Mesh) hasRenderableMesh = true;
      });
      if (!hasRenderableMesh) {
        throw new Error(`Compass hero component "${id}" must contain at least one mesh.`);
      }
    }
    if (PIVOT_COMPONENT_IDS.has(id) && object.children.length === 0) {
      throw new Error(`Compass hero pivot "${id}" must own its driven component.`);
    }
  }

  sceneRoot.updateMatrixWorld(true);
  for (const object of [...components.values(), ...pivots.values()]) {
    if (object.matrixWorld.elements.some((value) => !Number.isFinite(value))) {
      throw new Error(`Compass hero node "${object.name}" has a non-finite world transform.`);
    }
  }

  return { root: get('root'), components, pivots };
}

type AccessorType = 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT2' | 'MAT3' | 'MAT4';

interface GlbAccessor {
  readonly bufferView?: number;
  readonly byteOffset?: number;
  readonly componentType: number;
  readonly count: number;
  readonly type: AccessorType;
  readonly normalized?: boolean;
  readonly sparse?: unknown;
}

interface GlbBufferView {
  readonly buffer: number;
  readonly byteOffset?: number;
  readonly byteLength: number;
  readonly byteStride?: number;
}

interface GlbDocument {
  readonly asset?: { readonly version?: string };
  readonly extensionsRequired?: readonly string[];
  readonly extensionsUsed?: readonly string[];
  readonly images?: readonly unknown[];
  readonly textures?: readonly unknown[];
  readonly scene?: number;
  readonly scenes?: readonly { readonly nodes?: readonly number[] }[];
  readonly nodes?: readonly {
    readonly name?: string;
    readonly mesh?: number;
    readonly children?: readonly number[];
    readonly matrix?: readonly number[];
    readonly translation?: readonly number[];
    readonly rotation?: readonly number[];
    readonly scale?: readonly number[];
  }[];
  readonly meshes?: readonly { readonly primitives?: readonly {
    readonly attributes: Readonly<Record<string, number>>;
    readonly indices?: number;
    readonly material?: number;
    readonly mode?: number;
  }[] }[];
  readonly accessors?: readonly GlbAccessor[];
  readonly bufferViews?: readonly GlbBufferView[];
  readonly materials?: readonly {
    readonly name?: string;
    readonly pbrMetallicRoughness?: {
      readonly baseColorFactor?: readonly number[];
      readonly metallicFactor?: number;
      readonly roughnessFactor?: number;
    };
    readonly alphaMode?: 'OPAQUE' | 'MASK' | 'BLEND';
    readonly alphaCutoff?: number;
    readonly doubleSided?: boolean;
  }[];
  readonly buffers?: readonly { readonly byteLength: number; readonly uri?: string }[];
}

function readGlbDocument(buffer: ArrayBuffer): { document: GlbDocument; binaryOffset: number; binaryLength: number } {
  if (buffer.byteLength < 28) throw new Error('Compass GLB is truncated.');
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Compass asset is not a GLB 2.0 container.');
  if (view.getUint32(4, true) !== 2) throw new Error('Compass GLB version must be 2.');
  if (view.getUint32(8, true) !== buffer.byteLength) throw new Error('Compass GLB declared length does not match the response.');

  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a) throw new Error('Compass GLB JSON chunk is missing.');
  const jsonBytes = new Uint8Array(buffer, 20, jsonLength);
  const document = JSON.parse(new TextDecoder().decode(jsonBytes)) as GlbDocument;
  const binaryHeader = 20 + jsonLength;
  if (binaryHeader + 8 > buffer.byteLength || view.getUint32(binaryHeader + 4, true) !== 0x004e4942) {
    throw new Error('Compass GLB binary chunk is missing.');
  }
  const binaryLength = view.getUint32(binaryHeader, true);
  const binaryOffset = binaryHeader + 8;
  if (binaryOffset + binaryLength > buffer.byteLength) throw new Error('Compass GLB binary chunk is truncated.');
  if (document.asset?.version !== '2.0') throw new Error('Compass asset must use glTF 2.0.');
  if (document.extensionsRequired?.length || document.extensionsUsed?.length) {
    throw new Error('Compass asset uses unsupported glTF extensions.');
  }
  if (document.images?.length || document.textures?.length) {
    throw new Error('Compass asset profile does not currently support texture images.');
  }
  if (document.buffers?.length !== 1 || document.buffers[0].uri) {
    throw new Error('Compass asset must use one embedded GLB binary buffer.');
  }
  if (document.buffers[0].byteLength > binaryLength) throw new Error('Compass GLB binary buffer is shorter than declared.');
  return { document, binaryOffset, binaryLength };
}

function accessorItemSize(type: AccessorType): number {
  const sizes: Record<AccessorType, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  return sizes[type];
}

function readAccessor(
  document: GlbDocument,
  binary: DataView,
  binaryOffset: number,
  accessorIndex: number,
): { values: Float32Array | Uint16Array | Uint32Array | Uint8Array | Int16Array | Int8Array; itemSize: number; normalized: boolean } {
  const accessor = document.accessors?.[accessorIndex];
  if (!accessor || accessor.sparse || accessor.bufferView === undefined) {
    throw new Error(`Compass GLB accessor ${accessorIndex} is missing or uses unsupported sparse data.`);
  }
  const bufferView = document.bufferViews?.[accessor.bufferView];
  if (!bufferView || bufferView.buffer !== 0) throw new Error(`Compass GLB accessor ${accessorIndex} references an invalid buffer view.`);
  const component = {
    5120: { bytes: 1, create: (length: number) => new Int8Array(length), read: (offset: number) => binary.getInt8(offset) },
    5121: { bytes: 1, create: (length: number) => new Uint8Array(length), read: (offset: number) => binary.getUint8(offset) },
    5122: { bytes: 2, create: (length: number) => new Int16Array(length), read: (offset: number) => binary.getInt16(offset, true) },
    5123: { bytes: 2, create: (length: number) => new Uint16Array(length), read: (offset: number) => binary.getUint16(offset, true) },
    5125: { bytes: 4, create: (length: number) => new Uint32Array(length), read: (offset: number) => binary.getUint32(offset, true) },
    5126: { bytes: 4, create: (length: number) => new Float32Array(length), read: (offset: number) => binary.getFloat32(offset, true) },
  }[accessor.componentType];
  if (!component) throw new Error(`Compass GLB accessor ${accessorIndex} uses an unsupported component type.`);
  const itemSize = accessorItemSize(accessor.type);
  const packedStride = itemSize * component.bytes;
  const stride = bufferView.byteStride ?? packedStride;
  if (stride < packedStride) throw new Error(`Compass GLB accessor ${accessorIndex} has an invalid byte stride.`);
  if (!Number.isInteger(accessor.count) || accessor.count <= 0) {
    throw new Error(`Compass GLB accessor ${accessorIndex} has an invalid element count.`);
  }
  const viewStart = binaryOffset + (bufferView.byteOffset ?? 0);
  if (viewStart < binaryOffset || viewStart + bufferView.byteLength > binaryOffset + (document.buffers?.[0]?.byteLength ?? 0)) {
    throw new Error(`Compass GLB buffer view ${accessor.bufferView} exceeds the embedded binary buffer.`);
  }
  const start = viewStart + (accessor.byteOffset ?? 0);
  const end = start + Math.max(0, accessor.count - 1) * stride + packedStride;
  if (start < viewStart || end > viewStart + bufferView.byteLength) {
    throw new Error(`Compass GLB accessor ${accessorIndex} exceeds its buffer view.`);
  }
  const values = component.create(accessor.count * itemSize);
  for (let item = 0; item < accessor.count; item += 1) {
    for (let componentIndex = 0; componentIndex < itemSize; componentIndex += 1) {
      values[item * itemSize + componentIndex] = component.read(start + item * stride + componentIndex * component.bytes);
    }
  }
  return { values, itemSize, normalized: accessor.normalized === true };
}

function createGlbMaterials(document: GlbDocument): THREE.Material[] {
  return (document.materials ?? []).map((definition) => {
    const pbr = definition.pbrMetallicRoughness;
    const color = pbr?.baseColorFactor ?? [1, 1, 1, 1];
    return new THREE.MeshStandardMaterial({
      name: definition.name ?? '',
      color: new THREE.Color(color[0] ?? 1, color[1] ?? 1, color[2] ?? 1),
      opacity: color[3] ?? 1,
      metalness: pbr?.metallicFactor ?? 1,
      roughness: pbr?.roughnessFactor ?? 1,
      transparent: definition.alphaMode === 'BLEND',
      alphaTest: definition.alphaMode === 'MASK' ? definition.alphaCutoff ?? 0.5 : 0,
      side: definition.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
  });
}

function createGlbGeometry(
  document: GlbDocument,
  binary: DataView,
  binaryOffset: number,
  primitive: NonNullable<NonNullable<GlbDocument['meshes']>[number]['primitives']>[number],
): THREE.BufferGeometry {
  if ((primitive.mode ?? 4) !== 4) throw new Error('Compass GLB supports triangle-list primitives only.');
  const geometry = new THREE.BufferGeometry();
  const attributeNames: Readonly<Record<string, string>> = {
    POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TANGENT: 'tangent',
  };
  for (const [sourceName, accessorIndex] of Object.entries(primitive.attributes)) {
    const targetName = attributeNames[sourceName];
    if (!targetName) throw new Error(`Compass GLB uses unsupported vertex attribute ${sourceName}.`);
    const attribute = readAccessor(document, binary, binaryOffset, accessorIndex);
    geometry.setAttribute(targetName, new THREE.BufferAttribute(attribute.values, attribute.itemSize, attribute.normalized));
  }
  if (!geometry.getAttribute('position')) throw new Error('Compass GLB primitive is missing POSITION data.');
  if (primitive.indices !== undefined) {
    const indexAccessor = document.accessors?.[primitive.indices];
    if (!indexAccessor || ![5121, 5123, 5125].includes(indexAccessor.componentType)) {
      throw new Error('Compass GLB indices must use an unsigned integer component type.');
    }
    const indices = readAccessor(document, binary, binaryOffset, primitive.indices);
    if (indices.itemSize !== 1) throw new Error('Compass GLB index accessor must be SCALAR.');
    geometry.setIndex(new THREE.BufferAttribute(indices.values, 1));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

/** Parses the constrained, project-authored GLB profile without pulling GLTFLoader into the initial Three.js vendor chunk. */
export function parseCompassHeroGlb(buffer: ArrayBuffer): CompassHeroAssetIndex {
  const { document, binaryOffset } = readGlbDocument(buffer);
  const sceneIndex = document.scene ?? 0;
  const sceneDefinition = document.scenes?.[sceneIndex];
  if (!sceneDefinition || !document.nodes || !document.meshes || !document.accessors || !document.bufferViews) {
    throw new Error('Compass GLB scene, nodes, meshes or accessors are missing.');
  }
  const binary = new DataView(buffer);
  const materials = createGlbMaterials(document);
  const meshes = document.meshes;

  const createNode = (nodeIndex: number, ancestry: ReadonlySet<number>): THREE.Group => {
    const definition = document.nodes?.[nodeIndex];
    if (!definition) throw new Error(`Compass GLB references missing node ${nodeIndex}.`);
    if (ancestry.has(nodeIndex)) throw new Error('Compass GLB node hierarchy contains a cycle.');
    const nextAncestry = new Set(ancestry);
    nextAncestry.add(nodeIndex);
    const object = new THREE.Group();
    object.name = definition.name ?? `node-${nodeIndex}`;
    if (definition.matrix) {
      const matrix = new THREE.Matrix4().fromArray([...definition.matrix]);
      matrix.decompose(object.position, object.quaternion, object.scale);
    } else {
      if (definition.translation) object.position.fromArray([...definition.translation]);
      if (definition.rotation) object.quaternion.fromArray([...definition.rotation]);
      if (definition.scale) object.scale.fromArray([...definition.scale]);
    }
    if (definition.mesh !== undefined) {
      const meshDefinition = meshes[definition.mesh];
      if (!meshDefinition?.primitives?.length) throw new Error(`Compass GLB node ${nodeIndex} references an empty mesh.`);
      meshDefinition.primitives.forEach((primitive) => {
        const material = primitive.material === undefined ? new THREE.MeshStandardMaterial() : materials[primitive.material];
        if (!material) throw new Error('Compass GLB primitive references a missing material.');
        const mesh = new THREE.Mesh(createGlbGeometry(document, binary, binaryOffset, primitive), material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        object.add(mesh);
      });
    }
    for (const childIndex of definition.children ?? []) object.add(createNode(childIndex, nextAncestry));
    return object;
  };

  const sceneRoot = new THREE.Group();
  sceneRoot.name = 'CompassHeroScene';
  for (const nodeIndex of sceneDefinition.nodes ?? []) sceneRoot.add(createNode(nodeIndex, new Set()));
  sceneRoot.updateMatrixWorld(true);
  return indexCompassHeroAsset(sceneRoot);
}

/** Loads the authored GLB on demand; GLTFLoader parity is covered by the production-asset integration test. */
export async function loadCompassHeroAsset(url: string): Promise<CompassHeroAssetIndex> {
  if (!url.trim()) throw new Error('Compass hero asset URL must not be empty.');
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) throw new Error(`Compass hero asset request failed with HTTP ${response.status}.`);
  return parseCompassHeroGlb(await response.arrayBuffer());
}
