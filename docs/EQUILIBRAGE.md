# Équilibrage et performances

Depuis la racine du dépôt, après `npm ci`, lance `npm run balance`. Le [simulateur](../tools/balance.ts) utilise les combats du jeu. Il n’ouvre aucune fenêtre et n’accède à aucune sauvegarde.

<a id="espacement"></a>

## À bonne distance · 0.9 bêta 29

`npm run balance:spacing` reproduit les [384 traversées](../tools/spacing.ts) au pas de 1/60 s. Chaque série combine quatre formations, trois espacements initiaux, quatre heures de départ (0, 7, 18 et 38 s) et deux sens. Le Vanguard démarre à 88 m/s. En slalom, il vire alternativement et change d’espacement à 3,5 et 8,17 s. Les minima ci-dessous sont des distances **entre centres** sur les 14 s avant freinage, en mètres. La dernière colonne compte les groupes en place cinq secondes après l’ordre de freinage.

| Trajet | Ailiers | Pilote / ailier | Entre ailiers | Ailier / civil | Pilote / civil | En place à 5 s |
|---|---:|---:|---:|---:|---:|---:|
| Droit | 1 | 29,77 | — | 27,07 | 31,10 | 96/96 |
| Droit | 3 | 29,77 | 31,46 | 26,34 | 31,10 | 88/96 |
| Slalom | 1 | 20,46 | — | 26,88 | 19,84 | 96/96 |
| Slalom | 3 | 20,46 | 24,88 | 23,11 | 19,84 | 94/96 |

Une correction fixe à proximité des mobiles laissait 70 groupes sur 96 en place après cinq secondes en slalom à trois ailiers. Avec la correction progressive et la limitation de vitesse, cette valeur atteint 94. Sur les quatre séries, les dix groupes encore en manœuvre après cinq secondes ont retrouvé leur place avant la fin de la fenêtre de douze secondes. Un groupe est en place quand chaque ailier est à moins de 18 m de sa cible avec moins de 32 m/s d’écart de vitesse vectorielle par rapport au pilote.

Les deux convois sont des circulations locales sans effet économique. Les résultats ne couvrent ni le trafic d’une mission d’escorte, ni toutes les entrées manuelles possibles. Les essais de fluidité sur GPU et la perception des distances restent à faire.

<a id="blocus"></a>

## Le blocus d’Oris · 0.9 bêta 28

`npm run balance:blockade` lance [deux séries de douze combats par coque](../tools/blockade.ts) à la seconde stratégique 100, graines 1 à 12, sans amélioration. Le pilote simulé utilise la poursuite dès la première image et tire en continu. La seconde série ajoute un missile dès le verrouillage si le lanceur est prêt. Chaque cellule donne la moyenne et le maximum en secondes.

| Coque | Laser seul | Laser et missiles |
|---|---:|---:|
| Vanguard | 12,1 / 13,2 | 7,0 / 7,2 |
| Sillage | 10,1 / 12,7 | 6,8 / 7,2 |
| Cormoran | 12,9 / 13,8 | 7,1 / 7,4 |
| Orage | 12,5 / 13,5 | 5,1 / 5,6 |
| Rempart | 13,1 / 13,9 | 7,1 / 7,4 |
| Alcyon | 7,2 / 7,7 | 3,9 / 4,0 |
| Astre | 12,1 / 13,2 | 7,0 / 7,2 |
| Spectre | 11,3 / 13,0 | 6,9 / 7,2 |

Les 192 interceptions guidées réussissent avec la coque intacte. Le cas le plus lent laisse 12,1 s sur les 26 s disponibles. L’avertissement à huit secondes du terme vise les pilotes qui perdent la cible. Les essais manuels doivent déterminer si la marge rend l’interception trop avantageuse face au brouillage. Ces mesures ne renseignent ni sur la fluidité graphique ni sur la précision à la souris.

<a id="secteurs"></a>

## Le prix du saut · 0.9 bêta 27

`npm run balance:sectors` reproduit les [180 vols après réglage](../tools/sectors.ts). Le même protocole a servi pour 180 vols témoins avant de modifier les salves. Les graines 1 à 30 sont communes aux six séries. Un Vanguard de série prend le premier module proposé et suit quatre patrouilles ou quatre routes dangereuses avant le Gardien. Il tire en continu, lance ses missiles dès le verrouillage et joue sans technologie interdite, sans compétence et sans boss facultatif.

En manuel, le pilote simulé vise le centre projeté de la cible toutes les 100 ms. Il freine à 145 m des ennemis et utilise la poussée au-delà de 320 m. En alternance, il passe en poursuite quand la cible sort du cadre ou dépasse un rayon de 0,5 en coordonnées normalisées, ainsi que pour le butin. En poursuite continue, il maintient le guidage. Aucun des trois n’esquive volontairement les tirs.

**Victoires et durée moyenne par secteur en secondes** — Seuls les vols entrés dans un secteur contribuent à sa moyenne, défaites comprises. Le temps inclut le trajet jusqu’au noyau. Les durées indiquées correspondent au réglage retenu.

