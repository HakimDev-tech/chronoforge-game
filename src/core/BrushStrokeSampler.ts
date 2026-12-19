import { Vector2 } from 'three';

export class BrushStrokeSampler {
  private previous: Vector2 | null = null;
  private readonly maxStep: number;

  constructor(maxStep = 0.018) {
    this.maxStep = maxStep;
    if (!Number.isFinite(maxStep) || maxStep <= 0) throw new RangeError('Brush stroke maxStep must be a finite positive number.');
  }

  public sample(current: Vector2): Vector2[] {
    const previous = this.previous;
    this.previous = current.clone();
    if (!previous) return [current.clone()];
    const steps = Math.max(1, Math.ceil(previous.distanceTo(current) / this.maxStep));
    return Array.from({ length: steps + 1 }, (_, index) => previous.clone().lerp(current, index / steps));
  }

  public reset(): void {
    this.previous = null;
  }
}
