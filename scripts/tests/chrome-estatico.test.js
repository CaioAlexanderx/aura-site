// Menu e rodapé no HTML bruto (fase 2, PR 2). Sem dependência e sem rede.
//   node scripts/tests/chrome-estatico.test.js
//
// Garante que:
//   - toda página pública tem menu e rodapé no HTML, sem precisar de JS
//     (as que usavam o js/chrome.js têm o bloco gravado pelo
//     scripts/inject-chrome.py; a home, o Studio e o Dojô têm os seus; as
//     páginas legais continuam sem, como hoje);
//   - o bloco gravado é exatamente o navHTML/footerHTML do js/chrome.js, com
//     os links das verticais e do produto;
//   - rodar o script duas vezes não muda nada, e o resultado é o commitado;
//   - o js/chrome.js não injeta de novo quando o menu já está na página.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log('ok   - ' + nome); }
  catch (e) { falhas++; console.log('FAIL - ' + nome + '\n       ' + String(e.message).replace(/\n/g, '\n       ')); }
}

// Páginas públicas: as 36 da raiz (34 + aura-ou-gestaoclick, 27/10, + black-friday, 02/11), fora
// Casamento*, as internas _* e os jogos da festa (forca-combate, lista-gotica), que pedem noindex.
const PUBLICAS = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith('.html') && !f.startsWith('Casamento') && !f.startsWith('_'))
  .filter((f) => !/<meta name="robots" content="noindex/.test(read(f)))
  .sort();
// Menu e rodapé próprios, escritos à mão no HTML (não vêm do chrome.js).
// 01/12/2026 (funil): a home redesenhada passou a usar o menu e o rodapé do
// js/chrome.js, gravados pelo inject-chrome.py, como as páginas de segmento.
const PROPRIOS = ['dojo.html'];
// Páginas legais: hoje não têm menu nem rodapé do site; continuam sem.
const LEGAIS = ['termos.html', 'privacidade.html', 'dpa.html'];

const chromeJs = read('js/chrome.js');
const template = (v) => {
  const m = chromeJs.match(new RegExp('const ' + v + ' = `([\\s\\S]*?)`;'));
  assert.ok(m, 'js/chrome.js sem ' + v);
  return m[1];
};
const NAV = template('navHTML');
// 01/12/2026 (funil): o botão "Criar conta grátis" leva a /comecar?de=<página>.
// No js/chrome.js o lugar da página é __PAGINA__; no HTML ele vira o nome do
// arquivo sem .html ("home" na index).
const nomePagina = (f) => { const n = f.replace(/\.html$/, ''); return n === 'index' ? 'home' : n; };
const navDe = (f) => NAV.split('__PAGINA__').join(nomePagina(f));
const FOOTER = template('footerHTML');
// Revisão do Léo (01/12): o rodapé também leva de=<página> no "Criar conta
// grátis" e, no WhatsApp (ícone e telefone), a mensagem com o nome legível da
// página, da tabela NOMES_DAS_PAGINAS do js/chrome.js (lugar __WHATSAPP__).
const NOMES = Object.fromEntries([...chromeJs.match(/const NOMES_DAS_PAGINAS = \{([\s\S]*?)\};/)[1].matchAll(/'([^']+)':\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
const mensagemWa = (f) => NOMES[nomePagina(f)]
  ? 'Oi! Vim pela ' + NOMES[nomePagina(f)] + ' do site da Aura e queria falar com alguém da equipe.'
  : 'Oi! Vim pelo site da Aura e queria falar com alguém da equipe.';
const preenche = (tpl, f) => tpl.split('__PAGINA__').join(nomePagina(f)).split('__WHATSAPP__').join(encodeURIComponent(mensagemWa(f)));
const footerDe = (f) => preenche(FOOTER, f);

const RE_BLOCO = (parte) => new RegExp('<!-- chrome:' + parte + ':start\\b[^>]*-->([\\s\\S]*?)\\n<!-- chrome:' + parte + ':end -->', 'g');
const blocos = (html, parte) => [...html.matchAll(RE_BLOCO(parte))].map((m) => m[1]);
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

const COMPARTILHADAS = PUBLICAS.filter((f) => !PROPRIOS.includes(f) && !LEGAIS.includes(f));

teste('35 páginas públicas, cada uma numa categoria', () => {
  assert.equal(PUBLICAS.length, 35, 'páginas: ' + PUBLICAS.join(', '));
  for (const f of [...PROPRIOS, ...LEGAIS]) assert.ok(PUBLICAS.includes(f), 'sumiu ' + f);
  assert.equal(COMPARTILHADAS.length, 31);
});

teste('nenhuma página pública depende de data-mount para ter menu ou rodapé', () => {
  const restos = PUBLICAS.filter((f) => /data-mount="(nav|footer)"/.test(read(f)));
  assert.deepEqual(restos, [], 'rode python scripts/inject-chrome.py e commite: ' + restos.join(', '));
});

teste('as 31 páginas do chrome.js (com a home) têm o menu e o rodapé gravados, iguais ao js/chrome.js', () => {
  for (const f of COMPARTILHADAS) {
    const html = read(f);
    const nav = blocos(html, 'nav'), foot = blocos(html, 'footer');
    assert.equal(nav.length, 1, f + ': ' + nav.length + ' bloco(s) de menu');
    assert.equal(foot.length, 1, f + ': ' + foot.length + ' bloco(s) de rodapé');
    assert.equal(nav[0], navDe(f), f + ': menu diferente do navHTML do js/chrome.js (rode o script)');
    assert.equal(foot[0], footerDe(f), f + ': rodapé diferente do footerHTML do js/chrome.js (rode o script)');
    assert.equal((html.match(/<nav class="site-nav"/g) || []).length, 1, f + ': menu duplicado');
    assert.equal((html.match(/<footer class="site-footer"/g) || []).length, 1, f + ': rodapé duplicado');
  }
});

// Coluna "Segmentos" do rodapé (fase 2, PR 3), na ordem do Léo. Cada link
// precisa ter a página na raiz (nada de link inventado).
const SEGMENTOS = [
  ['/sistema-para-loja-de-roupas', 'Loja de roupas'],
  ['/sistema-para-loja-de-material-de-construcao', 'Material de construção'],
  ['/sistema-para-loja-de-celular', 'Celular e assistência técnica'],
  ['/sistema-para-loja-de-calcados', 'Loja de calçados'],
  ['/sistema-para-otica', 'Ótica'],
  ['/sistema-para-papelaria', 'Papelaria'],
  ['/sistema-para-loja-de-perfumaria', 'Perfumaria e cosméticos'],
  ['/sistema-para-loja-de-semijoias', 'Semijoias e bijuteria'],
  ['/segmentos', 'Todos os ramos →'],
];
const linksComTexto = (html) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2].trim()]);

