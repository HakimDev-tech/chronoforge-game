import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, include: [], entries: [] },
  appType: 'custom',
});
const { GearAssembly } = await vite.ssrLoadModule('/src/render/mechanics/GearAssembly.ts');
const { GearTrainAnimator } = await vite.ssrLoadModule('/src/render/mechanics/GearTrainAnimator.ts');
const { calculateGearTrainAngularSpeeds } = await vite.ssrLoadModule('/src/domain/mechanics/GearTrainKinematics.ts');
after(async () => vite.close());

test('gear-train kinematics are renderer-independent and preserve serial tooth ratios', () => {
  assert.deepEqual(
    calculateGearTrainAngularSpeeds([
      { teeth: 12, visible: true },
      { teeth: 24, visible: true },
      { teeth: 8, visible: true },
    ], 2),
    [2, -1, 3],
  );
  assert.deepEqual(
    calculateGearTrainAngularSpeeds([
      { teeth: 12, visible: true },
      { teeth: 24, visible: false },
      { teeth: 8, visible: true },
    ], 2),
    [2, undefined, undefined],
  );
  assert.deepEqual(calculateGearTrainAngularSpeeds([], 2), []);
});

test('gear assemblies keep gears physically attached to their pivot frame', () => {
  const bearingMaterial = new THREE.MeshStandardMaterial({ color: '#aa3344' });
  const oilMaterial = new THREE.MeshStandardMaterial({ color: '#d9a441' });
  const gearMaterial = new THREE.MeshStandardMaterial({ color: '#b58a42' });
  const gear = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial);
  const assembly = new GearAssembly(gear, new THREE.Vector3(1, 0, 2), bearingMaterial, oilMaterial, 'regression', 12);

  assert.equal(gear.parent, assembly.root);
  assert.equal(assembly.bearing.parent, assembly.root);
  assert.deepEqual(assembly.root.position.toArray(), [1, 0, 2]);
  assembly.rotate(0.75);
  assert.equal(assembly.gear.rotation.y, 0.75);
});

test('replacement gear remains mounted and transmits the expected tooth ratio', () => {
  const bearingMaterial = new THREE.MeshStandardMaterial({ color: '#aa3344' });
  const oilMaterial = new THREE.MeshStandardMaterial({ color: '#d9a441' });
  const gearMaterial = new THREE.MeshStandardMaterial({ color: '#b58a42' });
  const makeAssembly = (role, teeth) => new GearAssembly(
    new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial),
    new THREE.Vector3(), bearingMaterial, oilMaterial, role, teeth,
  );
  const driver = makeAssembly('driver', 12);
  const driven = makeAssembly('driven', 24);
  const original = driven.gear;
  original.position.set(0.24, 0.08, -0.16);
  original.userData.assemblyLocalTransform = {
    position: original.position.toArray(),
    rotation: original.rotation.toArray(),
    scale: original.scale.toArray(),
  };
  const expectedLocalPosition = original.position.toArray();
  const tray = new THREE.Group();
  tray.add(original);
  const replacement = driven.installReplacement(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial), true);

  assert.equal(original.parent, tray);
  assert.equal(replacement.parent, driven.root);
  assert.deepEqual(replacement.position.toArray(), expectedLocalPosition);
  assert.equal(driven.gear, replacement);
  assert.deepEqual(replacement.position.toArray(), original.position.toArray());
  assert.deepEqual(replacement.rotation.toArray(), original.rotation.toArray());
  new GearTrainAnimator([driver, driven]).step(1, 2);
  assert.ok(Math.abs(driver.gear.rotation.y - 2) < 1e-9);
  assert.ok(Math.abs(driven.gear.rotation.y + 1) < 1e-9);
  assert.equal(replacement.parent, driven.root);
});


test('replacement can preserve the removed gear in the parts tray', () => {
  const bearingMaterial = new THREE.MeshStandardMaterial({ color: '#aa3344' });
  const oilMaterial = new THREE.MeshStandardMaterial({ color: '#d9a441' });
  const gearMaterial = new THREE.MeshStandardMaterial({ color: '#b58a42' });
  const assembly = new GearAssembly(
    new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial),
    new THREE.Vector3(), bearingMaterial, oilMaterial, 'replaceable', 12,
  );
  const partsTray = new THREE.Group();
  const removed = assembly.gear;
  partsTray.add(removed);
  const replacement = assembly.installReplacement(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial), true);
  assert.equal(removed.parent, partsTray);
  assert.equal(replacement.parent, assembly.root);
  assert.equal(assembly.gear, replacement);
});


test('authored gear visuals inherit the live gear frame and are safely removed on replacement', () => {
  const bearingMaterial = new THREE.MeshStandardMaterial({ color: '#aa3344' });
  const oilMaterial = new THREE.MeshStandardMaterial({ color: '#d9a441' });
  const gearMaterial = new THREE.MeshStandardMaterial({ color: '#b58a42' });
  const assembly = new GearAssembly(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial), new THREE.Vector3(), bearingMaterial, oilMaterial, 'replaceable', 12);
  const authored = new THREE.Group();
  const authoredMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8), new THREE.MeshStandardMaterial());
  authored.add(authoredMesh);
  const original = assembly.gear;
  const restore = assembly.mountAuthoredVisual(authored);
  assert.equal(authored.parent, original);
  assert.equal(original.material.colorWrite, false);
  assembly.rotate(0.75);
  assert.equal(authored.rotation.y, 0);
  assert.equal(original.rotation.y, 0.75);
  const replacement = assembly.installReplacement(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial), false);
  assert.equal(authored.parent, null);
  assert.equal(replacement.parent, assembly.root);
  assert.equal(replacement.material, gearMaterial);
  restore();
  assert.equal(replacement.parent, assembly.root);
});
