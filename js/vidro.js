/* =========================================================
   AURA — linguagem Vidro: comportamento comum das páginas do funil
   (index.html e sistema-para-loja-de-roupas.html).

   - tom da barra conforme a folha que está sob ela (escura ou clara);
   - menu (.site-nav do js/chrome.js): "Verticais" e o painel do celular
     abrem só com clique, toque ou Enter; Esc e toque fora fecham; o foco
     volta ao botão;
   - folhas visíveis (pausa os laços fora da tela) e entrada dos blocos onde
     não há linha do tempo de rolagem;
   - perguntas: a resposta nasce do ponto tocado (sem JS o <details> abre igual);
   - botão fixo do celular (página de segmento);
   - modo leve: decidido no topo da página antes da primeira pintura; aqui
     só confirma medindo os quadros e guarda para as próximas páginas.
   Sem dependência. Sem JS a página funciona inteira (o menu do celular é o
   único que pede JS, como hoje).
   ========================================================= */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  var mqR = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function parado() { return root.dataset.motion === 'off' || mqR.matches; }
  function leve() { return root.dataset.lite === '1'; }

  var nav = $('.site-nav'), secs = $$('.sec');

  /* ---------- tom da barra ---------- */
  var tick = false;
  function navTone() {
    tick = false;
    if (!nav) return;
    var t = 'dark';
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) t = s.dataset.eff || t; });
    if (nav.dataset.eff !== t) nav.dataset.eff = t;
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(navTone); } }, { passive: true });
  addEventListener('resize', navTone);
  navTone();

  /* ---------- menu ---------- */
  if (nav) {
    var dd = $('.nav-dropdown', nav), ddBtn = dd && $('button', dd), ddPanel = dd && $('.nav-dropdown-panel', dd);
    var mb = $('.nav-mobile-toggle', nav), mp = $('.nav-mobile-panel', nav);
    if (ddBtn && ddPanel) { ddBtn.setAttribute('aria-expanded', 'false'); ddPanel.id = ddPanel.id || 'menu-verticais'; ddBtn.setAttribute('aria-controls', ddPanel.id); }
    if (mb && mp) { mb.setAttribute('aria-expanded', 'false'); mp.id = mp.id || 'menu-celular'; mb.setAttribute('aria-controls', mp.id); }
    var aberto = null; // {botao, painel, alvo}
    function fecha(foco) {
      if (!aberto) return;
      aberto.alvo.classList.remove('open');
      aberto.botao.setAttribute('aria-expanded', 'false');
      if (foco) aberto.botao.focus({ preventScroll: true });
      aberto = null;
    }
    function abre(botao, painel, alvo) {
      alvo.classList.add('open'); botao.setAttribute('aria-expanded', 'true');
      aberto = { botao: botao, painel: painel, alvo: alvo };
      var a = $('a', painel); if (a) a.focus({ preventScroll: true });
    }
    [[ddBtn, ddPanel, dd], [mb, mp, mp]].forEach(function (x) {
      var b = x[0], p = x[1], alvo = x[2];
      if (!b || !p) return;
      b.addEventListener('click', function (e) { e.stopPropagation(); var era = aberto && aberto.botao === b; fecha(false); if (!era) abre(b, p, alvo); });
      p.addEventListener('focusout', function (e) { if (aberto && aberto.painel === p && e.relatedTarget && !p.contains(e.relatedTarget) && e.relatedTarget !== b) fecha(false); });
      p.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) fecha(false); });
    });
    d.addEventListener('click', function (e) { if (aberto && !aberto.painel.contains(e.target)) fecha(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) { e.preventDefault(); fecha(true); } });
    addEventListener('resize', function () { fecha(false); });
  }

  /* ---------- folhas visíveis e entrada dos blocos ---------- */
  var semLinha = !(window.CSS && CSS.supports && CSS.supports('animation-timeline:view()'));
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('vis', e.isIntersecting); d.dispatchEvent(new CustomEvent('aura-folha', { detail: { el: e.target, vis: e.isIntersecting } })); });
    }, { rootMargin: '120px 0px' });
    secs.forEach(function (s) { io2.observe(s); });
    if (semLinha) {
      var io4 = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); io4.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px' });
      $$('.rv,.fio li').forEach(function (x) { io4.observe(x); });
    }
  } else {
    $$('.rv,.fio li').forEach(function (x) { x.classList.add('go'); });
  }

  /* ---------- mapa da faixa de números: os estados acendem em sequência quando o mapa entra na tela ---------- */
  var mapas = $$('.mapa');
  if (mapas.length) {
    var acende = function (m) { m.classList.add('acende'); };
    if (parado() || leve() || !('IntersectionObserver' in window)) mapas.forEach(acende);
    else {
      var io5 = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { acende(e.target); io5.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -15% 0px' });
      mapas.forEach(function (m) { io5.observe(m); });
    }
  }

  /* ---------- perguntas (página de segmento): a resposta nasce do ponto tocado e volta para ele ---------- */
  $$('.qs details').forEach(function (q) {
    var s = $('summary', q), r = $('.faq-r', q);
    if (!s || !r) return;
    s.addEventListener('click', function (e) {
      var b = q.getBoundingClientRect(), x = e.clientX ? e.clientX - b.left : 24;
      r.style.setProperty('--ox', Math.max(0, Math.min(b.width, x)) + 'px');
      if (q.open && !parado()) {
        e.preventDefault();
        if (q.classList.contains('fechando')) return;
        q.classList.add('fechando');
        var fim = function () { r.removeEventListener('animationend', fim); q.classList.remove('fechando'); q.open = false; };
        r.addEventListener('animationend', fim); setTimeout(fim, 260);
      }
    });
  });

  /* ---------- botão fixo no celular: aparece quando o botão do topo sai por cima; some quando o fecho entra ---------- */
  var fixo = $('#fixo'), acao = $('#acao'), fecho = $('#fecho');
  if (fixo && acao && fecho && 'IntersectionObserver' in window) {
    var passou = false, chegou = false;
    var poe = function () { fixo.classList.toggle('on', passou && !chegou); };
    new IntersectionObserver(function (es) { es.forEach(function (e) { passou = !e.isIntersecting && e.boundingClientRect.bottom < 0; }); poe(); }).observe(acao);
    new IntersectionObserver(function (es) { es.forEach(function (e) { chegou = e.isIntersecting || e.boundingClientRect.top < 0; }); poe(); }).observe(fecho);
  }

  /* ---------- guia 2: se ninguém rolou nem tocou em 2,5 s, o puxador da folha acena uma vez ---------- */
  var pux = $('#pux');
  if (pux) {
    var mexeu = false;
    ['scroll', 'pointerdown', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { mexeu = true; }, { passive: true, once: true }); });
    setTimeout(function () { if (!mexeu && !parado() && scrollY < 8) pux.classList.add('aceno'); }, 2500);
  }

  /* ---------- modo leve: confirma medindo e guarda para as próximas páginas ---------- */
  function guarda(v) { try { sessionStorage.setItem('aura-lite', v); } catch (e) {} }
  function setLite(on, salva) {
    if (on) root.dataset.lite = '1'; else delete root.dataset.lite;
    if (salva) guarda(on ? '1' : '0');
    d.dispatchEvent(new CustomEvent('aura-leve'));
  }
  function amostra(cb) {
    var n = 0, last = 0, ds = [], t0 = performance.now(), fim = false;
    function acaba() { if (fim) return; fim = true; if (ds.length < 40) return cb(null); ds.sort(function (a, b) { return a - b; }); cb(ds[Math.floor(ds.length * 0.75)]); }
    function f(t) { if (fim) return; if (last) ds.push(t - last); last = t; if (++n < 90 && t - t0 < 2500 && !d.hidden) requestAnimationFrame(f); else acaba(); }
    requestAnimationFrame(f); setTimeout(acaba, 3200);
  }
  function mede() {
    var why = root.dataset.liteWhy; if (why === 'pedido' || why === 'guardado') return;
    amostra(function (q) {
      if (q == null) return;
      if (leve()) { if (q > 25) return guarda('1'); setLite(false, false); setTimeout(function () { amostra(function (q2) { if (q2 != null) setLite(q2 > 25, true); }); }, 400); }
      else if (q > 25) setTimeout(function () { amostra(function (q2) { if (q2 != null && q2 > 25) setLite(true, true); }); }, 600);
    });
  }
  if (d.readyState === 'complete') setTimeout(mede, 700); else addEventListener('load', function () { setTimeout(mede, 700); });
})();