teste('o HTML bruto dessas páginas traz os links do menu e do rodapé', () => {
  const noRodape = ['/graficas-e-personalizados', '/whatsapp-para-lojas', '/planos', '/comparativo', '/erp-para-pequenas-empresas', '/sobre', '/contato', '/privacidade', '/dpa', ...SEGMENTOS.map((s) => s[0])];
  for (const f of COMPARTILHADAS) {
    const html = read(f);
    const hNav = hrefs(blocos(html, 'nav')[0] || ''), hFoot = hrefs(blocos(html, 'footer')[0] || '');
    const noMenu = ['/segmentos', '/whatsapp-para-lojas', '/planos', '/sobre', 'https://app.getaura.com.br', '/comecar?de=' + nomePagina(f)];
    for (const h of noMenu) assert.ok(hNav.includes(h), f + ': menu sem ' + h);
    for (const h of ['/negocio', '/studio', '/graficas-e-personalizados', '/#contato']) assert.ok(!hNav.includes(h), f + ': menu ainda leva a ' + h);
    assert.ok(!hFoot.includes('/#contato'), f + ': rodapé ainda leva a /#contato');
    // 06/12/2026 (decisões do Caio): link "Fale com a gente" para /contato (07/12), sem o texto "Quero que me chamem", sem a coluna "Verticais" e sem "Três produtos especialistas"
    assert.ok(!/Verticais|Quero que me chamem|Três produtos especialistas/.test(blocos(html, 'footer')[0] || ''), f + ': rodapé com texto que saiu');
    assert.ok(linksComTexto(blocos(html, 'footer')[0] || '').some(([h, t]) => h === '/contato' && t === 'Fale com a gente'), f + ': rodapé sem o link Fale com a gente');
    for (const h of noRodape) assert.ok(hFoot.includes(h), f + ': rodapé sem ' + h);
  }
});

