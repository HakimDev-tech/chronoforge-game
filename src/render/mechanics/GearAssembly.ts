import * as THREE from 'three';

/** A gear and its bearing share one mechanical frame. The bearing is fixed; the gear rotates around the local Y axis. */
export class GearAssembly {
  readonly root = new THREE.Group();
  readonly bearing: THREE.Mesh;
  readonly oilDrop: THREE.Mesh;
  gear: THREE.Mesh;
  readonly teeth: number;
  private authoredVisualFrame: THREE.Group | null = null;
  private authoredVisualEnabled = true;
  private readonly hiddenMaterials = new Map<THREE.Mesh, { original: THREE.Material | THREE.Material[]; hidden: THREE.Material[] }>();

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

  private hideGearMesh(mesh: THREE.Mesh): void {
    const original = mesh.material;
    const hidden = (Array.isArray(original) ? original : [original]).map((material) => {
      const clone = material.clone();
      clone.transparent = true;
      clone.opacity = 0;
      clone.colorWrite = false;
      clone.depthWrite = false;
      return clone;
    });
    mesh.material = Array.isArray(original) ? hidden : hidden[0];
    this.hiddenMaterials.set(mesh, { original, hidden });
  }

  private releaseHiddenGearMesh(mesh: THREE.Mesh, restore: boolean): void {
    const record = this.hiddenMaterials.get(mesh);
    if (!record) return;
    if (restore) mesh.material = record.original;
    record.hidden.forEach((material) => material.dispose());
    this.hiddenMaterials.delete(mesh);
  }

  /** Adds authored geometry as a sibling of the hidden procedural mesh while retaining the same animated gear frame. */
  setAuthoredVisual(visual: THREE.Object3D): () => void {
    if (this.authoredVisualFrame) throw new Error('An authored visual is already mounted on this gear assembly.');
    const frame = new THREE.Group();
    frame.name = `CF_AUTHORED_GEAR_FRAME__${String(this.root.userData.gearRole ?? 'gear')}`;
    frame.position.copy(this.gear.position);
    frame.rotation.copy(this.gear.rotation);
    frame.scale.copy(this.gear.scale);
    frame.add(visual);
    this.root.add(frame);
    this.authoredVisualFrame = frame;
    this.hideGearMesh(this.gear);
    this.syncVisualState();

    return () => {
      if (this.authoredVisualFrame !== frame) return;
      this.root.remove(frame);
      this.releaseHiddenGearMesh(this.gear, true);
      this.authoredVisualFrame = null;
    };
  }

  syncVisualState(): void {
    if (!this.authoredVisualFrame) return;
    this.authoredVisualFrame.rotation.copy(this.gear.rotation);
    this.authoredVisualFrame.visible = this.authoredVisualEnabled && this.gear.visible;
  }

  setAuthoredVisualEnabled(enabled: boolean): void {
    this.authoredVisualEnabled = enabled;
    this.syncVisualState();
  }

  rotate(delta: number): void {
    this.gear.rotation.y += delta;
    this.syncVisualState();
  }

  installReplacement(source: THREE.Mesh, preservePrevious = false): THREE.Mesh {
    const previousGear = this.gear;
    const replacement = new THREE.Mesh(source.geometry.clone(), source.material);
    const localTransform = previousGear.userData.assemblyLocalTransform as {
      position?: [number, number, number];
      rotation?: [number, number, number, THREE.EulerOrder];
      scale?: [number, number, number];
    } | undefined;
    replacement.position.copy(localTransform?.position ? new THREE.Vector3(...localTransform.position) : previousGear.position);
    if (localTransform?.rotation) replacement.rotation.set(...localTransform.rotation);
    else replacement.rotation.copy(previousGear.rotation);
    replacement.scale.copy(localTransform?.scale ? new THREE.Vector3(...localTransform.scale) : previousGear.scale);
    replacement.castShadow = previousGear.castShadow;
    replacement.receiveShadow = previousGear.receiveShadow;
    replacement.userData = { role: 'gear', assemblyRole: this.root.userData.gearRole, replacement: true };

    if (previousGear.parent === this.root) this.root.remove(previousGear);
    if (!preservePrevious) {
      previousGear.parent?.remove(previousGear);
      previousGear.geometry.dispose();
      this.releaseHiddenGearMesh(previousGear, true);
    }
    this.root.add(replacement);
    this.gear = replacement;
    if (this.authoredVisualFrame) {
      this.hideGearMesh(replacement);
      this.authoredVisualEnabled = false;
    }
    this.syncVisualState();
    return replacement;
  }
}
