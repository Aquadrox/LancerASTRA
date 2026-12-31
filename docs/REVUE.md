# LancerASTRA · Carnet de revue du pilote

**En développement · 0.4.0-alpha.7**　|　[Feuille de route](ROADMAP.md)　|　[Historique de l’alpha 5](REVUE_ALPHA_5.md)

Les cases suivent tes essais. Elles restent ouvertes tant que tu n’as pas donné ton avis. Lors d’une demande de test, la fiche et le HTML seront fournis ensemble pour la même révision.

**Si tu as dix minutes**, fais le parcours prioritaire dans l’ordre. Le premier trajet débloque Mira, l’escorte débloque Sol et le retour au hangar permet d’essayer son bonus sur le bombardier. Les autres vérifications sont indépendantes.

## Avant de décoller

Extrais le ZIP portable et ouvre son fichier HTML dans Brave sur ordinateur. Le ZIP « Code » de GitHub contient les sources. Garde ton ancien fichier et ta sauvegarde. Selon les réglages de Brave, deux HTML ouverts à des emplacements différents peuvent avoir des stockages distincts. Pour vérifier une reprise, rouvre le même fichier au même endroit.

Les touches ci-dessous correspondent au clavier AZERTY par défaut. Si tu as modifié les commandes, les indications du cockpit font foi. Si une expédition est déjà en cours, termine-la à ta convenance pour accéder au hangar. La suspension conserve le vol. L’abandon fait perdre du butin.

## Parcours prioritaire · Environ 10 minutes

### 1 · De Khepri à Nacre · 2 min

- [ ] **Première livraison.** Ouvre **Secteur libre**. Accepte le contrat avec **F**, garde **Espace** enfoncée jusqu’à l’invite de livraison, puis valide avec **F**. Sur un nouveau profil, le compte affiche **70 CR** et les Forges deviennent partenaires. Si tu as déjà livré, rejoins le quai où attend Mira, soute vide.
- [ ] **Choix du trajet.** Ouvre **B**. Tu dois voir sur la ligne de Mira **Déléguer la livraison** et **Escorter · +95 CR**. Si Mira est déjà partie, laisse-la terminer et rejoins son quai. Choisis l’escorte pour la suite.

**Ton ressenti** — Avant de cliquer, est-ce évident que tu peux commercer sans combattre et que les 95 CR sont un supplément ?

### 2 · Tenir la formation · 2 min

- [ ] **Ordres et reprise.** La formation est active au départ. Passe de **Protéger** à **Attaquer** avec **V**. Fais **Échap → Suspendre le secteur**, puis **Reprendre le secteur**. Iris doit garder son ordre et Mira son intégrité. Sélectionne **Protéger** à la souris.
- [ ] **Tir rapproché.** Pendant les trois attaques, maintiens le **clic gauche** quand le cadre du pirate est vert. **R** alterne laser et canon. Si la ligne est bloquée, le jeu doit indiquer l’allié concerné. Sous 180 m ou hors écran, le repère indique la direction et l’angle par rapport au nez du vaisseau.
- [ ] **Arrivée.** Une seule prime doit apparaître si Mira survit. Avec cinq unités, attends-toi à **135 CR** de Nacre vers Khepri ou **130 CR** dans l’autre sens, plus un point de réputation à destination. Le total dépend du stock de départ. Termine l’amarrage avec **F** à portée du quai. Utilise **Échap → Suspendre le secteur** pour revenir au menu.

**Ton ressenti** — Où as-tu perdu le pirate de vue, s’il t’a échappé ? Est-ce que les sons distinguent un tir réussi d’une attaque contre Mira ? Est-ce que le guidage te laisse assez à faire ?

### 3 · Une sortie en Orage · 4 min

- [ ] **Équipage.** Ouvre **Expédition → Équipage**. Si l’escorte a réussi, embarque **Sol**. Sinon, **Noor** est disponible dès le premier départ. Tu dois voir sur une seule page le rôle, l’effet et la condition de chaque rencontre. Reviens au hangar.
- [ ] **Chantier.** Dans **Changer de vaisseau**, compare le Sillage et le **BM-04 Orage**. Fais pivoter le modèle puis sélectionne **Choisir l’Orage**. Vérifie que le nom de ton spécialiste reste visible.
- [ ] **Salve.** Saisis la graine **36721**, choisis **Préparer le vol**, un module, puis **Patrouille**. Maintiens **Espace** pour suivre une cible. Attends **Clic droit ×3** et tire une fois. Avant toute récupération, la réserve de série passe de **12 à 9**, avec **2,45 s** avant la prochaine salve. Les talents peuvent augmenter la réserve. La pause rappelle le bonus du spécialiste.

**Ton ressenti** — Est-ce que le poids du bombardier, le départ des trois missiles et le temps de recharge justifient de le choisir plutôt que de reprendre le Vanguard ?

### 4 · Fluidité et lisibilité · 2 min

