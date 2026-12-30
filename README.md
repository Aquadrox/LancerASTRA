# LancerASTRA · La Fracture 0.4.0-alpha.4

Un jeu solo en 3D pour navigateur sur ordinateur. Pilotez le chasseur AX-01 Vanguard ou l’intercepteur VX-02 Sillage en expédition dans la Fracture, livrez du fret entre Khepri et Nacre, effectuez une sortie d'entraînement ou défendez Khepri contre les pirates.

![Le Vanguard en orbite dans le menu du jeu](docs/vanguard.jpg)

## Jouer hors connexion

Dans [GitHub Actions](https://github.com/Aquadrox/LancerASTRA/actions/workflows/check.yml), ouvrez la dernière exécution réussie de la branche main et téléchargez **LancerASTRA-portable** sous Artifacts avec votre compte GitHub. Extrayez le ZIP et ouvrez le fichier HTML dans un navigateur avec WebGL 2. Le ZIP du bouton Code contient les sources de développement. Son index.html requiert Vite.

## Atelier de Khepri · 0.4.0-alpha.4

1. Depuis **Expédition → Atelier**, choisis le Vanguard ou le Sillage. La coche indique la coque de départ. Pour en changer, utilise **Changer de vaisseau** au hangar.
2. Sélectionne le laser **Prisme** et clique sur **Installer**. Un exemplaire est offert au pilote. Tu gagnes 420 m de portée et tu chauffes moins, en échange de 2 points de dégâts par salve et d’une cadence plus faible. Ton laser double retourne en stock.
3. Examine le réacteur ou le canon. La fiche compare la pièce à celle déjà montée, avec les talents du pilote. Les jauges indiquent ce que consommerait le montage complet. En cas de refus, lis le détail et consulte le réacteur proposé si un changement suffit.
4. Clique sur **Acheter et monter** pour dépenser les crédits indiqués. Tu peux remonter une pièce du stock gratuitement. Chaque coque conserve son équipement, même après une défaite. Pour transférer le Prisme, remonte d’abord le laser double sur la première coque.
5. Reviens au hangar et choisis **Préparer le vol**. En combat, **R** alterne entre ton laser et ton canon. La visée tient compte de la vitesse de leurs projectiles.

**Exemple pour le Vanguard** — Le Prisme et le canon de siège demandent 106 MW. Le réacteur Atlas M en fournit 90. Monte l’Horizon M (120 CR), puis le canon de siège (155 CR). Le [catalogue et les limites de chaque coque](docs/ESCADRE_ET_EQUIPEMENT.md#atelier-de-khepri) détaillent les autres combinaisons.

![Comparaison du Prisme et du laser double dans l’atelier de Khepri](docs/atelier.jpg)

## Secteur libre · 0.4.0-alpha.3

1. Choisis **Secteur libre**. Tu démarres à portée de la station Khepri avec la coque sélectionnée au chantier. Le contrat proposé vaut 70 CR pour huit cellules énergétiques à livrer à Nacre.
2. Appuie sur **F** pour accepter et charger. Tu peux aussi choisir **Tab** pour voyager à vide. Tant que la soute est vide, **Tab** permet de changer de destination.
3. Suis les feux de la liaison ou maintiens **Espace** pour le guidage. Tu peux quitter la voie librement. Hors de la voie, contourne les astéroïdes avant de réactiver le guidage direct.
4. À 102 m ou moins du repère et sous 35 m/s, appuie de nouveau sur **F**. La livraison crédite ton compte à quai. La raffinerie propose ensuite cinq unités d’alliages pour 85 CR sur le trajet retour. À vide, **F** permet de s’amarrer et de consulter le prochain contrat.

Le secteur et l’expédition ont deux sauvegardes distinctes et un solde commun. **Échap → Suspendre le secteur** conserve la position, la coque et la cargaison. **Abandonner le vol** ou une destruction fait perdre la cargaison en cours. Les crédits déjà reçus sont conservés. Une nouvelle sortie démarre à Khepri. Le secteur utilise le réacteur installé au départ. Un vol suspendu conserve sa configuration. Les talents et compétences s’appliquent aux expéditions.

## Choisir un vaisseau · 0.4.0-alpha.2

Ouvre **Expédition** puis **Changer de vaisseau**. Sélectionne une coque pour voir son modèle en 3D. Fais-la pivoter en glissant la souris. Le tableau compare les performances avec tes talents actuels, avant les modules temporaires. Clique sur **Choisir le Sillage** ou **Choisir le Vanguard** pour confirmer. Échap revient au hangar sans changer ta sélection.

- **Vanguard** — 100 points de bouclier et 3,2 s de poussée de base. Convient aux affrontements prolongés.
- **Sillage** — 70 points de bouclier, un virage plus rapide et une poussée de 260 m/s pendant 2,2 s. Privilégie les passes rapides.

Les deux vaisseaux sont disponibles gratuitement. Le choix est sauvegardé et reste fixe pendant l’expédition. Le premier vol et la défense de Khepri gardent le Vanguard de série. Les sorties sauvegardées avant l’atelier reprennent avec l’équipement de série de leur coque.

![Comparaison du Sillage et du Vanguard au chantier de Khepri](docs/sillage.jpg)

## Expédition · La Fracture

1. Au hangar, garde la graine proposée ou saisis `36721` pour essayer un itinéraire connu. Clique sur **Préparer le vol**.
2. Choisis l'un des trois modules temporaires. Sur cette graine, **Arc électrique** augmente de 26 % les dégâts des armes principales. S'il se présente plus tard, **Surcharge** permet aux tirs de toucher une seconde cible.
3. Choisis **Calypso 81** pour une première patrouille. Maintiens **Espace** pour poursuivre ta cible et le **clic gauche** pour tirer. Le clic droit lance un missile après verrouillage. Après le dernier ennemi, garde **Espace** enfoncée pour récupérer l’archive violette puis le noyau. **Tab** bascule entre les deux si tu préfères rentrer directement.
4. Clique sur **Extraire 100 CR** pour rentrer et acheter un premier rang au hangar, ou choisis un nouveau module pour continuer. Les routes dangereuses rapportent plus et favorisent les raretés élevées. La coque et les missiles restants passent au secteur suivant, le bouclier et le propulseur se rechargent.
5. Le cinquième secteur abrite le Gardien. Sa salve forme une croix à partir de la moitié de sa coque. Récupère son noyau pour extraire automatiquement tous tes crédits.

La destruction ou l'abandon clôt l'expédition. Tu gardes 20 % des crédits en soute (35 % avec Assurance), arrondis à l'entier inférieur. Les modules temporaires disparaissent à la fin de chaque expédition. Les crédits à quai et les rangs achetés restent disponibles pour les prochaines expéditions.

**Reprise** — Appuie sur Échap puis choisis **Suspendre le vol** en combat ou **Suspendre** entre deux secteurs. Sélectionne **Reprendre l’expédition** au menu. Le navigateur conserve un seul vol en cours par profil et origine, avec une sauvegarde à chaque choix, en pause et toutes les cinq secondes de simulation. Utilise le même navigateur et le même emplacement. Si le jeu signale que le stockage est indisponible, la progression est limitée à la session.

## Talents du pilote · 0.4.0-alpha.1

Dans **Expédition**, ouvre une des cinq spécialités du hangar. Le premier rang coûte 100 CR et donne accès à deux spécialisations à 150 CR chacune. Pour débloquer la compétence active, atteins le rang 2 et achète au moins une des deux spécialisations. Les anciens rangs d’Optique, de Plaques et de Radiateur gardent leurs effets.

Tu peux aussi rapporter une archive. Avec un nouveau pilote et la graine `36721`, l’archive de **Calypso 81** contient **Siphon**. Extrais-la, puis ouvre **Explorateur** et clique sur **Équiper**. Au combat suivant, appuie sur **C** pour restaurer jusqu’à 45 points de bouclier et deux missiles. La touche est modifiable dans les paramètres.

Une seule compétence peut être équipée à la fois. Elle se recharge au changement de secteur. Les archives en soute sont perdues en cas de destruction ou d’abandon. Les [talents et compétences](docs/GAME_DESIGN.md#talents-du-pilote--v040-alpha1) déjà acquis restent disponibles.

![Arbre Artilleur sur un profil de test, avec Rupture disponible](docs/talents.jpg)

## Viseur et sons · 0.3.1

- L’arc cyan de gauche indique la réserve de postcombustion. À zéro, le compteur affiche le délai de refroidissement, puis la recharge. La touche de poussée réapparaît quand le réacteur peut repartir.
- L’arc orange de droite suit la chauffe de l’arme. Il vire au rouge à 85 %. En surchauffe, le tir reprend sous 20 %.
- La flèche ambre guide vers la cible sélectionnée. L’angle se mesure par rapport au nez du vaisseau. À 0° elle est devant, à 90° elle est sur le côté, au-dessus ou au-dessous, à 180° elle est derrière. La distance est mesurée depuis le vaisseau.
- Le centre vert indique que les armes principales peuvent viser la cible sélectionnée, avec compensation de son mouvement. Les quatre marques diagonales confirment un impact. La mention « Verrouillé » concerne les missiles.
- Le régime du moteur varie avec la vitesse. Les impacts sur les adversaires et les explosions sont positionnés en stéréo. Les sons du jeu sont intégrés dans le fichier autonome. Le volume et le mode muet restent disponibles.

## Défense de Khepri

Interceptez trois Éperviers puis neutralisez **Le Briseur** et approchez son noyau à moins de 55 m. Les cellules vertes sont attirées à partir de 155 m et restaurent jusqu'à 12 points de coque, 20 de bouclier et un missile. Évitez les salves du Briseur par translation latérale.

Maintenez **Espace** pour poursuivre la cible sélectionnée. Le guidage ne tire pas. Utilisez le **clic gauche** pour tirer et le **clic droit** pour lancer un missile une fois la cible verrouillée. Changez de cible avec **Tab** et passez du laser double au canon lourd avec **R**. Les deux armes principales partagent la chaleur du système.

## Premier vol

La version Web sélectionne WebGPU ou WebGL 2. Ajoutez `?webgl=1` à l'adresse pour imposer WebGL 2. Dans Paramètres, comparez le pilotage souple par défaut au mode direct et ajustez la sensibilité.

Visez les trois anneaux orange dans l'ordre puis le point d'observation. Éloignez le curseur du centre pour virer et recentrez-le pour stabiliser le cap. La manette des gaz garde sa position après relâchement. Freinez en approchant de la station. À moins de 102 m du repère et sous 35 m/s, appuyez sur **F**.

Pour une première visite guidée, maintenez **Espace** dès le départ jusqu'à l'invite d'amarrage. Depuis une trajectoire libre, le guidage vise directement le prochain repère et ne contourne pas les rochers.

| Action | AZERTY | QWERTY |
| --- | --- | --- |
| Accélérer / freiner | Z / S | W / S |
| Translation | Q / D | A / D |
| Roulis | A / E | Q / E |
| Postcombustion / dérive | Maj / Ctrl | Maj / Ctrl |
| Guidage / amarrage | Espace / F | Espace / F |
| Changer de cible ou viser le noyau | Tab | Tab |
| Changer d’arme | R | R |
| Compétence en expédition | C | C |
| Pause | Échap | Échap |

**Postcombustion** — Le Vanguard atteint 205 m/s pendant environ 3,2 secondes à pleine charge. À 0 %, la poussée se coupe. Attendez 3 secondes de refroidissement puis une recharge d'au moins 25 %. Relâchez Maj et appuyez de nouveau lorsque le HUD affiche « Relancer ». Relâcher avant épuisement évite le verrouillage. Le guidage automatique et la dérive désactivent la poussée.

Le menu Commandes permet de réaffecter les touches. Les réglages, le nombre de vols réussis et le meilleur temps sont enregistrés dans IndexedDB sur cet appareil. Les records sont distincts pour chaque mission. La persistance dépend des autorisations de stockage du navigateur. Les deux missions indépendantes se rejouent depuis le début à la fermeture.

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
npm run portable
npm run preview
```

La commande `npm run portable` produit le fichier HTML autonome à la racine du projet. La compilation Web vérifie les types. Playwright démarre son serveur sur le port 4173. Pour un Chromium déjà installé, définissez la variable CHROMIUM_PATH avec le chemin de son exécutable. Le contenu de `dist` est autonome et utilisable sous un sous-chemin de site statique. Servir en HTTPS pour WebGPU ou sur localhost pendant le développement.

La simulation utilise un pas fixe de 1/60 s. Babylon.js dessine le monde, React les menus et le HUD. Les rochers sont regroupés par niveau de détail. Activez le compteur dans Paramètres pour contrôler les performances. Si le jeu manque de fluidité, choisissez le mode Éco pour désactiver les ombres portées sur le Vanguard.

## Suite du projet

L’expédition propose une première boucle courte en cinq combats. La durée cible de 30 à 60 minutes reste à travailler. La v0.4 propose cinq arbres de talents, deux des six familles de coques, douze pièces à l’atelier et des contrats de fret à tarif fixe. Le vol en escouade et les marchés dynamiques restent à développer.

- [Vol en escouade et compatibilité des pièces](docs/ESCADRE_ET_EQUIPEMENT.md)
- [Projet de monde ouvert, commerce et factions](docs/MONDE_OUVERT.md)
- [Conception du jeu](docs/GAME_DESIGN.md)
- [Feuille de route et critères de validation](docs/ROADMAP.md)