teste('rodapé: "Criar conta grátis" com de=<página> e WhatsApp com o nome legível de cada página', () => {
  for (const f of COMPARTILHADAS) {
    assert.ok(NOMES[nomePagina(f)], f + ': sem nome na tabela NOMES_DAS_PAGINAS do js/chrome.js');
    const foot = blocos(read(f), 'footer')[0];
    assert.ok(hrefs(foot).includes('/comecar?de=' + nomePagina(f)), f + ': "Criar conta grátis" do rodapé sem de=');
    const was = hrefs(foot).filter((h) => h.startsWith('https://wa.me/'));
    assert.equal(was.length, 2, f + ': ícone e telefone do WhatsApp');
    for (const h of was) assert.equal(decodeURIComponent(h.split('?text=')[1]), mensagemWa(f), f);
  }
  assert.equal(mensagemWa('index.html'), 'Oi! Vim pela página inicial do site da Aura e queria falar com alguém da equipe.');
  assert.equal(mensagemWa('nao-existe.html'), 'Oi! Vim pelo site da Aura e queria falar com alguém da equipe.');
});

teste('menu e rodapé sem Dojô e sem Jacareí; Segmentos no menu e coluna Segmentos no rodapé, na ordem', () => {
  for (const [nome, html] of [['navHTML', NAV], ['footerHTML', FOOTER]]) {
    assert.ok(!hrefs(html).includes('/dojo'), nome + ' ainda leva a /dojo');
    assert.ok(!/Doj[ôo]/.test(html), nome + ' ainda cita o Dojô');
    assert.ok(!/Jacare/i.test(html), nome + ' ainda cita Jacareí');
  }
  assert.ok(FOOTER.includes('© 2026 Aura. Tecnologia para Negócios · AURA LTDA, CNPJ 66.088.450/0001-96'), 'linha de baixo do rodapé');
  // 01/12 (funil): Segmentos · Planos · Sobre · Entrar · "Criar conta grátis", no computador
  // e no painel do celular; "Verticais" saiu
  const meio = NAV.slice(NAV.indexOf('class="nav-links"'), NAV.indexOf('nav-mobile-toggle'));
  const painel = NAV.slice(NAV.indexOf('nav-mobile-panel'));
  for (const [onde, trecho] of [['menu', meio], ['painel do celular', painel]]) {
    assert.deepEqual(linksComTexto(trecho), [['/segmentos', 'Segmentos'], ['/whatsapp-para-lojas', 'WhatsApp'], ['/planos', 'Planos'], ['/sobre', 'Sobre'], ['https://app.getaura.com.br', 'Entrar'], ['/comecar?de=__PAGINA__', 'Criar conta grátis']], onde);
  }
  assert.ok(!/Verticais|nav-dropdown/.test(NAV), 'o menu ainda tem Verticais');
  const seg = FOOTER.slice(FOOTER.indexOf('<div class="footer-seg">'));
  assert.deepEqual(linksComTexto(seg.slice(0, seg.indexOf('<h5>Produto</h5>'))), SEGMENTOS);
  for (const [href] of SEGMENTOS) assert.ok(fs.existsSync(path.join(ROOT, href.slice(1) + '.html')), 'sem página para ' + href);
  // a home usa o menu e o rodapé do chrome.js desde 01/12 (funil): a regra acima já vale para ela
  assert.ok(COMPARTILHADAS.includes('index.html'), 'home fora das páginas do chrome.js');
});

teste('Dojô segue com menu e rodapé próprios no HTML; a home leva a Gráfica e personalizados; legais seguem sem', () => {
  for (const f of PROPRIOS) {
    const html = read(f);
    assert.match(html, /<nav\b/, f + ' sem <nav>');
    assert.match(html, /<footer\b/, f + ' sem <footer>');
    assert.ok(!html.includes('chrome:nav:start'), f + ' não deveria ter o bloco do chrome.js');
  }
  // 01/12 (funil): o Dojô saiu da home. 07/12: ela leva a Gráfica e personalizados e nada mais às páginas que saíram.
  const home = hrefs(read('index.html'));
  assert.ok(home.includes('/graficas-e-personalizados'), 'home sem /graficas-e-personalizados');
  for (const h of ['/negocio', '/studio', '/produto']) assert.ok(!home.includes(h), 'home ainda leva a ' + h);
  for (const f of LEGAIS) {
    const html = read(f);
    assert.ok(!html.includes('chrome:nav:start') && !html.includes('js/chrome.js') && !html.includes('site-nav'), f + ' ganhou o menu do site');
  }
});

