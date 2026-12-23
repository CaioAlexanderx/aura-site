// Teste de port (fase 3): o visual muda, o conteúdo fica. Sem dependência e sem rede.
//   node scripts/tests/port-texto.test.js
//
// Para cada página pública, o texto visível em ordem, os href, a meta
// (title, description, canonical, og:*), o JSON-LD e os alt das imagens têm
// que ser iguais à base em scripts/tests/port-base/<slug>.json (gravada a
// partir do origin/main fb19750, 30/11/2026).
//
// Port não muda texto; PR de conteúdo atualiza a base:
//   node scripts/port-texto.js --atualizar-base <página>
//
// Exceção explícita: as páginas REDESENHADAS (lista abaixo) mudam de estrutura
// de propósito (desenho de funil do Léo, aprovado pelo Caio em 01/12/2026) e
// saem da comparação de texto. O texto delas é provisório até o Léo trocar; a
// base gravada fica como registro de como eram. As outras continuam travadas.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../port-texto.js');

const ROOT = path.join(__dirname, '..', '..');

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log('ok   - ' + nome); }
  catch (e) { falhas++; console.log('FAIL - ' + nome + '\n       ' + String(e.message).replace(/\n/g, '\n       ')); }
}

// ───────────── extrator ─────────────
teste('extrator: texto em ordem, espaço normalizado, linha colada e bloco separado', () => {
  const r = P.extrair('<html><head><title> A  &amp; B </title></head><body><h2>Veja a <em>Aura</em> funcionando, não uma ilustração<span class="pf">.</span></h2><p>um</p><p>dois&nbsp;três</p><ul><li>a</li><li>b</li></ul></body></html>');
  assert.equal(r.meta.title, 'A & B');
  assert.equal(r.texto, 'Veja a Aura funcionando, não uma ilustração. um dois três a b');
});

teste('extrator: script, style e template ficam de fora; hidden e aria-hidden contam', () => {
  const r = P.extrair('<body><script>var x = "não";</script><style>p{}</style><template><p>molde</p></template><p hidden>escondido</p><span aria-hidden="true">enfeite</span></body>');
  assert.equal(r.texto, 'escondido enfeite');
});

teste('extrator: href de <a>, alt de <img> (vazio conta), meta og e canonical, JSON-LD como JSON', () => {
  const r = P.extrair('<head><meta name="description" content="d"><meta property="og:title" content="t"><link rel="canonical" href="https://x/"><link rel="stylesheet" href="a.css"><script type="application/ld+json">{"@type":"Thing","name":"A"}</script></head><body><a href="/planos">P</a><img src="a.png" alt=""><img src="b.png" alt="Tela &amp; caixa"></body>');
  assert.deepEqual(r.hrefs, ['/planos']);
  assert.deepEqual(r.alts, ['', 'Tela & caixa']);
  assert.deepEqual(r.meta, { description: 'd', 'og:title': 't', canonical: 'https://x/' });
  assert.deepEqual(r.jsonld, [{ '@type': 'Thing', name: 'A' }]);
});

teste('extrator: data-port-extra sai da extração e é listado à parte', () => {
  const r = P.extrair('<body><p>antes</p><span data-port-extra>Conta de demonstração</span><p>depois</p></body>');
  assert.equal(r.texto, 'antes depois');
  assert.deepEqual(r.extras, [{ texto: 'Conta de demonstração', proibido: false }]);
});

