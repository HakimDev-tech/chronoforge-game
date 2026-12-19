export type ArtifactKind = 'compass' | 'pocket_watch' | 'chronograph';

export interface ArtifactBlueprint {
  kind: ArtifactKind;
  nameKey: string;
  baseReward: number;
  screwCount: number;
  screwRadius: number;
  gearCount: number;
  pivotPositions: [number, number, number][];
  hasMainspring: boolean;
  hasCalibration: boolean;
  tickInterval: number;
}

export const ARTIFACT_BLUEPRINTS: Record<ArtifactKind, ArtifactBlueprint> = {
  compass: {
    kind: 'compass',
    nameKey: 'artifactCompass',
    baseReward: 150,
    screwCount: 4,
    screwRadius: 1.88,
    gearCount: 2,
    pivotPositions: [
      [-0.66, 0.68, 0.42],
      [0.32, 0.69, 0.42],
      [0, 0.69, 0],
    ],
    hasMainspring: false,
    hasCalibration: false,
    tickInterval: 0.5,
  },
  pocket_watch: {
    kind: 'pocket_watch',
    nameKey: 'artifactPocketWatch',
    baseReward: 260,
    screwCount: 4,
    screwRadius: 1.88,
    gearCount: 3,
    pivotPositions: [
      [-0.78, 0.68, 0.38],
      [0.18, 0.69, 0.42],
      [0.82, 0.68, -0.35],
      [0, 0.69, 0],
    ],
    hasMainspring: true,
    hasCalibration: false,
    tickInterval: 0.36,
  },
  chronograph: {
    kind: 'chronograph',
    nameKey: 'artifactChronograph',
    baseReward: 400,
    screwCount: 6,
    screwRadius: 1.9,
    gearCount: 4,
    pivotPositions: [
      [-0.86, 0.68, 0.34],
      [0.16, 0.69, 0.42],
      [0.86, 0.68, -0.32],
      [-0.58, 0.68, -0.68],
      [0, 0.69, 0],
    ],
    hasMainspring: true,
    hasCalibration: true,
    tickInterval: 0.28,
  },
};

const ROTATION: ArtifactKind[] = ['compass', 'pocket_watch', 'chronograph'];

export function getArtifactKindForOrder(orderNumber: number): ArtifactKind {
  return ROTATION[(Math.max(1, orderNumber) - 1) % ROTATION.length];
}
