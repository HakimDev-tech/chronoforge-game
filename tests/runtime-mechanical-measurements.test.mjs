import test from 'node:test';
import assert from 'node:assert/strict';
import { measureRuntimeRestorationStep } from '../src/game/diagnostics/RuntimeMechanicalMeasurements.ts';

function frames(count, duration, project) {
  return Array.from({ length: count }, (_, index) => {
    const elapsedSeconds = (index / (count - 1)) * duration;
    return { elapsedSeconds, needleAngle: 0, primaryGearAngle: 0, ringOffsetX: 0, ringAngle: 0, ...project(elapsedSeconds, index) };
  });
}

test('runtime measurements reject insufficient, short, non-monotonic and non-finite windows', () => {
  assert.equal(measureRuntimeRestorationStep('compass-pivot', frames(10, 2, () => ({}))), null);
  assert.equal(measureRuntimeRestorationStep('compass-pivot', frames(20, 1, () => ({}))), null);
  const repeated = frames(20, 2, () => ({}));
  repeated[10] = { ...repeated[10], elapsedSeconds: repeated[9].elapsedSeconds };
  assert.equal(measureRuntimeRestorationStep('compass-pivot', repeated), null);
  const invalid = frames(20, 2, () => ({}));
  invalid[5] = { ...invalid[5], needleAngle: Number.NaN };
  assert.equal(measureRuntimeRestorationStep('compass-pivot', invalid), null);
});

test('compass pivot travel and needle excursion are derived from observed angles', () => {
  const stable = frames(61, 2, (time) => ({ needleAngle: Math.sin(time * 5) * 0.05 }));
  assert.equal(measureRuntimeRestorationStep('compass-pivot', stable)?.status, 'in-tolerance');
  const unstable = frames(61, 2, (time) => ({ needleAngle: Math.sin(time * 5) * 0.11 }));
  assert.equal(measureRuntimeRestorationStep('compass-stability', unstable)?.status, 'out-of-tolerance');
});

test('watch transmission and rate are calculated from observed gear and needle motion', () => {
  const transmission = frames(61, 2, (time) => ({ primaryGearAngle: time * 1.55 }));
  const transmissionReading = measureRuntimeRestorationStep('watch-transmission', transmission);
  assert.equal(transmissionReading?.status, 'in-tolerance');
  assert.ok(Math.abs((transmissionReading?.value ?? 0) - 1.55) < 0.01);

  const accurate = frames(61, 2, (time) => ({ needleAngle: -time * 0.55 * (1 + 2.4 / 86_400) }));
  const rateReading = measureRuntimeRestorationStep('watch-rate', accurate);
  assert.equal(rateReading?.status, 'in-tolerance');
  assert.ok(Math.abs((rateReading?.value ?? 0) - 2.4) < 0.1);

  const worn = frames(61, 2, (time) => ({ primaryGearAngle: time * 0.899 }));
  assert.equal(measureRuntimeRestorationStep('watch-transmission', worn)?.status, 'out-of-tolerance');
});

test('astrolabe runout and ring freedom use observed positions and angular continuity', () => {
  const aligned = frames(61, 2, (time) => ({
    ringOffsetX: Math.sin(time * 2) * 0.0002,
    ringAngle: time * 0.16,
  }));
  assert.equal(measureRuntimeRestorationStep('astrolabe-runout', aligned)?.status, 'in-tolerance');
  assert.equal(measureRuntimeRestorationStep('astrolabe-freedom', aligned)?.status, 'in-tolerance');

  const eccentric = frames(61, 2, (time) => ({
    ringOffsetX: Math.sin(time * 2) * 0.0042,
    ringAngle: time * 0.16,
  }));
  assert.equal(measureRuntimeRestorationStep('astrolabe-runout', eccentric)?.status, 'out-of-tolerance');

  const binding = frames(61, 2, (time) => ({
    ringAngle: time < 1 ? time * 0.16 : 0.16,
  }));
  assert.equal(measureRuntimeRestorationStep('astrolabe-freedom', binding)?.status, 'out-of-tolerance');
});
