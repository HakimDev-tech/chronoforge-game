# CHRONOFORGE — Production Status
**Dernière vérification : 20 décembre 2026 — M0.2 validé par le propriétaire du produit**  
**Référence : main @ `8f9aaf5e42e2a50e3a8abd23c6e0844f1ad77463`**  
**Statut global : reconstruction en cours — aucun vertical slice commercial validé.**

## 1. Position actuelle

| Domaine | Statut vérifié | Commentaire |
|---|---|---|
| Baseline technique historique | Réalisée, à revalider | Phase 0 et rapport existants ; ne pas confondre avec QA commerciale |
| Systèmes mécaniques | Partiellement validés | Préserver engrenages/pivots/transmission et vérifier les parcours |
| Diagnostic/restauration | Présents, profondeur à valider | Tests de bout en bout et variété joueur encore requis |
| Atelier commercial | Non validé | PR #30 ajoute une première fondation procédurale, pas un environnement final |
| Assets héroïques authored | Non validés | Pipeline Blender/glTF et trois modèles restent à produire |
| Trois expériences distinctes | Non validées comme parcours complets | Boussole, montre, astrolabe doivent être testées séparément |
| Campagne/progression commerciale | Non validée | 9–12 commandes cible roadmap |
| Audio/présentation finale | Non validés | Inspection et revue réelle nécessaires |
| FR/EN/AR | Présence existante, validation complète requise | RTL et parcours réels à tester |
| Mobile | Non validé globalement | Vérification appareils réels obligatoire |

## 2. Références Git vérifiées

- Branche principale : `main`
- HEAD : `8f9aaf5e42e2a50e3a8abd23c6e0844f1ad77463`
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

**Phase active : P0 — Baseline et intégrité.**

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
- L'ancien PR documentaire #31 est resté basé sur `902886c...`, avant le merge de PR #32. Son dernier push CI [#50649514722](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50649514722) a le build PASS mais le browser-smoke FAIL (13/14) sur le scénario mobile compass ; ce résultat provient d'une branche documentaire en retard, et non du HEAD `main`. La branche documentaire est recréée depuis le HEAD actuel pour réexécuter la suite contre le code intégré.

**M0.2 est validé et clôturé** après réconciliation source/tests, correction PR #32, CI post-merge verte et validation utilisateur du scénario d'inspection/plan de l'astrolabe.

**Gate P0 : EN VALIDATION FINALE.** Le gate défini par la roadmap exige une CI verte sur la branche candidate, les régressions bloquantes corrigées ou explicitement isolées, et un rapport de baseline reproductible. La branche documentaire précédente était obsolète et a exécuté une CI rouge sur le code pré-PR #32 ; la nouvelle branche repart du HEAD `main` actuel pour une validation représentative. La vérification publique directe reste inaccessible depuis l'environnement de contrôle et doit rester signalée comme non vérifiée. Les essais Android/iOS physiques sont conservés comme validation de la matrice mobile en P6 ; l'émulation Chromium ne sera pas présentée comme validation physique. P1 reste bloquée jusqu'à réussite du gate sur la branche candidate.

## 4. Risques ouverts

- Vérification directe du chargement public après déploiement non effectuée ; les outils de contrôle n'ont pas pu ouvrir l'URL publique. Le workflow Pages a néanmoins confirmé le déploiement.
- CI mobile compass repair : anomalie corrigée et PR #32 fusionnée ; CI pré-merge 14/14 PASS et CI post-merge main #50643125338 success. L'échec ultérieur sur l'ancienne branche documentaire est attribué à sa base obsolète et sera revalidé sur une branche synchronisée.
- Les tests mobiles sont de l'émulation Chromium, pas une validation Android/iOS physique.
- L'environnement a été inspecté sur capture mobile : composition lisible et établi dégagé ; réserve non bloquante, décor sombre et géométrie encore procédurale.
- Aucun modèle héroïque Blender/glTF final confirmé ; c'est un chantier de production ultérieur, pas un bloqueur de P0.

## 5. Prochaine tâche exacte

**P0 — tâche active :** exécuter la CI complète sur cette branche documentaire recréée depuis le HEAD `main` actuel et confirmer que le rapport de baseline est reproductible. Si la CI candidate passe, clôturer P0 selon le gate de la roadmap. Conserver le chargement public comme vérification manuelle non effectuée et les appareils physiques Android/iOS dans la validation mobile P6 ; ne pas les présenter comme déjà validés.
