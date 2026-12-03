import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Core = require('../js/lib/musee-core.js');
const Data = require('../js/lib/musee-data.js');

const SALLES = Data.SALLES;
const sample = [
  { id: 'a', an: 2012, salle: 'espace', t: 'Curiosity se pose sur Mars', d: 'Un robot explore.' },
  { id: 'b', an: 2020, salle: 'sante', t: 'Vaccins à ARN', d: 'Mis au point vite.' },
  { id: 'c', an: 2037, salle: 'espace', t: 'Autour de Mars', d: 'Équipage.', futur: true }
];

describe('randomInt', () => {
  it('reste dans [0, n[', () => {
    for (let i = 0; i < 200; i++) {
      const v = Core.randomInt(5);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(5);
    }
  });
  it('renvoie 0 pour une borne invalide', () => {
    expect(Core.randomInt(0)).toBe(0);
    expect(Core.randomInt(-3)).toBe(0);
    expect(Core.randomInt(2.5)).toBe(0);
  });
});

describe('shuffle', () => {
  it('garde les mêmes éléments sans muter la source', () => {
    const src = [1, 2, 3, 4, 5];
    const out = Core.shuffle(src);
    expect(out).not.toBe(src);
    expect([...out].sort()).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5]);
  });
  it('utilise le générateur fourni (déterministe)', () => {
    expect(Core.shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
});

describe('normalize et plural', () => {
  it('retire accents, majuscules et espaces', () => {
    expect(Core.normalize('  Musée ÉTÉ ')).toBe('musee ete');
    expect(Core.normalize(null)).toBe('');
    expect(Core.normalize(2046)).toBe('2046');
  });
  it('accorde au pluriel', () => {
    expect(Core.plural(1, 'œuvre')).toBe('1 œuvre');
    expect(Core.plural(3, 'œuvre')).toBe('3 œuvres');
  });
});

describe('filterOeuvres', () => {
  it('filtre par salle', () => {
    expect(Core.filterOeuvres(sample, SALLES, { salle: 'espace' }).map((o) => o.id)).toEqual(['a', 'c']);
  });
  it('toutes les salles sans critère', () => {
    expect(Core.filterOeuvres(sample, SALLES)).toHaveLength(3);
    expect(Core.filterOeuvres(sample, SALLES, { salle: 'toutes' })).toHaveLength(3);
  });
  it('recherche sans accents, sur le titre, la description, l’année et la salle', () => {
    expect(Core.filterOeuvres(sample, SALLES, { query: 'vaccins a arn' }).map((o) => o.id)).toEqual(['b']);
    expect(Core.filterOeuvres(sample, SALLES, { query: 'EQUIPAGE' }).map((o) => o.id)).toEqual(['c']);
    expect(Core.filterOeuvres(sample, SALLES, { query: '2020' }).map((o) => o.id)).toEqual(['b']);
    expect(Core.filterOeuvres(sample, SALLES, { query: 'santé' }).map((o) => o.id)).toEqual(['b']);
  });
  it('combine salle et recherche', () => {
    expect(Core.filterOeuvres(sample, SALLES, { salle: 'espace', query: 'robot' }).map((o) => o.id)).toEqual(['a']);
    expect(Core.filterOeuvres(sample, SALLES, { salle: 'sante', query: 'mars' })).toEqual([]);
  });
});

describe('resultLabel', () => {
  it('gère zéro, un et plusieurs résultats', () => {
    expect(Core.resultLabel(0)).toMatch(/Aucune/);
    expect(Core.resultLabel(1)).toBe('1 œuvre affichée.');
    expect(Core.resultLabel(4)).toBe('4 œuvres affichées.');
  });
});

describe('sortByYear, indexById, toggleId', () => {
  it('trie par année puis par titre', () => {
    const list = [{ an: 2020, t: 'B' }, { an: 2012, t: 'Z' }, { an: 2020, t: 'A' }];
    expect(Core.sortByYear(list).map((o) => o.t)).toEqual(['Z', 'A', 'B']);
  });
  it('indexe par identifiant', () => {
    expect(Core.indexById(sample).c.t).toBe('Autour de Mars');
  });
  it('ajoute puis retire sans muter', () => {
    const l0 = ['a'];
    const l1 = Core.toggleId(l0, 'b');
    expect(l1).toEqual(['a', 'b']);
    expect(l0).toEqual(['a']);
    expect(Core.toggleId(l1, 'a')).toEqual(['b']);
  });
});

describe('expositions', () => {
  it('change chaque jour et boucle', () => {
    const day = 86400000;
    expect(Core.expoIndex(0, 5)).toBe(0);
    expect(Core.expoIndex(day * 6 + 10, 5)).toBe(1);
    expect(Core.expoIndex(123, 0)).toBe(0);
    expect(Core.nextIndex(4, 5)).toBe(0);
    expect(Core.nextIndex(1, 5)).toBe(2);
    expect(Core.nextIndex(1, 0)).toBe(0);
  });
});

describe('quiz', () => {
  it('vérifie les réponses', () => {
    expect(Core.checkAnswer(sample[0], 'reel')).toBe(true);
    expect(Core.checkAnswer(sample[0], 'futur')).toBe(false);
    expect(Core.checkAnswer(sample[2], 'futur')).toBe(true);
    expect(Core.checkAnswer(sample[2], 'reel')).toBe(false);
  });
  it('explique la bonne réponse', () => {
    expect(Core.quizFeedback(sample[0], true)).toBe('Bravo ! C\'est bien réel : 2012.');
    expect(Core.quizFeedback(sample[2], false)).toMatch(/^Raté ! Nous l'avons vu en 2037/);
  });
  it('résume le score', () => {
    expect(Core.quizResult(8, 8).message).toMatch(/voyageur du temps/);
    expect(Core.quizResult(6, 8).message).toMatch(/voyageur du temps/);
    expect(Core.quizResult(5, 8).message).toMatch(/Revisitez/);
    expect(Core.quizResult(1, 8).title).toBe('Vous avez 1 bonne réponse sur 8 !');
    expect(Core.quizResult(3, 8).title).toBe('Vous avez 3 bonnes réponses sur 8 !');
  });
});

describe('livre d’or', () => {
  it('refuse les champs vides', () => {
    expect(Core.validateMessage('', 'x')).toMatchObject({ ok: false, field: 'nom' });
    expect(Core.validateMessage('Ada', '   ')).toMatchObject({ ok: false, field: 'msg' });
    expect(Core.validateMessage(undefined, undefined)).toMatchObject({ ok: false, field: 'nom' });
  });
  it('refuse les textes trop longs', () => {
    expect(Core.validateMessage('a'.repeat(41), 'ok')).toMatchObject({ ok: false, field: 'nom' });
    expect(Core.validateMessage('Ada', 'b'.repeat(201))).toMatchObject({ ok: false, field: 'msg' });
  });
  it('nettoie les espaces', () => {
    expect(Core.validateMessage('  Ada ', ' Bonjour ')).toEqual({ ok: true, nom: 'Ada', msg: 'Bonjour' });
  });
  it('crée et filtre les messages publics, du plus récent au plus ancien', () => {
    const d = new Date(2026, 11, 3);
    const e = Core.makeEntry('Ada', 'Hello', 1, d);
    expect(e).toEqual({ nom: 'Ada', msg: 'Hello', pub: true, date: '03/12/2026' });
    const list = [e, { ...e, msg: 'privé', pub: false }, { ...e, msg: 'dernier' }];
    expect(Core.publicEntries(list).map((m) => m.msg)).toEqual(['dernier', 'Hello']);
    expect(Core.publicEntries(list, 1).map((m) => m.msg)).toEqual(['dernier']);
  });
});

describe('préférences', () => {
  it('borne la taille du texte', () => {
    expect(Core.clampZoom(1, 0.1)).toBe(1.1);
    expect(Core.clampZoom(1.4, 0.1)).toBe(Core.ZOOM_MAX);
    expect(Core.clampZoom(0.85, -0.1)).toBe(Core.ZOOM_MIN);
  });
  it('bascule le thème', () => {
    expect(Core.toggleTheme('clair')).toBe('sombre');
    expect(Core.toggleTheme('sombre')).toBe('clair');
  });
});

describe('createStore', () => {
  it('lit et écrit du JSON', () => {
    const mem = new Map();
    const s = Core.createStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) });
    expect(s.get('x', 42)).toBe(42);
    expect(s.set('x', { a: 1 })).toBe(true);
    expect(s.get('x', null)).toEqual({ a: 1 });
  });
  it('résiste aux erreurs de stockage', () => {
    const broken = { getItem: vi.fn(() => { throw new Error('privé'); }), setItem: vi.fn(() => { throw new Error('quota'); }) };
    const s = Core.createStore(broken);
    expect(s.get('x', 'défaut')).toBe('défaut');
    expect(s.set('x', 1)).toBe(false);
  });
  it('résiste à un JSON corrompu', () => {
    const s = Core.createStore({ getItem: () => '{oups', setItem: () => {} });
    expect(s.get('x', [])).toEqual([]);
  });
});
