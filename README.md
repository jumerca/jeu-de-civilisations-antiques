# jeu-de-civilisations-antiques

« Premiers feux », un jeu 3D de civilisations et de construction de villes, en français. On part d'un campement préhistorique, on choisit son peuple pour toujours et on le mène jusqu'à aujourd'hui.

Dix peuples : Gaulois, Romains, Égyptiens, Grecs, Perses, Indiens, Chinois, Japonais, Vikings, Indiens d'Amérique.

## Lancer le jeu

Le jeu est dans `site/` : une page et des modules JavaScript, sans étape de compilation.

```sh
cd site && python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. Hors de Claude, la partie s'enregistre seulement dans le navigateur ; la synchronisation entre appareils (`site/js/sync.js`) utilise la base de données des artefacts Claude.

## Version installable

En ligne : https://jumerca.github.io/jeu-de-civilisations-antiques/ (sans compte, s'installe comme une application, marche hors ligne et se met à jour seule).

`web/` contient le logo, le service worker et la fabrication. `sh web/deploy.sh "ce qui change"` fabrique `dist/` et l'envoie sur la branche `gh-pages`. `node a1.mjs 9003 appli` et `node a1.mjs 9004 lien` testent l'installation, le hors ligne, les mises à jour et le transfert de partie.

## Code

- `main.js` : démarrage, village, interface, sauvegarde
- `ages.js`, `lands.js` : époques, dates, villes et fiches des peuples
- `carry.js` : transfert d'une partie par un lien
- `gifts.js` : forces et faiblesses de chaque peuple (règles et textes)
- `buildings.js`, `later.js` et un fichier par peuple : dessin des bâtiments
- `gfx.js` : textures dessinées par le programme, reflets, ombres douces, halos, couleurs (quatre niveaux, choisis selon la vitesse de l'appareil)
- `flora.js` : dessin des arbres, des feuillages et de l'herbe
- `world.js`, `nature.js`, `people.js` : terrain et matières, forêts, habitants et animaux
- `eco.js`, `war.js`, `troops.js`, `front.js` : ressources et combats
- `empires.js` : empires rivaux (ville, époques, armées, vagues d'attaque)
- `walls.js` : remparts, portes, brèches et leur allure par peuple et par époque
- `fog.js` : brouillard de guerre, éclaireur
- `suburb.js` : faubourgs qui poussent autour des villes
- `three.min.js` : Three.js réuni en un fichier (source : `vendor.js`)

## Tests

Les fichiers `.mjs` jouent des parties dans Chromium avec Playwright (à installer à part) et écrivent leurs captures dans `shots/`. Ils se lancent depuis la racine, par exemple :

```sh
node h1.mjs 9010 parcours # accueil et création de partie (aussi : suite, egypt, japan, india, large)
node c1.mjs 9011          # les six territoires : dix camps partout, village intact
node s1.mjs 9000 suite    # synchronisation entre deux appareils
node r1.mjs 9020 assaut   # empires rivaux (aussi : naissance, terres, chute, defense, merveille, reprise)
node r2.mjs 9021          # créer une partie avec trois rivaux
bash reg.sh f2 f3 w1      # plusieurs tests à la fois
node d1.mjs 9001 1        # équilibre des combats entre peuples, époque 1
node b1.mjs 9022 bataille 1 # grandes armées (aussi : formations, cout, gros)
node b2.mjs 9023 2        # règles des formations, du moral et des engins, époque 2
node v1.mjs 9024 debut    # villageois, réserves, sauvegarde (aussi : mine, marche, ancien)
node v2.mjs 9025 filons   # filons d'or sur les six territoires (aussi : mines 3, troupes 2, vitesse)
node t7.mjs 9026 suite    # technologies (aussi : panneau, regles, ancien, ecoles 2)
node x1.mjs 9027 murs     # remparts et brouillard (aussi : brume, regles, assaut, defense, trous, ancien, vitesse, allures 2)
node g1.mjs 9029 vues rome2 0 # graphismes et interface, images dans shots/ (aussi : gens rome2 1, faubourg rome2,japan3, ecrans 412 860 rome2, batir rome2, vitesse)
node m1.mjs 9028 regles 2 # grandes cartes et faubourgs (aussi : empreinte, ancienne, etendre, creer, terres, rivale, ville rome5 18, carte ile 3)
node f2.mjs 9002 viking   # durée d'une partie automatique
```

`t3.mjs` simule l'ancienne synchronisation et signale donc une erreur ; `s1.mjs` le remplace.

## Accueil, territoires, difficulté

`site/js/home.js` : accueil, création, parties gardées (12 au plus, sur l’appareil). `site/js/rules.js` : une table par difficulté, lue par les règles et par les textes. `LANDS` et `setLand` dans `site/js/world.js` : six territoires et 100 reliefs ; le relief 0 du Grand Pays est la carte d’origine, à ne pas modifier (anciennes parties). L’adresse `#jouer` entre directement en jeu.

## Empires rivaux, victoire et défaite

`site/js/empires.js` : zéro à trois rivaux, choisis à la création (`w.e` dans la sauvegarde ; absent dans les anciennes parties, qui restent sans rival). Trêve, rythme des vagues, vitesse et taille des armées sont dans la table de `rules.js`. Dans `main.js`, `destiny` décide de l'issue : toutes les capitales prises, ou une merveille debout dix minutes à la dernière époque ; défaite si le centre de la cité tombe. Avant chaque vague, la partie est gardée dans `premiers-feux-avant` pour pouvoir reprendre.
