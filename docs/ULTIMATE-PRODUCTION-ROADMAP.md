# CHRONOFORGE — Ultimate Production Roadmap
**Version 1.0 | 20 décembre 2026 | Référence d'exécution de la Release 1.0**

> Autorité produit : `MASTER-PRODUCT-BLUEPRINT.md`. Cette roadmap définit l'ordre, les livrables, les gates et le contrôle du temps. Elle ne peut pas silencieusement modifier la vision.

## 1. Résultat commercial visé

Livrer un Tactile Mechanical Puzzle-Sim 3D de restauration mécanique, calme et sensoriel, avec trois expériences distinctes (boussole, montre de poche, astrolabe), 9–12 commandes authored, une boucle de diagnostic à certification complète, un atelier fonctionnel et évolutif, une progression utile, une collection persistante, FR/EN/AR et un Web desktop stable. Le mobile est annoncé comme supporté seulement après validation sur appareils représentatifs.

La qualité du parcours principal, la stabilité et la cohérence visuelle priment sur le volume de contenu.

## 2. Décisions de scope qui empêchent l'expansion incontrôlée

- La boussole est le premier instrument de référence, pas le produit final ni le vertical slice complet.
- Le vertical slice canonique comprend les trois instruments. Ils sont développés séquentiellement, puis validés ensemble.
- La simulation est déterministe, cohérente et explicable ; aucune simulation physique exhaustive n'est requise.
- Les réparations doivent modifier le modèle simulé ; les tests doivent dériver de ses états.
- L'atelier et la progression soutiennent la restauration ; pas de tycoon, de recrutement ou de farming obligatoire.
- 9–12 commandes sont une cible de contenu, jamais un quota artificiel.
- Chronographe, horloge hydraulique, Steam, nouvelles plateformes, monétisation complexe et extensions sont hors chemin critique 1.0.
- Aucun nouveau système n'entre au scope sans problème joueur identifié, estimation, dépendances, risque et décision de changement.

## 3. Hypothèses de calendrier

**Cible initiale : 24 semaines de production concentrée + réserve de 4 semaines.** Il s'agit d'une hypothèse de planification, pas d'une promesse. Elle suppose une disponibilité régulière, une production d'assets maîtrisée et une automatisation de QA fonctionnelle. Recalibrer après les deux premiers milestones en utilisant le temps réellement observé. Si le calendrier glisse, réduire les options et le volume, jamais les gates de qualité.

| Phase | Cible | Livrable principal | Gate |
|---|---:|---|---|
| P0 — Baseline et intégrité | 1 sem. | Audit reproductible, CI verte, régressions identifiées | P0 |
| P1 — Architecture et atelier | 2 sem. | Contrats de domaine, environnement v1, pipeline asset | P1 |
| P2 — Boussole complète | 4 sem. | Une restauration de bout en bout | P2 |
| P3 — Montre + astrolabe | 4 sem. | Deux expériences distinctes intégrées | P3 |
| P4 — Campagne et progression | 3 sem. | 9–12 commandes, carrière, collection | P4 |
| P5 — Présentation et audio | 3 sem. | Qualité visuelle/sonore homogène | P5 |
| P6 — UX, localisation, mobile | 2 sem. | Parcours FR/EN/AR, appareils supportés validés | P6 |
| P7 — Bêta et stabilisation | 3 sem. | Playtests, corrections, Release Candidate | P7 |
| P8 — Release | 2 sem. | Build reproductible et déploiement vérifié | P8 |

Les tâches non bloquantes peuvent être préparées en parallèle si les contrats sont stables. Une seule phase reste responsable du chemin critique à la fois.

## 4. Phases détaillées

### P0 — Baseline et intégrité
**But :** établir la vérité technique et éliminer les régressions avant la reconstruction.
- Relever branche, commit, PR, CI et déploiement réels.
- Exécuter les tests et reproduire les échecs connus.
- Cartographier systèmes validés, partiels et non validés.
- Protéger cinématique engrenages/pivots, diagnostic, réparations, banc de test, sauvegardes, localisation et input.
- Documenter budgets initiaux et appareils de référence.

**Gate P0 :** CI verte sur la branche candidate ; régressions bloquantes corrigées ou isolées avec décision explicite ; rapport de baseline reproductible. Une CI rouge interdit d'empiler du travail dépendant ou de fusionner.

