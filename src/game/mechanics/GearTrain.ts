import { GearAssembly } from './GearAssembly';

/** Propagates angular velocity through a simple serial gear train. */
export class GearTrain {
  constructor(private readonly assemblies: GearAssembly[]) {}

  step(deltaSeconds: number, driverSpeed: number): void {
    if (this.assemblies.length === 0) return;
    const speeds: Array<number | undefined> = new Array(this.assemblies.length);
    speeds[0] = driverSpeed;

    for (let index = 0; index < this.assemblies.length - 1; index++) {
      const driver = this.assemblies[index];
      const driven = this.assemblies[index + 1];
      const speed = speeds[index];
      if (speed === undefined || !driver.gear.visible || !driven.gear.visible) continue;
      speeds[index + 1] = -speed * (driver.teeth / driven.teeth);
    }

    this.assemblies.forEach((assembly, index) => {
      const speed = speeds[index];
      if (speed !== undefined && assembly.gear.visible) assembly.rotate(speed * deltaSeconds);
    });
  }
}
