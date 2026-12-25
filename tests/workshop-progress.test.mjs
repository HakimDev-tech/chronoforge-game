import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidWorkshopProgressSnapshot } from '../src/game/WorkshopProgress.ts';

const valid = {
  schemaVersion: 1,
  orderNumber: 1,
  removedScrewIndices: [0, 2],
  rustCleanPercent: 42,
  hasBrokenGearRemoved: true,
  gearReplaced: false,
  cleanedPivotIndices: [],
  oiledPivotIndices: [0],
  cleanedRingIndices: [],
  lubricatedRingIndices: [],
  calibrated: false,
  calibrationStep: 2,
  ringRotations: [],
  ringCalibrated: [],
  hydraulicValveStates: [],
  isCertified: false,
  restorationCertificationPassed: false,
};

test('accepts a bounded, same-order partial workshop snapshot', () => {
  assert.equal(isValidWorkshopProgressSnapshot(valid, 1, 6, 4), true);
});

test('rejects a snapshot from a different commission', () => {
  assert.equal(isValidWorkshopProgressSnapshot(valid, 2, 6, 4), false);
});

test('rejects duplicate or out-of-range screw and pivot indexes', () => {
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, removedScrewIndices: [0, 0] }, 1, 6, 4), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, removedScrewIndices: [6] }, 1, 6, 4), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, oiledPivotIndices: [4] }, 1, 6, 4), false);
});

test('rejects impossible gear progression and out-of-range cleaning values', () => {
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, hasBrokenGearRemoved: false, gearReplaced: true }, 1, 6, 4), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, rustCleanPercent: 101 }, 1, 6, 4), false);
});

test('rejects malformed calibration state and non-finite transforms', () => {
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, calibrationStep: 4 }, 1, 6, 4), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, ringRotations: [Number.NaN] }, 1, 6, 4), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, hydraulicValveStates: [4] }, 1, 6, 4), false);
});

test('rejects calibration state unsupported by the instrument blueprint', () => {
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, calibrationStep: 2 }, 1, 6, 4, 0, false, false), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, calibrated: false }, 1, 6, 4, 0, false, false), false);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, calibrated: true, calibrationStep: 0 }, 1, 6, 4, 0, false, false), true);
  assert.equal(isValidWorkshopProgressSnapshot({ ...valid, calibrated: true, calibrationStep: 0 }, 1, 6, 4, 3, true, false), true);
});

test('accepts a completed compass restoration state with a replacement gear', () => {
  const completed = {
    ...valid,
    removedScrewIndices: [0, 1, 2, 3, 4, 5],
    rustCleanPercent: 100,
    hasBrokenGearRemoved: true,
    gearReplaced: true,
    cleanedPivotIndices: [0, 1, 2],
    oiledPivotIndices: [0, 1, 2],
    calibrated: true,
    calibrationStep: 3,
  };
  assert.equal(isValidWorkshopProgressSnapshot(completed, 1, 6, 3), true);
});
