/** Keeps the same horizontal world coverage when the viewport rotates. */
export interface ViewportFraming {
  aspect: number;
  verticalFov: number;
  horizontalFov: number;
  pointerPanScale: number;
}

const BASE_VERTICAL_FOV = 38;
const REFERENCE_ASPECT = 16 / 9;
const MIN_VERTICAL_FOV = 38;
const MAX_VERTICAL_FOV = 100;

export function getViewportFraming(width: number, height: number): ViewportFraming {
  const safeWidth = Number.isFinite(width) ? Math.max(1, width) : 1;
  const safeHeight = Number.isFinite(height) ? Math.max(1, height) : 1;
  const aspect = safeWidth / safeHeight;
  const referenceHorizontalFov = 2 * Math.atan(
    Math.tan((BASE_VERTICAL_FOV * Math.PI) / 360) * REFERENCE_ASPECT,
  );
  const requestedVerticalFov = 2 * Math.atan(
    Math.tan(referenceHorizontalFov / 2) / aspect,
  ) * (180 / Math.PI);
  const verticalFov = Math.min(MAX_VERTICAL_FOV, Math.max(MIN_VERTICAL_FOV, requestedVerticalFov));
  const horizontalFov = 2 * Math.atan(
    Math.tan((verticalFov * Math.PI) / 360) * aspect,
  ) * (180 / Math.PI);

  return {
    aspect,
    verticalFov,
    horizontalFov,
    pointerPanScale: aspect < 1 ? 0.08 : 0.35,
  };
}
