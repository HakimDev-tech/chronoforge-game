export type ArtifactKind = 'compass' | 'pocket_watch' | 'chronograph' | 'astrolabe' | 'water_clock';
export type SpecialMechanic = 'astrolabe_alignment' | 'hydraulic_calibration';

export interface ArtifactBlueprint {
  kind: ArtifactKind;
  nameKey: string;
  baseReward: number;
  screwCount: number;
  screwRadius: number;
  gearCount: number;
  pivotPositions: [number, number, number][];
  balancePivotPosition?: [number, number, number];
  hasMainspring: boolean;
  hasCalibration: boolean;
  tickInterval: number;
  specialMechanic?: SpecialMechanic;
}

export const ARTIFACT_BLUEPRINTS: Record<ArtifactKind, ArtifactBlueprint> = {
  compass: {
    kind: 'compass', nameKey: 'artifactCompass', baseReward: 150, screwCount: 4, screwRadius: 1.88, gearCount: 2,
    // Ruby bearings are positioned at the exact gear axes; the third pivot supports the central needle.
    pivotPositions: [[-0.66, 0.64, 0.38], [0.32, 0.64, 0.42], [0, 0.69, 0]],
    hasMainspring: false, hasCalibration: false, tickInterval: 0.5,
  },
  pocket_watch: {
    kind: 'pocket_watch', nameKey: 'artifactPocketWatch', baseReward: 260, screwCount: 4, screwRadius: 1.88, gearCount: 3,
    // Three gear bearings plus the independent central hand pivot.
    pivotPositions: [[-0.78, 0.64, 0.38], [0.18, 0.64, 0.42], [0.84, 0.64, -0.34], [0, 0.69, 0]],
    // The balance staff is offset from the hand arbor, as on a real pocket-watch movement.
    balancePivotPosition: [0.92, 0.69, 0.78],
    hasMainspring: true, hasCalibration: false, tickInterval: 0.36,
  },
  chronograph: {
    kind: 'chronograph', nameKey: 'artifactChronograph', baseReward: 400, screwCount: 6, screwRadius: 1.9, gearCount: 4,
    pivotPositions: [[-0.78, 0.64, 0.38], [0.18, 0.64, 0.42], [0.84, 0.64, -0.34], [-0.58, 0.64, -0.68], [0, 0.69, 0]],
    hasMainspring: true, hasCalibration: true, tickInterval: 0.28,
  },
  astrolabe: {
    kind: 'astrolabe', nameKey: 'artifactAstrolabe', baseReward: 650, screwCount: 8, screwRadius: 1.98, gearCount: 5,
    // Five ruby bearings share the five gear centers instead of using unrelated cardinal coordinates.
    pivotPositions: [[-0.78, 0.64, 0.38], [0.18, 0.64, 0.42], [0.84, 0.64, -0.34], [-0.58, 0.64, -0.68], [0.95, 0.64, 0.78]],
    hasMainspring: false, hasCalibration: true, tickInterval: 0.24, specialMechanic: 'astrolabe_alignment',
  },
  water_clock: {
    kind: 'water_clock', nameKey: 'artifactWaterClock', baseReward: 850, screwCount: 10, screwRadius: 2.02, gearCount: 6,
    // Six ruby bearings share the six gear centers, including the two outer gears.
    pivotPositions: [[-0.78, 0.64, 0.38], [0.18, 0.64, 0.42], [0.84, 0.64, -0.34], [-0.58, 0.64, -0.68], [0.95, 0.64, 0.78], [-0.98, 0.64, 0.78]],
    hasMainspring: false, hasCalibration: true, tickInterval: 0.2, specialMechanic: 'hydraulic_calibration',
  },
};

const ROTATION: ArtifactKind[] = ['compass', 'pocket_watch', 'chronograph', 'astrolabe', 'water_clock'];

export function getArtifactKindForOrder(orderNumber: number): ArtifactKind {
  return ROTATION[(Math.max(1, Math.floor(orderNumber)) - 1) % ROTATION.length];
}
