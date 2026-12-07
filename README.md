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

## Desenho de funil (dezembro de 2026)

A home, as páginas de segmento, de função, de comparação, os guias, `/planos`, `/comecar`, `/sobre` e `/contato` usam a linguagem Vidro. Ficam com o desenho anterior: `privacidade`, `termos`, `dpa`, `black-friday` e `dojo`. Base em `css/vidro.css` (com o menu e o rodapé do `js/chrome.js`), um `css/vidro-<família>.css` por família, comportamento em `js/vidro.js` e telas do sistema em `assets/capturas/` (conta de demonstração, 1x e 2x). Os caminhos de CSS e JS são relativos.

**Para trocar um texto:** o HTML é a fonte. Cada bloco tem `id` e `data-bloco`, e cada título, parágrafo e botão tem `data-texto`. Depois:

1. `python scripts/inject-jsonld.py` (o JSON-LD acompanha a página);
2. nas páginas com texto travado em `scripts/tests/texto-aprovado/`, regrave o arquivo da página:
   `node -e "const P=require('./scripts/port-texto.js');const n=process.argv[1];require('fs').writeFileSync('scripts/tests/texto-aprovado/'+n+'.json',JSON.stringify(P.paraBase(n+'.html',P.extrairArquivo(n+'.html')),null,1)+String.fromCharCode(10))" <nome-sem-.html>`
3. `node --test scripts/tests/*.test.js`.

No texto visível, escreva `R$&nbsp;89`, para o número não cair na linha de baixo. Nas tabelas, `data-r` repete o nome da coluna (é o rótulo no celular). Os números da Aura vêm só de `data/numeros.json` (`python scripts/inject-numeros.py`; o teste falha com a posição mais velha que 40 dias).

O botão principal "Criar conta grátis" leva a `/comecar?de=<página>` (nas de segmento, com `ramo=`) e cada link de WhatsApp leva a origem no texto da mensagem. No `js/chrome.js`, `__PAGINA__` é trocado pelo `inject-chrome.py` com o nome do arquivo.

O teste de port (`scripts/tests/port-texto.test.js`) compara as páginas fora da lista `REDESENHADAS` com a base em `scripts/tests/port-base/`.
