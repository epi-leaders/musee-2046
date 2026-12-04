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

Site 100 % statique : aucun serveur, aucune donnée envoyée.

**En ligne** : https://epi-leaders.github.io/musee-2046/ (jeu Pingu direct : https://epi-leaders.github.io/musee-2046/#pingu)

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
| `tests/` | Tests Vitest (jsdom) |

## Qualité (défi Toyota « Développez façon TPS »)

- Tests automatisés Vitest, couverture LCOV publiée dans `coverage/lcov.info`.
- Seuils de couverture bloquants dans `vitest.config.mjs`.
- ESLint en CI, branche `main` protégée par le Quality Gate SonarCloud.
- Hasard via `crypto.getRandomValues`, contenu inséré avec `textContent` ou échappé avant insertion.

## Licence

MIT.
