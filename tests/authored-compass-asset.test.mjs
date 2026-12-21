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
  assert.match(source, /origin_set\(type="ORIGIN_CURSOR"\)/);
  assert.match(source, /create_pivot\(pivot_id,/);
  assert.match(source, /create_pivot\("needle-pivot"/);
  assert.match(source, /range\(60\)/);
  assert.match(source, /add_text_marker\(plate_parts, label/);
  assert.match(source, /"N", \(0, -0\.615, 0\.505\)/);
  assert.match(source, /"E", \(-0\.615, 0, 0\.505\)/);
  assert.match(source, /"North needle".*\(0, -0\.27, 0\)/);
  assert.match(source, /cf_source.*original-authored/);
  assert.match(source, /cf_rights.*project-owned/);
});

test('authored compass validation is separate from synthetic exporter fixtures', () => {
  assert.match(workflow, /Author and export the real compass hero asset/);
  assert.match(workflow, /Validate authored compass against the production manifest/);
  assert.match(workflow, /chronoforge-authored-compass-validation/);
});
