import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadScript } from './helpers.js';

/* Page de test : chaque élément reçoit une position fixe via data-rect="x,y,largeur,hauteur". */
const PAGE = `
  <h1 data-rect="0,40,400,40">Le musée des réussites</h1>
  <h2 data-rect="600,300,200,30">Salles</h2>
  <p id="p1" data-rect="0,100,300,20">Premier paragraphe du musée</p>
  <p id="p2" data-rect="0,200,300,20">Deuxième paragraphe très intéressant</p>
  <ul id="echelle" data-rect="400,100,100,200"><li data-rect="400,100,100,20">un</li><li data-rect="400,180,100,20">deux</li></ul>
  <ul id="menu" data-rect="0,1000,300,20"><li data-rect="0,1000,100,20">a</li><li data-rect="100,1000,100,20">b</li></ul>
  <button id="ressort" data-rect="0,300,100,30">Ressort</button>
  <input id="glace" data-rect="0,400,200,30">
  <input type="checkbox" id="cb" data-rect="300,400,16,16"><label for="cb" data-rect="320,400,80,16">Option</label>
  <input type="hidden" id="cache">
  <a id="lien" href="#cible" data-rect="0,500,80,20">lien</a>
  <a id="lien2" href="https://exemple.test" data-rect="500,700,80,20">ailleurs</a>
  <a id="haut" href="#" data-rect="500,900,80,20">haut</a>
  <img id="mur" alt="" data-rect="700,0,100,100">
  <p id="sol" data-rect="560,100,400,20">Le sol sous le mur</p>
  <svg id="petit" data-rect="0,0,10,10"></svg>
  <form id="formulaire" data-rect="0,600,300,100"><textarea id="zone" data-rect="0,620,200,40"></textarea></form>
  <details id="coffre" data-rect="0,800,300,40"><summary data-rect="0,800,300,30">Coffre</summary><p>trésor</p></details>
  <div id="carte" style="background:#fff" data-rect="500,500,200,100"><p data-rect="500,500,200,20">carte</p></div>
  <p id="cible" data-rect="0,900,300,20">Cible du portail</p>
  <p data-pingu="ignore" data-rect="0,950,300,20">ignoré</p>
`;

let P;
const T = () => P.test;
const S = () => P.state;
const $ = (s) => document.querySelector(s);
const frames = (n, dt = 0.016) => { for (let i = 0; i < n; i++) T().frame(dt); };
const key = (code, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
const place = (x, y, vy = 0) => { const s = S(); s.x = x; s.y = y; s.vx = 0; s.vy = vy; s.ground = null; s.climbing = null; };

function mockLayout() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
    const r = (this.getAttribute && this.getAttribute('data-rect')) || '0,0,0,0';
    const [x, y, w, h] = r.split(',').map(Number);
    return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h, x, y };
  });
  const de = document.documentElement;
  Object.defineProperty(de, 'scrollHeight', { configurable: true, get: () => 1200 });
  Object.defineProperty(de, 'scrollWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(de, 'clientWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(de, 'clientHeight', { configurable: true, get: () => 800 });
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
}

function boot(config) {
  document.body.innerHTML = PAGE;
  mockLayout();
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  delete window.Pingu;
  window.PINGU_CONFIG = Object.assign({ bugs: 2 }, config);
  document.getElementById('pg-launch')?.remove();
  loadScript('pingu/pingu-game.js');
  P = window.Pingu;
}

