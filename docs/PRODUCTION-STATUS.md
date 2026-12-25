# CHRONOFORGE — Production Status
**Dernière vérification : 25 décembre 2026 — P1 clôturée ; P2 en cours. PR #64 à #85 intégrées, dont #85 pour la persistance complète de l'atelier.**  
**Référence courante : main = `011eac55560740e10794e4a7eda489bf14590905`. CI post-merge PR #85 : build PASS (140/140 tests, TypeScript, Vite, assets, sous-chemin, budgets et packaging HTML5) ; browser-smoke PASS (20/20 scénarios Chromium desktop/mobile). Déploiement GitHub Pages [#51815893885](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/51815893885) : succès.**  
**Statut global : reconstruction en cours — aucun vertical slice commercial validé.**

## 1. Position actuelle

| Domaine | Statut vérifié | Commentaire |
|---|---|---|
| Baseline technique historique | Réalisée, à revalider | Phase 0 et rapport existants ; ne pas confondre avec QA commerciale |
| Systèmes mécaniques | Partiellement validés | Préserver engrenages/pivots/transmission et vérifier les parcours |
| Diagnostic/restauration | Présents, profondeur à valider | Tests de bout en bout et variété joueur encore requis |
| Atelier | Fondations P1 intégrées | Atelier procédural, 40 objets rendus après batching ; pas de profilage GPU frame-time revendiqué |
| Assets héroïques authored | Boussole livrée ; autres planifiés | Source Blender + GLB + sidecar de la boussole versionnés ; montre/astrolabe restent planifiés |
| Trois expériences distinctes | Non validées comme parcours complets | Boussole, montre, astrolabe doivent être testées séparément |
| Campagne/progression commerciale | Non validée | 9–12 commandes cible roadmap |
| Audio/présentation finale | Non validés | Inspection et revue réelle nécessaires |
| FR/EN/AR | Présence existante, validation complète requise | RTL et parcours réels à tester |
| Mobile | Validation physique non réalisée | Émulation Chromium historique ; appareils réels à valider en P6 |

## 2. Références Git vérifiées

- Branche principale : `main`
- HEAD : `fd789573f6d304e086863f20dd23c81f55e722ea`
- PR #30 fusionnée le 20 décembre 2026 par squash : `5bf134a411fb2b8341be152e4494c5611862378b`.
- Commit parent précédent : `902886caef028792550102165db7e96138cad354`.
- PR #30 : [Rebuild the workshop environment](https://github.com/HakimDev-tech/chronoforge-game/pull/30), **fusionnée** ; branche candidate `rebuild/workshop-environment-foundation`, HEAD validé `f58fc561a9045b7540dc33b144cf0b8268d7d382`.
- Échec initial identifié et corrigé : variable `shadowGap` inutilisée (TS6133) ; contact tactile de brossage trop strict sur la réparation du palier de boussole.
- CI PR #30 : [run 50639535270](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50639535270) — **success**. Build, TypeScript, runtime/regression tests, packaging HTML5 et browser smoke passent.
- Browser smoke : **14/14 tests passent**, dont les parcours diagnostic/réparation de boussole, montre et astrolabe en desktop et mobile ; FR/EN/AR RTL et responsive vérifiés.
- Rapport de bundle : JS + CSS 684.6 KiB raw, 178.1 KiB gzip, 148.3 KiB Brotli (assets non-JS/CSS exclus). Artifacts HTML5 et rapport disponibles dans le run CI.
- Inspection visuelle : capture mobile confirme que l'environnement architectural est intégré et que l'atelier reste visible. Réserve non bloquante : arrière-plan et mobilier très sombres, avec un rendu encore procédural ; la finition commerciale et les assets héroïques Blender/glTF restent hors de ce milestone.
- La PR #30 est fusionnée dans `main`. L'environnement architectural est maintenant présent dans la branche principale.
- Le dépôt indique que la branche main n'a pas de protection de branche ; appliquer volontairement les gates de cette roadmap.

## 3. Phase et milestone actifs

**Phase active : P2 — Boussole de référence.**

**P0 — Baseline et intégrité : VALIDÉE et clôturée le 20 décembre 2026.**

**Milestone M0.1 : VALIDÉ et intégré dans `main`.**

- Diagnostics extraits et causes corrigées sans supprimer ni affaiblir les assertions.
- Build et suite de régression verts.
- Browser smoke desktop/mobile vert : 14/14.
- Inspection visuelle documentée ; réserve esthétique non bloquante sur la luminosité et le caractère procédural du décor.
- PR #30 fusionnée par squash ; HEAD `main` vérifié à `5bf134a411fb2b8341be152e4494c5611862378b`.

**M0.1 est clôturé.** L'intégration est confirmée sur main.

