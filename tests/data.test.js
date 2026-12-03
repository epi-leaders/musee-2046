import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { SALLES, OEUVRES, EXPOS } = require('../js/lib/musee-data.js');

describe('contenu du musée', () => {
  it('a des identifiants uniques', () => {
    const ids = OEUVRES.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('couvre la période 2006 à 2046', () => {
    OEUVRES.forEach((o) => {
      expect(o.an).toBeGreaterThanOrEqual(2006);
      expect(o.an).toBeLessThanOrEqual(2046);
    });
  });
  it('signale toute réussite postérieure à 2026 comme imaginée', () => {
    OEUVRES.forEach((o) => expect(Boolean(o.futur)).toBe(o.an > 2026));
  });
  it('range chaque œuvre dans une salle existante, avec tous ses champs', () => {
    OEUVRES.forEach((o) => {
      expect(SALLES[o.salle]).toBeTruthy();
      ['id', 't', 'd', 'e', 's'].forEach((k) => expect(String(o[k]).length).toBeGreaterThan(0));
    });
  });
  it('garnit chaque salle', () => {
    Object.keys(SALLES).forEach((s) => expect(OEUVRES.some((o) => o.salle === s)).toBe(true));
  });
  it('propose des expositions complètes', () => {
    expect(EXPOS.length).toBeGreaterThanOrEqual(3);
    EXPOS.forEach((x) => expect(x.t && x.d && x.e).toBeTruthy());
  });
  it('est immuable', () => {
    expect(Object.isFrozen(require('../js/lib/musee-data.js'))).toBe(true);
  });
});
