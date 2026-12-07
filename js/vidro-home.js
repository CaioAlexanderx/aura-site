/* =========================================================
   AURA — linguagem Vidro: o topo da HOME (o hero da home v2).

   - pontos do fundo: agora no js/vidro.js (comum às páginas do funil);
   - guia C: o ponto que orbita acende cada rótulo ao passar;
   - a tela de comando: abre com clique, toque ou Enter no rótulo; é modal;
     Esc e toque fora fecham e o foco volta ao rótulo;
   - o orbe segue o mouse de leve (só mouse, nunca no toque).
   Igual ao script da home v2 (23/11), menos o que era só da revisão
   (botões de tema, "Rever a entrada") e o aceno do "Ver a plataforma",
   que saiu do topo no funil.
   ========================================================= */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  var site = $('#site'), logo = $('#logo');
  if (!site || !logo) return;
  var orb = $('.orb', logo), sats = $$('.sat', logo);
  var nav = $('.site-nav'), main = $('main'), topo = $('#home-topo');
  var mqR = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function parado() { return root.dataset.motion === 'off' || mqR.matches; }
  function pontos(pausa) { d.dispatchEvent(new CustomEvent('aura-fundo', { detail: pausa })); }
  var visivel = true, hudAberto = false;

  /* ---------- guia C: o ponto que orbita acende o rótulo ao passar ---------- */
  var P = 26000, D0 = 4000, A0 = 262, passes = [], tmP = 0;
  function angulos() {
    var lr = logo.getBoundingClientRect(), cx = lr.left + lr.width / 2, cy = lr.top + lr.height / 2;
    passes = sats.map(function (b) { var r = b.getBoundingClientRect(), x = (b.classList.contains('l') ? r.right : r.left) - cx, y = r.top + r.height / 2 - cy; return { el: b, t: (((Math.atan2(x, -y) * 180 / Math.PI - A0) % 360 + 360) % 360) / 360 * P }; });
    agenda();
  }
  function acende(el) { el.classList.add('lit'); setTimeout(function () { el.classList.remove('lit'); }, 900); }
  function agenda() {
    clearTimeout(tmP); if (parado() || !visivel || d.hidden || !passes.length || !orb || !orb.getAnimations) return;
    var an = orb.getAnimations()[0]; if (!an || an.currentTime == null) return;
    var t = an.currentTime - D0, prox = null, esp = 1e9;
    passes.forEach(function (p) { var w = t < 0 ? p.t - t : (((p.t - t) % P) + P) % P; if (w < 60) w += P; if (w < esp) { esp = w; prox = p; } });
    tmP = setTimeout(function () {
      var a2 = orb.getAnimations()[0];
      if (a2 && a2.currentTime != null && visivel && !d.hidden && !parado()) { var f = (((a2.currentTime - D0 - prox.t) % P) + P) % P; if (Math.min(f, P - f) < 700) acende(prox.el); }
      agenda();
    }, esp);
  }

  /* ---------- a tela de comando ---------- */
  var hud = $('#hud'), hp = $('#hudp'), tabs = $$('.tab', hp), slides = $$('.slide', hp), gatilho = null;
  var T = {
    caixa: ['Caixa', 'Venda em poucos toques: busque ou bipe, escolha a variante e divida o pagamento.'],
    nfce: ['Nota fiscal', 'Emite a NFC-e direto do Caixa.'],
    estoque: ['Estoque', 'Quanto vale o seu estoque e o que precisa repor, logo de cara.'],
    crediario: ['Crediário', 'O fiado numa tela: quanto está em aberto, quem atrasou e a cobrança pelo WhatsApp.']
  };
  function mostra(k) {
    tabs.forEach(function (t) { var on = t.dataset.k === k; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    slides.forEach(function (s) { s.classList.toggle('on', s.dataset.k === k); });
    $('#hudt').textContent = T[k][0]; $('#hudd').textContent = T[k][1]; $('#hudscreen').setAttribute('aria-labelledby', 'tab-' + k);
    sats.forEach(function (b) { b.setAttribute('aria-expanded', hudAberto && b.dataset.k === k ? 'true' : 'false'); });
  }
  function abre(k, de) {
    gatilho = de; hudAberto = true; mostra(k);
    var r = de.getBoundingClientRect(); hp.style.transformOrigin = (r.left + r.width / 2 - hp.offsetLeft) + 'px ' + (r.top + r.height / 2 - hp.offsetTop) + 'px';
    hud.classList.add('open'); hud.setAttribute('aria-hidden', 'false'); if (main) main.inert = true; if (nav) nav.inert = true; pontos(true);
    var t = $('.tab[aria-selected="true"]', hp); if (t) t.focus({ preventScroll: true });
  }
  function fecha() {
    if (!hudAberto) return; hudAberto = false; hud.classList.remove('open'); hud.setAttribute('aria-hidden', 'true'); if (main) main.inert = false; if (nav) nav.inert = false;
    sats.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); pontos(false); if (gatilho) gatilho.focus({ preventScroll: true });
  }
  if (hud && hp) {
    sats.forEach(function (b) { b.addEventListener('click', function () { abre(b.dataset.k, b); }); });
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { mostra(t.dataset.k); });
      t.addEventListener('keydown', function (e) { var n = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0); if (!n) return; e.preventDefault(); var o = tabs[(i + n + tabs.length) % tabs.length]; mostra(o.dataset.k); o.focus(); });
    });
    $('#hudbd').addEventListener('click', fecha); $('#hudx').addEventListener('click', fecha);
    d.addEventListener('keydown', function (e) {
      if (!hudAberto) return;
      if (e.key === 'Escape') { e.preventDefault(); fecha(); return; }
      if (e.key === 'Tab') { var f = [$('.tab[aria-selected="true"]', hp), $('#hudx')], i = f.indexOf(d.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
  }

  /* ---------- liga e desliga com a folha, a aba, o movimento e o modo leve ---------- */
  d.addEventListener('aura-folha', function (e) { if (e.detail && e.detail.el === topo) { visivel = e.detail.vis; agenda(); } });
  d.addEventListener('visibilitychange', agenda);
  if (mqR.addEventListener) mqR.addEventListener('change', agenda);
  site.addEventListener('pointermove', function (e) {
    if (parado() || e.pointerType !== 'mouse') return;
    var r = site.getBoundingClientRect();
    logo.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    logo.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  if (window.ResizeObserver) new ResizeObserver(function () { angulos(); }).observe(site); else addEventListener('resize', angulos);
  (window.requestIdleCallback || function (f) { setTimeout(f, 60); })(angulos);
})();