beforeEach(() => {
  vi.useFakeTimers();
  boot();
});
afterEach(() => {
  if (P && P.state) P.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('lancement et sortie', () => {
  it('ajoute un bouton de lancement', () => {
    expect($('#pg-launch')).not.toBeNull();
    expect($('#pg-launch').textContent).toMatch(/Pingu/);
  });
  it('démarre avec l’écran d’intro puis joue avec Entrée', () => {
    $('#pg-launch').click();
    expect($('#pg-launch').hidden).toBe(true);
    expect($('#pg-screen').textContent).toMatch(/Pingu prend la page/);
    expect(P.mode).toBe('intro');
    key('Enter');
    expect(P.mode).toBe('play');
    expect($('#pg-screen')).toBeNull();
    expect($('#pg-hud')).not.toBeNull();
  });
  it('se lance aussi depuis l’ancre #pingu', () => {
    window.location.hash = '#pingu';
    boot();
    vi.advanceTimersByTime(400);
    expect(P.mode).toBe('intro');
    window.location.hash = '';
  });
  it('quitte avec Échap et restaure la page à l’identique', () => {
    const avant = document.body.innerHTML;
    P.start();
    key('Enter');
    frames(30);
    T().corruptStart($('#p1'), 1);
    T().corruptTick(1);
    key('Escape');
    expect(P.state).toBeNull();
    expect(document.body.querySelectorAll('[class*="pg-"]')).toHaveLength(0);
    expect($('#pg-layer')).toBeNull();
    expect($('#p1').textContent).toBe('Premier paragraphe du musée');
    expect(document.body.innerHTML.replace(/ class=""/g, '')).toBe(avant);
  });
  it('se met en pause et reprend', () => {
    P.start();
    key('Enter');
    key('KeyP');
    expect(P.mode).toBe('pause');
    expect($('#pg-screen').textContent).toMatch(/Pause/);
    key('Enter');
    expect(P.mode).toBe('play');
  });
  it('quitte depuis l’écran d’intro', () => {
    P.start();
    $('#pg-screen [data-a="quit"]').click();
    expect(P.state).toBeNull();
    expect($('#pg-launch').hidden).toBe(false);
  });
});

describe('détournement des éléments HTML', () => {
  it('donne un rôle à chaque type d’élément', () => {
    const c = (s) => T().classify($(s));
    expect(c('h1')).toBe('bump');
    expect(c('#p1')).toBe('platform');
    expect(c('#echelle')).toBe('ladder?');
    expect(c('#ressort')).toBe('spring');
    expect(c('#glace')).toBe('ice');
    expect(c('#zone')).toBe('ice');
    expect(c('#cb')).toBe('shield');
    expect(c('#cache')).toBeNull();
    expect(c('#lien')).toBe('portal');
    expect(c('#mur')).toBe('wall');
    expect(c('#petit')).toBe('wall?');
    expect(c('#formulaire')).toBe('checkpoint');
    expect(c('#coffre')).toBe('chest');
    expect(c('#carte')).toBe('card?');
    expect(c('[data-pingu="ignore"]')).toBeNull();
  });
  it('marque visuellement la page au lancement', () => {
    P.start();
    expect($('#echelle').classList.contains('pg-ladder')).toBe(true);
    expect($('#menu').classList.contains('pg-ladder')).toBe(false);
    expect($('#ressort').classList.contains('pg-spring')).toBe(true);
    expect($('#glace').classList.contains('pg-ice')).toBe(true);
    expect($('#lien').classList.contains('pg-portal')).toBe(true);
    expect($('#mur').classList.contains('pg-wall')).toBe(true);
    expect($('#cb').classList.contains('pg-shieldbox')).toBe(true);
    expect($('#coffre').classList.contains('pg-chest')).toBe(true);
    expect($('h1').classList.contains('pg-bump')).toBe(true);
    const l = T().lists();
    expect(l.ladders).toHaveLength(1);
    expect(l.walls.some((w) => w.el.id === 'mur')).toBe(true);
    expect(l.walls.some((w) => w.el.id === 'petit')).toBe(false);
  });
});

describe('physique et mécaniques', () => {
  beforeEach(() => {
    P.start();
    key('Enter');
    S().bugs.forEach((b) => { b.alive = false; b.dom.remove(); });
    S().landed = true;
  });

  it('tombe et atterrit sur un paragraphe', () => {
    place(50, 40, 0);
    frames(40);
    expect(S().ground && S().ground.el.id).toBe('p1');
    expect(S().y + 44).toBe(100);
  });
  it('marche, saute et retombe', () => {
    place(50, 56);
    frames(3);
    const x0 = S().x;
    T().key('r', 1);
    frames(10);
    T().key('r', 0);
    expect(S().x).toBeGreaterThan(x0);
    expect(S().face).toBe(1);
    T().key('j', 1);
    frames(1);
    expect(S().vy).toBeLessThan(0);
    T().key('j', 0);
    frames(80);
    expect(S().ground).not.toBeNull();
  });
  it('rebondit sur un bouton trampoline', () => {
    place(20, 250, 300);
    frames(5);
    expect(S().found.has('spring')).toBe(true);
    expect(S().vy).toBeLessThan(-900);
  });
  it('glisse sur un champ de saisie', () => {
    place(20, 350, 300);
    frames(10);
    expect(S().ground.kind).toBe('ice');
    expect(S().found.has('ice')).toBe(true);
  });
  it('grimpe à l’échelle d’une liste', () => {
    place(430, 250);
    T().key('u', 1);
    frames(5);
    expect(S().climbing).not.toBeNull();
    frames(80);
    T().key('u', 0);
    expect(S().found.has('ladder')).toBe(true);
    expect(S().y + 44).toBeLessThanOrEqual(102);
  });
  it('se téléporte par un lien vers sa cible', () => {
    place(10, 456);
    frames(3);
    T().key('d', 1);
    frames(1);
    T().key('d', 0);
    expect(S().found.has('portal')).toBe(true);
    expect(S().y).toBeLessThan(900);
    expect(S().y).toBeGreaterThan(800);
  });
  it('remonte en haut de page avec un lien #', () => {
    T().warp({ el: $('#haut'), l: 500, t: 900, r: 580, b: 920 });
    expect(S().y).toBe(4);
  });
  it('passe au lien suivant quand la cible est externe', () => {
    T().fullScan();
    const lien2 = T().lists().portals.find((p) => p.el.id === 'lien2');
    T().warp(lien2);
    expect(S().found.has('portal')).toBe(true);
  });
  it('active un checkpoint en touchant un formulaire', () => {
    place(10, 640);
    frames(1);
    expect(S().respawn).not.toBeNull();
    expect($('#formulaire').classList.contains('pg-saved')).toBe(true);
  });
  it('coche une case pour obtenir un bouclier, puis la décoche', () => {
    place(310, 380);
    frames(1);
    expect($('#cb').checked).toBe(true);
    expect(S().shield).toBeGreaterThan(0);
    S().shield = 0.01;
    frames(2);
    expect(S().shield).toBe(0);
    expect($('#cb').checked).toBe(false);
  });
  it('ouvre un coffre <details> et le referme en quittant', () => {
    const vies = S().hearts;
    S().hearts = 1;
    place(20, 790);
    frames(1);
    expect($('#coffre').open).toBe(true);
    expect(S().hearts).toBe(2);
    expect(S().ammo).toBe(8);
    expect(vies).toBe(3);
    P.stop();
    expect($('#coffre').open).toBe(false);
  });
  it('donne un poisson en cognant un titre par dessous', () => {
    const avant = S().ammo;
    place(650, 334, -500);
    frames(3);
    expect(S().ammo).toBe(avant + 1);
    expect(S().found.has('bump')).toBe(true);
  });
  it('est bloqué par une image', () => {
    place(600, 56);
    frames(2);
    T().key('r', 1);
    frames(20);
    T().key('r', 0);
    expect(S().x + 36).toBeLessThanOrEqual(700);
    expect(S().found.has('wall')).toBe(true);
  });
  it('lance des poissons et prévient quand il n’en a plus', () => {
    S().ammo = 1;
    T().key('f', 1); frames(1); T().key('f', 0);
    expect(S().fishes).toHaveLength(1);
    expect(S().ammo).toBe(0);
    T().key('f', 1); frames(1); T().key('f', 0);
    expect(S().fishes).toHaveLength(1);
    frames(120);
    expect(S().fishes).toHaveLength(0);
  });
});

describe('bugs, boss et fin de partie', () => {
  beforeEach(() => {
    P.start();
    key('Enter');
    S().landed = true;
  });

  it('les bugs corrompent le texte, qui redevient lisible quand on les écrase', () => {
    const bug = S().bugs[0];
    const el = bug.el;
    const original = el.textContent;
    T().corruptStop(el);
    T().corruptStart(el, 1);
    T().corruptTick(1);
    expect(el.textContent).not.toBe(original);
    place(bug.x - 5, bug.y - 46, 300);
    S().inv = 0;
    frames(3);
    expect(bug.alive).toBe(false);
    expect(el.textContent).toBe(original);
  });
  it('un poisson écrase un bug', () => {
    const bug = S().bugs[0];
    S().fishes.push({ x: bug.x, y: bug.y, vx: 0, vy: 0, life: 1, face: 1, dom: document.createElement('div') });
    frames(1);
    expect(bug.alive).toBe(false);
  });
  it('un bug blesse Pingu, et le bouclier le protège', () => {
    const bug = S().bugs[0];
    bug.vx = 0;
    place(bug.x, bug.y - 20);
    S().inv = 0;
    frames(1);
    expect(S().hearts).toBe(2);
    S().shield = 5;
    S().inv = 0;
    place(bug.x, bug.y - 20);
    frames(1);
    expect(bug.alive).toBe(false);
  });
  it('kernel panic à zéro vie, puis reboot', () => {
    S().hearts = 1;
    T().hurt(0);
    expect(P.mode).toBe('lose');
    expect($('#pg-screen').textContent).toMatch(/KERNEL PANIC/);
    key('Enter');
    expect(P.mode).toBe('play');
    expect(S().hearts).toBe(3);
  });
  it('reprend au checkpoint', () => {
    S().respawn = { x: 10, y: 600 };
    S().hearts = 1;
    T().hurt(0);
    $('#pg-screen [data-a="cp"]').click();
    expect(S().hearts).toBe(3);
    expect(S().y).toBe(600);
  });
  it('les bugs oubliés se dupliquent', () => {
    const n = S().bugs.length;
    T().forkBug();
    expect(S().bugs.length).toBe(n + 1);
  });
  it('les 3 fragments réveillent le boss, qui tombe sous les coups', () => {
    S().frags.forEach((f) => { place(f.x, f.y); frames(1); });
    expect(S().fragCount).toBe(3);
    expect(S().boss).not.toBeNull();
    expect($('#pg-bossbar')).not.toBeNull();
    expect($('h1').classList.contains('pg-boss')).toBe(true);
    place(100, 300);
    S().boss.fireT = 0;
    S().inv = 5;
    frames(2);
    expect(S().glyphs.length).toBeGreaterThan(0);
    for (let i = 0; i < 12; i++) { S().boss.hitCd = 0; T().bossHit(1); }
    expect(S().boss.dead).toBe(true);
    expect(S().bugs.every((b) => !b.alive)).toBe(true);
    vi.advanceTimersByTime(800);
    expect(P.mode).toBe('win');
    vi.advanceTimersByTime(1400);
    expect($('#pg-screen').textContent).toMatch(/Page sauvée/);
    expect($('#pg-screen').textContent).toMatch(/Titre h1 = boss final/);
    expect($('h1').textContent).toBe('Le musée des réussites');
    key('Enter');
    expect(P.mode).toBe('play');
  });
  it('les poissons et les coups de tête blessent le boss', () => {
    T().startBoss();
    const hp = S().boss.hp;
    S().fishes.push({ x: 100, y: 50, vx: 0, vy: 0, life: 1, face: 1, dom: document.createElement('div') });
    frames(1);
    expect(S().boss.hp).toBe(hp - 1);
    S().boss.hitCd = 0;
    place(100, 84, -600);
    frames(2);
    expect(S().boss.hp).toBe(hp - 3);
  });
});

describe('écrire dans la page', () => {
  beforeEach(() => {
    P.start();
    key('Enter');
  });

  it('laisse taper dans un champ sans faire bouger Pingu', () => {
    const glace = $('#glace');
    glace.focus();
    glace.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }));
    frames(3);
    expect(S().vx).toBe(0);
    glace.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
    expect(P.state).not.toBeNull();
  });
  it('transforme un texte publié en nouvelle plateforme', async () => {
    const p = document.createElement('p');
    p.textContent = 'Un nouveau message du livre d’or';
    p.setAttribute('data-rect', '0,1100,300,20');
    document.body.appendChild(p);
    await Promise.resolve();
    vi.advanceTimersByTime(600);
    expect(S().found.has('write')).toBe(true);
    expect(T().lists().plats.some((x) => x.el === p)).toBe(true);
  });
});
