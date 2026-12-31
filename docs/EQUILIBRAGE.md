# Comparer les coques et l’équipage

Depuis la racine du dépôt, après `npm ci`, lance `npm run balance`. Le [simulateur](../tools/balance.ts) utilise les combats du jeu. Il n’ouvre aucune fenêtre et n’accède à aucune sauvegarde.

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
