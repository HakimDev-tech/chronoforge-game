import * as THREE from 'three';
import { AudioFoley } from '../core/AudioFoley';
import {
  createBrushedBrassTexture,
  createCompassDialTexture,
  createCuttingMatTexture,
  createRustLayer,
  createWalnutTexture,
  type RustLayer,
} from './ProceduralTextures';

export type ToolType = 'screwdriver' | 'brush' | 'tweezers' | 'oil' | 'wind';

export interface GameSnapshot {
  orderNumber: number;
  screwsRemoved: number;
  screwsTotal: number;
  rustCleanPercent: number;
  gearReplaced: boolean;
  hasBrokenGearRemoved: boolean;
  oiledCount: number;
  oiledTotal: number;
  isCertified: boolean;
  readyToCertify: boolean;
}

interface ScrewItem {
  mesh: THREE.Group;
  removed: boolean;
  progress: number;
  startPos: THREE.Vector3;
  trayPos: THREE.Vector3;
}

interface PivotItem {
  mesh: THREE.Mesh;
  dropMesh: THREE.Mesh;
  oiled: boolean;
}

/** Crée une géométrie 3D réaliste d'engrenage en laiton avec dents extrudées */
function createGearGeometry(outerRadius: number, innerRadius: number, teeth: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.72;

    const rRoot = outerRadius * 0.84;
    if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);

    shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export class ChronoforgeScene {
  private container: HTMLElement;
  private foley: AudioFoley;
  private onUpdate: (snapshot: GameSnapshot) => void;
  private onCertified: (reward: number) => void;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private isPointerDown = false;
  private currentTool: ToolType = 'screwdriver';
  private rafId = 0;
  private clock = new THREE.Clock();

  // Matériaux partagés PBR
  private brassMat: THREE.MeshStandardMaterial;
  private darkBrassMat: THREE.MeshStandardMaterial;
  private steelMat: THREE.MeshStandardMaterial;
  private rustedGearMat: THREE.MeshStandardMaterial;
  private glassMat: THREE.MeshPhysicalMaterial;

  // Éléments interactifs de la boussole
  private compassGroup = new THREE.Group();
  private lidGroup = new THREE.Group();
  private dialMesh!: THREE.Mesh;
  private rustMesh!: THREE.Mesh;
  private rustLayer: RustLayer;
  private needleGroup = new THREE.Group();
  private brokenGearMesh!: THREE.Mesh;
  private spareGearMesh!: THREE.Mesh;
  private driveGearMesh!: THREE.Mesh;
  private crownMesh!: THREE.Mesh;
  private screws: ScrewItem[] = [];
  private pivots: PivotItem[] = [];

  // Particules de poussière métallique
  private particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
  private particleGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);

  // État commande
  private orderNumber = 1;
  private lidOpenProgress = 0;
  private hasBrokenGearRemoved = false;
  private gearReplaced = false;
  private isCertified = false;
  private tickAccumulator = 0;
  private isTock = false;
  private cameraTargetOffset = new THREE.Vector2(0, 0);

  constructor(
    container: HTMLElement,
    foley: AudioFoley,
    initialOrderNumber: number,
    onUpdate: (snapshot: GameSnapshot) => void,
    onCertified: (reward: number) => void
  ) {
    this.container = container;
    this.foley = foley;
    this.orderNumber = initialOrderNumber;
    this.onUpdate = onUpdate;
    this.onCertified = onCertified;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f2119');
    this.scene.fog = new THREE.Fog('#0f2119', 14, 28);

    // Camera
    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 7.6, 6.2);
    this.camera.lookAt(0, 0.2, 0.2);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    // Matériaux PBR
    const brassTex = createBrushedBrassTexture();
    this.brassMat = new THREE.MeshStandardMaterial({
      map: brassTex,
      color: '#e0bc66',
      metalness: 0.88,
      roughness: 0.26,
    });
    this.darkBrassMat = new THREE.MeshStandardMaterial({
      color: '#8f6e29',
      metalness: 0.85,
      roughness: 0.42,
    });
    this.steelMat = new THREE.MeshStandardMaterial({
      color: '#b4c5d0',
      metalness: 0.92,
      roughness: 0.22,
    });
    this.rustedGearMat = new THREE.MeshStandardMaterial({
      color: '#6b4730',
      metalness: 0.35,
      roughness: 0.88,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e8f5ff',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      reflectivity: 0.95,
    });

    this.rustLayer = createRustLayer();

    this.buildLighting();
    this.buildWorkbench();
    this.buildCompass();
    this.resetOrder(this.orderNumber);

    this.bindEvents();
    this.animate();
  }

  private buildLighting(): void {
    const hemi = new THREE.HemisphereLight('#d9ecff', '#1b2b22', 0.85);
    this.scene.add(hemi);

    // Lampe d'atelier chaude (Key Light)
    const keyLight = new THREE.DirectionalLight('#fff0d2', 2.4);
    keyLight.position.set(4.5, 9.5, 4.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 22;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    // Lumière de contour froide (Rim Light) pour révéler le métal
    const rimLight = new THREE.DirectionalLight('#8ec5fc', 1.15);
    rimLight.position.set(-5.5, 4.5, -4.5);
    this.scene.add(rimLight);
  }

  private buildWorkbench(): void {
    // Tapis de découpe vert millimétré
    const matGeo = new THREE.BoxGeometry(12, 0.2, 8.5);
    const matMaterial = new THREE.MeshStandardMaterial({
      map: createCuttingMatTexture(),
      roughness: 0.86,
      metalness: 0.05,
    });
    const matMesh = new THREE.Mesh(matGeo, matMaterial);
    matMesh.position.y = -0.1;
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    // Cadre en bois de noyer
    const walnutMat = new THREE.MeshStandardMaterial({
      map: createWalnutTexture(),
      roughness: 0.72,
      metalness: 0.04,
    });
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 10.5), walnutMat);
    deskBase.position.y = -0.35;
    deskBase.receiveShadow = true;
    this.scene.add(deskBase);

    // Plateau magnétique à vis (gauche)
    const trayMat = new THREE.MeshStandardMaterial({ color: '#39464e', metalness: 0.78, roughness: 0.38 });
    const screwTray = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 2.2), trayMat);
    screwTray.position.set(-3.3, 0.07, 0.3);
    screwTray.castShadow = true;
    screwTray.receiveShadow = true;
    this.scene.add(screwTray);

    // Plateau de pièces neuves (droite)
    const partsTray = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 2.2), trayMat);
    partsTray.position.set(3.3, 0.07, 0.3);
    partsTray.castShadow = true;
    partsTray.receiveShadow = true;
    this.scene.add(partsTray);
  }

  private buildCompass(): void {
    this.compassGroup.position.set(0, 0, 0);
    this.scene.add(this.compassGroup);

    // Boîtier principal en laiton lourd
    const baseOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.18, 0.56, 64), this.brassMat);
    baseOuter.position.y = 0.28;
    baseOuter.castShadow = true;
    baseOuter.receiveShadow = true;
    this.compassGroup.add(baseOuter);

    // Couronne de remontage (Nord)
    this.crownMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 24), this.darkBrassMat);
    this.crownMesh.rotation.x = Math.PI / 2;
    this.crownMesh.position.set(0, 0.34, -2.22);
    this.crownMesh.castShadow = true;
    this.crownMesh.userData = { role: 'crown' };
    this.compassGroup.add(this.crownMesh);

    // Cadran imprimé
    this.dialMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.76, 64),
      new THREE.MeshStandardMaterial({ map: createCompassDialTexture(), roughness: 0.62, metalness: 0.08 })
    );
    this.dialMesh.rotation.x = -Math.PI / 2;
    this.dialMesh.position.y = 0.57;
    this.dialMesh.receiveShadow = true;
    this.compassGroup.add(this.dialMesh);

    // Engrenage d'entraînement (fixe, tourne une fois réparé)
    this.driveGearMesh = new THREE.Mesh(createGearGeometry(0.58, 0.14, 14, 0.09), this.brassMat);
    this.driveGearMesh.position.set(-0.66, 0.58, 0.42);
    this.driveGearMesh.castShadow = true;
    this.compassGroup.add(this.driveGearMesh);

    // Engrenage cassé/rouillé central
    this.brokenGearMesh = new THREE.Mesh(createGearGeometry(0.54, 0.12, 12, 0.1), this.rustedGearMat);
    this.brokenGearMesh.position.set(0.32, 0.58, 0.42);
    this.brokenGearMesh.castShadow = true;
    this.brokenGearMesh.userData = { role: 'brokenGear' };
    this.compassGroup.add(this.brokenGearMesh);

    // Engrenage neuf dans le plateau de droite
    this.spareGearMesh = new THREE.Mesh(createGearGeometry(0.54, 0.12, 12, 0.1), this.brassMat);
    this.spareGearMesh.position.set(3.3, 0.16, 0.3);
    this.spareGearMesh.castShadow = true;
    this.spareGearMesh.userData = { role: 'spareGear' };
    this.scene.add(this.spareGearMesh);

    // 3 Pivots rubis/acier à huiler
    const pivotPositions = [
      new THREE.Vector3(-0.66, 0.68, 0.42),
      new THREE.Vector3(0.32, 0.69, 0.42),
      new THREE.Vector3(0, 0.69, 0),
    ];
    pivotPositions.forEach((pos, idx) => {
      const jewel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.05, 18),
        new THREE.MeshStandardMaterial({ color: '#9e2a2b', roughness: 0.25, metalness: 0.45 })
      );
      jewel.position.copy(pos);
      jewel.userData = { role: 'pivot', index: idx };
      this.compassGroup.add(jewel);

      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 12),
        new THREE.MeshPhysicalMaterial({ color: '#f5b841', transparent: true, opacity: 0.85, roughness: 0.05 })
      );
      drop.position.set(pos.x, pos.y + 0.03, pos.z);
      drop.scale.set(0.01, 0.01, 0.01);
      this.compassGroup.add(drop);

      this.pivots.push({ mesh: jewel, dropMesh: drop, oiled: false });
    });

    // Aiguille magnétique centrale
    this.needleGroup.position.set(0, 0.72, 0);
    const northHalf = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 1.35, 4),
      new THREE.MeshStandardMaterial({ color: '#b52b2b', metalness: 0.7, roughness: 0.25 })
    );
    northHalf.rotation.x = -Math.PI / 2;
    northHalf.position.z = -0.66;
    const southHalf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 4), this.steelMat);
    southHalf.rotation.x = Math.PI / 2;
    southHalf.position.z = 0.66;
    this.needleGroup.add(northHalf, southHalf);
    this.compassGroup.add(this.needleGroup);

    // Couche d'oxydation interactive au-dessus du cadran
    this.rustMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.74, 48),
      new THREE.MeshStandardMaterial({
        map: this.rustLayer.texture,
        transparent: true,
        roughness: 0.96,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    this.rustMesh.rotation.x = -Math.PI / 2;
    this.rustMesh.position.y = 0.76;
    this.rustMesh.userData = { role: 'rust' };
    this.compassGroup.add(this.rustMesh);

    // Couvercle verre + lunette en laiton (s'écarte dès que les 4 vis sont retirées)
    this.lidGroup.position.set(0, 0.62, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.16, 18, 64), this.brassMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.castShadow = true;
    this.lidGroup.add(bezel);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.06, 48), this.glassMat);
    glass.position.y = 0.04;
    this.lidGroup.add(glass);
    this.compassGroup.add(this.lidGroup);

    // 4 Vis en laiton sur la lunette
    const angles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    angles.forEach((a, i) => {
      const screwGroup = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 20), this.steelMat);
      head.castShadow = true;
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.03, 0.035),
        new THREE.MeshStandardMaterial({ color: '#1b1d1e', roughness: 0.9 })
      );
      slot.position.y = 0.04;
      screwGroup.add(head, slot);

      const startPos = new THREE.Vector3(Math.cos(a) * 1.88, 0.76, Math.sin(a) * 1.88);
      const trayPos = new THREE.Vector3(-3.3 + (i % 2 === 0 ? -0.35 : 0.35), 0.19, -0.35 + (i > 1 ? 0.95 : 0));
      screwGroup.position.copy(startPos);
      screwGroup.userData = { role: 'screw', index: i };
      this.compassGroup.add(screwGroup);

      this.screws.push({
        mesh: screwGroup,
        removed: false,
        progress: 0,
        startPos,
        trayPos,
      });
    });
  }

  public setTool(tool: ToolType): void {
    this.currentTool = tool;
  }

  public resetOrder(orderNumber: number): void {
    this.orderNumber = orderNumber;
    this.lidOpenProgress = 0;
    this.hasBrokenGearRemoved = false;
    this.gearReplaced = false;
    this.isCertified = false;
    this.tickAccumulator = 0;

    this.screws.forEach((s) => {
      s.removed = false;
      s.progress = 0;
      s.mesh.position.copy(s.startPos);
      s.mesh.rotation.set(0, 0, 0);
    });

    this.pivots.forEach((p) => {
      p.oiled = false;
      p.dropMesh.scale.set(0.01, 0.01, 0.01);
    });

    this.brokenGearMesh.visible = true;
    this.brokenGearMesh.position.set(0.32, 0.58, 0.42);
    this.brokenGearMesh.material = this.rustedGearMat;
    this.spareGearMesh.visible = true;
    this.spareGearMesh.position.set(3.3, 0.16, 0.3);

    this.rustLayer.seedRandomRust(orderNumber * 7.13);
    this.emitSnapshot();
  }

  private spawnDustBurst(point: THREE.Vector3, count = 4): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#7c9a87' : '#a86b3a' });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(point);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 1.1, (Math.random() - 0.5) * 1.4),
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private getSnapshot(): GameSnapshot {
    const screwsRemoved = this.screws.filter((s) => s.removed).length;
    const rustCleanPercent = Math.round(this.rustLayer.getCleanRatio() * 100);
    const oiledCount = this.pivots.filter((p) => p.oiled).length;
    const readyToCertify =
      screwsRemoved === this.screws.length &&
      rustCleanPercent >= 88 &&
      this.gearReplaced &&
      oiledCount === this.pivots.length &&
      !this.isCertified;

    return {
      orderNumber: this.orderNumber,
      screwsRemoved,
      screwsTotal: this.screws.length,
      rustCleanPercent: rustCleanPercent >= 88 ? 100 : rustCleanPercent,
      gearReplaced: this.gearReplaced,
      hasBrokenGearRemoved: this.hasBrokenGearRemoved,
      oiledCount,
      oiledTotal: this.pivots.length,
      isCertified: this.isCertified,
      readyToCertify,
    };
  }

  private emitSnapshot(): void {
    this.onUpdate(this.getSnapshot());
  }

  private updatePointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.cameraTargetOffset.set(this.pointer.x * 0.35, this.pointer.y * 0.25);
  }

  private handleInteraction(isDrag: boolean): void {
    this.foley.unlock();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const snap = this.getSnapshot();

    // 1. Tournevis : retirer les vis
    if (this.currentTool === 'screwdriver' && !isDrag) {
      const screwTargets = this.screws.map((s) => s.mesh);
      const hits = this.raycaster.intersectObjects(screwTargets, true);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const group = hitObj.parent;
        const idx = group?.userData?.index as number | undefined;
        if (idx !== undefined && !this.screws[idx].removed) {
          this.screws[idx].removed = true;
          this.foley.playRatchetClick();
          this.emitSnapshot();
        }
      }
      return;
    }

    // 2. Brosse : dérouiller directement sur le cadran 3D
    if (this.currentTool === 'brush' && snap.screwsRemoved === snap.screwsTotal) {
      const hits = this.raycaster.intersectObject(this.rustMesh);
      if (hits.length > 0 && hits[0].uv) {
        this.rustLayer.scrubAtUV(hits[0].uv.x, hits[0].uv.y, 32);
        this.foley.playBrushScrub();
        this.spawnDustBurst(hits[0].point, 3);
        this.emitSnapshot();
      }
      return;
    }

    // 3. Pince : retirer l'engrenage cassé puis poser le neuf
    if (this.currentTool === 'tweezers' && !isDrag && snap.screwsRemoved === snap.screwsTotal) {
      if (!this.hasBrokenGearRemoved) {
        const hits = this.raycaster.intersectObject(this.brokenGearMesh);
        if (hits.length > 0) {
          this.hasBrokenGearRemoved = true;
          this.brokenGearMesh.visible = false;
          this.foley.playGearSnap();
          this.emitSnapshot();
        }
      } else if (!this.gearReplaced) {
        const hits = this.raycaster.intersectObject(this.spareGearMesh);
        if (hits.length > 0) {
          this.gearReplaced = true;
          this.foley.playGearSnap();
          this.emitSnapshot();
        }
      }
      return;
    }

    // 4. Burette d'huile : lubrifier les 3 pivots
    if (this.currentTool === 'oil' && !isDrag && snap.screwsRemoved === snap.screwsTotal) {
      const targets = this.pivots.map((p) => p.mesh);
      const hits = this.raycaster.intersectObjects(targets);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.index as number;
        if (!this.pivots[idx].oiled) {
          this.pivots[idx].oiled = true;
          this.foley.playOilDrop();
          this.emitSnapshot();
        }
      }
      return;
    }

    // 5. Remonter & certifier
    if (this.currentTool === 'wind' && !isDrag && snap.readyToCertify) {
      const hits = this.raycaster.intersectObjects([this.crownMesh, this.dialMesh, this.lidGroup], true);
      if (hits.length > 0) {
        this.certifyOrder();
      }
    }
  }

  public certifyOrder(): void {
    const snap = this.getSnapshot();
    if (!snap.readyToCertify) return;
    this.isCertified = true;
    this.foley.playStampThud();
    const reward = 150 + (this.orderNumber - 1) * 25;
    this.emitSnapshot();
    this.onCertified(reward);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.isPointerDown = true;
      this.updatePointer(e);
      this.handleInteraction(false);
    });
    dom.addEventListener('pointermove', (e) => {
      this.updatePointer(e);
      if (this.isPointerDown && this.currentTool === 'brush') {
        this.handleInteraction(true);
      }
    });
    window.addEventListener('pointerup', () => {
      this.isPointerDown = false;
    });
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const snap = this.getSnapshot();

    // Parallaxe caméra très douce
    const targetCamX = this.cameraTargetOffset.x;
    const targetCamZ = 6.2 - this.cameraTargetOffset.y;
    this.camera.position.x += (targetCamX - this.camera.position.x) * dt * 3;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * dt * 3;
    this.camera.lookAt(0, 0.2, 0.2);

    // Animation des vis vers le plateau magnétique
    this.screws.forEach((s) => {
      if (s.removed && s.progress < 1) {
        s.progress = Math.min(1, s.progress + dt * 2.4);
        const arcY = Math.sin(s.progress * Math.PI) * 1.15;
        s.mesh.position.lerpVectors(s.startPos, s.trayPos, s.progress);
        s.mesh.position.y += arcY;
        s.mesh.rotation.y += dt * 16;
      }
    });

    // Ouverture/fermeture automatique du couvercle verre
    const shouldOpen = snap.screwsRemoved === snap.screwsTotal && !this.isCertified;
    const targetOpen = shouldOpen ? 1 : 0;
    this.lidOpenProgress += (targetOpen - this.lidOpenProgress) * dt * 4.5;
    this.lidGroup.position.set(this.lidOpenProgress * 0.2, 0.62 + this.lidOpenProgress * 0.65, -this.lidOpenProgress * 3.1);
    this.lidGroup.rotation.x = -this.lidOpenProgress * 0.35;

    // Animation fluide de l'engrenage neuf vers le boîtier
    if (this.gearReplaced) {
      this.spareGearMesh.position.lerp(new THREE.Vector3(0.32, 0.58, 0.42), dt * 6);
    }

    // Animation gouttes d'huile
    this.pivots.forEach((p) => {
      const targetScale = p.oiled ? 1 : 0.01;
      p.dropMesh.scale.x += (targetScale - p.dropMesh.scale.x) * dt * 10;
      p.dropMesh.scale.y += (targetScale - p.dropMesh.scale.y) * dt * 10;
      p.dropMesh.scale.z += (targetScale - p.dropMesh.scale.z) * dt * 10;
    });

    // Mécanisme vivant après certification (tic-tac ASMR)
    if (this.isCertified) {
      this.driveGearMesh.rotation.y += dt * 1.4;
      this.spareGearMesh.rotation.y -= dt * 1.63;
      this.needleGroup.rotation.y = Math.sin(this.clock.elapsedTime * 3.0) * 0.04;
      this.tickAccumulator += dt;
      if (this.tickAccumulator >= 0.5) {
        this.tickAccumulator = 0;
        this.foley.playTick(this.isTock);
        this.isTock = !this.isTock;
      }
    } else {
      // Aiguille légèrement instable tant que non réparé
      this.needleGroup.rotation.y = 0.8 + Math.sin(this.clock.elapsedTime * 0.7) * 0.03;
    }

    // Particules de poussière
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 4.2 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.5));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
