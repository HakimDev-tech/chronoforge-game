export interface UpgradeDefinition {
  id: string; label: string; description: string; maxLevel: number; costs: readonly number[];
}
export const UPGRADE_DEFINITIONS: readonly UpgradeDefinition[] = [
  { id: 'brush_efficiency', label: 'Brosse de précision', description: 'Nettoyage plus rapide et zone de brossage élargie.', maxLevel: 5, costs: [120, 260, 480, 780, 1180] },
  { id: 'ratchet_speed', label: 'Cliquet optimisé', description: 'Accélère le déplacement des vis retirées.', maxLevel: 5, costs: [150, 300, 540, 860, 1280] },
  { id: 'auto_screw_assist', label: 'Auto-visseur', description: 'Après la première vis, retire automatiquement les suivantes.', maxLevel: 3, costs: [600, 1000, 1600] },
  { id: 'craftsmanship_bonus', label: 'Certification supérieure', description: 'Augmente les crédits gagnés sur chaque réparation.', maxLevel: 5, costs: [200, 380, 650, 980, 1450] },
];
export function getUpgradeCost(definition: UpgradeDefinition, currentLevel: number): number | null {
  if (!Number.isInteger(currentLevel) || currentLevel < 0 || currentLevel >= definition.maxLevel) return null;
  return definition.costs[currentLevel] ?? null;
}