| Itinéraire et commandes | Victoires avant → après sur 30 | S1 | S2 | S3 | S4 | S5 |
| --- | --- | --- | --- | --- | --- | --- |
| Patrouille, manuel | 6 → 26 | 10,3 | 7,6 | 10,2 | 18,6 | 19,6 |
| Patrouille, poursuite | 30 → 30 | 9,0 | 7,0 | 8,6 | 16,2 | 17,5 |
| Patrouille, alternance | 2 → 30 | 9,2 | 6,9 | 9,2 | 18,1 | 19,1 |
| Danger, manuel | 2 → 28 | 10,9 | 15,9 | 21,3 | 21,0 | 18,9 |
| Danger, poursuite | 30 → 30 | 9,6 | 13,7 | 16,4 | 17,8 | 17,4 |
| Danger, alternance | 0 → 26 | 10,3 | 14,7 | 20,5 | 20,7 | 17,7 |

**Points de coque perdus en moyenne avant réparation** — Les deux premières étapes restent à zéro pour ces commandes. Au quatrième secteur, le pilote manuel perd un vol dans chaque série. Le pilote alterné en danger perd un vol au troisième secteur. Les trois séries correspondantes comptent donc 29 arrivées dans la Fracture.

| Itinéraire et commandes | S3 | S4 | S5 avant → après | Défaites en S5 après |
| --- | --- | --- | --- | --- |
| Patrouille, manuel | 0 | 8,5 | 93,6 → 42,8 | 3 |
| Patrouille, poursuite | 0 | 0 | 22,9 → 22,9 | 0 |
| Patrouille, alternance | 0 | 14,0 | 98,3 → 46,2 | 0 |
| Danger, manuel | 9,0 | 15,6 | 96,9 → 37,1 | 1 |
| Danger, poursuite | 0 | 0 | 17,7 → 17,7 | 0 |
| Danger, alternance | 8,5 | 24,1 | 97,3 → 41,9 | 3 |

À 100 m, le pas de la salve passait par des points espacés de 6 m sur le plan de visée pour un rayon de collision de 7 m. Le pas atteint désormais 11 m à cette distance. Le pilote en poursuite reste plus loin et ses résultats sont inchangés. La comparaison concerne le Vanguard et ces trajectoires déterministes. Les routes dangereuses offrent aussi de meilleurs modules. Les taux de victoire ne permettent donc pas d’isoler l’effet de la seule composition adverse ni de prédire la difficulté pour un joueur.

<a id="poursuite"></a>

## Reprise en main · 0.9 bêta 26

`npm run balance:pursuit` rejoue [quatre commandes simulées](../tools/pursuit.ts) en pilotage souple et direct au pas de 1/60 s. Le pilote virtuel garde le Vanguard sur place. Le tir reste continu sauf pour la reprise. Chaque décharge lance deux projectiles.

| Commande | Souple · impacts / tirs | Direct · impacts / tirs |
| --- | --- | --- |
| Pointeur immobile au centre | 12 / 108 · 11 % | 12 / 108 · 11 % |
| Pointeur recalé sur la cible toutes les 100 ms à 1280 × 720 | 102 / 108 · 94 % | 100 / 108 · 93 % |
| Poursuite continue | 98 / 108 · 91 % | 96 / 108 · 89 % |
| Tir centré de 0 à 2 s puis de 7 à 10 s, poursuite sans tir de 4 à 7 s | 26 / 68 · 38 % | 24 / 68 · 35 % |

Sans virer, la cible reste derrière le nez pendant 6,17 s. La poursuite de trois secondes ramène ce temps à 0,93 s en souple et 0,87 s en direct. Les deux reprises produisent des impacts manuels. Le pointeur recalé connaît la position exacte de la cible. Ces mesures contrôlent la trajectoire et le comptage. Seuls les essais pilote permettront de juger si les conseils facilitent la reprise.

<a id="spectre"></a>

## L’appel du Spectre · 0.9 bêta 25

`npm run balance:accuracy` reproduit [600 sorties](../tools/accuracy.ts) du 1er au 30 juin 2026 en UTC. Le Vanguard prend toujours le premier module, maintient le laser et tire un missile dès le verrouillage si le lanceur est prêt. Deux patrouilles ou deux dangers, sans manœuvre dédiée à l’onde. Le pilote manuel simulé recalcule son pointeur, ses gaz et sa poussée toutes les 100 ms en 1280 × 720. Le second maintient la poursuite. Le calcul conserve les aides de visée du jeu. Il ne simule pas la perception humaine.

**Premier saut identique** — En patrouille, le pilote manuel touche avec 52,3 % des tirs sans technologie ou avec Égide et 49,4 % avec Braise. En poursuite, il atteint respectivement 71,2 % et 69,0 %. Aucune perte au premier saut dans ces séries. En revanche, au deuxième saut, deux activations de Braise imposaient le Spectre et sa prime. Les deux patrouilles donnaient ainsi 597,1 points en manuel contre 523,0 pour Égide. Le gain venait surtout des 75 points du Spectre.

**Même adversaire au second saut** — Le tableau compare Braise aux deux autres stratégies avec appel volontaire. Chaque case indique la précision globale des armes principales, les dégâts moyens après résistance, le score moyen et les victoires sur 30. Un échec vaut zéro point et ses tirs et dégâts sont inclus.