/* =========================================================
   Fundo vivo do topo (home e segmentos): a grade é CSS; o canvas só desenha
   os pontos acesos. Parado fora da tela, com a aba escondida e com a tela de
   comando aberta; um quadro fixo com movimento reduzido ou no modo leve.
   ========================================================= */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var site = d.querySelector('.site'), bg = site && site.querySelector('.bg');
  if (!bg) return;
  var cv = bg.querySelector('.dots');
  if (!cv) { cv = d.createElement('canvas'); cv.className = 'dots'; bg.insertBefore(cv, bg.querySelector('.vig')); }
  var ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;
  var mqR = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function parado() { return root.dataset.motion === 'off' || mqR.matches; }
  function leve() { return root.dataset.lite === '1'; }
  var folha = site.closest('.sec'), visivel = true, pausado = false;
  var centrada = !!site.querySelector('#logo') || site.getAttribute('data-foco') === 'centro';
  var foco = centrada ? { x: 0.5, y: 0.36, rx: 0.66, ry: 0.62 } : { x: 0.58, y: 0.44, rx: 0.72, ry: 0.68 };
  var textos = site.querySelector('#logo') ? '.slab' : '.slab, .marca, h1, .frase';
  var W = 0, H = 0, sp = 30, sparks = [], raf = 0, lastT = 0, acc = 0, zonas = [], seed = 7;
  function det() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function forca(x, y) { var a = (x - W * foco.x) / (W * foco.rx), b = (y - H * foco.y) / (H * foco.ry), u = Math.sqrt(a * a + b * b); return u < 0.5 ? 1 - 0.3 * u / 0.5 : (u < 0.92 ? 0.7 * (1 - (u - 0.5) / 0.42) : 0); }
  function livre(x, y) { for (var i = 0; i < zonas.length; i++) { var z = zonas[i]; if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) return false; } return true; }
  function sorteia(rnd) {
    var cols = Math.floor(W / sp / 2), rows = Math.floor(H / sp);
    for (var n = 0; n < 10; n++) { var x = W / 2 + (Math.floor(rnd() * (2 * cols + 1)) - cols) * sp, y = sp / 2 + Math.floor(rnd() * rows) * sp, f = forca(x, y); if (f > 0.1 && livre(x, y)) return { x: x, y: y, f: f }; }
    return null;
  }
  function ponto(s, e) {
    ctx.clearRect(s.x - 12, s.y - 12, 24, 24); if (e <= 0) return; var a = e * s.f;
    ctx.fillStyle = 'rgba(167,139,250,' + (0.24 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(' + Math.round(167 + 75 * e) + ',' + Math.round(139 + 100 * e) + ',' + Math.round(250 + 5 * e) + ',' + (0.25 + 0.75 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 1 + 1.7 * e, 0, 6.2832); ctx.fill();
  }
  function quadro() { ctx.clearRect(0, 0, W, H); seed = 7; var n = Math.round(W * H / (sp * sp) * 0.01); for (var i = 0; i < n; i++) { var s = sorteia(det); if (s) ponto(s, 0.3 + det() * 0.5); } }
  function rodando() { return visivel && !pausado && !d.hidden && !parado() && !leve(); }
  function loop(now) {
    raf = 0; if (!rodando()) return;
    if (now - lastT > 33) {
      var dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
      acc += W * H / (sp * sp) * 0.012 * dt;
      while (acc >= 1) { acc -= 1; var s = sorteia(Math.random); if (s) { s.t0 = now; s.dur = 1400 + Math.random() * 1600; sparks.push(s); } }
      for (var k = sparks.length - 1; k >= 0; k--) { var p = (now - sparks[k].t0) / sparks[k].dur; if (p >= 1) { ponto(sparks[k], 0); sparks.splice(k, 1); } else { var e = Math.sin(Math.PI * p); ponto(sparks[k], e * e); } }
    }
    raf = requestAnimationFrame(loop);
  }
  function liga() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; } if (!W) return;
    if (parado() || leve()) { sparks.length = 0; quadro(); return; }
    if (rodando()) { if (!sparks.length) ctx.clearRect(0, 0, W, H); lastT = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function fit() {
    var r = site.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
    sp = parseFloat(getComputedStyle(bg).getPropertyValue('--sp')) || 30;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sparks.length = 0;
    zonas = [[0, 0, W, 78]];
    [].forEach.call(site.querySelectorAll(textos), function (el) { var q = el.getBoundingClientRect(); if (q.width) zonas.push([q.left - r.left - 16, q.top - r.top - 16, q.right - r.left + 16, q.bottom - r.top + 16]); });
    liga();
  }
  d.addEventListener('aura-folha', function (e) { if (e.detail && e.detail.el === folha) { visivel = e.detail.vis; liga(); } });
  d.addEventListener('aura-fundo', function (e) { pausado = !!e.detail; liga(); });
  d.addEventListener('aura-leve', liga);
  d.addEventListener('visibilitychange', liga);
  if (mqR.addEventListener) mqR.addEventListener('change', liga);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(site); else addEventListener('resize', fit);
  (window.requestIdleCallback || function (f) { setTimeout(f, 60); })(fit);
})();
