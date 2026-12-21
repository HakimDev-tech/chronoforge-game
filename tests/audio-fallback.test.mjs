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
  assert.doesNotThrow(() => foley.dispose());
});

test('disposing AudioFoley closes its context exactly once and prevents reinitialization', async () => {
  let createdContexts = 0;
  let closeCalls = 0;
  class FakeAudioContext {
    state = 'running';
    sampleRate = 8;
    constructor() { createdContexts += 1; }
    createBuffer(_channels, length) {
      return { getChannelData: () => new Float32Array(length) };
    }
    async close() {
      closeCalls += 1;
      this.state = 'closed';
    }
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: FakeAudioContext } });

  const foley = new AudioFoley();
  foley.unlock();
  assert.equal(createdContexts, 1);
  foley.dispose();
  await Promise.resolve();
  foley.dispose();
  foley.unlock();

  assert.equal(closeCalls, 1);
  assert.equal(createdContexts, 1);
  assert.equal(foley.isMuted(), false);
});
