# Phase 3 — Plan de validation manuel

Le workflow CI valide TypeScript et la compilation Vite. Les scénarios ci-dessous nécessitent un navigateur et un profil de sauvegarde contrôlé.

## Économie et boutique
- [ ] Une dépense supérieure au solde est refusée sans modifier le solde.
- [ ] Chaque amélioration augmente uniquement son effet documenté.
- [ ] Le niveau maximal bloque les achats supplémentaires.
- [ ] L'auto-visseur ne s'active pas avant son achat ; après achat, une première vis manuelle déclenche le retrait progressif des vis restantes.
- [ ] Les récompenses de certification respectent le multiplicateur acheté.

## Automatisation
- [ ] Une machine verrouillée ne produit rien.
- [ ] Le bac ultrasonique augmente progressivement le stock de pièces nettoyées.
- [ ] Le bras huileur augmente progressivement le stock de pivots lubrifiés.
- [ ] L'établi secondaire crédite les CF sans perdre les fractions entre deux mises à jour.
- [ ] Les stocks ne dépassent jamais 30 unités.
- [ ] Après fermeture, la production hors ligne est calculée par timestamp et plafonnée à huit heures.
- [ ] Une réparation consomme une unité de chaque ressource si les deux sont disponibles, et ajoute le bonus prévu.
- [ ] Les trois modèles 3D deviennent visibles au déblocage et s'animent ; leur niveau est reflété par leur échelle.

## Artefacts avancés
- [ ] Astrolabe : les anneaux peuvent être tournés séparément et la certification reste bloquée tant que les trois alignements ne sont pas corrects.
- [ ] Horloge hydraulique : les valves ont quatre positions et la certification reste bloquée tant que la séquence n'est pas correcte.
- [ ] La calibration des deux artefacts avancés n'est possible qu'après remplacement de l'engrenage.
- [ ] Les commandes suivantes reconstruisent la scène sans accumulation visible de géométries ou de matériaux.

## Sauvegarde et accessibilité
- [ ] Une ancienne sauvegarde v1 est migrée sans perdre crédits, commandes, langue ou préférence audio.
- [ ] Les achats, niveaux, machines et stocks survivent au rechargement.
- [ ] FR, EN et AR affichent les libellés attendus ; l'arabe utilise RTL.
- [ ] Le panneau de gestion reste utilisable sur écran étroit.
- [ ] Les commandes souris et clavier existantes restent fonctionnelles.

## Conformité audio/visuelle
- [ ] Aucun fichier ou événement musical n'est introduit.
- [ ] Les sons ajoutés restent des bruitages mécaniques non mélodiques.
- [ ] Aucun personnage, visage ou symbole occulte n'est présent.


## Statut CI
La compilation TypeScript et le build Vite sont exécutés automatiquement par le workflow CI sur chaque push. La validation navigateur reste manuelle.
