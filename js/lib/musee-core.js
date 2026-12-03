/* Musée 2046 : logique métier pure (testable, sans DOM). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MuseeCore = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';

  const ZOOM_MIN = 0.85;
  const ZOOM_MAX = 1.4;
  const NOM_MAX = 40;
  const MSG_MAX = 200;
  const DAY_MS = 86400000;

  /* Hasard non prédictible (crypto), utilisé pour le quiz et le jeu. */
  function randomInt(n) {
    if (!Number.isInteger(n) || n <= 0) return 0;
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] % n;
  }

  /* Mélange de Fisher-Yates : renvoie une nouvelle liste. */
  function shuffle(list, rand) {
    const pick = rand || randomInt;
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /* Minuscules sans accents, pour une recherche tolérante. */
  function normalize(text) {
    return String(text == null ? '' : text)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  }

  function plural(n, word) {
    return n + ' ' + word + (n > 1 ? 's' : '');
  }

  function matchesOeuvre(o, salles, salle, query) {
    if (salle && salle !== 'toutes' && o.salle !== salle) return false;
    if (!query) return true;
    const haystack = normalize([o.t, o.d, o.an, salles[o.salle]].join(' '));
    return haystack.includes(normalize(query));
  }

  function filterOeuvres(oeuvres, salles, criteria) {
    const c = criteria || {};
    return oeuvres.filter(function (o) { return matchesOeuvre(o, salles, c.salle, c.query); });
  }

  function resultLabel(n) {
    if (!n) return 'Aucune œuvre ne correspond. Essayez un autre mot.';
    return plural(n, 'œuvre') + ' affichée' + (n > 1 ? 's' : '') + '.';
  }

  function sortByYear(oeuvres) {
    return oeuvres.slice().sort(function (a, b) { return a.an - b.an || a.t.localeCompare(b.t); });
  }

  /* Ajoute l'identifiant s'il est absent, le retire sinon (sans muter). */
  function toggleId(list, id) {
    return list.includes(id) ? list.filter(function (x) { return x !== id; }) : list.concat(id);
  }

  function indexById(oeuvres) {
    const map = {};
    oeuvres.forEach(function (o) { map[o.id] = o; });
    return map;
  }

  function expoIndex(nowMs, count) {
    if (!count) return 0;
    return Math.floor(nowMs / DAY_MS) % count;
  }

  function nextIndex(i, count) {
    return count ? (i + 1) % count : 0;
  }

  /* Quiz : « futur » est la bonne réponse pour une réussite imaginée. */
  function checkAnswer(oeuvre, answer) {
    return (answer === 'futur') === Boolean(oeuvre.futur);
  }

  function quizFeedback(oeuvre, ok) {
    const debut = ok ? 'Bravo ! ' : 'Raté ! ';
    const fin = oeuvre.futur
      ? 'Nous l\'avons vu en ' + oeuvre.an + ', pendant notre voyage.'
      : 'C\'est bien réel : ' + oeuvre.an + '.';
    return debut + fin;
  }

  function quizResult(score, total) {
    return {
      title: 'Vous avez ' + plural(score, 'bonne') + ' réponse' + (score > 1 ? 's' : '') + ' sur ' + total + ' !',
      message: score >= Math.ceil(total * 0.75)
        ? 'Vous avez l\'œil d\'un voyageur du temps.'
        : 'Revisitez la frise pour faire mieux.'
    };
  }

  /* Livre d'or : validation des champs saisis. */
  function validateMessage(nom, msg) {
    const n = String(nom || '').trim();
    const m = String(msg || '').trim();
    if (!n) return { ok: false, field: 'nom', error: 'Merci d\'indiquer votre prénom.' };
    if (!m) return { ok: false, field: 'msg', error: 'Merci d\'écrire votre message.' };
    if (n.length > NOM_MAX) return { ok: false, field: 'nom', error: 'Prénom trop long (' + NOM_MAX + ' caractères maximum).' };
    if (m.length > MSG_MAX) return { ok: false, field: 'msg', error: 'Message trop long (' + MSG_MAX + ' caractères maximum).' };
    return { ok: true, nom: n, msg: m };
  }

  function makeEntry(nom, msg, pub, date) {
    return { nom: nom, msg: msg, pub: Boolean(pub), date: date.toLocaleDateString('fr-FR') };
  }

  function publicEntries(entries, max) {
    return entries.filter(function (e) { return e.pub; }).slice(-(max || 6)).reverse();
  }

  /* Préférences d'accessibilité */
  function clampZoom(zoom, delta) {
    const z = Math.round((Number(zoom) + delta) * 100) / 100;
    return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  }

  function toggleTheme(theme) {
    return theme === 'sombre' ? 'clair' : 'sombre';
  }

  /* Stockage local tolérant aux erreurs (navigation privée, quota...). */
  function createStore(storage) {
    return {
      get: function (key, fallback) {
        try {
          const raw = storage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
          return fallback;
        }
      },
      set: function (key, value) {
        try {
          storage.setItem(key, JSON.stringify(value));
          return true;
        } catch (e) {
          return false;
        }
      }
    };
  }

  return Object.freeze({
    ZOOM_MIN: ZOOM_MIN,
    ZOOM_MAX: ZOOM_MAX,
    randomInt: randomInt,
    shuffle: shuffle,
    normalize: normalize,
    plural: plural,
    filterOeuvres: filterOeuvres,
    resultLabel: resultLabel,
    sortByYear: sortByYear,
    toggleId: toggleId,
    indexById: indexById,
    expoIndex: expoIndex,
    nextIndex: nextIndex,
    checkAnswer: checkAnswer,
    quizFeedback: quizFeedback,
    quizResult: quizResult,
    validateMessage: validateMessage,
    makeEntry: makeEntry,
    publicEntries: publicEntries,
    clampZoom: clampZoom,
    toggleTheme: toggleTheme,
    createStore: createStore
  });
});
