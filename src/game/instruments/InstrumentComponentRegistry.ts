/** Stable logical component IDs mapped to persistent scene objects. */
export class InstrumentComponentRegistry<T extends object> {
  private readonly bindings = new Map<string, T>();

  bind(componentIds: readonly string[], componentId: string, object: T): void {
    if (!componentIds.includes(componentId)) {
      throw new Error(`Cannot bind unknown instrument component "${componentId}".`);
    }
    if (this.bindings.has(componentId)) {
      throw new Error(`Instrument component "${componentId}" is already bound.`);
    }
    this.bindings.set(componentId, object);
  }

  get(componentIds: readonly string[], componentId: string): T | null {
    if (!componentIds.includes(componentId)) return null;
    return this.bindings.get(componentId) ?? null;
  }

  getBoundIds(): string[] {
    return [...this.bindings.keys()].sort();
  }

  getMissingComponentIds(componentIds: readonly string[]): string[] {
    return componentIds.filter((componentId) => !this.bindings.has(componentId)).slice().sort();
  }

  clear(): void {
    this.bindings.clear();
  }
}
