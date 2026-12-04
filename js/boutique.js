/* Boutique du musée : affichage de la vitrine caméléon (DOM). La logique est dans js/lib/produit-core.js. */
(function (root) {
  'use strict';
  const doc = root.document;
  const C = root.ProduitCore;
  const $ = function (s) { return doc.querySelector(s); };

  const S = { produits: [], courant: 0, couleur: 0, panier: 0 };

  const EXEMPLE = {
    supermodelId: 'exemple-sac',
    webLabel: 'Sac à dos de randonnée 20 L',
    brandLabel: 'QUECHUA',
    natureLabel: 'sac à dos',
    catchline: 'Un sac léger pour les balades à la journée.',
    structurationValues: [{ structurationTypeLabel: 'niveau de pratique', structurationValueLabel: 'débutant' }],
    productBenefits: [{ productBenefitLabel: 'légèreté', productBenefitValue: 'Seulement 300 g.' }],
    careInstructions: [{ name: 'Lavage à la main.' }],
    communicationWeight: '0.3 kg',
    models: [{ colors: [{ colorLabel: 'bleu', colorHexa: '#2563EB' }], skus: [{ size: 'Unique', price: 12.99 }] }]
  };

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c];
    });
  }

  function carte(classe, titre, corps) {
    return '<section class="bq-carte ' + classe + '"><h2>' + esc(titre) + '</h2>' + corps + '</section>';
  }

  /* --- Widgets : chacun renvoie le HTML d'une carte ---------------------- */
  const W = {
    galerie: function (p, prof) {
      const c = p.couleurs[S.couleur] || { images: [], label: '' };
      const img = c.images[0];
      const d = C.discours(p, prof);
      const vignettes = c.images.slice(1).map(function (u, i) {
        return '<img src="' + esc(u) + '" alt="' + esc(p.nom + ', vue ' + (i + 2)) + '" loading="lazy" width="96" height="96">';
      }).join('');
      const pastilles = p.couleurs.length > 1 ? '<div class="bq-couleurs" role="group" aria-label="Couleurs">' + p.couleurs.map(function (k) {
        return '<button type="button" class="bq-pastille" data-act="couleur" data-i="' + k.index + '" aria-pressed="' + (k.index === S.couleur) +
          '" style="--c:' + esc(k.hexa) + '" title="' + esc(k.label) + '"><span class="sr">' + esc(k.label) + '</span></button>';
      }).join('') + '</div>' : '';
      return '<section class="bq-carte bq-galerie">' +
        '<div class="bq-photo">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(p.nom + ', ' + c.label) + '" width="480" height="480">' : '<span class="bq-emoji" aria-hidden="true">' + p.emoji + '</span>') + '</div>' +
        '<div class="bq-titre"><p class="kicker">' + esc(d.kicker) + '</p><h2>' + esc(d.titre) + '</h2>' +
        '<p class="bq-slogan">' + esc(d.slogan) + '</p><p>' + esc(d.intro) + '</p>' + pastilles +
        (vignettes ? '<div class="bq-vignettes">' + vignettes + '</div>' : '') + '</div></section>';
    },

    prix: function (p, prof) {
      const m = C.mots(prof.ton);
      const r = C.remise(p.prix, p.prixAvant);
      const unite = p.lot > 1 ? '<p class="bq-unite">soit ' + esc(C.formatPrix(C.prixParUnite(p.prix, p.lot))) + ' la paire</p>' : '';
      return carte('bq-prix', prof.ton === 'tu' ? 'Combien ?' : 'Prix',
        '<p class="bq-montant">' + esc(C.formatPrix(p.prix)) +
        (r ? ' <del>' + esc(C.formatPrix(p.prixAvant)) + '</del> <span class="bq-badge">-' + r + ' %</span>' : '') + '</p>' + unite +
        (p.tailles.length ? '<p class="bq-tailles">Tailles : ' + p.tailles.map(esc).join(' · ') + '</p>' : '') +
        '<button class="btn" type="button" data-act="panier">' + esc(m.panier) + '</button>');
    },

    avantages: function (p, prof) {
      return carte('bq-avantages', prof.ton === 'tu' ? 'Pourquoi tu vas les aimer' : 'Points forts',
        '<ul>' + p.avantages.map(function (a) {
          return '<li><strong>' + esc(a.titre) + '</strong><span>' + esc(a.texte) + '</span></li>';
        }).join('') + '</ul>');
    },

    pointure: function (p, prof) {
      const m = C.mots(prof.ton);
      return carte('bq-outil', m.taille,
        '<p>' + esc(m.tailleAide) + '</p><label for="bq-pointure">Pointure</label> ' +
        '<input id="bq-pointure" type="number" inputmode="numeric" min="20" max="55" data-act="pointure" placeholder="40">' +
        '<output id="bq-pointure-res" for="bq-pointure" class="bq-res"></output>');
    },

    lot: function (p) {
      return carte('bq-lot', 'Lot de ' + p.lot,
        '<p class="bq-paires" aria-hidden="true">' + Array(p.lot + 1).join(p.emoji) + '</p>' +
        '<p>Une paire pour le match, une pour l\'entraînement, une au sale. Plus d\'excuse.</p>');
    },

    entretien: function (p, prof) {
      const m = C.mots(prof.ton);
      const items = p.entretien.map(function (e, i) {
        return prof.ton === 'tu'
          ? '<li><label><input type="checkbox" data-act="coche" data-i="' + i + '"> ' + esc(e) + '</label></li>'
          : '<li>' + esc(e) + '</li>';
      }).join('');
      return carte('bq-entretien', m.entretien, '<ul>' + items + '</ul>' + (p.rangement ? '<p class="bq-note">' + esc(p.rangement) + '</p>' : ''));
    },

    co2: function (p) {
      const parts = C.co2Parts(p.co2);
      return carte('bq-co2', 'Empreinte climat',
        '<p class="bq-montant">' + esc(C.formatNombre(p.co2.total, 2)) + ' kg CO₂e</p>' +
        '<div class="bq-barre" role="img" aria-label="Répartition de l\'empreinte">' + parts.map(function (x, i) {
          return '<span class="bq-seg s' + i + '" style="width:' + x.pct + '%"></span>';
        }).join('') + '</div><ul class="bq-legende">' + parts.map(function (x, i) {
          return '<li><span class="bq-puce s' + i + '"></span>' + esc(x.label) + ' : ' + esc(C.formatNombre(x.kg, 2)) + ' kg (' + x.pct + ' %)</li>';
        }).join('') + '</ul><p class="bq-note">Données de la fiche Decathlon.</p>');
    },

    sports: function (p, prof) {
      return carte('bq-sports', prof.ton === 'tu' ? 'Tu peux jouer à' : 'Pratiques',
        '<p class="bq-chips">' + p.sports.map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join('') + '</p>');
    },

    avis: function (p, prof) {
      const m = C.mots(prof.ton);
      return carte('bq-avis', m.avis,
        '<p class="bq-etoiles" aria-hidden="true">' + C.etoiles(p.note) + '</p><p><strong>' + esc(C.formatNombre(p.note, 2)) +
        ' / 5</strong> sur ' + esc(p.nbAvis) + ' avis</p>');
    },

    taille: function (p, prof) {
      const m = C.mots(prof.ton);
      return carte('bq-outil', 'Taille et configuration',
        '<p>' + esc(m.tailleAide) + '</p><label for="bq-cm">' + esc(m.taille) + '</label> ' +
        '<input id="bq-cm" type="number" inputmode="numeric" min="120" max="220" data-act="cm" placeholder="175">' +
        '<output id="bq-cm-res" for="bq-cm" class="bq-res"></output><div id="bq-config"></div>');
    },

    charge: function (p, prof) {
      const m = C.mots(prof.ton);
      return carte('bq-outil', 'Charge maximale : ' + p.chargeMax + ' kg',
        '<p>' + esc(p.restriction || 'Cycliste et chargement compris.') + '</p>' +
        '<label for="bq-poids">' + esc(m.poids) + '</label> <input id="bq-poids" type="number" min="0" max="200" data-act="charge" placeholder="75"> ' +
        '<label for="bq-sacoches">Sacoches et équipement (kg)</label> <input id="bq-sacoches" type="number" min="0" max="80" data-act="charge" placeholder="8">' +
        '<div class="bq-jauge" aria-hidden="true"><span id="bq-jauge"></span></div><output id="bq-charge-res" class="bq-res"></output>');
    },

    pression: function (p) {
      return carte('bq-outil', 'Pression des pneus',
        '<p>Plage du fabricant : ' + esc(C.formatNombre(p.pression.min)) + ' à ' + esc(C.formatNombre(p.pression.max)) + ' bar (chambre à air).</p>' +
        '<label for="bq-pression">Poids cycliste et chargement (kg)</label> <input id="bq-pression" type="number" min="30" max="150" data-act="pression" placeholder="80">' +
        '<output id="bq-pression-res" class="bq-res"></output><p class="bq-note">Valeur indicative, calculée entre le mini et le maxi du fabricant.</p>');
    },

    fiche: function (p) {
      return carte('bq-fiche', 'Fiche technique',
        p.fonctions.map(function (f, i) {
          return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.titre) + '</summary><p>' + esc(f.texte) + '</p></details>';
        }).join(''));
    },

    garantie: function (p) {
      const items = p.garantie.details.length ? p.garantie.details : [{ duree: p.garantie.ans + ' ans', element: 'l\'article' }];
      return carte('bq-garantie', 'Garantie',
        '<ol class="bq-frise">' + items.map(function (g) {
          return '<li><strong>' + esc(g.duree) + '</strong><span>' + esc(g.element) + '</span></li>';
        }).join('') + '</ol>');
    },

    tests: function (p) {
      return carte('bq-tests', 'Testé avant d\'être vendu', '<p>' + esc(p.tests) + '</p>');
    },

    notice: function (p) {
      return carte('bq-notice', 'Notice', '<p><a href="' + esc(p.notice) + '" target="_blank" rel="noopener noreferrer">Télécharger la notice (PDF)</a></p>');
    },

    cartel: function (p, prof) {
      const c = C.cartel(p, prof);
      return '<aside class="bq-carte bq-cartel" aria-label="Cartel du musée"><p class="kicker">' + esc(C.mots(prof.ton).cartel) + '</p>' +
        '<h2>' + esc(c.titre) + '</h2><p class="bq-inv">' + esc(c.inventaire) + '</p><dl>' + c.lignes.map(function (l) {
          return '<dt>' + esc(l[0]) + '</dt><dd>' + esc(l[1]) + '</dd>';
        }).join('') + '</dl><p class="bq-regard">« ' + esc(c.regard) + ' »</p><p class="bq-note">Regard imaginé depuis 2046.</p></aside>';
    }
  };

  /* --- Rendu ------------------------------------------------------------ */
  function boutons() {
    $('#bq-produits').innerHTML = S.produits.map(function (p, i) {
      return '<button type="button" class="chip" data-i="' + i + '" aria-pressed="' + (i === S.courant) + '">' + p.emoji + ' ' + esc(p.nom) + '</button>';
    }).join('');
  }

  function render() {
    const p = S.produits[S.courant];
    const prof = C.profil(p, S.couleur);
    const v = $('#vitrine');
    v.dataset.mode = prof.mode;
    v.style.setProperty('--bq-accent', prof.accent);
    v.style.setProperty('--bq-sur-accent', prof.surAccent);
    v.innerHTML = prof.widgets.map(function (w) { return W[w](p, prof); }).join('');
    $('#bq-diag').innerHTML = 'Technicité mesurée : <strong>' + prof.score + ' / 100</strong>, gabarit <strong>' +
      (prof.mode === 'expert' ? 'Expert' : 'Essentiel') + '</strong>, ' + (prof.ton === 'tu' ? 'tutoiement' : 'vouvoiement') +
      ', ' + prof.widgets.length + ' outils.<span class="bq-gauge" aria-hidden="true"><span style="width:' + prof.score + '%"></span></span>';
    boutons();
    v.classList.remove('bq-morph');
    void v.offsetWidth;
    v.classList.add('bq-morph');
    return prof;
  }

  function choisir(i) {
    S.courant = Math.max(0, Math.min(S.produits.length - 1, i));
    S.couleur = 0;
    try { root.history.replaceState(null, '', '#p=' + S.courant); } catch (e) { /* page ouverte en fichier local */ }
    return render();
  }

  function toast(msg) {
    const t = $('#bq-toast');
    t.textContent = msg;
    t.classList.add('on');
    root.clearTimeout(toast.t);
    toast.t = root.setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* --- Outils ----------------------------------------------------------- */
  function valeur(id) { const el = $(id); return el ? el.value : ''; }

  const OUTILS = {
    pointure: function (p) {
      const t = C.tailleDepuisPointure(valeur('#bq-pointure'), p.tailles);
      const bornes = p.tailles.filter(function (x) { return /^\d+\/\d+$/.test(x); });
      $('#bq-pointure-res').textContent = t ? 'Prends la taille ' + t + ' 👌'
        : 'Tape une pointure entre ' + bornes[0].split('/')[0] + ' et ' + bornes[bornes.length - 1].split('/')[1] + '.';
    },
    cm: function (p) {
      const r = C.tailleDepuisCm(valeur('#bq-cm'), p.guide);
      const res = $('#bq-cm-res');
      const conf = $('#bq-config');
      if (!r) {
        res.textContent = 'Taille hors du guide (' + p.guide[0].min + ' à ' + p.guide[p.guide.length - 1].max + ' cm).';
        conf.innerHTML = '';
        return;
      }
      res.textContent = 'Taille conseillée : ' + r.taille + (r.entreDeux ? ' (entre ' + r.taille + ' et ' + r.autre + ', la plus petite est plus maniable en gravel)' : '') + '.';
      const lignes = C.configPourTaille(p, r.taille);
      conf.innerHTML = lignes.length ? '<table class="bq-table"><caption>Votre configuration en ' + esc(r.taille) + '</caption><tbody>' + lignes.map(function (l) {
        return '<tr><th scope="row">' + esc(l.libelle) + '</th><td>' + esc(l.valeur) + '</td></tr>';
      }).join('') + '</tbody></table>' : '';
    },
    charge: function (p) {
      const r = C.verifCharge(valeur('#bq-poids'), valeur('#bq-sacoches'), p.chargeMax);
      $('#bq-jauge').style.width = Math.round(Math.min(1, r.ratio) * 100) + '%';
      $('#bq-jauge').className = r.ok ? '' : 'trop';
      $('#bq-charge-res').textContent = r.ok
        ? 'Total ' + C.formatNombre(r.total) + ' kg : il vous reste ' + C.formatNombre(r.marge) + ' kg de marge.'
        : 'Total ' + C.formatNombre(r.total) + ' kg : ' + C.formatNombre(-r.marge) + ' kg au-dessus de la limite. Allégez le chargement.';
    },
    pression: function (p) {
      const b = C.pressionConseillee(valeur('#bq-pression'), p.pression, p.chargeMax);
      $('#bq-pression-res').textContent = b === null ? '' : 'Pression indicative : ' + C.formatNombre(b) + ' bar.';
    }
  };

  function onInput(e) {
    const act = e.target.dataset.act;
    if (OUTILS[act]) OUTILS[act](S.produits[S.courant]);
  }

  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    if (b.dataset.act === 'couleur') {
      S.couleur = +b.dataset.i;
      render();
      const pressed = $('#vitrine .bq-pastille[aria-pressed="true"]');
      if (pressed) pressed.focus();
    } else if (b.dataset.act === 'panier') {
      S.panier += 1;
      toast(C.mots(C.profil(S.produits[S.courant]).ton).ajoute + ' (' + S.panier + ')');
    }
  }

  function onChange(e) {
    if (e.target.dataset.act !== 'coche') return;
    const toutes = Array.from(doc.querySelectorAll('#vitrine [data-act="coche"]'));
    if (toutes.every(function (c) { return c.checked; })) toast('Bravo, tes chaussettes vont durer ! 🧦');
  }

  function importer() {
    const err = $('#bq-erreur');
    err.textContent = '';
    try {
      const nouveaux = C.importer(valeur('#bq-json'));
      S.produits = S.produits.concat(nouveaux);
      choisir(S.produits.length - nouveaux.length);
      toast('Nouvel article exposé : ' + nouveaux[0].nom);
      $('#vitrine').focus();
    } catch (e) {
      err.textContent = e.message;
    }
  }

  function init() {
    if (!$('#vitrine') || !C) return null;
    S.produits = (root.MuseeProduits || []).map(C.normaliser);
    S.courant = 0;
    S.couleur = 0;
    S.panier = 0;
    $('#bq-produits').addEventListener('click', function (e) {
      const b = e.target.closest('button[data-i]');
      if (b) choisir(+b.dataset.i);
    });
    $('#vitrine').addEventListener('input', onInput);
    $('#vitrine').addEventListener('click', onClick);
    $('#vitrine').addEventListener('change', onChange);
    $('#bq-importer').addEventListener('click', importer);
    $('#bq-exemple').addEventListener('click', function () { $('#bq-json').value = JSON.stringify(EXEMPLE, null, 2); });
    const m = /p=(\d+)/.exec(root.location.hash || '');
    return choisir(m ? +m[1] : 0);
  }

  root.Boutique = { init: init, choisir: choisir, render: render, state: S, widgets: W, outils: OUTILS, exemple: EXEMPLE };
  init();
})(globalThis);
