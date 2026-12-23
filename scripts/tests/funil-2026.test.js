// Desenho de funil (01/12/2026): a home e as páginas de segmento. Sem dependência e sem rede.
//   node scripts/tests/funil-2026.test.js
//
// Trava a estrutura que o Léo aprovou com o Caio (o texto é dele e muda à vontade):
//   - os blocos, na ordem, com id e data-bloco iguais;
//   - todo título, parágrafo e botão de bloco com data-texto, sem id repetido;
//   - botão principal "Criar conta grátis" para /comecar?ramo=<seg>&de=<página>
//     (na home, de=home), sem número de dias em botão nenhum;
//   - WhatsApp com a origem no texto da mensagem; na home, só no botão do canto;
//   - preço do plano indicado igual ao js/plans-data.js (anual = mensal x 5/6);
//   - FAQ do HTML = FAQPage do JSON-LD;
//   - nenhuma página no ar leva marca de texto provisório;
//   - todo arquivo relativo que as páginas pedem existe, e nada vem do Google Fonts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log('ok   - ' + nome); }
  catch (e) { falhas++; console.log('FAIL - ' + nome + '\n       ' + String(e.message).replace(/\n/g, '\n       ')); }
}

const PAGINAS = {
  'index.html': {
    blocos: ['home-topo', 'home-numeros', 'home-segmentos', 'home-dentro', 'home-wa', 'home-preco', 'home-faq', 'home-fim'],
    comecar: '/comecar?de=home',
    // data-texto do link -> mensagem (pacote do piloto aprovado pelo Caio, 01/12)
    whatsapp: { 'home-whatsapp': 'Oi! Vim pela página inicial do site da Aura e queria conhecer o sistema.' },
  },
  'sistema-para-loja-de-roupas.html': {
    blocos: ['roupas-1-topo', 'roupas-2-tela', 'roupas-3-funcoes', 'roupas-wa', 'roupas-4-ativacao', 'roupas-5-plano', 'roupas-6-diferencial', 'roupas-7-faq', 'roupas-8-fecho'],
    comecar: '/comecar?ramo=varejo&de=sistema-para-loja-de-roupas',
    whatsapp: {
      'roupas-1-whatsapp': 'Oi! Vim pela página de lojas de roupas do site da Aura e queria entender como funciona a grade.',
      'roupas-8-whatsapp': 'Oi! Vim pela página de lojas de roupas do site da Aura e queria tirar uma dúvida antes de criar a conta.',
      'roupas-whatsapp': 'Oi! Vim pela página de lojas de roupas do site da Aura e queria falar com alguém da equipe.',
    },
  },
  'sistema-para-loja-de-calcados.html': {
    blocos: ['calcados-1-topo', 'calcados-2-tela', 'calcados-3-funcoes', 'calcados-wa', 'calcados-4-ativacao', 'calcados-5-plano', 'calcados-6-diferencial', 'calcados-7-faq', 'calcados-8-fecho'],
    comecar: '/comecar?ramo=varejo&de=sistema-para-loja-de-calcados',
    whatsapp: {
      'calcados-1-whatsapp': 'Oi! Vim pela página de lojas de calçados do site da Aura e queria entender como funciona a grade por número.',
      'calcados-8-whatsapp': 'Oi! Vim pela página de lojas de calçados do site da Aura e queria tirar uma dúvida antes de criar a conta.',
      'calcados-whatsapp': 'Oi! Vim pela página de lojas de calçados do site da Aura e queria falar com alguém da equipe.',
    },
  },
};
// As outras páginas de segmento no mesmo molde (05/12): arquivo, prefixo dos ids,
// ramo do /comecar, nome da página na mensagem e a dúvida do botão do topo.
const SEGMENTOS = [
  ['sistema-para-loja-de-perfumaria', 'perfumaria', 'varejo', 'página de lojas de perfumaria e cosméticos', 'como funciona o estoque por cor e tom'],
  ['sistema-para-loja-de-semijoias', 'semijoias', 'varejo', 'página de lojas de semijoias', 'como funciona a venda condicional'],
  ['sistema-para-otica', 'otica', 'otica', 'página de óticas', 'como funciona a OS de óculos com o laboratório'],
  ['sistema-para-loja-de-material-de-construcao', 'matcon', 'matcon', 'página de lojas de material de construção', 'como funciona o orçamento'],
  ['sistema-para-loja-de-celular', 'celular', 'assistencia', 'página de lojas de celular e assistência técnica', 'como funciona a ordem de serviço'],
  ['sistema-para-papelaria', 'papelaria', 'varejo', 'página de papelarias', 'como funciona o estoque com código de barras'],
  ['sistema-para-autopecas', 'autopecas', 'varejo', 'página de lojas de autopeças', 'como funciona a busca de peças no estoque'],
];
for (const [slug, seg, ramo, nome, duvida] of SEGMENTOS) {
  const base = 'Oi! Vim pela ' + nome + ' do site da Aura e queria ';
  PAGINAS[slug + '.html'] = {
    blocos: ['1-topo', '2-tela', '3-funcoes', 'wa', '4-ativacao', '5-plano', '6-diferencial', '7-faq', '8-fecho'].map((b) => seg + '-' + b),
    comecar: '/comecar?ramo=' + ramo + '&de=' + slug,
    whatsapp: {
      [seg + '-1-whatsapp']: base + 'entender ' + duvida + '.',
      [seg + '-8-whatsapp']: base + 'tirar uma dúvida antes de criar a conta.',
      [seg + '-whatsapp']: base + 'falar com alguém da equipe.',
    },
  };
}
// prefixo dos ids de cada página (data-texto e data-bloco)
const PREFIXO = { 'index.html': 'home-', 'sistema-para-loja-de-roupas.html': 'roupas-', 'sistema-para-loja-de-calcados.html': 'calcados-' };
for (const [slug, seg] of SEGMENTOS) PREFIXO[slug + '.html'] = seg + '-';
const DE_SEGMENTO = Object.keys(PAGINAS).filter((f) => f !== 'index.html').map((f) => [f, PREFIXO[f].slice(0, -1)]);

