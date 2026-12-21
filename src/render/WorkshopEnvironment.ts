import * as THREE from 'three';

/**
 * Architectural workshop shell and permanent furniture.
 *
 * The active restoration surface remains unobstructed. This module deliberately
 * owns only the environment: instrument geometry and gameplay assemblies stay
 * under ChronoforgeScene until their dedicated asset migration.
 */
export function createWorkshopEnvironment(constrainedDevice: boolean): THREE.Group {
  const root = new THREE.Group();
  root.name = 'chronoforge-workshop-environment';

  const walnut = new THREE.MeshStandardMaterial({ color: '#35251b', roughness: 0.78, metalness: 0.04 });
  const walnutLight = new THREE.MeshStandardMaterial({ color: '#513727', roughness: 0.7, metalness: 0.03 });
  const walnutDark = new THREE.MeshStandardMaterial({ color: '#211711', roughness: 0.82, metalness: 0.02 });
  const plaster = new THREE.MeshStandardMaterial({ color: '#827565', roughness: 0.94, metalness: 0 });
  const brass = new THREE.MeshStandardMaterial({ color: '#9b7940', roughness: 0.38, metalness: 0.78 });
  const brassHighlight = new THREE.MeshStandardMaterial({ color: '#c6a365', roughness: 0.3, metalness: 0.82 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#30383a', roughness: 0.46, metalness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#9fb9b2', roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.2, depthWrite: false });
  const warmGlass = new THREE.MeshStandardMaterial({ color: '#d8b879', emissive: '#6c4318', emissiveIntensity: 0.42, roughness: 0.32 });

  type InstanceTransform = {
    readonly position: [number, number, number];
    readonly rotation?: [number, number, number];
  };

  const addInstances = (
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    transforms: readonly InstanceTransform[],
    castShadow = true,
  ): THREE.InstancedMesh => {
    const instances = new THREE.InstancedMesh(geometry, material, transforms.length);
    instances.name = name;
    instances.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const transform = new THREE.Object3D();
    transforms.forEach(({ position, rotation }, index) => {
      transform.position.set(...position);
      transform.rotation.set(...(rotation ?? [0, 0, 0]));
      transform.updateMatrix();
      instances.setMatrixAt(index, transform.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
    instances.castShadow = castShadow;
    instances.receiveShadow = true;
    root.add(instances);
    return instances;
  };

  const addInstancedBoxes = (
    name: string,
    size: [number, number, number],
    material: THREE.Material,
    transforms: readonly InstanceTransform[],
    castShadow = true,
  ): THREE.InstancedMesh => addInstances(name, new THREE.BoxGeometry(...size), material, transforms, castShadow);

  const addBox = (
    name: string,
    size: [number, number, number],
    position: [number, number, number],
    material: THREE.Material,
    castShadow = true,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // Rear architectural wall: plaster field, dark timber wainscot and framed bays.
  addBox('rear-plaster-wall', [15.2, 6.4, 0.24], [0, 3.25, -5.62], plaster, false);
  addBox('rear-wainscot', [15.15, 1.72, 0.12], [0, 0.98, -5.43], walnut, false);
  addBox('rear-crown-rail', [15.2, 0.16, 0.2], [0, 2.0, -5.34], brass, false);
  addBox('rear-base-rail', [15.2, 0.13, 0.18], [0, 0.16, -5.34], walnutDark, false);

  const stileTransforms: InstanceTransform[] = [];
  for (let x = -6.7; x <= 6.71; x += 1.34) {
    stileTransforms.push({ position: [x, 1.02, -5.31] });
  }
  addInstancedBoxes('wainscot-stiles', [0.055, 1.55, 0.08], walnutLight, stileTransforms, false);

  // Recessed wall panels provide scale and a clear visual frame for the bench.
  const panelXs = [-5.45, -3.65, 3.65, 5.45];
  addInstancedBoxes('wall-panel-shadows', [1.38, 2.65, 0.055], walnutDark,
    panelXs.map((x) => ({ position: [x, 3.75, -5.43] })), false);
  addInstancedBoxes('wall-panel-insets', [1.24, 2.48, 0.035], walnutLight,
    panelXs.map((x) => ({ position: [x, 3.75, -5.385] })), false);
  addInstancedBoxes('wall-panel-rails', [1.42, 0.065, 0.08], brass,
    panelXs.flatMap((x) => [
      { position: [x, 5.04, -5.32] },
      { position: [x, 2.46, -5.32] },
    ]), false);

  // Central instrument cabinet. Its open shelves read as a real storage system,
  // not as a floating collection of decorative props.
  addBox('central-cabinet-back', [3.1, 2.25, 0.16], [0, 3.55, -5.31], walnutDark, false);
  addBox('central-cabinet-top', [3.28, 0.13, 0.62], [0, 4.72, -5.02], walnutLight);
  addBox('central-cabinet-bottom', [3.28, 0.13, 0.62], [0, 2.38, -5.02], walnutLight);
  addInstancedBoxes('cabinet-uprights', [0.12, 2.42, 0.62], walnutLight,
    [-1.58, 0, 1.58].map((x) => ({ position: [x, 3.55, -5.02] })));
  addInstancedBoxes('cabinet-shelves', [3.18, 0.11, 0.64], walnutLight,
    [3.12, 3.88].map((y) => ({ position: [0, y, -5.0] })));
  addInstancedBoxes('cabinet-shelf-lips', [3.18, 0.055, 0.055], brass,
    [3.12, 3.88].map((y) => ({ position: [0, y - 0.015, -4.67] })), false);

  // Storage boxes and archival drawers, with restrained brass hardware.
  const archivePositions: InstanceTransform[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = -1.05 + col * 1.05;
      const y = 2.68 + row * 0.76;
      archivePositions.push({ position: [x, y, -4.82] });
    }
  }
  addInstancedBoxes('archive-cases', [0.78, 0.46, 0.38], walnutDark, archivePositions);
  addInstancedBoxes('archive-case-faces', [0.68, 0.34, 0.025], walnutLight,
    archivePositions.map(({ position: [x, y] }) => ({ position: [x, y, -4.615] })), false);
  addInstancedBoxes('archive-labels', [0.23, 0.075, 0.018], brass,
    archivePositions.map(({ position: [x, y] }) => ({ position: [x, y + 0.04, -4.594] })), false);
  addInstances('archive-pulls', new THREE.SphereGeometry(0.035, 10, 8), brassHighlight,
    archivePositions.map(({ position: [x, y] }) => ({ position: [x, y - 0.1, -4.57] })));

  // Side cabinets create the impression of a working specialist's atelier.
  const sidePositions = [-5.65, 5.65];
  addInstancedBoxes('side-cabinet-bodies', [1.55, 2.5, 0.82], walnutDark,
    sidePositions.map((x) => ({ position: [x, 1.45, -4.9] })));
  addInstancedBoxes('side-cabinet-caps', [1.72, 0.14, 0.94], walnutLight,
    sidePositions.map((x) => ({ position: [x, 2.75, -4.86] })));
  addInstancedBoxes('side-cabinet-plinths', [1.62, 0.16, 0.9], walnut,
    sidePositions.map((x) => ({ position: [x, 0.14, -4.86] })));
  const sideDrawerPositions: InstanceTransform[] = [];
  for (const x of sidePositions) {
    for (let drawer = 0; drawer < 4; drawer++) {
      const y = 0.48 + drawer * 0.57;
      sideDrawerPositions.push({ position: [x, y, -4.44] });
    }
  }
  addInstancedBoxes('side-cabinet-drawers', [1.35, 0.48, 0.08], walnutLight, sideDrawerPositions);
  addInstancedBoxes('side-cabinet-drawer-plates', [0.34, 0.12, 0.025], brass,
    sideDrawerPositions.map(({ position: [x, y] }) => ({ position: [x, y + 0.04, -4.39] })), false);
  addInstances('side-cabinet-drawer-knobs', new THREE.SphereGeometry(0.055, 12, 8), brassHighlight,
    sideDrawerPositions.map(({ position: [x, y] }) => ({ position: [x, y - 0.09, -4.35] })));

  // Precision tool board, mounted above the central work area.
  addBox('tool-board-shadow', [3.0, 1.42, 0.12], [0, 5.38, -5.4], walnutDark, false);
  addBox('tool-board-face', [2.82, 1.28, 0.055], [0, 5.38, -5.31], walnutLight, false);
  const toolXs = Array.from({ length: 7 }, (_, index) => -1.12 + index * 0.37);
  const brassToolTransforms = toolXs.filter((_, index) => index % 2 === 0)
    .map((x) => ({ position: [x, 5.43, -5.19] as [number, number, number], rotation: [0, 0, 0.08] as [number, number, number] }));
  const steelToolTransforms = toolXs.filter((_, index) => index % 2 === 1)
    .map((x) => ({ position: [x, 5.43, -5.19] as [number, number, number], rotation: [0, 0, -0.08] as [number, number, number] }));
  addInstances('tool-board-brass-shafts', new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), brass, brassToolTransforms, false);
  addInstances('tool-board-steel-shafts', new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), darkSteel, steelToolTransforms, false);
  addInstances('tool-board-handles', new THREE.CylinderGeometry(0.065, 0.052, 0.25, 10), walnutDark,
    toolXs.map((x) => ({ position: [x, 5.91, -5.18] })), false);
  addInstances('tool-board-hooks', new THREE.TorusGeometry(0.07, 0.012, 6, 12, Math.PI), brass,
    toolXs.map((x) => ({ position: [x, 5.0, -5.18] })), false);

  // Twin inspection lamps with articulated-looking stems and warm diffusers.
  const lampXs = [-3.65, 3.65];
  addInstances('inspection-lamp-stems', new THREE.CylinderGeometry(0.045, 0.055, 1.0, 12), darkSteel,
    lampXs.map((x) => ({ position: [x, 4.75, -2.25], rotation: [0, 0, x < 0 ? -0.12 : 0.12] })));
  addInstances('inspection-lamp-shades', new THREE.CylinderGeometry(0.48, 0.29, 0.2, 32, 1, true), brass,
    lampXs.map((x) => ({ position: [x, 4.22, -2.25] })));
  addInstances('inspection-lamp-diffusers', new THREE.CircleGeometry(0.29, 24), warmGlass,
    lampXs.map((x) => ({ position: [x, 4.115, -2.25], rotation: [-Math.PI / 2, 0, 0] })), false);
  for (const x of lampXs) {
    const lamp = new THREE.PointLight('#e8bd78', constrainedDevice ? 0.38 : 0.58, 5.5, 2);
    lamp.name = `inspection-lamp-light-${x < 0 ? -1 : 1}`;
    lamp.position.set(x, 4.0, -2.25);
    root.add(lamp);
  }

  // A narrow framed window on the left wall gives the room a second depth cue.
  addBox('left-window-frame', [0.14, 2.7, 2.55], [-7.18, 3.75, -2.9], walnutDark, false);
  addBox('left-window-glass', [0.055, 2.42, 2.28], [-7.08, 3.75, -2.9], glass, false);
  addBox('left-window-mullion-v', [0.08, 2.42, 0.07], [-7.02, 3.75, -2.9], walnutLight, false);
  addBox('left-window-mullion-h', [0.08, 0.07, 2.28], [-7.02, 3.75, -2.9], walnutLight, false);
  addBox('left-window-sill', [0.42, 0.12, 2.7], [-6.94, 2.37, -2.9], walnutLight);

  // Small framed architectural details; no animation or per-frame allocations.
  addInstancedBoxes('corner-pilasters', [0.2, 6.25, 0.22], walnutDark,
    [-6.7, 6.7].map((x) => ({ position: [x, 3.2, -5.34] })), false);
  addInstancedBoxes('corner-capitals', [0.34, 0.16, 0.3], brass,
    [-6.7, 6.7].map((x) => ({ position: [x, 6.18, -5.3] })), false);

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = mesh.castShadow && !constrainedDevice;
      mesh.receiveShadow = !constrainedDevice;
    }
  });

  return root;
}
