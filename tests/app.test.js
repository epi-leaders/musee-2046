import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadSite, $, $$, click } from './helpers.js';

const visibles = () => $$('#oeuvres .card').filter((c) => !c.hidden).map((c) => c.dataset.id);

function installVoice() {
  const speak = vi.fn();
  const cancel = vi.fn();
  globalThis.speechSynthesis = { speak, cancel };
  globalThis.SpeechSynthesisUtterance = function (txt) { this.text = txt; };
  return { speak, cancel };
}

beforeEach(() => {
  localStorage.clear();
  delete globalThis.speechSynthesis;
  delete globalThis.SpeechSynthesisUtterance;
});
afterEach(() => {
  delete globalThis.MuseeApp;
});

describe('salles et recherche', () => {
  beforeEach(() => loadSite());

  it('affiche toutes les œuvres au départ', () => {
    expect($$('#oeuvres .card')).toHaveLength(Number($('#nb-reussites').textContent));
    expect($('#resultat').textContent).toMatch(/œuvres affichées/);
  });
  it('filtre par salle et met à jour les boutons', () => {
    click('[data-salle="espace"]');
    expect(visibles()).toContain('curiosity');
    expect(visibles()).not.toContain('arn');
    expect($('[data-salle="espace"]').getAttribute('aria-pressed')).toBe('true');
    expect($('[data-salle="toutes"]').getAttribute('aria-pressed')).toBe('false');
  });
  it('recherche sans tenir compte des accents', () => {
    const input = $('#recherche');
    input.value = 'telescope';
    input.dispatchEvent(new Event('input'));
    expect(visibles()).toContain('webb');
    expect(visibles()).not.toContain('arn');
    input.value = 'zzzz';
    input.dispatchEvent(new Event('input'));
    expect($('#resultat').textContent).toMatch(/Aucune/);
  });
  it('marque les réussites imaginées', () => {
    expect($('[data-id="f-mars"] .badge').classList.contains('futur')).toBe(true);
    expect($('[data-id="webb"] .badge').classList.contains('futur')).toBe(false);
  });
});

describe('fiche et parcours', () => {
  beforeEach(() => loadSite());

  it('ouvre la fiche d’une œuvre réelle avec sa source', () => {
    $('[data-id="webb"] button').click();
    expect($('#fiche').hasAttribute('open')).toBe(true);
    expect($('#fiche-titre').textContent).toMatch(/James Webb/);
    expect($('#fiche-src').textContent).toMatch(/^Source/);
  });
  it('signale une œuvre imaginée', () => {
    globalThis.MuseeApp.ouvrirFiche('f-mars');
    expect($('#fiche-meta').textContent).toMatch(/rapporté de 2046/);
    expect($('#fiche-src').textContent).toMatch(/imaginée/);
  });
  it('ajoute, retire et vide le parcours, en le sauvegardant', () => {
    globalThis.MuseeApp.ouvrirFiche('webb');
    click('#fiche-ajout');
    expect($('#fiche-ajout').textContent).toBe('Retirer de mon parcours');
    expect($('#nb-parcours').textContent).toBe('1');
    expect(JSON.parse(localStorage.getItem('musee-parcours'))).toEqual(['webb']);
    click('#fiche-ajout');
    expect($('#nb-parcours').textContent).toBe('0');
    expect($('#liste-parcours .vide')).not.toBeNull();
    click('#fiche-ajout');
    $('#liste-parcours button').click();
    expect($('#nb-parcours').textContent).toBe('0');
    click('#fiche-ajout');
    click('#btn-vider');
    expect(localStorage.getItem('musee-parcours')).toBe('[]');
  });
  it('restaure le parcours et ignore les identifiants inconnus', () => {
    localStorage.setItem('musee-parcours', JSON.stringify(['webb', 'inconnu']));
    loadSite();
    expect($('#nb-parcours').textContent).toBe('1');
    expect($('#liste-parcours').textContent).toMatch(/James Webb/);
  });
  it('ferme la fiche par le bouton ou en cliquant à côté', () => {
    globalThis.MuseeApp.ouvrirFiche('webb');
    click('#fiche-fermer');
    expect($('#fiche').hasAttribute('open')).toBe(false);
    globalThis.MuseeApp.ouvrirFiche('webb');
    $('#fiche article').click();
    expect($('#fiche').hasAttribute('open')).toBe(true);
    $('#fiche').click();
    expect($('#fiche').hasAttribute('open')).toBe(false);
  });
  it('imprime le parcours', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    click('#btn-imprimer');
    expect(print).toHaveBeenCalled();
  });
});

describe('frise, exposition, quiz', () => {
  beforeEach(() => loadSite());

  it('masque les années après le curseur', () => {
    const r = $('#annee');
    r.value = '2015';
    r.dispatchEvent(new Event('input'));
    expect($('#annee-val').textContent).toBe('2015');
    const shown = $$('#liste-frise li').filter((li) => !li.hidden);
    expect(shown.length).toBeGreaterThan(0);
    shown.forEach((li) => expect(Number(li.dataset.an)).toBeLessThanOrEqual(2015));
  });
  it('change d’exposition', () => {
    const avant = $('#expo-titre').textContent;
    click('#expo-suivante');
    expect($('#expo-titre').textContent).not.toBe(avant);
  });
  it('déroule un quiz complet et propose de rejouer', () => {
    for (let i = 0; i < 8; i++) {
      expect($('#quiz-num').textContent).toMatch(new RegExp('Question ' + (i + 1)));
      click('[data-rep="reel"]');
      click('[data-rep="futur"]');
      expect($('#quiz-fb').textContent).toMatch(/^(Bravo|Raté)/);
      expect($('[data-rep="reel"]').disabled).toBe(true);
      click('#quiz-suivant');
    }
    expect($('#quiz-num').textContent).toBe('Résultat');
    expect($('#quiz-q').textContent).toMatch(/sur 8/);
    expect($('#quiz-suivant').textContent).toBe('Rejouer');
    click('#quiz-suivant');
    expect($('#quiz-num').textContent).toMatch(/Question 1 sur 8 · score 0/);
  });
});

