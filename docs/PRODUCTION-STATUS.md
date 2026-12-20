# CHRONOFORGE — Production Status
**Dernière vérification : 20 décembre 2026 — après CI PR #30**  
**Référence : main @ `902886caef028792550102165db7e96138cad354`**  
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
- HEAD : `902886caef028792550102165db7e96138cad354`
- Dernière intégration historique : PR #29, commit `902886caef028792550102165db7e96138cad354`.
- PR #30 : [Rebuild the workshop environment](https://github.com/HakimDev-tech/chronoforge-game/pull/30), toujours ouverte en draft, branche `rebuild/workshop-environment-foundation`, HEAD `f58fc561a9045b7540dc33b144cf0b8268d7d382`.
- Échec initial identifié et corrigé : variable `shadowGap` inutilisée (TS6133) ; contact tactile de brossage trop strict sur la réparation du palier de boussole.
- CI PR #30 : [run 50639535270](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50639535270) — **success**. Build, TypeScript, runtime/regression tests, packaging HTML5 et browser smoke passent.
- Browser smoke : **14/14 tests passent**, dont les parcours diagnostic/réparation de boussole, montre et astrolabe en desktop et mobile ; FR/EN/AR RTL et responsive vérifiés.
- Rapport de bundle : JS + CSS 684.6 KiB raw, 178.1 KiB gzip, 148.3 KiB Brotli (assets non-JS/CSS exclus). Artifacts HTML5 et rapport disponibles dans le run CI.
- Inspection visuelle : capture mobile confirme que l'environnement architectural est intégré et que l'atelier reste visible. Réserve non bloquante : arrière-plan et mobilier très sombres, avec un rendu encore procédural ; la finition commerciale et les assets héroïques Blender/glTF restent hors de ce milestone.
- La PR #30 est techniquement validée pour revue, mais reste en draft/non fusionnée ; l'environnement n'est donc pas encore sur `main`.
- Le dépôt indique que la branche main n'a pas de protection de branche ; appliquer volontairement les gates de cette roadmap.

## 3. Phase et milestone actifs

**Phase active : P0 — Baseline et intégrité.**

**Milestone M0.1 : VALIDÉ techniquement sur la branche candidate.**

- Diagnostics extraits et causes corrigées sans supprimer ni affaiblir les assertions.
- Build et suite de régression verts.
- Browser smoke desktop/mobile vert : 14/14.
- Inspection visuelle documentée ; réserve esthétique non bloquante sur la luminosité et le caractère procédural du décor.
- PR #30 reste en draft et non fusionnée : validation de la branche candidate ≠ intégration dans `main`.

**P0 reste actif** pour la revue et la décision d'intégration, puis la vérification de l'état de `main`.

## 4. Risques ouverts

- Cause précise du build TypeScript/build PR #30 non encore extraite.
- Cause précise du browser smoke PR #30 non encore extraite.
- Régression mobile compass signalée après l'intégration précédente #29 à revalider.
- Qualité réelle de l'environnement procédural non inspectée en rendu.
- Aucun modèle héroïque Blender/glTF final confirmé.

## 5. Prochaine tâche exacte

**Revue finale et décision d'intégration de la PR #30.** Vérifier le diff et la capture visuelle, puis faire passer la PR de draft à ready-for-review et merger uniquement après revue explicite. Ensuite, relancer les vérifications sur `main` et mettre à jour ce statut.
