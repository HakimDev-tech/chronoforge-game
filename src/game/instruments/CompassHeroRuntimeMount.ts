import * as THREE from 'three';
import type { CompassHeroAssetIndex } from './CompassHeroAssetAdapter.ts';

export interface CompassHeroRuntimeTargets {
  readonly artifactRoot: THREE.Group;
  readonly caseHitTarget: THREE.Mesh;
  readonly dialHitTarget: THREE.Mesh;
  readonly needlePivot: THREE.Group;
}

export interface CompassHeroRuntimeMount {
  readonly root: THREE.Group;
  dispose(): void;
}

function cloneOwnedMaterials(source: THREE.Object3D): THREE.Object3D {
  const clone = source.clone(true);
  clone.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry = mesh.geometry.clone();
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((material) => material.clone())
      : mesh.material.clone();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { ...mesh.userData, authoredCompassVisual: true };
  });
  return clone;
}

function cloneInFrame(source: THREE.Object3D, frame: THREE.Object3D): THREE.Object3D {
  frame.updateWorldMatrix(true, true);
  source.updateWorldMatrix(true, false);
  const relativeMatrix = frame.matrixWorld.clone().invert().multiply(source.matrixWorld);
  const clone = cloneOwnedMaterials(source);
  clone.matrixAutoUpdate = false;
  clone.matrix.copy(relativeMatrix);
  clone.matrix.decompose(clone.position, clone.quaternion, clone.scale);
  clone.matrixAutoUpdate = true;
  clone.updateMatrix();
  return clone;
}

function setInvisibleHitMaterial(target: THREE.Mesh): () => void {
  const previous = target.material;
  const invisible = Array.isArray(previous)
    ? previous.map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false }))
    : new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false });
  target.material = invisible;
  return () => {
    for (const material of Array.isArray(invisible) ? invisible : [invisible]) material.dispose();
    target.material = previous;
  };
}

function disposeOwnedTree(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
  });
}

function hideExistingChildren(root: THREE.Group): () => void {
  const restore: Array<() => void> = [];
  root.children.forEach((child) => {
    child.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      restore.push(setInvisibleHitMaterial(mesh));
    });
  });
  return () => restore.reverse().forEach((restoreMaterial) => restoreMaterial());
}

/**
 * Mounts authored compass case, dial plate and needle visuals onto persistent
 * runtime-owned frames. Gameplay hit targets and the needle pivot remain the
 * existing scene objects; GLTF Object3D instances never become domain state.
 */
export function mountCompassHeroVisuals(
  asset: CompassHeroAssetIndex,
  targets: CompassHeroRuntimeTargets,
): CompassHeroRuntimeMount {
  const caseSource = asset.components.get('case');
  const plateSource = asset.components.get('plate');
  const needleSource = asset.components.get('needle');
  const needlePivotSource = asset.pivots.get('needle-pivot');
  if (!caseSource || !plateSource || !needleSource || !needlePivotSource) {
    throw new Error('Compass hero asset is missing a required visual component.');
  }

  const root = new THREE.Group();
  root.name = 'CF_RUNTIME_AUTHORED_VISUALS';
  root.userData = { source: 'assets/compass/compass.glb', transformOwner: 'runtime-frames' };

  const caseVisual = cloneInFrame(caseSource, asset.root);
  caseVisual.name = 'CF_RUNTIME_VISUAL__case';
  caseVisual.scale.multiplyScalar(1.72);
  caseVisual.userData = { ...caseVisual.userData, componentId: 'case' };
  root.add(caseVisual);

  const plateVisual = cloneInFrame(plateSource, asset.root);
  plateVisual.name = 'CF_RUNTIME_VISUAL__plate';
  plateVisual.scale.multiplyScalar(1.72);
  plateVisual.position.y -= 0.27;
  plateVisual.userData = { ...plateVisual.userData, componentId: 'plate' };
  root.add(plateVisual);

  const needleVisual = cloneInFrame(needleSource, needlePivotSource);
  needleVisual.name = 'CF_RUNTIME_VISUAL__needle';
  needleVisual.scale.multiplyScalar(1.35);
  needleVisual.userData = { ...needleVisual.userData, componentId: 'needle' };

  const restoreNeedle = hideExistingChildren(targets.needlePivot);
  targets.needlePivot.add(needleVisual);

  const restoreCase = setInvisibleHitMaterial(targets.caseHitTarget);
  const restoreDial = setInvisibleHitMaterial(targets.dialHitTarget);
  targets.artifactRoot.add(root);
  targets.artifactRoot.updateMatrixWorld(true);

  let disposed = false;
  return {
    root,
    dispose() {
      if (disposed) return;
      disposed = true;
      targets.artifactRoot.remove(root);
      disposeOwnedTree(root);
      targets.needlePivot.remove(needleVisual);
      disposeOwnedTree(needleVisual);
      restoreNeedle();
      restoreCase();
      restoreDial();
    },
  };
}
