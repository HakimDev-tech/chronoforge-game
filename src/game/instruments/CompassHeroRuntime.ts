import * as THREE from 'three';
import { loadCompassHeroAsset, type CompassHeroAssetIndex } from './CompassHeroAssetAdapter.ts';
import type { GearAssembly } from '../../render/mechanics/GearAssembly.ts';
import { mountCompassHeroVisuals, type CompassHeroRuntimeMount, type CompassHeroRuntimeTargets } from './CompassHeroRuntimeMount.ts';

export type CompassHeroRuntimeStatus = 'loading' | 'ready' | 'fallback';

export interface CompassHeroRuntime {
  mount(): void;
  unmount(): void;
  dispose(): void;
}

function disposeSourceAsset(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

/** Loads once, mounts onto persistent gameplay frames, and owns all authored GLB resources. */
export async function createCompassHeroRuntime(
  canvas: HTMLCanvasElement,
  getTargets: () => CompassHeroRuntimeTargets,
): Promise<CompassHeroRuntime | null> {
  const setStatus = (status: CompassHeroRuntimeStatus): void => {
    canvas.dataset.compassHeroAsset = status;
    if (status !== 'ready') canvas.dataset.compassHeroMounted = 'false';
    const labels = {
      loading: 'CHRONOFORGE workshop — loading authored compass',
      ready: 'CHRONOFORGE workshop — authored compass loaded',
      fallback: 'CHRONOFORGE workshop — procedural compass fallback',
    };
    canvas.setAttribute('aria-label', labels[status]);
  };
  setStatus('loading');
  let asset: CompassHeroAssetIndex;
  try {
    const url = new URL('../../../assets/compass/compass.glb', import.meta.url).href;
    asset = await loadCompassHeroAsset(url);
  } catch (error) {
    setStatus('fallback');
    console.warn('[CHRONOFORGE] Authored compass unavailable; procedural fallback remains active.', error);
    return null;
  }
  setStatus('ready');
  let mount: CompassHeroRuntimeMount | null = null;
  let disposed = false;

  return {
    mount() {
      if (disposed) throw new Error('Compass hero runtime has already been disposed.');
      mount?.dispose();
      mount = mountCompassHeroVisuals(asset, getTargets());
      canvas.dataset.compassHeroMounted = 'true';
    },
    unmount() {
      mount?.dispose();
      mount = null;
      canvas.dataset.compassHeroMounted = 'false';
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      mount?.dispose();
      mount = null;
      canvas.dataset.compassHeroMounted = 'false';
      disposeSourceAsset(asset.root);
    },
  };
}
