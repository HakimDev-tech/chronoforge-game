# Journal de Progression — CHRONOFORGE

## 2026-12-19 — Phase 0 à 2
- Conception, étude de marché, GDD, charte et architecture.
- Prototype Three.js PBR, interactions, audio Foley, sauvegarde et langues.
- Vertical slice : boussole, montre de poche, chronographe, outils 3D et scripts ASMR.
- Workflow GitHub Pages ajouté sur main.

## 2026-12-19 — Phase 3 : implémentation
- Ajout de EconomySystem comme point d'entrée pour les transactions CF.
- Ajout de UpgradeSystem et définitions : efficacité de brosse, cliquet, auto-vis et bonus de certification.
- Ajout de AutomationSystem : bac ultrasonique, bras huileur et établi secondaire.
- Production hors ligne calculée par timestamps, plafonnée à huit heures ; ressources plafonnées à 30 unités.
- Conservation du reliquat fractionnaire de production passive pour éviter la perte de revenus à chaque tick.
- Sauvegarde migrée vers le schéma v2, en conservant la lecture de la clé v1.
- Ajout d'un astrolabe avec trois anneaux à aligner et d'une horloge hydraulique avec trois valves à calibrer.
- Ajout de l'interface de gestion et de ses traductions FR / EN / AR.
- Correction de l'import relatif de ProceduralTextures.
- Amélioration du nettoyage des géométries/matériaux et du retrait des écouteurs DOM dans dispose().

## Validation restante
- Le code a été préparé sur une branche dédiée.
- Le build doit être confirmé par le workflow CI et un test navigateur réel avant de déclarer la Phase 3 validée.
