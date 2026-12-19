# Architecture Technique — CHRONOFORGE

## Stack retenue (ADR-006)

- TypeScript strict + Vite.
- Three.js avec matériaux PBR, éclairage studio et tone mapping ACES.
- Interface HTML/CSS superposée au canvas.
- Web Audio API pour les seuls bruitages mécaniques procéduraux.
- localStorage versionné avec migration de schéma.
- GitHub Pages pour les builds de démonstration.

## Responsabilités

~~~text
src/
├── core/
│   ├── AudioFoley.ts
│   ├── EconomySystem.ts
│   └── SaveManager.ts
├── game/
│   ├── ArtifactBlueprints.ts
│   ├── AutomationDefinitions.ts
│   ├── AutomationSystem.ts
│   ├── UpgradeDefinitions.ts
│   ├── UpgradeSystem.ts
│   └── ChronoforgeScene.ts
├── render/
│   ├── ProceduralTextures.ts
│   └── ToolModels3D.ts
├── main.ts
└── style.css
~~~

## Économie et progression

- EconomySystem est l'unique point d'entrée pour débiter ou créditer les CF.
- UpgradeSystem valide les achats et expose des modificateurs de gameplay typés.
- AutomationSystem gère les niveaux de machines, les stocks produits et les revenus passifs.
- Les définitions de contenu sont séparées de la logique d'exécution.

## Automatisation hors ligne

La production repose sur des timestamps persistés, pas sur des timers qui supposeraient que l'onglet reste ouvert.

- Temps hors ligne maximal crédité : 8 heures.
- Stock maximal des ressources de préparation : 30 unités par ressource.
- Le bac ultrasonique produit des pièces nettoyées.
- Le bras huileur produit des pivots lubrifiés.
- L'établi secondaire produit des CF, avec conservation du reliquat fractionnaire.
- Une réparation consomme une pièce nettoyée et un pivot lubrifié pour obtenir un bonus fixe.

## Persistance

Le schéma v2 conserve les données historiques (crédits, commandes, langue, audio) et ajoute :
- niveaux d'amélioration ;
- niveaux et déblocages des machines ;
- stocks de pièces nettoyées et de pivots lubrifiés ;
- dernier horodatage de production ;
- reliquat de production de crédits.

Le chargeur accepte l'ancienne clé v1, normalise les valeurs et écrit le format v2. Les données invalides sont bornées ou remplacées par des valeurs sûres.

## Modèles avancés

- Astrolabe : trois anneaux rotatifs avec cibles angulaires déterministes. L'alignement est validé par une tolérance angulaire.
- Horloge hydraulique : réservoir translucide, niveau d'eau, flotteurs animés et trois valves à quatre positions. La calibration exige la séquence de positions définie.
- Les modèles restent générés en géométrie Three.js et textures canvas, sans dépendance à des assets payants.
- Les trois machines disposent de modèles 3D visibles et d'animations propres ; leur visibilité et leur échelle suivent leur état de déblocage/niveau.

## Qualité et contraintes

- Aucun appel réseau requis pour jouer.
- Aucun contenu audio musical.
- Pas de personnage ou de visage humain.
- Événements DOM retirés dans dispose(), géométries et matériaux libérés lors des reconstructions d'artefacts.
- Build de référence : npm run build.
