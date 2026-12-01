#!/usr/bin/env node
/* =========================================================
   Teste de port: o visual muda, o conteúdo fica.

   Regra (Caio, 30/11/2026): "port não muda texto; PR de conteúdo atualiza a
   base". Este script lê cada página pública e tira dela o que é conteúdo:

     - texto: o texto do <body> em ordem, com o espaço normalizado (fora
       <script>, <style> e <template>; texto escondido por hidden ou por
       aria-hidden também conta, porque o JS ou o leitor de tela mostram);
     - hrefs: o href de cada <a> e <area>, em ordem;
     - meta: <title>, meta description, canonical, og:* e twitter:*;
     - jsonld: cada bloco <script type="application/ld+json">, já como JSON;
     - alts: o alt de cada <img>, em ordem (alt vazio também conta).

   O menu e o rodapé gravados pelo scripts/inject-chrome.py (entre os
   marcadores <!-- chrome:*:start/end -->) ficam fora: vêm do js/chrome.js,
   iguais em todas as páginas, e o chrome-estatico.test.js os confere. Mudar o
   menu não mexe na base (01/12/2026; antes disso a base os incluía).

   E compara com a base gravada em scripts/tests/port-base/<slug>.json.

   Acréscimo visual permitido: um elemento com o atributo data-port-extra sai
   da extração (ele e tudo dentro dele). Só vale para os textos da lista
   EXTRAS abaixo, e nunca com link ou imagem dentro; o teste confere.

   Uso (na raiz do repo, Node 18+, sem dependência):
     node scripts/port-texto.js                    # confere todas as páginas
     node scripts/port-texto.js index.html         # confere só essas
     node scripts/port-texto.js --atualizar-base   # grava a base de todas
     node scripts/port-texto.js --atualizar-base planos.html

   Quando usar --atualizar-base: só num PR de CONTEÚDO (o Léo mudou um texto,
   um link ou a meta de propósito). Num PR de visual (port), a base não muda:
   se o teste falhar, o port mexeu no conteúdo e quem volta é o HTML.
   ========================================================= */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BASE_DIR = path.join(__dirname, 'tests', 'port-base');

// Acréscimos visuais permitidos (texto exato, espaço normalizado). Cada um
// entra na página dentro de um elemento com data-port-extra.
const EXTRAS = [
  'Conta de demonstração', // selo das telas reais do app
];

// ---------------------------------------------------------------- páginas
// Página pública: .html da raiz, fora as internas (_*), o casamento
// (Casamento*) e as que pedem noindex (os jogos da festa).
function paginasPublicas(root = ROOT) {
  return fs.readdirSync(root)
    .filter((f) => f.endsWith('.html') && !f.startsWith('_') && !f.startsWith('Casamento'))
    .filter((f) => !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(fs.readFileSync(path.join(root, f), 'utf8')))
    .sort();
}

const slug = (arquivo) => path.basename(arquivo, '.html');

// ---------------------------------------------------------------- HTML
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const SEM_TEXTO = new Set(['script', 'style', 'template']);
// Elementos de linha: entre eles o texto continua colado ("ilustração" + "<span>.</span>").
// Qualquer outra tag separa palavras.
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'font', 'nobr']);

const ENTIDADES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', uarr: '↑', darr: '↓',
  times: '×', middot: '·', hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”',
  lsquo: '‘', rsquo: '’', bull: '•', copy: '©', reg: '®', trade: '™', deg: '°', ordm: 'º', ordf: 'ª', check: '✓',
};
function decodificar(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    const v = ENTIDADES[e] ?? ENTIDADES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
const normalizar = (s) => s.replace(/[\s ]+/g, ' ').trim();

function atributos(src) {
  const out = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(src))) out[m[1].toLowerCase()] = decodificar(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}

