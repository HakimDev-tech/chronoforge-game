import { calculateGearTrainAngularSpeeds } from '../../domain/mechanics/GearTrainKinematics';
import { GearAssembly } from './GearAssembly';

/** Applies renderer-independent gear-train speeds to the mounted Three.js assemblies. */
export class GearTrainAnimator {
  constructor(private readonly assemblies: GearAssembly[]) {}

  step(deltaSeconds: number, driverSpeed: number): void {
    const speeds = calculateGearTrainAngularSpeeds(
      this.assemblies.map((assembly) => ({ teeth: assembly.teeth, visible: assembly.gear.visible })),
      driverSpeed,
    );
    this.assemblies.forEach((assembly, index) => {
      assembly.syncVisualState();
      const speed = speeds[index];
      if (speed !== undefined && assembly.gear.visible) assembly.rotate(speed * deltaSeconds);
    });
  }
}
