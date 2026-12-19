import * as THREE from 'three';
import type { ToolType } from '../game/ChronoforgeScene';

/**
 * Construit des modèles 3D PBR des outils d'horloger qui suivent le curseur.
 * Zéro personnage, zéro main humaine : uniquement l'outil de précision flottant.
 */
export class ToolCursor3D {
  public readonly root = new THREE.Group();
  private models: Record<ToolType, THREE.Group>;
  private activeTool: ToolType = 'screwdriver';
  private actionTimer = 0;
  private targetPos = new THREE.Vector3(0, 1.35, 0);
  private visible = false;

  constructor() {
    const brass = new THREE.MeshStandardMaterial({ color: '#d9b45a', metalness: 0.9, roughness: 0.24 });
    const steel = new THREE.MeshStandardMaterial({ color: '#bccad4', metalness: 0.94, roughness: 0.2 });
    const walnut = new THREE.MeshStandardMaterial({ color: '#4a2f21', roughness: 0.65, metalness: 0.05 });
    const bristle = new THREE.MeshStandardMaterial({ color: '#ccb589', roughness: 0.92, metalness: 0.02 });
    const stampRubber = new THREE.MeshStandardMaterial({ color: '#1e7a4f', roughness: 0.72, metalness: 0.08 });

    // 1. Tournevis de précision
    const driver = new THREE.Group();
    const dHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.85, 16), walnut);
    dHandle.position.y = 0.82;
    const dFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.14, 16), brass);
    dFerrule.position.y = 0.36;
    const dShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.38, 12), steel);
    dShaft.position.y = 0.14;
    driver.add(dHandle, dFerrule, dShaft);
    driver.rotation.z = -0.35;
    driver.rotation.x = 0.2;

    // 2. Brosse en laiton / poils fins
    const brush = new THREE.Group();
    const bHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.95), walnut);
    bHandle.position.set(0, 0.36, 0.25);
    const bClamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.36), brass);
    bClamp.position.set(0, 0.27, -0.06);
    const bHair = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.34), bristle);
    bHair.position.set(0, 0.12, -0.06);
    brush.add(bHandle, bClamp, bHair);
    brush.rotation.y = 0.4;

    // 3. Pince brucelle en acier
    const tweezers = new THREE.Group();
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.05), steel);
    armL.position.set(-0.045, 0.42, 0);
    armL.rotation.z = -0.08;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.05), steel);
    armR.position.set(0.045, 0.42, 0);
    armR.rotation.z = 0.08;
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 12), brass);
    bridge.position.set(0, 0.82, 0);
    tweezers.add(armL, armR, bridge);
    tweezers.rotation.z = -0.32;
    tweezers.rotation.x = 0.22;

    // 4. Burette d'huile en laiton
    const oil = new THREE.Group();
    const oBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.42, 20), brass);
    oBulb.position.y = 0.56;
    const oNeck = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 20), brass);
    oNeck.position.y = 0.86;
    const oSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 0.42, 10), steel);
    oSpout.position.y = 0.22;
    oil.add(oBulb, oNeck, oSpout);
    oil.rotation.z = -0.45;
    oil.rotation.x = 0.25;

    // 5. Tampon de certification
    const wind = new THREE.Group();
    const wKnob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), walnut);
    wKnob.position.y = 0.58;
    const wStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.34, 16), brass);
    wStem.position.y = 0.32;
    const wPad = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.32), stampRubber);
    wPad.position.y = 0.08;
    wind.add(wKnob, wStem, wPad);

    this.models = {
      screwdriver: driver,
      brush,
      tweezers,
      oil,
      wind,
    };

    Object.entries(this.models).forEach(([key, group]) => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
        }
      });
      group.visible = key === this.activeTool;
      this.root.add(group);
    });

    this.root.visible = false;
  }

  public setTool(tool: ToolType): void {
    this.activeTool = tool;
    Object.entries(this.models).forEach(([key, group]) => {
      group.visible = key === tool;
    });
  }

  public setTarget(point: THREE.Vector3 | null): void {
    if (!point) {
      this.visible = false;
      return;
    }
    this.visible = true;
    this.targetPos.set(point.x, Math.max(0.82, point.y + 0.18), point.z);
  }

  public triggerAction(): void {
    this.actionTimer = 0.22;
  }

  public update(dt: number, elapsed: number): void {
    this.root.visible = this.visible;
    if (!this.visible) return;

    this.root.position.lerp(this.targetPos, Math.min(1, dt * 18));

    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      const strike = Math.sin((this.actionTimer / 0.22) * Math.PI);
      this.root.position.y -= strike * 0.24;
      if (this.activeTool === 'screwdriver') {
        this.models.screwdriver.rotation.y += dt * 18;
      } else if (this.activeTool === 'brush') {
        this.models.brush.position.x = Math.sin(elapsed * 45) * 0.08;
      }
    } else {
      this.models.brush.position.x *= 0.85;
    }
  }
}
