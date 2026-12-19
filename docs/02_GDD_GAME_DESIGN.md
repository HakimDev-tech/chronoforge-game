# 🎮 Game Design Document (GDD) — CHRONOFORGE

## 1. Identité du Jeu
- **Titre** : CHRONOFORGE
- **Sous-titre** : *Restore, Diagnose & Automate*
- **Genre** : Job Simulator Tactile / Puzzle Mécanique / Micro-Automatisation Incrémentale
- **Plateforme prioritaire** : Navigateur Web (PC & Mobile responsive), puis Desktop (Steam/itch.io)
- **Public cible** : Fans de jeux satisfaisants/ASMR (*PowerWash Simulator*, *Assemble with Care*, *Nodebuster*, *Shapez*), amateurs d'horlogerie, de puzzles mécaniques et de jeux d'optimisation.
- **Langues MVP** : Anglais (marché mondial CPM élevé) + Français + Arabe (interface iconographique minimaliste pour limiter le texte).

## 2. Boucle de Gameplay Principale (Core Loop)
Chaque commande client (sans personnage ni visage — uniquement un **ticket de commande papier** et l'**objet mécanique** posé sur le tapis vert d'atelier) suit 5 étapes tactiles :

1. **Inspecter & Ouvrir** : Dévisser les vis du boîtier (tournevis rotatif ou clic maintenu satisfaisant).
2. **Diagnostiquer** : Utiliser la loupe / multimètre / tachymètre pour repérer les pièces cassées, oxydées, desserrées ou sèches.
3. **Réparer / Nettoyer** :
   - **Brosse laiton** : enlever la rouille/poussière (shader/masque de nettoyage progressif ultra-satisfaisant).
   - **Pince de précision** : retirer l'engrenage cassé et glisser le neuf (snap magnétique).
   - **Burette d'huile** : déposer une goutte exacte sur les pivots à friction élevée.
   - **Ressort / Régulateur** : calibrer la cadence du balancier jusqu'à ce que l'aiguille entre dans la zone verte.
4. **Tester & Valider** : Refermer le boîtier et actionner le remontoir. L'objet s'anime avec un tic-tac net, des reflets et un tampon **"CERTIFIÉ"** (score qualité 1 à 5 étoiles).
5. **Réinvestir & Automatiser** :
   - Gagner des **Crédits (CF)** et des **Plans (Blueprints)**.
   - Améliorer ses outils (tournevis magnétique, brosse ultrasonique, loupe thermique).
   - Acheter des **modules d'automatisation d'établi** : bac de nettoyage automatique, trieuse à engrenages, bras huileur, établi secondaire passif.

## 3. Progression des Objets Mécaniques (Contenu & Rejouabilité)
Pour maximiser le contenu à faible coût, les pannes sont **générées procéduralement** sur chaque modèle :

| Palier | Type d'objet | Nombre de pièces | Nouvelles mécaniques |
| :---: | :--- | :---: | :--- |
| 1 | Boussole en laiton | 4–6 | Dévisser, nettoyer, aligner aiguille magnétique |
| 2 | Montre de poche mécanique | 8–12 | Engrenages emboîtés, ressort spiral, huilage |
| 3 | Minuteur / Chronographe industriel | 12–16 | Calibration cadence, ressorts doubles, joints |
| 4 | Astrolabe & Sphère armillaire (héritage scientifique) | 16–24 | Anneaux concentriques, alignement géométrique |
| 5 | Horloge hydraulique inspirée d'Al-Jazari | 20–30 | Flotteurs, valves à eau, engrenages séquentiels |

## 4. Innovation & Valeur Ajoutée vs Concurrents
| Critère | *Assemble with Care* | *Supermarket / Shop Sims* | **CHRONOFORGE** |
| :--- | :--- | :--- | :--- |
| Rejouabilité | Faible (histoire linéaire courte) | Répétitive | **Forte** (pannes procédurales + automatisation) |
| Hook viral 8s | Moyen | Moyen | **Très fort** (ASMR mécanique + nettoyage + engrenages) |
| Contenu culturel/visuel | Personnages/narration | Générique | **Unique** (horlogerie, astrolabes, mécanique Al-Jazari) |
| Conformité Halal | Non (personnages, musique) | Partielle (musique) | **100% native** (0 musique, 0 visage, 0 personnage) |
| Compatibilité Web 0$ | Non | Non | **Oui** (HTML5 léger, chargement < 3s) |

## 5. Direction Artistique & Audio ASMR (100% Halal)
- **Style visuel** : *Vectoriel tactile "Blueprint & Laiton"* (clean, intemporel, ultra-lisible même en miniature mobile/TikTok).
  - Palette : Vert tapis d'atelier (`#1E3A2F`), Laiton chaud (`#C9A24B`), Acier brossé (`#8FA1AD`), Noyer foncé (`#2A1F1A`), Cuivre oxydé (`#5C7C6B`).
  - Micro-animations (« Juice ») : léger tremblement (screen-shake subtil) au snap d'engrenage, particules de poussière métallique, reflet spéculaire traversant le verre une fois réparé.
- **Audio (Zéro musique, 100% Foley/ASMR)** :
  - Clic sec de tournevis à cliquet
  - Tic-tac mécanique synchronisé à la cadence réelle de l'objet
  - Frottement doux de la brosse sur la rouille
  - « Plop » visqueux discret d'une goutte d'huile
  - Tampon d'encre sec « CERTIFIÉ »
  - Option d'ambiance : silence pur ou légère pluie contre une vitre d'atelier.
