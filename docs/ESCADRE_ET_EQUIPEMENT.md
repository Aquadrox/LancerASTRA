# Vol en escouade et pièces de vaisseau

L’[atelier de Khepri](#atelier-de-khepri) est jouable depuis la version 0.4.0-alpha.4. La première formation jouable réunit le pilote, Iris et le cargo de Mira.

## Escorte jouable · alpha 6

À quai et soute vide, **B → Escorter** lance une mission de 28 secondes si Mira est disponible au même endroit et si du fret reste en stock. Le guidage suit le cargo. Les pirates arrivent après 4, 11 et 18 secondes et visent Mira. Le pilote alterne au clavier avec **V** ou choisit directement un ordre à l’écran.

| Ordre | Action d’Iris |
| --- | --- |
| Protéger | Reste près du cargo et réduit les dégâts des tirs de 24 à 10 dans un rayon de 135 m. |
| Attaquer | Intercepte le pirate, double les dégâts de son arme et s’écarte de Mira. |
| Regrouper | Cesse le feu et rejoint le pilote dans la limite du couloir sécurisé. |

Le pilote et Iris coupent leur tir si un allié passe dans l’axe. L’objectif est de maintenir le cargo en vie jusqu’à l’arrivée. La suspension conserve l’ordre et la progression. En 0.5, Iris peut être accompagnée de deux renforts sur ce trajet. Hors escorte, la [carte stellaire](MONDE_OUVERT.md#vol-en-groupe) commande trois ailiers, quatre formations, la synchronisation de la vitesse et les arrivées successives à quai.

## Une place à bord · alpha 11

L’appel de Sol arrive 13 secondes après le départ. **C** ou **Envoyer Iris** détache l’ailière. Elle cesse le feu et garde ses distances avec les deux vaisseaux. Un faisceau bleu signale le transfert. Il faut cumuler quatre secondes à moins de 36 m de la capsule. Pendant ce temps, chaque salve qui touche Mira lui coûte 24 points.

Iris reprend automatiquement son ordre après la récupération ou un rappel avec **C**. Avec **Protéger**, attends « Garde du cargo » pour retrouver la réduction des dégâts. Le choix des ordres avec **V** redevient disponible dès la fin du détachement. Le rappel annule le secours pour ce trajet. Suspendre le secteur garde le temps de transfert et la position d’Iris.

## Mira et le Cormoran · alpha 5

Après une première livraison personnelle, la ligne de Mira apparaît dans le marché **B**. Le même bouton donne l’ordre, suspend le trajet ou le relance. La carte et le radar indiquent la position du cargo. Mira emprunte une voie latérale réservée et s’écarte à l’approche du pilote. Elle parcourt cette liaison en 28 secondes de simulation du secteur, puis attend un nouvel ordre à destination. Les menus, la Fracture et la fermeture du navigateur interrompent sa progression.

Changer de coque à quai depuis cette carte garde la position, les dégâts, les proportions de bouclier et de charge, le refroidissement, le signal et l’ordre en cours. La nouvelle coque reprend son équipement de l’atelier. L’expédition garde son propre choix de coque.

## Espacement et croisements · 0.9 bêta 29

Le [réglage d’écart](MONDE_OUVERT.md#espacement) multiplie la position relative visée par 0,78, 1 ou 1,55. Les ailiers rejoignent leurs cibles avec leurs limites de vitesse habituelles. Les corrections face aux mobiles augmentent avec la proximité prévue sur la demi-seconde suivante. Au contact, la séparation amortit la vitesse de rapprochement relative. Le pilote garde sa trajectoire hors contact. Les quatre cargos suivent une boucle commune calée sur l’horloge sauvegardée. La simulation, les modèles et le radar partagent les mêmes coordonnées.

Les [mesures en slalom](EQUILIBRAGE.md#espacement) concernent le vol libre. Les pistes ci-dessous sur le menu radial et la succession du meneur restent des propositions.

## Premier essai en escouade

Les paragraphes suivants décrivent la cible des prochains essais.

Le pilote quitte Khepri avec un ailier et escorte un cargo jusqu’à Nacre. Il peut piloter librement et confier la tenue de la formation à l’IA. L’ailier annonce un obstacle, rompt sa position pour l’éviter et rejoint automatiquement sa place. L’escorte est réussie quand le cargo arrive, même si les ailiers ont dû s’écarter.

### Commandes du pilote

Un seul menu radial donne accès à trois ordres. **Regrouper** rappelle les ailiers, **Protéger** désigne le contact allié sélectionné et **Attaquer** désigne la cible hostile. Une pression courte rappelle le groupe. Prévoir un raccourci réaffectable et un équivalent à la souris. Indiquer l’ordre actuel, les ailiers en difficulté et la raison d’une séparation sur le radar.

| Formation | Usage | Comportement |
| --- | --- | --- |
| Automatique, par défaut | Vol courant | Adapter l’espacement à la vitesse et basculer en file si le passage se resserre |
| File | Champ d’astéroïdes ou approche du quai | Suivre les positions précédentes du meneur avec un intervalle de freinage |
| V | Transit à découvert | Occuper des places décalées en arrière sur les deux flancs |
| Escorte | Protection d’un cargo | Se répartir autour du bâtiment protégé et garder son couloir de freinage libre |

Le joueur peut imposer une formation. La sécurité reste prioritaire. L’interface montre la formation demandée et une indication temporaire si l’IA doit la rompre.

### Pilotage des alliés et collisions

1. Attribuer une place stable par ailier dans le repère du meneur. Utiliser une orientation lissée pour éviter qu’un roulis rapide ne fasse traverser l’escouade aux ailiers. Espacer les places selon le gabarit et le temps de freinage de chaque coque.
2. Prévoir les trajectoires proches en tenant compte des vitesses relatives, de la taille des coques et des obstacles fixes. Ralentir ou dévier avant le contact. Donner priorité au vaisseau amarré, puis au cargo qui manœuvre. Utiliser un ordre stable entre ailiers pour éviter que les deux se déportent du même côté.
3. En cas de risque, interrompre l’attaque et la tenue de formation. Couper la postcombustion, espacer le groupe et éviter les tirs si un allié traverse la ligne de feu. En dernier recours, résoudre le contact par séparation des coques et amortissement de la vitesse de rapprochement. Tester d’abord sans dégâts entre alliés.
4. Si le meneur dépasse la vitesse de l’ailier le plus lent, signaler le retard. Proposer de synchroniser les vitesses. Un retardataire rejoint la formation par ses propres moyens, sans téléportation visible. À l’arrivée, réserver un seul couloir d’amarrage à la fois et placer les autres vaisseaux en attente.
5. Sauvegarder le meneur, la cible, les places, les vitesses et les ordres. Recalculer les manœuvres d’évitement après reprise. Si le meneur est détruit, conserver le dernier ordre défensif et désigner un remplaçant.

**Validation** — Tester avec un, puis trois ailiers de vitesses différentes. Freinage brutal, demi-tour en poussée, croisement, slalom, rupture de formation, amarrage simultané et reprise d’une escorte. Vérifier l’absence de chevauchement durable, d’oscillation et de tir à travers un allié. Mesurer le coût des recherches de voisins avant d’augmenter les effectifs.

## Atelier de Khepri

Au hangar d’expédition, ouvre **Atelier** ou passe par **Changer de vaisseau → Atelier**. Chaque coque conserve un réacteur, un laser et un canon. Dans **Mes montages**, A et B mémorisent les pièces installées pour chaque coque. Le rappel contrôle les trois pièces ensemble et ne touche ni aux crédits ni aux autres coques. Le remplacement d’un montage enregistré demande confirmation. La coche désigne la coque qui partira en expédition. Modifier le Sillage pendant que le Vanguard est sélectionné prépare le Sillage pour plus tard.

### Réacteurs

Les écarts s’appliquent au réacteur de série avant les talents du pilote. La réserve et la consommation déterminent la durée d’une poussée continue. Le refroidissement commence à l’épuisement. Pour repartir, attendre au moins 25 % de réserve et appuyer de nouveau.

| Modèle | Coque | Prix | Masse | Puissance | Réserve | Recharge par seconde | Vitesse de poussée | Refroidissement |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Atlas M | Vanguard | Série | 22 t | 90 MW | 100 | 13 | 205 m/s | 3 s |
| Atlas M | Cormoran | Série | 22 t | 90 MW | 152 | 12 | 180 m/s | 3,6 s |
| Atlas M | Orage | Série | 22 t | 90 MW | 112 | 14 | 196 m/s | 3,1 s |
| Atlas M | Rempart | Série | 22 t | 90 MW | 138 | 12 | 163 m/s | 3,8 s |
| Atlas M | Alcyon | Série | 22 t | 90 MW | 94 | 15 | 202 m/s | 2,8 s |
| Horizon M | Toutes sauf Sillage | 120 CR | 25 t | 110 MW | +38 | +2 | −10 m/s | +0,3 s |
| Forge M | Toutes sauf Sillage | 180 CR | 28 t | 138 MW | −15 | +4 | +20 m/s | +0,2 s |
| Pulse S | Sillage | Série | 14 t | 82 MW | 78 | 17 | 260 m/s | 2,2 s |
| Éclair S | Sillage | 105 CR | 16 t | 92 MW | −10 | +5 | +36 m/s | −0,2 s |
| Relais S | Sillage | 145 CR | 19 t | 112 MW | +16 | −2 | −15 m/s | +0,1 s |

### Armes

Les supports moyens du Vanguard, de l’Orage et du Rempart acceptent également les armes légères. Le canon de siège est la seule arme de cette version qui exige un support moyen. Les dégâts et la chauffe correspondent à une salve complète avant bonus. Les kW représentent le besoin de refroidissement du montage.

| Modèle | Prix | Masse | Puissance | Dissipation | Dégâts | Vitesse du tir | Chauffe |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Laser double | Série | 10 t | 40 MW | 28 kW | 14 | 940 m/s | 5,7 % |
| Prisme | 70 CR | 8 t | 30 MW | 20 kW | 12 | 1 180 m/s | 3,7 % |
| Rubis | 115 CR | 14 t | 65 MW | 45 kW | 20 | 800 m/s | 8,6 % |
| Canon lourd | Série | 14 t | 38 MW | 24 kW | 23 | 525 m/s | 13 % |
| Canon ionique | 90 CR | 12 t | 50 MW | 31 kW | 19 | 795 m/s | 10 % |
| Canon de siège | 155 CR | 25 t | 76 MW | 46 kW | 64 | 470 m/s | 28 % |

### Compatibilité et stock

- Le Rempart accepte 85 t et dissipe 106 kW. L’Alcyon accepte 58 t et dissipe 78 kW. Les deux utilisent un réacteur M. Les supports légers de l’Alcyon interdisent le canon de siège.
- L’Orage accepte 72 t, dissipe 94 kW et dispose de supports moyens. Avec le laser double et le canon de siège, il faut 116 MW. Le Forge M suffit.
- Le Vanguard accepte 66 t de pièces et dissipe 84 kW. Le Sillage accepte 44 t et dissipe 70 kW. Le Cormoran accepte 76 t et dissipe 80 kW. Malgré son connecteur M, le cargo possède des supports d’armes légers qui excluent le canon de siège. L’atelier additionne les besoins des deux armes même si le pilote alterne les tirs. Un changement de réacteur doit aussi alimenter les armes déjà montées.
- **Vanguard de siège** — Monte le Prisme offert, puis l’Horizon M et le canon de siège. Le montage coûte 275 CR et utilise 106 MW sur 110, 58 t sur 66 et 66 kW sur 84. Remonter le laser double exigerait 116 MW. Le Forge M le permet.
- **Sillage d’interception** — Le Prisme et le canon ionique consomment 80 MW. Le Pulse S suffit. L’Éclair S porte la poussée à 296 m/s et réduit l’autonomie à 1,89 s.
- Un Prisme est offert par profil. Les pièces démontées reviennent au stock commun. Un second vaisseau peut recevoir un autre exemplaire après achat. Comparer ou tenter un montage refusé ne coûte rien. Les crédits, les quantités et les configurations sont enregistrés ensemble.
- Le vol en cours garde les références enregistrées au départ. Une ancienne partie reprend avec les pièces de série. Les équipements du hangar survivent à la destruction, contrairement aux modules de la Fracture.

### À prévoir

Réserver les torpilles lourdes aux coques munies d’une soute d’armement. Les licences de faction pourront autoriser un achat tout en conservant les contraintes de montage. Étendre le stock aux ailiers pour empêcher le partage simultané d’une même pièce.