teste('comparação: palavra trocada, link e alt diferentes e extra fora da lista falham', () => {
  const base = P.paraBase('x.html', P.extrair('<body><p>Teste 7 dias grátis</p><a href="/comecar">ir</a><img alt="A"></body>'));
  const igual = P.comparar(base, P.extrair('<body><div><p>Teste 7 <b>dias</b> grátis</p></div><a href="/comecar">ir</a><img alt="A"><i data-port-extra>Conta de demonstração</i></body>'));
  assert.deepEqual(igual.problemas, []);
  const outro = P.comparar(base, P.extrair('<body><p>Teste 14 dias grátis</p><a href="/comecar?de=home">ir</a><img alt="B"><i data-port-extra>Novo selo</i></body>'));
  assert.equal(outro.palavras, 2);
  assert.ok(outro.problemas.some((p) => p.startsWith('texto:')));
  assert.ok(outro.problemas.some((p) => p.startsWith('href[0]')));
  assert.ok(outro.problemas.some((p) => p.startsWith('alt[0]')));
  assert.ok(outro.problemas.some((p) => p.includes('fora da lista')));
  const comLink = P.comparar(base, P.extrair('<body><p>Teste 7 dias grátis</p><a href="/comecar">ir</a><img alt="A"><span data-port-extra>Conta de demonstração<a href="/x">x</a></span></body>'));
  assert.ok(comLink.problemas.some((p) => p.includes('link ou imagem')));
});

teste('lista de acréscimos permitidos é curta e explícita', () => {
  assert.deepEqual(P.EXTRAS, ['Conta de demonstração']);
});

// ───────────── as páginas ─────────────
const PAGINAS = P.paginasPublicas();
// Redesenhadas no desenho de funil (01/12/2026): fora da comparação de texto.
const REDESENHADAS = [
  'index.html', 'sistema-para-loja-de-roupas.html', 'sistema-para-loja-de-calcados.html',
  // 05/12/2026: as outras 7 de segmento, no mesmo molde
  'sistema-para-loja-de-perfumaria.html', 'sistema-para-loja-de-semijoias.html', 'sistema-para-otica.html',
  'sistema-para-loja-de-material-de-construcao.html', 'sistema-para-loja-de-celular.html', 'sistema-para-papelaria.html',
  'sistema-para-autopecas.html',
  // 05/12/2026: /planos, com o plano e os textos do Léo aprovados pelo Caio
  'planos.html',
  // 06/12/2026: /comecar, só o visual (campos, passos e js/comecar.js iguais); ganhou o nome "Aura." e a bolha do WhatsApp
  'comecar.html',
  // 06/12/2026: /sobre, visual novo e texto novo do Léo (travado em scripts/tests/texto-aprovado/sobre.json, não na base do main)
  'sobre.html',
  // 06/12/2026: /contato, só o visual (texto de hoje; o Léo reescreve depois); ganhou o nome "Aura."; o js/lead-capture.js e o bloco [data-wa-lead] são os de antes
  'contato.html',
  // 07/12/2026: /sistema-de-crediario, layout novo e texto final do Léo (travado em texto-aprovado/sistema-de-crediario.json)
  'sistema-de-crediario.html',
  // 07/12/2026: página nova (substitui /studio), texto do Léo travado em texto-aprovado/graficas-e-personalizados.json
  'graficas-e-personalizados.html',
  // 07/12/2026: página nova, texto do Léo travado em texto-aprovado/whatsapp-para-lojas.json
  'whatsapp-para-lojas.html',
  // 07/12/2026: /segmentos, índice dos ramos com o texto dos cartões da home (travado em texto-aprovado/segmentos.json)
  'segmentos.html',
  // 07/12/2026: /frente-de-caixa e /emissor-de-nfce, no molde aprovado (texto do Léo travado em texto-aprovado/)
  'frente-de-caixa.html', 'emissor-de-nfce.html',
  // 07/12/2026: /aura-vs-nex, modelo das comparações (texto do Léo travado em texto-aprovado/)
  'aura-vs-nex.html',
  // 07/12/2026: as outras comparações, o índice e o guia, no modelo aprovado
  'aura-vs-bling.html', 'aura-vs-kyte.html', 'aura-ou-gestaoclick.html', 'comparativo.html', 'melhores-sistemas-para-loja-de-roupas.html',
  // 07/12/2026: os quatro guias (texto do Léo travado em texto-aprovado/)
  'quanto-custa-sistema-para-loja.html', 'como-emitir-nfce-mei.html', 'como-cobrar-fiado.html', 'erp-para-pequenas-empresas.html',
  // 19/12/2026: guia da reforma tributária (texto do Léo, parte fiscal revisada pela Célia, travado em texto-aprovado/)
  'reforma-tributaria-para-lojas.html',
  // 22/12/2026: páginas novas de função (texto travado em texto-aprovado/)
  'etiqueta-de-preco-com-codigo-de-barras.html', 'controle-de-estoque-para-loja-pequena.html',
];
const FUNCOES_NOVAS = ['etiqueta-de-preco-com-codigo-de-barras.html', 'controle-de-estoque-para-loja-pequena.html'];
const GUIAS = ['quanto-custa-sistema-para-loja.html', 'como-emitir-nfce-mei.html', 'como-cobrar-fiado.html', 'erp-para-pequenas-empresas.html', 'reforma-tributaria-para-lojas.html'];

