# ⚙️ CHRONOFORGE — Atelier Mécanique & Automatisation

> **Jeu vidéo indie tactile de réparation mécanique, diagnostic procédural et micro-automatisation d'atelier.**  
> **Budget** : 0$ strict | **Approche** : Web-first (JavaScript/TypeScript) | **Conformité** : 100% Halal

---

## 🎯 Pitch en 1 phrase
Démontez, nettoyez, diagnostiquez, lubrifiez et restaurez des mécanismes de précision (montres mécaniques, boussoles, astrolabes en laiton, jauges industrielles) avec un rendu sonore ASMR mécanique ultra-satisfaisant — puis automatisez votre établi avec des engrenages et bras robotisés.

## 🛡️ Charte de Conformité 100% Halal (Non Négociable)
- ❌ **Aucune musique** (pas d'instruments, pas de mélodies, pas de BGM). Uniquement des **bruitages mécaniques réalistes (SFX/Foley ASMR)** : clics métalliques, tic-tac d'engrenages, souffle d'air comprimé, goutte d'huile, brosse sur laiton, ambiance de pluie légère ou silence.
- ❌ **Aucun personnage féminin**.
- ❌ **Aucun visage humain complet** (aucun portrait, aucun avatar humain, aucune silhouette humaine). Vue subjective uniquement centrée sur **l'établi, les pièces mécaniques et les outils**.
- ❌ **Aucune mécanique de jeu de hasard (gambling/lootbox), magie, alcool, romance ou gore**.

## 🗂️ Organisation du Dépôt
```text
chronoforge-game/
├── README.md
├── .gitignore
├── docs/
│   ├── 01_MARKET_RESEARCH.md          # Étude de marché indie 2026 & données
│   ├── 02_GDD_GAME_DESIGN.md          # Game Design Document complet
│   ├── 03_TECHNICAL_ARCHITECTURE.md   # Architecture technique modulaire (0$)
│   ├── 04_HALAL_COMPLIANCE_CHARTER.md # Charte & checklist de validation Halal
│   └── 05_MARKETING_AND_LAUNCH.md     # Plan marketing organique 0$ & plateformes
└── progress/
    ├── ROADMAP.md                     # Plan de réalisation par phases (cases à cocher)
    ├── PROGRESS_LOG.md                # Journal de sauvegarde de la progression
    └── DECISIONS_LOG.md               # Historique des décisions clés (ADR)
```

## 🛠️ Stack Technique Recommandée (100% Gratuite)
- **Moteur / Rendu** : HTML5 + TypeScript + **Phaser 3** (ou **PixiJS**) + Vite *(alternative native : Godot 4)*
- **Audio (Foley/SFX sans musique)** : **Web Audio API** (synthèse procédurale de clics/ressorts) + **bfxr / jsfxr** + SFX mécaniques CC0 (Kenney, Freesound)
- **Graphismes** : Vectoriel SVG / **Inkscape** + **Krita** / **Photopea** (palette laiton, acier brossé, vert atelier, noyer)
- **Sauvegarde joueur** : `localStorage` + export/import JSON + Cloud Save SDK (CrazyGames/Poki)
- **Versioning & Hébergement Démo** : GitHub + GitHub Pages / itch.io (0$)

## 🚀 Progression Actuelle
- Voir [`progress/ROADMAP.md`](progress/ROADMAP.md) et [`progress/PROGRESS_LOG.md`](progress/PROGRESS_LOG.md).
- **Phase actuelle** : Phase 0 — Initialisation & Conception terminée ✅