| Deux sauts | Sans technologie | Braise | Égide |
| --- | --- | --- | --- |
| Patrouille, manuel | 58,3 % · 4,3 · 595,6 · 30 | 53,8 % · 2,7 · 597,1 · 30 | 58,3 % · 2,8 · 595,6 · 30 |
| Patrouille, poursuite | 72,1 % · 5,0 · 596,2 · 30 | 70,8 % · 0,6 · 597,7 · 30 | 72,1 % · 3,3 · 596,2 · 30 |
| Danger, manuel | 61,3 % · 318,2 · 699,6 · 29 | 59,8 % · 296,5 · 697,0 · 29 | 61,4 % · 208,0 · 750,8 · 30 |
| Danger, poursuite | 73,6 % · 310,9 · 731,4 · 30 | 73,4 % · 287,1 · 737,6 · 30 | 73,6 % · 202,1 · 746,9 · 30 |

Avec le même Spectre, Braise garde **1,5 point** d’avance sur les patrouilles dans les deux modes. Sur les deux dangers, Égide conserve plus de coque. Le cumul des dégâts peut dépasser 200 grâce à la recharge du bouclier entre sauts et aux récupérations. Les trajets manuels peuvent sortir de l’onde sans ordre d’esquive. Les bonus des technologies, le délai de l’onde et le barème restent inchangés. Le choix du duel permet de jouer la défense pour le score sans imposer ce combat aux débutants.

<a id="siphon"></a>

## Siphon sous le feu · 0.9 bêta 24

La commande `npm run balance:siphon` reproduit [douze exercices](../tools/siphon.ts). Les nombres indiquent **la coque / le bouclier** à dix secondes. Les quatre rayons complets infligent 102 dégâts au Vanguard de série. Il commence avec 100 de coque et 15 de bouclier.

| Variante | Sans activation | Recharge seule | Recharge et riposte | Recharge et une esquive |
| --- | --- | --- | --- | --- |
| Siphon | 13 / 0 | 58 / 0 | 100 / 9 | 83,5 / 0 |
| Condensateur | 13 / 0 | 98 / 0 | 98 / 0 | 100 / 23,5 |
| Réarmement | 13 / 0 | 13 / 0 | 100 / 15 | 38,5 / 0 |

Chaque activation intervient un pas après le départ. En riposte, le pilote reste immobile et tire un missile dès la visée si le verrouillage et la réserve le permettent. Le Siphon interrompt deux tirs, Réarmement en interrompt quatre. Le Condensateur ne fournit aucun missile. Pour l’esquive, le pilote se décale vers la droite du pas 70 au pas 115 inclus, sans tirer. Une esquive retire 25,5 dégâts. Le bilan arrondit les jauges finales à l’entier supérieur.

Ces résultats supposent une réaction immédiate. Ils comparent les gestes du simulateur. En expédition, l’efficacité des missiles dépend aussi de la cible et des obstacles. Les plafonds sont vérifiés séparément sur les huit coques avec Arsenal.

<a id="brouillage"></a>

## Brouillage de Manta · 0.9 bêta 23

Lance `npm run balance:jam` pour reproduire [douze simulations](../tools/jam.ts). Chaque case donne **les salves tirées / les projectiles dissipés / les dégâts reçus**. Manta vise la position du pilote au début de chaque alerte. À l’arrêt, seul le projectile central de chaque salve touche et inflige 26 points.

| Variante | Sans activation | Dès l’alerte | Première salve en vol | Même activation avec esquive |
| --- | --- | --- | --- | --- |
| Brouillage | 5 / 0 / 130 | 3 / 0 / 78 | 3 / 5 / 52 | 3 / 5 / 52 |
| Onde de purge | 5 / 0 / 130 | 5 / 10 / 78 | 5 / 15 / 52 | 5 / 15 / 52 |
| Silence radio | 5 / 0 / 130 | 2 / 0 / 52 | 2 / 0 / 52 | 2 / 0 / 26 |

L’activation précoce intervient un pas après le clic. L’activation en vol intervient à 2 s. Pour l’esquive, le pilote se décale vers la droite du pas 10 au pas 55 inclus à 60 Hz. Avec Silence radio, le déplacement évite la salve déjà partie. Sans esquive, les deux activations de Silence radio coûtent 52 points au total, à des moments différents.

À cinq secondes de purge, le troisième départ échappait toujours à l’interception. À six secondes, attendre le premier départ permet de couvrir trois salves. La fenêtre de quinze secondes laisse arriver les tirs vers la position initiale. Le simulateur espace les départs d’environ trois secondes. En expédition Manta manœuvre, attend davantage entre deux salves et inflige des dégâts selon le secteur.

<a id="nanoreparation"></a>

## Réparation sous le feu · 0.9 bêta 22

Lance `npm run balance:repair` pour répéter [douze exercices](../tools/repair.ts) sur le Vanguard de série, avec 40 de coque et 15 de bouclier. Chaque rayon complet retire 25,5 points en simulation. Le tableau donne la coque restante après neuf secondes. Le bouclier final vaut zéro dans ces scénarios.

| Variante | Sans soin | Activation au départ | Activation après deux tirs | Au départ avec une esquive |
| --- | ---: | ---: | ---: | ---: |
| Nanoréparation | Détruit | 8 | 8 | 33,5 |
| Soudure express | Détruit | 13 | 13 | 38,5 |
| Régénération | Détruit | 25 | Détruit | 50,5 |

