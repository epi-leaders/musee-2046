/*!
 * Pingu prend la page ! (défi Kernel Panic Systems, Nuit de l'Info 2026)
 *
 * Module autonome, sans dépendance. Pour l'intégrer à la page du défi principal :
 *   <script src="pingu/pingu-game.js" defer></script>
 *
 * Options (facultatif, à déclarer AVANT le script) :
 *   window.PINGU_CONFIG = { spriteUrl: "img/pingu.png", bugs: 6, launcher: true };
 *
 * Marquage manuel possible sur n'importe quel élément :
 *   data-pingu="wall | spring | ladder | ice | portal | checkpoint | bump | platform | ignore"
 *
 * Lancement : bouton en bas à gauche, ou URL avec #pingu, ou window.Pingu.start().
 * Licence : MIT.
 */
(function () {
  'use strict';
  if (window.Pingu) return;

  const W = window, D = document;
  const CFG = Object.assign({ spriteUrl: null, bugs: null, launcher: true, label: 'Pingu prend la page' }, W.PINGU_CONFIG || {});

  /* ------------------------------------------------------------------ */
  /* Constantes                                                          */
  /* ------------------------------------------------------------------ */
  const PW = 36, PH = 44;            // taille de Pingu
  const BW = 26, BH = 18;            // taille d'un bug
  const PHY = { grav: 2100, jump: 790, spring: 1330, maxFall: 1150, walk: 250, iceMax: 420, accel: 2400, airAccel: 1500, iceAccel: 520, climb: 230 };
  const PG_CLASSES = ['pg-glitch', 'pg-ladder', 'pg-spring', 'pg-pressed', 'pg-ice', 'pg-portal', 'pg-warp', 'pg-wall', 'pg-checkpoint', 'pg-saved', 'pg-bump', 'pg-bonk', 'pg-impact', 'pg-shieldbox', 'pg-chest', 'pg-looted', 'pg-boss', 'pg-bosshit'];
  const GLYPHS = '#@$%&01<>/\\{}[]*?!~^';
  const TEXTY = { h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, p: 1, li: 1, label: 1, summary: 1, dt: 1, dd: 1, figcaption: 1, blockquote: 1, pre: 1 };
  const SEL = 'details,h1,h2,h3,h4,h5,h6,p,li,label,summary,dt,dd,figcaption,blockquote,pre,hr,ul,ol,a[href],button,input,textarea,select,img,svg,video,canvas,iframe,table,figure,form,div,section,article,aside,nav,header,footer,[data-pingu]';

  const HINTS = {
    ladder: "Une liste ? Pour un pingouin, c'est une échelle !",
    spring: 'BOING ! Ici, les boutons sont des trampolines.',
    ice: 'Un champ de saisie... de la banquise ! Wiiiii !',
    portal: 'Les liens sont des portails. Hop, téléportation !',
    wall: "Une image ? Pour moi, c'est un mur.",
    checkpoint: 'Un formulaire : checkpoint enregistré !',
    bump: 'Coup de tête dans un titre : +1 poisson !',
    shield: 'Case cochée = bouclier activé ! Les bugs ne me touchent plus.',
    chest: 'Un menu déroulant ? Un coffre ! Je l\'ouvre...',
    boss: 'Le titre principal est possédé : c\'est le Bug Ultime !',
    write: 'Du texte tout neuf ! Pour moi, c\'est une plateforme de plus.'
  };
  const MECA = [
    ['platform', 'Texte = plateformes'], ['ladder', 'Listes = échelles'], ['spring', 'Boutons = trampolines'],
    ['ice', 'Champs = banquise'], ['portal', 'Liens = portails'], ['wall', 'Images = murs'],
    ['checkpoint', 'Formulaires = checkpoints'], ['bump', 'Titres = blocs à poissons'],
    ['shield', 'Cases à cocher = boucliers'], ['chest', 'Details = coffres'], ['boss', 'Titre h1 = boss final'], ['write', 'Écrire = créer des plateformes']
  ];

  /* ------------------------------------------------------------------ */
  /* Sprites (SVG originaux)                                             */
  /* ------------------------------------------------------------------ */
  const SVG_PINGU =
    '<svg viewBox="0 0 40 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse class="pg-foot1" cx="14" cy="45.5" rx="5.5" ry="2.6" fill="#ff9f1c"/>' +
    '<ellipse class="pg-foot2" cx="26" cy="45.5" rx="5.5" ry="2.6" fill="#ff9f1c"/>' +
    '<ellipse cx="20" cy="28" rx="15" ry="17.5" fill="#1d2433"/>' +
    '<ellipse cx="22.5" cy="31" rx="10" ry="12.5" fill="#fbfdff"/>' +
    '<ellipse class="pg-wing" cx="10" cy="29" rx="4" ry="10" fill="#121826" transform="rotate(14 10 29)"/>' +
    '<circle cx="20" cy="13" r="11" fill="#1d2433"/>' +
    '<ellipse cx="23.5" cy="14" rx="7" ry="6.6" fill="#fbfdff"/>' +
    '<circle cx="25.5" cy="12.4" r="2.1" fill="#0b0f19"/><circle cx="26.2" cy="11.7" r=".75" fill="#fff"/>' +
    '<path d="M29.5 14.2 L37 16.2 L29.5 18.2 Z" fill="#ff9f1c"/>' +
    '<path d="M9.5 21.5 Q20 27 30.5 21.5 L30.5 24.8 Q20 30.3 9.5 24.8 Z" fill="#00d084"/>' +
    '<path d="M12 24 L7 32.5 L10.6 33.4 L14.6 25.4 Z" fill="#00b371"/>' +
    '<text x="20" y="27.4" font-size="3.6" font-family="monospace" font-weight="700" text-anchor="middle" fill="#0b3d2a">KPS</text>' +
    '</svg>';

  const SVG_BUG =
    '<svg viewBox="0 0 26 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g stroke="#3a0d2e" stroke-width="1.6" stroke-linecap="round"><path d="M6 12 L2 16.5 M10 13.5 L8.5 17.5 M15 13.5 L16.5 17.5 M19 12 L23 16.5"/></g>' +
    '<ellipse cx="12" cy="9.5" rx="10" ry="7" fill="#ff2a6d"/>' +
    '<path d="M12 3 V16" stroke="#3a0d2e" stroke-width="1.2"/>' +
    '<circle cx="7.5" cy="8" r="1.6" fill="#3a0d2e"/><circle cx="15" cy="12" r="1.3" fill="#3a0d2e"/>' +
    '<circle cx="21.5" cy="6.5" r="3.8" fill="#3a0d2e"/><circle cx="22.8" cy="5.8" r="1.1" fill="#fff"/>' +
    '<path d="M23 3 L25.5 0.5 M21 2.8 L21.5 0" stroke="#3a0d2e" stroke-width="1.1" stroke-linecap="round"/>' +
    '</svg>';

  const SVG_FISH =
    '<svg viewBox="0 0 24 13" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="M2 1.5 L7 6.5 L2 11.5 Z" fill="#38bdf8"/>' +
    '<ellipse cx="14" cy="6.5" rx="9" ry="5.5" fill="#7dd3fc"/>' +
    '<circle cx="19" cy="5.2" r="1.2" fill="#0c4a6e"/>' +
    '<path d="M11 3 Q12.5 6.5 11 10" stroke="#38bdf8" stroke-width="1.2" fill="none"/>' +
    '</svg>';

  const SVG_CHIP =
    '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g stroke="#00d084" stroke-width="2" stroke-linecap="round"><path d="M9 1v4M14 1v4M19 1v4M9 23v4M14 23v4M19 23v4M1 9h4M1 14h4M1 19h4M23 9h4M23 14h4M23 19h4"/></g>' +
    '<rect x="5" y="5" width="18" height="18" rx="3" fill="#0f172a" stroke="#00d084" stroke-width="2"/>' +
    '<text x="14" y="18.6" font-size="11" font-family="monospace" font-weight="800" text-anchor="middle" fill="#00d084">K</text>' +
    '</svg>';

  /* ------------------------------------------------------------------ */
  /* CSS injecté                                                         */
  /* ------------------------------------------------------------------ */
  const CSS = [
    '#pg-launch{position:fixed;left:16px;bottom:16px;z-index:2147483600;display:flex;align-items:center;gap:8px;padding:8px 16px 8px 10px;border:0;border-radius:999px;background:#0f172a;color:#e2f7ee;font:700 14px/1.1 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35),inset 0 0 0 2px #00d084;cursor:pointer;transition:transform .15s}',
    '#pg-launch:hover{transform:translateY(-2px) rotate(-1deg)}',
    '#pg-launch svg{width:26px;height:32px;animation:pg-waddle .5s ease-in-out infinite alternate}',
    '#pg-launch[hidden]{display:none}',
    '#pg-layer{position:absolute;left:0;top:0;overflow:hidden;pointer-events:none;z-index:2147483000}',
    '.pg-ent{position:absolute;left:0;top:0;will-change:transform}',
    '.pg-inner,.pg-sprite{width:100%;height:100%}',
    '.pg-sprite svg,.pg-sprite img{width:100%;height:100%;display:block;overflow:visible}',
    '.pg-pingu{width:' + PW + 'px;height:' + PH + 'px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25))}',
    '.pg-sprite{transform-origin:50% 100%;transition:transform .08s}',
    '.pg-left .pg-inner{transform:scaleX(-1)}',
    '.pg-walk .pg-sprite{animation:pg-waddle .26s ease-in-out infinite alternate}',
    '.pg-jump .pg-sprite{transform:rotate(-8deg) scale(.94,1.07)}',
    '.pg-slide .pg-sprite{transform:translate(6px,4px) rotate(78deg)}',
    '.pg-climb .pg-sprite{animation:pg-climb .3s ease-in-out infinite alternate}',
    '.pg-hurt{animation:pg-blink .12s steps(2) infinite}',
    '.pg-dance .pg-sprite{animation:pg-dance .45s ease-in-out infinite alternate}',
    '.pg-warping .pg-sprite{animation:pg-spin .45s ease-out}',
    '.pg-bug{width:' + BW + 'px;height:' + BH + 'px}',
    '.pg-bug .pg-sprite{animation:pg-crawl .18s ease-in-out infinite alternate}',
    '.pg-bug.pg-left .pg-inner{transform:scaleX(-1)}',
    '.pg-fish{width:24px;height:13px}',
    '.pg-fish .pg-sprite{animation:pg-spin .35s linear infinite}',
    '.pg-frag{width:28px;height:28px;filter:drop-shadow(0 0 7px #00d084)}',
    '.pg-frag .pg-sprite{animation:pg-float 1.1s ease-in-out infinite alternate}',
    '.pg-bubble{position:absolute;left:0;top:0;max-width:250px;width:max-content;padding:8px 11px;background:#fff;color:#0f172a;border:2px solid #0f172a;border-radius:12px;font:700 13px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 6px 16px rgba(0,0,0,.25);opacity:0;transition:opacity .15s}',
    '.pg-bubble.pg-on{opacity:1}',
    '.pg-bubble:after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-7px;border:7px solid transparent;border-top-color:#0f172a;border-bottom:0}',
    '.pg-pop{position:absolute;font:800 14px/1 ui-monospace,Menlo,Consolas,monospace;color:#00d084;text-shadow:0 1px 0 #000,0 0 6px rgba(0,0,0,.4);white-space:nowrap;animation:pg-rise .9s ease-out forwards}',
    '.pg-pop.pg-red{color:#ff2a6d}',
    '.pg-groundline{position:absolute;left:0;height:6px;background:linear-gradient(#e0f7ff,#9bd9f6);border-top:2px solid #fff}',
    /* éléments détournés */
    '.pg-glitch{animation:pg-glitch .5s steps(2,end) infinite!important;background-image:repeating-linear-gradient(0deg,rgba(255,42,109,.08) 0 2px,transparent 2px 5px)!important}',
    '.pg-ladder{background-image:linear-gradient(90deg,#9a6a3a 0 5px,transparent 5px calc(100% - 5px),#9a6a3a calc(100% - 5px)),repeating-linear-gradient(180deg,transparent 0 24px,rgba(154,106,58,.4) 24px 28px)!important;border-radius:4px}',
    '.pg-spring{box-shadow:0 6px 0 #f59e0b,0 0 0 2px #f59e0b!important;transition:box-shadow .08s,filter .08s}',
    '.pg-spring.pg-pressed{box-shadow:0 1px 0 #f59e0b,0 0 0 2px #f59e0b,0 0 22px #fbbf24!important;filter:brightness(1.2)}',
    '.pg-ice{background:linear-gradient(180deg,#f3fcff,#c9ecfb)!important;border-color:#7dd3fc!important;box-shadow:inset 0 2px 0 #fff,0 0 0 2px #7dd3fc!important;color:#0c4a6e!important}',
    '.pg-portal{text-shadow:0 0 8px rgba(168,85,247,.9)!important;outline:2px dotted #a855f7!important;outline-offset:2px;border-radius:4px}',
    '.pg-portal.pg-warp{animation:pg-warpfx .5s}',
    '.pg-wall{outline:3px solid #b45309!important;outline-offset:0;box-shadow:0 0 0 7px rgba(180,83,9,.16)!important}',
    '.pg-checkpoint{outline:2px dashed #10b981!important;outline-offset:6px;border-radius:6px}',
    '.pg-checkpoint.pg-saved{outline-style:solid!important;box-shadow:0 0 0 10px rgba(16,185,129,.14)!important}',
    '.pg-bump{text-decoration:underline wavy #facc15 2px!important;text-underline-offset:7px}',
    '.pg-bump.pg-bonk{animation:pg-bonkfx .35s}',
    '.pg-impact{animation:pg-impactfx .5s}',
    '.pg-shieldbox{outline:2px solid #22d3ee!important;outline-offset:3px;box-shadow:0 0 12px #22d3ee!important}',
    '.pg-chest{outline:2px solid #eab308!important;outline-offset:3px;border-radius:6px;box-shadow:0 0 0 6px rgba(234,179,8,.15)!important}',
    '.pg-chest.pg-looted{outline-style:dashed!important;box-shadow:none!important}',
    '.pg-boss{color:#ff2a6d!important;animation:pg-bossfx .22s steps(2) infinite!important}',
    '.pg-bosshit{filter:brightness(1.8) saturate(2)!important}',
    '.pg-shieldfx{position:absolute;left:-11px;top:-9px;width:58px;height:62px;border-radius:50%;border:2px solid #67e8f9;background:radial-gradient(circle,rgba(103,232,249,.04) 55%,rgba(103,232,249,.35));box-shadow:0 0 14px #22d3ee;display:none;animation:pg-pulse .5s ease-in-out infinite alternate}',
    '.pg-shielded .pg-shieldfx{display:block}',
    '.pg-glyph{width:20px;height:20px;font:900 18px/20px ui-monospace,Menlo,Consolas,monospace;text-align:center;color:#ff2a6d;text-shadow:0 0 6px #ff2a6d,0 1px 0 #000}',
    '#pg-bossbar{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:2147483600;display:flex;gap:10px;align-items:center;padding:8px 14px;background:rgba(15,23,42,.94);color:#fff;border:1px solid #ff2a6d;border-radius:12px;font:700 13px/1 ui-monospace,Menlo,Consolas,monospace;box-shadow:0 0 24px rgba(255,42,109,.35);white-space:nowrap}',
    '#pg-bossbar progress{width:200px;height:12px;accent-color:#ff2a6d}',
    '#pg-vignette{position:fixed;inset:0;z-index:2147482990;pointer-events:none;box-shadow:inset 0 0 140px rgba(255,42,109,.38);animation:pg-pulse 1s ease-in-out infinite alternate}',
    '.pg-arrow{position:fixed;left:0;top:0;z-index:2147483590;width:34px;height:34px;margin:-17px 0 0 -17px;display:none;border-radius:50%;background:rgba(15,23,42,.9);border:2px solid #00d084;pointer-events:none;font:16px/30px system-ui,sans-serif;text-align:center}',
    '.pg-arrow.pg-red{border-color:#ff2a6d}',
    '.pg-arrow .pg-dir{position:absolute;left:50%;top:50%;width:0;height:0}',
    '.pg-arrow .pg-dir:after{content:"";position:absolute;left:20px;top:-6px;border:6px solid transparent;border-left:9px solid #00d084}',
    '.pg-arrow.pg-red .pg-dir:after{border-left-color:#ff2a6d}',
    /* HUD et écrans */
    '#pg-hud{position:fixed;top:12px;right:12px;z-index:2147483600;display:flex;flex-wrap:wrap;gap:10px;align-items:center;max-width:calc(100vw - 24px);padding:8px 12px;background:rgba(15,23,42,.93);color:#e2e8f0;border:1px solid #00d084;border-radius:12px;font:700 14px/1 ui-monospace,Menlo,Consolas,monospace;box-shadow:0 6px 20px rgba(0,0,0,.35)}',
    '#pg-hud button{all:unset;cursor:pointer;padding:3px 7px;border-radius:6px;background:#1e293b}',
    '#pg-hud button:hover{background:#334155}',
    '@media (max-width:600px){#pg-hud{top:auto;bottom:84px;right:8px;left:8px;gap:6px;padding:6px 8px;font-size:12px}#pg-touch button{width:50px;height:50px}#pg-bossbar{top:8px}#pg-bossbar progress{width:110px}}',
    '#pg-screen{position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,.55);backdrop-filter:blur(2px)}',
    '.pg-card{max-width:560px;max-height:calc(100vh - 32px);overflow:auto;margin:16px;padding:22px 24px;background:#0f172a;color:#e2e8f0;border:2px solid #00d084;border-radius:16px;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5)}',
    '.pg-card h2{margin:0 0 10px;font:800 23px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#fff}',
    '.pg-card p{margin:0 0 10px}',
    '.pg-kicker{font:700 12px/1 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#00d084;margin-bottom:8px}',
    '.pg-small{font-size:13px;color:#94a3b8}',
    '.pg-keys{display:flex;flex-wrap:wrap;gap:6px 14px;margin:12px 0 16px;font-size:13px;color:#cbd5e1}',
    '.pg-card kbd{display:inline-block;min-width:18px;padding:2px 6px;margin:0 2px;border-radius:5px;background:#1e293b;border:1px solid #475569;border-bottom-width:3px;font:700 12px/1.2 ui-monospace,monospace;color:#fff;text-align:center}',
    '.pg-actions{display:flex;flex-wrap:wrap;gap:10px}',
    '.pg-btn{all:unset;cursor:pointer;padding:10px 16px;border-radius:10px;background:#00d084;color:#04201a;font:800 14px/1 system-ui,sans-serif}',
    '.pg-btn:hover{filter:brightness(1.1)}',
    '.pg-btn.pg-ghost{background:#1e293b;color:#e2e8f0}',
    '.pg-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 16px}',
    '.pg-chip{padding:4px 8px;border-radius:999px;font-size:12px;background:#1e293b;color:#64748b}',
    '.pg-chip.pg-ok{background:rgba(0,208,132,.15);color:#6ee7b7}',
    '.pg-stats{display:flex;gap:18px;flex-wrap:wrap;margin:6px 0 10px;font:700 15px/1.3 ui-monospace,monospace}',
    '.pg-panic{background:#000!important;border-color:#ff2a6d!important}',
    '.pg-panic pre{margin:0 0 14px;white-space:pre-wrap;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#f8f8f2}',
    '.pg-panic h2{color:#ff2a6d!important;font-family:ui-monospace,monospace!important}',
    '#pg-touch{position:fixed;left:0;right:0;bottom:14px;z-index:2147483600;display:flex;justify-content:space-between;padding:0 12px;pointer-events:none}',
    '#pg-touch .pg-pad{display:flex;gap:10px;align-items:flex-end;pointer-events:auto}',
    '#pg-touch button{width:56px;height:56px;border-radius:50%;border:2px solid #00d084;background:rgba(15,23,42,.78);color:#fff;font:800 20px/1 system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}',
    '#pg-flash{position:fixed;inset:0;z-index:2147483630;background:#fff;pointer-events:none;animation:pg-flashfx .7s forwards}',
    /* animations */
    '@keyframes pg-waddle{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}',
    '@keyframes pg-climb{from{transform:translateX(-2px) rotate(-5deg)}to{transform:translateX(2px) rotate(5deg)}}',
    '@keyframes pg-blink{50%{opacity:.25}}',
    '@keyframes pg-dance{from{transform:translateY(0) rotate(-10deg)}to{transform:translateY(-10px) rotate(10deg)}}',
    '@keyframes pg-spin{to{transform:rotate(360deg)}}',
    '@keyframes pg-crawl{from{transform:translateY(0)}to{transform:translateY(-1.5px)}}',
    '@keyframes pg-float{from{transform:translateY(0)}to{transform:translateY(-7px)}}',
    '@keyframes pg-rise{from{transform:translate(-50%,0);opacity:1}to{transform:translate(-50%,-48px);opacity:0}}',
    '@keyframes pg-glitch{0%{text-shadow:2px 0 #ff2a6d,-2px 0 #05d9e8;filter:none}50%{text-shadow:-3px 0 #ff2a6d,3px 0 #05d9e8;filter:hue-rotate(70deg) contrast(1.25)}100%{text-shadow:1px 0 #ff2a6d,-1px 0 #05d9e8;filter:none}}',
    '@keyframes pg-warpfx{50%{box-shadow:0 0 26px #a855f7;outline-color:#f0abfc}}',
    '@keyframes pg-bonkfx{40%{background-color:rgba(250,204,21,.45);text-shadow:0 -4px 0 #facc15}}',
    '@keyframes pg-impactfx{30%{box-shadow:0 0 0 6px rgba(0,208,132,.5)}}',
    '@keyframes pg-flashfx{to{opacity:0}}',
    '@keyframes pg-pulse{from{opacity:.65}to{opacity:1}}',
    '@keyframes pg-bossfx{0%{text-shadow:3px 0 #05d9e8,-3px 0 #ff2a6d}100%{text-shadow:-4px 1px #05d9e8,4px -1px #ff2a6d}}',
    '@media (prefers-reduced-motion:reduce){.pg-glitch{animation:none!important;text-shadow:2px 0 #ff2a6d,-2px 0 #05d9e8}#pg-launch svg{animation:none}}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                         */
  /* ------------------------------------------------------------------ */
  /* Hasard non prédictible (crypto) plutôt que Math.random */
  function rand01() {
    const buf = new Uint32Array(1);
    W.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function approach(v, t, d) { return v < t ? Math.min(t, v + d) : Math.max(t, v - d); }
  function rnd(a, b) { return a + rand01() * (b - a); }
  function make(tag, cls, html) { const e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function place(e, x, y) { e.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'; }
  function isUI(e) { return !!(e.closest && e.closest('[data-pg-ui]')); }
  function hOverlap(x, w, r, m) { return x + w - m > r.l && x + m < r.r; }

  const marked = new Set();
  function mark(e, cls) { e.classList.add(cls); marked.add(e); }
  function flash(e, cls, ms) {
    if (!e) return;
    e.classList.remove(cls); void e.offsetWidth; mark(e, cls);
    setTimeout(function () { e.classList.remove(cls); }, ms);
  }

  /* Son (WebAudio, aucun fichier) */
  let actx = null, muted = false;
  function tone(f1, f2, dur, type, vol) {
    if (muted) return;
    try {
      actx = actx || new (W.AudioContext || W.webkitAudioContext)();
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f1, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol || 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio indisponible */ }
  }
  function seq(notes, gap, type) { notes.forEach(function (f, i) { setTimeout(function () { tone(f, 0, 0.18, type || 'triangle', 0.08); }, i * gap); }); }
  const SFX = {
    jump: function () { tone(420, 760, 0.12, 'square', 0.045); },
    spring: function () { tone(220, 980, 0.28, 'sine', 0.09); },
    coin: function () { seq([988, 1319], 70); },
    frag: function () { seq([660, 880, 1175], 80); },
    hit: function () { tone(220, 70, 0.3, 'sawtooth', 0.08); },
    kill: function () { tone(900, 180, 0.14, 'square', 0.06); },
    toss: function () { tone(700, 380, 0.1, 'triangle', 0.06); },
    warp: function () { tone(180, 1400, 0.4, 'sine', 0.08); },
    bonk: function () { tone(160, 320, 0.1, 'square', 0.07); },
    save: function () { seq([523, 784], 90, 'sine'); },
    win: function () { seq([523, 659, 784, 1046, 1319], 120); },
    lose: function () { seq([440, 330, 247, 165], 170, 'sawtooth'); }
  };

  /* ------------------------------------------------------------------ */
  /* Lecture du DOM : la page devient le niveau                          */
  /* ------------------------------------------------------------------ */
  let items = [];                         // éléments retenus et leur rôle
  let plats = [], walls = [], ladders = [], portals = [], checks = [], shields = [], chests = [];
  const corrupt = new Map();   // éléments dont le texte est réellement corrompu
  const origState = new Map(); // état d'origine des cases cochées et des <details>

  /* Les bugs corrompent VRAIMENT le texte de la page (restauré ensuite) */
  function corruptStart(el, ratio) {
    if (!el || corrupt.has(el)) return;
    const nodes = [];
    const tw = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = tw.nextNode()) && nodes.length < 40) {
      if (!n.data.trim()) continue;
      const pe = n.parentElement;
      if (pe && (pe.closest('script,style,textarea,[data-pg-ui]'))) continue;
      nodes.push({ node: n, orig: n.data });
    }
    corrupt.set(el, { nodes: nodes, t: 1, ratio: ratio || 0.1 });
  }
  function corruptStop(el) {
    const c = corrupt.get(el);
    if (!c) return;
    c.nodes.forEach(function (x) { if (x.node.data !== x.orig) x.node.data = x.orig; });
    corrupt.delete(el);
  }
  function corruptAll() { Array.from(corrupt.keys()).forEach(corruptStop); }
  function corruptTick(dt) {
    corrupt.forEach(function (c) {
      c.t += dt;
      if (c.t < 0.32) return;
      c.t = 0;
      c.nodes.forEach(function (x) {
        const s = x.orig;
        let out = '';
        for (let i = 0; i < s.length; i++) {
          const ch = s.charAt(i);
          out += (ch.trim() && rand01() < c.ratio) ? GLYPHS.charAt(Math.floor(rand01() * GLYPHS.length)) : ch;
        }
        x.node.data = out;
      });
    });
  }
  function remember(el, prop) { if (!origState.has(el)) origState.set(el, { prop: prop, v: el[prop] }); }
  function restoreStates() { origState.forEach(function (o, el) { try { el[o.prop] = o.v; } catch (e) { /* ignore */ } }); origState.clear(); }
  let rectByEl = new Map();
  let docW = 0, docH = 0;
  const GROUND = { kind: 'ground', l: 0, r: 0, t: 0, b: 0, el: null };
  const RANGE = D.createRange();
  const ui = {};

  function docSize() {
    if (ui.layer) ui.layer.style.display = 'none';
    const de = D.documentElement, b = D.body || de;
    docW = Math.max(de.scrollWidth, b.scrollWidth, de.clientWidth);
    docH = Math.max(de.scrollHeight, b.scrollHeight, de.clientHeight);
    if (ui.layer) {
      ui.layer.style.display = '';
      ui.layer.style.width = docW + 'px';
      ui.layer.style.height = docH + 'px';
      if (ui.groundline) { ui.groundline.style.top = (docH - 6) + 'px'; ui.groundline.style.width = docW + 'px'; }
    }
    GROUND.l = 0; GROUND.r = docW; GROUND.t = docH; GROUND.b = docH + 100;
  }

  function pinned(n, memo) {
    if (!n || n === D.body || n === D.documentElement) return false;
    if (memo.has(n)) return memo.get(n);
    const p = getComputedStyle(n).position;
    const v = p === 'fixed' || p === 'sticky' || pinned(n.parentElement, memo);
    memo.set(n, v);
    return v;
  }

  function classify(e) {
    const tag = e.tagName.toLowerCase();
    const dp = e.getAttribute('data-pingu');
    if (dp) return dp === 'ignore' ? null : dp;
    if (e.closest('[data-pingu="ignore"]')) return null;
    switch (tag) {
      case 'ul': case 'ol': return 'ladder?';
      case 'img': case 'video': case 'canvas': case 'iframe': case 'table': case 'figure': return 'wall';
      case 'svg': return (e.parentElement && e.parentElement.closest('button,a,svg,label,figure')) ? null : 'wall?';
      case 'button': return 'spring';
      case 'input': {
        const t = (e.getAttribute('type') || 'text').toLowerCase();
        if (t === 'checkbox' || t === 'radio') return 'shield';
        if (/^(hidden|file|range|color)$/.test(t)) return null;
        if (/^(submit|button|reset|image)$/.test(t)) return 'spring';
        return 'ice';
      }
      case 'textarea': case 'select': return 'ice';
      case 'a': return 'portal';
      case 'form': return 'checkpoint';
      case 'details': return 'chest';
      case 'h1': case 'h2': return 'bump';
      case 'hr': return 'platform';
      case 'div': case 'section': case 'article': case 'aside': case 'nav': case 'header': case 'footer': return 'card?';
      default: return TEXTY[tag] ? 'platform' : null;
    }
  }

  function isVerticalList(e, r) {
    const lis = [];
    for (let i = 0; i < e.children.length; i++) if (e.children[i].tagName === 'LI') lis.push(e.children[i]);
    if (lis.length < 2 || r.height < 70) return false;
    return lis[lis.length - 1].getBoundingClientRect().top - lis[0].getBoundingClientRect().top > 20;
  }

  function looksLikeCard(e, r) {
    if (r.height > W.innerHeight * 0.85 || r.width > docW * 0.96 || r.height < 24 || r.width < 60) return false;
    const cs = getComputedStyle(e);
    const bg = cs.backgroundColor;
    const hasBg = bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg);
    const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
    const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
    return hasBg || hasBorder || hasShadow || cs.backgroundImage !== 'none';
  }

  const KIND_CLASS = { ladder: 'pg-ladder', spring: 'pg-spring', ice: 'pg-ice', portal: 'pg-portal', wall: 'pg-wall', checkpoint: 'pg-checkpoint', bump: 'pg-bump', shield: 'pg-shieldbox', chest: 'pg-chest' };

  function fullScan() {
    docSize();
    const memo = new Map(), list = D.querySelectorAll(SEL), out = [];
    const n = Math.min(list.length, 2500);
    for (let i = 0; i < n; i++) {
      const e = list[i];
      if (isUI(e)) continue;
      let kind = classify(e);
      if (!kind) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 8 || r.height < 3) continue;
      if (pinned(e, memo)) continue;
      if (kind === 'ladder?') kind = isVerticalList(e, r) ? 'ladder' : null;
      else if (kind === 'wall?') kind = (r.width >= 48 && r.height >= 48) ? 'wall' : null;
      else if (kind === 'card?') kind = looksLikeCard(e, r) ? 'platform' : null;
      if (!kind) continue;
      if ((kind === 'platform' || kind === 'bump') && e.parentElement && e.parentElement.closest('table,figure,button,[data-pingu="wall"],[data-pingu="spring"]')) continue;
      if (kind === 'portal' && e.closest('button')) continue;
      const txt = !!TEXTY[e.tagName.toLowerCase()];
      out.push({ el: e, kind: kind, txt: txt });
      /* un lien "bouton" hors d'un bloc de texte est aussi une plateforme */
      if (kind === 'portal' && !e.closest('p,li,h1,h2,h3,h4,h5,h6,label,td,dd,dt') && getComputedStyle(e).display !== 'inline') {
        out.push({ el: e, kind: 'platform', txt: false });
      }
      if (KIND_CLASS[kind]) mark(e, KIND_CLASS[kind]);
    }
    items = out;
    updateRects();
  }

  function unionRect(a, b) {
    return { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom), width: Math.max(a.right, b.right) - Math.min(a.left, b.left), height: Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top) };
  }
  function rectOf(it) {
    let r = null;
    if (it.kind === 'shield') {
      r = it.el.getBoundingClientRect();
      let lab = it.el.closest('label');
      if (!lab && it.el.id) { try { lab = D.querySelector('label[for="' + it.el.id.replace(/"/g, '') + '"]'); } catch (e) { lab = null; } }
      return lab ? unionRect(r, lab.getBoundingClientRect()) : r;
    }
    if (it.kind === 'chest') {
      const sum = it.el.querySelector('summary');
      return (sum || it.el).getBoundingClientRect();
    }
    if (it.txt && it.el.firstChild) {
      try { RANGE.selectNodeContents(it.el); r = RANGE.getBoundingClientRect(); } catch (e) { r = null; }
    }
    if (!r || r.width < 4 || r.height < 3) r = it.el.getBoundingClientRect();
    return r;
  }

  function updateRects() {
    const sx = W.scrollX, sy = W.scrollY;
    plats = []; walls = []; ladders = []; portals = []; checks = []; shields = []; chests = [];
    rectByEl = new Map();
    for (let i = 0; i < items.length; i++) {
      const it = items[i], r = rectOf(it);
      if (r.width < 4 || r.height < 2) continue;
      const b = { l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy, el: it.el, kind: it.kind };
      if (!rectByEl.has(it.el)) rectByEl.set(it.el, b);
      switch (it.kind) {
        case 'wall': walls.push(b); break;
        case 'ladder': ladders.push(b); plats.push({ l: b.l, t: b.t, r: b.r, b: b.t + 4, el: it.el, kind: 'laddertop' }); break;
        case 'portal': portals.push(b); break;
        case 'checkpoint': checks.push(b); break;
        case 'shield': shields.push(b); break;
        case 'chest': chests.push(b); break;
        default: plats.push(b);
      }
    }
    docSize();
  }

  /* ------------------------------------------------------------------ */
  /* État du jeu                                                         */
  /* ------------------------------------------------------------------ */
  let S = null, mode = 'off', running = false, rafId = 0, last = 0;
  let scanT = 0, scanN = 0, sayT = 0, sayQ = [], screenAction = null;
  const keys = { l: 0, r: 0, u: 0, d: 0, j: 0, f: 0 }, pressed = {};
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j', KeyK: 'j', KeyF: 'f', KeyX: 'f', KeyJ: 'f' };

  function setKey(k, v) { if (v && !keys[k]) pressed[k] = true; keys[k] = v ? 1 : 0; }

  function makeEnt(cls, svg) {
    const e = make('div', 'pg-ent ' + cls), inner = make('div', 'pg-inner'), sp = make('div', 'pg-sprite', svg);
    inner.appendChild(sp); e.appendChild(inner); ui.layer.appendChild(e);
    return e;
  }

  function pingSprite() {
    if (CFG.spriteUrl) return '<img alt="" src="' + String(CFG.spriteUrl).replace(/"/g, '&quot;') + '">';
    return SVG_PINGU;
  }

  function clearEntities() {
    if (!S) return;
    S.bugs.forEach(function (b) { if (b.dom) b.dom.remove(); if (b.el) b.el.classList.remove('pg-glitch'); });
    S.fishes.forEach(function (f) { f.dom.remove(); });
    S.frags.forEach(function (f) { f.dom.remove(); });
    S.glyphs.forEach(function (g) { g.dom.remove(); });
    if (S.boss) { S.boss.el.classList.remove('pg-boss'); }
    if (ui.bossbar) { ui.bossbar.remove(); ui.bossbar = null; }
    if (ui.vignette) { ui.vignette.remove(); ui.vignette = null; }
    corruptAll();
    restoreStates();
    D.querySelectorAll('.pg-looted').forEach(function (e) { e.classList.remove('pg-looted'); });
  }

  function pickBossEl() {
    let hs = items.filter(function (it) { return it.kind === 'bump' && it.el.tagName === 'H1'; });
    if (!hs.length) hs = items.filter(function (it) { return it.kind === 'bump'; });
    return hs.length ? hs[0].el : null;
  }

  function newGame() {
    clearEntities();
    D.querySelectorAll('.pg-saved').forEach(function (e) { e.classList.remove('pg-saved'); });
    updateRects();
    S = {
      x: clamp(W.scrollX + W.innerWidth / 2 - PW / 2, 0, docW - PW), y: Math.max(4, W.scrollY + 8),
      vx: 0, vy: 0, face: 1, ground: null, coyote: 0, climbing: null, noCut: 0,
      hearts: 3, ammo: 5, fragCount: 0, score: 0, inv: 0, dropEl: null, dropT: 0, elapsed: 0,
      landed: false, respawn: null, warpT: 0, prevB: 0, fallV: 0,
      bugs: [], fishes: [], frags: [], glyphs: [], found: new Set(['platform']), hinted: new Set(), bonkCd: new Map(), saved: new Set(),
      shield: 0, shieldEl: null, shieldCd: new Map(), looted: new Set(), boss: null, bossEl: pickBossEl(), forkT: 22, bugCap: 0, combo: 0
    };
    sayQ = []; sayT = 0; hideBubble();
    spawnBugs();
    spawnFrags();
  }

  function platCandidates() {
    return plats.filter(function (p) { return (p.kind === 'platform' || p.kind === 'bump') && p.r - p.l >= 90; });
  }

  function spawnBugs() {
    const n = CFG.bugs || clamp(Math.round(docH / 700) + 3, 4, 9);
    const sx = S.x, sy = S.y + 300;
    const cand = platCandidates().filter(function (p) { return p.el !== S.bossEl && (Math.abs(p.t - sy) > 220 || Math.abs(p.l - sx) > 300); });
    cand.sort(function (a, b) { return a.t - b.t; });
    const used = new Set(), step = cand.length / n;
    for (let i = 0; i < n; i++) {
      let p = null;
      for (let tries = 0; tries < 6 && cand.length && !p; tries++) {
        const idx = Math.min(cand.length - 1, Math.floor(i * step + rand01() * Math.max(1, step)) + tries);
        const c = cand[idx % cand.length];
        /* un seul bug par zone : pas deux bugs dans des éléments imbriqués */
        if (!used.has(c.el) && !Array.from(used).some(function (u) { return u.contains(c.el) || c.el.contains(u) || u.parentElement === c.el.parentElement; })) p = c;
      }
      if (p) used.add(p.el);
      spawnBugOn(p);
    }
    S.bugCap = n + 4;
  }

  function spawnBugOn(p) {
    const b = { el: p ? p.el : null, vx: (rand01() < 0.5 ? -1 : 1) * rnd(40, 80), alive: true };
    const r = p || GROUND;
    b.x = rnd(r.l, Math.max(r.l, r.r - BW)); b.y = r.t - BH;
    b.dom = makeEnt('pg-bug', SVG_BUG);
    if (p) { mark(p.el, 'pg-glitch'); corruptStart(p.el, 0.1); }
    S.bugs.push(b);
    return b;
  }

  /* fork() : un bug oublié trop longtemps se duplique sur un élément voisin */
  function forkBug() {
    const alive = S.bugs.filter(function (o) { return o.alive; });
    if (!alive.length || alive.length >= S.bugCap) return;
    const src = alive[Math.floor(rand01() * alive.length)];
    const busy = new Set(alive.map(function (o) { return o.el; }));
    const cand = platCandidates().filter(function (p) { return !busy.has(p.el) && p.el !== S.bossEl && !Array.from(busy).some(function (u) { return u && (u.contains(p.el) || p.el.contains(u)); }); });
    if (!cand.length) return;
    cand.sort(function (a, b) { return Math.abs(a.t - src.y) + Math.abs(a.l - src.x) - Math.abs(b.t - src.y) - Math.abs(b.l - src.x); });
    const p = cand[Math.floor(rand01() * Math.min(3, cand.length))];
    spawnBugOn(p);
    pop(src.x + BW / 2, src.y - 8, 'fork()', true);
    say('fork() ! Un bug s\'est dupliqué. Plus j\'attends, plus ils sont nombreux.', 'fork');
  }

  function spawnFrags() {
    const picks = [], usedEls = new Set();
    const lad = ladders.slice().sort(function (a, b) { return (b.b - b.t) - (a.b - a.t); })[0];
    if (lad) { picks.push({ el: lad.el, fx: 0.5, dy: -48 }); usedEls.add(lad.el); }
    const springs = plats.filter(function (p) { return p.kind === 'spring' && !usedEls.has(p.el); });
    if (springs.length) { const sp = springs[Math.floor(rand01() * springs.length)]; picks.push({ el: sp.el, fx: 0.5, dy: -300 }); usedEls.add(sp.el); }
    const cand = platCandidates().filter(function (p) { return !usedEls.has(p.el); }).sort(function (a, b) { return b.t - a.t; });
    let guard = 0;
    while (picks.length < 3 && guard++ < 50) {
      const pool = picks.length === 2 || !cand.length ? cand : cand.slice(0, Math.max(1, Math.ceil(cand.length / 4)));
      const p = pool.length ? pool[Math.floor(rand01() * pool.length)] : null;
      if (p && usedEls.has(p.el)) continue;
      if (p) { usedEls.add(p.el); picks.push({ el: p.el, fx: rnd(0.2, 0.8), dy: -42 }); }
      else picks.push({ el: null, fx: rnd(0.2, 0.8), dy: -60 });
    }
    picks.forEach(function (f) { f.got = false; f.dom = makeEnt('pg-frag', SVG_CHIP); posFrag(f); S.frags.push(f); });
  }

  function posFrag(f) {
    const r = f.el ? rectByEl.get(f.el) : GROUND;
    if (!r) return;
    f.x = clamp(r.l + f.fx * (r.r - r.l) - 14, 4, docW - 32);
    f.y = Math.max(30, (f.el ? r.t : docH) + f.dy);
  }

  /* ------------------------------------------------------------------ */
  /* Bulles de dialogue et effets                                        */
  /* ------------------------------------------------------------------ */
  function say(text, key) {
    if (key) { if (S.hinted.has(key)) return; S.hinted.add(key); }
    sayQ.push(text);
    if (sayQ.length > 3) sayQ.shift();
  }
  function hideBubble() { if (ui.bubble) ui.bubble.classList.remove('pg-on'); }
  function tickBubble(dt) {
    if (sayT > 0) { sayT -= dt; if (sayT <= 0) hideBubble(); }
    if (sayT <= 0 && sayQ.length) {
      const t = sayQ.shift();
      ui.bubble.textContent = t;
      ui.bubble.classList.add('pg-on');
      sayT = 1.7 + t.length * 0.035;
    }
  }
  function discover(kind) {
    if (!S.found.has(kind)) { S.found.add(kind); if (HINTS[kind]) say(HINTS[kind], 'h-' + kind); }
  }
  function pop(x, y, text, red) {
    const p = make('div', 'pg-pop' + (red ? ' pg-red' : ''), null);
    p.textContent = text; p.style.left = x + 'px'; p.style.top = y + 'px';
    ui.layer.appendChild(p);
    setTimeout(function () { p.remove(); }, 950);
  }

  /* ------------------------------------------------------------------ */
  /* Boucle de jeu                                                       */
  /* ------------------------------------------------------------------ */
  function ladderAt() {
    const cx = S.x + PW / 2;
    for (let i = 0; i < ladders.length; i++) {
      const z = ladders[i];
      if (cx > z.l + 4 && cx < z.r - 4 && S.y + PH > z.t - 4 && S.y < z.b) return z;
    }
    return null;
  }
  function zoneAt(list, pad) {
    for (let i = 0; i < list.length; i++) {
      const z = list[i];
      if (S.x + PW > z.l - pad && S.x < z.r + pad && S.y + PH > z.t - pad && S.y < z.b + pad) return z;
    }
    return null;
  }

  /* Une frame de Pingu : chaque étape est une petite fonction (complexité réduite). */
  function step(dt) {
    tickTimers(dt);
    const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    if (dir) S.face = dir;
    const lad = ladderAt();
    if (lad && !S.climbing) say('Une liste ! Flèche haut pour grimper.', 'near-ladder');
    if (stepLadder(dt, dir, lad)) { afterMove(dt); return; }
    moveHorizontal(dt, dir);
    if (tryPortal()) { afterMove(dt); return; }
    stepJump(dt, lad);
    if (pressed.f) throwFish();
    moveX(dt);
    moveY(dt);
    afterMove(dt);
  }

  function tickTimers(dt) {
    const P = S;
    P.elapsed += dt;
    if (P.inv > 0) P.inv -= dt;
    if (P.noCut > 0) P.noCut -= dt;
    if (P.warpT > 0) P.warpT -= dt;
    if (P.dropT > 0) { P.dropT -= dt; if (P.dropT <= 0) P.dropEl = null; }
    if (P.shield > 0) {
      P.shield -= dt;
      if (P.shield <= 0) { P.shield = 0; if (P.shieldEl) { P.shieldEl.checked = false; P.shieldEl = null; } say('Bouclier épuisé.'); }
    }
    P.forkT -= dt;
    if (P.forkT <= 0) { P.forkT = 22; forkBug(); }
    if (P.boss && !P.boss.dead) bossStep(dt);
  }

  /* Échelles (listes). Renvoie true si Pingu grimpe encore à la fin de la frame. */
  function stepLadder(dt, dir, lad) {
    const P = S;
    if (!P.climbing && lad) {
      const onTop = P.ground && P.ground.kind === 'laddertop' && P.ground.el === lad.el;
      if ((keys.u && !onTop) || (keys.d && onTop)) { P.climbing = lad; P.vx = 0; P.vy = 0; if (onTop) P.y += 6; discover('ladder'); }
    }
    if (!P.climbing) return false;
    const z = ladderAt();
    if (!z) { P.climbing = null; return false; }
    P.climbing = z;
    P.vy = ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * PHY.climb;
    P.vx = dir * 120;
    P.x = clamp(P.x + P.vx * dt, z.l - PW / 2 + 6, z.r - PW / 2 - 6);
    P.y += P.vy * dt;
    P.ground = null; P.fallV = 0;
    if (P.y + PH <= z.t + 2 && keys.u) { P.y = z.t - PH; P.climbing = null; P.vy = 0; }
    else if (P.y + PH >= z.b && keys.d) { P.climbing = null; }
    if (pressed.j) { P.climbing = null; P.vy = -PHY.jump * 0.8; SFX.jump(); }
    return Boolean(P.climbing);
  }

  function moveHorizontal(dt, dir) {
    const P = S, g = P.ground, onIce = g && g.kind === 'ice';
    const maxV = onIce ? PHY.iceMax : PHY.walk;
    let acc = PHY.airAccel;
    let friction = 450;
    if (onIce) { acc = PHY.iceAccel; friction = 110; }
    else if (g) { acc = PHY.accel; friction = 2600; }
    if (dir) {
      P.vx += dir * acc * dt;
      if (Math.abs(P.vx) > maxV) P.vx = Math.sign(P.vx) * Math.max(maxV, Math.abs(P.vx) - 1400 * dt);
    } else {
      P.vx = approach(P.vx, 0, friction * dt);
    }
  }

  /* Portail (lien) : flèche bas. Renvoie true si Pingu s'est téléporté. */
  function tryPortal() {
    const portal = S.ground ? zoneAt(portals, 2) : null;
    if (!portal) return false;
    if (!pressed.d) { say('Un lien sous mes pattes... flèche bas pour me téléporter.', 'near-portal'); return false; }
    if (keys.j) return false;
    warp(portal);
    return true;
  }

  /* Saut, descente à travers une plateforme et gravité. */
  function stepJump(dt, lad) {
    const P = S, g = P.ground;
    if (g) P.coyote = 0.09; else P.coyote -= dt;
    const jumpPress = pressed.j || (pressed.u && !lad);
    if (jumpPress && P.coyote > 0) {
      if (keys.d && g && g.el && g.kind !== 'wall' && g.kind !== 'ground') {
        P.dropEl = g.el; P.dropT = 0.3; P.y += 3; P.ground = null; P.coyote = 0;
      } else {
        P.vy = -PHY.jump; P.ground = null; P.coyote = 0; SFX.jump();
      }
    }
    if (!keys.j && !keys.u && P.vy < -260 && P.noCut <= 0) P.vy += PHY.grav * 1.3 * dt;
    P.vy = Math.min(PHY.maxFall, P.vy + PHY.grav * dt);
  }

  function throwFish() {
    const P = S;
    if (P.ammo <= 0) { say('Plus de poissons ! Un coup de tête dans un titre pour en avoir.', 'no-ammo'); return; }
    P.ammo--;
    const f = { x: P.x + (P.face > 0 ? PW - 4 : -20), y: P.y + 16, vx: P.face * 580 + P.vx * 0.3, vy: -170, life: 1.4, face: P.face };
    f.dom = makeEnt('pg-fish', SVG_FISH);
    S.fishes.push(f); SFX.toss();
  }

  /* Axe X : murs (images). */
  function moveX(dt) {
    const P = S;
    let nx = clamp(P.x + P.vx * dt, 0, docW - PW);
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (P.y + PH - 3 <= w.t || P.y + 3 >= w.b) continue;
      if (nx + PW <= w.l || nx >= w.r) continue;
      if (P.x + PW <= w.l + 1) { nx = w.l - PW; P.vx = 0; discover('wall'); }
      else if (P.x >= w.r - 1) { nx = w.r; P.vx = 0; discover('wall'); }
    }
    P.x = nx;
  }

  /* Axe Y : atterrissages en descente, plafonds et coups de tête en montée. */
  function moveY(dt) {
    const P = S, prevVy = P.vy;
    P.prevB = P.y + PH; P.fallV = prevVy;
    let ny = P.y + P.vy * dt, landed = null;
    if (P.vy >= 0) {
      const hit = findLanding(ny);
      landed = hit.landed;
      if (landed) ny = hit.top - PH;
    } else {
      ny = hitCeilings(ny);
    }
    P.y = ny;
    if (landed) land(landed, prevVy); else P.ground = null;
  }

  function findLanding(ny) {
    const P = S, prevB = P.y + PH;
    let best = Infinity, landed = null;
    [plats, walls].forEach(function (arr) {
      for (let k = 0; k < arr.length; k++) {
        const p = arr[k];
        if (p.el === P.dropEl || !hOverlap(P.x, PW, p, 9)) continue;
        if (prevB <= p.t + 3 && ny + PH >= p.t && p.t < best) { best = p.t; landed = p; }
      }
    });
    if (ny + PH >= docH && docH < best) { best = docH; landed = GROUND; }
    return { landed: landed, top: best };
  }

  function hitCeilings(ny) {
    const P = S, prevT = P.y;
    for (let m = 0; m < walls.length; m++) {
      const wc = walls[m];
      if (hOverlap(P.x, PW, wc, 6) && prevT >= wc.b - 3 && ny < wc.b) { ny = wc.b; P.vy = 0; }
    }
    for (let q = 0; q < plats.length; q++) {
      const h = plats[q];
      if (h.kind === 'bump' && hOverlap(P.x, PW, h, 8) && prevT >= h.b - 3 && ny < h.b) ny = headBump(h, ny);
    }
    return ny;
  }

  /* Coup de tête dans un titre : poisson bonus, ou coup au boss. */
  function headBump(h, ny) {
    const P = S;
    if (P.boss && h.el === P.boss.el) { bossHit(2); P.vy = 120; return h.b; }
    const lastB = P.bonkCd.get(h.el) || -9;
    if (P.elapsed - lastB > 1.2) {
      P.bonkCd.set(h.el, P.elapsed);
      flash(h.el, 'pg-bonk', 360);
      P.ammo++; P.score += 20; SFX.bonk();
      pop(P.x + PW / 2, h.b - 18, '+1 poisson');
      discover('bump');
    }
    if (h.r - h.l < W.innerWidth * 0.6) { P.vy = 60; return h.b; }
    return ny;
  }

  function land(p, prevVy) {
    const P = S, wasAir = !P.ground;
    if (P.boss && p.el === P.boss.el && prevVy > 250) {
      bossHit(1); P.vy = -640; P.noCut = 0.3; P.ground = null;
      return;
    }
    if (p.kind === 'spring') {
      P.vy = -PHY.spring; P.noCut = 0.5; P.ground = null;
      flash(p.el, 'pg-pressed', 160); SFX.spring(); discover('spring');
      return;
    }
    P.vy = 0; P.ground = p;
    if (p.kind === 'ice') discover('ice');
    if (wasAir && prevVy > 700 && p.el) flash(p.el, 'pg-impact', 500);
    if (!P.landed) {
      P.landed = true;
      say('Aïe ! Atterrissage en catastrophe dans la page...');
      say("Kernel panic imminent : des bugs corrompent ce site ! Je dois les écraser et retrouver les 3 fragments du noyau.");
    }
  }

  function warp(portal) {
    const P = S, el = portal.el, href = el.getAttribute('href') || '';
    let tx = null, ty = null;
    if (href === '#' || href === '#top') { tx = P.x; ty = 4; }
    else if (href.charAt(0) === '#' && href.length > 1) {
      let target = null;
      try { target = D.querySelector(href); } catch (e) { target = null; }
      if (target && !isUI(target)) {
        const r = target.getBoundingClientRect();
        tx = r.left + W.scrollX + Math.min(40, r.width / 2); ty = r.top + W.scrollY - PH - 10;
      }
    }
    if (tx === null) {
      const idx = portals.indexOf(portal);
      let nxt = null;
      for (let i = 1; i <= portals.length; i++) {
        const c = portals[(idx + i) % portals.length];
        if (c.el !== el && Math.abs(c.t - portal.t) > 120) { nxt = c; break; }
      }
      if (!nxt) return;
      flash(nxt.el, 'pg-warp', 500);
      tx = nxt.l + (nxt.r - nxt.l) / 2 - PW / 2; ty = nxt.t - PH - 6;
    }
    flash(el, 'pg-warp', 500);
    P.x = clamp(tx, 0, docW - PW); P.y = Math.max(4, ty);
    P.vx = 0; P.vy = 0; P.ground = null; P.warpT = 0.45;
    SFX.warp(); discover('portal');
  }

  function afterMove(dt) {
    const P = S;
    /* checkpoints (formulaires) */
    const c = zoneAt(checks, 0);
    if (c && !P.saved.has(c.el)) {
      P.saved.add(c.el); mark(c.el, 'pg-saved');
      P.respawn = { x: P.x, y: P.y - 10 };
      pop(P.x + PW / 2, P.y - 10, 'checkpoint'); SFX.save(); discover('checkpoint');
    }

    /* cases à cocher : boucliers (la case se coche vraiment) */
    const sh = zoneAt(shields, 4);
    if (sh && P.shield <= 0 && (P.shieldCd.get(sh.el) || -9) < P.elapsed - 6) {
      remember(sh.el, 'checked');
      P.shieldCd.set(sh.el, P.elapsed);
      sh.el.checked = true; P.shieldEl = sh.el; P.shield = 8;
      flash(sh.el, 'pg-pressed', 300); SFX.save();
      pop(P.x + PW / 2, P.y - 10, 'bouclier 8 s');
      discover('shield');
    }

    /* <details> : coffres (ils s'ouvrent vraiment) */
    const ch = zoneAt(chests, 4);
    if (ch && !P.looted.has(ch.el)) {
      P.looted.add(ch.el); remember(ch.el, 'open');
      ch.el.open = true; mark(ch.el, 'pg-looted');
      P.ammo += 3; P.hearts = Math.min(3, P.hearts + 1); P.score += 150;
      pop(P.x + PW / 2, P.y - 10, '+3 poissons +1 vie'); SFX.frag();
      discover('chest');
      updateRects();
    }

    /* poissons */
    for (let i = S.fishes.length - 1; i >= 0; i--) {
      const f = S.fishes[i];
      f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      let dead = f.life <= 0 || f.y > docH || f.x < -30 || f.x > docW + 30;
      for (let w = 0; !dead && w < walls.length; w++) {
        const wl = walls[w];
        if (f.x + 12 > wl.l && f.x + 12 < wl.r && f.y + 6 > wl.t && f.y + 6 < wl.b) dead = true;
      }
      for (let b = 0; !dead && b < S.bugs.length; b++) {
        const bug = S.bugs[b];
        if (bug.alive && f.x + 22 > bug.x && f.x + 2 < bug.x + BW && f.y + 12 > bug.y && f.y < bug.y + BH) { killBug(bug, 'poisson'); dead = true; }
      }
      if (!dead && P.boss) {
        const br = rectByEl.get(P.boss.el);
        if (br && f.x + 18 > br.l && f.x + 6 < br.r && f.y + 10 > br.t && f.y < br.b) { bossHit(1); dead = true; }
      }
      if (dead) { f.dom.remove(); S.fishes.splice(i, 1); }
    }

    /* bugs */
    for (let j = 0; j < S.bugs.length; j++) {
      const bg = S.bugs[j];
      if (!bg.alive) continue;
      let r = bg.el ? rectByEl.get(bg.el) : GROUND;
      if (!r) { bg.el = null; r = GROUND; }
      bg.x += bg.vx * dt;
      if (bg.x < r.l) { bg.x = r.l; bg.vx = Math.abs(bg.vx); }
      if (bg.x + BW > r.r) { bg.x = r.r - BW; bg.vx = -Math.abs(bg.vx); }
      bg.y = r.t - BH;
      if (P.x + PW - 6 > bg.x && P.x + 6 < bg.x + BW && P.y + PH > bg.y + 2 && P.y < bg.y + BH) {
        if (P.fallV > 40 && P.prevB <= bg.y + 10) { killBug(bg, 'stomp'); P.vy = -480; P.noCut = 0.2; P.ground = null; }
        else if (P.shield > 0) killBug(bg, 'bouclier');
        else hurt(bg.x + BW / 2);
      }
    }

    /* fragments du noyau */
    for (let k = 0; k < S.frags.length; k++) {
      const fr = S.frags[k];
      if (fr.got) continue;
      posFrag(fr);
      if (P.x + PW > fr.x + 4 && P.x < fr.x + 24 && P.y + PH > fr.y + 4 && P.y < fr.y + 24) {
        fr.got = true; fr.dom.remove(); P.fragCount++; P.score += 500;
        SFX.frag(); pop(fr.x + 14, fr.y, 'fragment ' + P.fragCount + '/3');
        say('Fragment du noyau ' + P.fragCount + '/3 récupéré !');
        checkWin();
      }
    }
  }

  function killBug(b, how) {
    b.alive = false; S.score += 100;
    pop(b.x + BW / 2, b.y - 6, '0xDEAD', true); SFX.kill();
    b.dom.remove();
    if (b.el && !S.bugs.some(function (o) { return o.alive && o.el === b.el; })) { b.el.classList.remove('pg-glitch'); corruptStop(b.el); }
    if (how === 'stomp') { S.combo++; if (S.combo > 1) { S.score += 50 * S.combo; pop(b.x + BW / 2, b.y - 26, 'combo x' + S.combo); } }
    if (S.bugs.filter(function (o) { return !o.alive; }).length === 1) say(how === 'poisson' ? 'Poisson dans le mille ! Un bug de moins.' : 'Écrasé ! Regarde : le texte redevient lisible.');
    checkWin();
  }

  function hurt(srcX) {
    const P = S;
    if (P.shield > 0 || P.inv > 0) return;
    P.hearts--; P.inv = 1.4; SFX.hit(); P.combo = 0;
    P.vx = (P.x + PW / 2 < srcX ? -1 : 1) * 320; P.vy = -380; P.ground = null;
    pop(P.x + PW / 2, P.y - 8, '-1 vie', true);
    if (P.hearts <= 0) lose(); else say(P.hearts === 1 ? 'Plus qu\'une vie... prudence !' : 'Aïe ! Ce bug mord.');
  }

  function checkWin() {
    const left = S.bugs.filter(function (o) { return o.alive; }).length;
    if (S.boss || mode !== 'play') return;
    if (S.fragCount >= S.frags.length) { if (S.bossEl) startBoss(); else if (left === 0) win(); else say('Les 3 fragments ! Reste ' + left + ' bug' + (left > 1 ? 's' : '') + '.', 'all-frags'); return; }
    if (left === 0) say('Plus aucun bug... mais il manque des fragments du noyau.', 'all-bugs');
  }

  /* ------------------------------------------------------------------ */
  /* Boss final : le titre h1 de la page est possédé                     */
  /* ------------------------------------------------------------------ */
  function startBoss() {
    const el = S.bossEl;
    S.boss = { el: el, hp: 12, max: 12, fireT: 2, hitCd: 0, text: (el.textContent || '01').replace(/\s+/g, '') };
    mark(el, 'pg-boss');
    corruptStop(el); corruptStart(el, 0.28);
    ui.bossbar = make('div', null, '<span>☠ BUG ULTIME</span><progress max="12" value="12"></progress><span class="pg-bhp">12/12</span>');
    ui.bossbar.id = 'pg-bossbar'; ui.bossbar.setAttribute('data-pg-ui', '');
    D.documentElement.appendChild(ui.bossbar);
    ui.vignette = make('div'); ui.vignette.id = 'pg-vignette'; ui.vignette.setAttribute('data-pg-ui', '');
    D.documentElement.appendChild(ui.vignette);
    S.ammo += 5;
    seq([220, 196, 175, 147], 160, 'sawtooth');
    sayQ = [];
    say('Les 3 fragments ! Mais... alerte rouge !');
    say(HINTS.boss, 'h-boss'); S.found.add('boss');
    say('Il est tout en haut : poissons ou coups de tête par dessous ! (+5 poissons)');
  }

  function bossHit(n) {
    const B = S.boss;
    if (!B || B.dead || B.hitCd > 0) return;
    B.hitCd = 0.25; B.hp = Math.max(0, B.hp - n); S.score += 60 * n;
    flash(B.el, 'pg-bosshit', 140); SFX.bonk();
    const r = rectByEl.get(B.el);
    if (r) pop((r.l + r.r) / 2, r.b, '-' + n, true);
    ui.bossbar.querySelector('progress').value = B.hp;
    ui.bossbar.querySelector('.pg-bhp').textContent = B.hp + '/' + B.max;
    const c = corrupt.get(B.el); if (c) c.ratio = 0.06 + 0.22 * (B.hp / B.max);
    if (B.hp === Math.ceil(B.max / 2)) say('Il faiblit ! Le titre redevient lisible...');
    if (B.hp <= 0) bossDown();
  }

  function bossDown() {
    const B = S.boss;
    B.dead = true;
    corruptStop(B.el); B.el.classList.remove('pg-boss');
    S.glyphs.forEach(function (g) { g.dom.remove(); }); S.glyphs = [];
    S.bugs.forEach(function (b) { if (b.alive) killBug(b, 'reboot'); });
    if (ui.bossbar) { ui.bossbar.remove(); ui.bossbar = null; }
    if (ui.vignette) { ui.vignette.remove(); ui.vignette = null; }
    S.score += 1500; S.found.add('boss');
    sayQ = []; say('Bug Ultime vaincu ! Reboot du noyau...');
    setTimeout(win, 700);
  }

  function bossStep(dt) {
    const B = S.boss, r = rectByEl.get(B.el);
    if (!r) return;
    if (B.hitCd > 0) B.hitCd -= dt;
    const cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2;
    const tx = S.x + PW / 2, ty = S.y + PH / 2, dist = Math.hypot(tx - cx, ty - cy);
    B.fireT -= dt;
    if (B.fireT <= 0) {
      const rage = 1 - B.hp / B.max;
      B.fireT = 1.5 - rage * 0.8;
      if (dist < 1100) {
        const shots = rage > 0.5 ? 3 : 1;
        for (let i = 0; i < shots; i++) {
          const ox = clamp(tx + rnd(-200, 200), r.l, r.r);
          const ang = Math.atan2(ty - cy, tx - ox) + (i - (shots - 1) / 2) * 0.25;
          const sp = 220 + rage * 140;
          const g = { x: ox - 10, y: r.b - 6, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 5 };
          g.dom = make('div', 'pg-ent pg-glyph');
          g.dom.textContent = B.text.charAt(Math.floor(rand01() * B.text.length)) || '0';
          ui.layer.appendChild(g.dom);
          S.glyphs.push(g);
        }
        tone(520, 260, 0.12, 'square', 0.04);
      }
    }
    for (let j = S.glyphs.length - 1; j >= 0; j--) {
      const gl = S.glyphs[j];
      gl.x += gl.vx * dt; gl.y += gl.vy * dt; gl.life -= dt;
      const hit = S.x + PW - 6 > gl.x + 3 && S.x + 6 < gl.x + 17 && S.y + PH - 4 > gl.y + 3 && S.y + 4 < gl.y + 17;
      if (hit) {
        if (S.shield > 0) pop(gl.x, gl.y, 'bloqué');
        else hurt(gl.x + 10);
      }
      if (hit || gl.life <= 0 || gl.y > docH || gl.y < -40) { gl.dom.remove(); S.glyphs.splice(j, 1); }
    }
  }

  /* caméra : la page défile pour suivre Pingu */
  function camera(dt) {
    const vh = W.innerHeight, vw = W.innerWidth, cy = W.scrollY, cx = W.scrollX;
    const py = S.y - cy;
    let ty = cy;
    if (py < vh * 0.28) ty = S.y - vh * 0.28;
    else if (py + PH > vh * 0.7) ty = S.y + PH - vh * 0.7;
    ty = clamp(ty, 0, Math.max(0, docH - vh));
    const tx = clamp(S.x + PW / 2 - vw / 2, 0, Math.max(0, docW - vw));
    const k = S.warpT > 0.3 ? 1 : Math.min(1, dt * 6);
    let dy = (ty - cy) * k, dx = (tx - cx) * k;
    if (Math.abs(dy) < 1 && Math.abs(ty - cy) >= 1) dy = Math.sign(ty - cy);
    if (Math.abs(dx) < 1 && Math.abs(tx - cx) >= 1) dx = Math.sign(tx - cx);
    if (dy || dx) W.scrollTo(Math.round(cx + dx), Math.round(cy + dy));
  }

  let lastCls = '', lastHud = '';
  function render() {
    const P = S;
    if (!P) return;
    const g = P.ground;
    let cls = 'pg-ent pg-pingu';
    if (P.face < 0) cls += ' pg-left';
    if (mode === 'win') cls += ' pg-dance';
    else if (P.climbing) cls += ' pg-climb';
    else if (g && g.kind === 'ice' && Math.abs(P.vx) > 140) cls += ' pg-slide';
    else if (!g) cls += ' pg-jump';
    else if (Math.abs(P.vx) > 30) cls += ' pg-walk';
    if (P.inv > 0) cls += ' pg-hurt';
    if (P.shield > 0) cls += ' pg-shielded';
    if (P.warpT > 0) cls += ' pg-warping';
    if (cls !== lastCls) { ui.pingu.className = cls; lastCls = cls; }
    place(ui.pingu, P.x, P.y);
    P.bugs.forEach(function (b) {
      if (!b.alive) return;
      place(b.dom, b.x, b.y);
      b.dom.classList.toggle('pg-left', b.vx < 0);
    });
    P.fishes.forEach(function (f) { place(f.dom, f.x, f.y); });
    P.frags.forEach(function (f) { if (!f.got) place(f.dom, f.x, f.y); });
    if (ui.bubble.classList.contains('pg-on')) {
      const bw = ui.bubble.offsetWidth, bh = ui.bubble.offsetHeight;
      place(ui.bubble, clamp(P.x + PW / 2 - bw / 2, 4, docW - bw - 4), Math.max(4, P.y - bh - 12));
    }
    radar();
    hud();
  }

  /* flèches au bord de l'écran vers les objectifs hors champ */
  function nearest(list, fn) {
    let best = null, bd = Infinity;
    list.forEach(function (o) { if (!fn(o)) return; const d = Math.hypot(o.x - S.x, o.y - S.y); if (d < bd) { bd = d; best = o; } });
    return best;
  }
  function aim(arrow, tx, ty, show) {
    if (!arrow) return;
    const vw = D.documentElement.clientWidth, vh = D.documentElement.clientHeight;
    const sx = tx - W.scrollX, sy = ty - W.scrollY;
    if (!show || mode !== 'play' || (sx > 0 && sx < vw && sy > 0 && sy < vh)) { arrow.style.display = 'none'; return; }
    const cx = vw / 2, cy = vh / 2, ang = Math.atan2(sy - cy, sx - cx);
    const k = Math.min((vw / 2 - 30) / Math.abs(Math.cos(ang) || 1e-6), (vh / 2 - 30) / Math.abs(Math.sin(ang) || 1e-6));
    arrow.style.display = 'block';
    arrow.style.transform = 'translate(' + Math.round(cx + Math.cos(ang) * k) + 'px,' + Math.round(cy + Math.sin(ang) * k) + 'px)';
    arrow.firstChild.style.transform = 'rotate(' + ang + 'rad)';
  }
  function radar() {
    if (S.boss) {
      const br = rectByEl.get(S.boss.el);
      aim(ui.arrowA, br ? (br.l + br.r) / 2 : 0, br ? br.t : 0, !!br);
      ui.arrowA.lastChild.textContent = '☠'; ui.arrowA.classList.add('pg-red');
      aim(ui.arrowB, 0, 0, false);
      return;
    }
    const f = nearest(S.frags, function (o) { return !o.got; });
    ui.arrowA.lastChild.textContent = '💾'; ui.arrowA.classList.remove('pg-red');
    aim(ui.arrowA, f ? f.x + 14 : 0, f ? f.y + 14 : 0, !!f);
    const b = nearest(S.bugs, function (o) { return o.alive; });
    aim(ui.arrowB, b ? b.x + BW / 2 : 0, b ? b.y : 0, !!b);
  }

  function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  function hud() {
    if (!S || !ui.hudInfo) return;
    const left = S.bugs.filter(function (o) { return o.alive; }).length;
    const txt = '❤️'.repeat(Math.max(0, S.hearts)) + '🖤'.repeat(Math.max(0, 3 - S.hearts)) +
      (S.shield > 0 ? '  🛡 ' + Math.ceil(S.shield) : '') + '  🐟 ' + S.ammo + '  💾 ' + S.fragCount + '/' + S.frags.length + '  🐛 ' + left + '  ⏱ ' + fmtTime(S.elapsed) + '  ★ ' + S.score;
    if (txt !== lastHud) { ui.hudInfo.textContent = txt; lastHud = txt; }
    ui.mute.textContent = muted ? '🔇' : '🔊';
  }

  function loop(t) {
    rafId = W.requestAnimationFrame(loop);
    const dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000));
    last = t;
    frame(dt);
  }

  /* Une image du jeu : séparée de la boucle pour pouvoir être testée. */
  function frame(dt) {
    scanT += dt;
    if (scanT > 0.25) { scanT = 0; if (++scanN >= 10) { scanN = 0; fullScan(); } else updateRects(); }
    if (mode === 'play') { step(dt); camera(dt); }
    else if (mode === 'win') { camera(dt); }
    if (S) tickBubble(dt);
    if (mode === 'play' || mode === 'intro') corruptTick(dt);
    render();
    for (const k in pressed) delete pressed[k];
  }

  /* ------------------------------------------------------------------ */
  /* Écrans                                                              */
  /* ------------------------------------------------------------------ */
  function showScreen(html, actions, enterKey) {
    hideScreen();
    const s = make('div', null, html);
    s.id = 'pg-screen'; s.setAttribute('data-pg-ui', '');
    s.addEventListener('click', function (e) {
      const b = e.target.closest('[data-a]');
      if (b && actions[b.getAttribute('data-a')]) actions[b.getAttribute('data-a')]();
    });
    D.documentElement.appendChild(s);
    ui.screen = s;
    screenAction = enterKey ? actions[enterKey] : null;
    const first = s.querySelector('.pg-btn'); if (first) first.focus();
  }
  function hideScreen() { if (ui.screen) { ui.screen.remove(); ui.screen = null; } screenAction = null; }

  const KEYS_HTML =
    '<div class="pg-keys"><span><kbd>←</kbd><kbd>→</kbd> ou <kbd>Q</kbd><kbd>D</kbd> bouger</span>' +
    '<span><kbd>Espace</kbd> / <kbd>↑</kbd> sauter</span><span><kbd>↑</kbd><kbd>↓</kbd> sur une liste : grimper</span>' +
    '<span><kbd>↓</kbd> sur un lien : portail</span><span><kbd>↓</kbd>+<kbd>Espace</kbd> descendre</span>' +
    '<span><kbd>F</kbd> lancer un poisson</span><span><kbd>P</kbd> pause, <kbd>M</kbd> son, <kbd>Échap</kbd> quitter</span></div>';

  function showIntro() {
    mode = 'intro';
    showScreen(
      '<div class="pg-card"><div class="pg-kicker">Kernel Panic Systems · Nuit de l\'Info 2026</div>' +
      '<h2>🐧 Pingu prend la page !</h2>' +
      '<p>Alerte : des <b>bugs</b> ont envahi ce site et corrompent son texte. Pingu, le pingouin de KPS, doit retrouver les <b>3 fragments du noyau</b> 💾 puis vaincre le <b>Bug Ultime</b> pour rebooter la page avant le kernel panic.</p>' +
      '<p class="pg-small">Ici, la page <b>est</b> le niveau : textes = plateformes, listes = échelles, boutons = trampolines, champs = banquise, liens = portails, images = murs, formulaires = checkpoints, titres = poissons, cases à cocher = boucliers, menus déroulants = coffres. Et ce que tu <b>écris</b> dans la page devient une nouvelle plateforme. Attention : les bugs non écrasés se dupliquent, et le titre principal cache le boss final.</p>' +
      KEYS_HTML +
      '<div class="pg-actions"><button class="pg-btn" data-a="go">C\'est parti ! (Entrée)</button><button class="pg-btn pg-ghost" data-a="quit">Plus tard</button></div></div>',
      { go: play, quit: stop }, 'go');
  }

  function play() { hideScreen(); mode = 'play'; last = performance.now(); }

  function togglePause() {
    if (mode === 'play') {
      mode = 'pause';
      showScreen('<div class="pg-card"><h2>⏸ Pause</h2><p>Pingu fait une petite sieste sur la banquise.</p>' + KEYS_HTML +
        '<div class="pg-actions"><button class="pg-btn" data-a="go">Reprendre (Entrée)</button><button class="pg-btn pg-ghost" data-a="quit">Quitter</button></div></div>',
        { go: play, quit: stop }, 'go');
    } else if (mode === 'pause') play();
  }

  function chipsHTML() {
    return '<div class="pg-chips">' + MECA.map(function (m) {
      return '<span class="pg-chip' + (S.found.has(m[0]) ? ' pg-ok' : '') + '">' + (S.found.has(m[0]) ? '✔ ' : '· ') + m[1] + '</span>';
    }).join('') + '</div>';
  }

  function win() {
    if (mode !== 'play') return;
    mode = 'win';
    const bonus = Math.max(0, 3000 - Math.floor(S.elapsed) * 10);
    S.score += bonus + S.hearts * 300;
    let best = 0;
    try { best = +(localStorage.getItem('pingu-best') || 0); if (S.score > best) { localStorage.setItem('pingu-best', S.score); best = S.score; } } catch (e) { best = S.score; }
    D.querySelectorAll('.pg-glitch').forEach(function (e) { e.classList.remove('pg-glitch'); });
    const fl = make('div'); fl.id = 'pg-flash'; fl.setAttribute('data-pg-ui', ''); D.documentElement.appendChild(fl);
    setTimeout(function () { fl.remove(); }, 750);
    SFX.win();
    say('Système rétabli ! Merci KPS !');
    setTimeout(function () {
      if (mode !== 'win') return;
      showScreen('<div class="pg-card"><div class="pg-kicker">reboot terminé</div><h2>🎉 Page sauvée !</h2>' +
        '<p>Le Bug Ultime est vaincu, le noyau est reconstitué et chaque lettre de la page a retrouvé sa place.</p>' +
        '<div class="pg-stats"><span>★ ' + S.score + '</span><span>⏱ ' + fmtTime(S.elapsed) + '</span><span>Record : ' + best + '</span></div>' +
        '<p class="pg-small">Éléments HTML détournés utilisés pendant la partie :</p>' + chipsHTML() +
        '<div class="pg-actions"><button class="pg-btn" data-a="again">Rejouer (Entrée)</button><button class="pg-btn pg-ghost" data-a="quit">Quitter</button></div></div>',
        { again: restart, quit: stop }, 'again');
    }, 1300);
  }

  function lose() {
    mode = 'lose'; SFX.lose();
    const ts = '[' + ('    ' + S.elapsed.toFixed(2)).slice(-8) + ']';
    const acts = { retry: restart, quit: stop, cp: fromCheckpoint };
    showScreen('<div class="pg-card pg-panic"><h2>KERNEL PANIC</h2><pre>' +
      ts + ' Kernel panic - not syncing: Pingu corrompu par un bug\n' +
      ts + ' CPU: 0 PID: 404 Comm: pingu Not tainted\n' +
      ts + ' Call Trace: page_html -> bug_bite -> panic()\n' +
      ts + ' Score: ' + S.score + '  Fragments: ' + S.fragCount + '/3</pre>' +
      '<div class="pg-actions">' + (S.respawn ? '<button class="pg-btn" data-a="cp">Reprendre au checkpoint</button>' : '') +
      '<button class="pg-btn' + (S.respawn ? ' pg-ghost' : '') + '" data-a="retry">Rebooter (Entrée)</button><button class="pg-btn pg-ghost" data-a="quit">Quitter</button></div></div>',
      acts, 'retry');
  }

  function restart() { hideScreen(); newGame(); mode = 'play'; S.landed = true; say('Reboot... c\'est reparti !'); last = performance.now(); }

  function fromCheckpoint() {
    hideScreen();
    S.hearts = 3; S.inv = 1.5; S.x = S.respawn.x; S.y = S.respawn.y; S.vx = 0; S.vy = 0; S.ground = null; S.climbing = null;
    mode = 'play'; say('Restauration depuis le checkpoint.'); last = performance.now();
  }

  /* ------------------------------------------------------------------ */
  /* Entrées clavier et tactiles                                         */
  /* ------------------------------------------------------------------ */
  function isTyping(e) {
    const t = e.target;
    return !!(t && t.closest && !isUI(t) && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && !/^(checkbox|radio|button|submit|reset)$/i.test(t.type || ''));
  }
  function onKeyDown(e) {
    if (!running) return;
    if (isTyping(e)) {
      /* on écrit dans la page : le jeu laisse passer le clavier */
      if (e.code === 'Escape') { e.target.blur(); e.preventDefault(); }
      return;
    }
    if (e.code === 'Escape') { e.preventDefault(); stop(); return; }
    if (e.code === 'Enter' && screenAction) { e.preventDefault(); screenAction(); return; }
    if (mode === 'play' || mode === 'pause') {
      if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
    }
    if (e.code === 'KeyM') { muted = !muted; return; }
    const k = KEYMAP[e.code];
    if (k && mode === 'play') { e.preventDefault(); if (!e.repeat) setKey(k, 1); }
  }
  function onKeyUp(e) {
    if (isTyping(e)) return;
    const k = KEYMAP[e.code];
    if (k) { setKey(k, 0); if (running && mode === 'play') e.preventDefault(); }
  }
  function onBlur() { for (const k in keys) keys[k] = 0; }
  function onFocusIn(e) {
    if (!running || !isTyping(e)) return;
    onBlur();
    if (S) say('Tu écris dans la page ? Ce que tu publies devient une plateforme pour moi !', 'typing');
  }

  let resizeT = 0, mo = null;
  function onResize() { clearTimeout(resizeT); resizeT = setTimeout(fullScan, 200); }

  function buildUI() {
    const de = D.documentElement;
    ui.layer = make('div'); ui.layer.id = 'pg-layer'; ui.layer.setAttribute('data-pg-ui', ''); ui.layer.setAttribute('aria-hidden', 'true');
    de.appendChild(ui.layer);
    ui.groundline = make('div', 'pg-groundline'); ui.layer.appendChild(ui.groundline);
    ui.pingu = makeEnt('pg-pingu', pingSprite());
    ui.pingu.appendChild(make('div', 'pg-shieldfx'));
    ['arrowA', 'arrowB'].forEach(function (k, i) {
      const a = make('div', 'pg-arrow' + (i ? ' pg-red' : ''), '<span class="pg-dir"></span><span>' + (i ? '🐛' : '💾') + '</span>');
      a.setAttribute('data-pg-ui', ''); de.appendChild(a); ui[k] = a;
    });
    ui.bubble = make('div', 'pg-bubble'); ui.bubble.setAttribute('role', 'status'); ui.layer.appendChild(ui.bubble);

    ui.hud = make('div'); ui.hud.id = 'pg-hud'; ui.hud.setAttribute('data-pg-ui', '');
    ui.hudInfo = make('span'); ui.hud.appendChild(ui.hudInfo);
    ui.mute = make('button'); ui.mute.title = 'Son (M)';
    ui.mute.onclick = function () { muted = !muted; };
    const pb = make('button', null, '⏸'); pb.title = 'Pause (P)'; pb.onclick = togglePause;
    const qb = make('button', null, '✕'); qb.title = 'Quitter (Échap)'; qb.onclick = stop;
    ui.hud.appendChild(ui.mute); ui.hud.appendChild(pb); ui.hud.appendChild(qb);
    de.appendChild(ui.hud);

    const coarse = ('ontouchstart' in W) || (W.matchMedia && W.matchMedia('(pointer:coarse)').matches);
    if (coarse) {
      ui.touch = make('div', null,
        '<div class="pg-pad"><button data-k="l">◀</button><button data-k="r">▶</button></div>' +
        '<div class="pg-pad"><button data-k="d">▼</button><button data-k="u">▲</button><button data-k="f">🐟</button><button data-k="j">⤒</button></div>');
      ui.touch.id = 'pg-touch'; ui.touch.setAttribute('data-pg-ui', '');
      ui.touch.querySelectorAll('[data-k]').forEach(function (b) {
        const k = b.getAttribute('data-k');
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); setKey(k, 1); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, function () { setKey(k, 0); }); });
      });
      de.appendChild(ui.touch);
    }
  }

  let prevScrollBehavior = '';
  function start() {
    if (running) return;
    running = true;
    injectCSS();
    prevScrollBehavior = D.documentElement.style.scrollBehavior;
    D.documentElement.style.scrollBehavior = 'auto';
    if (D.activeElement && D.activeElement !== D.body && D.activeElement.blur) D.activeElement.blur();
    if (ui.launch) ui.launch.hidden = true;
    buildUI();
    fullScan();
    newGame();
    lastCls = ''; lastHud = '';
    W.addEventListener('keydown', onKeyDown, true);
    W.addEventListener('keyup', onKeyUp, true);
    W.addEventListener('blur', onBlur);
    W.addEventListener('resize', onResize);
    D.addEventListener('focusin', onFocusIn);
    if (W.MutationObserver && D.body) {
      mo = new MutationObserver(function (muts) {
        let hit = false, fresh = null;
        for (let i = 0; i < muts.length; i++) {
          const t = muts[i].target;
          if (t.closest && t.closest('[data-pg-ui]')) continue;
          hit = true;
          muts[i].addedNodes.forEach(function (n) { if (!fresh && n.nodeType === 1 && (n.textContent || '').trim().length > 2) fresh = n; });
        }
        if (!hit) return;
        onResize();
        /* du texte vient d'être écrit dans la page : nouvelle plateforme ! */
        if (fresh && S && mode === 'play') {
          setTimeout(function () {
            if (!S || !fresh.isConnected) return;
            const r = fresh.getBoundingClientRect();
            pop(r.left + W.scrollX + r.width / 2, r.top + W.scrollY - 6, '+ plateforme');
            flash(fresh, 'pg-impact', 600);
            discover('write');
            S.score += 50;
          }, 260);
        }
      });
      mo.observe(D.body, { childList: true, subtree: true });
    }
    last = performance.now();
    rafId = W.requestAnimationFrame(loop);
    showIntro();
  }

  function stop() {
    if (!running) return;
    running = false; mode = 'off';
    W.cancelAnimationFrame(rafId);
    W.removeEventListener('keydown', onKeyDown, true);
    W.removeEventListener('keyup', onKeyUp, true);
    W.removeEventListener('blur', onBlur);
    D.removeEventListener('focusin', onFocusIn);
    if (S) { S.glyphs.forEach(function (g) { g.dom.remove(); }); }
    corruptAll();
    restoreStates();
    ['bossbar', 'vignette', 'arrowA', 'arrowB'].forEach(function (k) { if (ui[k]) { ui[k].remove(); ui[k] = null; } });
    W.removeEventListener('resize', onResize);
    if (mo) { mo.disconnect(); mo = null; }
    hideScreen();
    marked.forEach(function (e) { PG_CLASSES.forEach(function (c) { e.classList.remove(c); }); });
    marked.clear();
    ['layer', 'hud', 'touch'].forEach(function (k) { if (ui[k]) { ui[k].remove(); ui[k] = null; } });
    S = null; onBlur();
    D.documentElement.style.scrollBehavior = prevScrollBehavior;
    if (ui.launch) ui.launch.hidden = false;
  }

  function injectCSS() {
    if (D.getElementById('pg-style')) return;
    const s = make('style'); s.id = 'pg-style'; s.textContent = CSS; D.head.appendChild(s);
  }

  function init() {
    injectCSS();
    if (CFG.launcher) {
      const b = make('button', null, SVG_PINGU + '<span>' + CFG.label + '</span>');
      b.id = 'pg-launch'; b.type = 'button'; b.setAttribute('data-pg-ui', '');
      b.setAttribute('aria-label', 'Lancer le jeu : ' + CFG.label);
      b.addEventListener('click', start);
      D.documentElement.appendChild(b);
      ui.launch = b;
    }
    if (/^#pingu$/i.test(W.location.hash) || /[?&]pingu\b/i.test(W.location.search)) setTimeout(start, 300);
  }

  W.Pingu = {
    start: start,
    stop: stop,
    get state() { return S; },
    get mode() { return mode; },
    /* Points d'entrée pour les tests automatisés */
    test: {
      frame: frame,
      key: function (k, down) { setKey(k, down); },
      classify: classify,
      fullScan: fullScan,
      lists: function () { return { plats: plats, walls: walls, ladders: ladders, portals: portals, checks: checks, shields: shields, chests: chests }; },
      corruptStart: corruptStart,
      corruptStop: corruptStop,
      corruptTick: corruptTick,
      corrupted: function () { return corrupt.size; },
      play: play,
      win: win,
      lose: lose,
      togglePause: togglePause,
      startBoss: startBoss,
      bossHit: bossHit,
      forkBug: forkBug,
      warp: warp,
      hurt: hurt
    }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
