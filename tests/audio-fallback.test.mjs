import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioFoley } from '../src/core/AudioFoley.ts';

test('missing Web Audio API does not interrupt gameplay interactions', () => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
  const foley = new AudioFoley();
  assert.doesNotThrow(() => foley.unlock());
  assert.doesNotThrow(() => foley.playRatchetClick());
  assert.doesNotThrow(() => foley.playBrushScrub());
  assert.doesNotThrow(() => foley.playGearSnap());
  assert.doesNotThrow(() => foley.playOilDrop());
  assert.doesNotThrow(() => foley.playTick());
  assert.doesNotThrow(() => foley.playStampThud());
});
