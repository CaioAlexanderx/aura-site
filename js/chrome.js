/* =========================================================
   AURA SITE — Shared chrome injection (nav + footer + WA)
   Used by all sub-pages so we don't repeat 200 lines of HTML.

   Fonte única do menu e do rodapé: navHTML e footerHTML abaixo.
   scripts/inject-chrome.py copia os dois para o HTML de cada página
   (buscadores e IAs leem sem rodar JS). Mudou aqui? Rode o script e
   commite os HTML; o teste scripts/tests/chrome-estatico.test.js confere.

   01/12/2026 (funil, aprovado pelo Caio): menu com Segmentos, Planos,
   Sobre, Entrar e o botão "Criar conta grátis"; "Verticais" saiu (o Studio
   virou cartão de segmento na home e o Dojô saiu do site). O botão leva a
   /comecar?de=<página atual>: no HTML o inject-chrome.py troca __PAGINA__
   pelo nome da página ("home" na home); aqui, na injeção de reserva, a troca
   sai do endereço. O rodapé não tem mais "Quero que me chamem" (decisão do Caio, 06/12).
   Revisão do Léo (01/12): no rodapé, o "Criar conta grátis" também leva
   de=<página>, e o WhatsApp (ícone e telefone) leva a mensagem
   "Oi! Vim pela <nome> do site da Aura e queria falar com alguém da equipe.",
   com o <nome> da tabela NOMES_DAS_PAGINAS abaixo (lugar __WHATSAPP__ no
   template). Página fora da tabela: "Oi! Vim pelo site da Aura e queria
   falar com alguém da equipe.". A tabela é a fonte única: o
   inject-chrome.py a lê daqui.
   ========================================================= */
