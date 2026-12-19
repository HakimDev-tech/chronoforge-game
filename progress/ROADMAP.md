# 🗺️ Feuille de Route (Roadmap) — CHRONOFORGE

> **Rendu choisi** : 3D PBR avec **Three.js** (ADR-006)

## Phase 0 — Initialisation & Conception ✅
- [x] Étude de marché indie 2026 (budget 0$)
- [x] Validation de la charte 100% Halal
- [x] Rédaction du Game Design Document (GDD)
- [x] Définition de l'architecture technique modulaire
- [x] Création du dépôt GitHub et des fichiers de suivi

## Phase 1 — Prototype Tactile 3D PBR (Three.js) ✅
- [x] Initialiser projet Vite + TypeScript + Three.js
- [x] Implémenter l'établi 3D PBR + textures procédurales (tapis vert, noyer, laiton, cadran)
- [x] Implémenter les 5 interactions : **Tournevis**, **Brosse**, **Pince**, **Burette**, **Certifier**
- [x] Ajouter la synthèse audio mécanique ASMR (Web Audio API, 0 musique)
- [x] Ajouter la sauvegarde `localStorage` et le support FR / EN / AR

## Phase 2 — Vertical Slice & Démo Publique ✅
- [x] Ajouter le 2e objet 3D : **Montre de poche mécanique** (3 engrenages + ressort spiral)
- [x] Ajouter le 3e objet 3D : **Chronographe industriel** (6 vis hex, 4 engrenages, levier de calibration)
- [x] Ajouter les **modèles 3D d'outils** suivis par le curseur (`ToolCursor3D`)
- [x] Préparer les scripts des 3 premiers clips ASMR 8–12s (`docs/06_ASMR_CLIPS_SCRIPTS.md`)
- [ ] Ajouter manuellement le workflow GitHub Pages (`.github/workflows/deploy.yml`, bloqué par le scope `workflow` du token)

## Phase 3 — Procédural & Micro-Automatisation (Prochaine étape 🎯)
- [ ] Implémenter la boutique d'améliorations d'outils (vitesse brosse, auto-vis, bonus crédits)
- [ ] Implémenter `AutomationSystem.ts` (bac ultrasonique, bras huileur, établi passif)
- [ ] Ajouter l'**Astrolabe en laiton** et l'**Horloge hydraulique d'Al-Jazari**

## Phase 4 — Préparation Portails Web 0$
- [ ] Optimiser le bundle (< 2 Mo) et le tactile mobile
- [ ] Intégrer `CrazyGamesAdapter.ts` (SDK officiel)
- [ ] Audit final complet de la Charte 100% Halal (visuel + audio)
- [ ] Soumission **CrazyGames (Basic Launch)** + **itch.io** + **Playgama/GamePix**

## Phase 5 — Scaling & Autofinancement Steam
- [ ] Atteindre les 100$ via les revenus Web → Ouvrir la page **Steam Direct**
- [ ] Préparer la version *CHRONOFORGE: Master Edition* + démo pour **Steam Next Fest**
