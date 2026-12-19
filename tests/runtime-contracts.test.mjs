import test from 'node:test';
import assert from 'node:assert/strict';
import { PointerSession } from '../src/core/PointerSession.ts';
import { BrushStrokeSampler } from '../src/core/BrushStrokeSampler.ts';
import { Vector2 } from 'three';
import { clampFrameDelta, MAX_FRAME_DELTA_SECONDS } from '../src/core/FrameTiming.ts';

test('pointer session rejects secondary pointers and ends only for its owner', () => {
  const session = new PointerSession();
  assert.equal(session.begin(11), true);
  assert.equal(session.begin(12), false);
  assert.equal(session.matches(12), false);
  assert.equal(session.finish(12), false);
  assert.equal(session.activePointerId, 11);
  assert.equal(session.finish(11), true);
  assert.equal(session.activePointerId, null);
});

test('pointer cancellation clears the active pointer deterministically', () => {
  const session = new PointerSession();
  session.begin(4);
  assert.equal(session.cancel(), 4);
  assert.equal(session.activePointerId, null);
  assert.equal(session.cancel(), null);
});

test('frame delta is finite, non-negative and bounded after suspension', () => {
  assert.equal(clampFrameDelta(0.016), 0.016);
  assert.equal(clampFrameDelta(2.5), MAX_FRAME_DELTA_SECONDS);
  assert.equal(clampFrameDelta(-1), 0);
  assert.equal(clampFrameDelta(Number.NaN), 0);
  assert.equal(clampFrameDelta(Number.POSITIVE_INFINITY), 0);
});

test('brush samples remain continuous on the surface and never bridge a broken contact', () => {
  const stroke = new BrushStrokeSampler(0.1);
  const first = stroke.sample(new Vector2(0, 0));
  assert.equal(first.length, 1);
  const continuous = stroke.sample(new Vector2(0.35, 0));
  assert.ok(continuous.length >= 4);
  assert.deepEqual(continuous[0].toArray(), [0, 0]);
  assert.deepEqual(continuous.at(-1).toArray(), [0.35, 0]);
  stroke.reset();
  const resumed = stroke.sample(new Vector2(0.9, 0.9));
  assert.equal(resumed.length, 1);
  assert.deepEqual(resumed[0].toArray(), [0.9, 0.9]);
});

test('brush sampler rejects invalid interpolation spacing', () => {
  assert.throws(() => new BrushStrokeSampler(0), RangeError);
  assert.throws(() => new BrushStrokeSampler(Number.NaN), RangeError);
});


test('responsive camera framing preserves horizontal coverage in portrait and landscape', async () => {
  const { getViewportFraming } = await import('../src/game/ViewportFraming.ts');
  const portrait = getViewportFraming(390, 844);
  const landscape = getViewportFraming(844, 475);
  assert.ok(portrait.verticalFov > landscape.verticalFov);
  assert.ok(Math.abs(portrait.horizontalFov - landscape.horizontalFov) < 0.01);
  assert.ok(portrait.pointerPanScale < landscape.pointerPanScale);
  assert.equal(portrait.aspect, 390 / 844);
});