- [ ] **Même scène, deux réglages.** Dans **Paramètres**, active **Afficher les FPS**. Lance **Défense de Khepri** en **Standard**, puis recommence en **Auto** à la même résolution. Observe une vingtaine de secondes à chaque fois. Note la plage de FPS, les à-coups pendant les impacts et le pourcentage affiché en Auto. Le mode Auto peut rester à 100 % si la machine suit.
- [ ] **Cockpit.** Maintiens **Maj** jusqu’à épuisement puis garde la touche appuyée. La poussée doit rester coupée même une fois la charge revenue. Relâche puis réappuie à l’invite. Vérifie si tu peux lire les deux arcs autour du viseur et distinguer l’ennemi du décor sans regarder en bas à gauche.

**Ton ressenti** — Quel réglage préfères-tu conserver ? Si la vue devient floue ou saccade, note la scène, le réglage et la résolution de l’écran.

## À approfondir lors d’un deuxième passage

| Vérification | Manipulation | Résultat attendu |
| --- | --- | --- |
| ☐ Atelier · 2 min | Sur une coque équipée du Prisme, ouvre **Mes montages**, utilise une case libre, rappelle **Série**, puis recharge immédiatement le même fichier. | La série reste installée. Le montage enregistré remet le Prisme sans achat. Une pièce déjà montée ailleurs est signalée sans modifier la coque. |
| ☐ Liberté de pilotage · 1 min | En escorte, clique sur **Quitter la formation**, dévie de la route, donne l’ordre **Regrouper**, puis **Suivre Mira** et **Protéger**. | Iris cesse le tir pendant le regroupement. La formation reprend sans collision. Iris reste dans le couloir de sécurité. |
| ☐ Désengagement · 1 min | Pendant une autre escorte, ouvre **B** puis choisis **Quitter l’escorte**. Referme le marché et laisse Mira arriver. | Seuls les frais de transport annoncés sont versés. Aucun bonus de 95 CR ni réputation supplémentaire. |
| ☐ Exploration et commerce · 3 min | Suis le signal violet avec **C**, fouille l’Aurore avec **F**, puis reprends la livraison. Essaie ensuite une vente pour ton compte. | Le fret est intact. L’épave se fouille une seule fois par profil et débloque Lio. Les prix, les quantités et la marge se distinguent au marché. |
| ☐ Lynx élite · 3 min | Dans la Fracture, sélectionne **Danger élevé**, relâche le guidage à l’alerte et décale-toi avec **Q** ou **D**. | Le rayon traverse la position annoncée. Après victoire, au moins une des trois cartes est rare ou meilleure. |
| ☐ Approche de station · 1 min | Approche à faible vitesse de Khepri ou Nacre. Repère le sas avant de regarder le marqueur. | Les galeries, les feux et le numéro du quai permettent d’identifier l’entrée sans masquer les repères de vol. |

## Validations techniques et limites

| Révision | Déjà vérifié | Reste à observer |
| --- | --- | --- |
| Alpha 6 | Escorte avec les quatre coques dans les deux sens en simulation. Paiement, reprise, blocage des tirs alliés. Salve de l’Orage et rappel d’un montage dans Chromium hors ligne. | Difficulté, sensation de poids, équilibre des récompenses et lisibilité des ordres en mouvement. |
| [Alpha 7 · 02d6225](https://github.com/Aquadrox/LancerASTRA/commit/02d6225) | 91 tests unitaires. Sous Chromium, embarquement et reprise avec Noor, sélection du Sillage sur écran étroit et rechargement immédiat de l’atelier. [Contrôles GitHub](https://github.com/Aquadrox/LancerASTRA/actions/runs/52903562987). | Brave sur ta machine, WebGPU sur une version servie en ligne et performances avec une carte graphique réelle. |

Les essais hors ligne automatisés utilisent le HTML autonome servi en mémoire dans Chromium. Sur la défense de Khepri à 960 × 540 en Standard, le relevé logiciel indicatif passe d’environ 135 000 triangles par image en alpha 5 à 70 000 en alpha 7. Le temps par image varie fortement sur ce banc. Aucun gain de FPS sur ton PC n’est établi.

L’escorte se limite à un ailier et à une liaison. Les salves de l’Orage et les spécialistes concernent les expéditions. Les batailles de flotte et la gestion de plusieurs escadrons figurent encore dans la feuille de route.

## Retours du pilote

Une phrase et le numéro de l’étape suffisent. Pour un blocage, indique si possible la coque, la graine, le dernier bouton utilisé et ce qui s’est passé à l’écran. Une capture aide pour les problèmes de position ou de lisibilité.

| Sujet déjà signalé | Changement à revoir | Avis après essai |
| --- | --- | --- |
| Pilotage rigide et poussée infinie | Réglages Souple et Direct, coupure, réarmement et délai par réacteur | En attente |
| Position de l’ennemi et jauges | Angle relatif, obstacle allié, arcs de chauffe et de poussée | En attente |
| Son et impression d’échelle | Signaux de combat, éclairage des quais et traînées de missiles | En attente |
| Menus de flotte | Ordres en vol, montages A et B, affectation d’un spécialiste | En attente |
