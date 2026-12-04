# Musée 2046

Musée virtuel des réussites de l'Humanité, de 2006 à 2046 (Nuit de l'Info 2026, sujet « le musée des réussites de l'Humanité »).

Revenus d'un voyage en 2046, nous présentons les inventions, découvertes et aventures humaines qui méritent d'être retenues. Les réussites datées après 2026 sont imaginées et signalées comme telles.

## Fonctionnalités

- Visites guidées étape par étape, avec lecture à voix haute.
- Salles thématiques filtrables, recherche tolérante aux accents, fiches détaillées.
- « Mon parcours » enregistré sur l'appareil et imprimable.
- Frise chronologique avec curseur 2006 à 2046.
- Exposition éphémère qui change chaque jour, vitrines de collections insolites.
- Quiz « réel ou rapporté de 2046 ? ».
- Livre d'or enregistré sur l'appareil.
- Accessibilité : taille du texte, mode sombre, réduction des animations, navigation clavier.
- **Pingu prend la page** (défi Kernel Panic Systems) : un jeu de plateforme où les éléments HTML de la page deviennent le niveau. Lancement par le bouton en bas à gauche ou avec `#pingu` dans l'adresse.
- **Casse-site** : un casse-briques dont les briques sont les éléments de la page (`#casse` dans l'adresse).
- **La vitrine caméléon** (défi Decathlon) : la boutique du musée, où chaque fiche produit change d'interface, de ton et d'outils selon l'article (`boutique.html`).

Site 100 % statique : aucun serveur, aucune donnée envoyée.

**En ligne** : https://epi-leaders.github.io/musee-2046/ (jeu Pingu direct : https://epi-leaders.github.io/musee-2046/#pingu, boutique : https://epi-leaders.github.io/musee-2046/boutique.html)

**Code source** : https://github.com/epi-leaders/musee-2046

## Développement

```bash
npm ci          # installer les outils
npm test        # tests + rapport de couverture (coverage/lcov.info)
npm run lint    # ESLint
```

Ouvrir `index.html` dans un navigateur suffit pour lancer le site, ou bien `npm start` pour le servir sur http://localhost:8080.

## Organisation du code

| Dossier | Contenu |
|---|---|
| `js/lib/musee-data.js` | Contenu du musée (données pures) |
| `js/lib/musee-core.js` | Logique métier pure et testée (filtres, quiz, livre d'or, préférences) |
| `js/app.js` | Liaison entre l'interface et la logique |
| `pingu/pingu-game.js` | Jeu Pingu prend la page |
| `casse/casse-site.js` | Casse-site |
| `js/lib/produit-core.js` | Moteur de la vitrine caméléon (logique pure) |
| `js/data/produits-data.js` | Fiches Decathlon, extraites par `scripts/extraire_produits.py` |
| `js/boutique.js`, `boutique.html`, `css/boutique.css` | Page de la boutique |
| `tests/` | Tests Vitest (jsdom) |

## Défi Decathlon : la vitrine caméléon

**Lien direct** : https://epi-leaders.github.io/musee-2046/boutique.html (le vélo : `boutique.html#p=1`).

**Lancer** : ouvrir `boutique.html`, ou `npm start` puis http://localhost:8080/boutique.html.

**Le principe** : une seule sous-page, deux produits opposés, deux fiches qui n'ont rien à voir.

1. `produit-core.js` normalise la fiche JSON Decathlon et en tire :
   - le guide des tailles et les listes « par taille » (cintre, potence, poids) ;
   - la pression des pneus et la garantie détaillée ;
   - la charge maximale et l'empreinte CO2.
   Ces informations sont lues directement dans les textes de la fiche.
2. Il calcule une **technicité sur 100**, à partir du prix (échelle logarithmique), de la richesse technique, du niveau de pratique et de la présence d'un guide des tailles.
3. Ce score choisit :
   - le **gabarit** : Essentiel (rond, coloré) ou Expert (sombre, dense) ;
   - le **ton** : tutoiement ou vouvoiement ;
   - les **outils** affichés, parmi ceux que les données permettent. Les chaussettes ont pointure, lot, entretien à cocher et CO2. Le vélo a taille de cadre avec configuration, charge maximale, pression, garantie, fiche technique et notice.
4. La couleur du coloris choisi devient la couleur de la page, d'où le nom « caméléon ».
5. Chaque article reçoit un cartel de musée, ce qui le relie au sujet national. Son « regard de 2046 » est imaginé et signalé comme tel.
6. Un champ permet de coller n'importe quelle fiche JSON Decathlon : la page compose sa vitrine sans une ligne de code.

**Choix techniques** :
- HTML, CSS et JavaScript sans framework, pour une page légère, hébergée sur GitHub Pages ;
- la logique est séparée du DOM, ce qui la rend testable (Vitest + jsdom) ;
- tout texte venant d'une fiche est échappé avant affichage, et seules les URL `https` sont acceptées.

**Usage de l'IA** : l'équipe a travaillé avec un assistant IA (Claude) pour analyser les fiches JSON, écrire le moteur, les tests et la mise en page. Les choix de gabarit, de ton et d'outils ont été discutés et vérifiés par l'équipe sur les deux produits.

**Difficultés** :
- les informations utiles (tailles, pression, poids par taille) sont noyées dans du texte libre : il a fallu des lecteurs tolérants (« M/L - 440 mm », « XS : 10,50 Kg ») ;
- entre deux tailles de cadre, le guide recommande la plus petite, une règle que nous appliquons ;
- la pression conseillée n'existe pas dans les données : nous affichons une valeur **indicative** entre le mini et le maxi du fabricant, et nous le disons.

## Qualité (défi Toyota « Développez façon TPS »)

- Tests automatisés Vitest, couverture LCOV publiée dans `coverage/lcov.info`.
- Seuils de couverture bloquants dans `vitest.config.mjs`.
- ESLint en CI, branche `main` protégée par le Quality Gate SonarCloud.
- Hasard via `crypto.getRandomValues`, contenu inséré avec `textContent` ou échappé avant insertion.

## Licence

MIT.