L’activation au départ intervient un pas de simulation après le clic. L’activation tardive intervient à 4,5 s, quand il reste 4 de coque. Une seule impulsion de Régénération arrive avant la destruction. Pour l’esquive, le pilote se déplace vers la droite du pas 10 au pas 55 inclus, puis reste immobile. L’affichage du bilan arrondit les jauges à l’entier supérieur.

Le premier réglage de Soudure express à +55 donnait le même résultat final que Nanoréparation sur ce parcours. À +60, le gain supplémentaire est utile à faible coque. Si la coque commence à 80 et le bouclier à 10, les deux versions immédiates plafonnent à 100 de coque et seule la classique ajoute 25 de bouclier. Les modules et la recharge passive en expédition changent ces comparaisons.

<a id="dephasage"></a>

## Esquive laser · 0.9 bêta 21

Lance `npm run balance:phase` pour [douze exercices](../tools/phase.ts) de neuf secondes. La tourelle est à 325 m. Toutes les 2,25 s, elle fixe le point visé et annonce son rayon pendant 1,35 s. Le Vanguard part avec 60 de bouclier et 100 de coque, sans régénération. On mesure les dégâts des rayons, y compris ceux encaissés par le bouclier.

| Variante | Activation | Rayons sans dégâts | Dégâts reçus | Annulés | Bouclier final | Coque finale |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Les trois | Aucune, immobile | 0/4 | 102 | 0 | 0 | 58 |
| Déphasage | Au départ | 1/4 | 77 | 26 | 0 | 84 |
| Réfraction | Au départ | 0/4 | 95 | 8 | 0 | 96 |
| Évanescence | Au départ | 2/4 | 51 | 51 | 9 | 100 |
| Déphasage | À 1,30 s | 2/4 | 51 | 51 | 9 | 100 |
| Réfraction | À 1,30 s | 1/4 | 77 | 26 | 14 | 100 |
| Évanescence | À 1,30 s | 2/4 | 31 | 71 | 29 | 100 |
| Les trois | Translation seule | 4/4 | 0 | 0 | 60 | 100 |

Les chiffres sont arrondis séparément. Au départ, l’activation intervient un pas de simulation après le clic. La translation vers la droite commence 0,20 s après chaque alerte et dure environ 0,72 s. Évanescence couvre partiellement le troisième rayon avec une activation tardive. Réfraction ajoute 30 de bouclier, ce qui explique sa réserve finale malgré davantage de dégâts reçus. Ces résultats mesurent la défense seule. En expédition, le coût de cinq secondes sans tir dépend de la situation.

<a id="stand"></a>

## Stand de tir · 0.9 bêta 20

Lance `npm run balance:range`. Le [scénario](../tools/range.ts) maintient poursuite et tir dès le premier pas du simulateur pendant dix secondes, avec un Vanguard de série et sans mouvement préalable. La cible démarre à 325 m et décrit un huit de 172 m de large sur 58 m de haut.

| Arme | Variante | Dégâts à 2,5 s | Total | Impacts / tirs | Pic de chauffe |
| --- | --- | ---: | ---: | ---: | ---: |
| Laser double | Rupture | 358 | 983 | 108 / 108 | 100 % |
| Laser double | Percée | 493 | 916 | 90 / 90 | 100 % |
| Laser double | Tir soutenu | 314 | 1 042 | 116 / 116 | 100 % |
| Canon lourd | Rupture | 147 | 524 | 18 / 20 | 100 % |
| Canon lourd | Percée | 202 | 524 | 18 / 20 | 100 % |
| Canon lourd | Tir soutenu | 129 | 616 | 22 / 24 | 80 % |

Les dégâts à 2,5 s comptent les impacts déjà arrivés au terme de Percée. Le total inclut aussi les impacts après la fermeture du tir. Chaque rayon du laser double compte séparément. La courbe échantillonne la chauffe dix fois par seconde et le pic est calculé à chaque pas de simulation.

Au laser, les trois variantes atteignent le seuil de surchauffe à des moments différents. Percée inflige 135 dégâts de plus que Rupture en ouverture, puis finit 67 points derrière. Au canon, Tir soutenu évite la surchauffe sur ce parcours. Une visée libre, un déplacement avant le premier tir, des salves espacées ou les modules du pilote en combat peuvent changer le classement.

<a id="maitrise"></a>

## Maîtrise de Rupture · 0.9 bêta 19

La commande `npm run balance:mastery` reproduit 288 duels contre Nadir sur la première patrouille. Le [simulateur](../tools/mastery.ts) croise huit coques de série et six graines (123 et 1 à 5) avec deux armes et trois variantes. Il choisit le premier module, maintient la poursuite et le tir sans missiles, puis active la compétence dès la première apparition du boss. Les drones de l’Alcyon restent actifs.

| Arme | Variante | Repli de Nadir après activation | Pic moyen de chauffe | Vols atteignant 100 % avant le repli |
| --- | --- | ---: | ---: | ---: |
| Laser | Rupture | 3,50 s | 82,5 % | 18/48 |
| Laser | Percée | 3,15 s | 89,1 % | 22/48 |
| Laser | Tir soutenu | 3,41 s | 42,6 % | 0/48 |
| Canon | Rupture | 7,10 s | 90,5 % | 29/48 |
| Canon | Percée | 6,68 s | 95,9 % | 31/48 |
| Canon | Tir soutenu | 6,01 s | 53,1 % | 0/48 |

