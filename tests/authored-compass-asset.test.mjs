import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../scripts/blender/create_authored_compass.py', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/blender-export-smoke.yml', import.meta.url), 'utf8');

test('authored compass scene preserves the exact production component and pivot contract', () => {
  for (const id of ['case', 'plate', 'needle']) {
    assert.ok(source.includes('join_component("' + id + '"'), 'missing authored component ' + id);
  }
  assert.match(source, /join_component\(f"gear-0\{index\}"/);
  for (const id of ['pivot-01', 'pivot-02', 'needle-pivot']) {
    assert.ok(source.includes('create_pivot("' + id + '"'), 'missing authored pivot ' + id);
  }
  assert.match(source, /cf_source.*original-authored/);
  assert.match(source, /cf_rights.*project-owned/);
});

test('authored compass validation is separate from synthetic exporter fixtures', () => {
  assert.match(workflow, /Author and export the real compass hero asset/);
  assert.match(workflow, /Validate authored compass against the production manifest/);
  assert.match(workflow, /chronoforge-authored-compass-validation/);
});
