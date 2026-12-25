import * as THREE from 'three';
import { AudioFoley } from '../core/AudioFoley';
import { BrushStrokeSampler } from '../core/BrushStrokeSampler';
import { clampFrameDelta } from '../core/FrameTiming';
import { PointerSession } from '../core/PointerSession';
import {
  createBrushedBrassTexture,
  createChronographDialTexture,
  createCompassDialTexture,
  createCuttingMatTexture,
  createPocketWatchDialTexture,
  createRustLayer,
  createWalnutTexture,
  type RustLayer,
} from '../render/ProceduralTextures';
import { ToolCursor3D } from '../render/ToolModels3D';
import { createWorkshopEnvironment } from '../render/WorkshopEnvironment';
import { GearAssembly } from '../render/mechanics/GearAssembly';
import { GearTrainAnimator } from '../render/mechanics/GearTrainAnimator';
import { InstrumentComponentRegistry } from './instruments/InstrumentComponentRegistry';
import type { CompassHeroRuntime } from './instruments/CompassHeroRuntime';
import { COMPASS_COMPONENT_IDS } from './instruments/CompassComponentIds';
import { POCKET_WATCH_COMPONENT_IDS } from './instruments/PocketWatchComponentIds';
import { ASTROLABE_COMPONENT_IDS } from './instruments/AstrolabeComponentIds';
import { getViewportFraming } from './ViewportFraming';
import { isValidWorkshopProgressSnapshot, type WorkshopProgressSnapshot } from './WorkshopProgress';
import { ARTIFACT_BLUEPRINTS, getArtifactKindForOrder, type ArtifactBlueprint, type ArtifactKind } from './ArtifactBlueprints';
import { createDiagnosticMechanicalState, getDiagnosticMechanicalProfileForState, measureDiagnosticEvidence, type DiagnosticMechanicalProfile, type DiagnosticMechanicalReading, type DiagnosticMechanicalState } from './diagnostics/DiagnosticMechanics';
import { getCompassRuntimeNeedleAngle, isRuntimeRestorationStep, measureRuntimeRestorationStep, type RuntimeMechanicalFrame, type RuntimeMechanicalReading, type RuntimeRestorationStep } from './diagnostics/RuntimeMechanicalMeasurements';

export type ToolType = 'screwdriver' | 'brush' | 'tweezers' | 'oil' | 'wind';

export type DiagnosticRepairTool = 'screwdriver' | 'brush' | 'tweezers' | 'oil';
interface PendingDiagnosticRepair {
  readonly interventionId: string;
  readonly onCompleted: (interventionId: string) => void;
  stage: 'remove-gear' | 'install-gear';
  brushSamples: number;
}

export interface DiagnosticInspectionMeasurement {
  readonly target: string;
  readonly position: readonly [number, number, number];
  readonly dimensions: readonly [number, number, number];
  readonly reading: DiagnosticMechanicalReading;
}

export interface GameSnapshot {
  orderNumber: number;
  artifactKind: ArtifactKind;
  screwsRemoved: number;
  screwsTotal: number;
  rustCleanPercent: number;
  gearReplaced: boolean;
  hasBrokenGearRemoved: boolean;
  oiledCount: number;
  oiledTotal: number;
  requiresCalibration: boolean;
  calibrated: boolean;
  isCertified: boolean;
  readyToTest: boolean;
  requiresRestorationTest: boolean;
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

function createWorkshopTrayFrame(
  width: number,
  depth: number,
  brassMaterial: THREE.Material,
  feltMaterial: THREE.Material,
): THREE.Group {
  const frame = new THREE.Group();
  const railThickness = 0.055;
  const railHeight = 0.12;
  const insert = new THREE.Mesh(
    new THREE.BoxGeometry(width - railThickness * 2.4, 0.025, depth - railThickness * 2.4),
    feltMaterial,
  );
  insert.position.y = 0.08;
  insert.receiveShadow = true;
  frame.add(insert);

  const rails = [
    { geometry: new THREE.BoxGeometry(railThickness, railHeight, depth), x: -width / 2 + railThickness / 2, z: 0 },
    { geometry: new THREE.BoxGeometry(railThickness, railHeight, depth), x: width / 2 - railThickness / 2, z: 0 },
    { geometry: new THREE.BoxGeometry(width, railHeight, railThickness), x: 0, z: -depth / 2 + railThickness / 2 },
    { geometry: new THREE.BoxGeometry(width, railHeight, railThickness), x: 0, z: depth / 2 - railThickness / 2 },
  ];
  for (const rail of rails) {
    const mesh = new THREE.Mesh(rail.geometry, brassMaterial);
    mesh.position.set(rail.x, 0.11, rail.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    frame.add(mesh);
  }
  return frame;
}

function createGearGeometry(outerRadius: number, innerRadius: number, teeth: number, thickness: number, toothWearRatio = 0): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.72;

    const rRoot = outerRadius * 0.84;
    const isWornTooth = toothWearRatio > 0 && i % 4 === 1;
    const rTip = outerRadius - (outerRadius - rRoot) * (isWornTooth ? Math.max(0, Math.min(1, toothWearRatio)) : 0);
    if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);

    shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
    shape.lineTo(Math.cos(a2) * rTip, Math.sin(a2) * rTip);
    shape.lineTo(Math.cos(a3) * rTip, Math.sin(a3) * rTip);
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

function createMainspringMesh(mat: THREE.Material): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const turns = 3.6;
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const r = 0.08 + t * 0.36;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 120, 0.018, 6, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function createTechnicalDialTexture(title: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for artifact dial.');
  ctx.fillStyle = '#d8c59a';
  ctx.fillRect(0, 0, 1024, 1024);
  const cx = 512, cy = 512;
  ctx.strokeStyle = '#6d5427';
  for (const radius of [180, 260, 340, 430]) {
    ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 360; i += 3) {
    const a = (i * Math.PI) / 180;
    const major = i % 15 === 0;
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 380 : 402), cy + Math.sin(a) * (major ? 380 : 402));
    ctx.lineTo(cx + Math.cos(a) * 430, cy + Math.sin(a) * 430);
    ctx.stroke();
  }
  ctx.fillStyle = accent; ctx.font = 'bold 42px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(title, cx, 540);
  ctx.font = '24px monospace'; ctx.fillStyle = '#493b25';
  ctx.fillText('0°   90°   180°   270°', cx, 600);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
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
  private workPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.82);
  private planeHit = new THREE.Vector3();
  private readonly pointerSession = new PointerSession();
  private readonly brushStroke = new BrushStrokeSampler();
  private activePointerType: string = 'mouse';
  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.isDisposed) return;
    if (event.pointerType === 'touch') {
      event.preventDefault();
      this.touchPointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
      if (this.touchPointers.size >= 2) {
        this.pendingTouchTapId = null;
        this.singleTouchPanActive = false;
        this.touchGestureActive = true;
        try { this.renderer.domElement.setPointerCapture?.(event.pointerId); } catch { /* optional capture */ }
        const activeId = this.pointerSession.activePointerId;
        if (activeId !== null) this.finishPointer(activeId);
        this.beginTouchGesture();
        return;
      }
      if (this.cameraZoom > 1.02) {
        this.singleTouchPanActive = true;
        this.singleTouchPanStart.set(event.clientX, event.clientY);
        this.singleTouchPanStartOffset.copy(this.cameraPan);
        try { this.renderer.domElement.setPointerCapture?.(event.pointerId); } catch { /* optional capture */ }
        return;
      }
    }
    if (!this.pointerSession.begin(event.pointerId)) return;
    this.activePointerType = event.pointerType || 'mouse';
    this.brushStroke.reset();
    try { this.renderer.domElement.setPointerCapture?.(event.pointerId); } catch {
      // Pointer capture is an enhancement; the active pointer remains tracked.
    }
    this.updatePointer(event);
    if (event.pointerType === 'touch') this.pendingTouchTapId = event.pointerId;
    else this.handleInteraction(false);
  };
  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && this.touchPointers.has(event.pointerId)) {
      this.touchPointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
      if (this.touchGestureActive && this.touchPointers.size >= 2) {
        event.preventDefault();
        this.updateTouchGesture();
        return;
      }
      if (this.singleTouchPanActive && this.touchPointers.size === 1) {
        event.preventDefault();
        const width = Math.max(1, this.container.clientWidth || window.innerWidth);
        const height = Math.max(1, this.container.clientHeight || window.innerHeight);
        const scale = 1 / this.cameraZoom;
        this.cameraPan.set(
          THREE.MathUtils.clamp(this.singleTouchPanStartOffset.x - (event.clientX - this.singleTouchPanStart.x) / width * 5.2 * scale, -2.8, 2.8),
          THREE.MathUtils.clamp(this.singleTouchPanStartOffset.y + (event.clientY - this.singleTouchPanStart.y) / height * 4.4 * scale, -2.8, 2.8),
        );
        return;
      }
    }
    if (this.pointerSession.activePointerId !== null && !this.pointerSession.matches(event.pointerId)) return;
    this.updatePointer(event);
    if (this.pointerSession.activePointerId !== null && this.currentTool === 'brush' && !this.suppressBrushUntilPointerRelease) {
      event.preventDefault();
      this.handleInteraction(true);
    }
  };
  private readonly handlePointerLeave = (): void => {
    this.toolCursor.setTarget(null);
    this.brushStroke.reset();
  };
  private readonly handlePointerUp = (event: PointerEvent): void => {
    const ownsPointer = this.pointerSession.matches(event.pointerId);
    if (event.pointerType === 'touch') {
      if (this.pendingTouchTapId === event.pointerId && !this.touchGestureActive && !this.singleTouchPanActive && (this.currentTool !== 'brush' || this.pendingDiagnosticRepair !== null)) {
        this.updatePointer(event);
        this.handleInteraction(false);
      }
      if (this.pendingTouchTapId === event.pointerId) this.pendingTouchTapId = null;
      this.touchPointers.delete(event.pointerId);
      if (this.touchPointers.size < 2) this.touchGestureActive = false;
      if (this.touchPointers.size === 0) this.singleTouchPanActive = false;
    }
    this.finishPointer(event.pointerId);
    if (ownsPointer) this.suppressBrushUntilPointerRelease = false;
  };
  private readonly handlePointerCancel = (event: PointerEvent): void => {
    const ownsPointer = this.pointerSession.matches(event.pointerId);
    if (event.pointerType === 'touch') {
      if (this.pendingTouchTapId === event.pointerId) this.pendingTouchTapId = null;
      this.touchPointers.delete(event.pointerId);
      if (this.touchPointers.size < 2) this.touchGestureActive = false;
      if (this.touchPointers.size === 0) this.singleTouchPanActive = false;
    }
    this.finishPointer(event.pointerId);
    if (ownsPointer) this.suppressBrushUntilPointerRelease = false;
  };
  private readonly handleLostPointerCapture = (event: PointerEvent): void => { this.finishPointer(event.pointerId); };
  private currentTool: ToolType = 'screwdriver';
  private pendingDiagnosticInspection: {
    evidenceId: string;
    targets: THREE.Object3D[];
    reading: DiagnosticMechanicalReading;
    onInspected: (evidenceId: string, measurement: DiagnosticInspectionMeasurement) => void;
  } | null = null;
  private readonly diagnosticInspectionHelpers: THREE.BoxHelper[] = [];
  private diagnosticMechanicalProfile: DiagnosticMechanicalProfile | null = null;
  private diagnosticMechanicalState: DiagnosticMechanicalState | null = null;
  private readonly diagnosticFaultVisuals: THREE.Mesh[] = [];
  private pendingDiagnosticRepair: PendingDiagnosticRepair | null = null;
  private pendingRuntimeMeasurement: {
    readonly stepId: RuntimeRestorationStep;
    readonly startedAt: number;
    readonly samples: RuntimeMechanicalFrame[];
    readonly onCompleted: (reading: RuntimeMechanicalReading | null) => void;
  } | null = null;
  private suppressBrushUntilPointerRelease = false;
  private readonly completedDiagnosticRepairIds = new Set<string>();
  private rafId = 0;
  private clock = new THREE.Clock();
  private simulationElapsed = 0;
  private isDisposed = false;
  private isConstrainedDevice = false;
  private resizeObserver: ResizeObserver | null = null;
  private cameraBaseZ = 6.2;
  private cameraPanScale = 0.35;
  private cameraZoom = 1;
  private readonly cameraPan = new THREE.Vector2();
  private readonly cameraPanCurrent = new THREE.Vector2();
  private readonly touchPointers = new Map<number, THREE.Vector2>();
  private touchGestureActive = false;
  private singleTouchPanActive = false;
  private pendingTouchTapId: number | null = null;
  private readonly singleTouchPanStart = new THREE.Vector2();
  private readonly singleTouchPanStartOffset = new THREE.Vector2();
  private touchGestureStartDistance = 0;
  private touchGestureStartZoom = 1;
  private readonly touchGestureStartCenter = new THREE.Vector2();
  private readonly touchGestureStartPan = new THREE.Vector2();
  private gearTransitionBusy = false;
  private gearReturnAnimation: { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; elapsed: number; duration: number; startRotationY: number } | null = null;
  private replacementGearAnimation: { from: THREE.Vector3; to: THREE.Vector3; elapsed: number; duration: number; startRotationY: number } | null = null;
  private readonly returnedGears: THREE.Mesh[] = [];
  private readonly instrumentComponentRegistry = new InstrumentComponentRegistry<THREE.Object3D>();
  private compassHeroRuntime: CompassHeroRuntime | null = null;
  private compassHeroLoading = false;

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.pauseRuntime();
    else this.resumeRuntime();
  };
  private readonly handleWindowBlur = (): void => { this.pauseRuntime(); };
  private readonly handleWindowFocus = (): void => { this.resumeRuntime(); };

  private brassMat: THREE.MeshStandardMaterial;
  private darkBrassMat: THREE.MeshStandardMaterial;
  private steelMat: THREE.MeshStandardMaterial;
  private rustedGearMat: THREE.MeshStandardMaterial;
  private glassMat: THREE.MeshPhysicalMaterial;
  private dialTextures: Record<ArtifactKind, THREE.CanvasTexture>;
  private alignmentRings: THREE.Mesh[] = [];
  private hydraulicValves: THREE.Group[] = [];
  private hydraulicFloats: THREE.Mesh[] = [];
  private hydraulicValveStates: number[] = [];
  private brushEfficiency = 1;
  private ratchetSpeed = 1;
  private autoScrewDelay = 0;
  private autoScrewAccumulator = 0;
  private autoScrewActive = false;
  private machineVisuals = { bath: new THREE.Group(), oiler: new THREE.Group(), bench: new THREE.Group() };
  private bathWater!: THREE.Mesh;
  private bathRipple!: THREE.Mesh;
  private oilerArm = new THREE.Group();
  private secondaryGears: THREE.Mesh[] = [];

  private toolCursor = new ToolCursor3D();

  private artifactGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private lidGroup = new THREE.Group();
  private dialMesh!: THREE.Mesh;
  private instrumentCaseMesh!: THREE.Mesh;
  private rustMesh!: THREE.Mesh;
  private rustLayer: RustLayer;
  private needleGroup = new THREE.Group();
  private brokenGearMesh!: THREE.Mesh;
  private spareGearMesh!: THREE.Mesh;
  private spareGearHitArea!: THREE.Mesh;
  private spareGearHalo!: THREE.Mesh;
  private screwTray!: THREE.Mesh;
  private screwTrayFrame!: THREE.Group;
  private partsTrayFrame!: THREE.Group;
  private extraGears: THREE.Mesh[] = [];
  private gearAssemblies: GearAssembly[] = [];
  private gearTrain: GearTrainAnimator | null = null;
  private replacementGear: THREE.Mesh | null = null;
  private readonly replacementGearTarget = new THREE.Vector3(0, 0, 0);
  private replacementMounted = false;
  private mainspringMesh: THREE.Mesh | null = null;
  private balanceWheelGroup: THREE.Group | null = null;
  private regulatorLever: THREE.Mesh | null = null;
  private crownMesh!: THREE.Mesh;
  private screws: ScrewItem[] = [];
  private pivots: PivotItem[] = [];

  private particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
  private particleGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);

  private orderNumber = 1;
  private blueprint: ArtifactBlueprint = ARTIFACT_BLUEPRINTS.compass;
  private lidOpenProgress = 0;
  private hasBrokenGearRemoved = false;
  private gearReplaced = false;
  private calibrated = false;
  private isCertified = false;
  private restorationCertificationPassed = false;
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

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f2119');
    this.scene.fog = new THREE.Fog('#0f2119', 14, 28);

    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 7.6, 6.2);
    this.updateCameraForViewport();
    this.camera.lookAt(0, 0.2, 0.2);

    const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hardwareThreads = navigator.hardwareConcurrency || 8;
    this.isConstrainedDevice = hasCoarsePointer || hardwareThreads <= 4;
    const pixelRatioCap = this.isConstrainedDevice ? 1.35 : 1.75;
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isConstrainedDevice,
      powerPreference: 'high-performance',
    });
    try {
      const initialWidth = Math.max(1, container.clientWidth || window.innerWidth);
      const initialHeight = Math.max(1, container.clientHeight || window.innerHeight);
      this.renderer.setSize(initialWidth, initialHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      container.appendChild(this.renderer.domElement);
  
      const brassTex = createBrushedBrassTexture();
      this.brassMat = new THREE.MeshStandardMaterial({ map: brassTex, color: '#e2bf6a', metalness: 0.88, roughness: 0.25 });
      this.darkBrassMat = new THREE.MeshStandardMaterial({ color: '#8f6e29', metalness: 0.85, roughness: 0.42 });
      this.steelMat = new THREE.MeshStandardMaterial({ color: '#b7c8d3', metalness: 0.92, roughness: 0.2 });
      this.rustedGearMat = new THREE.MeshStandardMaterial({ color: '#6b4730', metalness: 0.35, roughness: 0.88 });
      this.glassMat = new THREE.MeshPhysicalMaterial({ color: '#e8f5ff', transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.05, reflectivity: 0.95 });
  
      this.dialTextures = {
        compass: createCompassDialTexture(),
        pocket_watch: createPocketWatchDialTexture(),
        chronograph: createChronographDialTexture(),
        astrolabe: createTechnicalDialTexture('ASTROLABE • DEGREE SCALE', '#8c6d27'),
        water_clock: createTechnicalDialTexture('HYDRAULIC REGULATOR', '#315e52'),
      };
  
      this.rustLayer = createRustLayer();
  
      this.buildLighting();
      this.scene.add(createWorkshopEnvironment(this.isConstrainedDevice));
      this.buildWorkbench();
      this.buildAutomationMachines();
      this.buildStaticHousing();
      this.scene.add(this.toolCursor.root);
  
      this.resetOrder(this.orderNumber);
      this.bindEvents();
      this.animate();
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  private loadCompassHeroAsset(): void {
    if (this.compassHeroRuntime || this.compassHeroLoading || this.isDisposed) return;
    this.compassHeroLoading = true;
    const canvas = this.renderer.domElement;
    void import('./instruments/CompassHeroRuntime')
      .then(({ createCompassHeroRuntime }) => createCompassHeroRuntime(canvas, () => ({
        artifactRoot: this.artifactGroup,
        caseHitTarget: this.instrumentCaseMesh,
        dialHitTarget: this.dialMesh,
        needlePivot: this.needleGroup,
        gearAssemblies: [this.gearAssemblies[0], this.gearAssemblies[1]],
      })))
      .then((runtime) => {
        if (!runtime) return;
        if (this.isDisposed) runtime.dispose();
        else {
          this.compassHeroRuntime = runtime;
          if (this.blueprint.kind === 'compass') runtime.mount();
        }
      })
      .catch(() => { canvas.dataset.compassHeroAsset = 'fallback'; })
      .finally(() => { this.compassHeroLoading = false; });
  }

  private buildLighting(): void {
    this.scene.add(new THREE.HemisphereLight('#ead8b8', '#1b211a', 0.68));

    const keyLight = new THREE.DirectionalLight('#f3d6a2', 1.95);
    keyLight.position.set(4.5, 9.5, 4.0);
    keyLight.castShadow = true;
    const shadowMapSize = this.isConstrainedDevice ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 22;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#9eaaa5', 0.62);
    rimLight.position.set(-5.5, 4.5, -4.5);
    this.scene.add(rimLight);
  }

  private buildWorkbench(): void {
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.2, 8.5),
      new THREE.MeshStandardMaterial({ map: createCuttingMatTexture(), roughness: 0.86, metalness: 0.05 })
    );
    matMesh.position.y = -0.1;
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    const deskBase = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.4, 10.5),
      new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.72, metalness: 0.04 })
    );
    deskBase.position.y = -0.35;
    deskBase.receiveShadow = true;
    this.scene.add(deskBase);

    const trayMat = new THREE.MeshStandardMaterial({ color: '#826c4d', metalness: 0.18, roughness: 0.64 });
    const trayFeltMat = new THREE.MeshStandardMaterial({ color: '#263d37', metalness: 0.08, roughness: 0.86 });
    this.screwTray = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 2.5), trayMat);
    this.screwTray.position.set(-3.35, 0.07, 0.25);
    this.screwTray.castShadow = true;
    this.screwTray.receiveShadow = true;
    this.scene.add(this.screwTray);
    this.screwTrayFrame = createWorkshopTrayFrame(1.75, 2.5, this.brassMat, trayFeltMat);
    this.screwTrayFrame.position.copy(this.screwTray.position);
    this.scene.add(this.screwTrayFrame);

    const partsTray = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 2.5), trayMat);
    partsTray.position.set(3.35, 0.07, 0.25);
    partsTray.castShadow = true;
    partsTray.receiveShadow = true;
    this.scene.add(partsTray);
    this.partsTrayFrame = createWorkshopTrayFrame(1.75, 2.5, this.brassMat, trayFeltMat);
    this.partsTrayFrame.position.copy(partsTray.position);
    this.scene.add(this.partsTrayFrame);
  }

  private buildAutomationMachines(): void {
    const { bath, oiler, bench } = this.machineVisuals;

    bath.position.set(-4.55, 0, -2.05);
    const bathBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.58, 1.12),
      new THREE.MeshStandardMaterial({ color: '#34423e', metalness: 0.78, roughness: 0.34 }));
    bathBase.position.y = 0.31;
    const bathRim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.0), this.brassMat);
    bathRim.position.y = 0.64;
    const bathTank = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.47, 0.68, 32), this.glassMat);
    bathTank.position.y = 0.98;
    this.bathWater = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.035, 32),
      new THREE.MeshStandardMaterial({ color: '#5b9f9a', transparent: true, opacity: 0.78, roughness: 0.18 }));
    this.bathWater.position.y = 0.88;
    this.bathRipple = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 48),
      new THREE.MeshStandardMaterial({ color: '#b5d9d0', metalness: 0.25, roughness: 0.2 }));
    this.bathRipple.rotation.x = Math.PI / 2;
    this.bathRipple.position.y = 0.91;
    bath.add(bathBase, bathRim, bathTank, this.bathWater, this.bathRipple);
    bath.traverse((object) => { if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).castShadow = true; });
    this.scene.add(bath);
    bath.visible = false;

    oiler.position.set(4.55, 0, -2.05);
    const oilerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.22, 32), this.darkBrassMat);
    oilerBase.position.y = 0.11;
    const oilerColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.78, 20), this.steelMat);
    oilerColumn.position.y = 0.58;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), this.brassMat);
    shoulder.position.y = 0.98;
    this.oilerArm.position.set(0, 0.98, 0);
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.14), this.brassMat);
    upperArm.position.set(0.22, 0.22, 0);
    upperArm.rotation.z = -0.58;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), this.darkBrassMat);
    elbow.position.set(0.43, 0.48, 0);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 16), this.steelMat);
    nozzle.position.set(0.52, -0.02, 0);
    nozzle.rotation.z = Math.PI;
    this.oilerArm.add(upperArm, elbow, nozzle);
    oiler.add(oilerBase, oilerColumn, shoulder, this.oilerArm);
    oiler.traverse((object) => { if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).castShadow = true; });
    this.scene.add(oiler);
    oiler.visible = false;

    bench.position.set(0, 0, -3.85);
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 1.25),
      new THREE.MeshStandardMaterial({ color: '#4b382b', roughness: 0.62, metalness: 0.12 }));
    benchTop.position.y = 0.12;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.95), this.darkBrassMat);
    plate.position.y = 0.25;
    bench.add(benchTop, plate);
    const gearA = new THREE.Mesh(createGearGeometry(0.36, 0.09, 12, 0.07), this.brassMat);
    gearA.position.set(-0.34, 0.34, 0);
    const gearB = new THREE.Mesh(createGearGeometry(0.28, 0.07, 10, 0.07), this.steelMat);
    gearB.position.set(0.28, 0.34, 0);
    bench.add(gearA, gearB);
    this.secondaryGears = [gearA, gearB];
    bench.traverse((object) => { if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).castShadow = true; });
    this.scene.add(bench);
    bench.visible = false;
  }

  public setAutomationState(state: { machines: { ultrasonic_bath: { unlocked: boolean; level: number }; automatic_oiler: { unlocked: boolean; level: number }; secondary_bench: { unlocked: boolean; level: number } } }): void {
    const bath = state.machines.ultrasonic_bath;
    const oiler = state.machines.automatic_oiler;
    const bench = state.machines.secondary_bench;
    this.machineVisuals.bath.visible = bath?.unlocked === true;
    this.machineVisuals.oiler.visible = oiler?.unlocked === true;
    this.machineVisuals.bench.visible = bench?.unlocked === true;
    if (bath?.unlocked) this.machineVisuals.bath.scale.setScalar(1 + Math.min(9, Math.max(0, bath.level - 1)) * 0.018);
    if (oiler?.unlocked) this.machineVisuals.oiler.scale.setScalar(1 + Math.min(9, Math.max(0, oiler.level - 1)) * 0.018);
    if (bench?.unlocked) this.machineVisuals.bench.scale.setScalar(1 + Math.min(9, Math.max(0, bench.level - 1)) * 0.018);
  }

  private buildStaticHousing(): void {
    this.scene.add(this.artifactGroup);
    this.artifactGroup.add(this.dynamicGroup);

    const baseOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.18, 0.56, 64), this.brassMat);
    this.instrumentCaseMesh = baseOuter;
    baseOuter.position.y = 0.28;
    baseOuter.castShadow = true;
    baseOuter.receiveShadow = true;
    this.artifactGroup.add(baseOuter);

    this.crownMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 24), this.darkBrassMat);
    this.crownMesh.rotation.x = Math.PI / 2;
    this.crownMesh.position.set(0, 0.34, -2.22);
    this.crownMesh.castShadow = true;
    this.crownMesh.userData = { role: 'crown' };
    this.artifactGroup.add(this.crownMesh);

    this.dialMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.76, 64),
      new THREE.MeshStandardMaterial({ map: this.dialTextures.compass, roughness: 0.58, metalness: 0.1 })
    );
    this.dialMesh.rotation.x = -Math.PI / 2;
    this.dialMesh.position.y = 0.57;
    this.dialMesh.receiveShadow = true;
    this.artifactGroup.add(this.dialMesh);

    this.rustMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.74, 48),
      new THREE.MeshStandardMaterial({ map: this.rustLayer.texture, transparent: true, roughness: 0.96, metalness: 0.1, depthWrite: false })
    );
    this.rustMesh.rotation.x = -Math.PI / 2;
    this.rustMesh.position.y = 0.77;
    this.rustMesh.userData = { role: 'rust' };
    this.artifactGroup.add(this.rustMesh);

    this.lidGroup.position.set(0, 0.62, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.16, 18, 64), this.brassMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.castShadow = true;
    this.lidGroup.add(bezel);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.06, 48), this.glassMat);
    glass.position.y = 0.04;
    this.lidGroup.add(glass);
    this.artifactGroup.add(this.lidGroup);

    this.spareGearMesh = new THREE.Mesh(createGearGeometry(0.54, 0.12, 12, 0.1), this.brassMat);
    this.spareGearMesh.position.set(3.35, 0.21, 0.85);
    this.spareGearMesh.castShadow = true;
    this.spareGearMesh.userData = { role: 'spareGear' };
    this.scene.add(this.spareGearMesh);
    this.spareGearHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#f0cf7b', transparent: true, opacity: 0.8 })
    );
    this.spareGearHalo.rotation.x = Math.PI / 2;
    this.spareGearHalo.position.set(3.35, 0.18, 0.85);
    this.spareGearHalo.userData = { role: 'spareGearHalo' };
    this.scene.add(this.spareGearHalo);
    this.spareGearHitArea = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.32, 32),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    this.spareGearHitArea.position.set(3.35, 0.21, 0.85);
    this.spareGearHitArea.userData = { role: 'spareGearHitArea' };
    this.scene.add(this.spareGearHitArea);
  }

  private clearDynamicParts(): void {
    this.compassHeroRuntime?.unmount();
    this.instrumentComponentRegistry.clear();
    delete this.renderer.domElement.dataset.instrumentComponentIds;
    while (this.dynamicGroup.children.length > 0) {
      const child = this.dynamicGroup.children[0];
      child.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          if (![this.brassMat, this.darkBrassMat, this.steelMat, this.rustedGearMat, this.glassMat].includes(material as THREE.MeshStandardMaterial)) material.dispose();
        }
      });
      this.dynamicGroup.remove(child);
    }
    this.returnedGears.forEach((gear) => { gear.parent?.remove(gear); gear.geometry.dispose(); });
    this.returnedGears.length = 0;
    this.gearReturnAnimation = null;
    this.replacementGearAnimation = null;
    this.gearTransitionBusy = false;
    this.spareGearMesh.visible = true;
    this.spareGearHalo.visible = true;
    this.spareGearHitArea.visible = true;
    this.screws = [];
    this.pivots = [];
    this.extraGears = [];
    this.gearAssemblies = [];
    this.gearTrain = null;
    this.replacementGear = null;
    this.replacementMounted = false;
    this.cancelDiagnosticInspection();
    this.alignmentRings = [];
    this.diagnosticFaultVisuals.length = 0;
    this.hydraulicValves = [];
    this.hydraulicFloats = [];
    this.hydraulicValveStates = [];
    this.mainspringMesh = null;
    this.balanceWheelGroup = null;
    this.regulatorLever = null;
    this.needleGroup = new THREE.Group();
  }

  private assertInstrumentBindings(componentIds: readonly string[]): void {
    const missing = this.instrumentComponentRegistry.getMissingComponentIds(componentIds);
    if (missing.length) throw Error(missing.join());
    this.syncInstrumentComponentDebugData();
  }

  private instrumentPivotTargets(): THREE.Object3D[] {
    if (this.blueprint.kind === 'compass') return this.getCompassPivotTargets();
    if (this.blueprint.kind === 'pocket_watch') return this.getPocketWatchPivotTargets();
    return this.pivots.map((pivot) => pivot.mesh);
  }

  private getPocketWatchComponent(componentId: string): THREE.Object3D | null {
    if (this.blueprint.kind !== 'pocket_watch') return null;
    return this.instrumentComponentRegistry.get(POCKET_WATCH_COMPONENT_IDS, componentId);
  }

  private requirePocketWatchComponent(componentId: string): THREE.Object3D {
    const object = this.getPocketWatchComponent(componentId);
    if (!object) throw new Error(`Pocket-watch scene component "${componentId}" is not bound.`);
    return object;
  }

  private getPocketWatchPivotTargets(): THREE.Object3D[] {
    return ['pivot-01', 'pivot-02', 'pivot-03', 'hand-pivot', 'balance-pivot'].map((componentId) => this.requirePocketWatchComponent(componentId));
  }

  private syncInstrumentComponentDebugData(): void {
    if (!import.meta.env.DEV) return;
    this.renderer.domElement.dataset.instrumentComponentIds = this.instrumentComponentRegistry.getBoundIds().join(',');
  }

  private getCompassComponent(componentId: string): THREE.Object3D | null {
    if (this.blueprint.kind !== 'compass') return null;
    return this.instrumentComponentRegistry.get(COMPASS_COMPONENT_IDS, componentId);
  }

  private requireCompassComponent(componentId: string): THREE.Object3D {
    const object = this.getCompassComponent(componentId);
    if (!object) throw new Error(`Compass scene component "${componentId}" is not bound.`);
    return object;
  }

  private getCompassPivotTargets(): THREE.Object3D[] {
    return ['pivot-01', 'pivot-02', 'needle-pivot'].map((componentId) => this.requireCompassComponent(componentId));
  }

  private getCompassBearingPivotItem(): PivotItem {
    const object = this.requireCompassComponent('needle-pivot');
    const pivot = this.pivots.find((item) => item.mesh === object);
    if (!pivot) throw new Error('Compass needle pivot is not registered in the active pivot lifecycle.');
    return pivot;
  }

  private rebuildArtifact(kind: ArtifactKind): void {
    this.clearDynamicParts();
    this.blueprint = ARTIFACT_BLUEPRINTS[kind];
    const componentIds = kind === 'compass' ? COMPASS_COMPONENT_IDS
      : kind === 'pocket_watch' ? POCKET_WATCH_COMPONENT_IDS
        : kind === 'astrolabe' ? ASTROLABE_COMPONENT_IDS : null;
    const bindComponent = (id: string, object: THREE.Object3D): void => this.instrumentComponentRegistry.bind(componentIds!, id, object);
    if (componentIds) {
      bindComponent('root', this.artifactGroup);
      bindComponent('case', this.instrumentCaseMesh);
      bindComponent('plate', this.dynamicGroup);
    }

    (this.dialMesh.material as THREE.MeshStandardMaterial).map = this.dialTextures[kind];
    (this.dialMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    const mountGear = (mesh: THREE.Mesh, x: number, z: number, role: string, teeth: number): GearAssembly => {
      const assembly = new GearAssembly(
        mesh,
        new THREE.Vector3(x, 0.58, z),
        new THREE.MeshStandardMaterial({ color: '#a82834', roughness: 0.22, metalness: 0.45 }),
        new THREE.MeshPhysicalMaterial({ color: '#f5b841', transparent: true, opacity: 0.88, roughness: 0.05 }),
        role,
        teeth,
      );
      this.dynamicGroup.add(assembly.root);
      this.gearAssemblies.push(assembly);
      if (kind === 'astrolabe') {
        const suffix = `0${this.gearAssemblies.length}`;
        bindComponent(`gear-${suffix}`, assembly.root);
        bindComponent(`pivot-${suffix}`, assembly.bearing);
      }
      this.extraGears.push(mesh);
      assembly.bearing.userData.index = this.pivots.length;
      this.pivots.push({ mesh: assembly.bearing, dropMesh: assembly.oilDrop, oiled: false });
      return assembly;
    };

    // Every gear is mounted on a shared local frame with its ruby bearing.
    const driveX = kind === 'compass' ? -0.66 : -0.78;
    const driveAssembly = mountGear(new THREE.Mesh(createGearGeometry(0.56, 0.14, 14, 0.09), this.brassMat), driveX, 0.38, 'drive', 14);
    if (kind === 'compass') {
      bindComponent('gear-01', driveAssembly.root);
      bindComponent('pivot-01', driveAssembly.bearing);
    } else if (kind === 'pocket_watch') {
      bindComponent('gear-01', driveAssembly.root);
      bindComponent('pivot-01', driveAssembly.bearing);
    }

    const brokenX = kind === 'compass' ? 0.32 : 0.18;
    const brokenAssembly = mountGear(
      new THREE.Mesh(createGearGeometry(0.54, 0.12, 12, 0.1), this.rustedGearMat),
      brokenX,
      0.42,
      'replaceable',
      12,
    );
    this.brokenGearMesh = brokenAssembly.gear;
    if (kind === 'compass') {
      // Bind the persistent assembly frame so the ID survives mesh replacement.
      bindComponent('gear-02', brokenAssembly.root);
      bindComponent('pivot-02', brokenAssembly.bearing);
    } else if (kind === 'pocket_watch') {
      bindComponent('gear-02', brokenAssembly.root);
      bindComponent('pivot-02', brokenAssembly.bearing);
    }

    if (this.blueprint.gearCount >= 3) {
      const thirdAssembly = mountGear(new THREE.Mesh(createGearGeometry(0.42, 0.1, 10, 0.08), this.steelMat), 0.84, -0.34, 'train-3', 10);
      if (kind === 'pocket_watch') {
        bindComponent('gear-03', thirdAssembly.root);
        bindComponent('pivot-03', thirdAssembly.bearing);
      }
    }
    if (this.blueprint.gearCount >= 4) {
      mountGear(new THREE.Mesh(createGearGeometry(0.38, 0.09, 10, 0.08), this.brassMat), -0.58, -0.68, 'train-4', 10);
    }
    if (this.blueprint.gearCount >= 5) {
      mountGear(new THREE.Mesh(createGearGeometry(0.31, 0.075, 9, 0.07), this.steelMat), 0.95, 0.78, 'train-5', 9);
    }
    if (this.blueprint.gearCount >= 6) {
      mountGear(new THREE.Mesh(createGearGeometry(0.28, 0.07, 8, 0.07), this.brassMat), -0.98, 0.78, 'train-6', 8);
    }
    this.gearTrain = new GearTrainAnimator(this.gearAssemblies);

    if (this.blueprint.specialMechanic === 'astrolabe_alignment') {
      [1.02, 1.34, 1.62].forEach((radius, index) => {
        const ringMaterial = (index === 1 ? this.steelMat : this.brassMat).clone();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, index === 1 ? 0.035 : 0.025, 10, 96), ringMaterial);
        ring.rotation.x = Math.PI / 2;
        ring.userData = { role: 'ring', index };
        ring.castShadow = true;
        const ringPivot = new THREE.Group();
        ringPivot.position.y = 0.84 + index * 0.012;
        const pivotJewel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.035, 16),
          (this.gearAssemblies[0].bearing.material as THREE.Material).clone(),
        );
        ringPivot.add(pivotJewel, ring);
        this.dynamicGroup.add(ringPivot);
        this.pivots.push({ mesh: pivotJewel, dropMesh: pivotJewel, oiled: false });
        this.alignmentRings.push(ring);
        const suffix = `0${index + 1}`;
        bindComponent(`ring-pivot-${suffix}`, ringPivot);
        bindComponent(`ring-${suffix}`, ring);
      });
    }

    if (this.blueprint.specialMechanic === 'hydraulic_calibration') {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 32),
        new THREE.MeshPhysicalMaterial({ color: '#8bb7aa', transparent: true, opacity: 0.32, roughness: 0.12 }));
      tank.position.set(0, 1.02, -1.08);
      this.dynamicGroup.add(tank);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 32),
        new THREE.MeshStandardMaterial({ color: '#5b9f9a', transparent: true, opacity: 0.72, roughness: 0.18 }));
      water.position.set(0, 0.9, -1.08);
      this.dynamicGroup.add(water);
      [-1, 0, 1].forEach((slot, index) => {
        const valve = new THREE.Group();
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 24), this.brassMat);
        wheel.rotation.x = Math.PI / 2;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), this.steelMat);
        hub.rotation.x = Math.PI / 2;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), this.darkBrassMat);
        handle.position.y = 0.19;
        wheel.userData.valveIndex = index; hub.userData.valveIndex = index; handle.userData.valveIndex = index;
        valve.add(wheel, hub, handle);
        valve.position.set(slot * 0.82, 0.78, 0.9);
        valve.userData = { role: 'hydraulicValve', index };
        this.dynamicGroup.add(valve);
        this.hydraulicValves.push(valve);
        this.hydraulicValveStates.push(0);
      });
      [-0.58, 0.58].forEach((x) => {
        const float = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), this.brassMat);
        float.position.set(x, 0.7, -1.08);
        this.dynamicGroup.add(float);
        this.hydraulicFloats.push(float);
      });
    }

    if (this.blueprint.hasMainspring) {
      this.mainspringMesh = createMainspringMesh(this.darkBrassMat);
      this.mainspringMesh.position.set(0.05, 0.62, -0.65);
      this.dynamicGroup.add(this.mainspringMesh);
      if (kind === 'pocket_watch') bindComponent('mainspring', this.mainspringMesh);
    }

    if (this.blueprint.hasCalibration && !this.blueprint.specialMechanic) {
      this.regulatorLever = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.08, 0.72),
        new THREE.MeshStandardMaterial({ color: '#d9534f', metalness: 0.55, roughness: 0.3 })
      );
      this.regulatorLever.position.set(0, 0.69, 0.92);
      this.regulatorLever.rotation.y = 0.52;
      this.regulatorLever.userData = { role: 'regulator', calibrationStep: 0 };
      this.regulatorLever.castShadow = true;
      this.dynamicGroup.add(this.regulatorLever);
    }

    // Non-gear center bearing: the needle's central axis remains fixed.
    if (['compass', 'pocket_watch', 'chronograph'].includes(kind)) {
      const [x, y, z] = this.blueprint.pivotPositions[this.blueprint.pivotPositions.length - 1];
      const jewel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.05, 24),
        new THREE.MeshStandardMaterial({ color: '#a82834', roughness: 0.22, metalness: 0.45 }),
      );
      jewel.position.set(x, y, z);
      jewel.userData = { role: 'pivot', index: this.pivots.length };
      this.dynamicGroup.add(jewel);
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 12),
        new THREE.MeshPhysicalMaterial({ color: '#f5b841', transparent: true, opacity: 0.88, roughness: 0.05 }),
      );
      drop.position.set(x, y + 0.03, z);
      drop.scale.setScalar(0.01);
      this.dynamicGroup.add(drop);
      this.pivots.push({ mesh: jewel, dropMesh: drop, oiled: false });
      if (kind === 'compass') bindComponent('needle-pivot', jewel);
      if (kind === 'pocket_watch') bindComponent('hand-pivot', jewel);
    }

    if (kind === 'pocket_watch') {
      const balancePosition = this.blueprint.balancePivotPosition;
      if (!balancePosition) throw new Error('Pocket-watch blueprint is missing its balance pivot position.');
      const balancePivot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.045, 20),
        new THREE.MeshStandardMaterial({ color: '#a82834', roughness: 0.22, metalness: 0.45 }),
      );
      balancePivot.name = 'pocket-watch-balance-pivot';
      balancePivot.position.set(...balancePosition);
      balancePivot.userData = { role: 'pivot', index: this.pivots.length };
      this.dynamicGroup.add(balancePivot);
      const balanceOilDrop = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 14, 10),
        new THREE.MeshPhysicalMaterial({ color: '#f5b841', transparent: true, opacity: 0.88, roughness: 0.05 }),
      );
      balanceOilDrop.position.set(balancePosition[0], balancePosition[1] + 0.03, balancePosition[2]);
      balanceOilDrop.scale.setScalar(0.01);
      this.dynamicGroup.add(balanceOilDrop);
      this.pivots.push({ mesh: balancePivot, dropMesh: balanceOilDrop, oiled: false });
      bindComponent('balance-pivot', balancePivot);
      // A real balance assembly replaces the former contract-only placeholder.
      // Its rim and spokes oscillate around the central jewel; the regulator fork
      // remains a child of the stable balance-wheel component frame.
      this.balanceWheelGroup = new THREE.Group();
      this.balanceWheelGroup.name = 'pocket-watch-balance-wheel';
      this.balanceWheelGroup.position.set(...balancePosition);
      const balanceRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.035, 8, 48),
        this.steelMat,
      );
      balanceRim.rotation.x = Math.PI / 2;
      balanceRim.castShadow = true;
      const balanceSpokeA = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.66), this.brassMat);
      const balanceSpokeB = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.035, 0.045), this.brassMat);
      balanceSpokeA.castShadow = true;
      balanceSpokeB.castShadow = true;
      const balanceHub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 20), this.darkBrassMat);
      balanceHub.castShadow = true;
      this.balanceWheelGroup.add(balanceRim, balanceSpokeA, balanceSpokeB, balanceHub);
      this.dynamicGroup.add(this.balanceWheelGroup);
      bindComponent('balance-wheel', this.balanceWheelGroup);

      // The regulator fork is anchored to the plate, not parented to the
      // oscillating balance wheel. Its own stable ID keeps repair interaction
      // separate from the moving balance assembly.
      this.regulatorLever = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.04, 0.28),
        new THREE.MeshStandardMaterial({ color: '#d9534f', metalness: 0.55, roughness: 0.3 }),
      );
      this.regulatorLever.name = 'regulator-lever';
      const forkProngMaterial = this.regulatorLever.material;
      const forkProngA = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.16), forkProngMaterial);
      const forkProngB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.16), forkProngMaterial);
      forkProngA.position.set(-0.075, 0, 0.18);
      forkProngB.position.set(0.075, 0, 0.18);
      forkProngA.castShadow = true;
      forkProngB.castShadow = true;
      this.regulatorLever.add(forkProngA, forkProngB);
      this.regulatorLever.position.set(balancePosition[0] + 0.29, balancePosition[1] + 0.045, balancePosition[2] - 0.02);
      this.regulatorLever.rotation.y = 0.52;
      this.regulatorLever.userData = { role: 'regulator', calibrationStep: 0 };
      this.regulatorLever.castShadow = true;
      this.dynamicGroup.add(this.regulatorLever);
      bindComponent('regulator-fork', this.regulatorLever);
    }

    this.needleGroup.position.set(0, 0.72, 0);
    if (kind === 'compass') {
      const nHalf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 4), new THREE.MeshStandardMaterial({ color: '#b52b2b', metalness: 0.7, roughness: 0.25 }));
      nHalf.rotation.x = -Math.PI / 2;
      nHalf.position.z = -0.66;
      const sHalf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 4), this.steelMat);
      sHalf.rotation.x = Math.PI / 2;
      sHalf.position.z = 0.66;
      this.needleGroup.add(nHalf, sHalf);
    } else {
      const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 1.35), this.brassMat);
      minuteHand.position.z = -0.52;
      const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.9), this.steelMat);
      hourHand.position.set(0.32, 0.02, -0.18);
      hourHand.rotation.y = -1.05;
      this.needleGroup.add(minuteHand, hourHand);
    }
    this.dynamicGroup.add(this.needleGroup);
    if (kind === 'compass') {
      bindComponent('needle', this.needleGroup);
      this.assertInstrumentBindings(COMPASS_COMPONENT_IDS);
    } else if (kind === 'pocket_watch') {
      bindComponent('watch-hands', this.needleGroup);
      this.assertInstrumentBindings(POCKET_WATCH_COMPONENT_IDS);
    } else if (kind === 'astrolabe') {
      this.assertInstrumentBindings(ASTROLABE_COMPONENT_IDS);
    }

    const count = this.blueprint.screwCount;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI * 0.25;
      const screwGroup = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.09, count === 6 ? 6 : 20), this.steelMat);
      head.castShadow = true;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.035), new THREE.MeshStandardMaterial({ color: '#1b1d1e', roughness: 0.9 }));
      slot.position.y = 0.04;
      screwGroup.add(head, slot);

      const startPos = new THREE.Vector3(Math.cos(a) * this.blueprint.screwRadius, 0.76, Math.sin(a) * this.blueprint.screwRadius);
      const trayColumns = 2;
      const trayRows = Math.ceil(count / trayColumns);
      const trayDepth = Math.max(2.5, trayRows * 0.52 + 0.42);
      const trayWidth = 1.75;
      this.screwTray.geometry.dispose();
      this.screwTray.geometry = new THREE.BoxGeometry(trayWidth, 0.14, trayDepth);
      this.screwTray.position.set(-3.35, 0.07, 0.25);
      this.screwTrayFrame.scale.z = trayDepth / 2.5;
      const col = i % trayColumns === 0 ? -0.35 : 0.35;
      const row = Math.floor(i / trayColumns);
      const trayPos = new THREE.Vector3(-3.35 + col, 0.19, 0.25 - trayDepth / 2 + 0.34 + row * 0.52);
      screwGroup.position.copy(startPos);
      screwGroup.userData = { role: 'screw', index: i };
      this.dynamicGroup.add(screwGroup);

      this.screws.push({ mesh: screwGroup, removed: false, progress: 0, startPos, trayPos });
    }
    if (kind === 'compass') {
      if (this.compassHeroRuntime) this.compassHeroRuntime.mount();
      else this.loadCompassHeroAsset();
    }
  }

  /** Projects a compact, overlapping brush grid across the real rust disc for pointer-driven QA. */
  public getWorkshopRustBrushPoints(): Array<{ x: number; y: number }> {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();
    const rect = this.renderer.domElement.getBoundingClientRect();
    const points: Array<{ x: number; y: number }> = [];
    for (let row = 0; row <= 6; row += 1) {
      const z = -1.5 + row * 0.5;
      for (let column = 0; column <= 6; column += 1) {
        const x = -1.5 + column * 0.5;
        if (x * x + z * z > 1.65 * 1.65) continue;
        const world = this.rustMesh.localToWorld(new THREE.Vector3(x, z, 0));
        const projected = world.project(this.camera);
        if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) continue;
        points.push({
          x: rect.left + ((projected.x + 1) * 0.5) * rect.width,
          y: rect.top + ((1 - projected.y) * 0.5) * rect.height,
        });
      }
    }
    return points;
  }

  /** Returns a live projected point for the next real workshop action. */
  public getWorkshopInteractionPoint(): { x: number; y: number } | null {
    const snapshot = this.getSnapshot();
    let target: THREE.Object3D | null = null;
    if (this.currentTool === 'screwdriver') {
      target = this.screws.find((screw) => !screw.removed)?.mesh ?? null;
    } else if (this.currentTool === 'brush' && snapshot.screwsRemoved === snapshot.screwsTotal && snapshot.rustCleanPercent < 100) {
      target = this.rustMesh;
    } else if (this.currentTool === 'tweezers' && snapshot.screwsRemoved === snapshot.screwsTotal) {
      target = !this.hasBrokenGearRemoved ? this.brokenGearMesh : !this.gearReplaced ? this.spareGearHitArea : null;
    } else if (this.currentTool === 'oil' && snapshot.screwsRemoved === snapshot.screwsTotal) {
      target = this.pivots.find((pivot) => !pivot.oiled)?.mesh ?? null;
    }
    if (!target || !target.visible) return null;
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();
    target.updateWorldMatrix(true, true);
    const center = new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3());
    const projected = center.project(this.camera);
    if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + ((projected.x + 1) * 0.5) * rect.width,
      y: rect.top + ((1 - projected.y) * 0.5) * rect.height,
    };
  }

  public getWorkshopProgress(): WorkshopProgressSnapshot {
    return {
      schemaVersion: 1,
      orderNumber: this.orderNumber,
      removedScrewIndices: this.screws.flatMap((screw, index) => screw.removed ? [index] : []),
      rustCleanPercent: Math.round(this.rustLayer.getCleanRatio() * 100),
      hasBrokenGearRemoved: this.hasBrokenGearRemoved,
      gearReplaced: this.gearReplaced,
      cleanedPivotIndices: this.pivots.flatMap((pivot, index) => pivot.mesh.userData.cleaned === true ? [index] : []),
      oiledPivotIndices: this.pivots.flatMap((pivot, index) => pivot.oiled ? [index] : []),
      cleanedRingIndices: this.alignmentRings.flatMap((ring, index) => ring.userData.trackClean === true ? [index] : []),
      lubricatedRingIndices: this.alignmentRings.flatMap((ring, index) => ring.userData.lubricated === true ? [index] : []),
      calibrated: this.calibrated,
      calibrationStep: Math.max(0, Math.min(3, Number(this.regulatorLever?.userData.calibrationStep ?? 0))),
      ringRotations: this.alignmentRings.map((ring) => ring.rotation.y),
      ringCalibrated: this.alignmentRings.map((ring) => ring.userData.calibrated === true),
      hydraulicValveStates: [...this.hydraulicValveStates],
      isCertified: this.isCertified,
      restorationCertificationPassed: this.restorationCertificationPassed,
    };
  }

  /** Restores only validated, same-order workshop progress; no reward callback is replayed. */
  public restoreWorkshopProgress(value: unknown): boolean {
    if (!isValidWorkshopProgressSnapshot(
      value,
      this.orderNumber,
      this.screws.length,
      this.pivots.length,
      this.alignmentRings.length,
      this.blueprint.hasCalibration,
      Boolean(this.regulatorLever),
    )) return false;
    const progress = value;
    const replacementAssembly = this.gearAssemblies.find((item) => item.root.userData.gearRole === 'replaceable');
    if (progress.gearReplaced && (!replacementAssembly || !progress.hasBrokenGearRemoved)) return false;
    if (progress.ringRotations.length !== this.alignmentRings.length
      || progress.ringCalibrated.length !== this.alignmentRings.length
      || progress.hydraulicValveStates.length !== this.hydraulicValves.length) return false;
    const requiresRestorationTest = ['compass', 'pocket_watch', 'astrolabe'].includes(this.blueprint.kind);
    if (requiresRestorationTest && progress.isCertified && !progress.restorationCertificationPassed) return false;
    this.autoScrewActive = false;
    this.autoScrewAccumulator = 0;
    this.screws.forEach((screw, index) => {
      screw.removed = progress.removedScrewIndices.includes(index);
      screw.progress = screw.removed ? 1 : 0;
      screw.mesh.position.copy(screw.removed ? screw.trayPos : screw.startPos);
      screw.mesh.rotation.set(0, 0, 0);
    });
    this.rustLayer.setCleanRatio(progress.rustCleanPercent / 100);

    if (progress.hasBrokenGearRemoved) {
      this.gearAssemblies.find((item) => item.gear === this.brokenGearMesh)?.setAuthoredVisualEnabled(false);
      this.brokenGearMesh.updateWorldMatrix(true, false);
      this.scene.attach(this.brokenGearMesh);
      this.brokenGearMesh.position.set(3.35, 0.17, -0.45);
      this.hasBrokenGearRemoved = true;
      this.gearTransitionBusy = false;
    }
    if (progress.gearReplaced && replacementAssembly) {
      this.replacementGear = replacementAssembly.installReplacement(this.spareGearMesh, true);
      this.replacementGearTarget.copy(this.replacementGear.position);
      this.replacementGear.position.copy(this.replacementGearTarget);
      replacementAssembly.setAuthoredVisualEnabled(true);
      this.spareGearMesh.visible = false;
      this.spareGearHalo.visible = false;
      this.spareGearHitArea.visible = false;
      this.replacementMounted = true;
      this.gearReplaced = true;
      this.gearTransitionBusy = false;
    }
    this.pivots.forEach((pivot, index) => {
      pivot.mesh.userData.cleaned = progress.cleanedPivotIndices.includes(index);
      if (pivot.mesh.userData.cleaned) {
        const material = pivot.mesh.material as THREE.MeshStandardMaterial;
        material.color.set('#d75b62');
        material.roughness = 0.28;
      }
      pivot.oiled = progress.oiledPivotIndices.includes(index);
      pivot.dropMesh.scale.setScalar(pivot.oiled ? 1 : 0.01);
    });
    this.calibrated = progress.calibrated;
    if (this.regulatorLever) {
      this.regulatorLever.userData.calibrationStep = progress.calibrationStep;
      this.regulatorLever.rotation.y = progress.calibrated ? 0 : 0.52 + progress.calibrationStep * (Math.PI / 12);
      (this.regulatorLever.material as THREE.MeshStandardMaterial).color.set(progress.calibrated ? '#38b87c' : '#d99b42');
    }
    this.alignmentRings.forEach((ring, index) => {
      if (progress.ringRotations[index] !== undefined) ring.rotation.y = progress.ringRotations[index];
      ring.userData.trackClean = progress.cleanedRingIndices.includes(index);
      ring.userData.lubricated = progress.lubricatedRingIndices.includes(index);
      ring.userData.calibrated = progress.ringCalibrated[index] === true;
      if (ring.userData.lubricated) (ring.material as THREE.MeshStandardMaterial).color.set('#e6b95f');
      else if (ring.userData.trackClean) (ring.material as THREE.MeshStandardMaterial).color.set('#e2c77e');
    });
    this.hydraulicValveStates = [...progress.hydraulicValveStates];
    this.hydraulicValves.forEach((valve, index) => {
      const state = this.hydraulicValveStates[index] ?? 0;
      valve.rotation.y = state * (Math.PI / 2);
    });
    this.isCertified = progress.isCertified;
    this.restorationCertificationPassed = progress.restorationCertificationPassed;
    this.lidOpenProgress = progress.removedScrewIndices.length === this.screws.length ? 1 : 0;
    this.emitSnapshot();
    return true;
  }

  public setGameplayModifiers(modifiers: { brushEfficiency?: number; ratchetSpeed?: number; autoScrewDelay?: number }): void {
    if (Number.isFinite(modifiers.brushEfficiency)) this.brushEfficiency = Math.max(1, Math.min(3, modifiers.brushEfficiency!));
    if (Number.isFinite(modifiers.ratchetSpeed)) this.ratchetSpeed = Math.max(1, Math.min(2, modifiers.ratchetSpeed!));
    if (Number.isFinite(modifiers.autoScrewDelay)) this.autoScrewDelay = Math.max(0, Math.min(2, modifiers.autoScrewDelay!));
  }

  public setTool(tool: ToolType): void {
    this.currentTool = tool;
    this.toolCursor.setTool(tool);
  }

  /**
   * Arms a one-shot inspection against the actual meshes used by the active instrument.
   * Evidence is recorded only after the player raycasts one of those meshes.
   */
  /** The final wind/stamp action stays locked until the post-assembly test bench passes. */
  public setRestorationCertificationPassed(passed: boolean): void {
    this.restorationCertificationPassed = passed;
    this.emitSnapshot();
  }

  /** Starts a timed observation window over live scene transforms for a final test. */
  public beginRestorationMeasurement(
    stepId: string,
    onCompleted: (reading: RuntimeMechanicalReading | null) => void,
  ): boolean {
    if (!isRuntimeRestorationStep(stepId) || !this.getSnapshot().readyToTest || this.pendingRuntimeMeasurement) return false;
    this.pendingRuntimeMeasurement = {
      stepId,
      startedAt: this.simulationElapsed,
      samples: [],
      onCompleted,
    };
    return true;
  }

  public cancelRestorationMeasurement(): void {
    const pending = this.pendingRuntimeMeasurement;
    this.pendingRuntimeMeasurement = null;
    pending?.onCompleted(null);
  }

  private sampleRuntimeRestorationMeasurement(): void {
    const pending = this.pendingRuntimeMeasurement;
    if (!pending) return;

    const elapsedSeconds = this.simulationElapsed;
    pending.samples.push({
      elapsedSeconds,
      needleAngle: this.needleGroup.rotation.y,
      primaryGearAngle: this.gearAssemblies[0]?.gear.rotation.y ?? 0,
      ringOffsetX: this.alignmentRings[0]?.position.x ?? 0,
      ringAngle: this.alignmentRings[0]?.rotation.z ?? 0,
    });

    if (elapsedSeconds - pending.startedAt < 2.1) return;
    this.pendingRuntimeMeasurement = null;
    pending.onCompleted(measureRuntimeRestorationStep(pending.stepId, pending.samples));
  }

  public setDiagnosticCase(caseId: string | null): void {
    this.cancelDiagnosticInspection();
    this.cancelRestorationMeasurement();
    this.setDiagnosticMechanicalState(caseId ? createDiagnosticMechanicalState(caseId) : null);
    this.completedDiagnosticRepairIds.clear();
    this.pendingDiagnosticRepair = null;
    const misalignedCompass = caseId === 'compass-axis-alignment';
    this.needleGroup.position.x = misalignedCompass ? 0.035 : 0;
    const contaminatedBearing = caseId === 'compass-bearing-friction';
    const contaminatedPivot = contaminatedBearing && this.blueprint.kind === 'compass'
      ? this.getCompassBearingPivotItem()
      : null;
    this.pivots.forEach((pivot) => {
      const isContaminated = contaminatedBearing && (contaminatedPivot ? pivot === contaminatedPivot : false);
      const material = pivot.mesh.material as THREE.MeshStandardMaterial;
      material.color.set(isContaminated ? '#76505a' : '#a82834');
      material.roughness = isContaminated ? 0.72 : 0.22;
      pivot.mesh.userData.cleaned = false;
    });
    const contaminatedTrack = caseId === 'astrolabe-ring-friction';
    this.alignmentRings.forEach((ring) => {
      (ring.material as THREE.MeshStandardMaterial).color.set(contaminatedTrack ? '#72543b' : (ring.userData.index === 1 ? '#bccad4' : '#c5a45f'));
      ring.userData.trackClean = false;
      ring.userData.lubricated = false;
      ring.userData.calibrated = false;
    });
    if (this.regulatorLever) {
      const springContact = caseId === 'pocket-watch-regulation-drift';
      const regulatorHomeY = this.blueprint.kind === 'pocket_watch' ? 0.735 : 0.69;
      this.regulatorLever.position.y = springContact ? regulatorHomeY - 0.015 : regulatorHomeY;
      const material = this.regulatorLever.material as THREE.MeshStandardMaterial;
      material.color.set(springContact ? '#e0a13a' : '#d9534f');
    }
  }

  /** Clears diagnostic-only overlays and offsets without resetting completed workshop repairs. */
  public clearDiagnosticCasePresentation(): void {
    this.cancelDiagnosticInspection();
    this.cancelRestorationMeasurement();
    this.setDiagnosticMechanicalState(null);
    this.completedDiagnosticRepairIds.clear();
    this.pendingDiagnosticRepair = null;
    this.needleGroup.position.x = 0;
    if (this.regulatorLever) {
      const regulatorHomeY = this.blueprint.kind === 'pocket_watch' ? 0.735 : 0.69;
      this.regulatorLever.position.y = regulatorHomeY;
      const material = this.regulatorLever.material as THREE.MeshStandardMaterial;
      const calibrationStep = Number(this.regulatorLever.userData.calibrationStep ?? 0);
      material.color.set(this.calibrated ? '#38b87c' : calibrationStep > 0 ? '#d99b42' : '#d9534f');
    }
  }

  /** Synchronize scene motion with the authoritative diagnostic domain state. */
  public setDiagnosticMechanicalState(state: DiagnosticMechanicalState | null): void {
    this.diagnosticMechanicalState = state;
    this.diagnosticMechanicalProfile = state ? getDiagnosticMechanicalProfileForState(state) : null;
    this.applyDiagnosticFaultVisuals(state);
  }

  private clearDiagnosticFaultVisuals(): void {
    for (const visual of this.diagnosticFaultVisuals) {
      visual.parent?.remove(visual);
      visual.geometry.dispose();
    }
    this.diagnosticFaultVisuals.length = 0;
  }

  /**
   * Give simulated faults a readable physical signature on the affected parts.
   * Residue meshes are deliberately lightweight and share the existing patina material.
   */
  private applyDiagnosticFaultVisuals(state: DiagnosticMechanicalState | null): void {
    this.clearDiagnosticFaultVisuals();

    const toothWear = state?.toothProfileLoss ?? 0;
    if (this.brokenGearMesh) {
      this.brokenGearMesh.geometry.dispose();
      this.brokenGearMesh.geometry = createGearGeometry(0.54, 0.12, 12, 0.1, toothWear / 100);
    }

    if (!state) return;

    const addResidue = (position: THREE.Vector3, radius: number, count: number, size: number, phase = 0): void => {
      for (let index = 0; index < count; index++) {
        const angle = phase + (index / count) * Math.PI * 2;
        const fleck = new THREE.Mesh(
          new THREE.SphereGeometry(size * (index % 3 === 0 ? 1.25 : 1), 7, 5),
          this.rustedGearMat,
        );
        fleck.position.set(
          position.x + Math.cos(angle) * radius,
          position.y,
          position.z + Math.sin(angle) * radius,
        );
        fleck.castShadow = false;
        fleck.receiveShadow = false;
        fleck.userData = { role: 'diagnostic-residue' };
        this.dynamicGroup.add(fleck);
        this.diagnosticFaultVisuals.push(fleck);
      }
    };

    if (state.bearingContamination > 5) {
      const affectedPivots = state.caseId === 'compass-bearing-friction' ? [this.getCompassBearingPivotItem()] : this.pivots;
      this.dynamicGroup.updateWorldMatrix(true, false);
      for (const pivot of affectedPivots) {
        const position = pivot.mesh.getWorldPosition(new THREE.Vector3());
        this.dynamicGroup.worldToLocal(position);
        position.y += 0.035;
        addResidue(position, 0.072, Math.max(3, Math.round(state.bearingContamination / 6)), 0.012, 0.18);
      }
    }

    if (state.trackContamination > 5) {
      for (const ring of this.alignmentRings) {
        const radius = Number((ring.geometry as THREE.TorusGeometry).parameters.radius);
        const position = ring.position.clone();
        position.y += 0.028;
        addResidue(position, radius, Math.max(5, Math.round(state.trackContamination / 2)), 0.014, Number(ring.userData.index) * 0.31);
      }
    }
  }

  public armDiagnosticRepair(
    interventionId: string,
    onCompleted: (interventionId: string) => void,
  ): boolean {
    const supported = new Set([
      'clean-bearing', 'lubricate-bearing', 'realign-axis', 'replace-worn-gear',
      'verify-mesh', 'adjust-regulator', 'realign-concentric-axis', 'calibrate-rings',
      'clean-ring-track', 'lubricate-ring-bearing',
    ]);
    if (!supported.has(interventionId) || this.pendingDiagnosticRepair) return false;
    const pivotTargets = this.diagnosticMechanicalProfile?.caseId === 'compass-bearing-friction'
      ? [this.getCompassBearingPivotItem().mesh]
      : this.instrumentPivotTargets();
    const ringTargets = this.alignmentRings;
    const axisTargets = this.blueprint.kind === 'compass'
      ? [this.requireCompassComponent('needle'), ...this.getCompassPivotTargets()]
      : this.blueprint.kind === 'pocket_watch'
        ? [this.requirePocketWatchComponent('watch-hands'), this.requirePocketWatchComponent('balance-wheel'), ...this.getPocketWatchPivotTargets()]
        : [...this.needleGroup.children, ...this.pivots.map((pivot) => pivot.mesh)];
    const targetsByIntervention: Record<string, THREE.Object3D[]> = {
      'clean-bearing': pivotTargets,
      'lubricate-bearing': pivotTargets,
      'realign-axis': axisTargets,
      'replace-worn-gear': [this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.brokenGearMesh, this.spareGearHitArea],
      'verify-mesh': this.replacementGear
        ? [this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.replacementGear]
        : [],
      'adjust-regulator': this.blueprint.kind === 'pocket_watch'
        ? [this.requirePocketWatchComponent('regulator-fork')]
        : this.regulatorLever ? [this.regulatorLever] : [],
      'realign-concentric-axis': ringTargets,
      'calibrate-rings': ringTargets,
      'clean-ring-track': ringTargets,
      'lubricate-ring-bearing': ringTargets,
    };
    const targets = (targetsByIntervention[interventionId] ?? []).filter((target) => target?.visible);
    if (targets.length === 0) return false;
    this.clearDiagnosticInspectionHelpers();
    for (const target of targets) {
      const helper = new THREE.BoxHelper(target, '#e2c77e');
      this.diagnosticInspectionHelpers.push(helper);
      this.scene.add(helper);
    }
    // Keep the camera fixed for the complete repair interaction. A stale
    // hover-pan target otherwise shifts small pivots and rings away from the
    // coordinates projected for inspection.
    this.cameraPan.set(0, 0);
    this.cameraPanCurrent.set(0, 0);
    this.cameraTargetOffset.set(0, 0);
    this.pendingDiagnosticRepair = {
      interventionId,
      onCompleted,
      stage: interventionId === 'replace-worn-gear' ? 'remove-gear' : 'install-gear',
      brushSamples: 0,
    };
    return true;
  }

  public cancelDiagnosticRepair(): void {
    this.pendingDiagnosticRepair = null;
    this.clearDiagnosticInspectionHelpers();
  }

  private completeDiagnosticRepair(): void {
    const pending = this.pendingDiagnosticRepair;
    if (!pending) return;
    this.completedDiagnosticRepairIds.add(pending.interventionId);
    if (pending.interventionId === 'clean-bearing' || pending.interventionId === 'clean-ring-track') this.suppressBrushUntilPointerRelease = true;
    this.pendingDiagnosticRepair = null;
    this.clearDiagnosticInspectionHelpers();
    pending.onCompleted(pending.interventionId);
  }

  /**
   * Small repair targets can occupy only a few CSS pixels on a phone.
   * Keep the real raycast as the primary contact test, but allow a narrow
   * screen-space assist around the target's projected centre for brush work.
   * This preserves target identity and still requires six distinct samples.
   */
  private getDiagnosticBrushContact(
    targets: THREE.Object3D[],
  ): { object: THREE.Object3D; point: THREE.Vector3 } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 760) return null;

    const pointerX = rect.left + ((this.pointer.x + 1) * 0.5) * rect.width;
    const pointerY = rect.top + ((1 - this.pointer.y) * 0.5) * rect.height;
    const tolerance = 8;

    for (const target of targets) {
      if (!target.visible) continue;
      target.updateWorldMatrix(true, false);
      const center = new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3());
      const projected = center.clone().project(this.camera);
      if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) continue;

      const targetX = rect.left + ((projected.x + 1) * 0.5) * rect.width;
      const targetY = rect.top + ((1 - projected.y) * 0.5) * rect.height;
      if (Math.hypot(pointerX - targetX, pointerY - targetY) > tolerance) continue;

      const centerRay = new THREE.Raycaster();
      centerRay.setFromCamera(new THREE.Vector2(projected.x, projected.y), this.camera);
      const contact = centerRay.intersectObject(target, true)[0];
      if (contact) return { object: contact.object, point: contact.point };
    }
    return null;
  }

  private handleDiagnosticRepairInteraction(isDrag: boolean): boolean {
    const pending = this.pendingDiagnosticRepair;
    if (!pending) return false;
    if (isDrag && this.currentTool !== 'brush') return true;
    const requiredTool: Record<string, ToolType> = {
      'clean-bearing': 'brush', 'lubricate-bearing': 'oil', 'realign-axis': 'tweezers',
      'replace-worn-gear': 'tweezers', 'verify-mesh': 'screwdriver', 'adjust-regulator': 'tweezers',
      'realign-concentric-axis': 'tweezers', 'calibrate-rings': 'tweezers',
      'clean-ring-track': 'brush', 'lubricate-ring-bearing': 'oil',
    };
    if (this.currentTool !== requiredTool[pending.interventionId]) return true;

    const hit = (targets: THREE.Object3D[]): THREE.Intersection<THREE.Object3D> | null => {
      const visible = targets.filter((target) => target && target.visible);
      return this.raycaster.intersectObjects(visible, true)[0] ?? null;
    };
    const pivotTargets = this.instrumentPivotTargets();
    const ringTargets = this.alignmentRings;
    const finish = (): void => {
      this.toolCursor.triggerAction();
      this.foley.playGearSnap();
      this.completeDiagnosticRepair();
      this.emitSnapshot();
    };

    switch (pending.interventionId) {
      case 'clean-bearing': {
        const targets = this.diagnosticMechanicalProfile?.caseId === 'compass-bearing-friction' ? [this.getCompassBearingPivotItem().mesh] : pivotTargets;
        const target = hit(targets) ?? this.getDiagnosticBrushContact(targets);
        if (!target) return true;
        pending.brushSamples += 1;
        this.spawnDustBurst(target.point, 2);
        this.foley.playBrushScrub();
        if (pending.brushSamples < 6) return true;
        const mesh = target.object as THREE.Mesh;
        mesh.userData.cleaned = true;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.color.set('#d75b62');
        material.roughness = 0.28;
        finish();
        return true;
      }
      case 'lubricate-bearing': {
        const targets = this.diagnosticMechanicalProfile?.caseId === 'compass-bearing-friction' ? [this.getCompassBearingPivotItem().mesh] : pivotTargets;
        const target = hit(targets);
        if (!target) return true;
        const pivot = this.pivots.find((item) => item.mesh === target.object);
        if (!pivot) return true;
        pivot.oiled = true;
        this.foley.playOilDrop();
        finish();
        return true;
      }
      case 'realign-axis': {
        const needleTarget = this.blueprint.kind === 'compass' ? this.requireCompassComponent('needle') : this.needleGroup;
        const target = hit([needleTarget, ...pivotTargets]);
        if (!target) return true;
        this.needleGroup.position.x = 0;
        this.needleGroup.rotation.z = 0;
        if (this.diagnosticMechanicalProfile) {
        }
        finish();
        return true;
      }
      case 'replace-worn-gear': {
        if (pending.stage === 'remove-gear' && !this.hasBrokenGearRemoved && !this.gearTransitionBusy) {
          const wornGearTarget = this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.brokenGearMesh;
          const target = hit([wornGearTarget]);
          if (!target) return true;
          const oldGear = this.brokenGearMesh;
          oldGear.userData.assemblyLocalTransform = {
            position: oldGear.position.toArray() as [number, number, number],
            rotation: oldGear.rotation.toArray() as [number, number, number, string],
            scale: oldGear.scale.toArray() as [number, number, number],
          };
          oldGear.updateWorldMatrix(true, false);
          this.gearAssemblies.find((item) => item.gear === oldGear)?.setAuthoredVisualEnabled(false);
          this.scene.attach(oldGear);
          this.gearReturnAnimation = {
            mesh: oldGear, from: oldGear.position.clone(),
            to: new THREE.Vector3(3.35, 0.17, -0.45),
            elapsed: 0, duration: 0.82, startRotationY: oldGear.rotation.y,
          };
          this.gearTransitionBusy = true;
          return true;
        }
        if (pending.stage === 'install-gear' && this.hasBrokenGearRemoved && !this.gearReplaced && !this.gearTransitionBusy) {
          const target = hit([this.spareGearHitArea]);
          if (!target) return true;
          const assembly = this.gearAssemblies.find((item) => item.root.userData.gearRole === 'replaceable');
          if (!assembly) return true;
          this.spareGearMesh.updateWorldMatrix(true, false);
          const startWorld = this.spareGearMesh.getWorldPosition(new THREE.Vector3());
          assembly.root.updateWorldMatrix(true, false);
          const startLocal = assembly.root.worldToLocal(startWorld);
          this.replacementGear = assembly.installReplacement(this.spareGearMesh, true);
          this.replacementGearTarget.copy(this.replacementGear.position);
          this.replacementGear.position.copy(startLocal);
          this.replacementGearAnimation = {
            from: startLocal.clone(), to: this.replacementGearTarget.clone(),
            elapsed: 0, duration: 0.9, startRotationY: this.replacementGear.rotation.y,
          };
          this.extraGears = this.extraGears.filter((gear) => gear !== this.brokenGearMesh);
          this.extraGears.push(this.replacementGear);
          this.spareGearMesh.visible = false;
          this.spareGearHalo.visible = false;
          this.spareGearHitArea.visible = false;
          this.replacementMounted = true;
          this.gearTransitionBusy = true;
        }
        return true;
      }
      case 'verify-mesh': {
        const verificationTarget = this.replacementGear
          ? this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.replacementGear
          : null;
        const target = hit(verificationTarget ? [verificationTarget] : []);
        if (!target) return true;
        this.replacementGear!.rotation.y += 0.12;
        if (this.diagnosticMechanicalProfile) {
        }
        finish();
        return true;
      }
      case 'adjust-regulator': {
        const regulatorTarget = this.blueprint.kind === 'pocket_watch'
          ? this.requirePocketWatchComponent('regulator-fork')
          : this.regulatorLever;
        const target = regulatorTarget ? hit([regulatorTarget]) : null;
        if (!target || !this.regulatorLever) return true;
        this.regulatorLever.userData.calibrationStep = 3;
        this.regulatorLever.position.y = this.blueprint.kind === 'pocket_watch' ? 0.735 : 0.69;
        this.regulatorLever.rotation.y = 0;
        (this.regulatorLever.material as THREE.MeshStandardMaterial).color.set('#38b87c');
        this.calibrated = true;
        if (this.diagnosticMechanicalProfile) {
        }
        finish();
        return true;
      }
      case 'realign-concentric-axis': {
        const target = hit(ringTargets);
        if (!target) return true;
        this.alignmentRings.forEach((ring) => { ring.position.x = 0; ring.position.z = 0; });
        if (this.diagnosticMechanicalProfile) {
        }
        finish();
        return true;
      }
      case 'calibrate-rings': {
        const target = hit(ringTargets);
        if (!target) return true;
        const ring = target.object as THREE.Mesh;
        const index = Number(ring.userData.index);
        const targets = [Math.PI / 3, (2 * Math.PI) / 3, Math.PI];
        if (!Number.isInteger(index) || !targets[index]) return true;
        ring.rotation.y = targets[index];
        ring.userData.calibrated = true;
        if (this.alignmentRings.every((item) => item.userData.calibrated === true)) finish();
        else {
          this.toolCursor.triggerAction();
          this.foley.playRatchetClick();
        }
        return true;
      }
      case 'clean-ring-track': {
        const target = hit(ringTargets);
        if (!target) return true;
        pending.brushSamples += 1;
        this.spawnDustBurst(target.point, 2);
        this.foley.playBrushScrub();
        if (pending.brushSamples < 6) return true;
        const ring = target.object as THREE.Mesh;
        ring.userData.trackClean = true;
        (ring.material as THREE.MeshStandardMaterial).color.set('#e2c77e');
        finish();
        return true;
      }
      case 'lubricate-ring-bearing': {
        const target = hit(ringTargets);
        if (!target) return true;
        const ring = target.object as THREE.Mesh;
        ring.userData.lubricated = true;
        (ring.material as THREE.MeshStandardMaterial).color.set('#e6b95f');
        this.foley.playOilDrop();
        finish();
        return true;
      }
      default:
        return true;
    }
  }

  /**
   * Returns a real, projected point on the requested inspection target in CSS
   * viewport coordinates. This is also used by browser automation so tests
   * exercise the same canvas raycast path as a player instead of guessed ratios.
   */
  private getDiagnosticInspectionTargets(evidenceId: string): THREE.Object3D[] {
    const profile = this.diagnosticMechanicalProfile;
    const ringTargets = this.alignmentRings;
    const pivotTargets = this.instrumentPivotTargets();
    const needleTarget = this.blueprint.kind === 'compass'
      ? this.requireCompassComponent('needle')
      : this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('watch-hands') : this.needleGroup;
    const targetsByEvidence: Record<string, THREE.Object3D[]> = {
      'needle-resistance': [needleTarget],
      'needle-wobble': [needleTarget],
      'rate-drift': [needleTarget],
      'bearing-deposit': profile?.caseId === 'compass-bearing-friction'
        ? [this.getCompassBearingPivotItem().mesh]
        : pivotTargets,
      'pivot-offset': pivotTargets,
      'central-axis-offset': pivotTargets,
      'tooth-wear': [this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.brokenGearMesh],
      'train-interruption': this.blueprint.kind === 'pocket_watch'
        ? ['gear-01', 'gear-02', 'gear-03'].map((id) => this.requirePocketWatchComponent(id))
        : this.gearAssemblies.map((assembly) => assembly.gear),
      'spring-contact': this.blueprint.kind === 'pocket_watch'
        ? [this.requirePocketWatchComponent('mainspring'), this.requirePocketWatchComponent('balance-wheel'), this.requirePocketWatchComponent('regulator-fork')]
        : [this.mainspringMesh, this.regulatorLever].filter((item): item is THREE.Mesh => item !== null),
      'ring-wobble': ringTargets,
      'ring-binding': ringTargets,
      'track-residue': ringTargets,
    };
    return (targetsByEvidence[evidenceId] ?? []).filter((target) => target.visible);
  }

  public getDiagnosticInspectionPoint(evidenceId: string): { x: number; y: number } | null {
    const targets = this.getDiagnosticInspectionTargets(evidenceId);
    if (targets.length === 0) return null;

    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();

    // Build a set containing only the meshes that are valid evidence targets.
    // A projected bounding-sphere centre is not sufficient here: gears have
    // empty bores and rings have empty centres, so those points can sit in air.
    const targetMeshes = new Set<THREE.Object3D>();
    const candidates: THREE.Vector3[] = [];
    for (const target of targets) {
      target.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !object.visible) return;
        targetMeshes.add(object);
        const geometry = object.geometry;
        const positions = geometry.getAttribute('position');
        if (!positions || positions.count < 3) return;
        const index = geometry.getIndex();
        const triangleCount = Math.floor((index?.count ?? positions.count) / 3);
        const stride = Math.max(1, Math.ceil(triangleCount / 320));

        // Triangle centroids lie on the authored surface, unlike a bounding
        // volume centre. Sampling keeps this diagnostic-only query bounded.
        for (let triangle = 0; triangle < triangleCount; triangle += stride) {
          const offset = triangle * 3;
          const aIndex = index ? index.getX(offset) : offset;
          const bIndex = index ? index.getX(offset + 1) : offset + 1;
          const cIndex = index ? index.getX(offset + 2) : offset + 2;
          const point = new THREE.Vector3(
            (positions.getX(aIndex) + positions.getX(bIndex) + positions.getX(cIndex)) / 3,
            (positions.getY(aIndex) + positions.getY(bIndex) + positions.getY(cIndex)) / 3,
            (positions.getZ(aIndex) + positions.getZ(bIndex) + positions.getZ(cIndex)) / 3,
          );
          candidates.push(point.applyMatrix4(object.matrixWorld));
        }
      });
    }
    if (candidates.length === 0) return null;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const projected = candidates
      .map((worldPoint) => {
        const ndc = worldPoint.clone().project(this.camera);
        if (ndc.z < -1 || ndc.z > 1 || Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) return null;
        const x = rect.left + ((ndc.x + 1) * 0.5) * rect.width;
        const y = rect.top + ((1 - ndc.y) * 0.5) * rect.height;
        return { x, y, score: Math.hypot(x - centerX, y - centerY) };
      })
      .filter((point): point is { x: number; y: number; score: number } => point !== null)
      .sort((a, b) => a.score - b.score);

    // Return only a point whose first scene hit is one of the requested
    // evidence meshes. This excludes points hidden behind the dial, case, or
    // another foreground component and guarantees the normal player raycast
    // can actually reach the evidence surface.
    for (const point of projected) {
      // The canvas can be partially covered by responsive HUD layers (notably
      // the mobile header). A valid 3D ray is not enough: the point must also
      // be reachable by the user's pointer in the actual DOM stacking order.
      if (document.elementFromPoint(point.x, point.y) !== this.renderer.domElement) continue;

      this.pointer.set(
        ((point.x - rect.left) / rect.width) * 2 - 1,
        -((point.y - rect.top) / rect.height) * 2 + 1,
      );
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const firstHit = this.raycaster.intersectObjects(targets, true)[0];
      if (firstHit && targetMeshes.has(firstHit.object)) return { x: point.x, y: point.y };
    }
    return null;
  }

  public beginDiagnosticInspection(
    evidenceId: string,
    onInspected: (evidenceId: string, measurement: DiagnosticInspectionMeasurement) => void,
  ): boolean {
    const profile = this.diagnosticMechanicalProfile;
    const reading = profile && this.diagnosticMechanicalState
      ? measureDiagnosticEvidence(profile.caseId, evidenceId, this.diagnosticMechanicalState)
      : null;
    if (!reading) return false;
    const targets = this.getDiagnosticInspectionTargets(evidenceId);
    if (targets.length === 0) return false;
    // Diagnostic picking must use a stable camera. Clear both the requested
    // pan and its smoothed value; resetting only the pointer offset leaves the
    // previous hover-pan target active for several frames.
    this.cameraPan.set(0, 0);
    this.cameraPanCurrent.set(0, 0);
    this.cameraTargetOffset.set(0, 0);
    this.pendingDiagnosticInspection = { evidenceId, targets, reading, onInspected };
    this.clearDiagnosticInspectionHelpers();
    for (const target of targets) {
      const helper = new THREE.BoxHelper(target, '#f0cf7b');
      this.diagnosticInspectionHelpers.push(helper);
      this.scene.add(helper);
    }
    return true;
  }

  private clearDiagnosticInspectionHelpers(): void {
    for (const helper of this.diagnosticInspectionHelpers) {
      this.scene.remove(helper);
      helper.geometry.dispose();
      const material = helper.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    }
    this.diagnosticInspectionHelpers.length = 0;
  }

  public cancelDiagnosticInspection(): void {
    this.pendingDiagnosticInspection = null;
    this.clearDiagnosticInspectionHelpers();
  }

  public resetOrder(orderNumber: number, forcedKind?: ArtifactKind): void {
    this.cancelRestorationMeasurement();
    this.orderNumber = orderNumber;
    const kind = forcedKind ?? getArtifactKindForOrder(orderNumber);
    this.rebuildArtifact(kind);

    this.lidOpenProgress = 0;
    this.hasBrokenGearRemoved = false;
    this.gearReplaced = false;
    this.calibrated = !this.blueprint.hasCalibration;
    this.isCertified = false;
    this.restorationCertificationPassed = false;
    this.tickAccumulator = 0;
    this.autoScrewAccumulator = 0;
    this.autoScrewActive = false;

    this.spareGearMesh.visible = true;
    this.spareGearHalo.visible = true;
    this.spareGearHitArea.visible = true;
    this.spareGearMesh.position.set(3.35, 0.16, 0.85);
    this.spareGearHitArea.position.set(3.35, 0.16, 0.85);
    this.spareGearMesh.rotation.set(0, 0, 0);
    this.replacementMounted = false;
    this.replacementGear = null;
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

  /** Re-emits the authoritative state after external session restoration. */
  public refreshSnapshot(): void {
    this.emitSnapshot();
  }

  private getSnapshot(): GameSnapshot {
    const screwsRemoved = this.screws.filter((s) => s.removed).length;
    const rustCleanPercent = Math.round(this.rustLayer.getCleanRatio() * 100);
    const oiledCount = this.pivots.filter((p) => p.oiled).length;
    const readyToTest =
      screwsRemoved === this.screws.length &&
      rustCleanPercent >= 88 &&
      this.gearReplaced &&
      oiledCount === this.pivots.length &&
      this.calibrated;
    const requiresRestorationTest = this.blueprint.kind === 'compass'
      || this.blueprint.kind === 'pocket_watch'
      || this.blueprint.kind === 'astrolabe';
    const readyToCertify = readyToTest
      && (!requiresRestorationTest || this.restorationCertificationPassed)
      && !this.isCertified;

    return {
      orderNumber: this.orderNumber,
      artifactKind: this.blueprint.kind,
      screwsRemoved,
      screwsTotal: this.screws.length,
      rustCleanPercent: rustCleanPercent >= 88 ? 100 : rustCleanPercent,
      gearReplaced: this.gearReplaced,
      hasBrokenGearRemoved: this.hasBrokenGearRemoved,
      oiledCount,
      oiledTotal: this.pivots.length,
      requiresCalibration: this.blueprint.hasCalibration,
      calibrated: this.calibrated,
      isCertified: this.isCertified,
      readyToTest,
      requiresRestorationTest,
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
    // Precision tweezers require a stationary camera: pointer-driven parallax between
    // target projection and pointer-up can move small gears out from under the ray.
    if (this.activePointerType === 'touch' || this.pendingDiagnosticInspection || this.pendingDiagnosticRepair || this.currentTool === 'tweezers') {
      this.cameraPan.set(0, 0);
      this.cameraPanCurrent.set(0, 0);
      this.cameraTargetOffset.set(0, 0);
    } else {
      this.cameraTargetOffset.set(this.pointer.x * this.cameraPanScale, this.pointer.y * this.cameraPanScale * 0.7);
    }

    this.raycaster.setFromCamera(this.pointer, this.camera);
    if (this.raycaster.ray.intersectPlane(this.workPlane, this.planeHit)) {
      this.toolCursor.setTarget(this.planeHit);
    }
  }

  private handleInteraction(isDrag: boolean): void {
    this.foley.unlock();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const snap = this.getSnapshot();

    if (this.pendingDiagnosticRepair && this.handleDiagnosticRepairInteraction(isDrag)) return;

    if (this.pendingDiagnosticInspection && !isDrag) {
      const inspection = this.pendingDiagnosticInspection;
      const hits = this.raycaster.intersectObjects(inspection.targets, true);
      if (hits.length > 0) {
        const hit = hits[0].object;
        hit.updateWorldMatrix(true, false);
        const bounds = new THREE.Box3().setFromObject(hit);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const role = String(hit.userData.role ?? hit.name ?? hit.type);
        const measurement: DiagnosticInspectionMeasurement = {
          target: `${inspection.evidenceId} / ${role}`,
          position: [Number(center.x.toFixed(3)), Number(center.y.toFixed(3)), Number(center.z.toFixed(3))],
          dimensions: [Number(size.x.toFixed(3)), Number(size.y.toFixed(3)), Number(size.z.toFixed(3))],
          reading: inspection.reading,
        };
        this.pendingDiagnosticInspection = null;
        this.clearDiagnosticInspectionHelpers();
        this.toolCursor.triggerAction();
        inspection.onInspected(inspection.evidenceId, measurement);
      }
      return;
    }

    if (!isDrag) this.toolCursor.triggerAction();

    if (this.currentTool === 'screwdriver' && !isDrag) {
      const screwTargets = this.screws.map((s) => s.mesh);
      const hits = this.raycaster.intersectObjects(screwTargets, true);
      if (hits.length > 0) {
        const idx = hits[0].object.parent?.userData?.index as number | undefined;
        if (idx !== undefined && !this.screws[idx].removed) {
          this.screws[idx].removed = true;
          this.autoScrewActive = this.autoScrewDelay > 0;
          this.autoScrewAccumulator = 0;
          this.foley.playRatchetClick();
          this.emitSnapshot();
        }
      }
      return;
    }

    if (this.currentTool === 'brush' && snap.screwsRemoved === snap.screwsTotal) {
      const hits = this.raycaster.intersectObject(this.rustMesh);
      if (hits.length > 0 && hits[0].uv) {
        const uv = hits[0].uv;
        const radius = Math.round((this.activePointerType === 'touch' ? 48 : 34) * this.brushEfficiency);
        for (const sample of this.brushStroke.sample(uv)) {
          this.rustLayer.scrubAtUV(sample.x, sample.y, radius);
        }
        this.toolCursor.triggerAction();
        this.foley.playBrushScrub();
        this.spawnDustBurst(hits[0].point, 2);
        this.emitSnapshot();
      } else {
        this.brushStroke.reset();
      }
      return;
    }

    if (this.currentTool === 'tweezers' && !isDrag && snap.screwsRemoved === snap.screwsTotal) {
      if (!this.hasBrokenGearRemoved && !this.gearTransitionBusy) {
        const wornGearTarget = this.blueprint.kind === 'pocket_watch' ? this.requirePocketWatchComponent('gear-02') : this.brokenGearMesh;
        const hits = this.raycaster.intersectObject(wornGearTarget, true);
        if (hits.length > 0) {
          const oldGear = this.brokenGearMesh;
          oldGear.userData.assemblyLocalTransform = {
            position: oldGear.position.toArray() as [number, number, number],
            rotation: oldGear.rotation.toArray() as [number, number, number, string],
            scale: oldGear.scale.toArray() as [number, number, number],
          };
          oldGear.updateWorldMatrix(true, false);
          this.scene.attach(oldGear);
          this.gearReturnAnimation = {
            mesh: oldGear, from: oldGear.position.clone(),
            to: new THREE.Vector3(3.35, 0.17, -0.45),
            elapsed: 0, duration: 0.82, startRotationY: oldGear.rotation.y,
          };
          this.gearTransitionBusy = true;
          return;
        }
      } else if (this.hasBrokenGearRemoved && !this.gearReplaced && !this.gearTransitionBusy) {
        const hits = this.raycaster.intersectObject(this.spareGearHitArea);
        if (hits.length > 0) {
          const assembly = this.gearAssemblies.find((item) => item.root.userData.gearRole === 'replaceable');
          if (assembly) {
            this.spareGearMesh.updateWorldMatrix(true, false);
            const startWorld = this.spareGearMesh.getWorldPosition(new THREE.Vector3());
            assembly.root.updateWorldMatrix(true, false);
            const startLocal = assembly.root.worldToLocal(startWorld);
            this.replacementGear = assembly.installReplacement(this.spareGearMesh, true);
            this.replacementGearTarget.copy(this.replacementGear.position);
            this.replacementGear.position.copy(startLocal);
            this.replacementGearAnimation = {
              from: startLocal.clone(), to: this.replacementGearTarget.clone(),
              elapsed: 0, duration: 0.9, startRotationY: this.replacementGear.rotation.y,
            };
            this.extraGears = this.extraGears.filter((gear) => gear !== this.brokenGearMesh);
            this.extraGears.push(this.replacementGear);
            this.spareGearMesh.visible = false;
            this.spareGearHalo.visible = false;
            this.spareGearHitArea.visible = false;
            this.replacementMounted = true;
            this.gearTransitionBusy = true;
          }
          return;
        }
      }
      if (this.gearReplaced && this.blueprint.specialMechanic === 'astrolabe_alignment') {
        const hits = this.raycaster.intersectObjects(this.alignmentRings, false);
        if (hits.length > 0) {
          const ring = hits[0].object as THREE.Mesh;
          ring.rotation.y = (ring.rotation.y + Math.PI / 6) % (Math.PI * 2);
          const targets = [Math.PI / 3, (2 * Math.PI) / 3, Math.PI];
          this.calibrated = this.alignmentRings.every((item, index) => {
            const delta = Math.atan2(Math.sin(item.rotation.y - targets[index]), Math.cos(item.rotation.y - targets[index]));
            return Math.abs(delta) < 0.09;
          });
          this.foley.playRatchetClick();
          this.emitSnapshot();
          return;
        }
      }
      if (this.gearReplaced && this.blueprint.specialMechanic === 'hydraulic_calibration') {
        const valveMeshes = this.hydraulicValves.flatMap((valve) => valve.children);
        const hits = this.raycaster.intersectObjects(valveMeshes, false);
        if (hits.length > 0) {
          const index = hits[0].object.userData.valveIndex as number;
          if (Number.isInteger(index) && this.hydraulicValves[index]) {
            this.hydraulicValveStates[index] = (this.hydraulicValveStates[index] + 1) % 4;
            this.hydraulicValves[index].rotation.y = this.hydraulicValveStates[index] * (Math.PI / 2);
            this.calibrated = this.hydraulicValveStates.every((value, valveIndex) => value === valveIndex + 1);
            this.foley.playRatchetClick();
            this.emitSnapshot();
            return;
          }
        }
      }
      const activeRegulator = this.blueprint.kind === 'pocket_watch'
        ? this.requirePocketWatchComponent('regulator-fork')
        : this.regulatorLever;
      if (activeRegulator && this.regulatorLever && !this.calibrated) {
        const hits = this.raycaster.intersectObject(activeRegulator, true);
        if (hits.length > 0) {
          const step = Number(this.regulatorLever.userData.calibrationStep ?? 0) + 1;
          this.regulatorLever.userData.calibrationStep = step;
          this.regulatorLever.rotation.y = 0.52 + step * (Math.PI / 12);
          const material = this.regulatorLever.material as THREE.MeshStandardMaterial;
          material.color.set(step >= 3 ? '#38b87c' : '#d99b42');
          this.calibrated = step >= 3;
          this.foley.playRatchetClick();
          this.emitSnapshot();
        }
      }
      return;
    }

    if (this.currentTool === 'oil' && !isDrag && snap.screwsRemoved === snap.screwsTotal) {
      const targets = this.instrumentPivotTargets();
      const hit = this.raycaster.intersectObjects(targets)[0];
      const pivot = hit ? this.pivots.find((item) => item.mesh === hit.object) : null;
      if (pivot && !pivot.oiled) {
        pivot.oiled = true;
        this.foley.playOilDrop();
        this.emitSnapshot();
      }
      return;
    }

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
    const reward = this.blueprint.baseReward + Math.floor((this.orderNumber - 1) / 3) * 40;
    this.emitSnapshot();
    this.onCertified(reward);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);
    dom.addEventListener('lostpointercapture', this.handleLostPointerCapture);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerCancel);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private beginTouchGesture(): void {
    const points = [...this.touchPointers.values()];
    if (points.length < 2) return;
    const [a, b] = points;
    this.touchGestureStartDistance = Math.max(1, a.distanceTo(b));
    this.touchGestureStartZoom = this.cameraZoom;
    this.touchGestureStartCenter.set((a.x + b.x) / 2, (a.y + b.y) / 2);
    this.touchGestureStartPan.copy(this.cameraPan);
  }

  private updateTouchGesture(): void {
    const points = [...this.touchPointers.values()];
    if (points.length < 2 || this.touchGestureStartDistance <= 0) return;
    const [a, b] = points;
    const distance = Math.max(1, a.distanceTo(b));
    const centerX = (a.x + b.x) / 2;
    const centerY = (a.y + b.y) / 2;
    this.cameraZoom = THREE.MathUtils.clamp(this.touchGestureStartZoom * distance / this.touchGestureStartDistance, 1, 3);
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const scale = 1 / this.cameraZoom;
    this.cameraPan.set(
      THREE.MathUtils.clamp(this.touchGestureStartPan.x - (centerX - this.touchGestureStartCenter.x) / width * 5.2 * scale, -2.8, 2.8),
      THREE.MathUtils.clamp(this.touchGestureStartPan.y + (centerY - this.touchGestureStartCenter.y) / height * 4.4 * scale, -2.8, 2.8),
    );
  }

  private updateCameraForViewport(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const framing = getViewportFraming(width, height);
    this.camera.aspect = framing.aspect;
    this.camera.fov = framing.verticalFov;
    this.cameraBaseZ = 6.2;
    this.cameraPanScale = framing.pointerPanScale;
    this.camera.updateProjectionMatrix();
  }

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.updateCameraForViewport();
  };

  private pauseRuntime(): void {
    if (this.rafId !== 0) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.clock.stop();
    const pointerId = this.pointerSession.activePointerId;
    if (pointerId !== null) this.finishPointer(pointerId);
  }

  private resumeRuntime(): void {
    if (this.isDisposed || document.hidden || this.rafId !== 0) return;
    this.clock.start();
    this.animate();
  }

  private finishPointer(pointerId: number): void {
    if (!this.pointerSession.finish(pointerId)) return;
    this.brushStroke.reset();
    const dom = this.renderer.domElement;
    try {
      if (dom.hasPointerCapture?.(pointerId)) dom.releasePointerCapture(pointerId);
    } catch {
      // The browser may already have released capture during cancellation.
    }
  }

  private animate = (): void => {
    if (this.isDisposed || document.hidden) {
      this.rafId = 0;
      return;
    }
    this.rafId = requestAnimationFrame(this.animate);
    const dt = clampFrameDelta(this.clock.getDelta());
    this.simulationElapsed += dt;
    const elapsed = this.simulationElapsed;
    const snap = this.getSnapshot();

    this.toolCursor.update(dt, elapsed);
    this.diagnosticInspectionHelpers.forEach((helper) => helper.update());

    if (this.machineVisuals.bath.visible) {
      this.bathWater.position.y = 0.88 + Math.sin(elapsed * 5.2) * 0.012;
      this.bathRipple.rotation.z += dt * 0.8;
      this.bathRipple.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.035);
    }
    if (this.machineVisuals.oiler.visible) this.oilerArm.rotation.z = Math.sin(elapsed * 1.25) * 0.12;
    if (this.machineVisuals.bench.visible) {
      this.secondaryGears[0].rotation.y += dt * 1.4;
      this.secondaryGears[1].rotation.y -= dt * 1.68;
    }

    if (this.autoScrewActive && this.autoScrewDelay > 0) {
      this.autoScrewAccumulator += dt;
      if (this.autoScrewAccumulator >= this.autoScrewDelay) {
        this.autoScrewAccumulator = 0;
        const nextScrew = this.screws.find((item) => !item.removed);
        if (nextScrew) {
          nextScrew.removed = true;
          this.foley.playRatchetClick();
          this.emitSnapshot();
        } else {
          this.autoScrewActive = false;
        }
      }
    }

    const panAlpha = 1 - Math.exp(-24 * dt);
    this.cameraPanCurrent.lerp(this.cameraPan, panAlpha);
    const lookAtX = this.cameraPanCurrent.x;
    const lookAtZ = 0.2 + this.cameraPanCurrent.y;
    const zoom = this.cameraZoom;
    const targetCamX = lookAtX + this.cameraTargetOffset.x / zoom;
    const targetCamY = 0.2 + 7.4 / zoom;
    const targetCamZ = lookAtZ + (this.cameraBaseZ - 0.2) / zoom - this.cameraTargetOffset.y / zoom;
    this.camera.position.set(targetCamX, targetCamY, targetCamZ);
    this.camera.lookAt(lookAtX, 0.2, lookAtZ);

    this.screws.forEach((s) => {
      if (s.removed && s.progress < 1) {
        s.progress = Math.min(1, s.progress + dt * 2.4 * this.ratchetSpeed);
        const arcY = Math.sin(s.progress * Math.PI) * 1.15;
        s.mesh.position.lerpVectors(s.startPos, s.trayPos, s.progress);
        s.mesh.position.y += arcY;
        s.mesh.rotation.y += dt * 16;
      }
    });

    const shouldOpen = snap.screwsRemoved === snap.screwsTotal && !this.isCertified;
    const targetOpen = shouldOpen ? 1 : 0;
    this.lidOpenProgress += (targetOpen - this.lidOpenProgress) * dt * 4.5;
    this.lidGroup.position.set(this.lidOpenProgress * 0.2, 0.62 + this.lidOpenProgress * 0.65, -this.lidOpenProgress * 3.1);
    this.lidGroup.rotation.x = -this.lidOpenProgress * 0.35;

    if (this.gearReturnAnimation) {
      const animation = this.gearReturnAnimation;
      animation.elapsed = Math.min(animation.duration, animation.elapsed + dt);
      const progress = animation.elapsed / animation.duration;
      const eased = progress * progress * (3 - 2 * progress);
      animation.mesh.position.lerpVectors(animation.from, animation.to, eased);
      animation.mesh.position.y += Math.sin(progress * Math.PI) * 0.72;
      animation.mesh.rotation.y = animation.startRotationY + progress * Math.PI * 1.6;
      if (progress >= 1) {
        animation.mesh.position.copy(animation.to);
        animation.mesh.rotation.y = animation.startRotationY + Math.PI * 1.6;
        this.returnedGears.push(animation.mesh);
        this.gearReturnAnimation = null;
        this.hasBrokenGearRemoved = true;
        this.gearTransitionBusy = false;
        if (this.pendingDiagnosticRepair?.interventionId === 'replace-worn-gear') this.pendingDiagnosticRepair.stage = 'install-gear';
        this.foley.playGearSnap();
        this.emitSnapshot();
      }
    }
    if (this.replacementGear && this.replacementGearAnimation) {
      const animation = this.replacementGearAnimation;
      animation.elapsed = Math.min(animation.duration, animation.elapsed + dt);
      const progress = animation.elapsed / animation.duration;
      const eased = progress * progress * (3 - 2 * progress);
      this.replacementGear.position.lerpVectors(animation.from, animation.to, eased);
      this.replacementGear.position.y += Math.sin(progress * Math.PI) * 0.48;
      this.replacementGear.rotation.y = animation.startRotationY + progress * Math.PI * 1.25;
      if (progress >= 1) {
        this.replacementGear.position.copy(animation.to);
        this.gearAssemblies.find((assembly) => assembly.gear === this.replacementGear)?.setAuthoredVisualEnabled(true);
        this.replacementGearAnimation = null;
        this.gearReplaced = true;
        this.gearTransitionBusy = false;
        if (this.pendingDiagnosticRepair?.interventionId === 'replace-worn-gear') {
          this.completeDiagnosticRepair();
        }
        this.foley.playGearSnap();
        this.emitSnapshot();
      }
    }

    if (this.regulatorLever) {
      const targetRot = this.calibrated ? 0 : 0.52;
      this.regulatorLever.rotation.y += (targetRot - this.regulatorLever.rotation.y) * dt * 8;
    }

    this.pivots.forEach((p) => {
      const targetScale = p.oiled ? 1 : 0.01;
      p.dropMesh.scale.x += (targetScale - p.dropMesh.scale.x) * dt * 10;
      p.dropMesh.scale.y += (targetScale - p.dropMesh.scale.y) * dt * 10;
      p.dropMesh.scale.z += (targetScale - p.dropMesh.scale.z) * dt * 10;
    });

    if (this.hydraulicFloats.length > 0) {
      this.hydraulicFloats.forEach((float, index) => {
        float.position.y = 0.68 + Math.sin(elapsed * 1.7 + index * Math.PI) * 0.12;
      });
    }

    if (this.diagnosticMechanicalProfile && !this.isCertified) {
      const profile = this.diagnosticMechanicalProfile;
      if (this.blueprint.kind === 'pocket_watch' || profile.faultFamily === 'transmission') {
        this.gearTrain?.step(dt, 1.55 * profile.gearContinuity);
      }
      if (profile.faultFamily === 'alignment' && this.blueprint.kind === 'astrolabe') {
        this.alignmentRings.forEach((ring, index) => {
          ring.position.x = Math.sin(elapsed * 2.1 + index * 0.7) * profile.ringRunoutMm * 0.01;
        });
      }
      if (this.blueprint.kind === 'astrolabe') {
        this.alignmentRings.forEach((ring, index) => {
          const binding = profile.faultFamily === 'friction';
          const moving = !binding || Math.sin(elapsed * 2.8 + index) > -0.45;
          if (moving) ring.rotation.z += dt * 0.16;
        });
      }
      if (this.blueprint.kind === 'compass') {
        this.needleGroup.rotation.y = getCompassRuntimeNeedleAngle(
          elapsed,
          profile.needleDamping,
          profile.needleWobbleRadians,
          this.pendingRuntimeMeasurement?.stepId,
        );
      } else if (this.blueprint.kind === 'pocket_watch') {
        const rateScale = 1 + profile.rateErrorSecondsPerDay / 86400;
        this.needleGroup.rotation.y -= dt * 0.55 * rateScale;
        if (this.balanceWheelGroup) {
          const regulationFactor = profile.faultFamily === 'regulation' ? 0.78 : 1;
          this.balanceWheelGroup.rotation.y = Math.sin(elapsed * 4.2) * 0.18 * regulationFactor;
        }
      }
    }

    if (this.isCertified) {
      this.gearTrain?.step(dt, 1.55);
      if (!this.replacementMounted) this.spareGearMesh.rotation.y -= dt * 1.63;
      if (this.mainspringMesh) {
        this.mainspringMesh.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.025);
      }
      if (this.balanceWheelGroup) {
        this.balanceWheelGroup.rotation.y = Math.sin(elapsed * 4.2) * 0.18;
      }
      if (this.blueprint.kind === 'compass') {
        this.needleGroup.rotation.y = Math.sin(elapsed * 3.0) * 0.04;
      } else {
        this.needleGroup.rotation.y -= dt * (this.blueprint.kind === 'chronograph' ? 0.9 : 0.55);
      }

      this.tickAccumulator += dt;
      if (this.tickAccumulator >= this.blueprint.tickInterval) {
        this.tickAccumulator = 0;
        this.foley.playTick(this.isTock);
        this.isTock = !this.isTock;
      }
    } else if (this.blueprint.kind === 'compass' && !this.diagnosticMechanicalProfile) {
      this.needleGroup.rotation.y = 0.8 + Math.sin(elapsed * 0.7) * 0.03;
    }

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

    this.sampleRuntimeRestorationMeasurement();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    if (this.isDisposed) return;
    this.cancelRestorationMeasurement();
    this.isDisposed = true;
    this.compassHeroRuntime?.dispose();
    this.compassHeroRuntime = null;
    this.foley.dispose();
    if (this.rafId !== 0) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    const pointerId = this.pointerSession.activePointerId;
    if (pointerId !== null) this.finishPointer(pointerId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerCancel);
    dom.removeEventListener('lostpointercapture', this.handleLostPointerCapture);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerCancel);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      if ((mesh as THREE.InstancedMesh).isInstancedMesh) (mesh as THREE.InstancedMesh).dispose();
      geometries.add(mesh.geometry);
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of list) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    if (this.dialTextures) Object.values(this.dialTextures).forEach((texture) => texture.dispose());
    this.particleGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
