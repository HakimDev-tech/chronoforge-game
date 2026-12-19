# CHRONOFORGE — Restore, Diagnose & Automate

Jeu de simulation mécanique en 3D : démonter, nettoyer, diagnostiquer et restaurer des instruments de précision, puis développer un atelier semi-automatisé.

- Budget de production initial : 0 $
- Rendu : Three.js 3D PBR
- Stack : Vite + TypeScript + Three.js
- Audio : Web Audio API — bruitages mécaniques uniquement, aucune musique
- Sauvegarde : localStorage versionné avec migration
- Langues : français, anglais et arabe avec RTL
- Plateforme cible : navigateur desktop et mobile
- Distribution visée : portails Web compatibles HTML5/WebGL, en priorité sans frais initiaux

## Charte de conformité

- Aucune musique, mélodie ou piste instrumentale.
- Aucun personnage féminin, visage humain ou avatar.
- Aucun hasard payant, lootbox, pari ou gambling.
- Aucun élément magique, occulte, alcool, romance ou gore.
- L'astrolabe est présenté comme un instrument scientifique de mesure et de géométrie.
- Aucun SDK publicitaire ou SDK éditeur n'est chargé sans vérification préalable des règles, du consentement requis et de la compatibilité avec l'hébergement ciblé.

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
npm run preview
~~~

Le build de production est généré dans `dist/`. Les chemins d'assets sont relatifs afin de permettre un hébergement sous un sous-chemin, notamment GitHub Pages et les portails qui acceptent un paquet HTML5.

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

## État du projet

- Phase 0 : conception et documentation — terminée
- Phase 1 : prototype 3D PBR — terminée
- Phase 2 : vertical slice multi-artefacts — terminée
- Phase 3 : progression, économie et automatisation — terminée
- Phase 4 : optimisation et distribution Web — en cours

Consulter [la roadmap](progress/ROADMAP.md) et le journal des retours joueurs.
