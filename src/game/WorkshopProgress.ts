export interface WorkshopProgressSnapshot {
  readonly schemaVersion: 1;
  readonly orderNumber: number;
  readonly removedScrewIndices: readonly number[];
  readonly rustCleanPercent: number;
  readonly hasBrokenGearRemoved: boolean;
  readonly gearReplaced: boolean;
  readonly cleanedPivotIndices: readonly number[];
  readonly oiledPivotIndices: readonly number[];
  readonly cleanedRingIndices: readonly number[];
  readonly lubricatedRingIndices: readonly number[];
  readonly calibrated: boolean;
  readonly calibrationStep: number;
  readonly ringRotations: readonly number[];
  readonly ringCalibrated: readonly boolean[];
  readonly hydraulicValveStates: readonly number[];
  readonly isCertified: boolean;
  readonly restorationCertificationPassed: boolean;
}

export function isValidWorkshopProgressSnapshot(
  value: unknown,
  expectedOrderNumber: number,
  screwCount: number,
  pivotCount: number,
  ringCount = 3,
  hasCalibration = true,
  hasRegulator = true,
): value is WorkshopProgressSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const validIndices = (indices: unknown, limit: number): indices is number[] =>
    Array.isArray(indices)
    && indices.every((index) => Number.isInteger(index) && (index as number) >= 0 && (index as number) < limit)
    && new Set(indices).size === indices.length;
  const validNumbers = (values: unknown, max: number): values is number[] =>
    Array.isArray(values) && values.length <= max && values.every((entry) => typeof entry === 'number' && Number.isFinite(entry));
  return item.schemaVersion === 1
    && item.orderNumber === expectedOrderNumber
    && validIndices(item.removedScrewIndices, screwCount)
    && typeof item.rustCleanPercent === 'number' && Number.isFinite(item.rustCleanPercent)
    && item.rustCleanPercent >= 0 && item.rustCleanPercent <= 100
    && typeof item.hasBrokenGearRemoved === 'boolean'
    && typeof item.gearReplaced === 'boolean'
    && (!item.gearReplaced || item.hasBrokenGearRemoved)
    && validIndices(item.cleanedPivotIndices, pivotCount)
    && validIndices(item.oiledPivotIndices, pivotCount)
    && validIndices(item.cleanedRingIndices, ringCount)
    && validIndices(item.lubricatedRingIndices, ringCount)
    && typeof item.calibrated === 'boolean'
    // Instruments without a calibration mechanic are initialized as already calibrated.
    && (hasCalibration || item.calibrated === true)
    && Number.isInteger(item.calibrationStep) && (item.calibrationStep as number) >= 0 && (item.calibrationStep as number) <= 3
    && (hasRegulator || item.calibrationStep === 0)
    && validNumbers(item.ringRotations, 3)
    && item.ringRotations.every((angle) => Math.abs(angle) <= Math.PI * 8)
    && Array.isArray(item.ringCalibrated) && item.ringCalibrated.length <= 3 && item.ringCalibrated.every((entry) => typeof entry === 'boolean')
    && Array.isArray(item.hydraulicValveStates) && item.hydraulicValveStates.length <= 3
    && item.hydraulicValveStates.every((entry) => Number.isInteger(entry) && (entry as number) >= 0 && (entry as number) <= 3)
    && typeof item.isCertified === 'boolean'
    && typeof item.restorationCertificationPassed === 'boolean';
}
