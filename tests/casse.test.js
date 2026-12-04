import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadScript } from './helpers.js';

/* Page de test : chaque élément reçoit une position via data-rect="x,y,largeur,hauteur" (écran 1000 x 800). */
const PAGE = `
  <h1 id="titre" data-rect="100,100,400,40">Le musée</h1>
  <p id="p1" data-rect="100,200,300,20">Un paragraphe</p>
  <button id="b1" data-rect="500,200,100,30">Bouton</button>
  <input id="i1" data-rect="100,300,200,30">
  <img id="im" alt="photo" data-rect="600,300,100,100">
  <details><summary id="s1" data-rect="100,400,200,20">Vitrine</summary><p>caché</p></details>
  <label id="l1" data-rect="400,450,100,20">Étiquette</label>
  <p id="bas" data-rect="100,780,300,20">Trop bas pour être une brique</p>
  <section id="parent" data-rect="0,500,900,100"><p id="enfant" data-rect="10,510,200,20">Enfant</p></section>
`;

let C;
const S = () => C.state;
const T = () => C.test;
const $ = (s) => document.querySelector(s);
const frames = (n, dt = 0.016) => { for (let i = 0; i < n; i++) T().frame(dt); };
const key = (k, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));

function boot() {
  document.body.innerHTML = PAGE;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
    const r = (this.getAttribute && this.getAttribute('data-rect')) || '0,0,0,0';
    const [x, y, w, h] = r.split(',').map(Number);
    return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h, x, y };
  });
  const de = document.documentElement;
  Object.defineProperty(de, 'clientWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(de, 'clientHeight', { configurable: true, get: () => 800 });
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  delete window.CasseSite;
  loadScript('casse/casse-site.js');
  C = window.CasseSite;
}

