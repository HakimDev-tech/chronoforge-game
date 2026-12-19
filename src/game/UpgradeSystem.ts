import type { EconomySystem } from '../core/EconomySystem';
import type { SaveState } from '../core/SaveManager';
import { getUpgradeCost, UPGRADE_DEFINITIONS } from './UpgradeDefinitions';

export interface GameplayModifiers {
  brushEfficiency: number;
  ratchetSpeed: number;
  rewardMultiplier: number;
  autoScrewDelay: number;
}

export class UpgradeSystem {
  constructor(private readonly save: SaveState, private readonly economy: EconomySystem) {
    this.save.upgrades ??= {};
  }

  public getLevel(id: string): number {
    const value = this.save.upgrades[id];
    return Number.isInteger(value) && value >= 0 ? value : 0;
  }

  public purchase(id: string): boolean {
    const definition = UPGRADE_DEFINITIONS.find((item) => item.id === id);
    if (!definition) return false;
    const level = this.getLevel(id);
    const cost = getUpgradeCost(definition, level);
    if (cost === null || !this.economy.spend(cost)) return false;
    this.save.upgrades[id] = level + 1;
    return true;
  }

  public getModifiers(): GameplayModifiers {
    return {
      brushEfficiency: 1 + this.getLevel('brush_efficiency') * 0.18,
      ratchetSpeed: 1 + this.getLevel('ratchet_speed') * 0.12,
      rewardMultiplier: 1 + this.getLevel('craftsmanship_bonus') * 0.05,
      autoScrewDelay: this.getLevel('auto_screw_assist') > 0 ? Math.max(0.45, 1.35 - this.getLevel('auto_screw_assist') * 0.25) : 0,
    };
  }

  public calculateReward(baseReward: number): number {
    if (!Number.isFinite(baseReward) || baseReward <= 0) return 0;
    return Math.max(0, Math.floor(baseReward * this.getModifiers().rewardMultiplier));
  }
}