// Tokeniza o HTML em {tipo: 'abre'|'fecha'|'texto', ...}. Simples de propósito:
// as páginas do site são escritas à mão e bem formadas.
function tokens(html) {
  const out = [];
  let i = 0;
  while (i < html.length) {
    if (html.startsWith('<!--', i)) {
      const f = html.indexOf('-->', i + 4);
      const c = /^<!--\s*chrome:(nav|footer):(start|end)/.exec(html.slice(i, i + 40));
      if (c) out.push({ tipo: 'chrome', parte: c[1], abre: c[2] === 'start' });
      i = f < 0 ? html.length : f + 3; continue;
    }
    if (html[i] === '<' && /[a-zA-Z/!]/.test(html[i + 1] || '')) {
      if (html[i + 1] === '!') { const f = html.indexOf('>', i); i = f < 0 ? html.length : f + 1; continue; } // doctype
      const fecha = html[i + 1] === '/';
      const m = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(html.slice(i, i + 20000));
      if (!m) { out.push({ tipo: 'texto', texto: '<' }); i++; continue; }
      const nome = m[1].toLowerCase();
      i += m[0].length;
      if (fecha) { out.push({ tipo: 'fecha', nome }); continue; }
      const attrs = atributos(m[2].replace(/\/\s*$/, ''));
      out.push({ tipo: 'abre', nome, attrs });
      if (RAW.has(nome)) {
        const re = new RegExp('</' + nome + '\\s*>', 'i');
        const resto = html.slice(i);
        const f = resto.search(re);
        const corpo = f < 0 ? resto : resto.slice(0, f);
        out.push({ tipo: 'raw', nome, texto: corpo });
        i += corpo.length;
        if (f >= 0) { const fm = re.exec(resto); i += fm[0].length; }
        out.push({ tipo: 'fecha', nome });
      }
      continue;
    }
    const f = html.indexOf('<', i + 1);
    const fim = f < 0 ? html.length : f;
    out.push({ tipo: 'texto', texto: html.slice(i, fim) });
    i = fim;
  }
  return out;
}

// Extrai o conteúdo de uma página (string HTML).
function extrair(html) {
  const r = { meta: {}, jsonld: [], texto: '', hrefs: [], alts: [], extras: [], chrome: { texto: '', hrefs: [], alts: [] } };
  const pilha = []; // {nome, extra}
  let noBody = false;
  let partes = [];
  let extraAtual = null; // {nivel, partes, links}
  // Menu e rodapé gravados pelo inject-chrome.py (entre <!-- chrome:*:start --> e
  // <!-- chrome:*:end -->) não são conteúdo da página: vêm do js/chrome.js, iguais
  // em todas, e o chrome-estatico.test.js os confere. Vão para r.chrome, fora da base.
  let emChrome = false;
  const chromePartes = [];
  const destino = () => (extraAtual ? extraAtual.partes : (emChrome ? chromePartes : partes));
  const sep = () => { destino().push(' '); };

  for (const t of tokens(html)) {
    if (t.tipo === 'chrome') { if (noBody) sep(); emChrome = t.abre; continue; }
    const dentroExtra = !!extraAtual;
    if (t.tipo === 'abre') {
      const a = t.attrs;
      if (t.nome === 'body') noBody = true;
      if (t.nome === 'meta') {
        const chave = a.property || a.name;
        if (chave && (chave === 'description' || /^og:/.test(chave) || /^twitter:/.test(chave))) r.meta[chave] = normalizar(a.content || '');
      }
      if (t.nome === 'link' && /(^|\s)canonical(\s|$)/i.test(a.rel || '')) r.meta.canonical = a.href || '';
      if (!dentroExtra && (t.nome === 'a' || t.nome === 'area') && 'href' in a) (emChrome ? r.chrome.hrefs : r.hrefs).push(a.href);
      if (!dentroExtra && t.nome === 'img') (emChrome ? r.chrome.alts : r.alts).push('alt' in a ? normalizar(a.alt) : null);
      if (dentroExtra && ((t.nome === 'a' && 'href' in a) || t.nome === 'img')) extraAtual.proibido = true;
      if (noBody && !INLINE.has(t.nome)) sep();
      if (!VOID.has(t.nome)) {
        const extra = 'data-port-extra' in a && !extraAtual;
        pilha.push({ nome: t.nome, extra, tipo: a.type || '' });
        if (extra) extraAtual = { nivel: pilha.length, partes: [], proibido: false };
      }
      continue;
    }
    if (t.tipo === 'fecha') {
      // fecha até o elemento do mesmo nome (tolera tag de fechamento omitida)
      let k = pilha.length - 1;
      while (k >= 0 && pilha[k].nome !== t.nome) k--;
      if (k < 0) continue;
      if (noBody && !INLINE.has(t.nome)) sep();
      if (extraAtual && extraAtual.nivel - 1 >= k) {
        r.extras.push({ texto: normalizar(extraAtual.partes.join('')), proibido: extraAtual.proibido });
        extraAtual = null;
      }
      pilha.length = k;
      continue;
    }
    if (t.tipo === 'raw') {
      if (t.nome === 'title' && !noBody) r.meta.title = normalizar(decodificar(t.texto));
      if (t.nome === 'script') {
        const topo = pilha[pilha.length - 1];
        if (topo && /ld\+json/i.test(topo.tipo)) {
          try { r.jsonld.push(JSON.parse(t.texto)); } catch (e) { r.jsonld.push({ erro: 'JSON-LD inválido: ' + e.message }); }
        }
      }
      if (t.nome === 'textarea' && noBody) destino().push(decodificar(t.texto));
      continue;
    }
    if (t.tipo === 'texto' && noBody) {
      if (pilha.some((p) => SEM_TEXTO.has(p.nome))) continue;
      destino().push(decodificar(t.texto));
    }
  }
  r.texto = normalizar(partes.join(''));
  r.chrome.texto = normalizar(chromePartes.join(''));
  return r;
}