// Páginas só do plano Negócio (07/12/2026): um cartão de preço só.
const SO_NEGOCIO = [['sistema-de-crediario.html', 'crediario'], ['graficas-e-personalizados.html', 'graficas']];
PAGINAS['graficas-e-personalizados.html'] = {
  blocos: ['1-topo', '2-tela', '3-funcoes', 'wa', '4-ativacao', '5-plano', '6-diferencial', '7-faq', '8-fecho'].map((b) => 'graficas-' + b),
  comecar: '/comecar?ramo=studio&de=graficas-e-personalizados',
  whatsapp: {
    'graficas-1-whatsapp': 'Oi! Vim pela página de gráfica e personalizados do site da Aura e queria entender como funciona o orçamento com mockup.',
    'graficas-8-whatsapp': 'Oi! Vim pela página de gráfica e personalizados do site da Aura e queria tirar uma dúvida antes de criar a conta.',
    'graficas-whatsapp': 'Oi! Vim pela página de gráfica e personalizados do site da Aura e queria falar com alguém da equipe.',
  },
};
PREFIXO['graficas-e-personalizados.html'] = 'graficas-';
PAGINAS['sistema-de-crediario.html'] = {
  blocos: ['1-topo', '2-tela', '3-funcoes', 'n-numeros', '4-regras', '5-plano', '7-faq', '8-fecho'].map((b) => 'crediario-' + b),
  comecar: '/comecar?ramo=varejo&de=sistema-de-crediario',
  whatsapp: {
    'crediario-1-whatsapp': 'Oi! Vim pela página de crediário do site da Aura e queria entender como funcionam o carnê e a cobrança.',
    'crediario-8-whatsapp': 'Oi! Vim pela página de crediário do site da Aura e queria tirar uma dúvida antes de criar a conta.',
    'crediario-whatsapp': 'Oi! Vim pela página de crediário do site da Aura e queria falar com alguém da equipe.',
  },
};
PREFIXO['sistema-de-crediario.html'] = 'crediario-';