### P1 — Architecture et atelier
**But :** préparer la production sans refactor global.
- Extraire les responsabilités du monolithe par tranches testables.
- Formaliser les contrats composants, contraintes, états, outils, opérations et tests.
- Séparer domaine/simulation du rendu Three.js.
- Définir identifiants stables, pivots, attachements et cycle de vie des ressources.
- Construire l'environnement de travail fonctionnel, pas un décor surchargé.
- Établir pipeline Blender → glTF/GLB, nomenclature, pivots, matériaux, budgets, licence/provenance.

**Gate P1 :** un instrument peut être branché via des contrats explicites ; aucune régression mécanique ; pipeline asset reproductible ; atelier lisible et performant.

### P2 — Boussole de référence

**État au 25 décembre 2026 : actif.** PR #64, #71, #72 et #73 sont intégrées dans `main`. Le gate P2 n'est pas atteint.

Livré et intégré :
- montage runtime de l'asset authored compass pour la coque, la plaque, l'aiguille et les deux engrenages `gear-01`/`gear-02` ; les visuels authored suivent les cadres `GearAssembly`, restent masquables lors du retrait/remplacement et conservent les cibles gameplay procédurales, la transmission et le fallback ;
- modèle métier renderer-independent des composants, actions déterministes, contrôles d'ancêtres et dépendances d'assemblage ; un composant ne peut plus être inspecté/réinstallé si un cadre supérieur est absent ou indisponible ;
- pont entre inspection/réparation physique et snapshots de composants stables ;
- enveloppe de sauvegarde v3, migration et protection des sauvegardes corrompues/futures ;
- sauvegarde/reprise de la commande diagnostique et de l'atelier : phase, observations, choix, état de composants validé, réparations déterministes, mesures d'inspection, vis retirées, rouille nettoyée, engrenage remplacé, pivots/anneaux/valves, calibration et certification ;
- test E2E ajouté pour vérifier qu'une commission boussole retrouve après reload sa phase de diagnostic et le nombre d'inspections de composants. Le browser-smoke du candidat PR #73 a terminé PASS (run 51804753079), y compris le nouveau scénario de reload.

