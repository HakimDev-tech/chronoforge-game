# Roadmap — CHRONOFORGE

## Phase 0 — Conception ✅
- [x] Étude de marché, GDD, architecture et charte de conformité
- [x] Dépôt et documentation initiale

## Phase 1 — Prototype 3D PBR ✅
- [x] Atelier Three.js, textures procédurales et éclairage PBR
- [x] Interactions de réparation et audio Foley
- [x] Sauvegarde et FR / EN / AR

## Phase 2 — Vertical Slice ✅
- [x] Boussole, montre de poche et chronographe
- [x] Modèles 3D des outils
- [x] Scripts de clips ASMR
- [x] Workflow GitHub Pages ajouté sur main

## Phase 3 — Progression & Automatisation ✅
- [x] Économie CF centralisée et sauvegarde v2 avec migration
- [x] Boutique : brosse, cliquet, auto-vis et bonus de certification
- [x] Bac ultrasonique avec production de pièces nettoyées
- [x] Bras huileur avec production de pivots lubrifiés
- [x] Établi secondaire avec revenus passifs et reliquat fractionnaire
- [x] Production hors ligne plafonnée à 8 heures et stocks plafonnés à 30
- [x] Astrolabe 3D et puzzle d'alignement angulaire
- [x] Horloge hydraulique 3D et puzzle de calibration des valves
- [x] Interface de gestion responsive et traductions FR / EN / AR
- [x] Nettoyage des événements et ressources Three.js à la destruction/reconstruction
- [x] Correctifs ergonomie tactile, plateau de vis adaptatif et calibration du chronographe
- [x] Build TypeScript/Vite et déploiement GitHub Pages vérifiés
- [x] Playtest et vérification visuelle/audio finale confirmés par le propriétaire du projet

## Phase 4 — Portails Web 0 $ (en cours)

### 4.1 — Préparation technique
- [x] Découper Three.js dans un chunk fournisseur indépendant
- [x] Réduire le seuil d'assets intégrés pour éviter d'embarquer inutilement des fichiers dans le JavaScript
- [x] Ajouter les métadonnées de partage et de référencement de base
- [x] Mettre à jour la documentation d'état du projet
- [x] Ajouter à la CI un rapport des tailles JS/CSS brutes, gzip et Brotli, conservé comme artefact
- [x] Mesurer le build initial : 575,5 KiB bruts, 149,7 KiB gzip, 124,3 KiB Brotli (JS + CSS)
- [x] Fixer des budgets CI : 180 KiB gzip total, 150 KiB Brotli total, 145 KiB gzip pour Three.js
- [ ] Vérifier le chargement sous sous-chemin et dans une iframe de portail
- [x] Ajouter un profil de rendu contraint basé sur le pointeur tactile et le nombre de cœurs CPU (anticrénelage, ratio de pixels et ombres réduits)
- [x] Suspendre la boucle de rendu lorsque l'onglet est masqué et la reprendre à son retour
- [ ] Profiler WebGL sur appareils modestes et ajuster les seuils à partir de mesures réelles
- [ ] Vérifier pause/reprise et stabilité du delta temporel sur navigateurs cibles

### 4.2 — Compatibilité portails
- [x] Ajouter à la CI la génération et la validation d'une archive HTML5 ZIP avec index.html à la racine
- [x] Documenter la matrice de compatibilité et l'ordre de priorité itch.io → CrazyGames → Poki
- [x] Ajouter un smoke test HTTP CI des chemins relatifs sous `/nested/portal/`
- [ ] Vérifier le rendu réel dans une iframe navigateur (dimensions, scroll parent, audio et stockage)
- [ ] Ajouter uniquement les adaptateurs SDK réellement requis, derrière des interfaces optionnelles
- [ ] Vérifier le fonctionnement sans SDK et sans compte éditeur

### 4.3 — Distribution
- [ ] Préparer la page de présentation et les médias de CHRONOFORGE
- [ ] Soumettre à itch.io en HTML5
- [ ] Évaluer puis soumettre à d'autres portails Web gratuits adaptés
- [ ] Vérifier les builds publiés, les contrôles de contenu et les retours joueurs

## Phase 5 — Autofinancement Steam
- [ ] Financer Steam Direct par les revenus du jeu Web
- [ ] Préparer Master Edition et démo Steam