describe('livre d’or', () => {
  beforeEach(() => loadSite());

  it('refuse un formulaire incomplet', () => {
    $('#form-livre').dispatchEvent(new Event('submit', { cancelable: true }));
    expect($('#form-info').textContent).toMatch(/prénom/);
    expect(document.activeElement).toBe($('#nom'));
  });
  it('publie un message et le sauvegarde', () => {
    $('#nom').value = 'Ada';
    $('#msg').value = 'Une salle pour les pingouins';
    $('#form-livre').dispatchEvent(new Event('submit', { cancelable: true }));
    expect($('#messages li').textContent).toMatch(/pingouins/);
    expect($('#form-info').textContent).toMatch(/affiché/);
    expect($('#nom').value).toBe('');
    expect(JSON.parse(localStorage.getItem('musee-livre'))).toHaveLength(2);
  });
  it('enregistre un message privé sans l’afficher', () => {
    $('#nom').value = 'Bob';
    $('#msg').value = 'Secret';
    $('#publier').checked = false;
    $('#form-livre').dispatchEvent(new Event('submit', { cancelable: true }));
    expect($('#messages').textContent).not.toMatch(/Secret/);
    expect($('#form-info').textContent).toMatch(/sans être affiché/);
    expect($('#publier').checked).toBe(true);
  });
});

describe('accessibilité', () => {
  beforeEach(() => loadSite());

  it('agrandit et réduit le texte, dans des limites', () => {
    click('#txt-plus');
    expect(document.documentElement.style.getPropertyValue('--zoom')).toBe('1.1');
    for (let i = 0; i < 10; i++) click('#txt-moins');
    expect(document.documentElement.style.getPropertyValue('--zoom')).toBe('0.85');
  });
  it('bascule le mode sombre et le mémorise', () => {
    click('#theme');
    expect(document.documentElement.dataset.theme).toBe('sombre');
    expect($('#theme').textContent).toBe('Mode clair');
    expect(JSON.parse(localStorage.getItem('musee-prefs')).theme).toBe('sombre');
    loadSite();
    expect(document.documentElement.dataset.theme).toBe('sombre');
  });
  it('réduit les animations', () => {
    const cb = $('#opt-anim');
    cb.checked = true;
    cb.dispatchEvent(new Event('change'));
    expect(document.documentElement.classList.contains('calme')).toBe(true);
  });
});

describe('visites guidées', () => {
  it('parcourt la visite express étape par étape', () => {
    loadSite();
    click('#btn-visite');
    expect($('#guide').hidden).toBe(false);
    expect($('#guide-prec').disabled).toBe(true);
    expect($('#accueil').classList.contains('surligne')).toBe(true);
    click('#guide-suiv');
    expect($('#guide-titre').textContent).toMatch(/salles/);
    click('#guide-prec');
    expect($('#guide-etape').textContent).toBe('Étape 1 sur 5');
    for (let i = 0; i < 4; i++) click('#guide-suiv');
    expect($('#guide-suiv').textContent).toBe('Terminer');
    click('#guide-suiv');
    expect($('#guide').hidden).toBe(true);
    expect($$('.surligne')).toHaveLength(0);
  });
  it('filtre la salle de l’espace et ouvre les vitrines selon la visite', () => {
    loadSite();
    $('[data-tour="espace"]').click();
    expect($('[data-salle="espace"]').getAttribute('aria-pressed')).toBe('true');
    click('#guide-fin');
    $('[data-tour="hasard"]').click();
    expect($$('#collections details').every((d) => d.open)).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect($('#guide').hidden).toBe(true);
  });
  it('prévient quand la voix est indisponible', () => {
    loadSite();
    click('#btn-audio');
    click('#guide-voix');
    expect($('#guide-texte').textContent).toMatch(/pas disponible/);
  });
  it('lit les étapes à voix haute quand la voix existe', () => {
    const { speak, cancel } = installVoice();
    loadSite();
    click('#btn-audio');
    expect($('#btn-audio').getAttribute('aria-pressed')).toBe('true');
    expect(speak).toHaveBeenCalledTimes(1);
    click('#guide-voix');
    expect(cancel).toHaveBeenCalled();
    expect($('#guide-voix').getAttribute('aria-pressed')).toBe('false');
    click('#guide-voix');
    expect(speak).toHaveBeenCalledTimes(2);
    globalThis.MuseeApp.ouvrirFiche('webb');
    click('#fiche-ecouter');
    expect(speak).toHaveBeenCalledTimes(3);
    click('#guide-fin');
    expect($('#btn-audio').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('jeu', () => {
  it('lance Pingu depuis la section du jeu et ferme la visite en cours', () => {
    loadSite();
    const start = vi.fn();
    globalThis.Pingu = { start };
    click('#btn-visite');
    click('#btn-jeu');
    expect(start).toHaveBeenCalled();
    expect($('#guide').hidden).toBe(true);
    delete globalThis.Pingu;
  });
  it('lance Casse-site depuis son bouton', () => {
    loadSite();
    const start = vi.fn();
    globalThis.CasseSite = { start };
    click('#btn-visite');
    click('#btn-casse');
    expect(start).toHaveBeenCalled();
    expect($('#guide').hidden).toBe(true);
    delete globalThis.CasseSite;
  });
});
