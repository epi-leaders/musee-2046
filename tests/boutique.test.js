import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadScript, $, $$ } from './helpers.js';

const C = loadScript('js/lib/produit-core.js');
const DATA = loadScript('js/data/produits-data.js');
const chaussettes = () => C.normaliser(DATA[0]);
const velo = () => C.normaliser(DATA[1]);

describe('produit-core : lecture des fiches Decathlon', () => {
  it('lit les nombres français et anglais', () => {
    expect(C.num('11.3 kg')).toBe(11.3);
    expect(C.num('172,5 mm')).toBe(172.5);
    expect(C.num(4)).toBe(4);
    expect(C.num(Number.NaN)).toBeNull();
    expect(C.num('rien')).toBeNull();
    expect(C.num(null)).toBeNull();
  });

  it('nettoie les textes et garde la première phrase', () => {
    expect(C.texte('<p>Bonjour   le monde</p>')).toBe('Bonjour le monde');
    expect(C.texte(42)).toBe('');
    expect(C.premierePhrase('Un vélo. Deux roues.')).toBe('Un vélo.');
    expect(C.premierePhrase('Sans point')).toBe('Sans point');
  });

  it('choisit un emoji selon la nature', () => {
    expect(C.emojiPour('chaussettes')).toBe('🧦');
    expect(C.emojiPour('vélo gravel')).toBe('🚲');
    expect(C.emojiPour('objet inconnu')).toBe('🏷️');
    expect(C.emojiPour()).toBe('🏷️');
  });

  it('lit un guide des tailles et des listes par taille', () => {
    expect(C.parseGuide('XS : 154 - 165 cm\nS : 165 - 173 cm')).toEqual([
      { taille: 'XS', min: 154, max: 165 }, { taille: 'S', min: 165, max: 173 }]);
    expect(C.parseGuide()).toEqual([]);
    const l = C.listesParTaille('Largeur du cintre selon les tailles :\nXS - 400 mm\nM/L - 440 mm\nAutre ligne\nXS : 10,5 Kg', 'CINTRE');
    expect(l).toHaveLength(2);
    expect(l[0]).toMatchObject({ label: 'Largeur du cintre', unite: 'mm', valeurs: { XS: 400, M: 440, L: 440 } });
    expect(l[1]).toMatchObject({ unite: 'kg', valeurs: { XS: 10.5 } });
    expect(C.listesParTaille('XS : 154 - 165 cm')).toEqual([]);
  });

  it('lit la pression et la garantie', () => {
    expect(C.parsePression('mini : 2,5 bar / 38 psi\nmaxi : 3.5 bar')).toEqual({ min: 2.5, max: 3.5 });
    expect(C.parsePression('aucune')).toBeNull();
    const g = C.parseGarantie('2\nGarantie à vie pour le cadre, 5 ans pour la fourche carbone, 2 ans pour la peinture et composants.');
    expect(g.ans).toBe(2);
    expect(g.details).toEqual([
      { duree: 'à vie', element: 'cadre' }, { duree: '5 ans', element: 'fourche carbone' },
      { duree: '2 ans', element: 'peinture et composants' }]);
    expect(C.parseGarantie(1)).toEqual({ ans: 1, details: [] });
    expect(C.parseGarantie(null).ans).toBeNull();
  });

  it('normalise les chaussettes', () => {
    const p = chaussettes();
    expect(p.nature).toBe('chaussettes');
    expect(p.prix).toBe(3);
    expect(p.prixAvant).toBe(5);
    expect(p.lot).toBe(3);
    expect(p.tailles).toEqual(['35/38', '39/42', '43/46']);
    expect(p.couleurs.length).toBe(4);
    expect(p.co2.total).toBeCloseTo(1.45, 2);
    expect(p.expertise).toBe(false);
    expect(p.chargeMax).toBeNull();
    expect(p.notice).toBeNull();
  });

  it('normalise le vélo gravel', () => {
    const p = velo();
    expect(p.marque).toBe('VAN RYSEL');
    expect(p.expertise).toBe(true);
    expect(p.chargeMax).toBe(110);
    expect(p.guide.map((g) => g.taille)).toEqual(['XS', 'S', 'M', 'L', 'XL']);
    expect(p.pression).toEqual({ min: 2.5, max: 3.5 });
    expect(p.notice).toMatch(/^https:\/\//);
    expect(p.garantie.details).toHaveLength(3);
    expect(p.co2).toBeNull();
  });

  it('refuse une fiche invalide', () => {
    expect(() => C.normaliser(null)).toThrow(/objet JSON/);
    expect(() => C.normaliser([])).toThrow(/objet JSON/);
    expect(() => C.normaliser({})).toThrow(/webLabel/);
  });

  it('normalise une fiche minimale avec des valeurs par défaut', () => {
    const p = C.normaliser({ webLabel: 'Gourde', models: [{ colors: [{ colorHexa: 'rouge' }], medias: { images: { product: [{ url: 'http://x' }] } } }] });
    expect(p.id).toBe('gourde');
    expect(p.marque).toBe('DECATHLON');
    expect(p.nature).toBe('article');
    expect(p.prix).toBeNull();
    expect(p.couleurs[0].hexa).toBe('#888888');
    expect(p.couleurs[0].images).toEqual([]);
    expect(C.normaliser({ webLabel: 'Sans modèle' }).couleurs).toEqual([]);
  });
});

describe('produit-core : profil caméléon', () => {
  it('donne aux chaussettes le gabarit Essentiel et le tutoiement', () => {
    const p = chaussettes();
    const prof = C.profil(p);
    expect(prof.score).toBeLessThan(C.SEUIL_EXPERT);
    expect(prof).toMatchObject({ mode: 'essentiel', ton: 'tu', accent: '#0e7c66' });
    expect(prof.widgets).toEqual(['galerie', 'prix', 'avantages', 'pointure', 'lot', 'entretien', 'co2', 'sports', 'avis', 'cartel']);
  });

  it('donne au vélo le gabarit Expert, le vouvoiement et sa couleur', () => {
    const prof = C.profil(velo());
    expect(prof.score).toBeGreaterThanOrEqual(C.SEUIL_EXPERT);
    expect(prof).toMatchObject({ mode: 'expert', ton: 'vous', accent: '#DECDBB', surAccent: '#111827' });
    expect(prof.widgets).toContain('charge');
    expect(prof.widgets).toContain('pression');
    expect(prof.widgets).not.toContain('pointure');
  });

  it('prend la couleur d\'un modèle quand elle est lisible', () => {
    const p = chaussettes();
    p.couleurs[0].hexa = '#2563EB';
    expect(C.profil(p).accent).toBe('#2563EB');
    expect(C.profil(p, 9).accent).toBe('#0e7c66');
    expect(C.texteSur('#000000')).toBe('#ffffff');
    expect(C.luminance('#ffffff')).toBeCloseTo(1);
  });

  it('un article expert sans couleur prend l\'orange technique', () => {
    const p = velo();
    p.couleurs = [];
    expect(C.profil(p).accent).toBe('#c2410c');
  });

  it('écrit un discours différent selon le ton', () => {
    const pc = chaussettes();
    const dc = C.discours(pc, C.profil(pc));
    expect(dc.kicker).toContain('🧦');
    expect(dc.slogan).toContain('lot de 3');
    const pv = velo();
    const dv = C.discours(pv, C.profil(pv));
    expect(dv.kicker).toContain('VAN RYSEL');
    expect(dv.slogan).toContain('Nombre de vitesses');
    const solo = C.normaliser({ webLabel: 'Ballon', natureLabel: 'ballon' });
    expect(C.discours(solo, C.profil(solo)).slogan).toBe('Simple, solide, prêt à jouer.');
    expect(C.mots('inconnu')).toBe(C.mots('vous'));
  });

  it('compose un cartel de musée', () => {
    const pc = chaussettes();
    const c = C.cartel(pc, C.profil(pc));
    expect(c.inventaire).toMatch(/^INV-2046-/);
    expect(c.regard).toContain('talon');
    const pv = velo();
    expect(C.cartel(pv, C.profil(pv)).regard).toContain('vélo gravel');
    const vide = C.normaliser({ webLabel: 'X' });
    const cv = C.cartel(vide, C.profil(vide));
    expect(cv.regard).toContain('un objet bien pensé');
    expect(cv.lignes.find((l) => l[0] === 'Poids')[1]).toBe('non précisé');
  });
});

describe('produit-core : outils', () => {
  it('formate nombres, prix et remises', () => {
    expect(C.formatNombre(172.5)).toBe('172,5');
    expect(C.formatNombre(3)).toBe('3');
    expect(C.formatNombre(null)).toBe('');
    expect(C.formatPrix(1149.99)).toBe('1149,99 €');
    expect(C.formatPrix(null)).toBe('prix non communiqué');
    expect(C.remise(3, 5)).toBe(40);
    expect(C.remise(5, 3)).toBe(0);
    expect(C.prixParUnite(3, 3)).toBe(1);
    expect(C.prixParUnite(0, 3)).toBeNull();
  });

  it('trouve la taille de chaussettes', () => {
    const t = ['35/38', '39/42', '43/46'];
    expect(C.tailleDepuisPointure(40, t)).toBe('39/42');
    expect(C.tailleDepuisPointure(60, t)).toBeNull();
    expect(C.tailleDepuisPointure('', t)).toBeNull();
  });

  it('trouve la taille de cadre et conseille la plus petite entre deux', () => {
    const g = velo().guide;
    expect(C.tailleDepuisCm(176, g)).toEqual({ taille: 'M', entreDeux: false, autre: null });
    expect(C.tailleDepuisCm(173, g)).toEqual({ taille: 'S', entreDeux: true, autre: 'M' });
    expect(C.tailleDepuisCm(230, g)).toBeNull();
    expect(C.tailleDepuisCm('abc', g)).toBeNull();
  });

  it('donne la configuration du vélo pour une taille', () => {
    const conf = C.configPourTaille(velo(), 'M');
    expect(conf).toContainEqual({ libelle: 'Longueur de potence', valeur: '80 mm' });
    expect(conf).toContainEqual({ libelle: 'Poids du velo', valeur: '10,88 kg' });
    expect(conf).toContainEqual({ libelle: 'Position · hauteur', valeur: '350 mm' });
  });

  it('vérifie la charge et calcule une pression indicative', () => {
    expect(C.verifCharge(75, 8, 110)).toMatchObject({ total: 83, marge: 27, ok: true });
    expect(C.verifCharge(105, 10, 110).ok).toBe(false);
    expect(C.verifCharge('', -3, 0).ratio).toBe(0);
    const pr = { min: 2.5, max: 3.5 };
    expect(C.pressionConseillee(50, pr, 110)).toBe(2.5);
    expect(C.pressionConseillee(110, pr, 110)).toBe(3.5);
    expect(C.pressionConseillee(80, pr)).toBe(3);
    expect(C.pressionConseillee('x', pr, 110)).toBeNull();
    expect(C.pressionConseillee(80, null, 110)).toBeNull();
  });

  it('répartit l\'empreinte climat et dessine des étoiles', () => {
    const parts = C.co2Parts(chaussettes().co2);
    expect(parts.map((p) => p.label)).toEqual(['Production', 'Transport', 'Usage', 'Fin de vie']);
    expect(parts.find((p) => p.label === 'Usage').pct).toBe(89);
    expect(C.co2Parts(null)).toEqual([]);
    expect(C.co2Parts({ total: 0, parts: [{ label: 'A', kg: 0 }] })[0].pct).toBe(0);
    expect(C.etoiles(4.76)).toBe('★★★★★');
    expect(C.etoiles(2.2)).toBe('★★☆☆☆');
  });

  it('importe une ou plusieurs fiches JSON', () => {
    expect(C.importer('{"webLabel":"Gourde"}')).toHaveLength(1);
    expect(C.importer('[{"webLabel":"A"},{"webLabel":"B"}]')).toHaveLength(2);
    expect(() => C.importer('pas du json')).toThrow(/JSON valide/);
    expect(() => C.importer('[]')).toThrow(/Aucune fiche/);
  });
});

/* --- Page boutique (jsdom) --------------------------------------------- */
function loadBoutique(hash) {
  const html = readFileSync(resolve(import.meta.dirname, '..', 'boutique.html'), 'utf8');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  globalThis.location.hash = hash || '';
  globalThis.MuseeProduits = DATA;
  globalThis.ProduitCore = C;
  loadScript('js/boutique.js');
  return globalThis.Boutique;
}

function saisir(sel, val) {
  const el = $(sel);
  el.value = val;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('boutique.html : vitrine caméléon', () => {
  let B;
  beforeEach(() => { vi.useFakeTimers(); B = loadBoutique(); });

  it('affiche les chaussettes en gabarit Essentiel', () => {
    expect($('#vitrine').dataset.mode).toBe('essentiel');
    expect($$('#bq-produits button')).toHaveLength(2);
    expect($('#bq-diag').textContent).toContain('tutoiement');
    expect($('#vitrine').textContent).toContain('Pourquoi tu vas les aimer');
    expect($('.bq-cartel')).not.toBeNull();
    expect($('.bq-co2 .bq-barre')).not.toBeNull();
  });

  it('calcule la taille de chaussettes', () => {
    saisir('#bq-pointure', '40');
    expect($('#bq-pointure-res').textContent).toContain('39/42');
    saisir('#bq-pointure', '60');
    expect($('#bq-pointure-res').textContent).toContain('entre 35 et 46');
  });

  it('change de couleur et garde le focus sur la pastille', () => {
    $$('.bq-pastille')[1].click();
    expect(B.state.couleur).toBe(1);
    expect(document.activeElement.getAttribute('aria-pressed')).toBe('true');
  });

  it('ajoute au panier et félicite quand l\'entretien est coché', () => {
    $('#vitrine [data-act="panier"]').click();
    expect($('#bq-toast').textContent).toContain('ton panier');
    $$('#vitrine [data-act="coche"]').forEach((c) => {
      c.checked = true;
      c.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect($('#bq-toast').textContent).toContain('Bravo');
    vi.advanceTimersByTime(3000);
    expect($('#bq-toast').classList.contains('on')).toBe(false);
    $('#bq-pointure').dispatchEvent(new Event('change', { bubbles: true }));
    $('.bq-galerie h2').click();
  });

  it('bascule sur le vélo en gabarit Expert', () => {
    $$('#bq-produits button')[1].click();
    expect($('#vitrine').dataset.mode).toBe('expert');
    expect($('#vitrine').style.getPropertyValue('--bq-accent')).toBe('#DECDBB');
    expect($('.bq-fiche details')).not.toBeNull();
    expect($('.bq-notice a').getAttribute('rel')).toContain('noopener');
    expect($('#vitrine').textContent).toContain('à vie');
  });

  it('outils du vélo : taille, charge, pression', () => {
    B.choisir(1);
    saisir('#bq-cm', '176');
    expect($('#bq-cm-res').textContent).toContain('M');
    expect($('#bq-config').textContent).toContain('80 mm');
    saisir('#bq-cm', '173');
    expect($('#bq-cm-res').textContent).toContain('entre S et M');
    saisir('#bq-cm', '250');
    expect($('#bq-cm-res').textContent).toContain('hors du guide');
    expect($('#bq-config').innerHTML).toBe('');
    saisir('#bq-poids', '75');
    saisir('#bq-sacoches', '8');
    expect($('#bq-charge-res').textContent).toContain('27 kg de marge');
    saisir('#bq-poids', '110');
    expect($('#bq-charge-res').textContent).toContain('au-dessus');
    expect($('#bq-jauge').className).toBe('trop');
    saisir('#bq-pression', '80');
    expect($('#bq-pression-res').textContent).toContain('3 bar');
    saisir('#bq-pression', '');
    expect($('#bq-pression-res').textContent).toBe('');
    $('#vitrine [data-act="panier"]').click();
    expect($('#bq-toast').textContent).toContain('votre panier');
  });

  it('ouvre le produit demandé dans l\'adresse', () => {
    loadBoutique('#p=1');
    expect($('#vitrine').dataset.mode).toBe('expert');
  });

  it('importe une nouvelle fiche ou affiche l\'erreur', () => {
    $('#bq-exemple').click();
    $('#bq-importer').click();
    expect($$('#bq-produits button')).toHaveLength(3);
    expect($('#vitrine').textContent).toContain('Sac à dos');
    expect($('#bq-erreur').textContent).toBe('');
    $('#bq-json').value = '{oups';
    $('#bq-importer').click();
    expect($('#bq-erreur').textContent).toContain('JSON valide');
  });

  it('n\'échoue pas sans vitrine', () => {
    document.body.innerHTML = '';
    expect(B.init()).toBeNull();
  });
});

describe('index.html : accès à la boutique', () => {
  it('le musée renvoie vers la boutique', () => {
    const html = readFileSync(resolve(import.meta.dirname, '..', 'index.html'), 'utf8');
    expect(html).toContain('href="boutique.html"');
  });
});