**M0.2 — validation post-merge et réconciliation : VALIDÉ par le propriétaire du produit.**
- HEAD main inclut PR #30 (`5bf134a...`) puis PR #32 (`8f9aaf5...`) ; le HEAD courant a été re-vérifié.
- CI post-merge #50640752147 : succès, jobs build et browser-smoke verts.
- Déploiement GitHub Pages #50640752137 : succès, build, artifact upload et deploy verts ; artifact `github-pages` présent (186 101 octets).
- La vérification HTTP/visuelle directe de l'URL publique n'a pas pu être exécutée depuis l'environnement de contrôle (résolution DNS indisponible et page non accessible via le navigateur de recherche). Le succès du workflow prouve la publication côté GitHub Actions, pas le chargement réel dans un navigateur utilisateur.
- Le diff de PR #30 portait sur les deux fichiers attendus (`ChronoforgeScene.ts` et `WorkshopEnvironment.ts`) ; le commit de squash est bien HEAD de main.
- Réconciliation détaillée ajoutée dans [M0.2-BASELINE-RECONCILIATION.md](M0.2-BASELINE-RECONCILIATION.md) : elle associe les systèmes historiques aux modules et tests concrets, en séparant preuves domaine, E2E Chromium, déploiement, navigateur public et appareils physiques.
- Cinématique engrenages/pivots/transmission : tests de régression automatisés PASS (attachement, rotation, remplacement, ratio 12:24). À préserver ; la preuve automatisée ne remplace pas la confirmation de gameplay physique.
- Diagnostic déterministe, interventions et certification : tests de domaine couvrant six cas PASS. Les E2E UI sont partiels : compass friction, pocket-watch transmission (diagnostic/plan), astrolabe ring friction. Le parcours montre jusqu'au banc de test et le parcours complet de restauration jusqu'à certification ne sont pas encore tous démontrés en UI.
- Sauvegardes : tests v2 round-trip, migration v1, corrupt/future schema, storage failures PASS.
- FR/EN/AR RTL et responsive : smoke E2E Chromium PASS dans le run PR #31 #50642053473. Emulation mobile uniquement ; aucun appareil physique validé.
- Anomalie CI identifiée sur la branche documentaire : run push #50642048857, tentatives 1 et 2, build PASS mais browser-smoke FAIL (13 pass / 1 fail) sur compass repair mobile. La cause était un point d'inspection réutilisé après recentrage caméra.
- PR corrective #32 [stabilize mobile compass repair target projection](https://github.com/HakimDev-tech/chronoforge-game/pull/32) **fusionnée** sur main à `8f9aaf5e42e2a50e3a8abd23c6e0844f1ad77463`. Le test utilise désormais une cible reprojetée après armement, sans contourner le raycaster ni retirer d'assertions.
- CI push PR #32 `50642818428` et CI pull-request PR #32 `50642830405` : **success**, browser-smoke **14/14**, build et régressions PASS.
- CI post-merge main [#50643125338](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50643125338) : **success**, build et browser-smoke terminés avec succès ; intégration PR #32 confirmée sur main.
- Déploiement GitHub Pages après PR #32 : workflow [#50643125263](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50643125263) terminé avec succès.
- Validation utilisateur : le parcours d'inspection de l'astrolabe a été exécuté jusqu'à l'étape 03 « Plan d'intervention ». L'utilisateur a confirmé que l'inspection manuelle des anneaux fonctionne après clic direct sur les éléments 3D ; l'absence de progression pendant l'attente seule était le comportement attendu. Le mapping des outils et le plan d'intervention ont été confirmés pendant cette session. Cette validation porte sur ce scénario d'inspection/plan, pas sur une restauration complète jusqu'à certification.
- L'ancienne PR documentaire #31 était basée sur `902886c...`, avant PR #32. Son run [#50649514722](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50649514722) échouait à 13/14 sur cette base obsolète. PR #33 a été créée depuis le HEAD corrigé, sa CI candidate est verte et elle est fusionnée.

**M0.2 est validé et clôturé** après réconciliation source/tests, correction PR #32, CI post-merge verte et validation utilisateur du scénario d'inspection/plan de l'astrolabe.

**Gate P0 : VALIDÉ.** La branche candidate PR #33 a été créée depuis le HEAD courant `8f9aaf5...` et sa CI complète [#50650199001](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50650199001) est **success** : runtime/regression tests, TypeScript/build, packaging HTML5, sous-chemin et browser-smoke/responsive passent. Le rapport de baseline est versionné dans `M0.2-BASELINE-RECONCILIATION.md`. Les régressions bloquantes identifiées ont été corrigées dans PR #32 sans retirer d'assertions. La gouvernance a été synchronisée et fusionnée via PR #33 (`9144011...`). La vérification publique directe reste non effectuée depuis l'environnement de contrôle. Les essais Android/iOS physiques restent à faire en P6 ; Chromium n'est pas présenté comme validation physique. P1 peut maintenant démarrer.

## 4. Risques ouverts

- Vérification directe du chargement public après déploiement non effectuée ; les outils de contrôle n'ont pas pu ouvrir l'URL publique. Le workflow Pages a néanmoins confirmé le déploiement.
- CI mobile compass repair : anomalie corrigée et PR #32 fusionnée ; CI pré-merge 14/14 PASS et CI post-merge main #50643125338 success. L'échec ultérieur sur l'ancienne branche documentaire est attribué à sa base obsolète et sera revalidé sur une branche synchronisée.
- Les tests mobiles sont de l'émulation Chromium, pas une validation Android/iOS physique.
- L'environnement a été inspecté sur capture mobile : composition lisible et établi dégagé ; réserve non bloquante, décor sombre et géométrie encore procédurale.
- Aucun modèle héroïque Blender/glTF final confirmé ; c'est un chantier de production ultérieur, pas un bloqueur de P0.

## 5. P1 — milestone actif et prochaine tranche

**Milestone actif : contrats instrument et pipeline d'assets (PR #36).** La candidate ajoute les contrats renderer-independent, les adaptateurs de la boussole, de la montre et de l'astrolabe, le registre d'assets héros, le validateur de budgets et le helper Blender → GLB.

Une revue approfondie a détecté deux défauts non couverts par la première version des tests :
- les pivots attendus dans le manifeste ne correspondaient pas aux IDs de pivots réellement définis par les contrats ;
- les opérations de nettoyage/lubrification étaient construites avant l'ajout des pivots spécifiques de la boussole et de la montre, et omettaient donc ces pivots.

Ces deux points ont été corrigés sur la branche candidate. Des tests vérifient désormais l'égalité exacte entre pivots du contrat et pivots du manifeste, ainsi que la couverture de tous les pivots par les opérations de nettoyage et lubrification.

**État de validation :** le run complet antérieur [#50653315502](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50653315502) validait la candidate précédente (63 tests runtime/régression, build, manifest, 14/14 E2E). Après les corrections ci-dessus, le run du HEAD courant [#50655747763](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50655747763) est **success** sur les deux jobs. Résultats : 65/65 tests Node, manifeste valide (3 assets planifiés, 0 exporté), TypeScript/build, sous-chemin et packaging HTML5 réussis ; browser-smoke Chromium **14/14** en 1,8 min. Le scénario astrolabe complet dispose d'un timeout local de 45 s ; toutes ses assertions sont conservées. Artifacts `chronoforge-html5` (185 153 octets) et `chronoforge-bundle-report` (484 octets) présents. Le bundle JS+CSS reste à 684,6 KiB raw / 178,1 KiB gzip / 148,3 KiB Brotli, sous les budgets mais avec 1,7 KiB de marge Brotli.

**Limites confirmées :** les contrats restent des adaptateurs transitoires et ne pilotent pas encore les objets de la scène Three.js ; les trois GLB héros restent planifiés ; le script Blender est écrit mais pas exécuté dans Blender ; l'atelier procédural nécessite encore une revue visuelle et un audit de ressources. Le rapport bundle précédent était à 148,3 KiB Brotli pour un budget de 150 KiB, avec une marge faible.

**PR #36 est fusionnée** sur main par squash à `7ec2b803a0d9873728ee6e3ffb93f882c5bf25e3`. CI post-merge [#50656193932](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50656193932) : build et browser-smoke PASS. Déploiement GitHub Pages [#50656193850](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50656193850) : build et deploy PASS.

**PR #37 est fusionnée** sur main par squash à `74cdc0dfacb1271819d4aafb503b2b2a0dcd4a66`. Le registre stable de scène boussole est intégré : bindings root/case/plate, deux frames d'engrenage persistantes, deux pivots, aiguille et pivot central ; complétude contrôlée à chaque reconstruction ; projection DEV des IDs et assertion E2E sur le canvas. CI candidate [#50657196664](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50657196664) : 69/69 tests Node, build et manifeste PASS ; bundle 686,2 KiB raw / 178,7 KiB gzip / 148,7 KiB Brotli ; browser-smoke Chromium 14/14 PASS avec l'assertion de mapping. CI et déploiement post-merge à vérifier sur main.

**PR #38 est fusionnée** sur main par squash à `b8c0939d173ec3be69691c6b51a73359b8441b99`. La migration des cibles boussole par IDs est donc intégrée. Le run post-merge [#50658963868](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50658963868) est vert, mais un second run post-merge [#50659032308](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50659032308) a échoué sur un seul E2E desktop (15/16 passés) ; le build, les 69 tests Node et les autres parcours sont verts. Les traces montrent que le parcours boussole atteint le banc de contrôle et ses deux réparations, puis Playwright expire à 30 s en attendant la stabilité du bouton « continuer ». Le scénario complet dépasse donc le budget global de 30 s, comme le scénario astrolabe déjà réglé à 45 s. Aucun indice de régression mécanique n'est établi par ces traces.

**PR #39 est fusionnée** sur main par squash à `eb41b2e9c4114bedc16eb9fd7eacf6aa989cdf41`. La CI candidate [#50660679598](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50660679598) est verte : 69/69 tests Node, build, manifeste, sous-chemin, packaging, budget bundle et 16/16 E2E Chromium. Le timeout de 45 s est local au scénario complet de la boussole ; toutes les interactions et assertions sont conservées. Après fusion, le build du run main [#50663308571](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50663308571) est vert ; le browser-smoke post-merge est encore en cours au moment de cette mise à jour. Le déploiement Pages [#50663308750](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50663308750) a terminé avec succès.

**Migration montre de poche — candidate `feat/p1-pocket-watch-stable-components` :** le contrat antérieur annonçait `mainspring`, `balance-pivot` et `balance-wheel`, mais la scène ne possédait que le mesh du ressort moteur et le pivot central ; aucun balancier ni fourche de régulateur n'existait. La candidate crée un véritable ensemble de balancier Three.js (jante, rayons et moyeu), avec un axe de balancier distinct du pivot central des aiguilles ; le pivot de balancier est positionné séparément sur la platine. La fourche de régulateur possède deux branches, reste ancrée indépendamment sur la platine et ses interactions de calibration résolvent le binding `regulator-fork` ; le contrat déclare l'opération de calibration sur la fourche et le balancier. Le balancier est animé dans les états de diagnostic et certifié, puis lie les trois assemblages d'engrenages/paliers, le ressort moteur, le pivot central, le balancier, la fourche de régulateur ancrée séparément et les aiguilles aux IDs du contrat. Les opérations de diagnostic utilisent les cibles stables de pivot et l'ensemble réel du balancier. Des tests de contrat et E2E vérifient la parité exacte des IDs et leur présence sur le canvas. Aucun modèle Blender/glTF n'est déclaré livré ; les assets héros restent planifiés.

**PR #40 — montre de poche : FUSIONNÉE** sur main par squash à `e874828d826132dcbbcb06956c872c77d6cd0670`. CI du HEAD final `fd05b36a8ec37c91ae5e523840ea6bbc49087305`, run [#50666380388](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50666380388) : build et browser-smoke PASS. Les 15 IDs de scène sont testés ; les assets héros restent planifiés.

**PR #42 — durcissement du pipeline Blender → GLB : FUSIONNÉE** sur main à `0bb3eec3e62b372b17799f27b4e453dbcdeeb954`. Le validateur contrôle maintenant la hiérarchie `CF_ROOT`, l'identité stable des meshes/pivots, l'absence de meshes non enregistrés, la parité exacte des pivots exportés, la provenance, les droits et la taille réelle du GLB. Des tests isolés couvrent les métadonnées valides et les dérives invalides. Les assets héros restent planifiés ; le script Blender n'a pas encore été exécuté dans Blender.

**PR #43 — cycle de vie audio : FUSIONNÉE** sur main par squash à `0474e3d7725393e4a249191430df93bd026162d7`. `AudioFoley.dispose()` ferme le contexte Web Audio de manière idempotente, libère sa référence au buffer et interdit une réinitialisation après destruction ; `ChronoforgeScene.dispose()` appelle cette libération. CI candidate [#50864953832](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50864953832) : 76/76 tests Node, build et browser-smoke PASS. Le build post-merge [#50865699057](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50865699057) et le déploiement GitHub Pages du même workflow sont PASS. Le browser-smoke post-merge [#50865699221](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50865699221) reste en cours au moment de cette vérification.

**Migration astrolabe — candidate `feat/p1-astrolabe-stable-components` :** le contrat initial ne décrivait que deux anneaux alors que la scène en rend trois. La candidate harmonise le contrat avec les trois anneaux concentriques réellement présents, ajoute un pivot de scène stable par anneau, lie les cinq assemblages d'engrenages et leurs cinq paliers, puis vérifie la parité exacte contrat/registre. Les opérations de réalignement, calibration, nettoyage et lubrification ciblent les trois anneaux par IDs stables. Les interactions 3D existantes sont conservées ; l'E2E astrolabe vérifie désormais les 19 bindings attendus. Les modèles Blender/glTF restent planifiés.

**Gate avant fusion astrolabe :** tests de contrat/registre, validation manifeste, TypeScript/build, sous-chemin, packaging HTML5, E2E desktop/mobile, parcours de réparation astrolabe et budget bundle. La candidate ne sera fusionnée qu'après succès de la CI complète.


## 6. Vérification et progression P1 — 21 décembre 2026

**PR #41 — intégration astrolabe : FUSIONNÉE** sur main par squash à `e62060a9b6e5d49588aa818a0a9d1e417482e7cb`. La candidate finale `b63eff8db326635bb534b2fc8b3e99a5fd3320cb` a passé les deux jobs CI (build et browser-smoke). Le contrat, les bindings de scène et les cibles d'interaction décrivent maintenant les cinq assemblages d'engrenages et les trois anneaux concentriques ; l'E2E vérifie 19 IDs stables. Le déploiement GitHub Pages post-merge [#50869343234](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50869343234) est terminé avec succès. Le CI post-merge [#50869342791](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50869342791) avait son build PASS et son browser-smoke encore en cours au moment de cette mise à jour. Cela ne constitue pas une validation visuelle humaine ni une validation mobile sur appareil physique.

**PR #44 — parité stricte contrats/manifest/export Blender : EN COURS.** La candidate `feat/p1-asset-component-contract-parity` ajoute pour chacun des trois instruments la liste complète `expectedComponentIds` au manifeste. Le validateur refuse désormais les IDs attendus absents, dupliqués ou non canoniques et compare exactement les IDs exportés aux IDs du contrat, en plus de la parité des pivots déjà contrôlée. Les tests comparent également les trois définitions de domaine, le manifeste et les IDs de scène de la boussole, de la montre et de l'astrolabe. Le script Blender inclut explicitement le composant logique `root` et les pivots (empties) dans `componentIds`, tout en conservant leur inventaire distinct dans `pivotIds` ; cela aligne les métadonnées GLB avec le modèle de domaine où les pivots sont aussi des composants.

La PR #44 ne prétend pas livrer des modèles 3D : les trois entrées du manifeste restent `planned`, aucun GLB héroïque n'est encore produit et le script n'a pas encore été exécuté dans Blender. Gate : CI complète verte, y compris tests de manifeste, contrat, TypeScript/build, budgets, packaging et browser-smoke. Aucun seuil ni assertion n'est abaissé.

**État P1 global :** PR #36–#44 ont posé les contrats, les IDs stables et les premières intégrations de scène ; cela ne ferme pas P1. Le gate P1 exige encore un pipeline Blender reproductible réellement exécuté, des assets héros authored, une revue de scène/ressources et l'absence de régression mécanique. La boucle complète de restauration des trois instruments et la validation physique mobile restent des gates ultérieurs de P2/P3 et P6 respectivement.


## 7. Vérification P1 — PR #44 à #46

**PR #44 — parité stricte contrat/manifest/export : FUSIONNÉE** sur main par squash à `7a4c9cf644d17f0def77c57f6605499a33c6cf6d`. Le manifeste déclare les IDs complets des composants et pivots pour les trois instruments. Le validateur exige des IDs canoniques uniques, l'inclusion de chaque pivot dans l'ensemble des composants, l'égalité exacte entre IDs attendus et exportés, ainsi qu'un conteneur GLB 2.0 dont le premier chunk JSON contient `asset.version = "2.0"`. CI candidate [#50871027418](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50871027418) : 82/82 tests Node, manifeste valide, TypeScript/build, budget, packaging et browser-smoke PASS. CI post-merge [#50871554016](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50871554016) : build et browser-smoke PASS. Déploiement GitHub Pages [#50871554021](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50871554021) : build et deploy PASS.

**PR #45 — marge du bundle : FUSIONNÉE** sur main par squash à `1831e1828cd32e12532bf6b71f1d1e1bd528b7c8`. Vite cible désormais ES2022, comme le `tsconfig.json` existant ; le split cacheable Three.js est conservé. Sans changer les budgets, le bundle est passé de 184 318 à 183 424 octets gzip et de 153 315 à 152 637 octets Brotli, soit 894 octets gzip et 678 octets Brotli économisés. Marge restante : 896 octets gzip et 963 octets Brotli. CI candidate [#50871412094](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50871412094) et CI post-merge [#50872312508](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50872312508) : build et browser-smoke PASS. Déploiement Pages [#50872312467](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50872312467) : succès. ES2022 est cohérent avec le target TypeScript existant ; le smoke navigateur reste Chromium, pas une validation complète Safari/Firefox ni appareil physique.

**PR #46 — exécution réelle Blender → GLB : FUSIONNÉE** sur main par squash à `5d759924be6e8c28d7f362ce3c7969fa7729a711`. Un workflow ciblé installe Blender 4.0.2 et exécute le véritable exporteur sur des scènes synthétiques générées à partir du manifeste. Le run push [#50872955259](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50872955259) et le run pull-request [#50873185706](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50873185706) du workflow Blender sont PASS. Environnement : Blender 4.0.2, Python 3.12.3, NumPy 1.26.4. Résultats exportés puis validés :
- Boussole : 9 composants, 3 pivots, 60 triangles, 5 928 octets.
- Montre : 15 composants, 5 pivots, 108 triangles, 10 160 octets.
- Astrolabe : 19 composants, 8 pivots, 120 triangles, 11 292 octets.
Le validateur a accepté les trois GLB 2.0 et sidecars avec parité exacte des composants/pivots. Les fichiers sont des fixtures de cubes synthétiques générées dans le runner, téléversées comme artifacts de test ; ils ne sont ni des modèles héroïques authored ni des assets ajoutés au jeu. Les trois entrées du manifeste du dépôt restent `planned`. La CI générale de PR #46 (build et browser-smoke) est PASS sur les runs push [#50873484654](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50873484654) et pull-request [#50873490391](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50873490391). Le CI post-fusion sur main [#50874317805](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50874317805), le workflow Blender [#50874317694](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50874317694) et le déploiement Pages [#50874317741](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50874317741) sont PASS.


## 8. Vérification P1 — PR #47 et post-fusion

**PR #47 — séparation cinématique/rendu : FUSIONNÉE** sur main par squash à `bad83481730d701af451be4d2a6fe90560cd791f`. Le module pur `src/domain/mechanics/GearTrainKinematics.ts` calcule la propagation des rapports de dents et du sens de rotation sans dépendance Three.js. Les classes d'assemblage et d'animation liées à Three.js résident désormais dans `src/render/mechanics`. La scène et les tests de régression consomment ces frontières explicites. Les assertions de transformation locale au remplacement, d'attachement au palier, de rotation du moteur et de transmission 12:24 sont conservées. Candidate PR [#50874575600](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50874575600) : build et browser-smoke PASS ; push [#50874406574](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50874406574) : PASS. Le CI post-fusion main [#50875269238](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50875269238) et le déploiement Pages [#50875270252](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50875270252) ont été déclenchés ; leur conclusion doit être confirmée avant de déclarer la validation post-fusion complète.

**Limites P1 inchangées :** les GLB Blender validés dans PR #46 sont des fixtures synthétiques de test, pas des assets héros authored. Les trois entrées d'assets restent planifiées. Aucune validation visuelle humaine, aucun appareil mobile physique et aucun vertical slice commercial complet ne sont déclarés par ces tests.


## 9. État courant — PR #48/#49 et audit du cycle de vie Three.js

**Référence Git courante vérifiée :** main à 0ff95feef910ec75441cbd433b8b851342e416d7.

- **PR #48 — réconciliation documentaire : FUSIONNÉE** à 619a4b4a338c399551a128b73d993a39cf63c37e. Elle a actualisé le statut à travers PR #47 ; cette mise à jour la complète, car son en-tête et son inventaire de preuves étaient devenus obsolètes après les PR suivantes.
- **PR #49 — batching de l'atelier : FUSIONNÉE** à 0ff95feef910ec75441cbd433b8b851342e416d7. L'environnement procédural utilise 26 groupes instanciés et 14 meshes individuels, soit 40 objets rendus au lieu d'environ 135 avant regroupement. Les tests imposent au moins 20 groupes instanciés, au plus 45 objets rendus et au moins 110 instances. Cela réduit les objets/draw submissions attendus ; aucune mesure GPU frame-time dédiée n'est revendiquée.
- **CI post-fusion PR #49** : run #50879979309, jobs build et browser-smoke PASS.
- **Déploiement Pages** : run #50879979217, build et deploy PASS. Cela prouve le succès du workflow GitHub Pages, pas une ouverture manuelle du site en navigateur réel.
- **Bundle JS + CSS mesuré sur main** : 708 535 octets raw, 184 309 octets gzip, 153 127 octets Brotli (rapport CI post-fusion PR #50). Plafonds inchangés : 184 320 octets gzip et 153 600 octets Brotli ; marges respectives 11 et 473 octets. Toute modification runtime doit être mesurée et optimisée, sans relever les plafonds.

### Audit de libération des ressources

L'inspection de ChronoforgeScene.dispose() confirme la libération des géométries, matériaux et textures par ensembles dédupliqués, la suppression des listeners, l'arrêt de la boucle RAF, la déconnexion du ResizeObserver, la destruction du renderer et le retrait du canvas. La fermeture du contexte audio et son idempotence ont déjà été corrigées dans PR #43.

**Défaut supplémentaire identifié :** le parcours de destruction traversait bien les InstancedMesh comme des meshes et libérait leurs géométries/matériaux, mais n'appelait pas InstancedMesh.dispose(). Dans Three.js r170, cet événement déclenche notamment le retrait du buffer GPU instanceMatrix via WebGLObjects. La libération de la géométrie ne remplace pas cet événement.

**Correction PR #50 FUSIONNÉE** à `e30676b359cf290c0a150c9e3f3045f3fbb2b80c` : `dispose()` est appelé sur chaque `InstancedMesh` pendant le parcours de scène, avant la libération commune des géométries et matériaux. Le test structurel de non-régression couvre ce contrat ainsi que les principaux éléments du cycle de vie. Il ne remplace pas un profilage GPU ni un test répété de montage/démontage dans un navigateur réel.

**État des assets :** le workflow Blender de PR #46 a prouvé l'export technique sur des fixtures synthétiques. Les trois modèles héroïques authored restent non livrés ; aucune fixture n'est présentée comme asset final.

**Décision de phase :** P1 reste ouverte. Le pipeline d'export testé, les contrats et les optimisations ne suffisent pas à satisfaire le gate P1 tant que la correction du cycle de vie, la revue visuelle de l'atelier et la production des assets héroïques ne sont pas validées.


### Validation post-fusion PR #50

- CI PR sur le commit exact `3614419bd05e8fcd0f9abb7bae88c61bdba1bcc5` : build et browser-smoke PASS (run #50881729199).
- CI push sur le commit de merge `e30676b359cf290c0a150c9e3f3045f3fbb2b80c` : le workflow #50881715790 s'est terminé avec succès.
- CI post-fusion #50882367142 : build PASS ; browser-smoke toujours en cours lors de cette mise à jour documentaire. Le browser-smoke push du commit PR est vert ; le run post-merge reste suivi séparément.
- GitHub Pages #50882367133 : build et déploiement PASS.
- Bundle : 708 535 raw / 184 309 gzip / 153 127 Brotli. Marges : 11 octets gzip et 473 octets Brotli. Aucune augmentation du plafond n'est acceptable ; le prochain changement runtime doit être une optimisation nette ou rester sous les plafonds avec marge de sécurité.


## 10. Réconciliation de la branche principale — PR #50 et #51

**HEAD main vérifié :** `83784c6cab1e19556b344be4c3594cc9fdaa9281`.

- **PR #50 — libération GPU des InstancedMesh : fusionnée** à `e30676b359cf290c0a150c9e3f3045f3fbb2b80c`. Le parcours de destruction appelle maintenant `InstancedMesh.dispose()` avant la libération des ressources partagées. La régression est couverte structurellement ; aucun profilage GPU dédié n'est revendiqué.
- **PR #51 — réconciliation documentaire : fusionnée** à `83784c6cab1e19556b344be4c3594cc9fdaa9281`. Cette PR documente le correctif, les preuves CI et les budgets mesurés.
- **CI main après PR #51** : run [#50883290892](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50883290892), jobs build et browser-smoke **PASS**.
- **Déploiement Pages après PR #51** : run [#50883290906](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50883290906), build et deploy **PASS**. Cela confirme le workflow de publication, pas une inspection manuelle du site dans un navigateur utilisateur.
- **Budget JS + CSS** : 708 535 octets raw, 184 309 gzip et 153 127 Brotli. Plafonds inchangés : 184 320 gzip et 153 600 Brotli ; marges de seulement 11 et 473 octets. Toute évolution runtime doit donc être optimisée et mesurée, sans relever les plafonds.
- **Assets héros** : les trois entrées du manifeste restent `planned`, avec `glb` et `metadataFile` à `null`. Le workflow Blender valide le vrai exporteur sur des fixtures synthétiques, mais aucun modèle authored n'est livré.
- **P1 reste ouverte** : les assets authored, leur intégration réelle, la revue visuelle de l'atelier et la validation des ressources doivent encore être réalisés. Le commit, la CI et le déploiement verts ne satisfont pas seuls le gate P1.

**Prochaine priorité technique :** produire et valider un premier asset héroïque authored de boussole, avec géométrie réellement composée, matériaux, hiérarchie, pivots et IDs canoniques ; inspecter son rendu dans la scène avant d'étendre la production à la montre et à l'astrolabe. Ne pas convertir les fixtures de test en assets de production.


## 12. Clôture P1 et démarrage P2 — 25 décembre 2026

**Décision : P1 clôturée sur le périmètre défini par la roadmap. P2 devient la phase active.** Cette clôture valide les fondations d'architecture, les contrats explicites, l'atelier procédural et le pipeline de production d'assets. Elle ne signifie pas que le jeu est terminé ni que la restauration complète de la boussole est jouable.

### Livrables P1 intégrés

- PR #56 — adaptateur d'indexation du GLB de boussole : fusionnée. L'adaptateur reconnaît le nœud racine CF_ROOT produit par Blender.
- PR #57 — pipeline de publication de l'asset authored : fusionnée. L'export réel Blender produit le fichier source, le GLB et le sidecar de métadonnées.
- PR #58 — asset héroïque de boussole : fusionnée à 72d14ba0cc0c40c329e4d42f1bd312d1ac73d1ad. Fichiers versionnés : assets/compass/compass.blend, assets/compass/compass.glb, assets/compass/compass.asset.json. Mesures : 42 936 triangles, 6 matériaux, 2 947 452 octets.
- PR #59 — workflow de publication corrigé : fusionnée à 73314a830a054cdaf12e3e651b09faa4b902f5ce. Les Actions publient la branche de l'asset et affichent une URL de comparaison ; le paramètre de dépôt interdit toujours aux Actions de créer elles-mêmes une PR.
- PR #60 — compatibilité du nœud racine Blender : fusionnée à 1f6d1c138b96c3872c3b3596eae1fbcf91d29980.
- PR #61 — chargement du véritable GLB par Three.js GLTFLoader puis indexation via l'adaptateur : fusionnée à fd789573f6d304e086863f20dd23c81f55e722ea. Elle a révélé et corrigé la prise en charge des composants GLB multi-matériaux importés comme Group contenant des Mesh.
- Le registre de composants, les identifiants stables et les pivots de la scène restent compatibles avec les systèmes mécaniques procéduraux existants. Les systèmes engrenages/pivots/transmission et le cycle de vie InstancedMesh restent préservés.
- Atelier : 26 groupes instanciés et 14 meshes individuels, soit 40 objets rendus pour l'environnement statique. Les ombres de l'environnement sont désactivées sur les appareils contraints.
- Le workflow de publication Blender sur le commit 73314a830a054cdaf12e3e651b09faa4b902f5ce est PASS ; il régénère et valide l'asset et publie une branche sans tenter de créer une PR via Actions.
- Rapport bundle du build de ce commit : 708 535 octets raw, 184 309 gzip et 153 127 Brotli. Plafonds : 180 KiB gzip et 150 KiB Brotli ; marges très faibles de 11 et 473 octets. Toute évolution JS/CSS doit être compensée par une optimisation nette ou rester sous ces plafonds.

### Validation et limites explicites

- Build, tests runtime/régression, validation du manifeste, TypeScript, build de production, sous-chemin, packaging HTML5 : PASS sur le candidat PR #61 (23de67c...).
- Browser-smoke : non attendu jusqu'à sa conclusion à la demande du propriétaire ; il n'est pas déclaré PASS pour cette clôture.
- CI post-merge du commit fd789573... : lancée au moment de cette mise à jour ; son état final doit être vérifié séparément.
- Déploiement Pages : le dernier déploiement réussi concernait 73314a830...; le déploiement du nouveau HEAD fd789573... est à vérifier séparément.
- Le modèle authored de la boussole est versionné et son GLB est chargé/indexé par le test Node réel. Il n'est pas encore substitué visuellement dans la scène de jeu : le montage runtime et la parité visuelle/mécanique appartiennent à P2.
- Aucune inspection visuelle manuelle du build final, aucun profilage GPU frame-time dédié et aucun test sur appareil physique ne sont revendiqués.
- La montre et l'astrolabe n'ont pas encore de modèles héroïques authored ; les fixtures Blender synthétiques ne sont pas des assets de production.

### P2 — premier milestone

**Objectif :** monter la boussole authored dans la scène réelle en conservant les pivots et transformations gameplay, puis achever la boucle de restauration de référence.

Ordre de travail :
1. charger l'asset authored avec fallback procédural sûr et gestion explicite des erreurs ;
2. raccorder les cadres de transformation gameplay aux pivots/éléments authored sans double transformation ;
3. rendre les composants réellement inspectables, démontables, réparables et remontables ;
4. conserver les identifiants, états diagnostiques, mesures dynamiques et sauvegardes ;
5. livrer friction et désalignement comme pannes distinctes, avec mauvaise réparation détectée ;
6. finaliser test dynamique, calibration, certification et onboarding ;
7. effectuer revue visuelle réelle et vérifier la stabilité/performance sur les cibles disponibles.

**Gate P2 :** un nouveau joueur termine une commande de boussole sans intervention développeur ; une mauvaise réparation est détectée ; une réparation correcte produit un résultat mesurable ; le parcours E2E et l'inspection visuelle sont validés.


## 14. Progression P2 — intégration boussole et modèle d'état — 25 décembre 2026

- PR #64 fusionnée dans `main` à `89f58162c2cad288dbbd78b5cbdd6a0285477b56` : chargement différé de la scène atelier, montage authored de la coque, de la plaque et de l'aiguille, fallback procédural, états d'asset exposés sur le canvas, captures CI desktop/mobile et contrôle de chargement différé pour les autres instruments.
- Le train d'engrenages reste piloté par les `GearAssembly` existants ; la géométrie d'engrenage authored et le raccordement final des pivots ne sont pas revendiqués.
- PR #65 fusionnée à `f6e969e0b176591a8fba5b7f4cd93d09b745e078` : ajout de `InstrumentComponentState`, snapshot sérialisable et sans dépendance Three.js, transitions immuables, inspection séquencée, démontage/remontage dépendant des pivots, nettoyage, lubrification, alignement, réparation et remplacement de pièce de même type avec identité logique stable.
- CI post-merge sur `f6e969e...` : 109/109 tests PASS ; validation du manifeste PASS ; TypeScript et build PASS ; sous-chemin et packaging HTML5 PASS. Déploiement Pages PASS (run 51802389912). Browser-smoke encore en cours au moment de cette réconciliation, donc non déclaré PASS.
- Le nouveau modèle d'état constitue une couche métier additive ; il n'est pas encore raccordé à la totalité des commandes UI, au système de sauvegarde actif ni à la simulation mécanique existante. Il ne remplace pas encore `DiagnosticRepairEngine`.
- Aucun parcours complet de restauration de la boussole n'est encore certifié. La montre et l'astrolabe n'ont pas d'assets héroïques authored.

## 13. Vérification post-merge de la clôture P1 — 25 décembre 2026

- PR #62 — réconciliation documentaire et passage en P2 : fusionnée à f0b9c0f497a94db8d08bc53511e4085eaa825645.
- CI post-merge sur ce HEAD : job build PASS, incluant tests runtime/régression, validation du manifeste, TypeScript, build de production, vérification du sous-chemin et packaging HTML5 (run 51790084526).
- Déploiement GitHub Pages sur le même HEAD : build, vérification de l'artifact, configuration Pages, upload et deploy PASS (run 51790084465).
- Browser-smoke post-merge : laissé en cours/non attendu à la demande du propriétaire ; aucun succès n'est revendiqué pour ce job.
- L'URL de production reste https://hakimdev-tech.github.io/chronoforge-game/ ; le succès du workflow Pages ne vaut pas inspection manuelle du rendu dans un navigateur utilisateur.
- La P1 est donc close au niveau architecture/atelier/pipeline et contrats d'instruments. P2 est active pour le montage visuel réel et la restauration complète de la boussole.

## 15. Progression P2 — service des composants et pont diagnostic — 25 décembre 2026

- PR #67 fusionnée à `7d2f022e...` : nettoyage, lubrification et alignement autorisés sur composants installés accessibles ou retirés, conformément aux opérations en place dans l'atelier. La réparation et le remplacement restent soumis au retrait.
- PR #68 fusionnée à `201ca63ac94db0936dc007eee76b70b7af73fa0b` : pont entre les preuves diagnostiques et identifiants de composants pour les trois instruments ; les inspections complétées incrémentent le registre métier ; les interventions physiques achevées appliquent les transitions correspondantes au snapshot de composants.
- Le remplacement d'engrenage suit maintenant dans le pont métier la séquence retrait → pièce de rechange du bon type → installation, en conservant l'identité logique stable.
- CI candidat PR #68 : 116/116 tests PASS ; manifeste, TypeScript/build, sous-chemin et packaging PASS. Browser-smoke non attendu jusqu'à sa conclusion ; ne pas le déclarer PASS. Vérifier séparément CI et Pages après le merge.
- Limites actuelles : snapshot des composants en mémoire seulement ; les mesures mécaniques et résultats de test restent pilotés par `DiagnosticRepairEngine` / `DiagnosticMechanicalState` ; les deux modèles ne sont pas encore unifiés ; pas encore de reprise après rechargement au milieu d'une commande.

## 16. Progression P2 — sauvegarde et reprise de commande — 25 décembre 2026

- PR #70 : schéma local v3, enveloppe JSON bornée pour la commande active, migrations v1/v2 sans suppression des sauvegardes sources, protection des sauvegardes corrompues et des versions futures.
- PR #71 : restauration validée de la session de diagnostic, reconstruction du moteur de réparation par rejeu déterministe des interventions, validation du snapshot de composants contre le contrat canonique et sauvegarde des mesures d'inspection.
- PR #73 : ajout d'un E2E navigateur qui effectue les inspections 3D, soumet un diagnostic, recharge la page et vérifie la reprise au stade des interventions ainsi que la conservation des compteurs d'inspection des composants.
- Candidat PR #73 : 124/124 tests PASS ; manifeste, TypeScript/build, sous-chemin et packaging HTML5 PASS. Browser-smoke E2E PASS sur le candidat (run 51804753079), y compris le scénario de reload. Build post-merge PASS et déploiement Pages PASS (run 51805003706) ; le browser-smoke post-merge reste à confirmer.
- Limites : le cache de résultats du test bench est reconstruit et ne conserve pas tous les échantillons précédents ; la reprise complète depuis les essais finaux jusqu'à la certification/récompense doit encore être couverte par un E2E ; le geste outil en cours n'est pas sérialisé.


## 17. Progression P2 — persistance complète de l'atelier — 25 décembre 2026

- PR #85 fusionnée dans `main` à `011eac55560740e10794e4a7eda489bf14590905`.
- Ajout d'un snapshot versionné et borné de l'atelier : vis, nettoyage de la rouille, retrait/remplacement d'engrenage, pivots nettoyés/lubrifiés, anneaux, valves, calibration et état de certification.
- Restauration visuelle et mécanique sur la même commande, avec validation stricte des indices, valeurs et dépendances ; aucun callback de récompense n'est rejoué au chargement.
- Nettoyage de la présentation diagnostique sans réinitialiser les réparations d'atelier lors du passage à la certification ou de sa reprise.
- Le validateur de snapshot contrôle aussi les capacités du blueprint : une boussole/montre sans régulateur ne peut pas restaurer une étape de calibration impossible ; les instruments à anneaux peuvent conserver leur calibration sans levier de régulateur.
- Le test navigateur couvre maintenant la reprise d'une commande en phase atelier après initialisation d'un contexte Chromium propre. Le scénario de PR #85 vérifie la phase, les vis, le nettoyage, le gear et les pivots/lubrification ; run CI candidat #51815310622 : build PASS et 20/20 scénarios Chromium PASS desktop/mobile.
- CI post-merge main : build et déploiement Pages PASS (run #51815893885). Le browser-smoke post-merge #51815894002 a également terminé PASS ; le candidat PR et le HEAD main ont tous deux exécuté les 20 scénarios Chromium desktop/mobile avec succès.
- PR #86 ajoute un scénario de restauration partielle en contexte Chromium neuf et vérifie les valeurs visibles de vis, rouille, engrenage, huile et calibration.
- Le parcours diagnostic boussole vérifie également une mesure hors tolérance après réparation partielle, bloque le handoff, recharge, termine l'intervention manquante, relance les mesures et n'autorise la suite qu'après conformité.
- Le même scénario exerce ensuite le gate final sur un snapshot complet valide : deux mesures dynamiques de boussole, tampon de certification, attribution du paiement et persistance des crédits/commandes après un nouveau rechargement. Ce test isole le contrat certification/récompense ; il ne simule pas les gestes physiques de restauration.
- Limite restante : un E2E joueur unique doit encore réaliser toutes les interventions de restauration dans la scène 3D, provoquer un échec mécanique réel, revenir à l'atelier, corriger, retester et atteindre le tampon sans injection de snapshot. La revue visuelle humaine et les tests sur appareils physiques ne sont pas revendiqués.


## Addendum — 25 décembre 2026 : poursuite parallèle P2

- PR #86 reste ouverte et non fusionnée ; ses checks Chromium ont révélé des incohérences de restauration/calibration et de ciblage 3D. Des corrections ont été poussées, mais aucun succès CI n'est revendiqué tant que les nouveaux runs ne sont pas terminés.
- Une branche de travail indépendante, `p2b/compass-physical-restoration-e2e`, est préparée depuis la tête de PR #86 pour ne pas attendre passivement sa CI.
- Ce chantier ajoute une projection des cibles réelles du prochain geste d'atelier et une grille de points sur la surface réelle de rouille. Le but est de piloter les interactions via les événements pointeur et le raycaster de production, sans écrire de progression d'atelier dans localStorage.
- Un nouveau scénario Chromium couvre diagnostic, réparations, banc de test, retrait des vis, brossage, remplacement d'engrenage, lubrification des pivots, certification, récompense et reload. Il est en cours de validation ; il ne doit pas être considéré comme réussi avant CI verte.
- La fixture d'ordre initial (nombre de commandes terminées) ne préremplit pas les réparations. Aucune fixture de progression atelier n'est utilisée dans ce nouveau scénario.
- Limites restantes : le test doit démontrer que les points projetés touchent effectivement les géométries attendues, que le brossage atteint 100 %, et que la séquence tient sur desktop/mobile sans flakiness. La revue visuelle réelle et les appareils physiques restent hors preuve automatisée.
- La branche est empilée sur PR #86 ; la PR P2-B doit cibler la branche PR #86, puis être réorientée vers `main` après intégration de sa dépendance.