Tous les vols ont terminé le secteur. Au laser, Percée a provoqué le repli le plus rapide en moyenne. Au canon, Tir soutenu a gagné 1,09 s par rapport à Rupture classique. La chauffe est mesurée de l’activation au repli inclus. Les pics sont relevés individuellement puis moyennés. L’absence de surchauffe avec Tir soutenu concerne cette fenêtre et ce matériel. Le pilotage manuel, les changements d’arme en cours de tir, les montages personnalisés et les activations tardives restent à comparer.

<a id="nadir"></a>

## La balise de Nadir · 0.9 bêta 18

La commande `npm run balance:nadir` reproduit 288 premiers sauts. Le [simulateur](../tools/nadir.ts) utilise les huit coques de série, la graine 123 et les graines 1 à 11. Il prend la première carte, poursuit la cible, tire en continu, envoie ses missiles au verrouillage et passe par l’archive. La variante avec esquive ajoute une translation à droite dès le début de chaque charge et jusqu’à la fin du laser.

| Patrouille | Succès | Durée moyenne | Vols avec salve | Vols avec charge laser | Vols touchés par le laser | Dégâts bruts moyens pendant le défi | CR en soute |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinaire | 96/96 | 8,96 s | 0 | 0 | 0 | — | 100 |
| Nadir | 96/96 | 26,15 s | 93 | 96 | 36 | 25,8 | 250 |
| Nadir avec esquive | 96/96 | 26,24 s | 93 | 96 | 0 | 19,4 | 250 |

Les dégâts comptabilisent les impacts reçus après activation de la balise, avant résistances et régénération. La mesure des salves compte un projectile de plasma encore en vol durant la première phase. Trois configurations ont atteint le repli avant qu’une salve soit observée. L’esquive immédiate a évité le faisceau dans les 96 combats, y compris avec les coques lourdes. Les tirs de plasma et le drone restent dangereux.

Cette comparaison couvre le premier saut en poursuite assistée, avec une réaction immédiate à l’alerte. Les trois arrivées ajoutent à elles seules 7,8 s de compte à rebours. Vérifier en vol libre si les attentes cassent le rythme et si les 150 CR compensent cette durée. Le taux de réussite élevé laisse ouverte la question de la difficulté, surtout sur les deuxième et troisième sauts avec une coque endommagée.

<a id="defi-manta"></a>

## Défi Manta · 0.9 bêta 17

La commande `npm run balance:manta` compare 288 premiers secteurs. Le [simulateur](../tools/manta.ts) utilise les huit coques de série et les douze premières graines qui proposent Manta (2, 3, 8, 13, 14, 16, 17, 18, 19, 21, 28, 32). Il installe le premier module, maintient la poursuite et le tir principal, puis lance les missiles dès le verrouillage. La troisième série ajoute une translation à droite pendant la charge de Manta.

| Route dangereuse | Secteurs réussis | Vols avec salve de Manta | Vols touchés par Manta | Durée moyenne |
| --- | ---: | ---: | ---: | ---: |
| Sans défi | 96/96 | 0 | 0 | 9,17 s |
| Défi sans translation | 96/96 | 87 | 87 | 14,93 s |
| Défi avec translation | 96/96 | 87 | 0 | 14,84 s |

Dans chacune des deux séries avec défi, le pilote détruit Manta avant son premier tir dans neuf combats. Au premier secteur, les tirs de Manta infligent 26 points avant résistance. Le simulateur les reconnaît par cette valeur et compte aussi les impacts après sa destruction. La coque moyenne à la sortie atteint 100 % dans chaque série, réparations incluses. La différence observée porte donc surtout sur le bouclier et la durée. Vérifier si les 90 CR de prime rendent le défi trop avantageux. Ce protocole ne mesure ni la réaction d’un pilote ni la difficulté des sauts suivants.

Un contrôle distinct a simulé 96 combats à chacun des sauts 2, 3 et 4, avec une reprise avant Manta et une autre avant le Ravageur. Les 288 combats ont abouti à cinq destructions et à un seul gain de secteur. Les profils partaient avec les premiers modules proposés, la coque et les missiles au complet. La moitié activait Braise avec un point de corruption, déclenchant le Spectre. Ces départs isolés vérifient les transitions, sans reproduire l’usure d’une expédition complète.

<a id="patrouilles-de-la-ligue"></a>

## Contrôles de contrebande · 0.9 bêta 16

Avec `npx vitest run tests/inspection.test.ts`, les huit coques de série partent des quatre quais sur la graine 81. Les 96 trajets guidés représentent 144 passages, car deux contrats demandent deux sauts. La simulation s’arrête à l’entrée du système de livraison. Le détour est demandé à moins de 475 m du patrouilleur. Le mode furtif est engagé dès le départ.

| Contrat | Signature à 100 % en ligne directe | Signature à 0 % avec détour | Signature à 0 % en mode furtif |
| --- | ---: | ---: | ---: |
| Pavillons noirs | 8/8 | 8/8 | 8/8 |
| Le prix du silence | 8/8 | 8/8 | 8/8 |
| Sang froid | 8/8 | 8/8 | 8/8 |
| Les sans-papiers | 1/8 | 8/8 | 8/8 |

