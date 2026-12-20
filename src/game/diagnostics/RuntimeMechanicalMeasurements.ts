export type RuntimeRestorationStep =
  | 'compass-pivot'
  | 'compass-stability'
  | 'watch-transmission'
  | 'watch-rate'
  | 'astrolabe-runout'
  | 'astrolabe-freedom';

export interface RuntimeMechanicalFrame {
  readonly elapsedSeconds: number;
  readonly needleAngle: number;
  readonly primaryGearAngle: number;
  readonly ringOffsetX: number;
  readonly ringAngle: number;
}

export interface RuntimeMechanicalReading {
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly reference: string;
  readonly status: 'in-tolerance' | 'out-of-tolerance';
  readonly sampleCount: number;
  readonly durationSeconds: number;
  readonly source: 'runtime-scene-transform';
}

const MIN_SAMPLE_COUNT = 20;
const MIN_WINDOW_SECONDS = 1.5;
const NOMINAL_WATCH_SPEED_RAD_S = 0.55;

export function isRuntimeRestorationStep(stepId: string): stepId is RuntimeRestorationStep {
  return ['compass-pivot', 'compass-stability', 'watch-transmission', 'watch-rate', 'astrolabe-runout', 'astrolabe-freedom'].includes(stepId);
}

function peakToPeak(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}

function unwrapDelta(previous: number, current: number): number {
  return Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
}

function reading(
  label: string,
  value: number,
  unit: string,
  reference: string,
  passed: boolean,
  samples: readonly RuntimeMechanicalFrame[],
): RuntimeMechanicalReading {
  return {
    label,
    value: Number(value.toFixed(4)),
    unit,
    reference,
    status: passed ? 'in-tolerance' : 'out-of-tolerance',
    sampleCount: samples.length,
    durationSeconds: Number((samples[samples.length - 1].elapsedSeconds - samples[0].elapsedSeconds).toFixed(3)),
    source: 'runtime-scene-transform',
  };
}

/**
 * Evaluates values sampled from the live Three.js scene over a bounded time window.
 * These are observations of the game's deterministic runtime model, not physical sensors.
 */
export function measureRuntimeRestorationStep(
  stepId: RuntimeRestorationStep,
  samples: readonly RuntimeMechanicalFrame[],
): RuntimeMechanicalReading | null {
  if (samples.length < MIN_SAMPLE_COUNT) return null;
  if (samples.some((sample) =>
    !Number.isFinite(sample.elapsedSeconds)
    || !Number.isFinite(sample.needleAngle)
    || !Number.isFinite(sample.primaryGearAngle)
    || !Number.isFinite(sample.ringOffsetX)
    || !Number.isFinite(sample.ringAngle)
  )) return null;

  for (let index = 1; index < samples.length; index++) {
    if (samples[index].elapsedSeconds <= samples[index - 1].elapsedSeconds) return null;
  }

  const duration = samples[samples.length - 1].elapsedSeconds - samples[0].elapsedSeconds;
  if (duration < MIN_WINDOW_SECONDS) return null;

  switch (stepId) {
    case 'compass-pivot': {
      const travel = peakToPeak(samples.map((sample) => sample.needleAngle));
      return reading('Needle angular travel', travel, 'rad', '≥ 0.08 rad', travel >= 0.08, samples);
    }
    case 'compass-stability': {
      const wobble = peakToPeak(samples.map((sample) => sample.needleAngle));
      return reading('Needle angular excursion', wobble, 'rad', '≤ 0.12 rad', wobble <= 0.12, samples);
    }
    case 'watch-transmission': {
      let travel = 0;
      for (let index = 1; index < samples.length; index++) {
        travel += Math.abs(unwrapDelta(samples[index - 1].primaryGearAngle, samples[index].primaryGearAngle));
      }
      const speed = travel / duration;
      return reading('Observed primary gear speed', speed, 'rad/s', '≥ 1.40 rad/s', speed >= 1.4, samples);
    }
    case 'watch-rate': {
      let travel = 0;
      for (let index = 1; index < samples.length; index++) {
        travel += unwrapDelta(samples[index - 1].needleAngle, samples[index].needleAngle);
      }
      const speed = Math.abs(travel / duration);
      const deviation = ((speed / NOMINAL_WATCH_SPEED_RAD_S) - 1) * 86_400;
      return reading('Observed rate deviation', deviation, 's/day', '≤ ±5 s/day', Math.abs(deviation) <= 5, samples);
    }
    case 'astrolabe-runout': {
      const runoutMm = peakToPeak(samples.map((sample) => sample.ringOffsetX)) * 50;
      return reading('Observed ring radial runout', runoutMm, 'mm', '≤ 0.05 mm', runoutMm <= 0.05, samples);
    }
    case 'astrolabe-freedom': {
      let movingFrames = 0;
      for (let index = 1; index < samples.length; index++) {
        const delta = Math.abs(unwrapDelta(samples[index - 1].ringAngle, samples[index].ringAngle));
        const elapsed = samples[index].elapsedSeconds - samples[index - 1].elapsedSeconds;
        if (delta / elapsed >= 0.1) movingFrames += 1;
      }
      const continuity = (movingFrames / (samples.length - 1)) * 100;
      return reading('Ring motion continuity', continuity, '%', '≥ 90 %', continuity >= 90, samples);
    }
  }
}

/**
 * Computes the compass needle transform used by both normal diagnostic motion
 * and the controlled final-test probes. Keeping this pure makes the probe
 * behavior independently testable and prevents presentation code from
 * silently replacing the measured transform.
 */
export function getCompassRuntimeNeedleAngle(
  elapsedSeconds: number,
  needleDamping: number,
  needleWobbleRadians: number,
  testStep?: RuntimeRestorationStep,
): number {
  const wobble = Math.sin(elapsedSeconds * 5.2) * needleWobbleRadians;
  if (testStep === 'compass-pivot') {
    return 0.8 + Math.sin(elapsedSeconds * 2.4) * needleDamping * 0.1 + wobble;
  }
  if (testStep === 'compass-stability') {
    return 0.8 + Math.sin(elapsedSeconds * 2.4) * 0.02 + wobble;
  }
  return 0.8 + Math.sin(elapsedSeconds * 0.7) * (needleDamping * 0.03) + wobble;
}
