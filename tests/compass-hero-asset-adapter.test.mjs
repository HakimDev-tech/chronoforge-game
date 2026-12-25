import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { indexCompassHeroAsset } from '../src/game/instruments/CompassHeroAssetAdapter.ts';

function createValidCompassHierarchy() {
  const scene = new THREE.Group();
  const root = new THREE.Group();
  root.name = 'CF_ROOT';
  const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  caseMesh.name = 'CF_COMP__case';
  const plate = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  plate.name = 'CF_COMP__plate';
  scene.add(root);
  root.add(caseMesh);
  caseMesh.add(plate);

  for (const [pivotId, componentId] of [['pivot-01', 'gear-01'], ['pivot-02', 'gear-02'], ['needle-pivot', 'needle']]) {
    const pivot = new THREE.Group();
    pivot.name = `CF_PIVOT__${pivotId}`;
    const component = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    component.name = `CF_COMP__${componentId}`;
    plate.add(pivot);
    pivot.add(component);
  }
  return scene;
}

test('authored compass hierarchy indexes every stable component and pivot ID', () => {
  const index = indexCompassHeroAsset(createValidCompassHierarchy());
  assert.equal(index.root.name, 'CF_ROOT');
  assert.deepEqual([...index.components.keys()].sort(), ['case', 'gear-01', 'gear-02', 'needle', 'plate', 'root']);
  assert.deepEqual([...index.pivots.keys()].sort(), ['needle-pivot', 'pivot-01', 'pivot-02']);
});

test('authored compass hierarchy rejects missing stable components', () => {
  const root = createValidCompassHierarchy();
  const needle = root.getObjectByName('CF_COMP__needle');
  needle?.parent?.remove(needle);
  assert.throws(() => indexCompassHeroAsset(root), /Missing compass hero node "needle"/);
});

test('authored compass hierarchy rejects duplicate stable IDs', () => {
  const root = createValidCompassHierarchy();
  const duplicate = new THREE.Group();
  duplicate.name = 'CF_COMP__gear-01';
  root.add(duplicate);
  assert.throws(() => indexCompassHeroAsset(root), /Duplicate compass hero node ID "gear-01"/);
});

test('authored compass hierarchy rejects a gear detached from its stable pivot', () => {
  const root = createValidCompassHierarchy();
  const gear = root.getObjectByName('CF_COMP__gear-01');
  assert.ok(gear);
  root.add(gear);
  assert.throws(() => indexCompassHeroAsset(root), /must be parented to "pivot-01"/);
});

test('authored compass hierarchy rejects unknown prefixed IDs and wrong pivot prefixes', () => {
  const unknownRoot = createValidCompassHierarchy();
  const unknown = new THREE.Group();
  unknown.name = 'CF_COMP__gear-99';
  unknownRoot.add(unknown);
  assert.throws(() => indexCompassHeroAsset(unknownRoot), /Unknown compass hero node ID "gear-99"/);

  const wrongPrefixRoot = createValidCompassHierarchy();
  const pivot = wrongPrefixRoot.getObjectByName('CF_PIVOT__pivot-01');
  assert.ok(pivot);
  pivot.name = 'CF_COMP__pivot-01';
  assert.throws(() => indexCompassHeroAsset(wrongPrefixRoot), /uses the wrong node prefix/);
});


test('the production authored compass GLB loads through the runtime adapter', async () => {
  const assetPath = fileURLToPath(new URL('../assets/compass/compass.glb', import.meta.url));
  const bytes = await readFile(assetPath);
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const index = indexCompassHeroAsset(gltf.scene);

  assert.equal(index.root.name, 'CF_ROOT');
  assert.deepEqual([...index.components.keys()].sort(), ['case', 'gear-01', 'gear-02', 'needle', 'plate', 'root']);
  assert.deepEqual([...index.pivots.keys()].sort(), ['needle-pivot', 'pivot-01', 'pivot-02']);
});