PAGINAS['whatsapp-para-lojas.html'] = {
  blocos: ['1-topo', '2-centro', '3-sem-conectar', '4-conversas', '5-numero', '6-planos', '7-faq', '8-fecho'].map((b) => 'wa-' + b),
  comecar: '/comecar?de=whatsapp-para-lojas',
  whatsapp: {
    'wa-1-whatsapp': 'Oi! Vim pela página de WhatsApp para lojas do site da Aura e queria entender como funciona.',
    'wa-8-whatsapp': 'Oi! Vim pela página de WhatsApp para lojas do site da Aura e queria tirar uma dúvida antes de criar a conta.',
    'wa-whatsapp': 'Oi! Vim pela página de WhatsApp para lojas do site da Aura e queria falar com alguém da equipe.',
  },
};
PREFIXO['whatsapp-para-lojas.html'] = 'wa-';

// Páginas de função com os dois planos (07/12/2026).
const FUNCAO_DOIS_PLANOS = [['frente-de-caixa.html', 'caixa', 'página de frente de caixa', 'entender como funcionam a venda e a troca no caixa'], ['emissor-de-nfce.html', 'nfce', 'página do emissor de NFC-e', 'entender o que preciso para emitir nota'], ['etiqueta-de-preco-com-codigo-de-barras.html', 'etiqueta', 'página de etiqueta de preço', 'entender como imprimir as etiquetas da minha loja'], ['controle-de-estoque-para-loja-pequena.html', 'estoque', 'página de controle de estoque', 'entender como funciona o controle de estoque']];
for (const [pag, pref, nome, duvida] of FUNCAO_DOIS_PLANOS) {
  const base = 'Oi! Vim pela ' + nome + ' do site da Aura e queria ';
  PAGINAS[pag] = {
    blocos: ['1-topo', '2-tela', '3-funcoes', '4-fatos', '5-plano', '7-faq', '8-fecho'].map((b) => pref + '-' + b),
    comecar: '/comecar?de=' + pag.replace('.html', ''),
    whatsapp: {
      [pref + '-1-whatsapp']: base + duvida + '.',
      [pref + '-8-whatsapp']: base + 'tirar uma dúvida antes de criar a conta.',
      [pref + '-whatsapp']: base + 'falar com alguém da equipe.',
    },
  };
  PREFIXO[pag] = pref + '-';
}

// Comparações no desenho novo (07/12/2026). Modelo: /aura-vs-nex.
const COMPARACOES = [
  ['aura-vs-nex.html', 'nex', 'a Aura com o Nex'],
  ['aura-vs-bling.html', 'bling', 'a Aura com o Bling'],
  ['aura-vs-kyte.html', 'kyte', 'a Aura com o Kyte'],
  ['aura-ou-gestaoclick.html', 'gestaoclick', 'a Aura com o GestãoClick'],
];
for (const [pag, pref, quem] of COMPARACOES) {
  const base = 'Oi! Vim pela página que compara ' + quem + ' e queria ';
  PAGINAS[pag] = {
    blocos: ['1-topo', '2-tabela', '3-escolha', '4-plano', 'faq', '5-fecho'].map((b) => pref + '-' + b),
    comecar: '/comecar?de=' + pag.replace('.html', ''),
    whatsapp: {
      [pref + '-1-whatsapp']: base + 'tirar uma dúvida.',
      [pref + '-fonte-aviso-link']: 'Oi! Achei uma informação desatualizada na página que compara ' + quem + '.',
      [pref + '-5-whatsapp']: base + 'falar com alguém antes de criar a conta.',
      [pref + '-whatsapp']: base + 'falar com alguém da equipe.',
    },
  };
  PREFIXO[pag] = pref + '-';
}

