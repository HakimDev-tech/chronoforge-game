# Phase 3 — Valeurs d'équilibrage du prototype

Les chiffres ci-dessous sont des valeurs de départ destinées aux playtests, pas des résultats de marché validés.

## Améliorations

| Amélioration | Niveaux | Coûts CF |
|---|---:|---|
| Brosse de précision | 5 | 120, 260, 480, 780, 1 180 |
| Cliquet optimisé | 5 | 150, 300, 540, 860, 1 280 |
| Auto-visseur | 3 | 600, 1 000, 1 600 |
| Certification supérieure | 5 | 200, 380, 650, 980, 1 450 |

## Machines

| Machine | Déblocage | Production par niveau |
|---|---:|---|
| Bac ultrasonique | 650 CF | 1 pièce nettoyée / 180 s |
| Bras huileur | 1 050 CF | 1 pivot lubrifié / 240 s |
| Établi secondaire | 1 800 CF | 0,025 CF / seconde |

- Coût d'amélioration : coût de base × 1,65^(niveau actuel − 1).
- Niveau maximal des machines : 10.
- Stock maximal de chaque ressource : 30.
- Temps hors ligne maximal crédité : 8 heures.
- Bonus de réparation si les deux ressources sont disponibles : +25 CF.
- Multiplicateur de certification : +5 % par niveau, plafonné à +25 %.

## Raison du plafonnement

L'établi secondaire doit soutenir la progression, pas remplacer le travail manuel. À son premier niveau, il produit 90 CF par heure et au maximum 720 CF sur une période hors ligne créditée de huit heures. Ces valeurs devront être ajustées selon le rythme réel des réparations et les retours des playtests.

Les stocks sont affichés en unités entières dans l'interface ; les fractions de production restent conservées dans la sauvegarde.
