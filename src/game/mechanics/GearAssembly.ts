import * as THREE from 'three';

/** A gear and its bearing share one mechanical frame. The bearing is fixed; the gear rotates around the local Y axis. */
export class GearAssembly {
  readonly root = new THREE.Group();
  readonly bearing: THREE.Mesh;
  readonly oilDrop: THREE.Mesh;
  gear: THREE.Mesh;
  readonly teeth: number;

  constructor(gear: THREE.Mesh, position: THREE.Vector3, bearingMaterial: THREE.Material, oilMaterial: THREE.Material, role: string, teeth: number) {
    this.root.position.copy(position);
    this.root.userData = { role: 'gearAssembly', gearRole: role };
    this.bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 24), bearingMaterial);
    this.bearing.position.y = 0.055;
    this.bearing.userData = { role: 'pivot', assemblyRole: role };
    this.bearing.castShadow = true;
    this.oilDrop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), oilMaterial);
    this.oilDrop.position.y = 0.115;
    this.oilDrop.scale.setScalar(0.01);
    this.gear = gear;
    this.teeth = teeth;
    this.gear.position.set(0, 0, 0);
    this.gear.userData = { ...this.gear.userData, role: 'gear', assemblyRole: role };
    this.gear.castShadow = true;
    this.root.add(this.bearing, this.oilDrop, this.gear);
  }

  rotate(delta: number): void { this.gear.rotation.y += delta; }

  installReplacement(source: THREE.Mesh): THREE.Mesh {
    this.gear.visible = false;
    const replacement = new THREE.Mesh(source.geometry.clone(), source.material);
    replacement.position.set(0, 0, 0);
    replacement.castShadow = true;
    replacement.userData = { role: 'gear', assemblyRole: this.root.userData.gearRole, replacement: true };
    this.root.add(replacement);
    this.gear = replacement;
    return replacement;
  }
}