// O índice e o guia da mesma família (07/12/2026).
const DA_FAMILIA = [
  ['comparativo.html', 'comparativo', ['1-topo', '2-tabela', '3-paginas', '4-plano', 'faq', '5-fecho'], '5',
    'pelo comparativo do site da Aura', 'no comparativo do site da Aura'],
  ['melhores-sistemas-para-loja-de-roupas.html', 'melhores', ['1-topo', '2-criterios', '3-opcoes', '4-tabela', 'faq', '6-fecho'], '6',
    'pelo guia de sistemas para loja de roupas do site da Aura', 'no guia de sistemas para loja de roupas'],
];
for (const [pag, pref, blocos, fim, veio, onde] of DA_FAMILIA) {
  const base = 'Oi! Vim ' + veio + ' e queria ';
  PAGINAS[pag] = {
    blocos: blocos.map((b) => pref + '-' + b),
    faqMinimo: pref === 'comparativo' ? 2 : 4, // o índice é curto
    comecar: '/comecar?de=' + pag.replace('.html', ''),
    whatsapp: {
      [pref + '-1-whatsapp']: base + 'tirar uma dúvida.',
      [pref + '-fonte-aviso-link']: 'Oi! Achei uma informação desatualizada ' + onde + '.',
      [pref + '-' + fim + '-whatsapp']: base + 'falar com alguém antes de criar a conta.',
      [pref + '-whatsapp']: base + 'falar com alguém da equipe.',
    },
  };
  PREFIXO[pag] = pref + '-';
}

// Guias no desenho novo (07/12/2026). Modelo: /quanto-custa-sistema-para-loja. O topo tem os dois botões, como nas comparações.
const GUIAS = [
  ['quanto-custa-sistema-para-loja.html', 'custa', ['1-topo', '2-tabela', '3-muda', '4-perguntas', '5-plano', 'faq', '6-fecho'], '6', 'Li o guia de preços no site da Aura'],
  ['como-emitir-nfce-mei.html', 'mei', ['1-topo', '2-regra', '3-documentos', '4-itens', '5-caixa', '6-conferir', 'faq', '7-fecho'], '7', 'Li o guia de NFC-e para MEI no site da Aura'],
  ['reforma-tributaria-para-lojas.html', 'ref', ['1-topo', '2-mei', '3-simples', '4-aura', 'faq', '5-fecho'], '5', 'Li o guia da reforma tributária no site da Aura'],
  ['como-cobrar-fiado.html', 'fiado', ['1-topo', '2-combinados', '3-sequencia', '4-mensagens', '5-lei', '6-aura', 'faq', '7-fecho'], '7', 'Li o guia de como cobrar fiado no site da Aura'],
  ['erp-para-pequenas-empresas.html', 'erp', ['1-topo', '2-oque', '3-partes', '4-nuvem', '5-custo', '6-testes', 'faq', '7-fecho'], '7', 'Li o guia de ERP no site da Aura'],
];
for (const [pag, pref, blocos, fim, veio] of GUIAS) {
  const base = 'Oi! ' + veio + ' e queria ';
  PAGINAS[pag] = {
    blocos: blocos.map((b) => pref + '-' + b),
    comecar: '/comecar?de=' + pag.replace('.html', ''),
    whatsapp: {
      [pref + '-1-whatsapp']: base + 'tirar uma dúvida.',
      [pref + '-' + fim + '-whatsapp']: base + 'tirar uma dúvida antes de criar a conta.',
      [pref + '-whatsapp']: base + 'falar com alguém da equipe.',
    },
  };
  PREFIXO[pag] = pref + '-';
}
// a página da reforma é curta de propósito (só o básico): duas perguntas bastam
PAGINAS['reforma-tributaria-para-lojas.html'].faqMinimo = 2;

const semTags = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const corpo = (html) => html.slice(html.indexOf('<body'));
// o menu e o rodapé vêm do js/chrome.js (iguais em 31 páginas): ficam fora das regras de botão
const semChrome = (html) => corpo(html)
  .replace(/<!-- chrome:nav:start[\s\S]*?<!-- chrome:nav:end -->/, '')
  .replace(/<!-- chrome:footer:start[\s\S]*?<!-- chrome:footer:end -->/, '');