// A família comparação: texto travado, sem tela do produto, e a Aura sem ponto fraco em destaque.
const COMPARACAO = ['aura-vs-nex.html', 'aura-vs-bling.html', 'aura-vs-kyte.html', 'aura-ou-gestaoclick.html', 'comparativo.html', 'melhores-sistemas-para-loja-de-roupas.html'];

teste('lista de páginas redesenhadas é curta, explícita e só tem páginas que existem', () => {
  assert.equal(REDESENHADAS.length, 33);
  assert.equal(new Set(REDESENHADAS).size, 33);
  for (const f of REDESENHADAS) assert.ok(FUNCOES_NOVAS.includes(f) || COMPARACAO.includes(f) || GUIAS.includes(f) || f === 'index.html' || f === 'planos.html' || f === 'comecar.html' || f === 'sobre.html' || f === 'contato.html' || f === 'sistema-de-crediario.html' || f === 'graficas-e-personalizados.html' || f === 'whatsapp-para-lojas.html' || f === 'segmentos.html' || f === 'frente-de-caixa.html' || f === 'emissor-de-nfce.html' || f === 'aura-vs-nex.html' || f.startsWith('sistema-para-'), f);
  for (const f of REDESENHADAS) assert.ok(PAGINAS.includes(f), f);
});

teste('39 páginas públicas, todas com base gravada (e nenhuma base sobrando)', () => {
  assert.equal(PAGINAS.length, 39, PAGINAS.join(', '));
  for (const f of PAGINAS) assert.ok(fs.existsSync(P.caminhoBase(f)), 'sem base: ' + f);
  const bases = fs.readdirSync(P.BASE_DIR).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '.html')).sort();
  assert.deepEqual(bases, PAGINAS);
});

teste('as páginas internas e as da festa ficam fora', () => {
  for (const f of ['_skin-2026-demo.html', '_blocos-2026.html', 'Casamento-caio-e-lorena.html', 'forca-combate.html', 'lista-gotica.html']) {
    assert.ok(!PAGINAS.includes(f), f);
  }
});

let palavras = 0;
for (const f of PAGINAS.filter((x) => !REDESENHADAS.includes(x))) {
  teste(`${f}: texto, links, meta, JSON-LD e alt iguais à base`, () => {
    const r = P.comparar(P.lerBase(f), P.extrairArquivo(f));
    palavras += r.palavras;
    assert.deepEqual(r.problemas, [], 'port não muda texto; PR de conteúdo atualiza a base (node scripts/port-texto.js --atualizar-base ' + f + ')');
  });
}