const extrairArquivo = (arquivo, root = ROOT) => extrair(fs.readFileSync(path.join(root, arquivo), 'utf8'));

// A base guarda só o conteúdo (os extras não são conteúdo).
function paraBase(arquivo, ext) {
  return { pagina: arquivo, meta: ext.meta, jsonld: ext.jsonld, texto: ext.texto, hrefs: ext.hrefs, alts: ext.alts };
}

// ---------------------------------------------------------------- diff
// Diferença palavra a palavra (LCS). Devolve quantas palavras saíram, quantas
// entraram e alguns trechos para mostrar onde.
function diffPalavras(a, b) {
  const A = a ? a.split(' ') : [], B = b ? b.split(' ') : [];
  let ini = 0;
  while (ini < A.length && ini < B.length && A[ini] === B[ini]) ini++;
  let fa = A.length, fb = B.length;
  while (fa > ini && fb > ini && A[fa - 1] === B[fb - 1]) { fa--; fb--; }
  const a2 = A.slice(ini, fa), b2 = B.slice(ini, fb);
  const n = a2.length, m = b2.length;
  if (n * m > 4e6) return { saiu: n, entrou: m, trechos: [{ antes: a2.slice(0, 30).join(' '), depois: b2.slice(0, 30).join(' '), em: ini }] };
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a2[i] === b2[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, saiu = 0, entrou = 0;
  const trechos = [];
  let cur = null;
  const fechar = () => { if (cur) { trechos.push({ antes: cur.a.join(' '), depois: cur.b.join(' '), em: cur.em }); cur = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && a2[i] === b2[j]) { fechar(); i++; j++; continue; }
    if (!cur) cur = { a: [], b: [], em: ini + i };
    if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) { cur.a.push(a2[i]); saiu++; i++; }
    else { cur.b.push(b2[j]); entrou++; j++; }
  }
  fechar();
  return { saiu, entrou, trechos };
}

function contexto(palavras, em) {
  return palavras.slice(Math.max(0, em - 6), em).join(' ');
}

