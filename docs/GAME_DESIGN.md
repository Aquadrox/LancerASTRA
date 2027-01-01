# LancerASTRA — Document de conception 1.0

## Promesse

Un pilote indépendant rentre à sa station avec 28 % de coque et un canon légendaire en soute. Son radar révèle une épave ancestrale juste avant le saut de retour. Le risque en vaut-il la peine ?

La Fracture déstabilise les systèmes stellaires. Le pilote explore ses origines en choisissant ses alliances et l'usage des technologies interdites. Les cinq piliers sont le plaisir du pilotage, l'exploration, la personnalisation, le risque et la progression permanente.

Le [pilotage à la souris de Freelancer](https://www.gamespot.com/reviews/freelancer-review/1900-2912041/), son commerce, ses routes rapides et la liberté de choisir ses contrats inspirent la prise en main. L'univers, les silhouettes, les noms et les ressources visuelles de LancerASTRA sont originaux.

## Premier vol à Khepri

Au menu, la coque choisie évolue en orbite. Le premier vol utilise le chasseur AX-01 Vanguard. Décoller près de la station, franchir les balises dans l'ordre en évitant les astéroïdes, atteindre le point d'observation et revenir s'amarrer. Le vol reste libre, y compris entre deux objectifs. La caméra suit le chasseur. Réticule, vitesse, radar, distance, bouclier, coque et énergie restent lisibles. Un voyant de proximité prévient des collisions.

Souris pour orienter le nez, Z/S pour les gaz, Q/D pour le déplacement latéral, A/E pour le roulis, Maj pour la postcombustion, Ctrl pour la dérive, F pour l'amarrage, Échap pour la pause. Réglages AZERTY et QWERTY, touches personnalisables. La v0.1 est consacrée au vol.

## Défense de Khepri · v0.2

Le pilote peut choisir un vol souple ou direct. La postcombustion utilise une réserve indépendante des armes. Le profil de propulsion définit la capacité, la consommation par seconde, la récupération par seconde, le délai de refroidissement, le seuil de réarmement et la vitesse maximale. Le Vanguard dispose de 100 unités, en dépense 31 par seconde et en regagne 13 par seconde. L'épuisement bloque la recharge pendant 3 secondes. Une fois 25 % de la réserve récupérée, un nouvel appui permet de repartir. L'appui continu ne réarme jamais le propulseur.

Les missions indépendantes utilisent le profil de base du Vanguard. Les expéditions appliquent leurs propres améliorations au début de chaque secteur.

La défense du secteur commence par trois intercepteurs mobiles. La cible prioritaire peut être suivie automatiquement ou visée manuellement. Le laser et le canon partagent leur chaleur. Le missile requiert un verrouillage. Après destruction des trois chasseurs, le Briseur lance des salves en éventail précédées d'une alerte. La récupération du noyau confirme la victoire. Les cellules de réparation sont consommées pendant la sortie.

## Combat rapproché · v0.3.1

La position de la cible dans le repère du Vanguard détermine son angle, y compris si elle est encore entre le chasseur et la caméra. Le tir manuel part du viseur et la poursuite utilise l’axe du vaisseau. Le viseur et les canons partagent le même calcul d’interception à vitesse constante. Un changement de trajectoire de l’adversaire peut encore faire manquer le tir.

Les arcs de poussée et de chauffe suivent le viseur. La commande de virage garde toute son amplitude aux bords de l’écran. Les sons originaux de moteur, postcombustion, laser, canon, missile, impact, explosion et bouton ont été générés avec Sound, découpés, normalisés et mixés pour le jeu. Le moteur tourne en boucle avec un fondu croisé. Web Audio ajuste hauteur, volume et panoramique en temps réel.

## La Fracture · v0.3

L'expédition actuelle enchaîne cinq secteurs de combat dans une zone dégagée de la ceinture. La graine détermine les itinéraires, l'orientation du ciel, les anomalies, les formations et les tirages de modules. Deux routes à chaque étape mènent à un secteur final commun. Les crédits d'une patrouille progressent de 100 à 300 avant les 500 du Gardien. Une route dangereuse rapporte 65 % de plus et améliore le prochain tirage. Le pilote choisit parmi trois modules distincts à chaque niveau, sans doublons parmi les modules installés.

| Modules associés | Synergie |
| --- | --- |
| Arc électrique et Surcharge | Une deuxième cible reçoit 40 % des dégâts du tir |
| Essaim médical et Barrière | Chaque destruction restaure 6 points de coque |
| Cryocircuit et Accumulateur | Le refroidissement de la postcombustion dure deux fois moins longtemps |
| Ogives et Blindage | Deux missiles supplémentaires par saut, capacité de huit, ou quatorze sur l’Orage, avant talents |

Les six raretés modulent la puissance. Un module légendaire restaure en plus 4 points de coque par destruction. Un module ancestral ajoute 30 % de dégâts aux armes principales et 40 % de chaleur.

## Talents du pilote · v0.4.0-alpha.1

Chaque arbre a un talent de base à quatre rangs, deux spécialisations cumulables et une compétence active. Les rangs coûtent 100, 200, 300 puis 400 CR. Chaque spécialisation coûte 150 CR dès le rang 1. Le rang 2 et l’une des spécialisations débloquent la compétence, soit 450 CR en partant de zéro. Les trois premiers arbres reprennent les rangs déjà achetés. Les talents s’appliquent aux expéditions uniquement.

| Arbre | Effet par rang | Spécialisations | Compétence active |
| --- | --- | --- | --- |
| Artilleur | Optique · +5 % aux dégâts des armes principales | Culasse, Charges | Rupture · +60 % aux dégâts des armes principales pendant 4 s |
| Ingénieur | Plaques · −4 % de dégâts subis | Flux, Soudure | Nanoréparation · +30 de coque et +25 de bouclier |
| As du pilotage | Radiateur · −0,4 s de refroidissement | Réservoir, Esquive | Déphasage · immunité aux tirs pendant 3 s, collisions toujours dangereuses |
| Stratège | Ciblage · +10 % de vitesse de verrouillage | Arsenal, Diversion | Brouillage · dissipe les projectiles hostiles et retarde le prochain tir des ennemis présents de 4 s |
| Explorateur | Prospection · +5 % de crédits par secteur | Aimant, Assurance | Siphon · +45 de bouclier et deux missiles |

Tant qu’il reste des compétences inconnues, la première patrouille puis une route par étape jusqu’au quatrième secteur proposent une archive. Un tirage séparé dépend de la graine, écarte les compétences maîtrisées ou déjà en soute et préserve les formations et les modules. Le signal violet apparaît après le combat. Le guidage mène à l’archive puis au noyau. La commande de changement de cible permet de sauter le détour.

L’extraction ou la victoire débloque définitivement les compétences rapportées, même sans les prérequis de l’arbre. Une défaite ou un abandon fait perdre les archives en soute et laisse 20 % des crédits, ou 35 % avec Assurance. Le pilote choisit à quai une compétence utilisable une fois par secteur en combat. La sauvegarde conserve la charge dépensée et la durée restante des effets.

<a id="blocus"></a>

## Le blocus d’Oris · 0.9 bêta 28

L’appel utilise la commande de compétence, **C** par défaut. Il reste disponible à 240 m ou moins de Tessa, avec au moins 26 s sur les 48 s du voyage, hors suspension du convoi et hors escorte. La fenêtre de réponse et le chrono de combat sont indépendants. Seul un transport menacé pendant un blocus hostile ouvre le choix. Le sauf-conduit, la trêve et le brouillage déjà engagé excluent l’interception.

| Décision | Effet sur le convoi | Conséquence politique |
|---|---|---|
| Fermer l’appel | La traversée continue, on peut rappeler dans la fenêtre | Aucun changement immédiat |
| Brouiller | 8 s cumulées à 155 m ou moins avant le portail garantissent 90 CR à l’arrivée | Aucune variation de réputation |
| Éliminer la patrouille avant 26 s | Passage assuré pour ce convoi, 120 CR à Nacre | Veilleurs +1, Déliés −1 |
| Dépassement, destruction ou abandon | Saisie immédiate des six minerais, aucun paiement | Déliés −1 et défense d’Oris −1 |

La prévision et le bilan appliquent les mêmes bornes de réputation, de −2 à 10. La prime remplace le tarif initial de 60 CR. La livraison effective alimente Nacre et renforce Oris d’un point. Une victoire protège uniquement ce départ. Le cycle de guerre continue.

L’interception occupe la place d’un combat suspendu. Si une expédition l’utilise, l’appel explique le verrou et laisse le brouillage accessible. Le combat reprend la coque choisie et son équipement dans une scène distincte. Le cargo y matérialise la traversée, sans simulation de ses dégâts. L’horloge commerciale et le secteur sont conservés au départ. La coque du secteur, le fret personnel, la formation et la destination sont restaurés au retour. La suspension garde le chrono et les adversaires. Aucune récompense de la Fracture ne se cumule avec la livraison.

<a id="secteurs"></a>

## Le prix du saut · 0.9 bêta 27

Sur les cinq sauts de la Fracture, **Menace** sert à comparer les routes. La jauge part de 1 et plafonne à 5. Chaque facteur suivant ajoute un cran.

- Le pilote entre dans le troisième secteur ou un secteur plus profond.
- Un boss attend à la fin de la vague.
- Un élite participe à l’attaque. Le Spectre ajoute encore un cran.
- Le pilote appelle Manta.
- La coque est à 35 % ou moins.

Nadir et son drone ajoutent deux crans. Le Gardien ajoute deux crans en plus du cran de boss. La jauge ne prédit pas les chances de survie. La technologie agit sur la jauge lorsqu’elle fait apparaître le Spectre. Les modules, le pilotage, les anomalies et les réserves de missiles restent à apprécier.

**En cas de destruction** indique la différence entre les crédits d’une extraction immédiate et l’indemnité en cas de perte au prochain saut. La valeur assurée correspond à 20 % de la soute, ou 35 % avec le talent, arrondis vers le bas. Le sauvetage d’épave et le colis de Pax restent hors assurance. Les archives et les récompenses de Noor sont indiquées séparément. Aucun crédit déjà à quai n’est débité.

Le Gardien annonce son éventail de cinq tirs et passe à neuf tirs en croix à mi-coque. La barre se vide durant les 1,2 dernières secondes de préparation. En dessous d’environ 183 m, l’angle entre les projectiles augmente pour limiter les impacts simultanés. À moins de 30 m, l’ouverture cesse de grandir. La puissance, le rythme des salves et la résistance du Gardien restent identiques.

Le bilan surligne le secteur où la coque a encaissé le plus de dégâts, avant toute réparation. Les cellules, soins en combat et réparations de fin de secteur ne comptent que pour les points réellement récupérés. Les boucliers et la coque restante lors d’un abandon ne comptent pas dans les pertes. La durée inclut la récupération du noyau. Pour un combat commencé sur une ancienne version, les données manquantes portent un tiret. Le défi quotidien, les mandats et le Zénith gardent leurs bilans dédiés.

<a id="poursuite"></a>

## Reprise en main · 0.9 bêta 26

Trois passages de dix secondes commencent au premier tir. Le Vanguard de prêt et l’intercepteur repartent du même point à chaque essai. Si le pilote reste immobile, la cible le dépasse par la droite puis coupe derrière lui. Elle ne tire pas et résiste à tous les impacts. Elle laisse un sillage ionique, coupé en caméra stable. Le laser double conserve sa chauffe normale. Missiles, changement d’arme et compétence restent indisponibles.

Le repère orange doublé autour du viseur signale une cible à plus de 90° dans tous les combats. Pendant **Avec conseils**, le jeu suggère la poursuite au-delà de 36°, attend que le nez revienne à 10° ou moins puis invite à recentrer la souris et à reprendre la main. Le texte suit la touche du pilote et le réglage **Une pression**. Les deux autres passages restent libres.

Chaque projectile compte dans le mode choisi au départ du coup. Le chrono coupe les tirs à dix secondes puis laisse les derniers projectiles finir leur course. **Reprise réussie** exige qu’un projectile tiré en manuel après la désactivation de la poursuite touche sa cible. Le bilan soustrait les pourcentages arrondis des passages 1 et 3 en manuel, uniquement si le pilote a tiré dans ce mode aux deux passages. Un passage rejoué remplace son score. Une nouvelle série ou la sortie efface le bilan. Aucun coût, gain ou changement du vol sauvegardé.

<a id="spectre"></a>

## L’appel du Spectre · 0.9 bêta 25

Le Spectre remplace le premier intercepteur en patrouille ou le Lynx sur la route dangereuse. Son laser revient après 2,9 secondes contre 4,5 pour le Lynx. La charge reste de 1,35 seconde. Le son de la charge et de la décharge suit la position de l’émetteur par rapport au pilote, y compris quand il change de cible ou effectue un roulis. La direction stéréo reste limitée à 75 % de chaque côté. Les alertes visuelles restent actives en mode muet.

Au second saut du défi, **Attirer le Spectre** permet de choisir cet adversaire sous le seuil de corruption. Les deux cartes incluent immédiatement les 75 points. **Couper le signal** rend les routes initiales. Si un changement de technologie atteint le seuil de trois, l’appel volontaire disparaît. Le Spectre devient obligatoire tant que le seuil est atteint. Une seule prime entre dans la valeur de la route, acquise à la récupération du noyau. Les expéditions ordinaires conservent leurs règles.

Le bilan compte les projectiles des armes principales selon le mode au départ de chaque tir. Une salve double compte deux tirs. Un impact direct vaut une touche, même si l’arc électrique atteint une deuxième cible. Les missiles restent hors du calcul. Le tiret signale un mode inutilisé. La perte cumulée de bouclier et de coque tient compte des résistances, collisions et ondes. Les réparations et la régénération ne la réduisent pas. Le bilan arrondit le total à l’unité.

**Rejouer ce défi** redémarre avec le Vanguard de série et la même date UTC. Les modules, les routes et les technologies restent au choix du pilote. Seule la tentative précédente accompagne la relance, y compris après suspension. Le retour au hangar laisse le record et les crédits acquis. Les anciens vols dépourvus de compteurs gardent leur bilan classique. Les statistiques ne modifient ni le score ni le versement unique de 180 CR par date.

<a id="siphon"></a>

## Siphon sous le feu · 0.9 bêta 24

Le Siphon de l’Explorateur recharge les réserves immédiatement avec **C**, une fois par secteur. L’[affichage au viseur](siphon-viseur.jpg) indique les gains réels. Le son de recharge suit le volume des alertes.

| Choix | Bouclier | Missiles | Quand le choisir |
| --- | ---: | ---: | --- |
| Siphon | +45 | +2 | Quand les deux réserves baissent |
| Condensateur | +85 | 0 | Pour encaisser une attaque sans devoir viser |
| Réarmement | 0 | +4 | Pour prolonger le tir de missiles |

Le bouclier respecte la capacité de la coque. La réserve de missiles tient compte du chargeur, d’Arsenal et de Double charge. L’activation conserve le délai de tir. Si aucune des réserves visées ne peut augmenter, la charge reste disponible. Une recharge même partielle consomme la charge entière.

Une archive extraite ou **Prospection au rang 2** avec **Aimant** ou **Assurance** débloque le Siphon. Un point de 150 CR permet ensuite d’alterner gratuitement entre les trois choix au hangar. Les quatre autres branches conservent leurs points. La variante choisie au départ reste la même entre deux secteurs et après suspension. Les anciens vols utilisent le Siphon classique. Le défi quotidien reste sans maîtrise.

**Exercice de dix secondes** — Le Vanguard démarre à 220 m, avec 100 de coque, 15 de bouclier et aucun missile. Le clic gauche lance le chronomètre. Les canons et la recharge passive sont coupés. Après une seconde, la tourelle commence à viser. Elle tente quatre tirs. Un clic droit lance un missile après verrouillage. L’alerte tient compte de la distance et du délai restant pour signaler quand riposter. Si le missile atteint la tourelle pendant la visée, le rayon est annulé. Un impact tardif peut écourter le rayon sans effacer les dégâts déjà reçus.

Cette interruption est propre à la tourelle d’exercice. Les missiles gardent leurs dégâts habituels en expédition. Le bilan distingue les rayons coupés, esquivés et encaissés. Les résultats disparaissent à la sortie.

<a id="brouillage"></a>

## Brouillage de Manta · 0.9 bêta 23

Le Stratège choisit quand déclencher **C** une fois par secteur. Les couleurs du [comparateur](jam-choix.jpg) distinguent les interceptions en rose et le délai supplémentaire en jaune. Le point rose indique une intervention instantanée. Le temps restant apparaît au-dessus du viseur.

| Variante | Projectiles ennemis | Lasers et visée de Manta | Délai ajouté au prochain tir |
| --- | --- | --- | ---: |
| Brouillage | Dissipe ceux déjà en vol | Interrompus | 4 s |
| Onde de purge | Dissipe aussi les nouveaux pendant 6 s | Inchangés | 0 s |
| Silence radio | Continuent leur trajectoire | Interrompus | 8 s |

Le délai s’applique aux ennemis présents. Les renforts qui arrivent ensuite gardent leur cadence. Les tirs du pilote et de ses drones restent actifs. Le décompte ne protège ni des collisions ni d’une nouvelle phase de boss.

Une archive extraite ou **Ciblage rang 2** avec **Arsenal** ou **Diversion** débloque Brouillage. Après cet apprentissage, un point de 150 CR donne accès aux deux spécialisations. Revenir à la version classique conserve le point. La variante est fixée au départ de l’expédition. La reprise conserve le temps restant et les tirs. Les vols plus anciens utilisent la version classique et le défi quotidien reste indépendant.

Dans l’exercice, Manta reste à son emplacement initial et tire cinq projectiles sur une ligne inclinée à chaque salve. Les traits jaunes annoncent la visée pendant 1,6 s. Le Vanguard démarre à 325 m avec 100 de coque et 60 de bouclier. Les armes du pilote et la recharge passive sont désactivées. Le [bilan](jam-bilan.jpg) place chaque départ de salve sur une échelle de quinze secondes. Le compteur de tirs dissipés inclut ceux qui seraient passés à côté. Les résultats sont effacés à la sortie de l’exercice.

<a id="nanoreparation"></a>

## Nanoréparation · 0.9 bêta 22

**Choix en expédition** — Garder la réparation classique pour remonter deux jauges à la fois, souder une coque en danger ou anticiper les dégâts d’un combat prolongé. La touche **C** déclenche la compétence une fois par secteur.

| Choix | Coque | Bouclier | Délai |
| --- | ---: | ---: | --- |
| Nanoréparation | +30 | +25 | Immédiat |
| Soudure express | +60 | 0 | Immédiat |
| Régénération | +42 | +30 | Six impulsions de +7 et +5, une par seconde |

Les deux jauges sont plafonnées. Une impulsion qui dépasse le maximum ne crée aucune réserve. Un anneau turquoise parcourt la coque à chaque intervention. Pendant la régénération, l’arc supérieur du viseur indique le temps restant. Les tirs ne coupent pas les soins. Une destruction ou un saut avant la fin annule les impulsions restantes. Le bonus de fin de combat de Soudure reste indépendant.

**Maîtrise** — Apprends Nanoréparation via une archive ou avec Plaques au rang 2 et Flux ou Soudure. Un point de 150 CR débloque les deux variantes. Revenir à Nanoréparation met ce point en réserve dans la branche Ingénieur. Les autres maîtrises restent intactes. L’expédition mémorise la variante au départ et la reprise conserve le délai jusqu’à la prochaine impulsion. Les anciens vols gardent la version classique. Le défi quotidien reste sans maîtrise.

**Exercice gratuit** — Un Vanguard de série avec 40 de coque et 15 de bouclier affronte quatre rayons annoncés en neuf secondes. Les armes et la régénération passive sont coupées. Le clic gauche démarre les tirs et le pilote choisit quand presser **C**. Les commandes de déplacement restent disponibles. Le bilan affiche les gains réels, les impacts et les jauges finales. Une destruction conserve le dernier essai complet. Quitter l’exercice efface ses scores et restitue la sélection précédente.

<a id="dephasage"></a>

## Déphasage et esquive laser · 0.9 bêta 21

**À bord** — Déphasage laisse passer les tirs ennemis et les rayons, une fois par secteur avec **C**. Les collisions restent dangereuses. L’arc supérieur du viseur et le champ lumineux autour du vaisseau suivent la durée de protection. Pendant la charge d’un laser, l’alerte garde le compte à rebours et change de couleur si la protection est active.

| Choix | Protection | Effet en expédition |
| --- | ---: | --- |
| Déphasage | 3 s | Armes disponibles, aucun point de maîtrise requis. |
| Réfraction | 1,5 s | Rend immédiatement 30 points de bouclier au maximum, dans la limite de la coque équipée. Les armes restent actives. |
| Évanescence | 5 s | Suspend les nouveaux tirs, les missiles et l’appui des drones. Les projectiles déjà partis poursuivent leur trajectoire. L’arme refroidit et il faut de nouveau verrouiller la cible à la sortie. |

**Au hangar** — Apprendre Déphasage par une archive ou avec Radiateur au rang 2 et un embranchement. Les 150 CR du premier choix spécialisé paient un point commun aux deux variantes de Déphasage. Revenir au classique garde ce point en réserve. Le point de Rupture reste indépendant. L’expédition conserve la sélection de départ et une reprise conserve le temps restant, sans nouvelle recharge de bouclier. Les anciens vols utilisent le Déphasage de 3 s. Le défi quotidien reste sans maîtrise.

**Exercice gratuit** — Depuis le hangar, le comparateur ou le bouclier du menu avec une expédition suspendue, piloter un Vanguard de série équipé de 60 points de bouclier sans régénération. Les armes sont neutralisées pour les trois essais. Le clic gauche lance quatre rayons sur neuf secondes. Chaque alerte fixe le point visé avant la décharge. Le pilote peut quitter la ligne de tir, déclencher sa protection une seule fois, ou combiner les deux. **Échap** met en pause. Les touches affichées suivent les réglages.

**Lecture du bilan** — Un rayon sans contact est esquivé. Si la protection annule tous les contacts du rayon, il est traversé. Dès qu’une partie du rayon cause des dégâts, le pilote est touché, même si le bouclier encaisse tout. Les dégâts annulés et la recharge du bouclier figurent séparément. Seul le dernier essai complet de chaque variante reste en mémoire jusqu’à la sortie. Aucun gain, aucun achat et aucune sauvegarde pendant l’exercice.

<a id="stand"></a>

## Stand de tir · 0.9 bêta 20

**But du pilote** — Essayer gratuitement les trois versions de Rupture pour choisir entre une forte salve initiale et un tir prolongé. Le stand est accessible au hangar et dans le comparateur d’Artilleur, même sans compétence apprise. Si une expédition occupe l’emplacement, le viseur du menu principal donne le même accès.

**Départ libre** — Chaque manche prête un Vanguard de série face à une balise à 325 m. Le pilote peut se déplacer, viser et changer d’arme avant de tirer. Le premier tir active la variante et lance le chronomètre. La balise décrit alors un huit, tourne face au pilote et clignote à chaque impact. La poursuite, la visée manuelle et la surchauffe fonctionnent comme en combat. La balise ne riposte pas. Aucun missile, changement d’arme ni seconde activation pendant la mesure.

**Bilan** — Après dix secondes, le tir cesse. Les projectiles déjà en vol peuvent encore toucher. Chaque carte montre les dégâts à 2,5 s, le total, les impacts rapportés aux projectiles tirés et la courbe de chauffe. La ligne pointillée marque 100 %. Choisir une carte relance l’exercice. Seul le dernier essai terminé par couple arme et variante reste disponible dans le stand. Une interruption laisse le score précédent intact.

**Retour** — Le simulateur ne distribue aucun butin et ne sauvegarde aucun résultat. La pause permet de reprendre, de recommencer ou de quitter. Le retour rétablit l’écran de départ, y compris la graine et la sélection du comparateur. Une expédition suspendue conserve son instantané.

<a id="maitrise"></a>

## Maîtrise de Rupture · 0.9 bêta 19

L’Artilleur peut comparer trois configurations sur la même échelle de six secondes. La largeur du tracé représente la durée, sa hauteur le bonus de dégâts. La coche distingue le choix enregistré de la carte en cours de consultation. Le solde change uniquement après confirmation de l’achat.

| Choix | Dégâts par projectile | Durée | Chaleur générée par tir | Situation favorable |
| --- | ---: | ---: | ---: | --- |
| Rupture | +60 % | 4 s | Inchangée | Tir polyvalent |
| Percée | +120 % | 2,5 s | +30 % | Viseur aligné et arme froide |
| Tir soutenu | +40 % | 6 s | −40 % | Poursuite prolongée ou arme chaude |

**Accès.** Une archive de Rupture ou Optique au rang 2 avec Culasse ou Charges donne la version classique. Le premier choix de variante coûte 150 CR et équipe la compétence. Le point est permanent et propre à Rupture. On peut le laisser libre ou le déplacer sans frais. Libérer le point conserve l’achat et équipe la version classique. Équiper une autre compétence conserve la répartition.

**En combat.** Le laser et le canon reçoivent les multiplicateurs de dégâts et de chauffe à l’émission du projectile. Le changement d’arme conserve le temps restant. Les missiles et les drones gardent leurs valeurs. L’activation ne dissipe ni la chaleur accumulée ni une surchauffe. L’arc supérieur du viseur se vide et les tirs prennent la couleur de la variante. La pause détaille l’effet actif. La commande par défaut est **C** et suit les réglages du pilote.

**Sauvegarde.** Chaque nouveau départ avec profil conserve la compétence et sa variante pour tous les sauts. L’activation déclenche une sauvegarde de combat. La reprise conserve le temps restant et la charge déjà utilisée. Les parcours antérieurs à la bêta 19 gardent les effets classiques. Le défi du jour reste sans compétence.

## Chantier de Khepri · v0.4.0-alpha.2

Le pilote peut inspecter six coques en 3D et les comparer avec ses talents actuels. Changer de vaisseau est gratuit. Le choix reste fixe entre le départ et le bilan de l’expédition. Les vols sauvegardés avant ce changement restent à bord du Vanguard. Les six coques disposent de 100 points de structure et des mêmes armes principales de série.

| Valeur de base | AX-01 Vanguard | VX-02 Sillage | CT-03 Cormoran | BM-04 Orage | FR-05 Rempart | PD-06 Alcyon |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vitesse normale | 110 m/s | 145 m/s | 94 m/s | 102 m/s | 88 m/s | 106 m/s |
| Accélération de la manette | 78 m/s² | 109 m/s² | 64 m/s² | 69 m/s² | 58 m/s² | 72 m/s² |
| Virage maximal | 104 °/s | 136 °/s | 81 °/s | 89 °/s | 72 °/s | 94 °/s |
| Translation | 56 m/s | 74 m/s | 40 m/s | 46 m/s | 34 m/s | 51 m/s |
| Bouclier | 100 pts | 70 pts | 145 pts | 115 pts | 170 pts | 85 pts |
| Vitesse en postcombustion | 205 m/s | 260 m/s | 180 m/s | 196 m/s | 163 m/s | 202 m/s |
| Réserve | 100 | 78 | 152 | 112 | 138 | 94 |
| Consommation par seconde | 31 | 36 | 34 | 36 | 38 | 32 |
| Recharge par seconde | 13 | 17 | 12 | 14 | 12 | 15 |
| Refroidissement après épuisement | 3 s | 2,2 s | 3,6 s | 3,1 s | 3,8 s | 2,8 s |
| Soute | 12 | 8 | 24 | 10 | 16 | 14 |
| Missiles au départ | 6 | 6 | 6 | 12 | 6 | 6 |

En expédition, le clic droit lance jusqu’à trois missiles guidés avec l’Orage. Le tir consomme uniquement les missiles restants et impose 2,45 secondes avant la salve suivante. Les autres coques lancent un missile à la fois.

Dans la Fracture, le Rempart réduit de 40 % les dégâts des projectiles et rayons reçus à 60° ou moins de son axe avant. Le bonus protège uniquement la part encaissée par le bouclier. Il ne couvre ni les collisions ni les dégâts transmis à la structure.

Les deux drones de l’Alcyon tirent en alternance dès que le pilote tire sur une cible sélectionnée à moins de 420 m. Ils vérifient la ligne de tir et anticipent la trajectoire de la cible, même hors de l’axe du vaisseau. Ils infligent 9 points par tir avec un délai commun de 0,36 s. La surchauffe du laser ne coupe pas leur soutien. Les drones restent solidaires du vaisseau et ne reçoivent pas d’ordres individuels.

Les réacteurs exigent 25 % de réserve et un nouvel appui après épuisement. Les soins, la régénération et les compétences respectent le plafond de bouclier de chaque coque. Le HUD exprime la charge en pourcentage de ce plafond.

<a id="nadir"></a>

## La balise de Nadir · 0.9 bêta 18

Sur une patrouille des trois premiers sauts, le pilote peut demander un duel en activant **Défier Nadir** avant le départ. Le choix reste réversible sur la carte. Cliquer sur l’autre route ne déclenche pas Nadir. L’engagement est définitif au saut et limite la rencontre à une fois par expédition. Les tirages de routes, les cartes, les archives, les épaves et les défis quotidiens restent identiques. Une ancienne patrouille en cours se termine comme avant.

1. **Signal.** Après la dernière élimination, le noyau habituel est remplacé par une balise. L’archive ou l’épave reste prioritaire. **Tab** alterne entre les objectifs. Approcher la balise à 55 m avec cet objectif actif consomme le signal. Tout butin laissé sur place est alors abandonné, sauf les cellules de réparation.
2. **Salves.** Un anneau annonce l’arrivée de Nadir pendant 2,6 s. Si le pilote a fermé la distance, le point est recalculé et le délai recommence. Les trois ailettes bleues annoncent trois branches de plasma autour d’un tir central. Laisser le pilote abréger cette phase avec des armes puissantes.
3. **Repli.** À 50 % de coque, Nadir se retire sans créditer de destruction. Un drone prend sa place, puis son élimination rappelle Nadir à mi-coque. Chacune des deux arrivées est annoncée. Les projectiles déjà tirés restent dangereux.
4. **Laser.** La couronne tourne et passe au rose. La visée se fixe au début de la charge. La translation, le brouillage et les obstacles restent utilisables. Le faisceau dure 1,25 s. La destruction de Nadir laisse un seul noyau et aucun second exemplaire du butin.
5. **Récompense.** Les 150 CR supplémentaires sont compris dans la valeur annoncée du secteur. Seul le noyau final les ajoute à la cargaison, encore à extraire. Les règles normales de perte s’appliquent. Le carnet distingue [les mesures](EQUILIBRAGE.md#nadir) des [essais pilote](REVUE.md).

La sauvegarde mémorise la phase, la cible, la position et l’échéance des sauts ainsi que la visée du laser. La reprise utilise le temps simulé du combat. La couronne et l’anneau de saut sont créés à la demande et réutilisés.

<a id="defi-manta"></a>

## Défi Manta · 0.9 bêta 17

Sur les quatre premiers sauts de la Fracture, la probabilité de proposer Manta sur la route dangereuse passe de 35 % à 50 %, 65 % puis 80 %. Un tirage distinct fondé sur la graine et la profondeur préserve les formations et les modules. Le défi est désactivé par défaut. La sélection sur la carte reste provisoire jusqu’au saut. L’engagement est alors conservé dans le secteur. La patrouille, le défi quotidien, la dernière étape et les combats déjà commencés gardent leurs règles.

Une fois le premier groupe détruit, une balise annonce Manta pendant 2,6 s. La poursuite oriente le vaisseau vers la balise et coupe les gaz. La position est vérifiée à nouveau avant l’arrivée. Si le pilote s’est approché à moins de 290 m, un autre point est annoncé pour la même durée. Les points d’entrée laissent au moins 75 m de marge autour des obstacles.

Manta porte des ailes en croissant et apparaît comme un chevron doré sur le radar. Sa première salve vise la position du pilote quand la charge commence. Pendant 1,6 s, les cinq lignes ambrées montrent les trajectoires qui vont traverser ce point et ses abords. La formation détermine le côté d’arrivée et l’inclinaison du tir. La translation latérale permet d’esquiver. Le brouillage annule la charge et dissipe les projectiles hostiles. Détruire Manta empêche son prochain tir, mais les projectiles déjà lancés poursuivent leur course.

Le passage entre les vagues, la visée, les tirs, les destructions et la collecte sont conservés à la reprise. Le Ravageur reste le seul porteur du noyau. Les 90 CR sont inclus dans le montant de la route et entrent en soute à la fin du secteur. Il faut encore extraire la cargaison ou terminer l’expédition pour en toucher la totalité.

## Marché et élite · v0.4.0-alpha.5

Le [marché de la liaison](MONDE_OUVERT.md#liaison-jouable-en-alpha-5) offre quatre moyens de financer le hangar. La livraison personnelle ouvre la délégation à Mira. Le pilote reste libre de prendre des contrats et de chercher l’épave avec les six vaisseaux.

Sur une route dangereuse de la Fracture, le Lynx fige le point visé 1,35 s avant un tir continu de 0,68 s. Un déplacement latéral évite la zone. Le brouillage ou la destruction du Lynx coupe le faisceau. L’état de charge et le point visé survivent à la reprise. Au tirage suivant, une des trois cartes au moins atteint la rareté Rare. Le choix de route reste facultatif.

## Secteur libre · v0.4.0-alpha.3

La station Khepri et la raffinerie de Nacre partagent un espace de vol continu. Le joueur peut suivre les feux ou quitter la route. Le guidage vise directement le quai. Il ne planifie pas de détour autour des astéroïdes. Chaque coque utilise le réacteur monté au départ, sans bonus de talent en secteur libre.

| Départ | Destination | Fret | Prime |
| --- | --- | --- | ---: |
| Khepri | Nacre | 8 cellules énergétiques | 70 CR |
| Nacre | Khepri | 5 unités d’alliages | 85 CR |

La touche d’amarrage charge la marchandise sur acceptation du contrat. À vide, le pilote peut changer de destination. Une livraison valide remplace le manifeste par une offre au quai d’arrivée et met à jour le portefeuille dans la même sauvegarde. Un appui maintenu ne peut ni répéter la prime ni accepter le contrat suivant. Voyager à vide ne donne aucune prime.

Le secteur et la Fracture possèdent chacun leur propre reprise sur le même profil. Les échanges, la pause et cinq secondes de vol déclenchent une sauvegarde locale. La destruction ou l’abandon efface seulement la sortie en cours. Les prix de marché et les stocks viendront plus tard.

## Atelier de Khepri · v0.4.0-alpha.4

Le [catalogue](ESCADRE_ET_EQUIPEMENT.md#atelier-de-khepri) est commun aux six coques. Le pilote dispose d’un Prisme offert et de l’équipement de série des six vaisseaux. Une pièce achetée est permanente. Les crédits gagnés dans la Fracture et les primes de fret alimentent le même compte. Le montage est indépendant de la sélection du vaisseau de départ.

L’expédition enregistre les trois références au départ. Le réacteur modifie les performances de base avant les talents et les modules tirés en route. La prédiction du viseur et le tir utilisent la vitesse de la même arme. Un obus vit au maximum 1,75 s. Les dégâts par salve comptent les deux impulsions du laser ou un obus du canon. La chauffe en combat peut varier avec les anomalies et les modules.

La suite décrit la vision à terme, notamment l'allongement des expéditions, les équipements et la progression RPG.

## Boucle d'expédition

Préparer le vaisseau, choisir un contrat, traverser plusieurs systèmes, arbitrer entre objectifs et détours, puis rentrer ou affronter le gardien du secteur. Durée visée de 30 à 60 min, avec reprise locale. Une graine reproduit la carte, les rencontres et les récompenses pour les défis quotidiens. Les systèmes combinent ceintures, nébuleuses, épaves, anomalies, routes rapides, portails et bases secrètes. La position des dangers doit toujours laisser une voie praticable.

| Zone | Périphérie | Frontière | Zone contestée | Espace interdit | Cœur de la Fracture |
| --- | --- | --- | --- | --- | --- |
| Butin relatif initial à équilibrer | ×1 | ×1,5 | ×2 | ×3 | ×5 |

Chaque niveau offre trois améliorations temporaires distinctes et compatibles. Exemples de combinaisons à tester en priorité — arc électrique et surcharge pour des tirs en chaîne, drones et réparation pour régénérer la coque, gravité et mines pour piéger un groupe. Les technologies interdites accélèrent la corruption et provoquent des rencontres spéciales.

Les six raretés vont du commun à l'ancestral en passant par inhabituel, rare, épique et légendaire. Les bonus changent les compromis de chaleur, de masse et d'énergie. Les objets légendaires possèdent un effet unique, les objets ancestraux une contrepartie.

Une extraction sécurise le butin. Après destruction, perdre les bonus temporaires, la cargaison et les modules non assurés, récupérer une fraction des crédits en vol. Conserver les plans, les coques débloquées, le stock à quai, le codex, les talents et la station. Les épaves d'expéditions passées peuvent réapparaître. Favoriser de nouvelles possibilités de jeu pour conserver le défi.

## Pilote, équipage et hangar

| Arbre | Décisions de jeu |
| --- | --- |
| Artilleur | Précision, critiques, armes lourdes |
| As du pilotage | Esquive, vitesse, virages |
| Ingénieur | Drones, conversion d'énergie, réparation |
| Stratège | Ailiers, diplomatie, négociation |
| Explorateur | Scanner, anomalies, récupération |

Le [plan de l’atelier et du vol en escouade](ESCADRE_ET_EQUIPEMENT.md) détaille les contraintes de montage et le comportement des alliés. Le hangar permet de manipuler la coque en 3D, de comparer les statistiques et de sauvegarder les configurations. Les emplacements accueillent armes, réacteur, moteurs, bouclier et modules. L'intercepteur esquive, le chasseur reste polyvalent, le bombardier vise les cibles lourdes, la frégate encaisse, le porte-drones coordonne et le cargo transporte. Chaque modèle a son aptitude propre.

L’alpha 7 ouvre un siège facultatif au départ de la Fracture. Les [cinq spécialistes](../README.md) se débloquent par les actions du pilote, sans nouvelle monnaie. Les rencontres sont permanentes. Le choix au départ est sauvegardé avec la coque et les pièces. Les anciens vols restent en solo. Noor recherche le journal de son équipe dans la Fracture. Yuna sollicite le pilote par radio pour [calibrer la voie rapide](MONDE_OUVERT.md#voie-rapide-et-mission-de-yuna--alpha-10) du secteur libre. Sol demande de secourir sa sœur pendant l’escorte de Mira. Lio cherche les archives de son laboratoire dans une cache près de l’Aurore. Le pilote peut les lui rendre ou les vendre. Pax propose de transporter des médicaments dans la Fracture. Chaque spécialiste a une mission facultative et une récompense unique.

La réduction de Yuna intervient après les talents et la synergie de refroidissement. Elle ne descend pas sous 0,25 s et ne rallonge jamais un délai déjà plus court. Le seuil de 25 % de réserve et le nouvel appui restent obligatoires. Les bonus de Sol et de Lio multiplient la vitesse de verrouillage et la dissipation après les autres effets. Pax ajoute sa prime après les bonus de prospection. Noor intervient après la récupération du noyau et ne répare pas une coque détruite.

La station évolue visuellement par l'ajout de laboratoires, chantiers, défenses, raffineries et centres de recrutement.

## Sous le radar · Alpha 13

Une première extraction débloque Pax. Si le pilote l’embarque, la carte du premier saut propose un colis pour la clinique de Nacre. Charger ou retirer le colis laisse la graine, les routes, les anomalies, les archives et les modules inchangés. Le saut confirme le choix.

Le contrôle dure 3,6 secondes à partir du début du combat. La zone inspectée s’étend à 42 m de chaque côté de l’axe de départ. Le verdict dépend de la position latérale à la fin du balayage. En guidage, le pilote garde la maîtrise de cet axe avec les commandes de translation. En pilotage libre, toute trajectoire hors de la zone fonctionne. La pause et la suspension gardent le temps restant et le verdict.

Un premier passage réussi ajoute 90 CR à l’extraction. Au deuxième saut, le pilote peut garder ce montant ou le risquer sur un contrôle de 62 m de chaque côté. Le second succès porte la prime totale à 180 CR. La saisie retire uniquement le colis et sa prime. La destruction ou l’abandon laissent l’assurance s’appliquer uniquement au butin ordinaire. Une extraction ou la victoire finale avec le colis clôt la mission. La prime habituelle de Pax de 25 CR par secteur dangereux reste disponible après cette livraison.

## Monde vivant

Le [projet de monde ouvert](MONDE_OUVERT.md) relie les contrats pris en vol, la récupération de coques cachées et les technologies propres à chaque faction. La simulation des convois et de la production s’inspire de X4. Les premières interactions restent accessibles depuis le cockpit. Le pilote pourra ensuite déléguer un trajet qu’il connaît déjà.

Un cargo en détresse offre plusieurs issues. Le secourir crée une dette, piller sa soute peut déclencher une prime, pirater son journal révèle un raccourci. Les capitaines survivants peuvent revenir adaptés aux armes rencontrées. Les conflits déplacent les frontières et provoquent pénuries, contrôles et occasions de contrebande. Réputation et décisions modifient prix, accès, patrouilles et fin de campagne.

## Direction et technique

Science-fiction industrielle, graphite et bleu nuit, cyan pour l'instrumentation et ambre pour l'action. Grandes silhouettes, métal, propulsion lumineuse et échelles planétaires. Menus en français, HUD discret, retour sonore des commandes et signaux visuels redondants.

TypeScript strict, Babylon.js avec WebGPU et repli WebGL 2, React pour l'interface, Vite pour la compilation. Simulation à 60 Hz séparée de l'affichage interpolé. Ressources locales et géométrie procédurale, puis GLB et KTX2 pour les modèles importés. Prévoir des Web Workers pour les générations lourdes. IndexedDB pour les données persistantes. Le jeu reste solo et jouable depuis un serveur statique.
