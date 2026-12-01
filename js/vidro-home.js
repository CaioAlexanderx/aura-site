/* =========================================================
   AURA — linguagem Vidro: o topo da HOME (o hero da home v2).

   - pontos do fundo: a grade é CSS; o canvas só desenha os poucos pontos
     acesos (parado com movimento reduzido ou no modo leve);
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
  var site = $('#site'), logo = $('#logo'), cv = $('#dots');
  if (!site || !logo || !cv || !cv.getContext) return;
  var ctx = cv.getContext('2d'), orb = $('.orb', logo), sats = $$('.sat', logo);
  var nav = $('.site-nav'), main = $('main'), topo = $('#home-topo');
  var mqR = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function parado() { return root.dataset.motion === 'off' || mqR.matches; }
  function leve() { return root.dataset.lite === '1'; }
  var visivel = true, hudAberto = false;

  /* ---------- pontos do fundo ---------- */
  var W = 0, H = 0, sp = 30, sparks = [], raf = 0, lastT = 0, acc = 0, zonas = [], seed = 7;
  function det() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function forca(x, y) { var a = (x - W * 0.5) / (W * 0.62), b = (y - H * 0.34) / (H * 0.58), u = Math.sqrt(a * a + b * b); return u < 0.48 ? 1 - 0.45 * u / 0.48 : (u < 0.8 ? 0.55 * (1 - (u - 0.48) / 0.32) : 0); }
  function livre(x, y) { for (var i = 0; i < zonas.length; i++) { var z = zonas[i]; if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) return false; } return true; }
  function sorteia(rnd) {
    var cols = Math.floor(W / sp / 2), rows = Math.floor(H / sp);
    for (var n = 0; n < 10; n++) { var x = W / 2 + (Math.floor(rnd() * (2 * cols + 1)) - cols) * sp, y = sp / 2 + Math.floor(rnd() * rows) * sp, f = forca(x, y); if (f > 0.1 && livre(x, y)) return { x: x, y: y, f: f }; }
    return null;
  }
  function ponto(s, e) {
    ctx.clearRect(s.x - 9, s.y - 9, 18, 18); if (e <= 0) return; var a = e * s.f;
    ctx.fillStyle = 'rgba(167,139,250,' + (0.12 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(' + Math.round(167 + 63 * e) + ',' + Math.round(139 + 85 * e) + ',' + Math.round(250 + 5 * e) + ',' + (0.2 + 0.75 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 0.9 + 1.2 * e, 0, 6.2832); ctx.fill();
  }
  function fixo() { ctx.clearRect(0, 0, W, H); seed = 7; var n = Math.round(W * H / (sp * sp) * 0.006); for (var i = 0; i < n; i++) { var s = sorteia(det); if (s) ponto(s, 0.3 + det() * 0.5); } }
  function fit() {
    var r = site.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
    sp = parseFloat(getComputedStyle($('.bg', site)).getPropertyValue('--sp')) || 30;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sparks.length = 0;
    var q = $('.slab', site).getBoundingClientRect(); zonas = [[q.left - r.left - 24, q.top - r.top - 24, q.right - r.left + 24, q.bottom - r.top + 24], [0, 0, W, 78]];
    liga(); angulos();
  }
  function rodando() { return visivel && !d.hidden && !parado() && !leve() && !hudAberto; }
  function loop(now) {
    raf = 0; if (!rodando()) return;
    if (now - lastT > 33) {
      var dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
      acc += W * H / (sp * sp) * 0.011 / 2.5 * dt;
      while (acc >= 1) { acc -= 1; var s = sorteia(Math.random); if (s) { s.t0 = now; s.dur = 1800 + Math.random() * 1600; sparks.push(s); } }
      for (var k = sparks.length - 1; k >= 0; k--) { var p = (now - sparks[k].t0) / sparks[k].dur; if (p >= 1) { ponto(sparks[k], 0); sparks.splice(k, 1); } else { var e = Math.sin(Math.PI * p); ponto(sparks[k], e * e); } }
    }
    raf = requestAnimationFrame(loop);
  }
  function liga() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; } if (!W) return;
    if (parado() || leve()) { sparks.length = 0; fixo(); return; }
    if (rodando()) { if (!sparks.length) ctx.clearRect(0, 0, W, H); lastT = performance.now(); raf = requestAnimationFrame(loop); }
  }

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
    estoque: ['Estoque', 'Grade com a foto de cada produto, para ver o que está acabando num olhar.'],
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
    hud.classList.add('open'); hud.setAttribute('aria-hidden', 'false'); if (main) main.inert = true; if (nav) nav.inert = true; liga();
    var t = $('.tab[aria-selected="true"]', hp); if (t) t.focus({ preventScroll: true });
  }
  function fecha() {
    if (!hudAberto) return; hudAberto = false; hud.classList.remove('open'); hud.setAttribute('aria-hidden', 'true'); if (main) main.inert = false; if (nav) nav.inert = false;
    sats.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); liga(); if (gatilho) gatilho.focus({ preventScroll: true });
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
  d.addEventListener('aura-folha', function (e) { if (e.detail && e.detail.el === topo) { visivel = e.detail.vis; liga(); agenda(); } });
  d.addEventListener('aura-leve', liga);
  d.addEventListener('visibilitychange', function () { liga(); agenda(); });
  if (mqR.addEventListener) mqR.addEventListener('change', function () { liga(); agenda(); });
  site.addEventListener('pointermove', function (e) {
    if (parado() || e.pointerType !== 'mouse') return;
    var r = site.getBoundingClientRect();
    logo.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    logo.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  if (window.ResizeObserver) new ResizeObserver(function () { fit(); }).observe(site); else addEventListener('resize', fit);
  (window.requestIdleCallback || function (f) { setTimeout(f, 60); })(fit);
})();
