# Vol en escouade et pièces de vaisseau

Ces fonctionnalités sont prévues après la première liaison commerciale. Les règles et valeurs proposées ici servent à tester les choix de pilotage avant de généraliser aux six familles de coques.

## Premier essai en escouade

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

Au chantier, sélectionner un emplacement pour afficher les pièces compatibles en premier. La fiche de la pièce montre les écarts de portée, de dégâts, de chauffe, de vitesse et d’autonomie. Prévisualiser gratuitement le montage. Confirmer l’échange à quai et remettre l’ancienne pièce en stock. Garder une configuration par coque, distincte des modules temporaires de la Fracture et des talents permanents du pilote.

### Exemples de compatibilité à prototyper

| Pièce proposée | Vanguard | Sillage | Raison |
| --- | --- | --- | --- |
| Laser léger | Oui | Oui | Fixation légère commune |
| Canon de siège | Oui, sur support moyen | Non | Recul supérieur à la tolérance du support léger |
| Réacteur de croisière M | Oui | Non | Compartiment trop étroit sur le Sillage |
| Réacteur impulsionnel S | Non | Oui | Connecteur propre au réacteur compact |
| Lanceur de torpilles lourd | Non | Non | Réservé à une soute d’armement de bombardier |

Ces exemples concernent de nouvelles pièces. Conserver les armes actuelles des sauvegardes existantes. Une licence de faction peut autoriser l’achat d’un modèle sans rendre une fixation compatible.

### Règles à vérifier

- Chaque coque décrit ses emplacements, les types de fixation admis, la masse tolérée, les connecteurs et le refroidissement disponible. Distinguer le réacteur qui fournit l’énergie des tuyères qui produisent la poussée.
- Chaque pièce déclare son encombrement, ses besoins électriques, la chaleur dégagée et ses contraintes de montage. Vérifier l’ensemble après chaque remplacement, y compris les armes déjà équipées lorsque le réacteur change.
- Employer le même contrôle pour l’aperçu, l’achat avec installation, la confirmation et la restauration. Afficher la cause précise d’un refus et proposer un remplacement compatible présent en stock. Empêcher un départ sans réacteur opérationnel. Signaler les compromis thermiques avant confirmation.
- Enregistrer crédits, stock et configuration ensemble. Un refus ou une annulation laisse les trois inchangés. Tester la réinstallation d’une pièce, les anciennes sauvegardes, un stock insuffisant, la défaite et le retour d’expédition. Une même pièce physique ne peut pas équiper simultanément le joueur et son ailier.
