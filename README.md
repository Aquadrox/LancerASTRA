# LancerASTRA · La Fracture 0.9.0-beta.47

[Carnet de revue du pilote](docs/REVUE.md) · [Feuille de route](docs/ROADMAP.md)

Jeu solo en 3D pour navigateur sur ordinateur. Commence en Vanguard et constitue une flotte de huit coques par les achats, les missions et les découvertes. Explore six systèmes reliés et la liaison Khepri–Nacre, finance tes équipements par le commerce ou pars en expédition dans la Fracture. Le premier vol et la défense de Khepri restent accessibles pour t’entraîner.

![Le Vanguard entre les glaces de Lyr, en route pour Solis](docs/lyr.jpg)

## Jouer hors connexion

Dans [GitHub Actions](https://github.com/Aquadrox/LancerASTRA/actions/workflows/check.yml), ouvrez la dernière exécution réussie de la branche main et téléchargez **LancerASTRA-portable** sous Artifacts avec votre compte GitHub. Extrayez le ZIP et ouvrez le fichier HTML dans un navigateur avec WebGL 2. Le ZIP du bouton Code contient les sources de développement. Son index.html requiert Vite.

## Le retour de Noria · 0.9.0-beta.47

Après son dépannage, Noria reprend du service entre le Prisme et les Échos. Cherche le point turquoise dans **N → Radar local**. À l’un des deux quais, presse **K** avec la soute vide pour voir le fret proposé. Chaque livraison rapporte **65 CR**, sans limite de temps.

[Les deux offres au sas](docs/fret-noria.jpg) · [Guide du trajet](docs/MONDE_OUVERT.md#le-retour-de-noria)

## Secourir Noria · 0.9.0-beta.46

En quittant le Laboratoire du Prisme vers le Relais des Échos, écoute la radio. Un cargo dérive dans la brume. **C** permet de viser Noria puis de reprendre ton cap à tout moment. Tu as filé trop vite ? Le SOS reste sur le radar du Voile après réception.

[Voir Noria](docs/noria.jpg) · [Dépanner le cargo](docs/MONDE_OUVERT.md#secourir-noria)

## Traverser le Voile · 0.9.0-beta.45

Depuis Oris, franchis la porte du Voile et vise la Balise des brumes. Les filaments se séparent autour de la coque et la recharge du bouclier ralentit dans les zones denses. Envie d’un trajet plus tranquille ? Ouvre **N → Radar local** et suis la ligne de fret entre le Prisme et le Relais des Échos.

[Voir le couloir](docs/couloir-voile.jpg) · [Lire la brume](docs/MONDE_OUVERT.md#traverser-le-voile)

## Suivre un écho · 0.9.0-beta.44

En **Secteur libre**, cherche les parasites gravitationnels dans **N**. Analyse la fréquence locale avec **F** et relis l’indice. Près du lieu indiqué, un compas violet apparaît sous l’objectif. Tourne jusqu’au cercle, puis avance. Si les cinq barres se remplissent, tu te rapproches. Même en mode muet, le texte te dit si tu dérives dans le mauvais sens.

[Voir le compas](docs/echo-instable.jpg) · [Guide du secteur libre](docs/MONDE_OUVERT.md)

## Franchir la couronne · 0.9.0-beta.43

En **Secteur libre**, vise le centre de la couronne turquoise. Sur les huit branches, les feux annoncent la couleur du système voisin. Traverse à 36 m/s ou plus, ou lance **L** de loin pour entrer à pleine vitesse. À la sortie, les traînées s’écartent et le nom du système apparaît au-dessus du réticule. **Caméra stable** conserve les repères fixes.

[Voir le portail](docs/portail-oris.jpg) · [Lire le balisage](docs/MONDE_OUVERT.md#franchir-la-couronne)

## Viser un portail · 0.9.0-beta.42

En **Secteur libre**, vise un portail et presse **L**. Pendant les dix secondes de charge, suis la flèche jusqu’à voir **Dans l’axe**. Plus la marge est grande, plus tu passes près du centre. Si le cap se verrouille hors axe, presse **S** pour reprendre la main. Tu peux aussi traverser à vitesse normale dès **36 m/s**, même avec un autre objectif sélectionné.

[Lire la visée](docs/MONDE_OUVERT.md#viser-un-portail) · [Carnet de revue](docs/REVUE.md)

## À pleine vitesse · 0.9.0-beta.41

En **Secteur libre**, choisis les **Docks du Levant** sur le radar local de Khepri et active le guidage. Écoute la charge monter pendant dix secondes. Un déclic suivi d’un grondement plus grave accompagne le verrouillage à 2 200 m/s. Appuie brièvement sur **S** pour reprendre le pilotage ou laisse le guidage ralentir à l’approche. Pour explorer sans destination, utilise **L** sur un axe dégagé.

[Repères du moteur de voyage](docs/MONDE_OUVERT.md#à-pleine-vitesse) · [Carnet de revue](docs/REVUE.md)

## Passages en stéréo · 0.9.0-beta.40

Dans **Paramètres → Mixage audio**, clique sur **Écouter** à la ligne **Moteurs**. Tu dois entendre un chasseur à gauche puis un autre à droite. En **Défense de Khepri**, accélère droit devant toi avec **Z** sur AZERTY. Écoute la tonalité descendre quand un chasseur te dépasse. Un impact sur le bouclier atténue brièvement les moteurs et les armes.

[Réglages et limites](docs/MONDE_OUVERT.md#passages-en-stéréo) · [Carnet de revue](docs/REVUE.md)

## Retrouver le tireur · 0.9.0-beta.39

Dans **Défense de Khepri**, laisse passer un chasseur et surveille le radar. Après un impact, le cercle rose suit le tireur pendant quatre secondes. Appuie sur **T** pour le cibler, puis maintiens **Espace** pour le suivre. Pendant son **Dégagement**, il coupe le feu. Ses équipiers, eux, peuvent encore tirer.

[Exemple dans le cockpit](docs/tireur-khepri.jpg) · [Lire une passe](docs/MONDE_OUVERT.md#retrouver-le-tireur) · [Carnet de revue](docs/REVUE.md)

## Reprendre le cap · 0.9.0-beta.38

En **Secteur libre**, choisis une station derrière toi et maintiens **Espace**. Le cockpit indique l’angle du virage pendant que le vaisseau ralentit. Clique dans le vide pour reprendre la main. Le bleu indique la place disponible près d’un obstacle, le rouge un impact possible et le temps pour réagir.

[Virage à Lyr](docs/virage-lyr.jpg) · [Alertes et commandes](docs/MONDE_OUVERT.md#reprendre-le-cap) · [Carnet de revue](docs/REVUE.md)

## Feux d’approche · 0.9.0-beta.37

En **Secteur libre**, ouvre **J → Découvertes**, sélectionne **Docks du Levant** puis **Tracer le cap**. Repère les galeries superposées et leurs fenêtres bleues. À l’approche des onze terminaux extérieurs, les feux du quai ciblé passent au vert dès que tu peux demander le sas avec **K**. En vol manuel, l’orange invite à freiner avec **S**.

[Approche de Lyr](docs/approche-lyr.jpg) · [Repères des stations](docs/MONDE_OUVERT.md#feux-dapproche) · [Essais β37](docs/REVUE.md)

## Routes de traverse · 0.9.0-beta.36

Dans **J → Découvertes**, choisis une des treize stations ou un signal à analyser. Compare les sauts si tu connais un raccourci, puis clique sur **Tracer le cap**. Pour garder le suivi d’une mission, fais ce choix dans **J → En cours**. **N** affiche les étapes du trajet retenu.

[Préparer un trajet](docs/MONDE_OUVERT.md#routes-de-traverse) · [Essais β36](docs/REVUE.md)

## Sortie de sas · 0.9.0-beta.35

En **Secteur libre**, presse **K** à Khepri pour t’arrimer. Choisis **Décoller** et regarde la coque pivoter vers la sortie. Pour reprendre la main immédiatement, presse **K** ou clique dans l’espace. Si tu pars avec une livraison, **Guidage automatique** te met directement en route. Le chrono d’Ibis attend la fin de la manœuvre.

[Décollage au Levant](docs/depart-levant.jpg) · [Les treize quais](docs/MONDE_OUVERT.md#sortie-de-sas) · [Essais β35](docs/REVUE.md)

## Courriers orbitaux · 0.9.0-beta.34

Depuis Khepri en **Secteur libre**, presse **K** pour entrer au sas et choisis **Défier Ibis**. File vers les Docks du Levant. Tu as 29 secondes pour battre le courrier. Maintiens **Espace** pour le guidage ou charge le moteur de voyage avec **L**. Freine à l’approche, puis entre au sas pour encaisser **45 CR**, plus **30 CR** si tu as devancé Ibis. Tu peux faire un détour et livrer après lui.

**N → Radar local** indique la ligne de fret et les cargos. **J → En cours** permet de retrouver le destinataire. [Liaisons et règles du défi](docs/MONDE_OUVERT.md#courriers-orbitaux) · [Essais β34](docs/REVUE.md) · [Arrivée au Levant](docs/ibis-quai.jpg)

## Horizons lointains · 0.9.0-beta.33

En **Secteur libre**, ouvre **N → Radar local**. Essaie le zoom **×10** puis reviens à la vue large et vise les Docks du Levant à 18 km. Lance le guidage ou oriente le nez et presse **L**. Après dix secondes de charge, le moteur verrouille le cap à 2 200 m/s. **L** ou le frein coupe la poussée. En guidage, le vaisseau ralentit de lui-même.

**K** demande l’amarrage à la station ciblée sous 35 m/s. Les treize quais donnent accès au hangar et au panneau local. Un rechargement après ancrage ramène sur le pont. Pour changer de système en pilotage manuel, traverse le centre d’une porte à partir de 36 m/s, même sans la cibler. Une liaison secrète attend les explorateurs.

[Voyage et commandes](docs/MONDE_OUVERT.md) · [Étude de Freelancer, X³ et X4](docs/RECHERCHE_VOYAGE.md) · [Essais β33](docs/REVUE.md)

## Pont 02 de Nacre · 0.9.0-beta.32

Dans **Secteur libre**, presse **K** à Khepri et choisis **Charger et décoller**. Maintiens **Espace** jusqu’au quai de Nacre. Presse **K** pour passer sous le portique de la raffinerie. Livre les huit cellules pour **70 CR**. Repars librement ou consulte le fret retour vers Khepri pour **85 CR**. Le raccourci **F** reste disponible à l’extérieur.

[Approche du pont](docs/nacre-approche.jpg) · [Livraison](docs/nacre-livraison.jpg) · [Règles du fret](docs/MONDE_OUVERT.md#pont-nacre)

## Sas 01 · 0.9.0-beta.31

Dans **Secteur libre**, à Khepri, presse **K** ou clique sur **Entrer au sas**. Les portes s’ouvrent et la plateforme monte sous ton vaisseau. **K** passe l’approche puis permet de décoller. **Échap** rend les commandes immédiatement. Tu peux toujours utiliser **F** directement à l’extérieur.

[Entrée du sas](docs/quai-entree.jpg) · [Plateforme](docs/quai-plateforme.jpg) · [Commandes et reprise](docs/MONDE_OUVERT.md#sas-khepri)

## L’accord d’Oris · 0.9.0-beta.30

Dans **Secteur libre**, ouvre **J → Factions → Cap sur Mines d’Oris**. Choisis qui soutenir ou poursuis ta route librement. Les Veilleurs paient mieux le minerai vers Nacre. Les Déliés privilégient les secours vers Umbra. Pour lever l’accord, transporte les délégués jusqu’à l’observatoire de Lyr et négocie une trêve.

[Comparer les offres](docs/accord-offre.jpg) · [Règles de l’accord](docs/MONDE_OUVERT.md#accord-oris)

## À bonne distance · 0.9.0-beta.29

En **Secteur libre**, ouvre **N**, choisis **3** ailiers et **Escorte** pour les voir devant toi. Sur la liaison Khepri–Nacre, croise deux paires de cargos civils. Presse **X** ou clique sur les trois chevrons pour passer de **Standard** à **Serré**, puis à **Large**. Le guidage et la vitesse liée restent actifs. Choisis directement l’écart sur la carte si tu préfères.

[Carte et commandes](docs/groupe-carte.jpg) · [Vol dans le trafic](docs/groupe-vol.jpg) · [Mesures en slalom](docs/EQUILIBRAGE.md#espacement)

## Le blocus d’Oris · 0.9.0-beta.28

Aux **Mines d’Oris**, avec deux points chez les Veilleurs et six minerais disponibles, choisis **Forcer le blocus** quand les Déliés menacent le convoi. Réponds à Tessa avec **C** dès son départ. L’appel suspend le vol pour comparer les deux options. **Échap** te laisse repartir librement.

- **Couvrir Tessa** avec un second **C**. Reste à 155 m ou moins du cargo pendant huit secondes cumulées. La livraison rapporte 90 CR sans changer ta réputation.
- **Intercepter la patrouille**. Tu as 26 secondes pour abattre Vesper et ses deux ailiers. Maintiens **Espace** pour suivre une cible et tire au **clic gauche**. La victoire te rapproche des Veilleurs, te brouille avec les Déliés et porte le paiement à 120 CR à l’arrivée à Nacre. En cas d’échec ou d’abandon, les Déliés saisissent la cargaison et Oris perd un point de défense.

[Voir l’appel](docs/blocus-appel.jpg) · [Règles et limites](docs/GAME_DESIGN.md#blocus) · [Essais sur les huit coques](docs/EQUILIBRAGE.md#blocus)

## Le prix du saut · 0.9.0-beta.27

Dans **Expédition**, essaie la graine **123**. Compare la [menace des deux routes](docs/secteurs-menace.jpg) et active ou retire le défi de Manta avant de sauter. Dès le premier noyau récupéré, la carte indique combien de crédits tu risques en poursuivant ta route.

Face au Gardien, surveille l’alerte au-dessus du viseur. Utilise **Q** ou **D** pour esquiver ses salves en éventail puis en croix. Le [bilan de vol](docs/secteurs-bilan.jpg) détaille le temps, les dégâts de coque et les réparations pour chaque secteur.

## Reprise en main · 0.9.0-beta.26

Dans **Expédition → Poursuite**, essaie trois passages de dix secondes face à un intercepteur. Tire au **clic gauche**, suis la cible à la souris et surveille le double chevron orange quand elle passe derrière toi. Au deuxième passage, [les conseils](docs/poursuite-virage.jpg) t’indiquent quand maintenir **Espace** pour pivoter puis quand le relâcher pour tirer en manuel.

Le [bilan](docs/poursuite-bilan.jpg) compare ta précision manuelle entre le premier et le dernier passage. Tu peux recommencer gratuitement. Si tu as déjà une expédition suspendue, utilise la flèche **Exercice de poursuite** du menu principal.

## L’appel du Spectre · 0.9.0-beta.25

Dans **Expédition → Défi du jour**, choisis Égide et une patrouille. À la deuxième carte, [attire le Spectre](docs/spectre-appel.jpg) pour risquer un duel à **+75 points**. Tu peux couper le signal avant le saut. À trois points de corruption, il vient de lui-même.

Tire au **clic gauche** puis maintiens **Espace** pour poursuivre ta cible. Le [bilan](docs/spectre-bilan.jpg) sépare les tirs des deux modes. Clique sur **Rejouer ce défi** pour comparer tes résultats sur la même journée, même après minuit. La prime de 180 CR reste unique.

## Siphon sous le feu · 0.9.0-beta.24

Dans **Expédition → Siphon**, fais un **clic gauche** puis appuie sur **C**. Lorsque l’alerte laser indique **Clic droit**, lance un missile pour interrompre la tourelle. Tu peux aussi esquiver avec **Q** ou **D**. Depuis le [bilan](docs/siphon-bilan.jpg), compare le bouclier du Condensateur aux quatre missiles du Réarmement.

L’exercice est gratuit, même avant le déblocage. Ouvre **Explorateur → dernier talent → [Comparer les variantes](docs/siphon-choix.jpg)** pour choisir ta spécialisation. Si tu as un vol suspendu, l’aimant du menu principal ouvre l’exercice sans toucher à ton expédition.

## Brouillage de Manta · 0.9.0-beta.23

Dans **Expédition → Brouillage**, un clic gauche lance quinze secondes de simulation. Appuie sur **C** quand « Salve en vol » apparaît pour dissiper les tirs avec le Brouillage classique. Rejoue ensuite depuis le [bilan](docs/jam-bilan.jpg). Essaie **Onde de purge** au même moment, puis **Silence radio** avant le départ des tirs. Avec **Q** ou **D**, tu peux aussi quitter la ligne de tir.

Les trois variantes sont gratuites à l’essai. Pour les équiper, ouvre **Stratège → dernier talent → [Comparer les variantes](docs/jam-choix.jpg)**. Si un vol est suspendu, l’antenne du menu principal ouvre directement le simulateur.

## Nanoréparation · 0.9.0-beta.22

Dans **Expédition → Réparation**, le Vanguard démarre avec 40 de coque et 15 de bouclier. Fais un **clic gauche** puis presse **C** pour réparer sous le feu. Décale-toi avec **Q** ou **D** pour éviter les rayons. Le [bilan](docs/nano-bilan.jpg) permet de relancer les trois variantes, même verrouillées. Si tu as une expédition en cours, utilise le cœur en haut à droite du menu principal.

Ouvre **Ingénieur**, sélectionne le dernier talent et choisis **[Comparer les variantes](docs/nano-choix.jpg)**. Soudure express rend jusqu’à 60 de coque immédiatement. Régénération rend 7 de coque et 5 de bouclier par seconde pendant six secondes. Nanoréparation reste disponible avec ses 30 de coque et 25 de bouclier immédiats.

## Déphasage et esquive laser · 0.9.0-beta.21

Dans **Expédition → Esquive laser**, un **clic gauche** lance quatre tirs annoncés. Décale-toi avec **Q** ou **D** sur AZERTY dès que le laser a verrouillé ta position. Tu peux aussi presser **C** juste avant l’impact. L’[arc du viseur](docs/phase-vol.jpg) indique combien de temps il te reste à l’abri. Le [bilan](docs/phase-bilan.jpg) distingue les rayons esquivés, traversés et subis. Si tu as un vol suspendu, le bouclier du menu principal ouvre l’exercice.

Dans **Expédition → As du pilotage**, sélectionne le dernier talent puis **[Comparer les variantes](docs/phase-choix.jpg)**. Essaie gratuitement Déphasage (3 s), Réfraction (1,5 s et +30 de bouclier) et Évanescence (5 s avec les armes coupées). Une fois le talent appris, un point de 150 CR donne accès aux deux variantes. Il est indépendant de celui de Rupture et réaffectable gratuitement.

## Stand de tir · 0.9.0-beta.20

Entre dans **Expédition → Stand de tir**. Si une expédition est déjà en cours, utilise le viseur en haut à droite du menu principal. Tu peux aussi choisir une variante verrouillée dans **Artilleur → Rupture → Comparer les variantes** et cliquer sur **Essayer gratuitement**.

Aux commandes du Vanguard de série, choisis le laser double ou le canon lourd avec **R**. Vise la [cible mobile](docs/stand-vol.jpg) ou maintiens **Espace** pour la poursuivre. Le premier **clic gauche** active la compétence et lance dix secondes de tir. **Échap** met l’essai en pause.

Dans le [bilan](docs/stand-bilan.jpg), compare les dégâts à 2,5 s, le total et la courbe de chauffe. Clique sur une carte pour essayer une autre variante. Les scores disparaissent à la sortie du stand. Tes crédits et ton expédition restent intacts.

## Maîtrise de Rupture · 0.9.0-beta.19

Dans **Expédition → Artilleur**, sélectionne la compétence en bas de l’arbre puis **[Comparer les variantes](docs/rupture-choix.jpg)**. La comparaison est gratuite. Une fois Rupture apprise, 150 CR débloquent un point que tu peux réaffecter entre **Percée** et **Tir soutenu** à chaque retour au hangar. Pour retrouver la version classique, choisis **Rupture → Libérer le point**.

En combat, **C** active la compétence une fois par secteur. L’[arc supérieur du viseur](docs/rupture-vol.jpg) indique le temps restant. Percée favorise les tirs courts sur une cible déjà alignée. Tir soutenu ralentit la chauffe pour enchaîner les salves.

## La balise de Nadir · 0.9.0-beta.18

Dans **Expédition**, prends la graine **123** et installe un module. Active **Défier Nadir** sous [Altaïr 64](docs/nadir-carte.jpg) avant d’engager le saut. Après la patrouille, récupère l’archive ou passe directement à la balise avec **Tab**. Approche à moins de 55 m pour réveiller Nadir. Tu peux garder **Espace** enfoncé pour suivre chaque nouvelle cible.

À mi-coque, Nadir envoie un drone. À son retour, la couronne tourne et le laser charge. Décale-toi avec **Q** ou **D** dès l’alerte. Récupère le noyau pour ajouter les **150 CR** de prime à la cargaison du secteur. Ce défi est facultatif et disponible une fois par expédition sur les trois premiers sauts, hors défi quotidien.

## Défi Manta · 0.9.0-beta.17

Dans **Expédition**, saisis la graine **123**, installe un module et active **Défier Manta** sous la [route dangereuse d’Éos 84](docs/manta-carte.jpg) avant de cliquer sur **Engager le saut**. Ce défi ajoute 90 CR à la cargaison du secteur si tu récupères le noyau. Tu peux garder la route initiale en laissant le défi désactivé.

Après la première vague, repère l’anneau doré. Pendant le compte à rebours de la salve, maintiens **Q** ou **D** en AZERTY pour sortir de la ligne de tir. La translation fonctionne en poursuite avec **Espace**. Le Ravageur arrive ensuite. [Déroulement et sauvegarde](docs/GAME_DESIGN.md#defi-manta).

## Patrouilles de la Ligue · 0.9.0-beta.16

À Khepri, ouvre **J → Station → Pavillons noirs**. Charge les caisses et repère le [cercle doré](docs/douane-alerte.jpg) sur la route d’Umbra. **V** limite la poussée à 62 m/s. **R** engage un détour guidé tant qu’il reste assez de distance. Tu peux aussi contourner la zone à la main ou changer de route. **J → En cours** affiche les gains et les effets sur les factions, pénalité comprise si la signature atteint 100 %. Les cargaisons déjà chargées gardent leur ancien contrôle. [Conseils de vol](docs/MONDE_OUVERT.md#patrouilles-de-la-ligue).

## Arc de l’Aurore · 0.9.0-beta.15

À Khepri ou Nacre, ouvre **J → Station** et choisis un contrat d’escorte. Garde la voie directe pour trois vagues en 28 secondes ou longe l’épave de l’Aurore pour quatre vagues en 35 secondes et **75 CR supplémentaires** à la remise. Les deux décisions à quai affichent déjà le montant total. Les chevrons dorés marquent la courbe en vol. [Guide des trajets](docs/MONDE_OUVERT.md#itineraires-de-mira).

## Embuscades sur la liaison · 0.9.0-beta.14

À Khepri, ouvre **J → Station** en secteur libre et choisis une nouvelle escorte de Mira. Trois secondes avant chaque arrivée, le cockpit indique d’où surgira le pirate et souligne l’ordre conseillé à Iris. Utilise **V** ou les boutons du cockpit. Tu peux aussi garder **Protéger** et te concentrer sur le tir au clic gauche. [Guide des trois attaques](docs/MONDE_OUVERT.md#embuscades-de-faction).

## Journal de l’équipage · 0.9.0-beta.13

Dans **Secteur libre**, ouvre **J → Équipage**. Sélectionne un nom pour retrouver le prochain geste, le lieu et les touches de ton profil. Tu peux reprendre la voie de Yuna, retrouver Mira pour Sol ou viser la prochaine balise de Lio. Le journal présente aussi les missions de Noor et Pax en expédition. [Parcours et conditions](docs/MONDE_OUVERT.md#journal-de-léquipage).

![Lio a déjà un relevé. La balise Azur reste à lire, avec H pour l’amarrage sur ce profil](docs/equipage-azur.jpg)

## Départ du quai · 0.9.0-beta.12

Après la dernière remise, **Tracer le cap** propose le prochain objectif et la distance au premier repère. Pour comparer tes missions, ouvre **T**, parcours la liste avec **↑ ↓** et valide avec **Entrée**. **Échap** conserve ton cap. Tu peux aussi choisir un autre trajet sur **N**. Le guidage reste à ta main. [Lire les alertes au départ](docs/MONDE_OUVERT.md#départ-du-quai).

![Depuis la face opposée des mines d’Oris, le trajet vers Khepri coupe la station](docs/depart-oris.jpg)

## Services du quai · 0.9.0-beta.11

En **Secteur libre**, rejoins la station ciblée et ralentis sous 35 m/s. Le bouton orange et **F** donnent la priorité à l’objectif suivi avec **T**. Pour un relevé, vérifie la mission puis clique sur **Réclamer**. Pour une prime, compare les conséquences avant de choisir le destinataire. Pour une livraison ordinaire, une seule pression suffit.

Tu peux aussi cliquer sur un autre service sous le nom de la station. Par exemple, décharge les alliages à Khepri avant de rendre ton rapport. Le rapport reste sélectionné. **Hangar** ouvre directement la flotte du quai. [Ordre des actions et commandes](docs/MONDE_OUVERT.md#services-du-quai).

![Retour à Khepri avec du fret, un rapport et une prime. Sur ce profil, H remplace F](docs/quai.jpg)

## Ralliement · 0.9.0-beta.10

En **Secteur libre**, choisis jusqu’à trois ailiers avec **N → Escouade**. Si l’un d’eux décroche, le cockpit indique son nom et sa distance. Repère le losange orange sur le radar. Clique sur **Rappeler** ou appuie sur **Y** pour laisser l’escouade te rejoindre. Le vaisseau conserve son cap et retrouve son allure une fois le groupe reformé. Tu peux annuler à tout moment.

À l’approche d’un portail, le compteur indique combien d’ailiers sont en position. Tu peux attendre **3/3** ou passer immédiatement avec **F** à portée. Après le saut, les ailiers se rangent derrière toi, puis reprennent la formation choisie. [Détails et limites du rappel](docs/MONDE_OUVERT.md#vol-en-groupe).

![Un Cormoran en retard au portail du Voile. Sur ce profil, la touche de rappel est U](docs/ralliement.jpg)

## Passage en ceinture · 0.9.0-beta.9

À Oris et Lyr, si le guidage d’un clic freine devant une roche, attends l’arrêt. Clique sur **Contourner** ou appuie sur **R** pour suivre les repères verts. Le nom de ta destination reste visible. Les ailiers passent en file pendant la manœuvre et reprennent ensuite la formation choisie. Un clic dans l’espace ou une commande de pilotage te rend la main.

Si le passage est bloqué, décale-toi avec **Q / D** sur AZERTY, puis relance le guidage. Le calcul cherche jusqu’à trois étapes autour des obstacles fixes. Les routes entre deux balises sont généralement dégagées.

![Proposition de détour à Lyr avec trois ailiers et la commande réaffectée à H](docs/detour.jpg)

## Retour de chasse · 0.9.0-beta.8

À Khepri, prends **Le courtier des brumes** dans **J → Station**. Garde la soute vide et rejoins le signal du Voile. Avec **F**, ouvre le contrat puis choisis **Intercepter Nadir**. Le bilan indique le chemin du retour. Tu peux repartir vers le quai ou ouvrir **T** pour choisir un détour. Le noyau reste acquis. La prime dépend du destinataire choisi au quai.

![Retour depuis le Voile par Oris avec trois objectifs disponibles](docs/retour.jpg)

Le cockpit affiche les tirs imminents avant les messages de combat. Une barre indique le temps restant avant un laser ou une collision probable. En secteur libre, le guidage activé d’un clic peut couper les gaz devant un obstacle. Contourne-le en vol manuel avant de relancer le guidage. En pilotage manuel, le freinage et l’esquive restent à ta main.

## Changer d’objectif · 0.9.0-beta.7

En **Secteur libre**, accepte une mission avec **J** ou charge du fret. Le nombre à côté de **T** indique combien d’objectifs tu peux suivre. Appuie sur **T** pour mettre le vol en pause. Choisis une ligne avec **↑ ↓** puis **Entrée**, ou clique dessus. Le panneau donne la distance locale, le nombre de sauts et les conditions à remplir avant un combat.

![Deux relevés, un chargement de cellules et une prime en attente à Khepri](docs/objectifs.jpg)

**Échap** conserve ton cap et le guidage automatique s’il était actif. Après un changement d’objectif, tu peux piloter ou réactiver le guidage. **J** ouvre la fiche de l’objectif suivi. Pendant une escorte, le convoi garde la priorité. Tu peux modifier la touche dans **Commandes**.

## Les six voix · 0.9.0-beta.6

En **Secteur libre** à Khepri, ouvre **J → Station → Les six voix**. Accepte la mission, puis choisis **Suivre et tracer le cap**. Après chaque analyse avec **F**, le journal coche le système et prépare le cap suivant. Tu peux piloter à la main ou relancer le guidage. Le dernier relevé te ramène à la station de départ pour réclamer les 420 CR.

Pour choisir ton propre ordre, utilise **J → Découvertes**. Chaque carte montre les sauts jusqu’à l’anomalie. Les relevés comptent même en dehors du parcours prévu. **J → En cours** permet de reprendre une mission ou une livraison. Dans **Terminées**, sélectionne un rapport pour relire ta décision, sa prime et les variations de réputation.

**English** — In **Free flight**, press **J** to open the station board or logbook. Try **Six Voices → Accept mission → Track and plot course** at Khepri. Use **Discoveries** to set your own route and **Active** to resume a mission. The logbook, hangar, contracts and all five campaign acts use the selected language, including decisions from earlier saves.

![Le panneau du refuge d’Umbra en anglais, en 800 × 500](docs/voix-jumelles.jpg)

## Cap sur Solis · 0.9.0-beta.5

En **Secteur libre**, ouvre **N** et survole **Solis** depuis Khepri. La carte affiche les deux sauts via Lyr. Clique sur Solis pour tracer le cap. Pilote ou active le guidage pour rejoindre le premier portail. Traverse son centre à plus de 36 m/s ou utilise **F** à 90 m ou moins. Le prochain passage est ciblé à la sortie. À Solis, tu vises la station Hélios.

Pour un détour, sélectionne un repère local ou appuie sur **Tab**. Tes contrats restent actifs. À Khepri, choisis **Liaison Khepri – Nacre** pour retrouver le marché **B**.

![Ancienne carte de la bêta 5 avant la refonte des passages](docs/cap-solis.jpg)

**Free flight** now includes the star map (**N**), squadron orders, the orbital market (**B** on the Khepri–Nacre lane), escort controls and exploration in English. Hover over a system to preview a route, then click to plot it. You fly each leg yourself or engage guidance.

## Deux langues à bord · 0.9.0-beta.4

**English** is available from the main menu and from **Esc → Paramètres** during a flight. Try **First flight**, **Defend Khepri** or **Expedition**. To switch back, choose **Français**.

Les anciens profils s’ouvrent en français. Tu peux changer de langue en pause et reprendre le même combat. La disposition AZERTY ou QWERTY et tes raccourcis restent les mêmes. La traduction est intégrée au HTML et fonctionne hors connexion.

![Les deux itinéraires de la graine 36721 en anglais](docs/routes-en.jpg)

## À l’écoute · 0.9.0-beta.3

Dans **Paramètres → Mixage audio**, essaie **Écouter** pour comparer les moteurs, les armes et les alertes. Choisis **Priorité** pour mieux entendre les dangers en combat ou **Discret** pour de longues traversées. Le profil **Équilibré** rétablit les trois niveaux par défaut. Tu peux aussi déplacer chaque curseur au clavier. Le jeu enregistre le mixage sans modifier le volume général.

En **Défense de Khepri** et en expédition, un arc à l’intérieur du viseur indique d’où vient le dernier tir reçu. Lis-le comme une horloge, avec l’avant à midi et l’arrière à six heures. Deux chevrons signalent un tir plongeant ou venant du dessous. Le bleu indique que le bouclier a absorbé le coup. L’orange avec une pointe supplémentaire signale une perte de coque. La flèche ambre extérieure continue de suivre ta cible.

Les moteurs changent de timbre avec la coque, les gaz et la poussée. Pendant une alerte, les armes et le moteur passent brièvement au second plan. Un son montant annonce le laser des élites et de Janus. Dès qu’il commence, décale-toi avec **Q / D** sur AZERTY.

![Mixage audio du cockpit avec les trois boutons d’écoute](docs/mixage.jpg)

## Les voix jumelles · 0.9.0-beta.2

Six voix appellent au secours. Pourquoi le scanner ne trouve-t-il que trois capsules ?

Après **La porte des disparus**, rejoins le **Refuge des Déliés** à Umbra et ouvre **J → Station**. Ta sauvegarde précédente suffit. Suis le signal et ralentis près des capsules dorées. Quand le curseur entre dans la zone éclairée, appuie sur **F** ou clique sur **Synchroniser maintenant**. Chaque tentative manquée élargit la zone.

Au retour, choisis comment préparer la chasse à Janus. En combat, maintiens **Espace** pour la poursuite et décale-toi avec **Q / D** sur AZERTY dès l’alerte. Tu peux suspendre le vol entre deux salves. Pour connaître les deux fins et leurs effets, ouvre le [guide de la campagne](docs/MONDE_OUVERT.md#réputation-et-campagne).

![Synchronisation d’une capsule dans les glaces de Lyr](docs/capsules.jpg)

## Impulsion · 0.9.0-beta.1

Dans **Premier vol**, pousse les gaz avec **Z**, déplace la souris en diagonale puis inverse le virage sous **Maj gauche**. Les traînées suivent les tuyères et dessinent ta trajectoire devant les anneaux de Khepri. Rapproche le pointeur du centre pour affiner ton approche.

![Le Vanguard en postcombustion près de Khepri](docs/impulsion.jpg)

- **Paramètres → Pilotage** — Essaie **Souple** pour des virages progressifs ou **Direct** pour une réponse immédiate. Avec **Une pression**, une frappe sur **Espace** engage le guidage, une seconde le coupe. Les parcours ci-dessous supposent **Maintenir**, le réglage initial.
- **Paramètres → Confort** — Active **Caméra stable** pour garder une distance et un champ de vision fixes, sans traînées. **Contraste renforcé** détache les instruments du ciel. Les deux options sont indépendantes.
- **Expédition → Défi du jour** — Choisis **Danger élevé** pour affronter une onde ionique. Dès le saut, maintiens **Q** ou **D** en gardant la cible en vue. Sors de la bande centrale avant la fin des **3,6 s** et reste dehors jusqu’à l’impulsion. Une esquive vaut **25 points** si tu termines le secteur. La route **Patrouille** reste sans onde. Un défi suspendu dans la 0.8 conserve ses règles.

[Mesures et protocole de la bêta](docs/EQUILIBRAGE.md#impulsion--défi-du-jour)

## Rémanence · 0.8.0-alpha.1

Dans **Expédition → Défi du jour**, récupère deux noyaux avec un Vanguard de série. À choix identiques, tous les profils rencontrent les mêmes adversaires et modules. Le score additionne la valeur des routes, la coque restante et un point par seconde gagnée sur trois minutes. La première réussite du jour rapporte **180 CR**. Rejoue pour battre ton record local. Une reprise garde la date UTC du départ.

![Choix de route et interception annoncée par le Spectre](docs/remanence.jpg)

- **Braise** augmente les dégâts des armes principales de 50 % et ajoute deux points de corruption par saut. **Égide** réduit les dégâts reçus de 35 % et ajoute un point. Clique de nouveau pour couper la technologie et dissiper un point au saut. À trois, un **Spectre** remplace un intercepteur ou le Lynx. Décale-toi avec **Q / D** dès la visée du laser. Sa prime de 75 est incluse dans la route, en points pour le défi et en crédits pour le vol normal.
- **Épave** — Après destruction en expédition ordinaire, cherche la balise du vaisseau perdu sur la carte suivante. Après le combat, maintiens **Espace** pour récupérer la moitié des crédits perdus après assurance, ou utilise **Tab** pour viser directement le noyau. Extrais le butin pour encaisser. Un signal reste disponible jusqu’à son extraction.

## Serments · 0.7.0-alpha.1

À Khepri, ouvre **Secteur libre → J → Station → Les noms effacés**. Six personnes que la Ligue a déclarées mortes viennent de monter à bord du cargo de Mira. Couvre son trajet vers Nacre, puis décide à qui confier le registre. Cet arc couvre les trois premiers actes de la campagne. Tu peux aussi choisir l’un des neuf contrats renouvelables répartis entre les six quais.

![Les offres de Khepri et le premier dilemme de Mira](docs/serments.jpg)

**J → Factions** montre les services gagnés ou perdus, la suite de la campagne et les livraisons qui rétablissent la confiance. À l’arrivée, sélectionne une issue puis confirme. La décision et les crédits persistent sur ton profil. [Guide des contrats et de la réputation](docs/MONDE_OUVERT.md)

## Horizons · 0.6.0-alpha.1

Dans **Secteur libre**, appuie sur **J** à la station Khepri. Sélectionne puis accepte **La marée silencieuse**, sélectionne **Suivre et tracer le cap** et maintiens **Espace** pour approcher. Analyse la fréquence avec **F**. Rouvre **J** pour tracer le retour, puis réclame les 80 CR au quai. Avec les 60 CR du relevé, tu peux acheter le Sillage dans **J → Hangar**.

![Panneau des missions au départ de Khepri](docs/panneau.jpg)

Pour partir sans contrat, ouvre **N** et prends le portail de **Lyr**. Traverse les glaces, cherche une fréquence et poursuis vers **Solis**. Les contrats restent actifs pendant tes détours. Le [guide d’exploration](docs/MONDE_OUVERT.md) détaille les hangars, la migration et les secrets.

## Constellations · 0.5.0-alpha.1

Dans **Secteur libre**, ouvre la carte avec **N**. Sélectionne **Oris** pour traverser la ceinture minière, poursuis vers **Le Voile** pour plonger dans la nébuleuse puis vise le portail d’**Umbra**. Tu peux aussi rejoindre Umbra directement depuis Khepri. Le trou noir est un repère céleste. Les anneaux violets sont les passages.

**Tab** change de point local en navigation. Traverse le centre du passage à partir de 36 m/s ou utilise **F** à 90 m ou moins. Le bouton de guidage ou **Espace** permettent de prendre le temps d’observer. Les actions secondaires sont cliquables dans le cockpit. À Khepri, choisis **Liaison Khepri – Nacre** sur la carte pour retrouver ton contrat local et le marché **B**.

La carte commande jusqu’à trois ailiers. **Lier** synchronise la vitesse de croisière. À Oris, **C** répond à l’appel de Tessa. Pour le brouillage, confirme avec **C** si un choix apparaît, puis reste à 155 m ou moins de son cargo pendant huit secondes cumulées. Livre des cellules aux Veilleurs, négocie avec les Déliés ou suis le signal de la balise des brumes. À Umbra, la faille rouge ouvre la Fracture avec la soute vide. [Guide des systèmes et du commerce](docs/MONDE_OUVERT.md) · [Mesures de fin de 0.4](docs/EQUILIBRAGE.md).

## Sous le radar · 0.4.0-alpha.13

Après une première extraction, embarque **Pax** dans **Expédition → Équipage**. Choisis ton module puis **Charger le colis** avant le premier saut. La clinique de Nacre attend ces médicaments. Les deux routes sont possibles.

Dès le saut, maintiens **Q** ou **D** sur AZERTY (**A** ou **D** sur QWERTY). Avec **Espace**, le guidage garde la cible en vue et te laisse gérer le déplacement latéral. À la fin des **3,6 secondes**, le losange doit se trouver dans l’une des deux bandes vertes.

Après le premier contrôle réussi, extrais le colis pour **90 CR** de plus ou poursuis l’expédition. Au deuxième saut, tu peux risquer cette prime sur un contrôle plus large pour la porter à **180 CR**. Une saisie laisse le reste du butin intact. La prime est versée une seule fois par profil et ne bénéficie pas de l’assurance.

## Échos de l’Aurore · 0.4.0-alpha.12

Après la fouille de l’Aurore, **C** te permet de chercher les archives de Lio pendant un trajet en **Secteur libre**. Ton fret reste en soute. **Tab** change la première balise. Passe à 135 m ou moins de chaque signal et relève-le avec **F**, même à pleine vitesse. Ouvre la carte avec **B** pour voir les relevés se croiser.

Ralentis près de la cache. **F** confie les archives à Lio en échange d’un **laser Rubis** ou de **115 CR** si tu en possèdes déjà un. **R** les vend pour **90 CR**. Ce choix est définitif. Tu peux le reporter avec **C** et reprendre le détour plus tard. Le Rubis arrive en stock. Sur le Vanguard de série, le montage avec le canon lourd nécessite un réacteur plus puissant, par exemple l’Horizon M.

## Une place à bord · 0.4.0-alpha.11

Dans **Secteur libre**, termine une livraison, puis rejoins Mira à quai avec la soute vide. Lance **B → Escorter**. Pendant la deuxième attaque, Sol signale que sa sœur dérive dans une capsule. Tu as sept secondes pour répondre.

Appuie sur **C** ou clique sur **Envoyer Iris**. Tu défends alors le cargo seul. Iris reprend son ordre après le transfert. Si la situation se dégrade, **C** la rappelle et interrompt le sauvetage. Tu peux aussi ignorer l’appel et garder ta formation.

Ramène la pilote et Mira à bon port pour obtenir **100 CR de plus**, une fois par profil. En cas d’échec, Sol rappellera à la prochaine escorte. Après une escorte réussie, tu peux embarquer Sol dans **Expédition → Équipage**.

## Ligne de lumière · 0.4.0-alpha.10

Dans **Secteur libre**, charge un contrat avec **F**, achète un lot au marché ou appuie sur **Tab** pour voyager à vide. Au départ, **V** engage la voie rapide jusqu’à **365 m/s**. Le vaisseau freine à l’arrivée. **F** confirme l’amarrage. Tu peux aussi cliquer sur les commandes du cockpit.

Après ta première livraison personnelle, **Yuna** te propose de calibrer la liaison. Active la voie depuis le quai et franchis les trois anneaux dans l’ordre. Quand l’indication **Impulsion** devient orange, appuie sur **R** ou clique dessus. Chaque impulsion réussie ajoute **10 CR** aux **90 CR** de la mission. La prime est versée une seule fois, à l’amarrage. Yuna peut te joindre même si tu as choisi un autre spécialiste pour la Fracture.

**V** ou un clic dans l’espace coupe la voie et les gaz. Tu peux aussi reprendre les commandes de vol ou suivre le signal de l’Aurore avec **C**. Les mesures validées restent en mémoire pendant le trajet. Si tu rates un anneau, termine ta livraison normalement et réessaie au prochain départ. Pendant l’escorte, **V** reste réservé à Iris.

## Dernier relais · 0.4.0-alpha.9

Dans **Expédition → Équipage**, embarque **Noor**. Au premier saut, la route à danger élevé mène à l’ancien relais de son équipe. Après le combat, le guidage vise son journal. **Tab** permet de passer directement au noyau ou de revenir au journal. La patrouille reste disponible avec son archive de compétence habituelle.

Rentre avec le journal pour recevoir un **Horizon M** en stock, ou **120 CR** si tu possèdes déjà ce réacteur. Cette récompense est unique et laisse tes montages intacts. En cas de perte du journal, repars avec Noor pour retenter la mission.

## Deux nouvelles coques · 0.4.0-alpha.8

Ouvre **Expédition → Changer de vaisseau** pour essayer les six familles. Les deux nouvelles coques peuvent aussi transporter du fret et escorter Mira. Leurs capacités de combat sont réservées à la Fracture.

- **Rempart** — Présente le nez de la frégate aux tirs ennemis. Dans un cône de 60° autour de l’axe avant, les tirs coûtent 40 % de bouclier en moins. L’arc bleu signale une interception. Une fois le bouclier épuisé, la coque reste vulnérable.
- **Alcyon** — Sélectionne une cible avec **Tab** et maintiens le **clic gauche** à moins de 420 m. Deux drones alternent leurs tirs, même lorsque tes armes surchauffent. Le cockpit indique « En appui » ou la raison qui les empêche de tirer.

![Le porte-drones Alcyon au chantier de Khepri](docs/alcyon.jpg)

![La frégate Rempart au chantier de Khepri](docs/rempart.jpg)

## Équipage · 0.4.0-alpha.7

Dans **Expédition → Équipage**, embarque gratuitement un spécialiste ou pars seul. Le choix reste en mémoire. La pause rappelle son effet en combat. Le siège est réservé à la Fracture et laisse le vol libre inchangé.

| Spécialiste | Rencontre | Effet en expédition |
| --- | --- | --- |
| Noor · ingénieure | Disponible à Khepri | Répare 8 points de coque par victoire, dans la limite de 100. |
| Yuna · navigatrice | Termine une livraison personnelle | Raccourcit le refroidissement de la postcombustion de 0,5 s au maximum. |
| Sol · mercenaire | Réussis une escorte de Mira | Accélère le verrouillage des missiles de 35 %. |
| Lio · scientifique | Fouille l’Aurore | Accélère la dissipation de chaleur des armes de 25 %. |
| Pax · contrebandier | Termine une extraction | Ajoute 25 CR par secteur dangereux remporté. La prime est incluse dans l’offre et reste en soute jusqu’au retour. |

En escorte, le viseur indique maintenant le côté et l’angle du pirate quand il passe tout près ou sort de l’écran. Si Mira ou Iris coupe la ligne de tir, son nom s’affiche.

## Escorte de Mira · 0.4.0-alpha.6

1. Dans **Secteur libre**, accepte une première livraison avec **F**. Maintiens **Espace** jusqu’au quai et livre avec **F**. Ouvre le marché avec **B**.
2. À quai, soute vide, choisis **Escorter · +95 CR** lorsque Mira est sur place. Si tu préfères commercer tranquillement, **Déléguer la livraison** reste disponible.
3. En formation, protège Mira des trois attaques au **clic gauche** quand le cadre du pirate devient vert. **R** change d’arme. Clique sur **Protéger**, **Attaquer** ou **Regrouper** pour diriger Iris, ou appuie sur **V** pour alterner. Tu peux reprendre les commandes et revenir avec **Suivre Mira**.
4. Si le cargo arrive, tu touches le paiement du transport, 95 CR de prime et un point de réputation. **B** permet de renoncer à la prime et de laisser Mira terminer le trajet paisiblement.

![Iris et le pilote interceptent un pirate sur la liaison vers Nacre](docs/escorte.jpg)

Dans **Expédition → Changer de vaisseau**, le **BM-04 Orage** emporte douze missiles. Attends le verrouillage puis fais un clic droit pour lancer jusqu’à trois missiles. Dans **Atelier → Mes montages**, les emplacements A et B conservent tes combinaisons par coque. **Monter · Série** restaure les pièces d’origine. Un montage n’achète rien et indique où se trouve une pièce indisponible.

Dans **Paramètres**, la qualité **Auto**, activée sur les nouveaux profils, ajuste la résolution 3D entre 60 et 100 % en vol et coupe les ombres à 70 % ou moins. Les menus et instruments gardent leur résolution. Le compteur d’images par seconde indique aussi l’échelle active.

## Marché orbital · 0.4.0-alpha.5

1. Dans **Secteur libre**, appuie sur **B** ou clique sur **Marché et contrats**. À quai, soute vide, choisis directement ton vaisseau en haut de l’écran. Le changement vaut pour ce secteur, y compris à la reprise. La coque sélectionnée au hangar pour la Fracture reste la même.
2. Prends le contrat sans avance ou achète ton lot. Pour un premier vol, **F** suffit depuis le cockpit. Clique sur **Activer le guidage** ou maintiens **Espace**, puis livre avec **F** à l’arrivée.
3. En chemin, tu peux suivre le signal violet avec **C**. Reviens à la liaison avec **C** ou poursuis jusqu’à l’épave et fouille-la avec **F**. Ton fret reste à bord.
4. Après ta première livraison, ouvre **B** et clique sur **Déléguer la livraison**. Mira pilote son propre cargo. Referme le marché pour la voir partir. Tu peux faire autre chose dans le secteur pendant ses 28 secondes de trajet.
5. Pour du combat, ouvre **Expédition** et choisis la route dangereuse. Dès l’alerte du Lynx, relâche le guidage et décale-toi avec **Q** ou **D** en AZERTY. La prochaine sélection de modules comporte au moins un choix rare ou mieux.

[Parcours de revue et points à observer](docs/REVUE_ALPHA_5.md) · [Prix, réputation et risques](docs/MONDE_OUVERT.md#liaison-jouable-en-alpha-5)

![Marché de Khepri sur un profil de test crédité de 500 CR](docs/marche.jpg)

## Atelier de Khepri · 0.4.0-alpha.4

1. Depuis **Expédition → Atelier**, choisis le Vanguard, le Sillage, le Cormoran ou l’Orage. La coche indique la coque de départ. Pour en changer, utilise **Changer de vaisseau** au hangar.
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

Ouvre **Expédition** puis **Changer de vaisseau**. Sélectionne une coque pour voir son modèle en 3D. Fais-la pivoter en glissant la souris. Le tableau compare les performances avec tes talents actuels, avant les modules temporaires. Confirme avec le bouton **Choisir**. Échap revient au hangar sans changer ta sélection.

- **Vanguard** — 100 points de bouclier et 3,2 s de poussée de base. Convient aux affrontements prolongés.
- **Sillage** — 70 points de bouclier, un virage plus rapide et une poussée de 260 m/s pendant 2,2 s. Privilégie les passes rapides.
- **Cormoran** — 145 points de bouclier, une soute de 24 unités et près de 4,5 s de poussée de base. Anticipe le freinage.
- **Orage** — 115 points de bouclier, douze missiles et une soute de dix unités. Réserve tes salves aux cibles blindées.
- **Rempart** — 170 points de bouclier, une soute de 16 unités et une poussée de 163 m/s. Anticipe les changements de cap.
- **Alcyon** — 85 points de bouclier, une soute de 14 unités et une poussée de 202 m/s. Reste à portée des drones.

Les six vaisseaux sont disponibles gratuitement. Le choix est sauvegardé et reste fixe pendant l’expédition. Le premier vol et la défense de Khepri gardent le Vanguard de série. Les sorties sauvegardées avant l’atelier reprennent avec l’équipement de série de leur coque.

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
| Guidage / amarrage, relevé ou remise des archives | Espace / F | Espace / F |
| Changer de cible, viser le noyau ou choisir la première balise | Tab | Tab |
| Changer d’arme, envoyer une impulsion ou vendre les archives | R | R |
| Compétence en expédition, signal ou envoi et rappel d’Iris | C | C |
| Voie rapide ou ordre suivant pour Iris en escorte | V | V |
| Marché et contrats du secteur libre | B | B |
| Journal et panneau de station | J | J |
| Carte stellaire | N | N |
| Changer d’objectif en secteur libre | T | T |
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

L’expédition propose une première boucle courte en cinq combats. La durée cible de 30 à 60 minutes reste à travailler. La v0.4 propose cinq arbres de talents, six familles de coques, douze pièces à l’atelier, deux marchés et un cargo allié. La première formation réunit le pilote, Iris et Mira. Plusieurs ailiers et les chaînes de production restent à développer.

- [Vol en escouade et compatibilité des pièces](docs/ESCADRE_ET_EQUIPEMENT.md)
- [Projet de monde ouvert, commerce et factions](docs/MONDE_OUVERT.md)
- [Conception du jeu](docs/GAME_DESIGN.md)
- [Feuille de route et critères de validation](docs/ROADMAP.md)