Le détour le plus proche passe à environ 220 m du patrouilleur, soit 36 m au-delà du rayon de détection. Aucun choc dans ces simulations. *Les sans-papiers* exige +2 chez les Déliés, qui active le brouillage. Sur cette route, sept coques restent sous le seuil de sanction en ligne directe. Vérifier en vol manuel si le détour reste intéressant, notamment avec des réacteurs modifiés et des départs différés. Ces résultats ne mesurent ni le temps de réaction humain ni le débit d’images.

## Itinéraires de Mira · 0.9 bêta 15

`npm run balance:escort` compare les deux voies avec trois contrats, huit coques, six séquences et cinq stratégies. Le [simulateur](../tools/ambush.ts) rejoue 1 440 vols guidés sans renfort, avec tir principal continu sauf sur la dernière ligne. Les valeurs indiquent la coque moyenne de Mira à l’arrivée.

| Stratégie | Directe · 28 s | Aurore · 35 s |
| --- | ---: | ---: |
| Ordre conseillé dès l’alerte | 87 % | 79,2 % |
| Protéger | 77 % | 69,9 % |
| Attaquer | 39 % | 31,2 % |
| Regrouper | 43 % | 24,3 % |
| Protéger sans tirer | 0 % | 0 % |

Les quatre stratégies avec tir ont sauvé Mira et détruit tous les pirates dans chacun des 144 cas par trajet. Aucun vol sans tir du pilote n’a réussi. La quatrième vague enlève de la marge, surtout en restant regroupé. Le gain de 75 CR est un premier réglage. L’absence d’échec en guidage avec tir continu peut rendre le détour trop rentable. Comparer les deux voies en pilotage manuel avant de modifier la prime.

## Escortes de faction · 0.9 bêta 14

`npm run balance:escort` simulait en bêta 14 les trois contrats, les huit coques avec leur équipement initial et six séquences, soit 144 trajets par stratégie. Le [simulateur](../tools/ambush.ts) maintient le guidage et le tir principal, sans renfort supplémentaire. Une victoire exige trois pirates abattus et Mira en vie à la fin du trajet.

| Ordre | Victoires | Coque restante de Mira | Moyenne |
| --- | ---: | ---: | ---: |
| Conseil suivi dès l’alerte | 144 | 80 à 94 % | 87 % |
| Protéger | 144 | 69 à 85 % | 77 % |
| Attaquer | 144 | 32 à 46 % | 39 % |
| Regrouper | 144 | 36 à 50 % | 43 % |
| Protéger sans tir du pilote | 0 | 0 % | 0 % |

Le gain moyen de dix points face à la garde permanente correspond à une réaction immédiate. Le simulateur ne mesure ni le temps nécessaire pour lire l’alerte, ni la difficulté en pilotage manuel, ni la fluidité graphique. Il reste à vérifier si le changement d’ordre est assez gratifiant une fois en vol.

## Traversée des ceintures · 0.9 bêta 9

`npm run belts` rejoue 1 800 positions avec des virages, en qualité Éco, graine 81. Le [script](../tools/belts.ts) appelle le code de visibilité et de préparation des matrices utilisé en vol. Un compteur remplace les appels à la carte graphique. Le calcul de référence compte un envoi de toutes les matrices visibles par lot actif à chaque réévaluation, comme en bêta 8. La bêta 9 conserve les mêmes seuils de détail et envoie au plus une plage modifiée par lot. Un saut invalide les indices de la ceinture précédente.

| Système | Roches | Réévaluations | Envois avant → après | Octets avant → après | Réduction du volume |
| --- | ---: | ---: | ---: | ---: | ---: |
| Oris | 1 157 | 68 | 505 → 412 | 1 939 648 → 1 765 824 | 9,0 % |
| Lyr | 705 | 68 | 437 → 354 | 1 230 080 → 1 066 496 | 13,3 % |

Le champ `ms` donne le temps CPU médian des 1 800 mises à jour sur 15 passages après préchauffage. Le volume exclut la création des tampons. Ces compteurs ne mesurent ni le temps GPU, ni les FPS, ni le coût des autres éléments de la scène. Pour les essais en vol, voir [D5 du carnet](REVUE.md).

## Janus · Finale de la campagne

`npm run balance:janus` rejoue [128 interceptions](../tools/janus.ts). Pour chaque ligne, les huit coques de série affrontent quatre variantes de l’anomalie (graines 1 à 4) en poursuite assistée, tir principal continu, sans talent, équipier, missile ni compétence. La limite est de 100 s par combat. Les moyennes portent sur les victoires.

| Préparation | Pilotage | Victoires | Coque restante | Durée |
| --- | --- | ---: | ---: | ---: |
| Brouillage | Dans l’axe | 25/32 | 72,1 % | 18,5 s |
| Blindage décodé | Dans l’axe | 30/32 | 76,3 % | 15,8 s |
| Brouillage | Décalage à droite | 32/32 | 91,3 % | 19,6 s |
| Blindage décodé | Décalage à droite | 32/32 | 92,6 % | 16,4 s |

Le pilote simulé se décale dès l’alerte et pendant le faisceau, sans délai humain. Décoder le blindage raccourcit le combat. Le brouillage rapporte 40 CR de plus et laisse davantage de temps entre les attaques. À vérifier en vol, surtout avec une coque légère, si l’alerte laisse assez de temps pour comprendre la direction du tir et réagir.

## Impulsion · Défi du jour

