import type { InstrumentDefinition } from '../../domain/instruments/InstrumentContracts';

/** Stable logical component IDs mapped to persistent scene objects. */
export class InstrumentComponentRegistry<T extends object> {
  private readonly bindings = new Map<string, T>();

  bind(definition: InstrumentDefinition, componentId: string, object: T): void {
    if (!definition.components.some((component) => component.id === componentId)) {
      throw new Error(`Cannot bind unknown instrument component "${componentId}".`);
    }
    if (this.bindings.has(componentId)) {
      throw new Error(`Instrument component "${componentId}" is already bound.`);
    }
    this.bindings.set(componentId, object);
  }

  get(definition: InstrumentDefinition, componentId: string): T | null {
    if (!definition.components.some((component) => component.id === componentId)) return null;
    return this.bindings.get(componentId) ?? null;
  }

  getBoundIds(): string[] {
    return [...this.bindings.keys()].sort();
  }

  getMissingComponentIds(definition: InstrumentDefinition): string[] {
    return definition.components
      .filter((component) => !this.bindings.has(component.id))
      .map((component) => component.id)
      .sort();
  }

  clear(): void {
    this.bindings.clear();
  }
}