beforeEach(() => { vi.useFakeTimers(); boot(); });
afterEach(() => {
  if (C && C.state) C.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('lancement', () => {
  it('affiche l’intro, bloque le défilement puis joue avec Espace', () => {
    C.start();
    expect($('.cs-msg').textContent).toMatch(/Casse-site/);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(S().mode).toBe('intro');
    key(' ');
    expect(S().mode).toBe('play');
    expect($('.cs-msg')).toBeNull();
  });
  it('se lance avec l’ancre #casse', () => {
    window.location.hash = '#casse';
    boot();
    vi.advanceTimersByTime(400);
    expect(S()).not.toBeNull();
    window.location.hash = '';
  });
  it('ne lance pas deux parties à la fois', () => {
    C.start();
    const s = S();
    C.start();
    expect(S()).toBe(s);
  });
});

describe('les éléments de la page deviennent des briques', () => {
  it('ne garde que les éléments visibles, feuilles de l’arbre, hors zone de la raquette', () => {
    C.start();
    const ids = S().bricks.map((b) => b.el.id);
    expect(ids).toEqual(expect.arrayContaining(['titre', 'p1', 'b1', 'i1', 'im', 's1', 'l1', 'enfant']));
    expect(ids).not.toContain('bas');
    expect(ids).not.toContain('parent');
    expect($('#p1').classList.contains('cs-brick')).toBe(true);
  });
  it('donne plus de résistance aux images et aux grands titres', () => {
    expect(T().kindOf($('#im')).hp).toBe(3);
    expect(T().kindOf($('#titre')).hp).toBe(3);
    expect(T().kindOf($('#p1')).hp).toBe(1);
    expect(T().kindOf($('#b1')).bonus).toBe('multi');
  });
});

describe('physique', () => {
  beforeEach(() => { C.start(); T().play(); });

  it('la boule reste sur la raquette puis part vers le haut au lancement', () => {
    frames(2);
    const ball = S().balls[0];
    expect(ball.stuck).toBe(true);
    key(' ');
    expect(ball.stuck).toBe(false);
    expect(ball.vy).toBeLessThan(0);
  });
  it('rebondit sur un rectangle du bon côté', () => {
    const ball = { x: 100, y: 95 - 2 * T().R + 4, vx: 0, vy: 300 };
    expect(T().bounce(ball, { left: 50, right: 300, top: 95, bottom: 140 })).toBe(true);
    expect(ball.vy).toBeLessThan(0);
    const side = { x: 40, y: 100, vx: 300, vy: 0 };
    expect(T().bounce(side, { left: 55, right: 300, top: 90, bottom: 140 })).toBe(true);
    expect(side.vx).toBeLessThan(0);
    expect(T().bounce({ x: 0, y: 0, vx: 1, vy: 1 }, { left: 500, right: 600, top: 500, bottom: 600 })).toBe(false);
  });
  it('rebondit sur les bords et sur la raquette', () => {
    const ball = S().balls[0];
    ball.stuck = false;
    ball.x = -5; ball.y = 300; ball.vx = -300; ball.vy = 0;
    frames(1);
    expect(ball.vx).toBeGreaterThan(0);
    ball.x = 1000; ball.vx = 300;
    frames(1);
    expect(ball.vx).toBeLessThan(0);
    ball.y = -3; ball.vy = -300; ball.vx = 0;
    frames(1);
    expect(ball.vy).toBeGreaterThan(0);
    S().px = 400;
    ball.x = 460; ball.y = 760 - 2 * T().R - 1; ball.vx = 0; ball.vy = 300;
    frames(1);
    expect(ball.vy).toBeLessThan(0);
  });
  it('casse une brique et éparpille ses lettres', () => {
    const ball = S().balls[0];
    ball.stuck = false;
    ball.x = 150; ball.y = 220; ball.vx = 0; ball.vy = -300;
    frames(1);
    expect($('#p1').classList.contains('cs-broken')).toBe(true);
    expect(S().score).toBeGreaterThan(0);
    expect(S().shards.length).toBeGreaterThan(0);
    ball.stuck = true;
    frames(100);
    expect(S().shards.length).toBe(0);
  });
  it('fissure puis casse une brique résistante', () => {
    const b = S().bricks.find((x) => x.el.id === 'im');
    T().hitBrick(b);
    expect(b.alive).toBe(true);
    expect(b.el.classList.contains('cs-crack')).toBe(true);
    T().hitBrick(b);
    T().hitBrick(b);
    expect(b.alive).toBe(false);
  });
  it('perd une vie quand la boule tombe, puis la partie', () => {
    const ball = S().balls[0];
    ball.stuck = false; ball.y = 900; ball.vy = 300;
    frames(1);
    expect(S().lives).toBe(2);
    expect(S().balls).toHaveLength(1);
    for (let i = 0; i < 2; i++) { S().balls[0].stuck = false; S().balls[0].y = 900; frames(1); }
    expect(S().mode).toBe('end');
    expect($('.cs-msg').textContent).toMatch(/Plus de boules/);
    $('.cs-msg .cs-btn').click();
    expect(S().lives).toBe(3);
    expect(S().mode).toBe('play');
  });
});

describe('bonus détournés', () => {
  beforeEach(() => { C.start(); T().play(); S().balls[0].stuck = false; });

  it('bouton : multiballe', () => {
    T().applyBonus('multi');
    expect(S().balls).toHaveLength(3);
  });
  it('champ : raquette élargie, puis normale', () => {
    T().applyBonus('large');
    frames(1);
    expect(S().pw).toBeGreaterThan(140);
    S().large = 0.001;
    frames(2);
    expect(S().pw).toBe(140);
  });
  it('vitrine : la boule ralentit', () => {
    const b = S().balls[0];
    b.vx = 100; b.vy = -100;
    T().applyBonus('slow');
    expect(b.vx).toBeCloseTo(70);
  });
  it('étiquette : filet de sécurité qui renvoie la boule', () => {
    T().applyBonus('shield');
    const b = S().balls[0];
    b.y = 900; b.vy = 300;
    frames(1);
    expect(S().lives).toBe(3);
    expect(b.vy).toBeLessThan(0);
    expect(document.querySelector('.cs-net').style.display).toBe('block');
  });
});

describe('écrans et fin', () => {
  beforeEach(() => { C.start(); T().play(); });

  it('passe à l’écran suivant quand tout est cassé, et finit en bas de page', () => {
    let y = 0;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => y);
    window.scrollTo.mockImplementation((x, ny) => { y = ny; });
    S().bricks.forEach((b) => { if (b.alive) T().breakBrick(b); });
    expect(S().level).toBe(2);
    window.scrollTo.mockImplementation(() => {});
    S().bricks.forEach((b) => { if (b.alive) T().breakBrick(b); });
    expect(S().mode).toBe('end');
    expect($('.cs-msg').textContent).toMatch(/Chantier terminé/);
  });
  it('se déplace au clavier et à la souris', () => {
    const x0 = S().px;
    key('ArrowRight');
    frames(10);
    key('ArrowRight', 'keyup');
    expect(S().px).toBeGreaterThan(x0);
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 200 }));
    expect(S().px).toBe(200 - S().pw / 2);
    window.dispatchEvent(new MouseEvent('pointerdown', { clientX: 200 }));
    expect(S().balls[0].stuck).toBe(false);
  });
  it('Échap reconstruit la page à l’identique', () => {
    S().bricks.slice(0, 3).forEach((b) => T().breakBrick(b));
    key('Escape');
    expect(S()).toBeNull();
    expect(document.body.querySelectorAll('[class*="cs-"]')).toHaveLength(0);
    expect(document.getElementById('cs-ui')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
  });
});
