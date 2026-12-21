import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createWorkshopEnvironment } from '../src/render/WorkshopEnvironment.ts';

function disposeEnvironment(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse((object) => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    const assigned = Array.isArray(object.material) ? object.material : [object.material];
    assigned.forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

test('workshop batches repeated static props into a bounded number of draw calls', () => {
  const root = createWorkshopEnvironment(false);
  try {
    const renderableMeshes = root.children.filter((child) => child.isMesh);
    const instancedMeshes = renderableMeshes.filter((child) => child instanceof THREE.InstancedMesh);
    const totalInstances = instancedMeshes.reduce((sum, mesh) => sum + mesh.count, 0);

    assert.ok(instancedMeshes.length >= 20, `expected at least 20 instanced groups, received ${instancedMeshes.length}`);
    assert.ok(renderableMeshes.length <= 45, `expected at most 45 renderable objects, received ${renderableMeshes.length}`);
    assert.ok(totalInstances >= 110, `expected at least 110 static instances, received ${totalInstances}`);
    assert.ok(instancedMeshes.every((mesh) => mesh.instanceMatrix.usage === THREE.StaticDrawUsage));
  } finally {
    disposeEnvironment(root);
  }
});

test('constrained workshop disables environment shadow participation', () => {
  const root = createWorkshopEnvironment(true);
  try {
    const renderableMeshes = root.children.filter((child) => child.isMesh);
    assert.ok(renderableMeshes.length > 0);
    assert.ok(renderableMeshes.every((mesh) => !mesh.castShadow && !mesh.receiveShadow));
  } finally {
    disposeEnvironment(root);
  }
});
