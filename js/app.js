/* Musée 2046 : liaison entre l'interface et la logique (js/lib). Aucune donnée envoyée. */
(function (root) {
  'use strict';
  const doc = root.document;
  const Core = root.MuseeCore;
  const Data = root.MuseeData;
  const $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  const $$ = function (sel, ctx) { return Array.from((ctx || doc).querySelectorAll(sel)); };
  const store = Core.createStore(root.localStorage);
  const byId = Core.indexById(Data.OEUVRES);

  /* ---------------- Accessibilité : texte, thème, animations ---------------- */
  const html = doc.documentElement;
  const prefs = store.get('musee-prefs', { zoom: 1, theme: 'clair', calme: false });

  function applyPrefs() {
    html.style.setProperty('--zoom', prefs.zoom);
    html.dataset.theme = prefs.theme;
    html.classList.toggle('calme', Boolean(prefs.calme));
    const sombre = prefs.theme === 'sombre';
    $('#theme').textContent = sombre ? 'Mode clair' : 'Mode sombre';
    $('#theme').setAttribute('aria-pressed', String(sombre));
    $('#opt-anim').checked = Boolean(prefs.calme);
    store.set('musee-prefs', prefs);
  }
  $('#txt-plus').addEventListener('click', function () { prefs.zoom = Core.clampZoom(prefs.zoom, 0.1); applyPrefs(); });
  $('#txt-moins').addEventListener('click', function () { prefs.zoom = Core.clampZoom(prefs.zoom, -0.1); applyPrefs(); });
  $('#theme').addEventListener('click', function () { prefs.theme = Core.toggleTheme(prefs.theme); applyPrefs(); });
  $('#opt-anim').addEventListener('change', function (e) { prefs.calme = e.target.checked; applyPrefs(); });
  applyPrefs();

  /* ---------------- Voix (synthèse vocale du navigateur) ---------------- */
  const voixOK = 'speechSynthesis' in root && typeof root.SpeechSynthesisUtterance === 'function';
  function parler(txt) {
    if (!voixOK) return false;
    root.speechSynthesis.cancel();
    const u = new root.SpeechSynthesisUtterance(txt);
    u.lang = 'fr-FR';
    root.speechSynthesis.speak(u);
    return true;
  }
  function taire() { if (voixOK) root.speechSynthesis.cancel(); }

  /* ---------------- Salles : cartes, filtres, recherche ---------------- */
  let salleActive = 'toutes';
  const grille = $('#oeuvres');

  function carte(o) {
    const a = doc.createElement('article');
    a.className = 'card';
    a.dataset.id = o.id;
    const emoji = doc.createElement('p');
    emoji.className = 'emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = o.e;
    const badges = doc.createElement('p');
    const an = doc.createElement('span');
    an.className = o.futur ? 'badge futur' : 'badge';
    an.textContent = o.an;
    const salle = doc.createElement('span');
    salle.className = 'badge';
    salle.textContent = Data.SALLES[o.salle];
    badges.append(an, salle);
    const titre = doc.createElement('h3');
    titre.textContent = o.t;
    const resume = doc.createElement('p');
    resume.className = 'resume';
    resume.textContent = o.d;
    const bouton = doc.createElement('button');
    bouton.type = 'button';
    bouton.className = 'btn small';
    bouton.textContent = 'Voir la fiche';
    bouton.addEventListener('click', function () { ouvrirFiche(o.id); });
    a.append(emoji, badges, titre, resume, bouton);
    return a;
  }
  Data.OEUVRES.forEach(function (o) { grille.appendChild(carte(o)); });

  function filtrer() {
    const visibles = new Set(Core.filterOeuvres(Data.OEUVRES, Data.SALLES, { salle: salleActive, query: $('#recherche').value }).map(function (o) { return o.id; }));
    $$('.card[data-id]', grille).forEach(function (c) { c.hidden = !visibles.has(c.dataset.id); });
    $('#resultat').textContent = Core.resultLabel(visibles.size);
  }
  function choisirSalle(s) {
    salleActive = s;
    $$('[data-salle]').forEach(function (b) {
      const on = b.dataset.salle === s;
      b.classList.toggle('actif', on);
      b.setAttribute('aria-pressed', String(on));
    });
    filtrer();
  }
  $$('[data-salle]').forEach(function (b) { b.addEventListener('click', function () { choisirSalle(b.dataset.salle); }); });
  $('#recherche').addEventListener('input', filtrer);
  filtrer();
  $('#nb-reussites').textContent = Data.OEUVRES.length;

  /* ---------------- Fiche d'une œuvre + Mon parcours ---------------- */
  let parcours = store.get('musee-parcours', []).filter(function (id) { return byId[id]; });
  let ficheId = null;
  const dlg = $('#fiche');

  function ouvrirFiche(id) {
    const o = byId[id];
    ficheId = id;
    $('#fiche-meta').textContent = o.an + ' · Salle ' + Data.SALLES[o.salle] + (o.futur ? ' · rapporté de 2046' : '');
    $('#fiche-titre').textContent = o.e + ' ' + o.t;
    $('#fiche-texte').textContent = o.d;
    $('#fiche-src').textContent = o.futur
      ? 'Réussite imaginée : nous l\'avons « vue » pendant notre voyage en 2046.'
      : 'Source : ' + o.s + '.';
    majBoutonFiche();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
  function majBoutonFiche() {
    $('#fiche-ajout').textContent = parcours.includes(ficheId) ? 'Retirer de mon parcours' : 'Ajouter à mon parcours';
  }
  function fermerFiche() {
    taire();
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }
  $('#fiche-fermer').addEventListener('click', fermerFiche);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) fermerFiche(); });
  $('#fiche-ecouter').addEventListener('click', function () {
    const o = byId[ficheId];
    parler(o.an + '. ' + o.t + '. ' + o.d);
  });
  $('#fiche-ajout').addEventListener('click', function () {
    parcours = Core.toggleId(parcours, ficheId);
    sauverParcours();
    majBoutonFiche();
  });

  function sauverParcours() {
    store.set('musee-parcours', parcours);
    afficherParcours();
  }
  function ligneParcours(id) {
    const o = byId[id];
    const li = doc.createElement('li');
    const sp = doc.createElement('span');
    sp.textContent = o.e + ' ' + o.an + ' · ' + o.t;
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'btn ghost small';
    b.textContent = 'Retirer';
    b.setAttribute('aria-label', 'Retirer ' + o.t + ' du parcours');
    b.addEventListener('click', function () { parcours = Core.toggleId(parcours, id); sauverParcours(); });
    li.append(sp, b);
    return li;
  }
  function afficherParcours() {
    const ul = $('#liste-parcours');
    ul.replaceChildren();
    $('#nb-parcours').textContent = parcours.length;
    if (!parcours.length) {
      const li = doc.createElement('li');
      li.className = 'vide';
      li.textContent = 'Votre parcours est vide pour l\'instant. Ouvrez une fiche pour y ajouter une œuvre.';
      ul.appendChild(li);
      return;
    }
    parcours.forEach(function (id) { ul.appendChild(ligneParcours(id)); });
  }
  $('#btn-imprimer').addEventListener('click', function () { root.print(); });
  $('#btn-vider').addEventListener('click', function () { parcours = []; sauverParcours(); });
  afficherParcours();

  /* ---------------- Frise chronologique ---------------- */
  const frise = $('#liste-frise');
  Core.sortByYear(Data.OEUVRES).forEach(function (o) {
    const li = doc.createElement('li');
    li.dataset.an = o.an;
    if (o.futur) li.className = 'futur';
    const an = doc.createElement('span');
    an.className = 'an';
    an.textContent = o.an;
    li.append(an, doc.createTextNode(o.t));
    frise.appendChild(li);
  });
  $('#annee').addEventListener('input', function (e) {
    const max = Number(e.target.value);
    $('#annee-val').textContent = max;
    $$('li', frise).forEach(function (li) { li.hidden = Number(li.dataset.an) > max; });
  });

  /* ---------------- Exposition éphémère ---------------- */
  let expoI = Core.expoIndex(Date.now(), Data.EXPOS.length);
  function montrerExpo() {
    const x = Data.EXPOS[expoI];
    $('#expo-emoji').textContent = x.e;
    $('#expo-titre').textContent = x.t;
    $('#expo-texte').textContent = x.d;
  }
  $('#expo-suivante').addEventListener('click', function () { expoI = Core.nextIndex(expoI, Data.EXPOS.length); montrerExpo(); });
  montrerExpo();

  /* ---------------- Quiz : réel ou vu en 2046 ? ---------------- */
  const QUIZ_TAILLE = 8;
  let quiz = [];
  let qi = 0;
  let score = 0;
  let repondu = false;
  const boutonsRep = $$('[data-rep]');
  const suivant = $('#quiz-suivant');

  function nouveauQuiz() {
    quiz = Core.shuffle(Data.OEUVRES).slice(0, QUIZ_TAILLE);
    qi = 0;
    score = 0;
    montrerQuestion();
  }
  function montrerQuestion() {
    repondu = false;
    const o = quiz[qi];
    $('#quiz-num').textContent = 'Question ' + (qi + 1) + ' sur ' + quiz.length + ' · score ' + score;
    $('#quiz-q').textContent = o.e + ' ' + o.t;
    $('#quiz-fb').textContent = '';
    $('#quiz-fb').className = 'quiz-fb';
    suivant.hidden = true;
    boutonsRep.forEach(function (b) { b.disabled = false; });
  }
  function repondre(rep) {
    if (repondu) return;
    repondu = true;
    const o = quiz[qi];
    const ok = Core.checkAnswer(o, rep);
    if (ok) score++;
    $('#quiz-fb').className = 'quiz-fb ' + (ok ? 'ok' : 'ko');
    $('#quiz-fb').textContent = Core.quizFeedback(o, ok);
    boutonsRep.forEach(function (b) { b.disabled = true; });
    suivant.hidden = false;
    suivant.textContent = qi < quiz.length - 1 ? 'Question suivante' : 'Voir mon résultat';
  }
  function quizSuivant() {
    if (qi < quiz.length - 1) { qi++; montrerQuestion(); return; }
    if (suivant.textContent === 'Rejouer') { nouveauQuiz(); return; }
    const r = Core.quizResult(score, quiz.length);
    $('#quiz-num').textContent = 'Résultat';
    $('#quiz-q').textContent = r.title;
    $('#quiz-fb').textContent = r.message;
    suivant.textContent = 'Rejouer';
  }
  boutonsRep.forEach(function (b) { b.addEventListener('click', function () { repondre(b.dataset.rep); }); });
  suivant.addEventListener('click', quizSuivant);
  nouveauQuiz();

  /* ---------------- Livre d'or (enregistré sur l'appareil) ---------------- */
  const EXEMPLE = [{ nom: 'Exemple', msg: 'En 2046, j\'aimerais voir une salle sur les inventions des élèves de mon lycée.', date: '03/12/2026', pub: true }];
  const livre = store.get('musee-livre', EXEMPLE);
  function afficherLivre() {
    const ul = $('#messages');
    ul.replaceChildren();
    Core.publicEntries(livre, 6).forEach(function (m) {
      const li = doc.createElement('li');
      const p = doc.createElement('p');
      p.textContent = '« ' + m.msg + ' »';
      const s = doc.createElement('small');
      s.textContent = m.nom + ', le ' + m.date;
      li.append(p, s);
      ul.appendChild(li);
    });
  }
  $('#form-livre').addEventListener('submit', function (e) {
    e.preventDefault();
    const info = $('#form-info');
    const v = Core.validateMessage($('#nom').value, $('#msg').value);
    if (!v.ok) {
      info.textContent = v.error;
      $('#' + v.field).focus();
      return;
    }
    const pub = $('#publier').checked;
    livre.push(Core.makeEntry(v.nom, v.msg, pub, new Date()));
    store.set('musee-livre', livre);
    afficherLivre();
    e.target.reset();
    $('#publier').checked = true;
    info.textContent = pub ? 'Merci ! Votre message est affiché dans le livre d\'or.' : 'Merci ! Votre message est enregistré sans être affiché.';
  });
  afficherLivre();

  /* ---------------- Visites guidées (voix en option) ---------------- */
  const TOURS = {
    express: [
      { sel: '#accueil', t: 'Bienvenue au Musée 2046', d: 'Nous revenons de 2046. Voici ce que l\'humanité a réussi en quarante ans, et ce qu\'elle réussira encore.' },
      { sel: '#salles', t: 'Les salles thématiques', d: 'Santé, climat, espace, savoir, société : filtrez les salles ou cherchez une œuvre, puis ouvrez sa fiche.' },
      { sel: '#frise', t: 'La frise du temps', d: 'Faites glisser le curseur pour remonter le temps de 2046 jusqu\'à 2006.' },
      { sel: '#collections', t: 'Les collections insolites', d: 'Ouvrez les vitrines : inventions nées d\'un échec, inventeurs excentriques, collectifs anonymes.' },
      { sel: '#livre', t: 'À vous de jouer', d: 'Quelle réussite aimeriez-vous voir au musée en 2046 ? Écrivez-la dans le livre d\'or.' }
    ],
    espace: [
      { sel: '#salles', t: 'Salle de l\'espace', d: 'Direction les étoiles. La salle est filtrée pour vous.', avant: function () { choisirSalle('espace'); } },
      { sel: '[data-id="curiosity"]', t: '2012 : Curiosity', d: byId.curiosity.d },
      { sel: '[data-id="philae"]', t: '2014 : Philae', d: byId.philae.d },
      { sel: '[data-id="trounoir"]', t: '2019 : un trou noir en photo', d: byId.trounoir.d },
      { sel: '[data-id="webb"]', t: '2021 : James Webb', d: byId.webb.d },
      { sel: '[data-id="f-mars"]', t: '2037 : autour de Mars', d: 'Ce que nous avons vu en 2046 : ' + byId['f-mars'].d }
    ],
    hasard: [
      { sel: '#collections', t: 'Le cabinet des hasards', d: 'Ouvrons les vitrines ensemble.', avant: function () { $$('#collections details').forEach(function (d) { d.open = true; }); } },
      { sel: '#collections details', t: 'Les erreurs géniales', d: 'Une colle trop faible est devenue le Post-it. Un chocolat fondu a inspiré le micro-ondes.' },
      { sel: '#expo', t: 'L\'exposition du jour', d: 'Elle change chaque jour. Cliquez pour voir la suivante.' },
      { sel: '#quiz', t: 'Réel ou futur ?', d: 'Testez-vous : savez-vous distinguer le passé du futur ?' }
    ]
  };
  let tour = null;
  let etape = 0;
  let voix = false;
  let surligne = null;

  function lancerTour(nom, avecVoix) {
    tour = TOURS[nom];
    etape = 0;
    voix = Boolean(avecVoix) && voixOK;
    $('#guide-voix').setAttribute('aria-pressed', String(voix));
    $('#guide').hidden = false;
    montrerEtape();
  }
  function montrerEtape() {
    const st = tour[etape];
    if (st.avant) st.avant();
    if (surligne) surligne.classList.remove('surligne');
    surligne = $(st.sel);
    if (surligne) {
      surligne.classList.add('surligne');
      if (surligne.scrollIntoView) surligne.scrollIntoView({ behavior: prefs.calme ? 'auto' : 'smooth', block: 'center' });
    }
    $('#guide-etape').textContent = 'Étape ' + (etape + 1) + ' sur ' + tour.length;
    $('#guide-titre').textContent = st.t;
    $('#guide-texte').textContent = st.d;
    $('#guide-prec').disabled = etape === 0;
    $('#guide-suiv').textContent = etape === tour.length - 1 ? 'Terminer' : 'Suivant';
    if (voix) parler(st.t + '. ' + st.d);
    else taire();
  }
  function finTour() {
    taire();
    $('#guide').hidden = true;
    if (surligne) surligne.classList.remove('surligne');
    surligne = null;
    tour = null;
    $('#btn-audio').setAttribute('aria-pressed', 'false');
  }
  $('#guide-suiv').addEventListener('click', function () {
    if (etape < tour.length - 1) { etape++; montrerEtape(); } else finTour();
  });
  $('#guide-prec').addEventListener('click', function () { if (etape > 0) { etape--; montrerEtape(); } });
  $('#guide-fin').addEventListener('click', finTour);
  $('#guide-voix').addEventListener('click', function (e) {
    if (!voixOK) {
      $('#guide-texte').textContent = tour[etape].d + ' (La voix n\'est pas disponible sur ce navigateur.)';
      return;
    }
    voix = !voix;
    e.currentTarget.setAttribute('aria-pressed', String(voix));
    if (voix) parler(tour[etape].t + '. ' + tour[etape].d);
    else taire();
  });
  $$('[data-tour]').forEach(function (b) { b.addEventListener('click', function () { lancerTour(b.dataset.tour, false); }); });
  $('#btn-visite').addEventListener('click', function () { lancerTour('express', false); });
  $('#btn-audio').addEventListener('click', function (e) { e.currentTarget.setAttribute('aria-pressed', 'true'); lancerTour('express', true); });
  doc.addEventListener('keydown', function (e) {
    const jeuActif = root.Pingu && root.Pingu.state;
    if (e.key === 'Escape' && tour && !jeuActif) finTour();
  });

  /* ---------------- Jeu Pingu (défi KPS) ---------------- */
  $('#btn-jeu').addEventListener('click', function () {
    if (tour) finTour();
    if (root.Pingu) root.Pingu.start();
  });

  /* ---------------- Casse-site (défi Capgemini) ---------------- */
  $('#btn-casse').addEventListener('click', function () {
    if (tour) finTour();
    if (root.CasseSite) root.CasseSite.start();
  });

  /* Accès pour les tests automatisés */
  root.MuseeApp = { choisirSalle: choisirSalle, ouvrirFiche: ouvrirFiche, lancerTour: lancerTour, finTour: finTour, voixOK: voixOK };
})(globalThis);