Avec `npm run balance:daily`, le [simulateur du défi](../tools/daily.ts) rejoue les 30 dates UTC du 1er au 30 juin 2026 avec neuf stratégies. Le Vanguard prend le premier module proposé à chaque choix, maintient la poursuite et le laser et tire les missiles dès le verrouillage. La technologie choisie reste active pendant les deux sauts. La variante avec esquive commence une translation à gauche une seconde après chaque saut et la relâche à la fin de l’onde.

Les **270 sorties** ont toutes abouti à l’extraction. Chaque cellule donne le score moyen puis la coque moyenne à l’arrivée.

| Trajet | Aucune technologie | Braise | Égide |
| --- | ---: | ---: | ---: |
| Deux patrouilles | 523,0 / 100 % | 597,7 / 100 % | 523,0 / 100 % |
| Deux dangers, sans esquiver | 660,0 / 86,1 % | 737,6 / 86,7 % | 673,6 / 100 % |
| Deux dangers, avec esquive | 723,1 / 100 % | 800,3 / 100 % | 723,1 / 100 % |

Avant l’ajout de l’onde, même les deux dangers laissaient la coque intacte avec ces commandes. Désormais, **132 dégâts** passent d’abord par les boucliers. Égide en ramène le coût à 85,8. L’esquive évite le choc et rapporte 25 points par secteur terminé. Les écarts de score incluent aussi la coque, le temps et la prime du Spectre. L’onde reste facultative grâce à la patrouille. La première victoire du jour verse 180 CR quelle que soit la route.

