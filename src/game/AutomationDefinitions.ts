export type MachineId = 'ultrasonic_bath' | 'automatic_oiler' | 'secondary_bench';

export interface MachineDefinition {
  id: MachineId;
  label: string;
  description: string;
  unlockCost: number;
  baseUpgradeCost: number;
  output: string;
}

export const MACHINE_DEFINITIONS: readonly MachineDefinition[] = [
  { id: 'ultrasonic_bath', label: 'Bac ultrasonique', description: 'Prépare des pièces nettoyées pour les réparations suivantes.', unlockCost: 650, baseUpgradeCost: 420, output: 'Pièces nettoyées' },
  { id: 'automatic_oiler', label: 'Bras huileur', description: 'Prépare automatiquement des pivots lubrifiés.', unlockCost: 1050, baseUpgradeCost: 620, output: 'Pivots lubrifiés' },
  { id: 'secondary_bench', label: 'Établi secondaire', description: 'Produit des crédits CF de façon continue.', unlockCost: 1800, baseUpgradeCost: 900, output: 'Revenus passifs' },
];

export const MAX_AUTOMATION_OFFLINE_SECONDS = 8 * 60 * 60;
export const MAX_AUTOMATION_STOCK = 30;
