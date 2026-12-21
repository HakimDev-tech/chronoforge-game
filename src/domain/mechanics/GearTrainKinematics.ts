/** Renderer-independent gear-train kinematics. Positive input alternates direction at each mesh. */
export interface GearTrainMemberState {
  readonly teeth: number;
  readonly visible: boolean;
}

/**
 * Computes each gear's angular speed from the driver speed.
 * A hidden member breaks the serial train; downstream members remain inactive.
 */
export function calculateGearTrainAngularSpeeds(
  members: readonly GearTrainMemberState[],
  driverSpeed: number,
): Array<number | undefined> {
  const speeds: Array<number | undefined> = Array.from({ length: members.length }, () => undefined);
  if (members.length === 0) return speeds;
  speeds[0] = driverSpeed;

  for (let index = 0; index < members.length - 1; index += 1) {
    const driver = members[index];
    const driven = members[index + 1];
    const speed = speeds[index];
    if (speed === undefined || !driver.visible || !driven.visible) continue;
    speeds[index + 1] = -speed * (driver.teeth / driven.teeth);
  }
  return speeds;
}
