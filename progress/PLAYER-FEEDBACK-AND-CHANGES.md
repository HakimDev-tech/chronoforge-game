# Retours joueurs et journal des changements

Dernière mise à jour : 19 décembre 2026  
Branche de travail : `fix/gear-selection-adaptive-tray-calibration`

Ce document conserve les problèmes remontés pendant les tests, les décisions de conception et l'état de leur implémentation. Il sert de référence pour les prochaines itérations de CHRONOFORGE.

## 1. Retours reçus

### 1.1 Engrenage neuf difficile à sélectionner
- **Observation :** après le retrait de l'engrenage rouillé, l'engrenage de remplacement placé près de l'assemblage existant était visuellement masqué et difficile à toucher, particulièrement sur mobile.
- **Impact :** blocage potentiel de la progression ; la cible interactive était trop petite et trop proche des autres éléments 3D.
- **Décision :** isoler la pièce de rechange dans une zone libre à droite et vers l'avant de l'établi, matérialiser sa zone avec un anneau de repérage et augmenter la surface de sélection sans agrandir artificiellement la pièce.
- **Contrainte :** l'engrenage installé doit rester enfant de son `GearAssembly`, centré sur le pivot rubis et conserver la cinématique de rotation/transmission validée précédemment.

### 1.2 Plateau de vis de longueur fixe
- **Observation :** le plateau conservait la même longueur à tous les niveaux, alors que les commandes avancées contiennent davantage de vis.
- **Impact :** les vis déposées pouvaient occuper une zone trop dense ou sortir de la surface visuelle du plateau.
- **Décision :** dimensionner la profondeur du plateau à partir du nombre de vis, en conservant deux colonnes et un espacement régulier.

### 1.3 Calibration du chronographe peu explicite
- **Observation :** au niveau du chronographe, le texte demandait d'aligner le levier rouge, mais un seul clic validait immédiatement l'étape. Il n'y avait pas de réglage perceptible.
- **Impact :** incohérence entre l'instruction, l'action et le résultat ; la cadence n'était pas réellement calibrée.
- **Décision :** transformer l'action en réglage discret à trois crans : chaque clic déplace le levier, les états intermédiaires passent par l'ambre et le troisième cran atteint l'indicateur vert. L'instruction doit annoncer clairement les trois clics.
- **Périmètre :** cette interaction est le premier niveau de calibration du chronographe. Elle ne prétend pas simuler une mesure physique de fréquence ou un réglage horloger avancé.

### 1.4 Mode aide et monétisation
- **Idée à étudier :** proposer une aide contextuelle et des tutoriels interactifs, avec une éventuelle monétisation facultative.
- **Décision produit :** l'aide essentielle à la compréhension et à la progression doit rester accessible gratuitement. Ne jamais bloquer une étape obligatoire derrière une publicité.
- **Pistes à évaluer ultérieurement :**
  1. Aide contextuelle gratuite et indices progressifs.
  2. Tutoriels interactifs facultatifs (Chronoforge Academy).
  3. Publicités récompensées uniquement sur consentement explicite, pour débloquer un bonus non essentiel.
  4. Pack premium sans publicité et avec contenus pédagogiques avancés, si la demande est démontrée.
- **Non implémenté dans cette itération :** aucun SDK publicitaire, suivi publicitaire, achat intégré ou paywall n'est ajouté. Les fournisseurs, la compatibilité avec GitHub Pages, les exigences de consentement et la conformité réglementaire devront être vérifiés avant toute intégration.

## 2. Changements de cette itération

| Zone | Changement |
|---|---|
| Pièce de rechange | Déplacement de l'engrenage neuf vers une zone dégagée à droite/avant de l'établi. |
| Sélection tactile | Ajout d'une surface de hit-test invisible plus large et d'un anneau visuel de repérage. |
| Installation mécanique | L'engrenage de remplacement est placé à l'origine locale de l'assemblage, donc au centre du pivot ; la hiérarchie `GearAssembly` est conservée. |
| État de sélection | L'anneau et la surface de sélection sont masqués après installation et réinitialisés à la commande suivante. |
| Plateau de vis | Profondeur recalculée selon le nombre de vis ; espacement régulier sur deux colonnes. |
| Calibration | Le levier du chronographe passe par trois crans avant validation ; l'indicateur devient vert au dernier cran. |
| Traductions | Instructions de calibration mises à jour en français, anglais et arabe. |

## 3. Vérifications à effectuer

- [ ] Build TypeScript/Vite et workflow CI réussis sur la branche.
- [ ] Niveau chronographe : l'engrenage de rechange est clairement visible et sélectionnable sur desktop.
- [ ] Niveau chronographe : l'engrenage de rechange est sélectionnable au doigt sur mobile, sans toucher l'engrenage déjà installé.
- [ ] Après installation, le nouvel engrenage reste centré sur le pivot rubis et tourne avec l'assemblage.
- [ ] Les plateaux des niveaux à 4, 6, 8 et 10 vis contiennent toutes les vis sans débordement.
- [ ] La calibration du chronographe nécessite exactement trois clics et affiche une progression visuelle cohérente.
- [ ] Les niveaux Astrolabe et Horloge hydraulique conservent leurs mécaniques de calibration existantes.
- [ ] Les interfaces FR, EN et AR restent lisibles, y compris en RTL.

## 4. Décisions de conception à préserver

- Les engrenages et leurs pivots rubis partagent le même repère mécanique via `GearAssembly`.
- Ne pas résoudre un problème de sélection en détachant l'engrenage de son pivot ou en contournant la cinématique.
- Les zones de sélection tactiles peuvent être plus larges que les modèles visuels, mais doivent rester invisibles et ne pas intercepter les interactions voisines.
- Les aides ne doivent pas devenir un obstacle artificiel à la progression.
- La publicité récompensée, si elle est retenue, doit rester facultative et ne pas conditionner la réparation, la certification ou l'accès aux commandes.

## 5. Historique

### 19 décembre 2026 — correction interaction et ergonomie
- Enregistrement des quatre retours décrits ci-dessus.
- Implémentation des correctifs engrenage, plateau et calibration sur une branche dédiée.
- Documentation des décisions de conception et du périmètre de monétisation différé.
