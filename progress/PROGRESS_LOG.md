# 📓 Journal de Progression — CHRONOFORGE

Utilisez ce fichier pour sauvegarder l'avancement à chaque session de travail afin de ne jamais perdre le fil.

---

## Session 1 — 2026-12-19
- Recherche de marché indie 0$, game design complet, charte 100% Halal et création du dépôt GitHub privé `chronoforge-game`.

## Session 2 — 2026-12-19
- Choix **3D PBR Three.js** (ADR-006) et livraison de la **Phase 1** (boussole en laiton, foley Web Audio 0 musique, sauvegarde `localStorage`, FR/EN/AR).

## Session 3 — 2026-12-19
- **Objectif** : Exécution complète de la **Phase 2 — Vertical Slice & Démo Publique**.
- **Ce qui a été fait** :
  - `src/game/ArtifactBlueprints.ts` : ajout du système multi-artefacts (**Boussole Laiton**, **Montre de Poche Mécanique**, **Chronographe Industriel**).
  - `src/render/ProceduralTextures.ts` : nouveaux cadrans procéduraux haute précision (montre squelette émaillée + chronographe tachymétrique).
  - `src/render/ToolModels3D.ts` : 5 modèles 3D PBR d'outils qui suivent le curseur et s'animent à l'action (tournevis, brosse, pince, burette, tampon).
  - `src/game/ChronoforgeScene.ts` : ressort spiral 3D, levier de calibration de cadence, 4 à 6 vis dynamiques, 2 à 4 engrenages synchronisés et tic-tac adapté à chaque artefact.
  - `docs/06_ASMR_CLIPS_SCRIPTS.md` : scripts prêts à tourner des 3 premiers clips ASMR 8–12s sans musique.
- **Prochaine étape immédiate** :
  - **Phase 3** : Boutique d'améliorations d'outils + `AutomationSystem.ts` (revenus passifs & modules d'atelier) + **Astrolabe en laiton** & **Horloge d'Al-Jazari**.
