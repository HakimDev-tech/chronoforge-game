import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { indexCompassHeroAsset, parseCompassHeroGlb } from '../src/game/instruments/CompassHeroAssetAdapter.ts';
import { mountCompassHeroVisuals } from '../src/game/instruments/CompassHeroRuntimeMount.ts';
import { GearAssembly } from '../src/render/mechanics/GearAssembly.ts';

function createGearAssemblies() {
  return [
    new GearAssembly(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), new THREE.MeshStandardMaterial()), new THREE.Vector3(-0.66, 0.58, 0.38), new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial(), 'drive', 14),
    new GearAssembly(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), new THREE.MeshStandardMaterial()), new THREE.Vector3(0.32, 0.58, 0.42), new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial(), 'replaceable', 12),
  ];
}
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
  const gearAssemblies = createGearAssemblies();
  const proceduralNeedle = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  needlePivot.add(proceduralNeedle);

  const mount = mountCompassHeroVisuals(asset, { artifactRoot, caseHitTarget, dialHitTarget, needlePivot, gearAssemblies });
  assert.equal(mount.root.parent, artifactRoot);
  assert.equal(caseHitTarget.material.opacity, 0);
  assert.equal(dialHitTarget.material.opacity, 0);
  assert.equal(needlePivot.children.length, 2);
  assert.ok(gearAssemblies[0].root.getObjectByName('CF_RUNTIME_VISUAL__gear-01'));
  assert.ok(gearAssemblies[1].root.getObjectByName('CF_RUNTIME_VISUAL__gear-02'));
  assert.equal(gearAssemblies[0].gear.material.opacity, 0);
  assert.equal(proceduralNeedle.material.opacity, 0);
  assert.notEqual(mount.root.getObjectByName('CF_RUNTIME_VISUAL__case')?.parent, null);
  assert.equal(asset.components.get('case')?.parent?.name, 'CF_ROOT');
  mount.dispose();
  assert.equal(mount.root.parent, null);
  assert.equal(caseHitTarget.material, caseMaterial);
  assert.equal(dialHitTarget.material, dialMaterial);
  assert.equal(proceduralNeedle.material.opacity, 1);
  assert.equal(needlePivot.children.includes(proceduralNeedle), true);
  assert.equal(gearAssemblies[0].root.children.length, 3);
  assert.equal(gearAssemblies[0].gear.material.opacity, 1);
  mount.dispose();
});

test('authored compass runtime mount owns cloned geometry and is idempotently disposable', () => {
  const asset = createAsset();
  const artifactRoot = new THREE.Group();
  const caseHitTarget = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const dialHitTarget = new THREE.Mesh(new THREE.CircleGeometry(), new THREE.MeshBasicMaterial());
  const needlePivot = new THREE.Group();
  const gearAssemblies = createGearAssemblies();
  const mount = mountCompassHeroVisuals(asset, { artifactRoot, caseHitTarget, dialHitTarget, needlePivot, gearAssemblies });
  const mountedCase = mount.root.getObjectByName('CF_RUNTIME_VISUAL__case');
  const sourceCase = asset.components.get('case');
  assert.ok(mountedCase.geometry !== sourceCase.geometry);
  mount.dispose();
  mount.dispose();
  assert.equal(artifactRoot.children.length, 0);
});

