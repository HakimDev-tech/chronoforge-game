# CHRONOFORGE — Restore, Diagnose & Automate

Jeu de simulation mécanique en 3D : démonter, nettoyer, diagnostiquer et restaurer des instruments de précision, puis développer un atelier semi-automatisé.

- Budget de production initial : 0 $
- Rendu : Three.js 3D PBR
- Stack : Vite + TypeScript + Three.js
- Audio : Web Audio API — bruitages mécaniques uniquement, aucune musique
- Sauvegarde : localStorage versionné avec migration
- Langues : français, anglais et arabe avec RTL
- Plateforme cible : navigateur desktop et mobile

## Charte de conformité

- Aucune musique, mélodie ou piste instrumentale.
- Aucun personnage féminin, visage humain ou avatar.
- Aucun hasard payant, lootbox, pari ou gambling.
- Aucun élément magique, occulte, alcool, romance ou gore.
- L'astrolabe est présenté comme un instrument scientifique de mesure et de géométrie.

## Gameplay actuel

### Réparations
- Boussole en laiton
- Montre de poche mécanique
- Chronographe industriel
- Astrolabe scientifique à trois anneaux concentriques
- Horloge hydraulique à réservoir, flotteurs et trois valves réglables

### Progression
- Boutique d'améliorations : brosse de précision, cliquet optimisé, auto-visseur et bonus de certification.
- Bac ultrasonique : production de pièces nettoyées.
- Bras huileur : production de pivots lubrifiés.
- Établi secondaire : génération de crédits CF.
- Bonus de réparation lorsque des pièces nettoyées et des pivots lubrifiés sont disponibles.

Les productions hors ligne sont calculées à partir d'horodatages, plafonnées à huit heures et limitées par un stock maximal pour éviter une accumulation illimitée.

## Développement

~~~bash
npm install
npm run dev
npm run build
~~~

## Structure

~~~text
src/
├── core/       # Audio, économie et persistance
├── game/       # Blueprints, progression, améliorations, automatisation
├── render/     # Textures et modèles Three.js
├── main.ts     # Bootstrap, HUD et orchestration
└── style.css   # Interface HTML/CSS
docs/           # GDD, architecture, conformité et recherche
progress/       # Roadmap, journal et décisions
~~~

## État

- Phase 0 : conception et documentation
- Phase 1 : prototype 3D PBR
- Phase 2 : vertical slice multi-artefacts
- Phase 3 : économie, améliorations, automatisation et deux artefacts avancés — implémentation en cours de validation

Consulter la roadmap et le journal de progression.
