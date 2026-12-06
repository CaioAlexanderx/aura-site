/* =========================================================
   AURA — página de planos (linguagem Vidro). Carrega depois do js/vidro.js.
   - chave Anual | Mensal (só muda o que a pessoa lê; não vai para o cadastro);
   - faixa dos dois planos no celular;
   - botão fixo no celular;
   - tabela: grupos que abrem e fecham no celular e "Mostrar só o que muda".
   Sem JS a página fica inteira: preço anual, os dois cartões e a tabela aberta.
   ========================================================= */
(function () {
  'use strict';
  var d = document, body = d.body;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }

  /* ---------- Anual | Mensal ---------- */
  var ciclos = $$('[data-ciclo-btn]');
  ciclos.forEach(function (b) {
    b.addEventListener('click', function () {
      var c = b.getAttribute('data-ciclo-btn');
      body.setAttribute('data-ciclo', c);
      ciclos.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });

  /* ---------- celular: qual cartão aparece ---------- */
  var cartoes = $('.cartoes'), meias = $$('[data-ver]');
  function mostra(id) {
    if (!cartoes) return;
    cartoes.setAttribute('data-mostra', id);
    meias.forEach(function (m) { m.setAttribute('aria-pressed', m.getAttribute('data-ver') === id ? 'true' : 'false'); });
  }
  meias.forEach(function (m) { m.addEventListener('click', function () { mostra(m.getAttribute('data-ver')); }); });
  function peloEndereco() { var h = location.hash.slice(1); if (h === 'essencial' || h === 'negocio') mostra(h); }
  addEventListener('hashchange', peloEndereco);
  peloEndereco();

  /* ---------- botão fixo: visível quando nenhum botão da página está na tela; some no fecho ---------- */
  var fixo = $('#fixo-planos'), acao = $('#acao'), meio = $('.teste-fim .btn1'), fecho = $('#fecho');
  if (fixo && acao && fecho && 'IntersectionObserver' in window) {
    var noTopo = true, noMeio = false, chegou = false;
    var poe = function () { fixo.classList.toggle('on', !noTopo && !noMeio && !chegou); };
    new IntersectionObserver(function (es) { es.forEach(function (e) { noTopo = e.isIntersecting; }); poe(); }, { rootMargin: '0px 0px -64px 0px' }).observe(acao);
    if (meio) new IntersectionObserver(function (es) { es.forEach(function (e) { noMeio = e.isIntersecting; }); poe(); }).observe(meio);
    new IntersectionObserver(function (es) { es.forEach(function (e) { chegou = e.isIntersecting || e.boundingClientRect.top < 0; }); poe(); }).observe(fecho);
  }

  /* ---------- tabela ---------- */
  var comp = $('.comparativo'), grupos = $$('.grupo'), chave = $('.so-muda');
  var abertosNoCelular = ['nota', 'clientes', 'equipe'];
  var estreita = window.matchMedia ? window.matchMedia('(max-width:700px)') : { matches: false };
  function arruma() {
    grupos.forEach(function (g) { g.open = !estreita.matches || abertosNoCelular.indexOf(g.getAttribute('data-grupo')) > -1; });
  }
  arruma();
  if (estreita.addEventListener) estreita.addEventListener('change', function () { arruma(); if (chave && chave.getAttribute('aria-checked') === 'true') abreDiferentes(); });
  grupos.forEach(function (g) {
    var s = $('summary', g);
    /* no computador a tabela fica sempre aberta */
    function trava() { if (estreita.matches) s.removeAttribute('tabindex'); else s.setAttribute('tabindex', '-1'); }
    s.addEventListener('click', function (e) { if (!estreita.matches) e.preventDefault(); });
    trava();
    if (estreita.addEventListener) estreita.addEventListener('change', trava);
  });
  var antes = null;
  function abreDiferentes() { grupos.forEach(function (g) { if (!g.classList.contains('so-iguais')) g.open = true; }); }
  if (chave && comp) {
    chave.addEventListener('click', function () {
      var liga = chave.getAttribute('aria-checked') !== 'true';
      chave.setAttribute('aria-checked', liga ? 'true' : 'false');
      comp.classList.toggle('so-diferencas', liga);
      if (liga) { antes = grupos.map(function (g) { return g.open; }); abreDiferentes(); }
      else if (antes) { grupos.forEach(function (g, i) { g.open = antes[i]; }); }
    });
  }
})();
