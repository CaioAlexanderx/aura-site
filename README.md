# aura-site

Site institucional da Aura (getaura.com.br): HTML estático servido por um Worker da Cloudflare (`src/worker.js`, assets na raiz). O deploy é o Workers Builds no push da `main`.

## Publicar uma página nova

1. Crie o `.html` na raiz e adicione a URL limpa ao `sitemap.xml` (e um redirect `.html` para URL limpa em `_redirects`, como as outras). O `<lastmod>` não precisa de cuidado: no deploy, `scripts/sitemap-lastmod.js --build` (o `build` do `wrangler.jsonc`) troca cada um pela data, em Brasília, do último commit do `.html` da URL, e nunca volta uma data. `node scripts/sitemap-lastmod.js` mostra o que mudaria; `--write` grava no checkout.
2. Gere o JSON-LD: `python scripts/inject-jsonld.py` (passa por todas as páginas, mas só grava as que mudaram de conteúdo; na `main` sem mudança ele não altera nenhum arquivo). `python scripts/inject-jsonld.py --check` confere sem gravar e sai com erro se a fonte do script (planos, preços, recursos) ficou para trás do HTML: nesse caso corrija o script, não o HTML.
3. Menu e rodapé: ponha `<div data-mount="nav"></div>` no começo do `<body>` e `<div data-mount="footer"></div>` no fim (como as outras páginas) e rode `python scripts/inject-chrome.py`. O script grava o menu e o rodapé do `js/chrome.js` no HTML, entre marcadores `<!-- chrome:nav:start -->` / `<!-- chrome:nav:end -->`, para buscadores e IAs lerem sem rodar JS. Para mudar o menu ou o rodapé, edite `js/chrome.js` e rode o script de novo (`--check` confere sem gravar).
4. Se a página entra no resumo para IAs, acrescente a linha em `llms.txt`.
5. Abra o PR e mergeie. Espere o deploy chegar em produção.
6. Avise os buscadores (IndexNow) **depois do deploy**, com o checkout na `main` atualizada:

```
node scripts/indexnow.js --dry-run     # mostra o que enviaria, sem enviar
node scripts/indexnow.js               # envia as URLs do sitemap que mudaram no último commit (mais o /llms.txt)
node scripts/indexnow.js /planos       # ou só as URLs que você passar (caminho ou URL completa)
node scripts/indexnow.js --all         # todas as URLs do sitemap
```

Sem dependência (Node 18+). O script confere que a chave está no ar antes de enviar; se não estiver, o deploy ainda não chegou. O modo padrão olha o último commit (`git diff HEAD~1 HEAD`), então rode logo depois do merge de um PR (a `main` usa squash, um commit por PR). A chave é o arquivo `<32 hex>.txt` da raiz, pública por desenho: o Bing a lê para validar o dono do site. O Google não usa IndexNow; para ele vale o `sitemap.xml` e o Search Console. A versão em Python (`scripts/indexnow.py`) faz o mesmo sem o modo "último commit".

## Testes

Não há suíte de framework; os testes de fumaça rodam com Node puro:

```
node scripts/tests/indexnow.test.js
node scripts/tests/promessas-sem-lastro.test.js   # site sem TEF, multi-gateway, lotes/validade nem balanço de estoque (roda também no CI)
node scripts/tests/skin-2026.test.js              # pele 2026 dormente: escopo em [data-skin="2026"], fontes locais, demo fora dos índices
node scripts/tests/chrome-estatico.test.js        # menu e rodapé no HTML bruto de toda página pública; inject-chrome.py idempotente
node scripts/tests/faixa-bf.test.js               # faixa da Black Friday (home e /planos): textos, janela 02/11–30/11 em Brasília, fechar
node scripts/tests/black-friday.test.js           # página /black-friday: textos aprovados, FAQ = JSON-LD, links com UTM, encerramento em 01/12, sitemap
node scripts/tests/sitemap-lastmod.test.js        # lastmod pela data do último commit da página: só para a frente, data de Brasília, build do wrangler
node scripts/tests/funil-2026.test.js             # home e páginas de segmento no desenho de funil: blocos, data-texto, botões, WhatsApp, preço = plans-data.js, FAQ = JSON-LD
```

Todos de uma vez: `node --test scripts/tests/*.test.js`.

## Pele 2026 (fase 2, em construção)

`css/skin-2026.css` só vale para a página com `data-skin="2026"` (no `<html>`); hoje nenhuma página pública a carrega. Fontes em `assets/fonts/` (woff2 do Fontsource, licença OFL ao lado), logo em `assets/brand/`. Demonstração interna, fora do sitemap e com noindex: `/_skin-2026-demo`. Arquivos `_*.html` são páginas internas de revisão: o `inject-jsonld.py` e o teste de origem os pulam. O menu e o rodapé usam a mesma marcação nas duas peles (`.site-nav`, `.site-footer`); sob `data-skin="2026"` o `skin-2026.css` os redesenha no molde (logo PNG a 28 px, cortes em 900, 860 e 700 px, frase do rodapé em Instrument Serif itálico). O `inject-chrome.py` grava o menu e o rodapé também na demo.

## Desenho de funil (01/12/2026, prévia local)

A home (`index.html`) e a página piloto `/sistema-para-loja-de-roupas` estão na linguagem Vidro (home v2 e molde de segmento aprovados), na estrutura de funil do Léo: botão principal "Criar conta grátis" para `/comecar?ramo=<seg>&de=<página>` (na home, `de=home`) e WhatsApp com a origem no texto da mensagem. Desenho em `css/vidro.css` (base, menu e rodapé do `js/chrome.js` redesenhados), `css/vidro-home.css` e `css/vidro-segmento.css`; comportamento em `js/vidro.js` e `js/vidro-home.js`; capturas em `assets/capturas/`. Caminhos relativos, para a prévia abrir fora do domínio.

Cada bloco tem `id` e `data-bloco` (`home-topo`, `roupas-1-topo`...) e cada título, parágrafo e botão tem `data-texto`, para o Léo achar e trocar o texto. As faixas "Texto provisório" vêm só do `css/previa.css` (atributos `data-provisorio` e `data-provisorio-trecho`): tirar o `<link>` dele das duas páginas apaga as faixas. As duas páginas saem da comparação de texto do teste de port (lista `REDESENHADAS` em `scripts/tests/port-texto.test.js`); as outras continuam travadas.

05/12: as outras 7 páginas de segmento (perfumaria, semijoias, ótica, material de construção, celular, papelaria e autopeças) entraram no mesmo molde, com os textos finais do Léo; só o bloco 2 espera a captura, com o espaço reservado marcado como provisório (`data-tela-em-captura`, arquivos `assets/capturas/<segmento>-tela[-cel]-{1x,2x}.webp`).

Pacote do piloto (01/12, aprovado pelo Caio): textos finais nas duas páginas, bloco 5 de roupas virou "Quanto custa" (Essencial e Negócio lado a lado), e o menu das 31 páginas ficou Segmentos · Planos · Sobre · Entrar · "Criar conta grátis" (o botão leva a `/comecar?de=<página>`: no `js/chrome.js` o lugar é `__PAGINA__`, que o `inject-chrome.py` troca pelo nome do arquivo, "home" na index). "Verticais" saiu do menu; "Quero que me chamem" no rodapé leva a `/contato`. O teste de port deixa o menu e o rodapé gravados pelo `inject-chrome.py` fora da base (mudar o menu não mexe na base) e prova que a regravação de 01/12 só tirou o menu e o rodapé.
