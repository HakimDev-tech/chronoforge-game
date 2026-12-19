# Phase 3 — Progression, automatisation et artefacts avancés

## Modules livrés

### Économie
EconomySystem centralise les débits et crédits. Les dépenses sont refusées si le coût est invalide ou si le solde est insuffisant.

### Améliorations
- Brosse de précision : efficacité de nettoyage multipliée par niveau.
- Cliquet optimisé : accélère l'animation des vis retirées.
- Auto-visseur : après une première action manuelle, automatise les vis restantes avec une cadence réglable.
- Certification supérieure : augmente les récompenses.

### Automatisation
- Bac ultrasonique : une pièce nettoyée toutes les 180 secondes par niveau.
- Bras huileur : un pivot lubrifié toutes les 240 secondes par niveau.
- Établi secondaire : 0,025 CF par seconde et par niveau.
- Ressources plafonnées à 30 unités ; production hors ligne plafonnée à 8 heures.
- Le reliquat fractionnaire de crédits est sauvegardé pour ne pas perdre la production entre deux mises à jour.

### Artefacts
- Astrolabe : trois anneaux concentriques, graduations scientifiques et alignement par pas de 30 degrés.
- Horloge hydraulique : réservoir, niveau d'eau, flotteurs animés et trois valves à quatre positions.
- Les trois machines disposent de modèles 3D PBR visibles dans l'atelier lorsqu'elles sont débloquées, avec animations indépendantes.
- La calibration ne peut être validée qu'après remplacement de l'engrenage.

## Économie de réparation
Une réparation certifiée consomme, si disponibles, une pièce nettoyée et un pivot lubrifié. La consommation donne un bonus fixe de 25 CF, en plus du multiplicateur d'amélioration de certification.

## Validation
La compilation de production est définie par npm run build. Le workflow CI ajouté à cette branche doit être vert avant fusion. Un playtest reste nécessaire pour mesurer les coûts, les cadences et la difficulté des puzzles.