Braise reste le meilleur choix pour le score avec ce guidage et cette précision de tir. La [comparaison en manuel](#spectre) explique le rôle de la prime et le choix ajouté en bêta 25. Ce protocole ne mesure ni les erreurs de visée ni le temps de lecture réel.

### Mesure du HTML autonome

Chromium sans écran, WebGL 2 avec SwiftShader, même origine simulée hors ligne. Un démarrage à froid par version dans un navigateur neuf, de la navigation à la présence du bouton **Paramètres**. En **Premier vol**, fenêtre de 960 × 540, qualité **Éco**, accélération maintenue pendant 3,2 s puis 90 intervalles entre deux appels de `requestAnimationFrame` en maintenant encore les gaz.

| Version | Menu disponible | Intervalle médian | 95e centile | Taille HTML en octets |
| --- | ---: | ---: | ---: | ---: |
| 0.8 alpha 1 | 5,19 s | 87,8 ms | 95,3 ms | 8 395 876 |
| 0.9 bêta 1 | 5,57 s | 87,0 ms | 98,1 ms | 8 408 537 |

La médiane est proche, les images lentes et le démarrage ont pris un peu plus de temps sur cette passe. Aucune accélération établie. Ces chiffres incluent le coût du rendu logiciel et varient avec la charge de la machine. À compléter dans Brave avec accélération matérielle, en Auto et en Éco, sur plusieurs passages au même endroit.

## Protocole de l’alpha 8

Sur la graine **36721**, chaque coque de série part seule puis avec chacun des cinq spécialistes. Le pilote simulé utilise le guidage, maintient le laser et lance les missiles dès le verrouillage. Le choix des modules suit le même ordre de priorité pour toutes les coques. Une première série emprunte toujours la première route. La seconde privilégie le danger élevé. Les deux se terminent chez le Gardien.

Chaque ligne donne les secteurs gagnés, le temps de vol simulé, la structure restante après réparation, les secondes de surchauffe cumulées, le délai de refroidissement du premier secteur et les crédits rapportés. Les temps excluent les menus et le rendu. Le guidage empêche de déclencher la postcombustion. Pour Yuna, seule la valeur du délai est donc comparable ici.

## Résultats sur la route dangereuse

Les 72 expéditions des deux séries atteignent la victoire. Sur la route dangereuse, les temps de vol en secondes sont les suivants. Noor, Yuna et Pax obtiennent les mêmes temps que le pilote seul.

| Coque | Solo | Sol | Lio | Structure finale en solo | Avec Noor |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vanguard | 75,2 | 76,0 | 67,5 | 100 | 100 |
| Sillage | 71,1 | 71,2 | 64,1 | 90 | 98 |
| Cormoran | 80,6 | 80,1 | 71,9 | 100 | 100 |
| Orage | 76,5 | 76,2 | 72,4 | 100 | 100 |
| Rempart | 82,7 | 82,1 | 73,6 | 100 | 100 |
| Alcyon | 62,1 | 62,5 | 60,8 | 100 | 100 |

- **Noor** répare huit points sur le Sillage au dernier bilan. Les autres coques terminent déjà à leur plafond.
- **Yuna** réduit ici le délai initial de 0,5 s sur chaque coque. Avec l’Alcyon, il passe de 2,8 à 2,3 s.
- **Sol** accélère le verrouillage. Sur cette route, le gain de temps total reste inférieur à une seconde et certains vols durent un peu plus longtemps.
- **Lio** raccourcit les six vols. Sur l’Alcyon, la surchauffe cumulée passe de 16,9 à 7,6 s. Le temps total baisse de 1,3 s, les drones continuant de tirer pendant la surchauffe.
- **Pax** rapporte 1 863 CR au lieu de 1 738 CR sur la route dangereuse et 1 275 CR au lieu de 1 250 CR sur la première route. Le Gardien compte comme un secteur dangereux.

## Prochaine passe

Le guidage et le tir continu suffisent sur cette graine. Comparer plusieurs graines et une approche manuelle avant de modifier la difficulté. En priorité, regarder si la facilité d’emploi de l’Alcyon éclipse les autres coques et si les combats réduisent assez souvent la structure pour que le choix de Noor soit sensible. Tester les relances de Yuna en vol libre de toute assistance dans la Fracture.

## Contrôle en solo sur 20 graines

Lance `npm run balance:solo` pour reproduire cette série avec le même pilote, le même équipement et les mêmes priorités. Les 240 vols aboutissent à une victoire. Les deux itinéraires d’une même graine ne donnent pas les mêmes choix de rareté. Une route annoncée plus dangereuse peut ainsi aider à terminer avec davantage de structure.

| Coque | Première route, moyenne en s | Danger élevé, moyenne en s | Retours avec structure entamée, sur 40 |
| --- | ---: | ---: | ---: |
| Vanguard | 53,2 | 72,3 | 17 |
| Sillage | 49,5 | 68,9 | 32 |
| Cormoran | 56,6 | 76,0 | 0 |
| Orage | 57,1 | 76,4 | 4 |
| Rempart | 58,6 | 78,9 | 0 |
| Alcyon | 48,7 | 62,0 | 2 |

Graines utilisées avec le protocole de l’alpha 8 — 36721, 1, 7, 33, 78, 246, 404, 720, 1023, 36722, 43, 91, 144, 256, 512, 999, 4, 123, 7341 et 39120. Le simulateur court garde la graine 36721 et considère le journal de Noor déjà livré pour éviter un détour propre à ce personnage.

## Fin de la 0.4 · Vol sans guidage et progression

`npm run balance:compare` rejoue 360 sorties avec les six coques de série de la 0.4, seules puis avec chaque spécialiste. Les graines sont 36721, 1, 7, 33 et 78. Le simulateur choisit le premier module et la route dangereuse. Il maintient le laser et tire les missiles au verrouillage. Le second pilote automatisé simule une souris à 1280 × 720, ajuste le cap et les gaz dix fois par seconde et pousse au-delà de 320 m. La limite est de 90 secondes par secteur. Un abandon sur délai compte comme un secteur non terminé.

| Coque | Solo guidé, secteurs sur 25 | Solo sans guidage | Sans guidage avec Lio | Coque restaurée par Noor sans guidage, cumul | Relance solo puis Yuna en s | Dernière réaction pour Pax 1 puis 2 en s |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Vanguard | 25 | 20 | 21 | 40 | 4,93 → 4,43 | 2,55 / 2,15 |
| Sillage | 25 | 19 | 19 | 46 | 3,35 → 2,85 | 2,75 / 2,45 |
| Cormoran | 25 | 22 | 23 | 8 | 6,77 → 6,27 | 2,25 / 1,75 |
| Orage | 25 | 20 | 21 | 40 | 5,10 → 4,60 | 2,35 / 1,95 |
| Rempart | 25 | 23 | 24 | 6 | 6,68 → 6,18 | 2,05 / 1,45 |
| Alcyon | 25 | 20 | 23 | 24 | 4,37 → 3,87 | 2,45 / 2,05 |

L’Alcyon termine les 25 secteurs guidés en 330 s contre 389 s pour le Sillage. Les drones tirent même en surchauffe mais l’Alcyon ne domine pas le classement sans guidage. Noor répare surtout les coques légères, sans augmenter le nombre de secteurs terminés ici. Les combats courts ne déclenchent aucune relance après épuisement. Un essai dédié vide chaque réacteur, relâche la touche et la presse de nouveau dès que possible. Yuna fait gagner 0,50 s partout.

Les contrôles de Pax sont mesurés séparément sur les deux patrouilles de la graine 36721. Le pilote garde le nez droit et maintient la translation à droite après un délai variable par pas de 0,05 s. Même le Rempart peut réagir après une seconde. Conserver les fenêtres actuelles pour les essais humains. Une double prime de 180 CR finance un réacteur Forge. Elle représente 72 % du butin de deux patrouilles, puis 0 CR sur les sorties suivantes. Le bonus permanent de Pax demeure. Les autres missions accordent aussi une récompense unique. Les pièces de Noor et Lio restent utilisables au fil des sorties, une seconde pièce déjà possédée étant compensée en crédits.

### Cinq compétences

Calcul économique sur des extractions toujours réussies, avec des graines croissantes à partir de 1. Le pilote cherche toutes les archives ou choisit systématiquement la première route et achète les deux rangs et le premier embranchement de chaque arbre, dans l’ordre.

| Profondeur par sortie | Archives | Crédits seuls |
| --- | --- | --- |
| 1 secteur | 5 sorties, 500 CR restants | 23 sorties, 80 CR restants |
| 4 secteurs | 2 sorties, 1 695 CR restants | 5 sorties, 238 CR restants |

Les archives encouragent les détours. Le coût total des cinq déblocages par achat est de 2 250 CR. Après une découverte, le premier rang et une spécialisation coûtent 250 CR et ajoutent toujours un effet passif, par exemple +10 % de cadence avec Culasse. Les deux approches se combinent. Les mesures ne représentent ni la précision ni les préférences d’un joueur humain. Garder les montants pour cette passe et revoir l’écart en bêta avec les retours du pilote.
