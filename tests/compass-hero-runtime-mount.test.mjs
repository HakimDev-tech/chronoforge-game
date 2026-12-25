import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { indexCompassHeroAsset } from '../src/game/instruments/CompassHeroAssetAdapter.ts';
import { mountCompassHeroVisuals } from '../src/game/instruments/CompassHeroRuntimeMount.ts';

function createAsset() {
  const scene = new THREE.Group();
  const root = new THREE.Group();
  root.name = 'CF_ROOT';
  scene.add(root);
  const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 2), new THREE.MeshStandardMaterial());
  caseMesh.name = 'CF_COMP__case';
  root.add(caseMesh);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 24), new THREE.MeshStandardMaterial());
  plate.name = 'CF_COMP__plate';
  caseMesh.add(plate);
  for (const [pivotId, componentId] of [['pivot-01', 'gear-01'], ['pivot-02', 'gear-02'], ['needle-pivot', 'needle']]) {
    const pivot = new THREE.Group();
    pivot.name = `CF_PIVOT__${pivotId}`;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.6), new THREE.MeshStandardMaterial());
    mesh.name = `CF_COMP__${componentId}`;
    pivot.add(mesh);
    plate.add(pivot);
  }
  return indexCompassHeroAsset(scene);
}

test('authored compass visuals mount on persistent runtime frames without replacing hit targets', () => {
  const asset = createAsset();
  const artifactRoot = new THREE.Group();
  const caseMaterial = new THREE.MeshStandardMaterial();
  const dialMaterial = new THREE.MeshStandardMaterial();
  const caseHitTarget = new THREE.Mesh(new THREE.BoxGeometry(), caseMaterial);
  const dialHitTarget = new THREE.Mesh(new THREE.CircleGeometry(), dialMaterial);
  const needlePivot = new THREE.Group();
  const proceduralNeedle = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  needlePivot.add(proceduralNeedle);

  const mount = mountCompassHeroVisuals(asset, { artifactRoot, caseHitTarget, dialHitTarget, needlePivot });
  assert.equal(mount.root.parent, artifactRoot);
  assert.equal(caseHitTarget.material.opacity, 0);
  assert.equal(dialHitTarget.material.opacity, 0);
  assert.equal(needlePivot.children.length, 2);
  assert.equal(proceduralNeedle.material.opacity, 0);
  assert.notEqual(mount.root.getObjectByName('CF_RUNTIME_VISUAL__case')?.parent, null);
  assert.equal(asset.components.get('case')?.parent?.name, 'CF_ROOT');
  mount.dispose();
  assert.equal(mount.root.parent, null);
  assert.equal(caseHitTarget.material, caseMaterial);
  assert.equal(dialHitTarget.material, dialMaterial);
  assert.equal(proceduralNeedle.material.opacity, 1);
  assert.equal(needlePivot.children.includes(proceduralNeedle), true);
  mount.dispose();
});

test('authored compass runtime mount owns cloned geometry and is idempotently disposable', () => {
  const asset = createAsset();
  const artifactRoot = new THREE.Group();
  const caseHitTarget = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const dialHitTarget = new THREE.Mesh(new THREE.CircleGeometry(), new THREE.MeshBasicMaterial());
  const needlePivot = new THREE.Group();
  const mount = mountCompassHeroVisuals(asset, { artifactRoot, caseHitTarget, dialHitTarget, needlePivot });
  const mountedCase = mount.root.getObjectByName('CF_RUNTIME_VISUAL__case') as THREE.Mesh;
  const sourceCase = asset.components.get('case') as THREE.Mesh;
  assert.ok(mountedCase.geometry !== sourceCase.geometry);
  mount.dispose();
  mount.dispose();
  assert.equal(artifactRoot.children.length, 0);
});