test('authored gear visuals follow GearAssembly rotation, replacement and cleanup', () => {
  const asset = createAsset();
  const artifactRoot = new THREE.Group();
  const gearAssemblies = createGearAssemblies();
  const mount = mountCompassHeroVisuals(asset, {
    artifactRoot,
    caseHitTarget: new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
    dialHitTarget: new THREE.Mesh(new THREE.CircleGeometry(), new THREE.MeshBasicMaterial()),
    needlePivot: new THREE.Group(),
    gearAssemblies,
  });
  const visual = gearAssemblies[0].root.getObjectByName('CF_RUNTIME_VISUAL__gear-01');
  assert.ok(visual);
  gearAssemblies[0].setAuthoredVisualEnabled(false);
  assert.equal(visual.parent.visible, false);
  gearAssemblies[0].setAuthoredVisualEnabled(true);
  assert.equal(visual.parent.visible, true);
  gearAssemblies[0].rotate(0.4);
  assert.ok(Math.abs(visual.parent.rotation.y - gearAssemblies[0].gear.rotation.y) < 1e-8);
  const spare = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  gearAssemblies[0].installReplacement(spare, true);
  assert.equal(visual.parent.visible, false);
  gearAssemblies[0].setAuthoredVisualEnabled(true);
  assert.equal(visual.parent.visible, true);
  mount.dispose();
  assert.equal(gearAssemblies[0].gear.material.opacity, 1);
});
test('production compass GLB mounts its real grouped components on runtime-owned frames', async () => {
  const assetPath = fileURLToPath(new URL('../assets/compass/compass.glb', import.meta.url));
  const bytes = await readFile(assetPath);
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const asset = indexCompassHeroAsset(gltf.scene);
  const artifactRoot = new THREE.Group();
  const caseHitTarget = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const dialHitTarget = new THREE.Mesh(new THREE.CircleGeometry(), new THREE.MeshStandardMaterial());
  const needlePivot = new THREE.Group();
  const gearAssemblies = createGearAssemblies();
  const proceduralNeedle = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  needlePivot.add(proceduralNeedle);

  const mount = mountCompassHeroVisuals(asset, { artifactRoot, caseHitTarget, dialHitTarget, needlePivot, gearAssemblies });
  const caseVisual = mount.root.getObjectByName('CF_RUNTIME_VISUAL__case');
  const plateVisual = mount.root.getObjectByName('CF_RUNTIME_VISUAL__plate');
  const needleVisual = needlePivot.getObjectByName('CF_RUNTIME_VISUAL__needle');
  assert.ok(caseVisual);
  assert.ok(plateVisual);
  assert.ok(needleVisual);
  assert.ok(gearAssemblies[0].root.getObjectByName('CF_RUNTIME_VISUAL__gear-01'));
  assert.ok(gearAssemblies[1].root.getObjectByName('CF_RUNTIME_VISUAL__gear-02'));
  let authoredMeshCount = 0;
  mount.root.traverse((object) => { if ((object).isMesh) authoredMeshCount += 1; });
  needleVisual.traverse((object) => { if ((object).isMesh) authoredMeshCount += 1; });
  gearAssemblies.forEach((assembly, index) => assembly.root.getObjectByName(index === 0 ? 'CF_RUNTIME_VISUAL__gear-01' : 'CF_RUNTIME_VISUAL__gear-02')?.traverse((object) => { if ((object).isMesh) authoredMeshCount += 1; }));
  assert.ok(authoredMeshCount > 0);
  assert.equal(asset.components.get('needle')?.parent?.name, 'CF_PIVOT__needle-pivot');
  mount.dispose();
  assert.equal(artifactRoot.children.length, 0);
  assert.equal(needlePivot.children.includes(proceduralNeedle), true);
});

test('production GLB runtime parser preserves component IDs and authored pivot transforms', async () => {
  const assetPath = fileURLToPath(new URL('../assets/compass/compass.glb', import.meta.url));
  const bytes = await readFile(assetPath);
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const parsed = parseCompassHeroGlb(arrayBuffer);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const reference = indexCompassHeroAsset(gltf.scene);
  assert.deepEqual([...parsed.components.keys()].sort(), ['case', 'gear-01', 'gear-02', 'needle', 'plate', 'root']);
  assert.deepEqual([...parsed.pivots.keys()].sort(), ['needle-pivot', 'pivot-01', 'pivot-02']);
  for (const pivotId of parsed.pivots.keys()) {
    const actual = parsed.pivots.get(pivotId);
    const expected = reference.pivots.get(pivotId);
    assert.ok(actual.position.distanceTo(expected.position) < 1e-6, `pivot position mismatch: ${pivotId}`);
    assert.ok(actual.quaternion.angleTo(expected.quaternion) < 1e-6, `pivot rotation mismatch: ${pivotId}`);
    assert.ok(actual.scale.distanceTo(expected.scale) < 1e-6, `pivot scale mismatch: ${pivotId}`);
  }
  const meshCount = (object) => {
    let count = 0;
    object.traverse((child) => { if (child.isMesh) count += 1; });
    return count;
  };
  for (const componentId of parsed.components.keys()) {
    assert.equal(
      meshCount(parsed.components.get(componentId)),
      meshCount(reference.components.get(componentId)),
      `primitive count mismatch: ${componentId}`,
    );
  }
  assert.throws(() => parseCompassHeroGlb(new ArrayBuffer(8)), /truncated/);
});
