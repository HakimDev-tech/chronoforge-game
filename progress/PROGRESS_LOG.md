# 📓 Journal de Progression — CHRONOFORGE

Utilisez ce fichier pour sauvegarder l'avancement à chaque session de travail afin de ne jamais perdre le fil.

---

## Session 1 — 2026-12-19
- **Objectif** : Recherche de marché indie 0$, game design complet, charte Halal et initialisation du dépôt GitHub.
- **Ce qui a été fait** :
  - Analyse des niches rentables 2026 (*Job Simulators 34,7%*, *Cozy/Restauration 11%*, *Automation 8,4%*, *Active Incrementals*).
  - Conception complète de **CHRONOFORGE** (réparation mécanique tactile + diagnostic procédural + micro-automatisation).
  - Rédaction de la **Charte de Conformité 100% Halal** (0 musique, 0 personnage féminin, 0 visage humain complet).
  - Création et initialisation du dépôt GitHub privé `chronoforge-game`.

## Session 2 — 2026-12-19
- **Objectif** : Choisir la dimension graphique finale (**3D PBR Three.js**) et livrer le prototype complet de la **Phase 1**.
- **Ce qui a été fait** :
  - Décision ADR-006 : **Three.js 3D PBR** (tapis d'atelier millimétré, bordure noyer, matériaux laiton/acier/verre/rubis, ombres douces, éclairage chaud/froid studio).
  - Initialisation du projet `Vite + TypeScript + Three.js` (`package.json`, `tsconfig.json`, `vite.config.ts`).
  - Implémentation de `ProceduralTextures.ts` (textures PBR 100% procédurales sans aucun asset payant + masque d'oxydation dynamique).
  - Implémentation de `AudioFoley.ts` (Web Audio API pur, 0 musique : clics tournevis, brosse, snap engrenage, goutte d'huile, tic-tac d'échappement, tampon sec).
  - Implémentation de `SaveManager.ts` (sauvegarde auto `localStorage`, crédits, commandes certifiées, langue FR/EN/AR, mute).
  - Implémentation de `ChronoforgeScene.ts` : boussole en laiton complète (4 vis dévissables → ouverture couvercle verre → brossage de la rouille en 3D → remplacement d'engrenage cassé → huilage des 3 pivots rubis → certification & tic-tac vivant + boucle de commandes infinies).
- **Prochaine étape immédiate** :
  - Tester localement (`npm install && npm run dev`), ajuster le ressenti tactile (*game feel*), puis attaquer la **Phase 2** (Montre de poche mécanique + Chronographe + déploiement GitHub Pages/itch.io).
