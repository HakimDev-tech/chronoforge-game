# Phase 4 — Préparation et distribution sur les portails Web

## Objectif

Transformer le build Vite actuel en un paquet HTML5/WebGL léger, stable et portable, puis le distribuer sur des portails qui acceptent les jeux Web sans exiger de budget initial.

Le jeu doit rester pleinement jouable sans SDK tiers. Les SDK de portails sont des intégrations optionnelles, ajoutées uniquement lorsqu'un portail ciblé les exige et après vérification de sa documentation et de ses règles éditeur.

## Contraintes non négociables

- Conserver le gameplay Three.js, la cinématique des engrenages et les interactions tactiles validées.
- Conserver le support français, anglais et arabe RTL.
- Conserver les sauvegardes locales et prévoir un comportement dégradé si le stockage est bloqué par une iframe.
- Aucun SDK publicitaire, achat intégré ou suivi tiers ajouté par défaut.
- Aucune publicité ne doit bloquer une action obligatoire ou la progression.
- Le build doit fonctionner depuis un chemin relatif et dans un contexte d'intégration iframe lorsque le portail l'autorise.
- Ne jamais déclarer une soumission ou une validation éditeur comme effectuée sans preuve.

## Livrables et critères d'acceptation

### 4.1 Préparation technique
- Rapport avant/après sur la taille des fichiers JavaScript et CSS produits.
- Rapport automatique CI des tailles brutes, gzip et Brotli, publié dans le résumé GitHub Actions et conservé 30 jours comme artefact.
- Budgets de poids fixés après collecte d'une première mesure fiable, et non sur des estimations.
- Vérification des chemins d'assets sur GitHub Pages et sous un sous-chemin de test.
- Smoke test CI qui sert le build sous `/nested/portal/` et vérifie que `index.html` ainsi que chaque asset JS/CSS local répondent correctement.
- Test réel dans une iframe navigateur encore requis pour valider le scroll parent, les dimensions, l'audio et le comportement de stockage.
- Profilage sur desktop et appareil mobile modeste : FPS, temps de démarrage, mémoire GPU et interactions.
- Réglages adaptatifs de rendu documentés et sans régression visuelle majeure.
- Boucle de rendu suspendue lorsque la page est masquée, puis reprise proprement.

**Implémentation initiale :** le rendu contraint est activé sur pointeur tactile ou appareil détecté avec quatre cœurs CPU ou moins : ratio de pixels plafonné à 1,35, anticrénelage désactivé et carte d'ombre réduite à 1024 px. Les autres appareils sont plafonnés à 1,75 et conservent les ombres 2048 px. Le rendu est suspendu sur `visibilitychange` et redémarre avec une horloge réinitialisée au retour de l'onglet.

Ces seuils sont provisoires : ils doivent être confirmés par des mesures FPS et un contrôle visuel sur appareils réels.

**Baseline du build CI (19 décembre 2026) :** CSS 15,1 KiB brut / 3,8 KiB gzip / 3,3 KiB Brotli ; JavaScript applicatif 65,8 / 20,0 / 17,3 KiB ; chunk Three.js 494,6 / 125,9 / 103,6 KiB. Total JS + CSS : **575,5 KiB brut / 149,7 KiB gzip / 124,3 KiB Brotli**. Les images, polices et autres ressources statiques ne sont pas incluses.

**Budgets bloquants CI :** total gzip ≤ 180 KiB, total Brotli ≤ 150 KiB, chunk Three.js gzip ≤ 145 KiB. Ces plafonds donnent environ 20 % de marge au-dessus de la baseline mesurée ; ils seront révisés si une optimisation ou un changement fonctionnel le justifie.

### 4.2 Compatibilité portails
- Procédure reproductible pour produire une archive HTML5 autonome et validée, avec `index.html` à la racine.
- Matrice de compatibilité par portail : formats acceptés, limites de taille, iframe, stockage, audio, SDK et règles de contenu.
- Priorité de soumission : itch.io, puis CrazyGames, puis Poki après adaptations ciblées.
- Adaptateurs SDK isolés et facultatifs, sans coupler le cœur du jeu à un fournisseur.
- Mode autonome vérifié sans SDK.

### 4.3 Distribution
- Page de présentation avec description, captures d'écran, commandes, langues et exigences.
- Archive de production validée et testée.
- Soumission itch.io HTML5, puis soumissions aux portails retenus selon leurs conditions.
- Suivi des validations, refus, changements demandés et métriques disponibles.

## Décisions déjà prises

- Hébergement public de référence : GitHub Pages.
- Build : Vite, sortie `dist/`, chemins relatifs `base: './'`.
- Découpage fournisseur : Three.js dans un chunk séparé pour permettre son cache indépendant.
- SDK : aucun choix fournisseur à ce stade.
- Monétisation : aucune intégration tant que la distribution et les règles éditeur ne sont pas vérifiées.

## Journal

### 19 décembre 2026 — Test de sous-chemin
- Ajout de `scripts/smoke-subpath.mjs` : serveur HTTP de test temporaire qui monte le build sous `/nested/portal/`, récupère `index.html`, puis vérifie toutes les références locales JS/CSS.
- Ajout du smoke test à la CI avant la mesure de bundle et le packaging ZIP.
- Le test vérifie le routage HTTP et les chemins relatifs ; il ne remplace pas un test navigateur réel en iframe.

### 19 décembre 2026 — Préparation de l'archive et sélection des portails
- Ajout d'une étape CI qui produit `chronoforge-html5.zip`, vérifie l'intégrité de l'archive et impose `index.html` à la racine.
- Ajout de `docs/PORTAL-COMPATIBILITY.md` avec les exigences publiques itch.io, CrazyGames et Poki et une stratégie de soumission graduelle.
- `SaveManager` confirmé compatible avec un stockage local indisponible : les accès sont protégés par try/catch et le jeu reste jouable sans persistance.

### 19 décembre 2026 — Livraison technique suivante
- Ajout d'un rapport automatique de taille des bundles JS/CSS : brut, gzip et Brotli.
- Publication du rapport dans le résumé CI et comme artefact téléchargeable pendant 30 jours.
- Suppression d'une allocation de `Vector3` à chaque frame dans l'animation de l'engrenage de remplacement, au profit d'une cible réutilisée.
- Première baseline mesurée : 575,5 KiB brut / 149,7 KiB gzip / 124,3 KiB Brotli pour JS + CSS.
- Ajout de budgets bloquants CI : 180 KiB gzip total, 150 KiB Brotli total et 145 KiB gzip pour le chunk Three.js.

### 19 décembre 2026 — Démarrage
- Démarrage de la Phase 4.
- Ajout du découpage Three.js dans un chunk fournisseur.
- Réduction du seuil d'assets inline de 4 Ko à 2 Ko.
- Ajout des métadonnées descriptives et Open Graph.
- Mise à jour de la roadmap et du README après confirmation de clôture de la Phase 3.
