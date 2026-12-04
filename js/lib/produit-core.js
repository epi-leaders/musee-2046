/* Boutique du musée : moteur de la « description produit caméléon » (défi Decathlon).
 * Logique pure, sans DOM : lit une fiche au format Decathlon, mesure sa technicité
 * et choisit le gabarit, le ton et les outils à afficher. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ProduitCore = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';

  const SEUIL_EXPERT = 50;
  const POIDS_LEGER = 50; // kg, bas de l'échelle de pression conseillée

  const EMOJIS = [
    [/chaussette/i, '🧦'], [/v[ée]lo|gravel|vtt/i, '🚲'], [/chaussure|basket/i, '👟'],
    [/raquette|tennis|padel/i, '🎾'], [/ballon|football/i, '⚽'], [/tente|camping/i, '⛺'],
    [/sac|dos/i, '🎒'], [/ski|snow/i, '🎿'], [/nage|natation|piscine/i, '🏊']
  ];

  /* Nombre français ou anglais dans un texte : "11.3 kg", "172,5 mm". */
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v !== 'string') return null;
    const m = /-?\d+(?:[.,]\d+)?/.exec(v);
    return m ? Number.parseFloat(m[0].replace(',', '.')) : null;
  }

  function texte(v) {
    return typeof v === 'string' ? v.replace(/<[^>]*>/g, '').replace(/[ \t]+/g, ' ').trim() : '';
  }

  function premierePhrase(t) {
    const s = texte(t).split('\n')[0];
    const m = /^.*?[.!?](?=\s|$)/.exec(s);
    return (m ? m[0] : s).trim();
  }

  function emojiPour(nature) {
    const hit = EMOJIS.find(function (e) { return e[0].test(nature || ''); });
    return hit ? hit[1] : '🏷️';
  }

  /* --- Lecture des textes techniques ------------------------------------ */

  /* "XS : 154 - 165 cm" -> [{taille:'XS', min:154, max:165}] */
  function parseGuide(t) {
    const out = [];
    const re = /^\s*([A-Z]{1,3})\s*:\s*(\d+)\s*-\s*(\d+)\s*cm/gim;
    let m;
    while ((m = re.exec(t || '')) !== null) out.push({ taille: m[1].toUpperCase(), min: +m[2], max: +m[3] });
    return out;
  }

  /* Listes "par taille" d'un texte : "M/L - 440 mm", "XS : 10,50 Kg".
   * Chaque liste prend pour libellé la ligne terminée par ":" qui la précède. */
  function listesParTaille(t, section) {
    const listes = [];
    let label = '';
    let cur = null;
    String(t || '').split('\n').forEach(function (ligne) {
      const m = /^\s*([A-Z]{1,3}(?:\/[A-Z]{1,3})*)\s*[:-]\s*(\d+(?:[.,]\d+)?)\s*(mm|kg|cm)\b/i.exec(ligne);
      if (m) {
        if (!cur) {
          cur = { section: section || '', label: label, unite: m[3].toLowerCase(), valeurs: {} };
          listes.push(cur);
        }
        m[1].toUpperCase().split('/').forEach(function (tl) { cur.valeurs[tl] = num(m[2]); });
        return;
      }
      cur = null;
      if (/:\s*$/.test(ligne)) label = ligne.replace(/:\s*$/, '').replace(/\s+selon .*$/i, '').trim();
    });
    return listes.filter(function (l) { return l.unite !== 'cm'; });
  }

  function parsePression(t) {
    const mini = /mini\s*:\s*(\d+(?:[.,]\d+)?)\s*bar/i.exec(t || '');
    const maxi = /maxi\s*:\s*(\d+(?:[.,]\d+)?)\s*bar/i.exec(t || '');
    return mini && maxi ? { min: num(mini[1]), max: num(maxi[1]) } : null;
  }

  /* guarantee : "2\nGarantie à vie pour le cadre, 5 ans pour la fourche..." ou 1 */
  function parseGarantie(g) {
    const brut = String(g === undefined || g === null ? '' : g);
    const ans = num(brut);
    const details = [];
    const corps = brut.replace(/^\s*\d+\s*/, '').replace(/^garantie\s*/i, '');
    corps.split(/,|\bet (?=\d|à vie)/).forEach(function (bout) {
      const m = /(à vie|\d+\s*ans?)\s+pour\s+(?:le |la |les |l')?(.+)/i.exec(bout.trim());
      if (m) details.push({ duree: m[1].toLowerCase().replace(/\s+/g, ' '), element: m[2].replace(/\.$/, '').trim() });
    });
    return { ans: ans, details: details };
  }

  function chercheFonction(fonctions, re) {
    return fonctions.find(function (f) { return re.test(f.titre) || re.test(f.texte); });
  }

  /* --- Normalisation d'une fiche Decathlon ------------------------------ */
  function normaliser(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Une fiche produit doit être un objet JSON.');
    if (!texte(raw.webLabel)) throw new Error('Fiche sans nom (webLabel manquant).');
    const models = Array.isArray(raw.models) ? raw.models : [];
    const skus = [];
    models.forEach(function (m) { (m.skus || []).forEach(function (s) { skus.push(s); }); });
    const prix = skus.map(function (s) { return num(s.price); }).filter(function (p) { return p !== null; });
    const prixMin = prix.length ? Math.min.apply(null, prix) : null;
    const avant = [];
    skus.forEach(function (s) {
      (s.informativePrices || []).forEach(function (ip) { if (num(ip.value) !== null) avant.push(num(ip.value)); });
    });
    const prixAvant = avant.length && prixMin !== null && Math.max.apply(null, avant) > prixMin ? Math.max.apply(null, avant) : null;
    const tailles = [];
    skus.forEach(function (s) { if (s.size && tailles.indexOf(s.size) === -1) tailles.push(s.size); });
    const struct = (raw.structurationValues || []).map(function (s) {
      return { type: s.structurationTypeLabel, valeur: s.structurationValueLabel };
    });
    const niveaux = struct.filter(function (s) { return /niveau/i.test(s.type || ''); }).map(function (s) { return s.valeur; });
    const fonctions = (raw.functionalities || []).map(function (f) {
      return { titre: texte(f.functionalityTitle), texte: texte(f.functionalityValue) };
    });
    const avantages = (raw.productBenefits || []).map(function (b) {
      return { titre: texte(b.productBenefitLabel), texte: texte(b.productBenefitValue) };
    });
    const restriction = texte(raw.usageRestriction);
    const chargeTxt = [restriction].concat(avantages.map(function (a) { return a.texte; }))
      .find(function (t) { return /\d+\s*kg/i.test(t) && /(poids|charge)/i.test(t); });
    const guideF = chercheFonction(fonctions, /\d+\s*-\s*\d+\s*cm/);
    const pressionF = chercheFonction(fonctions, /mini\s*:.*bar/i);
    const lot = /lot de (\d+)/i.exec((raw.catchline || '') + ' ' + raw.webLabel + ' ' + models.map(function (m) { return m.webLabel || ''; }).join(' '));
    const co2 = raw.climateImpactKgCO2e;
    const nature = texte(raw.natureLabel) || 'article';
    const couleurs = models.map(function (m, i) {
      const c = (m.colors || [])[0] || {};
      return {
        index: i,
        label: c.colorLabel || m.webLabel || 'modèle ' + (i + 1),
        hexa: /^#[0-9a-f]{6}$/i.test(c.colorHexa || '') ? c.colorHexa : '#888888',
        images: (((m.medias || {}).images || {}).product || []).map(function (im) { return im.url; })
          .filter(function (u) { return /^https:\/\//.test(u || ''); })
      };
    });
    return {
      id: String(raw.supermodelId || texte(raw.webLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-')),
      nom: texte(raw.webLabel),
      marque: texte(raw.brandLabel) || 'DECATHLON',
      nature: nature,
      emoji: emojiPour(nature + ' ' + raw.webLabel),
      accroche: premierePhrase(raw.catchline),
      catchline: texte(raw.catchline),
      pourQui: texte(raw.designedFor) || texte(raw.description),
      niveaux: niveaux,
      expertise: niveaux.some(function (n) { return /confirm|expert|avanc|compét/i.test(n); }),
      prix: prixMin,
      prixAvant: prixAvant,
      prixUnite: skus.length ? num(skus[0].pricePerUnit) : null,
      lot: lot ? +lot[1] : 1,
      tailles: tailles,
      couleurs: couleurs,
      poidsKg: num(raw.communicationWeight),
      note: raw.reviews ? num(raw.reviews.notation) : null,
      nbAvis: raw.reviews ? num(raw.reviews.count) : null,
      avantages: avantages,
      fonctions: fonctions,
      caracteristiques: struct,
      entretien: (raw.careInstructions || []).map(function (c) { return texte(c.name); }).filter(Boolean),
      rangement: texte(raw.storageAdv),
      restriction: restriction,
      chargeMax: chargeTxt ? num(/(\d+)\s*kg/i.exec(chargeTxt)[1]) : null,
      garantie: parseGarantie(raw.guarantee),
      co2: co2 && num(co2.total) !== null ? {
        total: num(co2.total),
        parts: [['Production', co2.production], ['Transport', co2.transport], ['Usage', co2.use], ['Fin de vie', co2.endOfLife]]
          .map(function (p) { return { label: p[0], kg: num(p[1]) || 0 }; })
      } : null,
      sports: (raw.sports || []).map(function (s) { return texte(s.sportLabel); }).filter(Boolean),
      tests: texte(raw.labTests),
      notice: /^https:\/\//.test(raw.notice || '') ? raw.notice : null,
      url: /^https:\/\//.test(raw.url || '') ? raw.url : null,
      composition: models.length ? texte(models[0].composition) : '',
      guide: guideF ? parseGuide(guideF.texte) : [],
      parTaille: fonctions.reduce(function (acc, f) { return acc.concat(listesParTaille(f.texte, f.titre)); }, []),
      pression: pressionF ? parsePression(pressionF.texte) : null
    };
  }

  /* --- Profil caméléon -------------------------------------------------- */

  /* Technicité de 0 à 100 : prix (échelle log), richesse technique, niveau visé. */
  function technicite(p) {
    let s = 0;
    if (p.prix > 0) s += Math.min(40, Math.max(0, Math.log10(p.prix) * 13));
    s += Math.min(24, p.fonctions.length * 4);
    s += Math.min(15, p.avantages.length * 3);
    if (p.expertise) s += 15;
    if (p.guide.length || p.parTaille.length) s += 6;
    return Math.round(Math.min(100, s));
  }

  function luminance(hex) {
    const c = [1, 3, 5].map(function (i) {
      const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function texteSur(hex) {
    return luminance(hex) > 0.35 ? '#111827' : '#ffffff';
  }

  /* La couleur de l'article devient celle de la page, sauf blanc ou noir purs. */
  function couleurTheme(p, mode, index) {
    const c = p.couleurs[index || 0];
    if (c) {
      const l = luminance(c.hexa);
      if (l > 0.06 && l < 0.85) return c.hexa;
    }
    return mode === 'expert' ? '#c2410c' : '#0e7c66';
  }

  const ORDRE = {
    essentiel: ['galerie', 'prix', 'avantages', 'pointure', 'lot', 'entretien', 'co2', 'sports', 'avis', 'cartel'],
    expert: ['galerie', 'prix', 'taille', 'charge', 'pression', 'fiche', 'garantie', 'entretien', 'tests', 'notice', 'avis', 'cartel']
  };

  function disponible(w, p) {
    switch (w) {
      case 'pointure': return p.tailles.some(function (t) { return /^\d+\/\d+$/.test(t); });
      case 'lot': return p.lot > 1;
      case 'taille': return p.guide.length > 0;
      case 'charge': return p.chargeMax !== null;
      case 'pression': return p.pression !== null;
      case 'fiche': return p.fonctions.length > 0;
      case 'garantie': return p.garantie.details.length > 0 || p.garantie.ans > 0;
      case 'entretien': return p.entretien.length > 0;
      case 'co2': return p.co2 !== null;
      case 'sports': return p.sports.length > 0;
      case 'avis': return p.note !== null;
      case 'tests': return p.tests !== '';
      case 'notice': return p.notice !== null;
      case 'avantages': return p.avantages.length > 0;
      default: return true;
    }
  }

  function profil(p, couleurIndex) {
    const score = technicite(p);
    const mode = score >= SEUIL_EXPERT ? 'expert' : 'essentiel';
    const accent = couleurTheme(p, mode, couleurIndex);
    return {
      score: score,
      mode: mode,
      ton: mode === 'expert' ? 'vous' : 'tu',
      accent: accent,
      surAccent: texteSur(accent),
      widgets: ORDRE[mode].filter(function (w) { return disponible(w, p); })
    };
  }

  /* --- Discours --------------------------------------------------------- */
  const MOTS = {
    tu: {
      panier: 'Je les veux !', ajoute: 'C\'est dans ton panier du musée.', taille: 'Ta pointure',
      tailleAide: 'Tape ta pointure, on te dit quelle taille prendre.', avis: 'Ils ont testé pour toi',
      entretien: 'Pour qu\'elles durent longtemps', poids: 'Ton poids (kg)', cartel: 'Ce que le musée en dira en 2046'
    },
    vous: {
      panier: 'Ajouter au panier', ajoute: 'Article ajouté à votre panier du musée.', taille: 'Votre taille (cm)',
      tailleAide: 'Indiquez votre taille : nous calculons le cadre et la configuration associée.', avis: 'Avis des pratiquants',
      entretien: 'Conseils d\'entretien', poids: 'Votre poids (kg)', cartel: 'Cartel du musée, regard de 2046'
    }
  };

  function mots(ton) { return MOTS[ton] || MOTS.vous; }

  function discours(p, prof) {
    const niveau = p.niveaux[0] || 'tous niveaux';
    if (prof.ton === 'tu') {
      const pluriel = /s$/i.test(p.nature);
      return {
        kicker: p.emoji + ' ' + p.nature + ' · ' + niveau,
        titre: p.nom,
        slogan: (pluriel ? 'Simples, solides, prêtes à jouer.' : 'Simple, solide, prêt à jouer.') +
          (p.lot > 1 ? ' Et en lot de ' + p.lot + ' !' : ''),
        intro: p.accroche
      };
    }
    return {
      kicker: p.marque + ' · ' + p.nature + ' · niveau ' + niveau,
      titre: p.nom,
      slogan: p.avantages.slice(0, 3).map(function (a) { return a.titre.charAt(0).toUpperCase() + a.titre.slice(1); }).join(' · '),
      intro: p.catchline.replace(/\n+/g, ' ')
    };
  }

  /* Le produit devient une pièce du musée des réussites de l'Humanité. */
  function cartel(p, prof) {
    const regard = prof.mode === 'expert'
      ? 'En 2046, ce ' + p.nature + ' raconte une réussite discrète : des ingénieurs qui ont rendu la liberté de sortir des routes accessible au plus grand nombre, mesurée, testée, garantie.'
      : 'En 2046, on retient que les grandes réussites tiennent parfois à un détail du quotidien : ici, ' + (p.avantages[0] ? p.avantages[0].texte.charAt(0).toLowerCase() + p.avantages[0].texte.slice(1).replace(/\.$/, '') : 'un objet bien pensé') + '.';
    return {
      inventaire: 'INV-2046-' + p.id,
      titre: p.nom,
      lignes: [
        ['Marque', p.marque],
        ['Nature', p.nature],
        ['Matière', p.composition || 'non précisée'],
        ['Poids', p.poidsKg !== null ? formatNombre(p.poidsKg) + ' kg' : 'non précisé'],
        ['Salle', 'Sport du quotidien']
      ],
      regard: regard
    };
  }

  /* --- Outils interactifs ----------------------------------------------- */
  function formatNombre(n, dec) {
    if (n === null || n === undefined || Number.isNaN(n)) return '';
    let t = n.toFixed(dec === undefined ? 2 : dec);
    if (dec === undefined) t = t.replace(/\.?0+$/, '');
    return t.replace('.', ',').replace(/,00$/, '');
  }

  function formatPrix(n) {
    return n === null ? 'prix non communiqué' : formatNombre(n, 2) + ' €';
  }

  function remise(prix, avant) {
    if (!prix || !avant || avant <= prix) return 0;
    return Math.round((1 - prix / avant) * 100);
  }

  function prixParUnite(prix, lot) {
    if (!prix || !lot) return null;
    return Math.round(prix / lot * 100) / 100;
  }

  /* Pointure 40 -> "39/42" */
  function tailleDepuisPointure(pointure, tailles) {
    const n = num(String(pointure));
    if (n === null) return null;
    const hit = (tailles || []).find(function (t) {
      const m = /^(\d+)\/(\d+)$/.exec(t);
      return m && n >= +m[1] && n <= +m[2];
    });
    return hit || null;
  }

  /* 175 cm -> {taille:'M'} ; entre deux tailles, on conseille la plus petite (consigne Decathlon). */
  function tailleDepuisCm(cm, guide) {
    const n = num(String(cm));
    if (n === null) return null;
    const hits = (guide || []).filter(function (g) { return n >= g.min && n <= g.max; });
    if (!hits.length) return null;
    return { taille: hits[0].taille, entreDeux: hits.length > 1, autre: hits.length > 1 ? hits[1].taille : null };
  }

  function configPourTaille(p, taille) {
    return p.parTaille.filter(function (l) { return l.valeurs[taille] !== undefined; }).map(function (l) {
      const section = l.section.toLowerCase();
      let libelle = l.label.length > 0 && l.label.length <= 40 ? l.label : section;
      if (libelle.length < 12) libelle = section + ' · ' + libelle.toLowerCase();
      return { libelle: libelle.charAt(0).toUpperCase() + libelle.slice(1), valeur: formatNombre(l.valeurs[taille]) + ' ' + l.unite };
    });
  }

  function verifCharge(cycliste, equipement, max) {
    const total = Math.max(0, num(String(cycliste)) || 0) + Math.max(0, num(String(equipement)) || 0);
    return { total: total, max: max, marge: max - total, ok: total <= max, ratio: max ? Math.min(1.5, total / max) : 0 };
  }

  /* Indicatif : interpolation linéaire entre la pression mini (cycliste léger)
   * et la pression maxi (charge maximale) données par le fabricant. */
  function pressionConseillee(poids, pression, chargeMax) {
    const n = num(String(poids));
    if (n === null || !pression) return null;
    const haut = chargeMax || 110;
    const r = Math.min(1, Math.max(0, (n - POIDS_LEGER) / (haut - POIDS_LEGER)));
    return Math.round((pression.min + r * (pression.max - pression.min)) * 10) / 10;
  }

  function co2Parts(co2) {
    if (!co2) return [];
    const somme = co2.parts.reduce(function (s, p) { return s + p.kg; }, 0) || 1;
    return co2.parts.map(function (p) { return { label: p.label, kg: p.kg, pct: Math.round(p.kg / somme * 100) }; });
  }

  function etoiles(note) {
    const n = Math.round(Math.max(0, Math.min(5, num(String(note)) || 0)));
    return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  }

  /* Accepte une fiche Decathlon complète (objet ou tableau d'objets). */
  function importer(json) {
    let data;
    try { data = JSON.parse(json); } catch (e) { throw new Error('Ce texte n\'est pas du JSON valide.'); }
    const liste = Array.isArray(data) ? data : [data];
    if (!liste.length) throw new Error('Aucune fiche dans ce JSON.');
    return liste.map(normaliser);
  }

  return {
    SEUIL_EXPERT: SEUIL_EXPERT,
    num: num, texte: texte, premierePhrase: premierePhrase, emojiPour: emojiPour,
    parseGuide: parseGuide, listesParTaille: listesParTaille, parsePression: parsePression, parseGarantie: parseGarantie,
    normaliser: normaliser, technicite: technicite, luminance: luminance, texteSur: texteSur, profil: profil,
    mots: mots, discours: discours, cartel: cartel,
    formatNombre: formatNombre, formatPrix: formatPrix, remise: remise, prixParUnite: prixParUnite,
    tailleDepuisPointure: tailleDepuisPointure, tailleDepuisCm: tailleDepuisCm, configPourTaille: configPourTaille,
    verifCharge: verifCharge, pressionConseillee: pressionConseillee, co2Parts: co2Parts, etoiles: etoiles,
    importer: importer
  };
});
