# CHRONOFORGE — Production Status
**Dernière vérification : 20 décembre 2026 — post-merge main et workflows de déploiement**  
**Référence : main @ `5bf134a411fb2b8341be152e4494c5611862378b`**  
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
- HEAD : `5bf134a411fb2b8341be152e4494c5611862378b`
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

**M0.2 — validation post-merge : partiellement validé.**
- HEAD main confirmé sur le commit de squash de PR #30.
- CI post-merge #50640752147 : succès, jobs build et browser-smoke verts.
- Déploiement GitHub Pages #50640752137 : succès, build, artifact upload et deploy verts ; artifact `github-pages` présent (186 101 octets).
- La vérification HTTP/visuelle directe de l'URL publique n'a pas pu être exécutée depuis l'environnement de contrôle (résolution DNS indisponible et page non accessible via le navigateur de recherche). Le succès du workflow prouve la publication côté GitHub Actions, pas le chargement réel dans un navigateur utilisateur.
- Le diff de PR #30 portait sur les deux fichiers attendus (`ChronoforgeScene.ts` et `WorkshopEnvironment.ts`) ; le commit de squash est bien HEAD de main.

**Gate P0 : NON CLÔTURÉ** tant que l'entrée publique n'a pas été vérifiée directement et que la baseline historique complète n'a pas été réconciliée avec les critères du Blueprint/roadmap.

## 4. Risques ouverts

- Vérification directe du chargement public après déploiement non effectuée ; l'environnement de contrôle ne résout pas le domaine public.
- Régression mobile compass signalée après PR #29 : le parcours mobile compass passe dans les 14 tests browser smoke du commit intégré, mais une vérification sur appareil physique reste requise avant toute promesse de support mobile.
- L'environnement a été inspecté sur capture mobile : composition lisible et établi dégagé ; réserve non bloquante, décor sombre et géométrie encore procédurale.
- Aucun modèle héroïque Blender/glTF final confirmé ; c'est un chantier de production ultérieur, pas un bloqueur de P0.

## 5. Prochaine tâche exacte

**P0/M0.2 — Terminer le smoke test public et réconcilier la baseline historique.** Ouvrir l'URL GitHub Pages dans un navigateur réel, confirmer le chargement des assets et le premier écran interactif ; puis vérifier les systèmes historiques listés au Blueprint (cinématique engrenages/pivots, diagnostic, réparations, banc de test/certification, sauvegardes, localisation et input). Ne pas passer en P1 avant le gate P0.
