# L’orbite de Khepri · Projet de monde ouvert

Document de conception pour les prochaines étapes. Depuis l’alpha 3, la liaison Khepri–Nacre propose un trajet à vide et deux contrats à tarif fixe. Depuis l’alpha 4, leurs primes permettent de financer les pièces de l’atelier. Les convois autonomes, les marchés dynamiques et les factions restent à construire. Le [premier essai d’escorte](ESCADRE_ET_EQUIPEMENT.md) reprendra cette liaison. Les noms et les chiffres servent au prototype.

## Une sortie ordinaire qui peut tourner à l’aventure

Au départ de Khepri, un cargo annonce une pénurie de cellules à la raffinerie de Nacre. Le pilote peut charger sa soute, accepter l’escorte du cargo en vol ou simplement le suivre. Sur la route rapide, le cargo ralentit et capte un signal sur une ancienne fréquence de maintenance.

Quitter la route mène à une carcasse près d’un astéroïde creux. Une balise endommagée indique qu’un prototype y a été dissimulé. Le récupérer pour soi, remettre le plan à son constructeur ou prévenir des dissidents ouvre des possibilités différentes. Le convoi poursuit son trajet. S’il arrive intact, sa livraison fait baisser le prix des cellules avant le retour du pilote.

## Du cockpit à la carte

Reprendre la liberté de vol et les contrats de Freelancer, ainsi que les conséquences économiques et les ordres délégués de X4. Le pilote doit pouvoir effectuer sa première livraison sans apprendre à gérer une flotte.

- **Cibler** un cargo, une balise ou une station fait apparaître l’action utile à proximité du réticule. La touche d’interaction, F par défaut, permet de contacter, scanner ou demander l’amarrage. Afficher le verbe avant l’action et respecter les touches personnalisées.
- **Accepter en vol** ouvre une fiche courte avec la destination, le gain, le danger et l’effet sur la réputation. Ignorer ou décliner laisse le pilote poursuivre sa route. Accepter place un seul objectif sur le HUD. Le journal conserve les autres offres encore valides.
- **Naviguer** depuis la même carte permet de choisir une destination, voir la marge estimée d’un trajet ou rejoindre un allié. Le guidage reste facultatif et le pilote peut quitter une voie rapide en cours de route.
- **Déléguer plus tard** une livraison déjà effectuée en personne donne un ordre simple à un cargo allié. Proposer un plafond de dépense et un seuil de risque dans les options avancées. Alerter en cas de problème et permettre d’intervenir en vol.

## Deux espaces reliés

L’espace habité conserve les stations, les stocks, les routes et les relations du pilote. Le premier secteur continu relie Khepri, une raffinerie et une ceinture minière. Un saut vers un autre système pourra charger une nouvelle zone.

Une faille visible en orbite propose une expédition à graine. Avant d’entrer, afficher la coque, la compétence équipée, le point de retour et les pertes possibles. L’extraction ramène le pilote au réseau habité avec son butin. Après destruction, appliquer l’assurance de la Fracture uniquement à la cargaison engagée. Les propriétés à quai, les coques acquises et la réputation survivent. Garder l’accès rapide actuel aux expéditions.

## Une économie que le pilote peut influencer

| Lieu | Consomme | Produit | Effet visible d’une rupture |
| --- | --- | --- | --- |
| Ceinture d’Oris | Cellules | Minerai | Les mines ralentissent |
| Raffinerie de Nacre | Minerai et cellules | Alliages | Les pièces deviennent rares |
| Khepri | Alliages | Cellules et pièces | Des commandes de ravitaillement apparaissent |

```mermaid
flowchart LR
   K[Khepri] -->|Cellules| O[Ceinture d’Oris]
   O -->|Minerai| N[Raffinerie de Nacre]
   K -->|Cellules| N
   N -->|Alliages| K
   O -. Signal à scanner .-> S[Prototype caché]
   K -. Saut volontaire .-> F[La Fracture]
   F -. Retour à quai .-> K
```

Chaque station publie des prix bornés selon son stock et sa consommation. Une transaction modifie à la fois le stock physique, les crédits et la place en soute. Un convoi charge à son origine et décharge à destination. Une cargaison interceptée ne doit jamais alimenter le marché d’arrivée.

Au quai, montrer le stock, le prix unitaire et la marge estimée nette pour la quantité choisie. Exemple de test avec huit cellules achetées 30 CR et revendues 47 CR, soit 136 CR avant frais. Si un autre cargo fait tomber le prix à 38 CR, la marge devient 64 CR. Actualiser le devis avant confirmation. Permettre de renoncer à la vente. Conserver l’heure du dernier relevé pour les marchés éloignés.

## Factions et dissidences

| Groupe proposé | Intérêt | Technologie recherchée | Moyen de gagner sa confiance |
| --- | --- | --- | --- |
| Ligue de Khepri | Sécuriser les voies rapides | Boucliers directionnels | Protéger les convois |
| Forges de Nacre | Garantir le flux de minerai | Radiateurs industriels | Livrer des alliages ou sauver un remorqueur |
| Veilleurs d’Oris | Cartographier les anomalies | Scanners à longue portée | Partager une découverte |
| Les Déliés, dissidents des Forges | Rompre le monopole des chantiers | Brouilleurs et propulsion discrète | Exfiltrer un équipage ou détourner un prototype |

Le profil de réputation de chaque groupe est indépendant. Un groupe dissident conserve ses propres contacts et son stock. Le conflit avec sa faction d’origine ne rend pas tous ses membres hostiles au pilote. Une action publique ou rapportée peut modifier plusieurs réputations. Afficher ces conséquences avant de s’engager et expliquer chaque variation après le vol.

- Un **allié** ouvre ses plans et ses contrats spécialisés. Une technologie coûte de l’énergie, de la place ou de la chaleur pour préserver les choix d’équipement.
- Un **neutre** offre le commerce courant et des contrats d’essai.
- Un **hostile** peut fermer ses quais et intercepter le pilote. Un intermédiaire neutre doit toujours proposer un moyen de réparer la relation.

## Secrets à chercher hors des routes

Associer un indice compréhensible à chaque découverte, par exemple un signal intermittent, une ombre inhabituelle, une rumeur au quai ou le journal incomplet d’un cargo. Le scanner resserre la zone de recherche. Garder la position exacte hors de la carte jusqu’à identification. Permettre d’apposer une balise personnelle et de revenir avec les pièces nécessaires.

Un vaisseau caché exige une opération de récupération ou de remorquage. Une fois réparé, il rejoint le hangar. Les autres récompenses possibles sont un plan de faction, une archive de compétence ou un raccourci. Sauvegarder la découverte et sa récompense ensemble pour éviter les doublons.

## Critères du premier secteur jouable

1. Décoller, accepter ou ignorer une mission sans retour au menu et s’amarrer au second quai.
2. Effectuer un échange rentable, puis observer une livraison concurrente changer les prix et les stocks.
3. Repérer un indice hors de la voie rapide, abandonner la recherche et la reprendre après rechargement. Récupérer une seule fois la coque cachée.
4. Choisir entre une faction et sa dissidence. Vérifier les changements de réputation, d’accès et de technologies, puis rétablir une relation hostile.
5. Entrer dans la Fracture et en sortir par extraction ou défaite sans dupliquer de cargaison ni effacer le secteur.
6. Mesurer la fluidité sur GPU intégré. Simuler les vaisseaux proches à pleine fréquence et les convois éloignés par événements de départ, d’interception et d’arrivée. Restaurer ces événements à la reprise sans faire tourner le monde pendant que le jeu est fermé.
