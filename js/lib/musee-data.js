/* Musée 2046 : contenu du musée (données pures, sans DOM).
 * Les réussites datées après 2026 sont imaginées (rapportées de 2046) et portent futur: true. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MuseeData = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  const SALLES = { sante: 'Santé', climat: 'Climat', espace: 'Espace', savoir: 'Savoir', societe: 'Société' };

  const OEUVRES = [
    { id: 'ndli', an: 2007, salle: 'societe', e: '🌙', t: 'La première Nuit de l\'Info', d: 'Des étudiants codent une application web en une seule nuit, du coucher au lever du soleil. Vingt éditions plus tard, l\'aventure continue.', s: 'nuitdelinfo.com' },
    { id: 'lhc', an: 2008, salle: 'savoir', e: '⚛️', t: 'Le grand collisionneur de hadrons démarre', d: 'Au CERN, le plus grand accélérateur de particules du monde envoie ses premiers faisceaux : un anneau de 27 km sous la frontière franco-suisse.', s: 'CERN' },
    { id: 'raspi', an: 2012, salle: 'societe', e: '🍓', t: 'Un ordinateur à 35 dollars', d: 'Le Raspberry Pi met un vrai ordinateur dans les mains des élèves du monde entier pour apprendre à programmer.', s: 'Fondation Raspberry Pi' },
    { id: 'higgs', an: 2012, salle: 'savoir', e: '🔬', t: 'La découverte du boson de Higgs', d: 'Les expériences ATLAS et CMS confirment la particule prédite en 1964, pièce manquante du modèle standard.', s: 'CERN' },
    { id: 'curiosity', an: 2012, salle: 'espace', e: '🤖', t: 'Curiosity se pose sur Mars', d: 'Un robot de près d\'une tonne descend au bout de câbles depuis une « grue volante » et commence à explorer le cratère Gale.', s: 'NASA' },
    { id: 'crispr', an: 2012, salle: 'sante', e: '🧬', t: 'Les ciseaux génétiques CRISPR-Cas9', d: 'Emmanuelle Charpentier et Jennifer Doudna décrivent un outil pour modifier l\'ADN avec précision. Prix Nobel de chimie en 2020.', s: 'Prix Nobel' },
    { id: 'philae', an: 2014, salle: 'espace', e: '☄️', t: 'Philae atterrit sur une comète', d: 'Lâché par la sonde Rosetta, le petit robot européen se pose pour la première fois sur le noyau d\'une comète.', s: 'ESA' },
    { id: 'paris', an: 2015, salle: 'climat', e: '🌍', t: 'L\'accord de Paris sur le climat', d: 'Presque tous les pays du monde s\'engagent à limiter le réchauffement bien en dessous de 2 °C.', s: 'Nations unies' },
    { id: 'odd', an: 2015, salle: 'societe', e: '🎯', t: 'Les 17 objectifs de développement durable', d: 'L\'ONU adopte une feuille de route commune pour 2030 : fin de la pauvreté, éducation, eau, égalité, climat.', s: 'Nations unies' },
    { id: 'fusee', an: 2015, salle: 'espace', e: '🚀', t: 'La fusée qui revient se poser', d: 'Pour la première fois, le premier étage d\'une fusée orbitale revient atterrir à la verticale : l\'espace devient réutilisable.', s: 'Histoire spatiale' },
    { id: 'ondes', an: 2016, salle: 'savoir', e: '🌊', t: 'On entend l\'Univers vibrer', d: 'Annonce de la première détection d\'ondes gravitationnelles, émises par la fusion de deux trous noirs, un siècle après la prédiction d\'Einstein.', s: 'LIGO, Virgo' },
    { id: 'trounoir', an: 2019, salle: 'espace', e: '🕳️', t: 'La première image d\'un trou noir', d: 'Huit radiotélescopes reliés en un « télescope de la taille de la Terre » photographient l\'ombre du trou noir de la galaxie M87.', s: 'Event Horizon Telescope' },
    { id: 'arn', an: 2020, salle: 'sante', e: '💉', t: 'Les vaccins à ARN messager', d: 'Mis au point en moins d\'un an face à la Covid-19, ils ouvrent la voie à de nouveaux vaccins et traitements.', s: 'OMS' },
    { id: 'polio', an: 2020, salle: 'sante', e: '🛡️', t: 'L\'Afrique libérée de la polio sauvage', d: 'Après des décennies de vaccination, le continent est certifié exempt de poliovirus sauvage.', s: 'OMS' },
    { id: 'solaire', an: 2020, salle: 'climat', e: '☀️', t: 'Le solaire, électricité record', d: 'L\'Agence internationale de l\'énergie qualifie les meilleurs projets solaires d\'électricité la moins chère de l\'histoire.', s: 'AIE' },
    { id: 'palu', an: 2021, salle: 'sante', e: '🦟', t: 'Un premier vaccin contre le paludisme', d: 'L\'OMS recommande pour la première fois un vaccin antipaludique pour les enfants en Afrique.', s: 'OMS' },
    { id: 'webb', an: 2021, salle: 'espace', e: '🔭', t: 'Le télescope James Webb décolle', d: 'Le plus grand télescope spatial jamais lancé part observer les premières galaxies de l\'Univers.', s: 'NASA, ESA, ASC' },
    { id: 'alphafold', an: 2022, salle: 'savoir', e: '🧩', t: 'La forme de presque toutes les protéines', d: 'Une intelligence artificielle prédit la structure de quelque 200 millions de protéines et les offre en accès libre aux chercheurs.', s: 'EMBL-EBI' },
    { id: 'dart', an: 2022, salle: 'espace', e: '🎯', t: 'Dévier un astéroïde', d: 'La sonde DART percute volontairement un astéroïde et modifie son orbite : première défense planétaire réussie.', s: 'NASA' },
    { id: 'fusion', an: 2022, salle: 'climat', e: '🔥', t: 'L\'ignition de la fusion', d: 'Pour la première fois, une expérience de fusion nucléaire produit plus d\'énergie que celle apportée par les lasers au combustible.', s: 'LLNL' },
    { id: 'ozone', an: 2023, salle: 'climat', e: '🌐', t: 'La couche d\'ozone se répare', d: 'Un rapport soutenu par l\'ONU confirme sa guérison progressive, grâce à l\'interdiction des gaz qui la détruisaient.', s: 'Nations unies' },
    { id: 'f-palu', an: 2029, salle: 'sante', e: '🌱', t: 'Le paludisme recule de 90 %', d: 'Vaccins, moustiquaires et diagnostics à bas coût : la maladie devient rare dans la plupart des pays.', s: 'Vu en 2046', futur: true },
    { id: 'f-eau', an: 2031, salle: 'societe', e: '🚰', t: 'L\'eau potable dans chaque école', d: 'Tous les élèves du monde ont accès à l\'eau potable et à des toilettes propres à l\'école.', s: 'Vu en 2046', futur: true },
    { id: 'f-batteries', an: 2033, salle: 'climat', e: '🔋', t: 'Les batteries recyclées à 100 %', d: 'Chaque batterie usagée redevient une batterie neuve : plus besoin de nouvelles mines.', s: 'Vu en 2046', futur: true },
    { id: 'f-mars', an: 2037, salle: 'espace', e: '🪐', t: 'Des humains en orbite autour de Mars', d: 'Un équipage international fait le tour de la planète rouge et pilote des robots à sa surface.', s: 'Vu en 2046', futur: true },
    { id: 'f-langues', an: 2039, salle: 'savoir', e: '🗣️', t: 'Le traducteur des langues rares', d: 'Un traducteur libre et gratuit sauve et fait parler des milliers de langues menacées.', s: 'Vu en 2046', futur: true },
    { id: 'f-corail', an: 2042, salle: 'climat', e: '🐠', t: 'Les récifs coralliens repartent', d: 'Grâce aux océans protégés et aux coraux résistants à la chaleur, les récifs regagnent du terrain.', s: 'Vu en 2046', futur: true },
    { id: 'f-ndli', an: 2046, salle: 'societe', e: '🌅', t: 'La 40e Nuit de l\'Info', d: 'Quarante ans d\'étudiants qui codent jusqu\'à l\'aube. Le sujet de 2046 ? Surprise...', s: 'Vu en 2046', futur: true }
  ];

  const EXPOS = [
    { e: '🧩', t: 'Les petites victoires', d: 'Les progrès qu\'on ne voit pas mais qui changent tout : sous-titres, rampes d\'accès, applications pensées pour tous.' },
    { e: '👩‍🔬', t: 'Femmes de science', d: 'Emmanuelle Charpentier et Jennifer Doudna (Nobel de chimie 2020), Donna Strickland (Nobel de physique 2018), Katalin Karikó (Nobel de médecine 2023)... et toutes celles de 2046.' },
    { e: '🌍', t: 'L\'Afrique invente', d: 'Le paiement par téléphone mobile né au Kenya en 2007 a ouvert un compte en banque à des millions de personnes. En 2046, la salle déborde.' },
    { e: '🧪', t: 'Erreurs géniales', d: 'Colle ratée, expérience qui tourne mal, boîte de Petri oubliée : quand l\'imprévu devient une découverte.' },
    { e: '🔭', t: 'Le ciel en héritage', d: 'Des premières photos de Mars aux galaxies lointaines : les images qui ont changé notre regard sur l\'Univers.' }
  ];

  return Object.freeze({ SALLES: SALLES, OEUVRES: OEUVRES, EXPOS: EXPOS });
});
