# 🏗️ Architecture Technique — CHRONOFORGE (Budget 0$)

## 1. Choix de la Stack Technique
Alignée sur les compétences Web (HTML/CSS/JS) pour une vitesse d'exécution maximale et un déploiement instantané sur les portails Web gratuits :

- **Langage** : TypeScript (ou JavaScript ES Modules)
- **Bundler** : Vite (build ultra-rapide, gratuit)
- **Rendu** : **Phaser 3** ou **HTML5 Canvas 2D** natif (chargement < 2 Mo idéal pour CrazyGames/Poki)
- **Interface HUD / Menus** : HTML/CSS léger (ou Tailwind) superposé au canvas
- **Audio (SFX uniquement)** : Web Audio API (synthétiseur procédural de clics/ressorts + lecture de `.ogg/.wav` CC0)
- **Persistance** : `localStorage` avec sauvegarde automatique toutes les 10 secondes + versioning du schéma + export/import JSON
- **Adaptateur Plateforme** : Couche `PlatformAdapter` abstraite pour brancher sans modifier le jeu :
  - `MockAdapter` (développement local & GitHub Pages)
  - `CrazyGamesAdapter` (SDK officiel pubs récompensées optionnelles & cloud save)
  - `ItchAdapter` (standalone HTML5 / Desktop Electron)

## 2. Arborescence Code Prévue
```text
src/
├── main.ts                 # Point d'entrée & bootstrap
├── core/
│   ├── GameEngine.ts       # Boucle principale, états (MENU, WORKBENCH, SHOP)
│   ├── EventBus.ts         # Communication découplée entre systèmes
│   ├── SaveManager.ts      # localStorage, auto-save, migration, export/import
│   └── AudioFoley.ts       # Web Audio API (SFX mécaniques uniquement, 0 musique)
├── gameplay/
│   ├── ArtifactFactory.ts  # Génération procédurale des objets & pannes
│   ├── MechanismSolver.ts  # Vérification physique/logique des engrenages & cadence
│   ├── ToolController.ts   # Tournevis, brosse, pince, burette d'huile, loupe
│   └── AutomationSystem.ts # Bras robotisés, bac ultrason, revenus passifs
├── data/
│   ├── blueprints.json     # Définitions des modèles (boussole, montre, astrolabe...)
│   ├── upgrades.json       # Arbre d'améliorations outils & automatisation
│   └── locales.json        # Textes FR / EN / AR
├── render/
│   ├── WorkbenchRenderer.ts # Tapis vert, ombres, pièces, particules de poussière
│   └── CleanMaskBuffer.ts   # Canvas hors-écran pour l'effet de nettoyage/dérouillage
└── platforms/
    ├── PlatformAdapter.ts   # Interface commune
    ├── MockAdapter.ts
    └── CrazyGamesAdapter.ts
```

## 3. Contraintes de Performance Web (Cibles Portails)
- **Poids initial** : < 5 Mo (idéal < 2 Mo).
- **Temps de chargement** : < 3 secondes avant le premier clic.
- **FPS cible** : 60 FPS stables sur PC et smartphones milieu de gamme.
- **Responsive** : Jouable souris (PC) et tactile (mobile/tablette).