for (const [f, cfg] of Object.entries(PAGINAS)) {
  const html = read(f);
  const body = semChrome(html);

  teste(`${f}: blocos na ordem, cada um com id = data-bloco`, () => {
    const achados = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*\bdata-bloco="([^"]+)"/g)];
    assert.deepEqual(achados.map((m) => m[1]), cfg.blocos);
    for (const m of achados) assert.equal(m[1], m[2], 'id e data-bloco diferentes em ' + m[1]);
  });

  teste(`${f}: títulos, parágrafos e botões dos blocos com data-texto, sem repetir`, () => {
    const ids = [...body.matchAll(/data-texto="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'data-texto repetido: ' + ids.filter((x, i) => ids.indexOf(x) !== i).join(', '));
    const prefixo = PREFIXO[f];
    for (const id of ids) assert.ok(id.startsWith(prefixo), 'data-texto fora do padrão: ' + id);
    const main = body.slice(body.indexOf('<main>'), body.indexOf('</main>'));
    for (const m of main.matchAll(/<(h1|h2|h3)\b([^>]*)>/g)) assert.match(m[2], /data-texto="/, `<${m[1]}> sem data-texto: ${m[0]}`);
    for (const m of main.matchAll(/<p\b([^>]*)>/g)) {
      if (/class="(selo|segs-mais|comp-l)"/.test(m[1])) continue; // selo da tela e o link de "todos os segmentos" (que tem o seu)
      assert.match(m[1], /data-texto="/, 'parágrafo sem data-texto: ' + m[0]);
    }
  });

  teste(`${f}: botão principal "Criar conta grátis" leva a ${cfg.comecar}; nenhum botão fala em dias`, () => {
    const botoes = [...body.matchAll(/<a\b[^>]*class="(?:btn1[^"]*|btn p)"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.ok(botoes.length >= 2, 'menos de 2 botões principais');
    for (const b of botoes) {
      assert.match(semTags(b[1]), /^Criar conta grátis( →)?$/, 'rótulo: ' + semTags(b[1]));
      assert.ok(b[0].includes('href="' + cfg.comecar.replace(/&/g, '&amp;') + '"'), 'destino: ' + b[0].slice(0, 160));
    }
    const comecar = [...body.matchAll(/href="(\/comecar[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    for (const h of comecar) assert.equal(h, cfg.comecar);
    for (const m of body.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g)) assert.ok(!/\bdias?\b/i.test(semTags(m[2])), 'botão com dias: ' + semTags(m[2]));
  });

  teste(`${f}: WhatsApp com a origem no texto da mensagem, uma mensagem por lugar`, () => {
    const was = [...body.matchAll(/<a\b[^>]*href="https:\/\/wa\.me\/5511956305269\?text=([^"]+)"[^>]*>/g)]
      .map((m) => [(m[0].match(/data-texto="([^"]+)"/) || [])[1], decodeURIComponent(m[1])]);
    assert.deepEqual(Object.fromEntries(was), cfg.whatsapp);
    assert.equal(was.length, Object.keys(cfg.whatsapp).length, 'link de WhatsApp sem data-texto ou repetido');
    if (f === 'index.html') assert.match(body, /<a class="wa" href="https:\/\/wa\.me\//, 'na home o WhatsApp fica só no botão do canto');
  });

  teste(`${f}: FAQ do HTML = FAQPage do JSON-LD`, () => {
    const faq = [...html.matchAll(/<details class="faq"[^>]*>\s*<summary[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<\/summary>\s*<div class="faq-r"[^>]*>([\s\S]*?)<\/div>\s*<\/details>/g)]
      .map((m) => [semTags(m[1]), semTags(m[2].replace(/\s*<a class="txtlnk faq-link"[\s\S]*?<\/a>/g, ''))]);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/)[1]);
    const page = ld['@graph'].find((g) => g['@type'] === 'FAQPage');
    assert.ok(page, 'sem FAQPage');
    assert.deepEqual(page.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), faq);
    assert.ok(faq.length >= (cfg.faqMinimo || 4));
  });

  teste(`${f}: arquivos relativos existem; sem Google Fonts; sem marca de texto provisório`, () => {
    const rel = [...html.matchAll(/(?:href|src)="((?:css|js|assets)\/[^"?#]+)"/g)].map((m) => m[1]);
    assert.ok(rel.length >= 3);
    for (const r of rel) assert.ok(fs.existsSync(path.join(ROOT, r)), 'falta ' + r);
    // srcset das telas (1x/2x e o recorte de celular do <picture>)
    for (const m of html.matchAll(/srcset="([^"]+)"/g)) for (const parte of m[1].split(',')) {
      const arq = parte.trim().split(/\s+/)[0];
      assert.ok(fs.existsSync(path.join(ROOT, arq)), 'falta ' + arq);
    }
    const css = rel.filter((r) => r.endsWith('.css'));
    for (const c of css) {
      for (const m of read(c).matchAll(/url\("?\.\.\/([^")]+)"?\)/g)) assert.ok(fs.existsSync(path.join(ROOT, m[1])), c + ' pede ' + m[1]);
      assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(read(c)), c + ' puxa fonte do Google');
    }
    assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(html));
    assert.ok(!/data-provisorio/.test(html), 'marca de texto provisório na página');
  });
}

for (const [pag, seg] of [...DE_SEGMENTO, ...FUNCAO_DOIS_PLANOS]) teste(`${seg}: "Quanto custa" com Essencial e Negócio lado a lado, preços do js/plans-data.js`, () => {
  const ctx = { window: {} };
  vm.runInNewContext(read('js/plans-data.js'), ctx);
  const planos = ctx.window.AURA_PLANS;
  const br = (n) => 'R$ ' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
  const anual = (m) => Math.round(m * (5 / 6) * 100) / 100;
  const html = read(pag);
  const bloco = html.slice(html.indexOf('id="' + seg + '-5-plano"'), html.indexOf('</section>', html.indexOf('id="' + seg + '-5-plano"')));
  const cards = [...bloco.matchAll(/<div class="pc[^"]*" data-plano="([a-z]+)">([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(cards.map((c) => c[1]), ['essencial', 'negocio']);
  for (const [, k, corpo] of cards) {
    const p = planos[k];
    assert.match(corpo, new RegExp('data-texto="' + seg + '-5-' + k + '-nome">' + p.label + '<'));
    const preco = semTags(corpo.match(new RegExp('data-texto="' + seg + '-5-' + k + '-preco">([^]*?)</p>'))[1]);
    assert.equal(preco, br(anual(p.price)) + '/mês no plano anual, ou ' + br(p.price) + ' no mensal', k);
  }
  assert.match(semTags(bloco), /O anual é cobrado mês a mês, sem fidelidade\./);
  assert.ok(bloco.includes('<a class="comp" href="/planos" data-texto="' + seg + '-5-link">Comparar os planos →</a>'), 'link de comparar os planos');
});

for (const [pag, pref] of SO_NEGOCIO) teste(`${pref}: "Quanto custa" só com o Negócio, preço do js/plans-data.js`, () => {
  const ctx = { window: {} };
  vm.runInNewContext(read('js/plans-data.js'), ctx);
  const p = ctx.window.AURA_PLANS.negocio;
  const br = (n) => 'R$ ' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
  const html = read(pag);
  const ini = html.indexOf('id="' + pref + '-5-plano"');
  const bloco = html.slice(ini, html.indexOf('</section>', ini));
  assert.deepEqual([...bloco.matchAll(/data-plano="([a-z]+)"/g)].map((m) => m[1]), ['negocio']);
  const preco = semTags(bloco.match(new RegExp('data-texto="' + pref + '-5-negocio-preco">([^]*?)</p>'))[1]);
  assert.equal(preco, br(Math.round(p.price * (5 / 6) * 100) / 100) + '/mês no plano anual, ou ' + br(p.price) + ' no mensal');
  assert.match(semTags(bloco), /O anual é cobrado mês a mês, sem fidelidade\./);
  assert.ok(bloco.includes('<a class="comp" href="/planos" data-texto="' + pref + '-5-link">Comparar os planos →</a>'), 'link de comparar os planos');
});

teste('whatsapp: Essencial e Negócio com o preço do js/plans-data.js', () => {
  const ctx = { window: {} };
  vm.runInNewContext(read('js/plans-data.js'), ctx);
  const br = (n) => 'R$ ' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
  const html = read('whatsapp-para-lojas.html');
  for (const k of ['essencial', 'negocio']) {
    const p = ctx.window.AURA_PLANS[k];
    const preco = semTags(html.match(new RegExp('data-texto="wa-6-' + k + '-preco">([^]*?)</p>'))[1]);
    assert.equal(preco, br(Math.round(p.price * (5 / 6) * 100) / 100) + '/mês no plano anual, ou ' + br(p.price) + ' no mensal');
  }
});

teste('whatsapp: cada exemplo de mensagem vem marcado como exemplo, e a nota diz quem envia', () => {
  const html = read('whatsapp-para-lojas.html');
  const baloes = [...html.matchAll(/<div class="balao">([^]*?)<\/div>/g)];
  assert.equal(baloes.length, 6);
  for (const b of baloes) assert.match(semTags(b[1]), /^Exemplo de mensagem/);
  assert.match(semTags(html.match(/data-texto="wa-2-nota">([^]*?)<\/p>/)[1]), /quem envia é você/);
});

teste('home: os dois preços do topo da seção de preço batem com o js/plans-data.js', () => {
  const ctx = { window: {} };
  vm.runInNewContext(read('js/plans-data.js'), ctx);
  const html = read('index.html').replace(/&nbsp;/g, ' ');
  for (const k of ['essencial', 'negocio']) {
    const p = ctx.window.AURA_PLANS[k];
    const an = (Math.round(p.price * (5 / 6) * 100) / 100).toFixed(2).replace('.', ',');
    assert.match(html, new RegExp('<div class="nm">' + p.label + '</div><div class="v">R\\$ ' + an + '<small> /mês</small></div><p[^>]*><span class="ref">No plano anual, ou R\\$ ' + p.price + '/mês no mensal.</span>'));
  }
});

teste('home: cartões de segmento na ordem do Léo, sem o Dojô', () => {
  const html = read('index.html');
  const bloco = html.slice(html.indexOf('id="home-segmentos"'), html.indexOf('id="home-dentro"'));
  const hrefs = [...bloco.matchAll(/<a class="seg[^"]*" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ['/sistema-para-loja-de-roupas', '/sistema-para-loja-de-calcados', '/sistema-para-loja-de-perfumaria', '/sistema-para-loja-de-semijoias', '/sistema-para-otica', '/sistema-para-loja-de-material-de-construcao', '/sistema-para-loja-de-celular', '/sistema-para-papelaria', '/graficas-e-personalizados']);
  for (const h of hrefs) assert.ok(fs.existsSync(path.join(ROOT, h.slice(1) + '.html')), 'sem página ' + h);
  assert.ok(!/dojo|Doj[ôo]/i.test(bloco));
});

// Regra do Léo (05/12): texto sobre mensagem não promete envio sozinho nem canal oficial.
// Vale para a página inteira (meta e JSON-LD juntos). Ficam de fora dois recursos
// no JSON-LD da home, que não falam de mensagem.
teste('funil: nenhuma mensagem "automática", que "dispara" ou por "WhatsApp oficial"; ótica sem lembrete de adaptação ou de receita', () => {
  for (const f of Object.keys(PAGINAS)) {
    const html = read(f).replace(/"Troca e devolucao no caixa com saldo automatico"|"Folha de pagamento e comissoes automaticas"/g, '')
      .replace(/NFC-e pode sair automaticamente|A emissão pode ser automática/g, '');
    const achado = html.match(/.{0,60}(autom[aá]tic|dispar|WhatsApp oficial).{0,40}/i);
    assert.equal(achado, null, f + ': ' + (achado && achado[0]));
  }
  assert.ok(!/p[óo]s-venda de adapta|lembrete|receita est[áa] para vencer|revise sua receita/i.test(read('sistema-para-otica.html')));
});

teste('arquivos do funil com fim de linha LF', () => {
  for (const f of [...Object.keys(PAGINAS), 'css/vidro.css', 'css/vidro-home.css', 'css/vidro-segmento.css', 'js/vidro.js', 'js/vidro-home.js', 'scripts/tests/funil-2026.test.js']) {
    assert.ok(!read(f).includes('\r'), f + ' com CRLF');
  }
});

if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log('\ntodos os testes passaram');
