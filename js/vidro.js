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
