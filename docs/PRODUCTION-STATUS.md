# CHRONOFORGE — Production Status
**Dernière vérification : 20 décembre 2026**  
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
- PR #30 : [Rebuild the workshop environment](https://github.com/HakimDev-tech/chronoforge-game/pull/30), ouverte en draft, branche `rebuild/workshop-environment-foundation`, commit `d9dff48f14001809b8017ff3ae85eb83e1cea88f`.
- PR #30 CI run : [50626910656](https://github.com/HakimDev-tech/chronoforge-game/actions/runs/50626910656) — **failure**.
  - Job build : Runtime and regression tests = success ; TypeScript and production build = failure.
  - Job browser-smoke : Run browser smoke and responsive checks = failure.
  - Les diagnostics ont été uploadés ; la cause précise doit être extraite des logs avant correction.
- La PR #30 ne doit pas être fusionnée tant que build et browser smoke ne passent pas et que le rendu réel n'a pas été inspecté.
- Le dépôt indique que la branche main n'a pas de protection de branche ; appliquer volontairement les gates de cette roadmap.

## 3. Phase et milestone actifs

**Phase active : P0 — Baseline et intégrité.**

**Milestone actif : M0.1 — Rendre le candidat de reconstruction vérifiable.**

Tâches :
1. Extraire les logs détaillés des deux jobs en échec de PR #30.
2. Corriger les causes sans affaiblir les tests.
3. Rejouer CI, build et browser smoke.
4. Inspecter le rendu sur navigateur et, si possible, les tailles responsive.
5. Mettre à jour PR #30 et la documentation de statut.
6. Seulement après validation, décider de l'intégration de l'environnement.

**Critères de clôture M0.1 :** build et tests passent ; browser smoke passe ; aucun défaut critique connu ; inspection visuelle documentée. Le simple passage CI ne suffit pas à certifier la qualité visuelle.

## 4. Risques ouverts

- Cause précise du build TypeScript/build PR #30 non encore extraite.
- Cause précise du browser smoke PR #30 non encore extraite.
- Régression mobile compass signalée après l'intégration précédente #29 à revalider.
- Qualité réelle de l'environnement procédural non inspectée en rendu.
- Aucun modèle héroïque Blender/glTF final confirmé.

## 5. Prochaine tâche exacte

**Récupérer les diagnostics des jobs PR #30 (build + browser-smoke), isoler les erreurs exactes et corriger le premier défaut bloquant.** Ne pas lancer une nouvelle feature dépendante avant cela.
