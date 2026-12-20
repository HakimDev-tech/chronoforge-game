# CHRONOFORGE — Master Product Blueprint

> **Document de référence canonique — version 1.0**  
> Statut : **BASELINE PRODUIT APPROUVÉE**  
> Date : 19 décembre 2026  
> Dépôt : [HakimDev-tech/chronoforge-game](https://github.com/HakimDev-tech/chronoforge-game)  
> Jeu : https://hakimdev-tech.github.io/chronoforge-game/  
> Langue de référence : français ; le produit doit rester localisable en français, anglais et arabe.

---

## 0. Autorité, portée et règles de gouvernance

Ce document est la source de vérité produit de CHRONOFORGE. Il gouverne les décisions de game design, UX/UI, direction artistique, architecture, qualité, contenu, distribution et priorisation.

### 0.1 Règle de consultation obligatoire

Avant toute tâche substantielle sur CHRONOFORGE, l'assistant et tout contributeur doivent :

1. consulter ce document dans le dépôt ;
2. identifier le pilier, la phase et le critère d'acceptation concernés ;
3. vérifier l'état réel du dépôt et les fonctionnalités déjà validées ;
4. proposer ou exécuter uniquement un travail cohérent avec cette baseline ;
5. mettre à jour ce document lorsqu'une décision approuvée change la baseline.

Une demande ponctuelle ne doit pas conduire silencieusement à une dérive de genre, de vision, de scope ou de priorité. En cas de contradiction, **ce Blueprint prévaut jusqu'à décision explicite contraire du propriétaire du produit**.

### 0.2 Contrôle des changements

Les éléments suivants sont verrouillés :

- genre et promesse centrale ;
- piliers de gameplay ;
- contraintes d'identité et de contenu ;
- priorité du diagnostic et de la restauration sur l'automatisation ;
- ordre des phases et leurs gates de validation ;
- exigences de qualité et règles de non-régression.

Un changement de ces éléments exige une décision explicite du propriétaire. L'assistant doit exposer l'impact sur le produit, le travail déjà réalisé, les risques et la roadmap avant de l'appliquer.

Les détails d'implémentation peuvent évoluer sans approbation stratégique s'ils respectent la baseline. Toute déviation locale doit être documentée.

### 0.3 Règle anti-dérive

Aucune fonctionnalité ne sera ajoutée uniquement parce qu'elle est techniquement intéressante, facile à coder ou augmente le nombre de systèmes. Chaque travail doit améliorer au moins un résultat joueur mesurable : compréhension, choix, sensation, lisibilité, maîtrise, variété, fiabilité ou envie de continuer.

**Ne pas confondre avancement technique, volume de fonctionnalités et qualité du jeu.**

---

## 1. Vision produit

### 1.1 Définition

**CHRONOFORGE est un jeu indépendant de restauration et de diagnostic mécanique en 3D, tactile et contemplatif, dans lequel le joueur devient artisan-restaurateur d'instruments de précision.**

Le joueur observe des mécanismes anciens, comprend leurs dysfonctionnements, choisit une intervention, manipule des composants physiques, restaure leur fonctionnement et constitue progressivement une collection d'instruments remarquables.

### 1.2 Genre officiel

**Tactile Mechanical Puzzle-Sim** — puzzle-simulation mécanique tactile en 3D.

Sous-genres secondaires :
- restauration d'objets ;
- puzzle de diagnostic ;
- simulation artisanale légère ;
- collection et progression d'atelier.

Ce n'est **pas** :
- un idle game ou clicker ;
- un tycoon économique ;
- un jeu de gestion de personnel ;
- un jeu de crafting à inflation de ressources ;
- un simulateur industriel complexe ;
- un simple jeu de checklist où les étapes sont toujours identiques.

L'économie et l'automatisation sont des systèmes de soutien, jamais le cœur de l'expérience.

### 1.3 Promesse joueur

« Comprendre un mécanisme, lui rendre sa précision et ressentir chaque geste de restauration. »

Chaque commande doit offrir une petite énigme mécanique compréhensible, une intervention satisfaisante et un résultat visible, audible et vérifiable.

### 1.4 Fantaisie et rôle du joueur

Le joueur est un artisan indépendant qui restaure des instruments mécaniques historiques et scientifiques dans un atelier spécialisé. Il n'est ni un héros d'action ni un gestionnaire de chaîne de production. Sa progression vient de son savoir-faire, de la qualité de ses restaurations et de la réputation de son atelier.

### 1.5 Public et plateforme de départ

Public visé : joueurs appréciant les jeux de restauration, puzzles calmes, objets mécaniques, expériences ASMR, détails visuels et progression artisanale.

Plateforme prioritaire : navigateur desktop et mobile, avec distribution Web d'abord. Le support mobile doit être réel et testé, pas seulement responsive en CSS.

Un portage PC/Steam est une option ultérieure, conditionnée par des preuves de qualité, de demande et de capacité de production. Il ne doit pas piloter prématurément l'architecture.

---

## 2. Piliers produit non négociables

### P1 — Diagnostic avant exécution

Le joueur doit comprendre au moins une partie du problème avant de réparer. L'observation, les indices et les hypothèses doivent avoir un rôle ludique. Les tutoriels peuvent guider les premiers usages, mais ne doivent pas remplacer durablement le raisonnement.

### P2 — Manipulation mécanique crédible

Les pièces doivent sembler appartenir à un même objet physique. Les engrenages doivent rester attachés à leurs pivots, leurs axes et leurs trains cinématiques. Les interactions doivent être précises, prévisibles et cohérentes.

Le système d'assemblage cinématique des engrenages liés aux pivots rouges, avec rotation et transmission, est **validé et doit être préservé**. Toute évolution doit respecter cette base et ses tests de non-régression.

### P3 — Satisfaction tactile et sensorielle

Chaque geste doit fournir un retour visuel et sonore cohérent : prise, rotation, frottement, brossage, enclenchement, lubrification, tension, démarrage. Les animations doivent être lisibles et avoir une inertie maîtrisée, sans ralentir inutilement le joueur.

### P4 — Instruments distincts

Chaque instrument doit introduire une logique mécanique, une panne ou un type de diagnostic qui lui est propre. Changer seulement le modèle, le nombre de vis ou la quantité de pièces ne constitue pas une nouvelle expérience.

### P5 — Atelier et collection comme preuve de maîtrise

La progression doit être visible dans l'espace : instruments restaurés, vitrines, outils, établis et améliorations utiles. La galerie raconte ce que le joueur a accompli. Elle n'est pas un simple inventaire de récompenses.

### P6 — Calme, précision et respect des contraintes de contenu

Le rythme est posé, sans pression artificielle. Aucun contenu ne doit contredire les contraintes créatives et culturelles définies ci-dessous.

---

## 3. Boucle de gameplay canonique

La boucle complète d'une commande suit ces étapes. L'ordre exact peut varier selon l'instrument et la panne ; il ne doit pas devenir une checklist identique.

1. **Réception** — l'instrument arrive avec une provenance, un état initial et une demande de restauration.
2. **Observation** — inspection visuelle, manipulation limitée, écoute et tests simples.
3. **Diagnostic** — identification d'un ou plusieurs symptômes et formulation d'une hypothèse de panne.
4. **Plan d'intervention** — choix des outils, pièces et opérations pertinentes ; certaines décisions ont un coût ou un risque.
5. **Démontage ciblé** — ouverture des zones nécessaires, sans imposer de démonter tout l'objet à chaque fois.
6. **Restauration** — nettoyage, réparation, remplacement, lubrification, alignement ou réglage selon le diagnostic.
7. **Assemblage** — remise en place des composants avec contraintes physiques et cinématiques cohérentes.
8. **Calibration et test** — contrôle de la marche, du rapport de transmission, de la stabilité ou de la précision selon l'instrument.
9. **Certification** — résultat évalué selon l'exactitude du diagnostic, la qualité du geste, les pièces utilisées et la précision finale.
10. **Exposition et progression** — l'objet rejoint la collection, la réputation progresse et l'atelier peut évoluer.

### 3.1 Règle de variété

Les commandes peuvent combiner plusieurs pannes, mais doivent rester lisibles. Une panne doit être déductible à partir d'indices cohérents. Le jeu ne doit pas punir le joueur pour une information que le système ne lui a jamais donnée.

### 3.2 Règle de difficulté

La difficulté augmente par la combinaison et l'ambiguïté contrôlée des symptômes, la précision requise, les dépendances mécaniques et le coût d'une mauvaise intervention — jamais simplement par davantage de clics ou de composants.

### 3.3 Aide et accessibilité

L'aide est progressive : indice facultatif, diagnostic assisté, puis procédure guidée. Le mode normal doit rester compréhensible sans texte tutoriel permanent. Un mode défi sans aide peut être envisagé après validation du cœur de jeu.

---

## 4. Système de diagnostic et modèle de pannes

Le diagnostic est le principal chantier de différenciation du jeu.

### 4.1 Familles de pannes de référence

- **Transmission** : denture usée, engrenage incompatible, mauvais rapport ou blocage.
- **Alignement** : axe décentré, pivot mal positionné, jeu mécanique anormal.
- **Friction** : manque de lubrification, surface encrassée, frottement excessif.
- **Corrosion et contamination** : rouille, poussière, dépôt ou résidu.
- **Énergie et tension** : ressort, poids, pression ou réserve motrice insuffisante, selon l'instrument.
- **Régulation** : dérive de cadence, échappement ou oscillation instable.
- **Étanchéité / hydraulique** : fuite ou perte de pression pour les instruments qui le justifient.

Toutes ces familles ne sont pas requises dans le premier vertical slice. Elles constituent le vocabulaire de conception futur.

### 4.2 Indices autorisés

- mouvement irrégulier ou interrompu ;
- son mécanique anormal, uniquement lorsqu'il est pertinent ;
- oscillation ou dérive observable ;
- trace de corrosion, usure ou contamination ;
- jeu excessif ou résistance au mouvement ;
- résultat d'un test au banc.

Les indices doivent correspondre à la cause réelle. Éviter les faux indices arbitraires.

### 4.3 Architecture de données attendue

Les pannes, symptômes, interventions, pièces compatibles et résultats doivent être définis par des données typées et testables, séparées autant que raisonnablement possible du rendu Three.js.

Une commande doit pouvoir être reproduite à partir d'un identifiant/seed et d'une définition de panne, afin de faciliter les tests et le débogage.

---

## 5. Contenu et stratégie des instruments

### 5.1 Vertical slice initial — trois instruments

Le premier ensemble de qualité doit porter sur :

1. **Boussole mécanique** — diagnostic d'alignement, friction et liberté de rotation ; résultat lisible par la stabilité de l'aiguille.
2. **Montre de poche** — diagnostic de transmission, régulation et lubrification ; résultat lisible par la régularité et la précision de marche.
3. **Astrolabe** — diagnostic d'axes, d'assemblages concentriques et de calibration ; résultat lisible par la fluidité et la précision des anneaux.

Ces trois instruments doivent être suffisamment différents pour prouver le genre. Ils ne sont pas trois reskins d'une même séquence.

### 5.2 Instruments déjà présents dans le périmètre du projet

- Chronographe : contenu prévu, à intégrer après le vertical slice si sa mécanique apporte une expérience distincte.
- Horloge hydraulique inspirée des traditions historiques et scientifiques, notamment des travaux d'Al-Jazari : contenu avancé, après validation de la boucle principale.

La présence d'un instrument dans le code ou dans une liste ne signifie pas qu'il est terminé, équilibré ou validé par des joueurs.

### 5.3 Gate de contenu

Un nouvel instrument n'entre en production que si sa fiche démontre :
- une identité et une fonction propres ;
- au moins une panne ou un diagnostic distinct ;
- des interactions non redondantes ;
- un résultat de restauration clairement observable ;
- un coût de production compatible avec la qualité cible.

---

## 6. Progression, économie et automatisation

### 6.1 Philosophie de progression

La progression récompense la maîtrise et l'évolution de l'atelier, pas l'accumulation infinie de chiffres.

Le joueur progresse par :
- réputation et qualité des restaurations ;
- commandes plus complexes ;
- accès à des outils et bancs spécialisés ;
- amélioration de l'atelier ;
- collection d'instruments restaurés et certifiés.

### 6.2 Économie CF

Les crédits CF existants sont conservés comme devise principale de l'atelier. Ils servent à acheter des consommables, pièces, outils et améliorations. Les gains et coûts doivent être fondés sur des décisions significatives.

Aucune inflation de monnaie, boucle de farming ou prix artificiellement exponentiels ne sera ajoutée pour prolonger la durée de jeu.

### 6.3 Sceaux de Maîtrise

Une seconde ressource, les **Sceaux de Maîtrise**, est une option approuvée au niveau conceptuel mais **pas une fonctionnalité à implémenter avant validation du vertical slice**. Elle pourrait récompenser la précision, le diagnostic correct et les restaurations de qualité, puis débloquer des éléments de prestige non pay-to-win.

### 6.4 Améliorations

Les upgrades doivent modifier une capacité ou une qualité de travail de façon compréhensible : précision d'outil, accès à un test, réduction d'une opération répétitive, meilleure observation. Éviter les bonus abstraits +X% sans effet perceptible.

### 6.5 Automatisation

L'automatisation est un assistant d'atelier :
- préparation de pièces ;
- nettoyage de base ;
- opérations répétitives à faible valeur de décision ;
- organisation du flux de travail.

Elle ne doit jamais effectuer automatiquement le diagnostic central, choisir à la place du joueur une réparation complexe ou supprimer le plaisir de manipulation. Elle ne doit pas transformer le jeu en idle game.

### 6.6 Sauvegarde et intégrité de progression

La sauvegarde locale existante est conservée et doit être résiliente aux données corrompues, indisponibles ou anciennes. Toute migration de schéma doit être versionnée. Aucune progression ne doit disparaître silencieusement lors d'une mise à jour.

---

## 7. Direction artistique

### 7.1 Intention

**Un atelier d'horlogerie et d'instruments scientifiques, crédible, chaleureux, précis et digne d'une collection de musée.**

La direction doit évoquer la matière et le savoir-faire, pas un dashboard SaaS transformé en jeu.

### 7.2 Palette et matériaux

- laiton et bronze patinés, sans excès de saturation ;
- acier bleui ou poli ;
- cuivre, verre, émail et porcelaine ;
- bois sombre, cuir et feutre d'établi ;
- accents sobres pour les états interactifs et les alertes.

Les matériaux doivent avoir une réponse physique cohérente : roughness, metalness, normal detail, patine, micro-rayures et biseaux maîtrisés. Les reflets ne doivent pas nuire à la lisibilité.

### 7.3 Modélisation

Les pièces importantes doivent progressivement passer de primitives géométriques génériques à des modèles authored, idéalement Blender puis glTF/GLB optimisé.

Priorité :
1. instruments du vertical slice ;
2. pièces visibles et manipulées de près ;
3. outils tenus ou utilisés par le joueur ;
4. environnement et accessoires.

Les modèles doivent être cohérents en échelle, origine, pivots, hiérarchie et nomenclature. Le niveau de détail doit être adapté au rendu Web et aux appareils modestes.

### 7.4 Éclairage et rendu

- environnement d'atelier avec éclairage doux et directionnel ;
- environnement HDR/PMREM léger si le coût GPU le justifie ;
- ombres maîtrisées ;
- profondeur visuelle sans brouillard décoratif excessif ;
- pas de bloom ou post-processing gratuit ;
- lisibilité des engrenages et de leurs pivots prioritaire sur le spectaculaire.

### 7.5 Interface

L'interface doit être un instrument de travail, pas un panneau de jeu mobile générique.

- typographie hiérarchisée et lisible ;
- icônes SVG cohérentes, pas d'emojis dans le HUD final ;
- les icônes du HUD doivent partager une même grammaire de trait, rester lisibles aux tailles desktop et mobile, être masquées aux technologies d'assistance lorsque le libellé adjacent suffit, et les commandes sans libellé visible doivent exposer un nom accessible et leur état ;
- états et affordances explicites ;
- densité maîtrisée ;
- commandes contextuelles ;
- animations courtes et fonctionnelles ;
- RTL arabe traité comme un vrai mode de mise en page, pas un simple changement d'alignement.

### 7.6 Interdictions visuelles

Pas de gradients décoratifs, glassmorphism, ombres lourdes, cartes arrondies en excès ou esthétique « AI-generated dashboard ». Pas de modèles génériques sans intention mécanique.

---

## 8. Audio et identité sensorielle

La signature sonore est une expérience de **foley mécanique et d'ASMR**, pas une bande-son musicale.

Sons attendus :
- clics, cliquets et ressorts ;
- frottement, brossage et nettoyage ;
- vis et pièces posées sur l'établi ;
- engrenages en mouvement ;
- gouttes ou circulation hydraulique si l'objet le justifie ;
- démarrage et arrêt d'un mécanisme ;
- ambiance d'atelier très discrète, pluie ou silence.

Pas de musique, mélodie, instrument musical ou boucle musicale. Éviter les sons synthétiques artificiels lorsqu'un foley crédible est disponible. Les assets audio doivent être libres d'utilisation et correctement documentés.

L'audio doit être spatialement et temporellement cohérent, réglable, désactivable, et ne jamais être requis pour comprendre une information essentielle.

---

## 9. UX, accessibilité et contrôles

### 9.1 Principes UX

- Le joueur sait toujours quel objet il manipule et quel outil est actif.
- Les zones interactives correspondent à la géométrie et au geste attendu.
- Les erreurs d'interaction sont récupérables.
- Les étapes critiques disposent d'un retour d'état.
- Le joueur peut interrompre et reprendre une opération sans état incohérent.
- Le diagnostic n'est pas caché derrière des menus inutiles.

### 9.2 Desktop

Souris et clavier : sélection, rotation caméra, zoom, manipulation précise, raccourcis accessibles et focus clavier sur l'interface.

### 9.3 Mobile

Tactile : cibles adaptées, gestes sans conflit, multi-touch contrôlé, prise en charge de pointercancel et perte de focus, orientation portrait/paysage gérée explicitement. Le layout doit rester fonctionnel dans les petits viewports et les navigateurs mobiles.

### 9.4 Localisation

FR, EN et AR sont des langues de produit. Toute nouvelle chaîne doit être traduite dans les trois langues. L'arabe doit être testé en RTL pour les icônes directionnelles, les nombres, les boutons, les panneaux et les composants mixtes.

---

## 10. Architecture technique cible

### 10.1 Principes

- TypeScript strict et contrats de données explicites.
- Séparation entre domaine/gameplay, présentation Three.js, interface, persistance et audio.
- Modules petits et à responsabilité unique lorsque cela améliore réellement la testabilité.
- Pas de refactor massif motivé uniquement par l'esthétique du code.
- Dépendances limitées et budgets de performance conservés.
- Les systèmes métier doivent être testables sans renderer WebGL lorsque c'est possible.

### 10.2 Découpage logique cible

Le découpage ci-dessous décrit les responsabilités cibles, pas une obligation de créer tous ces fichiers immédiatement :

- **Core / Domain** : commandes, pannes, diagnostic, compatibilité des pièces, certification, économie, progression.
- **Mechanics** : GearAssembly, GearTrain, pivots, contraintes, transmission et calibration.
- **Game flow** : commande active, étapes, transitions, pause/reprise.
- **Rendering** : scène, caméra, ArtifactView, matériaux, éclairage, assets et animations.
- **Input** : InputController unifiant souris, clavier et tactile.
- **UI** : HudController, panneaux, commandes, feedback et états.
- **Localization** : dictionnaires FR/EN/AR et règles RTL.
- **Audio** : AudioFoley et gestion du cycle de vie audio.
- **Persistence** : SaveManager versionné, validation et migration.
- **Telemetry / QA** : événements anonymisés et opt-in si ajoutés, diagnostics et scénarios de test.

### 10.3 Robustesse WebGL

L'initialisation Three.js doit être isolée et protégée. En cas d'échec :
- afficher un message utilisateur clair ;
- proposer une action de rechargement si pertinente ;
- ne pas laisser le HUD silencieusement inerte ;
- ne pas enregistrer des listeners dépendants d'un état non initialisé ;
- libérer proprement les ressources après échec ou redémarrage.

Un test de fallback doit couvrir l'absence de WebGL et les erreurs d'initialisation.

### 10.4 Performance

Les budgets actuels de bundle, le découpage Three.js, le packaging ZIP et le smoke test sous-chemin sont des acquis à conserver. Ils ne sont pas une priorité de développement fonctionnel tant qu'aucune régression ou mesure ne le justifie.

Objectifs :
- chargement et démarrage prévisibles ;
- pas d'allocation inutile dans les boucles d'animation ;
- géométries et matériaux réutilisés ;
- textures et modèles optimisés ;
- pause lorsque l'onglet est masqué ;
- delta-time stable ;
- qualité adaptative si nécessaire pour les GPU modestes.

Aucune cible FPS universelle ne doit être déclarée validée sans mesure sur appareil réel.

### 10.5 Tests

- tests unitaires du diagnostic, des règles de compatibilité, de l'économie, de la progression et des sauvegardes ;
- tests de cinématique des engrenages et d'attachement aux pivots ;
- tests d'intégration des étapes de restauration ;
- smoke tests de build et de sous-chemin ;
- tests E2E desktop et mobile pour les parcours critiques ;
- smoke tests navigateur Chromium exécutés en CI : démarrage WebGL, présence du canvas, commandes HUD essentielles, changement FR/EN/AR et direction RTL, absence de débordement horizontal sur viewport mobile ;
- test de fallback en forçant l'indisponibilité des contextes WebGL, avec vérification que le message d'erreur est visible et que le HUD reste utilisable ;
- scénario E2E Chromium du premier cas boussole : la station de diagnostic laisse le canvas accessible au pointeur hors de son panneau, les tests cliquent des points projetés sur les pièces 3D ciblées (et non le centre arbitraire du canvas), les preuves ne sont enregistrées qu'après raycast sur les pièces 3D, une hypothèse erronée reste rejetée, le diagnostic exact déverrouille le plan, les deux interventions sont exécutées sur le mécanisme, le banc de test n'apparaît qu'après réparation conforme, ses mesures doivent réussir avant le transfert vers la restauration ;
- scénario E2E Chromium de la montre de poche : inspection 3D des profils de dents et de la continuité du rouage, diagnostic de transmission, puis validation du plan de remplacement et de vérification de l'engrènement ;
- scénario E2E Chromium de l'astrolabe : inspection réelle des anneaux, diagnostic de frottement, nettoyage par échantillons de pointeur, lubrification, banc de contrôle des anneaux et transfert vers la restauration ; les points d'inspection des tores sont projetés sur leur surface, jamais au centre vide ;
- tests de domaine de certification couvrant les six scénarios, les mesures runtime/géométriques, le refus d'un test avant assemblage complet, les essais incomplets, répétés, inconnus et inter-instruments ;
- ces scénarios ne valent pas encore validation E2E de l'assemblage final complet, de la calibration finale et de l'écran de certification sur les trois instruments ; les gestes multi-touch et les performances restent à vérifier sur appareils réels ;
- tests de fallback WebGL ;
- tests manuels sur appareils réels.

Les tests doivent vérifier les comportements, pas uniquement la présence d'éléments DOM.

---

## 11. Qualité, validation et définition de « terminé »

Une fonctionnalité n'est pas terminée parce que le code compile ou que la PR est mergée.

### 11.1 Definition of Done — chaque tâche

- comportement aligné sur le Blueprint ;
- états normaux, erreurs et interruptions traités ;
- accessibilité et localisation concernées vérifiées ;
- pas de régression des systèmes validés ;
- tests appropriés exécutés et résultats rapportés ;
- les smoke tests navigateur ne sont pas présentés comme des tests de parcours complet ni comme une validation sur appareil réel ;
- build et CI verts ;
- documentation mise à jour si le contrat ou la décision change ;
- inspection visuelle ou test réel effectué lorsque la tâche le requiert.

Ne jamais déclarer un test réel effectué s'il n'a pas été exécuté.

### 11.2 Gates de maturité

**Gate 0 — Prototype stable**
- démarrage fiable ou fallback explicite ;
- une commande jouable de bout en bout ;
- sauvegarde récupérable ;
- zéro bug bloquant connu dans le parcours principal.

**Gate 1 — Vertical slice**
- trois instruments réellement distincts ;
- diagnostic compréhensible sans explication orale ;
- restauration et calibration satisfaisantes ;
- identité visuelle et sonore cohérente ;
- 10 à 20 joueurs externes testent le jeu ;
- objectif expérimental : au moins 70 % terminent deux commandes sans aide orale.

**Gate 2 — Bêta Web**
- 6 à 8 instruments distincts ;
- économie et progression testées ;
- desktop et vrais appareils Android/iOS testés ;
- zéro bug critique ouvert ;
- mesures de session et rétention recueillies sur un échantillon suffisant.

**Gate 3 — Produit indépendant mature**
- 12 instruments ou plus uniquement si leur qualité reste distincte ;
- galerie d'atelier évolutive ;
- localisation vérifiée par locuteurs compétents ;
- contenu, accessibilité, performance et support stabilisés.

Les seuils de complétion et de rétention sont des objectifs de validation internes, pas des garanties de succès ni des benchmarks universels. Les décisions doivent tenir compte de la taille et de la qualité de l'échantillon.

---

## 12. Roadmap officielle — ordre obligatoire

La roadmap est pilotée par des **gates**, pas par des dates promises. Une phase ne peut être déclarée terminée que lorsque ses critères sont démontrés.

### PHASE 0 — Baseline et stabilisation

**Objectif :** établir une base fiable et connaître les vrais défauts.

Travaux :
- auditer le démarrage WebGL et implémenter un fallback explicite ;
- découpler l'initialisation du renderer des listeners HUD ;
- reproduire et corriger les problèmes mobiles connus (orientation, RTL, gestion du pointer, capture/libération, continuité du brossage) uniquement après vérification ;
- tester pause/reprise, delta-time, sauvegarde et erreurs de stockage ;
- ajouter les tests ciblés indispensables ;
- conserver les budgets bundle, ZIP HTML5, CI et smoke test sous-chemin.

Gate de sortie :
- aucune erreur d'initialisation ne laisse une interface silencieusement morte ;
- parcours principal stable sur navigateur desktop ;
- tests mobiles ciblés exécutés sur au moins un Android réel et un iPhone/iOS réel, ou limitations explicitement consignées ;
- aucun système déjà validé n'est cassé.

### PHASE 1 — Vertical slice de qualité sur trois instruments

**Objectif :** prouver que CHRONOFORGE est un bon jeu avant d'élargir le contenu.

Travaux :
- formaliser le modèle de diagnostic et les données de pannes ;
- concevoir une commande distincte pour la boussole, la montre de poche et l'astrolabe ;
- introduire observation, indices, hypothèses et choix de réparation ;
- rendre le démontage ciblé et contextuel ;
- préserver la cinématique des engrenages et renforcer ses tests ;
- construire un banc de test et une calibration propres à chaque instrument ;
- distinguer les contrôles géométriques issus de l'état mécanique des essais dynamiques qui échantillonnent les transformations réelles de la scène pendant une fenêtre temporelle ;
- pour la boussole, appliquer une excitation logicielle contrôlée et mesurer l'amplitude de réponse ainsi que l'excursion de l'aiguille ; pour la montre, mesurer la vitesse angulaire de la transmission et la dérive de marche ; pour l'astrolabe, mesurer le faux-rond observé et la continuité de rotation des anneaux ;
- chaque résultat dynamique doit exposer sa durée, son nombre d'échantillons, son unité, sa tolérance et sa provenance ; une simple validation de bouton ou une valeur statique ne constitue pas un essai dynamique ;
- la transformation échantillonnée doit rester pilotée par le modèle de diagnostic pendant toute la fenêtre d'essai ; aucune animation de présentation ou branche de fallback ne doit l'écraser ; chaque instrument doit avoir un test de régression qui distingue un état réparé d'une signature de panne ;
- qualifier explicitement ces mesures comme observations du modèle logiciel simulé, jamais comme mesures physiques validées ou données de capteurs réels ;
- améliorer les modèles 3D prioritaires et les matériaux ;
- remplacer les emojis du HUD final par une iconographie SVG cohérente ;
- affiner le feedback tactile et le foley mécanique ;
- effectuer des tests de compréhension et de plaisir avec 10 à 20 personnes.

Gate de sortie :
- trois instruments offrent des problèmes mécaniques réellement différents ;
- au moins 70 % des testeurs terminent deux commandes sans aide orale (objectif, à interpréter avec le protocole et l'échantillon) ;
- les joueurs comprennent les indices essentiels ;
- les défauts critiques de manipulation sont corrigés ;
- les mesures dynamiques observent bien les transformations produites par le modèle de diagnostic, sans écrasement par les animations de présentation ;
- le vertical slice est visuellement cohérent du menu à la certification.

### PHASE 2 — Identité, galerie et économie de maîtrise

**Objectif :** donner une raison de revenir et rendre la progression tangible.

Travaux :
- concevoir la galerie et les vitrines d'instruments certifiés ;
- faire évoluer visuellement l'atelier par étapes utiles ;
- équilibrer crédits CF, coûts, récompenses et upgrades ;
- introduire les Sceaux de Maîtrise uniquement si les tests montrent qu'une seconde progression apporte une vraie décision ;
- intégrer l'automatisation comme soutien aux opérations répétitives ;
- produire et intégrer des sons mécaniques de meilleure qualité, sous licence appropriée ;
- ajouter chronographe et horloge hydraulique seulement après validation de leurs mécaniques propres.

Gate de sortie :
- chaque ressource a un usage intelligible ;
- l'automatisation ne supprime pas le diagnostic ;
- la progression est visible et comprise ;
- les nouveaux instruments passent la gate de distinction.

### PHASE 3 — Bêta Web et validation externe

**Objectif :** prouver la qualité, la compatibilité et l'intérêt du produit auprès de joueurs externes.

Travaux :
- tests E2E et manuels desktop/mobile ;
- étendre les smoke tests Chromium vers des scénarios complets de diagnostic, réparation, banc de test et certification ;
- exécuter les parcours tactiles sur Android et iOS réels ;
- profilage sur appareils modestes ;
- correction des défauts de performance et d'accessibilité ;
- instrumentation minimale, respectueuse de la vie privée, si nécessaire et clairement documentée ;
- préparer une version publique de test sur itch.io ;
- recueillir feedback qualitatif, complétion des commandes, lancement d'une troisième commande, durée de session et rétention.

Gate de sortie :
- aucun bug critique ou majeur non maîtrisé ;
- parcours complet stable sur les plateformes annoncées ;
- résultats de test documentés ;
- signaux de rétention et de satisfaction suffisamment solides pour justifier l'expansion.

### PHASE 4 — Distribution et expansion conditionnelle

**Objectif :** élargir la distribution sans compromettre la qualité.

Ordre :
1. stabiliser la version Web et la page de présentation ;
2. soft launch itch.io ;
3. évaluer une soumission à CrazyGames selon ses exigences techniques et éditoriales ;
4. étudier Poki ensuite, uniquement si le produit et les exigences de plateforme le justifient ;
5. envisager un portage Steam seulement après preuve de demande, contenu suffisant et qualité premium.

La monétisation ne commence pas avant validation de la boucle principale. Les publicités intrusives sont contraires au rythme contemplatif. Les options futures à évaluer sont un modèle gratuit avec monétisation très mesurée ou des packs de contenu payants. Aucun prix, modèle ou lancement n'est décidé par ce document.

---

## 13. Priorisation stricte

En cas de concurrence entre tâches, appliquer cet ordre :

1. **P0 — Bloquant / intégrité** : crash, perte de sauvegarde, parcours impossible, régression mécanique, WebGL sans fallback.
2. **P1 — Cœur de jeu** : diagnostic, diversité des pannes, manipulation, calibration, feedback.
3. **P2 — Qualité perçue** : modèles, matériaux, lumière, interface, audio.
4. **P3 — Compréhension et validation** : tests joueurs, UX, accessibilité, localisation, analytics respectueux.
5. **P4 — Progression** : galerie, économie, upgrades et automatisation de soutien.
6. **P5 — Distribution** : packaging supplémentaire, intégrations portails et marketing.
7. **P6 — Expansion** : nouveaux instruments, Steam, fonctionnalités secondaires.

Exception : une tâche de distribution ou d'infrastructure peut remonter si elle bloque un gate imminent ou corrige un défaut concret. Elle ne remonte pas pour sa seule valeur technique.

### Travail explicitement gelé jusqu'au Gate 1

- ajout de nouvelles plateformes de distribution ;
- nouveaux systèmes idle ou d'accumulation ;
- nouveaux instruments qui réutilisent la même checklist ;
- refactor global sans bénéfice de testabilité ou de livraison ;
- optimisation prématurée sans mesure ;
- monétisation et intégration publicitaire.

---

## 14. Contraintes créatives et éditoriales

Les contraintes suivantes sont obligatoires pour tout contenu, asset, audio, narration, interface et communication du jeu :

- aucune musique, mélodie ou instrument musical ;
- uniquement foley mécanique, ambiance naturelle discrète, silence et sons de manipulation ;
- aucun personnage féminin représenté avec un visage complet ;
- pas de gambling, loot boxes ou mécanique assimilable ;
- pas de magie, shirk ou contenu surnaturel incompatible avec l'identité voulue ;
- pas d'alcool ;
- pas de romance ;
- pas de gore ;
- les références historiques et scientifiques doivent être traitées avec respect et exactitude ; ne pas inventer de faits historiques.

Ces contraintes ne doivent pas être contournées par des assets tiers ou des contenus marketing.

---

## 15. Mesures et expérimentation

Les métriques sont des instruments de décision, pas des objectifs décoratifs.

À mesurer lors des tests :
- taux de démarrage et d'initialisation réussie ;
- taux de complétion de la première commande ;
- taux de complétion de la deuxième commande ;
- proportion de joueurs qui lancent une troisième commande ;
- temps passé par étape et points d'abandon ;
- erreurs de diagnostic et réparations incorrectes ;
- compréhension des indices sans aide orale ;
- appréciation de la manipulation, du son et de la lisibilité ;
- durée de session et rétention, avec taille d'échantillon documentée.

Ne pas optimiser une métrique isolée au détriment de la qualité. Une session longue peut signaler de la confusion plutôt que de l'engagement.

---

## 16. Risques et réponses

| Risque | Réponse obligatoire |
|---|---|
| Retour à une checklist répétitive | Gate de distinction mécanique pour chaque instrument et chaque commande |
| Scope creep / ajout de systèmes | Contrôle de changement et priorisation par gate |
| Visuels de prototype | Prioriser les assets héro et la cohérence de scène avant le volume |
| Refactor sans impact joueur | Exiger un bénéfice de testabilité, fiabilité ou livraison |
| Automatisation qui efface le gameplay | Limiter l'automatisation aux tâches de soutien |
| Mobile théorique mais non testé | Tests sur appareils réels avant annonce de compatibilité |
| WebGL fragile | Fallback explicite et tests de démarrage |
| Économie inflationniste | Récompenses liées à la maîtrise, coûts et sinks compréhensibles |
| Mesures trompeuses | Documenter protocole, échantillon, biais et limites |

---

## 17. État de référence au moment de la version 1.0

État rapporté au 19 décembre 2026, à re-vérifier dans le dépôt avant toute implémentation :

### Acquis à préserver
- application Web TypeScript / Vite / Three.js ;
- scène d'atelier 3D et interactions de restauration ;
- système d'assemblage cinématique des engrenages liés aux pivots rouges, rotation et transmission, validé après PR #3 ;
- outils et étapes de restauration déjà implémentés ;
- instruments de base définis dans le projet ;
- économie CF, upgrades et automatisation de soutien existants ;
- sauvegarde locale ;
- audio mécanique Web Audio sans musique ;
- localisation FR/EN/AR ;
- améliorations mobile déjà intégrées ;
- budgets bundle, découpage Three.js, ZIP HTML5, CI et smoke test sous-chemin ;
- déploiement GitHub Pages.

### Non considérés comme validés
- profondeur réelle et variété du diagnostic ;
- équilibre économique auprès de joueurs ;
- qualité finale des assets 3D ;
- stabilité sur un ensemble représentatif de mobiles ;
- rétention, durée de session et satisfaction ;
- compatibilité réelle en iframe sur les portails.

Le rapport d'audit Gemini du 19 décembre 2026 est une source d'analyse, pas une spécification supérieure à ce Blueprint. Ses notes et hypothèses ne sont pas des faits validés.

---

## 18. Procédure obligatoire pour chaque nouvelle tâche

Toute demande de travail doit être traduite en une fiche courte :

1. **Référence Blueprint** : section, pilier et phase concernés.
2. **Problème joueur** : quel problème concret est résolu ?
3. **État actuel** : fichiers et systèmes existants concernés, validés ou non.
4. **Changement minimal** : ce qui sera modifié et ce qui restera intact.
5. **Critères d'acceptation** : conditions observables et testables.
6. **Risques / régressions** : notamment engrenages-pivots, sauvegarde, mobile, audio et localisation.
7. **Vérification** : tests réellement exécutés et limites restantes.

Après chaque lot :
- mettre à jour la roadmap et les statuts si un gate est franchi ;
- consigner les décisions durables ;
- ne pas marquer une phase terminée sur la seule base d'un merge ou d'un build vert.

---

## 19. Décision produit finale

La direction officielle de CHRONOFORGE est un **Tactile Mechanical Puzzle-Sim** : un jeu de restauration et de diagnostic mécanique 3D, calme, précis, sensoriel et collectionnable.

Le cœur du produit est l'intelligence mécanique du joueur et la satisfaction de rendre vie à un instrument. L'atelier, l'économie, les améliorations, l'automatisation, la distribution et l'expansion existent pour renforcer cette expérience — jamais pour la remplacer.

**La priorité immédiate est PHASE 0, puis PHASE 1.** Aucune expansion de contenu, monétisation ou nouvelle infrastructure de portail ne doit détourner l'effort avant que le vertical slice de trois instruments ait prouvé sa qualité.

Ce document demeure la référence jusqu'à modification explicite approuvée par le propriétaire du produit.


---

# AMENDEMENT DE PRODUCTION — VERSION 1.1
**Date : 20 décembre 2026 — Complément approuvé de planification et de scope**

Cet amendement complète la baseline produit v1.0. Il ne remplace pas les piliers, contraintes créatives, règles de diagnostic, principes mécaniques ou exigences de qualité déjà établis. En cas de contradiction de calendrier ou de séquencement, le présent amendement prévaut pour la planification de la Release 1.0, sans effacer les ambitions de contenu ultérieur.

## A1. Définition de la Release 1.0

La première édition commerciale vise un jeu concentré et fini :
- les trois instruments du vertical slice (boussole mécanique, montre de poche, astrolabe) ;
- une restauration complète et différenciée pour chacun ;
- une campagne de lancement de 9 à 12 commandes réellement authored ;
- des variantes de pannes qui changent le raisonnement et les interventions ;
- un atelier fonctionnel et visuellement évolutif ;
- réputation, crédits CF et collection persistante ;
- trois protocoles de test et certification spécifiques ;
- localisation FR/EN/AR ;
- Web desktop prioritaire et support mobile uniquement sur les appareils effectivement validés.

Les 9–12 commandes sont un objectif de lancement, non un quota à remplir avec des répétitions. Si la qualité et la variété exigent de réduire ce nombre, la qualité prime et la décision est documentée. Les instruments supplémentaires (chronographe, horloge hydraulique ou autres) sont exclus du chemin critique de la Release 1.0.

## A2. Simulation : réalisme crédible, périmètre maîtrisé

Le jeu utilise une simulation mécanique déterministe, cohérente et explicable, pas une simulation physique exhaustive. Chaque instrument expose des états, contraintes, relations et mesures adaptés à sa mécanique. Une réparation doit modifier l'état simulé correspondant ; un banc de test doit calculer ses résultats à partir de cet état.

Toute mesure affichée doit préciser son unité, son protocole, sa tolérance et sa provenance. Les résultats sont des mesures du modèle simulé et ne doivent pas être présentés comme des mesures physiques réelles.

## A3. Séquencement du vertical slice

Le vertical slice reste un gate de trois instruments conformément à la vision canonique. Sa production est séquentielle pour limiter le risque :
1. construire la boussole comme référence de qualité et valider la boucle complète ;
2. intégrer la montre en prouvant une logique de transmission/régulation distincte ;
3. intégrer l'astrolabe en prouvant une logique d'axes/alignement/calibration distincte ;
4. valider les trois parcours dans un même produit et un même cadre de progression.

La boussole seule est un jalon intermédiaire, jamais le vertical slice final.

## A4. Progression et gestion

La restauration reste le cœur. L'économie CF, la réputation, les améliorations et l'automatisation sont des systèmes de soutien. Pas de recrutement, de tycoon, de farming obligatoire, d'inflation artificielle ou de systèmes de gestion parallèles dans la Release 1.0. Les Sceaux de Maîtrise restent gelés jusqu'à validation du vertical slice et preuve qu'ils ajoutent une décision utile.

## A5. Cible de calendrier et contrôle du scope

La cible de planification initiale est de 24 semaines de production concentrée, avec une réserve de quatre semaines. Ce chiffre est une hypothèse de pilotage à recalibrer après les deux premiers milestones mesurés, pas une garantie ni une raison de réduire la QA.

En cas de retard, réduire d'abord les éléments optionnels, accessoires et volume de commandes. Ne jamais réduire les exigences de stabilité, d'intégrité des sauvegardes, de différenciation des instruments, de qualité du parcours principal ou de conformité créative. Aucun nouvel instrument ou plateforme secondaire ne doit retarder la 1.0.

## A6. Garde-fous de sortie

Une phase n'est fermée que si ses livrables sont intégrés, testés, inspectés dans le jeu réel et documentés. Un build vert, une PR fusionnée ou une interface visible ne suffisent pas. Les gates exigent des preuves adaptées : tests automatisés, parcours E2E, inspection visuelle, profilage et tests sur appareils réels lorsque concernés.

## A7. Ordre de priorité de production

1. Intégrité, sauvegardes et régressions bloquantes.
2. Boucle de restauration, diagnostic et simulation.
3. Différenciation mécanique des trois instruments.
4. Qualité visuelle et tactile des instruments et de l'atelier.
5. Progression utile et campagne de lancement.
6. UX, audio, accessibilité et localisation.
7. Validation externe, compatibilité et release.
8. Expansion post-lancement.

Cet amendement rend explicites les limites de scope et le séquencement de production ; il ne déclare aucun gate déjà franchi.