// O /comecar entrou no desenho novo só no visual (06/12/2026): o texto, os links, a meta e o JSON-LD
// seguem a base do main. As duas únicas diferenças: o nome "Aura" ao lado do orbe e a bolha do
// WhatsApp (antes injetada pelo js/chrome.js, agora no HTML).
// Exceções declaradas do /comecar (Léo, 06/12, por decisão do Caio e regra de voz):
// o ramo "Personalizados" vira "Gráfica e personalizados" e o título perde o travessão.
// A base continua a do main; as trocas são aplicadas nela aqui, uma a uma.
const EXCECOES_COMECAR = [
  ['Começar grátis · Aura — 15 dias do Negócio, sem cartão.', 'Começar grátis · Aura. 15 dias do Negócio, sem cartão.'],
  ['Começar grátis · Aura — 15 dias do plano Negócio', 'Começar grátis · Aura, 15 dias do plano Negócio'],
  ['Personalizados', 'Gráfica e personalizados'],
];
teste('comecar.html: só o nome "Aura", a bolha do WhatsApp e as exceções declaradas diferem da base do main', () => {
  const base = P.lerBase('comecar.html');
  let txt = JSON.stringify({ meta: base.meta, jsonld: base.jsonld, texto: base.texto });
  for (const [de, para] of EXCECOES_COMECAR) {
    assert.ok(txt.includes(JSON.stringify(de).slice(1, -1)), 'a base não tem: ' + de);
    txt = txt.split(JSON.stringify(de).slice(1, -1)).join(JSON.stringify(para).slice(1, -1));
  }
  const r = P.comparar({ ...base, ...JSON.parse(txt) }, P.extrairArquivo('comecar.html'));
  const problemas = r.problemas.filter((p) => !/entrou "Aura"/.test(p) && !/^href\[\d+\]: era undefined, está "https:\/\/wa\.me\/5511956305269\?text=Oi!%20Vim%20pela%20p%C3%A1gina%20de%20criar%20conta/.test(p));
  assert.deepEqual(problemas, []);
  assert.ok(r.palavras <= 1, 'palavras diferentes: ' + r.palavras);
});

// /sobre (06/12/2026): o visual é novo e o texto foi reescrito pelo Léo (texto final, conferido contra os
// fatos do produto). A base do main não vale mais para ela; vale o texto aprovado em
// scripts/tests/texto-aprovado/sobre.json (título, descrição, JSON-LD, texto, links e alts). Mudar uma
// frase da /sobre exige regravar o arquivo e é decisão de conteúdo, do Léo. Para regravar, na raiz do site:
//   node -e "const P=require('./scripts/port-texto.js');require('fs').writeFileSync('scripts/tests/texto-aprovado/sobre.json',JSON.stringify(P.paraBase('sobre.html',P.extrairArquivo('sobre.html')),null,1)+String.fromCharCode(10))"
// A lista de exceções é vazia: o nome "Aura" do topo e a bolha do WhatsApp já estão no texto aprovado.
teste('sobre.html: texto, links, título, descrição e JSON-LD iguais ao texto aprovado', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/sobre.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('sobre.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
});

teste('sobre.html: nada da história antiga (três produtos, Studio, Dojô, verticais, multas) no texto, na meta ou no JSON-LD', () => {
  const html = fs.readFileSync(path.join(ROOT, 'sobre.html'), 'utf8');
  const sem = html.replace(/<!-- chrome:(nav|footer):start[\s\S]*?<!-- chrome:\1:end -->/g, '');
  for (const proibido of [/três produtos/i, /Studio/, /Dojô|dojo|karatê|sensei/i, /vertical|verticais/i, /multa/i, /mora no detalhe/i, /feio, lento e genérico/i]) {
    assert.ok(!proibido.test(sem), 'a /sobre ainda tem ' + proibido);
  }
});

// /contato (06/12/2026): visual novo e texto final do Léo (título, descrição e botão "Pedir contato").
// Vale o texto aprovado em scripts/tests/texto-aprovado/contato.json. Para regravar, na raiz do site:
//   node -e "const P=require('./scripts/port-texto.js');require('fs').writeFileSync('scripts/tests/texto-aprovado/contato.json',JSON.stringify(P.paraBase('contato.html',P.extrairArquivo('contato.html')),null,1)+String.fromCharCode(10))"
teste('contato.html: texto, links, título, descrição e JSON-LD iguais ao texto aprovado', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/contato.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('contato.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
});

teste('contato.html: sem "Quero que me chamem", demonstração, Studio, Dojô, verticais ou três produtos no texto, na meta e no JSON-LD', () => {
  const html = fs.readFileSync(path.join(ROOT, 'contato.html'), 'utf8');
  const sem = html.replace(/<!-- chrome:(nav|footer):start[\s\S]*?<!-- chrome:\1:end -->/g, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const proibido of [/Quero que me chamem/i, /demonstra/i, /Studio/, /Dojô|dojo/i, /vertical|verticais/i, /três produtos/i]) {
    assert.ok(!proibido.test(sem), 'a /contato ainda tem ' + proibido);
  }
});

teste('contato.html: o bloco do WhatsApp mantém os ganchos do js/lead-capture.js', () => {
  const html = fs.readFileSync(path.join(ROOT, 'contato.html'), 'utf8');
  for (const gancho of ['data-wa-lead', 'data-turnstile-sitekey=""', 'data-wa-callback', 'type="tel"', 'type="submit"', 'data-wa-error', 'data-wa-hp', 'data-wa-success', '/js/phone-br.js', '/js/lead-capture.js']) {
    assert.ok(html.includes(gancho), 'falta ' + gancho);
  }
  assert.match(html, /<form[^>]*data-wa-callback[^>]*hidden/, 'o formulário tem de nascer hidden (sem JS sobra o botão wa.me)');
});

// ───────────── a base é a do main ─────────────
// A base das páginas não redesenhadas é o conteúdo da origin/main no commit
// MAIN (07/12/2026, aura-site#56: texto provisório e três afirmações sem lastro).
// O menu e o rodapé mudaram nesta branch, mas ficam fora da extração. O /planos,
// única página travada que tinha exceção de JSON-LD, foi redesenhado em 05/12.
const { spawnSync } = require('node:child_process');
const MAIN = '6953f3d';
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// Trechos que o Léo trocou nesta branch em página ainda no desenho antigo: [do main, novo].
// (A única exceção, da /aura-ou-gestaoclick, saiu quando a página foi redesenhada em 07/12.)
const TEXTO_DO_LEO = {};

teste(`a base das páginas não redesenhadas = conteúdo do main ${MAIN}, fora os trechos do Léo`, () => {
  const tem = git('cat-file', '-e', MAIN + '^{commit}');
  if (tem.status !== 0) { console.log(`       (sem o commit ${MAIN} no histórico: pulado)`); return; }
  for (const f of PAGINAS.filter((x) => !REDESENHADAS.includes(x))) {
    const main = P.paraBase(f, P.extrair(git('show', `${MAIN}:${f}`).stdout));
    for (const [antes, depois] of TEXTO_DO_LEO[f] || []) {
      assert.ok(main.texto.includes(antes), f + ': o trecho antigo não está no main');
      main.texto = main.texto.replace(antes, depois);
    }
    assert.deepEqual(P.lerBase(f), main, f + ': a base não é a do main');
  }
});

teste('extrator: menu e rodapé do inject-chrome.py ficam fora do conteúdo', () => {
  const r = P.extrair('<body><!-- chrome:nav:start (x) -->\n<nav><a href="/planos">Planos</a></nav>\n<!-- chrome:nav:end --><p>meio</p><!-- chrome:footer:start (x) --><footer>pé<img alt="A"></footer>\n<!-- chrome:footer:end --></body>');
  assert.equal(r.texto, 'meio');
  assert.deepEqual(r.hrefs, []);
  assert.deepEqual(r.alts, []);
  assert.deepEqual(r.chrome, { texto: 'Planos pé', hrefs: ['/planos'], alts: ['A'] });
});

// /sistema-de-crediario (07/12/2026): layout novo e texto final do Léo. Vale o texto aprovado em
// scripts/tests/texto-aprovado/sistema-de-crediario.json. Para regravar, na raiz do site:
//   node -e "const P=require('./scripts/port-texto.js');require('fs').writeFileSync('scripts/tests/texto-aprovado/sistema-de-crediario.json',JSON.stringify(P.paraBase('sistema-de-crediario.html',P.extrairArquivo('sistema-de-crediario.html')),null,1)+String.fromCharCode(10))"
teste('sistema-de-crediario.html: texto, links, título, descrição e JSON-LD iguais ao texto aprovado', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/sistema-de-crediario.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('sistema-de-crediario.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
});

// /graficas-e-personalizados (07/12/2026): texto do Léo. Para regravar, como nas de cima,
// trocando o nome do arquivo.
teste('graficas-e-personalizados.html: texto igual ao aprovado, sem Studio, Dojô, verticais ou PDF', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/graficas-e-personalizados.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('graficas-e-personalizados.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
  const visivel = aprovado.texto + ' ' + JSON.stringify(aprovado.meta) + ' ' + JSON.stringify(aprovado.jsonld);
  for (const proibido of [/\bStudio\b/, /Dojô|dojo/i, /vertical|verticais/i, /\bPDF\b/]) assert.ok(!proibido.test(visivel), String(proibido));
});

// /whatsapp-para-lojas (07/12/2026): texto do Léo. A Aura prepara e a pessoa envia; nada de bastidor.
teste('whatsapp-para-lojas.html: texto igual ao aprovado, sem prometer envio sozinho e sem bastidor', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/whatsapp-para-lojas.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('whatsapp-para-lojas.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
  const visivel = aprovado.texto + ' ' + JSON.stringify(aprovado.meta) + ' ' + JSON.stringify(aprovado.jsonld);
  for (const proibido of [/autom[áa]tic/i, /rob[ôo]/i, /\bMeta\b/, /template/i, /janela de 24/i, /\bAPI\b/, /em fase de teste/i]) assert.ok(!proibido.test(visivel), String(proibido));
});

// /segmentos (07/12/2026). Para regravar o texto aprovado, como nas de cima, trocando o nome do arquivo.
teste('segmentos.html: texto igual ao aprovado, só ramos (sem Studio, Dojô, verticais ou três produtos)', () => {
  const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/segmentos.json'), 'utf8'));
  const r = P.comparar(aprovado, P.extrairArquivo('segmentos.html'));
  assert.deepEqual(r.problemas, []);
  assert.equal(r.palavras, 0);
  const visivel = aprovado.texto + ' ' + JSON.stringify(aprovado.meta) + ' ' + JSON.stringify(aprovado.jsonld);
  for (const proibido of [/Aura Studio/i, /Aura Neg[óo]cio/i, /Doj[ôo]/i, /vertica/i, /tr[êe]s produtos/i]) assert.ok(!proibido.test(visivel), String(proibido));
});

teste('segmentos.html: cada cartão repete o texto do mesmo cartão na home, e todo ramo tem o seu', () => {
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'segmentos.html'), 'utf8');
  const cartoes = (h) => new Map([...h.matchAll(/<a class="(?:seg|ramo) glass" href="([^"]+)">([^]*?)<\/a>/g)]
    .map((m) => [m[1], m[2].replace(/data-texto="[^"]*"/g, '').replace(/<span class="no">\d+<\/span>/, '')]));
  const daHome = cartoes(home.slice(home.indexOf('id="home-segmentos"')));
  const daPagina = cartoes(html);
  assert.equal(daHome.size, 9);
  for (const [href, miolo] of daHome) assert.equal(daPagina.get(href), miolo, href);
  const ramos = fs.readdirSync(ROOT).filter((f) => /^sistema-para-.*\.html$/.test(f)).map((f) => '/' + f.replace(/\.html$/, ''));
  for (const r of [...ramos, '/graficas-e-personalizados']) assert.ok(daPagina.has(r), 'sem cartão: ' + r);
  assert.equal(daPagina.size, ramos.length + 1);
});

// /frente-de-caixa e /emissor-de-nfce (07/12/2026): texto do Léo. Sem apoio contábil, DAS-MEI,
// guias fiscais nem categorização automática (a Aura não vende isso).
for (const pag of ['frente-de-caixa.html', 'emissor-de-nfce.html', ...FUNCOES_NOVAS, ...COMPARACAO, ...GUIAS]) {
  teste(`${pag}: texto, links, título, descrição e JSON-LD iguais ao texto aprovado`, () => {
    const aprovado = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/tests/texto-aprovado/' + pag.replace('.html', '.json')), 'utf8'));
    const r = P.comparar(aprovado, P.extrairArquivo(pag));
    assert.deepEqual(r.problemas, []);
    assert.equal(r.palavras, 0);
  });
  teste(`${pag}: não promete apoio contábil, DAS-MEI, guias fiscais nem categorização automática`, () => {
    const html = fs.readFileSync(path.join(ROOT, pag), 'utf8');
    const miolo = html.slice(html.indexOf('<main>'), html.indexOf('<!-- chrome:footer:start'));
    assert.doesNotMatch(miolo, /apoio cont[áa]bil|DAS[- ]?MEI|guias? fisca|categoriza[çc][ãa]o autom/i);
  });
}

// Comparações (07/12/2026, decisão do Caio): limitação nossa nunca no topo, na tabela ou em destaque;
// só nas perguntas, quando perguntada.
for (const pag of [...COMPARACAO, ...GUIAS]) {
  teste(`${pag}: fora das perguntas, não anuncia o que a Aura não faz`, () => {
    const html = fs.readFileSync(path.join(ROOT, pag), 'utf8');
    const miolo = html.slice(html.indexOf('<main>'), html.indexOf('<!-- chrome:footer:start'))
      .replace(new RegExp('<details class="faq"[^]*?</details>', 'g'), '');
    assert.doesNotMatch(miolo, /A Aura n[ãa]o (tem|integra|emite|faz)|precisa de internet/i);
  });
}

// Nas tabelas de resumo, o rótulo do celular (data-r) repete o nome da coluna.
for (const pag of ['comparativo.html', 'melhores-sistemas-para-loja-de-roupas.html', ...GUIAS.filter((g) => g !== 'reforma-tributaria-para-lojas.html' && g !== 'como-emitir-nfce-mei.html')]) { // a da reforma e a do MEI são curtas e não têm tabela
  teste(`${pag}: no celular cada célula leva o nome da coluna certa`, () => {
    const html = fs.readFileSync(path.join(ROOT, pag), 'utf8');
    const nomes = {};
    for (const m of html.matchAll(/role="columnheader"(?: class="col-a")? data-texto="[a-z]+-[0-9]-coluna-([a-z]+)">([^]*?)<[/]th>/g)) nomes[m[1]] = m[2].replace(/<[^>]+>/g, '');
    const celulas = [...html.matchAll(/data-r="([^"]*)" data-texto="[a-z]+-[0-9]-[a-z0-9]+-([a-z]+)"/g)];
    assert.ok(celulas.length >= 6, 'poucas células: ' + celulas.length); // a menor tem 3 linhas e 2 colunas
    for (const [, rotulo, coluna] of celulas) assert.equal(rotulo, nomes[coluna], coluna);
  });
}

// Nas redesenhadas, toda tela real (capítulo .fig e tela de comando da home,
// .tela da página de segmento) leva o selo "Conta de demonstração". Página sem a
// captura pronta tem o espaço reservado (data-tela-em-captura), sem imagem e sem selo.
teste('redesenhadas: toda tela real leva o selo "Conta de demonstração"', () => {
  for (const f of REDESENHADAS) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const selos = (html.match(/>(?:Conta|Produtos) de demonstração</g) || []).length; // "Produtos": etiquetas geradas pelo app, não é tela da conta
    const molduras = (html.match(/<div class="fig f-[a-z]+"/g) || []).length // home: capítulos
      + (html.match(/<div class="tela t-[a-z]+/g) || []).length              // segmento: telas
      + (html.match(/<div class="hud-p"/g) || []).length                     // home: tela de comando
      + (html.match(/<figure class="recorte/g) || []).length;                // recortes focados (01/12)
    const reservas = (html.match(/data-tela-em-captura="/g) || []).length;
    // o /planos não tem tela do produto (o plano do Léo proíbe), nem o cadastro, nem o índice de ramos; as comparações também não
    if (f !== 'planos.html' && f !== 'comecar.html' && f !== 'sobre.html' && f !== 'contato.html' && f !== 'segmentos.html' && !COMPARACAO.includes(f) && !GUIAS.includes(f)) assert.ok(molduras + reservas >= 1, f + ' sem tela real nem espaço reservado');
    assert.equal(selos, molduras, f + ': ' + molduras + ' tela(s) e ' + selos + ' selo(s)');
  }
});

if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log(`\ntodos os testes passaram (${palavras} palavra(s) diferente(s) da base)`);
