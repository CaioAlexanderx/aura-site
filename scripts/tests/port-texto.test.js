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
];

teste('lista de páginas redesenhadas é curta, explícita e só tem páginas que existem', () => {
  assert.equal(REDESENHADAS.length, 10);
  assert.equal(new Set(REDESENHADAS).size, 10);
  for (const f of REDESENHADAS) assert.ok(f === 'index.html' || f.startsWith('sistema-para-'), f);
  for (const f of REDESENHADAS) assert.ok(PAGINAS.includes(f), f);
});

teste('36 páginas públicas, todas com base gravada (e nenhuma base sobrando)', () => {
  assert.equal(PAGINAS.length, 36, PAGINAS.join(', '));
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

// ───────────── a base é a do main ─────────────
// A base das páginas não redesenhadas é o conteúdo da origin/main no commit
// MAIN (merge de 05/12/2026: #53, campanha vencida, e #54, teste de 15 dias).
// O menu e o rodapé mudaram nesta branch, mas ficam fora da extração. A única
// diferença permitida é a correção de promessa no JSON-LD (revisão do Léo,
// 01/12/2026), na fonte do scripts/inject-jsonld.py; entre as páginas
// travadas, só o /planos usa essa fonte. Precisa do histórico do git; sem ele
// (clone raso), o teste avisa e passa.
const { spawnSync } = require('node:child_process');
const MAIN = 'd9d44c0';
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const CORRECOES_JSONLD = {
  'planos.html': [
    ['cobrança automática no WhatsApp', 'cobrança pronta para enviar pelo WhatsApp'],
    ['cobranca automatica pelo WhatsApp', 'cobranca pronta para enviar pelo WhatsApp'],
    ['Studio ou Dojô incluídos', 'Studio incluído'],
  ],
};
function corrigeJsonld(f, jsonld) {
  const trocas = CORRECOES_JSONLD[f];
  if (!trocas) return jsonld;
  let txt = JSON.stringify(jsonld);
  for (const [de, para] of trocas) {
    assert.ok(txt.includes(de), f + ': trecho a corrigir não está no JSON-LD do main: ' + de);
    txt = txt.split(de).join(para);
  }
  const j = JSON.parse(txt);
  // a marca: sai "Aura Dojô" do alternateName do aplicativo
  for (const g of j.flatMap((x) => x['@graph'] || [x])) {
    if (Array.isArray(g.alternateName) && g.alternateName.includes('Aura Dojô')) g.alternateName = g.alternateName.filter((n) => n !== 'Aura Dojô');
  }
  return j;
}

teste(`a base das páginas não redesenhadas = conteúdo do main ${MAIN} (o /planos só com a correção do JSON-LD)`, () => {
  const tem = git('cat-file', '-e', MAIN + '^{commit}');
  if (tem.status !== 0) { console.log(`       (sem o commit ${MAIN} no histórico: pulado)`); return; }
  for (const f of PAGINAS.filter((x) => !REDESENHADAS.includes(x))) {
    const main = P.paraBase(f, P.extrair(git('show', `${MAIN}:${f}`).stdout));
    assert.deepEqual(P.lerBase(f), { ...main, jsonld: corrigeJsonld(f, main.jsonld) }, f + ': a base não é a do main');
  }
});

teste('extrator: menu e rodapé do inject-chrome.py ficam fora do conteúdo', () => {
  const r = P.extrair('<body><!-- chrome:nav:start (x) -->\n<nav><a href="/planos">Planos</a></nav>\n<!-- chrome:nav:end --><p>meio</p><!-- chrome:footer:start (x) --><footer>pé<img alt="A"></footer>\n<!-- chrome:footer:end --></body>');
  assert.equal(r.texto, 'meio');
  assert.deepEqual(r.hrefs, []);
  assert.deepEqual(r.alts, []);
  assert.deepEqual(r.chrome, { texto: 'Planos pé', hrefs: ['/planos'], alts: ['A'] });
});

// Nas redesenhadas, toda tela real (capítulo .fig e tela de comando da home,
// .tela da página de segmento) leva o selo "Conta de demonstração". Página sem a
// captura pronta tem o espaço reservado (data-tela-em-captura), sem imagem e sem selo.
teste('redesenhadas: toda tela real leva o selo "Conta de demonstração"', () => {
  for (const f of REDESENHADAS) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const selos = (html.match(/>Conta de demonstração</g) || []).length;
    const molduras = (html.match(/<div class="fig f-[a-z]+"/g) || []).length // home: capítulos
      + (html.match(/<div class="tela t-[a-z]+/g) || []).length              // segmento: telas
      + (html.match(/<div class="hud-p"/g) || []).length                     // home: tela de comando
      + (html.match(/<figure class="recorte/g) || []).length;                // recortes focados (01/12)
    const reservas = (html.match(/data-tela-em-captura="/g) || []).length;
    assert.ok(molduras + reservas >= 1, f + ' sem tela real nem espaço reservado');
    assert.equal(selos, molduras, f + ': ' + molduras + ' tela(s) e ' + selos + ' selo(s)');
  }
});

if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log(`\ntodos os testes passaram (${palavras} palavra(s) diferente(s) da base)`);
