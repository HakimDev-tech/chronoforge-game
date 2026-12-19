import type { EconomySystem } from '../core/EconomySystem';
import type { SaveState } from '../core/SaveManager';
import { MACHINE_DEFINITIONS, MAX_AUTOMATION_OFFLINE_SECONDS, MAX_AUTOMATION_STOCK, type MachineId } from './AutomationDefinitions';

export interface MachineState { unlocked: boolean; level: number; }
export interface AutomationSnapshot {
  cleanedParts: number;
  lubricatedPivots: number;
  machines: Record<MachineId, MachineState>;
}
const MACHINE_IDS: readonly MachineId[] = ['ultrasonic_bath', 'automatic_oiler', 'secondary_bench'];

export class AutomationSystem {
  private lastProcessedAt: number;
  constructor(private readonly save: SaveState, private readonly economy: EconomySystem, now = Date.now()) {
    const data = this.save.automation;
    data.machines ??= {};
    for (const id of MACHINE_IDS) {
      const current = data.machines[id];
      data.machines[id] = {
        unlocked: current?.unlocked === true,
        level: Number.isInteger(current?.level) ? Math.max(0, Math.min(10, current!.level)) : 0,
      };
    }
    data.cleanedParts = this.clampStock(data.cleanedParts);
    data.lubricatedPivots = this.clampStock(data.lubricatedPivots);
    data.passiveCreditRemainder = Number.isFinite(data.passiveCreditRemainder) ? Math.max(0, Math.min(0.999999, data.passiveCreditRemainder)) : 0;
    const savedAt = Number.isFinite(data.lastUpdatedAt) && data.lastUpdatedAt > 0 ? data.lastUpdatedAt : now;
    this.lastProcessedAt = Math.min(savedAt, now);
    this.update(now);
  }
  private clampStock(value: number): number {
    return Number.isFinite(value) ? Math.max(0, Math.min(MAX_AUTOMATION_STOCK, value)) : 0;
  }
  public update(now = Date.now()): void {
    if (!Number.isFinite(now) || now <= this.lastProcessedAt) return;
    const elapsed = Math.min((now - this.lastProcessedAt) / 1000, MAX_AUTOMATION_OFFLINE_SECONDS);
    this.lastProcessedAt = now;
    const machines = this.save.automation.machines;
    const bath = machines.ultrasonic_bath;
    if (bath.unlocked && bath.level > 0) {
      this.save.automation.cleanedParts = this.clampStock(this.save.automation.cleanedParts + elapsed * bath.level / 180);
    }
    const oiler = machines.automatic_oiler;
    if (oiler.unlocked && oiler.level > 0) {
      this.save.automation.lubricatedPivots = this.clampStock(this.save.automation.lubricatedPivots + elapsed * oiler.level / 240);
    }
    const bench = machines.secondary_bench;
    if (bench.unlocked && bench.level > 0) {
      const accumulated = this.save.automation.passiveCreditRemainder + elapsed * bench.level * 0.025;
      const wholeCredits = Math.floor(accumulated);
      if (wholeCredits > 0) this.economy.earn(wholeCredits);
      this.save.automation.passiveCreditRemainder = accumulated - wholeCredits;
    }
    this.save.automation.lastUpdatedAt = now;
  }
  public unlock(id: MachineId): boolean {
    const definition = MACHINE_DEFINITIONS.find((item) => item.id === id);
    const state = this.save.automation.machines[id];
    if (!definition || !state || state.unlocked || !this.economy.spend(definition.unlockCost)) return false;
    state.unlocked = true;
    state.level = 1;
    return true;
  }
  public upgrade(id: MachineId): boolean {
    const definition = MACHINE_DEFINITIONS.find((item) => item.id === id);
    const state = this.save.automation.machines[id];
    if (!definition || !state?.unlocked || state.level >= 10) return false;
    const cost = Math.floor(definition.baseUpgradeCost * Math.pow(1.65, state.level - 1));
    if (!this.economy.spend(cost)) return false;
    state.level += 1;
    return true;
  }
  public consumeRepairSupplies(): number {
    const data = this.save.automation;
    if (data.cleanedParts < 1 || data.lubricatedPivots < 1) return 0;
    data.cleanedParts -= 1;
    data.lubricatedPivots -= 1;
    return 25;
  }
  public getSnapshot(): AutomationSnapshot {
    const machines = {} as Record<MachineId, MachineState>;
    for (const id of MACHINE_IDS) machines[id] = { ...this.save.automation.machines[id] };
    return { cleanedParts: this.save.automation.cleanedParts, lubricatedPivots: this.save.automation.lubricatedPivots, machines };
  }
}
