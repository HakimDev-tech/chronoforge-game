# Compatibilité des portails Web — CHRONOFORGE

État de la recherche : 19 décembre 2026. Cette matrice décrit les exigences publiques consultées ; elle ne signifie pas qu'un portail a accepté ou validé le jeu.

## Décision de distribution

1. **itch.io — première cible.** Le portail accepte un ZIP HTML5 contenant `index.html` à la racine et les ressources nécessaires. Les chemins relatifs sont explicitement recommandés. Le jeu est exécuté dans un iframe. Aucun SDK publicitaire n'est nécessaire pour le mode HTML5 de base.
2. **CrazyGames — deuxième cible, après playtest/performance.** Le portail impose des limites de taille et un contrôle qualité. L'intégration SDK dépend du niveau de lancement et de la monétisation visés ; aucun SDK ne doit être ajouté avant de choisir ce niveau.
3. **Poki — cible ultérieure et sélective.** Le processus est fortement curaté et demande une compatibilité desktop/mobile/tablette, un format 16:9, une sauvegarde résistante à l'indisponibilité de localStorage, aucune requête externe par défaut et une intégration SDK pour les tests Web Fit et les releases. Le jeu devra aussi être adapté à ces règles avant soumission.

## Matrice des exigences

| Portail | Format / intégration | Exigences techniques documentées | Décision |
|---|---|---|---|
| itch.io | ZIP HTML5 ; `index.html` à la racine ; iframe | Ressources incluses dans le ZIP, noms sensibles à la casse, chemins relatifs. Limites ZIP : 1 000 fichiers, 500 MB extraits au total, 200 MB par fichier et 240 caractères maximum par chemin. | Priorité 1 |
| CrazyGames | Build HTML5 via portail développeur | 250 MB total maximum, 1 500 fichiers maximum ; téléchargement initial ≤ 50 MB (≤ 20 MB pour l'éligibilité à la page mobile) ; chemins relatifs ; Chrome/Edge ; Chromebook 4 GB RAM à prendre en compte. | Priorité 2 |
| Poki | Build Web soumis à revue et tests | Desktop/mobile/tablette ; 16:9 ; localStorage protégé par try/catch ; aucune requête externe par défaut ; aucune publicité externe ; SDK events requis pour Web Fit et releases. | Priorité 3 |

## État technique CHRONOFORGE

- Vite utilise `base: './'` et génère des chemins d'assets relatifs.
- Le build sépare Three.js dans un chunk fournisseur.
- `SaveManager` entoure déjà les lectures et écritures localStorage avec try/catch ; si le stockage est indisponible, le jeu reste jouable en mémoire, mais la sauvegarde de progression n'est alors pas persistante.
- L'interface et les textes prennent en charge FR / EN / AR RTL.
- Les interactions tactiles sont déjà implémentées ; une vérification en iframe et sur appareils réels reste nécessaire.
- Aucun SDK publicitaire ou appel réseau tiers n'est intégré dans le runtime à ce stade. Les URL de métadonnées Open Graph dans le HTML ne constituent pas des requêtes runtime.

## Contrôles avant chaque soumission

- [ ] Extraire le ZIP et confirmer que `index.html` se trouve à la racine.
- [ ] Lancer le build sous un sous-chemin et dans une iframe de taille réduite.
- [ ] Vérifier le premier geste utilisateur, le son après interaction et la reprise audio sur iOS.
- [ ] Vérifier le comportement si localStorage est refusé ou indisponible.
- [ ] Vérifier les contrôles clavier, souris et tactile, notamment le scroll de la page parente.
- [ ] Mesurer la taille totale du ZIP, le nombre de fichiers et le poids du téléchargement initial.
- [ ] Tester au moins Chrome desktop, un navigateur mobile et un appareil modeste.
- [ ] Préparer captures d'écran, description, instructions et éventuelle vidéo de gameplay.
- [ ] Vérifier les règles et les SDK à nouveau juste avant soumission.

## Sources officielles consultées

- itch.io — https://itch.io/docs/creators/html5
- CrazyGames — https://docs.crazygames.com/requirements/technical/
- CrazyGames — https://docs.crazygames.com/requirements/gameplay/
- Poki — https://developers.poki.com/guide/requirements-quality
- Poki — https://developers.poki.com/guide/adding-your-game

Les politiques et critères peuvent évoluer. Les règles du portail ciblé priment toujours sur ce document.
