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

/** Loads and validates the authored GLB on demand, keeping GLTFLoader out of the initial chunk. */
export async function loadCompassHeroAsset(url: string): Promise<CompassHeroAssetIndex> {
  if (!url.trim()) throw new Error('Compass hero asset URL must not be empty.');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(url);
  return indexCompassHeroAsset(gltf.scene);
}