// Compara a extração de uma página com a base. Devolve a lista de problemas
// (vazia = igual) e o número de palavras diferentes.
function comparar(base, ext) {
  const problemas = [];
  const d = diffPalavras(base.texto, ext.texto);
  const palavras = d.saiu + d.entrou;
  if (palavras) {
    const pb = base.texto.split(' ');
    for (const t of d.trechos.slice(0, 8)) {
      problemas.push(`texto: depois de "…${contexto(pb, t.em)}": ` + (t.antes ? `saiu "${t.antes}"` : '') + (t.antes && t.depois ? ', ' : '') + (t.depois ? `entrou "${t.depois}"` : ''));
    }
    if (d.trechos.length > 8) problemas.push(`texto: mais ${d.trechos.length - 8} trecho(s) diferente(s)`);
  }
  const lista = (nome, x, y) => {
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    const n = Math.max(x.length, y.length);
    for (let k = 0; k < n; k++) {
      if (x[k] !== y[k]) { problemas.push(`${nome}[${k}]: era ${JSON.stringify(x[k])}, está ${JSON.stringify(y[k])}` + (x.length !== y.length ? ` (eram ${x.length}, são ${y.length})` : '')); return; }
    }
  };
  lista('href', base.hrefs, ext.hrefs);
  lista('alt', base.alts, ext.alts);
  const chaves = [...new Set([...Object.keys(base.meta), ...Object.keys(ext.meta)])].sort();
  for (const k of chaves) if (base.meta[k] !== ext.meta[k]) problemas.push(`meta ${k}: era ${JSON.stringify(base.meta[k])}, está ${JSON.stringify(ext.meta[k])}`);
  if (JSON.stringify(base.jsonld) !== JSON.stringify(ext.jsonld)) problemas.push('JSON-LD diferente da base');
  for (const e of ext.extras || []) {
    if (!EXTRAS.includes(e.texto)) problemas.push(`data-port-extra com texto fora da lista de acréscimos: ${JSON.stringify(e.texto)}`);
    if (e.proibido) problemas.push(`data-port-extra com link ou imagem dentro: ${JSON.stringify(e.texto)}`);
  }
  return { problemas, palavras };
}

const caminhoBase = (arquivo) => path.join(BASE_DIR, slug(arquivo) + '.json');
function lerBase(arquivo) {
  const p = caminhoBase(arquivo);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}
// ---------------------------------------------------------------- CLI
function main(argv) {
  const atualizar = argv.includes('--atualizar-base');
  const pedidas = argv.filter((a) => !a.startsWith('--')).map((a) => path.basename(a));
  const paginas = pedidas.length ? pedidas : paginasPublicas();
  if (atualizar) {
    // As extras são acréscimos de visual; a base é só conteúdo. Por isso o
    // modo grava a base mesmo com data-port-extra (os extras não entram nela).
    fs.mkdirSync(BASE_DIR, { recursive: true });
    for (const f of paginas) {
      const ext = extrairArquivo(f);
      fs.writeFileSync(caminhoBase(f), JSON.stringify(paraBase(f, ext), null, 1) + '\n');
      console.log('base gravada: scripts/tests/port-base/' + slug(f) + '.json');
    }
    return 0;
  }
  let ruins = 0, total = 0;
  for (const f of paginas) {
    const base = lerBase(f);
    if (!base) { ruins++; console.log(`FALTA  ${f}: sem base (rode com --atualizar-base ${f} num PR de conteúdo)`); continue; }
    const { problemas, palavras } = comparar(base, extrairArquivo(f));
    total += palavras;
    if (problemas.length) { ruins++; console.log(`DIFERE ${f} (${palavras} palavra(s) diferente(s))`); for (const p of problemas) console.log('       ' + p); }
    else console.log(`igual  ${f}`);
  }
  console.log(`\n${paginas.length} página(s), ${ruins} diferente(s), ${total} palavra(s) diferente(s) no texto.`);
  if (ruins) console.log('Port não muda texto. Se a mudança é de conteúdo, de propósito: node scripts/port-texto.js --atualizar-base <página>.');
  return ruins ? 1 : 0;
}

module.exports = { EXTRAS, paginasPublicas, extrair, extrairArquivo, comparar, diffPalavras, lerBase, paraBase, caminhoBase, BASE_DIR };

if (require.main === module) process.exit(main(process.argv.slice(2)));
