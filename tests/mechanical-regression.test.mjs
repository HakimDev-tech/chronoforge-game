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
const { GearAssembly } = await vite.ssrLoadModule('/src/game/mechanics/GearAssembly.ts');
const { GearTrain } = await vite.ssrLoadModule('/src/game/mechanics/GearTrain.ts');
after(async () => vite.close());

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
  const replacement = driven.installReplacement(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), gearMaterial));

  assert.equal(original.parent, null);
  assert.equal(replacement.parent, driven.root);
  assert.equal(driven.gear, replacement);
  assert.deepEqual(replacement.position.toArray(), original.position.toArray());
  assert.deepEqual(replacement.rotation.toArray(), original.rotation.toArray());
  new GearTrain([driver, driven]).step(1, 2);
  assert.ok(Math.abs(driver.gear.rotation.y - 2) < 1e-9);
  assert.ok(Math.abs(driven.gear.rotation.y + 1) < 1e-9);
  assert.equal(replacement.parent, driven.root);
});
