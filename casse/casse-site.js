/*!
 * Casse-site (défi Capgemini, Nuit de l'Info 2026)
 * Un casse-briques où les briques sont les vrais éléments de la page :
 * titres, paragraphes, boutons, images... La boule de démolition les casse
 * en morceaux de lettres, et tout est restauré en quittant.
 *
 * Intégration : <script src="casse/casse-site.js" defer></script>
 * Lancement : window.CasseSite.start(), ou l'ancre #casse dans l'adresse.
 * Licence : MIT.
 */
(function (root) {
  'use strict';
  if (root.CasseSite) return;
  const W = root;
  const D = root.document;

  /* ---------------- Réglages ---------------- */
  const R = 9;                 // rayon de la boule
  const PADDLE_H = 14;
  const PADDLE_W = 140;
  const SPEED = 430;           // vitesse initiale (px/s)
  const SPEED_MAX = 760;
  const MAX_BRICKS = 70;
  const SEL = 'h1,h2,h3,h4,p,li,button,img,label,summary,input,select,textarea,.badge,.chip,.emoji,.kicker,.logo,.stats strong,.stats span,.frise .an';

  /* Rôle de chaque type d'élément (le détournement) */
  const KINDS = {
    img: { hp: 3, pts: 50, label: 'mur porteur' },
    h1: { hp: 3, pts: 60, label: 'grand titre' },
    h2: { hp: 2, pts: 30, label: 'titre' },
    h3: { hp: 2, pts: 25, label: 'titre' },
    button: { hp: 1, pts: 20, label: 'bouton', bonus: 'multi' },
    input: { hp: 1, pts: 20, label: 'champ', bonus: 'large' },
    textarea: { hp: 1, pts: 20, label: 'champ', bonus: 'large' },
    select: { hp: 1, pts: 20, label: 'champ', bonus: 'large' },
    summary: { hp: 1, pts: 20, label: 'vitrine', bonus: 'slow' },
    label: { hp: 1, pts: 15, label: 'étiquette', bonus: 'shield' },
    default: { hp: 1, pts: 10, label: 'texte' }
  };
  const BONUS_TXT = {
    multi: 'Bouton cassé : multiballe !',
    large: 'Champ de saisie : raquette élargie !',
    slow: 'Vitrine ouverte : la boule ralentit',
    shield: 'Étiquette : filet de sécurité 10 s'
  };

  /* ---------------- Utilitaires ---------------- */
  function rand01() {
    const buf = new Uint32Array(1);
    W.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function el(tag, cls, text) {
    const e = D.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function kindOf(e) {
    const tag = e.tagName.toLowerCase();
    return KINDS[tag] || KINDS.default;
  }
  function isUI(e) { return Boolean(e.closest && e.closest('[data-cs-ui],[data-pg-ui]')); }
  function vw() { return D.documentElement.clientWidth || W.innerWidth; }
  function vh() { return D.documentElement.clientHeight || W.innerHeight; }

  const CSS = [
    '#cs-ui{position:fixed;inset:0;z-index:2147483500;pointer-events:none;font:700 14px/1.3 system-ui,-apple-system,Segoe UI,sans-serif}',
    '.cs-ball{position:fixed;left:0;top:0;width:' + (R * 2) + 'px;height:' + (R * 2) + 'px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#9ca3af 40%,#374151);box-shadow:0 2px 6px rgba(0,0,0,.45)}',
    '.cs-paddle{position:fixed;left:0;height:' + PADDLE_H + 'px;border-radius:8px;background:linear-gradient(#f59e0b,#b45309);box-shadow:0 3px 0 #78350f,0 6px 14px rgba(0,0,0,.3);transition:width .2s}',
    '.cs-net{position:fixed;left:0;right:0;height:4px;background:repeating-linear-gradient(90deg,#22d3ee 0 12px,transparent 12px 18px);display:none}',
    '.cs-hud{position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:14px;padding:8px 14px;border-radius:12px;background:rgba(17,24,39,.92);color:#f9fafb;box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:auto}',
    '.cs-hud button{all:unset;cursor:pointer;padding:0 6px;border-radius:6px;background:#374151}',
    '.cs-msg{position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);max-width:min(520px,90vw);padding:18px 22px;border-radius:16px;background:rgba(17,24,39,.95);color:#fff;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.45);pointer-events:auto}',
    '.cs-msg h2{margin:0 0 8px;font-size:24px}',
    '.cs-msg p{margin:0 0 12px;font-weight:500}',
    '.cs-msg .cs-btn{all:unset;cursor:pointer;display:inline-block;margin:4px;padding:10px 16px;border-radius:10px;background:#f59e0b;color:#1f2937;font-weight:800}',
    '.cs-toast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:#111827;color:#fde68a;opacity:0;transition:opacity .2s}',
    '.cs-toast.cs-on{opacity:1}',
    '.cs-shard{position:fixed;left:0;top:0;font:800 16px/1 Georgia,serif;color:#1f2937;pointer-events:none;will-change:transform}',
    '.cs-brick{outline:2px dashed rgba(245,158,11,.75)!important;outline-offset:2px}',
    '.cs-crack{outline-color:#dc2626!important;outline-style:solid!important;filter:contrast(1.2) sepia(.4)}',
    '.cs-hit{animation:cs-shake .18s}',
    '.cs-broken{visibility:hidden!important}',
    '.cs-on #pg-launch{display:none!important}',
    '@keyframes cs-shake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}',
    '@media (prefers-reduced-motion:reduce){.cs-hit{animation:none}}'
  ].join('\n');

  /* ---------------- État ---------------- */
  let S = null;
  let ui = null;
  let rafId = 0;
  let last = 0;
  const touched = new Set();

  function mark(e, cls) { e.classList.add(cls); touched.add(e); }

  /* Choisit les briques : éléments visibles de l'écran, sans enfants briques. */
  function scanBricks() {
    const top = 70;
    const bottom = vh() - 150;
    const all = Array.from(D.querySelectorAll(SEL)).filter(function (e) {
      if (isUI(e) || e.closest('dialog:not([open]),[hidden]')) return false;
      const r = e.getBoundingClientRect();
      return r.width >= 16 && r.height >= 8 && r.top >= top && r.bottom <= bottom && r.left >= 0 && r.right <= vw();
    });
    const leaves = all.filter(function (e) { return !all.some(function (o) { return o !== e && e.contains(o); }); });
    return leaves.slice(0, MAX_BRICKS).map(function (e) {
      const k = kindOf(e);
      mark(e, 'cs-brick');
      return { el: e, hp: k.hp, max: k.hp, kind: k, alive: true };
    });
  }

  function rectOf(b) { return b.el.getBoundingClientRect(); }

  function newBall(x, y, angle, speed) {
    const dom = el('div', 'cs-ball');
    ui.appendChild(dom);
    return { x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, dom: dom, stuck: false };
  }

  function toast(text) {
    ui.toast.textContent = text;
    ui.toast.classList.add('cs-on');
    clearTimeout(ui.toastT);
    ui.toastT = setTimeout(function () { if (ui) ui.toast.classList.remove('cs-on'); }, 1600);
  }

  function hud() {
    if (!ui) return;
    const left = S.bricks.filter(function (b) { return b.alive; }).length;
    ui.info.textContent = '❤️ ' + S.lives + '   ★ ' + S.score + '   🧱 ' + left + '   Écran ' + S.level + (S.combo > 1 ? '   combo x' + S.combo : '');
  }

  function buildUI() {
    if (!D.getElementById('cs-style')) {
      const st = el('style');
      st.id = 'cs-style';
      st.textContent = CSS;
      D.head.appendChild(st);
    }
    ui = el('div');
    ui.id = 'cs-ui';
    ui.setAttribute('data-cs-ui', '');
    ui.setAttribute('aria-hidden', 'true');
    const bar = el('div', 'cs-hud');
    ui.info = el('span');
    const quit = el('button', null, '✕');
    quit.title = 'Quitter (Échap)';
    quit.addEventListener('click', stop);
    bar.append(ui.info, quit);
    ui.paddle = el('div', 'cs-paddle');
    ui.net = el('div', 'cs-net');
    ui.toast = el('div', 'cs-toast');
    ui.append(bar, ui.paddle, ui.net, ui.toast);
    D.documentElement.appendChild(ui);
  }

  function message(title, text, actions) {
    clearMessage();
    const box = el('div', 'cs-msg');
    box.append(el('h2', null, title), el('p', null, text));
    actions.forEach(function (a) {
      const b = el('button', 'cs-btn', a[0]);
      b.addEventListener('click', a[1]);
      box.appendChild(b);
    });
    ui.msg = box;
    ui.appendChild(box);
  }
  function clearMessage() { if (ui && ui.msg) { ui.msg.remove(); ui.msg = null; } }

  /* ---------------- Partie ---------------- */
  function serve() {
    S.balls.forEach(function (b) { b.dom.remove(); });
    const ball = newBall(S.px + S.pw / 2 - R, vh() - 60 - R * 2, -Math.PI / 2, SPEED);
    ball.stuck = true;
    S.balls = [ball];
  }

  function newLevel() {
    S.bricks = scanBricks();
    if (!S.bricks.length) return finish(true);
    serve();
    hud();
    return true;
  }

  function start() {
    if (S) return;
    buildUI();
    S = {
      px: vw() / 2 - PADDLE_W / 2, pw: PADDLE_W, balls: [], bricks: [], shards: [],
      lives: 3, score: 0, level: 1, combo: 0, shield: 0, large: 0, mode: 'intro',
      prevOverflow: D.documentElement.style.overflow
    };
    D.documentElement.style.overflow = 'hidden';
    D.documentElement.classList.add('cs-on');
    W.addEventListener('keydown', onKey, true);
    W.addEventListener('pointermove', onMove);
    W.addEventListener('pointerdown', onDown);
    newLevel();
    message('Casse-site 🧱', 'Le musée est en travaux : cassez la page ! Chaque élément est une brique. Les boutons donnent une multiballe, les champs élargissent la raquette, les vitrines ralentissent la boule, les étiquettes posent un filet. Souris, doigt ou flèches pour bouger, Espace pour lancer.',
      [['Démolir ! (Espace)', play], ['Plus tard', stop]]);
    last = W.performance.now();
    rafId = W.requestAnimationFrame(loop);
  }

  function play() {
    clearMessage();
    S.mode = 'play';
  }

  function launch() {
    S.balls.forEach(function (b) {
      if (!b.stuck) return;
      b.stuck = false;
      const a = -Math.PI / 2 + (rand01() - 0.5) * 0.8;
      b.vx = Math.cos(a) * SPEED;
      b.vy = Math.sin(a) * SPEED;
    });
  }

  function finish(won) {
    S.mode = 'end';
    S.balls.forEach(function (b) { b.dom.remove(); });
    S.balls = [];
    if (won) {
      message('Chantier terminé 🎉', 'Toute la page est démolie ! Score : ' + S.score + '. Rassurez-vous : en quittant, le musée se reconstruit à l\'identique.',
        [['Rejouer', restart], ['Reconstruire le site', stop]]);
    } else {
      message('Plus de boules 💥', 'Score : ' + S.score + ' à l\'écran ' + S.level + '. La page a résisté... cette fois.',
        [['Rejouer', restart], ['Quitter', stop]]);
    }
    return false;
  }

  function restart() {
    restorePage();
    W.scrollTo(0, 0);
    S.lives = 3; S.score = 0; S.level = 1; S.combo = 0; S.shield = 0; S.large = 0;
    newLevel();
    play();
  }

  function nextScreen() {
    const before = W.scrollY;
    W.scrollTo(0, before + vh() - 220);
    if (W.scrollY === before) return finish(true);
    S.level++;
    toast('Écran ' + S.level + ' : on continue la démolition !');
    return newLevel();
  }

  function breakBrick(b) {
    b.alive = false;
    const k = b.kind;
    S.combo++;
    S.score += k.pts * Math.max(1, S.combo);
    shatter(b);
    mark(b.el, 'cs-broken');
    if (k.bonus) applyBonus(k.bonus);
    if (!S.bricks.some(function (o) { return o.alive; })) nextScreen();
  }

  function applyBonus(kind) {
    toast(BONUS_TXT[kind]);
    if (kind === 'multi' && S.balls.length) {
      const src = S.balls[0];
      [-0.5, 0.5].forEach(function (d) {
        const sp = Math.hypot(src.vx, src.vy) || SPEED;
        const a = Math.atan2(src.vy, src.vx) + d;
        S.balls.push(newBall(src.x, src.y, a, sp));
      });
    } else if (kind === 'large') {
      S.large = 10;
    } else if (kind === 'slow') {
      S.balls.forEach(function (b) { b.vx *= 0.7; b.vy *= 0.7; });
    } else if (kind === 'shield') {
      S.shield = 10;
    }
  }

  /* Le texte de la brique se brise en lettres qui tombent. */
  function shatter(b) {
    const r = rectOf(b);
    const text = (b.el.textContent || b.el.getAttribute('alt') || '▦').replace(/\s+/g, '');
    const n = Math.min(12, Math.max(4, text.length));
    for (let i = 0; i < n; i++) {
      const s = el('span', 'cs-shard', text.charAt(Math.floor(rand01() * text.length)) || '▦');
      ui.appendChild(s);
      S.shards.push({ dom: s, x: r.left + rand01() * r.width, y: r.top + rand01() * r.height, vx: (rand01() - 0.5) * 240, vy: -rand01() * 220, rot: 0, vr: (rand01() - 0.5) * 720, life: 1.2 });
    }
  }

  function hitBrick(b) {
    b.hp--;
    b.el.classList.remove('cs-hit');
    void b.el.offsetWidth;
    mark(b.el, 'cs-hit');
    if (b.hp <= 0) breakBrick(b);
    else mark(b.el, 'cs-crack');
  }

  /* Rebond d'une boule sur un rectangle : renvoie true en cas de contact. */
  function bounce(ball, r) {
    const cx = ball.x + R;
    const cy = ball.y + R;
    const nx = clamp(cx, r.left, r.right);
    const ny = clamp(cy, r.top, r.bottom);
    const dx = cx - nx;
    const dy = cy - ny;
    if (dx * dx + dy * dy > R * R) return false;
    const overlapX = Math.min(cx + R - r.left, r.right - (cx - R));
    const overlapY = Math.min(cy + R - r.top, r.bottom - (cy - R));
    if (overlapX < overlapY) {
      ball.vx = cx < (r.left + r.right) / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
    } else {
      ball.vy = cy < (r.top + r.bottom) / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
    }
    return true;
  }

  function stepBall(ball, dt, paddleY) {
    if (ball.stuck) {
      ball.x = S.px + S.pw / 2 - R;
      ball.y = paddleY - R * 2 - 2;
      return true;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < 0) { ball.x = 0; ball.vx = Math.abs(ball.vx); }
    if (ball.x + R * 2 > vw()) { ball.x = vw() - R * 2; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < 0) { ball.y = 0; ball.vy = Math.abs(ball.vy); }
    /* raquette : l'angle dépend du point d'impact */
    if (ball.vy > 0 && ball.y + R * 2 >= paddleY && ball.y + R * 2 <= paddleY + PADDLE_H + 10 && ball.x + R * 2 >= S.px && ball.x <= S.px + S.pw) {
      const hit = clamp((ball.x + R - S.px) / S.pw, 0, 1);
      const a = -Math.PI / 2 + (hit - 0.5) * 2.2;
      const sp = Math.min(SPEED_MAX, Math.hypot(ball.vx, ball.vy) * 1.02);
      ball.vx = Math.cos(a) * sp;
      ball.vy = Math.sin(a) * sp;
      ball.y = paddleY - R * 2;
      S.combo = 0;
    }
    for (let i = 0; i < S.bricks.length; i++) {
      const b = S.bricks[i];
      if (b.alive && bounce(ball, rectOf(b))) { hitBrick(b); break; }
    }
    if (ball.y > vh()) {
      if (S.shield > 0) { ball.y = vh() - R * 2 - 6; ball.vy = -Math.abs(ball.vy); return true; }
      ball.dom.remove();
      return false;
    }
    return true;
  }

  function frame(dt) {
    if (!S) return;
    if (S.large > 0) S.large -= dt;
    if (S.shield > 0) S.shield -= dt;
    S.pw = S.large > 0 ? PADDLE_W * 1.7 : PADDLE_W;
    if (S.keyDir) S.px += S.keyDir * 620 * dt;
    S.px = clamp(S.px, 0, vw() - S.pw);
    const paddleY = vh() - 40;
    if (S.mode === 'play') {
      const before = S.balls;
      const kept = before.filter(function (b) { return stepBall(b, dt, paddleY); });
      if (S.balls === before) S.balls = kept;
      if (!S.balls.length && S.mode === 'play') {
        S.lives--;
        S.combo = 0;
        if (S.lives <= 0) finish(false);
        else { serve(); toast('Boule perdue ! Encore ' + S.lives); }
      }
    }
    S.shards = S.shards.filter(function (s) {
      s.life -= dt; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
      s.dom.style.transform = 'translate(' + Math.round(s.x) + 'px,' + Math.round(s.y) + 'px) rotate(' + Math.round(s.rot) + 'deg)';
      s.dom.style.opacity = String(Math.max(0, s.life));
      if (s.life <= 0) s.dom.remove();
      return s.life > 0;
    });
    render(paddleY);
  }

  function render(paddleY) {
    ui.paddle.style.width = S.pw + 'px';
    ui.paddle.style.transform = 'translate(' + Math.round(S.px) + 'px,' + Math.round(paddleY) + 'px)';
    ui.paddle.style.top = '0px';
    ui.net.style.top = (vh() - 6) + 'px';
    ui.net.style.display = S.shield > 0 ? 'block' : 'none';
    S.balls.forEach(function (b) { b.dom.style.transform = 'translate(' + Math.round(b.x) + 'px,' + Math.round(b.y) + 'px)'; });
    hud();
  }

  function loop(t) {
    rafId = W.requestAnimationFrame(loop);
    const dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000));
    last = t;
    frame(dt);
  }

  /* ---------------- Entrées ---------------- */
  function onKey(e) {
    if (!S) return;
    if (e.key === 'Escape') { e.preventDefault(); stop(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (S.mode === 'intro') play();
      else if (S.mode === 'play') launch();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      S.keyDir = e.type === 'keyup' ? 0 : (e.key === 'ArrowLeft' ? -1 : 1);
    }
  }
  function onKeyUp(e) { if (S && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) S.keyDir = 0; }
  function onMove(e) { if (S) S.px = e.clientX - S.pw / 2; }
  function onDown(e) {
    if (!S || (isUI(e.target) && e.target.closest('button'))) return;
    if (S.mode === 'play') launch();
  }

  /* ---------------- Sortie : la page est reconstruite ---------------- */
  function restorePage() {
    touched.forEach(function (e) { e.classList.remove('cs-brick', 'cs-crack', 'cs-hit', 'cs-broken'); });
    touched.clear();
    if (S) {
      S.shards.forEach(function (s) { s.dom.remove(); });
      S.shards = [];
    }
  }

  function stop() {
    if (!S) return;
    W.cancelAnimationFrame(rafId);
    W.removeEventListener('keydown', onKey, true);
    W.removeEventListener('pointermove', onMove);
    W.removeEventListener('pointerdown', onDown);
    restorePage();
    D.documentElement.style.overflow = S.prevOverflow;
    D.documentElement.classList.remove('cs-on');
    if (ui) { clearTimeout(ui.toastT); ui.remove(); ui = null; }
    S = null;
  }

  W.addEventListener('keyup', onKeyUp, true);

  root.CasseSite = {
    start: start,
    stop: stop,
    get state() { return S; },
    test: { frame: frame, bounce: bounce, scanBricks: scanBricks, play: play, launch: launch, applyBonus: applyBonus, breakBrick: breakBrick, hitBrick: hitBrick, nextScreen: nextScreen, finish: finish, restart: restart, kindOf: kindOf, R: R }
  };

  function init() { if (/^#casse$/i.test(W.location.hash)) setTimeout(start, 300); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init);
  else init();
})(globalThis);
