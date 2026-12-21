import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sceneSource = await readFile(new URL('../src/game/ChronoforgeScene.ts', import.meta.url), 'utf8');
const disposeStart = sceneSource.indexOf('public dispose(): void');
assert.notEqual(disposeStart, -1, 'ChronoforgeScene must expose deterministic disposal');
const disposeBody = sceneSource.slice(disposeStart, sceneSource.indexOf('\n  }\n}', disposeStart));

test('scene disposal releases InstancedMesh instance buffers before shared geometry', () => {
  assert.match(disposeBody, /if \(this\.isDisposed\) return;/);
  assert.match(disposeBody, /this\.scene\.traverse\(/);
  assert.match(disposeBody, /if \(!mesh\.isMesh\) return;/);
  assert.match(disposeBody, /if \(\(mesh as THREE\.InstancedMesh\)\.isInstancedMesh\) \(mesh as THREE\.InstancedMesh\)\.dispose\(\);/);
  assert.match(disposeBody, /geometries\.forEach\(\(geometry\) => geometry\.dispose\(\)\);/);
  assert.match(disposeBody, /materials\.forEach\(\(material\) => material\.dispose\(\)\);/);
  assert.match(disposeBody, /textures\.forEach\(\(texture\) => texture\.dispose\(\)\);/);
});

test('scene disposal releases renderer, observers, listeners and canvas', () => {
  assert.match(disposeBody, /cancelAnimationFrame\(this\.rafId\)/);
  assert.match(disposeBody, /this\.resizeObserver\?\.disconnect\(\)/);
  assert.match(disposeBody, /removeEventListener\(/);
  assert.match(disposeBody, /this\.renderer\.dispose\(\)/);
  assert.match(disposeBody, /this\.container\.removeChild\(this\.renderer\.domElement\)/);
});
