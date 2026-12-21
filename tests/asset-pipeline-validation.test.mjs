import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const validatorPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../scripts/validate-asset-manifest.mjs');

function createGlb(jsonText = JSON.stringify({ asset: { version: '2.0' } })) {
  const json = Buffer.from(jsonText, 'utf8');
  const chunkLength = Math.ceil(json.length / 4) * 4;
  const glb = Buffer.alloc(20 + chunkLength, 0x20);
  glb.write('glTF', 0, 'ascii');
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(glb.length, 8);
  glb.writeUInt32LE(chunkLength, 12);
  glb.writeUInt32LE(0x4e4f534a, 16);
  json.copy(glb, 20);
  return glb;
}

function createFixture(overrides = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'chronoforge-assets-'));
  const assetsDir = path.join(root, 'assets');
  mkdirSync(assetsDir, { recursive: true });
  const glb = overrides.glb ?? createGlb();
  writeFileSync(path.join(assetsDir, 'compass.glb'), glb);

  const metadata = {
    assetId: 'compass',
    blenderVersion: '4.3.0',
    source: 'original-authored',
    rights: 'project-owned',
    componentIds: ['root', 'case', 'pivot-01', 'gear-01'],
    pivotIds: ['pivot-01'],
    triangleCount: 1200,
    materialCount: 3,
    textureMaxDimension: 1024,
    textureBytes: 4096,
    fileBytes: glb.length,
    ...overrides.metadata,
  };
  writeFileSync(path.join(assetsDir, 'compass.asset.json'), JSON.stringify(metadata, null, 2));

  const manifest = {
    schemaVersion: 1,
    defaultBudget: {
      maxFileBytes: 1024,
      maxTriangles: 60000,
      maxMaterials: 8,
      maxTextureDimension: 2048,
      maxTextureBytes: 25165824,
    },
    assets: [{
      assetId: 'compass',
      displayName: 'Mechanical compass',
      status: 'authored',
      glb: 'assets/compass.glb',
      metadataFile: 'assets/compass.asset.json',
      expectedComponentIds: ['root', 'case', 'pivot-01', 'gear-01'],
      expectedPivotIds: ['pivot-01'],
      provenance: {
        source: 'original-authored',
        creator: 'HK Labs / CHRONOFORGE',
        rightsStatus: 'project-owned',
      },
      ...overrides.asset,
    }],
  };
  writeFileSync(path.join(assetsDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return { root, assetsDir, metadata };
}

function validate(root) {
  return spawnSync(process.execPath, [validatorPath], { cwd: root, encoding: 'utf8' });
}

test('asset validator accepts metadata matching the manifest contract', () => {
  const fixture = createFixture();
  try {
    const result = validate(fixture.root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /1 exported/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator rejects malformed GLB binary containers', () => {
  const fixture = createFixture({ glb: createGlb('not valid JSON') });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /not a valid GLB 2.0 container/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator rejects duplicate or malformed component IDs', () => {
  for (const componentIds of [['case', 'case'], ['Case', 'gear-01'], []]) {
    const fixture = createFixture({ metadata: { componentIds } });
    try {
      const result = validate(fixture.root);
      assert.notEqual(result.status, 0, JSON.stringify(componentIds));
      assert.match(result.stderr, /componentIds/);
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  }
});

test('asset validator requires exact component parity with the manifest', () => {
  const fixture = createFixture({ metadata: { componentIds: ['case', 'gear-01', 'unregistered-wheel'] } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /exported component ids must exactly match the manifest contract/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator requires expected pivots to be components', () => {
  const fixture = createFixture({ asset: { expectedComponentIds: ['root', 'case', 'gear-01'] } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /every expected pivot id must also be declared as a component id/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator rejects malformed expected component contracts', () => {
  const fixture = createFixture({ asset: { expectedComponentIds: ['Case', 'Case'] } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /expectedComponentIds must contain unique canonical stable IDs/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator requires exact pivot parity with the manifest', () => {
  const fixture = createFixture({ metadata: { pivotIds: ['pivot-01', 'unexpected-pivot'] } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /exactly match the manifest contract/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator rejects provenance and rights metadata drift', () => {
  const fixture = createFixture({ metadata: { source: 'external-download', rights: 'unknown' } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /source does not match/);
    assert.match(result.stderr, /rights do not match/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('asset validator rejects stale exported file-size metadata', () => {
  const fixture = createFixture({ metadata: { fileBytes: 1 } });
  try {
    const result = validate(fixture.root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /fileBytes does not match/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});