Preuves récentes :
- PR #71 — reprise de commission : [merge `ba8695e`](https://github.com/HakimDev-tech/chronoforge-game/commit/ba8695e7822670b4d01fe4de82c81e87dc269644).
- PR #72 — disponibilité des ancêtres : [merge `05c92ac`](https://github.com/HakimDev-tech/chronoforge-game/commit/05c92ac99d89e4594522b834ecc523884af7004c).
- PR #73 — E2E de reprise après reload : [merge `1dbd7de`](https://github.com/HakimDev-tech/chronoforge-game/commit/1dbd7de0cca411a2f25badfba43896fd252f28cf).
- CI sur le HEAD courant : 124/124 tests, TypeScript/build, asset validation, subpath, bundle budgets et HTML5 packaging PASS ; browser-smoke PASS sur candidat PR #73 : [run #51804753079](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/51804753079). Le run post-merge est encore distinct.(https://github.com/HakimDev-tech/chronoforge-game/actions/runs/51805003724).
- Déploiement GitHub Pages du HEAD courant : succès [run #51805003706](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/51805003706).

À faire :
1. unifier les conditions du modèle de composants et les variables de simulation mécanique pour éviter deux sources de vérité ;
2. inspecter visuellement l'intégration des engrenages authored sur les cadres runtime et vérifier en jeu les interactions de retrait, remplacement, transmission et fallback ;
3. renforcer l'évidence pour que les observations soient issues de mesures du composant et de l'état mécanique courant, sans scénarios parallèles non raccordés ;
4. compléter le parcours de commission : réparation incorrecte détectée, retour atelier, retest, calibration, certification, rapport, récompense et progression ;
5. étendre les E2E de reprise à une vraie intervention complète, au test dynamique final, à l'échec/récupération, à la certification et à la récompense ;
6. produire et intégrer les assets authored de la montre et de l'astrolabe, puis implémenter leurs mécaniques distinctes ;
7. effectuer revue visuelle, responsive, accessibilité et stabilité finale sur les cibles disponibles.

Preuves ajoutées au 25 décembre 2026 :
- PR #85 — persistance complète de l'atelier : [merge `011eac5`](https://github.com/HakimDev-tech/chronoforge-game/commit/011eac55560740e10794e4a7eda489bf14590905).
- CI candidat PR #85 : 140/140 tests, TypeScript, build, assets, budgets et packaging PASS ; 20/20 scénarios Chromium desktop/mobile PASS.
- Déploiement GitHub Pages post-merge : [run #51815893885](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/51815893885) PASS.
- La persistance du workshop est intégrée ; le parcours complet joueur, l'échec/récupération et l'inspection visuelle restent des gates ouverts.
- Le restore valide désormais les états de calibration selon les capacités réelles du blueprint : pas de calibration de régulateur fictive pour les instruments qui n'en possèdent pas, sans interdire la calibration spécifique des anneaux.
- PR #86 en cours : E2E de reprise de l'atelier dans un contexte Chromium neuf, assertion de l'échec au banc après réparation partielle puis récupération après reload, et scénario séparé de certification dynamique + récompense persistante à partir d'un snapshot complet valide. Le scénario de snapshot ne constitue pas une preuve de réparation physique intégrale par le joueur.
- Le parcours de certification vérifie le tampon, les crédits et le compteur de commandes après reload ; le test ne revendique pas une inspection visuelle humaine ni une validation sur appareil physique.

**Gate P2 :** un nouveau joueur termine une commande de boussole sans intervention développeur ; une mauvaise réparation est détectée ; une bonne réparation produit un résultat mesurable ; les parcours E2E de réussite, d'échec/récupération et de reprise sont validés ; l'instrument authored et ses mécaniques sont inspectés visuellement. La présence d'un snapshot, d'un asset chargé ou d'un build vert ne satisfait pas le gate.

### P3 — Montre et astrolabe
**But :** prouver la différenciation mécanique, pas dupliquer le parcours.
- Montre : énergie, train d'engrenages, échappement/balancier simulés, régularité de marche.
- Astrolabe : axes concentriques, rotations contraintes, alignement et précision angulaire.
- Modèles héroïques, hiérarchies, pivots, opérations et animations propres.
- Protocoles de test spécifiques et résultats issus des états simulés.
- Validation de chaque instrument du début à la certification.

**Gate P3 :** trois restaurations intégrées, mécaniquement distinctes, chacune testable et persistante ; pas de simple reskin ou checklist identique.

### P4 — Campagne, économie et collection
**But :** transformer les commandes isolées en carrière cohérente.
- Clients, provenance, brief et exigences de commande.
- 9–12 commandes authored avec progression de difficulté.
- Réputation fondée sur diagnostic, intervention, pièces, précision et état final.
- CF et consommables avec coûts/gains lisibles.
- 4–5 états d'atelier seulement si chaque upgrade a un effet fonctionnel ou visuel perceptible.
- Galerie interactive et historique de restauration.
- Sauvegardes versionnées, migration et récupération.

**Gate P4 :** progression sauvegardée ; récompenses compréhensibles ; chaque commande apporte une décision ou combinaison significative ; aucun farming obligatoire.

### P5 — Présentation et audio
**But :** aligner tout le jeu sur une direction artistique crédible.
- Revue des instruments, outils, composants et matériaux PBR.
- Patine, micro-usure, verre, émail, acier, laiton, bois, cuir et feutre cohérents.
- Lumière contrôlée, lisibilité des interactions, caméra et composition.
- Animations d'extraction, manipulation, nettoyage, assemblage et tests.
- Foley mécanique et ambiance ; aucune musique.
- Revue de l'interface contextuelle pour qu'elle n'éclipse jamais l'objet.

**Gate P5 :** revue réelle des scènes et parcours ; aucun asset placeholder présenté comme final ; identité homogène et lisible sur les appareils cibles.

### P6 — UX, accessibilité, localisation et mobile
- Onboarding progressif et aide facultative.
- Commandes clavier/souris et gestes tactiles documentés.
- FR/EN/AR, RTL réel, glyphes et formats.
- Paramètres de qualité, audio et accessibilité.
- Test sur appareils réels de la matrice supportée.

**Gate P6 :** parcours critique complet utilisable dans les trois langues ; aucune action essentielle inaccessible ; support mobile limité aux appareils effectivement vérifiés.

### P7 — Bêta et validation externe
- 10–20 testeurs externes, profils et appareils consignés.
- Observer compréhension, abandons, erreurs, durée par étape et désir de poursuivre.
- Tests longues sessions, sauvegarde/reprise, corruption, WebGL, performances.
- Corriger tous les bloqueurs et défauts critiques.
- Rejouer les parcours complets après corrections.

**Gate P7 :** aucun blocker/critique ouvert ; zéro perte de progression reproductible ; tous les parcours de commande terminables ; problèmes d'UX critiques traités ; rapports et limites publiés.

### P8 — Release commerciale
- Build reproductible, version, crédits et inventaire de licences.
- Page produit, description, captures réelles et trailer représentatif.
- Conditions de confidentialité et support selon le mode de distribution.
- Régression finale, smoke test de production, compatibilité et sauvegarde.
- Déploiement et vérification sur l'URL réelle.

**Gate P8 :** chaque promesse commerciale est vérifiée ; Release Candidate approuvée ; aucune fonctionnalité annoncée mais absente ; rollback/hotfix documenté.

## 5. Definition of Done — tâche

Une tâche n'est terminée que si :
1. le problème joueur est résolu ;
2. le changement est intégré au jeu réel ;
3. les états et sauvegardes concernés sont corrects ;
4. les tests adaptés passent ;
5. le rendu/comportement réel a été inspecté si pertinent ;
6. aucune régression critique connue n'est introduite ;
7. limitations et preuves sont documentées.

## 6. Definition of Done — phase

Une phase n'est close que lorsque tous ses livrables obligatoires satisfont le gate, avec preuves. Un commit, merge, build vert ou interface visible ne constitue pas une preuve suffisante à lui seul.

## 7. Règles de pilotage anti-années

- Phases de 1–4 semaines ; milestones de 2–5 jours ; tâches de 2–8 heures.
- Une phase active et une priorité principale à la fois.
- Tout travail dépassant l'estimation est découpé ou réduit ; il ne reste pas ouvert indéfiniment.
- Après deux milestones, recalibrer la vélocité.
- À chaque revue de scope, classer Must / Should / Could / Later.
- Si le délai est menacé, couper Could puis Should ; protéger Must et les gates.
- Pas de refactor esthétique sans bénéfice démontré.
- Pas de réouverture d'une tâche validée sans bug, preuve ou changement approuvé.
- Les décisions réversibles sont prises par le responsable technique ; seules les modifications de vision, scope commercial et contraintes créatives demandent approbation.

## 8. Protocole de livraison

Pour chaque milestone : audit ciblé → critères d'acceptation → implémentation → intégration → tests → inspection → correction → commit/PR → rapport → statut et tâche suivante.

Le rapport doit donner : objectif, fichiers/systèmes touchés, décisions, tests exécutés et résultats, preuves visuelles si pertinentes, risques restants, commit/PR, prochain milestone.

## 9. Gouvernance documentaire

- `MASTER-PRODUCT-BLUEPRINT.md` : identité et exigences produit.
- `ULTIMATE-PRODUCTION-ROADMAP.md` : séquencement et gates.
- `PRODUCTION-STATUS.md` : état réel vérifié et prochaine tâche.
- `CHRONOFORGE-PERMANENT-SYSTEM-PROMPT.md` : contrat de comportement des assistants/contributeurs.
- Les rapports de phase conservent les preuves historiques ; le statut courant ne les réécrit pas.

Toute nouvelle session commence par lire ces documents et vérifier le dépôt. Ne jamais se fier uniquement au contexte conversationnel.


### Addendum — travail parallèle P2-B (25 décembre 2026)

Pour éviter que la validation de PR #86 bloque tout le débit, un chantier empilé a été ouvert depuis sa tête : `p2b/compass-physical-restoration-e2e`.

Objectif : remplacer la preuve partielle par fixture par un parcours de boussole entièrement piloté comme un joueur. Le nouveau test démarre avec une commande neuve, réalise les inspections et réparations diagnostiques, exécute le banc de test, puis utilise les vrais outils de l'atelier et les événements pointeur sur le canvas pour retirer les vis, nettoyer la rouille, remplacer l'engrenage et lubrifier les pivots avant certification et récompense persistante.

Instrumentation QA ajoutée : coordonnées projetées pour la prochaine cible d'atelier et points de brossage calculés sur la géométrie réelle de la couche de rouille. Ces coordonnées n'effectuent aucune action et n'écrivent aucun état ; les interactions restent des clics/gestes canvas traités par le raycaster de production.

**État : en cours, non validé.** Les résultats Chromium et build de cette branche doivent être verts avant toute fusion. La branche dépend de PR #86 et sa PR doit donc être empilée sur cette dernière. Aucun parcours sans fixture, aucun résultat de brossage à 100 % et aucune certification intégrale ne sont revendiqués avant confirmation des tests.