teste('a demo da pele 2026 usa o mesmo menu e rodapé', () => {
  const html = read('_skin-2026-demo.html');
  assert.deepEqual(blocos(html, 'nav'), [navDe('_skin-2026-demo.html')]);
  assert.deepEqual(blocos(html, 'footer'), [footerDe('_skin-2026-demo.html')]);
});

// --- O script: idempotente, e o resultado é o que está commitado ---
function python() {
  for (const py of ['python3', 'python']) {
    const r = spawnSync(py, ['--version'], { encoding: 'utf8' });
    if (!r.error && r.status === 0) return py;
  }
  return null;
}

teste('scripts/inject-chrome.py: partindo dos data-mount, gera o commitado; a segunda rodada não muda nada', () => {
  const py = python();
  if (!py) { console.log('       (sem python no PATH: pulado)'); return; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-chrome-'));
  try {
    fs.mkdirSync(path.join(tmp, 'scripts'));
    fs.mkdirSync(path.join(tmp, 'js'));
    fs.copyFileSync(path.join(ROOT, 'scripts', 'inject-chrome.py'), path.join(tmp, 'scripts', 'inject-chrome.py'));
    fs.copyFileSync(path.join(ROOT, 'js', 'chrome.js'), path.join(tmp, 'js', 'chrome.js'));
    const htmls = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
    // Volta ao estado de antes: cada bloco vira o data-mount de novo.
    for (const f of htmls) {
      const antes = read(f)
        .replace(RE_BLOCO('nav'), '<div data-mount="nav"></div>')
        .replace(RE_BLOCO('footer'), '<div data-mount="footer"></div>');
      fs.writeFileSync(path.join(tmp, f), antes);
    }
    const roda = () => {
      const r = spawnSync(py, [path.join(tmp, 'scripts', 'inject-chrome.py')], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      return Object.fromEntries(htmls.map((f) => [f, fs.readFileSync(path.join(tmp, f), 'utf8')]));
    };
    const r1 = roda();
    for (const f of htmls) assert.equal(r1[f], read(f), f + ': o script gera algo diferente do commitado');
    const r2 = roda();
    for (const f of htmls) assert.equal(r2[f], r1[f], f + ': a segunda rodada mudou o arquivo');
    const check = spawnSync(py, [path.join(tmp, 'scripts', 'inject-chrome.py'), '--check'], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(check.status, 0, '--check acusou mudança: ' + check.stdout);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// --- O js/chrome.js no navegador (documento de mentira, sem dependência) ---
function rodaChrome(presentes) {
  const mounts = {};
  for (const p of ['nav', 'footer', 'wa']) {
    mounts[p] = { removido: false, html: null, remove() { this.removido = true; }, set outerHTML(v) { this.html = v; } };
  }
  const document = {
    querySelector(sel) {
      const m = sel.match(/^\[data-mount="(\w+)"\]$/);
      if (m) return mounts[m[1]];
      return presentes.includes(sel) ? {} : null;
    },
  };
  vm.runInNewContext(chromeJs, { document });
  return mounts;
}

teste('js/chrome.js: com o menu e o rodapé já na página, não injeta de novo', () => {
  const m = rodaChrome(['.site-nav', '.site-footer']);
  assert.equal(m.nav.html, null); assert.equal(m.nav.removido, true);
  assert.equal(m.footer.html, null); assert.equal(m.footer.removido, true);
  assert.ok(m.wa.html && m.wa.html.includes('wa-float'), 'o botão do WhatsApp continua vindo do JS');
});

teste('js/chrome.js: sem o bloco (página antiga ou em cache), injeta como antes', () => {
  const m = rodaChrome([]);
  assert.equal(m.nav.html, navDe('index.html'), 'sem endereço, a página vale "home"');
  assert.equal(m.footer.html, footerDe('index.html'));
});

if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log('\ntodos os testes passaram');
