# LancerASTRA · Premier vol 0.1.0

Un jeu solo en 3D pour navigateur sur ordinateur. Pilotez le chasseur AX-01 Vanguard en orbite autour de Khepri, traversez la ceinture d'astéroïdes et revenez à la station.

![Le Vanguard en orbite dans le menu du jeu](docs/vanguard.jpg)

## Décoller

Ouvrez le jeu sur un ordinateur avec accélération graphique et sélectionnez **Lancer la mission**. Le jeu sélectionne WebGPU ou WebGL 2. Ajoutez `?webgl=1` à l'adresse pour imposer WebGL 2.

Visez les trois anneaux orange dans l'ordre puis le point d'observation. Éloignez le curseur du centre pour virer et recentrez-le pour stabiliser le cap. La manette des gaz garde sa position après relâchement. Freinez en approchant de la station. À moins de 102 m du repère et sous 35 m/s, appuyez sur **F**.

Pour une première visite guidée, maintenez **Espace** dès le départ jusqu'à l'invite d'amarrage. Depuis une trajectoire libre, le guidage vise directement le prochain repère et ne contourne pas les rochers.

| Action | AZERTY | QWERTY |
| --- | --- | --- |
| Accélérer / freiner | Z / S | W / S |
| Translation | Q / D | A / D |
| Roulis | A / E | Q / E |
| Postcombustion / dérive | Maj / Ctrl | Maj / Ctrl |
| Guidage / amarrage | Espace / F | Espace / F |
| Pause | Échap | Échap |

Le menu Commandes permet de réaffecter les touches. Les réglages, le nombre de vols réussis et le meilleur temps sont enregistrés dans IndexedDB sur cet appareil. La v0.1 ne conserve pas le vol en cours après fermeture.

## Développement

Utilisez Node.js 24 et npm. Depuis un clone du dépôt, lancez les commandes suivantes.

```sh
npm ci
npm run dev
```

Ouvrez l'adresse affichée par Vite. Les textures et polices sont locales. Pour régénérer les textures facultativement, compilez `tools/atlas.cpp` avec g++ et exécutez le binaire dans un dossier de travail vide. Convertissez les trois PPM en WebP avec une qualité de 91 et placez les résultats dans `public`.

## Validation et distribution

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

La compilation vérifie les types. Playwright démarre son serveur sur le port 4173. Pour un Chromium déjà installé, définissez la variable CHROMIUM_PATH avec le chemin de son exécutable. Le contenu de `dist` est autonome et utilisable sous un sous-chemin de site statique. Servir en HTTPS pour WebGPU ou sur localhost pendant le développement.

La simulation utilise un pas fixe de 1/60 s. Babylon.js dessine le monde, React les menus et le HUD. Les rochers sont regroupés par niveau de détail. Activez le compteur dans Paramètres pour contrôler les performances.

## Suite du projet

Le prototype couvre le pilotage. Les combats, les expéditions procédurales, le butin et la progression RPG sont prévus dans les prochains jalons.

- [Conception du jeu](docs/GAME_DESIGN.md)
- [Feuille de route et critères de validation](docs/ROADMAP.md)
