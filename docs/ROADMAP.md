# Feuille de route

Les cases cochées correspondent aux jalons réalisés. Chaque version doit rester jouable.

- [x] **0.1 — Premier vol** · Khepri, Vanguard, caméra, vol libre, balises, collisions, observation et amarrage. Menu animé, pause, réglages, audio, HUD et tests.
- [x] **0.2 — Combat** · IA hostile, canons, lasers, missiles, verrouillage, boucliers, dégâts, explosions, premier boss et récupération.
- [ ] **0.3 — Roguelite** · Génération par graine, trois choix par niveau, synergies, six raretés, extraction, mort, héritage, suspension et reprise.
- [ ] **0.4 — RPG** · Cinq arbres, six familles de vaisseaux, équipage, hangar, contrats, factions, commerce et réputation.
- [ ] **0.5 — Univers vivant** · Économie, guerres, rivalités, événements différés, station extensible.
- [ ] **0.6 — Contenu** · Systèmes, coques, anomalies et boss supplémentaires.
- [ ] **0.7 — Narration** · Campagne de la Fracture et conséquences des choix.
- [ ] **0.8 — Rejouabilité** · Défis quotidiens, épaves persistantes, technologies interdites.
- [ ] **0.9 — Bêta** · Équilibrage, accessibilité et optimisation.
- [ ] **1.0 — Livraison** · Campagne complète, finition sonore, français et anglais.

## Validation du premier vol

- [x] Lancer sans installation, configurer, piloter en trois dimensions, heurter un obstacle, se mettre en pause et s'amarrer.
- [x] Conserver les réglages au rechargement et assurer le repli en WebGL 2.
- [x] Vérifier typage, tests unitaires, compilation et scénario navigateur sans erreur bloquante.
- [ ] Mesurer sur machines représentatives. Cibles de 60 images/s en 1080p sur PC intermédiaire et 30 images/s en qualité réduite sur GPU intégré. Viser moins de 30 Mo au premier chargement.

### Résultats locaux de la v0.1

Cinq tests unitaires couvrent la navigation, la dérive, les impacts, les axes de pilotage et les conditions d'amarrage. Dans Chromium, Playwright a modifié la qualité et la touche d'amarrage, rechargé le jeu, suspendu puis repris le vol, suivi les objectifs en guidage automatique et confirmé la réussite à quai.

La compilation représente environ 5,8 Mio sur disque. Le compteur a affiché de 11 à 19 images/s aux étapes de la mission dans Chromium sans GPU physique, en mode Éco, fenêtre 800 × 500. Il s'agit de relevés ponctuels. Le pilote logiciel WebGPU forcé a perdu son contexte. Le retour automatique à WebGL 2 a permis de retrouver le menu. Le rendu WebGPU sur carte graphique et les objectifs en 1080p restent à vérifier.
