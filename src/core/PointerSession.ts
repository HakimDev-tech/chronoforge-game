export class PointerSession {
  private pointerId: number | null = null;

  public get activePointerId(): number | null {
    return this.pointerId;
  }

  public begin(pointerId: number): boolean {
    if (this.pointerId !== null) return false;
    this.pointerId = pointerId;
    return true;
  }

  public matches(pointerId: number): boolean {
    return this.pointerId === pointerId;
  }

  public finish(pointerId: number): boolean {
    if (!this.matches(pointerId)) return false;
    this.pointerId = null;
    return true;
  }

  public cancel(): number | null {
    const pointerId = this.pointerId;
    this.pointerId = null;
    return pointerId;
  }
}