(function() {
  const navHTML = `
<nav class="site-nav" data-cursor="hover">
  <a href="/" class="brand">
    <span class="glyph"></span>
    <span class="brand-name">Aura</span>
  </a>
  <div class="nav-links">
    <a href="/segmentos">Segmentos</a>
    <a href="/whatsapp-para-lojas">WhatsApp</a>
    <a href="/planos">Planos</a>
    <a href="/sobre">Sobre</a>
    <span class="nav-cta-row">
      <a href="https://app.getaura.com.br" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Entrar</a>
      <a href="/comecar?de=__PAGINA__" class="btn btn-primary btn-sm">Criar conta grátis</a>
    </span>
  </div>
  <button class="nav-mobile-toggle" aria-label="Menu"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h14M3 10h14M3 14h14"/></svg></button>
  <div class="nav-mobile-panel">
    <a href="/segmentos">Segmentos</a>
    <a href="/whatsapp-para-lojas">WhatsApp</a>
    <a href="/planos">Planos</a>
    <a href="/sobre">Sobre</a>
    <div class="nav-mobile-ctas">
      <a href="https://app.getaura.com.br" target="_blank" rel="noopener" class="btn btn-ghost btn-lg">Entrar</a>
      <a href="/comecar?de=__PAGINA__" class="btn btn-primary btn-lg">Criar conta grátis</a>
    </div>
  </div>
</nav>`;

  const footerHTML = `
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
          <img src="/assets/brand/logo-aura.svg" alt="Aura" width="38" height="38" loading="lazy" style="width: 38px; height: 38px; border-radius: 50%; box-shadow: 0 6px 18px rgba(124,58,237,0.5);" />
          <span style="font-family: var(--font-heading); font-size: 26px; color: white; letter-spacing: -0.02em;">Aura<span style="color: #a78bfa;">.</span></span>
        </div>
        <p style="font-size: 14px; line-height: 1.6; color: rgba(196,181,253,0.7); max-width: 280px;">Tecnologia para Negócios. Feita no Brasil.</p>
        <p style="font-family: var(--font-heading); font-style: italic; font-size: 17px; line-height: 1.4; color: #fff; max-width: 300px; margin-top: 20px; letter-spacing: -0.01em;">"Aura, a plataforma do empreendedor brasileiro."</p>
        <div style="margin-top: 24px; display: flex; gap: 10px;">
          <a href="https://instagram.com/aura_tecnologia" target="_blank" rel="noopener" aria-label="Instagram" style="width: 36px; height: 36px; padding: 0; border-radius: 10px; background: rgba(124,58,237,0.18); display: grid; place-items: center; color: #c4b5fd;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg></a>
          <a href="https://tiktok.com/@aura_tecnologia" target="_blank" rel="noopener" aria-label="TikTok" style="width: 36px; height: 36px; padding: 0; border-radius: 10px; background: rgba(124,58,237,0.18); display: grid; place-items: center; color: #c4b5fd;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.6 6.7c-1.7-.4-3-1.6-3.6-3.2-.1-.4-.2-.7-.2-1H12v13.4c0 1.6-1.3 2.9-2.9 2.9s-2.9-1.3-2.9-2.9 1.3-2.9 2.9-2.9c.3 0 .6 0 .9.1V8.5c-.3 0-.6-.1-.9-.1-3.7 0-6.7 3-6.7 6.7s3 6.7 6.7 6.7 6.7-3 6.7-6.7V9.5c1.4 1 3 1.6 4.7 1.6V7.3c-.3 0-.6-.2-.9-.6z"/></svg></a>
          <a href="https://wa.me/5511956305269?text=__WHATSAPP__" target="_blank" rel="noopener" aria-label="WhatsApp" style="width: 36px; height: 36px; padding: 0; border-radius: 10px; background: rgba(37,211,102,0.18); display: grid; place-items: center; color: #6ee7a8;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 5L2 22l5.1-1.3c1.4.8 3.1 1.3 4.9 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2z"/></svg></a>
        </div>
      </div>
      <div class="footer-seg">
        <h5>Segmentos</h5>
        <div class="footer-seg-list"><a href="/sistema-para-loja-de-roupas">Loja de roupas</a><a href="/sistema-para-loja-de-material-de-construcao">Material de construção</a><a href="/sistema-para-loja-de-celular">Celular e assistência técnica</a><a href="/sistema-para-loja-de-calcados">Loja de calçados</a><a href="/sistema-para-otica">Ótica</a><a href="/sistema-para-papelaria">Papelaria</a><a href="/sistema-para-loja-de-perfumaria">Perfumaria e cosméticos</a><a href="/sistema-para-loja-de-semijoias">Semijoias e bijuteria</a></div>
        <a href="/segmentos" class="footer-seg-all">Todos os ramos →</a>
      </div>
      <div>
        <h5>Produto</h5>
        <a href="/graficas-e-personalizados">Gráfica e personalizados</a><a href="/whatsapp-para-lojas">WhatsApp</a><a href="/planos">Planos</a><a href="/comparativo">Comparativo</a><a href="/erp-para-pequenas-empresas">ERP para varejo e comércio</a><a href="https://app.getaura.com.br" target="_blank" rel="noopener">Entrar</a><a href="/comecar?de=__PAGINA__">Criar conta grátis</a><a href="/sobre">Sobre a Aura</a><a href="/contato">Fale com a gente</a>
      </div>
      <div>
        <h5>Contato</h5>
        <a href="https://wa.me/5511956305269?text=__WHATSAPP__" target="_blank" rel="noopener">(11) 95630-5269</a><a href="https://instagram.com/aura_tecnologia" target="_blank" rel="noopener">@aura_tecnologia</a>
      </div>
    </div>
    <div class="footer-bottom">
      <div>© 2026 Aura. Tecnologia para Negócios · AURA LTDA, CNPJ 66.088.450/0001-96</div>
      <div class="row" style="gap: 24px;"><a href="/privacidade" style="opacity: 0.6;">Privacidade</a><a href="/dpa" style="opacity: 0.6;">DPA</a></div>
    </div>
  </div>
</footer>`;

  const waHTML = `
<a href="https://wa.me/5511956305269?text=Vim%20pelo%20site%20da%20Aura" target="_blank" rel="noopener" class="wa-float" aria-label="WhatsApp">
  <span class="wa-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/></svg></span>
  <span class="wa-num">(11) 95630-5269</span>
</a>`;

  // Inject into placeholders.
  // 27/10/2026: o menu e o rodapé já vêm escritos no HTML das páginas
  // (scripts/inject-chrome.py grava navHTML e footerHTML entre marcadores
  // <!-- chrome:nav:start --> ... <!-- chrome:nav:end -->). Se a página já
  // tem .site-nav / .site-footer, não injeta de novo: só tira um data-mount
  // que tenha sobrado. A injeção fica de reserva para página sem o bloco.
  // Nome da página para o de= do botão: "/" -> "home"; "/planos" ou "/planos.html" -> "planos".
  const paginaAtual = () => {
    const p = (typeof location !== 'undefined' && location.pathname) || '/';
    const nome = p.replace(/^.*\//, '').replace(/\.html$/, '');
    return !nome || nome === 'index' ? 'home' : nome;
  };
  const pagina = paginaAtual();
  // Nome de cada página na mensagem do WhatsApp do rodapé (padrão do Léo). Uma linha por página.
  const NOMES_DAS_PAGINAS = {
    'home': 'página inicial',
    'aura-ou-gestaoclick': 'página de comparação Aura ou GestãoClick',
    'aura-vs-bling': 'página de comparação Aura vs Bling',
    'aura-vs-kyte': 'página de comparação Aura vs Kyte',
    'aura-vs-nex': 'página de comparação Aura vs Nex',
    'black-friday': 'página da Black Friday',
    'comecar': 'página de criar conta',
    'como-cobrar-fiado': 'página de como cobrar fiado',
    'como-emitir-nfce-mei': 'página de como emitir NFC-e no MEI',
    'reforma-tributaria-para-lojas': 'página da reforma tributária para lojas',
    'comparativo': 'página do comparativo',
    'contato': 'página de contato',
    'suporte': 'página de suporte',
    'emissor-de-nfce': 'página do emissor de NFC-e',
    'erp-para-pequenas-empresas': 'página de ERP para varejo e comércio',
    'frente-de-caixa': 'página de frente de caixa',
    'etiqueta-de-preco-com-codigo-de-barras': 'página de etiqueta de preço',
    'controle-de-estoque-para-loja-pequena': 'página de controle de estoque',
    'melhores-sistemas-para-loja-de-roupas': 'página dos melhores sistemas para loja de roupas',
    'negocio': 'página do Aura Negócio',
    'planos': 'página de planos',
    'produto': 'página do produto',
    'quanto-custa-sistema-para-loja': 'página de quanto custa um sistema para loja',
    'graficas-e-personalizados': 'página de gráfica e personalizados',
    'whatsapp-para-lojas': 'página de WhatsApp para lojas',
    'segmentos': 'página de segmentos',
    'sistema-de-crediario': 'página de crediário',
    'sistema-para-autopecas': 'página de lojas de autopeças',
    'sistema-para-loja-de-calcados': 'página de lojas de calçados',
    'sistema-para-loja-de-celular': 'página de lojas de celular e assistência técnica',
    'sistema-para-loja-de-material-de-construcao': 'página de lojas de material de construção',
    'sistema-para-loja-de-perfumaria': 'página de lojas de perfumaria e cosméticos',
    'sistema-para-loja-de-roupas': 'página de lojas de roupas',
    'sistema-para-loja-de-semijoias': 'página de lojas de semijoias',
    'sistema-para-otica': 'página de óticas',
    'sistema-para-papelaria': 'página de papelarias',
    'sobre': 'página sobre a Aura',
  };
  const mensagemWhatsApp = (p) => NOMES_DAS_PAGINAS[p]
    ? 'Oi! Vim pela ' + NOMES_DAS_PAGINAS[p] + ' do site da Aura e queria falar com alguém da equipe.'
    : 'Oi! Vim pelo site da Aura e queria falar com alguém da equipe.';
  const preenche = (html) => html.split('__PAGINA__').join(pagina).split('__WHATSAPP__').join(encodeURIComponent(mensagemWhatsApp(pagina)));
  const fill = (mountSel, presentSel, html) => {
    const mount = document.querySelector(mountSel);
    if (!mount) return;
    if (presentSel && document.querySelector(presentSel)) mount.remove();
    else mount.outerHTML = html;
  };
  fill('[data-mount="nav"]', '.site-nav', preenche(navHTML));
  fill('[data-mount="footer"]', '.site-footer', preenche(footerHTML));
  fill('[data-mount="wa"]', null, waHTML);
})();
