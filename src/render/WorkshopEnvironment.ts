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
  const shadowGap = new THREE.MeshStandardMaterial({ color: '#171713', roughness: 0.92, metalness: 0 });
  const brass = new THREE.MeshStandardMaterial({ color: '#9b7940', roughness: 0.38, metalness: 0.78 });
  const brassHighlight = new THREE.MeshStandardMaterial({ color: '#c6a365', roughness: 0.3, metalness: 0.82 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#30383a', roughness: 0.46, metalness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#9fb9b2', roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.2, depthWrite: false });
  const warmGlass = new THREE.MeshStandardMaterial({ color: '#d8b879', emissive: '#6c4318', emissiveIntensity: 0.42, roughness: 0.32 });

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

  for (let x = -6.7; x <= 6.71; x += 1.34) {
    addBox(`wainscot-stile-${x.toFixed(2)}`, [0.055, 1.55, 0.08], [x, 1.02, -5.31], walnutLight, false);
  }

  // Recessed wall panels provide scale and a clear visual frame for the bench.
  for (const x of [-5.45, -3.65, 3.65, 5.45]) {
    addBox(`wall-panel-shadow-${x}`, [1.38, 2.65, 0.055], [x, 3.75, -5.43], walnutDark, false);
    addBox(`wall-panel-inset-${x}`, [1.24, 2.48, 0.035], [x, 3.75, -5.385], walnutLight, false);
    addBox(`wall-panel-top-rail-${x}`, [1.42, 0.065, 0.08], [x, 5.04, -5.32], brass, false);
    addBox(`wall-panel-bottom-rail-${x}`, [1.42, 0.065, 0.08], [x, 2.46, -5.32], brass, false);
  }

  // Central instrument cabinet. Its open shelves read as a real storage system,
  // not as a floating collection of decorative props.
  addBox('central-cabinet-back', [3.1, 2.25, 0.16], [0, 3.55, -5.31], walnutDark, false);
  addBox('central-cabinet-top', [3.28, 0.13, 0.62], [0, 4.72, -5.02], walnutLight);
  addBox('central-cabinet-bottom', [3.28, 0.13, 0.62], [0, 2.38, -5.02], walnutLight);
  for (const x of [-1.58, 0, 1.58]) {
    addBox(`cabinet-upright-${x}`, [0.12, 2.42, 0.62], [x, 3.55, -5.02], walnutLight);
  }
  for (const y of [3.12, 3.88]) {
    addBox(`cabinet-shelf-${y}`, [3.18, 0.11, 0.64], [0, y, -5.0], walnutLight);
    addBox(`cabinet-shelf-lip-${y}`, [3.18, 0.055, 0.055], [0, y - 0.015, -4.67], brass, false);
  }

  // Storage boxes and archival drawers, with restrained brass hardware.
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = -1.05 + col * 1.05;
      const y = 2.68 + row * 0.76;
      addBox(`archive-case-${row}-${col}`, [0.78, 0.46, 0.38], [x, y, -4.82], walnutDark);
      addBox(`archive-case-face-${row}-${col}`, [0.68, 0.34, 0.025], [x, y, -4.615], walnutLight, false);
      const label = addBox(`archive-label-${row}-${col}`, [0.23, 0.075, 0.018], [x, y + 0.04, -4.594], brass, false);
      label.castShadow = false;
      const pull = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), brassHighlight);
      pull.name = `archive-pull-${row}-${col}`;
      pull.position.set(x, y - 0.1, -4.57);
      root.add(pull);
    }
  }

  // Side cabinets create the impression of a working specialist's atelier.
  for (const side of [-1, 1]) {
    const x = side * 5.65;
    addBox(`side-cabinet-body-${side}`, [1.55, 2.5, 0.82], [x, 1.45, -4.9], walnutDark);
    addBox(`side-cabinet-cap-${side}`, [1.72, 0.14, 0.94], [x, 2.75, -4.86], walnutLight);
    for (let drawer = 0; drawer < 4; drawer++) {
      const y = 0.48 + drawer * 0.57;
      addBox(`side-drawer-${side}-${drawer}`, [1.35, 0.48, 0.08], [x, y, -4.44], walnutLight);
      addBox(`side-drawer-plate-${side}-${drawer}`, [0.34, 0.12, 0.025], [x, y + 0.04, -4.39], brass, false);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), brassHighlight);
      knob.name = `side-drawer-knob-${side}-${drawer}`;
      knob.position.set(x, y - 0.09, -4.35);
      root.add(knob);
    }
    addBox(`side-cabinet-plinth-${side}`, [1.62, 0.16, 0.9], [x, 0.14, -4.86], walnut);
  }

  // Precision tool board, mounted above the central work area.
  addBox('tool-board-shadow', [3.0, 1.42, 0.12], [0, 5.38, -5.4], walnutDark, false);
  addBox('tool-board-face', [2.82, 1.28, 0.055], [0, 5.38, -5.31], walnutLight, false);
  for (let i = 0; i < 7; i++) {
    const x = -1.12 + i * 0.37;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), i % 2 ? darkSteel : brass);
    shaft.name = `tool-board-tool-${i}`;
    shaft.position.set(x, 5.43, -5.19);
    shaft.rotation.z = (i % 2 ? -1 : 1) * 0.08;
    root.add(shaft);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.25, 10), walnutDark);
    handle.name = `tool-board-handle-${i}`;
    handle.position.set(x, 5.91, -5.18);
    root.add(handle);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 12, Math.PI), brass);
    hook.name = `tool-board-hook-${i}`;
    hook.position.set(x, 5.0, -5.18);
    root.add(hook);
  }

  // Twin inspection lamps with articulated-looking stems and warm diffusers.
  for (const side of [-1, 1]) {
    const x = side * 3.65;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.0, 12), darkSteel);
    stem.name = `inspection-lamp-stem-${side}`;
    stem.position.set(x, 4.75, -2.25);
    stem.rotation.z = side * 0.12;
    root.add(stem);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.29, 0.2, 32, 1, true), brass);
    shade.name = `inspection-lamp-shade-${side}`;
    shade.position.set(x, 4.22, -2.25);
    root.add(shade);
    const diffuser = new THREE.Mesh(new THREE.CircleGeometry(0.29, 24), warmGlass);
    diffuser.name = `inspection-lamp-diffuser-${side}`;
    diffuser.rotation.x = -Math.PI / 2;
    diffuser.position.set(x, 4.115, -2.25);
    root.add(diffuser);
    const lamp = new THREE.PointLight('#e8bd78', constrainedDevice ? 0.38 : 0.58, 5.5, 2);
    lamp.name = `inspection-lamp-light-${side}`;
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
  for (const x of [-6.7, 6.7]) {
    addBox(`corner-pilaster-${x}`, [0.2, 6.25, 0.22], [x, 3.2, -5.34], walnutDark, false);
    addBox(`corner-capital-${x}`, [0.34, 0.16, 0.3], [x, 6.18, -5.3], brass, false);
  }

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = mesh.castShadow && !constrainedDevice;
      mesh.receiveShadow = !constrainedDevice;
    }
  });

  return root;
}
